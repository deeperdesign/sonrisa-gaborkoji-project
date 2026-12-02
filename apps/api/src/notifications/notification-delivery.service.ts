import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { randomUUID } from 'node:crypto';
import IORedis from 'ioredis';
import { config } from '../config';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AuthUser, DeliveryMessage, DeliveryUpdate, ProviderType } from '../types';
import { ProviderRegistry } from './provider-registry';
import { DeliveryUpdatePublisher } from './delivery-update.publisher';

interface DeliveryJob {
  deliveryId: string;
}

@Injectable()
export class NotificationDeliveryService implements OnModuleDestroy {
  private readonly redis: IORedis;
  private readonly queue: Queue<DeliveryJob>;
  private readonly worker: Worker<DeliveryJob>;

  constructor(
    private readonly database: DatabaseService,
    private readonly providers: ProviderRegistry,
    private readonly updates: DeliveryUpdatePublisher
  ) {
    this.redis = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue<DeliveryJob>('notification-delivery', { connection: this.redis });
    this.worker = new Worker<DeliveryJob>(
      'notification-delivery',
      async (job) => this.process(job.data.deliveryId),
      { connection: this.redis, concurrency: 4 }
    );
  }

  list(user: AuthUser): Record<string, unknown>[] {
    const viewerKey = this.viewerKey(user);
    const sql = user.role === 'admin'
      ? `SELECT d.*, a.name AS alert_name, COALESCE(t.name, a.category) AS topic_name,
          d.provider_type AS channel, d.updated_at AS timestamp
         FROM notification_deliveries d
         JOIN alerts a ON a.id = d.alert_id
         LEFT JOIN topics t ON t.slug = a.category
         LEFT JOIN delivery_history_hidden h ON h.delivery_id = d.id AND h.viewer_key = ?
         WHERE h.delivery_id IS NULL
         ORDER BY d.created_at DESC`
      : `SELECT d.*, a.name AS alert_name, COALESCE(t.name, a.category) AS topic_name,
          d.provider_type AS channel, d.updated_at AS timestamp
         FROM notification_deliveries d
         JOIN alerts a ON a.id = d.alert_id
         LEFT JOIN topics t ON t.slug = a.category
         LEFT JOIN delivery_history_hidden h ON h.delivery_id = d.id AND h.viewer_key = ?
         WHERE h.delivery_id IS NULL AND a.user_id = ? ORDER BY d.created_at DESC`;
    return (user.role === 'admin'
      ? this.database.connection.prepare(sql).all(viewerKey)
      : this.database.connection.prepare(sql).all(viewerKey, user.id)) as Record<string, unknown>[];
  }

  clearHistory(user: AuthUser): number {
    const viewerKey = this.viewerKey(user);
    const select = user.role === 'admin'
      ? 'SELECT d.id FROM notification_deliveries d'
      : 'SELECT d.id FROM notification_deliveries d JOIN alerts a ON a.id = d.alert_id WHERE a.user_id = ?';
    const deliveries = (user.role === 'admin'
      ? this.database.connection.prepare(select).all()
      : this.database.connection.prepare(select).all(user.id)) as { id: string }[];
    const insert = this.database.connection.prepare(
      'INSERT OR IGNORE INTO delivery_history_hidden (delivery_id, viewer_key) VALUES (?, ?)'
    );
    const transaction = this.database.connection.transaction(() => {
      let hidden = 0;
      for (const delivery of deliveries) {
        hidden += insert.run(delivery.id, viewerKey).changes;
      }
      return hidden;
    });
    return transaction();
  }

  async enqueue(
    eventId: string,
    alertId: string,
    channelId: string,
    providerType: ProviderType,
    createdAt: string
  ): Promise<boolean> {
    const idempotencyKey = `${eventId}:${alertId}:${channelId}`;
    const deliveryId = randomUUID();
    const result = this.database.connection.prepare(
      'INSERT OR IGNORE INTO notification_deliveries (id,event_id,alert_id,channel_id,provider_type,status,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(deliveryId, eventId, alertId, channelId, providerType, 'pending', idempotencyKey, createdAt, createdAt);
    if (result.changes !== 1) return false;
    const alert = this.database.connection.prepare(
      'SELECT user_id FROM alerts WHERE id = ?'
    ).get(alertId) as { user_id: string } | undefined;
    if (!alert) throw new Error(`Alert not found: ${alertId}`);
    await this.queue.add('deliver', { deliveryId }, {
      jobId: idempotencyKey,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: true
    });
    this.publishUpdate({
      deliveryId,
      alertId,
      userId: alert.user_id,
      status: 'pending',
      providerType,
      updatedAt: createdAt
    });
    return true;
  }

  private async process(deliveryId: string): Promise<void> {
    const delivery = this.database.connection.prepare(
      'SELECT d.*, c.destination FROM notification_deliveries d JOIN alert_channels c ON c.id = d.channel_id WHERE d.id = ?'
    ).get(deliveryId) as Record<string, unknown> | undefined;
    if (!delivery) return;
    const event = this.database.connection.prepare('SELECT * FROM events WHERE id = ?').get(delivery.event_id) as Record<string, unknown>;
    const alert = this.database.connection.prepare('SELECT * FROM alerts WHERE id = ?').get(delivery.alert_id) as Record<string, unknown>;
    const message: DeliveryMessage = {
      subject: String(alert.name),
      body: `${event.title}: ${event.summary}`,
      eventId: String(event.id),
      alertId: String(alert.id)
    };
    const result = await this.providers.get(delivery.provider_type as ProviderType)
      .deliver(String(delivery.destination), message);
    const attempt = this.database.connection.prepare(
      'SELECT COUNT(*) as count FROM delivery_attempts WHERE delivery_id = ?'
    ).get(deliveryId) as { count: number };
    const now = new Date().toISOString();
    this.database.connection.prepare(
      'INSERT INTO delivery_attempts (id,delivery_id,attempt_number,status,error_details,external_message_id,attempted_at) VALUES (?,?,?,?,?,?,?)'
    ).run(randomUUID(), deliveryId, attempt.count + 1, result.status, result.errorDetails ?? null, result.externalMessageId ?? null, now);
    this.database.connection.prepare(
      'UPDATE notification_deliveries SET status = ?, external_message_id = ?, error_details = ?, updated_at = ? WHERE id = ?'
    ).run(result.status, result.externalMessageId ?? null, result.errorDetails ?? null, now, deliveryId);
    this.publishUpdate({
      deliveryId,
      alertId: String(delivery.alert_id),
      userId: String(alert.user_id),
      status: result.status,
      providerType: result.provider,
      updatedAt: now
    });
    if (result.status === 'failed' && result.transient && attempt.count + 1 < 3) {
      throw new Error(result.errorDetails ?? 'Transient provider failure');
    }
  }

  private publishUpdate(update: DeliveryUpdate): void {
    this.updates.publish(update);
  }

  private viewerKey(user: AuthUser): string {
    return user.role === 'admin' ? 'admin' : `user:${user.id}`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
    await this.redis.quit();
  }
}

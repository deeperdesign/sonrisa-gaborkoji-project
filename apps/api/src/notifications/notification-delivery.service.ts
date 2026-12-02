import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { randomUUID } from 'node:crypto';
import IORedis from 'ioredis';
import { config } from '../config';
import { DatabaseService } from '../infrastructure/database/database.service';
import { DeliveryMessage, DeliveryResult, DeliveryUpdate, ProviderType } from '../types';
import { ProviderRegistry } from './provider-registry';
import { DeliveryUpdatePublisher } from './delivery-update.publisher';

interface DeliveryJob {
  deliveryId: string;
}

@Injectable()
export class NotificationDeliveryService implements OnModuleInit, OnModuleDestroy {
  private readonly redis: IORedis;
  private readonly producerRedis: IORedis;
  private readonly queue: Queue<DeliveryJob>;
  private readonly worker: Worker<DeliveryJob>;

  constructor(
    private readonly database: DatabaseService,
    private readonly providers: ProviderRegistry,
    private readonly updates: DeliveryUpdatePublisher
  ) {
    this.redis = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
    this.producerRedis = new IORedis(config.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2000,
      retryStrategy: (attempt) => Math.min(attempt * 100, 1000)
    });
    this.queue = new Queue<DeliveryJob>('notification-delivery', { connection: this.producerRedis });
    this.worker = new Worker<DeliveryJob>(
      'notification-delivery',
      async (job) => this.process(job.data.deliveryId),
      { connection: this.redis, concurrency: 4 }
    );
  }

  async onModuleInit(): Promise<void> {
    await this.requeuePending();
  }

  async isReady(): Promise<boolean> {
    try {
      this.database.connection.prepare('SELECT 1').get();
      await this.producerRedis.ping();
      return true;
    } catch {
      return false;
    }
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
    const scheduled = await this.schedule(deliveryId, idempotencyKey);
    this.publishUpdate({
      deliveryId,
      alertId,
      userId: alert.user_id,
      status: 'pending',
      providerType,
      updatedAt: createdAt
    });
    return scheduled;
  }

  async requeuePending(eventId?: string): Promise<number> {
    const sql = eventId
      ? 'SELECT id, idempotency_key FROM notification_deliveries WHERE status = ? AND event_id = ?'
      : 'SELECT id, idempotency_key FROM notification_deliveries WHERE status = ?';
    const pending = (eventId
      ? this.database.connection.prepare(sql).all('pending', eventId)
      : this.database.connection.prepare(sql).all('pending')) as { id: string; idempotency_key: string }[];
    for (const delivery of pending) {
      await this.schedule(delivery.id, delivery.idempotency_key);
    }
    return pending.length;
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
    let result: DeliveryResult;
    try {
      result = await this.providers.get(delivery.provider_type as ProviderType)
        .deliver(String(delivery.destination), message);
    } catch (error) {
      result = {
        status: 'failed',
        provider: delivery.provider_type as ProviderType,
        timestamp: new Date().toISOString(),
        errorDetails: error instanceof Error ? error.message : 'Notification provider failed',
        transient: true
      };
    }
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

  private async schedule(deliveryId: string, idempotencyKey: string): Promise<boolean> {
    try {
      await this.queue.add('deliver', { deliveryId }, {
        jobId: idempotencyKey,
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true
      });
      return true;
    } catch (error) {
      console.error(`Could not schedule delivery ${deliveryId}; it remains pending for recovery`, error);
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
    await this.producerRedis.quit();
    await this.redis.quit();
  }
}

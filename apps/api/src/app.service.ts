import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { Queue, Worker } from 'bullmq';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import IORedis from 'ioredis';
import { createDatabase } from './database';
import { config } from './config';
import { evaluateMatch } from './matching';
import { ProviderRegistry } from './providers';
import {
  AlertConditions,
  AuthUser,
  Category,
  DeliveryMessage,
  NormalizedEvent,
  ProviderType
} from './types';

@Injectable()
export class AppService implements OnModuleDestroy {
  readonly db: Database.Database;
  private readonly redis: IORedis;
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly providers = new ProviderRegistry();

  constructor() {
    this.db = createDatabase(config.databasePath);
    this.redis = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue('notification-delivery', { connection: this.redis });
    this.worker = new Worker(
      'notification-delivery',
      async (job) => this.processDelivery(job.data.deliveryId),
      { connection: this.redis, concurrency: 4 }
    );
    this.seedUsers();
  }

  private seedUsers(): void {
    const count = this.db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    if (count.count > 0) return;
    const now = new Date().toISOString();
    const insert = this.db.prepare(
      'INSERT INTO users (id, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    insert.run('demo-user', 'user@example.com', bcrypt.hashSync('user-password', 10), 'user', now);
    insert.run('demo-admin', 'admin@example.com', bcrypt.hashSync('admin-password', 10), 'admin', now);
  }

  findUser(email: string): (AuthUser & { password_hash: string }) | undefined {
    return this.db
      .prepare('SELECT id, email, role, password_hash FROM users WHERE email = ?')
      .get(email) as (AuthUser & { password_hash: string }) | undefined;
  }

  getUser(id: string): AuthUser | undefined {
    return this.db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(id) as
      | AuthUser
      | undefined;
  }

  listAlerts(user: AuthUser) {
    const query =
      user.role === 'admin'
        ? 'SELECT * FROM alerts WHERE deleted_at IS NULL ORDER BY created_at DESC'
        : 'SELECT * FROM alerts WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC';
    const rows = (user.role === 'admin' ? this.db.prepare(query).all() : this.db.prepare(query).all(user.id)) as Record<string, unknown>[];
    return rows.map((row) => this.hydrateAlert(row));
  }

  createAlert(user: AuthUser, body: Record<string, unknown>) {
    const id = randomUUID();
    const now = new Date().toISOString();
    const channels = body.channels as { providerType: ProviderType; destination: string }[];
    this.validateAlert(body, channels);
    const tx = this.db.transaction(() => {
      this.db.prepare(
        'INSERT INTO alerts (id,user_id,name,category,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
      ).run(id, user.id, body.name, body.category, JSON.stringify(body.conditions ?? {}), 1, now, now);
      const insert = this.db.prepare(
        'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
      );
      for (const channel of channels) {
        insert.run(randomUUID(), id, channel.providerType, channel.destination, now);
      }
    });
    tx();
    return this.getAlert(id, user);
  }

  getAlert(id: string, user: AuthUser) {
    const row = this.db.prepare(
      user.role === 'admin'
        ? 'SELECT * FROM alerts WHERE id = ? AND deleted_at IS NULL'
        : 'SELECT * FROM alerts WHERE id = ? AND user_id = ? AND deleted_at IS NULL'
    ).get(...(user.role === 'admin' ? [id] : [id, user.id])) as Record<string, unknown> | undefined;
    if (!row) return undefined;
    return this.hydrateAlert(row);
  }

  updateAlert(id: string, user: AuthUser, body: Record<string, unknown>) {
    const current = this.getAlert(id, user);
    if (!current) return undefined;
    const channels = body.channels as { providerType: ProviderType; destination: string }[] | undefined;
    if (channels) this.validateAlert({ ...current, ...body }, channels);
    const now = new Date().toISOString();
    this.db.prepare(
      'UPDATE alerts SET name = ?, category = ?, conditions_json = ?, enabled = ?, updated_at = ? WHERE id = ?'
    ).run(
      body.name ?? current.name,
      body.category ?? current.category,
      JSON.stringify(body.conditions ?? current.conditions),
      body.enabled === undefined ? current.enabled ? 1 : 0 : body.enabled ? 1 : 0,
      now,
      id
    );
    if (channels) {
      this.db.prepare('DELETE FROM alert_channels WHERE alert_id = ?').run(id);
      const insert = this.db.prepare(
        'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
      );
      for (const channel of channels) insert.run(randomUUID(), id, channel.providerType, channel.destination, now);
    }
    return this.getAlert(id, user);
  }

  deleteAlert(id: string, user: AuthUser): boolean {
    const alert = this.getAlert(id, user);
    if (!alert) return false;
    const now = new Date().toISOString();
    this.db.prepare('UPDATE alerts SET deleted_at = ?, enabled = 0, updated_at = ? WHERE id = ?').run(now, now, id);
    this.db.prepare('UPDATE alert_channels SET destination = "[redacted]" WHERE alert_id = ?').run(id);
    return true;
  }

  async ingestEvent(user: AuthUser, event: NormalizedEvent) {
    if (user.role !== 'admin') throw new Error('Administrator access required');
    const now = new Date().toISOString();
    const existing = this.db.prepare('SELECT id FROM events WHERE source_event_id = ?').get(event.sourceEventId) as { id: string } | undefined;
    if (existing) return { eventId: existing.id, duplicate: true, deliveries: 0 };
    const eventId = randomUUID();
    this.db.prepare(
      'INSERT INTO events (id,source_event_id,category,title,summary,location,severity,symbol,percentage_change,occurred_at,received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
    ).run(eventId, event.sourceEventId, event.category, event.title, event.summary, event.location ?? null, event.severity ?? null, event.symbol ?? null, event.percentageChange ?? null, event.occurredAt, now);
    const alerts = this.db.prepare('SELECT * FROM alerts WHERE enabled = 1 AND deleted_at IS NULL AND category = ?').all(event.category) as Record<string, unknown>[];
    let deliveries = 0;
    for (const row of alerts) {
      const conditions = JSON.parse(String(row.conditions_json)) as AlertConditions;
      const result = evaluateMatch(event, conditions);
      this.db.prepare(
        'INSERT INTO alert_matches (id,event_id,alert_id,matched,reason,created_at) VALUES (?,?,?,?,?,?)'
      ).run(randomUUID(), eventId, row.id, result.matched ? 1 : 0, result.reason, now);
      if (!result.matched) continue;
      const channels = this.db.prepare('SELECT * FROM alert_channels WHERE alert_id = ?').all(row.id) as Record<string, unknown>[];
      for (const channel of channels) {
        const idempotencyKey = `${eventId}:${row.id}:${channel.id}`;
        const deliveryId = randomUUID();
        const insert = this.db.prepare(
          'INSERT OR IGNORE INTO notification_deliveries (id,event_id,alert_id,channel_id,provider_type,status,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
        );
        const result = insert.run(deliveryId, eventId, row.id, channel.id, channel.provider_type, 'pending', idempotencyKey, now, now);
        if (result.changes === 1) {
          await this.queue.add('deliver', { deliveryId }, { jobId: idempotencyKey, attempts: 3, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true });
          deliveries++;
        }
      }
    }
    return { eventId, duplicate: false, deliveries };
  }

  listDeliveries(user: AuthUser) {
    const sql = user.role === 'admin'
      ? 'SELECT * FROM notification_deliveries ORDER BY created_at DESC'
      : 'SELECT d.* FROM notification_deliveries d JOIN alerts a ON a.id = d.alert_id WHERE a.user_id = ? ORDER BY d.created_at DESC';
    return (user.role === 'admin' ? this.db.prepare(sql).all() : this.db.prepare(sql).all(user.id)) as Record<string, unknown>[];
  }

  private async processDelivery(deliveryId: string): Promise<void> {
    const delivery = this.db.prepare('SELECT d.*, c.destination FROM notification_deliveries d JOIN alert_channels c ON c.id = d.channel_id WHERE d.id = ?').get(deliveryId) as Record<string, unknown> | undefined;
    if (!delivery) return;
    const event = this.db.prepare('SELECT * FROM events WHERE id = ?').get(delivery.event_id) as Record<string, unknown>;
    const alert = this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(delivery.alert_id) as Record<string, unknown>;
    const provider = this.providers.get(delivery.provider_type as ProviderType);
    const message: DeliveryMessage = {
      subject: String(alert.name),
      body: `${event.title}: ${event.summary}`,
      eventId: String(event.id),
      alertId: String(alert.id)
    };
    const result = await provider.deliver(String(delivery.destination), message);
    const attempt = this.db.prepare('SELECT COUNT(*) as count FROM delivery_attempts WHERE delivery_id = ?').get(deliveryId) as { count: number };
    const now = new Date().toISOString();
    this.db.prepare(
      'INSERT INTO delivery_attempts (id,delivery_id,attempt_number,status,error_details,external_message_id,attempted_at) VALUES (?,?,?,?,?,?,?)'
    ).run(randomUUID(), deliveryId, attempt.count + 1, result.status, result.errorDetails ?? null, result.externalMessageId ?? null, now);
    this.db.prepare(
      'UPDATE notification_deliveries SET status = ?, external_message_id = ?, error_details = ?, updated_at = ? WHERE id = ?'
    ).run(result.status, result.externalMessageId ?? null, result.errorDetails ?? null, now, deliveryId);
    if (result.status === 'failed' && result.transient && attempt.count + 1 < 3) {
      throw new Error(result.errorDetails ?? 'Transient provider failure');
    }
  }

  private validateAlert(body: Record<string, unknown>, channels: { providerType: ProviderType; destination: string }[]) {
    const categories: Category[] = ['breaking_news', 'market_movement', 'natural_disaster'];
    if (typeof body.name !== 'string' || !body.name.trim()) throw new Error('Alert name is required');
    if (!categories.includes(body.category as Category)) throw new Error('Unsupported alert category');
    if (!body.conditions || typeof body.conditions !== 'object' || Object.keys(body.conditions).length === 0) throw new Error('At least one alert condition is required');
    if (!Array.isArray(channels) || channels.length === 0) throw new Error('At least one notification channel is required');
    for (const channel of channels) {
      if (!['email', 'slack'].includes(channel.providerType) || !channel.destination?.trim()) throw new Error('Invalid notification channel');
    }
  }

  private hydrateAlert(row: Record<string, unknown>): Record<string, unknown> & {
    enabled: boolean;
    conditions: AlertConditions;
    channels: { id: unknown; providerType: unknown; destination: unknown }[];
  } {
    const channels = this.db
      .prepare('SELECT id, provider_type as providerType, destination FROM alert_channels WHERE alert_id = ?')
      .all(row.id) as { id: unknown; providerType: unknown; destination: unknown }[];
    return { ...row, enabled: Boolean(row.enabled), conditions: JSON.parse(String(row.conditions_json)) as AlertConditions, channels };
  }

  async onModuleDestroy() {
    await this.worker.close();
    await this.queue.close();
    await this.redis.quit();
    this.db.close();
  }
}

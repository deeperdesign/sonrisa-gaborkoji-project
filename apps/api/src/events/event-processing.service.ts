import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database/database.service';
import { evaluateMatch } from '../matching';
import { AlertConditions, AuthUser, NormalizedEvent, ProviderType } from '../types';
import { NotificationDeliveryService } from '../notifications/notification-delivery.service';
import { NormalizedEventValidator } from './normalized-event.validator';

@Injectable()
export class EventProcessingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly deliveries: NotificationDeliveryService,
    private readonly eventValidator: NormalizedEventValidator
  ) {}

  async ingest(user: AuthUser, event: NormalizedEvent): Promise<{
    eventId: string;
    duplicate: boolean;
    deliveries: number;
    queueFailures: number;
  }> {
    if (user.role !== 'admin') throw new Error('Administrator access required');
    const normalizedEvent = this.eventValidator.validate(event);
    const now = new Date().toISOString();
    const existing = this.database.connection.prepare(
      'SELECT id FROM events WHERE source_event_id = ?'
    ).get(normalizedEvent.sourceEventId) as { id: string } | undefined;
    if (existing) return this.reconcileDuplicate(existing.id);

    const topic = this.database.connection.prepare(
      'SELECT id FROM topics WHERE slug = ? AND active = 1 AND deleted_at IS NULL'
    ).get(normalizedEvent.category) as { id: string } | undefined;
    if (!topic) throw new Error('Unsupported event topic');

    const eventId = randomUUID();
    try {
      this.database.connection.prepare(
        'INSERT INTO events (id,source_event_id,category,topic_id,title,summary,location,severity,symbol,percentage_change,occurred_at,received_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(eventId, normalizedEvent.sourceEventId, normalizedEvent.category, topic.id, normalizedEvent.title, normalizedEvent.summary,
        normalizedEvent.location ?? null, normalizedEvent.severity ?? null, normalizedEvent.symbol ?? null,
        normalizedEvent.percentageChange ?? null, normalizedEvent.occurredAt, now);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('UNIQUE')) throw error;
      const concurrent = this.database.connection.prepare(
        'SELECT id FROM events WHERE source_event_id = ?'
      ).get(normalizedEvent.sourceEventId) as { id: string } | undefined;
      if (!concurrent) throw error;
      return this.reconcileDuplicate(concurrent.id);
    }

    const alerts = this.database.connection.prepare(
      `SELECT a.*
       FROM alerts a
       JOIN users u ON u.id = a.user_id
       WHERE a.enabled = 1
         AND a.deleted_at IS NULL
         AND u.role = 'user'
         AND (a.topic_id = ? OR (a.topic_id IS NULL AND a.category = ?))`
    ).all(topic.id, normalizedEvent.category) as Record<string, unknown>[];
    let deliveries = 0;
    let queueFailures = 0;
    for (const alert of alerts) {
      const result = evaluateMatch(normalizedEvent, JSON.parse(String(alert.conditions_json)) as AlertConditions);
      this.database.connection.prepare(
        'INSERT INTO alert_matches (id,event_id,alert_id,matched,reason,created_at) VALUES (?,?,?,?,?,?)'
      ).run(randomUUID(), eventId, alert.id, result.matched ? 1 : 0, result.reason, now);
      if (!result.matched) continue;

      const channels = this.database.connection.prepare(
        'SELECT * FROM alert_channels WHERE alert_id = ?'
      ).all(alert.id) as Record<string, unknown>[];
      for (const channel of channels) {
        if (await this.deliveries.enqueue(eventId, String(alert.id), String(channel.id),
          channel.provider_type as ProviderType, now)) {
          deliveries++;
        } else {
          queueFailures++;
        }
      }
    }
    return { eventId, duplicate: false, deliveries, queueFailures };
  }

  private async reconcileDuplicate(eventId: string): Promise<{
    eventId: string;
    duplicate: true;
    deliveries: 0;
    queueFailures: 0;
  }> {
    await this.deliveries.requeuePending(eventId);
    return { eventId, duplicate: true, deliveries: 0, queueFailures: 0 };
  }
}

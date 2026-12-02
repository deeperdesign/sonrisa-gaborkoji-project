import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AlertConditions, AuthUser } from '../types';
import { AlertInput, AlertValidator } from './alert-validator';
import { TopicService } from '../topics/topic.service';

export type HydratedAlert = Record<string, unknown> & {
  enabled: boolean;
  conditions: AlertConditions;
  channels: { id: unknown; providerType: unknown; destination: unknown }[];
};

export class AlertAuthorizationError extends Error {}

@Injectable()
export class AlertService {
  constructor(
    private readonly database: DatabaseService,
    private readonly validator: AlertValidator,
    private readonly topics: TopicService
  ) {}

  list(user: AuthUser): HydratedAlert[] {
    const sql = user.role === 'admin'
      ? 'SELECT * FROM alerts WHERE deleted_at IS NULL ORDER BY created_at DESC'
      : 'SELECT * FROM alerts WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC';
    const rows = (user.role === 'admin'
      ? this.database.connection.prepare(sql).all()
      : this.database.connection.prepare(sql).all(user.id)) as Record<string, unknown>[];
    return rows.map((row) => this.hydrate(row, user.role === 'admin'));
  }

  get(id: string, user: AuthUser): HydratedAlert | undefined {
    const sql = user.role === 'admin'
      ? 'SELECT * FROM alerts WHERE id = ? AND deleted_at IS NULL'
      : 'SELECT * FROM alerts WHERE id = ? AND user_id = ? AND deleted_at IS NULL';
    const row = (user.role === 'admin'
      ? this.database.connection.prepare(sql).get(id)
      : this.database.connection.prepare(sql).get(id, user.id)) as Record<string, unknown> | undefined;
    return row ? this.hydrate(row, user.role === 'admin') : undefined;
  }

  create(user: AuthUser, body: Record<string, unknown>): HydratedAlert | undefined {
    if (user.role !== 'user') throw new AlertAuthorizationError('Only users can create alerts');
    const input = this.validator.validate(body, body.channels);
    const topic = this.topics.activeBySlug(input.category);
    if (!topic) throw new Error('Unsupported alert topic');
    const id = randomUUID();
    const now = new Date().toISOString();
    const transaction = this.database.connection.transaction(() => {
      this.database.connection.prepare(
        'INSERT INTO alerts (id,user_id,name,category,topic_id,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
      ).run(id, user.id, input.name, input.category, topic.id, JSON.stringify(input.conditions), 1, now, now);
      this.insertChannels(id, input, now);
    });
    transaction();
    return this.get(id, user);
  }

  update(id: string, user: AuthUser, body: Record<string, unknown>): HydratedAlert | undefined {
    if (user.role === 'admin') {
      const fields = Object.keys(body);
      if (fields.length !== 1 || fields[0] !== 'enabled' || typeof body.enabled !== 'boolean') {
        throw new AlertAuthorizationError('Administrators can only change alert status');
      }
    }
    const current = this.find(id, user, false);
    if (!current) return undefined;
    const input = this.validator.validate(
      { ...current, ...body, conditions: body.conditions ?? current.conditions },
      body.channels ?? current.channels
    );
    const topic = this.topics.activeBySlug(input.category);
    if (!topic) throw new Error('Unsupported alert topic');
    const now = new Date().toISOString();
    this.database.connection.transaction(() => {
      this.database.connection.prepare(
        'UPDATE alerts SET name = ?, category = ?, topic_id = ?, conditions_json = ?, enabled = ?, updated_at = ? WHERE id = ?'
      ).run(input.name, input.category, topic.id, JSON.stringify(input.conditions),
        body.enabled === undefined ? (current.enabled ? 1 : 0) : body.enabled ? 1 : 0, now, id);
      if (body.channels !== undefined) {
        this.database.connection.prepare('DELETE FROM alert_channels WHERE alert_id = ?').run(id);
        this.insertChannels(id, input, now);
      }
    })();
    return this.get(id, user);
  }

  delete(id: string, user: AuthUser): boolean {
    if (user.role === 'admin') throw new AlertAuthorizationError('Administrators cannot delete alerts');
    if (!this.get(id, user)) return false;
    const now = new Date().toISOString();
    this.database.connection.transaction(() => {
      this.database.connection.prepare(
        'UPDATE alerts SET deleted_at = ?, enabled = 0, updated_at = ? WHERE id = ?'
      ).run(now, now, id);
      this.database.connection.prepare(
        'UPDATE alert_channels SET destination = ? WHERE alert_id = ?'
      ).run('[redacted]', id);
    })();
    return true;
  }

  private insertChannels(alertId: string, input: AlertInput, createdAt: string): void {
    const insert = this.database.connection.prepare(
      'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
    );
    for (const channel of input.channels) {
      insert.run(randomUUID(), alertId, channel.providerType, channel.destination, createdAt);
    }
  }

  private hydrate(row: Record<string, unknown>, redactDestinations = false): HydratedAlert {
    const channels = this.database.connection.prepare(
      'SELECT id, provider_type as providerType, destination FROM alert_channels WHERE alert_id = ?'
    ).all(row.id) as { id: unknown; providerType: unknown; destination: unknown }[];
    const projectedChannels = redactDestinations
      ? channels.map((channel) => ({ ...channel, destination: '[redacted]' }))
      : channels;
    return {
      ...row,
      enabled: Boolean(row.enabled),
      conditions: JSON.parse(String(row.conditions_json)) as AlertConditions,
      channels: projectedChannels
    };
  }

  private find(id: string, user: AuthUser, redactDestinations: boolean): HydratedAlert | undefined {
    const sql = user.role === 'admin'
      ? 'SELECT * FROM alerts WHERE id = ? AND deleted_at IS NULL'
      : 'SELECT * FROM alerts WHERE id = ? AND user_id = ? AND deleted_at IS NULL';
    const row = (user.role === 'admin'
      ? this.database.connection.prepare(sql).get(id)
      : this.database.connection.prepare(sql).get(id, user.id)) as Record<string, unknown> | undefined;
    return row ? this.hydrate(row, redactDestinations) : undefined;
  }
}

import { Injectable } from '@nestjs/common';
import { createCipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { config } from '../config';
import { DatabaseService } from '../infrastructure/database/database.service';
import { AuthUser, NormalizedEvent, Topic } from '../types';

type TopicRow = Record<string, unknown> & {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  active: number;
  api_url: string | null;
  poll_interval_seconds: number | null;
  credential_type: 'bearer' | 'api_key' | null;
  credential_ciphertext: string | null;
  demo_event_json: string;
  created_at: string;
  updated_at: string;
};

export class TopicInUseError extends Error {}

@Injectable()
export class TopicService {
  constructor(private readonly database: DatabaseService) {}

  listActive(): Topic[] {
    const rows = this.database.connection.prepare(
      'SELECT * FROM topics WHERE active = 1 AND deleted_at IS NULL ORDER BY name'
    ).all() as TopicRow[];
    return rows.map((row) => this.toTopic(row));
  }

  isActiveSlug(slug: string): boolean {
    return Boolean(this.activeBySlug(slug));
  }

  activeBySlug(slug: string): { id: string; slug: string } | undefined {
    const row = this.database.connection.prepare(
      'SELECT id, slug FROM topics WHERE slug = ? AND active = 1 AND deleted_at IS NULL'
    ).get(slug) as { id: string; slug: string } | undefined;
    return row;
  }

  listAdmin(user: AuthUser): Topic[] {
    this.requireAdmin(user);
    const rows = this.database.connection.prepare(
      'SELECT * FROM topics WHERE deleted_at IS NULL ORDER BY name'
    ).all() as TopicRow[];
    return rows.map((row) => this.toTopic(row, true));
  }

  create(user: AuthUser, body: Record<string, unknown>): Topic {
    this.requireAdmin(user);
    const name = this.requiredText(body.name, 'Topic name');
    const slug = this.slug(body.slug ?? name);
    const description = typeof body.description === 'string' ? body.description.trim() : null;
    const apiUrl = this.optionalUrl(body.apiUrl);
    const pollIntervalSeconds = this.interval(body.pollIntervalSeconds);
    const credentialType = this.credentialType(body.credentialType);
    const credentialCiphertext = this.encryptCredential(body.credentialValue, credentialType);
    const now = new Date().toISOString();
    const id = randomUUID();
    const demoEvent = {
      title: `${name} demo event`,
      summary: `A demo event for ${name} was submitted.`
    };
    try {
      this.database.connection.prepare(
        'INSERT INTO topics (id,slug,name,description,active,api_url,poll_interval_seconds,credential_type,credential_ciphertext,demo_event_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, slug, name, description, 1, apiUrl, pollIntervalSeconds, credentialType,
        credentialCiphertext, JSON.stringify(demoEvent), now, now);
    } catch (error) {
      if (error instanceof Error && error.message.includes('UNIQUE')) {
        throw new Error('Topic slug already exists');
      }
      throw error;
    }
    return this.get(id);
  }

  update(user: AuthUser, id: string, body: Record<string, unknown>): Topic {
    this.requireAdmin(user);
    const current = this.row(id);
    if (!current) throw new Error('Topic not found');
    const name = body.name === undefined ? current.name : this.requiredText(body.name, 'Topic name');
    const slug = body.slug === undefined ? current.slug : this.slug(body.slug);
    const description = body.description === undefined ? current.description : this.optionalText(body.description);
    const apiUrl = body.apiUrl === undefined ? current.api_url : this.optionalUrl(body.apiUrl);
    const interval = body.pollIntervalSeconds === undefined
      ? current.poll_interval_seconds : this.interval(body.pollIntervalSeconds);
    const credentialType = body.credentialType === undefined
      ? current.credential_type : this.credentialType(body.credentialType);
    const credentialCiphertext = credentialType === null
      ? null
      : body.credentialValue === undefined
        ? current.credential_ciphertext
        : this.encryptCredential(body.credentialValue, credentialType);
    const active = body.active === undefined ? current.active : this.boolean(body.active, 'Active');
    const now = new Date().toISOString();
    try {
      this.database.connection.prepare(
        'UPDATE topics SET slug=?,name=?,description=?,active=?,api_url=?,poll_interval_seconds=?,credential_type=?,credential_ciphertext=?,updated_at=? WHERE id=?'
      ).run(slug, name, description, active ? 1 : 0, apiUrl, interval, credentialType,
        credentialCiphertext, now, id);
    } catch (error) {
      if (error instanceof Error && error.message.includes('UNIQUE')) {
        throw new Error('Topic slug already exists');
      }
      throw error;
    }
    return this.get(id);
  }

  delete(user: AuthUser, id: string): void {
    this.requireAdmin(user);
    const topic = this.row(id);
    if (!topic) throw new Error('Topic not found');
    const references = this.database.connection.prepare(
      `SELECT COUNT(*) as count
       FROM alerts
       WHERE deleted_at IS NULL
         AND (topic_id = ? OR (topic_id IS NULL AND category = ?))`
    ).get(topic.id, topic.slug) as { count: number };
    if (references.count > 0) throw new TopicInUseError('Topic is in use by one or more alerts');
    this.database.connection.prepare('DELETE FROM topics WHERE id = ?').run(id);
  }

  async demoEvent(user: AuthUser, id: string): Promise<NormalizedEvent> {
    this.requireAdmin(user);
    const topic = this.row(id);
    if (!topic) throw new Error('Topic not found');
    if (!topic.active) throw new Error('Topic is inactive');
    if (topic.api_url) throw new Error('Demo events are available only when no API URL is configured');
    const fixture = JSON.parse(topic.demo_event_json) as Record<string, unknown>;
    return {
      sourceEventId: `demo-${topic.slug}-${Date.now()}`,
      category: topic.slug,
      title: String(fixture.title),
      summary: String(fixture.summary),
      location: typeof fixture.location === 'string' ? fixture.location : undefined,
      severity: typeof fixture.severity === 'number' ? fixture.severity : undefined,
      symbol: typeof fixture.symbol === 'string' ? fixture.symbol : undefined,
      percentageChange: typeof fixture.percentageChange === 'number' ? fixture.percentageChange : undefined,
      occurredAt: new Date().toISOString()
    };
  }

  private get(id: string): Topic {
    const row = this.row(id);
    if (!row) throw new Error('Topic not found');
    return this.toTopic(row);
  }

  private row(id: string): TopicRow | undefined {
    return this.database.connection.prepare(
      'SELECT * FROM topics WHERE id = ? AND deleted_at IS NULL'
    ).get(id) as TopicRow | undefined;
  }

  private toTopic(row: TopicRow, includeApiUrl = false): Topic {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description ?? undefined,
      ...(includeApiUrl && row.api_url ? { apiUrl: row.api_url } : {}),
      active: Boolean(row.active),
      hasApiUrl: Boolean(row.api_url),
      pollIntervalSeconds: row.poll_interval_seconds ?? undefined,
      credentialType: row.credential_type ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  private requireAdmin(user: AuthUser): void {
    if (user.role !== 'admin') throw new Error('Administrator access required');
  }

  private requiredText(value: unknown, label: string): string {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`);
    return value.trim();
  }

  private optionalText(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string') throw new Error('Description must be text');
    return value.trim() || null;
  }

  private slug(value: unknown): string {
    const text = this.requiredText(value, 'Topic slug');
    const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (!slug) throw new Error('Topic slug is invalid');
    return slug;
  }

  private optionalUrl(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string') throw new Error('API URL must be a URL');
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      return url.toString();
    } catch {
      throw new Error('API URL must be a valid HTTP or HTTPS URL');
    }
  }

  private interval(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const interval = Number(value);
    if (!Number.isInteger(interval) || interval < 10 || interval > 86400) {
      throw new Error('Poll interval must be between 10 and 86400 seconds');
    }
    return interval;
  }

  private credentialType(value: unknown): 'bearer' | 'api_key' | null {
    if (value === null || value === undefined || value === '') return null;
    if (value !== 'bearer' && value !== 'api_key') throw new Error('Unsupported credential type');
    return value;
  }

  private boolean(value: unknown, label: string): boolean {
    if (typeof value !== 'boolean') throw new Error(`${label} must be a boolean`);
    return value;
  }

  private encryptCredential(value: unknown, type: 'bearer' | 'api_key' | null): string | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || !value.trim()) throw new Error('Credential value is required');
    if (!type) throw new Error('Credential type is required');
    if (!config.sourceCredentialKey) {
      throw new Error('SOURCE_CREDENTIAL_KEY must be configured before storing credentials');
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    const encrypted = Buffer.concat([cipher.update(value.trim(), 'utf8'), cipher.final()]);
    return `${iv.toString('base64')}.${cipher.getAuthTag().toString('base64')}.${encrypted.toString('base64')}`;
  }

  private key(): Buffer {
    return createHash('sha256').update(config.sourceCredentialKey ?? '').digest();
  }
}

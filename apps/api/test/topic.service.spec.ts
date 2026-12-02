import { AlertService } from '../src/alerts/alert.service';
import { AlertValidator } from '../src/alerts/alert-validator';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { config } from '../src/config';
import { AuthUser } from '../src/types';
import { TopicInUseError, TopicService } from '../src/topics/topic.service';

describe('TopicService', () => {
  let database: DatabaseService;
  let service: TopicService;
  const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(admin.id, admin.email, 'test', admin.role, new Date().toISOString());
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(user.id, user.email, 'test', user.role, new Date().toISOString());
    service = new TopicService(database);
  });

  afterEach(() => database.connection.close());

  it('seeds the default topics and exposes only safe source metadata', () => {
    expect(service.listActive().map((topic) => topic.slug)).toEqual([
      'breaking_news', 'market_movement', 'natural_disaster'
    ]);
    expect(service.listActive()[0]).toEqual(expect.objectContaining({ hasApiUrl: false }));
    expect(service.listActive()[0]).not.toHaveProperty('credentialValue');
  });

  it('allows administrators to create and update topics', () => {
    const topic = service.create(admin, {
      name: 'Space weather',
      slug: 'space-weather',
      apiUrl: 'https://example.test/events',
      pollIntervalSeconds: 60
    });

    expect(topic).toEqual(expect.objectContaining({
      slug: 'space_weather',
      name: 'Space weather',
      hasApiUrl: true,
      pollIntervalSeconds: 60
    }));
    expect(service.listAdmin(admin).find((candidate) => candidate.id === topic.id)).toEqual(
      expect.objectContaining({ apiUrl: 'https://example.test/events' })
    );
    expect(service.update(admin, topic.id, { active: false }).active).toBe(false);
    expect(service.listActive().some((candidate) => candidate.id === topic.id)).toBe(false);
  });

  it('clears stored credentials when credential type is cleared', () => {
    const previousKey = config.sourceCredentialKey;
    config.sourceCredentialKey = 'integration-source-key';
    try {
      const topic = service.create(admin, {
        name: 'Credentialed topic',
        slug: 'credentialed-topic',
        credentialType: 'bearer',
        credentialValue: 'secret-token'
      });

      service.update(admin, topic.id, { credentialType: null });

      const row = database.connection.prepare(
        'SELECT credential_type, credential_ciphertext FROM topics WHERE id = ?'
      ).get(topic.id) as { credential_type: string | null; credential_ciphertext: string | null };
      expect(row).toEqual({ credential_type: null, credential_ciphertext: null });
    } finally {
      config.sourceCredentialKey = previousKey;
    }
  });

  it('blocks non-admin changes and deletion of topics referenced by alerts', () => {
    expect(() => service.create(user, { name: 'Unauthorized', slug: 'unauthorized' }))
      .toThrow('Administrator access required');
    const alerts = new AlertService(database, new AlertValidator(), service);
    alerts.create(user, {
      name: 'News alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });

    expect(() => service.delete(admin, 'topic-breaking-news')).toThrow(TopicInUseError);
  });

  it('keeps alert references stable when a topic slug changes', () => {
    const alerts = new AlertService(database, new AlertValidator(), service);
    const alert = alerts.create(user, {
      name: 'Stable topic alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
    expect(alert).toBeDefined();

    service.update(admin, 'topic-breaking-news', { slug: 'global_news' });

    const stored = database.connection.prepare(
      'SELECT category, topic_id FROM alerts WHERE id = ?'
    ).get(alert?.id) as { category: string; topic_id: string };
    expect(stored).toEqual({ category: 'breaking_news', topic_id: 'topic-breaking-news' });
    expect(() => service.delete(admin, 'topic-breaking-news')).toThrow(TopicInUseError);
  });

  it('creates a demo event only for active topics without an API URL', async () => {
    await expect(service.demoEvent(admin, 'topic-breaking-news')).resolves.toEqual(
      expect.objectContaining({ category: 'breaking_news', title: 'Breaking news demo' })
    );
    const external = service.create(admin, { name: 'External', slug: 'external', apiUrl: 'https://example.test' });
    await expect(service.demoEvent(admin, external.id)).rejects.toThrow(
      'Demo events are available only when no API URL is configured'
    );
  });
});

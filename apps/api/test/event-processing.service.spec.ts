import { AlertService } from '../src/alerts/alert.service';
import { AlertValidator } from '../src/alerts/alert-validator';
import { EventProcessingService } from '../src/events/event-processing.service';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { AuthUser, NormalizedEvent } from '../src/types';
import { TopicService } from '../src/topics/topic.service';
import { NormalizedEventValidator } from '../src/events/normalized-event.validator';

describe('EventProcessingService', () => {
  let database: DatabaseService;
  let deliveries: { enqueue: jest.Mock; requeuePending: jest.Mock };
  let service: EventProcessingService;
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };
  const event: NormalizedEvent = {
    sourceEventId: 'source-1',
    category: 'natural_disaster',
    title: 'Earthquake detected',
    summary: 'A significant earthquake was reported.',
    location: 'Iceland',
    severity: 4,
    occurredAt: '2026-12-02T16:00:00.000Z'
  };

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(user.id, user.email, 'test', user.role, new Date().toISOString());
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(admin.id, admin.email, 'test', admin.role, new Date().toISOString());
    const alerts = new AlertService(database, new AlertValidator(), new TopicService(database));
    alerts.create(user, {
      name: 'Earthquake alert',
      category: 'natural_disaster',
      conditions: { keywords: ['earthquake'], location: 'Iceland', minSeverity: 3 },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
    deliveries = {
      enqueue: jest.fn().mockResolvedValue(true),
      requeuePending: jest.fn().mockResolvedValue(0)
    };
    service = new EventProcessingService(database, deliveries as never, new NormalizedEventValidator());
  });

  afterEach(() => database.connection.close());

  it('persists matching events and enqueues one delivery per matching channel', async () => {
    await expect(service.ingest(admin, event)).resolves.toEqual({
      eventId: expect.any(String),
      duplicate: false,
      deliveries: 1,
      queueFailures: 0
    });

    expect(deliveries.enqueue).toHaveBeenCalledTimes(1);
    expect(database.connection.prepare('SELECT matched FROM alert_matches').get()).toEqual({ matched: 1 });
  });

  it('delivers the natural-disaster demo event to an earthquake subscription', async () => {
    const demoEvent = await new TopicService(database).demoEvent(admin, 'topic-natural-disaster');

    await expect(service.ingest(admin, demoEvent)).resolves.toEqual({
      eventId: expect.any(String),
      duplicate: false,
      deliveries: 1,
      queueFailures: 0
    });
    expect(deliveries.enqueue).toHaveBeenCalledTimes(1);
  });

  it('does not deliver events through legacy administrator-owned alerts', async () => {
    const now = new Date().toISOString();
    const adminAlertId = 'admin-alert';
    const adminChannelId = 'admin-channel';
    database.connection.prepare(
      'INSERT INTO alerts (id,user_id,name,category,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
    ).run(adminAlertId, admin.id, 'Legacy admin alert', 'natural_disaster',
      JSON.stringify({ keywords: ['earthquake'] }), 1, now, now);
    database.connection.prepare(
      'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
    ).run(adminChannelId, adminAlertId, 'email', 'demo@example.com', now);

    await expect(service.ingest(admin, event)).resolves.toEqual({
      eventId: expect.any(String),
      duplicate: false,
      deliveries: 1,
      queueFailures: 0
    });

    expect(deliveries.enqueue).toHaveBeenCalledTimes(1);
    expect(deliveries.enqueue).toHaveBeenCalledWith(
      expect.any(String),
      expect.not.stringMatching(/^admin-alert$/),
      expect.not.stringMatching(/^admin-channel$/),
      'email',
      expect.any(String)
    );
  });

  it('does not process a duplicate source event twice', async () => {
    const first = await service.ingest(admin, event);
    const second = await service.ingest(admin, event);

    expect(second).toEqual({ eventId: first.eventId, duplicate: true, deliveries: 0, queueFailures: 0 });
    expect(deliveries.enqueue).toHaveBeenCalledTimes(1);
    expect(deliveries.requeuePending).toHaveBeenCalledWith(first.eventId);
    expect(database.connection.prepare('SELECT COUNT(*) AS count FROM events').get()).toEqual({ count: 1 });
  });

  it('reports queue submission failures while retaining the delivery intent', async () => {
    deliveries.enqueue.mockResolvedValueOnce(false);

    await expect(service.ingest(admin, event)).resolves.toEqual({
      eventId: expect.any(String),
      duplicate: false,
      deliveries: 0,
      queueFailures: 1
    });
  });

  it('rejects event ingestion from non-administrators', async () => {
    await expect(service.ingest(user, event)).rejects.toThrow('Administrator access required');
    expect(database.connection.prepare('SELECT COUNT(*) AS count FROM events').get()).toEqual({ count: 0 });
  });
});

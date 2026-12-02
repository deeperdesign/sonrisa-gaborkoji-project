import { AlertAuthorizationError, AlertService } from '../src/alerts/alert.service';
import { AlertValidator } from '../src/alerts/alert-validator';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { AuthUser } from '../src/types';
import { TopicService } from '../src/topics/topic.service';

describe('AlertService', () => {
  let database: DatabaseService;
  let service: AlertService;
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const otherUser: AuthUser = { id: 'user-2', email: 'other@example.com', role: 'user' };
  const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(user.id, user.email, 'test', user.role, new Date().toISOString());
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(otherUser.id, otherUser.email, 'test', otherUser.role, new Date().toISOString());
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(admin.id, admin.email, 'test', admin.role, new Date().toISOString());
    service = new AlertService(database, new AlertValidator(), new TopicService(database));
  });

  afterEach(() => database.connection.close());

  it('creates and hydrates an alert with its channels', () => {
    const alert = service.create(user, {
      name: '  Storm alert ',
      category: 'natural_disaster',
      conditions: { keywords: ['storm'] },
      channels: [{ providerType: 'email', destination: ' user@example.com ' }]
    });

    expect(alert).toEqual(expect.objectContaining({
      user_id: user.id,
      name: 'Storm alert',
      enabled: true,
      conditions: { keywords: ['storm'] }
    }));
    expect(alert?.channels).toEqual([
      expect.objectContaining({ providerType: 'email', destination: 'user@example.com' })
    ]);
  });

  it('enforces ownership for reads, updates, and deletes while allowing admin reads', () => {
    const alert = service.create(user, {
      name: 'Private alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'slack', destination: 'https://hooks.slack.com/services/test' }]
    });
    const id = String(alert?.id);

    expect(service.get(id, otherUser)).toBeUndefined();
    expect(service.update(id, otherUser, { name: 'Hijacked' })).toBeUndefined();
    expect(service.delete(id, otherUser)).toBe(false);
    expect(service.list(admin)).toHaveLength(1);
    expect(service.list(admin)[0].channels).toEqual([
      expect.objectContaining({ providerType: 'slack', destination: '[redacted]' })
    ]);
    expect(service.get(id, user)?.channels).toEqual([
      expect.objectContaining({ providerType: 'slack', destination: 'https://hooks.slack.com/services/test' })
    ]);
    expect(service.delete(id, user)).toBe(true);
    expect(service.get(id, user)).toBeUndefined();
    expect(service.list(admin)).toHaveLength(0);
    expect(database.connection.prepare('SELECT destination, enabled FROM alert_channels c JOIN alerts a ON a.id = c.alert_id WHERE a.id = ?').get(id))
      .toEqual({ destination: '[redacted]', enabled: 0 });
  });

  it('updates alert fields and replaces channels when supplied', () => {
    const alert = service.create(user, {
      name: 'Market alert',
      category: 'market_movement',
      conditions: { symbol: 'ACME' },
      channels: [{ providerType: 'email', destination: 'old@example.com' }]
    });

    const updated = service.update(String(alert?.id), user, {
      name: 'Updated market alert',
      enabled: false,
      channels: [{ providerType: 'slack', destination: 'https://hooks.slack.com/services/new' }]
    });

    expect(updated).toEqual(expect.objectContaining({ name: 'Updated market alert', enabled: false }));
    expect(updated?.channels).toEqual([
      expect.objectContaining({ providerType: 'slack', destination: 'https://hooks.slack.com/services/new' })
    ]);
  });

  it('prevents administrators from creating or deleting alerts', () => {
    expect(() => service.create(admin, {
      name: 'Admin alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'email', destination: 'admin@example.com' }]
    })).toThrow(AlertAuthorizationError);

    const alert = service.create(user, {
      name: 'User alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
    expect(() => service.delete(String(alert?.id), admin)).toThrow(AlertAuthorizationError);
  });

  it('limits administrators to enabling or disabling existing alerts', () => {
    const alert = service.create(user, {
      name: 'User alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });

    expect(() => service.update(String(alert?.id), admin, { name: 'Renamed' }))
      .toThrow(AlertAuthorizationError);
    expect(service.update(String(alert?.id), admin, { enabled: false }))
      .toEqual(expect.objectContaining({ enabled: false }));
  });
});

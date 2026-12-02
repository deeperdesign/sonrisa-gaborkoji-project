import { NotificationDeliveryService } from '../src/notifications/notification-delivery.service';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { AuthUser } from '../src/types';

describe('delivery history visibility', () => {
  let database: DatabaseService;
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    const now = new Date().toISOString();
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(user.id, user.email, 'test', user.role, now);
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run(admin.id, admin.email, 'test', admin.role, now);
    database.connection.prepare(
      'INSERT INTO alerts (id,user_id,name,category,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
    ).run('alert-1', user.id, 'User alert', 'breaking_news', '{"keywords":["news"]}', 1, now, now);
    database.connection.prepare(
      'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
    ).run('channel-1', 'alert-1', 'email', 'user@example.com', now);
    database.connection.prepare(
      'INSERT INTO events (id,source_event_id,category,title,summary,occurred_at,received_at) VALUES (?,?,?,?,?,?,?)'
    ).run('event-1', 'source-1', 'breaking_news', 'News', 'Summary', now, now);
    database.connection.prepare(
      'INSERT INTO notification_deliveries (id,event_id,alert_id,channel_id,provider_type,status,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run('delivery-1', 'event-1', 'alert-1', 'channel-1', 'email', 'succeeded', 'event-1:alert-1:channel-1', now, now);
  });

  afterEach(() => database.connection.close());

  function service(): NotificationDeliveryService {
    const instance = Object.create(NotificationDeliveryService.prototype) as NotificationDeliveryService;
    Object.defineProperty(instance, 'database', { value: database });
    return instance;
  }

  it('hides user-cleared history from the user but not from admin', () => {
    const deliveryService = service();

    expect(deliveryService.clearHistory(user)).toBe(1);
    expect(deliveryService.list(user)).toHaveLength(0);
    expect(deliveryService.list(admin)).toHaveLength(1);
  });

  it('hides admin-cleared history from admin but not from the user', () => {
    const deliveryService = service();

    expect(deliveryService.clearHistory(admin)).toBe(1);
    expect(deliveryService.list(admin)).toHaveLength(0);
    expect(deliveryService.list(user)).toHaveLength(1);
  });
});

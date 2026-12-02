import { DatabaseService } from '../src/infrastructure/database/database.service';
import { createDatabase } from '../src/infrastructure/database/schema';
import { NotificationDeliveryService } from '../src/notifications/notification-delivery.service';
import { ProviderRegistry } from '../src/notifications/provider-registry';
import { DeliveryUpdatePublisher } from '../src/notifications/delivery-update.publisher';

type DeliveryWorker = {
  process(deliveryId: string): Promise<void>;
};

describe('NotificationDeliveryService worker paths', () => {
  let database: DatabaseService;
  let service: NotificationDeliveryService;
  let queue: { add: jest.Mock };
  let provider: { deliver: jest.Mock };
  let updates: { publish: jest.Mock };
  const now = '2026-12-02T17:00:00.000Z';

  beforeEach(() => {
    database = { connection: createDatabase(':memory:') } as DatabaseService;
    database.connection.prepare(
      'INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)'
    ).run('user-1', 'user@example.com', 'test', 'user', now);
    database.connection.prepare(
      'INSERT INTO alerts (id,user_id,name,category,conditions_json,enabled,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
    ).run('alert-1', 'user-1', 'News alert', 'breaking_news', '{"keywords":["news"]}', 1, now, now);
    database.connection.prepare(
      'INSERT INTO alert_channels (id,alert_id,provider_type,destination,created_at) VALUES (?,?,?,?,?)'
    ).run('channel-1', 'alert-1', 'email', 'user@example.com', now);
    database.connection.prepare(
      'INSERT INTO events (id,source_event_id,category,title,summary,occurred_at,received_at) VALUES (?,?,?,?,?,?,?)'
    ).run('event-1', 'source-1', 'breaking_news', 'News', 'Summary', now, now);

    queue = { add: jest.fn().mockResolvedValue(undefined) };
    provider = { deliver: jest.fn() };
    updates = { publish: jest.fn() };
    service = Object.create(NotificationDeliveryService.prototype) as NotificationDeliveryService;
    Object.defineProperties(service, {
      database: { value: database, writable: true },
      providers: { value: { get: jest.fn().mockReturnValue(provider) } as unknown as ProviderRegistry, writable: true },
      updates: { value: updates as unknown as DeliveryUpdatePublisher, writable: true },
      queue: { value: queue, writable: true }
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    database.connection.close();
  });

  function insertPendingDelivery(): void {
    database.connection.prepare(
      'INSERT INTO notification_deliveries (id,event_id,alert_id,channel_id,provider_type,status,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run('delivery-1', 'event-1', 'alert-1', 'channel-1', 'email', 'pending',
      'event-1:alert-1:channel-1', now, now);
  }

  it('persists successful provider results and publishes a safe update', async () => {
    insertPendingDelivery();
    provider.deliver.mockResolvedValue({
      status: 'succeeded',
      provider: 'email',
      timestamp: now,
      externalMessageId: 'message-1',
      transient: false
    });

    await (service as unknown as DeliveryWorker).process('delivery-1');

    expect(database.connection.prepare('SELECT status, external_message_id FROM notification_deliveries WHERE id = ?')
      .get('delivery-1')).toEqual({ status: 'succeeded', external_message_id: 'message-1' });
    expect(database.connection.prepare('SELECT attempt_number FROM delivery_attempts WHERE delivery_id = ?')
      .get('delivery-1')).toEqual({ attempt_number: 1 });
    expect(updates.publish).toHaveBeenCalledWith(expect.objectContaining({
      deliveryId: 'delivery-1',
      status: 'succeeded',
      userId: 'user-1'
    }));
  });

  it('records transient attempts and allows a later retry to succeed', async () => {
    insertPendingDelivery();
    provider.deliver
      .mockResolvedValueOnce({ status: 'failed', provider: 'email', timestamp: now, errorDetails: 'timeout', transient: true })
      .mockResolvedValueOnce({ status: 'failed', provider: 'email', timestamp: now, errorDetails: 'timeout', transient: true })
      .mockResolvedValueOnce({ status: 'succeeded', provider: 'email', timestamp: now, transient: false });

    await expect((service as unknown as DeliveryWorker).process('delivery-1')).rejects.toThrow('timeout');
    await expect((service as unknown as DeliveryWorker).process('delivery-1')).rejects.toThrow('timeout');
    await expect((service as unknown as DeliveryWorker).process('delivery-1')).resolves.toBeUndefined();

    expect(database.connection.prepare('SELECT status FROM notification_deliveries WHERE id = ?')
      .get('delivery-1')).toEqual({ status: 'succeeded' });
    expect(database.connection.prepare('SELECT COUNT(*) AS count FROM delivery_attempts WHERE delivery_id = ?')
      .get('delivery-1')).toEqual({ count: 3 });
  });

  it('records provider exceptions instead of leaving deliveries pending', async () => {
    insertPendingDelivery();
    provider.deliver.mockRejectedValue(new Error('provider connection reset'));

    await expect((service as unknown as DeliveryWorker).process('delivery-1'))
      .rejects.toThrow('provider connection reset');

    expect(database.connection.prepare('SELECT status, error_details FROM notification_deliveries WHERE id = ?')
      .get('delivery-1')).toEqual({
        status: 'failed',
        error_details: 'provider connection reset'
      });
    expect(database.connection.prepare('SELECT status, error_details FROM delivery_attempts WHERE delivery_id = ?')
      .get('delivery-1')).toEqual({
        status: 'failed',
        error_details: 'provider connection reset'
      });
  });

  it('leaves a pending row recoverable when queue submission fails', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation();
    queue.add.mockRejectedValueOnce(new Error('Redis unavailable'));

    await expect(service.enqueue('event-1', 'alert-1', 'channel-1', 'email', now)).resolves.toBe(false);
    expect(database.connection.prepare('SELECT status FROM notification_deliveries')
      .all()).toEqual([{ status: 'pending' }]);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('remains pending for recovery'),
      expect.any(Error)
    );

    queue.add.mockResolvedValueOnce(undefined);
    await expect(service.requeuePending('event-1')).resolves.toBe(1);
    expect(queue.add).toHaveBeenLastCalledWith('deliver', expect.anything(), expect.objectContaining({
      jobId: 'event-1:alert-1:channel-1',
      attempts: 3
    }));
  });

  it('does not fail when a queued delivery row no longer exists', async () => {
    await expect((service as unknown as DeliveryWorker).process('missing-delivery')).resolves.toBeUndefined();
    expect(provider.deliver).not.toHaveBeenCalled();
  });
});

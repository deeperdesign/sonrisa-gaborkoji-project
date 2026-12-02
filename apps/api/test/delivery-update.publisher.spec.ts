import { AuthUser } from '../src/types';
import { DeliveryUpdatePublisher } from '../src/notifications/delivery-update.publisher';

describe('DeliveryUpdatePublisher', () => {
  const user: AuthUser = { id: 'user-1', email: 'user@example.com', role: 'user' };
  const otherUser: AuthUser = { id: 'user-2', email: 'other@example.com', role: 'user' };
  const update = {
    deliveryId: 'delivery-1',
    alertId: 'alert-1',
    userId: 'user-1',
    status: 'succeeded' as const,
    providerType: 'email' as const,
    updatedAt: '2026-12-02T16:50:00.000Z'
  };

  it('publishes only matching user updates and removes internal user id', () => {
    const publisher = new DeliveryUpdatePublisher();
    const received: unknown[] = [];
    const subscription = publisher.subscribe(user).subscribe((event) => received.push(event));

    publisher.publish(update);
    publisher.publish({ ...update, deliveryId: 'delivery-2', userId: 'user-2' });

    expect(received).toEqual([{
      type: 'delivery.updated',
      id: 'delivery-1',
      data: {
        deliveryId: 'delivery-1',
        alertId: 'alert-1',
        status: 'succeeded',
        providerType: 'email',
        updatedAt: '2026-12-02T16:50:00.000Z'
      }
    }]);
    subscription.unsubscribe();
  });

  it('allows administrators to receive operational updates', () => {
    const publisher = new DeliveryUpdatePublisher();
    const received: unknown[] = [];
    const admin: AuthUser = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };
    const subscription = publisher.subscribe(admin).subscribe((event) => received.push(event));

    publisher.publish(update);

    expect(received).toHaveLength(1);
    subscription.unsubscribe();
  });
});

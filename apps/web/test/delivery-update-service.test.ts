import { describe, expect, it, vi } from 'vitest';
import { DeliveryUpdateService } from '../src/services/delivery-update.service';

class FakeEventSource {
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readonly listeners = new Map<string, EventListener>();
  closed = false;

  addEventListener(type: string, listener: EventListener): void {
    this.listeners.set(type, listener);
  }

  removeEventListener(type: string): void {
    this.listeners.delete(type);
  }

  close(): void {
    this.closed = true;
  }

  emit(type: string, data: string): void {
    this.listeners.get(type)?.({ data } as MessageEvent<string>);
  }
}

describe('DeliveryUpdateService', () => {
  it('subscribes with credentials, forwards updates, and cleans up', () => {
    const stream = new FakeEventSource();
    const onUpdate = vi.fn();
    const service = new DeliveryUpdateService(
      'http://api.test/events/deliveries',
      vi.fn(() => stream as unknown as EventSource)
    );

    const unsubscribe = service.subscribe({ onUpdate });
    stream.emit('delivery.updated', JSON.stringify({
      deliveryId: 'delivery-1',
      alertId: 'alert-1',
      status: 'succeeded',
      providerType: 'email',
      updatedAt: '2026-12-02T16:50:00.000Z'
    }));

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ deliveryId: 'delivery-1' }));
    unsubscribe();
    expect(stream.closed).toBe(true);
    expect(stream.listeners.size).toBe(0);
  });

  it('reports malformed events without crashing the subscription', () => {
    const stream = new FakeEventSource();
    const onError = vi.fn();
    const service = new DeliveryUpdateService(
      'http://api.test/events/deliveries',
      () => stream as unknown as EventSource
    );

    service.subscribe({ onUpdate: vi.fn(), onError });
    stream.emit('delivery.updated', '{invalid');

    expect(onError).toHaveBeenCalledOnce();
  });
});

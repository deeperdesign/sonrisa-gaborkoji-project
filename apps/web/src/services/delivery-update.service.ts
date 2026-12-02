export interface DeliveryUpdate {
  deliveryId: string;
  alertId: string;
  status: string;
  providerType: string;
  updatedAt: string;
}

interface SubscriptionHandlers {
  onUpdate: (update: DeliveryUpdate) => void;
  onOpen?: () => void;
  onError?: () => void;
}

export class DeliveryUpdateService {
  constructor(
    private readonly streamUrl: string,
    private readonly eventSourceFactory: (url: string, options: EventSourceInit) => EventSource =
      (url, options) => new EventSource(url, options)
  ) {}

  subscribe(handlers: SubscriptionHandlers): () => void {
    const stream = this.eventSourceFactory(this.streamUrl, { withCredentials: true });
    const handleUpdate = (event: MessageEvent<string>) => {
      try {
        handlers.onUpdate(JSON.parse(event.data) as DeliveryUpdate);
      } catch {
        handlers.onError?.();
      }
    };
    stream.onopen = () => handlers.onOpen?.();
    stream.onerror = () => handlers.onError?.();
    stream.addEventListener('delivery.updated', handleUpdate);
    return () => {
      stream.removeEventListener('delivery.updated', handleUpdate);
      stream.close();
    };
  }
}

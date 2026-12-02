import { ApiClient } from '../api/api-client';
import { Alert, AlertDraft, Delivery, User } from '../types';

export class AlertService {
  constructor(private readonly api: ApiClient) {}

  list(): Promise<Alert[]> {
    return this.api.request<Alert[]>('/alerts');
  }

  create(draft: AlertDraft): Promise<Alert> {
    return this.api.request<Alert>('/alerts', {
      method: 'POST',
      body: JSON.stringify({
        name: draft.name.trim(),
        category: draft.category,
        conditions: { keywords: [draft.keyword.trim()] },
        channels: [{ providerType: draft.providerType, destination: draft.destination.trim() }]
      })
    });
  }

  delete(id: string): Promise<void> {
    return this.api.request<void>(`/alerts/${id}`, { method: 'DELETE' });
  }

  listDeliveries(): Promise<Delivery[]> {
    return this.api.request<Delivery[]>('/deliveries');
  }

  clearDeliveryHistory(): Promise<{ status: string; hidden: number }> {
    return this.api.request<{ status: string; hidden: number }>('/deliveries/history', { method: 'DELETE' });
  }

  async loadDashboard(): Promise<{
    user: User;
    alerts: Alert[];
    deliveries: Delivery[];
  }> {
    const user = await this.api.request<User>('/me');
    const [alerts, deliveries] = await Promise.all([
      user.role === 'user' ? this.list() : Promise.resolve([]),
      this.listDeliveries()
    ]);
    return { user, alerts, deliveries };
  }
}

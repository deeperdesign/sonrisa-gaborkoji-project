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

  listDeliveries(): Promise<Delivery[]> {
    return this.api.request<Delivery[]>('/deliveries');
  }

  submitDemoEvent(): Promise<void> {
    return this.api.request('/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        sourceEventId: `demo-${Date.now()}`,
        category: 'natural_disaster',
        title: 'Earthquake detected',
        summary: 'A significant earthquake was reported.',
        location: 'Iceland',
        severity: 4,
        occurredAt: new Date().toISOString()
      })
    }).then(() => undefined);
  }

  async loadDashboard(): Promise<{
    user: User;
    alerts: Alert[];
    deliveries: Delivery[];
  }> {
    const [user, alerts, deliveries] = await Promise.all([
      this.api.request<User>('/me'),
      this.list(),
      this.listDeliveries()
    ]);
    return { user, alerts, deliveries };
  }
}

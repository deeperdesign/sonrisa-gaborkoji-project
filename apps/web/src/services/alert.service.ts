import { ApiClient } from '../api/api-client';
import { Alert, AlertDraft, Delivery, User } from '../types';

export class AlertService {
  constructor(private readonly api: ApiClient) {}

  list(token: string): Promise<Alert[]> {
    return this.api.request<Alert[]>('/alerts', token);
  }

  create(token: string, draft: AlertDraft): Promise<Alert> {
    return this.api.request<Alert>('/alerts', token, {
      method: 'POST',
      body: JSON.stringify({
        name: draft.name.trim(),
        category: draft.category,
        conditions: { keywords: [draft.keyword.trim()] },
        channels: [{ providerType: draft.providerType, destination: draft.destination.trim() }]
      })
    });
  }

  listDeliveries(token: string): Promise<Delivery[]> {
    return this.api.request<Delivery[]>('/deliveries', token);
  }

  submitDemoEvent(token: string): Promise<void> {
    return this.api.request('/admin/events', token, {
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

  async loadDashboard(token: string): Promise<{
    user: User;
    alerts: Alert[];
    deliveries: Delivery[];
  }> {
    const [user, alerts, deliveries] = await Promise.all([
      this.api.request<User>('/me', token),
      this.list(token),
      this.listDeliveries(token)
    ]);
    return { user, alerts, deliveries };
  }
}

import { ApiClient } from '../api/api-client';
import { AdminEvent, AdminMatch, AdminUser, Alert, AlertDraft, Delivery, User } from '../types';

export class AlertService {
  constructor(private readonly api: ApiClient) {}

  list(): Promise<Alert[]> {
    return this.api.request<Alert[]>('/alerts');
  }

  listAdminAlerts(): Promise<Alert[]> {
    return this.api.request<Alert[]>('/admin/alerts');
  }

  listAdminUsers(): Promise<AdminUser[]> {
    return this.api.request<AdminUser[]>('/admin/users');
  }

  listAdminEvents(): Promise<AdminEvent[]> {
    return this.api.request<AdminEvent[]>('/admin/events');
  }

  listAdminMatches(): Promise<AdminMatch[]> {
    return this.api.request<AdminMatch[]>('/admin/matches');
  }

  create(draft: AlertDraft): Promise<Alert> {
    return this.save('/alerts', 'POST', draft);
  }

  update(id: string, draft: AlertDraft): Promise<Alert> {
    return this.save(`/alerts/${id}`, 'PATCH', draft);
  }

  setEnabled(id: string, enabled: boolean): Promise<Alert> {
    return this.api.request<Alert>(`/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled })
    });
  }

  private save(path: string, method: 'POST' | 'PATCH', draft: AlertDraft): Promise<Alert> {
    return this.api.request<Alert>(path, {
      method,
      body: JSON.stringify({
        name: draft.name.trim(),
        category: draft.category,
        conditions: draft.conditions ?? { keywords: [draft.keyword.trim()] },
        channels: (draft.channels ?? [{ providerType: draft.providerType, destination: draft.destination }])
          .map((channel) => ({ providerType: channel.providerType, destination: channel.destination.trim() }))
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

  async loadDashboard(currentUser?: User): Promise<{
    user: User;
    alerts: Alert[];
    deliveries: Delivery[];
  }> {
    const user = currentUser ?? await this.api.request<User>('/me');
    const [alerts, deliveries] = await Promise.all([
      user.role === 'user' ? this.list() : Promise.resolve([]),
      this.listDeliveries()
    ]);
    return { user, alerts, deliveries };
  }
}

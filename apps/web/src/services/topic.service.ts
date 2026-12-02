import { ApiClient } from '../api/api-client';
import { Topic } from '../types';

export interface TopicDraft {
  name: string;
  slug: string;
  description: string;
  apiUrl: string;
  pollIntervalSeconds: string;
  credentialType: '' | 'bearer' | 'api_key';
  credentialValue: string;
  active: boolean;
}

export class TopicService {
  constructor(private readonly api: ApiClient) {}

  list(): Promise<Topic[]> {
    return this.api.request<Topic[]>('/topics');
  }

  listAdmin(): Promise<Topic[]> {
    return this.api.request<Topic[]>('/admin/topics');
  }

  create(draft: TopicDraft): Promise<Topic> {
    return this.api.request<Topic>('/admin/topics', {
      method: 'POST',
      body: JSON.stringify(this.toRequest(draft))
    });
  }

  update(id: string, draft: TopicDraft): Promise<Topic> {
    return this.api.request<Topic>(`/admin/topics/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(this.toRequest(draft))
    });
  }

  delete(id: string): Promise<void> {
    return this.api.request<void>(`/admin/topics/${id}`, { method: 'DELETE' });
  }

  demo(id: string): Promise<{ eventId: string; duplicate: boolean; deliveries: number }> {
    return this.api.request(`/admin/topics/${id}/demo`, { method: 'POST' });
  }

  private toRequest(draft: TopicDraft): Record<string, unknown> {
    return {
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim() || undefined,
      apiUrl: draft.apiUrl.trim() || undefined,
      pollIntervalSeconds: draft.pollIntervalSeconds.trim() || undefined,
      credentialType: draft.credentialType || undefined,
      credentialValue: draft.credentialValue || undefined,
      active: draft.active
    };
  }
}

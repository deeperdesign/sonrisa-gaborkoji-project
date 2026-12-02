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

  demo(id: string): Promise<{ eventId: string; duplicate: boolean; deliveries: number; queueFailures: number }> {
    return this.api.request(`/admin/topics/${id}/demo`, { method: 'POST' });
  }

  private toRequest(draft: TopicDraft): Record<string, unknown> {
    const pollIntervalSeconds = draft.pollIntervalSeconds.trim();
    return {
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim() || undefined,
      apiUrl: draft.apiUrl.trim() || null,
      pollIntervalSeconds: pollIntervalSeconds ? Number(pollIntervalSeconds) : null,
      credentialType: draft.credentialType || null,
      credentialValue: draft.credentialValue || undefined,
      active: draft.active
    };
  }
}

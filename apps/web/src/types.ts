export type Role = 'user' | 'admin';
export type Category = string;
export type ProviderType = 'email' | 'slack';

export interface User {
  id: string;
  email: string;
  role: Role;
}

export interface Alert {
  id: string;
  name: string;
  category: Category;
  enabled: boolean;
  conditions: Record<string, unknown>;
  channels: { providerType: ProviderType; destination: string }[];
}

export interface Delivery {
  id: string;
  alert_name: string;
  topic_name: string;
  provider_type: ProviderType;
  channel: ProviderType;
  status: 'pending' | 'succeeded' | 'failed' | 'retry_pending';
  timestamp: string;
  error_details?: string;
}

export interface LoginResponse {
  user: User;
}

export interface AlertDraft {
  name: string;
  category: Category;
  keyword: string;
  providerType: ProviderType;
  destination: string;
  channels?: { providerType: ProviderType; destination: string }[];
  conditions?: Record<string, unknown>;
}

export interface AdminUser {
  id: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AdminEvent {
  id: string;
  source_event_id: string;
  category: Category;
  title: string;
  summary: string;
  occurred_at: string;
  received_at: string;
  matchCount: number;
  deliveryCount: number;
}

export interface AdminMatch {
  id: string;
  eventId: string;
  alertId: string;
  eventTitle: string;
  eventCategory: Category;
  alertName: string;
  ownerEmail: string;
  matched: number;
  reason: string;
  createdAt: string;
}

export interface Topic {
  id: string;
  slug: string;
  name: string;
  description?: string;
  apiUrl?: string;
  active: boolean;
  hasApiUrl: boolean;
  pollIntervalSeconds?: number;
  credentialType?: 'bearer' | 'api_key';
  createdAt: string;
  updatedAt: string;
}

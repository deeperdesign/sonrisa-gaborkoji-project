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

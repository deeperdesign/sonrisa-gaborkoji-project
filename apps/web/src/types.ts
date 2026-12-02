export type Role = 'user' | 'admin';
export type Category = 'breaking_news' | 'market_movement' | 'natural_disaster';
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
  provider_type: ProviderType;
  status: 'pending' | 'succeeded' | 'failed' | 'retry_pending';
  error_details?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export interface AlertDraft {
  name: string;
  category: Category;
  keyword: string;
  providerType: ProviderType;
  destination: string;
}

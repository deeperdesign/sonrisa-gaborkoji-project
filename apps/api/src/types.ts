export type Role = 'user' | 'admin';
export type Category = string;
export type ProviderType = 'email' | 'slack';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

export interface AlertConditions {
  keywords?: string[];
  location?: string;
  minSeverity?: number;
  symbol?: string;
  minPercentageChange?: number;
}

export interface NormalizedEvent {
  sourceEventId: string;
  category: Category;
  title: string;
  summary: string;
  location?: string;
  severity?: number;
  symbol?: string;
  percentageChange?: number;
  occurredAt: string;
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

export interface DeliveryMessage {
  subject: string;
  body: string;
  eventId: string;
  alertId: string;
}

export interface DeliveryUpdate {
  deliveryId: string;
  alertId: string;
  userId: string;
  status: 'pending' | 'succeeded' | 'failed' | 'retry_pending';
  providerType: ProviderType;
  updatedAt: string;
}

export interface DeliveryResult {
  status: 'succeeded' | 'failed' | 'retry_pending';
  provider: ProviderType;
  timestamp: string;
  errorDetails?: string;
  externalMessageId?: string;
  transient: boolean;
}

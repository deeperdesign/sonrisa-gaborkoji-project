import { DeliveryMessage, DeliveryResult, ProviderType } from '../types';

export interface NotificationProvider {
  readonly type: ProviderType;
  deliver(destination: string, message: DeliveryMessage): Promise<DeliveryResult>;
}

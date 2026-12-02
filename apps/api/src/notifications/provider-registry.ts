import { Injectable } from '@nestjs/common';
import { ProviderType } from '../types';
import { NotificationProvider } from './notification-provider';
import { EmailProvider } from './providers/email.provider';
import { SlackProvider } from './providers/slack.provider';

@Injectable()
export class ProviderRegistry {
  private readonly providers = new Map<ProviderType, NotificationProvider>();

  constructor() {
    this.register(new EmailProvider());
    this.register(new SlackProvider());
  }

  register(provider: NotificationProvider): void {
    this.providers.set(provider.type, provider);
  }

  get(type: ProviderType): NotificationProvider {
    const provider = this.providers.get(type);
    if (!provider) throw new Error(`Unsupported notification provider: ${type}`);
    return provider;
  }
}

import nodemailer from 'nodemailer';
import { config } from './config';
import { DeliveryMessage, DeliveryResult, ProviderType } from './types';

export interface NotificationProvider {
  readonly type: ProviderType;
  deliver(destination: string, message: DeliveryMessage): Promise<DeliveryResult>;
}

export class EmailProvider implements NotificationProvider {
  readonly type = 'email' as const;

  async deliver(destination: string, message: DeliveryMessage): Promise<DeliveryResult> {
    const timestamp = new Date().toISOString();
    if (config.providerMode === 'local') {
      return {
        status: 'succeeded',
        provider: this.type,
        timestamp,
        externalMessageId: `local-email-${message.eventId}-${message.alertId}`,
        transient: false
      };
    }
    try {
      const transport = nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpPort === 465,
        auth: { user: config.smtpUser, pass: config.smtpPassword }
      });
      const result = await transport.sendMail({
        from: config.emailFrom,
        to: destination,
        subject: message.subject,
        text: message.body
      });
      return {
        status: 'succeeded',
        provider: this.type,
        timestamp,
        externalMessageId: result.messageId,
        transient: false
      };
    } catch (error) {
      return {
        status: 'failed',
        provider: this.type,
        timestamp,
        errorDetails: error instanceof Error ? error.message : 'Email provider failed',
        transient: true
      };
    }
  }
}

export class SlackProvider implements NotificationProvider {
  readonly type = 'slack' as const;

  async deliver(destination: string, message: DeliveryMessage): Promise<DeliveryResult> {
    const timestamp = new Date().toISOString();
    if (config.providerMode === 'local') {
      return {
        status: 'succeeded',
        provider: this.type,
        timestamp,
        externalMessageId: `local-slack-${message.eventId}-${message.alertId}`,
        transient: false
      };
    }
    try {
      const response = await fetch(destination || config.slackWebhookUrl || '', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: `*${message.subject}*\n${message.body}` })
      });
      if (!response.ok) {
        return {
          status: 'failed',
          provider: this.type,
          timestamp,
          errorDetails: `Slack returned HTTP ${response.status}`,
          transient: response.status >= 500 || response.status === 429
        };
      }
      return {
        status: 'succeeded',
        provider: this.type,
        timestamp,
        externalMessageId: response.headers.get('x-slack-req-id') ?? undefined,
        transient: false
      };
    } catch (error) {
      return {
        status: 'failed',
        provider: this.type,
        timestamp,
        errorDetails: error instanceof Error ? error.message : 'Slack provider failed',
        transient: true
      };
    }
  }
}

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

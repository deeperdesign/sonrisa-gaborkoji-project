import { config } from '../../config';
import { DeliveryMessage, DeliveryResult } from '../../types';
import { NotificationProvider } from '../notification-provider';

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
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.providerTimeoutMs);
      let response: Response;
      try {
        response = await fetch(destination || config.slackWebhookUrl || '', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: `*${message.subject}*\n${message.body}` }),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeout);
      }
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

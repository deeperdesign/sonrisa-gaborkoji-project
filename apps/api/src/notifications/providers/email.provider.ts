import nodemailer from 'nodemailer';
import { config } from '../../config';
import { DeliveryMessage, DeliveryResult } from '../../types';
import { NotificationProvider } from '../notification-provider';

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
        connectionTimeout: config.providerTimeoutMs,
        greetingTimeout: config.providerTimeoutMs,
        socketTimeout: config.providerTimeoutMs,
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

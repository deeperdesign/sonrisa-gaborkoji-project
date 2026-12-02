import nodemailer from 'nodemailer';
import { config } from '../src/config';
import { EmailProvider } from '../src/notifications/providers/email.provider';
import { SlackProvider } from '../src/notifications/providers/slack.provider';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

const message = {
  subject: 'Alert',
  body: 'Event summary',
  eventId: 'event-1',
  alertId: 'alert-1'
};

describe('notification provider adapters', () => {
  const originalMode = config.providerMode;
  const originalTimeout = config.providerTimeoutMs;

  afterEach(() => {
    config.providerMode = originalMode;
    config.providerTimeoutMs = originalTimeout;
    jest.restoreAllMocks();
  });

  it('returns deterministic local results for email and Slack', async () => {
    config.providerMode = 'local';

    await expect(new EmailProvider().deliver('user@example.com', message)).resolves.toEqual(
      expect.objectContaining({ status: 'succeeded', provider: 'email', transient: false })
    );
    await expect(new SlackProvider().deliver('https://hooks.slack.test/demo', message)).resolves.toEqual(
      expect.objectContaining({ status: 'succeeded', provider: 'slack', transient: false })
    );
  });

  it('maps live Slack HTTP failures to transient and permanent results', async () => {
    config.providerMode = 'live';
    config.providerTimeoutMs = 1000;
    const fetcher = jest.spyOn(globalThis, 'fetch');
    fetcher.mockResolvedValueOnce(new Response(null, { status: 503 }));
    fetcher.mockResolvedValueOnce(new Response(null, { status: 400 }));

    await expect(new SlackProvider().deliver('https://hooks.slack.test/demo', message)).resolves.toEqual(
      expect.objectContaining({ status: 'failed', transient: true })
    );
    await expect(new SlackProvider().deliver('https://hooks.slack.test/demo', message)).resolves.toEqual(
      expect.objectContaining({ status: 'failed', transient: false })
    );
    expect(fetcher).toHaveBeenLastCalledWith('https://hooks.slack.test/demo', expect.objectContaining({
      signal: expect.any(AbortSignal)
    }));
  });

  it('maps a live email response and provider error', async () => {
    config.providerMode = 'live';
    config.emailFrom = 'from@example.com';
    config.smtpHost = 'smtp.example.com';
    config.smtpPort = 587;
    config.smtpUser = 'smtp-user';
    config.smtpPassword = 'smtp-password';
    config.providerTimeoutMs = 2500;
    const sendMail = jest.fn()
      .mockResolvedValueOnce({ messageId: 'message-1' })
      .mockRejectedValueOnce(new Error('SMTP unavailable'));
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });

    await expect(new EmailProvider().deliver('user@example.com', message)).resolves.toEqual(
      expect.objectContaining({ status: 'succeeded', externalMessageId: 'message-1' })
    );
    expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({
      connectionTimeout: 2500,
      greetingTimeout: 2500,
      socketTimeout: 2500
    }));
    await expect(new EmailProvider().deliver('user@example.com', message)).resolves.toEqual(
      expect.objectContaining({ status: 'failed', transient: true })
    );
  });
});

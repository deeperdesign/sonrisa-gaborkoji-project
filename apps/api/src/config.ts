export const config = {
  port: Number(process.env.API_PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? 'development-only-change-me',
  databasePath: process.env.DATABASE_PATH ?? './data/alerts.sqlite',
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  frontendOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  authCookieName: 'world_alerts_session',
  authCookieSecure: process.env.AUTH_COOKIE_SECURE === 'true',
  seedDemoUsers: process.env.SEED_DEMO_USERS === undefined
    ? process.env.NODE_ENV !== 'production'
    : process.env.SEED_DEMO_USERS === 'true',
  bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL,
  bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  sourceCredentialKey: process.env.SOURCE_CREDENTIAL_KEY,
  providerMode: process.env.PROVIDER_MODE ?? 'local',
  emailFrom: process.env.EMAIL_FROM,
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpUser: process.env.SMTP_USER,
  smtpPassword: process.env.SMTP_PASSWORD,
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL,
  providerTimeoutMs: Number(process.env.PROVIDER_TIMEOUT_MS ?? 10000)
};

export function validateProviderConfig(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && (
    config.jwtSecret === 'development-only-change-me' ||
    config.jwtSecret === 'change-me-for-local-development' ||
    config.jwtSecret.length < 32
  )) {
    throw new Error('JWT_SECRET must be explicitly configured with at least 32 characters in production');
  }
  if (isProduction && !config.authCookieSecure) {
    throw new Error('AUTH_COOKIE_SECURE must be true in production');
  }
  if (config.providerMode !== 'local' && config.providerMode !== 'live') {
    throw new Error('PROVIDER_MODE must be either "local" or "live"');
  }
  if (!Number.isInteger(config.providerTimeoutMs) || config.providerTimeoutMs <= 0) {
    throw new Error('PROVIDER_TIMEOUT_MS must be a positive integer');
  }
  if (config.providerMode === 'live') {
    if (config.jwtSecret === 'development-only-change-me') {
      throw new Error('JWT_SECRET must be changed before enabling live provider mode');
    }
    const emailConfigured = Boolean(
      config.emailFrom && config.smtpHost && config.smtpUser && config.smtpPassword
    );
    const slackConfigured = Boolean(config.slackWebhookUrl);
    if (!emailConfigured && !slackConfigured) {
      throw new Error(
        'Live provider mode requires email SMTP configuration and/or SLACK_WEBHOOK_URL'
      );
    }
  }
}

import { config, validateProviderConfig } from '../src/config';

describe('configuration safeguards', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalJwtSecret = config.jwtSecret;
  const originalCookieSecure = config.authCookieSecure;
  const originalProviderMode = config.providerMode;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    config.jwtSecret = originalJwtSecret;
    config.authCookieSecure = originalCookieSecure;
    config.providerMode = originalProviderMode;
  });

  it('rejects the development JWT secret in production', () => {
    process.env.NODE_ENV = 'production';
    config.jwtSecret = 'development-only-change-me';
    config.authCookieSecure = true;

    expect(() => validateProviderConfig()).toThrow('JWT_SECRET');
  });

  it('rejects insecure cookies in production', () => {
    process.env.NODE_ENV = 'production';
    config.jwtSecret = 'a-production-secret-with-at-least-32-chars';
    config.authCookieSecure = false;

    expect(() => validateProviderConfig()).toThrow('AUTH_COOKIE_SECURE');
  });

  it('accepts explicit production security settings in local provider mode', () => {
    process.env.NODE_ENV = 'production';
    config.jwtSecret = 'a-production-secret-with-at-least-32-chars';
    config.authCookieSecure = true;
    config.providerMode = 'local';

    expect(() => validateProviderConfig()).not.toThrow();
  });
});

import { AlertValidator } from '../src/alerts/alert-validator';

describe('AlertValidator', () => {
  const validator = new AlertValidator();

  it('normalizes valid alert names and destinations', () => {
    expect(validator.validate({
      name: '  Storm warning  ',
      category: 'natural_disaster',
      conditions: { minSeverity: 4 }
    }, [{ providerType: 'email', destination: '  user@example.com  ' }])).toEqual({
      name: 'Storm warning',
      category: 'natural_disaster',
      conditions: { minSeverity: 4 },
      channels: [{ providerType: 'email', destination: 'user@example.com' }]
    });
  });

  it.each([
    ['missing name', { category: 'breaking_news', conditions: { keywords: ['news'] } }, []],
    ['unsupported category', { name: 'Alert', category: 'weather', conditions: { keywords: ['rain'] } }, []],
    ['empty conditions', { name: 'Alert', category: 'breaking_news', conditions: {} }, []],
    ['missing channels', { name: 'Alert', category: 'breaking_news', conditions: { keywords: ['news'] } }, []]
  ])('rejects %s', (_case, body, channels) => {
    expect(() => validator.validate(body, channels)).toThrow();
  });

  it('rejects malformed channel objects instead of coercing them', () => {
    expect(() => validator.validate({
      name: 'Alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] }
    }, [{ providerType: 'email' }])).toThrow('Invalid notification channel');
  });

  it('rejects malformed email and Slack destinations', () => {
    expect(() => validator.validate({
      name: 'Alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] }
    }, [{ providerType: 'email', destination: 'user@example' }])).toThrow('Invalid email destination');
    expect(() => validator.validate({
      name: 'Alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] }
    }, [{ providerType: 'slack', destination: 'channel-name' }])).toThrow('Invalid Slack webhook URL');
    expect(() => validator.validate({
      name: 'Alert',
      category: 'breaking_news',
      conditions: { keywords: ['news'] }
    }, [{ providerType: 'slack', destination: 'http://127.0.0.1:3000/health' }])).toThrow('Invalid Slack webhook URL');
  });

  it('rejects empty keyword values', () => {
    expect(() => validator.validate({
      name: 'Alert',
      category: 'breaking_news',
      conditions: { keywords: [' '] }
    }, [{ providerType: 'email', destination: 'user@example.com' }])).toThrow('Keywords must not be empty');
  });
});

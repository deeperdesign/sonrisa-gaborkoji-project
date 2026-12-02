import { describe, expect, it } from 'vitest';
import { isValidEmail, isValidHttpUrl } from '../src/validation/input';
import { validateLogin } from '../src/validation/login-form';
import { validateTopicDraft } from '../src/validation/topic-form';
import { TopicDraft } from '../src/services/topic.service';

const topic: TopicDraft = {
  name: 'News',
  slug: 'news',
  description: '',
  apiUrl: '',
  pollIntervalSeconds: '',
  credentialType: '',
  credentialValue: '',
  active: true
};

describe('input validation', () => {
  it('validates email and HTTP URL syntax', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('user@example')).toBe(false);
    expect(isValidHttpUrl('https://example.com')).toBe(true);
    expect(isValidHttpUrl('ftp://example.com')).toBe(false);
  });

  it('rejects empty or malformed login fields', () => {
    expect(validateLogin('', 'password')).toBe('Enter a valid email address.');
    expect(validateLogin('user@example.com', ' ')).toBe('Password is required.');
    expect(validateLogin('user@example.com', 'password')).toBeUndefined();
  });

  it.each([
    ['empty name', { ...topic, name: '' }, 'Topic name is required.'],
    ['empty slug', { ...topic, slug: ' ' }, 'Topic slug is required.'],
    ['bad API URL', { ...topic, apiUrl: 'not-a-url' }, 'API URL must be a valid HTTP or HTTPS URL.'],
    ['bad interval', { ...topic, pollIntervalSeconds: '9' }, 'Poll interval must be between 10 and 86400 seconds.'],
    ['credential without type', { ...topic, credentialValue: 'secret' }, 'Select a credential type before entering credentials.']
  ])('rejects %s', (_case, draft, message) => {
    expect(validateTopicDraft(draft)).toBe(message);
  });
});

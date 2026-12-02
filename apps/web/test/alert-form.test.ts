import { describe, expect, it } from 'vitest';
import { validateAlertDraft } from '../src/validation/alert-form';
import { AlertDraft } from '../src/types';

const draft: AlertDraft = {
  name: 'Storm alert',
  category: 'natural_disaster',
  keyword: 'storm',
  providerType: 'email',
  destination: 'user@example.com'
};

describe('validateAlertDraft', () => {
  it('accepts a valid email alert draft', () => {
    expect(validateAlertDraft(draft)).toBeUndefined();
  });

  it('accepts an alert with a non-keyword condition', () => {
    expect(validateAlertDraft({
      ...draft,
      keyword: '',
      conditions: { location: 'Alps' }
    })).toBeUndefined();
  });

  it.each([
    ['missing name', { ...draft, name: '' }, 'Alert name is required.'],
    ['missing topic', { ...draft, category: ' ' }, 'Select a topic.'],
    ['missing keyword', { ...draft, keyword: ' ' }, 'A keyword is required.'],
    ['invalid email', { ...draft, destination: 'name@domain' }, 'Enter a valid email destination.'],
    ['empty email', { ...draft, destination: ' ' }, 'A notification destination is required.'],
    ['invalid Slack destination', { ...draft, providerType: 'slack', destination: 'channel-name' }, 'Enter a Slack webhook URL.']
  ])('rejects %s', (_case, invalidDraft, message) => {
    expect(validateAlertDraft(invalidDraft)).toBe(message);
  });
});

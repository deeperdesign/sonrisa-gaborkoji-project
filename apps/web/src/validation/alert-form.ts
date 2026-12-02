import { AlertDraft } from '../types';
import { isValidEmail, isValidHttpUrl } from './input';

export function validateAlertDraft(draft: AlertDraft): string | undefined {
  if (!draft.name.trim()) return 'Alert name is required.';
  if (!draft.category.trim()) return 'Select a topic.';
  const channels = draft.channels ?? [{ providerType: draft.providerType, destination: draft.destination }];
  if (channels.length === 0) return 'Add at least one notification channel.';
  const conditionValues = draft.conditions ? Object.entries(draft.conditions).filter(([, value]) =>
    Array.isArray(value) ? value.length > 0 : String(value ?? '').trim().length > 0
  ) : [];
  if (!draft.conditions && !draft.keyword.trim()) return 'A keyword is required.';
  if (draft.conditions && conditionValues.length === 0) return 'At least one alert condition is required.';
  for (const channel of channels) {
    if (!channel.destination.trim()) return 'A notification destination is required.';
    if (channel.providerType === 'email' && !isValidEmail(channel.destination.trim())) {
      return 'Enter a valid email destination.';
    }
    if (channel.providerType === 'slack' && !isValidHttpUrl(channel.destination.trim())) {
      return 'Enter a Slack webhook URL.';
    }
  }
  return undefined;
}

import { AlertDraft } from '../types';
import { isValidEmail, isValidHttpUrl } from './input';

export function validateAlertDraft(draft: AlertDraft): string | undefined {
  if (!draft.name.trim()) return 'Alert name is required.';
  if (!draft.category.trim()) return 'Select a topic.';
  if (!draft.keyword.trim()) return 'A keyword is required.';
  if (!draft.destination.trim()) return 'A notification destination is required.';
  if (draft.providerType === 'email' && !isValidEmail(draft.destination.trim())) {
    return 'Enter a valid email destination.';
  }
  if (draft.providerType === 'slack' && !isValidHttpUrl(draft.destination.trim())) {
    return 'Enter a Slack webhook URL.';
  }
  return undefined;
}

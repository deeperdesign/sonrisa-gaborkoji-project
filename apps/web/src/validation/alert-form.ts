import { AlertDraft } from '../types';

export function validateAlertDraft(draft: AlertDraft): string | undefined {
  if (!draft.name.trim()) return 'Alert name is required.';
  if (!draft.keyword.trim()) return 'A keyword is required.';
  if (!draft.destination.trim()) return 'A notification destination is required.';
  if (draft.providerType === 'email' && !draft.destination.includes('@')) {
    return 'Enter a valid email destination.';
  }
  if (draft.providerType === 'slack' && !draft.destination.startsWith('http')) {
    return 'Enter a Slack webhook URL.';
  }
  return undefined;
}

import { isValidHttpUrl } from './input';
import { TopicDraft } from '../services/topic.service';

export function validateTopicDraft(draft: TopicDraft): string | undefined {
  if (!draft.name.trim()) return 'Topic name is required.';
  if (!draft.slug.trim()) return 'Topic slug is required.';
  if (draft.apiUrl.trim() && !isValidHttpUrl(draft.apiUrl.trim())) {
    return 'API URL must be a valid HTTP or HTTPS URL.';
  }
  if (draft.pollIntervalSeconds.trim()) {
    const interval = Number(draft.pollIntervalSeconds);
    if (!Number.isInteger(interval) || interval < 10 || interval > 86400) {
      return 'Poll interval must be between 10 and 86400 seconds.';
    }
  }
  if (draft.credentialValue.trim() && !draft.credentialType) {
    return 'Select a credential type before entering credentials.';
  }
  return undefined;
}

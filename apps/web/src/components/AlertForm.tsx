import { FormEvent, useState } from 'react';
import { AlertDraft, ProviderType, Topic } from '../types';
import { validateAlertDraft } from '../validation/alert-form';

interface AlertFormProps {
  onSubmit: (draft: AlertDraft) => Promise<void>;
  loading: boolean;
  topics: Topic[];
}

export function AlertForm({ onSubmit, loading, topics }: AlertFormProps) {
  const [draft, setDraft] = useState<AlertDraft>({
    name: 'Earthquake alert',
    category: topics[0]?.slug ?? '',
    keyword: 'earthquake',
    destination: 'demo@example.com',
    providerType: 'email'
  });
  const [validationError, setValidationError] = useState('');

  const update = <K extends keyof AlertDraft>(key: K, value: AlertDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setValidationError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const error = validateAlertDraft(draft);
    if (error) {
      setValidationError(error);
      return;
    }
    await onSubmit(draft);
  };

  return (
    <form onSubmit={submit} className="card">
      <h2>Create alert</h2>
      <label>Name<input value={draft.name} onChange={(event) => update('name', event.target.value)} /></label>
      <label>Topic<select value={draft.category} onChange={(event) => update('category', event.target.value)} required>
        <option value="" disabled>Select a topic</option>
        {topics.map((topic) => <option key={topic.id} value={topic.slug}>{topic.name}</option>)}
      </select></label>
      <label>Keyword<input value={draft.keyword} onChange={(event) => update('keyword', event.target.value)} /></label>
      <label>Channel<select value={draft.providerType} onChange={(event) => update('providerType', event.target.value as ProviderType)}>
        <option value="email">Email</option>
        <option value="slack">Slack</option>
      </select></label>
      {draft.providerType === 'email' ? (
        <label>Email recipient<input type="email" value={draft.destination} onChange={(event) => update('destination', event.target.value)} required /></label>
      ) : (
        <label>Slack webhook URL<input type="url" value={draft.destination} onChange={(event) => update('destination', event.target.value)} required /></label>
      )}
      {validationError && <p className="error" role="alert">{validationError}</p>}
      <button type="submit" disabled={loading}>{loading ? 'Creating…' : 'Create alert'}</button>
    </form>
  );
}

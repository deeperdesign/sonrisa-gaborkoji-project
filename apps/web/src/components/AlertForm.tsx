import { FormEvent, useState } from 'react';
import { AlertDraft, Category, ProviderType } from '../types';
import { validateAlertDraft } from '../validation/alert-form';

interface AlertFormProps {
  onSubmit: (draft: AlertDraft) => Promise<void>;
  loading: boolean;
}

export function AlertForm({ onSubmit, loading }: AlertFormProps) {
  const [draft, setDraft] = useState<AlertDraft>({
    name: 'Earthquake alert',
    category: 'natural_disaster',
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
      <label>Category<select value={draft.category} onChange={(event) => update('category', event.target.value as Category)}>
        <option value="breaking_news">Breaking news</option>
        <option value="market_movement">Market movement</option>
        <option value="natural_disaster">Natural disaster</option>
      </select></label>
      <label>Keyword<input value={draft.keyword} onChange={(event) => update('keyword', event.target.value)} /></label>
      <label>Channel<select value={draft.providerType} onChange={(event) => update('providerType', event.target.value as ProviderType)}>
        <option value="email">Email</option>
        <option value="slack">Slack</option>
      </select></label>
      <label>Destination<input value={draft.destination} onChange={(event) => update('destination', event.target.value)} /></label>
      {validationError && <p className="error" role="alert">{validationError}</p>}
      <button type="submit" disabled={loading}>{loading ? 'Creating…' : 'Create alert'}</button>
    </form>
  );
}

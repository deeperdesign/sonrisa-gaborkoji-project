import { FormEvent, useState } from 'react';
import { Alert, AlertDraft, ProviderType, Topic } from '../types';
import { validateAlertDraft } from '../validation/alert-form';

interface AlertFormProps {
  onSubmit: (draft: AlertDraft) => Promise<void>;
  loading: boolean;
  topics: Topic[];
  initialAlert?: Alert;
  onCancel?: () => void;
}

function draftFromAlert(alert: Alert | undefined, topics: Topic[]): AlertDraft {
  const firstChannel = alert?.channels[0] ?? { providerType: 'email' as ProviderType, destination: 'demo@example.com' };
  const keywords = Array.isArray(alert?.conditions.keywords) ? alert.conditions.keywords : [];
  return {
    name: alert?.name ?? 'Earthquake alert',
    category: alert?.category ?? topics[0]?.slug ?? '',
    keyword: typeof keywords[0] === 'string' ? keywords[0] : 'earthquake',
    destination: firstChannel.destination,
    providerType: firstChannel.providerType,
    channels: alert?.channels ?? [firstChannel],
    conditions: alert?.conditions
  };
}

export function AlertForm({ onSubmit, loading, topics, initialAlert, onCancel }: AlertFormProps) {
  const [draft, setDraft] = useState<AlertDraft>(() => draftFromAlert(initialAlert, topics));
  const [validationError, setValidationError] = useState('');
  const channels = draft.channels ?? [{ providerType: draft.providerType, destination: draft.destination }];
  const conditions = draft.conditions ?? {};
  const conditionKeywords = Array.isArray(conditions.keywords) ? conditions.keywords : [];
  const keywords = typeof conditionKeywords[0] === 'string' ? String(conditionKeywords[0]) : draft.keyword;

  const update = (patch: Partial<AlertDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setValidationError('');
  };

  const updateChannel = (index: number, patch: Partial<{ providerType: ProviderType; destination: string }>) => {
    const nextChannels = channels.map((channel, channelIndex) => channelIndex === index ? { ...channel, ...patch } : channel);
    update({
      channels: nextChannels,
      providerType: nextChannels[0].providerType,
      destination: nextChannels[0].destination
    });
  };

  const updateCondition = (key: string, value: string) => {
    const next = { ...conditions };
    if (value.trim()) next[key] = key === 'minPercentageChange' ? Number(value) : key === 'minSeverity' ? Number(value) : value.trim();
    else delete next[key];
    if (key === 'keywords') {
      if (value.trim()) next.keywords = [value.trim()];
      else delete next.keywords;
    }
    update({ conditions: next, keyword: key === 'keywords' ? value : keywords });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextConditions = { ...conditions };
    if (keywords.trim()) nextConditions.keywords = [keywords.trim()];
    else delete nextConditions.keywords;
    const error = validateAlertDraft({ ...draft, channels, conditions: nextConditions });
    if (error) {
      setValidationError(error);
      return;
    }
    await onSubmit({ ...draft, keyword: keywords, channels, conditions: nextConditions });
  };

  return (
    <form onSubmit={submit} className="card">
      <h2>{initialAlert ? 'Edit alert' : 'Create alert'}</h2>
      <label>Name<input value={draft.name} onChange={(event) => update({ name: event.target.value })} /></label>
      <label>Topic<select value={draft.category} onChange={(event) => update({ category: event.target.value })} required>
        <option value="" disabled>Select a topic</option>
        {topics.map((topic) => <option key={topic.id} value={topic.slug}>{topic.name}</option>)}
      </select></label>
      <label>Keyword<input value={keywords} onChange={(event) => updateCondition('keywords', event.target.value)} /></label>
      <label>Location<input value={String(conditions.location ?? '')} onChange={(event) => updateCondition('location', event.target.value)} /></label>
      <label>Minimum severity<input type="number" min="0" value={String(conditions.minSeverity ?? '')} onChange={(event) => updateCondition('minSeverity', event.target.value)} /></label>
      <label>Symbol<input value={String(conditions.symbol ?? '')} onChange={(event) => updateCondition('symbol', event.target.value)} /></label>
      <label>Minimum percentage change<input type="number" step="any" value={String(conditions.minPercentageChange ?? '')} onChange={(event) => updateCondition('minPercentageChange', event.target.value)} /></label>
      {channels.map((channel, index) => (
        <fieldset key={index}>
          <legend>Notification channel {index + 1}</legend>
          <label>{index === 0 ? 'Channel' : 'Additional channel'}<select value={channel.providerType} onChange={(event) => updateChannel(index, { providerType: event.target.value as ProviderType })}>
            <option value="email">Email</option>
            <option value="slack">Slack</option>
          </select></label>
          {channel.providerType === 'email' ? (
            <label>Email recipient<input type="email" value={channel.destination} onChange={(event) => updateChannel(index, { destination: event.target.value })} required /></label>
          ) : (
            <label>Slack webhook URL<input type="url" value={channel.destination} onChange={(event) => updateChannel(index, { destination: event.target.value })} required /></label>
          )}
          {channels.length > 1 && <button type="button" onClick={() => update({ channels: channels.filter((_, channelIndex) => channelIndex !== index) })}>Remove channel</button>}
        </fieldset>
      ))}
      <button type="button" onClick={() => update({ channels: [...channels, { providerType: 'email', destination: '' }] })}>Add channel</button>
      {validationError && <p className="error" role="alert">{validationError}</p>}
      <button type="submit" disabled={loading}>{loading ? 'Saving…' : initialAlert ? 'Save alert' : 'Create alert'}</button>
      {initialAlert && onCancel && <button type="button" onClick={onCancel} disabled={loading}>Cancel</button>}
    </form>
  );
}

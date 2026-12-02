import { FormEvent, useState } from 'react';
import { Topic } from '../types';
import { TopicDraft } from '../services/topic.service';
import { validateTopicDraft } from '../validation/topic-form';

interface TopicManagerProps {
  topics: Topic[];
  loading: boolean;
  onSave: (id: string | undefined, draft: TopicDraft) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onDemo: (id: string) => Promise<void>;
}

const emptyDraft: TopicDraft = {
  name: '',
  slug: '',
  description: '',
  apiUrl: '',
  pollIntervalSeconds: '',
  credentialType: '',
  credentialValue: '',
  active: true
};

export function TopicManager({ topics, loading, onSave, onDelete, onDemo }: TopicManagerProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const [draft, setDraft] = useState<TopicDraft>(emptyDraft);
  const [error, setError] = useState('');

  const select = (id: string) => {
    const topic = topics.find((candidate) => candidate.id === id);
    if (!topic) {
      setSelectedId(undefined);
      setDraft(emptyDraft);
      return;
    }
    setSelectedId(id);
    setDraft({
      name: topic.name,
      slug: topic.slug,
      description: topic.description ?? '',
      apiUrl: topic.apiUrl ?? '',
      pollIntervalSeconds: topic.pollIntervalSeconds?.toString() ?? '',
      credentialType: topic.credentialType ?? '',
      credentialValue: '',
      active: topic.active
    });
    setError('');
  };

  const update = <K extends keyof TopicDraft>(key: K, value: TopicDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateTopicDraft(draft);
    if (validation) {
      setError(validation);
      return;
    }
    try {
      await onSave(selectedId, draft);
      setSelectedId(undefined);
      setDraft(emptyDraft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save topic');
    }
  };

  const remove = async () => {
    if (!selectedId || !window.confirm('Delete this topic?')) return;
    try {
      await onDelete(selectedId);
      setSelectedId(undefined);
      setDraft(emptyDraft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete topic');
    }
  };

  const demo = async (id: string) => {
    try {
      await onDemo(id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit demo event');
    }
  };

  return (
    <section className="card">
      <h2>Manage topics</h2>
      <label>Existing topic<select value={selectedId ?? ''} onChange={(event) => select(event.target.value)}>
        <option value="">Create new topic</option>
        {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </select></label>
      <form onSubmit={save}>
        <label>Name<input value={draft.name} onChange={(event) => update('name', event.target.value)} required /></label>
        <label>Slug<input value={draft.slug} onChange={(event) => update('slug', event.target.value)} required /></label>
        <label>Description<input value={draft.description} onChange={(event) => update('description', event.target.value)} /></label>
        <label>API URL (optional)<input type="url" value={draft.apiUrl} onChange={(event) => update('apiUrl', event.target.value)} placeholder="Leave empty for demo mode" /></label>
        <label>Poll interval (seconds)<input type="number" min="10" max="86400" value={draft.pollIntervalSeconds} onChange={(event) => update('pollIntervalSeconds', event.target.value)} /></label>
        <label>Credential type<select value={draft.credentialType} onChange={(event) => update('credentialType', event.target.value as TopicDraft['credentialType'])}>
          <option value="">None</option><option value="bearer">Bearer token</option><option value="api_key">API key</option>
        </select></label>
        <label>Credential value<input type="password" value={draft.credentialValue} onChange={(event) => update('credentialValue', event.target.value)} placeholder="Write-only; blank keeps the current value" /></label>
        <label><input type="checkbox" checked={draft.active} onChange={(event) => update('active', event.target.checked)} /> Active</label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{selectedId ? 'Save topic' : 'Add topic'}</button>
        {selectedId && <button type="button" onClick={remove} disabled={loading}>Delete topic</button>}
      </form>
      <h3>Demo events</h3>
      <ul>{topics.map((topic) => <li key={topic.id}>
        <span>{topic.name} {topic.hasApiUrl ? '(external source)' : '(demo mode)'}</span>
        <button type="button" disabled={loading || !topic.active || topic.hasApiUrl} onClick={() => demo(topic.id)}>
          Send demo
        </button>
      </li>)}</ul>
    </section>
  );
}

import { Alert } from '../types';

interface AlertListProps {
  alerts: Alert[];
  onDelete: (id: string) => Promise<void>;
  onEdit: (alert: Alert) => void;
  onToggle: (alert: Alert) => Promise<void>;
  deletingId?: string;
  togglingId?: string;
}

export function AlertList({ alerts, onDelete, onEdit, onToggle, deletingId, togglingId }: AlertListProps) {
  return (
    <section className="card">
      <h2>Your alerts</h2>
      {alerts.length === 0 ? <p>No alerts yet.</p> : <ul>{alerts.map((alert) => (
        <li key={alert.id}>
          <div>
            <strong>{alert.name}</strong>
            <span>{alert.category} · {alert.enabled ? 'enabled' : 'disabled'}</span>
            <small>{alert.channels.map((channel) => channel.providerType).join(', ')}</small>
          </div>
          <button type="button" onClick={() => onEdit(alert)}>Edit</button>
          <button type="button" onClick={() => onToggle(alert)} disabled={togglingId === alert.id}>
            {togglingId === alert.id ? 'Saving…' : alert.enabled ? 'Disable' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(alert.id)}
            disabled={deletingId === alert.id}
            aria-label={`Remove ${alert.name}`}
          >
            {deletingId === alert.id ? 'Removing…' : 'Remove'}
          </button>
        </li>
      ))}</ul>}
    </section>
  );
}

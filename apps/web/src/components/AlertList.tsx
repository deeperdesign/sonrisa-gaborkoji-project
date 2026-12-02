import { Alert } from '../types';

interface AlertListProps {
  alerts: Alert[];
  onDelete: (id: string) => Promise<void>;
  deletingId?: string;
}

export function AlertList({ alerts, onDelete, deletingId }: AlertListProps) {
  return (
    <section className="card">
      <h2>Your alerts</h2>
      {alerts.length === 0 ? <p>No alerts yet.</p> : <ul>{alerts.map((alert) => (
        <li key={alert.id}>
          <div>
            <strong>{alert.name}</strong>
            <span>{alert.category} · {alert.enabled ? 'enabled' : 'disabled'}</span>
          </div>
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

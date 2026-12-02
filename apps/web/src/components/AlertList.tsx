import { Alert } from '../types';

export function AlertList({ alerts }: { alerts: Alert[] }) {
  return (
    <section className="card">
      <h2>Your alerts</h2>
      {alerts.length === 0 ? <p>No alerts yet.</p> : <ul>{alerts.map((alert) => (
        <li key={alert.id}>
          <strong>{alert.name}</strong>
          <span>{alert.category} · {alert.enabled ? 'enabled' : 'disabled'}</span>
        </li>
      ))}</ul>}
    </section>
  );
}

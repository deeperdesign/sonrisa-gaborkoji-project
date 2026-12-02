import { AdminEvent, AdminMatch, AdminUser, Alert } from '../types';

interface AdminInspectionProps {
  users: AdminUser[];
  alerts: Alert[];
  events: AdminEvent[];
  matches: AdminMatch[];
  onToggleAlert: (alert: Alert) => Promise<void>;
  togglingAlertId?: string;
}

export function AdminInspection({ users, alerts, events, matches, onToggleAlert, togglingAlertId }: AdminInspectionProps) {
  return (
    <section className="card">
      <h2>Operational inspection</h2>
      <h3>Users</h3>
      {users.length === 0 ? <p>No users.</p> : <ul>{users.map((user) => (
        <li key={user.id}>{user.email} · {user.role}</li>
      ))}</ul>}
      <h3>Alerts</h3>
      {alerts.length === 0 ? <p>No alerts.</p> : <ul>{alerts.map((alert) => (
        <li key={alert.id}>
          {alert.name} · {alert.category} · {alert.enabled ? 'enabled' : 'disabled'}
          <button type="button" onClick={() => onToggleAlert(alert)} disabled={togglingAlertId === alert.id}>
            {togglingAlertId === alert.id ? 'Saving…' : alert.enabled ? 'Disable' : 'Enable'}
          </button>
        </li>
      ))}</ul>}
      <h3>Processed events</h3>
      {events.length === 0 ? <p>No events.</p> : <ul>{events.map((event) => (
        <li key={event.id}>{event.title} · {event.category} · {event.matchCount} matches · {event.deliveryCount} deliveries</li>
      ))}</ul>}
      <h3>Alert matches</h3>
      {matches.length === 0 ? <p>No matches.</p> : <ul>{matches.map((match) => (
        <li key={match.id}>{match.alertName} / {match.eventTitle} · {match.matched ? 'matched' : 'not matched'} · {match.reason}</li>
      ))}</ul>}
    </section>
  );
}

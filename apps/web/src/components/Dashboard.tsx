import { AlertForm } from './AlertForm';
import { AlertList } from './AlertList';
import { DeliveryHistory } from './DeliveryHistory';
import { AlertDraft, Alert, Delivery, User } from '../types';

interface DashboardProps {
  user: User;
  alerts: Alert[];
  deliveries: Delivery[];
  loading: boolean;
  onCreateAlert: (draft: AlertDraft) => Promise<void>;
  onDemoEvent: () => Promise<void>;
  onSignOut: () => void;
}

export function Dashboard({ user, alerts, deliveries, loading, onCreateAlert, onDemoEvent, onSignOut }: DashboardProps) {
  return (
    <main className="shell">
      <header className="header">
        <div><h1>World Alerts</h1><p>Signed in as {user.email} ({user.role})</p></div>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      <section className="grid">
        <AlertForm onSubmit={onCreateAlert} loading={loading} />
        <div>
          <AlertList alerts={alerts} />
          {user.role === 'admin' && <button onClick={onDemoEvent} disabled={loading}>Submit demo event</button>}
        </div>
      </section>
      <DeliveryHistory deliveries={deliveries} />
    </main>
  );
}

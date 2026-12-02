import { AlertForm } from './AlertForm';
import { AlertList } from './AlertList';
import { DeliveryHistory } from './DeliveryHistory';
import { AlertDraft, Alert, Delivery, User } from '../types';
import { Topic } from '../types';
import { TopicDraft } from '../services/topic.service';
import { TopicManager } from './TopicManager';
import { AdminInspection } from './AdminInspection';
import { AdminEvent, AdminMatch, AdminUser } from '../types';

interface DashboardProps {
  user: User;
  alerts: Alert[];
  deliveries: Delivery[];
  loading: boolean;
  onCreateAlert: (draft: AlertDraft) => Promise<void>;
  onUpdateAlert: (id: string, draft: AlertDraft) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onToggleAlert: (alert: Alert) => Promise<void>;
  onEditAlert: (alert: Alert) => void;
  editingAlert?: Alert;
  onCancelEdit: () => void;
  deletingAlertId?: string;
  togglingAlertId?: string;
  onClearDeliveryHistory: () => Promise<void>;
  clearingDeliveryHistory: boolean;
  topics: Topic[];
  adminTopics: Topic[];
  onSaveTopic: (id: string | undefined, draft: TopicDraft) => Promise<void>;
  onDeleteTopic: (id: string) => Promise<void>;
  onDemoEvent: (id: string) => Promise<void>;
  onSignOut: () => void;
  adminUsers: AdminUser[];
  adminAlerts: Alert[];
  adminEvents: AdminEvent[];
  adminMatches: AdminMatch[];
}

export function Dashboard({ user, alerts, deliveries, loading, topics, adminTopics, onCreateAlert, onUpdateAlert, onDeleteAlert, onToggleAlert, onEditAlert, editingAlert, onCancelEdit, deletingAlertId, togglingAlertId, onClearDeliveryHistory, clearingDeliveryHistory, onSaveTopic, onDeleteTopic, onDemoEvent, onSignOut, adminUsers, adminAlerts, adminEvents, adminMatches }: DashboardProps) {
  return (
    <main className="shell">
      <header className="header">
        <div><h1>World Alerts</h1><p>Signed in as {user.email} ({user.role})</p></div>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      <section className="grid">
        {user.role === 'user' && <AlertForm key={editingAlert?.id ?? 'new'} onSubmit={editingAlert ? (draft) => onUpdateAlert(editingAlert.id, draft) : onCreateAlert}
          loading={loading} topics={topics} initialAlert={editingAlert} onCancel={editingAlert ? onCancelEdit : undefined} />}
        <div>
          {user.role === 'user' && <AlertList alerts={alerts} onDelete={onDeleteAlert} onEdit={onEditAlert}
            onToggle={onToggleAlert} deletingId={deletingAlertId} togglingId={togglingAlertId} />}
          {user.role === 'admin' && <TopicManager topics={adminTopics} loading={loading} onSave={onSaveTopic} onDelete={onDeleteTopic} onDemo={onDemoEvent} />}
          {user.role === 'admin' && <AdminInspection users={adminUsers} alerts={adminAlerts} events={adminEvents} matches={adminMatches}
            onToggleAlert={onToggleAlert} togglingAlertId={togglingAlertId} />}
        </div>
      </section>
      <DeliveryHistory deliveries={deliveries} onClear={onClearDeliveryHistory} clearing={clearingDeliveryHistory} />
    </main>
  );
}

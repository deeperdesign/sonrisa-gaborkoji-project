import { AlertForm } from './AlertForm';
import { AlertList } from './AlertList';
import { DeliveryHistory } from './DeliveryHistory';
import { AlertDraft, Alert, Delivery, User } from '../types';
import { Topic } from '../types';
import { TopicDraft } from '../services/topic.service';
import { TopicManager } from './TopicManager';

interface DashboardProps {
  user: User;
  alerts: Alert[];
  deliveries: Delivery[];
  loading: boolean;
  onCreateAlert: (draft: AlertDraft) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  deletingAlertId?: string;
  onClearDeliveryHistory: () => Promise<void>;
  clearingDeliveryHistory: boolean;
  topics: Topic[];
  adminTopics: Topic[];
  onSaveTopic: (id: string | undefined, draft: TopicDraft) => Promise<void>;
  onDeleteTopic: (id: string) => Promise<void>;
  onDemoEvent: (id: string) => Promise<void>;
  onSignOut: () => void;
}

export function Dashboard({ user, alerts, deliveries, loading, topics, adminTopics, onCreateAlert, onDeleteAlert, deletingAlertId, onClearDeliveryHistory, clearingDeliveryHistory, onSaveTopic, onDeleteTopic, onDemoEvent, onSignOut }: DashboardProps) {
  return (
    <main className="shell">
      <header className="header">
        <div><h1>World Alerts</h1><p>Signed in as {user.email} ({user.role})</p></div>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      <section className="grid">
        {user.role === 'user' && <AlertForm onSubmit={onCreateAlert} loading={loading} topics={topics} />}
        <div>
          {user.role === 'user' && <AlertList alerts={alerts} onDelete={onDeleteAlert} deletingId={deletingAlertId} />}
          {user.role === 'admin' && <TopicManager topics={adminTopics} loading={loading} onSave={onSaveTopic} onDelete={onDeleteTopic} onDemo={onDemoEvent} />}
        </div>
      </section>
      <DeliveryHistory deliveries={deliveries} onClear={onClearDeliveryHistory} clearing={clearingDeliveryHistory} />
    </main>
  );
}

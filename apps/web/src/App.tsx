import { useEffect, useMemo, useState } from 'react';
import { ApiClient, ApiError } from './api/api-client';
import { Dashboard } from './components/Dashboard';
import { LoginForm } from './components/LoginForm';
import { AlertService } from './services/alert.service';
import { AuthService } from './services/auth.service';
import { DeliveryUpdateService } from './services/delivery-update.service';
import { AdminEvent, AdminMatch, AdminUser, AlertDraft, Alert, Delivery, Topic, User } from './types';
import { TopicDraft, TopicService } from './services/topic.service';

const api = new ApiClient(import.meta.env.VITE_API_URL ?? 'http://localhost:3000');
const deliveryUpdates = new DeliveryUpdateService(
  `${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/events/deliveries`
);

export function App() {
  const authService = useMemo(() => new AuthService(api), []);
  const alertService = useMemo(() => new AlertService(api), []);
  const topicService = useMemo(() => new TopicService(api), []);
  const [user, setUser] = useState<User | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [adminTopics, setAdminTopics] = useState<Topic[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminAlerts, setAdminAlerts] = useState<Alert[]>([]);
  const [adminEvents, setAdminEvents] = useState<AdminEvent[]>([]);
  const [adminMatches, setAdminMatches] = useState<AdminMatch[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingAlertId, setDeletingAlertId] = useState<string>();
  const [clearingDeliveryHistory, setClearingDeliveryHistory] = useState(false);
  const [editingAlert, setEditingAlert] = useState<Alert>();
  const [togglingAlertId, setTogglingAlertId] = useState<string>();

  const loadDashboard = async () => {
    const currentUser = await authService.currentUser();
    setUser(currentUser);
    const dashboard = await alertService.loadDashboard(currentUser);
    const availableTopics = await topicService.list();
    setAlerts(dashboard.alerts);
    setDeliveries(dashboard.deliveries);
    setTopics(availableTopics);
    if (dashboard.user.role === 'admin') {
      const [nextTopics, nextAlerts, nextUsers, nextEvents, nextMatches] = await Promise.all([
        topicService.listAdmin(),
        alertService.listAdminAlerts(),
        alertService.listAdminUsers(),
        alertService.listAdminEvents(),
        alertService.listAdminMatches()
      ]);
      setAdminTopics(nextTopics);
      setAdminAlerts(nextAlerts);
      setAdminUsers(nextUsers);
      setAdminEvents(nextEvents);
      setAdminMatches(nextMatches);
    } else {
      setAdminTopics([]);
      setAdminAlerts([]);
      setAdminUsers([]);
      setAdminEvents([]);
      setAdminMatches([]);
    }
  };

  useEffect(() => {
    loadDashboard()
      .catch((reason) => {
        if (!(reason instanceof ApiError) || reason.status !== 401) {
          setError(reason instanceof Error ? reason.message : 'Could not restore session');
        }
      })
      .finally(() => setLoading(false));
  }, [alertService, topicService]);

  useEffect(() => {
    if (!user) return undefined;
    let fallbackTimer: number | undefined;
    const refreshDeliveries = () => {
      alertService.listDeliveries()
        .then(setDeliveries)
        .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not refresh deliveries'));
    };
    const startFallback = () => {
      if (fallbackTimer === undefined) {
        fallbackTimer = window.setInterval(refreshDeliveries, 10000);
      }
    };
    const stopFallback = () => {
      if (fallbackTimer !== undefined) {
        window.clearInterval(fallbackTimer);
        fallbackTimer = undefined;
      }
    };
    const unsubscribe = deliveryUpdates.subscribe({
      onUpdate: refreshDeliveries,
      onOpen: stopFallback,
      onError: startFallback
    });
    return () => {
      unsubscribe();
      stopFallback();
    };
  }, [user, alertService]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError('');
    try {
      const result = await authService.login(email, password);
      setUser(result.user);
      await loadDashboard();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const createAlert = async (draft: AlertDraft) => {
    setLoading(true);
    setError('');
    try {
      await alertService.create(draft);
      await loadDashboard();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create alert');
    } finally {
      setLoading(false);
    }
  };

  const updateAlert = async (id: string, draft: AlertDraft) => {
    setLoading(true);
    setError('');
    try {
      await alertService.update(id, draft);
      setEditingAlert(undefined);
      await loadDashboard();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update alert');
    } finally {
      setLoading(false);
    }
  };

  const toggleAlert = async (alert: Alert) => {
    setTogglingAlertId(alert.id);
    setError('');
    try {
      const updated = await alertService.setEnabled(alert.id, !alert.enabled);
      setAlerts((current) => current.map((candidate) => candidate.id === updated.id ? updated : candidate));
      setAdminAlerts((current) => current.map((candidate) => candidate.id === updated.id ? updated : candidate));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update alert status');
    } finally {
      setTogglingAlertId(undefined);
    }
  };

  const deleteAlert = async (id: string) => {
    const alert = alerts.find((candidate) => candidate.id === id);
    if (!alert || !window.confirm(`Remove "${alert.name}"?`)) return;
    setDeletingAlertId(id);
    setError('');
    try {
      await alertService.delete(id);
      setAlerts((current) => current.filter((candidate) => candidate.id !== id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove alert');
    } finally {
      setDeletingAlertId(undefined);
    }
  };

  const clearDeliveryHistory = async () => {
    if (deliveries.length === 0 || !window.confirm('Delete your delivery history?')) return;
    setClearingDeliveryHistory(true);
    setError('');
    try {
      await alertService.clearDeliveryHistory();
      setDeliveries([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete delivery history');
    } finally {
      setClearingDeliveryHistory(false);
    }
  };

  const refreshTopics = async () => {
    const availableTopics = await topicService.list();
    setTopics(availableTopics);
    if (user?.role === 'admin') setAdminTopics(await topicService.listAdmin());
  };

  const saveTopic = async (id: string | undefined, draft: TopicDraft) => {
    if (id) await topicService.update(id, draft);
    else await topicService.create(draft);
    await refreshTopics();
  };

  const deleteTopic = async (id: string) => {
    await topicService.delete(id);
    await refreshTopics();
  };

  const sendDemoEvent = async (topicId: string) => {
    setLoading(true);
    setError('');
    try {
      await topicService.demo(topicId);
      setError('Demo event submitted. Delivery history will update automatically.');
      await alertService.listDeliveries().then(setDeliveries);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit event');
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await authService.logout();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out');
    } finally {
      setUser(null);
      setAlerts([]);
      setDeliveries([]);
      setTopics([]);
      setAdminTopics([]);
      setAdminAlerts([]);
      setAdminUsers([]);
      setAdminEvents([]);
      setAdminMatches([]);
    }
  };

  if (loading && !user) return <main className="shell narrow"><p role="status">Restoring session…</p></main>;
  if (!user) return <LoginForm onSubmit={login} error={error} loading={loading} />;

  return (
    <>
      {error && <p className="notice" role="status">{error}</p>}
      <Dashboard user={user} alerts={alerts} deliveries={deliveries} loading={loading}
        topics={topics} adminTopics={adminTopics} onCreateAlert={createAlert} onUpdateAlert={updateAlert}
        onDeleteAlert={deleteAlert} onToggleAlert={toggleAlert} onEditAlert={setEditingAlert}
        editingAlert={editingAlert} onCancelEdit={() => setEditingAlert(undefined)}
        deletingAlertId={deletingAlertId} togglingAlertId={togglingAlertId}
        onClearDeliveryHistory={clearDeliveryHistory} clearingDeliveryHistory={clearingDeliveryHistory}
        onSaveTopic={saveTopic} onDeleteTopic={deleteTopic} onDemoEvent={sendDemoEvent}
        onSignOut={signOut} adminUsers={adminUsers} adminAlerts={adminAlerts}
        adminEvents={adminEvents} adminMatches={adminMatches} />
    </>
  );
}

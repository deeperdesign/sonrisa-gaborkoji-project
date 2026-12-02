import { useEffect, useMemo, useState } from 'react';
import { ApiClient, ApiError } from './api/api-client';
import { Dashboard } from './components/Dashboard';
import { LoginForm } from './components/LoginForm';
import { AlertService } from './services/alert.service';
import { AuthService } from './services/auth.service';
import { AlertDraft, Alert, Delivery, User } from './types';

const api = new ApiClient(import.meta.env.VITE_API_URL ?? 'http://localhost:3000');

export function App() {
  const authService = useMemo(() => new AuthService(api), []);
  const alertService = useMemo(() => new AlertService(api), []);
  const [user, setUser] = useState<User | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    const dashboard = await alertService.loadDashboard();
    setUser(dashboard.user);
    setAlerts(dashboard.alerts);
    setDeliveries(dashboard.deliveries);
  };

  useEffect(() => {
    loadDashboard()
      .catch((reason) => {
        if (!(reason instanceof ApiError) || reason.status !== 401) {
          setError(reason instanceof Error ? reason.message : 'Could not restore session');
        }
      })
      .finally(() => setLoading(false));
  }, []);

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

  const sendDemoEvent = async () => {
    setLoading(true);
    setError('');
    try {
      await alertService.submitDemoEvent();
      setError('Demo event submitted. Refresh deliveries shortly.');
      await loadDashboard();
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
    }
  };

  if (loading && !user) return <main className="shell narrow"><p role="status">Restoring session…</p></main>;
  if (!user) return <LoginForm onSubmit={login} error={error} loading={loading} />;

  return (
    <>
      {error && <p className="notice" role="status">{error}</p>}
      <Dashboard user={user} alerts={alerts} deliveries={deliveries} loading={loading}
        onCreateAlert={createAlert} onDemoEvent={sendDemoEvent}
        onSignOut={signOut} />
    </>
  );
}

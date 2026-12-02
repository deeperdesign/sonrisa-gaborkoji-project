import { useMemo, useState } from 'react';
import { ApiClient } from './api/api-client';
import { Dashboard } from './components/Dashboard';
import { LoginForm } from './components/LoginForm';
import { AlertService } from './services/alert.service';
import { AuthService } from './services/auth.service';
import { AlertDraft, Alert, Delivery, User } from './types';

const api = new ApiClient(import.meta.env.VITE_API_URL ?? 'http://localhost:3000');

export function App() {
  const authService = useMemo(() => new AuthService(api), []);
  const alertService = useMemo(() => new AlertService(api), []);
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadDashboard = async (authToken: string) => {
    const dashboard = await alertService.loadDashboard(authToken);
    setUser(dashboard.user);
    setAlerts(dashboard.alerts);
    setDeliveries(dashboard.deliveries);
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError('');
    try {
      const result = await authService.login(email, password);
      setToken(result.accessToken);
      await loadDashboard(result.accessToken);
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
      await alertService.create(token, draft);
      await loadDashboard(token);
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
      await alertService.submitDemoEvent(token);
      setError('Demo event submitted. Refresh deliveries shortly.');
      await loadDashboard(token);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit event');
    } finally {
      setLoading(false);
    }
  };

  if (!token || !user) return <LoginForm onSubmit={login} error={error} loading={loading} />;

  return (
    <>
      {error && <p className="notice" role="status">{error}</p>}
      <Dashboard user={user} alerts={alerts} deliveries={deliveries} loading={loading}
        onCreateAlert={createAlert} onDemoEvent={sendDemoEvent}
        onSignOut={() => { setToken(''); setUser(null); setError(''); }} />
    </>
  );
}

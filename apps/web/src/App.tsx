import { FormEvent, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
type User = { id: string; email: string; role: 'user' | 'admin' };
type Alert = {
  id: string;
  name: string;
  category: string;
  enabled: boolean;
  conditions: Record<string, unknown>;
  channels: { providerType: string; destination: string }[];
};
type Delivery = { id: string; provider_type: string; status: string; error_details?: string };

async function request<T>(path: string, token: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(options?.headers ?? {}) }
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export function App() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('user@example.com');
  const [password, setPassword] = useState('user-password');
  const [name, setName] = useState('Earthquake alert');
  const [category, setCategory] = useState('natural_disaster');
  const [keyword, setKeyword] = useState('earthquake');
  const [destination, setDestination] = useState('demo@example.com');
  const [providerType, setProviderType] = useState('email');

  const load = async (authToken: string) => {
    const [me, loadedAlerts, loadedDeliveries] = await Promise.all([
      request<User>('/me', authToken),
      request<Alert[]>('/alerts', authToken),
      request<Delivery[]>('/deliveries', authToken)
    ]);
    setUser(me);
    setAlerts(loadedAlerts);
    setDeliveries(loadedDeliveries);
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (!result.ok) throw new Error(await result.text());
      const body = await result.json() as { accessToken: string };
      setToken(body.accessToken);
      await load(body.accessToken);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Login failed');
    }
  };

  const createAlert = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await request('/alerts', token, {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          conditions: { keywords: [keyword] },
          channels: [{ providerType, destination }]
        })
      });
      await load(token);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create alert');
    }
  };

  const sendDemoEvent = async () => {
    try {
      await request('/admin/events', token, {
        method: 'POST',
        body: JSON.stringify({
          sourceEventId: `demo-${Date.now()}`,
          category: 'natural_disaster',
          title: 'Earthquake detected',
          summary: 'A significant earthquake was reported.',
          location: 'Iceland',
          severity: 4,
          occurredAt: new Date().toISOString()
        })
      });
      setError('Demo event submitted. Refresh deliveries shortly.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit event');
    }
  };

  if (!token || !user) {
    return (
      <main className="shell narrow">
        <h1>World Alerts</h1>
        <p>Configure alerts for important world events.</p>
        <form onSubmit={login} className="card">
          <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" /></label>
          <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" /></label>
          <button type="submit">Sign in</button>
          {error && <p className="error">{error}</p>}
          <small>Demo user: user@example.com / user-password<br />Admin: admin@example.com / admin-password</small>
        </form>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="header"><div><h1>World Alerts</h1><p>Signed in as {user.email} ({user.role})</p></div><button onClick={() => { setToken(''); setUser(null); }}>Sign out</button></header>
      {error && <p className="notice">{error}</p>}
      <section className="grid">
        <form onSubmit={createAlert} className="card">
          <h2>Create alert</h2>
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="breaking_news">Breaking news</option><option value="market_movement">Market movement</option><option value="natural_disaster">Natural disaster</option></select></label>
          <label>Keyword<input value={keyword} onChange={(event) => setKeyword(event.target.value)} /></label>
          <label>Channel<select value={providerType} onChange={(event) => setProviderType(event.target.value)}><option value="email">Email</option><option value="slack">Slack</option></select></label>
          <label>Destination<input value={destination} onChange={(event) => setDestination(event.target.value)} /></label>
          <button type="submit">Create alert</button>
        </form>
        <section className="card">
          <h2>Your alerts</h2>
          {alerts.length === 0 ? <p>No alerts yet.</p> : <ul>{alerts.map((alert) => <li key={alert.id}><strong>{alert.name}</strong><span>{alert.category} · {alert.enabled ? 'enabled' : 'disabled'}</span></li>)}</ul>}
          {user.role === 'admin' && <button onClick={sendDemoEvent}>Submit demo event</button>}
        </section>
      </section>
      <section className="card">
        <h2>Delivery history</h2>
        {deliveries.length === 0 ? <p>No deliveries yet.</p> : <ul>{deliveries.map((delivery) => <li key={delivery.id}><strong>{delivery.provider_type}</strong><span className={delivery.status}>{delivery.status}</span>{delivery.error_details && <small>{delivery.error_details}</small>}</li>)}</ul>}
      </section>
    </main>
  );
}

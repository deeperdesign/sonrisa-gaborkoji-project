import { FormEvent, useState } from 'react';

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
  error?: string;
  loading: boolean;
}

export function LoginForm({ onSubmit, error, loading }: LoginFormProps) {
  const [email, setEmail] = useState('user@example.com');
  const [password, setPassword] = useState('user-password');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit(email, password);
  };

  return (
    <main className="shell narrow">
      <h1>World Alerts</h1>
      <p>Configure alerts for important world events.</p>
      <form onSubmit={submit} className="card">
        <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required /></label>
        <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required /></label>
        <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        {error && <p className="error" role="alert">{error}</p>}
        <small>Demo user: user@example.com / user-password<br />Admin: admin@example.com / admin-password</small>
      </form>
    </main>
  );
}

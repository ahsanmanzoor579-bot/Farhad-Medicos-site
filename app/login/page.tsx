'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Cross from '@/components/ui/Cross';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        router.push('/');
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Sign in failed. Try again.');
      }
    } catch (err) {
      console.error(err);
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen md:grid-cols-[2fr_3fr]">
      <section className="flex flex-col justify-between gap-8 bg-brand p-8 text-on-brand md:p-12">
        <Cross className="h-14 w-14" />
        <div>
          <h1 className="text-4xl font-bold leading-tight md:text-6xl">Farhad Medicos</h1>
          <p className="mt-3 text-lg">Thana Road, opposite Category C Hospital, Wari</p>
        </div>
      </section>

      <section className="flex items-center justify-center p-8">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold">Sign in to the counter</h2>
          {error && <p role="alert" className="note tag-danger">{error}</p>}
          <label className="block">
            <span className="label">Username</span>
            <input className="field" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input className="field" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
          </label>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}

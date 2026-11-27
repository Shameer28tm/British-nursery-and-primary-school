import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { IS_DEMO_MODE } from '../../lib/api';
import { Button, Card, ErrorBanner } from '../../components/ui/primitives';

export function AdminLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(IS_DEMO_MODE ? 'admin@britishschool-demo.local' : '');
  const [password, setPassword] = useState(IS_DEMO_MODE ? 'DemoAdmin!2026' : '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            School Administration Sign In
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            British Nursery &amp; Primary School — AI Admissions CRM
          </p>
        </div>

        <Card className="p-6 space-y-4">
          {IS_DEMO_MODE && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">DEMO MODE CREDENTIALS</p>
              <p className="mt-0.5">
                Email: <code>admin@britishschool-demo.local</code> · Password:{' '}
                <code>DemoAdmin!2026</code>
              </p>
            </div>
          )}

          {error && <ErrorBanner message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Staff Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              <Lock className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In to Admin Dashboard'}
            </Button>
          </form>
        </Card>

        <div className="text-center text-xs text-slate-500">
          <Link to="/" className="hover:text-slate-900 underline">
            ← Return to Public School Website
          </Link>
        </div>
      </div>
    </div>
  );
}

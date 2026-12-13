import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Shield, Loader2, LogIn } from 'lucide-react';
import Navbar from '../components/Navbar';
import { apiFetch } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function AdminLogin() {
  useDocumentTitle('Acesso Admin');
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/me')
      .then(() => navigate('/admin', { replace: true }))
      .catch(() => setChecking(false));
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/api/admin/login', {
        method: 'POST',
        body: { username, password },
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] pb-20 text-ink sm:pb-0">
      <Navbar />

      <main id="main-content" className="mx-auto flex max-w-md flex-col px-4 pt-14">
        {checking ? (
          <div className="flex justify-center py-12" role="status" aria-busy="true">
            <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="animate-broadcast-in surface-stage overflow-hidden rounded-xl"
          >
            <div className="border-b border-line bg-panel/55 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-400">
                  <Shield className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-ink">
                    Acesso Admin
                  </h1>
                  <p className="mt-1 text-xs text-ink-muted">
                    Gerenciar edições, categorias e apuração ao vivo
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-6">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-crimson-500/40 bg-crimson-500/15 px-3.5 py-2.5 text-xs font-semibold text-crimson-300"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-semibold text-ink-muted"
                >
                  Usuário
                </label>
                <input
                  id="admin-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-line-control bg-obsidian px-3.5 py-2.5 text-sm text-ink transition hover:border-gold-500/60 focus:border-gold-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold text-ink-muted"
                >
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-line-control bg-obsidian px-3.5 py-2.5 pr-12 text-sm text-ink transition hover:border-gold-500/60 focus:border-gold-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-ink-dim transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>Entrar</span>
              </button>

              <p className="text-center text-xs text-ink-dim">
                Área restrita ao organizador do bolão. Participantes entram pela aba Entrar.
              </p>
            </div>
          </form>
        )}

        {!checking && (
          <div className="mt-5 text-center">
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink-muted transition hover:text-gold-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Voltar para os palpites</span>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

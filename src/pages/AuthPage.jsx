import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  LogIn,
  UserPlus,
  Loader2,
  Trophy,
  Eye,
  EyeOff,
  Heart,
  Radio,
  Swords,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../lib/AuthContext';

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const { user, loadingAuth, login, register } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!loadingAuth && user) {
      navigate(redirect, { replace: true });
    }
  }, [loadingAuth, user, navigate, redirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && password !== confirmPassword) {
      setError('As senhas digitadas não conferem.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(username, password);
      } else {
        await login(username, password);
      }
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen text-ink">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <div className="animate-broadcast-in grid grid-cols-1 items-start gap-8 md:grid-cols-12">
          {/* Broadcast Context Column */}
          <div className="space-y-6 md:col-span-6 lg:col-span-7">
            <div>
              <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-5xl">
                Bolão <span className="text-gold-400">The Game Awards</span>
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
                Entre com seu apelido para salvar sua cartela antes do fechamento e acompanhar a
                apuração ao vivo com a galera durante a cerimônia.
              </p>
            </div>

            <div className="surface-stage divide-y divide-line overflow-hidden rounded-xl">
              <div className="flex items-start gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
                  <Trophy className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">Palpite Duplo: Razão + Coração</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Marque quem <strong className="text-gold-300">Vai Ganhar (+5 pts)</strong> e
                    arriscar na zebra em{' '}
                    <strong className="text-crimson-300">Quero que Ganhe (+1 pt)</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-live-500/35 bg-live-500/15 text-live-400">
                  <Radio className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">Apuração em Tempo Real</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    O placar, o pódio e os prêmios especiais atualizam ao vivo a cada envelope
                    aberto.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-crimson-500/35 bg-crimson-500/15 text-crimson-400">
                  <Swords className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">Comparador, Simulador e Cards</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Compare palpites frente a frente, simule cenários no “E se...?” e baixe seu card
                    PNG para mandar no grupo.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-ink-dim">
              <Heart className="h-3.5 w-3.5 text-crimson-400" />
              <span>Rascunhos preenchidos antes do login são preservados automaticamente.</span>
            </div>
          </div>

          {/* Auth Card */}
          <div className="md:col-span-6 lg:col-span-5">
            <div className="surface-stage overflow-hidden rounded-xl">
              <div className="border-b border-line bg-panel/55 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-400">
                    <Trophy className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-ink">
                      {mode === 'register' ? 'Criar Conta' : 'Entrar no Bolão'}
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Seu nome de usuário aparecerá no ranking
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-obsidian p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`rounded-md py-2 text-xs font-bold transition ${
                      mode === 'login'
                        ? 'bg-elevated text-ink ring-1 ring-line-strong'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className={`rounded-md py-2 text-xs font-bold transition ${
                      mode === 'register'
                        ? 'bg-elevated text-ink ring-1 ring-line-strong'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Criar conta
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg border border-crimson-500/40 bg-crimson-500/15 px-3.5 py-2.5 text-xs font-semibold text-crimson-300"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-username"
                      className="mb-1.5 block text-xs font-semibold text-ink-muted"
                    >
                      Usuário
                    </label>
                    <input
                      id="auth-username"
                      type="text"
                      required
                      minLength={2}
                      maxLength={30}
                      autoComplete="username"
                      placeholder="ex: Linsmar"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder-ink-dim transition hover:border-line-strong focus:border-gold-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="mb-1.5 block text-xs font-semibold text-ink-muted"
                    >
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        maxLength={100}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        placeholder="Mínimo 4 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 pr-10 text-sm text-ink placeholder-ink-dim transition hover:border-line-strong focus:border-gold-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim transition hover:text-ink"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="mb-1.5 block text-xs font-semibold text-ink-muted"
                      >
                        Confirmar senha
                      </label>
                      <input
                        id="auth-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        maxLength={100}
                        autoComplete="new-password"
                        placeholder="Repita sua senha"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder-ink-dim transition hover:border-line-strong focus:border-gold-500"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : mode === 'register' ? (
                      <UserPlus className="h-4 w-4" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    <span>{mode === 'register' ? 'Cadastrar e continuar' : 'Entrar'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

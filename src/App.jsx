import React, { Component, Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { AuthProvider } from './lib/AuthContext';
import Home from './pages/Home';

const Ranking = lazy(() => import('./pages/Ranking'));
const Bingo = lazy(() => import('./pages/Bingo'));
const Announcements = lazy(() => import('./pages/Announcements'));
const History = lazy(() => import('./pages/History'));
const Archive = lazy(() => import('./pages/Archive'));
const ArchiveQuiz = lazy(() => import('./pages/ArchiveQuiz'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-obsidian px-4 text-ink">
          <div
            role="alert"
            className="surface-stage w-full max-w-md rounded-xl border-crimson-500/40 p-8 text-center"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-crimson-500/40 bg-crimson-500/15 text-crimson-400">
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Algo deu errado
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Ocorreu um erro inesperado ao carregar esta tela. Recarregue a página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Recarregar página</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-[100dvh] flex-col items-center justify-center bg-obsidian text-ink-muted"
    >
      <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
      <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">Carregando...</p>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/ranking" element={<Ranking />} />
            <Route path="/bingo" element={<Bingo />} />
            <Route path="/anuncios" element={<Announcements />} />
            <Route path="/historico" element={<History />} />
            <Route path="/arquivo" element={<Archive />} />
            <Route path="/quiz" element={<ArchiveQuiz />} />
            <Route path="/entrar" element={<AuthPage />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </AppErrorBoundary>
  );
}

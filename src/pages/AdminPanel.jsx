import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  LogOut,
  Loader2,
  Check,
  Calendar,
  ListChecks,
  RefreshCw,
  Users,
  X,
  Dices,
  Shield,
  Megaphone,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import EditionsTab from '../components/admin/EditionsTab';
import CategoriesTab from '../components/admin/CategoriesTab';
import WinnersTab from '../components/admin/WinnersTab';
import SideBetsTab from '../components/admin/SideBetsTab';
import AnnouncementsTab from '../components/admin/AnnouncementsTab';
import VotersTab from '../components/admin/VotersTab';
import ImportJsonModal from '../components/admin/ImportJsonModal';
import { apiFetch } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function AdminPanel() {
  useDocumentTitle('Painel Admin');
  const navigate = useNavigate();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [editions, setEditions] = useState([]);
  const [selectedEditionId, setSelectedEditionId] = useState(null);
  const [editionDetail, setEditionDetail] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('categories'); // 'editions' | 'categories' | 'winners' | 'side_bets' | 'voters'
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((text, type = 'success', action = null) => {
    clearTimeout(toastTimerRef.current);
    setToast({ text, type, action });
    toastTimerRef.current = setTimeout(() => setToast(null), action ? 6000 : 3500);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  const loadEditions = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await apiFetch('/api/admin/editions');
      const list = res.editions || [];
      setEditions(list);
      if (list.length > 0) {
        setSelectedEditionId((prev) =>
          prev && list.some((e) => e.id === prev) ? prev : list[0].id
        );
      } else {
        setSelectedEditionId(null);
        setEditionDetail(null);
        setActiveTab('editions');
      }
    } catch (err) {
      setLoadError(err.message || 'Erro ao carregar edições do painel.');
    }
  }, []);

  const loadEditionDetail = useCallback(async (edId) => {
    if (!edId) {
      setEditionDetail(null);
      return;
    }
    setLoadError(null);
    try {
      const res = await apiFetch(`/api/admin/editions/${edId}/categories`);
      setEditionDetail(res);
    } catch (err) {
      setLoadError(err.message || 'Erro ao carregar detalhes da edição.');
    }
  }, []);

  const reloadAll = useCallback(
    async (edId) => {
      await loadEditions();
      if (edId) {
        await loadEditionDetail(edId);
      }
    },
    [loadEditions, loadEditionDetail]
  );

  useEffect(() => {
    apiFetch('/api/admin/me')
      .then(() => {
        setCheckingAuth(false);
        return loadEditions();
      })
      .catch(() => {
        navigate('/admin/login', { replace: true });
      });
  }, [navigate, loadEditions]);

  useEffect(() => {
    if (!checkingAuth && selectedEditionId) {
      loadEditionDetail(selectedEditionId);
    }
  }, [checkingAuth, selectedEditionId, loadEditionDetail]);

  const handleLogout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    navigate('/admin/login', { replace: true });
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[100dvh] text-ink">
        <Navbar />
        <main id="main-content" className="flex justify-center py-24" role="status" aria-busy="true">
          <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
        </main>
      </div>
    );
  }

  const categories = editionDetail?.categories || [];
  const sideBets = editionDetail?.side_bets || [];
  const announcements = editionDetail?.announcements || [];
  const hasAnnouncementsPreset = Boolean(editionDetail?.has_announcements_preset);
  const voters = editionDetail?.voters || [];
  const users = editionDetail?.users || [];
  const currentEdition = editionDetail?.edition || null;

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-20">
      <Navbar />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {toast && (
          <div
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
            className={`animate-broadcast-in fixed left-4 right-4 top-[68px] z-50 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-bold shadow-float sm:left-auto sm:max-w-md ${
              toast.type === 'error'
                ? 'border-crimson-500/45 bg-stage text-crimson-300'
                : 'border-live-500/45 bg-stage text-live-300'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.type === 'error' ? (
                <X className="h-4 w-4 shrink-0" />
              ) : (
                <Check className="h-4 w-4 shrink-0" />
              )}
              <span>{toast.text}</span>
            </span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  clearTimeout(toastTimerRef.current);
                  const fn = toast.action.onClick;
                  setToast(null);
                  fn?.();
                }}
                className="shrink-0 rounded-md border border-gold-500/45 bg-gold-500/15 px-2.5 py-1 text-[11px] font-bold text-gold-300 transition hover:bg-gold-500/25"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}

        {/* Broadcast Control Header */}
        <section className="surface-stage mb-6 overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                <Shield className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                  Painel <span className="text-gold-400">Admin</span>
                </h1>
                <p className="mt-1 text-xs text-ink-muted">
                  Edições, categorias, indicados, bingo e apuração ao vivo
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {editions.length > 0 && (
                <select
                  aria-label="Edição selecionada no admin"
                  value={selectedEditionId || ''}
                  onChange={(e) => setSelectedEditionId(Number(e.target.value))}
                  className="tabular-score rounded-lg border border-line-control bg-obsidian px-3 py-2 font-mono text-xs font-semibold text-gold-300 transition hover:border-gold-500/60 focus:border-gold-500"
                >
                  {editions.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      TGA {ed.year} ({ed.categories_count} cat.)
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            </div>
          </div>

          {/* Integrated Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Abas do painel administrativo"
            className="flex flex-wrap gap-1.5 border-t border-line bg-panel/45 px-4 py-2.5 sm:px-5"
          >
            {[
              { id: 'categories', label: 'Categorias & Indicados', icon: ListChecks },
              { id: 'winners', label: 'Apuração (Ao Vivo)', icon: Award },
              { id: 'side_bets', label: `Bingo / Extras (${sideBets.length})`, icon: Dices },
              { id: 'announcements', label: `Anúncios (${announcements.length})`, icon: Megaphone },
              { id: 'editions', label: 'Edições & Backup', icon: Calendar },
              { id: 'voters', label: `Participantes (${voters.length})`, icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-gold-500 text-obsidian'
                      : 'border border-transparent text-ink-muted hover:border-line hover:bg-obsidian hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-crimson-500/40 bg-crimson-500/15 px-4 py-3 text-xs font-semibold text-crimson-300"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{loadError}</span>
            </span>
            <button
              type="button"
              onClick={() => reloadAll(selectedEditionId)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-crimson-500/40 bg-obsidian px-3 py-1 font-bold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Tentar novamente</span>
            </button>
          </div>
        )}

        <div className="animate-broadcast-in">
          {activeTab === 'editions' && (
            <EditionsTab
              editions={editions}
              selectedEditionId={selectedEditionId}
              onSelectEdition={setSelectedEditionId}
              onReload={reloadAll}
              onSwitchToCategories={() => setActiveTab('categories')}
              notify={notify}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesTab
              currentEdition={currentEdition}
              editions={editions}
              categories={categories}
              selectedEditionId={selectedEditionId}
              onReload={reloadAll}
              onOpenImportModal={() => setImportModalOpen(true)}
              onSwitchToEditions={() => setActiveTab('editions')}
              notify={notify}
            />
          )}

          {activeTab === 'winners' && (
            <WinnersTab
              currentEdition={currentEdition}
              categories={categories}
              sideBets={sideBets}
              selectedEditionId={selectedEditionId}
              onReload={reloadAll}
              notify={notify}
            />
          )}

          {activeTab === 'side_bets' && (
            <SideBetsTab
              currentEdition={currentEdition}
              sideBets={sideBets}
              selectedEditionId={selectedEditionId}
              onReload={reloadAll}
              notify={notify}
            />
          )}

          {activeTab === 'announcements' && (
            <AnnouncementsTab
              currentEdition={currentEdition}
              announcements={announcements}
              hasPreset={hasAnnouncementsPreset}
              selectedEditionId={selectedEditionId}
              onReload={reloadAll}
              notify={notify}
            />
          )}

          {activeTab === 'voters' && (
            <VotersTab
              voters={voters}
              users={users}
              selectedEditionId={selectedEditionId}
              onReload={reloadAll}
              notify={notify}
            />
          )}
        </div>
      </main>

      <ImportJsonModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        currentEdition={currentEdition}
        selectedEditionId={selectedEditionId}
        onReload={reloadAll}
        notify={notify}
      />
    </div>
  );
}

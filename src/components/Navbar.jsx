import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  BarChart3,
  ChevronDown,
  Compass,
  Grid3X3,
  LogIn,
  LogOut,
  Megaphone,
  Trophy,
  User,
  Vote,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import AccountModal from './AccountModal';
import FeatureFinderModal from './FeatureFinderModal';

export default function Navbar({ editions = [], selectedYear, onSelectYear }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);

  const isRanking = location.pathname === '/ranking';
  const isBingo = location.pathname === '/bingo';
  const isAnnouncements = location.pathname === '/anuncios';
  const isHistory = location.pathname === '/historico';
  const isArchive = location.pathname === '/arquivo';
  const isQuiz = location.pathname === '/quiz';
  const isAdmin = location.pathname.startsWith('/admin');
  const isAuth = location.pathname === '/entrar';
  const isHome =
    !isRanking &&
    !isBingo &&
    !isAnnouncements &&
    !isHistory &&
    !isArchive &&
    !isQuiz &&
    !isAdmin &&
    !isAuth;

  const selectedEditionObj = editions.find((ed) => ed.year === selectedYear) || null;
  const poolYearQuery =
    selectedYear && !selectedEditionObj?.is_archive ? `?year=${selectedYear}` : '';
  const catalogYearQuery = selectedYear ? `?year=${selectedYear}` : '';
  const poolLabelYear =
    selectedYear && !selectedEditionObj?.is_archive ? selectedYear : new Date().getFullYear();

  const desktopTabs = [
    {
      to: `/${poolYearQuery}`,
      label: 'Palpites',
      scope: `Bolão ${poolLabelYear}`,
      active: isHome,
      multi: false,
    },
    {
      to: `/ranking${poolYearQuery}`,
      label: 'Ranking',
      scope: 'Ao vivo · E se?',
      active: isRanking,
      multi: false,
    },
    {
      to: `/bingo${poolYearQuery}`,
      label: 'Bingo',
      scope: '5×5 · Meu TGA',
      active: isBingo,
      multi: false,
    },
    {
      to: `/anuncios${catalogYearQuery}`,
      label: 'Anúncios',
      scope: '2014–2026',
      active: isAnnouncements,
      multi: true,
    },
    {
      to: '/arquivo',
      label: 'Arquivo TGA',
      scope: '2014–2025',
      active: isArchive,
      multi: true,
    },
    {
      to: '/historico',
      label: 'Hall da Fama',
      scope: 'Grupo',
      active: isHistory,
      multi: false,
    },
    {
      to: '/quiz',
      label: 'Minigame',
      scope: 'Quiz',
      active: isQuiz,
      multi: false,
    },
  ];

  const mobileTabs = [
    { to: `/${poolYearQuery}`, label: 'Palpites', icon: Vote, active: isHome },
    { to: `/ranking${poolYearQuery}`, label: 'Ranking', icon: BarChart3, active: isRanking },
    { to: `/bingo${poolYearQuery}`, label: 'Bingo', icon: Grid3X3, active: isBingo },
    {
      to: `/anuncios${catalogYearQuery}`,
      label: 'Anúncios',
      icon: Megaphone,
      active: isAnnouncements,
    },
    {
      to: '/arquivo',
      label: 'Arquivo',
      icon: ArchiveIcon,
      active: isArchive || isHistory || isQuiz,
    },
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:rounded focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-obsidian focus:shadow-float"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-40 border-b border-line-strong bg-stage">
        {/* Bold 2px Laranja TGA top keyline */}
        <div aria-hidden="true" className="h-[2px] w-full bg-gold-500" />

        {/* Row 1: Brand + Edition Year + Feature Finder + Account */}
        <div className="border-b border-line">
          <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-2 px-4 py-2">
            <div className="flex items-center gap-2.5">
              <Link
                to={`/${poolYearQuery}`}
                aria-label="TGA Winners — Ir para Palpites"
                className="group flex min-h-[38px] items-center gap-2 rounded py-0.5 pr-1 transition"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-gold-500/50 bg-gold-500/15 text-gold-400 transition group-hover:border-gold-400 group-hover:bg-gold-500 group-hover:text-obsidian">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-black uppercase tracking-tight text-ink sm:text-xl">
                  TGA <span className="text-gold-400">Winners</span>
                </span>
              </Link>

              {editions.length > 0 && !isAdmin && !isAuth && !isHistory && onSelectYear && (
                <div className="relative flex items-center">
                  <select
                    aria-label="Selecionar edição"
                    value={selectedYear || ''}
                    onChange={(e) => onSelectYear(Number(e.target.value))}
                    className="tabular-score min-h-[34px] appearance-none rounded border border-line-strong bg-obsidian py-1 pl-2.5 pr-7 font-mono text-xs font-bold text-gold-300 transition hover:border-gold-500 focus:border-gold-500"
                  >
                    {(() => {
                      const poolEditions = editions.filter((ed) => !ed.is_archive);
                      const archiveEditions = editions.filter((ed) => ed.is_archive);
                      if (poolEditions.length > 0 && archiveEditions.length > 0) {
                        return (
                          <>
                            <optgroup label="Bolão do Grupo">
                              {poolEditions.map((ed) => (
                                <option key={ed.id} value={ed.year}>
                                  {ed.year}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Arquivo Histórico TGA">
                              {archiveEditions.map((ed) => (
                                <option key={ed.id} value={ed.year}>
                                  {ed.year}
                                </option>
                              ))}
                            </optgroup>
                          </>
                        );
                      }
                      return editions.map((ed) => (
                        <option key={ed.id} value={ed.year}>
                          {ed.year}
                        </option>
                      ));
                    })()}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-dim"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => setFinderOpen(true)}
                  title="Onde encontro cada coisa?"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-gold-500/45 bg-gold-500/15 px-2.5 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
                >
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Onde encontro?</span>
                  <span className="sm:hidden">Guia</span>
                </button>
              )}

              {!isAdmin &&
                (user ? (
                  <div className="flex items-center gap-0.5 rounded border border-line-strong bg-obsidian p-0.5 text-xs text-ink">
                    <button
                      type="button"
                      onClick={() => setAccountOpen(true)}
                      title="Gerenciar conta e senha"
                      aria-label={`Minha conta (${user.username})`}
                      className="flex min-h-[34px] items-center gap-1.5 rounded px-2.5 py-1 transition hover:bg-panel"
                    >
                      <User className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                      <span className="max-w-[92px] truncate font-bold sm:max-w-[120px]">
                        {user.username}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={logout}
                      title="Sair da conta"
                      aria-label="Sair da conta"
                      className="hidden h-8 w-8 items-center justify-center rounded text-ink-dim transition hover:bg-panel hover:text-ink sm:flex"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/entrar"
                    aria-current={isAuth ? 'page' : undefined}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold transition ${
                      isAuth
                        ? 'bg-gold-500 text-obsidian'
                        : 'border border-gold-500/50 bg-gold-500/15 text-gold-300 hover:bg-gold-500 hover:text-obsidian'
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Entrar</span>
                  </Link>
                ))}
            </div>
          </div>
        </div>

        {/* Row 2 (Desktop): Swiss 2-Line Scope-Labeled Masthead Navigation */}
        {!isAdmin && (
          <div className="hidden bg-obsidian sm:block">
            <nav
              aria-label="Navegação principal"
              className="mx-auto flex max-w-5xl items-stretch overflow-x-auto px-4"
            >
              {desktopTabs.map((tab) => (
                <Link
                  key={tab.to}
                  to={tab.to}
                  aria-current={tab.active ? 'page' : undefined}
                  className={`flex shrink-0 flex-col justify-center gap-0.5 border-b-2 border-r border-r-line px-3.5 py-2 transition first:border-l first:border-l-line ${
                    tab.active
                      ? 'border-b-gold-500 bg-gold-500/15'
                      : 'border-b-transparent hover:bg-stage'
                  }`}
                >
                  <span
                    className={`text-xs font-bold leading-tight ${
                      tab.active ? 'text-gold-300' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </span>
                  <span
                    className={`font-mono text-[9.5px] font-semibold uppercase tracking-wide ${
                      tab.active
                        ? 'text-ink'
                        : tab.multi
                          ? 'text-gold-400/90'
                          : 'text-ink-dim'
                    }`}
                  >
                    {tab.scope}
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Compact labeled mobile bottom tab bar (<640px) */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-stage pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="grid h-14 grid-cols-5">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.label}
                to={tab.to}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
                  tab.active ? 'text-gold-400' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 top-0 h-[2px] bg-gold-500"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
      <FeatureFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        poolYearQuery={poolYearQuery}
      />
    </>
  );
}

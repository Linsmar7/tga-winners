import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Trophy,
  BarChart3,
  Shield,
  Vote,
  LogIn,
  LogOut,
  User,
  Crown,
  ChevronDown,
  Grid3X3,
  Megaphone,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import AccountModal from './AccountModal';

export default function Navbar({ editions = [], selectedYear, onSelectYear }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);

  const isRanking = location.pathname === '/ranking';
  const isBingo = location.pathname === '/bingo';
  const isAnnouncements = location.pathname === '/anuncios';
  const isHistory = location.pathname === '/historico';
  const isArchive = location.pathname === '/arquivo';
  const isQuiz = location.pathname === '/quiz';
  const isHistoryOrArchive = isHistory || isArchive || isQuiz;
  const isAdmin = location.pathname.startsWith('/admin');
  const isAuth = location.pathname === '/entrar';
  const isHome =
    !isRanking && !isBingo && !isAnnouncements && !isHistoryOrArchive && !isAdmin && !isAuth;

  const selectedEditionObj = editions.find((ed) => ed.year === selectedYear) || null;
  const poolYearQuery =
    selectedYear && !selectedEditionObj?.is_archive ? `?year=${selectedYear}` : '';
  const catalogYearQuery = selectedYear ? `?year=${selectedYear}` : '';

  const navLinkClass = (active) =>
    `relative flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-[13px] ${
      active
        ? 'bg-panel text-gold-400 ring-1 ring-gold-500/35'
        : 'text-ink-muted hover:bg-panel/70 hover:text-ink'
    }`;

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
    { to: '/historico', label: 'Histórico', icon: Crown, active: isHistoryOrArchive },
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:rounded-lg focus:bg-gold-500 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-obsidian focus:shadow-float"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-stage/95 backdrop-blur-md">
        {/* Broadcast top keyline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-gold-600 via-gold-400 to-live-400"
        />

        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <Link
              to={`/${poolYearQuery}`}
              aria-label="TGA Winners — Ir para Palpites"
              className="group flex min-h-[40px] items-center gap-2.5 rounded-lg py-1 pr-1 transition"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-400 transition group-hover:border-gold-400 group-hover:bg-gold-500/20">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold uppercase tracking-wide text-ink sm:text-xl">
                TGA <span className="text-gold-400">Winners</span>
              </span>
            </Link>

            {editions.length > 0 && !isAdmin && !isAuth && !isHistory && onSelectYear && (
              <div className="relative flex items-center">
                <select
                  aria-label="Selecionar edição"
                  value={selectedYear || ''}
                  onChange={(e) => onSelectYear(Number(e.target.value))}
                  className="tabular-score min-h-[38px] appearance-none rounded-lg border border-line-control bg-obsidian py-1 pl-2.5 pr-7 font-mono text-xs font-semibold text-gold-300 transition hover:border-gold-500/60 focus:border-gold-500"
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

          <nav aria-label="Navegação principal" className="flex items-center gap-1 sm:gap-1.5">
            <div className="hidden items-center gap-1 sm:flex sm:gap-1.5">
              <Link
                to={`/${poolYearQuery}`}
                aria-label="Palpites"
                aria-current={isHome ? 'page' : undefined}
                className={navLinkClass(isHome)}
              >
                <Vote className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Palpites</span>
              </Link>

              <Link
                to={`/ranking${poolYearQuery}`}
                aria-label="Ranking"
                aria-current={isRanking ? 'page' : undefined}
                className={navLinkClass(isRanking)}
              >
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ranking</span>
              </Link>

              <Link
                to={`/bingo${poolYearQuery}`}
                title="Bingo 5x5 e Lista de Previsões"
                aria-label="Bingo e Previsões"
                aria-current={isBingo ? 'page' : undefined}
                className={navLinkClass(isBingo)}
              >
                <Grid3X3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Bingo</span>
              </Link>

              <Link
                to={`/anuncios${catalogYearQuery}`}
                title="Jogos Anunciados"
                aria-label="Anúncios"
                aria-current={isAnnouncements ? 'page' : undefined}
                className={navLinkClass(isAnnouncements)}
              >
                <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Anúncios</span>
              </Link>

              <Link
                to="/historico"
                title="Hall da Fama e Arquivo Histórico TGA"
                aria-label="Histórico e Arquivo TGA"
                aria-current={isHistoryOrArchive ? 'page' : undefined}
                className={navLinkClass(isHistoryOrArchive)}
              >
                <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="lg:hidden">Histórico</span>
                <span className="hidden lg:inline">Hall da Fama</span>
              </Link>

              <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-line" />
            </div>

            {!isAdmin &&
              (user ? (
                <div className="flex items-center gap-0.5 rounded-lg border border-line bg-obsidian/90 p-0.5 text-xs text-ink">
                  <button
                    type="button"
                    onClick={() => setAccountOpen(true)}
                    title="Gerenciar conta e senha"
                    aria-label={`Minha conta (${user.username})`}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-md px-2.5 py-1 transition hover:bg-panel"
                  >
                    <User className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                    <span className="max-w-[92px] truncate font-semibold sm:max-w-[116px]">
                      {user.username}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    title="Sair da conta"
                    aria-label="Sair da conta"
                    className="hidden h-9 w-9 items-center justify-center rounded-md text-ink-dim transition hover:bg-panel hover:text-ink sm:flex"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/entrar"
                  aria-current={isAuth ? 'page' : undefined}
                  className={`flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-[13px] ${
                    isAuth
                      ? 'bg-gold-500 text-obsidian'
                      : 'border border-gold-500/40 bg-gold-500/10 text-gold-300 hover:bg-gold-500 hover:text-obsidian'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Entrar</span>
                </Link>
              ))}

            <Link
              to="/admin"
              title="Painel Admin"
              aria-label="Painel Admin"
              aria-current={isAdmin ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-lg transition sm:h-9 sm:w-9 ${
                isAdmin
                  ? 'bg-panel text-gold-400 ring-1 ring-gold-500/35'
                  : 'text-ink-dim hover:bg-panel hover:text-ink'
              }`}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Compact labeled mobile bottom tab bar (<640px) */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-stage/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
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
                    className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-gold-400"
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
    </>
  );
}

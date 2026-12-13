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
  Megaphone,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import AccountModal from './AccountModal';

export default function Navbar({ editions = [], selectedYear, onSelectYear }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);

  const isRanking = location.pathname === '/ranking';
  const isAnnouncements = location.pathname === '/anuncios';
  const isHistory = location.pathname === '/historico';
  const isAdmin = location.pathname.startsWith('/admin');
  const isAuth = location.pathname === '/entrar';
  const isHome = !isRanking && !isAnnouncements && !isHistory && !isAdmin && !isAuth;

  const yearQuery = selectedYear ? `?year=${selectedYear}` : '';

  const navLinkClass = (active) =>
    `relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-[13px] ${
      active
        ? 'bg-panel text-gold-400 ring-1 ring-gold-500/35'
        : 'text-ink-muted hover:bg-panel/70 hover:text-ink'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-stage/95 backdrop-blur-md">
        {/* Broadcast top keyline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-gold-600 via-gold-400 to-live-400"
        />

        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <Link
              to={`/${yearQuery}`}
              className="group flex items-center gap-2.5 rounded-lg py-1 pr-1 transition"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/15 text-gold-400 transition group-hover:border-gold-400 group-hover:bg-gold-500/20">
                <Trophy className="h-4 w-4" />
              </span>
              <span className="hidden font-display text-xl font-extrabold uppercase tracking-wide text-ink sm:inline">
                TGA <span className="text-gold-400">Winners</span>
              </span>
            </Link>

            {editions.length > 0 && !isAdmin && !isAuth && !isHistory && onSelectYear && (
              <div className="relative flex items-center">
                <select
                  aria-label="Selecionar edição"
                  value={selectedYear || ''}
                  onChange={(e) => onSelectYear(Number(e.target.value))}
                  className="tabular-score appearance-none rounded-lg border border-line bg-obsidian py-1 pl-2.5 pr-7 font-mono text-xs font-semibold text-gold-300 transition hover:border-line-strong focus:border-gold-500"
                >
                  {editions.map((ed) => (
                    <option key={ed.id} value={ed.year}>
                      {ed.year}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-dim" />
              </div>
            )}
          </div>

          <nav aria-label="Navegação principal" className="flex items-center gap-1 sm:gap-1.5">
            <Link to={`/${yearQuery}`} className={navLinkClass(isHome)}>
              <Vote className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Palpites</span>
            </Link>

            <Link to={`/ranking${yearQuery}`} className={navLinkClass(isRanking)}>
              <BarChart3 className="h-4 w-4 shrink-0" />
              <span>Ranking</span>
            </Link>

            <Link
              to={`/anuncios${yearQuery}`}
              title="Jogos Anunciados"
              className={navLinkClass(isAnnouncements)}
            >
              <Megaphone className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Anúncios</span>
            </Link>

            <Link to="/historico" title="Hall da Fama" className={navLinkClass(isHistory)}>
              <Crown className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">Histórico</span>
            </Link>

            <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-line sm:inline-block" />

            {!isAdmin &&
              (user ? (
                <div className="flex items-center gap-0.5 rounded-lg border border-line bg-obsidian/90 py-1 pl-1.5 pr-1 text-xs text-ink">
                  <button
                    type="button"
                    onClick={() => setAccountOpen(true)}
                    title="Gerenciar conta e senha"
                    className="flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition hover:bg-panel"
                  >
                    <User className="h-3.5 w-3.5 text-gold-400" />
                    <span className="max-w-[76px] truncate font-semibold sm:max-w-[116px]">
                      {user.username}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    title="Sair da conta"
                    aria-label="Sair da conta"
                    className="rounded-md p-1 text-ink-dim transition hover:bg-panel hover:text-ink"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/entrar"
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 sm:text-[13px] ${
                    isAuth
                      ? 'bg-gold-500 text-obsidian'
                      : 'border border-gold-500/40 bg-gold-500/10 text-gold-300 hover:bg-gold-500 hover:text-obsidian'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Entrar</span>
                </Link>
              ))}

            <Link
              to="/admin"
              title="Painel Admin"
              aria-label="Painel Admin"
              className={`flex items-center justify-center rounded-lg p-1.5 transition sm:px-2 sm:py-1.5 ${
                isAdmin
                  ? 'bg-panel text-gold-400 ring-1 ring-gold-500/35'
                  : 'text-ink-dim hover:bg-panel hover:text-ink'
              }`}
            >
              <Shield className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </>
  );
}

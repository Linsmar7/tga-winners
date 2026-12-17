import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Crown,
  Gamepad2,
  Loader2,
  Medal,
  Trophy,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PositionBadge from '../components/ui/PositionBadge';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { isUserEntry } from '../lib/formatters';

export default function History() {
  useDocumentTitle('Hall da Fama');
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [expandedKey, setExpandedKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/history')
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const championsByYear = data?.champions_by_year || [];
  const leaderboard = data?.leaderboard || [];
  const maxPoints = Math.max(1, ...leaderboard.map((p) => p.total_points || 0));
  const isCompletelyEmpty = championsByYear.length === 0 && leaderboard.length === 0;

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <Navbar editions={data?.editions || []} />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {/* Broadcast Header Band */}
        <section className="surface-stage mb-6 overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                  Hall da <span className="text-gold-400">Fama</span>
                </h1>
                <p className="mt-1.5 text-xs text-ink-muted">
                  Campeões de cada edição e ranking histórico acumulado de todos os anos
                </p>
              </div>
            </div>

            {!loading && !error && !isCompletelyEmpty && (
              <div className="tabular-score flex items-center gap-3 font-mono text-xs text-ink-muted">
                <div className="rounded-lg border border-line bg-obsidian px-3 py-2 text-center">
                  <span className="block font-display text-xl font-extrabold leading-none text-gold-400">
                    {championsByYear.length}
                  </span>
                  <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Edições</span>
                </div>
                <div className="rounded-lg border border-line bg-obsidian px-3 py-2 text-center">
                  <span className="block font-display text-xl font-extrabold leading-none text-ink">
                    {leaderboard.length}
                  </span>
                  <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Jogadores</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-panel/45 px-4 py-3 sm:px-5">
            <div
              role="navigation"
              aria-label="Alternar entre Hall da Fama, Arquivo TGA e Minigame"
              className="inline-flex rounded-lg border border-line bg-obsidian p-0.5"
            >
              <Link
                to="/historico"
                aria-current="page"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-elevated px-3 py-1 text-xs font-bold text-gold-400"
              >
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hall da Fama</span>
              </Link>
              <Link
                to="/arquivo"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-ink-muted transition hover:text-ink"
              >
                <ArchiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Arquivo TGA</span>
              </Link>
              <Link
                to="/quiz"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-ink-muted transition hover:text-ink"
              >
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Minigame</span>
              </Link>
            </div>

            <Link
              to="/arquivo"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 transition hover:text-gold-400"
            >
              <span>Explorar vencedores oficiais 2014–2026</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-ink-muted">
            <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
            <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">
              Carregando histórico...
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
          >
            {error}
          </div>
        ) : isCompletelyEmpty ? (
          <div className="surface-stage rounded-xl p-8 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Trophy className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Esperando o primeiro campeão
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Assim que a primeira edição do bolão for disputada, os campeões anuais e o ranking
              acumulado de todos os anos ficarão eternizados aqui.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
              >
                <span>Ir para Palpites</span>
              </Link>
              <Link
                to="/arquivo"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-gold-500/45 bg-gold-500/15 px-5 py-2.5 text-sm font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
              >
                <ArchiveIcon className="h-4 w-4" aria-hidden="true" />
                <span>Explorar Arquivo TGA</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-broadcast-in space-y-6">
            {/* Yearly Champions Plaques */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  Campeões por Edição
                </h2>
              </div>

              {championsByYear.length === 0 ? (
                <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
                  Nenhuma edição registrada ainda.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {championsByYear.map((ed) => (
                    <Link
                      key={ed.edition_id}
                      to={`/ranking?year=${ed.year}`}
                      className="surface-stage group flex flex-col justify-between rounded-xl p-4 transition hover:border-gold-500/55"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-2xl font-extrabold uppercase tracking-wide text-gold-400">
                          TGA {ed.year}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              ed.is_finished
                                ? 'border border-live-500/35 bg-live-500/15 text-live-300'
                                : 'border border-line bg-obsidian text-ink-dim'
                            }`}
                          >
                            {ed.is_finished ? 'Finalizada' : 'Em andamento'}
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-ink-dim transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold-400" />
                        </div>
                      </div>

                      {ed.champions.length > 0 ? (
                        <div className="mt-4 flex items-end justify-between gap-2 border-t border-line/80 pt-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-sm font-bold text-ink transition group-hover:text-gold-300">
                              <Trophy className="h-4 w-4 shrink-0 text-gold-400" />
                              <span className="truncate">
                                {ed.champions.map((c) => c.nickname).join(' & ')}
                              </span>
                            </div>
                            <p className="tabular-score mt-0.5 text-xs text-ink-muted">
                              {ed.champions[0].will_win_hits} acertos · {ed.voters_count}{' '}
                              participantes
                            </p>
                          </div>
                          <div className="tabular-score shrink-0 text-right">
                            <span className="font-display text-2xl font-extrabold leading-none text-ink">
                              {ed.champions[0].total_points}
                            </span>
                            <span className="ml-1 font-mono text-[10px] uppercase text-ink-dim">
                              pts
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-4 border-t border-line/80 pt-3 text-xs text-ink-dim">
                          Aguardando apuração ({ed.voters_count} participantes)
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* All-Time Cumulative Standings */}
            <section className="surface-stage overflow-hidden rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  Ranking Geral Acumulado{' '}
                  <span className="tabular-score font-mono text-sm text-gold-400">
                    ({leaderboard.length})
                  </span>
                </h2>
                <span className="text-xs text-ink-dim">
                  Clique em um jogador para ver o desempenho ano a ano
                </span>
              </div>

              {leaderboard.length === 0 ? (
                <div className="p-10 text-center text-sm text-ink-muted">
                  Nenhum participante registrado ainda.
                </div>
              ) : (
                <div className="divide-y divide-line/80">
                  {leaderboard.map((player) => {
                    const isExpanded = expandedKey === player.key;
                    const isMe = isUserEntry(player, user);
                    const barWidth =
                      player.total_points > 0
                        ? Math.max(4, Math.round((player.total_points / maxPoints) * 100))
                        : 0;

                    return (
                      <div key={player.key}>
                        <button
                          type="button"
                          onClick={() => setExpandedKey(isExpanded ? null : player.key)}
                          aria-expanded={isExpanded}
                          className={`group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-panel/60 sm:px-5 ${
                            isMe ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/35' : ''
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3.5">
                            <PositionBadge position={player.position} />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-bold text-ink transition group-hover:text-gold-300">
                                  {player.nickname}
                                </span>
                                {player.titles > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/35 bg-gold-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                                    <Crown className="h-3 w-3" />
                                    <span>{player.titles}× campeão</span>
                                  </span>
                                )}
                                {isMe && (
                                  <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-bold text-gold-300">
                                    Você
                                  </span>
                                )}
                              </div>
                              <p className="tabular-score mt-0.5 text-xs text-ink-muted">
                                {player.editions_played}{' '}
                                {player.editions_played === 1 ? 'edição' : 'edições'} ·{' '}
                                {player.podiums} pódios · média {player.avg_accuracy_pct}%
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <div className="hidden w-24 sm:block">
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                                <div
                                  className={`h-full rounded-full ${
                                    player.position === 1 ? 'bg-gold-500' : 'bg-signal-400/80'
                                  }`}
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
                            </div>

                            <div className="tabular-score flex min-w-[76px] items-baseline justify-end gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1">
                              <span className="font-display text-xl font-extrabold leading-none text-gold-300">
                                {player.total_points}
                              </span>
                              <span className="font-mono text-[10px] font-semibold uppercase text-ink-dim">
                                pts
                              </span>
                            </div>

                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-gold-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-ink-dim" />
                            )}
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-line bg-obsidian/70 px-4 py-3.5 sm:px-5">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {player.editions.map((ed) => (
                                <Link
                                  key={ed.year}
                                  to={`/ranking?year=${ed.year}`}
                                  className="flex items-center justify-between rounded-lg border border-line bg-stage px-3.5 py-2.5 text-xs transition hover:border-gold-500/45"
                                >
                                  <div>
                                    <span className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-ink">
                                      <span>TGA {ed.year}</span>
                                      {ed.hit_goty && (
                                        <span
                                          title="Cravou o GOTY"
                                          className="inline-flex items-center gap-1 rounded-md border border-gold-500/35 bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300"
                                        >
                                          <Crown className="h-3 w-3" aria-hidden="true" />
                                          <span>GOTY</span>
                                        </span>
                                      )}
                                    </span>
                                    <p className="tabular-score text-[11px] text-ink-muted">
                                      {ed.will_win_hits} acertos · {ed.accuracy_pct}%
                                    </p>
                                  </div>
                                  <div className="tabular-score text-right">
                                    <span className="inline-flex items-center gap-1 font-mono font-bold text-gold-400">
                                      {ed.position && <Medal className="h-3.5 w-3.5" />}
                                      {ed.position ? `#${ed.position}` : '—'}
                                    </span>
                                    <span className="block font-mono text-[11px] text-ink">
                                      {ed.total_points} pts
                                    </span>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Flame, Gamepad2, Loader2, Play, Trophy } from 'lucide-react';
import PositionBadge from '../ui/PositionBadge';
import { apiFetch } from '../../lib/api';

const MODE_FILTERS = [
  { key: 'goty_run', label: 'Maratona GOTY', mode: 'goty_run', questionCount: null },
  { key: 'mix_10', label: 'Mix 10', mode: 'mix', questionCount: 10 },
  { key: 'mix_20', label: 'Mix 20', mode: 'mix', questionCount: 20 },
  { key: 'edition', label: 'Por Edição', mode: 'edition', questionCount: null },
  { key: 'all', label: 'Geral', mode: 'all', questionCount: null },
];

function formatEntryModeTag(entry) {
  if (entry.mode === 'goty_run') return 'Maratona GOTY';
  if (entry.mode === 'edition' && entry.target_year) return `TGA ${entry.target_year}`;
  if (entry.mode === 'mix') return `Mix ${entry.total_questions}`;
  return entry.mode;
}

export default function QuizLeaderboard({
  editions = [],
  user = null,
  initialMode = 'goty_run',
  initialYear = null,
  refreshKey = 0,
  onStartMode,
}) {
  const defaultYear = initialYear || editions[0]?.year || 2025;
  const [filterKey, setFilterKey] = useState(() => {
    if (initialMode === 'edition') return 'edition';
    if (initialMode === 'mix') return 'mix_10';
    if (initialMode === 'all') return 'all';
    return 'goty_run';
  });
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialYear && editions.some((e) => e.year === initialYear)) {
      setSelectedYear(initialYear);
    } else if (!selectedYear && editions.length > 0) {
      setSelectedYear(editions[0].year);
    }
  }, [initialYear, editions, selectedYear]);

  const activeFilter = MODE_FILTERS.find((f) => f.key === filterKey) || MODE_FILTERS[0];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('mode', activeFilter.mode);
    if (activeFilter.mode === 'edition' && selectedYear) {
      params.set('year', String(selectedYear));
    }
    if (activeFilter.questionCount) {
      params.set('question_count', String(activeFilter.questionCount));
    }

    apiFetch(`/api/quiz/leaderboard?${params.toString()}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeFilter.mode, activeFilter.questionCount, selectedYear, refreshKey]);

  const entries = data?.entries || [];
  const maxScore = Math.max(1, ...entries.map((e) => e.score || 0));

  return (
    <section className="surface-stage overflow-hidden rounded-xl">
      <div className="flex flex-col gap-3 border-b border-line bg-panel/55 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide text-ink">
            <Trophy className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Placar do Minigame</span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Pontuação própria do minigame — totalmente separada do Ranking oficial e do Bingo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filtrar placar do minigame por modo"
            className="flex flex-wrap items-center rounded-lg border border-line bg-obsidian p-0.5"
          >
            {MODE_FILTERS.map((item) => {
              const active = item.key === filterKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterKey(item.key)}
                  className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-bold transition ${
                    active ? 'bg-elevated text-gold-400' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {activeFilter.mode === 'edition' && editions.length > 0 && (
            <select
              aria-label="Selecionar ano do placar"
              value={selectedYear || ''}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="tabular-score min-h-[36px] rounded-lg border border-line-control bg-obsidian px-2.5 py-1 font-mono text-xs font-semibold text-gold-300 focus:border-gold-500"
            >
              {editions.map((ed) => (
                <option key={ed.year} value={ed.year}>
                  TGA {ed.year}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-14 text-ink-muted">
          <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
          <p className="mt-2.5 font-mono text-xs uppercase tracking-wider text-ink-dim">
            Carregando placar...
          </p>
        </div>
      ) : error ? (
        <div role="alert" className="p-6 text-center text-xs text-crimson-300">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
            <Gamepad2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-xl font-bold uppercase tracking-wide text-ink">
            Nenhuma pontuação registrada ainda
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
            Seja o primeiro a cravar um recorde neste modo e assumir o topo do placar do minigame.
          </p>
          {onStartMode && (
            <button
              type="button"
              onClick={() =>
                onStartMode({
                  mode: activeFilter.mode === 'all' ? 'goty_run' : activeFilter.mode,
                  year: selectedYear,
                  questionCount: activeFilter.questionCount || 10,
                })
              }
              className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jogar este modo</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-line/80">
          {entries.map((entry) => {
            const isMe = Boolean(user && entry.user_id && Number(entry.user_id) === Number(user.id));
            const barWidth =
              entry.score > 0 ? Math.max(6, Math.round((entry.score / maxScore) * 100)) : 0;

            return (
              <div
                key={entry.key}
                className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-5 ${
                  isMe ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/30' : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <PositionBadge position={entry.position} size="sm" />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-ink">
                        {entry.player_name}
                      </span>
                      {isMe && (
                        <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-bold text-gold-300">
                          Você
                        </span>
                      )}
                      {entry.is_guest && (
                        <span className="rounded-md border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-ink-dim">
                          Convidado
                        </span>
                      )}
                      {activeFilter.mode === 'all' && (
                        <span className="rounded-md border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          {formatEntryModeTag(entry)}
                        </span>
                      )}
                    </div>

                    <p className="tabular-score mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                      <span>
                        {entry.correct_count}/{entry.total_questions} acertos ({entry.accuracy_pct}
                        %)
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-gold-300">
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        <span>{entry.best_streak}×</span>
                      </span>
                      {entry.attempts_count > 1 && (
                        <span className="text-ink-dim">· {entry.attempts_count} partidas</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="hidden w-24 sm:block">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                      <div
                        className={`h-full rounded-full ${
                          entry.position === 1 ? 'bg-gold-500' : 'bg-signal-400/80'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  <div className="tabular-score flex min-w-[78px] items-baseline justify-end gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1">
                    <span className="font-display text-xl font-extrabold leading-none text-gold-300">
                      {entry.score}
                    </span>
                    <span className="font-mono text-[10px] font-semibold uppercase text-ink-dim">
                      pts
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

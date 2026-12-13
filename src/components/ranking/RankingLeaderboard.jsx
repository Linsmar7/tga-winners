import React, { useMemo, useState } from 'react';
import { ChevronRight, Info } from 'lucide-react';
import PositionBadge from '../ui/PositionBadge';
import BadgeIcon from '../ui/BadgeIcon';

export default function RankingLeaderboard({
  ranking = [],
  myVoterId,
  decidedCategoriesCount = 0,
  onSelectVoter,
}) {
  const [showLegend, setShowLegend] = useState(false);
  const maxPoints = Math.max(1, ...ranking.map((r) => r.total_points || 0));

  const uniqueBadges = useMemo(() => {
    const map = new Map();
    for (const r of ranking) {
      for (const b of r.badges || []) {
        if (!map.has(b.id)) map.set(b.id, b);
      }
    }
    return Array.from(map.values());
  }, [ranking]);

  return (
    <section className="surface-stage overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
          Classificação Geral{' '}
          <span className="tabular-score font-mono text-sm text-gold-400">({ranking.length})</span>
        </h2>
        <div className="flex items-center gap-2.5">
          {uniqueBadges.length > 0 && (
            <button
              type="button"
              aria-expanded={showLegend}
              onClick={() => setShowLegend((v) => !v)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-line bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <Info className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              <span>Legenda dos selos</span>
            </button>
          )}
          <span className="hidden text-xs text-ink-dim sm:inline">
            Clique em um amigo para ver os palpites
          </span>
        </div>
      </div>

      {showLegend && uniqueBadges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-obsidian/70 px-4 py-2.5 sm:px-5">
          {uniqueBadges.map((b) => (
            <BadgeIcon key={b.id} badge={b} showLabel />
          ))}
        </div>
      )}

      {ranking.length === 0 ? (
        <div className="p-10 text-center text-sm text-ink-muted">
          Nenhum palpite registrado nesta edição ainda.
        </div>
      ) : (
        <div className="divide-y divide-line/80">
          {ranking.map((entry) => {
            const isMe = myVoterId === entry.voter_id;
            const barWidth = entry.total_points > 0 ? Math.max(4, Math.round((entry.total_points / maxPoints) * 100)) : 0;

            return (
              <button
                key={entry.voter_id}
                type="button"
                onClick={() => onSelectVoter(entry.voter_id)}
                className={`group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-panel/60 sm:px-5 ${
                  isMe ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/35' : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <PositionBadge position={entry.position} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-ink transition group-hover:text-gold-300">
                        {entry.nickname}
                      </p>
                      {isMe && (
                        <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-bold text-gold-300">
                          Você
                        </span>
                      )}
                      {(entry.badges || []).map((b) => (
                        <BadgeIcon key={b.id} badge={b} />
                      ))}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                      <span className="tabular-score">
                        {entry.will_win_hits} Vai Ganhar
                        {entry.want_win_bonus_hits > 0 && ` · ${entry.want_win_bonus_hits} Zebra`}
                        {entry.side_bet_hits > 0 && ` · ${entry.side_bet_hits} Extra`}
                        {decidedCategoriesCount > 0 && ` · ${entry.accuracy_pct}%`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {/* Inline relative score bar on desktop */}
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

                  <div className="tabular-score flex min-w-[74px] items-baseline justify-end gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1">
                    <span className="font-display text-xl font-extrabold leading-none text-gold-300">
                      {entry.total_points}
                    </span>
                    <span className="font-mono text-[10px] font-semibold uppercase text-ink-dim">
                      pts
                    </span>
                  </div>

                  <ChevronRight className="h-4 w-4 text-ink-dim transition group-hover:translate-x-0.5 group-hover:text-gold-400" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

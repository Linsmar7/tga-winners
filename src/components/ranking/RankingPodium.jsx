import React from 'react';
import { Crown, Medal } from 'lucide-react';
import BadgeIcon from '../ui/BadgeIcon';

export default function RankingPodium({
  topThree = [],
  tiedOnPodiumCount = 0,
  myVoterId,
  onSelectVoter,
}) {
  if (topThree.length === 0) return null;

  return (
    <section aria-label="Pódio atual" className="space-y-2">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
        {topThree.map((entry, idx) => {
          const isMe = myVoterId === entry.voter_id;
          const isFirst = entry.position === 1;
          const isSecond = entry.position === 2;

          // Olympic layout on sm+: #2 on left, #1 elevated in center, #3 on right
          const orderClass =
            topThree.length === 3
              ? idx === 0
                ? 'sm:order-2'
                : idx === 1
                  ? 'sm:order-1'
                  : 'sm:order-3'
              : '';

          const toneClass = isFirst
            ? 'border-gold-500/60 bg-gradient-to-b from-gold-500/15 via-stage to-stage sm:py-6'
            : isSecond
              ? 'border-medal-silver/40 bg-gradient-to-b from-medal-silver/15 via-stage to-stage sm:py-4'
              : 'border-medal-bronze/45 bg-gradient-to-b from-medal-bronze-deep/20 via-stage to-stage sm:py-4';

          const rankColor = isFirst
            ? 'text-gold-400'
            : isSecond
              ? 'text-medal-silver'
              : 'text-medal-bronze';

          const badges = entry.badges || [];

          return (
            <div
              key={entry.voter_id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectVoter(entry.voter_id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectVoter(entry.voter_id);
                }
              }}
              className={`group flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left shadow-stage transition hover:border-gold-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/70 ${toneClass} ${orderClass} ${
                isMe ? 'ring-2 ring-gold-400/70' : ''
              }`}
            >
              <div className="min-w-0">
                <div
                  className={`flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider ${rankColor}`}
                >
                  {isFirst ? (
                    <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Medal className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>#{entry.position} Lugar</span>
                  {isMe && (
                    <span className="rounded bg-gold-500 px-1.5 py-0.5 font-sans text-[10px] font-extrabold text-obsidian">
                      VOCÊ
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <p
                    className={`truncate font-bold text-ink transition group-hover:text-gold-300 ${
                      isFirst ? 'text-lg' : 'text-base'
                    }`}
                  >
                    {entry.nickname}
                  </p>
                </div>

                {badges.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {badges.slice(0, 5).map((b) => (
                      <BadgeIcon key={b.id} badge={b} />
                    ))}
                    {badges.length > 5 && (
                      <span className="font-mono text-[10px] font-bold text-ink-dim">
                        +{badges.length - 5}
                      </span>
                    )}
                  </div>
                )}

                <p className="tabular-score mt-1.5 text-xs text-ink-muted">
                  {entry.will_win_hits} acertos
                  {entry.want_win_bonus_hits > 0 && ` · +${entry.want_win_bonus_hits} zebra`}
                  {entry.side_bet_hits > 0 && ` · +${entry.side_bet_hits} extra`}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <span
                  className={`tabular-score block font-display font-extrabold leading-none text-ink ${
                    isFirst ? 'text-4xl text-gold-300' : 'text-3xl'
                  }`}
                >
                  {entry.total_points}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                  pts
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {tiedOnPodiumCount > 0 && (
        <p className="text-right font-mono text-[11px] font-semibold text-gold-300">
          +{tiedOnPodiumCount}{' '}
          {tiedOnPodiumCount === 1 ? 'participante empatado' : 'participantes empatados'} no pódio
          (veja a classificação abaixo)
        </p>
      )}
    </section>
  );
}

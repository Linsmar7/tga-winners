import React from 'react';
import { ChevronRight, Crown, Grid3X3, ListChecks, ShieldAlert, Trophy } from 'lucide-react';
import PositionBadge from '../ui/PositionBadge';

export default function BingoLeaderboardSection({
  leaderboard = [],
  myUserId,
  onSelectUser,
}) {
  const maxPoints = Math.max(1, ...leaderboard.map((e) => e.total_points || 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 rounded-xl border border-signal-400/35 bg-signal-500/10 px-4 py-3 text-xs text-ink-muted">
        <ShieldAlert className="h-4 w-4 shrink-0 text-signal-400" aria-hidden="true" />
        <span>
          <strong className="text-ink">Placar independente:</strong> esta classificação soma apenas
          os pontos do <strong className="text-gold-300">Bingo 5×5</strong>, da{' '}
          <strong className="text-gold-300">Lista de Previsões (máx. 20)</strong> e do{' '}
          <strong className="text-gold-300">Meu TGA Pessoal</strong>. Não altera em nada o Ranking
          oficial das premiações.
        </span>
      </div>

      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Placar Bingo &amp; Previsões{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">
              ({leaderboard.length})
            </span>
          </h2>
          <span className="text-xs text-ink-dim">
            Clique em um participante para ver o Bingo 5×5, as previsões e o Meu TGA
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="p-10 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">
              Ninguém montou cartela, previsões ou Meu TGA ainda.
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Monte seu Bingo 5×5, suas Previsões ou o Meu TGA Pessoal para inaugurar este placar!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line/80">
            {leaderboard.map((entry) => {
              const isMe = myUserId === entry.user_id;
              const barWidth =
                entry.total_points > 0
                  ? Math.max(4, Math.round((entry.total_points / maxPoints) * 100))
                  : 0;

              return (
                <button
                  key={entry.user_id}
                  type="button"
                  onClick={() => onSelectUser(entry.user_id)}
                  className={`group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-panel/60 sm:px-5 ${
                    isMe ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/35' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <PositionBadge position={entry.position} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-ink transition group-hover:text-gold-300">
                          {entry.username}
                        </p>
                        {isMe && (
                          <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-bold text-gold-300">
                            Você
                          </span>
                        )}
                        {entry.is_blackout && (
                          <span className="rounded-md border border-gold-500/45 bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-300">
                            Cartela Cheia
                          </span>
                        )}
                        {entry.completed_lines_count > 0 && (
                          <span className="tabular-score rounded-md border border-live-500/35 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                            {entry.completed_lines_count} linha
                            {entry.completed_lines_count === 1 ? '' : 's'}
                          </span>
                        )}
                        {entry.personal_tga_goty_winner_hit && (
                          <span className="rounded-md border border-gold-500/45 bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-300">
                            Cravou GOTY
                          </span>
                        )}
                        {entry.personal_tga_sweeps_count > 0 && (
                          <span className="tabular-score rounded-md border border-live-500/35 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                            {entry.personal_tga_sweeps_count} gabarito
                            {entry.personal_tga_sweeps_count === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span className="tabular-score inline-flex items-center gap-1">
                          <Grid3X3 className="h-3 w-3 text-gold-400" aria-hidden="true" />
                          <span>
                            Bingo: <strong className="text-ink">{entry.bingo_points} pts</strong> (
                            {entry.marked_cells_count}/{entry.filled_cells_count} casas)
                          </span>
                        </span>
                        <span className="tabular-score inline-flex items-center gap-1">
                          <ListChecks className="h-3 w-3 text-signal-400" aria-hidden="true" />
                          <span>
                            Previsões:{' '}
                            <strong className="text-ink">{entry.predictions_points} pts</strong> (
                            {entry.predictions_hits}/{entry.predictions_count})
                          </span>
                        </span>
                        <span className="tabular-score inline-flex items-center gap-1">
                          <Crown className="h-3 w-3 text-gold-400" aria-hidden="true" />
                          <span>
                            Meu TGA:{' '}
                            <strong className="text-ink">
                              {entry.personal_tga_points || 0} pts
                            </strong>{' '}
                            {entry.personal_tga_picks_count > 0 ? (
                              <>
                                ({entry.personal_tga_nominee_hits || 0} ind.
                                {(entry.personal_tga_winner_hits || 0) > 0
                                  ? ` · ${entry.personal_tga_winner_hits} venc.`
                                  : ''}
                                )
                              </>
                            ) : (
                              '(—)'
                            )}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden w-24 sm:block">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                        <div
                          className={`h-full rounded-full ${
                            entry.position === 1 ? 'bg-gold-500' : 'bg-live-400/80'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>

                    <div className="tabular-score flex min-w-[78px] items-baseline justify-end gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1">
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
    </div>
  );
}

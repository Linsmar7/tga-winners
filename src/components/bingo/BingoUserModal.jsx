import React, { useEffect, useMemo, useState } from 'react';
import { Check, Grid3X3, ListChecks, Loader2, Star } from 'lucide-react';
import Modal from '../ui/Modal';
import { apiFetch } from '../../lib/api';
import { BINGO_COLUMNS, cellCoordLabel } from '../../lib/bingoSuggestions';

export default function BingoUserModal({ year, userId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!year || !userId) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch(`/api/editions/${year}/bingo/users/${userId}`)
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
  }, [year, userId]);

  const winningCellSet = useMemo(() => {
    const set = new Set();
    for (const line of data?.score?.completed_lines || []) {
      for (const idx of line.cells) set.add(idx);
    }
    return set;
  }, [data?.score?.completed_lines]);

  const subtitle = data?.score ? (
    <span className="tabular-score">
      <strong className="font-mono text-gold-300">{data.score.total_points} pts</strong>
      {' · '}
      Bingo {data.score.bingo_points} pts ({data.score.completed_lines_count} linha
      {data.score.completed_lines_count === 1 ? '' : 's'})
      {' · '}
      Previsões {data.score.predictions_points} pts ({data.score.predictions_hits}/
      {data.score.predictions_count})
      {(data.score.personal_tga_picks_count > 0 || data.score.personal_tga_points > 0) && (
        <>
          {' · '}
          Meu TGA {data.score.personal_tga_points || 0} pts ({data.score.personal_tga_nominee_hits || 0}{' '}
          ind.)
        </>
      )}
    </span>
  ) : null;

  return (
    <Modal
      open={Boolean(userId)}
      onClose={onClose}
      icon={Grid3X3}
      title={data?.user?.username || 'Cartela do Participante'}
      subtitle={subtitle}
      maxWidth="max-w-3xl"
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
        </div>
      ) : error ? (
        <p role="alert" className="py-8 text-center text-sm text-crimson-300">
          {error}
        </p>
      ) : !data ? null : (
        <div className="space-y-6">
          {/* 5x5 Bingo Card */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-gold-300">
                <Grid3X3 className="h-4 w-4" aria-hidden="true" />
                <span>{data.card?.title || 'Bingo 5×5'}</span>
              </h3>
              <span className="tabular-score font-mono text-xs text-ink-muted">
                {data.score.marked_cells_count}/{data.score.filled_cells_count} casas marcadas ·{' '}
                {data.score.bingo_points} pts
              </span>
            </div>

            {data.score.filled_cells_count === 0 ? (
              <p className="surface-inset rounded-lg p-5 text-center text-xs text-ink-muted">
                Este participante ainda não preencheu a cartela de Bingo 5×5.
              </p>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[460px]">
                  <div className="mb-1.5 grid grid-cols-5 gap-1.5">
                    {BINGO_COLUMNS.map((letter) => (
                      <div
                        key={letter}
                        className="flex h-7 items-center justify-center rounded-md border border-gold-500/30 bg-gold-500/10 font-display text-base font-extrabold tracking-widest text-gold-300"
                      >
                        {letter}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {(data.card?.cells || []).map((cell, idx) => {
                      const isFree = Boolean(data.card?.center_is_free) && idx === 12;
                      const isMarked = isFree || Boolean(cell.is_marked);
                      const inLine = winningCellSet.has(idx);
                      return (
                        <div
                          key={idx}
                          className={`flex min-h-[82px] flex-col justify-between rounded-lg border p-2 ${
                            inLine
                              ? 'border-gold-400 bg-gold-500/20 text-ink'
                              : isFree
                                ? 'border-gold-500/40 bg-gold-500/10 text-gold-300'
                                : isMarked
                                  ? 'border-live-500/55 bg-live-500/15 text-ink'
                                  : 'border-line bg-obsidian/70 text-ink-muted'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[9px] font-bold text-ink-dim">
                              {cellCoordLabel(idx)}
                            </span>
                            {isFree ? (
                              <Star className="h-3 w-3 text-gold-400" aria-hidden="true" />
                            ) : isMarked ? (
                              <Check
                                className={`h-3 w-3 stroke-[3] ${
                                  inLine ? 'text-gold-300' : 'text-live-300'
                                }`}
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>
                          <p className="my-auto py-0.5 text-center text-[11px] font-medium leading-tight break-words">
                            {isFree ? 'ESPAÇO LIVRE' : cell.text || '—'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Predictions List */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-signal-400">
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                <span>Lista de Previsões ({data.predictions?.length || 0}/20)</span>
              </h3>
              <span className="tabular-score font-mono text-xs text-ink-muted">
                {data.score.predictions_hits} acertos · {data.score.predictions_points} pts
              </span>
            </div>

            {!data.predictions || data.predictions.length === 0 ? (
              <p className="surface-inset rounded-lg p-5 text-center text-xs text-ink-muted">
                Nenhuma previsão cadastrada por este participante.
              </p>
            ) : (
              <div className="divide-y divide-line/70 overflow-hidden rounded-lg border border-line bg-obsidian/70">
                {data.predictions.map((pred, idx) => (
                  <div
                    key={pred.id || idx}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                      pred.is_hit ? 'bg-live-500/10' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="tabular-score font-mono text-[11px] font-bold text-ink-dim">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className={pred.is_hit ? 'font-semibold text-ink' : 'text-ink-muted'}>
                        {pred.text}
                      </span>
                    </div>
                    <span
                      className={`tabular-score shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        pred.is_hit
                          ? 'border border-live-500/40 bg-live-500/15 text-live-300'
                          : 'border border-line bg-stage text-ink-dim'
                      }`}
                    >
                      {pred.is_hit ? '+5 pts' : '0 pts'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

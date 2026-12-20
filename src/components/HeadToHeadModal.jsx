import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Heart, Loader2, Swords, Trophy, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import Modal from './ui/Modal';

export default function HeadToHeadModal({
  open,
  onClose,
  year,
  voters = [],
  initialVoterA,
  initialVoterB,
}) {
  const [voterAId, setVoterAId] = useState(initialVoterA || '');
  const [voterBId, setVoterBId] = useState(initialVoterB || '');
  const [onlyDivergent, setOnlyDivergent] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (initialVoterA) setVoterAId(initialVoterA);
    else if (voters[0]) setVoterAId(voters[0].voter_id);

    if (initialVoterB) setVoterBId(initialVoterB);
    else if (voters[1]) setVoterBId(voters[1].voter_id);
  }, [open, initialVoterA, initialVoterB, voters]);

  useEffect(() => {
    if (!open || !year || !voterAId || !voterBId) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch(`/api/editions/${year}/compare?a=${voterAId}&b=${voterBId}`)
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
  }, [open, year, voterAId, voterBId]);

  const visibleCategories = (data?.categories || []).filter((c) =>
    onlyDivergent ? c.is_divergent : true
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Swords}
      title="Comparador Frente a Frente"
      subtitle="Compare palpites lado a lado"
      maxWidth="max-w-3xl"
      bodyClassName="p-0"
    >
      <div className="border-b border-line bg-panel/45 px-5 py-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-11 sm:items-center">
          <select
            aria-label="Participante A para comparação"
            value={voterAId}
            onChange={(e) => {
              const nextA = Number(e.target.value);
              if (nextA === voterBId) {
                setVoterBId(voterAId);
              }
              setVoterAId(nextA);
            }}
            className="min-h-[40px] rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs font-semibold text-ink focus:border-gold-500 sm:col-span-5"
          >
            {voters.map((v) => (
              <option key={v.voter_id} value={v.voter_id}>
                #{v.position} {v.nickname} ({v.total_points} pts)
              </option>
            ))}
          </select>

          <div className="text-center font-display text-lg font-extrabold tracking-widest text-gold-400 sm:col-span-1">
            VS
          </div>

          <select
            aria-label="Participante B para comparação"
            value={voterBId}
            onChange={(e) => {
              const nextB = Number(e.target.value);
              if (nextB === voterAId) {
                setVoterAId(voterBId);
              }
              setVoterBId(nextB);
            }}
            className="min-h-[40px] rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs font-semibold text-ink focus:border-gold-500 sm:col-span-5"
          >
            {voters.map((v) => (
              <option key={v.voter_id} value={v.voter_id}>
                #{v.position} {v.nickname} ({v.total_points} pts)
              </option>
            ))}
          </select>
        </div>

        {data && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="tabular-score flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md border border-gold-500/35 bg-gold-500/15 px-2.5 py-1 font-semibold text-gold-300">
                Concordância Vencedor:{' '}
                <strong className="font-mono text-ink">{data.summary.agreement_will_pct}%</strong> (
                {data.summary.same_will_count}/{data.summary.shared_will_count})
              </span>
              <span className="rounded-md border border-line bg-obsidian px-2.5 py-1 text-ink-muted">
                Placar:{' '}
                <strong className="font-mono text-gold-300">{data.voter_a.total_points}</strong> ×{' '}
                <strong className="font-mono text-gold-300">{data.voter_b.total_points}</strong>
              </span>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-muted">
              <input
                type="checkbox"
                checked={onlyDivergent}
                onChange={(e) => setOnlyDivergent(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-gold-500"
              />
              <span>Só divergências</span>
            </label>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
          </div>
        ) : error ? (
          <p role="alert" className="py-8 text-center text-sm text-crimson-300">
            {error}
          </p>
        ) : !data ? null : visibleCategories.length === 0 ? (
          <div className="surface-inset rounded-lg p-8 text-center text-xs text-ink-muted">
            {onlyDivergent
              ? 'Vocês concordaram em todas as categorias!'
              : 'Nenhuma categoria para comparar.'}
          </div>
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-obsidian/55">
            {visibleCategories.map((cat) => (
              <div
                key={cat.category_id}
                className={cat.is_divergent ? 'bg-panel/45' : ''}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-3.5 py-2.5">
                  <span className="font-display text-sm font-bold uppercase tracking-wide text-ink">
                    {cat.category_name}
                  </span>
                  {cat.winner && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-300">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cat.winner.name}</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 divide-y divide-line/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  {[
                    { label: data.voter_a.nickname, side: cat.a },
                    { label: data.voter_b.nickname, side: cat.b },
                  ].map((col, idx) => {
                    const colHit = Boolean(cat.winner && col.side.points > 0);
                    const colMiss = Boolean(
                      cat.winner &&
                        col.side.points === 0 &&
                        (col.side.will_win || col.side.want_win)
                    );

                    return (
                      <div
                        key={idx}
                        className={`px-3.5 py-2.5 text-xs ${
                          colHit
                            ? 'bg-live-500/10'
                            : colMiss
                              ? 'bg-crimson-500/10'
                              : ''
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-bold text-ink">{col.label}</span>
                          {cat.winner && (
                            <span
                              className={`tabular-score inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                                colHit
                                  ? 'bg-live-500/20 text-live-300'
                                  : colMiss
                                    ? 'bg-crimson-500/20 text-crimson-300'
                                    : 'text-ink-dim'
                              }`}
                            >
                              {colHit ? (
                                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                              ) : colMiss ? (
                                <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                              ) : null}
                              <span>+{col.side.points} pts</span>
                            </span>
                          )}
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            col.side.will_win_correct === true
                              ? 'font-semibold text-live-300'
                              : col.side.will_win_correct === false
                                ? 'text-crimson-300/90 line-through decoration-crimson-400/70'
                                : 'text-ink'
                          }`}
                        >
                          {col.side.will_win_correct === true ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-live-400" aria-hidden="true" />
                          ) : col.side.will_win_correct === false ? (
                            <XCircle className="h-3 w-3 shrink-0 text-crimson-400" aria-hidden="true" />
                          ) : (
                            <Trophy className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
                          )}
                          <span className="truncate">{col.side.will_win?.name || '—'}</span>
                        </div>
                        <div
                          className={`mt-1 flex items-center gap-1.5 ${
                            col.side.upset_bonus
                              ? 'font-semibold text-live-300'
                              : col.side.want_win_correct === false
                                ? 'text-crimson-300/80 line-through decoration-crimson-400/60'
                                : 'text-ink-muted'
                          }`}
                        >
                          <Heart className="h-3 w-3 shrink-0 text-crimson-400" aria-hidden="true" />
                          <span className="truncate">{col.side.want_win?.name || '—'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

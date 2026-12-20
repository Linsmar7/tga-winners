import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  Heart,
  Loader2,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatVoterDetailsForClipboard } from '../lib/formatters';
import Modal from './ui/Modal';
import NomineeImage from './NomineeImage';
import BadgeIcon from './ui/BadgeIcon';

export default function VoterDetailModal({
  year,
  voterId,
  badges = [],
  onClose,
  onCompareWith,
  canCompare = false,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(copiedTimerRef.current);
  }, []);

  useEffect(() => {
    if (!voterId || !year) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiFetch(`/api/editions/${year}/voters/${voterId}`)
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
  }, [year, voterId]);

  const handleCopyText = async () => {
    if (!data) return;
    const text = formatVoterDetailsForClipboard({
      year,
      voter: data.voter,
      categories: data.categories,
      sideBets: data.side_bets,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const subtitle = data?.voter ? (
    <span className="tabular-score">
      <span className="font-mono font-bold text-gold-400">{data.voter.total_points} pts</span>
      {' · '}
      {data.voter.will_win_hits} acertos em Vencedor
      {data.voter.want_win_bonus_hits > 0 && ` · ${data.voter.want_win_bonus_hits} bônus zebra`}
      {data.voter.side_bet_hits > 0 && ` · ${data.voter.side_bet_hits} extras`}
    </span>
  ) : null;

  const headerActions = data ? (
    <>
      <button
        type="button"
        onClick={handleCopyText}
        title="Copiar resumo para WhatsApp/Discord"
        className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-live-400" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        <span className="hidden sm:inline">{copied ? 'Copiado!' : 'Copiar'}</span>
      </button>

      {canCompare && onCompareWith && (
        <button
          type="button"
          onClick={() => onCompareWith(data.voter.id)}
          className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-gold-500/15 px-2.5 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
        >
          <Swords className="h-3.5 w-3.5" />
          <span>Comparar</span>
        </button>
      )}
    </>
  ) : null;

  return (
    <Modal
      open={Boolean(voterId)}
      onClose={onClose}
      title={data?.voter?.nickname || 'Palpites do Participante'}
      subtitle={subtitle}
      headerActions={headerActions}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="flex items-center justify-center py-12 text-ink-muted">
          <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
        </div>
      ) : error ? (
        <p role="alert" className="py-8 text-center text-sm text-crimson-300">
          {error}
        </p>
      ) : !data ? null : (
        <div className="space-y-3">
          {badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-obsidian/70 px-3 py-2.5">
              {badges.map((b) => (
                <BadgeIcon key={b.id} badge={b} showLabel />
              ))}
            </div>
          )}

          {data.categories.map((item) => {
            const hasPick = Boolean(item.will_win || item.want_win);
            const isCatHit = Boolean(item.winner && item.points > 0);
            const isCatMiss = Boolean(item.winner && hasPick && item.points === 0);

            return (
              <div
                key={item.category_id}
                className={`surface-inset rounded-lg p-3.5 ${
                  isCatHit
                    ? '!border-live-500/55 !bg-live-500/5'
                    : isCatMiss
                      ? '!border-crimson-500/45 !bg-crimson-500/5'
                      : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold uppercase tracking-wide text-ink">
                    {item.category_name}
                    {item.points_weight !== 5 && (
                      <span className="tabular-score ml-1.5 font-mono text-xs text-gold-400">
                        (+{item.points_weight} pts)
                      </span>
                    )}
                  </span>
                  {item.winner ? (
                    <span
                      className={`tabular-score inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                        item.points > 0
                          ? 'border-live-400/70 bg-live-500/20 text-live-300'
                          : hasPick
                            ? 'border-crimson-500/65 bg-crimson-500/20 text-crimson-300'
                            : 'border-line bg-stage text-ink-dim'
                      }`}
                    >
                      {item.points > 0 ? (
                        <>
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Acertou · +{item.points} pts</span>
                        </>
                      ) : hasPick ? (
                        <>
                          <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Errou · 0 pts</span>
                        </>
                      ) : (
                        <span>0 pts</span>
                      )}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-ink-dim">Aguardando</span>
                  )}
                </div>

                {item.winner && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                    <Award className="h-3.5 w-3.5 shrink-0" />
                    <span>Vencedor oficial: {item.winner.name}</span>
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div
                    className={`flex flex-col gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                      item.will_win_correct === true
                        ? 'border-live-400/75 bg-live-500/20 text-live-300'
                        : item.will_win_correct === false
                          ? 'border-crimson-500/60 bg-crimson-500/15 text-crimson-300'
                          : 'border-line bg-stage text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-gold-300">
                        <Trophy className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
                        <span>Vencedor</span>
                      </span>
                      {item.will_win_correct === true && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-live-500 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-obsidian">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Acertou</span>
                        </span>
                      )}
                      {item.will_win_correct === false && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-crimson-600 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          <XCircle className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Errou</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.will_win?.image_url && (
                        <NomineeImage
                          src={item.will_win.image_url}
                          alt={item.will_win.name}
                          className="h-7 w-10 shrink-0 rounded"
                          iconClassName="h-3.5 w-3.5"
                        />
                      )}
                      <span
                        className={`truncate font-semibold ${
                          item.will_win_correct === false ? 'line-through decoration-crimson-400/70' : ''
                        }`}
                      >
                        {item.will_win ? item.will_win.name : '—'}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex flex-col gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                      item.upset_bonus
                        ? 'border-live-400/75 bg-live-500/20 text-live-300'
                        : item.want_win_correct === true
                          ? 'border-live-500/50 bg-live-500/10 text-live-300'
                          : item.want_win_correct === false
                            ? 'border-crimson-500/60 bg-crimson-500/15 text-crimson-300'
                            : 'border-line bg-stage text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-crimson-300">
                        <Heart className="h-3 w-3 shrink-0 text-crimson-400" aria-hidden="true" />
                        <span>Quero (zebra)</span>
                      </span>
                      {item.upset_bonus ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-live-500 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-obsidian">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>+1 pt Zebra</span>
                        </span>
                      ) : item.want_win_correct === true ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-live-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-live-300">
                          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Venceu</span>
                        </span>
                      ) : item.want_win_correct === false ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-crimson-600 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          <XCircle className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Errou</span>
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.want_win?.image_url && (
                        <NomineeImage
                          src={item.want_win.image_url}
                          alt={item.want_win.name}
                          className="h-7 w-10 shrink-0 rounded"
                          iconClassName="h-3.5 w-3.5"
                        />
                      )}
                      <span
                        className={`truncate font-semibold ${
                          item.want_win_correct === false ? 'line-through decoration-crimson-400/70' : ''
                        }`}
                      >
                        {item.want_win ? item.want_win.name : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {data.side_bets && data.side_bets.length > 0 && (
            <div className="pt-2">
              <div className="mb-2.5 flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-gold-400">
                <Dices className="h-4 w-4" />
                <span>Palpites Extras (Bingo)</span>
              </div>
              <div className="space-y-2">
                {data.side_bets.map((sb) => {
                  const isHit = Boolean(sb.correct_option && sb.points > 0);
                  const isMiss = Boolean(sb.correct_option && sb.selected_option && sb.points === 0);

                  return (
                    <div
                      key={sb.side_bet_id}
                      className={`surface-inset flex flex-wrap items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs ${
                        isHit
                          ? '!border-live-500/60 !bg-live-500/10'
                          : isMiss
                            ? '!border-crimson-500/55 !bg-crimson-500/10'
                            : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{sb.question}</p>
                        <p className="mt-0.5 text-ink-muted">
                          Palpite:{' '}
                          <strong
                            className={
                              isHit
                                ? 'text-live-300'
                                : isMiss
                                  ? 'text-crimson-300 line-through'
                                  : 'text-ink'
                            }
                          >
                            {sb.selected_option || '—'}
                          </strong>
                          {sb.correct_option && (
                            <>
                              {' · '}Oficial:{' '}
                              <strong className="text-gold-300">{sb.correct_option}</strong>
                            </>
                          )}
                        </p>
                      </div>
                      {sb.correct_option && (
                        <span
                          className={`tabular-score inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                            isHit
                              ? 'border-live-400/70 bg-live-500/20 text-live-300'
                              : isMiss
                                ? 'border-crimson-500/65 bg-crimson-500/20 text-crimson-300'
                                : 'border-line bg-stage text-ink-dim'
                          }`}
                        >
                          {isHit ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              <span>+{sb.points} pts</span>
                            </>
                          ) : isMiss ? (
                            <>
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                              <span>Errou</span>
                            </>
                          ) : (
                            <span>0 pts</span>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

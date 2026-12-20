import React, { memo } from 'react';
import { Trophy, Heart, Award, ExternalLink, CopyCheck, Check, Crown } from 'lucide-react';
import NomineeImage from './NomineeImage';

function CategoryCard({
  category,
  vote,
  disabled,
  onSelectWillWin,
  onSelectWantWin,
  onSelectBoth,
}) {
  const winner = category.nominees.find((n) => n.is_winner) || null;
  const willWinId = vote?.will_win_nominee_id ?? null;
  const wantWinId = vote?.want_win_nominee_id ?? null;
  const weight = Number(category.points_weight) || 5;

  let categoryPoints = 0;
  if (winner) {
    if (willWinId === winner.id) categoryPoints += weight;
    if (wantWinId === winner.id && wantWinId !== willWinId) categoryPoints += 1;
  }

  const isComplete = willWinId !== null && wantWinId !== null;
  const isPartial = (willWinId !== null || wantWinId !== null) && !isComplete;
  const isGoty = /game of the year|jogo do ano/i.test(category.name || '');

  return (
    <section className="surface-stage overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
              isGoty
                ? 'border-gold-500/45 bg-gold-500/15 text-gold-400'
                : 'border-line bg-obsidian text-gold-400/80'
            }`}
          >
            {isGoty ? <Crown className="h-3.5 w-3.5" /> : <Trophy className="h-3.5 w-3.5" />}
          </span>
          <h2 className="truncate font-display text-lg font-bold uppercase tracking-wide text-ink sm:text-xl">
            {category.name}
          </h2>
          {weight !== 5 && (
            <span
              title={`Esta categoria vale ${weight} pontos em Vencedor`}
              className="tabular-score shrink-0 rounded-md border border-gold-500/40 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300"
            >
              +{weight} pts
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!disabled && willWinId !== null && wantWinId !== willWinId && (
            <button
              type="button"
              onClick={() => onSelectWantWin(category.id, willWinId)}
              aria-label="Igual ao Vencedor (marca o mesmo indicado em Quero, sem bônus de zebra)"
              title="Marca o mesmo indicado em Quero que Ganhe (não dá o +1 pt bônus de zebra)"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-line-control bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-crimson-500/50 hover:text-crimson-300 sm:min-h-0 sm:py-1"
            >
              <CopyCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Igual</span>
              <span className="hidden sm:inline">Igual ao Vencedor</span>
            </button>
          )}

          {winner && (willWinId || wantWinId) ? (
            <span
              className={`tabular-score rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                categoryPoints > 0
                  ? 'border border-gold-500/40 bg-gold-500/15 text-gold-300'
                  : 'border border-line bg-obsidian text-ink-dim'
              }`}
            >
              +{categoryPoints} pts
            </span>
          ) : isComplete ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-live-500/35 bg-live-500/15 px-2.5 py-1 text-[11px] font-bold text-live-300">
              <Check className="h-3 w-3" />
              <span>Completa</span>
            </span>
          ) : isPartial ? (
            <span className="rounded-md border border-gold-500/35 bg-gold-500/15 px-2.5 py-1 text-[11px] font-bold text-gold-300">
              Parcial
            </span>
          ) : null}
        </div>
      </div>

      {category.nominees.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-ink-muted">
          Nenhum indicado cadastrado nesta categoria ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 sm:p-4">
          {category.nominees.map((nominee) => {
            const isWillSelected = willWinId === nominee.id;
            const isWantSelected = wantWinId === nominee.id;
            const isWinner = nominee.is_winner;

            const cardStateClass = isWinner
              ? 'border-gold-500/70 bg-gold-500/10 ring-1 ring-gold-500/25'
              : isWillSelected && isWantSelected
                ? 'border-gold-500/55 bg-panel/90 ring-1 ring-gold-500/20'
                : isWillSelected
                  ? 'border-gold-500/45 bg-panel/80'
                  : isWantSelected
                    ? 'border-crimson-500/45 bg-panel/80'
                    : 'border-line/85 bg-obsidian/70 hover:border-line-strong hover:bg-obsidian';

            return (
              <div
                key={nominee.id}
                onDoubleClick={(e) => {
                  if (e.target.closest('button, a')) return;
                  if (!disabled && onSelectBoth) {
                    onSelectBoth(category.id, nominee.id);
                  }
                }}
                title={
                  !disabled ? 'Dica: clique duas vezes para marcar Vencedor + Quero' : undefined
                }
                className={`flex flex-col justify-between gap-3 rounded-lg border p-3 transition ${cardStateClass}`}
              >
                <div className="flex items-start gap-3">
                  <NomineeImage
                    src={nominee.image_url}
                    alt={nominee.name}
                    className="h-[62px] w-[92px] sm:h-[66px] sm:w-[98px]"
                    iconClassName="h-6 w-6"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="text-sm font-bold leading-snug text-ink">{nominee.name}</h3>
                      <div className="flex shrink-0 items-center gap-1">
                        {nominee.external_url && (
                          <a
                            href={nominee.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="Abrir página / trailer do indicado"
                            aria-label={`Abrir link externo de ${nominee.name}`}
                            className="-mr-1.5 -mt-1 flex h-9 w-9 items-center justify-center rounded-md text-ink-dim transition hover:bg-elevated hover:text-gold-400"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {nominee.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                        {nominee.description}
                      </p>
                    )}

                    {isWinner && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-gold-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-obsidian">
                        <Award className="h-3 w-3" />
                        <span>Vencedor oficial</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={isWillSelected}
                    aria-label={`Vencedor: ${nominee.name}`}
                    onClick={() => onSelectWillWin(category.id, isWillSelected ? null : nominee.id)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition sm:min-h-[40px] ${
                      isWillSelected
                        ? 'border-gold-400 bg-gold-500 text-obsidian shadow-sm'
                        : 'border-line-control bg-stage text-ink-muted hover:border-gold-500/70 hover:text-gold-300'
                    } ${disabled ? 'cursor-not-allowed opacity-75' : 'active:scale-[0.98]'}`}
                  >
                    <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Vencedor</span>
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={isWantSelected}
                    aria-label={`Quero que Ganhe: ${nominee.name}`}
                    onClick={() => onSelectWantWin(category.id, isWantSelected ? null : nominee.id)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition sm:min-h-[40px] ${
                      isWantSelected
                        ? 'border-crimson-400 bg-crimson-600 text-white shadow-sm'
                        : 'border-line-control bg-stage text-ink-muted hover:border-crimson-500/70 hover:text-crimson-300'
                    } ${disabled ? 'cursor-not-allowed opacity-75' : 'active:scale-[0.98]'}`}
                  >
                    <Heart
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 shrink-0 ${isWantSelected ? 'fill-current' : ''}`}
                    />
                    <span className="truncate">Quero</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default memo(CategoryCard);

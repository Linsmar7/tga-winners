import React, { memo } from 'react';
import { Award, Crown, ExternalLink, Eye, EyeOff, Search, Trophy } from 'lucide-react';
import NomineeImage from '../NomineeImage';

function ArchiveCategoryCard({
  category,
  spoilerFree = false,
  isRevealed = false,
  onToggleReveal,
  onSearchGame,
  onlyWinners = false,
}) {
  const showWinner = !spoilerFree || isRevealed;
  const winners = category.nominees.filter((n) => n.is_winner);
  const visibleNominees =
    onlyWinners && showWinner && winners.length > 0 ? winners : category.nominees;

  const orderLabel = category.display_order
    ? String(category.display_order).padStart(2, '0')
    : '--';

  return (
    <section
      className={`surface-stage overflow-hidden rounded-xl ${
        category.is_goty ? 'border-gold-500/45' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`tabular-score flex h-7 min-w-[30px] shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-xs font-bold ${
              category.is_goty
                ? 'border-gold-500/50 bg-gold-500/15 text-gold-300'
                : 'border-line bg-obsidian text-ink-muted'
            }`}
          >
            {orderLabel}
          </span>
          <h3 className="flex min-w-0 items-center gap-2 truncate font-display text-lg font-bold uppercase tracking-wide text-ink sm:text-xl">
            {category.is_goty && (
              <Crown className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
            )}
            <span className="truncate">{category.name}</span>
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {spoilerFree && winners.length > 0 ? (
            <button
              type="button"
              onClick={() => onToggleReveal(category.id)}
              aria-pressed={isRevealed}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold transition ${
                isRevealed
                  ? 'border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                  : 'border-gold-500/45 bg-gold-500/15 text-gold-300 hover:bg-gold-500 hover:text-obsidian'
              }`}
            >
              {isRevealed ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ocultar vencedor</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Revelar vencedor</span>
                </>
              )}
            </button>
          ) : winners.length > 0 ? (
            <span className="inline-flex max-w-[230px] items-center gap-1.5 rounded-md border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-[11px] font-bold text-gold-300">
              <Trophy className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
              <span className="truncate">{winners.map((w) => w.name).join(' & ')}</span>
            </span>
          ) : (
            <span className="rounded-md border border-line bg-obsidian px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-ink-dim">
              Sem vencedor ainda
            </span>
          )}
        </div>
      </div>

      {visibleNominees.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-ink-muted">
          Nenhum indicado registrado nesta categoria.
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-2.5 p-3.5 sm:p-4 ${
            visibleNominees.length > 1 ? 'sm:grid-cols-2' : ''
          }`}
        >
          {visibleNominees.map((nominee) => {
            const highlightWinner = showWinner && nominee.is_winner;

            return (
              <div
                key={nominee.id}
                className={`flex items-start gap-3 rounded-lg border p-3 transition ${
                  highlightWinner
                    ? 'border-gold-500/75 bg-gold-500/10 ring-1 ring-gold-500/25'
                    : 'border-line/85 bg-obsidian/70 hover:border-line-strong'
                }`}
              >
                <NomineeImage
                  src={nominee.image_url}
                  alt={nominee.name}
                  className="h-[60px] w-[92px] sm:h-[64px] sm:w-[98px]"
                  iconClassName="h-6 w-6"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <h4
                      className={`text-sm font-bold leading-snug ${
                        highlightWinner ? 'text-gold-300' : 'text-ink'
                      }`}
                    >
                      {nominee.name}
                    </h4>

                    <div className="-mr-1 -mt-1 flex shrink-0 items-center gap-0.5">
                      {onSearchGame && (
                        <button
                          type="button"
                          onClick={() => onSearchGame(nominee.name)}
                          title={`Ver todas as indicações de ${nominee.name} na história`}
                          aria-label={`Buscar histórico de ${nominee.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-dim transition hover:bg-elevated hover:text-gold-400"
                        >
                          <Search className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {nominee.external_url && (
                        <a
                          href={nominee.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir página oficial / loja"
                          aria-label={`Abrir link externo de ${nominee.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-dim transition hover:bg-elevated hover:text-gold-400"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {nominee.description && (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                      {nominee.description}
                    </p>
                  )}

                  {highlightWinner && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-gold-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-obsidian">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      <span>Vencedor</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default memo(ArchiveCategoryCard);

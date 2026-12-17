import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Crown, EyeOff, Gamepad2 } from 'lucide-react';
import NomineeImage from '../NomineeImage';

export default function GotyTimeline({
  editions = [],
  selectedYear,
  onSelectYear,
  spoilerFree = false,
}) {
  const railRef = useRef(null);

  if (editions.length === 0) return null;

  const scrollRail = (direction) => {
    const el = railRef.current;
    if (!el) return;
    const offset = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * offset, behavior: 'smooth' });
  };

  const oldestYear = editions[editions.length - 1]?.year;
  const newestYear = editions[0]?.year;

  return (
    <section
      aria-labelledby="goty-timeline-heading"
      className="surface-stage overflow-hidden rounded-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-gold-400" aria-hidden="true" />
          <h2
            id="goty-timeline-heading"
            className="font-display text-lg font-bold uppercase tracking-wide text-ink"
          >
            Linha do Tempo GOTY{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">
              {oldestYear && newestYear
                ? oldestYear === newestYear
                  ? oldestYear
                  : `${oldestYear}–${newestYear}`
                : `(${editions.length})`}
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden text-xs text-ink-dim md:inline">
            Clique em um ano para explorar todas as categorias
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="Rolar linha do tempo para a esquerda"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-obsidian text-ink-muted transition hover:border-line-strong hover:text-ink"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Rolar linha do tempo para a direita"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-obsidian text-ink-muted transition hover:border-line-strong hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={railRef}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto p-3.5 sm:p-4"
      >
        {editions.map((ed) => {
          const isSelected = ed.year === selectedYear;
          const goty = ed.goty_winner;

          return (
            <button
              key={ed.id}
              type="button"
              onClick={() => onSelectYear(ed.year)}
              aria-pressed={isSelected}
              aria-label={`Ver vencedores do TGA ${ed.year}${!spoilerFree && goty ? ` — GOTY: ${goty.name}` : ''}`}
              className={`group flex w-[184px] shrink-0 snap-start flex-col overflow-hidden rounded-lg border text-left transition sm:w-[196px] ${
                isSelected
                  ? 'border-gold-500 bg-panel ring-1 ring-gold-500/35'
                  : 'border-line bg-obsidian/80 hover:border-line-strong hover:bg-panel/60'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-panel">
                {spoilerFree ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-obsidian/90 px-3 text-center">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/10 text-gold-400">
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                      Sem spoiler
                    </span>
                  </div>
                ) : goty?.image_url ? (
                  <NomineeImage
                    src={goty.image_url}
                    alt={goty.name}
                    className="h-full w-full rounded-none border-0"
                    iconClassName="h-7 w-7"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-dim">
                    <Gamepad2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}

                <div className="absolute left-2 top-2 flex items-center gap-1">
                  <span
                    className={`tabular-score rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                      isSelected
                        ? 'border-gold-400 bg-gold-500 text-obsidian'
                        : 'border-line-strong bg-obsidian/90 text-gold-300'
                    }`}
                  >
                    {ed.year}
                  </span>
                  {!ed.is_archive && (
                    <span className="rounded-md border border-live-500/45 bg-obsidian/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-live-300">
                      Bolão
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-2.5">
                <p
                  className={`line-clamp-2 text-xs font-bold leading-snug transition ${
                    spoilerFree
                      ? 'text-ink-muted'
                      : isSelected
                        ? 'text-gold-300'
                        : 'text-ink group-hover:text-gold-300'
                  }`}
                >
                  {spoilerFree
                    ? `Edição TGA ${ed.year}`
                    : goty?.name || 'GOTY ainda não definido'}
                </p>

                <div className="tabular-score mt-2 flex items-center justify-between font-mono text-[10px] text-ink-dim">
                  <span>{ed.categories_count || 0} categ.</span>
                  <span>{ed.announcements_count || 0} anúncios</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

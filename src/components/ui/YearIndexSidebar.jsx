import React from 'react';
import { Calendar } from 'lucide-react';

export default function YearIndexSidebar({
  title = 'Anos disponíveis',
  editions = [],
  selectedYear,
  onSelectYear,
  showAnnouncementCount = false,
  showGotySubtitle = false,
  spoilerFree = false,
}) {
  if (!editions || editions.length <= 1) return null;

  const years = editions.map((e) => e.year).filter(Boolean);
  const minYear = years.length > 0 ? Math.min(...years) : null;
  const maxYear = years.length > 0 ? Math.max(...years) : null;
  const rangeLabel = minYear && maxYear && minYear !== maxYear ? `${minYear}–${maxYear}` : null;

  return (
    <aside aria-label={title} className="lg:sticky lg:top-[116px]">
      {/* Mobile / Tablet horizontal year ribbon */}
      <div className="surface-stage mb-4 overflow-hidden rounded lg:hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line bg-panel px-3.5 py-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            <Calendar className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            <span>{title}</span>
          </span>
          {rangeLabel && (
            <span className="tabular-score rounded border border-gold-500/45 bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
              {editions.length} edições ({rangeLabel})
            </span>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto p-2.5">
          {editions.map((ed) => {
            const active = ed.year === selectedYear;
            return (
              <button
                key={ed.id || ed.year}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectYear(ed.year)}
                className={`tabular-score inline-flex shrink-0 items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-xs font-bold transition ${
                  active
                    ? 'border-gold-500 bg-gold-500 text-obsidian'
                    : 'border-line bg-obsidian text-ink-muted hover:border-gold-500/60 hover:text-ink'
                }`}
              >
                <span>{ed.year}</span>
                {showAnnouncementCount && typeof ed.announcements_count === 'number' && (
                  <span
                    className={`text-[10px] ${
                      active ? 'text-obsidian/80' : 'text-ink-dim'
                    }`}
                  >
                    ({ed.announcements_count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop vertical year index column */}
      <div className="surface-stage hidden overflow-hidden rounded lg:block">
        <div className="flex items-center justify-between gap-2 border-b border-line bg-panel px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
            <Calendar className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            <span>{title}</span>
          </span>
          {rangeLabel && (
            <span className="tabular-score font-mono text-[10px] font-bold text-gold-400">
              {rangeLabel}
            </span>
          )}
        </div>

        <div className="max-h-[540px] divide-y divide-line overflow-y-auto">
          {editions.map((ed) => {
            const active = ed.year === selectedYear;
            const subtitle =
              showGotySubtitle && !spoilerFree && ed.goty_winner?.name
                ? ed.goty_winner.name
                : null;

            return (
              <button
                key={ed.id || ed.year}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => onSelectYear(ed.year)}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'bg-gold-500/15 text-gold-300'
                    : 'bg-stage text-ink-muted hover:bg-panel/70 hover:text-ink'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        active ? 'bg-gold-400' : 'bg-line-strong'
                      }`}
                    />
                    <span
                      className={`tabular-score font-mono text-xs font-bold ${
                        active ? 'text-gold-300' : 'text-ink'
                      }`}
                    >
                      TGA {ed.year}
                    </span>
                    {!ed.is_archive && (
                      <span className="rounded border border-gold-500/45 bg-gold-500/15 px-1 py-0.2 font-mono text-[9px] font-bold uppercase text-gold-300">
                        Bolão
                      </span>
                    )}
                  </div>
                  {subtitle && (
                    <p
                      className={`mt-0.5 truncate pl-3 text-[11px] ${
                        active ? 'text-ink/85' : 'text-ink-dim'
                      }`}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>

                {showAnnouncementCount && typeof ed.announcements_count === 'number' && (
                  <span
                    className={`tabular-score shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active
                        ? 'border-gold-500/50 bg-obsidian text-gold-300'
                        : 'border-line bg-obsidian text-ink-dim'
                    }`}
                  >
                    {ed.announcements_count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

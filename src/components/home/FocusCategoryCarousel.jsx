import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CategoryCard from '../CategoryCard';

export default function FocusCategoryCarousel({
  categories,
  votesMap,
  disabled,
  onSelectWillWin,
  onSelectWantWin,
  onSelectBoth,
}) {
  const [focusIndex, setFocusIndex] = useState(0);
  const touchStartXRef = useRef(null);

  useEffect(() => {
    if (focusIndex >= categories.length) {
      setFocusIndex(Math.max(0, categories.length - 1));
    }
  }, [categories.length, focusIndex]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') {
        setFocusIndex((i) => Math.min(categories.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setFocusIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [categories.length]);

  const currentCategory = categories[focusIndex];
  if (!currentCategory) return null;

  return (
    <div
      className="space-y-4"
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        touchStartXRef.current = null;
        if (startX === null || endX === null) return;
        const diff = endX - startX;
        if (diff < -50) {
          setFocusIndex((i) => Math.min(categories.length - 1, i + 1));
        } else if (diff > 50) {
          setFocusIndex((i) => Math.max(0, i - 1));
        }
      }}
    >
      <div className="surface-stage flex items-center justify-between gap-2 rounded-xl px-4 py-2.5">
        <button
          type="button"
          disabled={focusIndex === 0}
          onClick={() => setFocusIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Anterior</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="tabular-score font-mono font-bold text-ink">
            <span className="text-gold-400">{String(focusIndex + 1).padStart(2, '0')}</span>
            <span className="mx-1 text-ink-dim">/</span>
            {String(categories.length).padStart(2, '0')}
          </span>
          <span className="hidden text-[11px] text-ink-dim sm:inline">· use as setas do teclado</span>
        </div>

        <button
          type="button"
          disabled={focusIndex >= categories.length - 1}
          onClick={() => setFocusIndex((i) => Math.min(categories.length - 1, i + 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
        >
          <span>Próxima</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <CategoryCard
        category={currentCategory}
        vote={votesMap[currentCategory.id]}
        disabled={disabled}
        onSelectWillWin={onSelectWillWin}
        onSelectWantWin={onSelectWantWin}
        onSelectBoth={onSelectBoth}
      />

      <div className="flex flex-wrap justify-center gap-1.5 pt-1">
        {categories.map((cat, idx) => {
          const v = votesMap[cat.id];
          const isDone = v?.will_win_nominee_id != null && v?.want_win_nominee_id != null;
          const isPart =
            (v?.will_win_nominee_id != null || v?.want_win_nominee_id != null) && !isDone;
          return (
            <button
              key={cat.id}
              type="button"
              title={cat.name}
              onClick={() => setFocusIndex(idx)}
              className={`tabular-score h-7 min-w-[30px] rounded-md border px-2 font-mono text-[11px] font-bold transition ${
                idx === focusIndex
                  ? 'border-gold-400 bg-gold-500 text-obsidian'
                  : isDone
                    ? 'border-live-500/35 bg-live-500/15 text-live-300 hover:border-live-400'
                    : isPart
                      ? 'border-gold-500/35 bg-gold-500/12 text-gold-300 hover:border-gold-400'
                      : 'border-line bg-stage text-ink-dim hover:border-line-strong hover:text-ink'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

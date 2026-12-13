import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward } from 'lucide-react';
import CategoryCard from '../CategoryCard';

export default function FocusCategoryCarousel({
  categories,
  allCategories = null,
  votesMap,
  disabled,
  onSelectWillWin,
  onSelectWantWin,
  onSelectBoth,
}) {
  const [activeId, setActiveId] = useState(() => categories[0]?.id ?? null);
  const touchStartXRef = useRef(null);

  const pool = allCategories || categories;

  // Keep the currently viewed card anchored even if completing it removes it from `categories` (e.g. under Pendentes filter)
  const displayList = useMemo(() => {
    if (!activeId || categories.some((c) => c.id === activeId)) return categories;
    const anchored = pool.find((c) => c.id === activeId);
    return anchored ? [anchored, ...categories] : categories;
  }, [categories, pool, activeId]);

  const focusIndex = Math.max(
    0,
    displayList.findIndex((c) => c.id === activeId)
  );
  const currentCategory = displayList[focusIndex] || displayList[0] || null;

  useEffect(() => {
    if (!currentCategory && displayList[0]) {
      setActiveId(displayList[0].id);
    } else if (currentCategory && activeId !== currentCategory.id) {
      setActiveId(currentCategory.id);
    }
  }, [currentCategory, displayList, activeId]);

  const goToIndex = (nextIdx) => {
    const clamped = Math.max(0, Math.min(displayList.length - 1, nextIdx));
    const target = displayList[clamped];
    if (target) setActiveId(target.id);
  };

  const nextPendingIndex = useMemo(() => {
    if (displayList.length <= 1) return -1;
    for (let offset = 1; offset <= displayList.length; offset += 1) {
      const idx = (focusIndex + offset) % displayList.length;
      const cat = displayList[idx];
      const v = votesMap[cat.id];
      const isDone = v?.will_win_nominee_id != null && v?.want_win_nominee_id != null;
      if (!isDone) return idx;
    }
    return -1;
  }, [displayList, focusIndex, votesMap]);

  useEffect(() => {
    const onKey = (e) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') {
        goToIndex(focusIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        goToIndex(focusIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusIndex, displayList]);

  if (!currentCategory) return null;

  const progressPct =
    displayList.length > 0 ? Math.round(((focusIndex + 1) / displayList.length) * 100) : 0;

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
          goToIndex(focusIndex + 1);
        } else if (diff > 50) {
          goToIndex(focusIndex - 1);
        }
      }}
    >
      <div className="surface-stage overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            disabled={focusIndex === 0}
            onClick={() => goToIndex(focusIndex - 1)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </button>

          <div className="flex flex-1 items-center justify-center gap-2">
            <select
              aria-label="Ir direto para uma categoria"
              value={currentCategory.id}
              onChange={(e) => setActiveId(Number(e.target.value))}
              className="tabular-score min-h-[40px] max-w-[260px] flex-1 truncate rounded-lg border border-line-control bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-gold-500"
            >
              {displayList.map((cat, idx) => {
                const v = votesMap[cat.id];
                const isDone = v?.will_win_nominee_id != null && v?.want_win_nominee_id != null;
                const isPart =
                  (v?.will_win_nominee_id != null || v?.want_win_nominee_id != null) && !isDone;
                const statusText = isDone ? ' ✓' : isPart ? ' (parcial)' : '';
                return (
                  <option key={cat.id} value={cat.id}>
                    {String(idx + 1).padStart(2, '0')}/{String(displayList.length).padStart(2, '0')} —{' '}
                    {cat.name}
                    {statusText}
                  </option>
                );
              })}
            </select>

            {nextPendingIndex !== -1 && nextPendingIndex !== focusIndex && (
              <button
                type="button"
                aria-label="Ir para próxima categoria pendente"
                title="Próxima categoria pendente"
                onClick={() => goToIndex(nextPendingIndex)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
              >
                <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Pendente</span>
                <span className="hidden sm:inline">Próxima pendente</span>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={focusIndex >= displayList.length - 1}
            onClick={() => goToIndex(focusIndex + 1)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
          >
            <span>Próxima</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="h-1 w-full bg-obsidian">
          <div
            className="h-full bg-gold-500/80 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <CategoryCard
        category={currentCategory}
        vote={votesMap[currentCategory.id]}
        disabled={disabled}
        onSelectWillWin={onSelectWillWin}
        onSelectWantWin={onSelectWantWin}
        onSelectBoth={onSelectBoth}
      />

      <p className="text-center text-xs text-ink-dim">
        Dica: arraste para o lado no celular ou use as setas ← / → no teclado.
      </p>
    </div>
  );
}

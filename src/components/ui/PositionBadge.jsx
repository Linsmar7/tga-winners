import React from 'react';

export default function PositionBadge({ position, size = 'md' }) {
  const sizeClass =
    size === 'sm' ? 'h-6 w-7 rounded-md text-sm' : 'h-8 w-8 rounded-lg text-base';

  const colorClass =
    position === 1
      ? 'bg-gold-500 text-obsidian ring-1 ring-gold-300/60'
      : position === 2
        ? 'bg-medal-silver text-obsidian ring-1 ring-ink/35'
        : position === 3
          ? 'bg-medal-bronze-deep text-ink ring-1 ring-medal-bronze/50'
          : 'border border-line bg-panel text-ink-muted';

  return (
    <span
      className={`tabular-score flex shrink-0 items-center justify-center font-display font-extrabold leading-none ${sizeClass} ${colorClass}`}
    >
      {position}
    </span>
  );
}

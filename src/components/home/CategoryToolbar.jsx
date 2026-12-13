import React from 'react';
import { Layers, List } from 'lucide-react';
import SearchInput from '../ui/SearchInput';

export default function CategoryToolbar({
  searchQuery,
  onSearchChange,
  filterMode,
  onFilterModeChange,
  viewMode,
  onViewModeChange,
  counts,
}) {
  const filters = [
    { id: 'all', label: 'Todas', count: counts.total },
    { id: 'pending', label: 'Pendentes', count: counts.pending },
    { id: 'complete', label: 'Completas', count: counts.complete },
  ];

  return (
    <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <SearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Buscar categoria ou jogo..."
        className="lg:max-w-xs"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
        <div
          role="group"
          aria-label="Filtrar categorias"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-stage p-1"
        >
          {filters.map((f) => {
            const active = filterMode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterModeChange(f.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition sm:min-h-[32px] ${
                  active
                    ? 'bg-elevated text-ink ring-1 ring-line-strong'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`tabular-score font-mono text-[10px] ${
                    active ? 'text-gold-300' : 'text-ink-dim'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Modo de visualização"
          className="flex items-center gap-1 rounded-lg border border-line bg-stage p-1"
        >
          <button
            type="button"
            aria-label="Modo Lista"
            aria-pressed={viewMode === 'list'}
            onClick={() => onViewModeChange('list')}
            title="Modo Lista"
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition sm:min-h-[32px] ${
              viewMode === 'list'
                ? 'bg-gold-500/20 text-gold-300 ring-1 ring-gold-500/35'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            aria-label="Modo Foco (1 categoria por vez)"
            aria-pressed={viewMode === 'focus'}
            onClick={() => onViewModeChange('focus')}
            title="Modo Foco (1 categoria por vez)"
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition sm:min-h-[32px] ${
              viewMode === 'focus'
                ? 'bg-gold-500/20 text-gold-300 ring-1 ring-gold-500/35'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Foco</span>
          </button>
        </div>
      </div>
    </div>
  );
}

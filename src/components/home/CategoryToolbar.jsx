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
    { id: 'partial', label: 'Parciais', count: counts.partial },
    { id: 'empty', label: 'Vazias', count: counts.empty },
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
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-stage p-1">
          {filters.map((f) => {
            const active = filterMode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onFilterModeChange(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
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

        <div className="flex items-center gap-1 rounded-lg border border-line bg-stage p-1">
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            title="Modo Lista"
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'list'
                ? 'bg-gold-500/18 text-gold-300 ring-1 ring-gold-500/35'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lista</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('focus')}
            title="Modo Foco (1 categoria por vez)"
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'focus'
                ? 'bg-gold-500/18 text-gold-300 ring-1 ring-gold-500/35'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Foco</span>
          </button>
        </div>
      </div>
    </div>
  );
}

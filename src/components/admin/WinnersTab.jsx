import React, { useState } from 'react';
import { Award, Check } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import SearchInput from '../ui/SearchInput';

export default function WinnersTab({
  currentEdition,
  categories,
  selectedEditionId,
  onReload,
  notify,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'decided'

  if (!currentEdition) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma edição selecionada.
      </div>
    );
  }

  const decidedCount = categories.filter((c) => c.nominees.some((n) => n.is_winner)).length;

  const handleToggleFinished = async () => {
    try {
      await apiFetch(`/api/admin/editions/${currentEdition.id}`, {
        method: 'PUT',
        body: { is_finished: !currentEdition.is_finished },
      });
      await onReload(currentEdition.id);
      notify(
        !currentEdition.is_finished ? 'Edição marcada como finalizada!' : 'Edição reaberta.'
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSetWinner = async (categoryId, nomineeId) => {
    try {
      await apiFetch(`/api/admin/categories/${categoryId}/winner`, {
        method: 'PUT',
        body: { nominee_id: nomineeId },
      });
      await onReload(selectedEditionId);
      notify(nomineeId ? 'Vencedor oficial marcado (enviado ao vivo)!' : 'Vencedor removido.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const q = search.trim().toLowerCase();
  const visibleCategories = categories.filter((cat) => {
    const hasWinner = cat.nominees.some((n) => n.is_winner);
    if (statusFilter === 'pending' && hasWinner) return false;
    if (statusFilter === 'decided' && !hasWinner) return false;
    if (q) {
      const matchCat = cat.name.toLowerCase().includes(q);
      const matchNom = cat.nominees.some((n) => n.name.toLowerCase().includes(q));
      if (!matchCat && !matchNom) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="surface-stage flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 sm:p-5">
        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink">
            Apuração TGA <span className="text-gold-400">{currentEdition.year}</span> (Ao Vivo via
            SSE)
          </h2>
          <p className="tabular-score mt-0.5 text-xs text-ink-muted">
            <strong className="font-mono text-ink">{decidedCount}</strong>/
            <strong className="font-mono text-ink">{categories.length}</strong> categorias com
            vencedor definido
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleFinished}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
            currentEdition.is_finished
              ? 'border-live-500/45 bg-live-500/15 text-live-300'
              : 'border-line-strong bg-obsidian text-ink hover:border-gold-500/50 hover:text-gold-300'
          }`}
        >
          <Check className="h-3.5 w-3.5" />
          <span>
            {currentEdition.is_finished ? 'Edição Finalizada' : 'Marcar como Finalizada'}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar categoria ou jogo anunciado ao vivo..."
          className="min-w-[220px]"
        />

        <div className="flex items-center gap-1 rounded-lg border border-line bg-stage p-1">
          {[
            { id: 'all', label: `Todas (${categories.length})` },
            { id: 'pending', label: `Faltam (${categories.length - decidedCount})` },
            { id: 'decided', label: `Apuradas (${decidedCount})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`tabular-score rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                statusFilter === opt.id
                  ? 'bg-elevated text-ink ring-1 ring-line-strong'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {visibleCategories.length === 0 ? (
        <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
          Nenhuma categoria corresponde ao filtro.
        </div>
      ) : (
        visibleCategories.map((cat) => (
          <div key={cat.id} className="surface-stage rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                {cat.name}
              </h3>
              <span className="tabular-score font-mono text-[11px] font-bold text-gold-300">
                +{cat.points_weight || 5} pts
              </span>
            </div>
            {cat.nominees.length === 0 ? (
              <p className="text-xs text-ink-dim">Sem indicados cadastrados.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {cat.nominees.map((nom) => (
                  <button
                    key={nom.id}
                    type="button"
                    aria-pressed={Boolean(nom.is_winner)}
                    onClick={() => handleSetWinner(cat.id, nom.is_winner ? null : nom.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      nom.is_winner
                        ? 'border-gold-400 bg-gold-500 font-bold text-obsidian shadow-sm'
                        : 'border-line bg-obsidian text-ink-muted hover:border-gold-500/45 hover:text-ink'
                    }`}
                  >
                    <span className="truncate">{nom.name}</span>
                    {nom.is_winner && <Award className="h-4 w-4 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import NomineeImage from '../NomineeImage';
import NomineeAdminForm from './NomineeAdminForm';

export default function CategoryAdminCard({
  category,
  index,
  totalCategories,
  isExpanded,
  isDraggable,
  isDragging,
  onToggleExpand,
  onDragStart,
  onDragOver,
  onDrop,
  onMoveCategory,
  onSaveCategory,
  onDeleteCategory,
  onDeleteNominee,
  onReload,
  notify,
}) {
  const [editingCat, setEditingCat] = useState(null);
  const [editingNominee, setEditingNominee] = useState(null);

  const handleSubmitCategoryEdit = async (e) => {
    e.preventDefault();
    if (!editingCat) return;
    await onSaveCategory(editingCat);
    setEditingCat(null);
  };

  return (
    <div
      draggable={isDraggable && !editingCat}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`surface-stage overflow-hidden rounded-xl transition ${
        isDragging ? 'border-gold-500/70 opacity-65' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        {editingCat ? (
          <form
            onSubmit={handleSubmitCategoryEdit}
            className="flex flex-1 flex-wrap items-center gap-2"
          >
            <input
              type="text"
              aria-label="Nome da categoria"
              value={editingCat.name}
              onChange={(e) => setEditingCat((p) => ({ ...p, name: e.target.value }))}
              className="min-w-[160px] flex-1 rounded-lg border border-line-control bg-obsidian px-2.5 py-1.5 text-sm text-ink focus:border-gold-500"
            />
            <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <span>Peso:</span>
              <input
                type="number"
                min={1}
                max={100}
                value={editingCat.points_weight}
                onChange={(e) => setEditingCat((p) => ({ ...p, points_weight: e.target.value }))}
                className="tabular-score w-16 rounded-lg border border-line-control bg-obsidian px-2 py-1 text-center font-mono text-xs font-bold text-gold-300 focus:border-gold-500"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-obsidian hover:bg-gold-400"
            >
              OK
            </button>
            <button
              type="button"
              onClick={() => setEditingCat(null)}
              className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Cancelar
            </button>
          </form>
        ) : (
          <div className="flex flex-1 items-center gap-2.5">
            {isDraggable && (
              <span
                className="cursor-grab text-ink-dim transition hover:text-ink"
                title="Arrastar para reordenar"
              >
                <GripVertical className="h-4 w-4" />
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingNominee(null);
                onToggleExpand();
              }}
              aria-expanded={isExpanded}
              className="flex flex-1 flex-wrap items-center gap-2 text-left"
            >
              <span className="tabular-score flex h-7 min-w-[30px] shrink-0 items-center justify-center rounded-md border border-line bg-obsidian px-1.5 font-mono text-xs font-bold text-ink-muted">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                {category.name}
              </span>
              <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                {category.nominees.length} indicados
              </span>
              <span className="tabular-score rounded-md border border-gold-500/35 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                +{category.points_weight || 5} pts
              </span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveCategory(index, -1)}
            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-ink disabled:opacity-30"
            title="Mover para cima"
            aria-label="Mover categoria para cima"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalCategories - 1}
            onClick={() => onMoveCategory(index, 1)}
            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-ink disabled:opacity-30"
            title="Mover para baixo"
            aria-label="Mover categoria para baixo"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setEditingCat({
                id: category.id,
                name: category.name,
                points_weight: category.points_weight || 5,
              })
            }
            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-ink"
            title="Editar nome e peso"
            aria-label="Editar nome e peso"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteCategory(category)}
            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-crimson-300"
            title="Excluir"
            aria-label={`Excluir categoria ${category.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-line bg-obsidian/70 p-4">
          {category.nominees.length > 0 && (
            <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {category.nominees.map((nom) => (
                <div
                  key={nom.id}
                  className="flex items-center justify-between gap-2.5 rounded-lg border border-line bg-stage p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <NomineeImage
                      src={nom.image_url}
                      alt={nom.name}
                      className="h-11 w-16 rounded-md"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-bold text-ink">{nom.name}</p>
                        {nom.external_url && (
                          <a
                            href={nom.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-ink-dim hover:text-gold-400"
                            aria-label={`Abrir link externo de ${nom.name}`}
                            title="Abrir link externo"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {nom.description && (
                        <p className="truncate text-[11px] text-ink-muted">{nom.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingNominee(nom)}
                      aria-label={`Editar ${nom.name}`}
                      className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNominee(nom)}
                      aria-label={`Excluir ${nom.name}`}
                      className="rounded-lg p-1.5 text-ink-muted transition hover:bg-elevated hover:text-crimson-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <NomineeAdminForm
            categoryId={category.id}
            editingNominee={editingNominee}
            onClearEditing={() => setEditingNominee(null)}
            onSaved={onReload}
            notify={notify}
          />
        </div>
      )}
    </div>
  );
}

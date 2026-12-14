import React, { useMemo } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  Lock,
  Play,
  Save,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { BINGO_COLUMNS, cellCoordLabel } from '../../lib/bingoSuggestions';

export default function BingoCardBoard({
  title,
  centerIsFree,
  cells = [],
  score,
  mode, // 'edit' | 'play'
  canEditContent,
  canMarkHits,
  isDirty,
  saving,
  togglingPos,
  onChangeMode,
  onChangeTitle,
  onToggleCenterFree,
  onChangeCellText,
  onToggleCellMark,
  onFillSuggestions,
  onShuffleCells,
  onClearEmptyOrAll,
  onSaveCard,
}) {
  const winningCellSet = useMemo(() => {
    const set = new Set();
    for (const line of score?.completed_lines || []) {
      for (const idx of line.cells) set.add(idx);
    }
    return set;
  }, [score?.completed_lines]);

  const isPlayMode = mode === 'play' || !canEditContent;

  return (
    <section className="surface-stage overflow-hidden rounded-xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Modo da cartela de bingo"
            className="inline-flex rounded-lg border border-line bg-obsidian p-0.5"
          >
            <button
              type="button"
              disabled={!canEditContent}
              onClick={() => onChangeMode('edit')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                !isPlayMode
                  ? 'bg-gold-500 text-obsidian'
                  : 'text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-45'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Montar 5×5</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('play')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                isPlayMode
                  ? 'bg-live-500 text-obsidian'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Marcar ao Vivo</span>
            </button>
          </div>

          {!canEditContent && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-obsidian px-2.5 py-1 text-[11px] font-semibold text-ink-dim">
              <Lock className="h-3 w-3 text-gold-400" aria-hidden="true" />
              <span>
                {canMarkHits
                  ? 'Texto travado · marque o que acontecer ao vivo'
                  : 'Edição finalizada (somente leitura)'}
              </span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isPlayMode && canEditContent && (
            <>
              <button
                type="button"
                onClick={onFillSuggestions}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preencher vazias</span>
              </button>

              <button
                type="button"
                onClick={onShuffleCells}
                title="Embaralhar a posição das casas"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Embaralhar</span>
              </button>

              <button
                type="button"
                onClick={onClearEmptyOrAll}
                title="Limpar todas as casas"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Limpar</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={onSaveCard}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                  isDirty
                    ? 'bg-gold-500 text-obsidian hover:bg-gold-400'
                    : 'border border-gold-500/40 bg-gold-500/15 text-gold-300 hover:bg-gold-500/25'
                } disabled:opacity-60`}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{saving ? 'Salvando...' : isDirty ? 'Salvar Cartela' : 'Cartela Salva'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Edit metadata strip */}
      {!isPlayMode && canEditContent && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-obsidian/60 px-4 py-3 sm:px-5">
          <div className="flex min-w-[200px] flex-1 items-center gap-2">
            <label
              htmlFor="bingo-card-title"
              className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim"
            >
              Nome da cartela
            </label>
            <input
              id="bingo-card-title"
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder="Ex: Bingo do Caos TGA"
              className="w-full max-w-xs rounded-lg border border-line-control bg-obsidian px-3 py-1.5 text-xs text-ink placeholder:text-ink-dim focus:border-gold-500"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-stage px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-ink">
            <input
              type="checkbox"
              checked={centerIsFree}
              onChange={(e) => onToggleCenterFree(e.target.checked)}
              className="h-4 w-4 rounded border-line-control bg-obsidian accent-gold-500"
            />
            <Star className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            <span>Espaço Livre no centro (N3)</span>
          </label>
        </div>
      )}

      {/* 5x5 Bingo Grid */}
      <div className="p-3 sm:p-5">
        {isPlayMode && title && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink">
              {title}
            </h2>
            <span className="tabular-score font-mono text-xs font-semibold text-ink-muted">
              {score.marked_cells_count}/{score.total_editable_cells} casas marcadas
            </span>
          </div>
        )}

        {/* Responsive wrapper for narrow screens */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[520px]">
            {/* B-I-N-G-O Headers */}
            <div className="mb-2 grid grid-cols-5 gap-2">
              {BINGO_COLUMNS.map((letter) => (
                <div
                  key={letter}
                  className="flex h-9 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/10 font-display text-xl font-extrabold tracking-widest text-gold-300"
                >
                  {letter}
                </div>
              ))}
            </div>

            {/* 25 Cells */}
            <div className="grid grid-cols-5 gap-2">
              {cells.map((cell, idx) => {
                const isFree = Boolean(centerIsFree) && idx === 12;
                const hasText = Boolean(cell?.text && cell.text.trim().length > 0);
                const isMarked = isFree || (hasText && Boolean(cell?.is_marked));
                const inWinningLine = winningCellSet.has(idx);
                const isToggling = togglingPos === idx;
                const coord = cellCoordLabel(idx);

                if (!isPlayMode && canEditContent) {
                  return (
                    <div
                      key={idx}
                      className={`relative flex min-h-[104px] flex-col rounded-lg border p-2 transition ${
                        isFree
                          ? 'border-gold-500/50 bg-gold-500/15'
                          : hasText
                            ? 'border-line-strong bg-panel/70 focus-within:border-gold-400'
                            : 'border-line bg-obsidian/80 focus-within:border-gold-400'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-ink-dim">{coord}</span>
                        {isFree ? (
                          <Star className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                        ) : isMarked ? (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold text-live-400">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : null}
                      </div>

                      {isFree ? (
                        <div className="flex flex-1 flex-col items-center justify-center text-center">
                          <span className="font-display text-sm font-extrabold uppercase tracking-wide text-gold-300">
                            Espaço Livre
                          </span>
                          <span className="mt-0.5 text-[10px] text-ink-muted">
                            Ajuda a fechar linhas
                          </span>
                        </div>
                      ) : (
                        <textarea
                          rows={3}
                          maxLength={120}
                          aria-label={`Casa ${coord} do Bingo`}
                          value={cell?.text || ''}
                          onChange={(e) => onChangeCellText(idx, e.target.value)}
                          placeholder="Escreva um evento do TGA..."
                          className="w-full flex-1 resize-none bg-transparent text-xs leading-snug text-ink placeholder:text-ink-dim/70 focus:outline-none focus:shadow-none"
                        />
                      )}
                    </div>
                  );
                }

                // Play / Mark Mode
                const canClick = canMarkHits && !isFree && hasText && !isDirty;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!canClick || isToggling}
                    onClick={() => onToggleCellMark(idx)}
                    aria-pressed={isMarked}
                    aria-label={`${coord}: ${isFree ? 'Espaço Livre' : cell?.text || 'Vazia'}${isMarked ? ' (Marcada)' : ''}`}
                    className={`group relative flex min-h-[108px] flex-col justify-between rounded-lg border p-2.5 text-left transition ${
                      inWinningLine
                        ? 'border-gold-400 bg-gold-500/20 text-ink ring-1 ring-gold-400/50'
                        : isFree
                          ? 'border-gold-500/45 bg-gold-500/10 text-gold-200'
                          : isMarked
                            ? 'border-live-500/65 bg-live-500/15 text-ink'
                            : hasText
                              ? 'border-line-strong bg-panel/70 text-ink hover:border-gold-500/55 hover:bg-elevated/70'
                              : 'border-line/70 bg-obsidian/60 text-ink-dim'
                    } ${!canClick ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'}`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          inWinningLine
                            ? 'text-gold-300'
                            : isMarked
                              ? 'text-live-300'
                              : 'text-ink-dim'
                        }`}
                      >
                        {coord}
                      </span>

                      {isToggling ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />
                      ) : isFree ? (
                        <Star className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                      ) : isMarked ? (
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md ${
                            inWinningLine
                              ? 'bg-gold-500 text-obsidian'
                              : 'bg-live-500 text-obsidian'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>

                    <p
                      className={`my-auto py-1 text-center text-xs font-semibold leading-snug break-words ${
                        isFree
                          ? 'font-display text-sm font-extrabold uppercase tracking-wide text-gold-300'
                          : !hasText
                            ? 'italic text-ink-dim/70'
                            : isMarked
                              ? 'text-ink'
                              : 'text-ink/90'
                      }`}
                    >
                      {isFree ? 'Espaço Livre' : hasText ? cell.text : 'Casa vazia'}
                    </p>

                    <div className="flex w-full items-center justify-center">
                      {isFree ? (
                        <span className="font-mono text-[10px] font-semibold text-gold-300/80">
                          LIVRE
                        </span>
                      ) : isMarked ? (
                        <span
                          className={`tabular-score font-mono text-[10px] font-bold ${
                            inWinningLine ? 'text-gold-300' : 'text-live-300'
                          }`}
                        >
                          +2 pts
                        </span>
                      ) : hasText && canMarkHits ? (
                        <span className="font-mono text-[10px] text-ink-dim opacity-0 transition group-hover:opacity-100">
                          Marcar
                        </span>
                      ) : (
                        <span className="h-[14px]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {isPlayMode && isDirty && canEditContent && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3.5 py-2.5 text-xs text-gold-300">
            <span>Você tem alterações não salvas na cartela. Salve antes de marcar as casas ao vivo.</span>
            <button
              type="button"
              disabled={saving}
              onClick={onSaveCard}
              className="rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-obsidian transition hover:bg-gold-400"
            >
              Salvar agora
            </button>
          </div>
        )}
      </div>

      {/* Bingo Score Breakdown Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-obsidian/70 px-4 py-3 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ink-muted">
          <span className="tabular-score">
            Casas:{' '}
            <strong className="font-mono text-ink">
              {score.marked_cells_count}×2 = {score.cell_points} pts
            </strong>
          </span>
          <span className="tabular-score">
            Linhas:{' '}
            <strong className="font-mono text-gold-300">
              {score.completed_lines_count}×10 = {score.line_points} pts
            </strong>
          </span>
          {score.is_blackout && (
            <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/45 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
              <Trophy className="h-3 w-3" aria-hidden="true" />
              <span>CARTELA CHEIA +25 pts</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(score.completed_lines || []).map((line) => (
            <span
              key={line.id}
              className="rounded-md border border-gold-500/35 bg-gold-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-300"
            >
              {line.label}
            </span>
          ))}
          <span className="tabular-score ml-1 font-mono text-xs font-bold text-gold-300">
            Subtotal Bingo: {score.bingo_points} pts
          </span>
        </div>
      </div>
    </section>
  );
}

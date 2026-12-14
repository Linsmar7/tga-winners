import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Loader2,
  Lock,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CLIENT_MILESTONES, PREDICTION_SUGGESTIONS } from '../../lib/bingoSuggestions';

const MAX_PREDICTIONS = 20;

export default function PredictionsListSection({
  predictions = [],
  score,
  canEditContent,
  canMarkHits,
  isDirty,
  saving,
  togglingPredId,
  onAddPrediction,
  onUpdatePredictionText,
  onRemovePrediction,
  onMovePrediction,
  onTogglePredictionHit,
  onSavePredictions,
}) {
  const [draftText, setDraftText] = useState('');

  const remaining = Math.max(0, MAX_PREDICTIONS - predictions.length);

  const handleAdd = (e) => {
    e.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned || remaining <= 0) return;
    onAddPrediction(cleaned);
    setDraftText('');
  };

  const handleSuggestOne = () => {
    if (remaining <= 0) return;
    const existingLower = new Set(predictions.map((p) => p.text.trim().toLowerCase()));
    const available = PREDICTION_SUGGESTIONS.filter(
      (s) => !existingLower.has(s.trim().toLowerCase())
    );
    if (available.length === 0) return;
    const pick = available[Math.floor(Math.random() * available.length)];
    onAddPrediction(pick);
  };

  return (
    <section className="surface-stage overflow-hidden rounded-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Lista de Previsões{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">
              ({predictions.length}/{MAX_PREDICTIONS})
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Escreva até 20 previsões livres sobre o evento. Cada acerto vale{' '}
            <strong className="font-mono text-gold-300">+5 pts</strong> no placar do Bingo &amp;
            Previsões.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEditContent && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-obsidian px-2.5 py-1 text-[11px] font-semibold text-ink-dim">
              <Lock className="h-3 w-3 text-gold-400" aria-hidden="true" />
              <span>
                {canMarkHits
                  ? 'Lista travada · marque os acertos ao vivo'
                  : 'Edição finalizada (somente leitura)'}
              </span>
            </span>
          )}

          {canEditContent && (
            <button
              type="button"
              disabled={saving}
              onClick={onSavePredictions}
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
              <span>{saving ? 'Salvando...' : isDirty ? 'Salvar Lista' : 'Lista Salva'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Milestones Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-obsidian/65 px-4 py-2.5 text-xs sm:px-5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim">
          Bônus de marcos
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {CLIENT_MILESTONES.map((m) => {
            const unlocked = (score?.predictions_hits || 0) >= m.hits;
            return (
              <span
                key={m.hits}
                className={`tabular-score inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                  unlocked
                    ? 'border-live-500/45 bg-live-500/15 text-live-300'
                    : 'border-line bg-stage text-ink-dim'
                }`}
              >
                {unlocked && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>
                  {m.label} (+{m.bonus})
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Add Prediction Form */}
      {canEditContent && (
        <form
          onSubmit={handleAdd}
          className="flex flex-wrap items-center gap-2 border-b border-line bg-panel/30 px-4 py-3 sm:px-5"
        >
          <input
            type="text"
            maxLength={200}
            disabled={remaining <= 0}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              remaining > 0
                ? `Nova previsão (${remaining} vaga${remaining === 1 ? '' : 's'} restante${remaining === 1 ? '' : 's'})...`
                : 'Limite máximo de 20 previsões atingido'
            }
            className="min-w-[220px] flex-1 rounded-lg border border-line-control bg-obsidian px-3.5 py-2 text-xs text-ink placeholder:text-ink-dim focus:border-gold-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={remaining <= 0 || !draftText.trim()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Adicionar</span>
          </button>

          <button
            type="button"
            disabled={remaining <= 0}
            onClick={handleSuggestOne}
            title="Adicionar uma sugestão aleatória de previsão"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            <span>Ideia</span>
          </button>
        </form>
      )}

      {/* List */}
      {predictions.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-ink">Nenhuma previsão cadastrada ainda.</p>
          <p className="mt-1 text-xs text-ink-muted">
            Adicione até 20 palpites livres sobre trailers, surpresas, shadow drops ou momentos do
            show.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line/80">
          {predictions.map((pred, idx) => {
            const isToggling = togglingPredId === pred.id;
            const key = pred.id ? `saved-${pred.id}` : `draft-${pred._clientId || idx}`;

            return (
              <div
                key={key}
                className={`flex flex-wrap items-center gap-2.5 px-4 py-3 transition sm:flex-nowrap sm:px-5 ${
                  pred.is_hit ? 'bg-live-500/10' : 'hover:bg-panel/40'
                }`}
              >
                <span className="tabular-score flex h-7 min-w-[30px] shrink-0 items-center justify-center rounded-md border border-line bg-obsidian font-mono text-xs font-bold text-ink-dim">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                {/* Hit toggle */}
                <button
                  type="button"
                  disabled={!canMarkHits || isToggling}
                  onClick={() => onTogglePredictionHit(pred, idx)}
                  aria-pressed={Boolean(pred.is_hit)}
                  title={
                    pred.is_hit
                      ? 'Desmarcar acerto'
                      : 'Marcar que esta previsão aconteceu (+5 pts)'
                  }
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    pred.is_hit
                      ? 'border-live-500/60 bg-live-500 text-obsidian'
                      : 'border-line-control bg-obsidian text-ink-muted hover:border-live-500/55 hover:text-live-300'
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  {isToggling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {pred.is_hit ? 'Aconteceu!' : 'Marcar'}
                  </span>
                </button>

                {/* Text input or static text */}
                <div className="min-w-0 flex-1">
                  {canEditContent ? (
                    <input
                      type="text"
                      maxLength={200}
                      aria-label={`Texto da previsão ${idx + 1}`}
                      value={pred.text}
                      onChange={(e) => onUpdatePredictionText(idx, e.target.value)}
                      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-ink transition hover:border-line focus:border-gold-500 focus:bg-obsidian"
                    />
                  ) : (
                    <p
                      className={`text-sm font-medium ${
                        pred.is_hit ? 'text-ink' : 'text-ink/90'
                      }`}
                    >
                      {pred.text}
                    </p>
                  )}
                </div>

                {/* Points badge */}
                <span
                  className={`tabular-score shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                    pred.is_hit
                      ? 'border border-live-500/40 bg-live-500/15 text-live-300'
                      : 'border border-line bg-obsidian text-ink-dim'
                  }`}
                >
                  {pred.is_hit ? '+5 pts' : '0 pts'}
                </span>

                {/* Reorder & delete controls */}
                {canEditContent && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMovePrediction(idx, -1)}
                      aria-label={`Subir previsão ${idx + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-obsidian text-ink-dim transition hover:border-line-strong hover:text-ink disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === predictions.length - 1}
                      onClick={() => onMovePrediction(idx, 1)}
                      aria-label={`Descer previsão ${idx + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-obsidian text-ink-dim transition hover:border-line-strong hover:text-ink disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePrediction(idx)}
                      aria-label={`Remover previsão ${idx + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-obsidian text-ink-dim transition hover:border-crimson-500/45 hover:text-crimson-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer subtotal */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-obsidian/70 px-4 py-3 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-muted">
          <span className="tabular-score">
            Acertos:{' '}
            <strong className="font-mono text-ink">
              {score.predictions_hits}/{score.predictions_count} ({score.predictions_base_points}{' '}
              pts)
            </strong>
          </span>
          {score.predictions_milestone_bonus > 0 && (
            <span className="tabular-score">
              Bônus de marcos:{' '}
              <strong className="font-mono text-live-300">
                +{score.predictions_milestone_bonus} pts
              </strong>
            </span>
          )}
        </div>
        <span className="tabular-score font-mono text-xs font-bold text-gold-300">
          Subtotal Previsões: {score.predictions_points} pts
        </span>
      </div>
    </section>
  );
}

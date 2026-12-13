import React, { useId, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Dices, Loader2, Sparkles } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import ConfirmModal from '../ui/ConfirmModal';

const QUICK_SUGGESTIONS = [
  { question: 'Vai aparecer trailer de Half-Life 3?', options: ['Sim', 'Não'], points: 3 },
  {
    question: 'Algum discurso vai ser cortado pela música do "Please Wrap It Up"?',
    options: ['Sim', 'Não'],
    points: 2,
  },
  {
    question: 'Quantos prêmios o vencedor de GOTY vai levar no total?',
    options: ['1 a 2', '3 a 4', '5 ou mais'],
    points: 4,
  },
  { question: 'Vai ter anúncio surpresa da FromSoftware?', options: ['Sim', 'Não'], points: 3 },
];

export default function SideBetsTab({
  currentEdition,
  sideBets = [],
  selectedEditionId,
  onReload,
  notify,
}) {
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('Sim, Não');
  const [points, setPoints] = useState(3);
  const [creating, setCreating] = useState(false);
  const [pendingSideBetId, setPendingSideBetId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const questionId = useId();
  const optionsId = useId();
  const pointsId = useId();

  if (!currentEdition) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma edição selecionada.
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!question.trim() || creating) return;
    const options = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setCreating(true);
    try {
      await apiFetch(`/api/admin/editions/${selectedEditionId}/side-bets`, {
        method: 'POST',
        body: { question: question.trim(), options, points: Number(points) || 3 },
      });
      setQuestion('');
      setOptionsText('Sim, Não');
      setPoints(3);
      await onReload(selectedEditionId);
      notify('Palpite extra criado!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleAddSuggestion = async (sug) => {
    if (creating) return;
    setCreating(true);
    try {
      await apiFetch(`/api/admin/editions/${selectedEditionId}/side-bets`, {
        method: 'POST',
        body: sug,
      });
      await onReload(selectedEditionId);
      notify('Sugestão adicionada ao Bingo!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const commitAnswer = async (sbId, option, { previousOption = null, allowUndo = true } = {}) => {
    setPendingSideBetId(sbId);
    try {
      await apiFetch(`/api/admin/side-bets/${sbId}/answer`, {
        method: 'PUT',
        body: { correct_option: option },
      });
      await onReload(selectedEditionId);
      const undoAction = allowUndo
        ? {
            label: 'Desfazer',
            onClick: () => commitAnswer(sbId, previousOption, { allowUndo: false }),
          }
        : null;
      notify(
        option ? `Resposta oficial enviada ao vivo: ${option}` : 'Resposta oficial removida.',
        'success',
        undoAction
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPendingSideBetId(null);
    }
  };

  const handleSelectOption = (sb, opt) => {
    if (pendingSideBetId === sb.id) return;
    const isCorrect = sb.correct_option === opt;
    const nextOption = isCorrect ? null : opt;

    if (sb.correct_option) {
      setConfirmState({
        type: 'answer',
        sbId: sb.id,
        nextOption,
        previousOption: sb.correct_option,
        title: nextOption ? 'Alterar resposta oficial?' : 'Remover resposta oficial?',
        description: nextOption
          ? `Em "${sb.question}", trocar o resultado ao vivo de "${sb.correct_option}" para "${nextOption}"?`
          : `Remover a resposta oficial "${sb.correct_option}" de "${sb.question}"?`,
        confirmLabel: nextOption ? 'Trocar ao vivo' : 'Remover resposta',
        tone: nextOption ? 'gold' : 'danger',
      });
      return;
    }

    commitAnswer(sb.id, nextOption, { previousOption: null, allowUndo: true });
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    const state = confirmState;
    setConfirmState(null);

    if (state.type === 'answer') {
      await commitAnswer(state.sbId, state.nextOption, {
        previousOption: state.previousOption,
        allowUndo: true,
      });
      return;
    }

    if (state.type === 'delete') {
      try {
        await apiFetch(`/api/admin/side-bets/${state.sbId}`, { method: 'DELETE' });
        await onReload(selectedEditionId);
        notify('Palpite extra removido.');
      } catch (err) {
        notify(err.message, 'error');
      }
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className="surface-stage space-y-3.5 rounded-xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Dices className="h-4 w-4 text-gold-400" />
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Novo Palpite Extra / Bingo — TGA {currentEdition.year}
          </h2>
        </div>

        <div>
          <label htmlFor={questionId} className="mb-1 block text-xs font-semibold text-ink-muted">
            Pergunta do Bingo / Extra
          </label>
          <input
            id={questionId}
            type="text"
            required
            placeholder="Ex: Half-Life 3 vai aparecer no evento?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-lg border border-line-control bg-obsidian px-3.5 py-2 text-sm text-ink placeholder-ink-dim focus:border-gold-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label htmlFor={optionsId} className="mb-1 block text-xs font-semibold text-ink-muted">
              Opções separadas por vírgula
            </label>
            <input
              id={optionsId}
              type="text"
              required
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink focus:border-gold-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={pointsId} className="mb-1 block text-xs font-semibold text-ink-muted">
              Pontos
            </label>
            <input
              id={pointsId}
              type="number"
              min={1}
              max={50}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="tabular-score w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-center font-mono text-xs font-bold text-gold-300 focus:border-gold-500"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Criar</span>
            </button>
          </div>
        </div>

        <div className="pt-1">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-ink-dim">
            <Sparkles className="h-3.5 w-3.5 text-gold-400" />
            <span>Sugestões rápidas (clique para adicionar):</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SUGGESTIONS.map((sug, i) => (
              <button
                key={i}
                type="button"
                disabled={creating}
                onClick={() => handleAddSuggestion(sug)}
                className="rounded-lg border border-line bg-obsidian px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-50"
              >
                + {sug.question}
              </button>
            ))}
          </div>
        </div>
      </form>

      {sideBets.length === 0 ? (
        <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
          Nenhum palpite extra criado nesta edição ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {sideBets.map((sb) => {
            const isUpdating = pendingSideBetId === sb.id;
            return (
              <div key={sb.id} className="surface-stage rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{sb.question}</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Vale{' '}
                      <strong className="tabular-score font-mono text-gold-300">
                        +{sb.points} pts
                      </strong>{' '}
                      · Clique na opção vencedora para apurar ao vivo
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isUpdating && <Loader2 className="h-4 w-4 animate-spin text-gold-400" />}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          type: 'delete',
                          sbId: sb.id,
                          title: 'Excluir palpite extra?',
                          description: `Excluir "${sb.question}"? Todos os palpites dos participantes neste item também serão removidos.`,
                          confirmLabel: 'Excluir extra',
                          tone: 'danger',
                        })
                      }
                      aria-label={`Excluir palpite extra: ${sb.question}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-obsidian text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
                      title="Excluir"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {sb.options.map((opt) => {
                    const isCorrect = sb.correct_option === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isUpdating}
                        aria-pressed={isCorrect}
                        onClick={() => handleSelectOption(sb, opt)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
                          isCorrect
                            ? 'border-live-400 bg-live-500 font-bold text-obsidian'
                            : 'border-line bg-obsidian text-ink-muted hover:border-live-500/45 hover:text-ink'
                        }`}
                      >
                        {isCorrect && <CheckCircle2 className="h-3.5 w-3.5" />}
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmAction}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirmar'}
        tone={confirmState?.tone || 'danger'}
      />
    </div>
  );
}

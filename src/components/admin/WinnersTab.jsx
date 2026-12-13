import React, { useState } from 'react';
import { Award, Check, CheckCircle2, ChevronDown, ChevronUp, Dices, Loader2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import SearchInput from '../ui/SearchInput';
import ConfirmModal from '../ui/ConfirmModal';

export default function WinnersTab({
  currentEdition,
  categories,
  sideBets = [],
  selectedEditionId,
  onReload,
  notify,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'decided'
  const [pendingCategoryId, setPendingCategoryId] = useState(null);
  const [pendingSideBetId, setPendingSideBetId] = useState(null);
  const [showLiveBingo, setShowLiveBingo] = useState(true);
  const [togglingFinished, setTogglingFinished] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  if (!currentEdition) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma edição selecionada.
      </div>
    );
  }

  const decidedCount = categories.filter((c) => c.nominees.some((n) => n.is_winner)).length;

  const handleToggleFinished = async () => {
    if (togglingFinished) return;
    setTogglingFinished(true);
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
    } finally {
      setTogglingFinished(false);
    }
  };

  const commitWinner = async (categoryId, nomineeId, { previousWinnerId = null, allowUndo = true } = {}) => {
    setPendingCategoryId(categoryId);
    try {
      await apiFetch(`/api/admin/categories/${categoryId}/winner`, {
        method: 'PUT',
        body: { nominee_id: nomineeId },
      });
      await onReload(selectedEditionId);
      const undoAction = allowUndo
        ? {
            label: 'Desfazer',
            onClick: () => commitWinner(categoryId, previousWinnerId, { allowUndo: false }),
          }
        : null;
      notify(
        nomineeId ? 'Vencedor oficial enviado ao vivo!' : 'Vencedor oficial removido.',
        'success',
        undoAction
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPendingCategoryId(null);
    }
  };

  const handleSelectNominee = (cat, nom) => {
    if (pendingCategoryId === cat.id) return;
    const currentWinner = cat.nominees.find((n) => n.is_winner) || null;
    const nextNomineeId = nom.is_winner ? null : nom.id;

    // Require explicit confirmation before clearing or overwriting an already-broadcast winner
    if (currentWinner) {
      setConfirmState({
        categoryId: cat.id,
        nextNomineeId,
        previousWinnerId: currentWinner.id,
        title: nextNomineeId ? 'Substituir vencedor oficial?' : 'Remover vencedor oficial?',
        description: nextNomineeId
          ? `Em "${cat.name}", trocar o vencedor ao vivo de "${currentWinner.name}" para "${nom.name}"? Todos os amigos conectados verão o novo placar imediatamente.`
          : `Remover "${currentWinner.name}" como vencedor oficial de "${cat.name}"? Os pontos desta categoria serão recalculados ao vivo.`,
        confirmLabel: nextNomineeId ? 'Trocar ao vivo' : 'Remover vencedor',
        tone: nextNomineeId ? 'gold' : 'danger',
      });
      return;
    }

    commitWinner(cat.id, nextNomineeId, { previousWinnerId: null, allowUndo: true });
  };

  const commitSideBetAnswer = async (
    sbId,
    option,
    { previousOption = null, allowUndo = true } = {}
  ) => {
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
            onClick: () => commitSideBetAnswer(sbId, previousOption, { allowUndo: false }),
          }
        : null;
      notify(
        option ? `Bingo apurado ao vivo: ${option}` : 'Resposta do Bingo removida.',
        'success',
        undoAction
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPendingSideBetId(null);
    }
  };

  const handleSelectSideBetOption = (sb, opt) => {
    if (pendingSideBetId === sb.id) return;
    const nextOption = sb.correct_option === opt ? null : opt;
    if (sb.correct_option) {
      setConfirmState({
        kind: 'side_bet',
        sbId: sb.id,
        nextOption,
        previousOption: sb.correct_option,
        title: nextOption ? 'Alterar resposta do Bingo?' : 'Remover resposta do Bingo?',
        description: nextOption
          ? `Em "${sb.question}", trocar o resultado ao vivo de "${sb.correct_option}" para "${nextOption}"?`
          : `Remover a resposta oficial "${sb.correct_option}" de "${sb.question}"?`,
        confirmLabel: nextOption ? 'Trocar ao vivo' : 'Remover resposta',
        tone: nextOption ? 'gold' : 'danger',
      });
      return;
    }
    commitSideBetAnswer(sb.id, nextOption, { previousOption: null, allowUndo: true });
  };

  const handleConfirmChange = async () => {
    if (!confirmState) return;
    const state = confirmState;
    setConfirmState(null);
    if (state.kind === 'side_bet') {
      await commitSideBetAnswer(state.sbId, state.nextOption, {
        previousOption: state.previousOption,
        allowUndo: true,
      });
      return;
    }
    await commitWinner(state.categoryId, state.nextNomineeId, {
      previousWinnerId: state.previousWinnerId,
      allowUndo: true,
    });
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
          disabled={togglingFinished}
          onClick={handleToggleFinished}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition disabled:opacity-60 ${
            currentEdition.is_finished
              ? 'border-live-500/45 bg-live-500/15 text-live-300'
              : 'border-line-strong bg-obsidian text-ink hover:border-gold-500/50 hover:text-gold-300'
          }`}
        >
          {togglingFinished ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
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

        <div
          role="group"
          aria-label="Filtrar status de apuração"
          className="flex items-center gap-1 rounded-lg border border-line bg-stage p-1"
        >
          {[
            { id: 'all', label: `Todas (${categories.length})` },
            { id: 'pending', label: `Faltam (${categories.length - decidedCount})` },
            { id: 'decided', label: `Apuradas (${decidedCount})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={statusFilter === opt.id}
              onClick={() => setStatusFilter(opt.id)}
              className={`tabular-score min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition ${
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
        visibleCategories.map((cat) => {
          const isUpdating = pendingCategoryId === cat.id;
          return (
            <div key={cat.id} className="surface-stage rounded-xl p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  {cat.name}
                </h3>
                <div className="flex items-center gap-2">
                  {isUpdating && <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />}
                  <span className="tabular-score font-mono text-[11px] font-bold text-gold-300">
                    +{cat.points_weight || 5} pts
                  </span>
                </div>
              </div>
              {cat.nominees.length === 0 ? (
                <p className="text-xs text-ink-dim">Sem indicados cadastrados.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {cat.nominees.map((nom) => (
                    <button
                      key={nom.id}
                      type="button"
                      disabled={isUpdating}
                      aria-pressed={Boolean(nom.is_winner)}
                      onClick={() => handleSelectNominee(cat, nom)}
                      className={`flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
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
          );
        })
      )}

      {sideBets.length > 0 && (
        <section className="surface-stage overflow-hidden rounded-xl">
          <button
            type="button"
            aria-expanded={showLiveBingo}
            onClick={() => setShowLiveBingo((v) => !v)}
            className="flex w-full items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 text-left transition hover:bg-panel/80 sm:px-5"
          >
            <div className="flex items-center gap-2">
              <Dices className="h-4 w-4 text-gold-400" aria-hidden="true" />
              <span className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                Bingo ao Vivo
              </span>
              <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                {sideBets.filter((sb) => Boolean(sb.correct_option)).length}/{sideBets.length}
              </span>
            </div>
            {showLiveBingo ? (
              <ChevronUp className="h-4 w-4 text-gold-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-ink-dim" />
            )}
          </button>

          {showLiveBingo && (
            <div className="divide-y divide-line/80">
              {sideBets.map((sb) => {
                const isUpdating = pendingSideBetId === sb.id;
                return (
                  <div key={sb.id} className="p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-ink">{sb.question}</p>
                      <div className="flex shrink-0 items-center gap-2">
                        {isUpdating && <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />}
                        <span className="tabular-score font-mono text-[11px] font-bold text-gold-300">
                          +{sb.points} pts
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {sb.options.map((opt) => {
                        const isCorrect = sb.correct_option === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isUpdating}
                            aria-pressed={isCorrect}
                            onClick={() => handleSelectSideBetOption(sb, opt)}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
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
        </section>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmChange}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirmar'}
        tone={confirmState?.tone || 'gold'}
      />
    </div>
  );
}

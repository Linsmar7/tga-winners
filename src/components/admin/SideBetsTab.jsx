import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Dices, Sparkles } from 'lucide-react';
import { apiFetch } from '../../lib/api';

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

  if (!currentEdition) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma edição selecionada.
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const options = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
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
    }
  };

  const handleAddSuggestion = async (sug) => {
    try {
      await apiFetch(`/api/admin/editions/${selectedEditionId}/side-bets`, {
        method: 'POST',
        body: sug,
      });
      await onReload(selectedEditionId);
      notify('Sugestão adicionada ao Bingo!');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSetAnswer = async (sbId, option) => {
    try {
      await apiFetch(`/api/admin/side-bets/${sbId}/answer`, {
        method: 'PUT',
        body: { correct_option: option },
      });
      await onReload(selectedEditionId);
      notify(option ? `Resposta oficial definida: ${option}` : 'Resposta removida.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (sbId) => {
    if (!window.confirm('Excluir este palpite extra?')) return;
    try {
      await apiFetch(`/api/admin/side-bets/${sbId}`, { method: 'DELETE' });
      await onReload(selectedEditionId);
      notify('Palpite extra removido.');
    } catch (err) {
      notify(err.message, 'error');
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

        <input
          type="text"
          required
          placeholder="Pergunta (ex: Half-Life 3 vai aparecer no evento?)"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2 text-sm text-ink placeholder-ink-dim focus:border-gold-500"
        />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="mb-1 block text-xs font-semibold text-ink-muted">
              Opções separadas por vírgula
            </label>
            <input
              type="text"
              required
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              className="w-full rounded-lg border border-line bg-obsidian px-3 py-2 text-xs text-ink focus:border-gold-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-muted">Pontos</label>
            <input
              type="number"
              min={1}
              max={50}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="tabular-score w-full rounded-lg border border-line bg-obsidian px-3 py-2 text-center font-mono text-xs font-bold text-gold-300 focus:border-gold-500"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
            >
              <Plus className="h-4 w-4" />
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
                onClick={() => handleAddSuggestion(sug)}
                className="rounded-lg border border-line bg-obsidian px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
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
          {sideBets.map((sb) => (
            <div key={sb.id} className="surface-stage rounded-xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">{sb.question}</h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Vale{' '}
                    <strong className="tabular-score font-mono text-gold-300">+{sb.points} pts</strong>{' '}
                    · Clique na opção vencedora para apurar ao vivo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(sb.id)}
                  aria-label="Excluir palpite extra"
                  className="rounded-lg border border-line bg-obsidian p-1.5 text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
                  title="Excluir"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {sb.options.map((opt) => {
                  const isCorrect = sb.correct_option === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={isCorrect}
                      onClick={() => handleSetAnswer(sb.id, isCorrect ? null : opt)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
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
          ))}
        </div>
      )}
    </div>
  );
}

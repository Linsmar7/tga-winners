import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Grid3X3,
  HelpCircle,
  ListChecks,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import CountdownBadge from '../components/CountdownBadge';
import ConfettiCanvas from '../components/ConfettiCanvas';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import BingoCardBoard from '../components/bingo/BingoCardBoard';
import PredictionsListSection from '../components/bingo/PredictionsListSection';
import BingoLeaderboardSection from '../components/bingo/BingoLeaderboardSection';
import BingoUserModal from '../components/bingo/BingoUserModal';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { useEditionStream } from '../lib/useEditionStream';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import {
  BINGO_SUGGESTIONS,
  computeClientBingoScore,
  formatBingoForClipboard,
} from '../lib/bingoSuggestions';

function createEmptyCells() {
  return Array.from({ length: 25 }, (_, pos) => ({
    position: pos,
    text: '',
    is_free: false,
    is_marked: false,
    marked_at: null,
  }));
}

export default function Bingo() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYear = searchParams.get('year');
  const { user, loadingAuth } = useAuth();

  const [editions, setEditions] = useState([]);
  const [edition, setEdition] = useState(null);
  const [canEditContent, setCanEditContent] = useState(false);
  const [canMarkHits, setCanMarkHits] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);

  // Local editable state for my Bingo card
  const [cardTitle, setCardTitle] = useState('');
  const [centerIsFree, setCenterIsFree] = useState(false);
  const [cells, setCells] = useState(createEmptyCells);
  const [cardDirty, setCardDirty] = useState(false);
  const [cardMode, setCardMode] = useState('edit'); // 'edit' | 'play'

  // Local editable state for my Predictions (max 20)
  const [predictions, setPredictions] = useState([]);
  const [predsDirty, setPredsDirty] = useState(false);

  const [activeTab, setActiveTab] = useState('bingo'); // 'bingo' | 'predictions' | 'leaderboard'
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [savingCard, setSavingCard] = useState(false);
  const [savingPreds, setSavingPreds] = useState(false);
  const [togglingPos, setTogglingPos] = useState(null);
  const [togglingPredId, setTogglingPredId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [copied, setCopied] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState(0);

  const cardDirtyRef = useRef(false);
  const predsDirtyRef = useRef(false);
  cardDirtyRef.current = cardDirty;
  predsDirtyRef.current = predsDirty;

  const prevLinesRef = useRef(0);
  const prevMilestonesRef = useRef(0);
  const feedbackTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);
  const clientIdCounterRef = useRef(1);

  useEffect(() => {
    return () => {
      clearTimeout(feedbackTimerRef.current);
      clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
    clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 4000);
  }, []);

  const loadBingo = useCallback(
    async ({ silent = false, forceSyncMine = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        let yearToLoad = requestedYear ? Number(requestedYear) : null;
        if (!yearToLoad) {
          const activeRes = await apiFetch('/api/editions/active');
          setEditions(activeRes?.editions || []);
          if (!activeRes?.edition) {
            setEdition(null);
            return;
          }
          yearToLoad = activeRes.edition.year;
        }

        const data = await apiFetch(`/api/editions/${yearToLoad}/bingo`);
        setEdition(data.edition);
        if (data.editions) setEditions(data.editions);
        setCanEditContent(Boolean(data.can_edit_content));
        setCanMarkHits(Boolean(data.can_mark_hits));
        setLeaderboard(data.leaderboard || []);

        if (data.my_card && (!cardDirtyRef.current || forceSyncMine)) {
          setCardTitle(data.my_card.title || '');
          setCenterIsFree(Boolean(data.my_card.center_is_free));
          setCells(
            data.my_card.cells?.length === 25 ? data.my_card.cells : createEmptyCells()
          );
          setCardDirty(false);
          // Se o texto já estiver travado ou a cartela já estiver preenchida em modo ao vivo, facilita alternar
          if (!data.can_edit_content) {
            setCardMode('play');
          }
        } else if (!user && !silent) {
          setCardTitle('');
          setCenterIsFree(false);
          setCells(createEmptyCells());
          setCardDirty(false);
        }

        if (Array.isArray(data.my_predictions) && (!predsDirtyRef.current || forceSyncMine)) {
          setPredictions(data.my_predictions);
          setPredsDirty(false);
        } else if (!user && !silent) {
          setPredictions([]);
          setPredsDirty(false);
        }

        if (data.my_score && !silent) {
          prevLinesRef.current = data.my_score.completed_lines_count || 0;
          prevMilestonesRef.current = data.my_score.unlocked_milestones?.length || 0;
        }
      } catch (err) {
        if (!silent) setLoadError(err.message || 'Erro ao carregar Bingo & Previsões.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [requestedYear, user]
  );

  useEffect(() => {
    if (loadingAuth) return;
    loadBingo({ forceSyncMine: true });
  }, [loadingAuth, loadBingo]);

  useDocumentTitle(edition ? `Bingo & Previsões ${edition.year}` : 'Bingo & Previsões');

  const { connected: sseConnected } = useEditionStream(edition?.year, {
    onBingoUpdated: () => loadBingo({ silent: true }),
    onEditionUpdated: () => loadBingo({ silent: true }),
  });

  const liveScore = useMemo(
    () => computeClientBingoScore({ centerIsFree, cells, predictions }),
    [centerIsFree, cells, predictions]
  );

  const celebrateIfMilestone = useCallback((nextScore) => {
    const nextLines = nextScore?.completed_lines_count || 0;
    const nextMilestones = nextScore?.unlocked_milestones?.length || 0;
    if (nextLines > prevLinesRef.current || nextMilestones > prevMilestonesRef.current) {
      setConfettiBurst((b) => b + 1);
    }
    prevLinesRef.current = nextLines;
    prevMilestonesRef.current = nextMilestones;
  }, []);

  // --- Bingo handlers ---
  const handleChangeCellText = (pos, value) => {
    setCells((prev) =>
      prev.map((c, idx) =>
        idx === pos
          ? { ...c, text: value, is_marked: value.trim() ? c.is_marked : false }
          : c
      )
    );
    setCardDirty(true);
  };

  const handleToggleCenterFree = (checked) => {
    setCenterIsFree(checked);
    setCells((prev) =>
      prev.map((c, idx) =>
        idx === 12
          ? {
              ...c,
              is_free: checked,
              text: checked ? 'ESPAÇO LIVRE' : c.text === 'ESPAÇO LIVRE' ? '' : c.text,
              is_marked: checked,
            }
          : c
      )
    );
    setCardDirty(true);
  };

  const handleFillSuggestions = () => {
    const existingLower = new Set(
      cells.map((c) => (c.text || '').trim().toLowerCase()).filter(Boolean)
    );
    const pool = BINGO_SUGGESTIONS.filter((s) => !existingLower.has(s.toLowerCase()));
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    let cursor = 0;
    setCells((prev) =>
      prev.map((c, idx) => {
        if (centerIsFree && idx === 12) return c;
        if (c.text && c.text.trim()) return c;
        const nextText = pool[cursor] || '';
        cursor += 1;
        return { ...c, text: nextText, is_marked: false };
      })
    );
    setCardDirty(true);
    showFeedback('success', 'Casas vazias preenchidas com sugestões do TGA! Salve para confirmar.');
  };

  const handleShuffleCells = () => {
    const indices = [];
    const values = [];
    cells.forEach((c, idx) => {
      if (centerIsFree && idx === 12) return;
      indices.push(idx);
      values.push({ text: c.text, is_marked: c.is_marked });
    });
    for (let i = values.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    setCells((prev) => {
      const next = [...prev];
      indices.forEach((cellIdx, i) => {
        next[cellIdx] = { ...next[cellIdx], text: values[i].text, is_marked: values[i].is_marked };
      });
      return next;
    });
    setCardDirty(true);
  };

  const handleClearAllCells = () => {
    setCells((prev) =>
      prev.map((c, idx) =>
        centerIsFree && idx === 12
          ? c
          : { ...c, text: '', is_marked: false, marked_at: null }
      )
    );
    setCardDirty(true);
    setClearConfirmOpen(false);
  };

  const handleSaveCard = async () => {
    if (!edition || !user) return;
    setSavingCard(true);
    try {
      const res = await apiFetch(`/api/editions/${edition.year}/bingo/card`, {
        method: 'PUT',
        body: {
          title: cardTitle,
          center_is_free: centerIsFree,
          cells: cells.map((c, idx) => ({
            position: idx,
            text: c.text || '',
            is_marked: Boolean(c.is_marked),
          })),
        },
      });
      setCardTitle(res.card.title || '');
      setCenterIsFree(Boolean(res.card.center_is_free));
      setCells(res.card.cells);
      setCardDirty(false);
      celebrateIfMilestone(res.score);
      showFeedback('success', 'Cartela de Bingo 5×5 salva com sucesso!');
      loadBingo({ silent: true });
    } catch (err) {
      showFeedback('error', err.message || 'Erro ao salvar a cartela.');
    } finally {
      setSavingCard(false);
    }
  };

  const handleToggleCellMark = async (pos) => {
    if (!edition || !user || !canMarkHits) return;
    setTogglingPos(pos);
    try {
      const res = await apiFetch(`/api/editions/${edition.year}/bingo/cells/${pos}/toggle`, {
        method: 'PATCH',
      });
      setCells(res.card.cells);
      celebrateIfMilestone(res.score);
      loadBingo({ silent: true });
    } catch (err) {
      showFeedback('error', err.message || 'Não foi possível atualizar a casa.');
    } finally {
      setTogglingPos(null);
    }
  };

  // --- Predictions handlers ---
  const handleAddPrediction = (text) => {
    if (predictions.length >= 20) return;
    const cid = clientIdCounterRef.current++;
    setPredictions((prev) => [
      ...prev,
      { id: null, _clientId: cid, text, is_hit: false },
    ]);
    setPredsDirty(true);
  };

  const handleUpdatePredictionText = (idx, text) => {
    setPredictions((prev) => prev.map((p, i) => (i === idx ? { ...p, text } : p)));
    setPredsDirty(true);
  };

  const handleRemovePrediction = (idx) => {
    setPredictions((prev) => prev.filter((_, i) => i !== idx));
    setPredsDirty(true);
  };

  const handleMovePrediction = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= predictions.length) return;
    setPredictions((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
    setPredsDirty(true);
  };

  const handleSavePredictions = async () => {
    if (!edition || !user) return;
    setSavingPreds(true);
    try {
      const res = await apiFetch(`/api/editions/${edition.year}/predictions`, {
        method: 'PUT',
        body: {
          predictions: predictions.map((p) => ({
            id: p.id || undefined,
            text: p.text,
            is_hit: Boolean(p.is_hit),
          })),
        },
      });
      setPredictions(res.predictions || []);
      setPredsDirty(false);
      celebrateIfMilestone(res.score);
      showFeedback('success', 'Lista de previsões salva com sucesso!');
      loadBingo({ silent: true });
    } catch (err) {
      showFeedback('error', err.message || 'Erro ao salvar previsões.');
    } finally {
      setSavingPreds(false);
    }
  };

  const handleTogglePredictionHit = async (pred, idx) => {
    if (!edition || !user || !canMarkHits) return;
    // Se ainda não foi salvo no banco ou a lista tem rascunho pendente de salvar, alterna localmente
    if (!pred.id || predsDirty) {
      setPredictions((prev) =>
        prev.map((p, i) => (i === idx ? { ...p, is_hit: !p.is_hit } : p))
      );
      setPredsDirty(true);
      return;
    }

    setTogglingPredId(pred.id);
    try {
      const res = await apiFetch(
        `/api/editions/${edition.year}/predictions/${pred.id}/toggle`,
        { method: 'PATCH' }
      );
      setPredictions(res.predictions || []);
      celebrateIfMilestone(res.score);
      loadBingo({ silent: true });
    } catch (err) {
      showFeedback('error', err.message || 'Erro ao marcar previsão.');
    } finally {
      setTogglingPredId(null);
    }
  };

  const handleCopySummary = async () => {
    if (!edition) return;
    const text = formatBingoForClipboard({
      year: edition.year,
      username: user?.username,
      card: { title: cardTitle, center_is_free: centerIsFree, cells },
      predictions,
      score: liveScore,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      showFeedback('error', 'Não foi possível copiar para a área de transferência.');
    }
  };

  const tabs = [
    {
      id: 'bingo',
      label: 'Bingo 5×5',
      icon: Grid3X3,
      badge: `${liveScore.filled_cells_count}/${liveScore.total_editable_cells}`,
    },
    {
      id: 'predictions',
      label: 'Previsões',
      icon: ListChecks,
      badge: `${predictions.length}/20`,
    },
    {
      id: 'leaderboard',
      label: 'Placar & Galera',
      icon: Trophy,
      badge: String(leaderboard.length),
    },
  ];

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <ConfettiCanvas burstId={confettiBurst} />
      <Navbar
        editions={editions}
        selectedYear={edition?.year}
        onSelectYear={(year) => setSearchParams({ year: String(year) })}
      />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {loading ? (
          <div className="surface-stage flex flex-col items-center justify-center rounded-xl py-20 text-ink-muted">
            <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
            <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">
              Carregando Bingo &amp; Previsões...
            </p>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="surface-stage rounded-xl border-crimson-500/40 p-8 text-center"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-crimson-400" />
            <h1 className="mt-3 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Erro ao carregar o Bingo
            </h1>
            <p className="mt-1.5 text-sm text-crimson-300">{loadError}</p>
            <button
              type="button"
              onClick={() => loadBingo({ forceSyncMine: true })}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Tentar novamente</span>
            </button>
          </div>
        ) : !edition ? (
          <div className="surface-stage rounded-xl p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Grid3X3 className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Nenhuma edição ativa
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Assim que uma edição do TGA for criada, você poderá montar seu Bingo 5×5 e sua lista
              de até 20 previsões por aqui.
            </p>
          </div>
        ) : (
          <div className="animate-broadcast-in space-y-5">
            {feedback && (
              <div
                role={feedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                  feedback.type === 'error'
                    ? 'border-crimson-500/45 bg-crimson-500/15 text-crimson-300'
                    : 'border-live-500/45 bg-live-500/15 text-live-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  {feedback.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <Check className="h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="Fechar aviso"
                  className="rounded p-1 hover:bg-obsidian/40"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Unified Broadcast Header */}
            <section className="surface-stage overflow-hidden rounded-xl">
              <div className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                        Bingo &amp; Previsões{' '}
                        <span className="text-gold-400">{edition.year}</span>
                      </h1>
                      <CountdownBadge edition={edition} />
                      {sseConnected && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-live-500/40 bg-live-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-live-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-live-400" />
                          <span>Ao vivo</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1 font-semibold text-signal-400">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pontuação própria</span>
                      </span>
                      <span>·</span>
                      <span>
                        Bingo 5×5 e Previsões (máx. 20) somam juntos neste placar e{' '}
                        <strong className="text-ink">não interferem</strong> nos pontos das
                        premiações.
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRulesOpen(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                      <span>Pontuação</span>
                    </button>

                    {user && (liveScore.filled_cells_count > 0 || predictions.length > 0) && (
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-live-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-ink-muted" />
                        )}
                        <span>{copied ? 'Copiado!' : 'Copiar resumo'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Score Telemetry Strip (when logged in) */}
                {user && (
                  <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
                    <div className="flex items-center justify-between bg-obsidian/90 px-3.5 py-2.5">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                          Bingo 5×5
                        </p>
                        <p className="tabular-score mt-0.5 text-xs text-ink-muted">
                          {liveScore.marked_cells_count} casas · {liveScore.completed_lines_count}{' '}
                          linha{liveScore.completed_lines_count === 1 ? '' : 's'}
                        </p>
                      </div>
                      <span className="tabular-score font-display text-2xl font-extrabold text-ink">
                        {liveScore.bingo_points}{' '}
                        <span className="font-mono text-[10px] font-semibold uppercase text-ink-dim">
                          pts
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-obsidian/90 px-3.5 py-2.5">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                          Previsões ({liveScore.predictions_count}/20)
                        </p>
                        <p className="tabular-score mt-0.5 text-xs text-ink-muted">
                          {liveScore.predictions_hits} acerto
                          {liveScore.predictions_hits === 1 ? '' : 's'}
                          {liveScore.predictions_milestone_bonus > 0 &&
                            ` · +${liveScore.predictions_milestone_bonus} bônus`}
                        </p>
                      </div>
                      <span className="tabular-score font-display text-2xl font-extrabold text-ink">
                        {liveScore.predictions_points}{' '}
                        <span className="font-mono text-[10px] font-semibold uppercase text-ink-dim">
                          pts
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-gold-500/10 px-3.5 py-2.5">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-gold-300">
                          Total Bingo + Previsões
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">Placar exclusivo</p>
                      </div>
                      <span className="tabular-score font-display text-3xl font-extrabold leading-none text-gold-300">
                        {liveScore.total_points}{' '}
                        <span className="font-mono text-[10px] font-semibold uppercase text-gold-300/80">
                          pts
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Integrated View Tabs */}
              <div
                role="tablist"
                aria-label="Seções do Bingo e Previsões"
                className="flex flex-wrap gap-1.5 border-t border-line bg-panel/45 px-4 py-2.5 sm:px-5"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-gold-500 text-obsidian'
                          : 'border border-transparent text-ink-muted hover:border-line hover:bg-obsidian hover:text-ink'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-score font-mono text-[11px] ${
                          active ? 'text-obsidian/80' : 'text-ink-dim'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Sign-in gate for personal tabs */}
            {!user && activeTab !== 'leaderboard' ? (
              <div className="surface-stage rounded-xl p-8 text-center sm:p-10">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  Entre para montar seu Bingo e suas Previsões
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
                  Faça login com sua conta do bolão para criar sua cartela 5×5 personalizada e sua
                  lista de até 20 previsões. Você já pode espiar o placar da galera sem logar!
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/entrar"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Entrar ou Criar Conta</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab('leaderboard')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line-strong bg-obsidian px-4 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                  >
                    <Trophy className="h-4 w-4 text-gold-400" />
                    <span>Ver Placar &amp; Galera</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'bingo' && (
                  <BingoCardBoard
                    title={cardTitle}
                    centerIsFree={centerIsFree}
                    cells={cells}
                    score={liveScore}
                    mode={cardMode}
                    canEditContent={canEditContent}
                    canMarkHits={canMarkHits}
                    isDirty={cardDirty}
                    saving={savingCard}
                    togglingPos={togglingPos}
                    onChangeMode={setCardMode}
                    onChangeTitle={(val) => {
                      setCardTitle(val);
                      setCardDirty(true);
                    }}
                    onToggleCenterFree={handleToggleCenterFree}
                    onChangeCellText={handleChangeCellText}
                    onToggleCellMark={handleToggleCellMark}
                    onFillSuggestions={handleFillSuggestions}
                    onShuffleCells={handleShuffleCells}
                    onClearEmptyOrAll={() => setClearConfirmOpen(true)}
                    onSaveCard={handleSaveCard}
                  />
                )}

                {activeTab === 'predictions' && (
                  <PredictionsListSection
                    predictions={predictions}
                    score={liveScore}
                    canEditContent={canEditContent}
                    canMarkHits={canMarkHits}
                    isDirty={predsDirty}
                    saving={savingPreds}
                    togglingPredId={togglingPredId}
                    onAddPrediction={handleAddPrediction}
                    onUpdatePredictionText={handleUpdatePredictionText}
                    onRemovePrediction={handleRemovePrediction}
                    onMovePrediction={handleMovePrediction}
                    onTogglePredictionHit={handleTogglePredictionHit}
                    onSavePredictions={handleSavePredictions}
                  />
                )}

                {activeTab === 'leaderboard' && (
                  <BingoLeaderboardSection
                    leaderboard={leaderboard}
                    myUserId={user?.id}
                    onSelectUser={setSelectedUserId}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      <BingoUserModal
        year={edition?.year}
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />

      <ConfirmModal
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearAllCells}
        title="Limpar toda a cartela 5×5?"
        description="Todas as casas preenchidas do seu Bingo serão esvaziadas. Você ainda precisará salvar para confirmar a limpeza."
        confirmLabel="Limpar casas"
        tone="crimson"
      />

      <Modal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        icon={HelpCircle}
        title="Pontuação do Bingo & Previsões"
        subtitle="Sistema próprio, 100% separado das premiações"
        maxWidth="max-w-lg"
        footer={
          <button
            type="button"
            onClick={() => setRulesOpen(false)}
            className="min-h-[40px] rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
          >
            Entendi
          </button>
        }
      >
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-obsidian/70">
          <div className="flex items-start gap-3 p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
                Bingo 5×5 Personalizado
              </p>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-mono text-ink">+2 pts</strong> por cada casa acertada
                  (o Espaço Livre central opcional não dá ponto individual, mas ajuda a fechar
                  linhas).
                </li>
                <li>
                  <strong className="font-mono text-gold-300">+10 pts</strong> por cada linha
                  completa (5 horizontais, 5 verticais ou 2 diagonais).
                </li>
                <li>
                  <strong className="font-mono text-live-300">+25 pts</strong> de bônus por Cartela
                  Cheia (todas as 25 casas marcadas).
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-signal-400/35 bg-signal-500/15 text-signal-400">
              <ListChecks className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-signal-400">
                Lista de Previsões (máx. 20)
              </p>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-ink-muted">
                <li>
                  <strong className="font-mono text-ink">+5 pts</strong> por cada previsão que
                  acontecer na cerimônia.
                </li>
                <li>
                  Bônus cumulativos por marcos:{' '}
                  <strong className="font-mono text-live-300">+5</strong> (5 acertos),{' '}
                  <strong className="font-mono text-live-300">+10</strong> (10 acertos),{' '}
                  <strong className="font-mono text-live-300">+15</strong> (15 acertos) e{' '}
                  <strong className="font-mono text-gold-300">+25</strong> no gabarito 20/20.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-live-500/35 bg-live-500/15 text-live-400">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-live-300">
                Separação Total das Premiações
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Os pontos do Bingo 5×5 e das suas Previsões somam juntos exclusivamente no{' '}
                <strong className="text-ink">Placar Bingo &amp; Previsões</strong>. Eles não
                influenciam em nada o placar oficial de acertos das premiações. Após o prazo de
                encerramento, os textos travam automaticamente e você continua marcando os acertos
                ao vivo!
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

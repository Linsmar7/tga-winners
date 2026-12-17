import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  Calendar,
  Crown,
  Flame,
  Gamepad2,
  Loader2,
  LogIn,
  Play,
  ShieldCheck,
  Shuffle,
  Trophy,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import QuizPlayStage from '../components/quiz/QuizPlayStage';
import QuizResultStage from '../components/quiz/QuizResultStage';
import QuizLeaderboard from '../components/quiz/QuizLeaderboard';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const VALID_MODES = ['goty_run', 'mix', 'edition'];

export default function ArchiveQuiz() {
  useDocumentTitle('Adivinhe os Vencedores — Minigame TGA');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialModeParam = searchParams.get('mode');
  const initialYearParam = searchParams.get('year') ? Number(searchParams.get('year')) : null;
  const initialCountParam = searchParams.get('count') ? Number(searchParams.get('count')) : 10;
  const initialTabParam = searchParams.get('tab') === 'leaderboard' ? 'leaderboard' : 'play';
  const initialAutostart = searchParams.get('autostart') === '1';

  const [meta, setMeta] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState(null);

  const [viewTab, setViewTab] = useState(initialTabParam);
  const [selectedMode, setSelectedMode] = useState(
    VALID_MODES.includes(initialModeParam) ? initialModeParam : 'goty_run'
  );
  const [selectedYear, setSelectedYear] = useState(initialYearParam);
  const [mixCount, setMixCount] = useState(initialCountParam === 20 ? 20 : 10);
  const [guestName, setGuestName] = useState('');

  // Active game state
  const [activeSession, setActiveSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startingGame, setStartingGame] = useState(false);
  const [startError, setStartError] = useState(null);
  const [submittingNomineeId, setSubmittingNomineeId] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [leaderboardRefreshKey, setLeaderboardRefreshKey] = useState(0);

  const autostartHandledRef = useRef(false);

  const loadMeta = useCallback(() => {
    setLoadingMeta(true);
    setMetaError(null);
    return apiFetch('/api/quiz/meta')
      .then((res) => {
        setMeta(res);
        setSelectedYear((prev) => {
          if (prev && res.editions?.some((e) => e.year === prev)) return prev;
          return res.editions?.[0]?.year || null;
        });
        return res;
      })
      .catch((err) => {
        setMetaError(err.message);
        return null;
      })
      .finally(() => {
        setLoadingMeta(false);
      });
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta, user?.id]);

  const startSession = useCallback(
    async ({ mode = selectedMode, year = selectedYear, questionCount = mixCount } = {}) => {
      setStartingGame(true);
      setStartError(null);
      setSubmitError(null);

      try {
        const payload = {
          mode,
          ...(mode === 'edition' ? { target_year: year } : {}),
          ...(mode === 'mix' ? { question_count: questionCount } : {}),
          ...(!user && guestName.trim() ? { guest_name: guestName.trim() } : {}),
        };

        const data = await apiFetch('/api/quiz/sessions', {
          method: 'POST',
          body: payload,
        });

        setSelectedMode(mode);
        if (mode === 'edition' && year) setSelectedYear(year);
        if (mode === 'mix' && questionCount) setMixCount(questionCount);

        setActiveSession(data.session);
        setQuestions(data.questions || []);
        setCurrentIndex(0);
        setViewTab('play');
      } catch (err) {
        setStartError(err.message);
      } finally {
        setStartingGame(false);
      }
    },
    [selectedMode, selectedYear, mixCount, user, guestName]
  );

  // Suporta link direto com autostart=1 (ex.: vindo do Modo Sem Spoiler no Arquivo TGA)
  useEffect(() => {
    if (!initialAutostart || autostartHandledRef.current || loadingMeta || !meta) return;
    autostartHandledRef.current = true;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('autostart');
    setSearchParams(nextParams, { replace: true });

    const targetMode = VALID_MODES.includes(initialModeParam) ? initialModeParam : 'goty_run';
    const targetYr =
      initialYearParam && meta.editions?.some((e) => e.year === initialYearParam)
        ? initialYearParam
        : meta.editions?.[0]?.year || null;

    if (targetMode !== 'edition' || targetYr) {
      startSession({
        mode: targetMode,
        year: targetYr,
        questionCount: initialCountParam === 20 ? 20 : 10,
      });
    }
  }, [
    initialAutostart,
    loadingMeta,
    meta,
    searchParams,
    setSearchParams,
    initialModeParam,
    initialYearParam,
    initialCountParam,
    startSession,
  ]);

  const handleSelectNominee = useCallback(
    async (nomineeId) => {
      if (!activeSession || submittingNomineeId) return;
      const currentQuestion = questions[currentIndex];
      if (!currentQuestion || currentQuestion.answer) return;

      setSubmittingNomineeId(nomineeId);
      setSubmitError(null);

      try {
        const result = await apiFetch(`/api/quiz/sessions/${activeSession.id}/answer`, {
          method: 'POST',
          body: {
            question_index: currentQuestion.question_index,
            nominee_id: nomineeId,
          },
        });

        setQuestions((prev) =>
          prev.map((q) =>
            q.question_index === currentQuestion.question_index
              ? {
                  ...q,
                  answer: {
                    selected_nominee_id: result.selected_nominee_id,
                    is_correct: result.is_correct,
                    winner_nominee_id: result.winner_nominee_id,
                    winner_nominee_ids: result.winner_nominee_ids,
                    winner_name: result.winner_name,
                    streak: result.streak,
                    score_delta: result.score_delta,
                  },
                }
              : q
          )
        );

        setActiveSession((prev) =>
          prev
            ? {
                ...prev,
                score: result.total_score,
                correct_count: result.correct_count,
                answered_count: result.answered_count,
                accuracy_pct: result.accuracy_pct,
                current_streak: result.streak,
                best_streak: result.best_streak,
                finished_at: result.finished_at,
                is_finished: result.is_finished,
              }
            : prev
        );

        if (result.is_finished) {
          setLeaderboardRefreshKey((k) => k + 1);
          if (user) {
            // Atualiza estatísticas pessoais em segundo plano
            apiFetch('/api/quiz/meta')
              .then((res) => setMeta(res))
              .catch(() => {});
          }
        }
      } catch (err) {
        setSubmitError(err.message);
      } finally {
        setSubmittingNomineeId(null);
      }
    },
    [activeSession, submittingNomineeId, questions, currentIndex, user]
  );

  const handleNextQuestion = useCallback(() => {
    if (!activeSession) return;
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSubmitError(null);
    } else {
      // Última pergunta já respondida -> garante exibição da tela de resultado
      setCurrentIndex(questions.length);
    }
  }, [activeSession, currentIndex, questions.length]);

  const handleAbandon = useCallback(() => {
    setActiveSession(null);
    setQuestions([]);
    setCurrentIndex(0);
    setSubmitError(null);
  }, []);

  const editions = meta?.editions || [];
  const scoring = meta?.scoring || {
    base_points: 100,
    goty_bonus_points: 50,
    streak_step_points: 25,
    streak_max_bonus: 100,
  };

  const isPlaying = Boolean(activeSession && currentIndex < questions.length);
  const isShowingResult = Boolean(
    activeSession && activeSession.is_finished && currentIndex >= questions.length
  );

  const selectedEditionObj = editions.find((e) => e.year === selectedYear) || editions[0] || null;

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <Navbar />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {/* Unified Broadcast Header Band */}
        <section className="surface-stage mb-6 overflow-hidden rounded-xl">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                  <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                    Adivinhe os <span className="text-gold-400">Vencedores</span>
                  </h1>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Teste sua memória histórica do The Game Awards (2014–2025) sem spoilers —
                    placar próprio, separado do Ranking oficial e do Bingo.
                  </p>
                </div>
              </div>

              {meta?.user_stats && meta.user_stats.total_finished > 0 ? (
                <div className="tabular-score flex items-center gap-2 font-mono text-xs">
                  <div className="rounded-lg border border-line bg-obsidian px-3 py-2 text-center">
                    <span className="block font-display text-xl font-extrabold leading-none text-gold-400">
                      {meta.user_stats.best_score}
                    </span>
                    <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Recorde</span>
                  </div>
                  <div className="rounded-lg border border-line bg-obsidian px-3 py-2 text-center">
                    <span className="inline-flex items-center gap-0.5 font-display text-xl font-extrabold leading-none text-live-300">
                      <Flame className="h-3.5 w-3.5 text-live-400" aria-hidden="true" />
                      {meta.user_stats.best_streak}×
                    </span>
                    <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">
                      Sequência
                    </span>
                  </div>
                  <div className="rounded-lg border border-line bg-obsidian px-3 py-2 text-center">
                    <span className="block font-display text-xl font-extrabold leading-none text-ink">
                      {meta.user_stats.avg_accuracy_pct}%
                    </span>
                    <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Média</span>
                  </div>
                </div>
              ) : !user ? (
                <Link
                  to="/entrar"
                  className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian md:self-auto"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Entre para salvar recordes</span>
                </Link>
              ) : null}
            </div>
          </div>

          {/* Hub Switcher + Play/Leaderboard Toggle */}
          <div className="flex flex-col gap-3 border-t border-line bg-panel/45 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div
              role="navigation"
              aria-label="Alternar entre Hall da Fama, Arquivo TGA e Minigame"
              className="inline-flex self-start rounded-lg border border-line bg-obsidian p-0.5"
            >
              <Link
                to="/historico"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-ink-muted transition hover:text-ink"
              >
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hall da Fama</span>
              </Link>
              <Link
                to="/arquivo"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-ink-muted transition hover:text-ink"
              >
                <ArchiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Arquivo TGA</span>
              </Link>
              <Link
                to="/quiz"
                aria-current="page"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-elevated px-3 py-1 text-xs font-bold text-gold-400"
              >
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Minigame</span>
              </Link>
            </div>

            {!isPlaying && (
              <div
                role="tablist"
                aria-label="Seções do minigame"
                className="inline-flex self-start rounded-lg border border-line bg-obsidian p-0.5 sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'play'}
                  onClick={() => setViewTab('play')}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                    viewTab === 'play'
                      ? 'bg-elevated text-gold-400'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isShowingResult ? 'Resultado' : 'Jogar'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'leaderboard'}
                  onClick={() => setViewTab('leaderboard')}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                    viewTab === 'leaderboard'
                      ? 'bg-elevated text-gold-400'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Placar</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Main Content */}
        {loadingMeta ? (
          <div className="surface-stage flex flex-col items-center justify-center rounded-xl py-20 text-ink-muted">
            <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
            <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">
              Preparando envelopes históricos...
            </p>
          </div>
        ) : metaError ? (
          <div
            role="alert"
            className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
          >
            {metaError}
          </div>
        ) : editions.length === 0 ? (
          <section className="surface-stage rounded-xl p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Gamepad2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Nenhuma edição histórica disponível
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Carregue os presets históricos do TGA no painel admin para liberar o minigame.
            </p>
          </section>
        ) : isPlaying ? (
          <QuizPlayStage
            session={activeSession}
            question={questions[currentIndex]}
            questionIndex={currentIndex}
            submittingNomineeId={submittingNomineeId}
            submitError={submitError}
            onSelectNominee={handleSelectNominee}
            onNextQuestion={handleNextQuestion}
            onAbandon={handleAbandon}
          />
        ) : isShowingResult && viewTab === 'play' ? (
          <QuizResultStage
            session={activeSession}
            questions={questions}
            user={user}
            restarting={startingGame}
            onPlayAgain={() =>
              startSession({
                mode: activeSession.mode,
                year: activeSession.target_year,
                questionCount: activeSession.total_questions,
              })
            }
            onChangeMode={handleAbandon}
            onOpenLeaderboard={() => setViewTab('leaderboard')}
          />
        ) : viewTab === 'leaderboard' ? (
          <QuizLeaderboard
            editions={editions}
            user={user}
            initialMode={activeSession?.mode || selectedMode}
            initialYear={activeSession?.target_year || selectedYear}
            refreshKey={leaderboardRefreshKey}
            onStartMode={({ mode, year, questionCount }) =>
              startSession({ mode, year, questionCount })
            }
          />
        ) : (
          <div className="animate-broadcast-in space-y-6">
            {/* Mode Configuration Stage */}
            <section className="surface-stage overflow-hidden rounded-xl">
              <div className="border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink">
                    Escolha o Modo de Jogo
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-live-500/35 bg-live-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-live-300">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Anti-spoiler validado no servidor</span>
                  </span>
                </div>
              </div>

              {/* Segmented Mode Selector */}
              <div className="divide-y divide-line">
                <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <button
                    type="button"
                    onClick={() => setSelectedMode('goty_run')}
                    aria-pressed={selectedMode === 'goty_run'}
                    className={`flex flex-col items-start gap-2 p-4 text-left transition sm:p-5 ${
                      selectedMode === 'goty_run'
                        ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/45'
                        : 'hover:bg-panel/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                          selectedMode === 'goty_run'
                            ? 'border-gold-500/50 bg-gold-500/20 text-gold-300'
                            : 'border-line bg-obsidian text-ink-muted'
                        }`}
                      >
                        <Crown className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                        {meta.goty_run?.total_questions || 12} perguntas
                      </span>
                    </div>
                    <div>
                      <span
                        className={`block font-display text-xl font-extrabold uppercase tracking-wide ${
                          selectedMode === 'goty_run' ? 'text-gold-300' : 'text-ink'
                        }`}
                      >
                        Maratona GOTY
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Todos os Jogos do Ano de {meta.goty_run?.min_year || 2014} a{' '}
                        {meta.goty_run?.max_year || 2025} em ordem cronológica.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode('mix')}
                    aria-pressed={selectedMode === 'mix'}
                    className={`flex flex-col items-start gap-2 p-4 text-left transition sm:p-5 ${
                      selectedMode === 'mix'
                        ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/45'
                        : 'hover:bg-panel/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                          selectedMode === 'mix'
                            ? 'border-gold-500/50 bg-gold-500/20 text-gold-300'
                            : 'border-line bg-obsidian text-ink-muted'
                        }`}
                      >
                        <Shuffle className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                        10 ou 20 perguntas
                      </span>
                    </div>
                    <div>
                      <span
                        className={`block font-display text-xl font-extrabold uppercase tracking-wide ${
                          selectedMode === 'mix' ? 'text-gold-300' : 'text-ink'
                        }`}
                      >
                        Mix Aleatório
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Categorias sorteadas de todas as edições históricas para testar repertório.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode('edition')}
                    aria-pressed={selectedMode === 'edition'}
                    className={`flex flex-col items-start gap-2 p-4 text-left transition sm:p-5 ${
                      selectedMode === 'edition'
                        ? 'bg-gold-500/10 ring-1 ring-inset ring-gold-500/45'
                        : 'hover:bg-panel/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                          selectedMode === 'edition'
                            ? 'border-gold-500/50 bg-gold-500/20 text-gold-300'
                            : 'border-line bg-obsidian text-ink-muted'
                        }`}
                      >
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                        {editions.length} edições
                      </span>
                    </div>
                    <div>
                      <span
                        className={`block font-display text-xl font-extrabold uppercase tracking-wide ${
                          selectedMode === 'edition' ? 'text-gold-300' : 'text-ink'
                        }`}
                      >
                        Por Edição
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Todas as categorias de um ano específico, com GOTY no grand finale.
                      </p>
                    </div>
                  </button>
                </div>

                {/* Mode-Specific Options */}
                <div className="space-y-4 p-4 sm:p-5">
                  {selectedMode === 'mix' && (
                    <div>
                      <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim">
                        Tamanho da partida
                      </span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[10, 20].map((count) => {
                          const active = mixCount === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setMixCount(count)}
                              aria-pressed={active}
                              className={`tabular-score inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold transition ${
                                active
                                  ? 'border-gold-500/65 bg-gold-500/15 text-gold-300'
                                  : 'border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                              }`}
                            >
                              <span>{count} perguntas</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedMode === 'edition' && (
                    <div>
                      <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim">
                        Selecione a edição do The Game Awards
                      </span>
                      <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                        {editions.map((ed) => {
                          const active = ed.year === selectedEditionObj?.year;
                          return (
                            <button
                              key={ed.year}
                              type="button"
                              onClick={() => setSelectedYear(ed.year)}
                              aria-pressed={active}
                              className={`tabular-score flex min-h-[54px] flex-col items-center justify-center rounded-lg border px-2 py-2 transition ${
                                active
                                  ? 'border-gold-500/75 bg-gold-500/15 text-gold-300'
                                  : 'border-line bg-obsidian text-ink hover:border-gold-500/45 hover:text-gold-300'
                              }`}
                            >
                              <span className="font-display text-xl font-extrabold leading-none">
                                {ed.year}
                              </span>
                              <span className="mt-1 font-mono text-[10px] text-ink-dim">
                                {ed.categories_count} cat.
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Scoring Rules Strip */}
                  <div className="tabular-score flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-line bg-obsidian/80 px-3.5 py-2.5 font-mono text-[11px] text-ink-muted">
                    <span>
                      Acerto: <strong className="text-ink">+{scoring.base_points} pts</strong>
                    </span>
                    {selectedMode !== 'goty_run' && (
                      <span>
                        GOTY:{' '}
                        <strong className="text-gold-300">
                          +{scoring.base_points + scoring.goty_bonus_points} pts
                        </strong>
                      </span>
                    )}
                    <span>
                      Bônus sequência:{' '}
                      <strong className="text-live-300">
                        +{scoring.streak_step_points} pts/acerto
                      </strong>{' '}
                      (máx +{scoring.streak_max_bonus})
                    </span>
                  </div>

                  {/* Guest optional nickname + Launch CTA */}
                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end sm:justify-between">
                    {!user ? (
                      <div className="w-full sm:max-w-xs">
                        <label
                          htmlFor="quiz-guest-name"
                          className="block text-xs font-semibold text-ink-muted"
                        >
                          Apelido para o placar{' '}
                          <span className="font-normal text-ink-dim">(opcional)</span>
                        </label>
                        <input
                          id="quiz-guest-name"
                          type="text"
                          maxLength={30}
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Deixe vazio para jogar livre"
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line-control bg-obsidian px-3.5 py-2 text-sm text-ink placeholder:text-ink-dim focus:border-gold-500"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        Jogando como <span className="font-bold text-ink">{user.username}</span> —
                        sua pontuação entrará automaticamente no placar do minigame.
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={startingGame || (selectedMode === 'edition' && !selectedEditionObj)}
                      onClick={() =>
                        startSession({
                          mode: selectedMode,
                          year: selectedEditionObj?.year || null,
                          questionCount: mixCount,
                        })
                      }
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-gold-500 px-6 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
                    >
                      {startingGame ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Preparando partida...</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {selectedMode === 'goty_run'
                              ? 'Iniciar Maratona GOTY'
                              : selectedMode === 'mix'
                                ? `Iniciar Mix (${mixCount} perguntas)`
                                : `Iniciar TGA ${selectedEditionObj?.year || ''}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {startError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-crimson-500/40 bg-crimson-500/10 px-3.5 py-2.5 text-xs text-crimson-300"
                    >
                      {startError}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Leaderboard Preview directly below setup */}
            <QuizLeaderboard
              editions={editions}
              user={user}
              initialMode={selectedMode}
              initialYear={selectedEditionObj?.year || null}
              refreshKey={leaderboardRefreshKey}
              onStartMode={({ mode, year, questionCount }) =>
                startSession({ mode, year, questionCount })
              }
            />
          </div>
        )}
      </main>
    </div>
  );
}

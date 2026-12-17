import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  LogIn,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  XCircle,
} from 'lucide-react';
import ConfettiCanvas from '../ConfettiCanvas';

function getPerformanceRank(accuracyPct) {
  if (accuracyPct >= 90) {
    return {
      title: 'Oráculo do TGA',
      message: 'Memória enciclopédica — você acompanhou cada cerimônia no detalhe.',
    };
  }
  if (accuracyPct >= 75) {
    return {
      title: 'Crítico Veterano',
      message: 'Mandou muito bem! Conhece os troféus e as zebras da história.',
    };
  }
  if (accuracyPct >= 50) {
    return {
      title: 'Bom de Memória',
      message: 'Desempenho sólido — lembrou dos grandes nomes e escapou de boas armadilhas.',
    };
  }
  if (accuracyPct >= 25) {
    return {
      title: 'Só Assistia pelos Trailers',
      message: 'A hora das World Premieres claramente chamou mais atenção que os envelopes.',
    };
  }
  return {
    title: 'Modo Caos Histórico',
    message: 'Chutou com o coração e sem medo! Vale uma revanche para aquecer.',
  };
}

function getModeLabel(session) {
  if (session.mode === 'goty_run') return 'Maratona GOTY (2014–2025)';
  if (session.mode === 'edition' && session.target_year) return `TGA ${session.target_year}`;
  return `Mix Aleatório (${session.total_questions} perguntas)`;
}

function buildShareText(session, questions, rank) {
  const modeLabel = getModeLabel(session);
  const grid = questions
    .map((q) => (q.answer?.is_correct ? '🟩' : '🟥'))
    .join('');

  const rows = [];
  for (let i = 0; i < grid.length; i += 20) {
    rows.push(grid.slice(i, i + 20));
  }

  return [
    `🏆 TGA Winners — Adivinhe os Vencedores`,
    `🎮 Modo: ${modeLabel}`,
    `⭐ Pontuação: ${session.score} pts (${rank.title})`,
    `🎯 Acertos: ${session.correct_count}/${session.total_questions} (${session.accuracy_pct}%) · 🔥 Melhor sequência: ${session.best_streak}×`,
    '',
    ...rows,
  ].join('\n');
}

export default function QuizResultStage({
  session,
  questions,
  user,
  restarting,
  onPlayAgain,
  onChangeMode,
  onOpenLeaderboard,
}) {
  const [copied, setCopied] = useState(false);
  const [burstId, setBurstId] = useState(0);

  const rank = useMemo(
    () => getPerformanceRank(session.accuracy_pct),
    [session.accuracy_pct]
  );

  useEffect(() => {
    if (session.accuracy_pct >= 70) {
      setBurstId((prev) => prev + 1);
    }
  }, [session.id, session.accuracy_pct]);

  const handleCopyShare = async () => {
    const text = buildShareText(session, questions, rank);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback silencioso para ambientes sem clipboard API
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2600);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  return (
    <div className="animate-broadcast-in space-y-6">
      <ConfettiCanvas burstId={burstId} />

      {/* Result Summary Stage */}
      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-gold-300">
                    {getModeLabel(session)}
                  </span>
                  <span className="rounded-md border border-live-500/40 bg-live-500/15 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-live-300">
                    Partida concluída
                  </span>
                </div>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                  {rank.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-muted">{rank.message}</p>
              </div>
            </div>

            <div className="tabular-score shrink-0 rounded-xl border border-gold-500/40 bg-obsidian px-5 py-3 text-left sm:text-right">
              <span className="block font-display text-4xl font-extrabold leading-none text-gold-400 sm:text-5xl">
                {session.score}
              </span>
              <span className="mt-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-dim">
                pontos no minigame
              </span>
            </div>
          </div>

          {/* Recessed Telemetry Strip */}
          <div className="tabular-score mt-5 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-lg border border-line bg-obsidian">
            <div className="px-3 py-3 text-center sm:px-4">
              <span className="block font-display text-2xl font-extrabold leading-none text-live-300">
                {session.correct_count}/{session.total_questions}
              </span>
              <span className="mt-1 block font-mono text-[10px] uppercase text-ink-dim">
                Acertos
              </span>
            </div>
            <div className="px-3 py-3 text-center sm:px-4">
              <span className="block font-display text-2xl font-extrabold leading-none text-ink">
                {session.accuracy_pct}%
              </span>
              <span className="mt-1 block font-mono text-[10px] uppercase text-ink-dim">
                Precisão
              </span>
            </div>
            <div className="px-3 py-3 text-center sm:px-4">
              <span className="inline-flex items-center justify-center gap-1 font-display text-2xl font-extrabold leading-none text-gold-400">
                <Flame className="h-4 w-4 text-gold-400" aria-hidden="true" />
                <span>{session.best_streak}×</span>
              </span>
              <span className="mt-1 block font-mono text-[10px] uppercase text-ink-dim">
                Maior sequência
              </span>
            </div>
          </div>

          {/* Leaderboard Persistence Notice */}
          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-line bg-panel/55 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            {user ? (
              <p className="text-live-300">
                Resultado salvo automaticamente no placar do minigame como{' '}
                <span className="font-bold text-ink">{user.username}</span>.
              </p>
            ) : session.guest_name ? (
              <p className="text-ink-muted">
                Resultado registrado no placar como{' '}
                <span className="font-bold text-ink">{session.guest_name}</span> (convidado).
              </p>
            ) : (
              <>
                <p className="text-ink-muted">
                  Modo livre concluído. Entre na sua conta para salvar recordes no placar do
                  minigame.
                </p>
                <Link
                  to="/entrar"
                  className="inline-flex shrink-0 items-center gap-1.5 font-bold text-gold-300 transition hover:text-gold-400"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Entrar agora</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-line bg-panel/50 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={restarting}
            onClick={onPlayAgain}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
          >
            <RotateCcw className={`h-4 w-4 ${restarting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Jogar novamente</span>
          </button>

          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-line-control bg-obsidian px-4 py-2 text-xs font-bold text-ink transition hover:border-gold-500/60 hover:text-gold-300"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-live-400" aria-hidden="true" />
                <span className="text-live-300">Copiado para WhatsApp/Discord!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-gold-400" aria-hidden="true" />
                <span>Copiar resultado</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3.5 py-2 text-xs font-bold text-ink-muted transition hover:border-gold-500/45 hover:text-ink"
          >
            <Trophy className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            <span>Ver placar</span>
          </button>

          <button
            type="button"
            onClick={onChangeMode}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3.5 py-2 text-xs font-bold text-ink-muted transition hover:border-line-strong hover:text-ink"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trocar modo</span>
          </button>
        </div>
      </section>

      {/* Answer Review List (Gabarito) */}
      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-ink">
            <Gamepad2 className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Gabarito da Partida</span>
          </h3>
          <span className="tabular-score font-mono text-xs text-ink-dim">
            {session.correct_count} de {session.total_questions} acertos
          </span>
        </div>

        <div className="divide-y divide-line/80">
          {questions.map((q) => {
            const ans = q.answer;
            const pickedNominee = q.nominees.find((n) => n.id === ans?.selected_nominee_id);
            const isCorrect = Boolean(ans?.is_correct);

            return (
              <div
                key={q.question_index}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {isCorrect ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-live-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400"
                      aria-hidden="true"
                    />
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="tabular-score rounded border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                        {q.edition_year}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                        {q.is_goty && (
                          <Crown className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
                        )}
                        <span>{q.category_name}</span>
                      </span>
                    </div>

                    <div className="mt-1 text-xs text-ink-muted">
                      {isCorrect ? (
                        <span>
                          Vencedor:{' '}
                          <span className="font-semibold text-live-300">{ans?.winner_name}</span>
                        </span>
                      ) : (
                        <span>
                          Seu chute:{' '}
                          <span className="font-semibold text-crimson-300">
                            {pickedNominee?.name || '—'}
                          </span>{' '}
                          · Oficial:{' '}
                          <span className="font-semibold text-gold-300">{ans?.winner_name}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="tabular-score shrink-0 pl-7 font-mono text-xs font-bold sm:pl-0 sm:text-right">
                  {isCorrect ? (
                    <span className="text-live-300">+{ans?.score_delta || 0} pts</span>
                  ) : (
                    <span className="text-ink-dim">0 pts</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

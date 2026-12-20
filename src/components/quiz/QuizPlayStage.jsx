import React, { useEffect } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Loader2,
  LogOut,
  Trophy,
  XCircle,
} from 'lucide-react';
import NomineeImage from '../NomineeImage';

function getModeTitle(session) {
  if (session.mode === 'goty_run') return 'Maratona GOTY';
  if (session.mode === 'edition' && session.target_year) return `TGA ${session.target_year}`;
  return `Mix Aleatório (${session.total_questions})`;
}

export default function QuizPlayStage({
  session,
  question,
  questionIndex,
  submittingNomineeId,
  submitError,
  onSelectNominee,
  onNextQuestion,
  onAbandon,
}) {
  const answer = question?.answer || null;
  const isAnswered = Boolean(answer);
  const isLastQuestion = questionIndex + 1 >= session.total_questions;
  const progressPct = Math.round(
    ((questionIndex + (isAnswered ? 1 : 0)) / Math.max(1, session.total_questions)) * 100
  );

  // Atalhos de teclado: 1-6 escolhem indicado, Enter/Espaço avança após responder
  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (!isAnswered && !submittingNomineeId && question?.nominees?.length) {
        const digit = Number(event.key);
        if (Number.isInteger(digit) && digit >= 1 && digit <= question.nominees.length) {
          event.preventDefault();
          onSelectNominee(question.nominees[digit - 1].id);
        }
      } else if (isAnswered && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        onNextQuestion();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnswered, submittingNomineeId, question, onSelectNominee, onNextQuestion]);

  if (!question) return null;

  const winnerIds = answer?.winner_nominee_ids || (answer?.winner_nominee_id ? [answer.winner_nominee_id] : []);
  const questionBaseValue =
    session.mode !== 'goty_run' && question.is_goty ? 150 : 100;

  return (
    <section className="surface-stage animate-broadcast-in overflow-hidden rounded-xl">
      {/* Live Scorebug Top Bar */}
      <div className="border-b border-line bg-panel/65 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-gold-500/40 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-gold-300">
              {getModeTitle(session)}
            </span>
            <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-xs font-bold text-ink">
              {String(questionIndex + 1).padStart(2, '0')}/
              {String(session.total_questions).padStart(2, '0')}
            </span>
          </div>

          <div className="tabular-score flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="inline-flex items-center gap-1 rounded-md border border-line bg-obsidian px-2.5 py-1 text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-live-400" aria-hidden="true" />
              <span className="font-bold text-ink">{session.correct_count}</span>
              <span className="hidden sm:inline">acertos</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-bold ${
                session.current_streak >= 2
                  ? 'border-live-500/50 bg-live-500/15 text-live-300'
                  : 'border-line bg-obsidian text-ink-muted'
              }`}
            >
              <Flame
                className={`h-3.5 w-3.5 ${
                  session.current_streak >= 2 ? 'text-live-400' : 'text-ink-dim'
                }`}
                aria-hidden="true"
              />
              <span>{session.current_streak}×</span>
            </span>

            <span className="inline-flex items-baseline gap-1 rounded-md border border-gold-500/35 bg-obsidian px-2.5 py-1">
              <span className="font-display text-lg font-extrabold leading-none text-gold-400">
                {session.score}
              </span>
              <span className="text-[10px] uppercase text-ink-dim">pts</span>
            </span>

            <button
              type="button"
              onClick={onAbandon}
              title="Sair da partida atual"
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-line bg-obsidian px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition hover:border-crimson-500/50 hover:text-crimson-300"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-obsidian ring-1 ring-line"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da partida"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              progressPct === 100 ? 'bg-live-500' : 'bg-gold-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Prompt Header */}
      <div className="border-b border-line/80 bg-stage px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-score rounded-md border border-gold-500/45 bg-gold-500/15 px-2.5 py-1 font-mono text-xs font-bold text-gold-300">
              TGA {question.edition_year}
            </span>
            <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-1 font-mono text-[11px] font-semibold text-ink-muted">
              +{questionBaseValue} pts
            </span>
          </div>

          {!isAnswered && (
            <span className="hidden font-mono text-[11px] text-ink-dim sm:inline">
              Teclas 1–{question.nominees.length} para chutar
            </span>
          )}
        </div>

        <h2 className="mt-3 flex items-center gap-2 font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-ink sm:text-3xl">
          {question.is_goty && (
            <Crown className="h-6 w-6 shrink-0 text-gold-400" aria-hidden="true" />
          )}
          <span>{question.category_name}</span>
        </h2>

        <p className="mt-1 text-xs text-ink-muted">
          Quem levou o troféu nesta categoria no The Game Awards {question.edition_year}?
        </p>
      </div>

      {/* Error banner if network request failed */}
      {submitError && (
        <div
          role="alert"
          className="mx-4 mt-4 rounded-lg border border-crimson-500/40 bg-crimson-500/10 px-3.5 py-2.5 text-xs font-medium text-crimson-300 sm:mx-5"
        >
          {submitError}
        </div>
      )}

      {/* Nominee Cards Grid */}
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
        {question.nominees.map((nominee, idx) => {
          const isSelected = answer?.selected_nominee_id === nominee.id;
          const isWinner = isAnswered && winnerIds.includes(nominee.id);
          const isSubmittingThis = submittingNomineeId === nominee.id;
          const isWrongSelection = isAnswered && isSelected && !answer.is_correct;
          const isCorrectSelection = isAnswered && isSelected && answer.is_correct;
          const isDimmed = isAnswered && !isSelected && !isWinner;

          let cardClass =
            'border-line bg-obsidian/75 hover:border-gold-500/65 hover:bg-panel/80';
          if (isCorrectSelection) {
            cardClass =
              'border-live-500/80 bg-live-500/15 ring-1 ring-live-500/35';
          } else if (isWrongSelection) {
            cardClass =
              'border-crimson-500/80 bg-crimson-500/15 ring-1 ring-crimson-500/30';
          } else if (isWinner) {
            cardClass =
              'border-gold-500/80 bg-gold-500/15 ring-1 ring-gold-500/30';
          } else if (isDimmed) {
            cardClass = 'border-line/60 bg-obsidian/45 opacity-50';
          } else if (isSubmittingThis) {
            cardClass = 'border-gold-500/70 bg-panel';
          }

          return (
            <button
              key={nominee.id}
              type="button"
              disabled={isAnswered || Boolean(submittingNomineeId)}
              onClick={() => onSelectNominee(nominee.id)}
              className={`group flex w-full items-start gap-3 rounded-lg border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian disabled:cursor-default ${cardClass}`}
            >
              <NomineeImage
                src={nominee.image_url}
                alt={nominee.name}
                className="h-[62px] w-[94px] sm:h-[66px] sm:w-[100px]"
                iconClassName="h-6 w-6"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-sm font-bold leading-snug ${
                      isCorrectSelection
                        ? 'text-live-300'
                        : isWrongSelection
                          ? 'text-crimson-300'
                          : isWinner
                            ? 'text-gold-300'
                            : 'text-ink group-hover:text-gold-300'
                    }`}
                  >
                    {nominee.name}
                  </span>

                  {isSubmittingThis ? (
                    <Loader2
                      className="h-4 w-4 shrink-0 animate-spin text-gold-400"
                      aria-hidden="true"
                    />
                  ) : !isAnswered ? (
                    <span className="tabular-score hidden h-5 w-5 shrink-0 items-center justify-center rounded border border-line bg-stage font-mono text-[10px] font-bold text-ink-dim group-hover:border-gold-500/50 group-hover:text-gold-300 sm:inline-flex">
                      {idx + 1}
                    </span>
                  ) : null}
                </div>

                {nominee.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {nominee.description}
                  </p>
                )}

                {isCorrectSelection && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-live-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-obsidian">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Acertou · +{answer.score_delta} pts</span>
                  </span>
                )}

                {isWrongSelection && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-crimson-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                    <XCircle className="h-3 w-3" aria-hidden="true" />
                    <span>Seu chute</span>
                  </span>
                )}

                {isWinner && !isCorrectSelection && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-gold-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-obsidian">
                    <Award className="h-3 w-3" aria-hidden="true" />
                    <span>Vencedor oficial</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Immediate Feedback Footer after Answering */}
      {isAnswered && (
        <div
          aria-live="polite"
          className={`flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
            answer.is_correct
              ? 'border-live-500/35 bg-live-500/10'
              : 'border-crimson-500/35 bg-crimson-500/10'
          }`}
        >
          <div className="flex items-start gap-3">
            {answer.is_correct ? (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-live-500/45 bg-live-500/20 text-live-300">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </span>
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-crimson-500/45 bg-crimson-500/20 text-crimson-300">
                <XCircle className="h-4 w-4" aria-hidden="true" />
              </span>
            )}

            <div className="min-w-0">
              {answer.is_correct ? (
                <>
                  <p className="text-sm font-bold text-live-300">
                    Na mosca! +{answer.score_delta} pts
                    {answer.streak >= 2 ? ` · Sequência de ${answer.streak}×!` : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    <span className="font-semibold text-ink">{answer.winner_name}</span> levou o
                    prêmio no TGA {question.edition_year}.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-crimson-300">
                    Não foi dessa vez — sequência zerada
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    O vencedor oficial no TGA {question.edition_year} foi{' '}
                    <span className="font-bold text-gold-300">{answer.winner_name}</span>.
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onNextQuestion}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
          >
            <span>{isLastQuestion ? 'Ver resultado final' : 'Próxima pergunta'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

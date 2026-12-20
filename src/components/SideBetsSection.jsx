import React from 'react';
import { Dices, CheckCircle2, Check, XCircle } from 'lucide-react';

export default function SideBetsSection({
  sideBets = [],
  votesMap = {},
  disabled = false,
  onSelectOption,
}) {
  if (sideBets.length === 0) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhum palpite extra (Bingo do TGA) cadastrado nesta edição ainda.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-2.5 rounded-lg border border-gold-500/30 bg-gold-500/10 px-4 py-2.5 text-xs text-gold-300">
        <Dices className="h-4 w-4 shrink-0 text-gold-400" />
        <span>
          <strong className="text-ink">Bingo / Palpites Extras:</strong> acerte acontecimentos da
          cerimônia para somar pontos bônus no ranking ao vivo.
        </span>
      </div>

      {sideBets.map((sb) => {
        const chosen = votesMap[sb.id] || null;
        const isDecided = Boolean(sb.correct_option);
        const isCorrect = isDecided && chosen === sb.correct_option;
        const isWrong = isDecided && Boolean(chosen) && !isCorrect;

        return (
          <section
            key={sb.id}
            className={`surface-stage overflow-hidden rounded-xl p-4 sm:p-5 ${
              isCorrect
                ? '!border-live-500/65 bg-live-500/5'
                : isWrong
                  ? '!border-crimson-500/55 bg-crimson-500/5'
                  : ''
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gold-500/35 bg-gold-500/15 text-gold-400"
                >
                  <Dices className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink sm:text-base">{sb.question}</h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Vale{' '}
                    <strong className="tabular-score font-mono text-gold-300">+{sb.points} pts</strong>
                    {isDecided && (
                      <>
                        {' · '}Resultado:{' '}
                        <strong className="text-live-300">{sb.correct_option}</strong>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {isDecided ? (
                <span
                  className={`tabular-score inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-bold ${
                    isCorrect
                      ? 'border-live-400/75 bg-live-500/20 text-live-300'
                      : isWrong
                        ? 'border-crimson-500/65 bg-crimson-500/20 text-crimson-300'
                        : 'border-line bg-obsidian text-ink-dim'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Acertou · +{sb.points} pts</span>
                    </>
                  ) : isWrong ? (
                    <>
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Errou · 0 pts</span>
                    </>
                  ) : (
                    <span>+0 pts</span>
                  )}
                </span>
              ) : chosen ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-live-500/35 bg-live-500/15 px-2.5 py-1 text-[11px] font-bold text-live-300">
                  <Check className="h-3 w-3" />
                  <span>Respondida</span>
                </span>
              ) : null}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {sb.options.map((opt) => {
                const isSelected = chosen === opt;
                const isOfficial = sb.correct_option === opt;
                const isWrongChoice = isDecided && isSelected && !isOfficial;
                const isCorrectChoice = isDecided && isSelected && isOfficial;

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => onSelectOption(sb.id, isSelected ? null : opt)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                      isCorrectChoice
                        ? 'border-live-400 bg-live-500 text-obsidian shadow-sm'
                        : isWrongChoice
                          ? 'border-crimson-500/75 bg-crimson-500/20 text-crimson-300'
                          : isSelected
                            ? 'border-gold-400 bg-gold-500 text-obsidian shadow-sm'
                            : isOfficial
                              ? 'border-live-500/65 bg-live-500/15 text-live-300'
                              : 'border-line bg-obsidian text-ink-muted hover:border-gold-500/45 hover:text-gold-300'
                    } ${disabled ? 'cursor-not-allowed' : 'active:scale-[0.98]'}`}
                  >
                    {isOfficial && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {isWrongChoice && <XCircle className="h-3.5 w-3.5" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

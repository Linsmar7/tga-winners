import React, { useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  HelpCircle,
  Heart,
  Image as ImageIcon,
  Shuffle,
  Trophy,
  Users,
} from 'lucide-react';
import CountdownBadge from '../CountdownBadge';
import RulesModal from '../RulesModal';

export default function EditionHeader({
  edition,
  summary,
  counts,
  sideBetsCount,
  filledSideBetsCount,
  isVotingOpen,
  copiedText,
  onCopyPicks,
  onOpenShareCard,
  onChaosFill,
  sectionTab,
  onChangeSectionTab,
}) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      <section className="surface-stage mb-5 overflow-hidden rounded-xl">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                TGA <span className="text-gold-400">{edition.year}</span>
              </h1>
              <CountdownBadge edition={edition} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
              <span
                className="inline-flex items-center gap-1.5"
                title="Pontuação padrão de +5 pts (categorias com peso especial exibem o valor no título)"
              >
                <Trophy className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
                <span>Vencedor</span>
                <strong className="tabular-score font-mono text-gold-300">+5 pts*</strong>
              </span>
              <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:inline-block" />
              <span
                className="inline-flex items-center gap-1.5"
                title="Bônus de +1 pt somente quando o indicado em Quero for diferente do seu palpite de Vencedor"
              >
                <Heart className="h-3.5 w-3.5 text-crimson-400" aria-hidden="true" />
                <span>Quero (se diferente)</span>
                <strong className="tabular-score font-mono text-crimson-300">+1 pt</strong>
              </span>
              <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:inline-block" />
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-signal-400" aria-hidden="true" />
                <strong className="tabular-score font-mono text-ink">{summary.total_voters}</strong>
                <span>participantes</span>
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-ink-dim">
              *Pesos especiais aparecem no topo da categoria · o +1 pt de zebra só vale para palpites diferentes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <HelpCircle className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              <span>Regras</span>
            </button>

            {counts.anyFilled > 0 && (
              <>
                <button
                  type="button"
                  onClick={onCopyPicks}
                  title="Copiar resumo para WhatsApp / Discord"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                >
                  {copiedText ? (
                    <Check className="h-3.5 w-3.5 text-live-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-ink-muted" />
                  )}
                  <span>{copiedText ? 'Copiado!' : 'Copiar'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenShareCard}
                  title="Gerar imagem PNG dos seus palpites"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-gold-400" />
                  <span>Card PNG</span>
                </button>
              </>
            )}

            {isVotingOpen && counts.pending > 0 && (
              <button
                type="button"
                onClick={onChaosFill}
                title="Preencher aleatoriamente as categorias pendentes"
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Modo Caos</span>
              </button>
            )}
          </div>
        </div>

        {/* Integrated ballot progress telemetry */}
        {counts.total > 0 && (
          <div className="mt-4 flex items-center gap-3 border-t border-line/80 pt-3.5">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  counts.progressPct === 100 ? 'bg-live-500' : 'bg-gold-500'
                }`}
                style={{ width: `${counts.progressPct}%` }}
              />
            </div>
            <span className="tabular-score shrink-0 font-mono text-xs font-semibold text-ink-muted">
              <strong className="text-gold-300">{counts.complete}</strong>/{counts.total}{' '}
              <span className="hidden sm:inline">completas</span> ({counts.progressPct}%)
            </span>
          </div>
        )}
      </div>

      {sideBetsCount > 0 && (
        <div
          role="tablist"
          aria-label="Seções da cartela"
          className="flex flex-wrap items-center gap-1.5 border-t border-line bg-panel/45 px-4 py-2.5 sm:px-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'categories'}
            onClick={() => onChangeSectionTab('categories')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              sectionTab === 'categories'
                ? 'bg-gold-500 text-obsidian'
                : 'border border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Categorias</span>
            <span
              className={`tabular-score font-mono text-[11px] ${
                sectionTab === 'categories' ? 'text-obsidian/80' : 'text-ink-dim'
              }`}
            >
              {counts.complete}/{counts.total}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'side_bets'}
            onClick={() => onChangeSectionTab('side_bets')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              sectionTab === 'side_bets'
                ? 'bg-gold-500 text-obsidian'
                : 'border border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <Dices className="h-3.5 w-3.5" />
            <span>Bingo / Extras</span>
            <span
              className={`tabular-score font-mono text-[11px] ${
                sectionTab === 'side_bets' ? 'text-obsidian/80' : 'text-ink-dim'
              }`}
            >
              {filledSideBetsCount}/{sideBetsCount}
            </span>
          </button>
        </div>
      )}
      </section>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}

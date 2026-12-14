import React from 'react';
import { Award, Dices, Grid3X3, HelpCircle, Heart, Scale, Trophy } from 'lucide-react';
import Modal from './ui/Modal';

export default function RulesModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={HelpCircle}
      title="Como Funciona o Bolão"
      subtitle="Pontuação, bônus de zebra, desempate e selos"
      maxWidth="max-w-lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
        >
          Entendi
        </button>
      }
    >
      <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-obsidian/70">
        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Vai Ganhar · +5 pts (ou peso especial)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Seu palpite principal de quem realmente leva o prêmio. Categorias de destaque (como
              Game of the Year) podem valer mais pontos — o valor aparece no topo da categoria.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-crimson-500/35 bg-crimson-500/15 text-crimson-400">
            <Heart className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-crimson-300">
              Quero que Ganhe (Zebra) · +1 pt bônus
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Sua torcida do coração! Se esse indicado vencer, você ganha <strong className="text-ink">+1 pt bônus</strong>{' '}
              — mas <strong className="text-ink">somente quando for diferente</strong> do seu
              palpite em Vai Ganhar.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-live-500/35 bg-live-500/15 text-live-400">
            <Dices className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-live-300">
              Palpites Extras Oficiais
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Apostas criadas pelo organizador sobre a cerimônia. Quando cadastradas, cada acerto
              soma os pontos indicados no placar das premiações.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
            <Grid3X3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
              Seu Bingo 5×5 &amp; Previsões (Placar Separado)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Na aba <strong className="text-ink">Bingo</strong>, monte sua própria cartela 5×5
              (+2 pts/casa, +10 pts/linha, +25 cartela cheia) e até 20 previsões livres (+5 pts
              cada + bônus de marcos). Esse placar é{' '}
              <strong className="text-ink">100% independente</strong> das premiações!
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-signal-400/35 bg-signal-500/15 text-signal-400">
            <Scale className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-signal-400">
              Empates e Selos das Premiações
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Empates dividem a mesma colocação (<span className="font-mono text-ink">#1, #1, #3</span>),
              usando acertos em Vai Ganhar como desempate. No Ranking, passe o mouse ou toque em
              qualquer selo (GOTY, Sniper, Em Chamas, Profeta da Zebra, Do Contra, Oráculo e outros)
              para ler o significado exato.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-dim">
        <Award className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
        <span>Seus palpites travam automaticamente no horário de encerramento da edição.</span>
      </p>
    </Modal>
  );
}

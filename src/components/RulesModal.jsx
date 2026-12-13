import React from 'react';
import { Award, Dices, HelpCircle, Heart, Scale, Trophy } from 'lucide-react';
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
              Bingo / Palpites Extras
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Apostas divertidas sobre o que vai rolar na cerimônia. Cada acerto soma os pontos
              indicados direto no placar ao vivo.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-signal-400/35 bg-signal-500/15 text-signal-400">
            <Scale className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-signal-400">
              Empates e Selos Especiais
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Amigos com a mesma pontuação dividem a mesma colocação no pódio (<span className="font-mono text-ink">#1, #1, #3</span>), usando acertos em Vai Ganhar como critério de ordem. No Ranking, selos destacam quem cravou o GOTY, o Único Visionário, o Oráculo e o Mais Iludido.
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

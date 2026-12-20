import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  BarChart3,
  ChevronRight,
  Compass,
  Crown,
  Gamepad2,
  Grid3X3,
  Megaphone,
  Vote,
} from 'lucide-react';
import Modal from './ui/Modal';

const DIRECTORY_GROUPS = [
  {
    title: 'Bolão do Grupo (Edição Atual)',
    scopeTag: 'Edição ativa',
    items: [
      {
        title: 'Palpites (Vencedor & Quero)',
        description: 'Vote em quem vai vencer (+5 pts), marque sua torcida/zebra (+1 pt) e responda aos extras.',
        to: '/',
        icon: Vote,
        badge: 'Bolão',
      },
      {
        title: 'Ranking ao Vivo, Consenso & Simulador "E se...?"',
        description: 'Pódio em tempo real, comparação frente a frente, evolução de pontos e simulação de cenários.',
        to: '/ranking',
        icon: BarChart3,
        badge: 'Ao vivo',
      },
      {
        title: 'Bingo 5×5, Previsões & Meu TGA Pessoal',
        description: 'Monte sua cartela 5×5, até 20 previsões livres e seu TGA pré-revelação em um placar separado.',
        to: '/bingo',
        icon: Grid3X3,
        badge: '3 modos',
      },
    ],
  },
  {
    title: 'Catálogo Multi-Anos & História (2014–2026)',
    scopeTag: 'Vários anos',
    items: [
      {
        title: 'Anúncios & Trailers (2014–2026)',
        description: 'Catálogo completo de World Premieres, trailers e DLCs revelados em todas as cerimônias.',
        to: '/anuncios',
        icon: Megaphone,
        badge: '2014–2026',
        highlight: true,
      },
      {
        title: 'Arquivo Oficial TGA (2014–2025)',
        description: 'Todos os vencedores e indicados históricos, linha do tempo de GOTYs e Modo Sem Spoiler.',
        to: '/arquivo',
        icon: ArchiveIcon,
        badge: '2014–2025',
        highlight: true,
      },
      {
        title: 'Hall da Fama do Grupo',
        description: 'Campeões anuais e ranking histórico acumulado exclusivamente das edições do grupo.',
        to: '/historico',
        icon: Crown,
        badge: 'Grupo',
      },
      {
        title: 'Minigame — Adivinhe os Vencedores',
        description: 'Quiz anti-spoiler usando o arquivo 2014–2025 com sequência de acertos e ranking próprio.',
        to: '/quiz',
        icon: Gamepad2,
        badge: 'Quiz',
      },
    ],
  },
];

export default function FeatureFinderModal({ open, onClose, poolYearQuery = '' }) {
  const navigate = useNavigate();

  const handleGo = (path) => {
    const usePoolYear = ['/', '/ranking', '/bingo'].includes(path);
    onClose?.();
    navigate(usePoolYear ? `${path}${poolYearQuery}` : path);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Compass}
      title="Onde encontro cada coisa?"
      subtitle="Mapa rápido de todos os fluxos, jogos e catálogos multi-ano do TGA Winners"
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {DIRECTORY_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {group.title}
              </h4>
              <span className="rounded border border-line bg-obsidian px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-400">
                {group.scopeTag}
              </span>
            </div>

            <div className="divide-y divide-line overflow-hidden rounded border border-line bg-obsidian">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => handleGo(item.to)}
                    className="group flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-panel"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border ${
                          item.highlight
                            ? 'border-gold-500/45 bg-gold-500/15 text-gold-400'
                            : 'border-line bg-stage text-ink-muted group-hover:border-gold-500/45 group-hover:text-gold-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink group-hover:text-gold-300">
                            {item.title}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              item.highlight
                                ? 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                                : 'border-line bg-stage text-ink-dim'
                            }`}
                          >
                            {item.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-ink-dim transition group-hover:translate-x-0.5 group-hover:text-gold-400"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

import React from 'react';
import {
  Brain,
  CloudSun,
  Eye,
  Heart,
  HeartCrack,
  Shuffle,
  Sparkles,
  Swords,
  Target,
  Users,
  Users2,
  Zap,
} from 'lucide-react';
import NomineeImage from '../NomineeImage';

export default function RankingHighlights({ stats = {} }) {
  const showRivals =
    stats.rivals &&
    (!stats.twins ||
      stats.rivals.voter_a_id !== stats.twins.voter_a_id ||
      stats.rivals.voter_b_id !== stats.twins.voter_b_id);

  const funAwards = [
    stats.oracle && {
      key: 'oracle',
      icon: Eye,
      tone: 'text-signal-400',
      label: 'Oráculo / Mãe Dináh',
      value: stats.oracle.nickname,
      detail: `${stats.oracle.best_streak} seguidos · ${stats.oracle.accuracy_pct}% precisão`,
    },
    stats.dreamer && {
      key: 'dreamer',
      icon: CloudSun,
      tone: 'text-signal-400',
      label: 'Sonhador',
      value: stats.dreamer.nickname,
      detail: `${stats.dreamer.count}× Vai Ganhar = Quero`,
    },
    stats.pragmatic && {
      key: 'pragmatic',
      icon: Brain,
      tone: 'text-live-400',
      label: 'Pragmático',
      value: stats.pragmatic.nickname,
      detail: `${stats.pragmatic.count}× separou razão e emoção`,
    },
    stats.twins && {
      key: 'twins',
      icon: Users2,
      tone: 'text-gold-400',
      label: 'Gêmeos de Palpite',
      value: `${stats.twins.voter_a_nickname} & ${stats.twins.voter_b_nickname}`,
      detail: `${stats.twins.percentage}% iguais (${stats.twins.same_count}/${stats.twins.shared_count})`,
    },
    showRivals && {
      key: 'rivals',
      icon: Swords,
      tone: 'text-crimson-400',
      label: 'Rivais',
      value: `${stats.rivals.voter_a_nickname} × ${stats.rivals.voter_b_nickname}`,
      detail: `Só ${stats.rivals.percentage}% de concordância`,
    },
    stats.unique_visionaries &&
      stats.unique_visionaries.length > 0 && {
        key: 'visionary',
        icon: Sparkles,
        tone: 'text-gold-300',
        label: 'Único Visionário',
        value: stats.unique_visionaries[0].nickname,
        detail: `Cravou sozinho: ${stats.unique_visionaries[0].winner_name} (${stats.unique_visionaries[0].category_name})`,
      },
    stats.contrarian && {
      key: 'contrarian',
      icon: Shuffle,
      tone: 'text-crimson-400',
      label: 'Do Contra',
      value: stats.contrarian.nickname,
      detail: `${stats.contrarian.count}× contra o favorito da maioria`,
    },
    stats.mainstream && {
      key: 'mainstream',
      icon: Users,
      tone: 'text-signal-400',
      label: 'Voz da Maioria',
      value: stats.mainstream.nickname,
      detail: `${stats.mainstream.count}× junto com o consenso do grupo`,
    },
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {/* Unified Broadcast Highlights Band */}
      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Destaques da Edição
          </h2>
        </div>

        <div className="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
          <HighlightRow
            icon={Target}
            tone="text-live-400 border-live-500/35 bg-live-500/15"
            label="Barbada do Ano"
            title={stats.barbada ? stats.barbada.winner_name : 'Aguardando apuração'}
            subtitle={
              stats.barbada
                ? `${stats.barbada.category_name} · ${stats.barbada.percentage}% acertaram (${stats.barbada.hits}/${stats.barbada.total_votes})`
                : 'Maior % de acertos em Vai Ganhar'
            }
            imageUrl={stats.barbada?.winner_image_url}
          />

          <HighlightRow
            icon={Zap}
            tone="text-gold-400 border-gold-500/35 bg-gold-500/15"
            label="Zebra do Ano"
            title={stats.zebra ? stats.zebra.winner_name : 'Aguardando apuração'}
            subtitle={
              stats.zebra
                ? `${stats.zebra.category_name} · ${stats.zebra.percentage}% acertaram (${stats.zebra.hits}/${stats.zebra.total_votes})`
                : 'Menor % de acertos em Vai Ganhar'
            }
            imageUrl={stats.zebra?.winner_image_url}
          />
        </div>

        <div className="grid grid-cols-1 divide-y divide-line border-t border-line md:grid-cols-2 md:divide-x md:divide-y-0">
          <HighlightRow
            icon={Heart}
            tone="text-crimson-400 border-crimson-500/35 bg-crimson-500/15"
            label="Queridinho da Galera"
            title={stats.queridinho ? stats.queridinho.nominee_name : 'Sem votos ainda'}
            subtitle={
              stats.queridinho
                ? `${stats.queridinho.category_name} · ${stats.queridinho.votes_count} votos em Quero`
                : 'Mais votado em Quero que Ganhe'
            }
            imageUrl={stats.queridinho?.image_url}
          />

          <HighlightRow
            icon={HeartCrack}
            tone="text-crimson-400 border-crimson-500/35 bg-crimson-500/15"
            label="Mais Iludido"
            title={stats.mais_iludido ? stats.mais_iludido.nickname : 'Aguardando apuração'}
            subtitle={
              stats.mais_iludido
                ? `${stats.mais_iludido.lost_want_win_count} escolhas "Quero" derrotadas`
                : 'Mais votos em "Quero" que perderam'
            }
          />
        </div>

        {funAwards.length > 0 && (
          <div className="border-t border-line bg-line">
            <div className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-3">
              {funAwards.map((award) => {
                const Icon = award.icon;
                return (
                  <div
                    key={award.key}
                    className="flex items-start gap-2.5 bg-obsidian/90 px-4 py-3"
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${award.tone}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                        {award.label}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-bold text-ink">{award.value}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">{award.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function HighlightRow({ icon: Icon, tone, label, title, subtitle, imageUrl }) {
  return (
    <div className="flex items-center gap-3.5 p-4 sm:p-5">
      {imageUrl !== undefined ? (
        <NomineeImage
          src={imageUrl}
          alt={title}
          className="h-14 w-20 rounded-lg"
          iconClassName="h-5 w-5"
        />
      ) : (
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${tone}`}>
          <Icon className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          <Icon className={`h-3.5 w-3.5 shrink-0 ${tone.split(' ')[0]}`} />
          <span>{label}</span>
        </div>
        <p className="mt-1 truncate text-base font-bold text-ink">{title}</p>
        <p className="tabular-score mt-0.5 truncate text-xs text-ink-muted">{subtitle}</p>
      </div>
    </div>
  );
}

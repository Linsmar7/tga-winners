import React from 'react';
import { Award, Brain, CloudSun, Crown, Eye, Flame, Sparkles } from 'lucide-react';

const BADGE_STYLES = {
  goty: {
    Icon: Crown,
    className: 'border-gold-500/35 bg-gold-500/15 text-gold-300',
  },
  visionary: {
    Icon: Sparkles,
    className: 'border-gold-400/30 bg-gold-500/10 text-gold-300',
  },
  oracle: {
    Icon: Eye,
    className: 'border-signal-400/35 bg-signal-500/15 text-signal-400',
  },
  iludido: {
    Icon: Flame,
    className: 'border-crimson-500/35 bg-crimson-500/15 text-crimson-300',
  },
  dreamer: {
    Icon: CloudSun,
    className: 'border-signal-400/30 bg-signal-500/10 text-signal-400',
  },
  pragmatic: {
    Icon: Brain,
    className: 'border-live-500/35 bg-live-500/15 text-live-300',
  },
};

export default function BadgeIcon({ badge, showLabel = false }) {
  if (!badge) return null;
  const spec = BADGE_STYLES[badge.id] || {
    Icon: Award,
    className: 'border-line bg-panel text-ink-muted',
  };
  const { Icon, className } = spec;

  return (
    <span
      title={badge.label}
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className={showLabel ? '' : 'sr-only'}>{badge.label}</span>
    </span>
  );
}

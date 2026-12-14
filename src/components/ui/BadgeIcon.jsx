import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Brain,
  CheckCircle2,
  CloudSun,
  Compass,
  Crosshair,
  Crown,
  Dices,
  Eye,
  Flame,
  Ghost,
  HeartCrack,
  Shuffle,
  Sparkles,
  Star,
  Users,
  Zap,
} from 'lucide-react';

export const BADGE_STYLES = {
  goty: {
    Icon: Crown,
    className: 'border-gold-500/40 bg-gold-500/15 text-gold-300',
    accentText: 'text-gold-300',
    accentIcon: 'text-gold-400',
    fallbackDescription: 'Acertou o grande vencedor de Game of the Year no palpite "Vai Ganhar".',
  },
  visionary: {
    Icon: Sparkles,
    className: 'border-gold-400/35 bg-gold-500/10 text-gold-300',
    accentText: 'text-gold-300',
    accentIcon: 'text-gold-400',
    fallbackDescription: 'Única pessoa do grupo a acertar o vencedor de alguma categoria.',
  },
  oracle: {
    Icon: Eye,
    className: 'border-signal-400/40 bg-signal-500/15 text-signal-400',
    accentText: 'text-signal-400',
    accentIcon: 'text-signal-400',
    fallbackDescription: 'Dono da maior sequência de acertos (ou melhor precisão) em "Vai Ganhar".',
  },
  sniper: {
    Icon: Crosshair,
    className: 'border-live-500/40 bg-live-500/15 text-live-300',
    accentText: 'text-live-300',
    accentIcon: 'text-live-400',
    fallbackDescription: 'Manteve 70% ou mais de precisão em "Vai Ganhar" nas categorias apuradas.',
  },
  hot_streak: {
    Icon: Flame,
    className: 'border-gold-500/40 bg-gold-500/15 text-gold-300',
    accentText: 'text-gold-300',
    accentIcon: 'text-gold-400',
    fallbackDescription: 'Emendou 4 ou mais acertos consecutivos em "Vai Ganhar".',
  },
  clutch_upset: {
    Icon: Compass,
    className: 'border-gold-500/40 bg-gold-500/15 text-gold-300',
    accentText: 'text-gold-300',
    accentIcon: 'text-gold-400',
    fallbackDescription: 'Acertou a Zebra do Ano (categoria mais difícil da edição).',
  },
  zebra_hunter: {
    Icon: Zap,
    className: 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300',
    accentText: 'text-crimson-300',
    accentIcon: 'text-crimson-400',
    fallbackDescription: 'Acertou bônus de zebra quando a torcida "Quero" venceu contra o favorito.',
  },
  heavy_hitter: {
    Icon: Star,
    className: 'border-gold-500/40 bg-gold-500/15 text-gold-300',
    accentText: 'text-gold-300',
    accentIcon: 'text-gold-400',
    fallbackDescription: 'Gabaritou todas as categorias de peso especial (>5 pts) já apuradas.',
  },
  lucky_extra: {
    Icon: Dices,
    className: 'border-live-500/40 bg-live-500/15 text-live-300',
    accentText: 'text-live-300',
    accentIcon: 'text-live-400',
    fallbackDescription: 'Destaque nos palpites extras oficiais da cerimônia.',
  },
  completionist: {
    Icon: CheckCircle2,
    className: 'border-live-500/40 bg-live-500/15 text-live-300',
    accentText: 'text-live-300',
    accentIcon: 'text-live-400',
    fallbackDescription: 'Completou 100% da cartela de premiações (Vai Ganhar e Quero em tudo).',
  },
  contrarian: {
    Icon: Shuffle,
    className: 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300',
    accentText: 'text-crimson-300',
    accentIcon: 'text-crimson-400',
    fallbackDescription: 'Participante que mais votou contra o favorito da maioria em "Vai Ganhar".',
  },
  mainstream: {
    Icon: Users,
    className: 'border-signal-400/35 bg-signal-500/15 text-signal-400',
    accentText: 'text-signal-400',
    accentIcon: 'text-signal-400',
    fallbackDescription: 'Participante que mais acompanhou o consenso da galera em "Vai Ganhar".',
  },
  dreamer: {
    Icon: CloudSun,
    className: 'border-signal-400/35 bg-signal-500/10 text-signal-400',
    accentText: 'text-signal-400',
    accentIcon: 'text-signal-400',
    fallbackDescription: 'Quem mais escolheu o mesmo jogo em "Vai Ganhar" e "Quero que Ganhe".',
  },
  pragmatic: {
    Icon: Brain,
    className: 'border-live-500/35 bg-live-500/15 text-live-300',
    accentText: 'text-live-300',
    accentIcon: 'text-live-400',
    fallbackDescription: 'Quem mais separou razão e emoção (Vai Ganhar diferente de Quero).',
  },
  heart_breaker: {
    Icon: Ghost,
    className: 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300',
    accentText: 'text-crimson-300',
    accentIcon: 'text-crimson-400',
    fallbackDescription: '0 acertos em "Quero que Ganhe" após 3 ou mais categorias apuradas.',
  },
  iludido: {
    Icon: HeartCrack,
    className: 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300',
    accentText: 'text-crimson-300',
    accentIcon: 'text-crimson-400',
    fallbackDescription: 'Recordista da edição em escolhas "Quero que Ganhe" que perderam.',
  },
};

export default function BadgeIcon({ badge, showLabel = false, disableTooltip = false }) {
  const triggerRef = useRef(null);
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState(null);

  const spec = BADGE_STYLES[badge?.id] || {
    Icon: Award,
    className: 'border-line bg-panel text-ink-muted',
    accentText: 'text-ink',
    accentIcon: 'text-gold-400',
    fallbackDescription: badge?.label || '',
  };

  const description = badge?.description || badge?.rule || spec.fallbackDescription;

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 256;
    const margin = 12;
    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      margin + tooltipWidth / 2,
      Math.min(window.innerWidth - margin - tooltipWidth / 2, centerX)
    );
    const placeBelow = rect.top < 118;
    setCoords({
      left: clampedLeft,
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      placeBelow,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };
    const handleOutsideClick = (e) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target)) {
        setOpen(false);
        setPinned(false);
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleOutsideClick);
    };
  }, [open, updatePosition]);

  if (!badge) return null;
  const { Icon, className, accentText, accentIcon } = spec;

  if (disableTooltip) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${className}`}
      >
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span className={showLabel ? '' : 'sr-only'}>{badge.label}</span>
      </span>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${badge.label}: ${description}`}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => {
          if (!pinned) setOpen(false);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          if (!pinned) setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => {
            const next = !prev;
            setOpen(next);
            return next;
          });
        }}
        className={`inline-flex cursor-help items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold transition hover:brightness-110 ${className}`}
      >
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span className={showLabel ? '' : 'sr-only'}>{badge.label}</span>
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              transform: coords.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
              width: '256px',
            }}
            className="pointer-events-none z-[80] rounded-lg border border-line-strong bg-obsidian/95 p-3 text-left shadow-float backdrop-blur-md"
          >
            <div className="flex items-center gap-1.5">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${accentIcon}`} aria-hidden="true" />
              <span className={`font-display text-sm font-bold uppercase tracking-wide ${accentText}`}>
                {badge.label}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">{description}</p>
            {badge.rule && badge.description && badge.rule !== badge.description && (
              <p className="mt-1.5 border-t border-line/80 pt-1.5 text-[11px] leading-snug text-ink-dim">
                Como ganhar: {badge.rule}
              </p>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

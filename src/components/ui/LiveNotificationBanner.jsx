import React from 'react';
import { Award, Radio } from 'lucide-react';

export default function LiveNotificationBanner({ banner }) {
  if (!banner) return null;

  const isString = typeof banner === 'string';
  const title = isString ? banner : banner.title;
  const subtitle = isString ? null : banner.subtitle;
  const celebrate = isString ? true : Boolean(banner.celebrate);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-broadcast-in fixed left-4 right-4 top-[68px] z-50 rounded-xl border px-4 py-3 shadow-float backdrop-blur-md sm:left-auto sm:max-w-sm ${
        celebrate
          ? 'border-gold-500/60 bg-stage/95 text-ink'
          : 'border-line-strong bg-stage/95 text-ink'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
            celebrate
              ? 'border-gold-500/40 bg-gold-500/15 text-gold-400'
              : 'border-live-500/40 bg-live-500/15 text-live-400'
          }`}
        >
          {celebrate ? <Award className="h-4 w-4" /> : <Radio className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold leading-snug text-ink">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs font-medium text-ink-muted">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

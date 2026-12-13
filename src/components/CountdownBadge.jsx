import React, { useEffect, useState } from 'react';
import { Clock, Lock, CheckCircle2, Calendar } from 'lucide-react';

const URGENT_THRESHOLD_MS = 10 * 60 * 1000; // 10 minutes

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export default function CountdownBadge({ edition, compact = false }) {
  const [now, setNow] = useState(() => Date.now());

  const startMs = edition ? new Date(edition.voting_start).getTime() : 0;
  const endMs = edition ? new Date(edition.voting_end).getTime() : 0;
  const needsTick = Boolean(edition && !edition.is_finished && now < endMs);

  useEffect(() => {
    if (!needsTick) return;
    const id = setInterval(() => {
      const next = Date.now();
      setNow(next);
      if (next >= endMs) {
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [needsTick, endMs]);

  if (!edition) return null;

  if (edition.is_finished) {
    if (compact) return null;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-live-500/35 bg-live-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-live-300">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Finalizada</span>
      </span>
    );
  }

  if (now < startMs) {
    return (
      <span className="tabular-score inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-panel px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-muted">
        <Calendar className="h-3.5 w-3.5 shrink-0 text-gold-400" />
        <span>{compact ? formatDuration(startMs - now) : `Abre em ${formatDuration(startMs - now)}`}</span>
      </span>
    );
  }

  if (now < endMs) {
    const remaining = endMs - now;
    const isUrgent = remaining <= URGENT_THRESHOLD_MS;
    return (
      <span
        className={`tabular-score inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold ${
          isUrgent
            ? 'border-crimson-500/55 bg-crimson-500/15 text-crimson-300'
            : 'border-gold-500/40 bg-gold-500/15 text-gold-300'
        }`}
      >
        <Clock
          className={`h-3.5 w-3.5 shrink-0 ${isUrgent ? 'text-crimson-400' : 'text-gold-400'}`}
        />
        <span>
          {compact
            ? `${isUrgent ? 'Últimos ' : ''}${formatDuration(remaining)}`
            : isUrgent
              ? `Fecha em ${formatDuration(remaining)}!`
              : `Encerra em ${formatDuration(remaining)}`}
        </span>
      </span>
    );
  }

  if (compact) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 font-mono text-[11px] font-semibold text-ink-muted">
      <Lock className="h-3.5 w-3.5 shrink-0 text-ink-dim" />
      <span>Votação encerrada</span>
    </span>
  );
}

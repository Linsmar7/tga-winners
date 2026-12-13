import React from 'react';
import {
  Calendar,
  ExternalLink,
  Film,
  Layers,
  Monitor,
  Play,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import NomineeImage from '../NomineeImage';

export const ANNOUNCEMENT_TYPE_META = {
  world_premiere: {
    label: 'Estreia Mundial',
    shortLabel: 'Estreia',
    icon: Sparkles,
    badgeClass: 'border-gold-500/40 bg-gold-500/15 text-gold-300',
  },
  trailer: {
    label: 'Novo Trailer',
    shortLabel: 'Trailer',
    icon: Film,
    badgeClass: 'border-signal-400/40 bg-signal-500/15 text-signal-400',
  },
  update: {
    label: 'DLC / Update',
    shortLabel: 'Update',
    icon: Layers,
    badgeClass: 'border-live-500/40 bg-live-500/15 text-live-300',
  },
};

export function getTrailerHref(item, editionYear) {
  if (item.trailer_url) return item.trailer_url;
  const query = `${item.title} The Game Awards ${editionYear || ''} official trailer`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function AnnouncementTypeBadge({ type, compact = false }) {
  const meta = ANNOUNCEMENT_TYPE_META[type] || ANNOUNCEMENT_TYPE_META.world_premiere;
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function AnnouncementCard({ item, editionYear, featured = false }) {
  const trailerHref = getTrailerHref(item, editionYear);
  const isSteamSource = item.source_url?.includes('store.steampowered.com');

  return (
    <article
      className={`surface-stage group flex flex-col justify-between overflow-hidden rounded-xl transition hover:border-line-strong ${
        featured ? 'border-gold-500/35 hover:border-gold-500/60' : ''
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3.5">
          <NomineeImage
            src={item.image_url}
            alt={item.title}
            className={
              featured
                ? 'h-[66px] w-[124px] sm:h-[74px] sm:w-[144px]'
                : 'h-[56px] w-[108px] sm:h-[62px] sm:w-[122px]'
            }
            iconClassName="h-5 w-5"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <AnnouncementTypeBadge type={item.announcement_type} />
              {item.is_highlight && (
                <span
                  title="Destaque da cerimônia"
                  className="inline-flex items-center gap-1 rounded-md border border-gold-500/35 bg-obsidian px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-300"
                >
                  <Star className="h-2.5 w-2.5 fill-gold-400 text-gold-400" />
                  <span>Destaque</span>
                </span>
              )}
            </div>

            <h3
              className={`mt-1.5 font-display font-bold uppercase leading-tight tracking-wide text-ink transition group-hover:text-gold-300 ${
                featured ? 'text-xl sm:text-[22px]' : 'text-lg'
              }`}
            >
              {item.title}
            </h3>

            {item.developer && (
              <p className="mt-0.5 truncate text-xs font-medium text-ink-muted">
                {item.developer}
              </p>
            )}
          </div>
        </div>

        {item.description && (
          <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
            {item.description}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/80 bg-panel/40 px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-dim">
          {item.release_window && (
            <span className="tabular-score inline-flex items-center gap-1 font-mono font-semibold text-ink">
              <Calendar className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
              <span>{item.release_window}</span>
            </span>
          )}
          {item.platforms && (
            <span className="inline-flex min-w-0 items-center gap-1 truncate text-ink-muted">
              <Monitor className="h-3 w-3 shrink-0 text-ink-dim" aria-hidden="true" />
              <span className="truncate">{item.platforms}</span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {item.source_url && (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir ${isSteamSource ? 'página Steam' : 'página oficial'} de ${item.title}`}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-line bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span>{isSteamSource ? 'Steam' : 'Página'}</span>
            </a>
          )}
          <a
            href={trailerHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.trailer_url ? 'Assistir' : 'Buscar'} trailer de ${item.title}`}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-gold-500/35 bg-gold-500/15 px-2.5 py-1 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
          >
            {item.trailer_url ? (
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            ) : (
              <Search className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{item.trailer_url ? 'Assistir trailer' : 'Buscar trailer'}</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export function AnnouncementRow({ item, editionYear }) {
  const trailerHref = getTrailerHref(item, editionYear);
  const isSteamSource = item.source_url?.includes('store.steampowered.com');

  return (
    <div className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-panel/45 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <NomineeImage
          src={item.image_url}
          alt={item.title}
          className="h-[46px] w-[92px]"
          iconClassName="h-4 w-4"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-display text-lg font-bold uppercase leading-tight tracking-wide text-ink">
              {item.title}
            </h3>
            {item.is_highlight && (
              <Star
                aria-label="Destaque da cerimônia"
                className="h-3.5 w-3.5 shrink-0 fill-gold-400 text-gold-400"
              />
            )}
            <AnnouncementTypeBadge type={item.announcement_type} compact />
          </div>

          <p className="mt-0.5 text-xs text-ink-muted">
            {item.developer && <span className="font-semibold text-ink/90">{item.developer}</span>}
            {item.developer && item.description && <span className="mx-1.5 text-ink-dim">·</span>}
            {item.description}
          </p>

          {item.platforms && (
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-dim">
              <Monitor className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.platforms}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
        {item.release_window && (
          <span className="tabular-score inline-flex items-center gap-1 rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
            <Calendar className="h-3 w-3 text-gold-400" aria-hidden="true" />
            <span>{item.release_window}</span>
          </span>
        )}

        <div className="flex items-center gap-1.5">
          {item.source_url && (
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir ${isSteamSource ? 'página Steam' : 'página oficial'} de ${item.title}`}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-line bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span>{isSteamSource ? 'Steam' : 'Página'}</span>
            </a>
          )}
          <a
            href={trailerHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.trailer_url ? 'Assistir' : 'Buscar'} trailer de ${item.title}`}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-gold-500/35 bg-gold-500/15 px-2.5 py-1 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
          >
            {item.trailer_url ? (
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            ) : (
              <Search className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{item.trailer_url ? 'Assistir trailer' : 'Buscar trailer'}</span>
          </a>
        </div>
      </div>
    </div>
  );
}

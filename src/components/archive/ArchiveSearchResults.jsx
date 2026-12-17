import React from 'react';
import {
  ArrowUpRight,
  Award,
  Crown,
  ExternalLink,
  EyeOff,
  Loader2,
  RotateCcw,
  Search,
  Trophy,
} from 'lucide-react';
import NomineeImage from '../NomineeImage';

export default function ArchiveSearchResults({
  query,
  data,
  loading,
  error,
  spoilerFree,
  onClear,
  onSelectYear,
  onDisableSpoilerFree,
}) {
  if (loading) {
    return (
      <section
        role="status"
        aria-busy="true"
        className="surface-stage flex flex-col items-center justify-center rounded-xl py-14 text-ink-muted"
      >
        <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
        <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">
          Buscando em todas as edições do TGA...
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
      >
        {error}
      </section>
    );
  }

  const results = data?.results || [];
  const summary = data?.summary || {
    total_entries: 0,
    total_nominations: 0,
    total_wins: 0,
    years: [],
  };

  if (results.length === 0) {
    return (
      <section className="surface-stage rounded-xl p-8 text-center sm:p-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-panel text-ink-dim">
          <Search className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-ink">
          Nenhum resultado para &ldquo;{query}&rdquo;
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-ink-muted">
          Tente buscar pelo título do jogo, estúdio ou pessoa indicada (ex.: Elden Ring, Baldur&apos;s
          Gate 3, Witcher 3, FromSoftware).
        </p>
        <button
          type="button"
          onClick={onClear}
          className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Voltar para o Arquivo</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="archive-search-heading"
      className="surface-stage overflow-hidden rounded-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2
            id="archive-search-heading"
            className="font-display text-lg font-bold uppercase tracking-wide text-ink sm:text-xl"
          >
            Busca global:{' '}
            <span className="text-gold-400">&ldquo;{data?.query || query}&rdquo;</span>
          </h2>
          <p className="tabular-score mt-0.5 font-mono text-[11px] text-ink-muted">
            {summary.total_entries}{' '}
            {summary.total_entries === 1 ? 'título encontrado' : 'títulos encontrados'} ·{' '}
            {summary.total_nominations}{' '}
            {summary.total_nominations === 1 ? 'indicação' : 'indicações'}
            {!spoilerFree && (
              <>
                {' '}
                ·{' '}
                <span className="font-bold text-gold-300">
                  {summary.total_wins}{' '}
                  {summary.total_wins === 1 ? 'vitória' : 'vitórias'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {spoilerFree && (
            <button
              type="button"
              onClick={onDisableSpoilerFree}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revelar vitórias</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-line bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink-muted transition hover:border-line-strong hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpar busca</span>
          </button>
        </div>
      </div>

      <div className="divide-y divide-line/80">
        {results.map((item) => (
          <article key={item.key} className="p-4 sm:p-5">
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3.5">
                <NomineeImage
                  src={item.image_url}
                  alt={item.name}
                  className="h-[58px] w-[92px] sm:h-[64px] sm:w-[102px]"
                  iconClassName="h-5 w-5"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-display text-xl font-bold uppercase leading-tight tracking-wide text-ink">
                      {item.name}
                    </h3>

                    {!spoilerFree && item.won_goty && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-gold-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-obsidian">
                        <Crown className="h-3 w-3" aria-hidden="true" />
                        <span>GOTY {item.goty_years.join(', ')}</span>
                      </span>
                    )}

                    {item.external_url && (
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir página externa de ${item.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-dim transition hover:bg-elevated hover:text-gold-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {item.description && (
                    <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
                  )}

                  {item.match_type === 'description' && (
                    <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-wide text-ink-dim">
                      Encontrado pelo estúdio / crédito
                    </span>
                  )}
                </div>
              </div>

              <div className="tabular-score flex shrink-0 items-center gap-2 font-mono text-xs">
                {!spoilerFree && (
                  <div
                    className={`rounded-lg border px-3 py-1.5 text-center ${
                      item.total_wins > 0
                        ? 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                        : 'border-line bg-obsidian text-ink-dim'
                    }`}
                  >
                    <span className="block font-display text-xl font-extrabold leading-none">
                      {item.total_wins}
                    </span>
                    <span className="mt-0.5 block text-[10px] uppercase">
                      {item.total_wins === 1 ? 'Prêmio' : 'Prêmios'}
                    </span>
                  </div>
                )}

                <div className="rounded-lg border border-line bg-obsidian px-3 py-1.5 text-center text-ink">
                  <span className="block font-display text-xl font-extrabold leading-none">
                    {item.total_nominations}
                  </span>
                  <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">
                    {item.total_nominations === 1 ? 'Indicação' : 'Indicações'}
                  </span>
                </div>
              </div>
            </div>

            {/* Year-by-year breakdown */}
            <div className="mt-3.5 space-y-2 border-t border-line/70 pt-3">
              {item.years.map((yearEntry) => (
                <div
                  key={yearEntry.year}
                  className="flex flex-col gap-2 rounded-lg border border-line/80 bg-obsidian/70 p-2.5 sm:flex-row sm:items-start sm:gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onSelectYear(yearEntry.year)}
                    className="group inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-line-control bg-stage px-2.5 py-1 font-mono text-xs font-bold text-gold-300 transition hover:border-gold-500/70 hover:bg-panel"
                  >
                    <span>TGA {yearEntry.year}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-ink-dim transition group-hover:text-gold-400"
                      aria-hidden="true"
                    />
                  </button>

                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {yearEntry.categories.map((cat) => {
                      const showWin = !spoilerFree && cat.is_winner;
                      return (
                        <span
                          key={`${yearEntry.year}-${cat.category_id}-${cat.nominee_id}`}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            showWin
                              ? 'border-gold-500/50 bg-gold-500/15 text-gold-300'
                              : 'border-line bg-stage text-ink-muted'
                          }`}
                        >
                          {showWin &&
                            (cat.is_goty ? (
                              <Trophy className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
                            ) : (
                              <Award className="h-3 w-3 shrink-0 text-gold-400" aria-hidden="true" />
                            ))}
                          <span>{cat.category_name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {data?.truncated && (
        <div className="border-t border-line bg-panel/40 px-4 py-2.5 text-center font-mono text-[11px] text-ink-dim">
          Mostrando os {results.length} principais resultados de {summary.total_entries}. Refine a
          busca para filtrar ainda mais.
        </div>
      )}
    </section>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  Film,
  LayoutGrid,
  Layers,
  List,
  Megaphone,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SearchInput from '../components/ui/SearchInput';
import { AnnouncementsSkeleton } from '../components/Skeletons';
import {
  AnnouncementCard,
  AnnouncementRow,
} from '../components/announcements/AnnouncementCard';
import { apiFetch } from '../lib/api';

function matchesReleaseFilter(releaseWindow, filter) {
  if (filter === 'all') return true;
  const val = (releaseWindow || '').toLowerCase();
  if (filter === 'now') {
    return (
      val.includes('já disponível') ||
      val.includes('ativo') ||
      val.includes('dez. 2026') ||
      val.includes('2026')
    );
  }
  if (filter === '2027') return val.includes('2027');
  if (filter === '2028') return val.includes('2028');
  if (filter === 'tba') {
    return (
      !val ||
      val.includes('definir') ||
      val.includes('desenvolvimento') ||
      val.includes('breve') ||
      val.includes('temporada')
    );
  }
  return true;
}

export default function Announcements() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYear = searchParams.get('year');

  const [editions, setEditions] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'world_premiere' | 'trailer' | 'update'
  const [releaseFilter, setReleaseFilter] = useState('all'); // 'all' | 'now' | '2027' | '2028' | 'tba'
  const [onlyHighlights, setOnlyHighlights] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let yearToLoad = requestedYear ? Number(requestedYear) : null;
      if (!yearToLoad) {
        const activeRes = await apiFetch('/api/editions/active');
        setEditions(activeRes?.editions || []);
        if (!activeRes?.edition) {
          setData(null);
          return;
        }
        yearToLoad = activeRes.edition.year;
      }

      const res = await apiFetch(`/api/editions/${yearToLoad}/announcements`);
      if (res?.editions) setEditions(res.editions);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [requestedYear]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const edition = data?.edition || null;
  const announcements = data?.announcements || [];
  const summary = data?.summary || {
    total: 0,
    world_premiere: 0,
    trailer: 0,
    update: 0,
    highlights: 0,
  };

  const hasActiveFilters =
    typeFilter !== 'all' ||
    releaseFilter !== 'all' ||
    onlyHighlights ||
    searchQuery.trim().length > 0;

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      if (typeFilter !== 'all' && item.announcement_type !== typeFilter) return false;
      if (onlyHighlights && !item.is_highlight) return false;
      if (!matchesReleaseFilter(item.release_window, releaseFilter)) return false;

      if (q) {
        const hay = [
          item.title,
          item.developer,
          item.platforms,
          item.release_window,
          item.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [announcements, typeFilter, onlyHighlights, releaseFilter, searchQuery]);

  const showSpotlight = !hasActiveFilters && summary.highlights > 0;
  const spotlightItems = useMemo(
    () => (showSpotlight ? filteredAnnouncements.filter((i) => i.is_highlight) : []),
    [showSpotlight, filteredAnnouncements]
  );
  const catalogItems = useMemo(
    () =>
      showSpotlight
        ? filteredAnnouncements.filter((i) => !i.is_highlight)
        : filteredAnnouncements,
    [showSpotlight, filteredAnnouncements]
  );

  const resetFilters = () => {
    setTypeFilter('all');
    setReleaseFilter('all');
    setOnlyHighlights(false);
    setSearchQuery('');
  };

  const typeTabs = [
    { id: 'all', label: 'Todos', count: summary.total, icon: Megaphone },
    { id: 'world_premiere', label: 'Estreias Mundiais', count: summary.world_premiere, icon: Sparkles },
    { id: 'trailer', label: 'Novos Trailers', count: summary.trailer, icon: Film },
    { id: 'update', label: 'DLCs & Updates', count: summary.update, icon: Layers },
  ];

  return (
    <div className="min-h-screen pb-16 text-ink">
      <Navbar
        editions={editions}
        selectedYear={edition?.year}
        onSelectYear={(year) => {
          resetFilters();
          setSearchParams({ year: String(year) });
        }}
      />

      <main className="mx-auto max-w-5xl px-4 pt-6">
        {loading ? (
          <AnnouncementsSkeleton />
        ) : error ? (
          <div className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300">
            {error}
          </div>
        ) : !edition ? (
          <div className="surface-stage rounded-xl p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Megaphone className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Nenhuma edição cadastrada
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Cadastre a primeira edição do TGA no painel administrativo para listar os jogos anunciados.
            </p>
            <Link
              to="/admin"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
            >
              Ir para Admin
            </Link>
          </div>
        ) : (
          <div className="animate-broadcast-in space-y-6">
            {/* Broadcast Header Band */}
            <section className="surface-stage overflow-hidden rounded-xl">
              <div className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                      <Megaphone className="h-5 w-5" />
                    </span>
                    <div>
                      <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                        Anúncios <span className="text-gold-400">TGA {edition.year}</span>
                      </h1>
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Todos os jogos revelados, estreias mundiais, trailers e expansões exibidos na cerimônia
                      </p>
                      {data?.source?.url && (
                        <a
                          href={data.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-gold-300 transition hover:text-gold-400 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Cobertura de referência: {data.source.name}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Telemetry Counters */}
                  <div className="tabular-score grid grid-cols-4 gap-2 font-mono text-xs sm:flex sm:items-center sm:gap-2.5">
                    <div className="rounded-lg border border-line bg-obsidian px-2.5 py-2 text-center sm:min-w-[74px]">
                      <span className="block font-display text-xl font-extrabold leading-none text-ink">
                        {summary.total}
                      </span>
                      <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Jogos</span>
                    </div>
                    <div className="rounded-lg border border-line bg-obsidian px-2.5 py-2 text-center sm:min-w-[74px]">
                      <span className="block font-display text-xl font-extrabold leading-none text-gold-400">
                        {summary.world_premiere}
                      </span>
                      <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Estreias</span>
                    </div>
                    <div className="rounded-lg border border-line bg-obsidian px-2.5 py-2 text-center sm:min-w-[74px]">
                      <span className="block font-display text-xl font-extrabold leading-none text-signal-400">
                        {summary.trailer}
                      </span>
                      <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Trailers</span>
                    </div>
                    <div className="rounded-lg border border-line bg-obsidian px-2.5 py-2 text-center sm:min-w-[74px]">
                      <span className="block font-display text-xl font-extrabold leading-none text-live-400">
                        {summary.update}
                      </span>
                      <span className="mt-0.5 block text-[10px] uppercase text-ink-dim">Updates</span>
                    </div>
                  </div>
                </div>

                {/* Multi-edition pill bar when more than one TGA is registered */}
                {editions.length > 1 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line/80 pt-3.5">
                    <span className="mr-1 font-mono text-[11px] font-semibold uppercase text-ink-dim">
                      Edições:
                    </span>
                    {editions.map((ed) => {
                      const active = ed.year === edition.year;
                      return (
                        <button
                          key={ed.id}
                          type="button"
                          onClick={() => {
                            resetFilters();
                            setSearchParams({ year: String(ed.year) });
                          }}
                          className={`tabular-score inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-bold transition ${
                            active
                              ? 'border-gold-500/50 bg-gold-500/15 text-gold-300'
                              : 'border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          <span>TGA {ed.year}</span>
                          {typeof ed.announcements_count === 'number' && (
                            <span className="text-[10px] text-ink-dim">
                              ({ed.announcements_count})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Integrated Filter & Search Strip */}
              {summary.total > 0 && (
                <div className="space-y-3 border-t border-line bg-panel/45 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {typeTabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = typeFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTypeFilter(tab.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                              active
                                ? 'bg-gold-500 text-obsidian'
                                : 'border border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{tab.label}</span>
                            <span
                              className={`tabular-score font-mono text-[11px] ${
                                active ? 'text-obsidian/75' : 'text-ink-dim'
                              }`}
                            >
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {summary.highlights > 0 && (
                        <button
                          type="button"
                          aria-pressed={onlyHighlights}
                          onClick={() => setOnlyHighlights((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                            onlyHighlights
                              ? 'border-gold-500/55 bg-gold-500/18 text-gold-300'
                              : 'border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              onlyHighlights ? 'fill-gold-400 text-gold-400' : ''
                            }`}
                          />
                          <span>Destaques</span>
                        </button>
                      )}

                      <div
                        role="group"
                        aria-label="Modo de visualização"
                        className="flex items-center rounded-lg border border-line bg-obsidian p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => setViewMode('grid')}
                          aria-label="Visualização em grade"
                          aria-pressed={viewMode === 'grid'}
                          className={`rounded-md p-1.5 transition ${
                            viewMode === 'grid'
                              ? 'bg-elevated text-gold-400'
                              : 'text-ink-dim hover:text-ink'
                          }`}
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('list')}
                          aria-label="Visualização em lista"
                          aria-pressed={viewMode === 'list'}
                          className={`rounded-md p-1.5 transition ${
                            viewMode === 'list'
                              ? 'bg-elevated text-gold-400'
                              : 'text-ink-dim hover:text-ink'
                          }`}
                        >
                          <List className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <SearchInput
                      value={searchQuery}
                      onChange={setSearchQuery}
                      placeholder="Buscar jogo, estúdio, plataforma ou janela de lançamento..."
                    />

                    <select
                      aria-label="Filtrar por janela de lançamento"
                      value={releaseFilter}
                      onChange={(e) => setReleaseFilter(e.target.value)}
                      className="rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-line-strong focus:border-gold-500 sm:w-48"
                    >
                      <option value="all">Qualquer lançamento</option>
                      <option value="now">Já disponível / 2026</option>
                      <option value="2027">Previsto para 2027</option>
                      <option value="2028">Previsto para 2028+</option>
                      <option value="tba">A definir</option>
                    </select>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Limpar</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Empty edition state */}
            {summary.total === 0 ? (
              <section className="surface-stage rounded-xl p-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-panel text-gold-400">
                  <Megaphone className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-ink">
                  Nenhum anúncio cadastrado para o TGA {edition.year}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs text-ink-muted">
                  Os jogos anunciados nesta edição ainda não foram adicionados. O organizador pode cadastrá-los ou importar um JSON no painel administrativo.
                </p>
                <Link
                  to="/admin"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>Gerenciar no Admin</span>
                </Link>
              </section>
            ) : filteredAnnouncements.length === 0 ? (
              <section className="surface-stage rounded-xl p-10 text-center">
                <p className="text-sm font-semibold text-ink">
                  Nenhum jogo encontrado com os filtros atuais.
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Tente buscar por outro termo ou limpar os filtros selecionados.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Mostrar todos os {summary.total} jogos</span>
                </button>
              </section>
            ) : (
              <>
                {/* Spotlight section when unfiltered */}
                {showSpotlight && spotlightItems.length > 0 && (
                  <section aria-labelledby="spotlight-heading">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h2
                        id="spotlight-heading"
                        className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide text-ink"
                      >
                        <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                        <span>Destaques da Noite</span>
                        <span className="tabular-score font-mono text-sm text-gold-400">
                          ({spotlightItems.length})
                        </span>
                      </h2>
                      <span className="hidden text-xs text-ink-dim sm:inline">
                        As maiores revelações e trailers do palco principal
                      </span>
                    </div>

                    {viewMode === 'list' ? (
                      <div className="surface-stage divide-y divide-line/80 overflow-hidden rounded-xl">
                        {spotlightItems.map((item) => (
                          <AnnouncementRow
                            key={item.id}
                            item={item}
                            editionYear={edition.year}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {spotlightItems.map((item) => (
                          <AnnouncementCard
                            key={item.id}
                            item={item}
                            editionYear={edition.year}
                            featured
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* Main Catalog */}
                {catalogItems.length > 0 && (
                  <section aria-labelledby="catalog-heading">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h2
                        id="catalog-heading"
                        className="font-display text-xl font-bold uppercase tracking-wide text-ink"
                      >
                        {showSpotlight ? 'Demais Jogos Anunciados' : 'Resultados'}{' '}
                        <span className="tabular-score font-mono text-sm text-gold-400">
                          ({catalogItems.length})
                        </span>
                      </h2>
                      {hasActiveFilters && (
                        <span className="tabular-score font-mono text-xs text-ink-dim">
                          {filteredAnnouncements.length} de {summary.total} jogos
                        </span>
                      )}
                    </div>

                    {viewMode === 'list' ? (
                      <div className="surface-stage divide-y divide-line/80 overflow-hidden rounded-xl">
                        {catalogItems.map((item) => (
                          <AnnouncementRow
                            key={item.id}
                            item={item}
                            editionYear={edition.year}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {catalogItems.map((item) => (
                          <AnnouncementCard
                            key={item.id}
                            item={item}
                            editionYear={edition.year}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

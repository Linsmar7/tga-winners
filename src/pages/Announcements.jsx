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
  Trophy,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SearchInput from '../components/ui/SearchInput';
import { AnnouncementsSkeleton } from '../components/Skeletons';
import {
  AnnouncementCard,
  AnnouncementRow,
} from '../components/announcements/AnnouncementCard';
import { apiFetch } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

function matchesReleaseFilter(releaseWindow, filter, baseYear) {
  if (filter === 'all') return true;
  const val = (releaseWindow || '').toLowerCase();
  const y0 = String(baseYear);
  const y1 = String(baseYear + 1);
  const y2 = String(baseYear + 2);
  if (filter === 'now') {
    return val.includes('já disponível') || val.includes('ativo') || val.includes(y0);
  }
  if (filter === 'next') return val.includes(y1);
  if (filter === 'later') {
    const yearMatch = val.match(/\b(20\d{2})\b/);
    return val.includes(y2) || (yearMatch ? Number(yearMatch[1]) >= baseYear + 2 : false);
  }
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
  const baseYear = edition?.year || new Date().getFullYear();
  useDocumentTitle(edition ? `Anúncios TGA ${edition.year}` : 'Anúncios');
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
      if (!matchesReleaseFilter(item.release_window, releaseFilter, baseYear)) return false;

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
  }, [announcements, typeFilter, onlyHighlights, releaseFilter, baseYear, searchQuery]);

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
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <Navbar
        editions={editions}
        selectedYear={edition?.year}
        onSelectYear={(year) => {
          resetFilters();
          setSearchParams({ year: String(year) });
        }}
      />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {loading ? (
          <AnnouncementsSkeleton />
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
          >
            {error}
          </div>
        ) : !edition ? (
          <div className="surface-stage rounded-xl p-8 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Megaphone className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Anúncios ainda não publicados
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Assim que a cerimônia começar e o organizador cadastrar os trailers e estreias, todos
              os jogos revelados aparecem aqui.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
              >
                <span>Voltar para Palpites</span>
              </Link>
              <Link
                to="/admin"
                className="inline-flex min-h-[44px] items-center px-3 py-2 text-xs font-semibold text-ink-muted underline decoration-line-strong underline-offset-4 transition hover:text-gold-300"
              >
                É o organizador? Abrir painel
              </Link>
            </div>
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
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                          Anúncios <span className="text-gold-400">TGA {edition.year}</span>
                        </h1>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            edition.is_archive
                              ? 'border-line-strong bg-obsidian text-ink-muted'
                              : 'border-live-500/40 bg-live-500/15 text-live-300'
                          }`}
                        >
                          {edition.is_archive ? 'Arquivo Histórico' : 'Bolão'}
                        </span>
                      </div>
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

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {(edition.is_archive || edition.is_finished) && (
                      <Link
                        to={`/arquivo?year=${edition.year}`}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-gold-500/45 bg-gold-500/15 px-3.5 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
                      >
                        <Trophy className="h-4 w-4" aria-hidden="true" />
                        <span>Ver vencedores de {edition.year}</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Integrated Filter & Search Strip */}
              {summary.total > 0 && (
                <div className="space-y-3 border-t border-line bg-panel/45 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="Filtrar por tipo de anúncio"
                      className="flex flex-wrap gap-1.5"
                    >
                      {typeTabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = typeFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setTypeFilter(tab.id)}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                              active
                                ? 'bg-gold-500 text-obsidian'
                                : 'border border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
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
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                            onlyHighlights
                              ? 'border-gold-500/55 bg-gold-500/20 text-gold-300'
                              : 'border-line bg-obsidian text-ink-muted hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          <Star
                            aria-hidden="true"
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
                          className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
                            viewMode === 'grid'
                              ? 'bg-elevated text-gold-400'
                              : 'text-ink-dim hover:text-ink'
                          }`}
                        >
                          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('list')}
                          aria-label="Visualização em lista"
                          aria-pressed={viewMode === 'list'}
                          className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
                            viewMode === 'list'
                              ? 'bg-elevated text-gold-400'
                              : 'text-ink-dim hover:text-ink'
                          }`}
                        >
                          <List className="h-4 w-4" aria-hidden="true" />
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
                      className="min-h-[40px] rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/60 focus:border-gold-500 sm:w-52"
                    >
                      <option value="all">Qualquer lançamento</option>
                      <option value="now">Já disponível / {baseYear}</option>
                      <option value="next">Previsto para {baseYear + 1}</option>
                      <option value="later">Previsto para {baseYear + 2}+</option>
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

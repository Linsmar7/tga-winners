import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive as ArchiveIcon,
  Award,
  BarChart3,
  Calendar,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Loader2,
  Megaphone,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SearchInput from '../components/ui/SearchInput';
import { ArchiveSkeleton } from '../components/Skeletons';
import GotyTimeline from '../components/archive/GotyTimeline';
import ArchiveSearchResults from '../components/archive/ArchiveSearchResults';
import ArchiveCategoryCard from '../components/archive/ArchiveCategoryCard';
import { apiFetch } from '../lib/api';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const QUICK_SEARCH_EXAMPLES = [
  'Elden Ring',
  "Baldur's Gate 3",
  'The Witcher 3',
  'FromSoftware',
];

function formatCeremonyDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export default function Archive() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYearParam = searchParams.get('year');
  const requestedQueryParam = searchParams.get('q') || '';
  const requestedSpoilerParam = searchParams.get('spoiler') === '1';

  const [editions, setEditions] = useState([]);
  const [selectedYear, setSelectedYear] = useState(
    requestedYearParam ? Number(requestedYearParam) : null
  );
  const [editionDetail, setEditionDetail] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState(null);

  const [spoilerFree, setSpoilerFree] = useState(requestedSpoilerParam);
  const [revealedCategoryIds, setRevealedCategoryIds] = useState(() => new Set());
  const [quizNoticeOpen, setQuizNoticeOpen] = useState(false);

  const [globalQuery, setGlobalQuery] = useState(requestedQueryParam);
  const [searchData, setSearchData] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [onlyWinners, setOnlyWinners] = useState(false);

  const editionSectionRef = useRef(null);
  const initialYearParamRef = useRef(requestedYearParam);

  useEffect(() => {
    const parsedYear = requestedYearParam ? Number(requestedYearParam) : null;
    if (parsedYear && Number.isInteger(parsedYear)) {
      setSelectedYear(parsedYear);
    }
  }, [requestedYearParam]);

  useEffect(() => {
    setGlobalQuery(requestedQueryParam);
  }, [requestedQueryParam]);

  useEffect(() => {
    setSpoilerFree(requestedSpoilerParam);
  }, [requestedSpoilerParam]);

  const updateUrlParams = useCallback(
    ({ year, q, spoiler }) => {
      const next = new URLSearchParams(searchParams);
      if (year !== undefined) {
        if (year) next.set('year', String(year));
        else next.delete('year');
      }
      if (q !== undefined) {
        const trimmed = q.trim();
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
      }
      if (spoiler !== undefined) {
        if (spoiler) next.set('spoiler', '1');
        else next.delete('spoiler');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Carrega a lista de edições do arquivo uma única vez (para a linha do tempo e seletor)
  useEffect(() => {
    let active = true;
    setLoadingList(true);
    setError(null);

    apiFetch('/api/archive/editions')
      .then((res) => {
        if (!active) return;
        const list = res?.editions || [];
        setEditions(list);

        if (list.length === 0) {
          setSelectedYear(null);
          return;
        }

        const requested = initialYearParamRef.current ? Number(initialYearParamRef.current) : null;
        const hasRequested = requested && list.some((e) => e.year === requested);
        setSelectedYear(hasRequested ? requested : list[0].year);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Carrega categorias e vencedores da edição selecionada
  useEffect(() => {
    if (!selectedYear) {
      setEditionDetail(null);
      return;
    }

    let active = true;
    setLoadingDetail(true);
    setError(null);
    setRevealedCategoryIds(new Set());
    setCategoryFilter('');
    setQuizNoticeOpen(false);

    apiFetch(`/api/archive/editions/${selectedYear}`)
      .then((res) => {
        if (!active) return;
        setEditionDetail(res);
        if (Array.isArray(res?.editions) && res.editions.length > 0) {
          setEditions(res.editions);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear]);

  // Busca global transversal (com debounce)
  const trimmedGlobalQuery = globalQuery.trim();
  const isSearchingGlobal = trimmedGlobalQuery.length >= 2;

  useEffect(() => {
    if (!isSearchingGlobal) {
      setSearchData(null);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);

    const timer = setTimeout(() => {
      apiFetch(`/api/archive/search?q=${encodeURIComponent(trimmedGlobalQuery)}`)
        .then((res) => {
          if (!cancelled) setSearchData(res);
        })
        .catch((err) => {
          if (!cancelled) setSearchError(err.message);
        })
        .finally(() => {
          if (!cancelled) setSearchLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isSearchingGlobal, trimmedGlobalQuery]);

  const handleSelectYear = useCallback(
    (year, { clearSearch = false, scrollToEdition = false } = {}) => {
      setSelectedYear(year);
      if (clearSearch) {
        setGlobalQuery('');
        updateUrlParams({ year, q: '' });
      } else {
        updateUrlParams({ year });
      }
      if (scrollToEdition) {
        requestAnimationFrame(() => {
          editionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    [updateUrlParams]
  );

  const handleGlobalQueryChange = useCallback(
    (value) => {
      setGlobalQuery(value);
      updateUrlParams({ q: value });
    },
    [updateUrlParams]
  );

  const handleToggleSpoilerFree = useCallback(() => {
    setSpoilerFree((prev) => {
      const next = !prev;
      setRevealedCategoryIds(new Set());
      if (next) setOnlyWinners(false);
      else setQuizNoticeOpen(false);
      updateUrlParams({ spoiler: next });
      return next;
    });
  }, [updateUrlParams]);

  const handleToggleRevealCategory = useCallback((categoryId) => {
    setRevealedCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }, []);

  const edition = editionDetail?.edition || null;
  const categories = editionDetail?.categories || [];
  const summary = editionDetail?.summary || {
    total_categories: 0,
    decided_categories: 0,
    total_nominees: 0,
    announcements_count: 0,
    top_winners: [],
  };

  useDocumentTitle(
    isSearchingGlobal
      ? `Busca "${trimmedGlobalQuery}" — Arquivo TGA`
      : edition
        ? `Arquivo TGA ${edition.year}`
        : 'Arquivo TGA'
  );

  const filteredCategories = useMemo(() => {
    const q = categoryFilter.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((cat) => {
      if (cat.name.toLowerCase().includes(q)) return true;
      return cat.nominees.some(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          (n.description && n.description.toLowerCase().includes(q))
      );
    });
  }, [categories, categoryFilter]);

  const allCategoriesRevealed =
    categories.length > 0 &&
    categories.filter((c) => c.has_winner).every((c) => revealedCategoryIds.has(c.id));

  const handleToggleRevealAll = () => {
    if (allCategoriesRevealed) {
      setRevealedCategoryIds(new Set());
    } else {
      setRevealedCategoryIds(new Set(categories.filter((c) => c.has_winner).map((c) => c.id)));
    }
  };

  const ceremonyDateLabel = formatCeremonyDate(edition?.event_date);

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <Navbar
        editions={editions}
        selectedYear={selectedYear}
        onSelectYear={(year) => handleSelectYear(year, { clearSearch: true })}
      />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {/* Unified Broadcast Header Band */}
        <section className="surface-stage mb-6 overflow-hidden rounded-xl">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                  <ArchiveIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                    Arquivo <span className="text-gold-400">TGA</span>
                  </h1>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Explore todos os vencedores, indicados e o histórico de jogos de todas as
                    edições do The Game Awards
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSpoilerFree}
                  aria-pressed={spoilerFree}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                    spoilerFree
                      ? 'border-gold-500/60 bg-gold-500/20 text-gold-300'
                      : 'border-line-control bg-obsidian text-ink-muted hover:border-gold-500/50 hover:text-gold-300'
                  }`}
                >
                  {spoilerFree ? (
                    <EyeOff className="h-4 w-4 text-gold-400" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{spoilerFree ? 'Modo Sem Spoiler: Ativo' : 'Modo Sem Spoiler'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Integrated Hub Switch + Global Search */}
          <div className="space-y-3 border-t border-line bg-panel/45 px-4 py-3 sm:px-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="navigation"
                aria-label="Alternar entre Hall da Fama e Arquivo TGA"
                className="inline-flex self-start rounded-lg border border-line bg-obsidian p-0.5"
              >
                <Link
                  to="/historico"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-ink-muted transition hover:text-ink"
                >
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hall da Fama</span>
                </Link>
                <Link
                  to="/arquivo"
                  aria-current="page"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-elevated px-3 py-1 text-xs font-bold text-gold-400"
                >
                  <ArchiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Arquivo TGA</span>
                </Link>
              </div>

              <div className="w-full sm:max-w-md sm:flex-1">
                <SearchInput
                  value={globalQuery}
                  onChange={handleGlobalQueryChange}
                  ariaLabel="Buscar jogo ou estúdio em todas as edições do TGA"
                  placeholder="Buscar jogo ou estúdio em todos os anos (ex: Elden Ring)..."
                />
              </div>
            </div>

            {!isSearchingGlobal && editions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-mono uppercase text-ink-dim">Busca rápida:</span>
                {QUICK_SEARCH_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => handleGlobalQueryChange(example)}
                    className="rounded-md border border-line bg-obsidian px-2 py-0.5 font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                  >
                    {example}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {loadingList ? (
          <ArchiveSkeleton />
        ) : error && !editionDetail && !isSearchingGlobal ? (
          <div
            role="alert"
            className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
          >
            {error}
          </div>
        ) : editions.length === 0 ? (
          <section className="surface-stage rounded-xl p-8 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <ArchiveIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Nenhuma edição arquivada disponível
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Assim que os presets históricos forem carregados ou uma edição for concluída, os
              vencedores oficiais aparecerão aqui.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                to="/admin"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
              >
                <span>Abrir painel admin</span>
              </Link>
            </div>
          </section>
        ) : (
          <div className="animate-broadcast-in space-y-6">
            {/* Global Search Results */}
            {isSearchingGlobal ? (
              <ArchiveSearchResults
                query={trimmedGlobalQuery}
                data={searchData}
                loading={searchLoading}
                error={searchError}
                spoilerFree={spoilerFree}
                onClear={() => handleGlobalQueryChange('')}
                onSelectYear={(year) =>
                  handleSelectYear(year, { clearSearch: true, scrollToEdition: true })
                }
                onDisableSpoilerFree={handleToggleSpoilerFree}
              />
            ) : (
              <>
                {/* Visual GOTY Timeline */}
                <GotyTimeline
                  editions={editions}
                  selectedYear={selectedYear}
                  onSelectYear={(year) => handleSelectYear(year)}
                  spoilerFree={spoilerFree}
                />

                {/* Selected Edition Explorer */}
                <div ref={editionSectionRef} className="space-y-4">
                  {loadingDetail && !edition ? (
                    <div className="surface-stage flex flex-col items-center justify-center rounded-xl py-16 text-ink-muted">
                      <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
                      <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-dim">
                        Carregando edição TGA {selectedYear}...
                      </p>
                    </div>
                  ) : error ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-crimson-500/35 bg-crimson-500/10 p-6 text-center text-sm text-crimson-300"
                    >
                      {error}
                    </div>
                  ) : edition ? (
                    <>
                      {/* Edition Summary Stage */}
                      <section className="surface-stage overflow-hidden rounded-xl">
                        <div className="p-4 sm:p-5">
                          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink">
                                  TGA <span className="text-gold-400">{edition.year}</span>
                                </h2>
                                <span
                                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    edition.is_archive
                                      ? 'border-line-strong bg-obsidian text-ink-muted'
                                      : 'border-live-500/40 bg-live-500/15 text-live-300'
                                  }`}
                                >
                                  {edition.is_archive ? 'Arquivo Histórico' : 'Edição do Bolão'}
                                </span>
                                {loadingDetail && (
                                  <Loader2
                                    className="h-4 w-4 animate-spin text-gold-400"
                                    aria-label="Atualizando edição"
                                  />
                                )}
                              </div>

                              <div className="tabular-score mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-ink-muted">
                                {ceremonyDateLabel && (
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar
                                      className="h-3.5 w-3.5 text-ink-dim"
                                      aria-hidden="true"
                                    />
                                    <span>{ceremonyDateLabel}</span>
                                  </span>
                                )}
                                <span>
                                  {summary.decided_categories}/{summary.total_categories} categorias
                                  decididas
                                </span>
                                {editionDetail?.source?.url && (
                                  <a
                                    href={editionDetail.source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-gold-300 transition hover:text-gold-400 hover:underline"
                                  >
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    <span>Fonte oficial</span>
                                  </a>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/anuncios?year=${edition.year}`}
                                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-gold-500/45 bg-gold-500/15 px-3.5 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
                              >
                                <Megaphone className="h-4 w-4" aria-hidden="true" />
                                <span>Ver anúncios de {edition.year}</span>
                                <span className="tabular-score rounded-md bg-obsidian/70 px-1.5 py-0.5 font-mono text-[11px] text-gold-300">
                                  {summary.announcements_count}
                                </span>
                              </Link>

                              {!edition.is_archive && (
                                <Link
                                  to={`/ranking?year=${edition.year}`}
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs font-bold text-ink transition hover:border-gold-500/60 hover:text-gold-300"
                                >
                                  <BarChart3 className="h-4 w-4 text-gold-400" aria-hidden="true" />
                                  <span>Ranking do bolão</span>
                                </Link>
                              )}
                            </div>
                          </div>

                          {/* Spoiler-Free Callout & Minigame CTA */}
                          {spoilerFree && (
                            <div className="mt-4 rounded-lg border border-gold-500/40 bg-obsidian/80 p-3.5">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-start gap-2.5">
                                  <EyeOff
                                    className="mt-0.5 h-4 w-4 shrink-0 text-gold-400"
                                    aria-hidden="true"
                                  />
                                  <div className="text-xs">
                                    <p className="font-bold text-gold-300">
                                      Modo Sem Spoiler ativo para o TGA {edition.year}
                                    </p>
                                    <p className="mt-0.5 text-ink-muted">
                                      Os vencedores estão ocultos. Teste sua memória e clique em{' '}
                                      <span className="font-semibold text-ink">
                                        Revelar vencedor
                                      </span>{' '}
                                      em cada categoria — ou prepare-se para o Minigame oficial.
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={handleToggleRevealAll}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-control bg-stage px-3 py-1.5 text-xs font-bold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
                                  >
                                    {allCategoriesRevealed ? (
                                      <>
                                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Ocultar todos</span>
                                      </>
                                    ) : (
                                      <>
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Revelar todos</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setQuizNoticeOpen((prev) => !prev)}
                                    aria-expanded={quizNoticeOpen}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                                  >
                                    <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Jogar Minigame {edition.year}</span>
                                  </button>
                                </div>
                              </div>

                              {quizNoticeOpen && (
                                <p className="mt-2.5 border-t border-line pt-2.5 text-xs text-ink-muted">
                                  O modo interativo{' '}
                                  <span className="font-semibold text-gold-300">
                                    Adivinhe os Vencedores
                                  </span>{' '}
                                  com pontuação, sequência e placar próprio chega na próxima etapa
                                  (Fase A4). Enquanto isso, você já pode chutar mentalmente e usar{' '}
                                  <span className="font-semibold text-ink">Revelar vencedor</span>{' '}
                                  em cada categoria abaixo.
                                </p>
                              )}
                            </div>
                          )}

                          {/* Most Awarded Strip (hidden in Spoiler-Free mode) */}
                          {!spoilerFree && summary.top_winners?.length > 0 && (
                            <div className="mt-4 border-t border-line/80 pt-3.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-ink-dim">
                                  <Award
                                    className="h-3.5 w-3.5 text-gold-400"
                                    aria-hidden="true"
                                  />
                                  <span>Mais premiados:</span>
                                </span>
                                {summary.top_winners.map((item) => (
                                  <button
                                    key={item.name}
                                    type="button"
                                    onClick={() => handleGlobalQueryChange(item.name)}
                                    title={`Ver histórico completo de ${item.name}`}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
                                  >
                                    {item.won_goty && (
                                      <Crown
                                        className="h-3 w-3 shrink-0 text-gold-400"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="max-w-[180px] truncate">{item.name}</span>
                                    <span className="tabular-score rounded bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                                      {item.wins}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Edition Category Filter Strip */}
                        <div className="flex flex-col gap-2 border-t border-line bg-panel/45 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                          <SearchInput
                            value={categoryFilter}
                            onChange={setCategoryFilter}
                            ariaLabel={`Filtrar categorias ou indicados do TGA ${edition.year}`}
                            placeholder={`Filtrar categoria ou indicado no TGA ${edition.year}...`}
                          />

                          {!spoilerFree && (
                            <div
                              role="group"
                              aria-label="Modo de exibição dos indicados"
                              className="flex shrink-0 items-center rounded-lg border border-line bg-obsidian p-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => setOnlyWinners(false)}
                                aria-pressed={!onlyWinners}
                                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-bold transition ${
                                  !onlyWinners
                                    ? 'bg-elevated text-gold-400'
                                    : 'text-ink-muted hover:text-ink'
                                }`}
                              >
                                Todos os indicados
                              </button>
                              <button
                                type="button"
                                onClick={() => setOnlyWinners(true)}
                                aria-pressed={onlyWinners}
                                className={`inline-flex min-h-[36px] items-center gap-1 rounded-md px-3 py-1 text-xs font-bold transition ${
                                  onlyWinners
                                    ? 'bg-elevated text-gold-400'
                                    : 'text-ink-muted hover:text-ink'
                                }`}
                              >
                                <Trophy className="h-3 w-3" aria-hidden="true" />
                                <span>Só vencedores</span>
                              </button>
                            </div>
                          )}

                          {categoryFilter && (
                            <button
                              type="button"
                              onClick={() => setCategoryFilter('')}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Limpar</span>
                            </button>
                          )}
                        </div>
                      </section>

                      {/* Categories List */}
                      {filteredCategories.length === 0 ? (
                        <section className="surface-stage rounded-xl p-10 text-center">
                          <p className="text-sm font-semibold text-ink">
                            Nenhuma categoria ou indicado encontrado em TGA {edition.year}.
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            Limpe o filtro local ou use a busca global no topo para pesquisar em
                            todos os anos.
                          </p>
                          {categoryFilter && (
                            <button
                              type="button"
                              onClick={() => setCategoryFilter('')}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Mostrar todas as categorias</span>
                            </button>
                          )}
                        </section>
                      ) : (
                        <div className="space-y-4">
                          {filteredCategories.map((cat) => (
                            <ArchiveCategoryCard
                              key={cat.id}
                              category={cat}
                              spoilerFree={spoilerFree}
                              isRevealed={revealedCategoryIds.has(cat.id)}
                              onToggleReveal={handleToggleRevealCategory}
                              onSearchGame={handleGlobalQueryChange}
                              onlyWinners={onlyWinners}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

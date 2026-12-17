import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Grid3X3,
  ListChecks,
  Loader2,
  Search,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import Modal from '../ui/Modal';
import { apiFetch } from '../../lib/api';
import { BINGO_COLUMNS, cellCoordLabel } from '../../lib/bingoSuggestions';
import {
  formatPersonalTgaForClipboard,
  normalizeGameKey,
} from '../../lib/personalTga';

async function copyTextWithFallback(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback abaixo
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
}

export default function BingoUserModal({ year, userId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('bingo'); // 'bingo' | 'personal-tga'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('filled'); // 'filled' | 'hits' | 'all'
  const [copiedPersonal, setCopiedPersonal] = useState(false);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(copiedTimerRef.current);
  }, []);

  useEffect(() => {
    if (!year || !userId) return;
    let active = true;
    setLoading(true);
    setError(null);
    setSearchQuery('');
    setCategoryFilter('filled');
    setCopiedPersonal(false);

    apiFetch(`/api/editions/${year}/bingo/users/${userId}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        const hasBingoOrPreds =
          (res?.score?.filled_cells_count || 0) > 0 ||
          (res?.score?.predictions_count || 0) > 0;
        const hasPersonalTga = (res?.score?.personal_tga_picks_count || 0) > 0;
        setActiveTab(!hasBingoOrPreds && hasPersonalTga ? 'personal-tga' : 'bingo');
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [year, userId]);

  const winningCellSet = useMemo(() => {
    const set = new Set();
    for (const line of data?.score?.completed_lines || []) {
      for (const idx of line.cells) set.add(idx);
    }
    return set;
  }, [data?.score?.completed_lines]);

  const personalTgaCategories = useMemo(
    () => data?.personal_tga?.categories || [],
    [data?.personal_tga?.categories]
  );
  const personalTgaSummary = data?.personal_tga?.summary || null;

  const personalFilterCounts = useMemo(() => {
    let filled = 0;
    let hits = 0;
    for (const cat of personalTgaCategories) {
      if ((cat.picks?.length || 0) > 0) filled += 1;
      if ((cat.nominee_hits_count || 0) > 0 || cat.winner_hit) hits += 1;
    }
    return {
      filled,
      hits,
      all: personalTgaCategories.length,
    };
  }, [personalTgaCategories]);

  const filteredPersonalCategories = useMemo(() => {
    const q = normalizeGameKey(searchQuery);
    return personalTgaCategories.filter((cat) => {
      const picks = cat.picks || [];
      if (categoryFilter === 'filled' && picks.length === 0) return false;
      if (
        categoryFilter === 'hits' &&
        (cat.nominee_hits_count || 0) === 0 &&
        !cat.winner_hit
      ) {
        return false;
      }
      if (!q) return true;
      if (normalizeGameKey(cat.name).includes(q)) return true;
      return picks.some(
        (p) =>
          normalizeGameKey(p.game_name).includes(q) ||
          normalizeGameKey(p.matched_nominee_name).includes(q)
      );
    });
  }, [personalTgaCategories, categoryFilter, searchQuery]);

  const handleCopyPersonalTga = async () => {
    if (!data?.personal_tga) return;
    const text = formatPersonalTgaForClipboard({
      year,
      username: data?.user?.username,
      categories: personalTgaCategories,
      summary: personalTgaSummary,
    });
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedPersonal(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedPersonal(false), 2500);
    }
  };

  const subtitle = data?.score ? (
    <span className="tabular-score">
      <strong className="font-mono text-gold-300">{data.score.total_points} pts</strong>
      {' · '}
      Bingo {data.score.bingo_points} pts ({data.score.completed_lines_count} linha
      {data.score.completed_lines_count === 1 ? '' : 's'})
      {' · '}
      Previsões {data.score.predictions_points} pts ({data.score.predictions_hits}/
      {data.score.predictions_count})
      {(data.score.personal_tga_picks_count > 0 || data.score.personal_tga_points > 0) && (
        <>
          {' · '}
          Meu TGA {data.score.personal_tga_points || 0} pts ({data.score.personal_tga_nominee_hits || 0}{' '}
          ind.
          {(data.score.personal_tga_winner_hits || 0) > 0
            ? ` · ${data.score.personal_tga_winner_hits} venc.`
            : ''}
          )
        </>
      )}
    </span>
  ) : null;

  const totalPersonalPicks = personalTgaSummary?.total_picks_count || 0;

  return (
    <Modal
      open={Boolean(userId)}
      onClose={onClose}
      icon={activeTab === 'personal-tga' ? Crown : Grid3X3}
      title={data?.user?.username || 'Cartela do Participante'}
      subtitle={subtitle}
      maxWidth="max-w-3xl"
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
        </div>
      ) : error ? (
        <p role="alert" className="py-8 text-center text-sm text-crimson-300">
          {error}
        </p>
      ) : !data ? null : (
        <div className="space-y-5">
          {/* Modal Section Tabs */}
          <div
            role="tablist"
            aria-label="Seções do participante"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3"
          >
            <div className="inline-flex flex-wrap gap-1.5 rounded-lg border border-line bg-obsidian p-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bingo'}
                onClick={() => setActiveTab('bingo')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                  activeTab === 'bingo'
                    ? 'bg-gold-500 text-obsidian'
                    : 'text-ink-muted hover:bg-panel hover:text-ink'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bingo &amp; Previsões</span>
                <span
                  className={`tabular-score font-mono text-[11px] ${
                    activeTab === 'bingo' ? 'text-obsidian/80' : 'text-ink-dim'
                  }`}
                >
                  {(data.score?.bingo_points || 0) + (data.score?.predictions_points || 0)} pts
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'personal-tga'}
                onClick={() => setActiveTab('personal-tga')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                  activeTab === 'personal-tga'
                    ? 'bg-gold-500 text-obsidian'
                    : 'text-ink-muted hover:bg-panel hover:text-ink'
                }`}
              >
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Meu TGA</span>
                <span
                  className={`tabular-score font-mono text-[11px] ${
                    activeTab === 'personal-tga' ? 'text-obsidian/80' : 'text-ink-dim'
                  }`}
                >
                  {personalTgaSummary?.filled_categories_count || 0}/
                  {personalTgaSummary?.total_categories || 0}
                </span>
              </button>
            </div>

            {activeTab === 'personal-tga' && totalPersonalPicks > 0 && (
              <button
                type="button"
                onClick={handleCopyPersonalTga}
                title="Copiar Meu TGA para WhatsApp/Discord"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-control bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
              >
                {copiedPersonal ? (
                  <Check className="h-3.5 w-3.5 text-live-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                )}
                <span>{copiedPersonal ? 'Copiado!' : 'Copiar Meu TGA'}</span>
              </button>
            )}
          </div>

          {activeTab === 'bingo' ? (
            <div className="space-y-6">
              {/* 5x5 Bingo Card */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-gold-300">
                    <Grid3X3 className="h-4 w-4" aria-hidden="true" />
                    <span>{data.card?.title || 'Bingo 5×5'}</span>
                  </h4>
                  <span className="tabular-score font-mono text-xs text-ink-muted">
                    {data.score.marked_cells_count}/{data.score.filled_cells_count} casas marcadas ·{' '}
                    {data.score.bingo_points} pts
                  </span>
                </div>

                {data.score.filled_cells_count === 0 ? (
                  <p className="surface-inset rounded-lg p-5 text-center text-xs text-ink-muted">
                    Este participante ainda não preencheu a cartela de Bingo 5×5.
                  </p>
                ) : (
                  <div className="overflow-x-auto pb-1">
                    <div className="min-w-[460px]">
                      <div className="mb-1.5 grid grid-cols-5 gap-1.5">
                        {BINGO_COLUMNS.map((letter) => (
                          <div
                            key={letter}
                            className="flex h-7 items-center justify-center rounded-md border border-gold-500/30 bg-gold-500/10 font-display text-base font-extrabold tracking-widest text-gold-300"
                          >
                            {letter}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {(data.card?.cells || []).map((cell, idx) => {
                          const isFree = Boolean(data.card?.center_is_free) && idx === 12;
                          const isMarked = isFree || Boolean(cell.is_marked);
                          const inLine = winningCellSet.has(idx);
                          return (
                            <div
                              key={idx}
                              className={`flex min-h-[82px] flex-col justify-between rounded-lg border p-2 ${
                                inLine
                                  ? 'border-gold-400 bg-gold-500/20 text-ink'
                                  : isFree
                                    ? 'border-gold-500/40 bg-gold-500/10 text-gold-300'
                                    : isMarked
                                      ? 'border-live-500/55 bg-live-500/15 text-ink'
                                      : 'border-line bg-obsidian/70 text-ink-muted'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[9px] font-bold text-ink-dim">
                                  {cellCoordLabel(idx)}
                                </span>
                                {isFree ? (
                                  <Star className="h-3 w-3 text-gold-400" aria-hidden="true" />
                                ) : isMarked ? (
                                  <Check
                                    className={`h-3 w-3 stroke-[3] ${
                                      inLine ? 'text-gold-300' : 'text-live-300'
                                    }`}
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </div>
                              <p className="my-auto py-0.5 text-center text-[11px] font-medium leading-tight break-words">
                                {isFree ? 'ESPAÇO LIVRE' : cell.text || '—'}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Predictions List */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide text-signal-400">
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                    <span>Lista de Previsões ({data.predictions?.length || 0}/20)</span>
                  </h4>
                  <span className="tabular-score font-mono text-xs text-ink-muted">
                    {data.score.predictions_hits} acertos · {data.score.predictions_points} pts
                  </span>
                </div>

                {!data.predictions || data.predictions.length === 0 ? (
                  <p className="surface-inset rounded-lg p-5 text-center text-xs text-ink-muted">
                    Nenhuma previsão cadastrada por este participante.
                  </p>
                ) : (
                  <div className="divide-y divide-line/70 overflow-hidden rounded-lg border border-line bg-obsidian/70">
                    {data.predictions.map((pred, idx) => (
                      <div
                        key={pred.id || idx}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                          pred.is_hit ? 'bg-live-500/10' : ''
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="tabular-score font-mono text-[11px] font-bold text-ink-dim">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={pred.is_hit ? 'font-semibold text-ink' : 'text-ink-muted'}
                          >
                            {pred.text}
                          </span>
                        </div>
                        <span
                          className={`tabular-score shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                            pred.is_hit
                              ? 'border border-live-500/40 bg-live-500/15 text-live-300'
                              : 'border border-line bg-stage text-ink-dim'
                          }`}
                        >
                          {pred.is_hit ? '+5 pts' : '0 pts'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Meu TGA Pessoal Tab */
            <div className="space-y-4">
              {totalPersonalPicks === 0 ? (
                <div className="surface-inset rounded-lg px-5 py-10 text-center">
                  <Crown className="mx-auto h-6 w-6 text-ink-dim" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-ink">
                    Nenhum palpite no Meu TGA Pessoal ainda
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Este participante ainda não montou suas indicações e vencedores previstos para{' '}
                    {year}.
                  </p>
                </div>
              ) : (
                <>
                  {/* Telemetry Strip */}
                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                    <div className="bg-obsidian/90 px-3 py-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                        Categorias
                      </p>
                      <p className="tabular-score mt-0.5 font-mono text-sm font-bold text-ink">
                        <span className="text-gold-400">
                          {personalTgaSummary?.filled_categories_count || 0}
                        </span>
                        /{personalTgaSummary?.total_categories || 0}
                      </p>
                    </div>
                    <div className="bg-obsidian/90 px-3 py-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                        Indicados certos
                      </p>
                      <p className="tabular-score mt-0.5 font-mono text-sm font-bold text-live-300">
                        {personalTgaSummary?.nominee_hits_count || 0}
                        <span className="ml-1 text-[10px] font-normal text-ink-dim">
                          /{totalPersonalPicks}
                        </span>
                      </p>
                    </div>
                    <div className="bg-obsidian/90 px-3 py-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
                        Vencedores
                      </p>
                      <p className="tabular-score mt-0.5 font-mono text-sm font-bold text-gold-300">
                        {personalTgaSummary?.winner_hits_count || 0}
                        {(personalTgaSummary?.sweep_categories_count || 0) > 0 && (
                          <span className="ml-1.5 text-[10px] text-live-300">
                            · {personalTgaSummary.sweep_categories_count} gab.
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="bg-gold-500/10 px-3 py-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-gold-300">
                        Pontos Meu TGA
                      </p>
                      <p className="tabular-score mt-0.5 font-display text-xl font-extrabold leading-none text-gold-300">
                        {personalTgaSummary?.personal_tga_points || 0}{' '}
                        <span className="font-mono text-[10px] font-semibold uppercase text-gold-300/80">
                          pts
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Search & Filter Controls */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-dim"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar categoria ou jogo..."
                        aria-label="Buscar categoria ou jogo no Meu TGA"
                        className="w-full rounded-lg border border-line-control bg-obsidian py-1.5 pl-8 pr-7 text-xs text-ink placeholder:text-ink-dim focus:border-gold-500"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Limpar busca"
                          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-ink-dim hover:text-ink"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label="Filtrar categorias do Meu TGA do participante"
                      className="inline-flex shrink-0 rounded-lg border border-line bg-obsidian p-0.5"
                    >
                      {[
                        { id: 'filled', label: 'Preenchidas', count: personalFilterCounts.filled },
                        ...(personalFilterCounts.hits > 0
                          ? [{ id: 'hits', label: 'Com acertos', count: personalFilterCounts.hits }]
                          : []),
                        { id: 'all', label: 'Todas', count: personalFilterCounts.all },
                      ].map((opt) => {
                        const active = categoryFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCategoryFilter(opt.id)}
                            className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                              active
                                ? 'bg-elevated text-gold-300 ring-1 ring-gold-500/35'
                                : 'text-ink-muted hover:text-ink'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span
                              className={`tabular-score font-mono text-[10px] ${
                                active ? 'text-gold-300' : 'text-ink-dim'
                              }`}
                            >
                              {opt.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Categories List */}
                  {filteredPersonalCategories.length === 0 ? (
                    <div className="surface-inset rounded-lg p-6 text-center text-xs text-ink-muted">
                      Nenhuma categoria encontrada com os filtros atuais.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPersonalCategories.map((cat) => {
                        const picks = cat.picks || [];
                        const officialWinners = cat.official_winners || [];
                        const showOfficialWinnerHint =
                          officialWinners.length > 0 && !cat.winner_hit && picks.length > 0;

                        return (
                          <div
                            key={cat.id}
                            className={`overflow-hidden rounded-lg border bg-obsidian/70 ${
                              cat.is_goty ? 'border-gold-500/45' : 'border-line'
                            }`}
                          >
                            {/* Category Header Strip */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-3.5 py-2.5">
                              <div className="flex min-w-0 items-center gap-2">
                                <h4 className="truncate font-display text-base font-bold uppercase tracking-wide text-ink">
                                  {cat.name}
                                </h4>
                                {cat.is_goty && (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gold-500/45 bg-gold-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-gold-300">
                                    <Trophy className="h-3 w-3" aria-hidden="true" />
                                    <span>GOTY</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                {cat.is_sweep && (
                                  <span className="tabular-score inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                                    <span>Gabarito +5</span>
                                  </span>
                                )}
                                {(cat.official_nominees_count > 0 || cat.points > 0) && (
                                  <span
                                    className={`tabular-score rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                      cat.points > 0
                                        ? 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                                        : 'border-line bg-obsidian text-ink-dim'
                                    }`}
                                  >
                                    +{cat.points} pts
                                  </span>
                                )}
                                <span className="tabular-score rounded-md border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-dim">
                                  {picks.length}/{cat.max_slots}
                                </span>
                              </div>
                            </div>

                            {/* Picks Rows */}
                            {picks.length === 0 ? (
                              <p className="px-3.5 py-3 text-xs text-ink-dim">
                                Nenhum palpite registrado nesta categoria.
                              </p>
                            ) : (
                              <ul className="divide-y divide-line/60">
                                {picks.map((pick) => {
                                  const showAlias =
                                    pick.matched_nominee_name &&
                                    normalizeGameKey(pick.matched_nominee_name) !==
                                      normalizeGameKey(pick.game_name);

                                  return (
                                    <li
                                      key={pick.id || `${cat.id}-${pick.slot_position}`}
                                      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs ${
                                        pick.is_winner_hit
                                          ? 'bg-gold-500/15'
                                          : pick.is_nominee_hit
                                            ? 'bg-live-500/10'
                                            : pick.is_predicted_winner
                                              ? 'bg-gold-500/5'
                                              : ''
                                      }`}
                                    >
                                      <div className="flex min-w-0 items-center gap-2">
                                        <span className="tabular-score font-mono text-[11px] font-bold text-ink-dim">
                                          #{pick.slot_position + 1}
                                        </span>
                                        <span
                                          className={`truncate ${
                                            pick.is_winner_hit
                                              ? 'font-bold text-gold-300'
                                              : pick.is_nominee_hit || pick.is_predicted_winner
                                                ? 'font-semibold text-ink'
                                                : 'text-ink-muted'
                                          }`}
                                        >
                                          {pick.game_name}
                                        </span>
                                        {showAlias && (
                                          <span className="truncate font-mono text-[10px] text-live-300">
                                            → {pick.matched_nominee_name}
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                        {pick.is_predicted_winner && (
                                          <span
                                            className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                              pick.is_winner_hit
                                                ? 'border-gold-400 bg-gold-500 text-obsidian'
                                                : 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                                            }`}
                                          >
                                            <Crown className="h-3 w-3" aria-hidden="true" />
                                            <span>
                                              {pick.is_winner_hit
                                                ? 'Vencedor cravado'
                                                : 'Vencedor previsto'}
                                            </span>
                                          </span>
                                        )}

                                        {pick.is_nominee_hit && !pick.is_winner_hit && (
                                          <span className="inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                                            <Check className="h-3 w-3" aria-hidden="true" />
                                            <span>Indicado acertado</span>
                                          </span>
                                        )}

                                        {pick.points > 0 && (
                                          <span className="tabular-score rounded-md border border-gold-500/35 bg-obsidian px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                                            +{pick.points}
                                          </span>
                                        )}
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}

                            {showOfficialWinnerHint && (
                              <div className="flex items-center gap-1.5 border-t border-line/60 bg-panel/35 px-3.5 py-1.5 text-[11px] text-ink-muted">
                                <Trophy
                                  className="h-3 w-3 shrink-0 text-gold-400"
                                  aria-hidden="true"
                                />
                                <span>
                                  Vencedor oficial:{' '}
                                  <strong className="text-gold-300">
                                    {officialWinners.map((w) => w.name).join(' / ')}
                                  </strong>
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

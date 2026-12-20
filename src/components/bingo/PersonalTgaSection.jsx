import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Link2,
  Loader2,
  Lock,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  PERSONAL_TGA_MAX_GAME_NAME_LENGTH,
  PERSONAL_TGA_URGENT_MS,
  computePersonalTgaClientSummary,
  filterGameSuggestions,
  findOfficialNomineeMatch,
  formatDateTimePtBr,
  formatDeadlineCountdown,
  formatPersonalTgaForClipboard,
  getCategoryStatus,
  mergeGameSuggestions,
  normalizeGameKey,
} from '../../lib/personalTga';

function GameSlotInput({
  id,
  slotIndex,
  categoryName,
  value,
  isWinner,
  isDuplicate,
  allSuggestions,
  excludedKeys,
  onChange,
  onToggleWinner,
}) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const blurTimerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(blurTimerRef.current);
  }, []);

  const suggestions = useMemo(
    () =>
      open
        ? filterGameSuggestions({
            allSuggestions,
            query: value,
            excludedKeys,
            limit: 8,
          })
        : [],
    [open, allSuggestions, value, excludedKeys]
  );

  useEffect(() => {
    setHighlightedIdx(-1);
  }, [value, open]);

  const hasText = Boolean(value && value.trim());

  const handleSelectSuggestion = (name) => {
    onChange(name);
    setOpen(false);
    setHighlightedIdx(-1);
  };

  const handleKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlightedIdx >= 0 && highlightedIdx < suggestions.length) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[highlightedIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition ${
        isDuplicate
          ? 'border-crimson-500/65 bg-crimson-500/10'
          : isWinner && hasText
            ? 'border-gold-500/55 bg-gold-500/10'
            : hasText
              ? 'border-line-strong bg-panel/60 focus-within:border-gold-500/70'
              : 'border-line bg-obsidian/80 focus-within:border-gold-500/70'
      }`}
    >
      <span
        className={`tabular-score flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
          isDuplicate
            ? 'bg-crimson-500/20 text-crimson-300'
            : isWinner && hasText
              ? 'bg-gold-500 text-obsidian'
              : 'border border-line bg-obsidian text-ink-dim'
        }`}
      >
        {slotIndex + 1}
      </span>

      <div className="relative min-w-0 flex-1">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={open && suggestions.length > 0 ? listboxId : undefined}
          aria-label={`Indicado ${slotIndex + 1} de ${categoryName}`}
          maxLength={PERSONAL_TGA_MAX_GAME_NAME_LENGTH}
          autoComplete="off"
          value={value}
          onFocus={() => {
            clearTimeout(blurTimerRef.current);
            setOpen(true);
          }}
          onBlur={() => {
            blurTimerRef.current = setTimeout(() => setOpen(false), 120);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={`Indicado #${slotIndex + 1}...`}
          className="w-full bg-transparent py-1 pr-6 text-xs font-medium text-ink placeholder:text-ink-dim/75 focus:outline-none focus:shadow-none sm:text-[13px]"
        />

        {hasText && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onChange('')}
            aria-label={`Limpar indicado ${slotIndex + 1}`}
            className="absolute right-0 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-ink-dim transition hover:bg-obsidian/70 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {open && suggestions.length > 0 && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Sugestões de jogos"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-52 overflow-y-auto rounded-lg border border-line-strong bg-stage py-1 shadow-float"
          >
            <li className="px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-dim">
              Jogos já digitados
            </li>
            {suggestions.map((suggestion, idx) => {
              const active = idx === highlightedIdx;
              return (
                <li key={suggestion} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(suggestion);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-gold-500/20 text-gold-300'
                        : 'text-ink hover:bg-elevated hover:text-gold-300'
                    }`}
                  >
                    <span className="truncate">{suggestion}</span>
                    <Sparkles className="h-3 w-3 shrink-0 text-gold-400/70" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        disabled={!hasText}
        onClick={onToggleWinner}
        aria-pressed={Boolean(isWinner && hasText)}
        title={
          !hasText
            ? 'Digite um jogo para marcar quem você acha que ganha'
            : isWinner
              ? 'Remover marcação de vencedor previsto'
              : 'Marcar como vencedor previsto desta categoria'
        }
        className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold transition ${
          isWinner && hasText
            ? 'border-gold-400 bg-gold-500 text-obsidian hover:bg-gold-400'
            : hasText
              ? 'border-line-control bg-obsidian text-ink-muted hover:border-gold-500/60 hover:text-gold-300'
              : 'cursor-not-allowed border-line/60 bg-obsidian/50 text-ink-dim/45'
        }`}
      >
        <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{isWinner && hasText ? 'Vencedor' : 'Ganha'}</span>
      </button>
    </div>
  );
}

export default function PersonalTgaSection({
  edition,
  username,
  categories = [],
  slotsByCategory = {},
  gameSuggestions = [],
  canEdit,
  canMarkHits = false,
  deadlineAt,
  deadlineSource,
  lockReason,
  serverSummary = null,
  matchingPickId = null,
  isDirty,
  saving,
  autoSaveEnabled,
  autoSaveStatus,
  onToggleAutoSave,
  onChangeSlotGame,
  onToggleSlotWinner,
  onMatchPick,
  onSave,
  onDeadlineReached,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'complete'
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedPersonal, setCopiedPersonal] = useState(false);
  const deadlineNotifiedRef = useRef(false);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(copiedTimerRef.current);
  }, []);

  const deadlineMs = deadlineAt ? new Date(deadlineAt).getTime() : Number.NaN;
  const hasValidDeadline = Number.isFinite(deadlineMs);
  const remainingMs = hasValidDeadline ? deadlineMs - nowMs : Number.NaN;
  const isCountdownActive = Boolean(
    canEdit && hasValidDeadline && remainingMs > 0 && !edition?.is_finished
  );
  const isEffectivelyEditable = Boolean(
    canEdit && !edition?.is_finished && (!hasValidDeadline || remainingMs > 0)
  );
  const isUrgent = isCountdownActive && remainingMs <= PERSONAL_TGA_URGENT_MS;

  useEffect(() => {
    deadlineNotifiedRef.current = false;
    setNowMs(Date.now());
  }, [deadlineAt, edition?.year]);

  useEffect(() => {
    if (!isCountdownActive) return undefined;
    const id = setInterval(() => {
      const next = Date.now();
      setNowMs(next);
      if (next >= deadlineMs) {
        clearInterval(id);
        if (!deadlineNotifiedRef.current) {
          deadlineNotifiedRef.current = true;
          onDeadlineReached?.();
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isCountdownActive, deadlineMs, onDeadlineReached]);

  const summary = useMemo(
    () => computePersonalTgaClientSummary(categories, slotsByCategory),
    [categories, slotsByCategory]
  );

  const allSuggestions = useMemo(
    () => mergeGameSuggestions(gameSuggestions, slotsByCategory),
    [gameSuggestions, slotsByCategory]
  );

  const categoryEntries = useMemo(() => {
    return categories.map((cat, index) => {
      const slots = slotsByCategory[cat.id] || [];
      const status = getCategoryStatus(cat, slots);
      return { cat, index, slots, status };
    });
  }, [categories, slotsByCategory]);

  const filterCounts = useMemo(() => {
    let complete = 0;
    let pending = 0;
    for (const entry of categoryEntries) {
      if (entry.status.isComplete) complete += 1;
      else pending += 1;
    }
    return { all: categoryEntries.length, pending, complete };
  }, [categoryEntries]);

  const filteredEntries = useMemo(() => {
    const q = normalizeGameKey(searchQuery);
    return categoryEntries.filter(({ cat, slots, status }) => {
      if (filterMode === 'pending' && status.isComplete) return false;
      if (filterMode === 'complete' && !status.isComplete) return false;
      if (!q) return true;
      if (normalizeGameKey(cat.name).includes(q)) return true;
      return slots.some((s) => normalizeGameKey(s.game_name).includes(q));
    });
  }, [categoryEntries, filterMode, searchQuery]);

  const categoryBreakdownById = useMemo(() => {
    const map = new Map();
    for (const item of serverSummary?.category_breakdown || []) {
      map.set(item.category_id, item);
    }
    return map;
  }, [serverSummary?.category_breakdown]);

  // Locked-mode preview stats against official nominees (if already published)
  const lockedConferenceStats = useMemo(() => {
    if (isEffectivelyEditable) return null;
    let categoriesWithOfficial = 0;
    let matchedNominees = 0;
    let matchedWinners = 0;

    for (const { cat, slots } of categoryEntries) {
      const officialNominees = cat.nominees || [];
      if (officialNominees.length > 0) categoriesWithOfficial += 1;
      for (const slot of slots) {
        if (!slot.game_name?.trim()) continue;
        const match = findOfficialNomineeMatch(slot, officialNominees);
        if (match || slot.is_nominee_hit) {
          matchedNominees += 1;
          if ((slot.is_predicted_winner && match?.is_winner) || slot.is_winner_hit) {
            matchedWinners += 1;
          }
        }
      }
    }

    return {
      categoriesWithOfficial,
      matchedNominees:
        serverSummary?.nominee_hits_count !== undefined
          ? serverSummary.nominee_hits_count
          : matchedNominees,
      matchedWinners:
        serverSummary?.winner_hits_count !== undefined
          ? serverSummary.winner_hits_count
          : matchedWinners,
      sweeps: serverSummary?.sweep_categories_count || 0,
      points: serverSummary?.personal_tga_points || 0,
    };
  }, [isEffectivelyEditable, categoryEntries, serverSummary]);

  const formattedDeadline = formatDateTimePtBr(deadlineAt);
  const hasDuplicates = summary.categoriesWithDuplicates > 0;
  const deadlineSourceLabel =
    deadlineSource === 'nominees_reveal_at'
      ? 'revelação dos indicados'
      : 'abertura da votação oficial';

  const handleCopyPersonalTga = async () => {
    const text = formatPersonalTgaForClipboard({
      year: edition?.year,
      username,
      categories,
      slotsByCategory,
      summary: serverSummary,
    });
    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        // Fallback abaixo
      }
    }
    if (!ok) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        ok = document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    if (ok) {
      setCopiedPersonal(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedPersonal(false), 2500);
    }
  };

  return (
    <div className={isEffectivelyEditable ? 'space-y-4 pb-20 sm:pb-16' : 'space-y-4'}>
      {/* Dedicated Banner & Countdown */}
      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="border-b border-line bg-panel/55 px-4 py-3.5 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                  Meu TGA Pessoal{' '}
                  <span className="text-gold-400">{edition?.year}</span>
                </h2>

                {isEffectivelyEditable ? (
                  isCountdownActive ? (
                    <span
                      className={`tabular-score inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        isUrgent
                          ? 'border-crimson-500/55 bg-crimson-500/15 text-crimson-300'
                          : 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                      }`}
                    >
                      <Clock
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isUrgent ? 'text-crimson-400' : 'text-gold-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {isUrgent
                          ? `Fecha em ${formatDeadlineCountdown(remainingMs)}!`
                          : `Fecha em ${formatDeadlineCountdown(remainingMs)}`}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-live-500/40 bg-live-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-live-300">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Aberto para edição</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-obsidian px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink-muted">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                    <span>
                      {lockReason === 'finished' || edition?.is_finished
                        ? 'Edição finalizada'
                        : 'Prazo encerrado'}
                    </span>
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {isEffectivelyEditable ? (
                  <>
                    Monte sua lista de indicados (5 por categoria, 6 em Game of the Year) e marque
                    quem você acha que ganha antes da {deadlineSourceLabel}
                    {formattedDeadline ? (
                      <>
                        {' '}
                        em <strong className="font-mono text-ink">{formattedDeadline}</strong>
                      </>
                    ) : null}
                    .
                  </>
                ) : (
                  <>
                    As apostas do Meu TGA Pessoal foram travadas
                    {formattedDeadline ? (
                      <>
                        {' '}
                        em <strong className="font-mono text-ink">{formattedDeadline}</strong>
                      </>
                    ) : null}
                    . Confira seus palpites lado a lado com os indicados e vencedores oficiais.
                  </>
                )}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {summary.totalPicks > 0 && (
                <button
                  type="button"
                  onClick={handleCopyPersonalTga}
                  title="Copiar Meu TGA formatado para WhatsApp ou Discord"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line-control bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
                >
                  {copiedPersonal ? (
                    <Check className="h-3.5 w-3.5 text-live-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  )}
                  <span>{copiedPersonal ? 'Copiado!' : 'Copiar Meu TGA'}</span>
                </button>
              )}

              {isEffectivelyEditable && (
                <>
                  {hasDuplicates ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-crimson-500/45 bg-crimson-500/15 px-2.5 py-1 text-[11px] font-bold text-crimson-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Corrija duplicados</span>
                    </span>
                  ) : isDirty ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-[11px] font-semibold text-gold-300">
                      <span>
                        {autoSaveStatus === 'saving' ? 'Salvando...' : 'Alterações pendentes'}
                      </span>
                    </span>
                  ) : null}

                  <button
                    type="button"
                    disabled={saving || hasDuplicates}
                    onClick={onSave}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                      isDirty && !hasDuplicates
                        ? 'bg-gold-500 text-obsidian hover:bg-gold-400'
                        : 'border border-gold-500/40 bg-gold-500/15 text-gold-300 hover:bg-gold-500/25'
                    } disabled:cursor-not-allowed disabled:opacity-55`}
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {saving ? 'Salvando...' : isDirty ? 'Salvar Meu TGA' : 'Meu TGA Salvo'}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Explicit Separation Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-obsidian/70 px-4 py-2.5 text-xs sm:px-5">
          <p className="flex items-start gap-2 text-ink-muted sm:items-center">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-signal-400 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              Este modo soma pontos{' '}
              <strong className="text-ink">exclusivamente no placar de Bingo &amp; Previsões</strong>{' '}
              e <strong className="text-gold-300">não vale para o ranking oficial</strong> dos
              prêmios.
            </span>
          </p>

          {!isEffectivelyEditable && lockedConferenceStats && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              {lockedConferenceStats.categoriesWithOfficial > 0 ? (
                <>
                  <span className="tabular-score rounded-md border border-gold-500/45 bg-gold-500/15 px-2 py-0.5 font-bold text-gold-300">
                    {lockedConferenceStats.points} pts no Meu TGA
                  </span>
                  <span className="tabular-score rounded-md border border-live-500/40 bg-live-500/15 px-2 py-0.5 font-bold text-live-300">
                    {lockedConferenceStats.matchedNominees} indicado
                    {lockedConferenceStats.matchedNominees === 1 ? '' : 's'}
                  </span>
                  {lockedConferenceStats.matchedWinners > 0 && (
                    <span className="tabular-score rounded-md border border-gold-500/45 bg-gold-500/15 px-2 py-0.5 font-bold text-gold-300">
                      {lockedConferenceStats.matchedWinners} vencedor
                      {lockedConferenceStats.matchedWinners === 1 ? '' : 'es'}
                    </span>
                  )}
                  {lockedConferenceStats.sweeps > 0 && (
                    <span className="tabular-score rounded-md border border-live-500/45 bg-live-500/15 px-2 py-0.5 font-bold text-live-300">
                      {lockedConferenceStats.sweeps} gabarito
                      {lockedConferenceStats.sweeps === 1 ? '' : 's'}
                    </span>
                  )}
                </>
              ) : (
                <span className="rounded-md border border-line bg-stage px-2 py-0.5 text-ink-dim">
                  Aguardando indicados oficiais
                </span>
              )}
            </div>
          )}
        </div>

        {/* Progress Bar + Search & Filter Controls */}
        <div className="space-y-3 p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="tabular-score font-mono font-bold text-ink">
                <strong className="text-gold-400">{summary.filledCategories}</strong>/
                {summary.totalCategories}{' '}
                <span className="font-sans font-semibold text-ink-muted">
                  categorias preenchidas
                </span>
              </span>

              <div className="tabular-score flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
                <span>
                  <strong className="text-live-300">{summary.completeCategories}</strong> completas
                </span>
                <span>
                  <strong className="text-gold-300">{summary.categoriesWithWinner}</strong> com
                  vencedor
                </span>
                <span>
                  <strong className="text-ink">{summary.totalPicks}</strong> palpite
                  {summary.totalPicks === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-line bg-obsidian">
              <div
                className={`h-full transition-all duration-300 ${
                  summary.progressPct === 100 ? 'bg-live-500' : 'bg-gold-500'
                }`}
                style={{ width: `${summary.progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-dim"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar categoria ou jogo já digitado..."
                aria-label="Buscar categoria ou jogo"
                className="w-full rounded-lg border border-line-control bg-obsidian py-2 pl-9 pr-8 text-xs text-ink placeholder:text-ink-dim focus:border-gold-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-ink-dim hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filtrar categorias do Meu TGA"
              className="inline-flex shrink-0 rounded-lg border border-line bg-obsidian p-0.5"
            >
              {[
                { id: 'all', label: 'Todas', count: filterCounts.all },
                { id: 'pending', label: 'Pendentes', count: filterCounts.pending },
                { id: 'complete', label: 'Completas', count: filterCounts.complete },
              ].map((opt) => {
                const active = filterMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilterMode(opt.id)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'bg-elevated text-gold-300 ring-1 ring-gold-500/35'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`tabular-score font-mono text-[11px] ${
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
        </div>
      </section>

      {/* Categories List */}
      {categories.length === 0 ? (
        <div className="surface-stage rounded-xl p-10 text-center">
          <Trophy className="mx-auto h-7 w-7 text-ink-dim" aria-hidden="true" />
          <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-wide text-ink">
            Nenhuma categoria cadastrada ainda
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            Assim que o administrador cadastrar as categorias desta edição, você poderá montar seu
            TGA pessoal aqui.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="surface-stage rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-ink">
            Nenhuma categoria encontrada com os filtros atuais.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterMode('all');
            }}
            className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3.5 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500/25"
          >
            Ver todas as categorias
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredEntries.map(({ cat, index, slots, status }) => {
            const officialNominees = cat.nominees || [];
            const predictedByOfficialId = new Map();
            const filledPicks = slots.filter((s) => String(s.game_name || '').trim());
            const catBreakdown = categoryBreakdownById.get(cat.id) || null;

            if (!isEffectivelyEditable && officialNominees.length > 0) {
              for (const pick of filledPicks) {
                const match = findOfficialNomineeMatch(pick, officialNominees);
                if (match && !predictedByOfficialId.has(match.id)) {
                  predictedByOfficialId.set(match.id, pick);
                }
              }
            }

            return (
              <article
                key={cat.id}
                className={`surface-stage rounded-xl ${
                  cat.is_goty ? 'border-gold-500/45' : ''
                }`}
              >
                {/* Category Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                        cat.is_goty
                          ? 'border-gold-500/50 bg-gold-500/15 text-gold-400'
                          : 'border-line bg-obsidian text-gold-400/80'
                      }`}
                    >
                      {cat.is_goty ? (
                        <Crown className="h-3.5 w-3.5" />
                      ) : (
                        <Trophy className="h-3.5 w-3.5" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold uppercase leading-tight tracking-wide text-ink">
                          {cat.name}
                        </h3>
                        {cat.is_goty && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/45 bg-gold-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-gold-300">
                            <Trophy className="h-3 w-3" aria-hidden="true" />
                            <span>GOTY · {status.maxSlots} vagas</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!isEffectivelyEditable && catBreakdown && officialNominees.length > 0 && (
                      <>
                        {catBreakdown.is_sweep && (
                          <span className="tabular-score inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-live-300">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            <span>Gabarito +5</span>
                          </span>
                        )}
                        <span
                          className={`tabular-score rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                            catBreakdown.points > 0
                              ? 'border-gold-500/45 bg-gold-500/15 text-gold-300'
                              : 'border-line bg-obsidian text-ink-dim'
                          }`}
                        >
                          +{catBreakdown.points} pts
                        </span>
                      </>
                    )}
                    {status.hasDuplicates ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-crimson-500/45 bg-crimson-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-crimson-300">
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        <span>Jogo repetido</span>
                      </span>
                    ) : status.isComplete ? (
                      <span className="tabular-score inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-live-300">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>
                          Completa ({status.filledCount}/{status.maxSlots})
                        </span>
                      </span>
                    ) : status.isSlotsFull && !status.hasWinner && isEffectivelyEditable ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/40 bg-gold-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-gold-300">
                        <Crown className="h-3 w-3" aria-hidden="true" />
                        <span>Escolha o vencedor</span>
                      </span>
                    ) : (
                      <span className="tabular-score rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted">
                        {status.filledCount}/{status.maxSlots}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body: Editable Slots OR Locked Side-by-Side Comparison */}
                {isEffectivelyEditable ? (
                  <div className="p-3 sm:p-4">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {slots.map((slot, slotIdx) => {
                        const slotKey = normalizeGameKey(slot.game_name);
                        const isDuplicate = Boolean(slotKey && status.duplicateKeys.has(slotKey));

                        // Exclude games already placed in OTHER slots of this same category
                        const excludedKeys = new Set();
                        slots.forEach((other, otherIdx) => {
                          if (otherIdx === slotIdx) return;
                          const k = normalizeGameKey(other.game_name);
                          if (k) excludedKeys.add(k);
                        });

                        return (
                          <GameSlotInput
                            key={`${cat.id}-${slot.slot_position}`}
                            id={`personal-tga-${cat.id}-${slot.slot_position}`}
                            slotIndex={slotIdx}
                            categoryName={cat.name}
                            value={slot.game_name}
                            isWinner={slot.is_predicted_winner}
                            isDuplicate={isDuplicate}
                            allSuggestions={allSuggestions}
                            excludedKeys={excludedKeys}
                            onChange={(nextVal) =>
                              onChangeSlotGame(cat.id, slot.slot_position, nextVal)
                            }
                            onToggleWinner={() =>
                              onToggleSlotWinner(cat.id, slot.slot_position)
                            }
                          />
                        );
                      })}
                    </div>

                    {status.hasDuplicates && (
                      <p
                        role="alert"
                        className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-crimson-300"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Você repetiu o mesmo jogo nesta categoria. Remova ou troque a duplicata
                          para salvar.
                        </span>
                      </p>
                    )}

                    {!status.hasDuplicates && status.filledCount > 0 && !status.hasWinner && (
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-ink-dim">
                        <Crown className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden="true" />
                        <span>
                          Clique no botão <strong className="text-ink-muted">Ganha</strong> ao lado
                          de um indicado para marcar quem você acha que leva o prêmio.
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
                    {/* Left Column: User's Picks */}
                    <div className="p-3.5 sm:p-4">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim">
                          Seus Palpites ({filledPicks.length}/{status.maxSlots})
                        </span>
                        {canMarkHits && officialNominees.length > 0 && filledPicks.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-ink-dim">
                            <Link2 className="h-3 w-3 text-gold-400" aria-hidden="true" />
                            <span>Ajuste apelidos manualmente se precisar</span>
                          </span>
                        )}
                      </div>

                      {filledPicks.length === 0 ? (
                        <div className="rounded-lg border border-line/70 bg-obsidian/60 px-3 py-4 text-center text-xs text-ink-dim">
                          Nenhum palpite registrado nesta categoria.
                        </div>
                      ) : (
                        <ul className="space-y-1.5">
                          {filledPicks.map((pick) => {
                            const match = findOfficialNomineeMatch(pick, officialNominees);
                            const isNomineeHit = Boolean(pick.is_nominee_hit || match);
                            const isWinnerHit = Boolean(
                              pick.is_winner_hit ||
                                (pick.is_predicted_winner && match?.is_winner)
                            );
                            const isMatchingThis = matchingPickId === pick.id;
                            const showAliasHint =
                              match &&
                              normalizeGameKey(match.name) !== normalizeGameKey(pick.game_name);
                            const winnerBonus = cat.is_goty ? 10 : 5;
                            const pickPoints =
                              (isNomineeHit ? 2 : 0) + (isWinnerHit ? winnerBonus : 0);

                            // Indicados oficiais já vinculados a OUTRO palpite nesta categoria
                            const takenByOtherPickIds = new Set();
                            for (const [nomId, linkedPick] of predictedByOfficialId.entries()) {
                              if (linkedPick.slot_position !== pick.slot_position) {
                                takenByOtherPickIds.add(nomId);
                              }
                            }

                            return (
                              <li
                                key={pick.slot_position}
                                className={`space-y-2 rounded-lg border px-3 py-2 text-xs ${
                                  isWinnerHit
                                    ? 'border-gold-400 bg-gold-500/15'
                                    : isNomineeHit
                                      ? 'border-live-500/45 bg-live-500/10'
                                      : pick.is_predicted_winner
                                        ? 'border-gold-500/40 bg-gold-500/10'
                                        : 'border-line bg-obsidian/70'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className="tabular-score font-mono text-[11px] font-bold text-ink-dim">
                                      #{pick.slot_position + 1}
                                    </span>
                                    <span className="truncate font-semibold text-ink">
                                      {pick.game_name}
                                    </span>
                                    {showAliasHint && (
                                      <span className="truncate font-mono text-[10px] text-live-300">
                                        → {match.name}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {pick.is_predicted_winner && (
                                      <span className="inline-flex items-center gap-1 rounded-md border border-gold-500/45 bg-gold-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                                        <Crown className="h-3 w-3" aria-hidden="true" />
                                        <span>{isWinnerHit ? 'Cravou!' : 'Seu vencedor'}</span>
                                      </span>
                                    )}
                                    {isNomineeHit && !isWinnerHit && (
                                      <span className="inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                                        <Check className="h-3 w-3" aria-hidden="true" />
                                        <span>Indicado</span>
                                      </span>
                                    )}
                                    {pickPoints > 0 && (
                                      <span className="tabular-score rounded-md border border-gold-500/35 bg-obsidian/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold-300">
                                        +{pickPoints}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {canMarkHits && officialNominees.length > 0 && pick.id && onMatchPick && (
                                  <div className="flex items-center gap-2 border-t border-line/60 pt-2">
                                    <Link2
                                      className="h-3.5 w-3.5 shrink-0 text-ink-dim"
                                      aria-hidden="true"
                                    />
                                    <select
                                      aria-label={`Vincular "${pick.game_name}" a indicado oficial de ${cat.name}`}
                                      disabled={isMatchingThis}
                                      value={match ? String(match.id) : ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        onMatchPick(pick.id, val ? Number(val) : null);
                                      }}
                                      className="min-w-0 flex-1 rounded-md border border-line-control bg-obsidian px-2 py-1 text-[11px] font-medium text-ink focus:border-gold-500 disabled:opacity-60"
                                    >
                                      <option value="">Sem vínculo (não entrou)</option>
                                      {officialNominees.map((nom) => {
                                        const disabledByOther = takenByOtherPickIds.has(nom.id);
                                        return (
                                          <option
                                            key={nom.id}
                                            value={String(nom.id)}
                                            disabled={disabledByOther}
                                          >
                                            {nom.name}
                                            {nom.is_winner ? ' ★ Vencedor' : ''}
                                            {disabledByOther ? ' (já vinculado)' : ''}
                                          </option>
                                        );
                                      })}
                                    </select>
                                    {isMatchingThis && (
                                      <Loader2
                                        className="h-3.5 w-3.5 shrink-0 animate-spin text-gold-400"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Right Column: Official Nominees */}
                    <div className="p-3.5 sm:p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-dim">
                          Indicados Oficiais ({officialNominees.length})
                        </span>
                      </div>

                      {officialNominees.length === 0 ? (
                        <div className="rounded-lg border border-line/70 bg-obsidian/60 px-3 py-4 text-center text-xs text-ink-dim">
                          Aguardando cadastro dos indicados oficiais desta categoria.
                        </div>
                      ) : (
                        <ul className="space-y-1.5">
                          {officialNominees.map((nom) => {
                            const matchedPick = predictedByOfficialId.get(nom.id);
                            return (
                              <li
                                key={nom.id}
                                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                  nom.is_winner
                                    ? 'border-gold-500/55 bg-gold-500/15'
                                    : matchedPick
                                      ? 'border-live-500/40 bg-live-500/10'
                                      : 'border-line bg-obsidian/70'
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  {nom.is_winner ? (
                                    <Trophy
                                      className="h-3.5 w-3.5 shrink-0 text-gold-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-line-control" />
                                  )}
                                  <span
                                    className={`truncate font-semibold ${
                                      nom.is_winner ? 'text-gold-300' : 'text-ink'
                                    }`}
                                  >
                                    {nom.name}
                                  </span>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  {nom.is_winner && (
                                    <span className="rounded-md bg-gold-500 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-obsidian">
                                      Vencedor
                                    </span>
                                  )}
                                  {matchedPick && (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-live-500/45 bg-live-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-live-300">
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      <span>Você previu</span>
                                    </span>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Save Dock while editing */}
      {isEffectivelyEditable && categories.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line-strong bg-stage/95 shadow-float backdrop-blur-md sm:bottom-0">
          <div className="h-[2px] w-full bg-obsidian">
            <div
              className={`h-full transition-all duration-300 ${
                summary.progressPct === 100 ? 'bg-live-500' : 'bg-gold-500'
              }`}
              style={{ width: `${summary.progressPct}%` }}
            />
          </div>

          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:flex-nowrap sm:py-3 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="tabular-score font-mono text-ink-muted">
                <strong className="text-gold-400">{summary.filledCategories}</strong>/
                {summary.totalCategories}
                <span className="hidden sm:inline">
                  {' '}
                  <span className="font-sans">preenchidas</span> ({summary.progressPct}%)
                </span>
              </span>

              {hasDuplicates ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-crimson-500/45 bg-crimson-500/15 px-2 py-0.5 text-[11px] font-bold text-crimson-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Duplicado em {summary.categoriesWithDuplicates} cat.</span>
                </span>
              ) : isDirty ? (
                <span className="hidden rounded-md border border-gold-500/35 bg-gold-500/15 px-2 py-0.5 text-[11px] font-semibold text-gold-300 sm:inline">
                  {autoSaveStatus === 'saving' ? 'Salvando...' : 'Alterações não salvas'}
                </span>
              ) : autoSaveStatus === 'saved' ? (
                <span className="hidden items-center gap-1 text-[11px] font-semibold text-live-300 sm:inline-flex">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salvo automaticamente</span>
                </span>
              ) : (
                <span className="hidden items-center gap-1 text-[11px] font-semibold text-live-300 sm:inline-flex">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tudo salvo</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <label className="flex min-h-[38px] cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                <input
                  type="checkbox"
                  checked={autoSaveEnabled}
                  onChange={(e) => onToggleAutoSave(e.target.checked)}
                  className="h-4 w-4 rounded accent-gold-500"
                />
                <span>Salvar auto</span>
              </label>

              <button
                type="button"
                disabled={saving || hasDuplicates}
                onClick={onSave}
                className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-55 sm:px-5 ${
                  !isDirty && !saving && !hasDuplicates
                    ? 'border border-live-500/40 bg-live-500/15 text-live-300 hover:bg-live-500/20'
                    : 'bg-gold-500 text-obsidian hover:bg-gold-400'
                }`}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : !isDirty && !hasDuplicates ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {saving ? 'Salvando...' : !isDirty && !hasDuplicates ? 'Tudo salvo' : 'Salvar Meu TGA'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

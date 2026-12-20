import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Calendar, History, RefreshCw, Sparkles, Trophy, WifiOff, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import CategoryCard from '../components/CategoryCard';
import SideBetsSection from '../components/SideBetsSection';
import ShareCardModal from '../components/ShareCardModal';
import ConfettiCanvas from '../components/ConfettiCanvas';
import { HomeSkeleton } from '../components/Skeletons';
import EditionHeader from '../components/home/EditionHeader';
import CategoryToolbar from '../components/home/CategoryToolbar';
import FocusCategoryCarousel from '../components/home/FocusCategoryCarousel';
import VotingBottomBar from '../components/home/VotingBottomBar';
import LiveNotificationBanner from '../components/ui/LiveNotificationBanner';
import ConfirmModal from '../components/ui/ConfirmModal';
import { useAuth } from '../lib/AuthContext';
import { useEditionVoting } from '../lib/useEditionVoting';
import { useEditionStream } from '../lib/useEditionStream';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { formatPicksForClipboard } from '../lib/formatters';

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYear = searchParams.get('year');
  const { user, loadingAuth } = useAuth();

  const {
    editions,
    edition,
    categories,
    sideBets,
    summary,
    votesMap,
    sideBetVotesMap,
    votesMapRef,
    sideBetVotesRef,
    existingVoter,
    isBeforeStart,
    isVotingOpen,
    isDirty,
    autoSaveEnabled,
    autoSaveStatus,
    toggleAutoSave,
    loading,
    loadError,
    pendingDraft,
    restorePendingDraft,
    discardPendingDraft,
    lockNotice,
    saving,
    feedback,
    setFeedback,
    counts,
    loadData,
    saveVotesToServer,
    selectWillWin,
    selectWantWin,
    selectBoth,
    selectSideBet,
    getChaosPendingCount,
    executeChaosFill,
  } = useEditionVoting({ requestedYear, user, loadingAuth });

  useDocumentTitle(edition ? `TGA ${edition.year} — Palpites` : 'Palpites');

  const [sectionTab, setSectionTab] = useState('categories'); // 'categories' | 'side_bets'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'complete'
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'focus'
  const [copiedText, setCopiedText] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [chaosConfirmCount, setChaosConfirmCount] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('tga_voting_tip_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [liveBanner, setLiveBanner] = useState(null);
  const [confettiBurst, setConfettiBurst] = useState(0);
  const liveBannerTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      clearTimeout(liveBannerTimerRef.current);
      clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const showLiveBanner = (bannerPayload) => {
    setLiveBanner(bannerPayload);
    clearTimeout(liveBannerTimerRef.current);
    liveBannerTimerRef.current = setTimeout(() => setLiveBanner(null), 6500);
  };

  const { status: sseStatus, reconnect: reconnectSse } = useEditionStream(edition?.year, {
    onWinnerUpdated: (payload) => {
      loadData({ silent: true });
      if (!payload?.winner) return;
      const myVote = votesMapRef.current[payload.category_id];
      const hitWill = myVote?.will_win_nominee_id === payload.winner.id;
      const hitBonus =
        myVote?.want_win_nominee_id === payload.winner.id &&
        myVote?.want_win_nominee_id !== myVote?.will_win_nominee_id;

      if (hitWill || hitBonus) {
        setConfettiBurst((b) => b + 1);
      }

      showLiveBanner({
        title: `${payload.category_name}: ${payload.winner.name} venceu!`,
        subtitle: hitWill
          ? `Você cravou (+${payload.points_weight || 5} pts)!`
          : hitBonus
            ? 'Você acertou a Zebra (+1 pt)!'
            : 'Placar atualizado ao vivo.',
        celebrate: hitWill || hitBonus,
      });
    },
    onSideBetUpdated: (payload) => {
      loadData({ silent: true });
      if (!payload?.correct_option) return;
      const myChoice = sideBetVotesRef.current[payload.side_bet_id];
      const hit = myChoice === payload.correct_option;
      if (hit) setConfettiBurst((b) => b + 1);
      showLiveBanner({
        title: `Extra apurado: ${payload.question}`,
        subtitle: hit
          ? `Você acertou "${payload.correct_option}" (+${payload.points} pts)!`
          : `Resultado oficial: ${payload.correct_option}`,
        celebrate: hit,
      });
    },
    onEditionUpdated: () => loadData({ silent: true }),
  });

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((c) => {
      const v = votesMap[c.id];
      const hasWill = v?.will_win_nominee_id != null;
      const hasWant = v?.want_win_nominee_id != null;
      const isComplete = hasWill && hasWant;
      const isPartial = (hasWill || hasWant) && !isComplete;
      const isEmpty = !hasWill && !hasWant;

      if (filterMode === 'pending' && isComplete) return false;
      if (filterMode === 'complete' && !isComplete) return false;
      if (filterMode === 'partial' && !isPartial) return false;
      if (filterMode === 'empty' && !isEmpty) return false;

      if (q) {
        const matchCat = c.name.toLowerCase().includes(q);
        const matchNom = c.nominees.some(
          (n) =>
            n.name.toLowerCase().includes(q) ||
            (n.description && n.description.toLowerCase().includes(q))
        );
        if (!matchCat && !matchNom) return false;
      }

      return true;
    });
  }, [categories, votesMap, filterMode, searchQuery]);

  const picksForShareCard = useMemo(() => {
    // Prioritize GOTY and highest-weight categories first so the share card features headline picks
    const sortedCats = [...categories].sort((a, b) => {
      const aGoty = /game of the year|jogo do ano/i.test(a.name) ? 1 : 0;
      const bGoty = /game of the year|jogo do ano/i.test(b.name) ? 1 : 0;
      if (bGoty !== aGoty) return bGoty - aGoty;
      return (Number(b.points_weight) || 5) - (Number(a.points_weight) || 5);
    });
    return sortedCats
      .map((cat) => {
        const v = votesMap[cat.id];
        if (!v || (v.will_win_nominee_id == null && v.want_win_nominee_id == null)) return null;
        const willNom = cat.nominees.find((n) => n.id === v.will_win_nominee_id) || null;
        const wantNom = cat.nominees.find((n) => n.id === v.want_win_nominee_id) || null;
        const winnerNom = cat.nominees.find((n) => n.is_winner) || null;
        const weight = Number(cat.points_weight) || 5;
        const hitWill = Boolean(winnerNom && willNom && winnerNom.id === willNom.id);
        const hitBonus = Boolean(
          winnerNom && wantNom && winnerNom.id === wantNom.id && wantNom.id !== willNom?.id
        );
        const earnedPoints = (hitWill ? weight : 0) + (hitBonus ? 1 : 0);

        return {
          categoryName: cat.name,
          isGoty: /game of the year|jogo do ano/i.test(cat.name),
          pointsWeight: weight,
          willWinName: willNom?.name || null,
          willWinImageUrl: willNom?.image_url || null,
          wantWinName: wantNom?.name || null,
          wantWinImageUrl: wantNom?.image_url || null,
          winnerName: winnerNom?.name || null,
          isDecided: Boolean(winnerNom),
          hitWill,
          hitBonus,
          earnedPoints,
        };
      })
      .filter(Boolean);
  }, [categories, votesMap]);

  const handleSelectYear = async (year) => {
    if (isDirty && user && isVotingOpen) {
      await saveVotesToServer({ isAuto: true });
    }
    setSearchParams({ year: String(year) });
  };

  const handleRequestChaosFill = () => {
    const pendingCount = getChaosPendingCount();
    if (pendingCount === 0) {
      setFeedback({ type: 'info', text: 'Todas as categorias já estão preenchidas!' });
      return;
    }
    setChaosConfirmCount(pendingCount);
  };

  const handleDismissTip = () => {
    setTipDismissed(true);
    try {
      sessionStorage.setItem('tga_voting_tip_dismissed', '1');
    } catch {
      // ignore
    }
  };

  const handleCopyPicksText = async () => {
    if (!edition) return;
    const text = formatPicksForClipboard({
      year: edition.year,
      username: user?.username,
      categories,
      votesMap,
      sideBets,
      sideBetVotesMap,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedText(false), 2500);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Não foi possível copiar para a área de transferência.',
      });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await saveVotesToServer({ isAuto: false });
  };

  const filledSideBetsCount = sideBets.filter((sb) => Boolean(sideBetVotesMap[sb.id])).length;

  return (
    <div className="min-h-[100dvh] pb-52 text-ink sm:pb-36">
      <ConfettiCanvas burstId={confettiBurst} />
      <Navbar
        editions={editions}
        selectedYear={edition?.year}
        onSelectYear={handleSelectYear}
      />

      <LiveNotificationBanner banner={liveBanner} />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {loading ? (
          <HomeSkeleton />
        ) : loadError ? (
          <div
            role="alert"
            className="surface-stage rounded-xl border-crimson-500/40 p-8 text-center sm:p-10"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-crimson-500/40 bg-crimson-500/15 text-crimson-400">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Não foi possível carregar o bolão
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">{loadError}</p>
            <button
              type="button"
              onClick={() => loadData()}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Tentar novamente</span>
            </button>
          </div>
        ) : !edition ? (
          <div className="surface-stage rounded-xl p-8 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Trophy className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              O bolão ainda não abriu
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              O organizador do grupo ainda está preparando a edição deste ano. Volte em breve para
              mandar seus palpites!
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/historico"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line-strong bg-obsidian px-4 py-2 text-sm font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
              >
                <Trophy className="h-4 w-4 text-gold-400" />
                <span>Ver Hall da Fama</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-broadcast-in">
            {sseStatus === 'reconnecting' && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-crimson-500/40 bg-crimson-500/15 px-4 py-2.5 text-xs text-crimson-300"
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <WifiOff className="h-4 w-4 shrink-0" />
                  <span>Conexão ao vivo instável. Tentando reconectar...</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    reconnectSse();
                    loadData({ silent: true });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-crimson-500/40 bg-obsidian px-2.5 py-1 font-bold text-ink transition hover:border-gold-500/50 hover:text-gold-300"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Atualizar</span>
                </button>
              </div>
            )}

            {pendingDraft && isVotingOpen && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/45 bg-gold-500/15 px-4 py-3 text-xs text-gold-300"
              >
                <div className="flex items-start gap-2.5">
                  <History className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <div>
                    <p className="font-bold text-ink">
                      Encontramos um rascunho local diferente dos seus palpites salvos.
                    </p>
                    <p className="mt-0.5 text-ink-muted">
                      Quer restaurar essas escolhas locais antes de salvar, ou descartar o rascunho?
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={discardPendingDraft}
                    className="min-h-[36px] rounded-lg border border-line-strong bg-obsidian px-3 py-1.5 font-semibold text-ink-muted transition hover:text-ink"
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    onClick={restorePendingDraft}
                    className="min-h-[36px] rounded-lg bg-gold-500 px-3.5 py-1.5 font-bold text-obsidian transition hover:bg-gold-400"
                  >
                    Restaurar rascunho
                  </button>
                </div>
              </div>
            )}

            {/* Watch-Party Flow Stepper */}
            <nav
              aria-label="Fluxo da cerimônia"
              className="surface-stage mb-4 flex flex-wrap items-center justify-between gap-2 rounded px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded bg-gold-500 px-2.5 py-1 font-bold text-obsidian">
                  <span className="font-mono text-[10px] opacity-80">1</span>
                  <span>Palpites {edition.year}</span>
                  <span className="tabular-score font-mono text-[10px] opacity-85">
                    {counts.complete}/{counts.total}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-ink-dim" aria-hidden="true" />
                <Link
                  to={`/bingo?year=${edition.year}`}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-obsidian px-2.5 py-1 font-bold text-ink-muted transition hover:border-gold-500/60 hover:text-gold-300"
                >
                  <span className="font-mono text-[10px] text-gold-400">2</span>
                  <span>Bingo &amp; Meu TGA</span>
                </Link>
                <ArrowRight className="h-3.5 w-3.5 text-ink-dim" aria-hidden="true" />
                <Link
                  to={`/ranking?year=${edition.year}`}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-obsidian px-2.5 py-1 font-bold text-ink-muted transition hover:border-gold-500/60 hover:text-gold-300"
                >
                  <span className="font-mono text-[10px] text-gold-400">3</span>
                  <span>Ranking ao Vivo</span>
                </Link>
              </div>

              <Link
                to="/anuncios"
                className="inline-flex items-center gap-1.5 rounded border border-gold-500/45 bg-gold-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Anúncios (2014–{edition.year})</span>
              </Link>
            </nav>

            <EditionHeader
              edition={edition}
              summary={summary}
              counts={counts}
              sideBetsCount={sideBets.length}
              filledSideBetsCount={filledSideBetsCount}
              isVotingOpen={isVotingOpen}
              copiedText={copiedText}
              onCopyPicks={handleCopyPicksText}
              onOpenShareCard={() => setShareOpen(true)}
              onChaosFill={handleRequestChaosFill}
              sectionTab={sectionTab}
              onChangeSectionTab={setSectionTab}
            />

            {sectionTab === 'categories' && categories.length === 0 && (
              <div className="surface-stage rounded-xl p-8 text-center text-sm text-ink-muted">
                As categorias de TGA {edition.year} ainda estão sendo cadastradas pelo organizador.
                {sideBets.length > 0 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setSectionTab('side_bets')}
                      className="rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                    >
                      Ir para o Bingo / Extras
                    </button>
                  </div>
                )}
              </div>
            )}

            {sectionTab === 'categories' && categories.length > 0 && (
              <>
                <CategoryToolbar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  filterMode={filterMode}
                  onFilterModeChange={setFilterMode}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  counts={counts}
                />

                {!tipDismissed && (existingVoter || isVotingOpen) && (
                  <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-gold-500/25 bg-gold-500/10 px-4 py-2 text-xs text-gold-300">
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                      <span>
                        {existingVoter ? (
                          <>
                            Palpites carregados para{' '}
                            <strong className="text-ink">{existingVoter.nickname}</strong>.{' '}
                          </>
                        ) : null}
                        {isVotingOpen
                          ? 'Dica: clique duplo fora dos botões marca Vencedor + Quero de uma vez.'
                          : 'Votação travada para esta edição.'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleDismissTip}
                      aria-label="Dispensar dica"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gold-300/80 transition hover:bg-obsidian/40 hover:text-gold-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {visibleCategories.length === 0 ? (
                  <div className="surface-stage rounded-xl p-10 text-center">
                    <p className="text-sm text-ink-muted">
                      {searchQuery
                        ? `Nenhuma categoria ou indicado corresponde a "${searchQuery}".`
                        : filterMode === 'pending'
                          ? 'Todas as categorias estão 100% completas!'
                          : 'Nenhuma categoria encontrada neste filtro.'}
                    </p>
                    {(searchQuery || filterMode !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setFilterMode('all');
                        }}
                        className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>
                ) : viewMode === 'focus' ? (
                  <FocusCategoryCarousel
                    categories={visibleCategories}
                    allCategories={categories}
                    votesMap={votesMap}
                    disabled={!isVotingOpen}
                    onSelectWillWin={selectWillWin}
                    onSelectWantWin={selectWantWin}
                    onSelectBoth={selectBoth}
                  />
                ) : (
                  <div className="space-y-4">
                    {visibleCategories.map((cat) => (
                      <CategoryCard
                        key={cat.id}
                        category={cat}
                        vote={votesMap[cat.id]}
                        disabled={!isVotingOpen}
                        onSelectWillWin={selectWillWin}
                        onSelectWantWin={selectWantWin}
                        onSelectBoth={selectBoth}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {sectionTab === 'side_bets' && (
              <SideBetsSection
                sideBets={sideBets}
                votesMap={sideBetVotesMap}
                disabled={!isVotingOpen}
                onSelectOption={selectSideBet}
              />
            )}
          </div>
        )}
      </main>

      {edition && (categories.length > 0 || sideBets.length > 0) && (
        <VotingBottomBar
          edition={edition}
          counts={counts}
          user={user}
          existingVoter={existingVoter}
          isVotingOpen={isVotingOpen}
          isBeforeStart={isBeforeStart}
          isDirty={isDirty}
          autoSaveEnabled={autoSaveEnabled}
          autoSaveStatus={autoSaveStatus}
          onToggleAutoSave={toggleAutoSave}
          saving={saving}
          onSave={handleSave}
          feedback={feedback}
          lockNotice={lockNotice}
          onDismissFeedback={() => setFeedback(null)}
        />
      )}

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        mode="picks"
        year={edition?.year}
        nickname={user?.username || existingVoter?.nickname || 'Meus Palpites'}
        picks={picksForShareCard}
        totalCategories={categories.length}
      />

      <ConfirmModal
        open={chaosConfirmCount > 0}
        onClose={() => setChaosConfirmCount(0)}
        onConfirm={() => {
          setChaosConfirmCount(0);
          executeChaosFill();
        }}
        title="Ativar Modo Caos?"
        description={`Preencher aleatoriamente ${chaosConfirmCount} categoria(s) pendente(s)? Suas escolhas já feitas serão mantidas e você poderá desfazer logo em seguida.`}
        confirmLabel="Preencher aleatoriamente"
        tone="gold"
      />
    </div>
  );
}

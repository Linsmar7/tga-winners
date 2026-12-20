import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  AlertCircle,
  Trophy,
  Swords,
  BarChart2,
  TrendingUp,
  Sparkles,
  Image as ImageIcon,
  RefreshCw,
  Vote,
  WifiOff,
  Grid3X3,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import CountdownBadge from '../components/CountdownBadge';
import VoterDetailModal from '../components/VoterDetailModal';
import HeadToHeadModal from '../components/HeadToHeadModal';
import ConsensusView from '../components/ConsensusView';
import RankingEvolutionChart from '../components/RankingEvolutionChart';
import WhatIfSimulator from '../components/WhatIfSimulator';
import ShareCardModal from '../components/ShareCardModal';
import ConfettiCanvas from '../components/ConfettiCanvas';
import { RankingSkeleton } from '../components/Skeletons';
import RankingHighlights from '../components/ranking/RankingHighlights';
import RankingPodium from '../components/ranking/RankingPodium';
import RankingLeaderboard from '../components/ranking/RankingLeaderboard';
import LiveNotificationBanner from '../components/ui/LiveNotificationBanner';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { useEditionStream } from '../lib/useEditionStream';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { isUserEntry } from '../lib/formatters';

const RANKING_TABS = [
  { id: 'leaderboard', label: 'Placar & Destaques', icon: Trophy },
  { id: 'consensus', label: 'Consenso', icon: BarChart2 },
  { id: 'evolution', label: 'Evolução', icon: TrendingUp },
  { id: 'simulator', label: 'Simulador E se...?', icon: Sparkles },
];

export default function Ranking() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYear = searchParams.get('year');
  const { user } = useAuth();

  const [editions, setEditions] = useState([]);
  const [rankingData, setRankingData] = useState(null);
  const [activeTab, setActiveTab] = useState('leaderboard');
  const [selectedVoterId, setSelectedVoterId] = useState(null);
  const [compareState, setCompareState] = useState({ open: false, a: null, b: null });
  const [shareOpen, setShareOpen] = useState(false);
  const [liveToast, setLiveToast] = useState(null);
  const [confettiBurst, setConfettiBurst] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const toastTimerRef = useRef(null);
  const myPointsRef = useRef(0);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  const showToast = (msg) => {
    setLiveToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setLiveToast(null), 5500);
  };

  const loadRanking = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        let yearToLoad = requestedYear ? Number(requestedYear) : null;
        if (!yearToLoad) {
          const activeRes = await apiFetch('/api/editions/active');
          setEditions(activeRes?.editions || []);
          if (!activeRes?.edition) {
            setRankingData(null);
            return;
          }
          yearToLoad = activeRes.edition.year;
        }

        const data = await apiFetch(`/api/editions/${yearToLoad}/ranking`);
        if (data?.editions) setEditions(data.editions);
        setRankingData(data);

        if (user && data?.ranking) {
          const me = data.ranking.find((r) => isUserEntry(r, user));
          if (silent && me && me.total_points > myPointsRef.current) {
            setConfettiBurst((b) => b + 1);
          }
          if (me) myPointsRef.current = me.total_points;
        }
      } catch (err) {
        if (!silent) setError(err.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [requestedYear, user]
  );

  useEffect(() => {
    loadRanking();
  }, [loadRanking]);

  const edition = rankingData?.edition || null;
  useDocumentTitle(edition ? `Ranking ${edition.year}` : 'Ranking');
  const ranking = rankingData?.ranking || [];
  const stats = rankingData?.stats || {};
  const topThree = ranking.slice(0, 3);
  const tiedOnPodiumCount = ranking.slice(3).filter((r) => r.position <= 3).length;

  const myEntry = useMemo(
    () => (user ? ranking.find((r) => isUserEntry(r, user)) || null : null),
    [ranking, user]
  );

  const { connected: sseConnected, status: sseStatus, reconnect: reconnectSse } = useEditionStream(
    edition?.year,
    {
    onWinnerUpdated: (payload) => {
      loadRanking({ silent: true });
      if (payload?.winner) {
        showToast({
          title: `${payload.category_name}: ${payload.winner.name} venceu!`,
          subtitle: 'Classificação atualizada em tempo real.',
          celebrate: true,
        });
      }
    },
    onSideBetUpdated: (payload) => {
      loadRanking({ silent: true });
      if (payload?.correct_option) {
        showToast({
          title: `Extra apurado: ${payload.question}`,
          subtitle: `Resultado oficial: ${payload.correct_option}`,
          celebrate: true,
        });
      }
    },
    onEditionUpdated: () => loadRanking({ silent: true }),
  });

  const openCompareWith = (targetVoterId) => {
    setSelectedVoterId(null);
    const defaultA = myEntry?.voter_id || ranking[0]?.voter_id || null;
    const defaultB =
      targetVoterId && targetVoterId !== defaultA
        ? targetVoterId
        : ranking.find((r) => r.voter_id !== defaultA)?.voter_id || defaultA;
    setCompareState({ open: true, a: defaultA, b: defaultB });
  };

  const decidedPct =
    rankingData?.categories_count > 0
      ? Math.round((rankingData.decided_categories_count / rankingData.categories_count) * 100)
      : 0;

  return (
    <div className="min-h-[100dvh] pb-24 text-ink sm:pb-16">
      <ConfettiCanvas burstId={confettiBurst} />
      <Navbar
        editions={editions}
        selectedYear={edition?.year}
        onSelectYear={(year) => setSearchParams({ year: String(year) })}
      />

      <LiveNotificationBanner banner={liveToast} />

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-6">
        {loading ? (
          <RankingSkeleton />
        ) : error ? (
          <div
            role="alert"
            className="surface-stage rounded-xl border-crimson-500/40 p-8 text-center"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-crimson-400" />
            <h1 className="mt-3 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Erro ao carregar o ranking
            </h1>
            <p className="mt-1.5 text-sm text-crimson-300">{error}</p>
            <button
              type="button"
              onClick={() => loadRanking()}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Tentar novamente</span>
            </button>
          </div>
        ) : !edition ? (
          <div className="surface-stage rounded-xl p-8 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <Trophy className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Ranking ainda indisponível
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              Nenhuma edição ativa foi publicada ainda. Assim que o bolão abrir, a classificação ao
              vivo aparece aqui.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
              >
                <Vote className="h-4 w-4" />
                <span>Voltar para Palpites</span>
              </Link>
              <Link
                to="/historico"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line-strong bg-obsidian px-4 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
              >
                <Trophy className="h-4 w-4 text-gold-400" />
                <span>Ver Hall da Fama</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-broadcast-in">
            {/* Broadcast Scorebug Header */}
            <section className="surface-stage mb-6 overflow-hidden rounded-xl">
              <div className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide text-ink sm:text-4xl">
                        Ranking <span className="text-gold-400">{edition.year}</span>
                      </h1>
                      <CountdownBadge edition={edition} />
                      {sseConnected ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-live-500/40 bg-live-500/15 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-live-300">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-live-400" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-live-400" />
                          </span>
                          <span>Ao vivo</span>
                        </span>
                      ) : sseStatus === 'reconnecting' ? (
                        <button
                          type="button"
                          onClick={() => {
                            reconnectSse();
                            loadRanking({ silent: true });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-crimson-500/45 bg-crimson-500/15 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-crimson-300 transition hover:bg-crimson-500/25"
                        >
                          <WifiOff className="h-3 w-3 shrink-0" />
                          <span>Reconectando · Atualizar</span>
                        </button>
                      ) : null}
                    </div>

                    <p className="tabular-score mt-2.5 text-xs text-ink-muted">
                      <strong className="font-mono text-ink">
                        {rankingData.decided_categories_count}
                      </strong>{' '}
                      de{' '}
                      <strong className="font-mono text-ink">{rankingData.categories_count}</strong>{' '}
                      categorias apuradas
                      {rankingData.side_bets_count > 0 && (
                        <>
                          {' · '}
                          <strong className="font-mono text-ink">
                            {rankingData.decided_side_bets_count}/{rankingData.side_bets_count}
                          </strong>{' '}
                          extras
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ranking.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => openCompareWith(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                      >
                        <Swords className="h-3.5 w-3.5 text-gold-400" />
                        <span>Comparar</span>
                      </button>
                    )}

                    {myEntry && (
                      <button
                        type="button"
                        onClick={() => setShareOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-2 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>Meu Card</span>
                      </button>
                    )}

                    <Link
                      to={`/bingo?year=${edition.year}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                    >
                      <Grid3X3 className="h-3.5 w-3.5 text-signal-400" />
                      <span>Placar Bingo</span>
                    </Link>

                    <Link
                      to={`/?year=${edition.year}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                    >
                      <Vote className="h-3.5 w-3.5 text-ink-muted" />
                      <span>Ver Categorias</span>
                    </Link>
                  </div>
                </div>

                {rankingData.categories_count > 0 && (
                  <div className="mt-4 flex items-center gap-3 border-t border-line/80 pt-3.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          decidedPct === 100 ? 'bg-live-500' : 'bg-gold-500'
                        }`}
                        style={{ width: `${decidedPct}%` }}
                      />
                    </div>
                    <span className="tabular-score shrink-0 font-mono text-[11px] font-semibold text-ink-muted">
                      {decidedPct}% apurado
                    </span>
                  </div>
                )}
              </div>

              {/* Integrated View Tabs */}
              <div
                role="tablist"
                aria-label="Visualizações do ranking"
                className="flex flex-wrap gap-1.5 border-t border-line bg-panel/45 px-4 py-2.5 sm:px-5"
              >
                {RANKING_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-gold-500 text-obsidian'
                          : 'border border-transparent text-ink-muted hover:border-line hover:bg-obsidian hover:text-ink'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {activeTab === 'leaderboard' && (
              <div className="space-y-6">
                <RankingPodium
                  topThree={topThree}
                  tiedOnPodiumCount={tiedOnPodiumCount}
                  myVoterId={myEntry?.voter_id}
                  onSelectVoter={setSelectedVoterId}
                />
                <RankingLeaderboard
                  ranking={ranking}
                  badgeCatalog={stats.badge_catalog || []}
                  myVoterId={myEntry?.voter_id}
                  decidedCategoriesCount={rankingData.decided_categories_count}
                  onSelectVoter={setSelectedVoterId}
                />
                <RankingHighlights stats={stats} />
              </div>
            )}

            {activeTab === 'consensus' && (
              <ConsensusView consensus={rankingData.consensus || []} />
            )}

            {activeTab === 'evolution' && (
              <RankingEvolutionChart
                evolution={rankingData.evolution}
                highlightVoterId={myEntry?.voter_id || null}
              />
            )}

            {activeTab === 'simulator' && (
              <WhatIfSimulator
                year={edition.year}
                currentRanking={ranking}
                currentUser={user}
              />
            )}
          </div>
        )}
      </main>

      <VoterDetailModal
        year={edition?.year}
        voterId={selectedVoterId}
        badges={ranking.find((r) => r.voter_id === selectedVoterId)?.badges || []}
        onClose={() => setSelectedVoterId(null)}
        canCompare={ranking.length >= 2}
        onCompareWith={openCompareWith}
      />

      <HeadToHeadModal
        open={compareState.open}
        onClose={() => setCompareState((s) => ({ ...s, open: false }))}
        year={edition?.year}
        voters={ranking}
        initialVoterA={compareState.a}
        initialVoterB={compareState.b}
      />

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        mode="ranking"
        year={edition?.year}
        nickname={myEntry?.nickname || user?.username}
        rankingEntry={myEntry}
        totalParticipants={ranking.length}
      />
    </div>
  );
}

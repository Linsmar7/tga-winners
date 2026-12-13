import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Dices,
  Loader2,
  Minus,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { computeSimulatedRanking } from '../lib/simulation';
import { isUserEntry } from '../lib/formatters';
import PositionBadge from './ui/PositionBadge';

export default function WhatIfSimulator({ year, currentRanking = [], currentUser = null }) {
  const [simData, setSimData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hypWinners, setHypWinners] = useState({});
  const [hypSideBets, setHypSideBets] = useState({});
  const scoreboardRef = useRef(null);

  const loadSimulation = useCallback(async () => {
    if (!year) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/editions/${year}/simulation-data`);
      setSimData(res);
    } catch (err) {
      setError(err.message || 'Não foi possível carregar os dados do simulador.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadSimulation();
  }, [loadSimulation]);

  const currentPosMap = useMemo(() => {
    const m = new Map();
    for (const r of currentRanking) {
      m.set(r.voter_id, { position: r.position, points: r.total_points });
    }
    return m;
  }, [currentRanking]);

  const pendingCategories = useMemo(() => {
    if (!simData) return [];
    const byCat = new Map();
    for (const n of simData.nominees) {
      if (!byCat.has(n.category_id)) byCat.set(n.category_id, []);
      byCat.get(n.category_id).push(n);
    }
    return simData.categories
      .map((c) => ({ ...c, nominees: byCat.get(c.id) || [] }))
      .filter((c) => c.nominees.length > 0 && !c.nominees.some((n) => n.is_winner));
  }, [simData]);

  const pendingSideBets = useMemo(
    () => (simData?.side_bets || []).filter((sb) => !sb.correct_option),
    [simData]
  );

  const simulatedRanking = useMemo(
    () => computeSimulatedRanking(simData, hypWinners, hypSideBets),
    [simData, hypWinners, hypSideBets]
  );

  const selectedCount =
    Object.values(hypWinners).filter(Boolean).length +
    Object.values(hypSideBets).filter(Boolean).length;

  const spotlightEntry = useMemo(() => {
    if (simulatedRanking.length === 0) return null;
    if (currentUser) {
      const mine = simulatedRanking.find((e) => isUserEntry(e, currentUser));
      if (mine) return { entry: mine, isMe: true };
    }
    return { entry: simulatedRanking[0], isMe: false };
  }, [simulatedRanking, currentUser]);

  if (loading) {
    return (
      <div className="flex justify-center py-12" role="status" aria-busy="true" aria-label="Carregando simulador">
        <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="surface-stage rounded-xl border-crimson-500/40 p-8 text-center"
      >
        <AlertCircle className="mx-auto h-7 w-7 text-crimson-400" />
        <p className="mt-3 text-sm font-semibold text-ink">
          Não foi possível carregar o simulador
        </p>
        <p className="mt-1 text-xs text-ink-muted">{error}</p>
        <button
          type="button"
          onClick={loadSimulation}
          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Tentar novamente</span>
        </button>
      </div>
    );
  }

  if (pendingCategories.length === 0 && pendingSideBets.length === 0) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Todas as categorias desta edição já foram apuradas! Não há mais cenários pendentes para
        simular.
      </div>
    );
  }

  const spotlightPrev = spotlightEntry ? currentPosMap.get(spotlightEntry.entry.voter_id) : null;
  const spotlightPosDelta =
    spotlightEntry && spotlightPrev
      ? spotlightPrev.position - spotlightEntry.entry.position
      : 0;
  const spotlightPtsDelta =
    spotlightEntry && spotlightPrev
      ? spotlightEntry.entry.total_points - spotlightPrev.points
      : 0;

  return (
    <div className="grid grid-cols-1 gap-5 pb-20 lg:grid-cols-12 lg:pb-0">
      <div className="space-y-3 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-gold-300">
            <Sparkles className="h-4 w-4 shrink-0 text-gold-400" />
            <span>
              Clique nos vencedores hipotéticos (
              <strong className="tabular-score font-mono text-ink">{selectedCount}</strong>{' '}
              simulados) para projetar quem leva o bolão.
            </span>
          </div>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setHypWinners({});
                setHypSideBets({});
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line-strong bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        {pendingCategories.map((cat) => (
          <div key={cat.id} className="surface-stage rounded-xl p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold uppercase tracking-wide text-ink">
                {cat.name}
              </h3>
              <span className="tabular-score font-mono text-[11px] font-bold text-gold-300">
                +{cat.points_weight} pts
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cat.nominees.map((nom) => {
                const selected = hypWinners[cat.id] === nom.id;
                return (
                  <button
                    key={nom.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setHypWinners((prev) => ({
                        ...prev,
                        [cat.id]: selected ? null : nom.id,
                      }))
                    }
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-gold-400 bg-gold-500 font-bold text-obsidian'
                        : 'border-line bg-obsidian text-ink-muted hover:border-gold-500/45 hover:text-ink'
                    }`}
                  >
                    {nom.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {pendingSideBets.map((sb) => (
          <div key={sb.id} className="surface-stage rounded-xl p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <Dices className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <span>{sb.question}</span>
              </h3>
              <span className="tabular-score shrink-0 font-mono text-[11px] font-bold text-gold-300">
                +{sb.points} pts
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sb.options.map((opt) => {
                const selected = hypSideBets[sb.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setHypSideBets((prev) => ({
                        ...prev,
                        [sb.id]: selected ? null : opt,
                      }))
                    }
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-gold-400 bg-gold-500 font-bold text-obsidian'
                        : 'border-line bg-obsidian text-ink-muted hover:border-gold-500/45 hover:text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div ref={scoreboardRef} id="sim-scoreboard" className="scroll-mt-20 lg:col-span-5">
        <div className="surface-stage sticky top-20 overflow-hidden rounded-xl">
          <div className="border-b border-line bg-panel/55 px-4 py-3">
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-gold-400">
              Placar Simulado
            </h2>
            <p className="text-xs text-ink-muted">Comparado com a classificação atual</p>
          </div>
          <div className="divide-y divide-line/75">
            {simulatedRanking.map((entry) => {
              const prev = currentPosMap.get(entry.voter_id);
              const posDelta = prev ? prev.position - entry.position : 0;
              const ptsDelta = prev ? entry.total_points - prev.points : 0;
              const isMe = Boolean(currentUser && isUserEntry(entry, currentUser));

              return (
                <div
                  key={entry.voter_id}
                  className={`flex items-center justify-between gap-2 px-4 py-2.5 ${
                    isMe ? 'bg-gold-500/10' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PositionBadge position={entry.position} size="sm" />
                    <span className="truncate text-xs font-bold text-ink">{entry.nickname}</span>
                    {posDelta > 0 ? (
                      <span className="tabular-score inline-flex items-center font-mono text-[11px] font-bold text-live-400">
                        <ArrowUp className="h-3 w-3" />
                        {posDelta}
                      </span>
                    ) : posDelta < 0 ? (
                      <span className="tabular-score inline-flex items-center font-mono text-[11px] font-bold text-crimson-400">
                        <ArrowDown className="h-3 w-3" />
                        {Math.abs(posDelta)}
                      </span>
                    ) : (
                      <Minus className="h-3 w-3 text-ink-dim" />
                    )}
                  </div>

                  <div className="tabular-score flex shrink-0 items-center gap-2 text-xs">
                    {ptsDelta > 0 && (
                      <span className="font-mono font-bold text-live-400">+{ptsDelta}</span>
                    )}
                    <span className="rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono font-bold text-gold-300">
                      {entry.total_points} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet sticky simulated-rank bar so users see projection immediately */}
      {spotlightEntry && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line-strong bg-stage/95 px-4 py-2.5 shadow-float backdrop-blur-md sm:bottom-0 lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <PositionBadge position={spotlightEntry.entry.position} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">
                  {spotlightEntry.isMe ? 'Você' : `Líder: ${spotlightEntry.entry.nickname}`}
                </p>
                <div className="tabular-score flex items-center gap-2 font-mono text-[11px]">
                  <span className="font-bold text-gold-300">
                    {spotlightEntry.entry.total_points} pts
                  </span>
                  {spotlightPtsDelta > 0 && (
                    <span className="font-bold text-live-400">+{spotlightPtsDelta}</span>
                  )}
                  {spotlightPosDelta > 0 && (
                    <span className="inline-flex items-center font-bold text-live-400">
                      <ArrowUp className="h-3 w-3" />
                      {spotlightPosDelta}
                    </span>
                  )}
                  {spotlightPosDelta < 0 && (
                    <span className="inline-flex items-center font-bold text-crimson-400">
                      <ArrowDown className="h-3 w-3" />
                      {Math.abs(spotlightPosDelta)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                scoreboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
            >
              <span>Ver placar</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

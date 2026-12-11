import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Dices, Loader2, Minus, RotateCcw, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { computeSimulatedRanking } from '../lib/simulation';
import PositionBadge from './ui/PositionBadge';

export default function WhatIfSimulator({ year, currentRanking = [], currentUserId = null }) {
  const [simData, setSimData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hypWinners, setHypWinners] = useState({});
  const [hypSideBets, setHypSideBets] = useState({});

  useEffect(() => {
    if (!year) return;
    let active = true;
    setLoading(true);
    apiFetch(`/api/editions/${year}/simulation-data`)
      .then((res) => {
        if (active) setSimData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year]);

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

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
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

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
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
              className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-obsidian px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        {pendingCategories.map((cat) => (
          <div key={cat.id} className="surface-stage rounded-xl p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h4 className="font-display text-base font-bold uppercase tracking-wide text-ink">
                {cat.name}
              </h4>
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
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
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
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <Dices className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <span>{sb.question}</span>
              </h4>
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
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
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

      <div className="lg:col-span-5">
        <div className="surface-stage sticky top-20 overflow-hidden rounded-xl">
          <div className="border-b border-line bg-panel/55 px-4 py-3">
            <h3 className="font-display text-lg font-bold uppercase tracking-wide text-gold-400">
              Placar Simulado
            </h3>
            <p className="text-xs text-ink-muted">Comparado com a classificação atual</p>
          </div>
          <div className="divide-y divide-line/75">
            {simulatedRanking.map((entry) => {
              const prev = currentPosMap.get(entry.voter_id);
              const posDelta = prev ? prev.position - entry.position : 0;
              const ptsDelta = prev ? entry.total_points - prev.points : 0;
              const isMe = currentUserId && entry.user_id === currentUserId;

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
    </div>
  );
}

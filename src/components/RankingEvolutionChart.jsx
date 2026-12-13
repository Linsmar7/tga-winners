import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, TrendingUp } from 'lucide-react';

const LINE_COLORS = [
  '#F2B93B', // championship gold
  '#34D399', // live emerald
  '#60A5FA', // broadcast blue
  '#FB7185', // crimson coral
  '#C084FC', // purple
  '#FB923C', // orange
  '#2DD4BF', // teal
  '#F472B6', // pink
  '#A3E635', // lime
  '#38BDF8', // sky
];

export default function RankingEvolutionChart({ evolution, highlightVoterId = null }) {
  const [chartMode, setChartMode] = useState('points'); // 'points' | 'position'
  const [hoveredStepIdx, setHoveredStepIdx] = useState(null);
  const [hiddenVoters, setHiddenVoters] = useState(() => new Set());

  const voters = evolution?.voters || [];
  const steps = evolution?.steps || [];

  const visibleVoters = useMemo(
    () => voters.filter((v) => !hiddenVoters.has(v.voter_id)),
    [voters, hiddenVoters]
  );

  const isMultiDay = useMemo(() => {
    if (steps.length < 2) return false;
    const firstDay = new Date(steps[0].timestamp).toDateString();
    return steps.some((s) => new Date(s.timestamp).toDateString() !== firstDay);
  }, [steps]);

  if (voters.length === 0 || steps.length === 0) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhum participante registrado ainda para exibir a evolução do ranking.
      </div>
    );
  }

  const toggleVoter = (voterId) => {
    setHiddenVoters((prev) => {
      const next = new Set(prev);
      if (next.has(voterId)) next.delete(voterId);
      else next.add(voterId);
      return next;
    });
  };

  const width = 760;
  const height = 340;
  const pad = { top: 24, right: 28, bottom: 44, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxPoints = Math.max(
    5,
    ...steps.flatMap((s) => Object.values(s.standings || {}).map((st) => st.points || 0))
  );
  const maxPos = Math.max(2, voters.length);

  const getX = (stepIndex) => {
    if (steps.length <= 1) return pad.left + plotW / 2;
    return pad.left + (stepIndex / (steps.length - 1)) * plotW;
  };

  const getY = (standing) => {
    if (chartMode === 'points') {
      const pts = standing?.points || 0;
      return pad.top + plotH - (pts / maxPoints) * plotH;
    }
    const pos = standing?.position || maxPos;
    return pad.top + ((pos - 1) / Math.max(1, maxPos - 1)) * plotH;
  };

  const yTicks =
    chartMode === 'points'
      ? [
          0,
          Math.round(maxPoints * 0.25),
          Math.round(maxPoints * 0.5),
          Math.round(maxPoints * 0.75),
          maxPoints,
        ]
      : Array.from({ length: Math.min(maxPos, 6) }, (_, idx) =>
          Math.round(1 + (idx / Math.max(1, Math.min(maxPos, 6) - 1)) * (maxPos - 1))
        );

  const activeIdx = hoveredStepIdx !== null ? hoveredStepIdx : steps.length - 1;
  const activeStep = steps[activeIdx];

  const formatStepTime = (ts) => {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return isMultiDay
      ? d.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-4">
      <div className="surface-stage rounded-xl p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                Evolução ao Longo da Cerimônia
              </h2>
              <p className="text-xs text-ink-muted">
                {steps.length > 1
                  ? `${steps.length - 1} categorias/extras apurados ao longo do evento`
                  : 'Linha base inicial pronta — a curva evolui a cada vencedor anunciado!'}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Métrica do gráfico"
            className="flex items-center gap-1 rounded-lg border border-line bg-obsidian p-1"
          >
            <button
              type="button"
              aria-pressed={chartMode === 'points'}
              onClick={() => setChartMode('points')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-bold transition ${
                chartMode === 'points'
                  ? 'bg-gold-500 text-obsidian'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Pontos
            </button>
            <button
              type="button"
              aria-pressed={chartMode === 'position'}
              onClick={() => setChartMode('position')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-bold transition ${
                chartMode === 'position'
                  ? 'bg-gold-500 text-obsidian'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Posição (#)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-line bg-obsidian/70 p-2">
          <svg
            role="img"
            aria-label={`Gráfico de evolução do ranking por ${chartMode === 'points' ? 'pontos' : 'posição'} com ${steps.length} marcos`}
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full min-w-[520px] select-none"
          >
            {yTicks.map((tick, idx) => {
              const y =
                chartMode === 'points'
                  ? pad.top + plotH - (tick / maxPoints) * plotH
                  : pad.top + ((tick - 1) / Math.max(1, maxPos - 1)) * plotH;
              return (
                <g key={`${tick}-${idx}`}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#1E2C47"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={pad.left - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#8A9CB8"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {chartMode === 'points' ? `${tick}` : `#${tick}`}
                  </text>
                </g>
              );
            })}

            {hoveredStepIdx !== null && (
              <line
                x1={getX(hoveredStepIdx)}
                y1={pad.top}
                x2={getX(hoveredStepIdx)}
                y2={pad.top + plotH}
                stroke="#F2B93B"
                strokeOpacity="0.5"
                strokeWidth="1.5"
              />
            )}

            {visibleVoters.map((voter) => {
              const colorIdx = voters.findIndex((v) => v.voter_id === voter.voter_id);
              const color = LINE_COLORS[colorIdx % LINE_COLORS.length];
              const isMe = highlightVoterId && voter.voter_id === highlightVoterId;

              const pointsStr = steps
                .map((s, sIdx) => `${getX(sIdx)},${getY(s.standings[voter.voter_id])}`)
                .join(' ');

              return (
                <g key={voter.voter_id}>
                  {steps.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={color}
                      strokeWidth={isMe ? 3.5 : 2.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={isMe ? 1 : 0.88}
                      points={pointsStr}
                    />
                  )}
                  {steps.map((s, sIdx) => (
                    <circle
                      key={s.id}
                      cx={getX(sIdx)}
                      cy={getY(s.standings[voter.voter_id])}
                      r={hoveredStepIdx === sIdx ? 5.5 : isMe ? 4.5 : 3.5}
                      fill={color}
                      stroke="#070B14"
                      strokeWidth="1.5"
                    />
                  ))}
                </g>
              );
            })}

            {steps.map((s, sIdx) => {
              const x = getX(sIdx);
              const showLabel =
                steps.length <= 10 ||
                sIdx === 0 ||
                sIdx === steps.length - 1 ||
                sIdx % Math.ceil(steps.length / 8) === 0;
              const colW = steps.length > 1 ? plotW / (steps.length - 1) : plotW;

              return (
                <g key={s.id}>
                  {showLabel && (
                    <text
                      x={x}
                      y={height - 14}
                      textAnchor="middle"
                      fill={hoveredStepIdx === sIdx ? '#F5C44F' : '#8A9CB8'}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={hoveredStepIdx === sIdx ? '700' : '500'}
                    >
                      {s.short_label}
                    </text>
                  )}
                  <rect
                    x={Math.max(pad.left, x - colW / 2)}
                    y={pad.top}
                    width={colW}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredStepIdx(sIdx)}
                    onMouseLeave={() => setHoveredStepIdx(null)}
                    onClick={() => setHoveredStepIdx(sIdx)}
                    className="cursor-pointer"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {activeStep && (
          <div className="mt-3 rounded-lg border border-line bg-obsidian/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {steps.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activeIdx <= 0}
                      onClick={() => setHoveredStepIdx(Math.max(0, activeIdx - 1))}
                      aria-label="Marco anterior no gráfico"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-stage text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={activeIdx >= steps.length - 1}
                      onClick={() =>
                        setHoveredStepIdx(Math.min(steps.length - 1, activeIdx + 1))
                      }
                      aria-label="Próximo marco no gráfico"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-stage text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <span className="font-bold text-gold-300">{activeStep.label}</span>
              </div>
              <span className="tabular-score font-mono text-[11px] text-ink-dim">
                {activeStep.winner_name ? `Vencedor: ${activeStep.winner_name} · ` : ''}
                {formatStepTime(activeStep.timestamp)}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {visibleVoters
                .slice()
                .sort(
                  (a, b) =>
                    (activeStep.standings[a.voter_id]?.position || 99) -
                    (activeStep.standings[b.voter_id]?.position || 99)
                )
                .map((v) => {
                  const st = activeStep.standings[v.voter_id] || { points: 0, position: 1 };
                  const colorIdx = voters.findIndex((item) => item.voter_id === v.voter_id);
                  const color = LINE_COLORS[colorIdx % LINE_COLORS.length];
                  return (
                    <span
                      key={v.voter_id}
                      className="tabular-score inline-flex items-center gap-1.5 rounded-md border border-line bg-stage px-2.5 py-1 text-xs"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-bold text-ink">{v.nickname}</span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        #{st.position} ({st.points} pts)
                      </span>
                    </span>
                  );
                })}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-ink-dim">Participantes (clique para filtrar):</span>
          {voters.map((v, idx) => {
            const isHidden = hiddenVoters.has(v.voter_id);
            const color = LINE_COLORS[idx % LINE_COLORS.length];
            return (
              <button
                key={v.voter_id}
                type="button"
                aria-pressed={!isHidden}
                onClick={() => toggleVoter(v.voter_id)}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                  isHidden
                    ? 'border-line bg-obsidian text-ink-dim line-through hover:border-line-strong hover:text-ink-muted'
                    : 'border-line-strong bg-panel text-ink hover:border-gold-500/45'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={
                    isHidden
                      ? { backgroundColor: 'transparent', border: `1.5px solid ${color}` }
                      : { backgroundColor: color }
                  }
                />
                <span>{v.nickname}</span>
              </button>
            );
          })}

          {hiddenVoters.size > 0 && (
            <button
              type="button"
              onClick={() => setHiddenVoters(new Set())}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-xs font-bold text-gold-300 transition hover:bg-gold-500/20"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Mostrar todos</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

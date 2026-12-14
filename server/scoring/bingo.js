/**
 * Motor de pontuação dedicado EXCLUSIVAMENTE ao Bingo 5x5 e à Lista de Previsões (máx. 20).
 * Totalmente separado do placar das premiações (Vai Ganhar / Quero / Extras oficiais).
 */

export const BINGO_GRID_SIZE = 5;
export const BINGO_CELL_COUNT = 25;
export const BINGO_CENTER_INDEX = 12;
export const MAX_USER_PREDICTIONS = 20;

export const BINGO_SCORING_RULES = {
  cell_points: 2,
  line_points: 10,
  blackout_bonus: 25,
  prediction_points: 5,
  max_predictions: MAX_USER_PREDICTIONS,
  prediction_milestones: [
    { hits: 5, bonus: 5, label: '5+ previsões' },
    { hits: 10, bonus: 10, label: '10+ previsões' },
    { hits: 15, bonus: 15, label: '15+ previsões' },
    { hits: 20, bonus: 25, label: 'Gabarito 20/20' },
  ],
};

export const BINGO_WINNING_LINES = [
  // 5 linhas horizontais
  { id: 'row-0', type: 'row', label: 'Linha 1', cells: [0, 1, 2, 3, 4] },
  { id: 'row-1', type: 'row', label: 'Linha 2', cells: [5, 6, 7, 8, 9] },
  { id: 'row-2', type: 'row', label: 'Linha 3', cells: [10, 11, 12, 13, 14] },
  { id: 'row-3', type: 'row', label: 'Linha 4', cells: [15, 16, 17, 18, 19] },
  { id: 'row-4', type: 'row', label: 'Linha 5', cells: [20, 21, 22, 23, 24] },
  // 5 colunas verticais
  { id: 'col-0', type: 'col', label: 'Coluna B', cells: [0, 5, 10, 15, 20] },
  { id: 'col-1', type: 'col', label: 'Coluna I', cells: [1, 6, 11, 16, 21] },
  { id: 'col-2', type: 'col', label: 'Coluna N', cells: [2, 7, 12, 17, 22] },
  { id: 'col-3', type: 'col', label: 'Coluna G', cells: [3, 8, 13, 18, 23] },
  { id: 'col-4', type: 'col', label: 'Coluna O', cells: [4, 9, 14, 19, 24] },
  // 2 diagonais
  { id: 'diag-main', type: 'diag', label: 'Diagonal Principal', cells: [0, 6, 12, 18, 24] },
  { id: 'diag-anti', type: 'diag', label: 'Diagonal Secundária', cells: [4, 8, 12, 16, 20] },
];

export function normalizeBingoCells(rawCells = [], centerIsFree = false) {
  const byPos = new Map();
  for (const c of rawCells || []) {
    const pos = Number(c?.position);
    if (Number.isInteger(pos) && pos >= 0 && pos < BINGO_CELL_COUNT) {
      byPos.set(pos, c);
    }
  }

  return Array.from({ length: BINGO_CELL_COUNT }, (_, pos) => {
    const src = byPos.get(pos);
    const isFree = Boolean(centerIsFree) && pos === BINGO_CENTER_INDEX;
    const text = isFree
      ? 'ESPAÇO LIVRE'
      : typeof src?.text === 'string'
        ? src.text.trim()
        : '';
    const isMarked = isFree ? true : Boolean(text) && Boolean(src?.is_marked);

    return {
      position: pos,
      text,
      is_free: isFree,
      is_marked: isMarked,
      marked_at: isMarked ? src?.marked_at || null : null,
    };
  });
}

export function computeUserBingoAndPredictionsScore({
  centerIsFree = false,
  cells = [],
  predictions = [],
}) {
  const normalizedCells = normalizeBingoCells(cells, centerIsFree);

  let filledCellsCount = 0;
  let markedCellsCount = 0;
  const effectiveMarked = new Array(BINGO_CELL_COUNT).fill(false);

  for (const cell of normalizedCells) {
    if (cell.is_free) {
      effectiveMarked[cell.position] = true;
      continue;
    }
    if (cell.text.length > 0) {
      filledCellsCount += 1;
      if (cell.is_marked) {
        markedCellsCount += 1;
        effectiveMarked[cell.position] = true;
      }
    }
  }

  const completedLines = BINGO_WINNING_LINES.filter((line) =>
    line.cells.every((idx) => effectiveMarked[idx])
  );

  const requiredNonFreeForBlackout = centerIsFree ? BINGO_CELL_COUNT - 1 : BINGO_CELL_COUNT;
  const isBlackout =
    markedCellsCount === requiredNonFreeForBlackout &&
    effectiveMarked.every(Boolean);

  const cellPoints = markedCellsCount * BINGO_SCORING_RULES.cell_points;
  const linePoints = completedLines.length * BINGO_SCORING_RULES.line_points;
  const blackoutBonus = isBlackout ? BINGO_SCORING_RULES.blackout_bonus : 0;
  const bingoPoints = cellPoints + linePoints + blackoutBonus;

  const validPredictions = (predictions || [])
    .filter((p) => typeof p?.text === 'string' && p.text.trim().length > 0)
    .slice(0, MAX_USER_PREDICTIONS);

  const predictionsCount = validPredictions.length;
  const predictionsHits = validPredictions.filter((p) => Boolean(p.is_hit)).length;
  const predictionsBasePoints = predictionsHits * BINGO_SCORING_RULES.prediction_points;

  const unlockedMilestones = BINGO_SCORING_RULES.prediction_milestones.filter(
    (m) => predictionsHits >= m.hits
  );
  const predictionsMilestoneBonus = unlockedMilestones.reduce((acc, m) => acc + m.bonus, 0);
  const predictionsPoints = predictionsBasePoints + predictionsMilestoneBonus;

  const totalPoints = bingoPoints + predictionsPoints;

  return {
    filled_cells_count: filledCellsCount,
    total_editable_cells: requiredNonFreeForBlackout,
    marked_cells_count: markedCellsCount,
    cell_points: cellPoints,
    completed_lines: completedLines,
    completed_lines_count: completedLines.length,
    line_points: linePoints,
    is_blackout: isBlackout,
    blackout_bonus: blackoutBonus,
    bingo_points: bingoPoints,
    predictions_count: predictionsCount,
    predictions_hits: predictionsHits,
    predictions_base_points: predictionsBasePoints,
    unlocked_milestones: unlockedMilestones,
    predictions_milestone_bonus: predictionsMilestoneBonus,
    predictions_points: predictionsPoints,
    total_points: totalPoints,
  };
}

function compareBingoEntries(a, b) {
  if (b.total_points !== a.total_points) return b.total_points - a.total_points;
  if (b.completed_lines_count !== a.completed_lines_count) {
    return b.completed_lines_count - a.completed_lines_count;
  }
  if (b.predictions_hits !== a.predictions_hits) {
    return b.predictions_hits - a.predictions_hits;
  }
  if (b.marked_cells_count !== a.marked_cells_count) {
    return b.marked_cells_count - a.marked_cells_count;
  }
  return String(a.username || '').localeCompare(String(b.username || ''), 'pt-BR');
}

function isTiedBingoEntries(a, b) {
  return (
    a.total_points === b.total_points &&
    a.completed_lines_count === b.completed_lines_count &&
    a.predictions_hits === b.predictions_hits &&
    a.marked_cells_count === b.marked_cells_count
  );
}

/**
 * Classifica participantes no placar exclusivo de Bingo & Previsões com empates reais (#1, #1, #3).
 */
export function computeBingoLeaderboard(entries = []) {
  const sorted = [...entries].sort(compareBingoEntries);
  let pos = 1;
  return sorted.map((entry, idx) => {
    if (idx > 0 && !isTiedBingoEntries(sorted[idx - 1], entry)) {
      pos = idx + 1;
    }
    return {
      position: pos,
      ...entry,
    };
  });
}

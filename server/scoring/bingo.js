import { isGotyCategory } from './helpers.js';

/**
 * Motor de pontuação dedicado EXCLUSIVAMENTE ao Bingo 5x5, à Lista de Previsões (máx. 20)
 * e ao Meu TGA Pessoal.
 * Totalmente separado do placar oficial das premiações (Vai Ganhar / Quero / Extras oficiais).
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
  personal_nominee_hit_points: 2,
  personal_winner_hit_points: 5,
  personal_goty_winner_hit_points: 10,
  personal_category_sweep_bonus: 5,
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

export function normalizePersonalTgaMatchName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function computePersonalTgaScore({
  categories = [],
  picks = [],
  officialNominees = [],
} = {}) {
  const effectiveOfficialNominees =
    Array.isArray(officialNominees) && officialNominees.length > 0
      ? officialNominees
      : (categories || []).flatMap((cat) =>
          (cat?.nominees || []).map((nom) => ({
            ...nom,
            category_id: nom.category_id ?? cat.id,
          }))
        );

  const officialByCatId = new Map();
  for (const nom of effectiveOfficialNominees) {
    if (nom?.category_id == null) continue;
    if (!officialByCatId.has(nom.category_id)) {
      officialByCatId.set(nom.category_id, []);
    }
    officialByCatId.get(nom.category_id).push(nom);
  }

  const picksByCatId = new Map();
  let totalPicksCount = 0;
  for (const pick of picks || []) {
    const cleanName = typeof pick?.game_name === 'string' ? pick.game_name.trim() : '';
    if (!cleanName || pick?.category_id == null) continue;
    totalPicksCount += 1;
    if (!picksByCatId.has(pick.category_id)) {
      picksByCatId.set(pick.category_id, []);
    }
    picksByCatId.get(pick.category_id).push(pick);
  }

  const orderedCategories =
    Array.isArray(categories) && categories.length > 0
      ? categories
      : Array.from(picksByCatId.keys()).map((id) => ({ id, name: '' }));

  let filledCategoriesCount = 0;
  let nomineeHitsCount = 0;
  let nomineeHitPoints = 0;
  let winnerHitsCount = 0;
  let winnerHitPoints = 0;
  let gotyWinnerHit = false;
  let sweepCategoriesCount = 0;
  let sweepBonusPoints = 0;
  const categoryBreakdown = [];

  for (const cat of orderedCategories) {
    const catPicks = [...(picksByCatId.get(cat.id) || [])].sort(
      (a, b) => Number(a.slot_position || 0) - Number(b.slot_position || 0)
    );
    if (catPicks.length > 0) {
      filledCategoriesCount += 1;
    }

    const isGoty = Boolean(cat.is_goty) || isGotyCategory(cat.name);
    const maxSlots =
      typeof cat.max_slots === 'number' && cat.max_slots > 0
        ? cat.max_slots
        : isGoty
          ? 6
          : 5;

    const catOfficial = officialByCatId.get(cat.id) || [];
    const officialById = new Map(catOfficial.map((n) => [n.id, n]));
    const officialByNormName = new Map();
    for (const nom of catOfficial) {
      const key = normalizePersonalTgaMatchName(nom.name);
      if (key && !officialByNormName.has(key)) {
        officialByNormName.set(key, nom);
      }
    }

    const usedOfficialIds = new Set();
    const resolvedByPick = new Map();

    // 1ª passada: vínculos explícitos por matched_nominee_id
    for (const pick of catPicks) {
      if (pick.matched_nominee_id != null) {
        const nom = officialById.get(pick.matched_nominee_id);
        if (nom && !usedOfficialIds.has(nom.id)) {
          usedOfficialIds.add(nom.id);
          resolvedByPick.set(pick, {
            nominee: nom,
            isNomineeHit: true,
            isWinnerHit: Boolean(pick.is_predicted_winner) && Boolean(nom.is_winner),
          });
        }
      }
    }

    // 2ª passada: auto-match por nome normalizado (quando não foi ajustado manualmente) ou flags manuais
    for (const pick of catPicks) {
      if (resolvedByPick.has(pick)) continue;

      if (!pick.is_manual_match && catOfficial.length > 0) {
        const key = normalizePersonalTgaMatchName(pick.game_name);
        const nom = key ? officialByNormName.get(key) : null;
        if (nom && !usedOfficialIds.has(nom.id)) {
          usedOfficialIds.add(nom.id);
          resolvedByPick.set(pick, {
            nominee: nom,
            isNomineeHit: true,
            isWinnerHit: Boolean(pick.is_predicted_winner) && Boolean(nom.is_winner),
          });
          continue;
        }
      }

      const manualNomineeHit = Boolean(pick.is_nominee_hit) && pick.matched_nominee_id == null;
      const manualWinnerHit =
        manualNomineeHit && Boolean(pick.is_predicted_winner) && Boolean(pick.is_winner_hit);
      resolvedByPick.set(pick, {
        nominee: null,
        isNomineeHit: manualNomineeHit,
        isWinnerHit: manualWinnerHit,
      });
    }

    let catNomineeHits = 0;
    let catWinnerHit = false;
    for (const res of resolvedByPick.values()) {
      if (res.isNomineeHit) catNomineeHits += 1;
      if (res.isWinnerHit) catWinnerHit = true;
    }

    const requiredForSweep = Math.min(catOfficial.length, maxSlots);
    const isSweep = catOfficial.length >= 2 && usedOfficialIds.size >= requiredForSweep;

    const catNomPoints = catNomineeHits * BINGO_SCORING_RULES.personal_nominee_hit_points;
    const catWinPoints = catWinnerHit
      ? isGoty
        ? BINGO_SCORING_RULES.personal_goty_winner_hit_points
        : BINGO_SCORING_RULES.personal_winner_hit_points
      : 0;
    const catSweepPts = isSweep ? BINGO_SCORING_RULES.personal_category_sweep_bonus : 0;
    const catTotalPoints = catNomPoints + catWinPoints + catSweepPts;

    nomineeHitsCount += catNomineeHits;
    nomineeHitPoints += catNomPoints;
    if (catWinnerHit) {
      winnerHitsCount += 1;
      winnerHitPoints += catWinPoints;
      if (isGoty) gotyWinnerHit = true;
    }
    if (isSweep) {
      sweepCategoriesCount += 1;
      sweepBonusPoints += catSweepPts;
    }

    categoryBreakdown.push({
      category_id: cat.id,
      is_goty: isGoty,
      picks_count: catPicks.length,
      official_count: catOfficial.length,
      nominee_hits_count: catNomineeHits,
      nominee_hit_points: catNomPoints,
      winner_hit: catWinnerHit,
      winner_hit_points: catWinPoints,
      is_sweep: isSweep,
      sweep_bonus_points: catSweepPts,
      points: catTotalPoints,
    });
  }

  const personalTgaPoints = nomineeHitPoints + winnerHitPoints + sweepBonusPoints;

  return {
    picks_count: totalPicksCount,
    filled_categories_count: filledCategoriesCount,
    nominee_hits_count: nomineeHitsCount,
    nominee_hit_points: nomineeHitPoints,
    winner_hits_count: winnerHitsCount,
    goty_winner_hit: gotyWinnerHit,
    winner_hit_points: winnerHitPoints,
    sweep_categories_count: sweepCategoriesCount,
    sweep_bonus_points: sweepBonusPoints,
    personal_tga_points: personalTgaPoints,
    category_breakdown: categoryBreakdown,
  };
}

export function computeUserBingoAndPredictionsScore({
  centerIsFree = false,
  cells = [],
  predictions = [],
  personalTgaScore = null,
  personalCategories = [],
  personalPicks = [],
  officialNominees = [],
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

  const personalScore =
    personalTgaScore ||
    computePersonalTgaScore({
      categories: personalCategories,
      picks: personalPicks,
      officialNominees,
    });
  const personalTgaPoints = personalScore.personal_tga_points || 0;

  const totalPoints = bingoPoints + predictionsPoints + personalTgaPoints;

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
    personal_tga_picks_count: personalScore.picks_count || 0,
    personal_tga_nominee_hits: personalScore.nominee_hits_count || 0,
    personal_tga_nominee_points: personalScore.nominee_hit_points || 0,
    personal_tga_winner_hits: personalScore.winner_hits_count || 0,
    personal_tga_goty_winner_hit: Boolean(personalScore.goty_winner_hit),
    personal_tga_winner_points: personalScore.winner_hit_points || 0,
    personal_tga_sweeps_count: personalScore.sweep_categories_count || 0,
    personal_tga_sweep_bonus: personalScore.sweep_bonus_points || 0,
    personal_tga_points: personalTgaPoints,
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
  if ((b.personal_tga_winner_hits || 0) !== (a.personal_tga_winner_hits || 0)) {
    return (b.personal_tga_winner_hits || 0) - (a.personal_tga_winner_hits || 0);
  }
  if ((b.personal_tga_nominee_hits || 0) !== (a.personal_tga_nominee_hits || 0)) {
    return (b.personal_tga_nominee_hits || 0) - (a.personal_tga_nominee_hits || 0);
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
    (a.personal_tga_winner_hits || 0) === (b.personal_tga_winner_hits || 0) &&
    (a.personal_tga_nominee_hits || 0) === (b.personal_tga_nominee_hits || 0) &&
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

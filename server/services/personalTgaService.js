import { formatEdition } from '../lib/mappers.js';
import { isGotyCategory } from '../scoring/helpers.js';
import {
  getEditionCategoriesAndNominees,
  listAllEditionsSummary,
} from './editionService.js';

export const PERSONAL_TGA_DEFAULT_SLOTS = 5;
export const PERSONAL_TGA_GOTY_SLOTS = 6;
export const PERSONAL_TGA_MAX_GAME_NAME_LENGTH = 120;

export function getCategoryMaxSlots(category) {
  const name = typeof category === 'string' ? category : category?.name;
  return isGotyCategory(name) ? PERSONAL_TGA_GOTY_SLOTS : PERSONAL_TGA_DEFAULT_SLOTS;
}

export function normalizeGameKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function evaluatePersonalTgaPermissions(edition, nowMs = Date.now()) {
  if (!edition || edition.is_finished || edition.is_archive) {
    const hasReveal = Boolean(
      edition?.nominees_reveal_at && !Number.isNaN(new Date(edition.nominees_reveal_at).getTime())
    );
    return {
      can_edit: false,
      can_mark_hits: false,
      nominees_reveal_at: edition?.nominees_reveal_at || null,
      deadline_at: hasReveal ? edition.nominees_reveal_at : edition?.voting_start || null,
      deadline_source: hasReveal ? 'nominees_reveal_at' : 'voting_start',
      lock_reason: !edition ? 'not_found' : edition.is_archive ? 'archive' : 'finished',
    };
  }

  const revealMs = edition.nominees_reveal_at
    ? new Date(edition.nominees_reveal_at).getTime()
    : Number.NaN;
  const hasExplicitReveal = Number.isFinite(revealMs);

  const deadlineAt = hasExplicitReveal ? edition.nominees_reveal_at : edition.voting_start || null;
  const deadlineMs = hasExplicitReveal
    ? revealMs
    : deadlineAt
      ? new Date(deadlineAt).getTime()
      : Number.NaN;
  const deadlineSource = hasExplicitReveal ? 'nominees_reveal_at' : 'voting_start';

  const canEdit = Number.isFinite(deadlineMs) ? nowMs < deadlineMs : false;
  const canMarkHits = !canEdit;

  return {
    can_edit: canEdit,
    can_mark_hits: canMarkHits,
    nominees_reveal_at: hasExplicitReveal ? edition.nominees_reveal_at : null,
    deadline_at: deadlineAt,
    deadline_source: deadlineSource,
    lock_reason: canEdit ? null : 'deadline_passed',
  };
}

export function formatPersonalTgaPick(row) {
  return {
    id: row.id,
    edition_id: row.edition_id,
    user_id: row.user_id,
    category_id: row.category_id,
    slot_position: Number(row.slot_position),
    game_name: row.game_name,
    is_predicted_winner: Boolean(row.is_predicted_winner),
    matched_nominee_id: row.matched_nominee_id ?? null,
    is_nominee_hit: Boolean(row.is_nominee_hit),
    is_winner_hit: Boolean(row.is_winner_hit),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function listEditionGameSuggestions(db, editionId) {
  const rows = db
    .prepare('SELECT game_name FROM user_personal_tga_picks WHERE edition_id = ?')
    .all(editionId);

  const byKey = new Map();
  for (const row of rows) {
    const clean = typeof row.game_name === 'string' ? row.game_name.trim() : '';
    if (!clean) continue;
    const key = normalizeGameKey(clean);
    if (!key) continue;

    let entry = byKey.get(key);
    if (!entry) {
      entry = { total: 0, variants: new Map() };
      byKey.set(key, entry);
    }
    entry.total += 1;
    entry.variants.set(clean, (entry.variants.get(clean) || 0) + 1);
  }

  return Array.from(byKey.values())
    .map((entry) => {
      let bestName = '';
      let bestCount = -1;
      for (const [variant, count] of entry.variants.entries()) {
        if (
          count > bestCount ||
          (count === bestCount && variant.localeCompare(bestName, 'pt-BR') < 0)
        ) {
          bestName = variant;
          bestCount = count;
        }
      }
      return { name: bestName, total: entry.total };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'))
    .map((item) => item.name);
}

export function summarizePersonalTgaPicks(categories = [], picks = []) {
  const picksByCat = new Map();
  let nomineeHitsCount = 0;
  let winnerHitsCount = 0;

  for (const pick of picks) {
    if (!picksByCat.has(pick.category_id)) picksByCat.set(pick.category_id, []);
    picksByCat.get(pick.category_id).push(pick);
    if (pick.is_nominee_hit) nomineeHitsCount += 1;
    if (pick.is_winner_hit) winnerHitsCount += 1;
  }

  let filledCategoriesCount = 0;
  let completeCategoriesCount = 0;
  let categoriesWithWinnerCount = 0;

  for (const cat of categories) {
    const catPicks = picksByCat.get(cat.id) || [];
    if (catPicks.length > 0) {
      filledCategoriesCount += 1;
    }
    const maxSlots = getCategoryMaxSlots(cat);
    if (catPicks.length >= maxSlots) {
      completeCategoriesCount += 1;
    }
    if (catPicks.some((p) => p.is_predicted_winner)) {
      categoriesWithWinnerCount += 1;
    }
  }

  return {
    total_categories: categories.length,
    filled_categories_count: filledCategoriesCount,
    complete_categories_count: completeCategoriesCount,
    categories_with_winner_count: categoriesWithWinnerCount,
    total_picks_count: picks.length,
    nominee_hits_count: nomineeHitsCount,
    winner_hits_count: winnerHitsCount,
    personal_tga_points: 0,
  };
}

export function validateAndNormalizePersonalTgaInput(body, categories = []) {
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  let rawPicks = null;
  if (Array.isArray(body?.picks)) {
    rawPicks = body.picks;
  } else if (Array.isArray(body?.categories)) {
    rawPicks = [];
    for (const catEntry of body.categories) {
      const catId = Number(catEntry?.category_id);
      if (!Number.isInteger(catId) || !categoryById.has(catId)) {
        return { error: 'Categoria inválida para esta edição.', picks: [] };
      }
      const entryPicks = Array.isArray(catEntry?.picks) ? catEntry.picks : [];
      entryPicks.forEach((p, idx) => {
        rawPicks.push({
          category_id: catId,
          slot_position: p?.slot_position !== undefined ? p.slot_position : idx,
          game_name: p?.game_name,
          is_predicted_winner: p?.is_predicted_winner,
        });
      });
    }
  }

  if (!rawPicks) {
    return {
      error: 'Envie uma lista válida de palpites em "picks" ou "categories".',
      picks: [],
    };
  }

  const seenSlotByCat = new Map();
  const seenGameByCat = new Map();
  const winnerCountByCat = new Map();
  const normalized = [];

  for (const item of rawPicks) {
    const categoryId = Number(item?.category_id);
    const category = Number.isInteger(categoryId) ? categoryById.get(categoryId) : null;
    if (!category) {
      return { error: 'Categoria inválida para esta edição.', picks: [] };
    }

    const maxSlots = getCategoryMaxSlots(category);
    const slotPosition = Number(item?.slot_position);
    if (!Number.isInteger(slotPosition) || slotPosition < 0 || slotPosition >= maxSlots) {
      return {
        error: `A categoria "${category.name}" aceita no máximo ${maxSlots} indicados (slots 0 a ${maxSlots - 1}).`,
        picks: [],
      };
    }

    if (!seenSlotByCat.has(categoryId)) seenSlotByCat.set(categoryId, new Set());
    const catSlots = seenSlotByCat.get(categoryId);
    if (catSlots.has(slotPosition)) {
      return {
        error: `Posição de slot duplicada na categoria "${category.name}".`,
        picks: [],
      };
    }
    catSlots.add(slotPosition);

    const gameName =
      typeof item?.game_name === 'string'
        ? item.game_name.trim().slice(0, PERSONAL_TGA_MAX_GAME_NAME_LENGTH)
        : '';
    const isPredictedWinner = Boolean(item?.is_predicted_winner);

    if (!gameName) {
      if (isPredictedWinner) {
        return {
          error: `Não é possível marcar um slot vazio como vencedor previsto em "${category.name}".`,
          picks: [],
        };
      }
      continue;
    }

    const gameKey = normalizeGameKey(gameName);
    if (!seenGameByCat.has(categoryId)) seenGameByCat.set(categoryId, new Set());
    const catGames = seenGameByCat.get(categoryId);
    if (catGames.has(gameKey)) {
      return {
        error: `Não repita o mesmo jogo ("${gameName}") na categoria "${category.name}".`,
        picks: [],
      };
    }
    catGames.add(gameKey);

    if (isPredictedWinner) {
      const nextCount = (winnerCountByCat.get(categoryId) || 0) + 1;
      if (nextCount > 1) {
        return {
          error: `Escolha no máximo 1 vencedor previsto na categoria "${category.name}".`,
          picks: [],
        };
      }
      winnerCountByCat.set(categoryId, nextCount);
    }

    normalized.push({
      category_id: categoryId,
      slot_position: slotPosition,
      game_name: gameName,
      is_predicted_winner: isPredictedWinner,
    });
  }

  return { error: null, picks: normalized };
}

export function loadUserPersonalTgaPayload(db, edition, userId = null) {
  const permissions = evaluatePersonalTgaPermissions(edition);
  const { enrichedCategories } = getEditionCategoriesAndNominees(db, edition.id);

  const categories = enrichedCategories.map((cat) => ({
    ...cat,
    max_slots: getCategoryMaxSlots(cat),
    is_goty: isGotyCategory(cat.name),
  }));

  const myPicks = userId
    ? db
        .prepare(
          `SELECT * FROM user_personal_tga_picks
           WHERE edition_id = ? AND user_id = ?
           ORDER BY category_id ASC, slot_position ASC`
        )
        .all(edition.id, userId)
        .map(formatPersonalTgaPick)
    : [];

  const gameSuggestions = listEditionGameSuggestions(db, edition.id);
  const summary = summarizePersonalTgaPicks(categories, myPicks);

  return {
    edition: formatEdition(edition),
    editions: listAllEditionsSummary(db),
    ...permissions,
    categories,
    my_picks: myPicks,
    game_suggestions: gameSuggestions,
    summary,
  };
}

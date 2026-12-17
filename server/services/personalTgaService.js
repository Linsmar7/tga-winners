import { formatEdition } from '../lib/mappers.js';
import {
  BINGO_SCORING_RULES,
  computePersonalTgaScore,
  normalizePersonalTgaMatchName,
} from '../scoring/bingo.js';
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
    is_manual_match: Boolean(row.is_manual_match),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Sincroniza auto-match por nome normalizado e recalcula is_nominee_hit / is_winner_hit
 * para os palpites do Meu TGA Pessoal de uma edição (ou de um usuário/categoria).
 * Respeita ajustes manuais (is_manual_match = 1), mantendo is_winner_hit sincronizado
 * automaticamente quando o admin marca/troca o vencedor oficial da categoria.
 */
export function syncEditionPersonalTgaMatches(
  db,
  editionId,
  { userId = null, categoryId = null } = {}
) {
  const edition = db
    .prepare('SELECT id, is_archive, is_finished FROM editions WHERE id = ? LIMIT 1')
    .get(editionId);
  if (!edition || edition.is_archive || edition.is_finished) {
    return { updated: 0 };
  }

  const pickWhere = ['edition_id = ?'];
  const pickParams = [editionId];
  if (userId != null) {
    pickWhere.push('user_id = ?');
    pickParams.push(userId);
  }
  if (categoryId != null) {
    pickWhere.push('category_id = ?');
    pickParams.push(categoryId);
  }

  const picks = db
    .prepare(
      `SELECT * FROM user_personal_tga_picks
       WHERE ${pickWhere.join(' AND ')}
       ORDER BY user_id ASC, category_id ASC, slot_position ASC`
    )
    .all(...pickParams);

  if (picks.length === 0) {
    return { updated: 0 };
  }

  const nominees =
    categoryId != null
      ? db
          .prepare('SELECT id, category_id, name, is_winner FROM nominees WHERE category_id = ? ORDER BY id ASC')
          .all(categoryId)
      : db
          .prepare(
            `SELECT n.id, n.category_id, n.name, n.is_winner
             FROM nominees n
             INNER JOIN categories c ON c.id = n.category_id
             WHERE c.edition_id = ?
             ORDER BY n.category_id ASC, n.id ASC`
          )
          .all(editionId);

  const officialByCatId = new Map();
  for (const nom of nominees) {
    if (!officialByCatId.has(nom.category_id)) {
      officialByCatId.set(nom.category_id, {
        byId: new Map(),
        byNormName: new Map(),
      });
    }
    const bucket = officialByCatId.get(nom.category_id);
    bucket.byId.set(nom.id, nom);
    const key = normalizePersonalTgaMatchName(nom.name);
    if (key && !bucket.byNormName.has(key)) {
      bucket.byNormName.set(key, nom);
    }
  }

  const picksByUserCat = new Map();
  for (const pick of picks) {
    const groupKey = `${pick.user_id}:${pick.category_id}`;
    if (!picksByUserCat.has(groupKey)) picksByUserCat.set(groupKey, []);
    picksByUserCat.get(groupKey).push(pick);
  }

  const updates = [];

  for (const groupPicks of picksByUserCat.values()) {
    const catId = groupPicks[0].category_id;
    const catOfficial = officialByCatId.get(catId) || {
      byId: new Map(),
      byNormName: new Map(),
    };
    const usedOfficialIds = new Set();
    const planned = new Map();

    // 1ª passada: preserva vínculos válidos existentes e sincroniza vencedor oficial
    for (const pick of groupPicks) {
      if (pick.matched_nominee_id != null) {
        const nom = catOfficial.byId.get(pick.matched_nominee_id);
        if (nom && !usedOfficialIds.has(nom.id)) {
          usedOfficialIds.add(nom.id);
          planned.set(pick.id, {
            matched_nominee_id: nom.id,
            is_nominee_hit: 1,
            is_winner_hit: pick.is_predicted_winner && nom.is_winner ? 1 : 0,
            is_manual_match: pick.is_manual_match ? 1 : 0,
          });
        } else {
          // Indicado vinculado foi removido ou duplicado
          planned.set(pick.id, {
            matched_nominee_id: null,
            is_nominee_hit: 0,
            is_winner_hit: 0,
            is_manual_match: 0,
          });
        }
      }
    }

    // 2ª passada: auto-match por nome normalizado para palpites não ajustados manualmente
    for (const pick of groupPicks) {
      if (planned.has(pick.id)) continue;

      if (pick.is_manual_match) {
        const nextHit = pick.is_nominee_hit ? 1 : 0;
        const nextWin = nextHit && pick.is_predicted_winner && pick.is_winner_hit ? 1 : 0;
        planned.set(pick.id, {
          matched_nominee_id: null,
          is_nominee_hit: nextHit,
          is_winner_hit: nextWin,
          is_manual_match: 1,
        });
        continue;
      }

      const key = normalizePersonalTgaMatchName(pick.game_name);
      const nom = key ? catOfficial.byNormName.get(key) : null;
      if (nom && !usedOfficialIds.has(nom.id)) {
        usedOfficialIds.add(nom.id);
        planned.set(pick.id, {
          matched_nominee_id: nom.id,
          is_nominee_hit: 1,
          is_winner_hit: pick.is_predicted_winner && nom.is_winner ? 1 : 0,
          is_manual_match: 0,
        });
      } else {
        planned.set(pick.id, {
          matched_nominee_id: null,
          is_nominee_hit: 0,
          is_winner_hit: 0,
          is_manual_match: 0,
        });
      }
    }

    for (const pick of groupPicks) {
      const next = planned.get(pick.id);
      if (!next) continue;
      if (
        (pick.matched_nominee_id ?? null) !== next.matched_nominee_id ||
        Number(pick.is_nominee_hit) !== next.is_nominee_hit ||
        Number(pick.is_winner_hit) !== next.is_winner_hit ||
        Number(pick.is_manual_match || 0) !== next.is_manual_match
      ) {
        updates.push({ id: pick.id, ...next });
      }
    }
  }

  if (updates.length > 0) {
    const stmt = db.prepare(
      `UPDATE user_personal_tga_picks
       SET matched_nominee_id = ?, is_nominee_hit = ?, is_winner_hit = ?, is_manual_match = ?
       WHERE id = ?`
    );
    db.transaction(() => {
      for (const u of updates) {
        stmt.run(u.matched_nominee_id, u.is_nominee_hit, u.is_winner_hit, u.is_manual_match, u.id);
      }
    })();
  }

  return { updated: updates.length };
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

export function summarizePersonalTgaPicks(categories = [], picks = [], officialNominees = []) {
  const picksByCat = new Map();
  for (const pick of picks) {
    if (!picksByCat.has(pick.category_id)) picksByCat.set(pick.category_id, []);
    picksByCat.get(pick.category_id).push(pick);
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

  const score = computePersonalTgaScore({
    categories,
    picks,
    officialNominees,
  });

  return {
    total_categories: categories.length,
    filled_categories_count: filledCategoriesCount,
    complete_categories_count: completeCategoriesCount,
    categories_with_winner_count: categoriesWithWinnerCount,
    total_picks_count: picks.length,
    nominee_hits_count: score.nominee_hits_count,
    nominee_hit_points: score.nominee_hit_points,
    winner_hits_count: score.winner_hits_count,
    winner_hit_points: score.winner_hit_points,
    goty_winner_hit: score.goty_winner_hit,
    sweep_categories_count: score.sweep_categories_count,
    sweep_bonus_points: score.sweep_bonus_points,
    personal_tga_points: score.personal_tga_points,
    category_breakdown: score.category_breakdown,
  };
}

export function buildPersonalTgaCategoryView({
  categories = [],
  picks = [],
  officialNominees = [],
} = {}) {
  const normalizedCategories = (categories || []).map((cat) => ({
    ...cat,
    max_slots: getCategoryMaxSlots(cat),
    is_goty: Boolean(cat.is_goty) || isGotyCategory(cat.name),
  }));

  const effectiveOfficialNominees =
    Array.isArray(officialNominees) && officialNominees.length > 0
      ? officialNominees
      : normalizedCategories.flatMap((cat) =>
          (cat.nominees || []).map((nom) => ({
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
  for (const pick of picks || []) {
    const cleanName = typeof pick?.game_name === 'string' ? pick.game_name.trim() : '';
    if (!cleanName || pick?.category_id == null) continue;
    if (!picksByCatId.has(pick.category_id)) {
      picksByCatId.set(pick.category_id, []);
    }
    picksByCatId.get(pick.category_id).push(pick);
  }

  const summary = summarizePersonalTgaPicks(
    normalizedCategories,
    picks,
    effectiveOfficialNominees
  );
  const breakdownByCatId = new Map(
    (summary.category_breakdown || []).map((item) => [item.category_id, item])
  );

  const viewCategories = normalizedCategories.map((cat) => {
    const catPicks = [...(picksByCatId.get(cat.id) || [])].sort(
      (a, b) => Number(a.slot_position || 0) - Number(b.slot_position || 0)
    );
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

    const breakdown = breakdownByCatId.get(cat.id) || null;
    const winnerBonus = cat.is_goty
      ? BINGO_SCORING_RULES.personal_goty_winner_hit_points
      : BINGO_SCORING_RULES.personal_winner_hit_points;

    const resolvedPicks = catPicks.map((pick) => {
      const resolved = resolvedByPick.get(pick) || {
        nominee: null,
        isNomineeHit: false,
        isWinnerHit: false,
      };
      const points =
        (resolved.isNomineeHit ? BINGO_SCORING_RULES.personal_nominee_hit_points : 0) +
        (resolved.isWinnerHit ? winnerBonus : 0);

      return {
        id: pick.id ?? null,
        category_id: pick.category_id,
        slot_position: Number(pick.slot_position),
        game_name: pick.game_name,
        is_predicted_winner: Boolean(pick.is_predicted_winner),
        matched_nominee_id: resolved.nominee ? resolved.nominee.id : null,
        matched_nominee_name: resolved.nominee ? resolved.nominee.name : null,
        is_nominee_hit: resolved.isNomineeHit,
        is_winner_hit: resolved.isWinnerHit,
        is_manual_match: Boolean(pick.is_manual_match),
        points,
      };
    });

    return {
      id: cat.id,
      name: cat.name,
      display_order: cat.display_order ?? 0,
      is_goty: cat.is_goty,
      max_slots: cat.max_slots,
      official_nominees_count: catOfficial.length,
      official_winners: catOfficial
        .filter((n) => Boolean(n.is_winner))
        .map((n) => ({ id: n.id, name: n.name })),
      picks: resolvedPicks,
      nominee_hits_count: breakdown?.nominee_hits_count || 0,
      winner_hit: Boolean(breakdown?.winner_hit),
      is_sweep: Boolean(breakdown?.is_sweep),
      points: breakdown?.points || 0,
    };
  });

  return {
    summary,
    categories: viewCategories,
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
  if (userId && !edition.is_archive && !edition.is_finished) {
    syncEditionPersonalTgaMatches(db, edition.id, { userId });
  }

  const permissions = evaluatePersonalTgaPermissions(edition);
  const { enrichedCategories } = getEditionCategoriesAndNominees(db, edition.id);

  const categories = enrichedCategories.map((cat) => ({
    ...cat,
    max_slots: getCategoryMaxSlots(cat),
    is_goty: isGotyCategory(cat.name),
  }));

  const officialNominees = categories.flatMap((cat) =>
    (cat.nominees || []).map((nom) => ({
      ...nom,
      category_id: nom.category_id ?? cat.id,
    }))
  );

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
  const summary = summarizePersonalTgaPicks(categories, myPicks, officialNominees);

  return {
    edition: formatEdition(edition),
    editions: listAllEditionsSummary(db),
    rules: BINGO_SCORING_RULES,
    ...permissions,
    categories,
    my_picks: myPicks,
    game_suggestions: gameSuggestions,
    summary,
  };
}

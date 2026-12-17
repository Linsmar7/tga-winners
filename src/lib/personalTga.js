export const PERSONAL_TGA_MAX_GAME_NAME_LENGTH = 120;
export const PERSONAL_TGA_URGENT_MS = 10 * 60 * 1000;

export function normalizeGameKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeMatchName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function getCategoryMaxSlots(category) {
  if (typeof category?.max_slots === 'number' && category.max_slots > 0) {
    return category.max_slots;
  }
  const name = String(category?.name || '').trim().toLowerCase();
  return name === 'game of the year' || category?.is_goty ? 6 : 5;
}

export function buildPersonalTgaSlotsMap(categories = [], picks = []) {
  const picksByCatAndSlot = new Map();
  for (const pick of picks || []) {
    picksByCatAndSlot.set(`${pick.category_id}:${pick.slot_position}`, pick);
  }

  const map = {};
  for (const cat of categories || []) {
    const maxSlots = getCategoryMaxSlots(cat);
    const slots = [];
    for (let pos = 0; pos < maxSlots; pos += 1) {
      const existing = picksByCatAndSlot.get(`${cat.id}:${pos}`);
      slots.push({
        id: existing?.id ?? null,
        slot_position: pos,
        game_name: existing?.game_name || '',
        is_predicted_winner: Boolean(existing?.is_predicted_winner && existing?.game_name?.trim()),
        matched_nominee_id: existing?.matched_nominee_id ?? null,
        is_nominee_hit: Boolean(existing?.is_nominee_hit),
        is_winner_hit: Boolean(existing?.is_winner_hit),
        is_manual_match: Boolean(existing?.is_manual_match),
      });
    }
    map[cat.id] = slots;
  }

  return map;
}

export function flattenPersonalTgaSlots(categories = [], slotsByCategory = {}) {
  const picks = [];
  for (const cat of categories || []) {
    const slots = slotsByCategory[cat.id] || [];
    for (const slot of slots) {
      const cleanName = String(slot?.game_name || '')
        .trim()
        .slice(0, PERSONAL_TGA_MAX_GAME_NAME_LENGTH);
      if (!cleanName) continue;
      picks.push({
        category_id: cat.id,
        slot_position: slot.slot_position,
        game_name: cleanName,
        is_predicted_winner: Boolean(slot.is_predicted_winner),
      });
    }
  }
  return picks;
}

export function findCategoryDuplicateKeys(slots = []) {
  const counts = new Map();
  for (const slot of slots) {
    const key = normalizeGameKey(slot?.game_name);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const duplicates = new Set();
  for (const [key, count] of counts.entries()) {
    if (count > 1) duplicates.add(key);
  }
  return duplicates;
}

export function getCategoryStatus(category, slots = []) {
  const maxSlots = getCategoryMaxSlots(category);
  let filledCount = 0;
  let hasWinner = false;

  for (const slot of slots) {
    if (String(slot?.game_name || '').trim()) {
      filledCount += 1;
      if (slot.is_predicted_winner) hasWinner = true;
    }
  }

  const duplicateKeys = findCategoryDuplicateKeys(slots);
  const hasDuplicates = duplicateKeys.size > 0;
  const isFilled = filledCount > 0;
  const isSlotsFull = filledCount >= maxSlots;
  const isComplete = isSlotsFull && hasWinner && !hasDuplicates;

  return {
    maxSlots,
    filledCount,
    hasWinner,
    duplicateKeys,
    hasDuplicates,
    isFilled,
    isSlotsFull,
    isComplete,
  };
}

export function computePersonalTgaClientSummary(categories = [], slotsByCategory = {}) {
  let filledCategories = 0;
  let completeCategories = 0;
  let categoriesWithWinner = 0;
  let totalPicks = 0;
  let categoriesWithDuplicates = 0;

  for (const cat of categories || []) {
    const slots = slotsByCategory[cat.id] || [];
    const status = getCategoryStatus(cat, slots);
    if (status.isFilled) filledCategories += 1;
    if (status.isComplete) completeCategories += 1;
    if (status.hasWinner) categoriesWithWinner += 1;
    if (status.hasDuplicates) categoriesWithDuplicates += 1;
    totalPicks += status.filledCount;
  }

  const totalCategories = (categories || []).length;
  const progressPct =
    totalCategories > 0 ? Math.round((filledCategories / totalCategories) * 100) : 0;

  return {
    totalCategories,
    filledCategories,
    completeCategories,
    categoriesWithWinner,
    totalPicks,
    categoriesWithDuplicates,
    progressPct,
  };
}

export function mergeGameSuggestions(serverSuggestions = [], slotsByCategory = {}) {
  const byKey = new Map();

  const register = (rawName, weight = 1) => {
    const clean = String(rawName || '').trim();
    if (!clean) return;
    const key = normalizeGameKey(clean);
    if (!key) return;

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { name: clean, score: weight });
    } else {
      existing.score += weight;
    }
  };

  // Prioritize games the user already typed in this session across categories
  for (const slots of Object.values(slotsByCategory || {})) {
    for (const slot of slots || []) {
      register(slot?.game_name, 3);
    }
  }

  // Merge group-wide suggestions returned by the server
  for (const suggestion of serverSuggestions || []) {
    register(suggestion, 1);
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'pt-BR'))
    .map((entry) => entry.name);
}

export function filterGameSuggestions({
  allSuggestions = [],
  query = '',
  excludedKeys = new Set(),
  limit = 8,
}) {
  const normQuery = normalizeGameKey(query);
  const results = [];

  for (const suggestion of allSuggestions) {
    const key = normalizeGameKey(suggestion);
    if (!key || excludedKeys.has(key)) continue;
    if (normQuery && !key.includes(normQuery)) continue;
    // Skip exact identical string to what's already typed
    if (normQuery && key === normQuery) continue;
    results.push(suggestion);
    if (results.length >= limit) break;
  }

  return results;
}

export function formatDeadlineCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatDateTimePtBr(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function findOfficialNomineeMatch(pick, officialNominees = []) {
  if (!pick || !Array.isArray(officialNominees) || officialNominees.length === 0) {
    return null;
  }
  if (pick.matched_nominee_id != null) {
    const byId = officialNominees.find((n) => n.id === pick.matched_nominee_id);
    if (byId) return byId;
  }
  if (pick.is_manual_match) {
    return null;
  }
  const pickKey = normalizeMatchName(pick.game_name);
  if (!pickKey) return null;
  return officialNominees.find((n) => normalizeMatchName(n.name) === pickKey) || null;
}

function isGotyCategoryClient(category) {
  if (category?.is_goty) return true;
  return normalizeGameKey(category?.name) === 'game of the year';
}

export function formatPersonalTgaForClipboard({
  year,
  username,
  categories = [],
  slotsByCategory = null,
  summary = null,
} = {}) {
  const breakdownByCatId = new Map(
    (summary?.category_breakdown || []).map((item) => [item.category_id, item])
  );

  const normalizedEntries = (categories || []).map((cat) => {
    const rawPicks = slotsByCategory
      ? slotsByCategory[cat.id] || []
      : cat.picks || [];
    const officialNominees = Array.isArray(cat.nominees) ? cat.nominees : [];

    const filledPicks = rawPicks
      .filter((p) => String(p?.game_name || '').trim().length > 0)
      .sort((a, b) => Number(a.slot_position || 0) - Number(b.slot_position || 0))
      .map((pick) => {
        const match =
          officialNominees.length > 0 ? findOfficialNomineeMatch(pick, officialNominees) : null;
        const isNomineeHit = Boolean(pick.is_nominee_hit || match);
        const isWinnerHit = Boolean(
          pick.is_winner_hit || (pick.is_predicted_winner && match?.is_winner)
        );
        return {
          game_name: String(pick.game_name).trim(),
          is_predicted_winner: Boolean(pick.is_predicted_winner),
          is_nominee_hit: isNomineeHit,
          is_winner_hit: isWinnerHit,
        };
      });

    const catBreakdown = breakdownByCatId.get(cat.id) || null;
    const isSweep = Boolean(cat.is_sweep || catBreakdown?.is_sweep);

    return {
      id: cat.id,
      name: cat.name,
      isGoty: isGotyCategoryClient(cat),
      picks: filledPicks,
      isSweep,
    };
  });

  const filledEntries = normalizedEntries.filter((entry) => entry.picks.length > 0);
  const totalCategories = normalizedEntries.length;
  const totalPicks = filledEntries.reduce((acc, e) => acc + e.picks.length, 0);

  const lines = [
    `🏆 *MEU TGA ${year || ''}*${username ? ` — ${username}` : ''}`.trim(),
  ];

  const statsParts = [
    `${filledEntries.length}/${totalCategories} categoria${totalCategories === 1 ? '' : 's'}`,
    `${totalPicks} palpite${totalPicks === 1 ? '' : 's'}`,
  ];
  lines.push(`📋 ${statsParts.join(' · ')}`);

  const points = Number(summary?.personal_tga_points) || 0;
  const nomineeHits = Number(summary?.nominee_hits_count) || 0;
  const winnerHits = Number(summary?.winner_hits_count) || 0;
  const sweeps = Number(summary?.sweep_categories_count) || 0;

  if (points > 0 || nomineeHits > 0 || winnerHits > 0) {
    const hitParts = [`${nomineeHits} indicado${nomineeHits === 1 ? '' : 's'}`];
    if (winnerHits > 0) {
      hitParts.push(`${winnerHits} vencedor${winnerHits === 1 ? '' : 'es'}`);
    }
    if (sweeps > 0) {
      hitParts.push(`${sweeps} gabarito${sweeps === 1 ? '' : 's'}`);
    }
    lines.push(`🎯 Placar Meu TGA: ${points} pts (${hitParts.join(' · ')})`);
  }

  if (filledEntries.length === 0) {
    lines.push('', 'Nenhum palpite preenchido ainda.');
    return lines.join('\n');
  }

  const gotyEntry = filledEntries.find((e) => e.isGoty) || null;
  const otherEntries = filledEntries.filter((e) => e !== gotyEntry);

  const formatPickTag = (pick) => {
    if (pick.is_winner_hit) return `${pick.game_name} 🏆`;
    if (pick.is_predicted_winner && pick.is_nominee_hit) return `${pick.game_name} 👑 ✅`;
    if (pick.is_predicted_winner) return `${pick.game_name} 👑`;
    if (pick.is_nominee_hit) return `${pick.game_name} ✅`;
    return pick.game_name;
  };

  if (gotyEntry) {
    const gotyWinner = gotyEntry.picks.find((p) => p.is_predicted_winner);
    lines.push('', `👑 *DESTAQUE — ${gotyEntry.name.toUpperCase()}*`);
    if (gotyWinner) {
      lines.push(
        `Vencedor previsto: *${gotyWinner.game_name}*${gotyWinner.is_winner_hit ? ' 🏆 (Cravou!)' : ''}`
      );
    }
    if (gotyEntry.isSweep) {
      lines.push('✨ Gabarito nos indicados!');
    }
    gotyEntry.picks.forEach((pick) => {
      lines.push(`• ${formatPickTag(pick)}`);
    });
  }

  if (otherEntries.length > 0) {
    lines.push('', '📂 *RESUMO DAS CATEGORIAS*');
    for (const entry of otherEntries) {
      const winner = entry.picks.find((p) => p.is_predicted_winner);
      const sweepBadge = entry.isSweep ? ' ✨' : '';
      const header = winner
        ? `*${entry.name}*${sweepBadge} — 👑 *${winner.game_name}*${winner.is_winner_hit ? ' 🏆' : ''}`
        : `*${entry.name}*${sweepBadge}`;
      lines.push(header);
      lines.push(`  Indicados: ${entry.picks.map(formatPickTag).join(', ')}`);
    }
  }

  return lines.join('\n');
}

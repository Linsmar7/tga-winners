import { formatEdition } from '../lib/mappers.js';
import { getEditionPresetForYear } from './editionPresetService.js';
import {
  findEditionByYear,
  getEditionCategoriesAndNominees,
  listArchiveEditionsSummary,
} from './editionService.js';

export function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toLowerCase();
}

function isGotyCategory(name) {
  return String(name || '').trim().toLowerCase() === 'game of the year';
}

function computeTopWinners(categories) {
  const byGame = new Map();

  for (const cat of categories) {
    const seenInCategory = new Set();
    for (const nom of cat.nominees) {
      const key = normalizeSearchText(nom.name);
      if (!key) continue;

      let entry = byGame.get(key);
      if (!entry) {
        entry = {
          name: nom.name,
          description: nom.description || null,
          image_url: nom.image_url || null,
          wins: 0,
          nominations: 0,
          won_goty: false,
        };
        byGame.set(key, entry);
      }

      if (!entry.image_url && nom.image_url) entry.image_url = nom.image_url;
      if (!entry.description && nom.description) entry.description = nom.description;

      if (!seenInCategory.has(key)) {
        entry.nominations += 1;
        seenInCategory.add(key);
      }
      if (nom.is_winner) {
        entry.wins += 1;
        if (isGotyCategory(cat.name)) entry.won_goty = true;
      }
    }
  }

  return Array.from(byGame.values())
    .filter((item) => item.wins > 0)
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        Number(b.won_goty) - Number(a.won_goty) ||
        b.nominations - a.nominations ||
        a.name.localeCompare(b.name, 'pt-BR')
    )
    .slice(0, 6);
}

export function getArchiveEditionDetail(db, yearParam) {
  const edition = findEditionByYear(db, yearParam);
  if (!edition) return null;

  const { enrichedCategories } = getEditionCategoriesAndNominees(db, edition.id);

  const categories = enrichedCategories.map((cat) => {
    const winners = cat.nominees.filter((n) => n.is_winner);
    return {
      ...cat,
      is_goty: isGotyCategory(cat.name),
      winner_ids: winners.map((w) => w.id),
      has_winner: winners.length > 0,
    };
  });

  const decidedCategoriesCount = categories.filter((c) => c.has_winner).length;
  const totalNomineesCount = categories.reduce((sum, c) => sum + c.nominees.length, 0);
  const announcementsCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM announcements WHERE edition_id = ?')
    .get(edition.id).cnt;

  const preset = getEditionPresetForYear(edition.year);
  const gotyCategory = categories.find((c) => c.is_goty) || null;
  const gotyWinner = gotyCategory?.nominees.find((n) => n.is_winner) || null;

  return {
    edition: formatEdition(edition),
    editions: listArchiveEditionsSummary(db),
    categories,
    goty_winner: gotyWinner
      ? {
          id: gotyWinner.id,
          name: gotyWinner.name,
          description: gotyWinner.description,
          image_url: gotyWinner.image_url,
          external_url: gotyWinner.external_url,
        }
      : null,
    source: preset
      ? {
          name: preset.source_name,
          url: preset.source_url,
        }
      : null,
    summary: {
      total_categories: categories.length,
      decided_categories: decidedCategoriesCount,
      total_nominees: totalNomineesCount,
      announcements_count: announcementsCount,
      top_winners: computeTopWinners(categories),
    },
  };
}

export function searchArchiveNominees(db, rawQuery, { limit = 50 } = {}) {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  const normalizedQuery = normalizeSearchText(query);
  const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  if (normalizedQuery.length < 2 || tokens.length === 0) {
    return {
      query,
      min_query_length: 2,
      summary: {
        total_entries: 0,
        total_nominations: 0,
        total_wins: 0,
        years: [],
      },
      truncated: false,
      results: [],
    };
  }

  const rows = db
    .prepare(
      `SELECT
         n.id AS nominee_id,
         n.name AS nominee_name,
         n.description AS nominee_description,
         n.image_url AS nominee_image_url,
         n.external_url AS nominee_external_url,
         n.is_winner AS is_winner,
         c.id AS category_id,
         c.name AS category_name,
         c.display_order AS category_order,
         e.id AS edition_id,
         e.year AS edition_year,
         e.is_archive AS edition_is_archive,
         e.is_finished AS edition_is_finished
       FROM nominees n
       INNER JOIN categories c ON c.id = n.category_id
       INNER JOIN editions e ON e.id = c.edition_id
       WHERE e.is_archive = 1
          OR e.is_finished = 1
          OR EXISTS (
            SELECT 1
            FROM nominees n2
            INNER JOIN categories c2 ON c2.id = n2.category_id
            WHERE c2.edition_id = e.id AND n2.is_winner = 1
          )
       ORDER BY e.year DESC, c.display_order ASC, n.id ASC`
    )
    .all();

  const grouped = new Map();
  const matchedYearsSet = new Set();
  let totalNominations = 0;
  let totalWins = 0;

  for (const row of rows) {
    const normName = normalizeSearchText(row.nominee_name);
    const normDesc = normalizeSearchText(row.nominee_description);
    const combined = `${normName} ${normDesc}`.trim();

    if (!tokens.every((token) => combined.includes(token))) {
      continue;
    }

    const nameMatchesAll = tokens.every((token) => normName.includes(token));
    const exactNameMatch = normName === normalizedQuery;
    const prefixNameMatch = normName.startsWith(normalizedQuery);

    const key = normName || `nominee-${row.nominee_id}`;
    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        key,
        name: row.nominee_name,
        description: row.nominee_description || null,
        image_url: row.nominee_image_url || null,
        external_url: row.nominee_external_url || null,
        match_type: nameMatchesAll ? 'name' : 'description',
        exact_match: exactNameMatch,
        prefix_match: prefixNameMatch,
        total_nominations: 0,
        total_wins: 0,
        won_goty: false,
        goty_years: new Set(),
        latest_year: row.edition_year,
        yearsMap: new Map(),
      };
      grouped.set(key, entry);
    }

    if (nameMatchesAll) entry.match_type = 'name';
    if (exactNameMatch) entry.exact_match = true;
    if (prefixNameMatch) entry.prefix_match = true;
    if (!entry.image_url && row.nominee_image_url) entry.image_url = row.nominee_image_url;
    if (!entry.description && row.nominee_description) entry.description = row.nominee_description;
    if (!entry.external_url && row.nominee_external_url) entry.external_url = row.nominee_external_url;
    if (row.edition_year > entry.latest_year) entry.latest_year = row.edition_year;

    const isWinner = Boolean(row.is_winner);
    const goty = isGotyCategory(row.category_name);

    entry.total_nominations += 1;
    totalNominations += 1;
    matchedYearsSet.add(row.edition_year);

    if (isWinner) {
      entry.total_wins += 1;
      totalWins += 1;
      if (goty) {
        entry.won_goty = true;
        entry.goty_years.add(row.edition_year);
      }
    }

    let yearBucket = entry.yearsMap.get(row.edition_year);
    if (!yearBucket) {
      yearBucket = {
        year: row.edition_year,
        is_archive: Boolean(row.edition_is_archive),
        is_finished: Boolean(row.edition_is_finished),
        nominations_count: 0,
        wins_count: 0,
        categories: [],
      };
      entry.yearsMap.set(row.edition_year, yearBucket);
    }

    yearBucket.nominations_count += 1;
    if (isWinner) yearBucket.wins_count += 1;
    yearBucket.categories.push({
      category_id: row.category_id,
      category_name: row.category_name,
      nominee_id: row.nominee_id,
      is_winner: isWinner,
      is_goty: goty,
    });
  }

  const sortedAll = Array.from(grouped.values())
    .sort(
      (a, b) =>
        Number(b.exact_match) - Number(a.exact_match) ||
        Number(b.match_type === 'name') - Number(a.match_type === 'name') ||
        Number(b.prefix_match) - Number(a.prefix_match) ||
        Number(b.won_goty) - Number(a.won_goty) ||
        b.total_wins - a.total_wins ||
        b.total_nominations - a.total_nominations ||
        b.latest_year - a.latest_year ||
        a.name.localeCompare(b.name, 'pt-BR')
    )
    .map((entry) => ({
      key: entry.key,
      name: entry.name,
      description: entry.description,
      image_url: entry.image_url,
      external_url: entry.external_url,
      match_type: entry.match_type,
      total_nominations: entry.total_nominations,
      total_wins: entry.total_wins,
      won_goty: entry.won_goty,
      goty_years: Array.from(entry.goty_years).sort((a, b) => b - a),
      years: Array.from(entry.yearsMap.values()).sort((a, b) => b.year - a.year),
    }));

  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
  const truncated = sortedAll.length > safeLimit;

  return {
    query,
    min_query_length: 2,
    summary: {
      total_entries: sortedAll.length,
      total_nominations: totalNominations,
      total_wins: totalWins,
      years: Array.from(matchedYearsSet).sort((a, b) => b - a),
    },
    truncated,
    results: sortedAll.slice(0, safeLimit),
  };
}

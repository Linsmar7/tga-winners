import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWeight, sanitizeExternalUrl } from '../lib/mappers.js';
import { seedPresetAnnouncementsForEdition } from './announcementPresetService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_EDITIONS_PRESET_DIR = path.resolve(__dirname, '..', 'presets', 'editions');

const FILE_PATTERN = /^tga-(\d{4})\.json$/;

function defaultHistoricalDates(year, rawEventDate) {
  const parsedEvent = rawEventDate ? new Date(rawEventDate) : null;
  const eventMs =
    parsedEvent && !Number.isNaN(parsedEvent.getTime())
      ? parsedEvent.getTime()
      : Date.UTC(year, 11, 10, 1, 0, 0);

  const votingEndMs = eventMs - 60 * 60 * 1000; // 1h antes do evento
  const votingStartMs = votingEndMs - 21 * 24 * 60 * 60 * 1000; // 21 dias antes

  return {
    voting_start: new Date(votingStartMs).toISOString(),
    voting_end: new Date(votingEndMs).toISOString(),
    event_date: new Date(eventMs).toISOString(),
  };
}

function defaultCategoryWeight(name, rawWeight) {
  if (rawWeight !== undefined && rawWeight !== null) {
    return parseWeight(rawWeight, 5);
  }
  const normalized = String(name || '').trim().toLowerCase();
  if (normalized === 'game of the year') return 10;
  return 5;
}

export function listAvailableEditionPresetYears(presetsDir = DEFAULT_EDITIONS_PRESET_DIR) {
  if (!presetsDir || !fs.existsSync(presetsDir)) return [];

  const entries = fs.readdirSync(presetsDir);
  const years = [];
  for (const name of entries) {
    const match = name.match(FILE_PATTERN);
    if (!match) continue;
    const year = Number(match[1]);
    if (Number.isInteger(year) && year >= 2014 && year <= 2100) {
      years.push(year);
    }
  }
  return years.sort((a, b) => a - b);
}

export function getEditionPresetForYear(year, presetsDir = DEFAULT_EDITIONS_PRESET_DIR) {
  const parsedYear = Number(year);
  if (!Number.isInteger(parsedYear)) return null;

  const filePath = path.join(presetsDir, `tga-${parsedYear}.json`);
  if (!fs.existsSync(filePath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const categories = Array.isArray(raw?.categories) ? raw.categories : [];
    return {
      schema: raw?.schema || 'tga-winners-edition-preset/v1',
      year: Number(raw?.year) || parsedYear,
      event_date: raw?.event_date || null,
      source_name: raw?.source_name || `The Game Awards ${parsedYear}`,
      source_url: sanitizeExternalUrl(raw?.source_url),
      categories,
    };
  } catch {
    return null;
  }
}

export function importPresetEdition(db, preset, { allowUpdateArchive = true, seedAnnouncements = true } = {}) {
  const year = Number(preset?.year);
  if (!Number.isInteger(year) || year < 2014 || year > 2100) {
    return { status: 'invalid', year: preset?.year ?? null };
  }

  const rawCategories = Array.isArray(preset?.categories) ? preset.categories : [];
  const dates = defaultHistoricalDates(year, preset?.event_date);

  const tx = db.transaction(() => {
    const existing = db.prepare('SELECT * FROM editions WHERE year = ?').get(year);

    // Nunca sobrescreve uma edição real de bolão criada pelo grupo
    if (existing && !existing.is_archive) {
      return {
        status: 'skipped_pool',
        year,
        edition_id: existing.id,
        categories_created: 0,
        nominees_created: 0,
        nominees_updated: 0,
      };
    }

    if (existing && !allowUpdateArchive) {
      return {
        status: 'skipped',
        year,
        edition_id: existing.id,
        categories_created: 0,
        nominees_created: 0,
        nominees_updated: 0,
      };
    }

    let editionId;
    let status;

    if (existing) {
      editionId = existing.id;
      status = 'updated';
    } else {
      const info = db
        .prepare(
          `INSERT INTO editions (year, voting_start, voting_end, event_date, is_finished, is_archive)
           VALUES (?, ?, ?, ?, 1, 1)`
        )
        .run(year, dates.voting_start, dates.voting_end, dates.event_date);
      editionId = Number(info.lastInsertRowid);
      status = 'created';
    }

    const existingCategories = db
      .prepare('SELECT id, name, display_order FROM categories WHERE edition_id = ?')
      .all(editionId);
    const categoryByKey = new Map(
      existingCategories.map((c) => [c.name.trim().toLowerCase(), c])
    );

    let nextOrder =
      existingCategories.reduce((max, c) => Math.max(max, Number(c.display_order) || 0), 0) + 1;

    const insertCategoryStmt = db.prepare(
      'INSERT INTO categories (edition_id, name, display_order, points_weight) VALUES (?, ?, ?, ?)'
    );
    const selectNomineesStmt = db.prepare(
      'SELECT id, name, description, image_url, external_url, is_winner, decided_at FROM nominees WHERE category_id = ?'
    );
    const insertNomineeStmt = db.prepare(
      `INSERT INTO nominees (category_id, name, description, image_url, external_url, is_winner, decided_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const updateNomineeStmt = db.prepare(
      `UPDATE nominees
       SET description = ?, image_url = ?, external_url = ?, is_winner = ?, decided_at = ?
       WHERE id = ?`
    );

    let categoriesCreated = 0;
    let nomineesCreated = 0;
    let nomineesUpdated = 0;
    const baseEventMs = new Date(dates.event_date).getTime();

    rawCategories.forEach((rawCat, catIdx) => {
      const catName = typeof rawCat?.name === 'string' ? rawCat.name.trim() : '';
      if (!catName) return;

      const catKey = catName.toLowerCase();
      let category = categoryByKey.get(catKey);

      if (!category) {
        const order =
          rawCat?.display_order !== undefined && rawCat?.display_order !== null
            ? Number(rawCat.display_order) || nextOrder++
            : nextOrder++;
        const weight = defaultCategoryWeight(catName, rawCat?.points_weight);
        const info = insertCategoryStmt.run(editionId, catName, order, weight);
        category = { id: Number(info.lastInsertRowid), name: catName, display_order: order };
        categoryByKey.set(catKey, category);
        categoriesCreated += 1;
      }

      const rawNominees = Array.isArray(rawCat?.nominees) ? rawCat.nominees : [];
      const existingNominees = selectNomineesStmt.all(category.id);
      const nomineeByKey = new Map(
        existingNominees.map((n) => [n.name.trim().toLowerCase(), n])
      );
      const decidedTs = new Date(baseEventMs + catIdx * 60_000).toISOString();

      for (const rawNom of rawNominees) {
        const nomName = typeof rawNom?.name === 'string' ? rawNom.name.trim() : '';
        if (!nomName) continue;

        const description =
          typeof rawNom?.description === 'string' ? rawNom.description.trim() || null : null;
        const imageUrl =
          typeof rawNom?.image_url === 'string' ? rawNom.image_url.trim() || null : null;
        const externalUrl = sanitizeExternalUrl(rawNom?.external_url);
        const isWinner = rawNom?.is_winner ? 1 : 0;
        const decidedAt = isWinner ? rawNom?.decided_at || decidedTs : null;

        const nomKey = nomName.toLowerCase();
        const existingNom = nomineeByKey.get(nomKey);

        if (existingNom) {
          const nextDesc = existingNom.description || description;
          const nextImg = existingNom.image_url || imageUrl;
          const nextExt = existingNom.external_url || externalUrl;
          const nextWinner = existingNom.is_winner ? 1 : isWinner;
          const nextDecided = nextWinner ? existingNom.decided_at || decidedAt : null;

          if (
            nextDesc !== existingNom.description ||
            nextImg !== existingNom.image_url ||
            nextExt !== existingNom.external_url ||
            nextWinner !== existingNom.is_winner ||
            nextDecided !== existingNom.decided_at
          ) {
            updateNomineeStmt.run(
              nextDesc,
              nextImg,
              nextExt,
              nextWinner,
              nextDecided,
              existingNom.id
            );
            existingNom.description = nextDesc;
            existingNom.image_url = nextImg;
            existingNom.external_url = nextExt;
            existingNom.is_winner = nextWinner;
            existingNom.decided_at = nextDecided;
            nomineesUpdated += 1;
          }
        } else {
          const nomInfo = insertNomineeStmt.run(
            category.id,
            nomName,
            description,
            imageUrl,
            externalUrl,
            isWinner,
            decidedAt
          );
          nomineeByKey.set(nomKey, {
            id: Number(nomInfo.lastInsertRowid),
            name: nomName,
            description,
            image_url: imageUrl,
            external_url: externalUrl,
            is_winner: isWinner,
            decided_at: decidedAt,
          });
          nomineesCreated += 1;
        }
      }
    });

    if (status === 'updated' && categoriesCreated === 0 && nomineesCreated === 0 && nomineesUpdated === 0) {
      status = 'unchanged';
    }

    return {
      status,
      year,
      edition_id: editionId,
      categories_created: categoriesCreated,
      nominees_created: nomineesCreated,
      nominees_updated: nomineesUpdated,
    };
  });

  const result = tx();

  if (
    seedAnnouncements &&
    result.edition_id &&
    result.status !== 'skipped_pool' &&
    result.status !== 'invalid'
  ) {
    const announcementsResult = seedPresetAnnouncementsForEdition(db, result.edition_id, year);
    if (announcementsResult) {
      result.announcements = {
        created: announcementsResult.created,
        updated: announcementsResult.updated,
        skipped: announcementsResult.skipped,
      };
    }
  }

  return result;
}

export function seedPresetArchiveEditions(
  db,
  { presetsDir = DEFAULT_EDITIONS_PRESET_DIR, allowUpdateArchive = true, seedAnnouncements = true } = {}
) {
  const years = listAvailableEditionPresetYears(presetsDir);
  const summary = {
    total_presets: years.length,
    created: 0,
    updated: 0,
    unchanged: 0,
    skipped_pool: 0,
    skipped: 0,
    details: [],
  };

  for (const year of years) {
    const preset = getEditionPresetForYear(year, presetsDir);
    if (!preset) {
      summary.skipped += 1;
      continue;
    }
    const res = importPresetEdition(db, preset, { allowUpdateArchive, seedAnnouncements });
    summary.details.push(res);
    if (res.status === 'created') summary.created += 1;
    else if (res.status === 'updated') summary.updated += 1;
    else if (res.status === 'unchanged') summary.unchanged += 1;
    else if (res.status === 'skipped_pool') summary.skipped_pool += 1;
    else summary.skipped += 1;
  }

  return summary;
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeAnnouncementType, sanitizeExternalUrl } from '../lib/mappers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'presets');

export function getPresetAnnouncementsForYear(year) {
  const parsedYear = Number(year);
  if (!Number.isInteger(parsedYear)) return null;

  const filePath = path.join(DATA_DIR, `tga-${parsedYear}-announcements.json`);
  if (!fs.existsSync(filePath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const list = Array.isArray(raw?.announcements) ? raw.announcements : [];
    return {
      year: parsedYear,
      source_name: raw?.source_name || `The Game Awards ${parsedYear}`,
      source_url: sanitizeExternalUrl(raw?.source_url),
      announcements: list,
    };
  } catch {
    return null;
  }
}

export function hasPresetForYear(year) {
  const parsedYear = Number(year);
  if (!Number.isInteger(parsedYear)) return false;
  return fs.existsSync(path.join(DATA_DIR, `tga-${parsedYear}-announcements.json`));
}

export function importAnnouncementsIntoEdition(db, editionId, rawList) {
  const existingRows = db
    .prepare(
      'SELECT id, title, description, developer, platforms, release_window, image_url, trailer_url, source_url, display_order FROM announcements WHERE edition_id = ?'
    )
    .all(editionId);

  const byTitleKey = new Map(existingRows.map((row) => [row.title.trim().toLowerCase(), row]));
  let nextOrder =
    existingRows.reduce((max, row) => Math.max(max, Number(row.display_order) || 0), 0) + 1;

  const insertStmt = db.prepare(
    `INSERT INTO announcements (
      edition_id, title, announcement_type, developer, platforms, release_window,
      description, image_url, trailer_url, source_url, is_highlight, display_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const updateStmt = db.prepare(
    `UPDATE announcements
     SET developer = ?, platforms = ?, release_window = ?, description = ?,
         image_url = ?, trailer_url = ?, source_url = ?
     WHERE id = ?`
  );

  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const raw of rawList) {
      const title = typeof raw?.title === 'string' ? raw.title.trim() : '';
      if (!title) continue;

      const type = normalizeAnnouncementType(raw?.announcement_type);
      const developer =
        typeof raw?.developer === 'string' ? raw.developer.trim() || null : null;
      const platforms =
        typeof raw?.platforms === 'string' ? raw.platforms.trim() || null : null;
      const releaseWindow =
        typeof raw?.release_window === 'string' ? raw.release_window.trim() || null : null;
      const description =
        typeof raw?.description === 'string' ? raw.description.trim() || null : null;
      const imageUrl =
        typeof raw?.image_url === 'string' ? raw.image_url.trim() || null : null;
      const trailerUrl = sanitizeExternalUrl(raw?.trailer_url);
      const sourceUrl = sanitizeExternalUrl(raw?.source_url);
      const isHighlight = raw?.is_highlight ? 1 : 0;

      const key = title.toLowerCase();
      const existing = byTitleKey.get(key);

      if (existing) {
        const nextDev = existing.developer || developer;
        const nextPlat = existing.platforms || platforms;
        const nextRel = existing.release_window || releaseWindow;
        const nextDesc = existing.description || description;
        const nextImg = existing.image_url || imageUrl;
        const nextTrailer = existing.trailer_url || trailerUrl;
        const nextSource = existing.source_url || sourceUrl;

        if (
          nextDev !== existing.developer ||
          nextPlat !== existing.platforms ||
          nextRel !== existing.release_window ||
          nextDesc !== existing.description ||
          nextImg !== existing.image_url ||
          nextTrailer !== existing.trailer_url ||
          nextSource !== existing.source_url
        ) {
          updateStmt.run(
            nextDev,
            nextPlat,
            nextRel,
            nextDesc,
            nextImg,
            nextTrailer,
            nextSource,
            existing.id
          );
          existing.developer = nextDev;
          existing.platforms = nextPlat;
          existing.release_window = nextRel;
          existing.description = nextDesc;
          existing.image_url = nextImg;
          existing.trailer_url = nextTrailer;
          existing.source_url = nextSource;
          updated += 1;
        } else {
          skipped += 1;
        }
      } else {
        const order =
          raw?.display_order !== undefined && raw?.display_order !== null
            ? Number(raw.display_order) || nextOrder++
            : nextOrder++;
        const info = insertStmt.run(
          editionId,
          title,
          type,
          developer,
          platforms,
          releaseWindow,
          description,
          imageUrl,
          trailerUrl,
          sourceUrl,
          isHighlight,
          order,
          nowIso
        );
        byTitleKey.set(key, {
          id: Number(info.lastInsertRowid),
          title,
          developer,
          platforms,
          release_window: releaseWindow,
          description,
          image_url: imageUrl,
          trailer_url: trailerUrl,
          source_url: sourceUrl,
        });
        created += 1;
      }
    }

    return { created, updated, skipped };
  });

  return tx();
}

export function seedPresetAnnouncementsForEdition(db, editionId, year) {
  const preset = getPresetAnnouncementsForYear(year);
  if (!preset || preset.announcements.length === 0) {
    return null;
  }
  const result = importAnnouncementsIntoEdition(db, editionId, preset.announcements);
  return {
    ...result,
    source_name: preset.source_name,
    source_url: preset.source_url,
  };
}

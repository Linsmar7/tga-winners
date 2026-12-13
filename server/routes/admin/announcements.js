import express from 'express';
import { getDb } from '../../db.js';
import {
  formatAnnouncement,
  normalizeAnnouncementType,
  sanitizeExternalUrl,
} from '../../lib/mappers.js';
import {
  hasPresetForYear,
  importAnnouncementsIntoEdition,
  seedPresetAnnouncementsForEdition,
} from '../../services/announcementPresetService.js';
import { cleanupOrphanUpload } from './media.js';

const router = express.Router();

router.get('/editions/:id/announcements', (req, res) => {
  const db = getDb();
  const editionId = Number(req.params.id);
  const edition = db.prepare('SELECT id, year FROM editions WHERE id = ?').get(editionId);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada.' });
  }

  const rows = db
    .prepare(
      `SELECT * FROM announcements
       WHERE edition_id = ?
       ORDER BY is_highlight DESC, display_order ASC, id ASC`
    )
    .all(editionId)
    .map(formatAnnouncement);

  return res.json({
    announcements: rows,
    has_preset: hasPresetForYear(edition.year),
  });
});

router.post('/editions/:id/announcements', (req, res) => {
  const db = getDb();
  const editionId = Number(req.params.id);
  const edition = db.prepare('SELECT id FROM editions WHERE id = ?').get(editionId);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada.' });
  }

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title) {
    return res.status(400).json({ error: 'Título do jogo é obrigatório.' });
  }

  const announcementType = normalizeAnnouncementType(req.body?.announcement_type);
  const developer =
    typeof req.body?.developer === 'string' ? req.body.developer.trim() || null : null;
  const platforms =
    typeof req.body?.platforms === 'string' ? req.body.platforms.trim() || null : null;
  const releaseWindow =
    typeof req.body?.release_window === 'string' ? req.body.release_window.trim() || null : null;
  const description =
    typeof req.body?.description === 'string' ? req.body.description.trim() || null : null;
  const imageUrl =
    typeof req.body?.image_url === 'string' ? req.body.image_url.trim() || null : null;
  const trailerUrl = sanitizeExternalUrl(req.body?.trailer_url);
  const sourceUrl = sanitizeExternalUrl(req.body?.source_url);
  const isHighlight = req.body?.is_highlight ? 1 : 0;

  const maxRow = db
    .prepare(
      'SELECT COALESCE(MAX(display_order), 0) AS max_order FROM announcements WHERE edition_id = ?'
    )
    .get(editionId);
  const displayOrder =
    req.body?.display_order !== undefined && req.body?.display_order !== null
      ? Number(req.body.display_order) || (maxRow?.max_order || 0) + 1
      : (maxRow?.max_order || 0) + 1;

  const nowIso = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO announcements (
        edition_id, title, announcement_type, developer, platforms, release_window,
        description, image_url, trailer_url, source_url, is_highlight, display_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      editionId,
      title,
      announcementType,
      developer,
      platforms,
      releaseWindow,
      description,
      imageUrl,
      trailerUrl,
      sourceUrl,
      isHighlight,
      displayOrder,
      nowIso
    );

  const created = db
    .prepare('SELECT * FROM announcements WHERE id = ?')
    .get(Number(info.lastInsertRowid));
  return res.status(201).json({ announcement: formatAnnouncement(created) });
});

router.put('/announcements/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Anúncio não encontrado.' });
  }

  const title =
    req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
  if (!title) {
    return res.status(400).json({ error: 'Título do jogo é obrigatório.' });
  }

  const announcementType =
    req.body?.announcement_type !== undefined
      ? normalizeAnnouncementType(req.body.announcement_type)
      : existing.announcement_type;
  const developer =
    req.body?.developer !== undefined
      ? String(req.body.developer || '').trim() || null
      : existing.developer;
  const platforms =
    req.body?.platforms !== undefined
      ? String(req.body.platforms || '').trim() || null
      : existing.platforms;
  const releaseWindow =
    req.body?.release_window !== undefined
      ? String(req.body.release_window || '').trim() || null
      : existing.release_window;
  const description =
    req.body?.description !== undefined
      ? String(req.body.description || '').trim() || null
      : existing.description;
  const imageUrl =
    req.body?.image_url !== undefined
      ? String(req.body.image_url || '').trim() || null
      : existing.image_url;
  const trailerUrl =
    req.body?.trailer_url !== undefined
      ? sanitizeExternalUrl(req.body.trailer_url)
      : existing.trailer_url;
  const sourceUrl =
    req.body?.source_url !== undefined
      ? sanitizeExternalUrl(req.body.source_url)
      : existing.source_url;
  const isHighlight =
    req.body?.is_highlight !== undefined
      ? req.body.is_highlight
        ? 1
        : 0
      : existing.is_highlight;
  const displayOrder =
    req.body?.display_order !== undefined
      ? Number(req.body.display_order) || 0
      : existing.display_order;

  db.prepare(
    `UPDATE announcements
     SET title = ?, announcement_type = ?, developer = ?, platforms = ?, release_window = ?,
         description = ?, image_url = ?, trailer_url = ?, source_url = ?, is_highlight = ?,
         display_order = ?
     WHERE id = ?`
  ).run(
    title,
    announcementType,
    developer,
    platforms,
    releaseWindow,
    description,
    imageUrl,
    trailerUrl,
    sourceUrl,
    isHighlight,
    displayOrder,
    id
  );

  if (existing.image_url && existing.image_url !== imageUrl) {
    cleanupOrphanUpload(db, existing.image_url);
  }

  const updated = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
  return res.json({ announcement: formatAnnouncement(updated) });
});

router.delete('/announcements/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT image_url FROM announcements WHERE id = ?').get(id);
  const info = db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Anúncio não encontrado.' });
  }
  if (existing?.image_url) {
    cleanupOrphanUpload(db, existing.image_url);
  }
  return res.json({ ok: true });
});

router.post('/editions/:id/announcements/import-json', (req, res) => {
  const db = getDb();
  const editionId = Number(req.params.id);
  const edition = db.prepare('SELECT id FROM editions WHERE id = ?').get(editionId);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada.' });
  }

  const rawList = Array.isArray(req.body?.announcements)
    ? req.body.announcements
    : Array.isArray(req.body)
      ? req.body
      : null;

  if (!rawList || rawList.length === 0) {
    return res
      .status(400)
      .json({ error: 'JSON inválido: informe uma lista não vazia em "announcements".' });
  }

  const result = importAnnouncementsIntoEdition(db, editionId, rawList);
  return res.json({ ok: true, ...result });
});

router.post('/editions/:id/announcements/seed-preset', (req, res) => {
  const db = getDb();
  const editionId = Number(req.params.id);
  const edition = db.prepare('SELECT id, year FROM editions WHERE id = ?').get(editionId);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada.' });
  }

  const result = seedPresetAnnouncementsForEdition(db, editionId, edition.year);
  if (!result) {
    return res
      .status(404)
      .json({ error: `Nenhum catálogo oficial embutido encontrado para o TGA ${edition.year}.` });
  }

  return res.json({ ok: true, ...result });
});

export default router;

import express from 'express';
import { getDb } from '../db.js';
import { readUserFromReq, requireUser } from '../middleware/auth.js';
import { findEditionByYear } from '../services/editionService.js';
import {
  evaluatePersonalTgaPermissions,
  loadUserPersonalTgaPayload,
  validateAndNormalizePersonalTgaInput,
} from '../services/personalTgaService.js';
import { broadcastEditionEvent } from '../sse.js';

const router = express.Router();

router.get('/editions/:year/personal-tga', (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  let userId = null;
  const authUser = readUserFromReq(req);
  if (authUser) {
    const dbUser = db.prepare('SELECT id FROM users WHERE id = ?').get(authUser.id);
    if (dbUser) {
      userId = dbUser.id;
    }
  }

  return res.json(loadUserPersonalTgaPayload(db, edition, userId));
});

router.put('/editions/:year/personal-tga', requireUser, (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  const dbUser = db.prepare('SELECT id, username FROM users WHERE id = ?').get(req.user.id);
  if (!dbUser) {
    return res.status(401).json({ error: 'Sessão inválida. Faça login novamente.' });
  }

  if (edition.is_archive) {
    return res.status(403).json({ error: 'Esta edição faz parte do arquivo histórico.' });
  }
  if (edition.is_finished) {
    return res.status(403).json({ error: 'Esta edição já foi finalizada.' });
  }

  const permissions = evaluatePersonalTgaPermissions(edition);
  if (!permissions.can_edit) {
    const message =
      permissions.deadline_source === 'nominees_reveal_at'
        ? 'O prazo do Meu TGA Pessoal foi encerrado na revelação dos indicados.'
        : 'O prazo do Meu TGA Pessoal foi encerrado após a abertura da votação oficial.';
    return res.status(403).json({ error: message });
  }

  const categories = db
    .prepare('SELECT * FROM categories WHERE edition_id = ? ORDER BY display_order ASC, id ASC')
    .all(edition.id);

  const { error, picks } = validateAndNormalizePersonalTgaInput(req.body, categories);
  if (error) {
    return res.status(400).json({ error });
  }

  const nowIso = new Date().toISOString();

  db.transaction(() => {
    const existingRows = db
      .prepare(
        'SELECT category_id, slot_position, created_at FROM user_personal_tga_picks WHERE edition_id = ? AND user_id = ?'
      )
      .all(edition.id, dbUser.id);
    const createdAtByKey = new Map(
      existingRows.map((r) => [`${r.category_id}:${r.slot_position}`, r.created_at])
    );

    db.prepare(
      'DELETE FROM user_personal_tga_picks WHERE edition_id = ? AND user_id = ?'
    ).run(edition.id, dbUser.id);

    const insertPick = db.prepare(
      `INSERT INTO user_personal_tga_picks
        (edition_id, user_id, category_id, slot_position, game_name, is_predicted_winner, matched_nominee_id, is_nominee_hit, is_winner_hit, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, 0, 0, ?, ?)`
    );

    for (const pick of picks) {
      const createdAt = createdAtByKey.get(`${pick.category_id}:${pick.slot_position}`) || nowIso;
      insertPick.run(
        edition.id,
        dbUser.id,
        pick.category_id,
        pick.slot_position,
        pick.game_name,
        pick.is_predicted_winner ? 1 : 0,
        createdAt,
        nowIso
      );
    }
  })();

  const updated = loadUserPersonalTgaPayload(db, edition, dbUser.id);
  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'personal_tga_saved',
    total_picks_count: updated.summary.total_picks_count,
  });

  return res.json(updated);
});

export default router;

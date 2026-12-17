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
        (edition_id, user_id, category_id, slot_position, game_name, is_predicted_winner, matched_nominee_id, is_nominee_hit, is_winner_hit, is_manual_match, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, 0, 0, 0, ?, ?)`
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

router.patch('/editions/:year/personal-tga/picks/:pickId/match', requireUser, (req, res) => {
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
  if (!permissions.can_mark_hits) {
    return res.status(403).json({
      error:
        'A conferência de acertos do Meu TGA Pessoal só fica disponível após o fechamento do prazo (revelação dos indicados).',
    });
  }

  const pickId = Number(req.params.pickId);
  if (!Number.isInteger(pickId)) {
    return res.status(400).json({ error: 'Palpite inválido.' });
  }

  const pick = db
    .prepare(
      `SELECT * FROM user_personal_tga_picks
       WHERE id = ? AND edition_id = ? AND user_id = ?
       LIMIT 1`
    )
    .get(pickId, edition.id, dbUser.id);
  if (!pick) {
    return res.status(404).json({ error: 'Palpite não encontrado.' });
  }

  const hasMatchedField = Object.prototype.hasOwnProperty.call(req.body || {}, 'matched_nominee_id');
  const hasHitField = typeof req.body?.is_nominee_hit === 'boolean';

  if (!hasMatchedField && !hasHitField) {
    return res.status(400).json({
      error: 'Informe "matched_nominee_id" (ou null para desvincular) ou "is_nominee_hit".',
    });
  }

  let nextMatchedNomineeId = null;
  let nextNomineeHit = 0;
  let nextWinnerHit = 0;

  if (
    hasMatchedField &&
    req.body.matched_nominee_id !== null &&
    req.body.matched_nominee_id !== ''
  ) {
    const nomineeId = Number(req.body.matched_nominee_id);
    if (!Number.isInteger(nomineeId)) {
      return res.status(400).json({ error: 'Indicado oficial inválido.' });
    }

    const nominee = db
      .prepare('SELECT * FROM nominees WHERE id = ? AND category_id = ? LIMIT 1')
      .get(nomineeId, pick.category_id);
    if (!nominee) {
      return res.status(400).json({ error: 'Indicado oficial não pertence a esta categoria.' });
    }

    const conflict = db
      .prepare(
        `SELECT id FROM user_personal_tga_picks
         WHERE edition_id = ? AND user_id = ? AND category_id = ? AND matched_nominee_id = ? AND id != ?
         LIMIT 1`
      )
      .get(edition.id, dbUser.id, pick.category_id, nominee.id, pick.id);
    if (conflict) {
      return res.status(400).json({
        error: 'Este indicado oficial já está vinculado a outro palpite seu nesta categoria.',
      });
    }

    nextMatchedNomineeId = nominee.id;
    nextNomineeHit = 1;
    nextWinnerHit = pick.is_predicted_winner && nominee.is_winner ? 1 : 0;
  } else if (hasMatchedField) {
    // Desvincular (ou marcar acerto manual sem vínculo)
    nextMatchedNomineeId = null;
    nextNomineeHit = req.body?.is_nominee_hit === true ? 1 : 0;
    nextWinnerHit =
      nextNomineeHit && pick.is_predicted_winner && req.body?.is_winner_hit === true ? 1 : 0;
  } else {
    // Apenas alternância booleana de is_nominee_hit
    const flag = Boolean(req.body.is_nominee_hit);
    nextMatchedNomineeId = flag ? pick.matched_nominee_id ?? null : null;
    nextNomineeHit = flag ? 1 : 0;
    if (flag && nextMatchedNomineeId != null) {
      const nom = db
        .prepare('SELECT is_winner FROM nominees WHERE id = ? AND category_id = ? LIMIT 1')
        .get(nextMatchedNomineeId, pick.category_id);
      nextWinnerHit = pick.is_predicted_winner && nom?.is_winner ? 1 : 0;
    } else {
      nextWinnerHit =
        flag && pick.is_predicted_winner && req.body?.is_winner_hit === true ? 1 : 0;
    }
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE user_personal_tga_picks
     SET matched_nominee_id = ?, is_nominee_hit = ?, is_winner_hit = ?, is_manual_match = 1, updated_at = ?
     WHERE id = ?`
  ).run(nextMatchedNomineeId, nextNomineeHit, nextWinnerHit, nowIso, pick.id);

  const updated = loadUserPersonalTgaPayload(db, edition, dbUser.id);
  const updatedPick = updated.my_picks.find((p) => p.id === pick.id) || null;

  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'personal_tga_matched',
    pick_id: pick.id,
    matched_nominee_id: nextMatchedNomineeId,
    personal_tga_points: updated.summary.personal_tga_points,
  });

  return res.json({
    pick: updatedPick,
    ...updated,
  });
});

export default router;

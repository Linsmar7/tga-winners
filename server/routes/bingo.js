import express from 'express';
import { getDb } from '../db.js';
import { readUserFromReq, requireUser } from '../middleware/auth.js';
import { formatEdition } from '../lib/mappers.js';
import {
  findEditionByYear,
  getEditionCategoriesAndNominees,
  listAllEditionsSummary,
} from '../services/editionService.js';
import {
  buildPersonalTgaCategoryView,
  formatPersonalTgaPick,
  syncEditionPersonalTgaMatches,
} from '../services/personalTgaService.js';
import {
  BINGO_CELL_COUNT,
  BINGO_CENTER_INDEX,
  BINGO_SCORING_RULES,
  MAX_USER_PREDICTIONS,
  computeBingoLeaderboard,
  computeUserBingoAndPredictionsScore,
  normalizeBingoCells,
} from '../scoring/bingo.js';
import { broadcastEditionEvent } from '../sse.js';

const router = express.Router();

function evaluateBingoPermissions(edition) {
  if (!edition || edition.is_finished || edition.is_archive) {
    return { can_edit_content: false, can_mark_hits: false };
  }
  const now = Date.now();
  const votingEnd = new Date(edition.voting_end).getTime();
  return {
    can_edit_content: now < votingEnd,
    can_mark_hits: true,
  };
}

function formatPredictionRow(row) {
  return {
    id: row.id,
    position: row.position,
    text: row.text,
    is_hit: Boolean(row.is_hit),
    marked_at: row.marked_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function loadUserBingoPayload(db, editionId, userId, { includePersonalTga = false } = {}) {
  syncEditionPersonalTgaMatches(db, editionId, { userId });

  const cardRow =
    db
      .prepare('SELECT * FROM user_bingo_cards WHERE edition_id = ? AND user_id = ? LIMIT 1')
      .get(editionId, userId) || null;

  const rawCells = cardRow
    ? db
        .prepare('SELECT * FROM user_bingo_cells WHERE card_id = ? ORDER BY position ASC')
        .all(cardRow.id)
    : [];

  const centerIsFree = Boolean(cardRow?.center_is_free);
  const cells = normalizeBingoCells(rawCells, centerIsFree);

  const predictionRows = db
    .prepare(
      `SELECT * FROM user_predictions
       WHERE edition_id = ? AND user_id = ?
       ORDER BY position ASC, id ASC`
    )
    .all(editionId, userId);

  const predictions = predictionRows.map(formatPredictionRow);

  const { enrichedCategories } = getEditionCategoriesAndNominees(db, editionId);
  const officialNominees = enrichedCategories.flatMap((cat) =>
    (cat.nominees || []).map((nom) => ({
      ...nom,
      category_id: nom.category_id ?? cat.id,
    }))
  );

  const personalPicks = db
    .prepare(
      `SELECT * FROM user_personal_tga_picks
       WHERE edition_id = ? AND user_id = ?
       ORDER BY category_id ASC, slot_position ASC`
    )
    .all(editionId, userId)
    .map(formatPersonalTgaPick);

  const score = computeUserBingoAndPredictionsScore({
    centerIsFree,
    cells,
    predictions,
    personalCategories: enrichedCategories,
    personalPicks,
    officialNominees,
  });

  const card = {
    id: cardRow?.id || null,
    title: cardRow?.title || '',
    center_is_free: centerIsFree,
    updated_at: cardRow?.updated_at || null,
    cells,
  };

  const payload = { card, predictions, score };
  if (includePersonalTga) {
    payload.personal_tga = buildPersonalTgaCategoryView({
      categories: enrichedCategories,
      picks: personalPicks,
      officialNominees,
    });
  }
  return payload;
}

function buildEditionBingoLeaderboard(db, editionId) {
  syncEditionPersonalTgaMatches(db, editionId);

  const { enrichedCategories } = getEditionCategoriesAndNominees(db, editionId);
  const officialNominees = enrichedCategories.flatMap((cat) =>
    (cat.nominees || []).map((nom) => ({
      ...nom,
      category_id: nom.category_id ?? cat.id,
    }))
  );

  const cardRows = db
    .prepare(
      `SELECT c.*, u.username
       FROM user_bingo_cards c
       INNER JOIN users u ON u.id = c.user_id
       WHERE c.edition_id = ?`
    )
    .all(editionId);

  const cellRows = db
    .prepare(
      `SELECT bc.*
       FROM user_bingo_cells bc
       INNER JOIN user_bingo_cards c ON c.id = bc.card_id
       WHERE c.edition_id = ?
       ORDER BY bc.position ASC`
    )
    .all(editionId);

  const predictionRows = db
    .prepare(
      `SELECT p.*, u.username
       FROM user_predictions p
       INNER JOIN users u ON u.id = p.user_id
       WHERE p.edition_id = ?
       ORDER BY p.position ASC, p.id ASC`
    )
    .all(editionId);

  const personalPickRows = db
    .prepare(
      `SELECT pt.*, u.username
       FROM user_personal_tga_picks pt
       INNER JOIN users u ON u.id = pt.user_id
       WHERE pt.edition_id = ?
       ORDER BY pt.category_id ASC, pt.slot_position ASC`
    )
    .all(editionId);

  const cellsByCardId = new Map();
  for (const cell of cellRows) {
    if (!cellsByCardId.has(cell.card_id)) cellsByCardId.set(cell.card_id, []);
    cellsByCardId.get(cell.card_id).push(cell);
  }

  const usersMap = new Map();

  for (const card of cardRows) {
    usersMap.set(card.user_id, {
      user_id: card.user_id,
      username: card.username,
      card,
      cells: cellsByCardId.get(card.id) || [],
      predictions: [],
      personalPicks: [],
      updated_at: card.updated_at,
    });
  }

  for (const pred of predictionRows) {
    let entry = usersMap.get(pred.user_id);
    if (!entry) {
      entry = {
        user_id: pred.user_id,
        username: pred.username,
        card: null,
        cells: [],
        predictions: [],
        personalPicks: [],
        updated_at: pred.updated_at,
      };
      usersMap.set(pred.user_id, entry);
    }
    entry.predictions.push(pred);
    if (pred.updated_at && (!entry.updated_at || pred.updated_at > entry.updated_at)) {
      entry.updated_at = pred.updated_at;
    }
  }

  for (const pick of personalPickRows) {
    let entry = usersMap.get(pick.user_id);
    if (!entry) {
      entry = {
        user_id: pick.user_id,
        username: pick.username,
        card: null,
        cells: [],
        predictions: [],
        personalPicks: [],
        updated_at: pick.updated_at,
      };
      usersMap.set(pick.user_id, entry);
    }
    entry.personalPicks.push(formatPersonalTgaPick(pick));
    if (pick.updated_at && (!entry.updated_at || pick.updated_at > entry.updated_at)) {
      entry.updated_at = pick.updated_at;
    }
  }

  const rawEntries = [];
  let totalBingoLines = 0;
  let totalPredictionsHits = 0;
  let totalPersonalNomineeHits = 0;
  let totalPersonalWinnerHits = 0;

  for (const item of usersMap.values()) {
    const score = computeUserBingoAndPredictionsScore({
      centerIsFree: Boolean(item.card?.center_is_free),
      cells: item.cells,
      predictions: item.predictions,
      personalCategories: enrichedCategories,
      personalPicks: item.personalPicks,
      officialNominees,
    });

    // Só entra no placar se tiver preenchido ao menos 1 casa de bingo, 1 previsão ou 1 palpite no Meu TGA
    if (
      score.filled_cells_count === 0 &&
      score.predictions_count === 0 &&
      score.personal_tga_picks_count === 0
    ) {
      continue;
    }

    totalBingoLines += score.completed_lines_count;
    totalPredictionsHits += score.predictions_hits;
    totalPersonalNomineeHits += score.personal_tga_nominee_hits;
    totalPersonalWinnerHits += score.personal_tga_winner_hits;

    rawEntries.push({
      user_id: item.user_id,
      username: item.username,
      card_title: item.card?.title || '',
      updated_at: item.updated_at,
      ...score,
    });
  }

  const leaderboard = computeBingoLeaderboard(rawEntries);

  return {
    leaderboard,
    summary: {
      participants_count: leaderboard.length,
      total_bingo_lines: totalBingoLines,
      total_predictions_hits: totalPredictionsHits,
      total_personal_tga_nominee_hits: totalPersonalNomineeHits,
      total_personal_tga_winner_hits: totalPersonalWinnerHits,
    },
  };
}

router.get('/editions/:year/bingo', (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  const permissions = evaluateBingoPermissions(edition);
  const { leaderboard, summary } = buildEditionBingoLeaderboard(db, edition.id);

  let myData = { card: null, predictions: [], score: null };
  const authUser = readUserFromReq(req);
  if (authUser) {
    const dbUser = db.prepare('SELECT id, username FROM users WHERE id = ?').get(authUser.id);
    if (dbUser) {
      myData = loadUserBingoPayload(db, edition.id, dbUser.id);
    }
  }

  return res.json({
    edition: formatEdition(edition),
    editions: listAllEditionsSummary(db),
    rules: BINGO_SCORING_RULES,
    ...permissions,
    my_card: myData.card,
    my_predictions: myData.predictions,
    my_score: myData.score,
    leaderboard,
    summary,
  });
});

router.get('/editions/:year/bingo/users/:userId', (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId)) {
    return res.status(400).json({ error: 'Participante inválido.' });
  }

  const user = db.prepare('SELECT id, username FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'Participante não encontrado.' });
  }

  const data = loadUserBingoPayload(db, edition.id, user.id, { includePersonalTga: true });
  return res.json({
    user,
    rules: BINGO_SCORING_RULES,
    ...data,
  });
});

router.put('/editions/:year/bingo/card', requireUser, (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  const dbUser = db.prepare('SELECT id, username FROM users WHERE id = ?').get(req.user.id);
  if (!dbUser) {
    return res.status(401).json({ error: 'Sessão inválida. Faça login novamente.' });
  }

  const { can_edit_content } = evaluateBingoPermissions(edition);
  if (edition.is_archive) {
    return res.status(403).json({ error: 'Esta edição faz parte do arquivo histórico.' });
  }
  if (edition.is_finished) {
    return res.status(403).json({ error: 'Esta edição já foi finalizada.' });
  }
  if (!can_edit_content) {
    return res.status(403).json({
      error:
        'A edição do texto do bingo foi travada após o encerramento das apostas. Durante a cerimônia você ainda pode marcar os acertos.',
    });
  }

  const rawCells = Array.isArray(req.body?.cells) ? req.body.cells : [];
  if (rawCells.length > BINGO_CELL_COUNT) {
    return res.status(400).json({ error: 'O bingo deve conter exatamente uma grade 5x5 (25 casas).' });
  }

  const title =
    typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
  const centerIsFree = Boolean(req.body?.center_is_free);

  const cellInputByPos = new Map();
  for (const item of rawCells) {
    const pos = Number(item?.position);
    if (!Number.isInteger(pos) || pos < 0 || pos >= BINGO_CELL_COUNT) {
      return res.status(400).json({ error: `Posição de casa inválida: ${item?.position}` });
    }
    const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 120) : '';
    cellInputByPos.set(pos, {
      text,
      hasExplicitMark: typeof item?.is_marked === 'boolean',
      is_marked: Boolean(item?.is_marked),
    });
  }

  const nowIso = new Date().toISOString();

  const saveTx = db.transaction(() => {
    let card = db
      .prepare('SELECT * FROM user_bingo_cards WHERE edition_id = ? AND user_id = ? LIMIT 1')
      .get(edition.id, dbUser.id);

    const existingCellsByPos = new Map();
    if (card) {
      const existingRows = db
        .prepare('SELECT * FROM user_bingo_cells WHERE card_id = ?')
        .all(card.id);
      for (const row of existingRows) {
        existingCellsByPos.set(row.position, row);
      }
      db.prepare(
        `UPDATE user_bingo_cards
         SET title = ?, center_is_free = ?, updated_at = ?
         WHERE id = ?`
      ).run(title, centerIsFree ? 1 : 0, nowIso, card.id);
    } else {
      const info = db
        .prepare(
          `INSERT INTO user_bingo_cards (edition_id, user_id, title, center_is_free, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(edition.id, dbUser.id, title, centerIsFree ? 1 : 0, nowIso, nowIso);
      card = { id: Number(info.lastInsertRowid) };
    }

    const upsertCell = db.prepare(
      `INSERT INTO user_bingo_cells (card_id, position, text, is_marked, marked_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(card_id, position) DO UPDATE SET
         text = excluded.text,
         is_marked = excluded.is_marked,
         marked_at = excluded.marked_at`
    );

    for (let pos = 0; pos < BINGO_CELL_COUNT; pos += 1) {
      const prev = existingCellsByPos.get(pos);
      const incoming = cellInputByPos.get(pos);
      const isFreeCenter = centerIsFree && pos === BINGO_CENTER_INDEX;

      if (isFreeCenter) {
        upsertCell.run(card.id, pos, 'ESPAÇO LIVRE', 1, prev?.marked_at || nowIso);
        continue;
      }

      const nextText = incoming ? incoming.text : '';
      let nextMarked = false;
      if (nextText) {
        if (incoming?.hasExplicitMark) {
          nextMarked = incoming.is_marked;
        } else if (prev && prev.text === nextText) {
          nextMarked = Boolean(prev.is_marked);
        }
      }
      const nextMarkedAt = nextMarked ? prev?.marked_at || nowIso : null;
      upsertCell.run(card.id, pos, nextText, nextMarked ? 1 : 0, nextMarkedAt);
    }
  });

  saveTx();

  const updated = loadUserBingoPayload(db, edition.id, dbUser.id);
  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'card_saved',
    total_points: updated.score.total_points,
  });

  return res.json(updated);
});

router.patch('/editions/:year/bingo/cells/:position/toggle', requireUser, (req, res) => {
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

  const position = Number(req.params.position);
  if (!Number.isInteger(position) || position < 0 || position >= BINGO_CELL_COUNT) {
    return res.status(400).json({ error: 'Posição de casa inválida (0 a 24).' });
  }

  const card = db
    .prepare('SELECT * FROM user_bingo_cards WHERE edition_id = ? AND user_id = ? LIMIT 1')
    .get(edition.id, dbUser.id);
  if (!card) {
    return res.status(404).json({ error: 'Salve sua cartela de bingo antes de marcar casas.' });
  }

  if (Boolean(card.center_is_free) && position === BINGO_CENTER_INDEX) {
    return res.status(400).json({ error: 'O Espaço Livre central já fica marcado automaticamente.' });
  }

  const cell = db
    .prepare('SELECT * FROM user_bingo_cells WHERE card_id = ? AND position = ?')
    .get(card.id, position);
  if (!cell || !cell.text || !cell.text.trim()) {
    return res.status(400).json({ error: 'Não é possível marcar uma casa vazia.' });
  }

  const nextMarked =
    typeof req.body?.is_marked === 'boolean' ? req.body.is_marked : !Boolean(cell.is_marked);
  const nowIso = new Date().toISOString();

  db.transaction(() => {
    db.prepare('UPDATE user_bingo_cells SET is_marked = ?, marked_at = ? WHERE id = ?').run(
      nextMarked ? 1 : 0,
      nextMarked ? nowIso : null,
      cell.id
    );
    db.prepare('UPDATE user_bingo_cards SET updated_at = ? WHERE id = ?').run(nowIso, card.id);
  })();

  const updated = loadUserBingoPayload(db, edition.id, dbUser.id);
  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'cell_toggled',
    position,
    is_marked: nextMarked,
    completed_lines_count: updated.score.completed_lines_count,
    total_points: updated.score.total_points,
  });

  return res.json({
    cell: updated.card.cells[position],
    ...updated,
  });
});

router.put('/editions/:year/predictions', requireUser, (req, res) => {
  const db = getDb();
  const edition = findEditionByYear(db, req.params.year);
  if (!edition) {
    return res.status(404).json({ error: 'Edição não encontrada' });
  }

  const dbUser = db.prepare('SELECT id, username FROM users WHERE id = ?').get(req.user.id);
  if (!dbUser) {
    return res.status(401).json({ error: 'Sessão inválida. Faça login novamente.' });
  }

  const { can_edit_content } = evaluateBingoPermissions(edition);
  if (edition.is_archive) {
    return res.status(403).json({ error: 'Esta edição faz parte do arquivo histórico.' });
  }
  if (edition.is_finished) {
    return res.status(403).json({ error: 'Esta edição já foi finalizada.' });
  }
  if (!can_edit_content) {
    return res.status(403).json({
      error:
        'A edição da lista de previsões foi travada após o encerramento. Durante a cerimônia você ainda pode marcar o que aconteceu.',
    });
  }

  if (!Array.isArray(req.body?.predictions)) {
    return res.status(400).json({ error: 'Envie uma lista de previsões válida.' });
  }

  const cleaned = req.body.predictions
    .map((item) => ({
      id: item?.id != null ? Number(item.id) : null,
      text: typeof item?.text === 'string' ? item.text.trim().slice(0, 200) : '',
      hasExplicitHit: typeof item?.is_hit === 'boolean',
      is_hit: Boolean(item?.is_hit),
    }))
    .filter((item) => item.text.length > 0);

  if (cleaned.length > MAX_USER_PREDICTIONS) {
    return res.status(400).json({
      error: `Você pode cadastrar no máximo ${MAX_USER_PREDICTIONS} previsões.`,
    });
  }

  const nowIso = new Date().toISOString();

  db.transaction(() => {
    const existingRows = db
      .prepare('SELECT * FROM user_predictions WHERE edition_id = ? AND user_id = ?')
      .all(edition.id, dbUser.id);
    const existingById = new Map(existingRows.map((r) => [r.id, r]));

    db.prepare('DELETE FROM user_predictions WHERE edition_id = ? AND user_id = ?').run(
      edition.id,
      dbUser.id
    );

    const insertPred = db.prepare(
      `INSERT INTO user_predictions (edition_id, user_id, position, text, is_hit, marked_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    cleaned.forEach((item, idx) => {
      const prev = item.id ? existingById.get(item.id) : null;
      const isHit = item.hasExplicitHit ? item.is_hit : Boolean(prev?.is_hit);
      const markedAt = isHit ? prev?.marked_at || nowIso : null;
      const createdAt = prev?.created_at || nowIso;
      insertPred.run(
        edition.id,
        dbUser.id,
        idx,
        item.text,
        isHit ? 1 : 0,
        markedAt,
        createdAt,
        nowIso
      );
    });
  })();

  const updated = loadUserBingoPayload(db, edition.id, dbUser.id);
  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'predictions_saved',
    total_points: updated.score.total_points,
  });

  return res.json(updated);
});

router.patch('/editions/:year/predictions/:predictionId/toggle', requireUser, (req, res) => {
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

  const predictionId = Number(req.params.predictionId);
  if (!Number.isInteger(predictionId)) {
    return res.status(400).json({ error: 'Previsão inválida.' });
  }

  const pred = db
    .prepare(
      'SELECT * FROM user_predictions WHERE id = ? AND edition_id = ? AND user_id = ? LIMIT 1'
    )
    .get(predictionId, edition.id, dbUser.id);

  if (!pred) {
    return res.status(404).json({ error: 'Previsão não encontrada.' });
  }

  const nextHit =
    typeof req.body?.is_hit === 'boolean' ? req.body.is_hit : !Boolean(pred.is_hit);
  const nowIso = new Date().toISOString();

  db.prepare(
    'UPDATE user_predictions SET is_hit = ?, marked_at = ?, updated_at = ? WHERE id = ?'
  ).run(nextHit ? 1 : 0, nextHit ? nowIso : null, nowIso, pred.id);

  const updated = loadUserBingoPayload(db, edition.id, dbUser.id);
  const updatedPred = updated.predictions.find((p) => p.id === pred.id) || null;

  broadcastEditionEvent(edition.year, 'bingo_updated', {
    user_id: dbUser.id,
    username: dbUser.username,
    kind: 'prediction_toggled',
    prediction_id: pred.id,
    is_hit: nextHit,
    total_points: updated.score.total_points,
  });

  return res.json({
    prediction: updatedPred,
    ...updated,
  });
});

export default router;

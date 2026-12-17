import express from 'express';
import { getDb } from '../db.js';
import { readUserFromReq } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  createQuizSession,
  getQuizLeaderboard,
  getQuizMeta,
  getQuizSession,
  submitQuizAnswer,
} from '../services/quizService.js';

const router = express.Router();

const createSessionLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 60,
  message: 'Muitas partidas iniciadas em pouco tempo. Aguarde alguns segundos e tente novamente.',
});

router.get('/meta', (req, res) => {
  const db = getDb();
  const user = readUserFromReq(req);
  return res.json(getQuizMeta(db, user));
});

router.post('/sessions', createSessionLimiter, (req, res, next) => {
  try {
    const db = getDb();
    const user = readUserFromReq(req);
    const { mode, target_year, question_count, guest_name } = req.body || {};

    const created = createQuizSession(db, {
      user,
      guest_name,
      mode,
      target_year,
      question_count,
    });

    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

router.get('/sessions/:id', (req, res, next) => {
  try {
    const db = getDb();
    const user = readUserFromReq(req);
    const data = getQuizSession(db, req.params.id, user);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.post('/sessions/:id/answer', (req, res, next) => {
  try {
    const db = getDb();
    const user = readUserFromReq(req);
    const { question_index, nominee_id } = req.body || {};

    const result = submitQuizAnswer(db, {
      sessionId: req.params.id,
      questionIndex: question_index,
      nomineeId: nominee_id,
      user,
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/leaderboard', (req, res) => {
  const db = getDb();
  const mode = typeof req.query.mode === 'string' ? req.query.mode : 'all';
  const year = req.query.year !== undefined ? req.query.year : null;
  const questionCount =
    req.query.question_count !== undefined ? req.query.question_count : null;
  const limit = req.query.limit !== undefined ? Number(req.query.limit) : 30;

  return res.json(
    getQuizLeaderboard(db, {
      mode,
      year,
      questionCount,
      limit,
    })
  );
});

export default router;

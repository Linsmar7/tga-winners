import express from 'express';
import { getDb } from '../db.js';
import { listArchiveEditionsSummary } from '../services/editionService.js';
import { getArchiveEditionDetail, searchArchiveNominees } from '../services/archiveService.js';

const router = express.Router();

router.get('/editions', (req, res) => {
  const db = getDb();
  return res.json({ editions: listArchiveEditionsSummary(db) });
});

router.get('/editions/:year', (req, res) => {
  const db = getDb();
  const detail = getArchiveEditionDetail(db, req.params.year);
  if (!detail) {
    return res.status(404).json({ error: 'Edição não encontrada no arquivo.' });
  }
  return res.json(detail);
});

router.get('/search', (req, res) => {
  const db = getDb();
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  return res.json(searchArchiveNominees(db, q, { limit }));
});

export default router;

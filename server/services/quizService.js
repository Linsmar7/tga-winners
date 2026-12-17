import crypto from 'node:crypto';

export const QUIZ_MODES = ['edition', 'mix', 'goty_run'];
export const MIX_QUESTION_COUNTS = [10, 20];

export const QUIZ_SCORING = {
  base_points: 100,
  goty_bonus_points: 50,
  streak_step_points: 25,
  streak_max_bonus: 100,
};

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function isGotyCategory(name) {
  return String(name || '').trim().toLowerCase() === 'game of the year';
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sanitizeGuestName(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 30);
  return cleaned.length > 0 ? cleaned : null;
}

function computeCurrentStreak(answers) {
  let streak = 0;
  for (let i = answers.length - 1; i >= 0; i -= 1) {
    if (answers[i]?.is_correct) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function loadEligibleCategories(db, { editionYear = null, onlyArchive = false, onlyGoty = false } = {}) {
  const conditions = [];
  const params = [];

  if (editionYear !== null) {
    conditions.push('e.year = ?');
    params.push(editionYear);
    conditions.push('(e.is_archive = 1 OR e.is_finished = 1)');
  } else if (onlyArchive) {
    conditions.push('e.is_archive = 1');
  } else {
    conditions.push('(e.is_archive = 1 OR e.is_finished = 1)');
  }

  if (onlyGoty) {
    conditions.push("LOWER(TRIM(c.name)) = 'game of the year'");
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
         e.id AS edition_id,
         e.year AS edition_year,
         e.is_archive AS edition_is_archive,
         c.id AS category_id,
         c.name AS category_name,
         c.display_order AS display_order,
         n.id AS nominee_id,
         n.name AS nominee_name,
         n.description AS nominee_description,
         n.image_url AS nominee_image_url,
         n.is_winner AS is_winner
       FROM editions e
       INNER JOIN categories c ON c.edition_id = e.id
       INNER JOIN nominees n ON n.category_id = c.id
       ${whereClause}
       ORDER BY e.year ASC, c.display_order ASC, c.id ASC, n.id ASC`
    )
    .all(...params);

  const byCategory = new Map();
  for (const row of rows) {
    let entry = byCategory.get(row.category_id);
    if (!entry) {
      entry = {
        edition_id: row.edition_id,
        edition_year: row.edition_year,
        edition_is_archive: Boolean(row.edition_is_archive),
        category_id: row.category_id,
        category_name: row.category_name,
        display_order: row.display_order,
        is_goty: isGotyCategory(row.category_name),
        nominees: [],
        winner_nominee_ids: [],
      };
      byCategory.set(row.category_id, entry);
    }

    entry.nominees.push({
      id: row.nominee_id,
      name: row.nominee_name,
      description: row.nominee_description || null,
      image_url: row.nominee_image_url || null,
    });
    if (row.is_winner) {
      entry.winner_nominee_ids.push(row.nominee_id);
    }
  }

  return Array.from(byCategory.values()).filter(
    (cat) => cat.winner_nominee_ids.length > 0 && cat.nominees.length >= 2
  );
}

function buildMixSelection(pool, requestedCount) {
  const count = Math.min(requestedCount, pool.length);
  const byYear = new Map();
  for (const item of pool) {
    if (!byYear.has(item.edition_year)) byYear.set(item.edition_year, []);
    byYear.get(item.edition_year).push(item);
  }

  const buckets = shuffleArray(Array.from(byYear.values()).map((items) => shuffleArray(items)));
  const selected = [];

  while (selected.length < count) {
    let pickedAny = false;
    for (const bucket of buckets) {
      if (selected.length >= count) break;
      if (bucket.length > 0) {
        selected.push(bucket.pop());
        pickedAny = true;
      }
    }
    if (!pickedAny) break;
  }

  return shuffleArray(selected);
}

function formatPublicQuestion(storedQuestion, answerRecord = null) {
  const base = {
    question_index: storedQuestion.question_index,
    edition_year: storedQuestion.edition_year,
    category_id: storedQuestion.category_id,
    category_name: storedQuestion.category_name,
    is_goty: Boolean(storedQuestion.is_goty),
    // Anti-spoiler: apenas dados públicos dos indicados, nunca is_winner
    nominees: storedQuestion.nominees.map((nom) => ({
      id: nom.id,
      name: nom.name,
      description: nom.description || null,
      image_url: nom.image_url || null,
    })),
  };

  if (answerRecord) {
    return {
      ...base,
      answer: {
        selected_nominee_id: answerRecord.selected_nominee_id,
        is_correct: Boolean(answerRecord.is_correct),
        winner_nominee_id: answerRecord.winner_nominee_id,
        winner_nominee_ids: answerRecord.winner_nominee_ids,
        winner_name: answerRecord.winner_name,
        streak: answerRecord.streak,
        score_delta: answerRecord.score_delta,
        answered_at: answerRecord.answered_at,
      },
    };
  }

  return {
    ...base,
    answer: null,
  };
}

function formatPublicSession(row, storedQuestions, answers, playerUsername = null) {
  const answersByIndex = new Map(answers.map((a) => [a.question_index, a]));
  const totalQuestions = storedQuestions.length;
  const answeredCount = answers.length;
  const currentStreak = computeCurrentStreak(answers);
  const accuracyPct =
    totalQuestions > 0 ? Math.round(((row.correct_count || 0) / totalQuestions) * 100) : 0;

  return {
    session: {
      id: row.id,
      user_id: row.user_id || null,
      player_name: playerUsername || row.guest_name || null,
      guest_name: row.guest_name || null,
      is_authenticated: Boolean(row.user_id),
      mode: row.mode,
      target_year: row.target_year || null,
      score: row.score || 0,
      correct_count: row.correct_count || 0,
      answered_count: answeredCount,
      total_questions: totalQuestions,
      accuracy_pct: accuracyPct,
      current_streak: currentStreak,
      best_streak: row.best_streak || 0,
      started_at: row.started_at,
      finished_at: row.finished_at || null,
      is_finished: Boolean(row.finished_at),
    },
    scoring: QUIZ_SCORING,
    questions: storedQuestions.map((q) =>
      formatPublicQuestion(q, answersByIndex.get(q.question_index) || null)
    ),
  };
}

export function getQuizMeta(db, user = null) {
  const allEligible = loadEligibleCategories(db, { onlyArchive: false });
  const archiveEligible = allEligible.filter((c) => c.edition_is_archive);
  const effectivePool = archiveEligible.length > 0 ? archiveEligible : allEligible;

  const editionMap = new Map();
  for (const cat of allEligible) {
    let entry = editionMap.get(cat.edition_year);
    if (!entry) {
      entry = {
        year: cat.edition_year,
        is_archive: cat.edition_is_archive,
        categories_count: 0,
        has_goty: false,
      };
      editionMap.set(cat.edition_year, entry);
    }
    entry.categories_count += 1;
    if (cat.is_goty) entry.has_goty = true;
  }

  const editions = Array.from(editionMap.values()).sort((a, b) => b.year - a.year);
  const gotyPool = effectivePool.filter((c) => c.is_goty);
  const gotyYears = Array.from(new Set(gotyPool.map((c) => c.edition_year))).sort((a, b) => a - b);

  let userStats = null;
  if (user?.id) {
    const agg = db
      .prepare(
        `SELECT
           COUNT(*) AS total_finished,
           MAX(score) AS best_score,
           MAX(best_streak) AS best_streak,
           SUM(correct_count) AS total_correct,
           SUM(total_questions) AS total_questions
         FROM archive_quiz_sessions
         WHERE user_id = ? AND finished_at IS NOT NULL`
      )
      .get(user.id);

    const totalFinished = Number(agg?.total_finished || 0);
    const totalQ = Number(agg?.total_questions || 0);
    userStats = {
      total_finished: totalFinished,
      best_score: Number(agg?.best_score || 0),
      best_streak: Number(agg?.best_streak || 0),
      avg_accuracy_pct:
        totalQ > 0 ? Math.round((Number(agg?.total_correct || 0) / totalQ) * 100) : 0,
    };
  }

  return {
    editions,
    goty_run: {
      total_questions: gotyPool.length,
      min_year: gotyYears.length > 0 ? gotyYears[0] : null,
      max_year: gotyYears.length > 0 ? gotyYears[gotyYears.length - 1] : null,
    },
    mix: {
      available_questions: effectivePool.length,
      options: MIX_QUESTION_COUNTS.filter((n) => n <= effectivePool.length || n === 10),
    },
    scoring: QUIZ_SCORING,
    user_stats: userStats,
  };
}

export function createQuizSession(
  db,
  { user = null, guest_name = null, mode, target_year = null, question_count = 10 } = {}
) {
  if (!QUIZ_MODES.includes(mode)) {
    throw createHttpError(
      400,
      'Modo de minigame inválido. Use "edition", "mix" ou "goty_run".'
    );
  }

  let selectedCategories = [];
  let normalizedTargetYear = null;

  if (mode === 'edition') {
    const parsedYear = Number(target_year);
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      throw createHttpError(400, 'Informe um ano válido para jogar por edição.');
    }

    const categories = loadEligibleCategories(db, { editionYear: parsedYear });
    if (categories.length === 0) {
      throw createHttpError(
        404,
        `Nenhuma categoria decidida encontrada para o TGA ${parsedYear}.`
      );
    }

    // Categorias regulares na ordem da cerimônia + Game of the Year por último como clímax
    const regular = categories.filter((c) => !c.is_goty);
    const goty = categories.filter((c) => c.is_goty);
    selectedCategories = [...regular, ...goty];
    normalizedTargetYear = parsedYear;
  } else if (mode === 'goty_run') {
    let categories = loadEligibleCategories(db, { onlyArchive: true, onlyGoty: true });
    if (categories.length === 0) {
      categories = loadEligibleCategories(db, { onlyArchive: false, onlyGoty: true });
    }
    if (categories.length === 0) {
      throw createHttpError(404, 'Nenhuma edição histórica de Game of the Year disponível.');
    }
    // Ordem cronológica 2014 -> 2025
    selectedCategories = categories.sort((a, b) => a.edition_year - b.edition_year);
  } else if (mode === 'mix') {
    const parsedCount = Number(question_count);
    const desiredCount = MIX_QUESTION_COUNTS.includes(parsedCount) ? parsedCount : 10;

    let pool = loadEligibleCategories(db, { onlyArchive: true });
    if (pool.length === 0) {
      pool = loadEligibleCategories(db, { onlyArchive: false });
    }
    if (pool.length === 0) {
      throw createHttpError(404, 'Nenhuma edição histórica disponível para o Mix Aleatório.');
    }
    selectedCategories = buildMixSelection(pool, desiredCount);
  }

  const storedQuestions = selectedCategories.map((cat, idx) => ({
    question_index: idx,
    edition_year: cat.edition_year,
    category_id: cat.category_id,
    category_name: cat.category_name,
    is_goty: cat.is_goty,
    nominees: shuffleArray(cat.nominees),
    winner_nominee_ids: cat.winner_nominee_ids,
  }));

  const userId = user?.id ? Number(user.id) : null;
  const safeGuestName = userId ? null : sanitizeGuestName(guest_name);
  const startedAt = new Date().toISOString();

  const insertResult = db
    .prepare(
      `INSERT INTO archive_quiz_sessions (
         user_id,
         guest_name,
         mode,
         target_year,
         questions_json,
         answers_json,
         score,
         correct_count,
         total_questions,
         best_streak,
         started_at,
         finished_at
       ) VALUES (?, ?, ?, ?, ?, '[]', 0, 0, ?, 0, ?, NULL)`
    )
    .run(
      userId,
      safeGuestName,
      mode,
      normalizedTargetYear,
      JSON.stringify(storedQuestions),
      storedQuestions.length,
      startedAt
    );

  const row = db
    .prepare('SELECT * FROM archive_quiz_sessions WHERE id = ?')
    .get(insertResult.lastInsertRowid);

  return formatPublicSession(row, storedQuestions, [], user?.username || null);
}

export function getQuizSession(db, sessionId, user = null) {
  const id = Number(sessionId);
  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(400, 'ID de partida inválido.');
  }

  const row = db
    .prepare(
      `SELECT s.*, u.username AS user_username
       FROM archive_quiz_sessions s
       LEFT JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(id);

  if (!row) {
    throw createHttpError(404, 'Partida do minigame não encontrada.');
  }

  if (row.user_id !== null && (!user || Number(user.id) !== Number(row.user_id))) {
    throw createHttpError(403, 'Você não tem permissão para acessar esta partida.');
  }

  const storedQuestions = JSON.parse(row.questions_json || '[]');
  const answers = JSON.parse(row.answers_json || '[]');

  return formatPublicSession(row, storedQuestions, answers, row.user_username || null);
}

export function submitQuizAnswer(db, { sessionId, questionIndex, nomineeId, user = null }) {
  const id = Number(sessionId);
  const qIndex = Number(questionIndex);
  const selectedNomineeId = Number(nomineeId);

  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(400, 'ID de partida inválido.');
  }
  if (!Number.isInteger(qIndex) || qIndex < 0) {
    throw createHttpError(400, 'Índice da pergunta inválido.');
  }
  if (!Number.isInteger(selectedNomineeId) || selectedNomineeId <= 0) {
    throw createHttpError(400, 'Indicado selecionado inválido.');
  }

  const tx = db.transaction(() => {
    const row = db.prepare('SELECT * FROM archive_quiz_sessions WHERE id = ?').get(id);
    if (!row) {
      throw createHttpError(404, 'Partida do minigame não encontrada.');
    }

    if (row.user_id !== null && (!user || Number(user.id) !== Number(row.user_id))) {
      throw createHttpError(403, 'Você não tem permissão para responder nesta partida.');
    }

    if (row.finished_at) {
      throw createHttpError(409, 'Esta partida já foi encerrada.');
    }

    const storedQuestions = JSON.parse(row.questions_json || '[]');
    const answers = JSON.parse(row.answers_json || '[]');

    const question = storedQuestions[qIndex];
    if (!question) {
      throw createHttpError(400, 'Pergunta não encontrada nesta partida.');
    }

    if (answers.some((a) => a.question_index === qIndex)) {
      throw createHttpError(409, 'Esta pergunta já foi respondida.');
    }

    const nomineeExists = question.nominees.some((n) => Number(n.id) === selectedNomineeId);
    if (!nomineeExists) {
      throw createHttpError(400, 'O indicado escolhido não pertence a esta pergunta.');
    }

    const winnerIds = (question.winner_nominee_ids || []).map(Number);
    const isCorrect = winnerIds.includes(selectedNomineeId);
    const winnerNominees = question.nominees.filter((n) => winnerIds.includes(Number(n.id)));
    const winnerName = winnerNominees.map((n) => n.name).join(' & ');

    const previousStreak = computeCurrentStreak(answers);
    const streak = isCorrect ? previousStreak + 1 : 0;
    const bestStreak = Math.max(Number(row.best_streak || 0), streak);

    const basePoints = isCorrect ? QUIZ_SCORING.base_points : 0;
    const gotyBonus =
      isCorrect && row.mode !== 'goty_run' && question.is_goty
        ? QUIZ_SCORING.goty_bonus_points
        : 0;
    const streakBonus =
      isCorrect && streak >= 2
        ? Math.min(QUIZ_SCORING.streak_max_bonus, (streak - 1) * QUIZ_SCORING.streak_step_points)
        : 0;
    const scoreDelta = basePoints + gotyBonus + streakBonus;

    const newScore = Number(row.score || 0) + scoreDelta;
    const newCorrectCount = Number(row.correct_count || 0) + (isCorrect ? 1 : 0);
    const answeredAt = new Date().toISOString();

    answers.push({
      question_index: qIndex,
      selected_nominee_id: selectedNomineeId,
      is_correct: isCorrect,
      winner_nominee_id: winnerIds[0] || null,
      winner_nominee_ids: winnerIds,
      winner_name: winnerName,
      streak,
      score_delta: scoreDelta,
      answered_at: answeredAt,
    });

    const isFinished = answers.length >= storedQuestions.length;
    const finishedAt = isFinished ? answeredAt : null;

    db.prepare(
      `UPDATE archive_quiz_sessions
       SET answers_json = ?,
           score = ?,
           correct_count = ?,
           best_streak = ?,
           finished_at = ?
       WHERE id = ?`
    ).run(JSON.stringify(answers), newScore, newCorrectCount, bestStreak, finishedAt, id);

    const totalQuestions = storedQuestions.length;

    return {
      session_id: id,
      question_index: qIndex,
      selected_nominee_id: selectedNomineeId,
      is_correct: isCorrect,
      winner_nominee_id: winnerIds[0] || null,
      winner_nominee_ids: winnerIds,
      winner_name: winnerName,
      streak,
      best_streak: bestStreak,
      score_delta: scoreDelta,
      base_points: basePoints,
      goty_bonus: gotyBonus,
      streak_bonus: streakBonus,
      total_score: newScore,
      correct_count: newCorrectCount,
      answered_count: answers.length,
      total_questions: totalQuestions,
      accuracy_pct: totalQuestions > 0 ? Math.round((newCorrectCount / totalQuestions) * 100) : 0,
      is_finished: isFinished,
      finished_at: finishedAt,
    };
  });

  return tx();
}

export function getQuizLeaderboard(
  db,
  { mode = 'all', year = null, questionCount = null, limit = 30 } = {}
) {
  const normalizedMode = QUIZ_MODES.includes(mode) ? mode : 'all';
  const parsedYear = year !== null && year !== '' ? Number(year) : null;
  const parsedQuestionCount =
    questionCount !== null && questionCount !== '' ? Number(questionCount) : null;
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 30));

  const conditions = [
    's.finished_at IS NOT NULL',
    "(s.user_id IS NOT NULL OR (s.guest_name IS NOT NULL AND TRIM(s.guest_name) != ''))",
  ];
  const params = [];

  if (normalizedMode !== 'all') {
    conditions.push('s.mode = ?');
    params.push(normalizedMode);
  }

  if (normalizedMode === 'edition' && Number.isInteger(parsedYear)) {
    conditions.push('s.target_year = ?');
    params.push(parsedYear);
  }

  if (normalizedMode === 'mix' && MIX_QUESTION_COUNTS.includes(parsedQuestionCount)) {
    conditions.push('s.total_questions = ?');
    params.push(parsedQuestionCount);
  }

  const rows = db
    .prepare(
      `SELECT
         s.id,
         s.user_id,
         s.guest_name,
         u.username AS user_username,
         s.mode,
         s.target_year,
         s.score,
         s.correct_count,
         s.total_questions,
         s.best_streak,
         s.started_at,
         s.finished_at
       FROM archive_quiz_sessions s
       LEFT JOIN users u ON u.id = s.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.score DESC, s.correct_count DESC, s.best_streak DESC, s.finished_at ASC`
    )
    .all(...params);

  // Deduplica por jogador mantendo a melhor partida dentro do filtro atual
  const bestByPlayer = new Map();
  for (const row of rows) {
    const playerName = row.user_username || row.guest_name;
    if (!playerName) continue;

    const playerKey = row.user_id
      ? `user:${row.user_id}`
      : `guest:${playerName.trim().toLowerCase()}`;

    const existing = bestByPlayer.get(playerKey);
    if (!existing) {
      const accuracyPct =
        row.total_questions > 0
          ? Math.round((row.correct_count / row.total_questions) * 100)
          : 0;
      bestByPlayer.set(playerKey, {
        key: playerKey,
        session_id: row.id,
        user_id: row.user_id || null,
        player_name: playerName,
        is_guest: !row.user_id,
        mode: row.mode,
        target_year: row.target_year || null,
        score: row.score,
        correct_count: row.correct_count,
        total_questions: row.total_questions,
        accuracy_pct: accuracyPct,
        best_streak: row.best_streak,
        finished_at: row.finished_at,
        attempts_count: 1,
      });
    } else {
      existing.attempts_count += 1;
    }
  }

  const sorted = Array.from(bestByPlayer.values()).sort(
    (a, b) =>
      b.score - a.score ||
      b.accuracy_pct - a.accuracy_pct ||
      b.correct_count - a.correct_count ||
      b.best_streak - a.best_streak ||
      String(a.finished_at).localeCompare(String(b.finished_at)) ||
      a.player_name.localeCompare(b.player_name, 'pt-BR')
  );

  // Atribui posições com empates reais (#1, #1, #3)
  let currentPosition = 0;
  let prev = null;
  const ranked = sorted.map((entry, idx) => {
    if (
      !prev ||
      entry.score !== prev.score ||
      entry.correct_count !== prev.correct_count ||
      entry.best_streak !== prev.best_streak
    ) {
      currentPosition = idx + 1;
    }
    prev = entry;
    return {
      position: currentPosition,
      ...entry,
    };
  });

  return {
    mode: normalizedMode,
    year: normalizedMode === 'edition' && Number.isInteger(parsedYear) ? parsedYear : null,
    question_count:
      normalizedMode === 'mix' && MIX_QUESTION_COUNTS.includes(parsedQuestionCount)
        ? parsedQuestionCount
        : null,
    total_players: ranked.length,
    total_sessions: rows.length,
    entries: ranked.slice(0, safeLimit),
  };
}

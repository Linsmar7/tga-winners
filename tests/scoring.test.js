import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeRankingAndStats, buildVoterDetails, buildHeadToHead } from '../server/scoring.js';
import {
  computeBingoLeaderboard,
  computePersonalTgaScore,
  computeUserBingoAndPredictionsScore,
  normalizePersonalTgaMatchName,
} from '../server/scoring/bingo.js';
import { LEGACY_BASELINE_DATE } from '../server/db.js';

describe('computeRankingAndStats', () => {
  const categories = [
    { id: 1, name: 'Game of the Year', display_order: 1, points_weight: 5 },
    { id: 2, name: 'Best Direction', display_order: 2, points_weight: 5 },
    { id: 3, name: 'Best Indie', display_order: 3, points_weight: 5 },
  ];

  const nominees = [
    { id: 10, category_id: 1, name: 'Game A', image_url: 'https://img/a.jpg', is_winner: true, decided_at: '2026-12-10T22:00:00.000Z' },
    { id: 11, category_id: 1, name: 'Game B', image_url: null, is_winner: false },
    { id: 20, category_id: 2, name: 'Dir A', image_url: null, is_winner: false },
    { id: 21, category_id: 2, name: 'Dir B', image_url: null, is_winner: true, decided_at: '2026-12-10T22:05:00.000Z' },
    { id: 30, category_id: 3, name: 'Indie A', image_url: null, is_winner: true, decided_at: '2026-12-10T22:10:00.000Z' },
    { id: 31, category_id: 3, name: 'Indie B', image_url: null, is_winner: false },
  ];

  it('aplica +5 por Vai Ganhar e +1 bônus zebra apenas quando diferente do palpite principal', () => {
    const voters = [
      { id: 1, nickname: 'Alice' },
      { id: 2, nickname: 'Bob' },
      { id: 3, nickname: 'Carol' },
    ];

    const votes = [
      { voter_id: 1, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 10 },
      { voter_id: 1, category_id: 2, will_win_nominee_id: 20, want_win_nominee_id: 21 },
      { voter_id: 1, category_id: 3, will_win_nominee_id: 31, want_win_nominee_id: 31 },
      { voter_id: 2, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 11 },
      { voter_id: 2, category_id: 2, will_win_nominee_id: 20, want_win_nominee_id: 20 },
      { voter_id: 3, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 11 },
      { voter_id: 3, category_id: 2, will_win_nominee_id: 20, want_win_nominee_id: 20 },
      { voter_id: 3, category_id: 3, will_win_nominee_id: 30, want_win_nominee_id: 31 },
    ];

    const result = computeRankingAndStats({ categories, nominees, voters, votes });

    assert.equal(result.ranking[0].nickname, 'Carol');
    assert.equal(result.ranking[0].total_points, 10);
    assert.equal(result.ranking[0].will_win_hits, 2);
    assert.equal(result.ranking[0].hit_goty, true);

    assert.equal(result.ranking[1].nickname, 'Alice');
    assert.equal(result.ranking[1].total_points, 6);
    assert.equal(result.ranking[1].will_win_hits, 1);
    assert.equal(result.ranking[1].want_win_bonus_hits, 1);

    assert.equal(result.ranking[2].nickname, 'Bob');
    assert.equal(result.ranking[2].total_points, 5);

    assert.equal(result.stats.barbada.category_name, 'Game of the Year');
    assert.equal(result.stats.barbada.percentage, 100);
    assert.equal(result.stats.barbada.winner_image_url, 'https://img/a.jpg');

    assert.equal(result.stats.zebra.category_name, 'Best Direction');
    assert.equal(result.stats.zebra.percentage, 0);

    assert.equal(result.stats.queridinho.votes_count, 2);
    assert.equal(result.stats.mais_iludido.nickname, 'Carol');
    assert.equal(result.stats.mais_iludido.lost_want_win_count, 3);

    // Único Visionário: Carol foi a única a acertar Indie A entre 2 votantes em Best Indie
    assert.equal(result.stats.unique_visionaries.length, 1);
    assert.equal(result.stats.unique_visionaries[0].nickname, 'Carol');

    // Consenso e linha do tempo de evolução (início 17/11/2026 + 3 eventos)
    assert.equal(result.consensus.length, 3);
    assert.equal(result.evolution.steps.length, 4);
    assert.equal(result.evolution.steps[0].timestamp, LEGACY_BASELINE_DATE);
    assert.equal(result.evolution.steps[3].standings[3].points, 10);
  });

  it('atribui empates reais (#1, #1, #3), suporta peso customizado e palpites extras (side bets)', () => {
    const weightedCats = [
      { id: 1, name: 'Game of the Year', display_order: 1, points_weight: 10 },
    ];
    const noms = [
      { id: 10, category_id: 1, name: 'GTA VI', is_winner: true },
      { id: 11, category_id: 1, name: 'Silksong', is_winner: false },
    ];
    const sideBets = [
      { id: 100, question: 'HL3 aparece?', options: ['Sim', 'Não'], points: 3, correct_option: 'Não', display_order: 1 },
    ];
    const voters = [
      { id: 1, nickname: 'Bruno' },
      { id: 2, nickname: 'Ana' },
      { id: 3, nickname: 'Carlos' },
    ];
    const votes = [
      { voter_id: 1, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 10 },
      { voter_id: 2, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 10 },
      { voter_id: 3, category_id: 1, will_win_nominee_id: 11, want_win_nominee_id: 11 },
    ];
    const sideBetVotes = [
      { voter_id: 1, side_bet_id: 100, selected_option: 'Não' },
      { voter_id: 2, side_bet_id: 100, selected_option: 'Não' },
      { voter_id: 3, side_bet_id: 100, selected_option: 'Sim' },
    ];

    const res = computeRankingAndStats({
      categories: weightedCats,
      nominees: noms,
      voters,
      votes,
      sideBets,
      sideBetVotes,
    });

    assert.equal(res.ranking[0].nickname, 'Ana');
    assert.equal(res.ranking[0].position, 1);
    assert.equal(res.ranking[0].total_points, 13); // 10 GOTY + 3 side bet
    assert.equal(res.ranking[1].nickname, 'Bruno');
    assert.equal(res.ranking[1].position, 1); // empate real!
    assert.equal(res.ranking[1].total_points, 13);
    assert.equal(res.ranking[2].nickname, 'Carlos');
    assert.equal(res.ranking[2].position, 3); // pula para #3!
    assert.equal(res.ranking[2].total_points, 0);
  });

  it('usa maior número de acertos em Vai Ganhar como desempate', () => {
    const voters = [
      { id: 1, nickname: 'ZebraMaster' },
      { id: 2, nickname: 'MainPicker' },
    ];
    const cats = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      name: `Cat ${i + 1}`,
      display_order: i + 1,
      points_weight: 5,
    }));
    const noms = cats.flatMap((c) => [
      { id: c.id * 10 + 1, category_id: c.id, name: `Win ${c.id}`, is_winner: true },
      { id: c.id * 10 + 2, category_id: c.id, name: `Lose ${c.id}`, is_winner: false },
    ]);
    const tieVotes = [
      ...[1, 2, 3, 4, 5].map((cid) => ({
        voter_id: 1,
        category_id: cid,
        will_win_nominee_id: cid * 10 + 2,
        want_win_nominee_id: cid * 10 + 1,
      })),
      {
        voter_id: 2,
        category_id: 1,
        will_win_nominee_id: 11,
        want_win_nominee_id: 11,
      },
    ];

    const res = computeRankingAndStats({
      categories: cats,
      nominees: noms,
      voters,
      votes: tieVotes,
    });
    assert.equal(res.ranking[0].nickname, 'MainPicker');
    assert.equal(res.ranking[0].position, 1);
    assert.equal(res.ranking[1].nickname, 'ZebraMaster');
    assert.equal(res.ranking[1].position, 2);
  });

  it('monta detalhes do participante e comparador Head-to-Head corretamente', () => {
    const details = buildVoterDetails({
      voter: { id: 1, nickname: 'Linsmar' },
      categories,
      nominees,
      votes: [
        { voter_id: 1, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 10 },
        { voter_id: 1, category_id: 2, will_win_nominee_id: 20, want_win_nominee_id: 21 },
      ],
    });
    assert.equal(details.voter.total_points, 6);
    assert.equal(details.categories[0].points, 5);
    assert.equal(details.categories[1].points, 1);
    assert.equal(details.categories[1].upset_bonus, true);

    const h2h = buildHeadToHead({
      voterA: { id: 1, nickname: 'Linsmar' },
      voterB: { id: 2, nickname: 'Amigo' },
      categories,
      nominees,
      votesA: [
        { voter_id: 1, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 10 },
        { voter_id: 1, category_id: 2, will_win_nominee_id: 20, want_win_nominee_id: 21 },
      ],
      votesB: [
        { voter_id: 2, category_id: 1, will_win_nominee_id: 10, want_win_nominee_id: 11 },
        { voter_id: 2, category_id: 2, will_win_nominee_id: 21, want_win_nominee_id: 21 },
      ],
    });
    assert.equal(h2h.summary.shared_will_count, 2);
    assert.equal(h2h.summary.same_will_count, 1);
    assert.equal(h2h.summary.agreement_will_pct, 50);
    assert.equal(h2h.categories[0].will_match, true);
    assert.equal(h2h.categories[1].is_divergent, true);
  });

  it('atribui novos selos das premiações com descrições e regras explicativas', () => {
    const cats = [
      { id: 1, name: 'Game of the Year', display_order: 1, points_weight: 10 },
      { id: 2, name: 'Best Direction', display_order: 2, points_weight: 5 },
      { id: 3, name: 'Best Indie', display_order: 3, points_weight: 5 },
      { id: 4, name: 'Best Art', display_order: 4, points_weight: 5 },
    ];
    const noms = cats.flatMap((c) => [
      { id: c.id * 10 + 1, category_id: c.id, name: `Win ${c.id}`, is_winner: true },
      { id: c.id * 10 + 2, category_id: c.id, name: `Lose ${c.id}`, is_winner: false },
    ]);
    const voters = [
      { id: 1, nickname: 'Gabaritou' },
      { id: 2, nickname: 'Rebelde' },
      { id: 3, nickname: 'Maioria' },
    ];
    const votes = [
      // Gabaritou acerta todas as 4 (streak 4 -> Em Chamas, Sniper 100%, GOTY, Peso Pesado, 100% Focado)
      ...cats.map((c) => ({
        voter_id: 1,
        category_id: c.id,
        will_win_nominee_id: c.id * 10 + 1,
        want_win_nominee_id: c.id * 10 + 1,
      })),
      // Rebelde vota tudo no perdedor (0 acertos em Quero -> Zica do Coração, Mais Iludido)
      ...cats.map((c) => ({
        voter_id: 2,
        category_id: c.id,
        will_win_nominee_id: c.id * 10 + 2,
        want_win_nominee_id: c.id * 10 + 2,
      })),
      // Maioria vota igual a Gabaritou em 3 categorias e diferente em 1 (zebra em Best Art)
      { voter_id: 3, category_id: 1, will_win_nominee_id: 11, want_win_nominee_id: 12 },
      { voter_id: 3, category_id: 2, will_win_nominee_id: 21, want_win_nominee_id: 22 },
      { voter_id: 3, category_id: 3, will_win_nominee_id: 31, want_win_nominee_id: 32 },
      { voter_id: 3, category_id: 4, will_win_nominee_id: 42, want_win_nominee_id: 41 },
    ];

    const res = computeRankingAndStats({ categories: cats, nominees: noms, voters, votes });

    assert.ok(Array.isArray(res.stats.badge_catalog));
    assert.ok(res.stats.badge_catalog.length >= 15);

    const gabaritou = res.ranking.find((r) => r.nickname === 'Gabaritou');
    const gabIds = new Set(gabaritou.badges.map((b) => b.id));
    assert.ok(gabIds.has('goty'));
    assert.ok(gabIds.has('sniper'));
    assert.ok(gabIds.has('hot_streak'));
    assert.ok(gabIds.has('heavy_hitter'));
    assert.ok(gabIds.has('completionist'));
    assert.ok(gabIds.has('oracle'));

    const rebelde = res.ranking.find((r) => r.nickname === 'Rebelde');
    const rebIds = new Set(rebelde.badges.map((b) => b.id));
    assert.ok(rebIds.has('heart_breaker'));
    assert.ok(rebIds.has('iludido'));
    assert.ok(rebIds.has('contrarian'));

    const maioria = res.ranking.find((r) => r.nickname === 'Maioria');
    const maiIds = new Set(maioria.badges.map((b) => b.id));
    assert.ok(maiIds.has('zebra_hunter'));

    // Todos os selos devem carregar description e rule não vazias para tooltip
    for (const entry of res.ranking) {
      for (const b of entry.badges) {
        assert.ok(typeof b.description === 'string' && b.description.length > 10);
        assert.ok(typeof b.rule === 'string' && b.rule.length > 10);
      }
    }
  });
});

describe('Bingo 5x5 e Previsões (pontuação separada)', () => {
  it('calcula casas (+2), linhas (+10), espaço livre, blackout (+25) e previsões (+5 + marcos)', () => {
    // 1 linha horizontal (0..4) + espaço livre no centro (12) + diagonal principal (0,6,12,18,24)
    const cells = Array.from({ length: 25 }, (_, pos) => ({
      position: pos,
      text: `Evento ${pos + 1}`,
      is_marked: [0, 1, 2, 3, 4, 6, 18, 24].includes(pos),
    }));

    const predictions = Array.from({ length: 10 }, (_, idx) => ({
      text: `Previsão ${idx + 1}`,
      is_hit: idx < 5, // 5 acertos -> 5*5 = 25 + 5 marco = 30
    }));

    const score = computeUserBingoAndPredictionsScore({
      centerIsFree: true,
      cells,
      predictions,
    });

    assert.equal(score.marked_cells_count, 8);
    assert.equal(score.cell_points, 16); // 8 * 2 (espaço livre não soma +2)
    assert.equal(score.completed_lines_count, 2); // Linha 1 + Diagonal Principal
    assert.equal(score.line_points, 20); // 2 * 10
    assert.equal(score.is_blackout, false);
    assert.equal(score.bingo_points, 36);

    assert.equal(score.predictions_count, 10);
    assert.equal(score.predictions_hits, 5);
    assert.equal(score.predictions_base_points, 25);
    assert.equal(score.predictions_milestone_bonus, 5);
    assert.equal(score.predictions_points, 30);

    assert.equal(score.total_points, 66); // 36 + 30
  });

  it('concede bônus de Cartela Cheia (+25) e gabarito 20/20 nas previsões, ignorando casas vazias', () => {
    const emptyMarked = Array.from({ length: 25 }, (_, pos) => ({
      position: pos,
      text: '',
      is_marked: true,
    }));
    const emptyScore = computeUserBingoAndPredictionsScore({
      centerIsFree: false,
      cells: emptyMarked,
      predictions: [],
    });
    assert.equal(emptyScore.total_points, 0);
    assert.equal(emptyScore.completed_lines_count, 0);

    const fullCells = Array.from({ length: 25 }, (_, pos) => ({
      position: pos,
      text: `Item ${pos + 1}`,
      is_marked: true,
    }));
    const fullPreds = Array.from({ length: 25 }, (_, idx) => ({
      text: `Prev ${idx + 1}`,
      is_hit: true,
    }));
    const fullScore = computeUserBingoAndPredictionsScore({
      centerIsFree: false,
      cells: fullCells,
      predictions: fullPreds, // deve truncar no máximo de 20
    });

    assert.equal(fullScore.marked_cells_count, 25);
    assert.equal(fullScore.completed_lines_count, 12);
    assert.equal(fullScore.is_blackout, true);
    assert.equal(fullScore.bingo_points, 25 * 2 + 12 * 10 + 25); // 195
    assert.equal(fullScore.predictions_count, 20);
    assert.equal(fullScore.predictions_hits, 20);
    assert.equal(fullScore.predictions_points, 20 * 5 + (5 + 10 + 15 + 25)); // 155
    assert.equal(fullScore.total_points, 350);
  });

  it('ordena placar do Bingo & Previsões com empates reais (#1, #1, #3)', () => {
    const board = computeBingoLeaderboard([
      {
        user_id: 1,
        username: 'Bruno',
        total_points: 40,
        completed_lines_count: 1,
        predictions_hits: 2,
        marked_cells_count: 10,
      },
      {
        user_id: 2,
        username: 'Ana',
        total_points: 40,
        completed_lines_count: 1,
        predictions_hits: 2,
        marked_cells_count: 10,
      },
      {
        user_id: 3,
        username: 'Carlos',
        total_points: 20,
        completed_lines_count: 0,
        predictions_hits: 4,
        marked_cells_count: 0,
      },
    ]);

    assert.equal(board[0].username, 'Ana');
    assert.equal(board[0].position, 1);
    assert.equal(board[1].username, 'Bruno');
    assert.equal(board[1].position, 1);
    assert.equal(board[2].username, 'Carlos');
    assert.equal(board[2].position, 3);
  });

  it('calcula pontuação pura do Meu TGA Pessoal: indicados (+2), vencedor (+5 / GOTY +10), gabarito (+5) e vínculos manuais', () => {
    assert.equal(normalizePersonalTgaMatchName("Baldur's Gate 3"), 'baldurs gate 3');
    assert.equal(normalizePersonalTgaMatchName('Pokémon Legends: Z-A'), 'pokemon legends z a');

    const categories = [
      { id: 1, name: 'Game of the Year' },
      { id: 2, name: 'Best Indie' },
      { id: 3, name: 'Best Narrative' },
    ];

    const officialNominees = [
      // GOTY (6 indicados)
      { id: 101, category_id: 1, name: 'Grand Theft Auto VI', is_winner: true },
      { id: 102, category_id: 1, name: 'Clair Obscur: Expedition 33', is_winner: false },
      { id: 103, category_id: 1, name: 'Hades II', is_winner: false },
      { id: 104, category_id: 1, name: 'Hollow Knight: Silksong', is_winner: false },
      { id: 105, category_id: 1, name: 'Death Stranding 2', is_winner: false },
      { id: 106, category_id: 1, name: 'Fable', is_winner: false },
      // Best Indie (2 indicados -> fácil testar gabarito)
      { id: 201, category_id: 2, name: 'Hades II', is_winner: true },
      { id: 202, category_id: 2, name: "Baldur's Gate 3", is_winner: false },
      // Best Narrative (2 indicados -> testa desvinculação manual)
      { id: 301, category_id: 3, name: 'Death Stranding 2', is_winner: false },
      { id: 302, category_id: 3, name: 'Clair Obscur: Expedition 33', is_winner: true },
    ];

    const picks = [
      // GOTY: 1 vínculo manual de apelido ("GTA 6" -> 101, vencedor!) + 1 auto-match com pontuação ignorada
      {
        category_id: 1,
        slot_position: 0,
        game_name: 'GTA 6',
        is_predicted_winner: true,
        matched_nominee_id: 101,
        is_manual_match: true,
      },
      {
        category_id: 1,
        slot_position: 1,
        game_name: 'Clair Obscur Expedition 33',
        is_predicted_winner: false,
        matched_nominee_id: null,
      },
      {
        category_id: 1,
        slot_position: 2,
        game_name: 'Half-Life 3', // não entrou
        is_predicted_winner: false,
      },
      // Best Indie: acerta os 2 indicados (gabarito +5!) + vencedor (+5)
      {
        category_id: 2,
        slot_position: 0,
        game_name: 'Hades II',
        is_predicted_winner: true,
      },
      {
        category_id: 2,
        slot_position: 1,
        game_name: 'Baldurs Gate 3',
        is_predicted_winner: false,
      },
      // Best Narrative: usuário desvinculou manualmente (não deve sofrer auto-match)
      {
        category_id: 3,
        slot_position: 0,
        game_name: 'Death Stranding 2',
        is_predicted_winner: false,
        matched_nominee_id: null,
        is_nominee_hit: false,
        is_manual_match: true,
      },
    ];

    const personal = computePersonalTgaScore({ categories, picks, officialNominees });

    // GOTY: 2 indicados (4) + GOTY winner (10) = 14
    // Best Indie: 2 indicados (4) + winner (5) + sweep (5) = 14
    // Best Narrative: 0
    assert.equal(personal.picks_count, 6);
    assert.equal(personal.filled_categories_count, 3);
    assert.equal(personal.nominee_hits_count, 4);
    assert.equal(personal.nominee_hit_points, 8);
    assert.equal(personal.winner_hits_count, 2);
    assert.equal(personal.goty_winner_hit, true);
    assert.equal(personal.winner_hit_points, 15);
    assert.equal(personal.sweep_categories_count, 1);
    assert.equal(personal.sweep_bonus_points, 5);
    assert.equal(personal.personal_tga_points, 28);

    // Integração no computeUserBingoAndPredictionsScore: total = bingo + previsões + Meu TGA
    const combined = computeUserBingoAndPredictionsScore({
      centerIsFree: false,
      cells: [{ position: 0, text: 'Kojima', is_marked: true }], // 2 pts
      predictions: [{ text: 'Trailer de GTA VI', is_hit: true }], // 5 pts
      personalCategories: categories,
      personalPicks: picks,
      officialNominees,
    });

    assert.equal(combined.bingo_points, 2);
    assert.equal(combined.predictions_points, 5);
    assert.equal(combined.personal_tga_points, 28);
    assert.equal(combined.total_points, 35);
    assert.equal(combined.personal_tga_goty_winner_hit, true);
    assert.equal(combined.personal_tga_sweeps_count, 1);
  });

  it('usa acertos do Meu TGA como desempate no placar do Bingo preservando empates reais', () => {
    const board = computeBingoLeaderboard([
      {
        user_id: 1,
        username: 'Diego',
        total_points: 20,
        completed_lines_count: 0,
        predictions_hits: 0,
        personal_tga_winner_hits: 1,
        personal_tga_nominee_hits: 5,
        marked_cells_count: 0,
      },
      {
        user_id: 2,
        username: 'Bianca',
        total_points: 20,
        completed_lines_count: 0,
        predictions_hits: 0,
        personal_tga_winner_hits: 2,
        personal_tga_nominee_hits: 2,
        marked_cells_count: 0,
      },
      {
        user_id: 3,
        username: 'Alice',
        total_points: 20,
        completed_lines_count: 0,
        predictions_hits: 0,
        personal_tga_winner_hits: 2,
        personal_tga_nominee_hits: 2,
        marked_cells_count: 0,
      },
    ]);

    assert.equal(board[0].username, 'Alice');
    assert.equal(board[0].position, 1);
    assert.equal(board[1].username, 'Bianca');
    assert.equal(board[1].position, 1);
    assert.equal(board[2].username, 'Diego');
    assert.equal(board[2].position, 3);
  });
});

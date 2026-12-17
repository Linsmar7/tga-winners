import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPersonalTgaSlotsMap,
  computePersonalTgaClientSummary,
  filterGameSuggestions,
  findCategoryDuplicateKeys,
  findOfficialNomineeMatch,
  flattenPersonalTgaSlots,
  formatDeadlineCountdown,
  formatPersonalTgaForClipboard,
  getCategoryStatus,
  mergeGameSuggestions,
  normalizeGameKey,
} from '../src/lib/personalTga.js';

const sampleCategories = [
  { id: 1, name: 'Game of the Year', max_slots: 6, is_goty: true, nominees: [] },
  { id: 2, name: 'Best Art Direction', max_slots: 5, is_goty: false, nominees: [] },
];

test('buildPersonalTgaSlotsMap cria 6 slots para GOTY e 5 para demais categorias', () => {
  const map = buildPersonalTgaSlotsMap(sampleCategories, [
    {
      id: 10,
      category_id: 1,
      slot_position: 0,
      game_name: 'Grand Theft Auto VI',
      is_predicted_winner: true,
    },
    {
      id: 11,
      category_id: 2,
      slot_position: 2,
      game_name: 'Clair Obscur: Expedition 33',
      is_predicted_winner: false,
    },
  ]);

  assert.equal(map[1].length, 6);
  assert.equal(map[2].length, 5);
  assert.equal(map[1][0].game_name, 'Grand Theft Auto VI');
  assert.equal(map[1][0].is_predicted_winner, true);
  assert.equal(map[1][1].game_name, '');
  assert.equal(map[2][2].game_name, 'Clair Obscur: Expedition 33');
  assert.equal(map[2][0].game_name, '');
});

test('flattenPersonalTgaSlots ignora slots vazios e preserva vencedor previsto', () => {
  const map = buildPersonalTgaSlotsMap(sampleCategories, [
    { category_id: 1, slot_position: 1, game_name: 'Hades II', is_predicted_winner: true },
  ]);
  map[1][3].game_name = '  Hollow Knight: Silksong  ';

  const flat = flattenPersonalTgaSlots(sampleCategories, map);
  assert.deepEqual(flat, [
    {
      category_id: 1,
      slot_position: 1,
      game_name: 'Hades II',
      is_predicted_winner: true,
    },
    {
      category_id: 1,
      slot_position: 3,
      game_name: 'Hollow Knight: Silksong',
      is_predicted_winner: false,
    },
  ]);
});

test('findCategoryDuplicateKeys detecta jogos duplicados ignorando caixa e acentos', () => {
  const dups = findCategoryDuplicateKeys([
    { slot_position: 0, game_name: 'Pokémon Legends: Z-A' },
    { slot_position: 1, game_name: 'pokemon   legends: z-a' },
    { slot_position: 2, game_name: 'Hades II' },
  ]);

  assert.equal(dups.size, 1);
  assert.equal(dups.has(normalizeGameKey('Pokémon Legends: Z-A')), true);
});

test('getCategoryStatus e computePersonalTgaClientSummary calculam progresso corretamente', () => {
  const map = buildPersonalTgaSlotsMap(sampleCategories, [
    { category_id: 2, slot_position: 0, game_name: 'Game A', is_predicted_winner: true },
    { category_id: 2, slot_position: 1, game_name: 'Game B', is_predicted_winner: false },
    { category_id: 2, slot_position: 2, game_name: 'Game C', is_predicted_winner: false },
    { category_id: 2, slot_position: 3, game_name: 'Game D', is_predicted_winner: false },
    { category_id: 2, slot_position: 4, game_name: 'Game E', is_predicted_winner: false },
  ]);

  const cat1Status = getCategoryStatus(sampleCategories[0], map[1]);
  const cat2Status = getCategoryStatus(sampleCategories[1], map[2]);
  assert.equal(cat1Status.isFilled, false);
  assert.equal(cat1Status.isComplete, false);
  assert.equal(cat2Status.isFilled, true);
  assert.equal(cat2Status.isComplete, true);

  const summary = computePersonalTgaClientSummary(sampleCategories, map);
  assert.equal(summary.totalCategories, 2);
  assert.equal(summary.filledCategories, 1);
  assert.equal(summary.completeCategories, 1);
  assert.equal(summary.categoriesWithWinner, 1);
  assert.equal(summary.totalPicks, 5);
  assert.equal(summary.progressPct, 50);
});

test('mergeGameSuggestions e filterGameSuggestions priorizam jogos já digitados e filtram duplicados da categoria', () => {
  const map = buildPersonalTgaSlotsMap(sampleCategories, [
    { category_id: 1, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
    { category_id: 2, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: false },
    { category_id: 1, slot_position: 1, game_name: 'Fable', is_predicted_winner: false },
  ]);

  const merged = mergeGameSuggestions(['Death Stranding 2', 'gta vi'], map);
  assert.equal(merged[0], 'GTA VI');
  assert.equal(merged.includes('Fable'), true);
  assert.equal(merged.includes('Death Stranding 2'), true);

  const filtered = filterGameSuggestions({
    allSuggestions: merged,
    query: '',
    excludedKeys: new Set([normalizeGameKey('GTA VI')]),
  });
  assert.equal(filtered.includes('GTA VI'), false);
  assert.equal(filtered.includes('Fable'), true);
});

test('findOfficialNomineeMatch vincula por matched_nominee_id ou correspondência normalizada e respeita desvinculação manual', () => {
  const official = [
    { id: 101, name: 'Pokémon Legends: Z-A', is_winner: false },
    { id: 102, name: 'Grand Theft Auto VI', is_winner: true },
    { id: 103, name: "Baldur's Gate 3", is_winner: false },
  ];

  const byId = findOfficialNomineeMatch(
    { game_name: 'GTA 6', matched_nominee_id: 102 },
    official
  );
  assert.equal(byId?.id, 102);

  const byName = findOfficialNomineeMatch(
    { game_name: 'pokemon legends z a', matched_nominee_id: null },
    official
  );
  assert.equal(byName?.id, 101);

  const byPunctuation = findOfficialNomineeMatch(
    { game_name: 'Baldurs Gate 3', matched_nominee_id: null },
    official
  );
  assert.equal(byPunctuation?.id, 103);

  const manuallyUnlinked = findOfficialNomineeMatch(
    { game_name: 'Pokémon Legends: Z-A', matched_nominee_id: null, is_manual_match: true },
    official
  );
  assert.equal(manuallyUnlinked, null);
});

test('formatDeadlineCountdown formata dias, horas e minutos', () => {
  assert.equal(formatDeadlineCountdown((2 * 86400 + 3 * 3600 + 5 * 60) * 1000), '2d 03h 05m');
  assert.equal(formatDeadlineCountdown((4 * 3600 + 9 * 60 + 7) * 1000), '4h 09m 07s');
  assert.equal(formatDeadlineCountdown((8 * 60 + 3) * 1000), '8m 03s');
});

test('formatPersonalTgaForClipboard formata texto limpo pré-revelação com destaque de GOTY e categorias', () => {
  const map = buildPersonalTgaSlotsMap(sampleCategories, [
    { category_id: 1, slot_position: 0, game_name: 'Grand Theft Auto VI', is_predicted_winner: true },
    { category_id: 1, slot_position: 1, game_name: 'Hades II', is_predicted_winner: false },
    { category_id: 2, slot_position: 0, game_name: 'Clair Obscur: Expedition 33', is_predicted_winner: true },
    { category_id: 2, slot_position: 1, game_name: 'Fable', is_predicted_winner: false },
  ]);

  const text = formatPersonalTgaForClipboard({
    year: 2026,
    username: 'Linsmar',
    categories: sampleCategories,
    slotsByCategory: map,
  });

  assert.match(text, /🏆 \*MEU TGA 2026\* — Linsmar/);
  assert.match(text, /📋 2\/2 categorias · 4 palpites/);
  assert.match(text, /👑 \*DESTAQUE — GAME OF THE YEAR\*/);
  assert.match(text, /Vencedor previsto: \*Grand Theft Auto VI\*/);
  assert.match(text, /• Grand Theft Auto VI 👑/);
  assert.match(text, /• Hades II/);
  assert.match(text, /📂 \*RESUMO DAS CATEGORIAS\*/);
  assert.match(text, /\*Best Art Direction\* — 👑 \*Clair Obscur: Expedition 33\*/);
  assert.match(text, /Indicados: Clair Obscur: Expedition 33 👑, Fable/);
  assert.doesNotMatch(text, /Placar Meu TGA:/);
});

test('formatPersonalTgaForClipboard inclui pontuação e badges de acerto pós-revelação', () => {
  const modalCategories = [
    {
      id: 1,
      name: 'Game of the Year',
      is_goty: true,
      is_sweep: false,
      picks: [
        {
          slot_position: 0,
          game_name: 'GTA 6',
          is_predicted_winner: true,
          is_nominee_hit: true,
          is_winner_hit: true,
        },
        {
          slot_position: 1,
          game_name: 'Hades II',
          is_predicted_winner: false,
          is_nominee_hit: true,
          is_winner_hit: false,
        },
      ],
    },
    {
      id: 2,
      name: 'Best Indie Game',
      is_goty: false,
      is_sweep: true,
      picks: [
        {
          slot_position: 0,
          game_name: 'Hades II',
          is_predicted_winner: true,
          is_nominee_hit: true,
          is_winner_hit: false,
        },
      ],
    },
  ];

  const text = formatPersonalTgaForClipboard({
    year: 2029,
    username: 'b3_alpha',
    categories: modalCategories,
    summary: {
      personal_tga_points: 21,
      nominee_hits_count: 3,
      winner_hits_count: 1,
      sweep_categories_count: 1,
    },
  });

  assert.match(text, /🎯 Placar Meu TGA: 21 pts \(3 indicados · 1 vencedor · 1 gabarito\)/);
  assert.match(text, /Vencedor previsto: \*GTA 6\* 🏆 \(Cravou!\)/);
  assert.match(text, /• Hades II ✅/);
  assert.match(text, /\*Best Indie Game\* ✨ — 👑 \*Hades II\*/);
});

test('formatPersonalTgaForClipboard lida com Meu TGA vazio sem quebrar', () => {
  const text = formatPersonalTgaForClipboard({
    year: 2026,
    username: 'Novato',
    categories: sampleCategories,
    slotsByCategory: buildPersonalTgaSlotsMap(sampleCategories, []),
  });

  assert.match(text, /🏆 \*MEU TGA 2026\* — Novato/);
  assert.match(text, /0\/2 categorias · 0 palpites/);
  assert.match(text, /Nenhum palpite preenchido ainda\./);
});

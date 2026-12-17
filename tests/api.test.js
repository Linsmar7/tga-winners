import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { initDatabase, getDb } from '../server/db.js';
import { createApp } from '../server/app.js';
import { seedPresetArchiveEditions } from '../server/services/editionPresetService.js';
import { evaluatePersonalTgaPermissions } from '../server/services/personalTgaService.js';
import { parseTextInput } from '../scripts/fetch-nominees.mjs';

describe('TGA Winners API End-to-End', () => {
  let server;
  let baseUrl;
  let tmpDir;
  let adminCookie;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tga-test-'));
    process.env.DB_PATH = path.join(tmpDir, 'test.sqlite');
    process.env.UPLOAD_DIR = path.join(tmpDir, 'uploads');
    process.env.ADMIN_USER = 'admin';
    process.env.ADMIN_PASSWORD = 'secret-test-password';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.DISABLE_RATE_LIMIT = '1';

    initDatabase(process.env.DB_PATH);
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('cobre fluxo completo: auth, pesos, side bets, comparador, histórico, evolução, backup e segurança', async () => {
    // 0. Security headers check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-powered-by'), null);

    // 1. Admin auth protection
    const unauth = await fetch(`${baseUrl}/api/admin/editions`);
    assert.equal(unauth.status, 401);

    // 2. Admin login
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'secret-test-password' }),
    });
    assert.equal(loginRes.status, 200);
    adminCookie = loginRes.headers.get('set-cookie').split(';')[0];

    // 3. Create 2026 edition (voting open) with weighted GOTY (10 pts)
    const now = Date.now();
    const ed2026Res = await fetch(`${baseUrl}/api/admin/editions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        year: 2026,
        voting_start: new Date(now - 3600_000).toISOString(),
        voting_end: new Date(now + 3600_000).toISOString(),
        event_date: new Date(now + 7200_000).toISOString(),
      }),
    });
    assert.equal(ed2026Res.status, 201);
    const { edition: ed2026 } = await ed2026Res.json();

    const cat1Res = await fetch(`${baseUrl}/api/admin/editions/${ed2026.id}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ name: 'Game of the Year', points_weight: 10 }),
    });
    assert.equal(cat1Res.status, 201);

    const cat2Res = await fetch(`${baseUrl}/api/admin/editions/${ed2026.id}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ name: 'Best Direction', points_weight: 5 }),
    });
    assert.equal(cat2Res.status, 201);

    // 4. Create 2027 edition (future, voting not yet open) cloning categories + weights from 2026
    const ed2027Res = await fetch(`${baseUrl}/api/admin/editions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        year: 2027,
        voting_start: new Date(now + 86_400_000).toISOString(),
        voting_end: new Date(now + 2 * 86_400_000).toISOString(),
        event_date: new Date(now + 3 * 86_400_000).toISOString(),
        import_previous: true,
      }),
    });
    assert.equal(ed2027Res.status, 201);
    const ed2027Payload = await ed2027Res.json();
    const ed2027 = ed2027Payload.edition;
    assert.equal(ed2027Payload.imported_categories_count, 2);

    const activeRes = await fetch(`${baseUrl}/api/editions/active`);
    const activeData = await activeRes.json();
    assert.equal(activeData.edition.year, 2026);
    assert.equal(activeData.categories.length, 2);
    assert.equal(activeData.categories[0].points_weight, 10);
    assert.ok(Array.isArray(activeData.editions));

    const gotyCat = activeData.categories[0];
    const dirCat = activeData.categories[1];

    // Add nominees with external_url
    const nom1 = await (
      await fetch(`${baseUrl}/api/admin/categories/${gotyCat.id}/nominees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          name: 'GTA VI',
          description: 'Rockstar Games',
          external_url: 'https://www.rockstargames.com/VI',
        }),
      })
    ).json();
    assert.equal(nom1.nominee.external_url, 'https://www.rockstargames.com/VI');

    const nom2 = await (
      await fetch(`${baseUrl}/api/admin/categories/${gotyCat.id}/nominees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Hollow Knight: Silksong', description: 'Team Cherry' }),
      })
    ).json();
    const dirNom1 = await (
      await fetch(`${baseUrl}/api/admin/categories/${dirCat.id}/nominees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Studio A' }),
      })
    ).json();

    // Add Side Bet (Bingo)
    const sbRes = await fetch(`${baseUrl}/api/admin/editions/${activeData.edition.id}/side-bets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        question: 'Half-Life 3 vai aparecer?',
        options: ['Sim', 'Não'],
        points: 3,
      }),
    });
    assert.equal(sbRes.status, 201);
    const { side_bet: sideBet1 } = await sbRes.json();

    // 5. Reject unauthenticated voting
    const unauthVoteRes = await fetch(`${baseUrl}/api/editions/2026/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ votes: [] }),
    });
    assert.equal(unauthVoteRes.status, 401);

    // 6. Register users (Linsmar & Amigo)
    const reg1Res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Linsmar', password: 'mypassword' }),
    });
    assert.equal(reg1Res.status, 201);
    const linsmarCookie = reg1Res.headers.get('set-cookie').split(';')[0];

    const dupUserRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'linsmar', password: 'otherpassword' }),
    });
    assert.equal(dupUserRes.status, 409);

    const reg2Res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Amigo', password: 'friendpassword' }),
    });
    assert.equal(reg2Res.status, 201);
    const { user: amigoUser } = await reg2Res.json();
    const amigoCookie = reg2Res.headers.get('set-cookie').split(';')[0];

    // User self-service password change
    const chPassRes = await fetch(`${baseUrl}/api/auth/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({ current_password: 'mypassword', new_password: 'newpassword123' }),
    });
    assert.equal(chPassRes.status, 200);

    // Admin resets Amigo password
    const resetRes = await fetch(`${baseUrl}/api/admin/users/${amigoUser.id}/reset-password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ new_password: 'resetedpass' }),
    });
    assert.equal(resetRes.status, 200);

    const amigoNewLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Amigo', password: 'resetedpass' }),
    });
    assert.equal(amigoNewLogin.status, 200);

    // 7. Linsmar and Amigo submit votes + side bets
    const vote1Res = await fetch(`${baseUrl}/api/editions/2026/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({
        votes: [
          {
            category_id: gotyCat.id,
            will_win_nominee_id: nom2.nominee.id,
            want_win_nominee_id: nom2.nominee.id,
          },
          {
            category_id: dirCat.id,
            will_win_nominee_id: dirNom1.nominee.id,
            want_win_nominee_id: dirNom1.nominee.id,
          },
        ],
        side_bet_votes: [{ side_bet_id: sideBet1.id, selected_option: 'Não' }],
      }),
    });
    assert.equal(vote1Res.status, 200);
    const vote1Data = await vote1Res.json();

    const vote2Res = await fetch(`${baseUrl}/api/editions/2026/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: amigoCookie },
      body: JSON.stringify({
        votes: [
          {
            category_id: gotyCat.id,
            will_win_nominee_id: nom1.nominee.id,
            want_win_nominee_id: nom1.nominee.id,
          },
        ],
        side_bet_votes: [{ side_bet_id: sideBet1.id, selected_option: 'Sim' }],
      }),
    });
    assert.equal(vote2Res.status, 200);
    const vote2Data = await vote2Res.json();

    // 8. Palpites de outros participantes SEMPRE visíveis mesmo com votação aberta!
    const peekRes = await fetch(`${baseUrl}/api/editions/2026/voters/${vote1Data.voter.id}`);
    assert.equal(peekRes.status, 200);
    const peekData = await peekRes.json();
    assert.equal(peekData.voter.nickname, 'Linsmar');
    assert.equal(peekData.side_bets.length, 1);

    // 9. Head-to-Head compare & simulation data
    const cmpRes = await fetch(
      `${baseUrl}/api/editions/2026/compare?a=${vote1Data.voter.id}&b=${vote2Data.voter.id}`
    );
    assert.equal(cmpRes.status, 200);
    const cmpData = await cmpRes.json();
    assert.equal(cmpData.summary.agreement_will_pct, 0);

    const simRes = await fetch(`${baseUrl}/api/editions/2026/simulation-data`);
    assert.equal(simRes.status, 200);
    const simData = await simRes.json();
    assert.equal(simData.voters.length, 2);

    // 10. Admin marks Silksong as GOTY winner (+10 pts) and Side Bet answer ("Não", +3 pts)
    const winRes = await fetch(`${baseUrl}/api/admin/categories/${gotyCat.id}/winner`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ nominee_id: nom2.nominee.id }),
    });
    assert.equal(winRes.status, 200);

    const sbAnsRes = await fetch(`${baseUrl}/api/admin/side-bets/${sideBet1.id}/answer`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ correct_option: 'Não' }),
    });
    assert.equal(sbAnsRes.status, 200);

    // Check live ranking with weights + side bets + evolution timeline
    const rankRes = await fetch(`${baseUrl}/api/editions/2026/ranking`);
    assert.equal(rankRes.status, 200);
    const rankData = await rankRes.json();
    assert.equal(rankData.ranking[0].nickname, 'Linsmar');
    assert.equal(rankData.ranking[0].total_points, 13); // 10 GOTY + 3 side bet
    assert.equal(rankData.ranking[0].hit_goty, true);
    assert.equal(rankData.evolution.steps.length, 3); // Start (17/11/2026) + GOTY + SideBet

    // 11. History / Hall da Fama
    const histRes = await fetch(`${baseUrl}/api/history`);
    assert.equal(histRes.status, 200);
    const histData = await histRes.json();
    assert.equal(histData.leaderboard[0].nickname, 'Linsmar');
    assert.equal(histData.leaderboard[0].titles, 1);

    // 12. Image upload, static serving & orphan cleanup on delete
    const formData = new FormData();
    formData.append(
      'image',
      new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }),
      'test.png'
    );
    const uploadRes = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
      body: formData,
    });
    assert.equal(uploadRes.status, 200);
    const uploadData = await uploadRes.json();
    assert.ok(uploadData.url.startsWith('/uploads/'));

    const tempNomRes = await fetch(`${baseUrl}/api/admin/categories/${dirCat.id}/nominees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ name: 'Temp Nominee', image_url: uploadData.url }),
    });
    const tempNom = await tempNomRes.json();
    const uploadedDiskPath = path.join(process.env.UPLOAD_DIR, path.basename(uploadData.url));
    assert.equal(fs.existsSync(uploadedDiskPath), true);

    await fetch(`${baseUrl}/api/admin/nominees/${tempNom.nominee.id}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.equal(fs.existsSync(uploadedDiskPath), false);

    // 13. Backup SQLite & Export JSON
    const backupRes = await fetch(`${baseUrl}/api/admin/backup/db`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(backupRes.status, 200);
    const backupBuf = Buffer.from(await backupRes.arrayBuffer());
    assert.ok(backupBuf.subarray(0, 15).toString('utf8').startsWith('SQLite format 3'));

    const exportRes = await fetch(`${baseUrl}/api/admin/editions/${activeData.edition.id}/export`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(exportRes.status, 200);
    const exportData = await exportRes.json();
    assert.equal(exportData.schema, 'tga-winners-export/v1');
    assert.equal(exportData.side_bets.length, 1);

    // 14. Importador JSON & parser de texto
    const parsedTxt = parseTextInput(
      `# Game of the Year\n- Jogo X | Studio X\n# Best Performance\n- Ator Y | Jogo X [person]\n`,
      2027
    );
    assert.equal(parsedTxt.year, 2027);
    assert.equal(parsedTxt.categories.length, 2);
    assert.equal(parsedTxt.categories[1].nominees[0].kind, 'person');

    // 15. Vinculação automática de palpites legados (user_id NULL) ao registrar mesmo nome
    const db = getDb();
    const nowIso = new Date().toISOString();
    const legacyInfo = db
      .prepare(
        `INSERT INTO voters (edition_id, user_id, nickname, voter_token, created_at, updated_at)
         VALUES (?, NULL, 'LegacyLinsmar', 'legacy-tok-1', ?, ?)`
      )
      .run(activeData.edition.id, nowIso, nowIso);
    db.prepare(
      `INSERT INTO votes (voter_id, category_id, will_win_nominee_id, want_win_nominee_id)
       VALUES (?, ?, ?, ?)`
    ).run(legacyInfo.lastInsertRowid, gotyCat.id, nom2.nominee.id, nom2.nominee.id);

    const legacyRegRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'LegacyLinsmar', password: 'secret' }),
    });
    assert.equal(legacyRegRes.status, 201);
    const legacyCookie = legacyRegRes.headers.get('set-cookie').split(';')[0];

    const claimedRes = await fetch(`${baseUrl}/api/editions/2026/my-votes`, {
      headers: { Cookie: legacyCookie },
    });
    const claimedData = await claimedRes.json();
    assert.equal(claimedData.voter.nickname, 'LegacyLinsmar');
    assert.equal(claimedData.votes.length, 1);

    // 16. Anúncios de jogos por edição (CRUD admin, import JSON, preset 2026 e rota pública)
    const emptyAnnRes = await fetch(`${baseUrl}/api/editions/2027/announcements`);
    assert.equal(emptyAnnRes.status, 200);
    const emptyAnnData = await emptyAnnRes.json();
    assert.equal(emptyAnnData.edition.year, 2027);
    assert.equal(emptyAnnData.announcements.length, 0);

    const createAnnRes = await fetch(
      `${baseUrl}/api/admin/editions/${ed2027.id}/announcements`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          title: 'Test Game Premiere',
          announcement_type: 'world_premiere',
          developer: 'Test Studio',
          platforms: 'PS5, PC',
          release_window: '2027',
          description: 'Anúncio de teste.',
          is_highlight: true,
        }),
      }
    );
    assert.equal(createAnnRes.status, 201);
    const createdAnn = (await createAnnRes.json()).announcement;
    assert.equal(createdAnn.title, 'Test Game Premiere');
    assert.equal(createdAnn.is_highlight, true);

    const updateAnnRes = await fetch(`${baseUrl}/api/admin/announcements/${createdAnn.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ release_window: '2028', is_highlight: false }),
    });
    assert.equal(updateAnnRes.status, 200);
    const updatedAnn = (await updateAnnRes.json()).announcement;
    assert.equal(updatedAnn.release_window, '2028');
    assert.equal(updatedAnn.is_highlight, false);

    const importAnnRes = await fetch(
      `${baseUrl}/api/admin/editions/${ed2027.id}/announcements/import-json`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          announcements: [
            { title: 'Test Game Premiere', description: 'Atualizado via JSON' },
            {
              title: 'Second Imported Trailer',
              announcement_type: 'trailer',
              release_window: '2027',
            },
          ],
        }),
      }
    );
    assert.equal(importAnnRes.status, 200);
    const importAnnData = await importAnnRes.json();
    assert.equal(importAnnData.created, 1);

    const delAnnRes = await fetch(`${baseUrl}/api/admin/announcements/${createdAnn.id}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.equal(delAnnRes.status, 200);

    // Remove a edição futura auxiliar (2027) para manter 2026 como única edição de bolão ativa
    const delEd2027Res = await fetch(`${baseUrl}/api/admin/editions/${ed2027.id}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.equal(delEd2027Res.status, 200);

    // Seed do catálogo oficial TGA 2026
    const seedRes = await fetch(
      `${baseUrl}/api/admin/editions/${activeData.edition.id}/announcements/seed-preset`,
      {
        method: 'POST',
        headers: { Cookie: adminCookie },
      }
    );
    assert.equal(seedRes.status, 200);
    const seedData = await seedRes.json();
    assert.ok(seedData.created >= 70);

    const pub2026AnnRes = await fetch(`${baseUrl}/api/editions/2026/announcements`);
    assert.equal(pub2026AnnRes.status, 200);
    const pub2026AnnData = await pub2026AnnRes.json();
    assert.equal(pub2026AnnData.edition.year, 2026);
    assert.equal(pub2026AnnData.announcements.length, seedData.created);
    assert.ok(pub2026AnnData.summary.world_premiere > 0);
    assert.ok(pub2026AnnData.summary.trailer > 0);
    assert.ok(pub2026AnnData.summary.update > 0);
    assert.ok(pub2026AnnData.summary.highlights > 0);
    assert.ok(pub2026AnnData.source?.url?.includes('ign.com'));

    // Auto-seed ao reinicializar o banco quando edição 2026 existe sem anúncios
    db.prepare('DELETE FROM announcements WHERE edition_id = ?').run(activeData.edition.id);
    assert.equal(
      db
        .prepare('SELECT COUNT(*) AS cnt FROM announcements WHERE edition_id = ?')
        .get(activeData.edition.id).cnt,
      0
    );
    initDatabase(process.env.DB_PATH);
    const reseededCount = getDb()
      .prepare('SELECT COUNT(*) AS cnt FROM announcements WHERE edition_id = ?')
      .get(activeData.edition.id).cnt;
    assert.equal(reseededCount, seedData.created);

    // 17. Bingo 5x5 próprio + Lista de Previsões (máx. 20) com placar 100% separado das premiações
    const unauthBingo = await fetch(`${baseUrl}/api/editions/2026/bingo/card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cells: [] }),
    });
    assert.equal(unauthBingo.status, 401);

    // Linsmar cria sua cartela 5x5 com espaço livre no centro e fecha Linha 1 (0..4)
    const cellsInput = Array.from({ length: 25 }, (_, pos) => ({
      position: pos,
      text: pos === 12 ? '' : `Clichê TGA #${pos + 1}`,
      is_marked: false,
    }));
    const saveCardRes = await fetch(`${baseUrl}/api/editions/2026/bingo/card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({
        title: 'Bingo do Caos',
        center_is_free: true,
        cells: cellsInput,
      }),
    });
    assert.equal(saveCardRes.status, 200);
    const savedCardData = await saveCardRes.json();
    assert.equal(savedCardData.card.title, 'Bingo do Caos');
    assert.equal(savedCardData.card.center_is_free, true);
    assert.equal(savedCardData.score.total_points, 0);

    // Não permite alternar o Espaço Livre central
    const toggleCenterRes = await fetch(`${baseUrl}/api/editions/2026/bingo/cells/12/toggle`, {
      method: 'PATCH',
      headers: { Cookie: linsmarCookie },
    });
    assert.equal(toggleCenterRes.status, 400);

    // Marca as 5 casas da primeira linha (0..4) -> 5*2 + 10 = 20 pts
    for (let pos = 0; pos < 5; pos += 1) {
      const tRes = await fetch(`${baseUrl}/api/editions/2026/bingo/cells/${pos}/toggle`, {
        method: 'PATCH',
        headers: { Cookie: linsmarCookie },
      });
      assert.equal(tRes.status, 200);
    }

    // Rejeita mais de 20 previsões
    const tooManyPredsRes = await fetch(`${baseUrl}/api/editions/2026/predictions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({
        predictions: Array.from({ length: 21 }, (_, i) => ({ text: `Prev ${i + 1}` })),
      }),
    });
    assert.equal(tooManyPredsRes.status, 400);

    // Salva 6 previsões e marca 5 acertos (5*5 + 5 bônus = 30 pts)
    const savePredsRes = await fetch(`${baseUrl}/api/editions/2026/predictions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({
        predictions: [
          { text: 'GTA VI trailer' },
          { text: 'Kojima no palco' },
          { text: 'Shadow drop surpresa' },
          { text: 'Half-Life 3 meme' },
          { text: 'Música corta discurso' },
          { text: 'DLC de Elden Ring' },
        ],
      }),
    });
    assert.equal(savePredsRes.status, 200);
    const savedPredsData = await savePredsRes.json();
    assert.equal(savedPredsData.predictions.length, 6);

    for (let i = 0; i < 5; i += 1) {
      const hitRes = await fetch(
        `${baseUrl}/api/editions/2026/predictions/${savedPredsData.predictions[i].id}/toggle`,
        { method: 'PATCH', headers: { Cookie: linsmarCookie } }
      );
      assert.equal(hitRes.status, 200);
    }

    // Confere placar Bingo & Previsões: 20 (Bingo) + 30 (Previsões) = 50 pts
    const bingoBoardRes = await fetch(`${baseUrl}/api/editions/2026/bingo`, {
      headers: { Cookie: linsmarCookie },
    });
    assert.equal(bingoBoardRes.status, 200);
    const bingoBoardData = await bingoBoardRes.json();
    assert.equal(bingoBoardData.my_score.bingo_points, 20);
    assert.equal(bingoBoardData.my_score.predictions_points, 30);
    assert.equal(bingoBoardData.my_score.total_points, 50);
    assert.equal(bingoBoardData.leaderboard.length, 1);
    assert.equal(bingoBoardData.leaderboard[0].username, 'Linsmar');
    assert.equal(bingoBoardData.leaderboard[0].total_points, 50);

    // Inspeção pública da cartela de outro participante
    const inspectRes = await fetch(
      `${baseUrl}/api/editions/2026/bingo/users/${bingoBoardData.leaderboard[0].user_id}`
    );
    assert.equal(inspectRes.status, 200);
    const inspectData = await inspectRes.json();
    assert.equal(inspectData.score.total_points, 50);

    // GARANTIA CRÍTICA: Ranking oficial das premiações continua EXATAMENTE com 13 pts (ZERO mistura!)
    const rankAfterBingoRes = await fetch(`${baseUrl}/api/editions/2026/ranking`);
    const rankAfterBingoData = await rankAfterBingoRes.json();
    assert.equal(rankAfterBingoData.ranking[0].nickname, 'Linsmar');
    assert.equal(rankAfterBingoData.ranking[0].total_points, 13);

    // Após encerramento da votação: texto trava (403), mas marcação ao vivo (PATCH) continua permitida!
    getDb()
      .prepare('UPDATE editions SET voting_end = ? WHERE id = ?')
      .run(new Date(Date.now() - 60_000).toISOString(), activeData.edition.id);

    const lockedEditCard = await fetch(`${baseUrl}/api/editions/2026/bingo/card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({ title: 'Tentativa pós-trava', cells: cellsInput }),
    });
    assert.equal(lockedEditCard.status, 403);

    const lockedEditPreds = await fetch(`${baseUrl}/api/editions/2026/predictions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: linsmarCookie },
      body: JSON.stringify({ predictions: [{ text: 'Tentativa' }] }),
    });
    assert.equal(lockedEditPreds.status, 403);

    const liveToggleAfterLock = await fetch(`${baseUrl}/api/editions/2026/bingo/cells/5/toggle`, {
      method: 'PATCH',
      headers: { Cookie: linsmarCookie },
    });
    assert.equal(liveToggleAfterLock.status, 200);
  });

  it('Fase A1: isola edições de arquivo (is_archive) do bolão/Hall da Fama e faz seed idempotente', async () => {
    const presetsDir = path.join(tmpDir, 'edition-presets');
    fs.mkdirSync(presetsDir, { recursive: true });

    // Preset sintético de edição arquivada (2099, sem colidir com presets históricos reais)
    const preset2099Path = path.join(presetsDir, 'tga-2099.json');
    fs.writeFileSync(
      preset2099Path,
      JSON.stringify({
        schema: 'tga-winners-edition-preset/v1',
        year: 2099,
        event_date: '2099-12-12T00:30:00.000Z',
        source_name: 'The Game Awards 2099',
        categories: [
          {
            name: 'Game of the Year',
            display_order: 1,
            nominees: [
              { name: 'Astro Bot', description: 'Team Asobi', is_winner: true },
              { name: 'Balatro', description: 'LocalThunk', is_winner: false },
            ],
          },
          {
            name: 'Best Independent Game',
            display_order: 2,
            nominees: [
              { name: 'Balatro', description: 'LocalThunk', is_winner: true },
              { name: 'Animal Well', description: 'Shared Memory', is_winner: false },
            ],
          },
        ],
      })
    );

    // Preset conflitante com 2026 (que já existe como edição de bolão)
    fs.writeFileSync(
      path.join(presetsDir, 'tga-2026.json'),
      JSON.stringify({
        schema: 'tga-winners-edition-preset/v1',
        year: 2026,
        categories: [
          {
            name: 'Categoria Fake',
            nominees: [{ name: 'Jogo Fake', is_winner: true }],
          },
        ],
      })
    );

    // 1. Primeiro seed: cria 2099 como arquivo e NUNCA sobrescreve 2026 (bolão)
    const firstSeed = seedPresetArchiveEditions(getDb(), {
      presetsDir,
      seedAnnouncements: false,
    });
    assert.equal(firstSeed.total_presets, 2);
    assert.equal(firstSeed.created, 1);
    assert.equal(firstSeed.skipped_pool, 1);

    // 2. Segundo seed: totalmente idempotente (unchanged, sem duplicar nada)
    const secondSeed = seedPresetArchiveEditions(getDb(), {
      presetsDir,
      seedAnnouncements: false,
    });
    assert.equal(secondSeed.created, 0);
    assert.equal(secondSeed.unchanged, 1);
    assert.equal(secondSeed.skipped_pool, 1);

    // 3. Atualização incremental do preset 2099: adiciona indicado faltante sem duplicar existentes
    fs.writeFileSync(
      preset2099Path,
      JSON.stringify({
        schema: 'tga-winners-edition-preset/v1',
        year: 2099,
        event_date: '2099-12-12T00:30:00.000Z',
        categories: [
          {
            name: 'Game of the Year',
            display_order: 1,
            nominees: [
              {
                name: 'Astro Bot',
                description: 'Team Asobi',
                image_url: 'https://example.com/astro-bot.jpg',
                is_winner: true,
              },
              { name: 'Balatro', description: 'LocalThunk', is_winner: false },
              { name: 'Metaphor: ReFantazio', description: 'Atlus', is_winner: false },
            ],
          },
        ],
      })
    );
    const thirdSeed = seedPresetArchiveEditions(getDb(), {
      presetsDir,
      seedAnnouncements: false,
    });
    assert.equal(thirdSeed.updated, 1);

    // 4. Isolamento nas listagens públicas e Hall da Fama
    const poolOnlyRes = await fetch(`${baseUrl}/api/editions`);
    const poolOnlyData = await poolOnlyRes.json();
    assert.equal(poolOnlyData.editions.some((e) => e.year === 2099), false);
    assert.equal(poolOnlyData.editions.some((e) => e.year === 2024), false);
    assert.equal(poolOnlyData.editions.some((e) => e.year === 2026), true);

    const withArchiveRes = await fetch(`${baseUrl}/api/editions?include_archive=1`);
    const withArchiveData = await withArchiveRes.json();
    const arch2099 = withArchiveData.editions.find((e) => e.year === 2099);
    assert.ok(arch2099);
    assert.equal(arch2099.is_archive, true);
    assert.equal(arch2099.is_finished, true);

    // Edição ativa continua sendo do bolão (2026), e o seletor do bolão não traz arquivo
    const activeRes = await fetch(`${baseUrl}/api/editions/active`);
    const activeData = await activeRes.json();
    assert.equal(activeData.edition.year, 2026);
    assert.equal(activeData.editions.some((e) => e.year === 2099), false);
    assert.equal(activeData.editions.some((e) => e.year === 2025), false);

    // Hall da Fama ignora edição arquivada sem votantes
    const historyRes = await fetch(`${baseUrl}/api/history`);
    const historyData = await historyRes.json();
    assert.equal(historyData.champions_by_year.some((c) => c.year === 2099), false);
    assert.equal(historyData.champions_by_year.some((c) => c.year === 2024), false);

    // Anúncios expõem todas as edições (bolão + arquivo)
    const ann2099Res = await fetch(`${baseUrl}/api/editions/2099/announcements`);
    assert.equal(ann2099Res.status, 200);
    const ann2099Data = await ann2099Res.json();
    assert.equal(ann2099Data.edition.year, 2099);
    assert.equal(ann2099Data.edition.is_archive, true);
    assert.equal(ann2099Data.editions.some((e) => e.year === 2099), true);
    assert.equal(ann2099Data.editions.some((e) => e.year === 2026), true);

    // Endpoint de arquivo retorna 2099 com GOTY vencedor e contagem de categorias decididas
    const archiveRes = await fetch(`${baseUrl}/api/archive/editions`);
    assert.equal(archiveRes.status, 200);
    const archiveData = await archiveRes.json();
    const archiveItem = archiveData.editions.find((e) => e.year === 2099);
    assert.ok(archiveItem);
    assert.equal(archiveItem.categories_count, 2);
    assert.equal(archiveItem.decided_categories_count, 2);
    assert.equal(archiveItem.goty_winner?.name, 'Astro Bot');
    assert.equal(archiveItem.goty_winner?.image_url, 'https://example.com/astro-bot.jpg');

    // 5. Bloqueio de votos e bingo em edições arquivadas
    const registerUserRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'ArquivoTester', password: 'password123' }),
    });
    assert.equal(registerUserRes.status, 201);
    const userCookie = registerUserRes.headers.get('set-cookie').split(';')[0];

    const voteArchiveRes = await fetch(`${baseUrl}/api/editions/2099/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ votes: [] }),
    });
    assert.equal(voteArchiveRes.status, 403);

    const bingoArchiveCardRes = await fetch(`${baseUrl}/api/editions/2099/bingo/card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ title: 'Teste', cells: [] }),
    });
    assert.equal(bingoArchiveCardRes.status, 403);

    const bingoArchivePredsRes = await fetch(`${baseUrl}/api/editions/2099/predictions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ predictions: [{ text: 'Teste' }] }),
    });
    assert.equal(bingoArchivePredsRes.status, 403);

    // 6. Endpoint admin de seed-archive responde corretamente
    const adminSeedRes = await fetch(`${baseUrl}/api/admin/editions/seed-archive`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminSeedRes.status, 200);
    const adminSeedData = await adminSeedRes.json();
    assert.equal(adminSeedData.ok, true);
    assert.ok(Array.isArray(adminSeedData.available_years));
  });

  it('Fase A2 completa (2014–2025): auto-seed carrega todas as 12 edições históricas e anúncios com GOTYs corretos', async () => {
    const expectedGotys = {
      2025: 'Clair Obscur: Expedition 33',
      2024: 'Astro Bot',
      2023: "Baldur's Gate 3",
      2022: 'Elden Ring',
      2021: 'It Takes Two',
      2020: 'The Last of Us Part II',
      2019: 'Sekiro: Shadows Die Twice',
      2018: 'God of War',
      2017: 'The Legend of Zelda: Breath of the Wild',
      2016: 'Overwatch',
      2015: 'The Witcher 3: Wild Hunt',
      2014: 'Dragon Age: Inquisition',
    };

    const archiveRes = await fetch(`${baseUrl}/api/archive/editions`);
    assert.equal(archiveRes.status, 200);
    const archiveData = await archiveRes.json();

    for (const [yearStr, expectedGoty] of Object.entries(expectedGotys)) {
      const year = Number(yearStr);
      const item = archiveData.editions.find((e) => e.year === year);
      assert.ok(item, `Edição histórica ${year} deveria existir em /api/archive/editions`);
      assert.equal(item.is_archive, true);
      assert.equal(item.is_finished, true);
      assert.ok(item.categories_count >= 20, `TGA ${year} deveria ter >= 20 categorias`);
      assert.equal(
        item.decided_categories_count,
        item.categories_count,
        `Todas as categorias do TGA ${year} devem ter vencedor decidido`
      );
      assert.equal(item.goty_winner?.name, expectedGoty);
      assert.ok(
        item.goty_winner?.image_url?.startsWith('https://'),
        `GOTY ${year} deveria ter capa válida`
      );
      assert.ok(item.announcements_count >= 15, `TGA ${year} deveria ter anúncios carregados`);

      const annRes = await fetch(`${baseUrl}/api/editions/${year}/announcements`);
      assert.equal(annRes.status, 200);
      const annData = await annRes.json();
      assert.equal(annData.announcements.length, item.announcements_count);
      assert.ok(annData.summary.highlights >= 5, `TGA ${year} deveria ter destaques nos anúncios`);
    }
  });

  it('Fase A3: expõe detalhes por edição no arquivo e busca transversal por jogo/estúdio', async () => {
    // 1. Detalhes de uma edição arquivada (TGA 2023)
    const detail2023Res = await fetch(`${baseUrl}/api/archive/editions/2023`);
    assert.equal(detail2023Res.status, 200);
    const detail2023 = await detail2023Res.json();
    assert.equal(detail2023.edition.year, 2023);
    assert.equal(detail2023.edition.is_archive, true);
    assert.equal(detail2023.goty_winner?.name, "Baldur's Gate 3");
    assert.ok(detail2023.categories.length >= 20);
    assert.ok(detail2023.summary.announcements_count >= 15);
    assert.ok(detail2023.summary.top_winners.length > 0);
    assert.equal(detail2023.summary.top_winners[0].name, "Baldur's Gate 3");
    assert.ok(detail2023.summary.top_winners[0].wins >= 4);

    // Edição inexistente retorna 404
    const notFoundRes = await fetch(`${baseUrl}/api/archive/editions/1999`);
    assert.equal(notFoundRes.status, 404);

    // 2. /api/archive/editions inclui também edição de bolão que já possui vencedor decidido (2026)
    const archiveListRes = await fetch(`${baseUrl}/api/archive/editions`);
    assert.equal(archiveListRes.status, 200);
    const archiveListData = await archiveListRes.json();
    const pool2026 = archiveListData.editions.find((e) => e.year === 2026);
    assert.ok(pool2026, 'Edição de bolão 2026 com vencedor decidido deveria aparecer no arquivo');
    assert.equal(pool2026.is_archive, false);
    assert.equal(pool2026.goty_winner?.name, 'Hollow Knight: Silksong');

    // 3. Busca transversal tolerante a pontuação/apóstrofo ("Baldurs Gate 3")
    const bg3Res = await fetch(`${baseUrl}/api/archive/search?q=Baldurs%20Gate%203`);
    assert.equal(bg3Res.status, 200);
    const bg3Data = await bg3Res.json();
    assert.ok(bg3Data.results.length >= 1);
    const bg3Main = bg3Data.results[0];
    assert.equal(bg3Main.name, "Baldur's Gate 3");
    assert.equal(bg3Main.won_goty, true);
    assert.deepEqual(bg3Main.goty_years, [2023]);
    assert.ok(bg3Main.total_wins >= 5);
    assert.ok(bg3Main.total_nominations >= bg3Main.total_wins);

    // 4. Busca parcial ("Witcher 3") encontra The Witcher 3: Wild Hunt (GOTY 2015)
    const witcherRes = await fetch(`${baseUrl}/api/archive/search?q=Witcher%203`);
    assert.equal(witcherRes.status, 200);
    const witcherData = await witcherRes.json();
    const witcherMain = witcherData.results.find((r) => r.name === 'The Witcher 3: Wild Hunt');
    assert.ok(witcherMain, 'Deveria encontrar The Witcher 3: Wild Hunt');
    assert.equal(witcherMain.won_goty, true);
    assert.ok(witcherMain.goty_years.includes(2015));

    // 5. Busca por estúdio ("FromSoftware") retorna jogos em vários anos
    const fromRes = await fetch(`${baseUrl}/api/archive/search?q=FromSoftware`);
    assert.equal(fromRes.status, 200);
    const fromData = await fromRes.json();
    assert.ok(fromData.results.some((r) => r.name === 'Elden Ring'));
    assert.ok(fromData.results.some((r) => r.name === 'Sekiro: Shadows Die Twice'));
    assert.ok(fromData.summary.years.length >= 3);

    // 6. Query curta ou vazia retorna lista vazia com status 200
    const shortRes = await fetch(`${baseUrl}/api/archive/search?q=a`);
    assert.equal(shortRes.status, 200);
    const shortData = await shortRes.json();
    assert.equal(shortData.results.length, 0);
    assert.equal(shortData.summary.total_entries, 0);
  });

  it('Fase A4: minigame anti-spoiler (3 modos), pontuação/streak, leaderboard e isolamento do ranking oficial', async () => {
    // Snapshot do ranking oficial e bingo antes de qualquer partida do minigame
    const rankingBeforeRes = await fetch(`${baseUrl}/api/editions/2026/ranking`);
    assert.equal(rankingBeforeRes.status, 200);
    const rankingBefore = await rankingBeforeRes.json();

    const bingoBeforeRes = await fetch(`${baseUrl}/api/editions/2026/bingo`);
    assert.equal(bingoBeforeRes.status, 200);
    const bingoBefore = await bingoBeforeRes.json();

    // Registra dois jogadores para testar sessão autenticada, isolamento de sessão e placar
    const regPlayer1 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'QuizMaster', password: 'password123' }),
    });
    assert.equal(regPlayer1.status, 201);
    const player1Cookie = regPlayer1.headers.get('set-cookie').split(';')[0];

    const regPlayer2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'QuizRival', password: 'password123' }),
    });
    assert.equal(regPlayer2.status, 201);
    const player2Cookie = regPlayer2.headers.get('set-cookie').split(';')[0];

    // 1. Metadata do minigame
    const metaRes = await fetch(`${baseUrl}/api/quiz/meta`, {
      headers: { Cookie: player1Cookie },
    });
    assert.equal(metaRes.status, 200);
    const metaData = await metaRes.json();
    assert.ok(metaData.editions.length >= 12);
    assert.ok(metaData.goty_run.total_questions >= 12);
    assert.deepEqual(metaData.mix.options, [10, 20]);
    assert.equal(metaData.user_stats.total_finished, 0);

    // 2. Validação de erros na criação
    const badModeRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'invalido' }),
    });
    assert.equal(badModeRes.status, 400);

    const badYearFormatRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'edition', target_year: 'invalido' }),
    });
    assert.equal(badYearFormatRes.status, 400);

    const missingYearRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'edition', target_year: 2010 }),
    });
    assert.equal(missingYearRes.status, 404);

    // 3. Modo "mix" (10 e 20 perguntas) e "edition" (TGA 2024) — anti-spoiler estrito
    const mix10Res = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'mix', question_count: 10 }),
    });
    assert.equal(mix10Res.status, 201);
    const mix10Raw = await mix10Res.text();
    assert.equal(mix10Raw.includes('is_winner'), false, 'Payload do mix 10 não pode vazar is_winner');
    assert.equal(
      mix10Raw.includes('winner_nominee_id'),
      false,
      'Payload do mix 10 não pode vazar winner_nominee_id'
    );
    const mix10Data = JSON.parse(mix10Raw);
    assert.equal(mix10Data.questions.length, 10);
    assert.equal(mix10Data.session.mode, 'mix');

    const mix20Res = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'mix', question_count: 20 }),
    });
    assert.equal(mix20Res.status, 201);
    const mix20Data = await mix20Res.json();
    assert.equal(mix20Data.questions.length, 20);

    const ed2024Res = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'edition', target_year: 2024 }),
    });
    assert.equal(ed2024Res.status, 201);
    const ed2024Raw = await ed2024Res.text();
    assert.equal(ed2024Raw.includes('is_winner'), false, 'Payload de edição não pode vazar is_winner');
    assert.equal(
      ed2024Raw.includes('winner_nominee_id'),
      false,
      'Payload de edição não pode vazar winner_nominee_id'
    );
    const ed2024Data = JSON.parse(ed2024Raw);
    assert.equal(ed2024Data.session.target_year, 2024);
    assert.ok(ed2024Data.questions.length >= 20);
    assert.equal(
      ed2024Data.questions[ed2024Data.questions.length - 1].is_goty,
      true,
      'GOTY deve fechar a partida no modo Por Edição'
    );

    // 4. Fluxo completo do modo "goty_run" (Player 1 logado: acerta 3 seguidas, erra 1, acerta o restante)
    const gotyWinnersByYear = {
      2014: 'Dragon Age: Inquisition',
      2015: 'The Witcher 3: Wild Hunt',
      2016: 'Overwatch',
      2017: 'The Legend of Zelda: Breath of the Wild',
      2018: 'God of War',
      2019: 'Sekiro: Shadows Die Twice',
      2020: 'The Last of Us Part II',
      2021: 'It Takes Two',
      2022: 'Elden Ring',
      2023: "Baldur's Gate 3",
      2024: 'Astro Bot',
      2025: 'Clair Obscur: Expedition 33',
      2099: 'Astro Bot',
    };

    const gotySessionRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player1Cookie },
      body: JSON.stringify({ mode: 'goty_run' }),
    });
    assert.equal(gotySessionRes.status, 201);
    const gotySessionRaw = await gotySessionRes.text();
    assert.equal(gotySessionRaw.includes('is_winner'), false);
    assert.equal(gotySessionRaw.includes('winner_nominee_id'), false);
    const gotySession = JSON.parse(gotySessionRaw);
    const sessionId = gotySession.session.id;
    assert.ok(gotySession.questions.length >= 12);

    // Outro usuário não pode ler ou responder sessão autenticada de Player 1
    const hijackGet = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}`, {
      headers: { Cookie: player2Cookie },
    });
    assert.equal(hijackGet.status, 403);

    const hijackAnswer = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player2Cookie },
      body: JSON.stringify({
        question_index: 0,
        nominee_id: gotySession.questions[0].nominees[0].id,
      }),
    });
    assert.equal(hijackAnswer.status, 403);

    // Indicado inválido (inexistente na pergunta) retorna 400
    const badNomineeRes = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player1Cookie },
      body: JSON.stringify({ question_index: 0, nominee_id: 999999 }),
    });
    assert.equal(badNomineeRes.status, 400);

    let lastAnswerResult = null;
    for (let i = 0; i < gotySession.questions.length; i += 1) {
      const q = gotySession.questions[i];
      const expectedWinnerName = gotyWinnersByYear[q.edition_year];
      const winnerNominee = q.nominees.find((n) => n.name === expectedWinnerName);
      const wrongNominee = q.nominees.find((n) => n.name !== expectedWinnerName);
      assert.ok(winnerNominee, `Vencedor esperado deveria estar nos indicados de ${q.edition_year}`);
      assert.ok(wrongNominee);

      // Erra propositalmente a pergunta de índice 3 para validar reset de streak
      const pick = i === 3 ? wrongNominee : winnerNominee;
      const ansRes = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: player1Cookie },
        body: JSON.stringify({ question_index: q.question_index, nominee_id: pick.id }),
      });
      assert.equal(ansRes.status, 200);
      const ans = await ansRes.json();
      lastAnswerResult = ans;

      if (i === 0) {
        assert.equal(ans.is_correct, true);
        assert.equal(ans.streak, 1);
        assert.equal(ans.score_delta, 100);
        assert.equal(ans.winner_nominee_id, winnerNominee.id);

        // Responder a mesma pergunta novamente é bloqueado (409)
        const dupRes = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: player1Cookie },
          body: JSON.stringify({ question_index: 0, nominee_id: winnerNominee.id }),
        });
        assert.equal(dupRes.status, 409);

        // GET da sessão no meio da partida revela só a pergunta 0 e nunca as futuras
        const midGet = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}`, {
          headers: { Cookie: player1Cookie },
        });
        assert.equal(midGet.status, 200);
        const midData = await midGet.json();
        assert.equal(midData.questions[0].answer?.is_correct, true);
        assert.equal(midData.questions[1].answer, null);
        assert.equal(midData.questions[1].winner_nominee_id, undefined);
      } else if (i === 1) {
        assert.equal(ans.is_correct, true);
        assert.equal(ans.streak, 2);
        assert.equal(ans.score_delta, 125); // 100 base + 25 streak
      } else if (i === 2) {
        assert.equal(ans.is_correct, true);
        assert.equal(ans.streak, 3);
        assert.equal(ans.score_delta, 150); // 100 base + 50 streak
      } else if (i === 3) {
        assert.equal(ans.is_correct, false);
        assert.equal(ans.streak, 0);
        assert.equal(ans.score_delta, 0);
        assert.equal(ans.winner_nominee_id, winnerNominee.id);
      }
    }

    assert.equal(lastAnswerResult.is_finished, true);
    assert.ok(lastAnswerResult.finished_at);
    assert.equal(lastAnswerResult.correct_count, gotySession.questions.length - 1);
    assert.ok(lastAnswerResult.total_score > 1000);

    // Tentar responder após sessão concluída retorna 409
    const afterFinishRes = await fetch(`${baseUrl}/api/quiz/sessions/${sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player1Cookie },
      body: JSON.stringify({
        question_index: 0,
        nominee_id: gotySession.questions[0].nominees[0].id,
      }),
    });
    assert.equal(afterFinishRes.status, 409);

    // 5. Convidado com nome (sem login) joga livremente e entra no placar como guest
    const guestNamedRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'goty_run', guest_name: 'ConvidadoRaiz' }),
    });
    assert.equal(guestNamedRes.status, 201);
    const guestNamedSession = await guestNamedRes.json();

    // Convidado gabarita todas para assumir #1
    for (const q of guestNamedSession.questions) {
      const winnerNominee = q.nominees.find((n) => n.name === gotyWinnersByYear[q.edition_year]);
      const res = await fetch(`${baseUrl}/api/quiz/sessions/${guestNamedSession.session.id}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_index: q.question_index, nominee_id: winnerNominee.id }),
      });
      assert.equal(res.status, 200);
    }

    // Convidado anônimo (sem guest_name) joga livremente mas não aparece no placar
    const guestAnonRes = await fetch(`${baseUrl}/api/quiz/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'goty_run' }),
    });
    assert.equal(guestAnonRes.status, 201);
    const guestAnonSession = await guestAnonRes.json();
    for (const q of guestAnonSession.questions) {
      const res = await fetch(`${baseUrl}/api/quiz/sessions/${guestAnonSession.session.id}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_index: q.question_index, nominee_id: q.nominees[0].id }),
      });
      assert.equal(res.status, 200);
    }

    // 6. Leaderboard do minigame ordenado corretamente e com estatísticas do usuário atualizadas
    const lbRes = await fetch(`${baseUrl}/api/quiz/leaderboard?mode=goty_run`);
    assert.equal(lbRes.status, 200);
    const lbData = await lbRes.json();
    assert.equal(lbData.mode, 'goty_run');
    assert.equal(lbData.entries.length, 2, 'Apenas jogadores logados e convidados com apelido entram no placar');
    assert.equal(lbData.entries[0].position, 1);
    assert.equal(lbData.entries[0].player_name, 'ConvidadoRaiz');
    assert.equal(lbData.entries[0].is_guest, true);
    assert.equal(lbData.entries[0].accuracy_pct, 100);
    assert.equal(lbData.entries[1].position, 2);
    assert.equal(lbData.entries[1].player_name, 'QuizMaster');
    assert.equal(lbData.entries[1].is_guest, false);
    assert.ok(lbData.entries[0].score > lbData.entries[1].score);

    const metaAfterRes = await fetch(`${baseUrl}/api/quiz/meta`, {
      headers: { Cookie: player1Cookie },
    });
    const metaAfterData = await metaAfterRes.json();
    assert.equal(metaAfterData.user_stats.total_finished, 1);
    assert.equal(metaAfterData.user_stats.best_score, lastAnswerResult.total_score);

    // 7. Isolamento total: ranking oficial do bolão e Bingo permanecem idênticos
    const rankingAfterRes = await fetch(`${baseUrl}/api/editions/2026/ranking`);
    const rankingAfter = await rankingAfterRes.json();
    assert.deepEqual(rankingAfter.ranking, rankingBefore.ranking);

    const bingoAfterRes = await fetch(`${baseUrl}/api/editions/2026/bingo`);
    const bingoAfter = await bingoAfterRes.json();
    assert.deepEqual(bingoAfter.leaderboard, bingoBefore.leaderboard);
  });

  it('cobre Meu TGA Pessoal (Fase B1): nominees_reveal_at, trava temporal, validação de slots/vencedor único e autocomplete', async () => {
    const now = Date.now();

    // 1. Testes unitários da regra de trava temporal (evaluatePersonalTgaPermissions)
    assert.deepEqual(
      (() => {
        const p = evaluatePersonalTgaPermissions(
          { is_archive: 1, is_finished: 1, voting_start: new Date(now + 3600_000).toISOString() },
          now
        );
        return { can_edit: p.can_edit, can_mark_hits: p.can_mark_hits, lock_reason: p.lock_reason };
      })(),
      { can_edit: false, can_mark_hits: false, lock_reason: 'archive' }
    );

    assert.deepEqual(
      (() => {
        const p = evaluatePersonalTgaPermissions(
          { is_archive: 0, is_finished: 1, nominees_reveal_at: new Date(now + 3600_000).toISOString() },
          now
        );
        return { can_edit: p.can_edit, can_mark_hits: p.can_mark_hits, lock_reason: p.lock_reason };
      })(),
      { can_edit: false, can_mark_hits: false, lock_reason: 'finished' }
    );

    const openRevealPerm = evaluatePersonalTgaPermissions(
      {
        is_archive: 0,
        is_finished: 0,
        nominees_reveal_at: new Date(now + 3600_000).toISOString(),
        voting_start: new Date(now - 3600_000).toISOString(),
      },
      now
    );
    assert.equal(openRevealPerm.can_edit, true);
    assert.equal(openRevealPerm.can_mark_hits, false);
    assert.equal(openRevealPerm.deadline_source, 'nominees_reveal_at');

    const closedRevealPerm = evaluatePersonalTgaPermissions(
      {
        is_archive: 0,
        is_finished: 0,
        nominees_reveal_at: new Date(now).toISOString(),
        voting_start: new Date(now + 3600_000).toISOString(),
      },
      now
    );
    assert.equal(closedRevealPerm.can_edit, false);
    assert.equal(closedRevealPerm.can_mark_hits, true);
    assert.equal(closedRevealPerm.lock_reason, 'deadline_passed');

    const fallbackOpenPerm = evaluatePersonalTgaPermissions(
      {
        is_archive: 0,
        is_finished: 0,
        nominees_reveal_at: null,
        voting_start: new Date(now + 3600_000).toISOString(),
      },
      now
    );
    assert.equal(fallbackOpenPerm.can_edit, true);
    assert.equal(fallbackOpenPerm.can_mark_hits, false);
    assert.equal(fallbackOpenPerm.deadline_source, 'voting_start');

    const fallbackClosedPerm = evaluatePersonalTgaPermissions(
      {
        is_archive: 0,
        is_finished: 0,
        nominees_reveal_at: null,
        voting_start: new Date(now - 60_000).toISOString(),
      },
      now
    );
    assert.equal(fallbackClosedPerm.can_edit, false);
    assert.equal(fallbackClosedPerm.can_mark_hits, true);
    assert.equal(fallbackClosedPerm.deadline_source, 'voting_start');

    // 2. Validação no admin de formato inválido para nominees_reveal_at
    const badRevealRes = await fetch(`${baseUrl}/api/admin/editions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        year: 2028,
        voting_start: new Date(now + 3 * 3600_000).toISOString(),
        voting_end: new Date(now + 6 * 3600_000).toISOString(),
        event_date: new Date(now + 8 * 3600_000).toISOString(),
        nominees_reveal_at: 'data-invalida',
      }),
    });
    assert.equal(badRevealRes.status, 400);

    // 3. Admin cria edição 2028 com nominees_reveal_at no futuro
    const futureRevealIso = new Date(now + 2 * 3600_000).toISOString();
    const ed2028Res = await fetch(`${baseUrl}/api/admin/editions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        year: 2028,
        voting_start: new Date(now + 3 * 3600_000).toISOString(),
        voting_end: new Date(now + 6 * 3600_000).toISOString(),
        event_date: new Date(now + 8 * 3600_000).toISOString(),
        nominees_reveal_at: futureRevealIso,
      }),
    });
    assert.equal(ed2028Res.status, 201);
    const { edition: ed2028 } = await ed2028Res.json();
    assert.equal(ed2028.nominees_reveal_at, futureRevealIso);

    const gotyCat = await (
      await fetch(`${baseUrl}/api/admin/editions/${ed2028.id}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Game of the Year', points_weight: 10 }),
      })
    ).json();

    const dirCat = await (
      await fetch(`${baseUrl}/api/admin/editions/${ed2028.id}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Best Game Direction', points_weight: 5 }),
      })
    ).json();

    // 4. GET público sem login retorna categorias com max_slots correto e permissões abertas
    const guestGetRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`);
    assert.equal(guestGetRes.status, 200);
    const guestData = await guestGetRes.json();
    assert.equal(guestData.can_edit, true);
    assert.equal(guestData.can_mark_hits, false);
    assert.equal(guestData.nominees_reveal_at, futureRevealIso);
    assert.equal(guestData.deadline_source, 'nominees_reveal_at');
    assert.equal(guestData.my_picks.length, 0);
    assert.equal(guestData.categories.find((c) => c.id === gotyCat.category.id).max_slots, 6);
    assert.equal(guestData.categories.find((c) => c.id === dirCat.category.id).max_slots, 5);

    // PUT exige autenticação
    const unauthPutRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ picks: [] }),
    });
    assert.equal(unauthPutRes.status, 401);

    // 5. Registrar dois participantes para testar salvamento, validações e autocomplete
    const u1Res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'TgaCreator1', password: 'password123' }),
    });
    assert.equal(u1Res.status, 201);
    const u1Cookie = u1Res.headers.get('set-cookie').split(';')[0];

    const u2Res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'TgaCreator2', password: 'password123' }),
    });
    assert.equal(u2Res.status, 201);
    const u2Cookie = u2Res.headers.get('set-cookie').split(';')[0];

    // Validação: slot 5 em categoria normal (limite 5 -> slots 0..4) falha com 400
    const badSlotNormalRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: dirCat.category.id, slot_position: 5, game_name: 'Extra Game', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(badSlotNormalRes.status, 400);

    // Validação: slot 6 em GOTY (limite 6 -> slots 0..5) falha com 400
    const badSlotGotyRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: gotyCat.category.id, slot_position: 6, game_name: 'Seventh Game', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(badSlotGotyRes.status, 400);

    // Validação: mais de 1 vencedor previsto na mesma categoria falha com 400
    const twoWinnersRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: gotyCat.category.id, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
          { category_id: gotyCat.category.id, slot_position: 1, game_name: 'Silksong', is_predicted_winner: true },
        ],
      }),
    });
    assert.equal(twoWinnersRes.status, 400);

    // Validação: jogo duplicado (case/acento-insensitive) na mesma categoria falha com 400
    const dupGameRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: gotyCat.category.id, slot_position: 0, game_name: 'Pokémon Legends', is_predicted_winner: true },
          { category_id: gotyCat.category.id, slot_position: 1, game_name: 'pokemon   legends', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(dupGameRes.status, 400);

    // Validação: slot vazio marcado como vencedor falha com 400
    const emptyWinnerRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: gotyCat.category.id, slot_position: 0, game_name: '   ', is_predicted_winner: true },
        ],
      }),
    });
    assert.equal(emptyWinnerRes.status, 400);

    // Validação: categoria de outra edição falha com 400
    const badCatRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: 999999, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
        ],
      }),
    });
    assert.equal(badCatRes.status, 400);

    // 6. Salvamento válido com 6 indicados em GOTY + 2 em Best Game Direction
    const save1Res = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({
        picks: [
          { category_id: gotyCat.category.id, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
          { category_id: gotyCat.category.id, slot_position: 1, game_name: 'Intergalactic', is_predicted_winner: false },
          { category_id: gotyCat.category.id, slot_position: 2, game_name: 'The Witcher IV', is_predicted_winner: false },
          { category_id: gotyCat.category.id, slot_position: 3, game_name: 'Fable', is_predicted_winner: false },
          { category_id: gotyCat.category.id, slot_position: 4, game_name: 'Wolverine', is_predicted_winner: false },
          { category_id: gotyCat.category.id, slot_position: 5, game_name: 'Persona 6', is_predicted_winner: false },
          { category_id: dirCat.category.id, slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
          { category_id: dirCat.category.id, slot_position: 1, game_name: 'Intergalactic', is_predicted_winner: false },
          // slot vazio sem vencedor deve ser ignorado com segurança
          { category_id: dirCat.category.id, slot_position: 2, game_name: '', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(save1Res.status, 200);
    const save1Data = await save1Res.json();
    assert.equal(save1Data.my_picks.length, 8);
    assert.equal(save1Data.summary.total_categories, 2);
    assert.equal(save1Data.summary.filled_categories_count, 2);
    assert.equal(save1Data.summary.complete_categories_count, 1);
    assert.equal(save1Data.summary.categories_with_winner_count, 2);
    assert.equal(save1Data.summary.total_picks_count, 8);

    // Usuário 2 salva usando formato agrupado { categories: [...] } e alimenta sugestões compartilhadas
    const save2Res = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u2Cookie },
      body: JSON.stringify({
        categories: [
          {
            category_id: gotyCat.category.id,
            picks: [
              { slot_position: 0, game_name: 'GTA VI', is_predicted_winner: true },
              { slot_position: 1, game_name: 'Half-Life 3', is_predicted_winner: false },
            ],
          },
        ],
      }),
    });
    assert.equal(save2Res.status, 200);
    const save2Data = await save2Res.json();
    assert.equal(save2Data.my_picks.length, 2);
    assert.equal(save2Data.game_suggestions[0], 'GTA VI', 'Jogo mais frequente aparece primeiro no autocomplete');
    assert.ok(save2Data.game_suggestions.includes('Half-Life 3'));
    assert.ok(save2Data.game_suggestions.includes('Persona 6'));

    // 7. Admin move nominees_reveal_at para o passado -> edição trava automaticamente
    const pastRevealIso = new Date(now - 60_000).toISOString();
    const lockEdRes = await fetch(`${baseUrl}/api/admin/editions/${ed2028.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ nominees_reveal_at: pastRevealIso }),
    });
    assert.equal(lockEdRes.status, 200);
    const { edition: lockedEd } = await lockEdRes.json();
    assert.equal(lockedEd.nominees_reveal_at, pastRevealIso);

    const lockedGetRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      headers: { Cookie: u1Cookie },
    });
    assert.equal(lockedGetRes.status, 200);
    const lockedGetData = await lockedGetRes.json();
    assert.equal(lockedGetData.can_edit, false);
    assert.equal(lockedGetData.can_mark_hits, true);
    assert.equal(lockedGetData.lock_reason, 'deadline_passed');
    assert.equal(lockedGetData.my_picks.length, 8);

    const blockedPutRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({ picks: [] }),
    });
    assert.equal(blockedPutRes.status, 403);

    // 8. Admin limpa nominees_reveal_at (null) -> fallback para voting_start (que ainda está no futuro) reabre edição
    const clearRevealRes = await fetch(`${baseUrl}/api/admin/editions/${ed2028.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ nominees_reveal_at: null }),
    });
    assert.equal(clearRevealRes.status, 200);
    const { edition: clearedEd } = await clearRevealRes.json();
    assert.equal(clearedEd.nominees_reveal_at, null);

    const reopenedGetRes = await fetch(`${baseUrl}/api/editions/2028/personal-tga`, {
      headers: { Cookie: u1Cookie },
    });
    const reopenedGetData = await reopenedGetRes.json();
    assert.equal(reopenedGetData.can_edit, true);
    assert.equal(reopenedGetData.deadline_source, 'voting_start');

    // 9. Edição arquivada bloqueia edição e marcação
    const archiveGetRes = await fetch(`${baseUrl}/api/editions/2024/personal-tga`, {
      headers: { Cookie: u1Cookie },
    });
    assert.equal(archiveGetRes.status, 200);
    const archiveGetData = await archiveGetRes.json();
    assert.equal(archiveGetData.can_edit, false);
    assert.equal(archiveGetData.can_mark_hits, false);
    assert.equal(archiveGetData.lock_reason, 'archive');

    const archivePutRes = await fetch(`${baseUrl}/api/editions/2024/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: u1Cookie },
      body: JSON.stringify({ picks: [] }),
    });
    assert.equal(archivePutRes.status, 403);
  });

  it('cobre Fase B3: auto-match, ajuste manual de apelido, vencedor oficial automático, placar integrado do Bingo e isolamento total do Ranking oficial', async () => {
    const now = Date.now();
    const revealFuture = new Date(now + 1800_000).toISOString();
    const votingStart = new Date(now - 600_000).toISOString(); // votação oficial já aberta para testar isolamento
    const votingEnd = new Date(now + 7200_000).toISOString();
    const eventDate = new Date(now + 10800_000).toISOString();

    // 1. Cria edição 2029 com nominees_reveal_at no futuro
    const createEdRes = await fetch(`${baseUrl}/api/admin/editions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        year: 2029,
        voting_start: votingStart,
        voting_end: votingEnd,
        event_date: eventDate,
        nominees_reveal_at: revealFuture,
      }),
    });
    assert.equal(createEdRes.status, 201);
    const { edition: ed2029 } = await createEdRes.json();

    // Cria 2 categorias: GOTY (peso 10) e Best Indie (peso 5)
    const gotyCat = await (
      await fetch(`${baseUrl}/api/admin/editions/${ed2029.id}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Game of the Year', display_order: 1, points_weight: 10 }),
      })
    ).json();
    const indieCat = await (
      await fetch(`${baseUrl}/api/admin/editions/${ed2029.id}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name: 'Best Indie', display_order: 2, points_weight: 5 }),
      })
    ).json();

    // 2. Registra 2 usuários:
    // - b3_alpha: tem Bingo + Previsões + Meu TGA + Voto oficial no bolão
    // - b3_only_personal: tem SOMENTE Meu TGA (deve aparecer no placar do Bingo mesmo sem cartela/previsões)
    const alphaReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'b3_alpha', password: 'password123' }),
    });
    assert.equal(alphaReg.status, 201);
    const alphaCookie = alphaReg.headers.get('set-cookie').split(';')[0];
    const { user: alphaUser } = await alphaReg.json();

    const soloReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'b3_only_personal', password: 'password123' }),
    });
    assert.equal(soloReg.status, 201);
    const soloCookie = soloReg.headers.get('set-cookie').split(';')[0];

    // 3. Usuários salvam seus palpites do Meu TGA Pessoal antes da revelação
    const alphaPersonalSave = await fetch(`${baseUrl}/api/editions/2029/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
      body: JSON.stringify({
        picks: [
          // GOTY: apelido "GTA 6" (precisará de ajuste manual) + variação sem acento/pontuação "pokemon legends z a" (auto-match)
          { category_id: gotyCat.category.id, slot_position: 0, game_name: 'GTA 6', is_predicted_winner: true },
          { category_id: gotyCat.category.id, slot_position: 1, game_name: 'pokemon legends z a', is_predicted_winner: false },
          { category_id: gotyCat.category.id, slot_position: 2, game_name: 'Half-Life 3', is_predicted_winner: false },
          // Best Indie: acerta os 2 indicados (gabarito +5!) e prevê o vencedor (+5)
          { category_id: indieCat.category.id, slot_position: 0, game_name: 'Hades II', is_predicted_winner: true },
          { category_id: indieCat.category.id, slot_position: 1, game_name: 'Baldurs Gate 3', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(alphaPersonalSave.status, 200);
    const alphaPersonalBefore = await alphaPersonalSave.json();
    const gtaPick = alphaPersonalBefore.my_picks.find((p) => p.game_name === 'GTA 6');
    const pokePick = alphaPersonalBefore.my_picks.find((p) => p.game_name === 'pokemon legends z a');
    assert.ok(gtaPick?.id);
    assert.ok(pokePick?.id);

    const soloPersonalSave = await fetch(`${baseUrl}/api/editions/2029/personal-tga`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: soloCookie },
      body: JSON.stringify({
        picks: [
          { category_id: indieCat.category.id, slot_position: 0, game_name: 'Hades II', is_predicted_winner: false },
        ],
      }),
    });
    assert.equal(soloPersonalSave.status, 200);

    // b3_alpha também salva Bingo (1 casa marcada = 2 pts) e Previsões (1 acerto = 5 pts)
    const saveCardRes = await fetch(`${baseUrl}/api/editions/2029/bingo/card`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
      body: JSON.stringify({
        title: 'Cartela B3',
        center_is_free: false,
        cells: [{ position: 0, text: 'Kojima no palco', is_marked: true }],
      }),
    });
    assert.equal(saveCardRes.status, 200);

    const savePredRes = await fetch(`${baseUrl}/api/editions/2029/predictions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
      body: JSON.stringify({
        predictions: [{ text: 'Trailer de GTA VI', is_hit: true }],
      }),
    });
    assert.equal(savePredRes.status, 200);

    // 4. Antes do nominees_reveal_at, PATCH .../match deve ser bloqueado (403)
    const earlyMatchRes = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${gtaPick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: null }),
      }
    );
    assert.equal(earlyMatchRes.status, 403);

    // 5. Revelação acontece (nominees_reveal_at passa para o passado) e Admin cadastra os indicados oficiais
    const pastReveal = new Date(now - 60_000).toISOString();
    const lockRes = await fetch(`${baseUrl}/api/admin/editions/${ed2029.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ nominees_reveal_at: pastReveal }),
    });
    assert.equal(lockRes.status, 200);

    const addNom = async (catId, name) => {
      const r = await fetch(`${baseUrl}/api/admin/categories/${catId}/nominees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ name }),
      });
      assert.equal(r.status, 201);
      return (await r.json()).nominee;
    };

    const gotyGtaNom = await addNom(gotyCat.category.id, 'Grand Theft Auto VI');
    const gotyPokeNom = await addNom(gotyCat.category.id, 'Pokémon Legends: Z-A');
    const gotyOtherNom = await addNom(gotyCat.category.id, 'Intergalactic');
    const indieHadesNom = await addNom(indieCat.category.id, 'Hades II');
    const indieBg3Nom = await addNom(indieCat.category.id, "Baldur's Gate 3");

    // b3_alpha também vota no bolão OFICIAL (escolhe Intergalactic em GOTY = vai ERRAR, e Hades II em Indie = vai ACERTAR +5)
    const officialVoteRes = await fetch(`${baseUrl}/api/editions/2029/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
      body: JSON.stringify({
        votes: [
          {
            category_id: gotyCat.category.id,
            will_win_nominee_id: gotyOtherNom.id,
            want_win_nominee_id: gotyOtherNom.id,
          },
          {
            category_id: indieCat.category.id,
            will_win_nominee_id: indieHadesNom.id,
            want_win_nominee_id: indieHadesNom.id,
          },
        ],
      }),
    });
    assert.equal(officialVoteRes.status, 200);

    // 6. Auto-match: ao carregar Meu TGA, nomes equivalentes (ignorando acentos/pontuação) já vêm vinculados!
    const afterRevealRes = await fetch(`${baseUrl}/api/editions/2029/personal-tga`, {
      headers: { Cookie: alphaCookie },
    });
    assert.equal(afterRevealRes.status, 200);
    const afterReveal = await afterRevealRes.json();
    assert.equal(afterReveal.can_edit, false);
    assert.equal(afterReveal.can_mark_hits, true);

    const autoPoke = afterReveal.my_picks.find((p) => p.id === pokePick.id);
    const autoGta = afterReveal.my_picks.find((p) => p.id === gtaPick.id);
    const autoHades = afterReveal.my_picks.find((p) => p.game_name === 'Hades II');
    const autoBg3 = afterReveal.my_picks.find((p) => p.game_name === 'Baldurs Gate 3');

    assert.equal(autoPoke.matched_nominee_id, gotyPokeNom.id);
    assert.equal(autoPoke.is_nominee_hit, true);
    assert.equal(autoGta.matched_nominee_id, null, 'Apelido "GTA 6" aguarda vínculo manual');
    assert.equal(autoGta.is_nominee_hit, false);
    assert.equal(autoHades.matched_nominee_id, indieHadesNom.id);
    assert.equal(autoBg3.matched_nominee_id, indieBg3Nom.id);

    // Pontos antes do vínculo manual de GTA 6 e sem vencedores:
    // 3 indicados (pokemon, hades, bg3) = 6 pts + 1 sweep em Best Indie (5 pts) = 11 pts
    assert.equal(afterReveal.summary.nominee_hits_count, 3);
    assert.equal(afterReveal.summary.sweep_categories_count, 1);
    assert.equal(afterReveal.summary.personal_tga_points, 11);

    // 7. Validações do endpoint manual PATCH .../match
    // Indicado de outra categoria -> 400
    const wrongCatMatch = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${gtaPick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: indieHadesNom.id }),
      }
    );
    assert.equal(wrongCatMatch.status, 400);

    // Indicado já vinculado a outro palpite da mesma categoria -> 400
    const dupMatch = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${gtaPick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: gotyPokeNom.id }),
      }
    );
    assert.equal(dupMatch.status, 400);

    // Outro usuário tentando alterar palpite de b3_alpha -> 404
    const foreignMatch = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${gtaPick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: soloCookie },
        body: JSON.stringify({ matched_nominee_id: gotyGtaNom.id }),
      }
    );
    assert.equal(foreignMatch.status, 404);

    // 8. Ajuste manual válido: vincula "GTA 6" -> "Grand Theft Auto VI"
    const manualMatchRes = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${gtaPick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: gotyGtaNom.id }),
      }
    );
    assert.equal(manualMatchRes.status, 200);
    const manualMatchData = await manualMatchRes.json();
    assert.equal(manualMatchData.pick.matched_nominee_id, gotyGtaNom.id);
    assert.equal(manualMatchData.pick.is_nominee_hit, true);
    assert.equal(manualMatchData.pick.is_winner_hit, false);
    assert.equal(manualMatchData.summary.nominee_hits_count, 4);
    assert.equal(manualMatchData.summary.personal_tga_points, 13); // 4*2 + 5 sweep

    // 9. Admin marca os vencedores oficiais -> picks vinculados com is_predicted_winner = 1 pontuam AUTOMATICAMENTE!
    const winGotyRes = await fetch(
      `${baseUrl}/api/admin/categories/${gotyCat.category.id}/winner`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ nominee_id: gotyGtaNom.id }),
      }
    );
    assert.equal(winGotyRes.status, 200);

    const winIndieRes = await fetch(
      `${baseUrl}/api/admin/categories/${indieCat.category.id}/winner`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ nominee_id: indieHadesNom.id }),
      }
    );
    assert.equal(winIndieRes.status, 200);

    // Confere GET /personal-tga após vencedores oficiais
    const postWinPersonal = await (
      await fetch(`${baseUrl}/api/editions/2029/personal-tga`, {
        headers: { Cookie: alphaCookie },
      })
    ).json();
    const postWinGta = postWinPersonal.my_picks.find((p) => p.id === gtaPick.id);
    assert.equal(postWinGta.is_winner_hit, true, 'Pick vinculado manualmente passa a pontuar como vencedor');
    assert.equal(postWinPersonal.summary.nominee_hits_count, 4);
    assert.equal(postWinPersonal.summary.winner_hits_count, 2);
    assert.equal(postWinPersonal.summary.goty_winner_hit, true);
    assert.equal(postWinPersonal.summary.sweep_categories_count, 1);
    // 4*2 (8) + GOTY winner (10) + Indie winner (5) + Indie sweep (5) = 28 pts
    assert.equal(postWinPersonal.summary.personal_tga_points, 28);

    // 10. Placar integrado de /bingo soma Bingo + Previsões + Meu TGA e inclui quem só fez Meu TGA
    const bingoData = await (
      await fetch(`${baseUrl}/api/editions/2029/bingo`, {
        headers: { Cookie: alphaCookie },
      })
    ).json();

    assert.equal(bingoData.my_score.bingo_points, 2);
    assert.equal(bingoData.my_score.predictions_points, 5);
    assert.equal(bingoData.my_score.personal_tga_points, 28);
    assert.equal(bingoData.my_score.total_points, 35);
    assert.equal(bingoData.leaderboard.length, 2);

    const alphaBoard = bingoData.leaderboard.find((e) => e.username === 'b3_alpha');
    const soloBoard = bingoData.leaderboard.find((e) => e.username === 'b3_only_personal');
    assert.equal(alphaBoard.position, 1);
    assert.equal(alphaBoard.total_points, 35);
    assert.equal(alphaBoard.personal_tga_points, 28);
    assert.equal(alphaBoard.personal_tga_goty_winner_hit, true);

    assert.equal(soloBoard.position, 2);
    assert.equal(soloBoard.bingo_points, 0);
    assert.equal(soloBoard.predictions_points, 0);
    assert.equal(soloBoard.personal_tga_points, 2); // 1 indicado (Hades II)
    assert.equal(soloBoard.total_points, 2);

    // Endpoint de detalhes do usuário no Bingo também retorna total consistente e Meu TGA completo (Fase B4)
    const userDetailData = await (
      await fetch(`${baseUrl}/api/editions/2029/bingo/users/${alphaUser.id}`)
    ).json();
    assert.equal(userDetailData.score.personal_tga_points, 28);
    assert.equal(userDetailData.score.total_points, 35);
    assert.ok(userDetailData.personal_tga, 'Deve retornar objeto personal_tga para visualização social');
    assert.equal(userDetailData.personal_tga.summary.personal_tga_points, 28);
    assert.equal(userDetailData.personal_tga.summary.nominee_hits_count, 4);
    assert.equal(userDetailData.personal_tga.summary.winner_hits_count, 2);
    assert.equal(userDetailData.personal_tga.summary.sweep_categories_count, 1);
    assert.equal(userDetailData.personal_tga.categories.length, 2);

    const detailGotyCat = userDetailData.personal_tga.categories.find(
      (c) => c.id === gotyCat.category.id
    );
    assert.equal(detailGotyCat.is_goty, true);
    assert.equal(detailGotyCat.max_slots, 6);
    assert.equal(detailGotyCat.winner_hit, true);
    assert.equal(detailGotyCat.official_winners[0].name, 'Grand Theft Auto VI');
    const detailGtaPick = detailGotyCat.picks.find((p) => p.game_name === 'GTA 6');
    assert.equal(detailGtaPick.is_predicted_winner, true);
    assert.equal(detailGtaPick.is_nominee_hit, true);
    assert.equal(detailGtaPick.is_winner_hit, true);
    assert.equal(detailGtaPick.matched_nominee_name, 'Grand Theft Auto VI');
    assert.equal(detailGtaPick.points, 12); // 2 indicado + 10 vencedor GOTY

    const detailIndieCat = userDetailData.personal_tga.categories.find(
      (c) => c.id === indieCat.category.id
    );
    assert.equal(detailIndieCat.is_sweep, true);
    assert.equal(detailIndieCat.points, 14); // 2*2 indicados + 5 vencedor + 5 gabarito

    // Participante que só preencheu Meu TGA (sem bingo nem previsões) também pode ser inspecionado
    const soloUser = soloBoard;
    const soloDetailData = await (
      await fetch(`${baseUrl}/api/editions/2029/bingo/users/${soloUser.user_id}`)
    ).json();
    assert.equal(soloDetailData.score.filled_cells_count, 0);
    assert.equal(soloDetailData.score.predictions_count, 0);
    assert.equal(soloDetailData.personal_tga.summary.total_picks_count, 1);
    assert.equal(soloDetailData.personal_tga.summary.personal_tga_points, 2);
    const soloIndieCat = soloDetailData.personal_tga.categories.find(
      (c) => c.id === indieCat.category.id
    );
    assert.equal(soloIndieCat.picks.length, 1);
    assert.equal(soloIndieCat.picks[0].game_name, 'Hades II');
    assert.equal(soloIndieCat.picks[0].is_nominee_hit, true);
    assert.equal(soloIndieCat.picks[0].is_winner_hit, false);

    // 11. ISOLAMENTO ESTRUTURAL: /api/editions/2029/ranking NÃO inclui 1 ponto sequer do Meu TGA ou Bingo!
    const officialRanking = await (
      await fetch(`${baseUrl}/api/editions/2029/ranking`)
    ).json();
    assert.equal(officialRanking.ranking.length, 1);
    const alphaOfficial = officialRanking.ranking[0];
    assert.equal(alphaOfficial.nickname, 'b3_alpha');
    // Oficial: errou GOTY (votou Intergalactic), acertou Best Indie (peso 5) => EXATAMENTE 5 pontos!
    assert.equal(alphaOfficial.total_points, 5);
    assert.equal(alphaOfficial.will_win_hits, 1);
    assert.equal(alphaOfficial.hit_goty, false);

    // 12. Desvinculação manual persiste e NÃO é sobrescrita pelo auto-match
    const unlinkRes = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${pokePick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: null }),
      }
    );
    assert.equal(unlinkRes.status, 200);
    const unlinkData = await unlinkRes.json();
    assert.equal(unlinkData.pick.matched_nominee_id, null);
    assert.equal(unlinkData.pick.is_nominee_hit, false);
    assert.equal(unlinkData.summary.personal_tga_points, 26); // 28 - 2

    // Recarregar novamente mantém desvinculado
    const reloadAfterUnlink = await (
      await fetch(`${baseUrl}/api/editions/2029/personal-tga`, {
        headers: { Cookie: alphaCookie },
      })
    ).json();
    const reloadedPoke = reloadAfterUnlink.my_picks.find((p) => p.id === pokePick.id);
    assert.equal(reloadedPoke.matched_nominee_id, null);
    assert.equal(reloadedPoke.is_nominee_hit, false);
    assert.equal(reloadAfterUnlink.summary.personal_tga_points, 26);

    // 13. Finalizar edição bloqueia novos ajustes manuais (403)
    const finishRes = await fetch(`${baseUrl}/api/admin/editions/${ed2029.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ is_finished: true }),
    });
    assert.equal(finishRes.status, 200);

    const finishedMatchRes = await fetch(
      `${baseUrl}/api/editions/2029/personal-tga/picks/${pokePick.id}/match`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: alphaCookie },
        body: JSON.stringify({ matched_nominee_id: gotyPokeNom.id }),
      }
    );
    assert.equal(finishedMatchRes.status, 403);
  });
});

describe('Migração segura SQLite (Fase B1)', () => {
  it('adiciona nominees_reveal_at e user_personal_tga_picks em banco SQLite legado sem perda de dados', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tga-migrate-b1-'));
    const legacyDbPath = path.join(tmpDir, 'legacy.sqlite');
    try {
      const legacyDb = new Database(legacyDbPath);
      legacyDb.exec(`
        CREATE TABLE editions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          year INTEGER NOT NULL UNIQUE,
          voting_start TEXT NOT NULL,
          voting_end TEXT NOT NULL,
          event_date TEXT NOT NULL,
          is_finished INTEGER NOT NULL DEFAULT 0,
          is_archive INTEGER NOT NULL DEFAULT 0
        );
        INSERT INTO editions (year, voting_start, voting_end, event_date, is_finished, is_archive)
        VALUES (2026, '2026-11-18T14:00:00.000Z', '2026-12-10T21:00:00.000Z', '2026-12-10T21:30:00.000Z', 0, 0);
      `);
      legacyDb.close();

      const migratedDb = initDatabase(legacyDbPath);
      const editionCols = migratedDb.prepare('PRAGMA table_info(editions)').all();
      assert.ok(editionCols.some((c) => c.name === 'nominees_reveal_at'));

      const picksCols = migratedDb.prepare('PRAGMA table_info(user_personal_tga_picks)').all();
      assert.ok(picksCols.some((c) => c.name === 'game_name'));
      assert.ok(picksCols.some((c) => c.name === 'is_predicted_winner'));
      assert.ok(picksCols.some((c) => c.name === 'matched_nominee_id'));
      assert.ok(picksCols.some((c) => c.name === 'is_manual_match'));

      const row = migratedDb.prepare('SELECT year, nominees_reveal_at FROM editions WHERE year = 2026').get();
      assert.equal(row.year, 2026);
      assert.equal(row.nominees_reveal_at, null);

      migratedDb.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

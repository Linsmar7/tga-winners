# Roadmap de Funcionalidades — TGA Winners

Este documento divide as duas próximas grandes iniciativas do **TGA Winners** em fases pequenas, independentes e testáveis. Cada fase foi escrita de forma autossuficiente para poder ser executada em uma conversa separada (ex.: *"Implemente a Fase A2 descrita no ROADMAP.md"*).

> **Princípios gerais de todas as fases:**
> - Todo texto voltado ao usuário deve ser em **português do Brasil (`pt-BR`)**, mantendo o tom leve de grupo de amigos descrito em `PRODUCT.md`.
> - **Nunca** alterar a pontuação oficial das premiações (`server/scoring/awards.js`) com pontos do minigame ou do Meu TGA Pessoal.
> - **Nunca** inventar vencedores ou anúncios históricos — toda edição arquivada (2014–2025) deve refletir dados reais do The Game Awards.
> - Toda fase deve encerrar com `npm test` e `npm run build` passando sem erros.

---

## Visão Geral do Progresso

| Trilha | Fase | Título | Status |
|---|---|---|---|
| **A — Arquivo & Minigame** | **A1** | Base de Edições Arquivadas (Schema, Isolamento & Seed) | `[x]` Concluída |
| **A — Arquivo & Minigame** | **A2** | Presets Históricos 2014–2025 (Vencedores & Anúncios em lotes) | `[~]` Em andamento (Lote 1/3) |
| **A — Arquivo & Minigame** | **A3** | Navegação do Arquivo TGA (Vencedores, Busca & Anúncios por ano) | `[ ]` Pendente |
| **A — Arquivo & Minigame** | **A4** | Minigame "Adivinhe os Vencedores" (Anti-spoiler + Placar próprio) | `[ ]` Pendente |
| **B — Meu TGA Pessoal** | **B1** | Prazo de Revelação dos Indicados + Schema & API do Meu TGA | `[ ]` Pendente |
| **B — Meu TGA Pessoal** | **B2** | Interface de Montagem do Meu TGA Pessoal (Pré-revelação) | `[ ]` Pendente |
| **B — Meu TGA Pessoal** | **B3** | Apuração & Integração no Motor/Placar de Bingo & Previsões | `[ ]` Pendente |
| **B — Meu TGA Pessoal** | **B4** | Visualização Social & Compartilhamento do Meu TGA | `[ ]` Pendente |

*(As Trilhas A e B são independentes entre si e podem ser executadas em qualquer ordem.)*

---

## Trilha A — Arquivo Histórico TGA (2014–2025) + Minigame

### Fase A1 — Base de Edições Arquivadas (Schema, Isolamento & Seed)
- **Status:** `[x]` Concluída
- **Dependências:** Nenhuma
- **Objetivo:** Preparar o banco, a API e os seletores para armazenar todas as edições históricas (2014–2025) reutilizando `editions`, `categories`, `nominees` e `announcements`, **sem** poluir o bolão ativo, o Ranking do grupo, o Bingo ou o Hall da Fama.

**Escopo técnico:**
1. **Banco (`server/db.js`):**
   - Adicionar coluna `is_archive INTEGER NOT NULL DEFAULT 0` na tabela `editions` (com migração segura via `hasColumn` para bancos SQLite existentes).
   - No `initDatabase`, executar auto-seed idempotente de edições históricas presentes em `server/presets/editions/tga-YYYY.json` (sem sobrescrever edições já existentes).
2. **Mappers & Serviços (`server/lib/mappers.js`, `server/services/editionService.js`, `server/services/editionPresetService.js`):**
   - Expor `is_archive: Boolean(row.is_archive)` em `formatEdition`.
   - Criar `server/services/editionPresetService.js` capaz de ler presets `server/presets/editions/tga-YYYY.json` (schema `tga-winners-edition-preset/v1`) e semear uma edição de arquivo (`is_archive = 1`, `is_finished = 1`), suas categorias, indicados (incluindo `is_winner` e `decided_at`) e anúncios associados, de forma 100% idempotente.
   - Em `editionService.js`:
     - `findActiveOrLatestEdition(db)` deve priorizar edições de bolão (`is_archive = 0`), só recorrendo a arquivo se não houver nenhuma edição de bolão.
     - `listAllEditionsSummary(db, { includeArchive })`:
       - Endpoints de bolão (`/api/editions/active`, `/api/editions/:year`, `/api/editions/:year/ranking`, `/api/editions/:year/bingo`) retornam no seletor padrão apenas edições de bolão (`is_archive = 0`), garantindo que o seletor de Palpites/Ranking/Bingo não fique poluído com 12 anos sem votantes.
       - Endpoints de catálogo/arquivo (`/api/editions/:year/announcements`, `GET /api/editions?include_archive=1`, `GET /api/archive/editions`) retornam todas as edições (bolão + arquivo).
     - `buildAllTimeHistory(db)` (Hall da Fama) deve considerar apenas edições de bolão (`is_archive = 0` ou `voters_count > 0`).
     - Bloquear votos (`POST /api/editions/:year/votes`) e criação/edição de bingo em edições com `is_archive = 1`.
3. **Admin (`server/routes/admin/editions.js`, `src/components/admin/EditionsTab.jsx`):**
   - Permitir visualizar badge "Arquivo" nas edições arquivadas no painel admin e aceitar `is_archive` no `POST/PUT /api/admin/editions`.
   - Adicionar endpoint `POST /api/admin/editions/seed-archive` para disparar/atualizar o seed de presets históricos manualmente pelo admin quando novos presets forem adicionados.
4. **Testes (`tests/api.test.js`):**
   - Validar isolamento: edição de arquivo não aparece no Hall da Fama, não vira edição ativa do bolão, bloqueia voto/bingo, mas fica acessível em `/api/editions/:year/announcements` e `/api/archive/editions`.
   - Validar idempotência do `editionPresetService` (rodar seed 2x não duplica categorias/indicados e nunca sobrescreve edição de bolão existente).

**Critérios de conclusão:**
- [x] Migração `is_archive` aplicada sem quebrar bancos existentes.
- [x] `editionPresetService.js` implementado e testado.
- [x] Hall da Fama, edição ativa e seletores de bolão isolados de edições `is_archive = 1`.
- [x] `/api/editions/:year/announcements` e `/api/archive/editions` expõem edições de arquivo.
- [x] `npm test` e `npm run build` passando.

---

### Fase A2 — Curadoria e Presets Históricos (2014–2025 em lotes)
- **Status:** `[~]` Em andamento (Lote 1/3 concluído)
- **Dependências:** Fase A1 concluída
- **Objetivo:** Preencher os arquivos de preset reais para todas as edições do The Game Awards de **2014 até 2025** (indicados, vencedores oficiais e principais anúncios), dividindo em **3 lotes** para revisão limpa e precisa.

**Formato padrão dos arquivos:**
- Edição (categorias + indicados + vencedores): `server/presets/editions/tga-YYYY.json`
  ```json
  {
    "schema": "tga-winners-edition-preset/v1",
    "year": 2024,
    "event_date": "2024-12-12T00:30:00.000Z",
    "source_name": "The Game Awards 2024",
    "source_url": "https://thegameawards.com/rewind/year-2024",
    "categories": [
      {
        "name": "Game of the Year",
        "display_order": 1,
        "points_weight": 10,
        "nominees": [
          {
            "name": "Astro Bot",
            "description": "Team Asobi / SIE",
            "image_url": "https://...",
            "external_url": "https://...",
            "is_winner": true
          }
        ]
      }
    ]
  }
  ```
- Anúncios: `server/presets/tga-YYYY-announcements.json` (mesmo schema `tga-winners-announcements/v1` já usado em `server/presets/tga-2026-announcements.json`).

**Divisão recomendada em 3 lotes (1 conversa por lote):**
- [x] **Lote 1 (2022–2025):** criar `tga-2025`, `tga-2024`, `tga-2023`, `tga-2022` (editions + announcements) + enriquecer capas via `scripts/fetch-nominees.mjs` e `scripts/fetch-announcements.mjs`.
- [ ] **Lote 2 (2018–2021):** criar `tga-2021`, `tga-2020`, `tga-2019`, `tga-2018` (editions + announcements) + capas.
- [ ] **Lote 3 (2014–2017):** criar `tga-2017`, `tga-2016`, `tga-2015`, `tga-2014` (editions + announcements) + capas.

**Critérios de conclusão (por lote):**
- Cada ano tem todas as categorias principais e todos os indicados com exatamente o(s) vencedor(es) oficial(is) marcados (`is_winner: true`).
- Cada ano possui os anúncios/world premieres marcantes daquela cerimônia no arquivo de anúncios.
- Seed automático carrega todos os anos sem erros e testes validam integridade (toda categoria tem ≥ 1 vencedor válido).

---

### Fase A3 — Navegação do Arquivo TGA (Vencedores, Busca & Anúncios)
- **Status:** `[ ]` Pendente
- **Dependências:** Fase A1 + pelo menos 1 lote da Fase A2
- **Objetivo:** Dar ao usuário uma experiência dedicada e gostosa para explorar os vencedores, indicados e anúncios de qualquer edição anterior (2014–2026).

**Escopo técnico:**
1. **API (`server/routes/public.js` ou `server/routes/archive.js`):**
   - `GET /api/archive/editions` — resumo de todas as edições com vencedores (ano, GOTY vencedor + capa, total de categorias, total de anúncios, `is_archive`).
   - `GET /api/archive/editions/:year` — categorias, indicados e vencedores daquela edição + contagem de anúncios.
   - `GET /api/archive/search?q=...` — busca transversal por jogo/estúdio em todos os anos (retorna em quais anos e categorias foi indicado ou venceu).
2. **Frontend:**
   - Em `/anuncios` (`src/pages/Announcements.jsx`): permitir selecionar qualquer ano disponível (2014–2026) no seletor da barra superior, com separação visual clara entre anos do bolão e arquivo histórico.
   - Em `/historico` (`src/pages/History.jsx`) ou rota `/arquivo` (com acesso claro pela página Histórico/Hall da Fama):
     - Linha do tempo visual dos **GOTYs de 2014 a 2026**.
     - Seletor de ano exibindo todas as categorias, indicados e o vencedor em destaque dourado.
     - Botão **"Modo Sem Spoiler"** (oculta quem venceu, com link direto para jogar o Minigame daquele ano).
     - Barra de busca global por jogo ("quantos prêmios Elden Ring / Baldur's Gate 3 / Witcher 3 ganhou?").
     - Link rápido "Ver anúncios de YYYY" apontando para `/anuncios?year=YYYY`.

**Critérios de conclusão:**
- [ ] Possível navegar pelos vencedores e anúncios de qualquer ano entre 2014 e 2026.
- [ ] Busca por jogo retorna indicações e vitórias ao longo dos anos.
- [ ] Layout responsivo mobile e desktop seguindo `DESIGN.md`.
- [ ] `npm test` e `npm run build` passando.

---

### Fase A4 — Minigame "Adivinhe os Vencedores"
- **Status:** `[ ]` Pendente
- **Dependências:** Fase A1 + Fase A2 (pelo menos 1 lote) + Fase A3
- **Objetivo:** Minigame interativo onde o usuário tenta adivinhar quem venceu nas edições anteriores do TGA (2014–2025), com validação anti-spoiler no backend e placar próprio.

**Escopo técnico:**
1. **Banco (`server/db.js`):**
   - `archive_quiz_sessions` (`id`, `user_id` opcional, `guest_name` opcional, `mode`: `'edition'` | `'mix'` | `'goty_run'`, `target_year` opcional, `questions_json`, `answers_json`, `score`, `correct_count`, `total_questions`, `best_streak`, `started_at`, `finished_at`).
2. **API anti-spoiler (`server/routes/quiz.js`):**
   - `POST /api/quiz/sessions` — cria uma partida (escolhendo modo: *Edição específica*, *Mix Aleatório 10/20 perguntas* ou *Desafio só GOTYs 2014–2025*) e retorna as perguntas e indicados **sem `is_winner`**.
   - `POST /api/quiz/sessions/:id/answer` — recebe `{ question_index, nominee_id }`, valida no servidor, retorna imediatamente `{ is_correct, winner_nominee_id, streak, score_delta, total_score }`.
   - `GET /api/quiz/leaderboard?mode=...&year=...` — melhores pontuações do minigame (completamente separado do ranking oficial do bolão e do placar do Bingo).
3. **Frontend (`src/pages/ArchiveQuiz.jsx` ou aba em `/arquivo` / `/historico`):**
   - Tela de seleção de modo (escolher um ano específico 2014–2025, Mix Aleatório ou Maratona GOTY).
   - Fluxo carta-a-carta com feedback visual imediato (acerto/erro, revelação do vencedor real, contador de streak, barra de progresso).
   - Tela final com resumo (acertos, precisão %, maior sequência, compartilhamento em texto para WhatsApp/Discord e botão "Jogar novamente").
   - Se usuário estiver logado, salva automaticamente no ranking do minigame; se não logado, ainda pode jogar livremente.

**Critérios de conclusão:**
- [ ] Respostas corretas não vazam no payload antes do chute (anti-spoiler real).
- [ ] Três modos jogáveis: por edição, mix aleatório e maratona GOTY.
- [ ] Pontuação do minigame totalmente isolada do ranking oficial e do Bingo.
- [ ] Testes de API cobrindo criação de sessão, resposta certa/errada, pontuação e leaderboard.

---

## Trilha B — "Meu TGA Pessoal" integrado ao Bingo & Previsões

### Fase B1 — Prazo de Revelação dos Indicados + Schema & API do Meu TGA
- **Status:** `[ ]` Pendente
- **Dependências:** Nenhuma (independente da Trilha A)
- **Objetivo:** Criar a base de dados, trava de prazo específica do dia de revelação dos indicados e endpoints de leitura/salvamento do "Meu TGA Pessoal".

**Escopo técnico:**
1. **Banco (`server/db.js`):**
   - Adicionar coluna `nominees_reveal_at TEXT` em `editions` (migração segura via `hasColumn`).
   - Criar tabela `user_personal_tga_picks`:
     - `id INTEGER PRIMARY KEY AUTOINCREMENT`
     - `edition_id INTEGER NOT NULL` (FK `editions`)
     - `user_id INTEGER NOT NULL` (FK `users`)
     - `category_id INTEGER NOT NULL` (FK `categories`)
     - `slot_position INTEGER NOT NULL` (0..5 — ordem do indicado previsto na categoria)
     - `game_name TEXT NOT NULL`
     - `is_predicted_winner INTEGER NOT NULL DEFAULT 0` (no máximo 1 por `(edition_id, user_id, category_id)`)
     - `matched_nominee_id INTEGER` (FK `nominees` `ON DELETE SET NULL` — vínculo com indicado oficial após revelação)
     - `is_nominee_hit INTEGER NOT NULL DEFAULT 0`
     - `is_winner_hit INTEGER NOT NULL DEFAULT 0`
     - `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL`
     - `UNIQUE (edition_id, user_id, category_id, slot_position)`
2. **Regra de trava temporal:**
   - Nova função `evaluatePersonalTgaPermissions(edition)`:
     - Se `edition.is_finished` ou `edition.is_archive`: `{ can_edit: false, can_mark_hits: false }`.
     - Se `edition.nominees_reveal_at` estiver definido: `can_edit = Date.now() < new Date(edition.nominees_reveal_at).getTime()`.
     - Caso `nominees_reveal_at` não esteja configurado ainda: fallback para `Date.now() < new Date(edition.voting_start).getTime()` (ou bloqueado com mensagem clara para o admin configurar a data).
     - `can_mark_hits = !edition.is_finished && !edition.is_archive && !can_edit` (após os indicados serem revelados, permite validar/marcar acertos).
3. **Admin (`server/routes/admin/editions.js`, `src/components/admin/EditionsTab.jsx`):**
   - Suportar `nominees_reveal_at` na criação e edição de edições no painel admin (explicando: *"Data em que o TGA revela os indicados — fecha o Meu TGA Pessoal"*).
4. **API (`server/routes/bingo.js` ou `server/routes/personalTga.js`):**
   - `GET /api/editions/:year/personal-tga` — retorna categorias da edição, permissões/prazo (`nominees_reveal_at`), os palpites do usuário logado, sugestões de jogos já digitados na edição (autocomplete) e resumo de pontos.
   - `PUT /api/editions/:year/personal-tga` (`requireUser`) — salva todos os palpites por categoria (valida limite de slots — ex: 6 para GOTY, 5 para demais categorias — e no máximo 1 `is_predicted_winner` por categoria), bloqueia após `nominees_reveal_at`, dispara SSE `bingo_updated`.

**Critérios de conclusão:**
- [ ] Coluna `nominees_reveal_at` e tabela `user_personal_tga_picks` criadas com migração segura.
- [ ] Bloqueio automático no servidor quando `now >= nominees_reveal_at`.
- [ ] Admin consegue configurar `nominees_reveal_at`.
- [ ] Testes de API cobrindo criação, validação de slots/vencedor único e trava de prazo.

---

### Fase B2 — Interface de Montagem do "Meu TGA Pessoal" (Pré-revelação)
- **Status:** `[ ]` Pendente
- **Dependências:** Fase B1 concluída
- **Objetivo:** Permitir que cada amigo monte facilmente seu próprio TGA (indicados + vencedor previsto por categoria) dentro da seção `/bingo`.

**Escopo técnico:**
1. **Integração na página `/bingo` (`src/pages/Bingo.jsx`):**
   - Adicionar nova aba **`Meu TGA`** ao lado de `Bingo 5x5`, `Previsões` e `Placar`.
   - Exibir banner/countdown dedicado mostrando quanto tempo falta para o fechamento (`nominees_reveal_at`), deixando explícito que **esse modo conta pontos para o placar de Bingo & Previsões e NÃO vale para o ranking oficial dos prêmios**.
2. **Componente `src/components/bingo/PersonalTgaSection.jsx`:**
   - Lista de categorias da edição com barra de progresso (ex: *"12/29 categorias preenchidas"*), busca por categoria e filtro (`Todas` | `Pendentes` | `Completas`).
   - Em cada categoria:
     - 5 slots de indicados (6 para *Game of the Year*).
     - Botão de coroa/troféu ao lado de cada slot preenchido para marcar **"Quem eu acho que ganha"** naquela categoria.
     - Autocomplete inteligente usando `<datalist>` ou dropdown leve alimentado pelos jogos já digitados em outras categorias pelo usuário/grupo (evita redigitar o mesmo jogo várias vezes).
   - Auto-save ou botão salvar com indicador de alterações pendentes (mesmo padrão da cartela de Bingo em `src/pages/Bingo.jsx`).
   - Quando travado (após `nominees_reveal_at`), entra em modo leitura + conferência com os indicados/vencedores oficiais lado a lado.

**Critérios de conclusão:**
- [ ] Usuário logado monta seus indicados + vencedor por categoria e salva com sucesso.
- [ ] Autocomplete sugere jogos já inseridos em outras categorias.
- [ ] Após `nominees_reveal_at`, campos ficam bloqueados com aviso claro e contagem regressiva encerrada.
- [ ] Experiência fluida em mobile e desktop.

---

### Fase B3 — Apuração de Acertos & Integração no Placar de Bingo & Previsões
- **Status:** `[ ]` Pendente
- **Dependências:** Fase B1 + Fase B2
- **Objetivo:** Pontuar acertos de indicados e de vencedores do Meu TGA Pessoal e somá-los **exclusivamente** ao placar de Bingo & Previsões.

**Escopo técnico:**
1. **Motor de pontuação (`server/scoring/bingo.js`):**
   - Manter `server/scoring/awards.js` **100% intocado** (garantia estrutural de que não entra no ranking real dos prêmios).
   - Adicionar regras em `BINGO_SCORING_RULES` (ajustáveis se desejado):
     - `personal_nominee_hit_points: 2` (por cada indicado previsto que entrou na lista oficial da categoria)
     - `personal_winner_hit_points: 5` (por acertar o vencedor oficial da categoria — ou `10` se for GOTY)
     - `personal_category_sweep_bonus: 5` (bônus opcional ao acertar todos os indicados de uma categoria)
   - Criar função pura `computePersonalTgaScore({ categories, picks, officialNominees })` e integrar `personal_tga_points` em `computeUserBingoAndPredictionsScore`:
     - `total_points = bingo_points + predictions_points + personal_tga_points`.
   - Atualizar desempate em `computeBingoLeaderboard` mantendo empates reais (`#1`, `#1`, `#3`).
2. **Matching & Conferência de Acertos (`server/routes/bingo.js`):**
   - **Auto-match automático:** ao carregar ou disparar conferência depois que os indicados oficiais existem, normalizar nomes (remover acentos, pontuação, maiúsculas/minúsculas) para pré-vincular automaticamente `matched_nominee_id` e calcular `is_nominee_hit` / `is_winner_hit`.
   - **Ajuste manual para apelidos/variações** (ex: `"GTA 6"` -> `"Grand Theft Auto VI"`):
     - Endpoint `PATCH /api/editions/:year/personal-tga/picks/:pickId/match` (`requireUser`, disponível após `nominees_reveal_at` e antes de `is_finished`) para vincular/desvincular o palpite a um indicado oficial real daquela categoria (ou marcar acerto), seguindo o mesmo modelo de confiança do grupo já usado no Bingo e Previsões.
   - Quando o admin marca o vencedor real de uma categoria, qualquer pick vinculado àquele `matched_nominee_id` com `is_predicted_winner = 1` passa automaticamente a pontuar como `is_winner_hit = true`!
3. **Placar no Frontend (`src/components/bingo/BingoLeaderboardSection.jsx`):**
   - Mostrar o breakdown transparente por participante: **Bingo** + **Previsões** + **Meu TGA** = **Total**.
   - Atualizar modal de regras em `src/pages/Bingo.jsx` explicando as regras do Meu TGA Pessoal e reforçando que não conta no ranking oficial.
4. **Testes (`tests/scoring.test.js` e `tests/api.test.js`):**
   - Testar cálculo puro de indicados acertados, vencedores acertados, GOTY, sweep e soma total com Bingo + Previsões.
   - Testar explicitamente que o endpoint `/api/editions/:year/ranking` continua retornando exatamente os mesmos pontos sem incluir nada do Meu TGA.

**Critérios de conclusão:**
- [ ] Pontos do Meu TGA somam corretamente no placar de `/bingo`.
- [ ] Ranking oficial (`/ranking`) e Hall da Fama (`/historico`) permanecem 100% isolados.
- [ ] Auto-match + ajuste manual de apelidos funcionando com atualização em tempo real via SSE.
- [ ] `npm test` e `npm run build` passando.

---

### Fase B4 — Visualização Social & Compartilhamento do Meu TGA
- **Status:** `[ ]` Pendente
- **Dependências:** Fase B3 concluída
- **Objetivo:** Permitir que o grupo explore o "Meu TGA" de cada amigo e compartilhe suas apostas pré-revelação.

**Escopo técnico:**
1. **Modal de participante (`src/components/bingo/BingoUserModal.jsx` + `GET /api/editions/:year/bingo/users/:userId`):**
   - Adicionar aba **`Meu TGA`** dentro do modal do participante, mostrando por categoria o que ele previu de indicados, quem escolheu como vencedor e badges de acerto (Indicado acertado / Vencedor cravado).
2. **Compartilhamento (`src/lib/bingoSuggestions.js` ou helper dedicado):**
   - Botão **"Copiar Meu TGA"** formatando texto limpo para colar no WhatsApp/Discord (com destaque pro GOTY previsto e resumo das categorias).

**Critérios de conclusão:**
- [ ] Qualquer pessoa pode inspecionar o Meu TGA de outro amigo pelo placar do `/bingo`.
- [ ] Botão de cópia gera texto bem formatado para WhatsApp/Discord.
- [ ] `npm test` e `npm run build` passando.

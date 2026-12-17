# TGA Winners — Bolão The Game Awards

Aplicação web full-stack (*dark & gold*, estilo transmissão ao vivo) para bolões anuais do *The Game Awards* entre amigos — com votação oficial, apuração em tempo real, Bingo 5×5 + Previsões + Meu TGA Pessoal, catálogo de anúncios, arquivo histórico (2014–2025) e minigame anti-spoiler.

## Funcionalidades

### Votação Oficial & Experiência do Usuário (`/`)
- **Voto Duplo por Categoria:** escolha **Vai Ganhar** (`+5 pts` padrão ou peso customizado) e **Quero que Ganhe** (`+1 pt` bônus zebra se vencer sendo diferente do palpite principal).
- **Palpites Extras (Side Bets):** perguntas extras da cerimônia com pontuação bônus configurável.
- **Modo Lista & Modo Foco:** votação em lista completa ou carrossel *1 categoria por vez* (com suporte a setas do teclado e swipe no mobile).
- **Ações Rápidas:** duplo-clique para marcar *Vai Ganhar + Quero*, botão *"Igual ao Vai Ganhar"*, **Modo Caos** (preenchimento aleatório das pendentes), busca instantânea e filtros (`Todas`, `Pendentes`, `Completas`, `Parciais`, `Vazias`).
- **Auto-Save & Rascunho Local:** salvamento automático com debounce (`1.5s`), persistência de rascunho em `localStorage`, aviso de alterações não salvas e bloqueio automático em tempo real ao encerrar o prazo.
- **Compartilhamento:** gerador de **Card PNG** (via Canvas) para palpites/resultado final e cópia de resumo formatado para WhatsApp/Discord.
- **PWA & Social:** instalável no celular (`manifest.webmanifest` + Service Worker) e meta tags OpenGraph.

### Ranking, Estatísticas & Tempo Real (`/ranking`)
- **Apuração Ao Vivo (SSE):** atualização instantânea via *Server-Sent Events* quando o Admin marca vencedores ou extras, com banner ao vivo e efeito de confete ao pontuar.
- **Placar com Empates Reais:** posições com empate real (`#1`, `#1`, `#3`), destaque para o usuário logado e selo de coroa para quem cravou o GOTY.
- **Destaques & Prêmios da Galera:** *Barbada do Ano*, *Zebra do Ano*, *Queridinho da Galera*, *Mais Iludido*, *Oráculo / Mãe Dináh*, *Único Visionário*, *Sonhador*, *Pragmático*, *Gêmeos de Palpite* e *Rivais* (com tooltips explicativos).
- **Palpites Abertos & Comparador Head-to-Head:** visualização dos palpites de qualquer participante e comparação lado a lado (*Você vs. Amigo*) com % de concordância e filtro *"Só divergências"*.
- **Consenso da Galera:** barras percentuais de votos (*Vai Ganhar* vs. *Quero*) por indicado em cada categoria.
- **Gráfico de Evolução:** linha do tempo interativa em SVG mostrando a evolução de pontos e posições a cada categoria apurada.
- **Simulador "E se...?":** simulação interativa dos vencedores das categorias restantes para projetar quem vence o bolão.

### Bingo 5×5, Previsões & Meu TGA Pessoal (`/bingo`)
> **Placar 100% independente:** os pontos desta seção somam exclusivamente no **Placar Bingo & Previsões** e **nunca** alteram o ranking oficial das premiações ou o Hall da Fama.

- **Bingo 5×5 Personalizado:** monte sua cartela com sugestões de clichês do TGA, opção de *Espaço Livre* central, embaralhamento e marcação ao vivo durante a cerimônia (`+2 pts` por casa, `+10 pts` por linha/coluna/diagonal e `+25 pts` por Cartela Cheia).
- **Lista de Previsões (máx. 20):** previsões livres para o show com marcação ao vivo (`+5 pts` por acerto + bônus cumulativos aos 5, 10, 15 e 20 acertos).
- **Meu TGA Pessoal (Pré-revelação):** antes da revelação oficial dos indicados (`nominees_reveal_at`), cada participante monta seus indicados (5 por categoria, 6 em *Game of the Year*) e marca quem acha que ganha, com autocomplete inteligente, auto-save e contagem regressiva.
- **Apuração Automática & Ajuste de Apelidos:** após a revelação oficial, o sistema faz *auto-match* normalizado com os indicados reais e permite vincular apelidos manualmente (ex.: `GTA 6` → `Grand Theft Auto VI`). Pontua `+2 pts` por indicado certo, `+5 pts` por vencedor cravado (`+10 pts` em GOTY) e `+5 pts` por gabarito na categoria.
- **Visualização Social & Compartilhamento:** clique em qualquer participante no placar para inspecionar sua cartela 5×5, suas previsões e a aba **Meu TGA** (com filtros e badges de acerto), além de botões para copiar o resumo ou o **Meu TGA** formatado para WhatsApp/Discord.

### Anúncios, Hall da Fama, Arquivo Histórico & Minigame
- **Anúncios & World Premieres (`/anuncios`):** catálogo de revelações, trailers e DLCs de todas as edições disponíveis (bolão ativo + arquivo 2014–2025) com destaques, busca e filtro por janela de lançamento.
- **Hall da Fama (`/historico`):** histórico multi-edição exclusivo das edições do bolão do grupo, com quadro de campeões por ano e ranking geral acumulado.
- **Arquivo TGA 2014–2025 (`/arquivo`):** base histórica completa carregada automaticamente via presets (`is_archive`, isolada do bolão), com linha do tempo visual de GOTYs, navegador de categorias/vencedores por ano, **Modo Sem Spoiler** e busca global transversal por jogo ou estúdio.
- **Minigame "Adivinhe os Vencedores" (`/quiz`):** quiz interativo com validação anti-spoiler no backend em 3 modos (*Edição específica*, *Mix Aleatório 10/20* e *Maratona GOTY 2014–2025*), contador de streak, resumo compartilhável para WhatsApp/Discord e placar próprio totalmente isolado.

### Contas & Painel Admin (`/entrar`, `/admin`)
- **Autenticação de Usuários:** cadastro/login com JWT (`httpOnly`), vinculação automática de palpites legados pelo apelido e modal para alterar apelido ou senha.
- **Gestão de Edições & Categorias:** criação de edições (incluindo prazo `nominees_reveal_at` para o Meu TGA e flag de arquivo `is_archive`), clonagem do ano anterior, re-seed manual de presets históricos, pesos customizados por categoria e reordenação via *Drag & Drop*.
- **Indicados, Anúncios & Busca Automática de Capas:** gestão completa de indicados e anúncios, upload local de imagens (com limpeza automática de arquivos órfãos), links externos e busca automática de capas via Steam, Wikipedia e iTunes.
- **Importação, Exportação & Backup:** importação em lote via JSON, script CLI paralelo (`npm run fetch:nominees`), exportação JSON completa da edição e download de backup consistente do `database.sqlite`.
- **Gestão de Participantes:** remoção de palpites por edição e reset de senha de usuários pelo Admin.
- **Performance & Segurança:** code splitting (`React.lazy`), skeleton loading, compressão gzip/brotli, cache HTTP para `/uploads` e `/assets`, headers de segurança e rate limiting nas rotas de autenticação.

---

## Rotas Principais

| Rota | Descrição |
|---|---|
| `/` | Votação oficial da edição ativa (*Vai Ganhar*, *Quero* e *Extras*) |
| `/ranking` | Placar ao vivo (SSE), destaques, consenso, evolução, comparador e simulador |
| `/bingo` | Bingo 5×5, Lista de Previsões, Meu TGA Pessoal e Placar independente |
| `/anuncios` | Catálogo de anúncios e *World Premieres* por edição (2014–atual) |
| `/historico` | Hall da Fama do grupo (campeões por ano e ranking acumulado) |
| `/arquivo` | Arquivo histórico do TGA (2014–2025), busca global e modo sem spoiler |
| `/quiz` | Minigame *Adivinhe os Vencedores* anti-spoiler com placar próprio |
| `/entrar` | Login e criação de conta de participantes |
| `/admin` | Painel administrativo (edições, categorias, indicados, anúncios, extras e backup) |

---

## Stack
- **Frontend:** React 18 + Vite + React Router + Tailwind CSS + Lucide Icons
- **Backend:** Node.js + Express + SQLite (`better-sqlite3`) + SSE
- **Deploy:** Container único via Docker / Dokploy (porta `3000`, multi-stage build enxuto)

## Comandos

```bash
cp .env.example .env
npm install
npm run dev              # Frontend (5173) + API (3000)
npm test                 # Suite de testes (API E2E, Scoring, Presets e Meu TGA)
npm run build && npm start
npm run fetch:nominees -- --input scripts/inputs/modelo-anual.txt --year 2026
```

## Deploy (Docker / Dokploy)
Variáveis: `PORT=3000`, `DB_PATH=/app/data/database.sqlite`, `UPLOAD_DIR=/app/data/uploads`, `ADMIN_USER`, `ADMIN_PASSWORD`, `JWT_SECRET`. Mapeie o volume `/app/data` para persistir o banco SQLite e uploads.

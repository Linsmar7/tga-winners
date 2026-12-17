# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** A private group of friends (e.g., a WhatsApp or Discord friend group) filling out their annual *The Game Awards* predictions before the deadline, building their 5×5 Bingo card, ceremony predictions, and pre-reveal *Meu TGA Pessoal*, and watching the ceremony live together while checking scores, comparing picks, playing the historical quiz, and bantering.
- **Secondary role (Admin):** The group organizer who sets up each year's edition (including `nominees_reveal_at`), categories, nominees, cover art, ceremony announcements, side bets, and marks winners live during the broadcast via `/admin`.

## Product Purpose

TGA Winners is a full-stack web app (installable PWA) for running annual *The Game Awards* prediction pools (*bolões*) among friends. It handles the full cycle — pre-reveal *Meu TGA Pessoal* predictions, submitting official picks before lock, playing live 5×5 Bingo and ceremony predictions during the broadcast, tracking real-time results, comparing picks, exploring historical TGA editions (2014–2025), and archiving champions across editions. Success means an energetic, low-friction watch-party experience that keeps the friend group engaged before, during, and between shows.

## Positioning

Unlike a shared spreadsheet, Google Form, or generic poll, TGA Winners is built specifically for the live watch-party energy of a friend group: real-time SSE apuração, dual voting (*Vai Ganhar* main pick + *Quero que Ganhe* underdog bonus), ceremony side bets, an independent *Bingo 5×5 + Previsões + Meu TGA Pessoal* hub, playful group awards (*Mais Iludido*, *Oráculo / Mãe Dináh*, *Único Visionário*, *Sonhador*, *Pragmático*, *Gêmeos de Palpite*, *Rivais*), head-to-head comparison, an interactive *"E se...?"* simulator, and a spoiler-free historical TGA archive & quiz.

## Operating Context

- **Pre-show voting (`/`):** Friends vote across categories in List or Focus mode (keyboard arrows and mobile swipe), with quick actions (double-click, *"Igual ao Vai Ganhar"*, *Modo Caos*, instant search and status filters), auto-save with debounce (`1.5s`), local draft recovery, and automatic lock at the deadline.
- **Sharing & banter:** Friends export PNG pick/result cards and copy formatted text summaries (official picks, Bingo/Predictions, Meu TGA Pessoal, and Quiz results) to post in WhatsApp or Discord.
- **Live broadcast (`/ranking`):** As the admin marks winners and side-bet outcomes, connected clients update live via SSE with score changes, real tie positions (`#1`, `#1`, `#3`), GOTY crown badge, consensus bars, score evolution timeline, head-to-head diff view, and *"E se...?"* projections.
- **Bingo, Predictions & Meu TGA Pessoal (`/bingo`):** Independent watch-party game hub with a completely separate leaderboard (`Bingo 5×5` + up to 20 ceremony predictions + pre-reveal `Meu TGA Pessoal` with `nominees_reveal_at` deadline, auto-match + manual alias matching, social participant modal, and WhatsApp/Discord copy). Never mixes points into the official awards ranking.
- **Ceremony reveals (`/anuncios`):** Catalog of World Premieres, new trailers, and DLC/updates revealed during each TGA edition (active pool + 2014–2025 archive) with spotlight highlights, search, and dynamic release-window filtering.
- **Multi-year memory (`/historico`):** Hall of Fame tracking yearly champions and cumulative all-time rankings exclusively across friend-group pool editions (isolated from archived editions).
- **Historical Archive & Quiz (`/arquivo`, `/quiz`):** Auto-seeded 2014–2025 TGA archive with GOTY timeline, per-year winners/nominees explorer, cross-year game/studio search, *Modo Sem Spoiler*, and a server-validated anti-spoiler *"Adivinhe os Vencedores"* quiz (3 modes + isolated leaderboard).
- **Administration (`/admin`):** Edition cloning, `nominees_reveal_at` and archive management, manual archive preset seeding, custom category weights, drag-and-drop category ordering, nominee/announcement image upload or Steam/Wikipedia/iTunes cover lookup, JSON import/export, voter management, and SQLite backup.

## Capabilities and Constraints

- **Routes:** `/` (voting), `/ranking` (live leaderboard and stats), `/bingo` (5×5 Bingo, Predictions, Meu TGA Pessoal, and independent leaderboard), `/anuncios` (ceremony reveals catalog), `/historico` (Hall of Fame), `/arquivo` (2014–2025 TGA historical archive), `/quiz` (anti-spoiler winners quiz), `/entrar` (JWT `httpOnly` participant auth with legacy nickname linking), `/admin/login` and `/admin` (admin panel).
- **Language & terminology:** Strictly Brazilian Portuguese (`pt-BR`), preserving established pool terms (*bolão*, *Vai Ganhar*, *Quero que Ganhe*, *Barbada do Ano*, *Zebra do Ano*, *Modo Caos*, *Hall da Fama*, *Meu TGA Pessoal*).
- **Runtime & deployment:** React + Vite SPA served alongside an Express + SQLite (`better-sqlite3`) API and SSE stream in a single Docker/Dokploy container with persistent `/app/data` storage.
- **Data integrity:** Real-time lock enforcement on voting and `nominees_reveal_at` deadlines, strict scoring isolation between official awards, Bingo/Predictions/Meu TGA, and Quiz leaderboards, and real tie-aware scoring rules must remain accurate.

## Brand Commitments

- **Name:** TGA Winners (*Bolão The Game Awards*).
- **Voice & tone:** 100% Brazilian Portuguese (`pt-BR`) with a lighthearted, playful friend-group banter tone — informal and fun, never stiff or corporate.
- **Existing assets:** `public/favicon.svg`, `public/og-cover.svg`, `public/manifest.webmanifest`.

## Evidence on Hand

- **Codebase & documentation:** `README.md`, `DESIGN.md`, `src/`, and `server/` implementing the full voting, live ranking, Bingo/Predictions/Meu TGA, historical archive, quiz, history, and admin flows.
- **Nominee & archive data:** `tga-2026-import.json`, `tga-2026-nominees.md`, and historical presets in `server/presets/` (2014–2025 editions and announcements), plus local uploads and external cover lookups (Steam, Wikipedia, iTunes).
- **Absences not to fabricate:** Do not invent user testimonials, fake historical winners, or fabricated community statistics.

## Product Principles

- **Live watch-party energy first:** Real-time updates, playful awards, Bingo/Predictions, and rivalries should heighten the fun while friends watch the show together.
- **Frictionless, forgiving voting:** Fast selection, auto-save, autocomplete, filters, and Focus mode ensure every friend completes their ballot and *Meu TGA* before the deadline.
- **Transparent social banter:** Open picks, consensus percentages, head-to-head diffs, inspectable participant *Meu TGA* modals, and *"E se...?"* simulations exist to spark group discussion in WhatsApp/Discord.
- **Authentic friend-group voice:** Keep all copy in natural Brazilian Portuguese (`pt-BR`) with lighthearted humor rather than generic or overly formal language.

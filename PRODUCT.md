# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** A private group of friends (e.g., a WhatsApp or Discord friend group) filling out their annual *The Game Awards* predictions before the deadline and watching the ceremony live together while checking scores, comparing picks, and bantering.
- **Secondary role (Admin):** The group organizer who sets up each year's edition, categories, nominees, cover art, side bets, and marks winners live during the broadcast via `/admin`.

## Product Purpose

TGA Winners is a full-stack web app (installable PWA) for running annual *The Game Awards* prediction pools (*bolões*) among friends. It handles the full cycle — submitting picks before lock, tracking live results during the broadcast, comparing predictions, and archiving champions across editions. Success means an energetic, low-friction watch-party experience that keeps the friend group engaged throughout the show.

## Positioning

Unlike a shared spreadsheet, Google Form, or generic poll, TGA Winners is built specifically for the live watch-party energy of a friend group: real-time SSE apuração, dual voting (*Vai Ganhar* main pick + *Quero que Ganhe* underdog bonus), ceremony side bets/bingo, playful group awards (*Mais Iludido*, *Oráculo / Mãe Dináh*, *Único Visionário*, *Sonhador*, *Pragmático*, *Gêmeos de Palpite*, *Rivais*), head-to-head comparison, and an interactive *"E se...?"* simulator.

## Operating Context

- **Pre-show voting (`/`):** Friends vote across categories in List or Focus mode (keyboard arrows and mobile swipe), with quick actions (double-click, *"Igual ao Vai Ganhar"*, *Modo Caos*, instant search and status filters), auto-save with debounce (`1.5s`), local draft recovery, and automatic lock at the deadline.
- **Sharing & banter:** Friends export PNG pick/result cards and copy formatted text summaries to post in WhatsApp or Discord.
- **Live broadcast (`/ranking`):** As the admin marks winners and side-bet outcomes, connected clients update live via SSE with score changes, real tie positions (`#1`, `#1`, `#3`), GOTY crown badge, consensus bars, score evolution timeline, head-to-head diff view, and *"E se...?"* projections.
- **Ceremony reveals (`/anuncios`):** Catalog of World Premieres, new trailers, and DLC/updates revealed during each TGA edition with spotlight highlights, search, and dynamic release-window filtering.
- **Multi-year memory (`/historico`):** Hall of Fame tracking yearly champions and cumulative all-time rankings.
- **Administration (`/admin`):** Edition cloning, custom category weights, drag-and-drop category ordering, nominee image upload or Steam/Wikipedia/iTunes cover lookup, JSON import/export, voter management, and SQLite backup.

## Capabilities and Constraints

- **Routes:** `/` (voting), `/ranking` (live leaderboard and stats), `/anuncios` (ceremony reveals catalog), `/historico` (Hall of Fame), `/entrar` (JWT `httpOnly` participant auth with legacy nickname linking), `/admin/login` and `/admin` (admin panel).
- **Language & terminology:** Strictly Brazilian Portuguese (`pt-BR`), preserving established pool terms (*bolão*, *Vai Ganhar*, *Quero que Ganhe*, *Barbada do Ano*, *Zebra do Ano*, *Modo Caos*, *Hall da Fama*).
- **Runtime & deployment:** React + Vite SPA served alongside an Express + SQLite (`better-sqlite3`) API and SSE stream in a single Docker/Dokploy container with persistent `/app/data` storage.
- **Data integrity:** Real-time lock enforcement on voting deadlines and real tie-aware scoring rules must remain accurate.

## Brand Commitments

- **Name:** TGA Winners (*Bolão The Game Awards*).
- **Voice & tone:** 100% Brazilian Portuguese (`pt-BR`) with a lighthearted, playful friend-group banter tone — informal and fun, never stiff or corporate.
- **Existing assets:** `public/favicon.svg`, `public/og-cover.svg`, `public/manifest.webmanifest`.

## Evidence on Hand

- **Codebase & documentation:** `README.md`, `src/`, and `server/` implementing the full voting, live ranking, history, and admin flows.
- **Nominee data:** `tga-2026-import.json` and `tga-2026-nominees.md`, plus local uploads and external cover lookups (Steam, Wikipedia, iTunes).
- **Absences not to fabricate:** Do not invent user testimonials, fake historical winners, or fabricated community statistics.

## Product Principles

- **Live watch-party energy first:** Real-time updates, playful awards, and rivalries should heighten the fun while friends watch the show together.
- **Frictionless, forgiving voting:** Fast selection, auto-save, filters, and Focus mode ensure every friend completes their ballot before the deadline.
- **Transparent social banter:** Open picks, consensus percentages, head-to-head diffs, and *"E se...?"* simulations exist to spark group discussion in WhatsApp/Discord.
- **Authentic friend-group voice:** Keep all copy in natural Brazilian Portuguese (`pt-BR`) with lighthearted humor rather than generic or overly formal language.

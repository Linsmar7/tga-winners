---
name: TGA Winners
description: Live broadcast scorebug design system for annual The Game Awards friend-group prediction pools.
colors:
  championship-gold: "#F2B93B"
  championship-gold-light: "#F5C44F"
  championship-gold-deep: "#D69A1E"
  underdog-crimson: "#F43F5E"
  underdog-crimson-light: "#FB7185"
  underdog-crimson-deep: "#E11D48"
  broadcast-emerald: "#10B981"
  broadcast-emerald-light: "#34D399"
  telemetry-blue: "#60A5FA"
  obsidian-ground: "#070B14"
  stage-surface: "#0D1424"
  panel-surface: "#131D33"
  elevated-surface: "#1B2845"
  hairline-border: "#22314F"
  hairline-strong: "#334873"
  control-border: "#506896"
  medal-silver: "#CBD5E6"
  medal-bronze: "#D48A52"
  ink-primary: "#F1F5F9"
  ink-muted: "#9AA8C2"
  ink-dim: "#8A9CB8"
typography:
  display:
    fontFamily: "Barlow Condensed, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.025em"
  headline:
    fontFamily: "Barlow Condensed, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.025em"
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
  telemetry:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-will-win:
    backgroundColor: "{colors.championship-gold}"
    textColor: "{colors.obsidian-ground}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-will-win-hover:
    backgroundColor: "{colors.championship-gold-light}"
  button-want-win:
    backgroundColor: "{colors.underdog-crimson-deep}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  surface-stage:
    backgroundColor: "{colors.stage-surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  input-control:
    backgroundColor: "{colors.obsidian-ground}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
---

# Design System: TGA Winners

## Overview
**Creative North Star: "Transmissão ao Vivo" (Live Broadcast Scorebug)**

TGA Winners is built for Thursday night watch parties: a dim living room or second monitor beside The Game Awards broadcast, Discord voice call active, and friends flipping rapidly between ballots, live SSE standings, and head-to-head rivalries. Every page adopts the visual discipline of live sports and esports broadcast graphics—deep obsidian-navy grounds, crisp structural hairlines, tabular scoreboard typography, and strict color semantics that let players read state in a fraction of a second.

We explicitly refuse the flat gray-and-amber SaaS template (`zinc-950` generic cards), glowing cyberpunk gaming chrome, decorative emoji icons, and bloated equal-sized dashboard card grids.

**Key Characteristics:**
- Deep obsidian-navy canvas (`#070B14`) with layered midnight-steel stages (`#0D1424`) and crisp 1px keylines (`#22314F`).
- Signature 2px broadcast top signal bar transitioning from Championship Gold (`#D69A1E` → `#F5C44F`) to Broadcast Emerald (`#34D399`).
- Strict semantic color separation: Gold exclusively marks *Vai Ganhar*, #1 champions, winners, and primary actions; Crimson marks *Quero que Ganhe* (underdog picks) and destructive/error states; Emerald marks live SSE status, completion, and hits.
- Condensed uppercase display typography paired with geometric UI sans and monospace tabular telemetry.

## Colors
Color performs operational work across every route—never scattering decorative accents over neutral gray.

### Primary
- **Championship Gold** (`#F2B93B`, light `#F5C44F`, deep `#D69A1E`): Primary CTA fills (paired with `#070B14` ink for >10:1 contrast), active *Vai Ganhar* selections, official winner stamps, #1 podium crowns, and edition year accents.

### Secondary
- **Underdog Crimson** (`#F43F5E`, light `#FB7185`, deep `#E11D48`): Active *Quero que Ganhe* (zebra/underdog) selections (`#E11D48` fill with `#FFFFFF` ink for >=4.7:1 WCAG AA contrast), consensus heart bars, negative rank deltas, and destructive/error states.

### Tertiary
- **Broadcast Emerald** (`#10B981`, light `#34D399`): Live SSE connection pulse, completed category pills, hit confirmations, positive rank/point deltas, and finished-edition indicators.
- **Telemetry Blue** (`#60A5FA`): Secondary relative score bars, participant counters, and chart data series.

### Neutral
- **Obsidian Ground** (`#070B14`): Main page canvas, form input wells, recessed metric chips, and chart plots.
- **Stage Surface** (`#0D1424`): Primary cards, category ballot modules, broadcast headers, and modal shells.
- **Panel Surface** (`#131D33`): Section header strips, integrated tab bars, and active selected nominee containers.
- **Elevated Surface** (`#1B2845`): Active filter pills, segmented tab toggles, and hover affordances.
- **Hairline Border** (`#22314F`, strong `#334873`, interactive controls `#506896` for >=3:1 WCAG 1.4.11 non-text contrast): 1px structural framing across stages, tables, and form inputs.
- **Podium Medals** (`medal-silver` `#CBD5E6`, `medal-bronze` `#D48A52` / `#8C522B`): Navy-calibrated metallic tokens reserved exclusively for #2 and #3 Olympic podium and position badges.
- **Ink Scale** (`#F1F5F9` primary, `#9AA8C2` muted, `#8A9CB8` dim): Navy-tinted light neutrals calibrated for >=4.5:1 legibility across obsidian, stage, panel, and elevated surfaces.

### Named Rules
**The Split-Vote Color Rule.** Gold always means *Vai Ganhar* (head/prediction) and Crimson always means *Quero* (heart/underdog). Never swap or blend those hues on voting, consensus, comparison, or share-card surfaces.

**The Zero-Gray Rule.** Never introduce neutral Tailwind `zinc-*` or `gray-*` backgrounds or borders; every neutral surface and hairline carries the obsidian-navy hue family.

## Typography
**Display / Body / Label-Mono Fonts:** `Barlow Condensed` (weights 600, 700, 800) for broadcast headlines and large scoreboard numbers; `Manrope` (weights 400–800) for high-legibility UI copy, nominee titles, and controls; `JetBrains Mono` (weights 500–700) strictly for timers, percentages, category indices, weights, and score deltas.

### Hierarchy
- **Display** (`Barlow Condensed`, 800, 30px–48px, line-height 1.0, tracking +0.025em, uppercase): Page edition headers (`TGA 2026`, `RANKING 2026`, `HALL DA FAMA`, `PAINEL ADMIN`) and podium/scoreboard numerals.
- **Headline** (`Barlow Condensed`, 700, 18px–22px, line-height 1.15, tracking +0.025em, uppercase): Category headers, section titles, modal titles, and simulator headers.
- **Body** (`Manrope`, 500–700, 13px–14px, line-height 1.5): Nominee names, descriptions, tab labels, form inputs, and explanatory copy.
- **Telemetry** (`JetBrains Mono`, 600–700, 10px–12px, `font-variant-numeric: tabular-nums`): Countdowns, progress counts (`14/29`), category index badges (`01`), point weights (`+5 pts`), percentages, and dates.

## Layout
All primary routes (`/`, `/ranking`, `/historico`, `/entrar`, `/admin`) share a unified centered container (`max-w-5xl`, 1024px) with `16px` horizontal padding (`px-4`) and `24px` top spacing (`pt-6`), eliminating width jumps between navigation and page content.

- **Balanced Watch-Party Density:** Category ballots render in a 2-column nominee grid on `sm:` (`>=640px`) and single column on mobile, pairing landscape-friendly cover frames (`92px × 62px` to `98px × 66px`) with dual full-width vote buttons.
- **Integrated Stage Headers:** Each page opens with a single unified `surface-stage` broadcast header combining title, status badges, telemetry/progress bar, actions, and view tabs inside one cohesive block rather than scattered floating headers.
- **Olympic Podium Grid (`/ranking`):** On `>=640px`, top-three standings reorder visually into `#2` left, `#1` elevated center, and `#3` right (`sm:order-1`, `sm:order-2`, `sm:order-3`), returning to linear `#1, #2, #3` on mobile.
- **Breakpoints:** Standard responsive steps at `640px` (`sm`), `768px` (`md`), and `1024px` (`lg`).

## Elevation & Depth
Depth relies on crisp surface-step layering (`#070B14` → `#0D1424` → `#131D33`) paired with 1px hairline borders (`#22314F`), subtle top inner edge specular light, and dark ambient shadows—never bright neon glows.

- **Shadow Vocabulary:**
  - `stage` (`0 12px 32px -12px rgba(2, 6, 18, 0.72), 0 1px 0 0 rgba(255, 255, 255, 0.03) inset`): Applied to main cards, broadcast headers, and podium slots.
  - `float` (`0 20px 44px -16px rgba(2, 6, 18, 0.85)`): Applied to floating dialogs, sticky bottom voting dock, and live SSE notification banners.
- **Stage Atmosphere:** A single subtle fixed radial wash at the top of `<body>` anchors the viewport without muddying card interiors.

**The Crisp Layering Rule.** Never nest rounded cards inside rounded cards; separate internal rows with `1px` `#22314F` dividers or step down to a flat recessed slot (`#0A101E`).

## Shapes
- **Architectural Radii:** Tight, technical corners throughout—`6px` (`rounded-md`) for badges, index numbers, and active segmented pills; `8px` (`rounded-lg`) for buttons, inputs, and nominee slots; `12px` (`rounded-xl`) for primary stages, modals, and header bands.
- **Borders:** Full 1px perimeter borders only. One-sided colored accent bars on rounded boxes are prohibited.

## Components
- **Broadcast Navbar (`Navbar.jsx`):** Sticky stage bar capped by the 2px gold-to-emerald signal strip; houses the trophy lockup, monospace year switcher, navigation tabs, account chip, and admin button.
- **Category Ballot Card (`CategoryCard.jsx`):** Recessed header strip with padded monospace index (`01`), condensed uppercase category title, optional weight chip, quick-copy `"Igual ao Vai Ganhar"` trigger, and completion badge above a 2-column grid of cover-framed nominee slots with dual `Vai Ganhar` (gold) and `Quero` (crimson) toggle buttons.
- **Voting Bottom Dock (`VotingBottomBar.jsx`):** Fixed bottom control strip with a full-width top completion bar, tabular counter, auto-save toggle, and primary Championship Gold `Salvar Palpites` button.
- **Olympic Podium & Standings (`RankingPodium.jsx`, `RankingLeaderboard.jsx`):** Asymmetric top-3 podium followed by a hairline-divided standings list with `PositionBadge`, `BadgeIcon` (`lucide-react` achievement icons), relative progress bars, and tabular `Barlow Condensed` point badges.
- **Highlights Band (`RankingHighlights.jsx`):** Single unified surface presenting *Barbada do Ano*, *Zebra do Ano*, *Queridinho da Galera*, and *Mais Iludido* in divided rows, with playful group awards in a recessed bottom grid.
- **Broadcast Modals (`Modal.jsx`):** Focused `stage` dialog with `panel` header strip, Esc/backdrop dismissal, and `panel` footer action bar (`VoterDetailModal`, `HeadToHeadModal`, `ShareCardModal`, `AccountModal`, `ImportJsonModal`).
- **Share Card Renderer (`shareCardRenderer.js`):** 1080×1350 PNG export matching the exact obsidian-navy canvas, top broadcast signal bar, condensed display scores, and gold/crimson pick callouts.

## Do's and Don'ts
### Do:
- **Do** use `Barlow Condensed` uppercase for edition titles, category headers, and large scoreboard points, paired with `tabular-nums` (`tabular-score`) on every numerical metric.
- **Do** reserve `#F2B93B` (Championship Gold) for *Vai Ganhar*, winners, and primary actions, `#F43F5E` (Underdog Crimson) for *Quero* and errors, and `#10B981` (Broadcast Emerald) for live SSE status and hits.
- **Do** use `lucide-react` icons in consistent stroke weight (via `BadgeIcon` or direct imports) for all badges, notifications, and playful awards.
- **Do** keep all primary page containers aligned at `max-w-5xl` and theme focus rings with the obsidian-offset gold halo.

### Don't:
- **Don't** place kickers or eyebrow labels above headings.
- **Don't** use Unicode emoji as UI icons in cards, headers, or live banners (reserve emoji strictly for copied WhatsApp/Discord plain-text summaries).
- **Don't** apply gradient text, neon box glows, one-sided colored border strips on rounded containers, or generic flat `zinc-*` surfaces.
- **Don't** break the `1px` `#22314F` surface hierarchy with nested rounded card-inside-card stacks.

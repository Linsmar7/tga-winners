---
name: TGA Winners
description: Swiss Dark Masthead design system for annual The Game Awards friend-group prediction pools.
colors:
  tga-orange: "#E86A28"
  tga-orange-light: "#FF8447"
  tga-orange-text: "#FF9B68"
  tga-orange-deep: "#C95419"
  quero-rose: "#D14563"
  quero-rose-light: "#F48CA3"
  quero-rose-deep: "#C23655"
  hit-emerald: "#22C55E"
  hit-emerald-light: "#6EE7A0"
  telemetry-blue: "#60A5FA"
  slate-ground: "#0A0E14"
  stage-surface: "#111722"
  panel-surface: "#182130"
  elevated-surface: "#202C40"
  hairline-border: "#222E42"
  hairline-strong: "#364866"
  control-border: "#4B6287"
  ink-primary: "#F4F4F6"
  ink-muted: "#A1ACBE"
  ink-dim: "#75849C"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  telemetry:
    fontFamily: "Chivo Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  sm: "2px"
  md: "3px"
  lg: "4px"
---

# Design System: TGA Winners (Swiss Dark — Ardósia Fria & Laranja TGA)

## Overview
TGA Winners combines crisp **Swiss editorial precision** (flat dark surfaces, `3px`/`4px` corners, zero gradients, `Archivo` + `Chivo Mono`) with explicit **wayfinding** so friends immediately distinguish single-year watch-party routes (*Bolão 2026*) from multi-year catalogs (*Anúncios 2014–2026*, *Arquivo 2014–2025*).

## Palette
- **Base (Ardósia Fria):** `#0A0E14` ground, `#111722` stage cards, `#182130` panel headers, `#222E42` 1px borders, `#F4F4F6` primary ink.
- **Primary (Laranja TGA — bold presence):** `#E86A28` (text `#FF9B68`, light `#FF8447`) for the 2px top keyline, hero top accent borders, active tabs, primary CTAs, and **Vencedor** picks.
- **Secondary (Rose):** `#D14563` (`#C23655` fill with `#FFFFFF` text) for **Quero** (underdog) picks and miss highlights.
- **Semantic Hits:** `#22C55E` (`#6EE7A0` text) strictly for **Acertou** states, live SSE indicators, and 100% completion.

## Wayfinding & Navigation
- **2-Row Swiss Masthead (`Navbar.jsx`):** Top row holds brand lockup, year selector, **"Onde encontro?"** quick directory (`FeatureFinderModal.jsx`), and user account chip (no public admin button; `/admin` is accessed directly via URL). Second row renders 2-line scope-labeled tabs (`Palpites · Bolão 2026`, `Ranking · Ao vivo · E se?`, `Bingo · 5×5 · Meu TGA`, `Anúncios · 2014–2026`, `Arquivo TGA · 2014–2025`, `Hall da Fama · Grupo`, `Minigame · Quiz`).
- **Multi-Year Index (`YearIndexSidebar.jsx`):** Sticky left vertical year column on desktop (and horizontal year ribbon on mobile) in `/anuncios` and `/arquivo`, displaying all available years with announcement counts or GOTY winners.
- **Watch-Party Flow Stepper (`Home.jsx`):** Compact 3-step journey bar (`1. Palpites → 2. Bingo & Meu TGA → 3. Ranking ao Vivo`) plus direct jump to multi-year Anúncios.

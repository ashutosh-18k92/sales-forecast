---
description: Repository guidelines, architecture invariants, and dev workflow for Sales Forecast.
---

# AGENTS.md — Sales Forecast

Project-specific rules and conventions for the **Sales Forecast** repository.

## Overview

**Sales Forecast** is a 100% client-side interactive restaurant sales simulator built with **Next.js 15 (App Router, static export)**, **React 19**, **TypeScript**, and **HTML5 Canvas 2D**.

- **Zero backend / zero database**: All simulation state, preferences, and saved scenarios live in the browser (`localStorage`).
- **Live deployment**: Hosted on Vercel (auto-deploys from `main`) with `@vercel/analytics/next`.

## Commands & Runtime

- Requires **Node.js 20+** (tested with Node 24).
- `npm run dev` — Run local Next.js dev server (`http://localhost:3000`).
- `npm run typecheck` — Run `tsc --noEmit`. **Prefer this for verification while a dev server may be running**, since running `npm run build` overwrites `.next/` and breaks Webpack HMR for an active `next dev` process.
- `npm run build` — Build the static export into `out/` (`output: "export"` in `next.config.mjs`).

## Key File Map

- `app/layout.tsx` — Root layout, `<link>` Google Fonts (`Outfit`, `JetBrains Mono`), and `<Analytics />`.
- `app/globals.css` — Monument Valley design tokens, layout grid, parameter studio, and tooltip styles.
- `components/SalesForecastApp.tsx` — Prop-free layout shell that hydrates `useSimulationStore` once on mount and mounts the 5 feature views + `SettingsDrawer` directly.
- `components/settings/` — Slide-over Master Parameter Configuration drawer (`SettingsDrawer.tsx`) and draft/validation interface hook (`useSettingsModel.ts`).
- `components/studio/` — Parameter metadata (`paramInfo.ts`), interface layer (`useStudioModel.ts`), four tab views (`ScheduleTabView.tsx`, `TablesTabView.tsx`, `CostsTabView.tsx`, `ScenariosTabView.tsx`), and memoized shell (`StudioView.tsx`).
- `components/ParamInfoTooltip.tsx` — Portal-rendered hover/focus info tooltips (`document.body`) so tooltips are never clipped by `.studio-card`.
- `components/stage/` — Stage interface layer (`useStageModel.ts`), transient 60 FPS canvas adapter (`IsometricStageCanvas.tsx`), playback bar (`StagePlaybackBar.tsx`), and memoized view (`StageView.tsx`).
- `components/topbar/` — TopBar interface layer (`useTopBarModel.ts`), emblem (`BrandMark.tsx`), and memoized view (`TopBarView.tsx`).
- `components/kpi/` — KPI interface layer (`useKpiModel.ts`) and memoized view (`KpiView.tsx`).
- `components/analytics/` — Analytics interface layer (`useAnalyticsModel.ts`), canvas adapters (`OccupancyChartCanvas.tsx`, `DailySalesChartCanvas.tsx`), and memoized view (`AnalyticsView.tsx`).
- `components/ui/` — Domain-agnostic reusable UI primitives (`PillBadge`, `ChartCard`, `CanvasBox`, `CollapsibleCard`, `DataTable`, `MetricCard`, `ChipGroup`, `PopoverSelect`, `ActionButton`, `StatusPills`, `LegendList`, `LiveTicker`, `HoverTooltipCard`, `TabBar`, `ValueStepper`, `RangeControl`, `DualRangeControl`, `SegmentedControl`, `ToggleSwitch`, `SummaryBox`) and `stepMath.ts`.
- `store/simulationStore.ts` — Unified root Zustand store owning simulation state, centralized `masterConfig` (`lib/paramConfig.ts`), live OpEx recomputation, 60 FPS `tickFrame`, backward-compatible `localStorage` persistence, and feature UI state (with static-export-safe `persist` for `ledgerExpanded`).
- `lib/paramConfig.ts` — Master parameter configuration registry (`min`, `max`, `stepSizeUnit`, `stepSizeCoarse`, `stepSizeFine`, hard engine rails, and clamping helpers).
- `docs/architecture-plan.md` — Layered UI & Zustand architecture blueprint and phased rollout roadmap.
- `lib/simulation.ts` — Core simulation engines (`capacity_distribution` + `capacity_distribution_tables`), currencies, presets, and `computeFinancialSummary`.
- `lib/isometric-cafe.ts` — High-DPI orthographic 2:1 isometric café Canvas renderer.
- `lib/charts.ts` — High-DPI Occupancy & Daily Sales Canvas charts.
- `sales-forecast/` — Original hand-written Node.js scripts (`index.js`, `dense_frequency.js`, `sparse_frequency.js`).

## Hard Constraints & Invariants

1. **Do not modify `sales-forecast/`**: Leave the original hand-written scripts untouched and preserve exact mathematical parity in Classic Pool mode (`capacity_distribution`).
2. **Client-side only**: Do not add databases, auth walls, or server-side API routes; keep `output: "export"` working cleanly.
3. **Offline-safe builds**: Keep fonts loaded via `<link>` tags in `app/layout.tsx` rather than `next/font/google` so `npm run build` succeeds without external network access.
4. **Non-scrollable parameter tabs**: The `Schedule`, `Capacity`, and `Costs` tabs in `.studio-card` must fit cleanly inside the desktop viewport beside the isometric stage with no internal scrollbars (only the `Saved` tab may scroll).
5. **Logical parameter grouping & tooltips**: Keep related parameter groups in separate tabs, and ensure every parameter control includes a `<ParamInfoTooltip />` describing what it means and what changes when adjusted.
6. **Live OpEx recomputation**: Changing operational cost or margin parameters (`OPEX_ONLY_KEYS` in `store/simulationStore.ts`) must recalculate earnings and break-even live without re-rolling guest arrivals.
7. **Visual aesthetic**: Maintain the calm, classy Monument Valley–inspired palette and understated animations — avoid flashy or cluttered UI effects.

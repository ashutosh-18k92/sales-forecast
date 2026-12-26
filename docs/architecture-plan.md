# Frontend Architecture Plan — Layered UI & Zustand State

This document records the target client-side architecture for **Sales Forecast**, designed to maximize readability, decouple domain data from HTML markup, and eliminate unnecessary 60 FPS React re-renders.

---

## Core Design Principles

1. **Three-Layer Separation**:
   - **Store Layer (`store/`)**: Owns live reactive state and client-side UI persistence via **Zustand** (using modular slices so features merge cleanly over time).
   - **Interface / View-Model Layer (`components/<feature>/use*Model.ts`)**: Subscribes to Zustand, formats domain values into plain typed **data objects**, and exposes action handlers. All simulation formatting (`formatAmount`, `formatClock`, conditional tag classes, labels) stays here.
   - **Presentational UI Primitives (`components/ui/`)**: Pure, reusable HTML components (`ChartCard`, `PillBadge`, `CanvasBox`, `CollapsibleCard`, `DataTable`, etc.) that render structured data objects and have **zero** imports from `@/lib/simulation` or `store/`.

2. **Transient Subscriptions for High-Frequency Animation (60 FPS)**:
   - The simulation clock (`simTime`) advances on `requestAnimationFrame`.
   - Canvas renderers (such as `OccupancyChartCanvas` and, in later phases, `CafeStage`) subscribe **transiently** via `store.subscribe(...)` rather than React selectors, preventing 60 FPS re-renders across tables, charts, and layout shells.

3. **Static-Export Safe Persistence**:
   - Next.js runs with `output: "export"` (100% client-side, zero backend).
   - Any Zustand `persist` store uses `partialize` (storing only serializable preferences/state), `skipHydration: true`, and a single client-side `rehydrate()` call inside `useEffect` on mount to prevent SSR/hydration mismatches.

4. **Visual Parity**:
   - Reusable UI primitives reuse the Monument Valley CSS tokens and classes in `app/globals.css`.

---

## Target Data Flow

```mermaid
flowchart TD
    App["SalesForecastApp (Phase 1: useState; Phase 2+: thin shell)"]
    Bridge["Feature Entry Bridge (e.g. AnalyticsSection.tsx)"]
    Store["store/ (Zustand slices + safe persist)"]
    Hook["Interface Layer (useAnalyticsModel / view-model mappers)"]
    View["Memoized Feature View (AnalyticsView.tsx)"]
    UI["components/ui/ (ChartCard, PillBadge, CanvasBox, CollapsibleCard, DataTable)"]
    Canvas["Canvas Adapters (transient simTime subscription @ 60 FPS)"]

    App --> Bridge
    Bridge -->|"sync state & simTime"| Store
    Store -->|"reactive domain & UI state"| Hook
    Store -.->|"transient subscribe (simTime)"| Canvas
    Hook -->|"typed view-model data objects"| View
    View --> UI
    View --> Canvas
```

---

## Directory Blueprint

```text
store/
├── analyticsStore.ts              # Slice-ready Zustand store for Analytics
├── kpiStore.ts                    # Slice-ready Zustand store for KPI metrics
├── topBarStore.ts                 # Slice-ready Zustand store for TopBar controls
└── stageStore.ts                  # Slice-ready Zustand store for Isometric Stage & playback

components/
├── ui/                            # Generic, domain-agnostic UI primitives
│   ├── PillBadge.tsx              # Header/status pill badge
│   ├── ChartCard.tsx              # Card shell (title, subtitle, PillBadge, body slot)
│   ├── CanvasBox.tsx              # Responsive high-DPI <canvas> container + resize lifecycle
│   ├── CollapsibleCard.tsx        # Accessible button-driven disclosure card (lazy body mount)
│   ├── DataTable.tsx              # Object-driven generic table (columns + formatted cells)
│   ├── MetricCard.tsx             # Object-driven KPI metric card (label, value, badge, subtitle)
│   ├── ChipGroup.tsx              # Object-driven selectable chip bar
│   ├── PopoverSelect.tsx          # Accessible popover dropdown selector
│   ├── ActionButton.tsx           # Object-driven primary/secondary/subtle button
│   ├── StatusPills.tsx            # Status pill strip (day, clock, capacity)
│   ├── LegendList.tsx             # Color-dot legend strip
│   ├── LiveTicker.tsx             # Floating live metric ticker overlay
│   └── HoverTooltipCard.tsx       # Positioned hover tooltip card
├── analytics/                     # Blueprint feature 1 (completed)
│   ├── useAnalyticsModel.ts       # Interface hook + pure buildAnalyticsViewModel() mapper
│   ├── OccupancyChartCanvas.tsx   # OccupancyChart adapter with transient 60 FPS simTime sub
│   ├── DailySalesChartCanvas.tsx  # DailySalesChart adapter
│   └── AnalyticsView.tsx          # React.memo declarative composition of UI primitives
├── kpi/                           # Blueprint feature 2 (completed)
│   ├── useKpiModel.ts             # Interface hook + pure buildKpiCards() mapper
│   └── KpiView.tsx                # React.memo 6-card grid composed from MetricCard
├── topbar/                        # Blueprint feature 3 (completed)
│   ├── useTopBarModel.ts          # Interface hook + pure buildTopBarViewModel() mapper
│   ├── BrandMark.tsx              # Monument emblem + brand title/subtitle
│   └── TopBarView.tsx             # React.memo header composed from UI primitives
├── stage/                         # Blueprint feature 4 (completed)
│   ├── useStageModel.ts           # Interface hooks + pure header/ticker/tooltip/playback mappers
│   ├── IsometricStageCanvas.tsx   # IsometricCafeRenderer adapter with transient 60 FPS simTime sub
│   ├── StagePlaybackBar.tsx       # Quantized scrubber, speed controls & Tour Month button
│   └── StageView.tsx              # React.memo stage composition
├── AnalyticsSection.tsx           # Thin prop-to-store sync bridge (keeps public API stable)
├── KpiGrid.tsx                    # Thin prop-to-store sync bridge (keeps public API stable)
├── TopBar.tsx                     # Thin prop-to-store sync bridge (keeps public API stable)
└── CafeStage.tsx                  # Thin prop-to-store sync bridge (keeps public API stable)
```

---

## Phased Rollout Roadmap

### Phase 1 — `AnalyticsSection`, `KpiGrid`, `TopBar` & `CafeStage` Blueprints *(Completed)*
- Installed `zustand`.
- Created slice-ready stores: `store/analyticsStore.ts` (`createAnalyticsSlice` + persisted `ledgerExpanded`), `store/kpiStore.ts` (`createKpiSlice`), `store/topBarStore.ts` (`createTopBarSlice`), and `store/stageStore.ts` (`createStageSlice` + transient 60 FPS `simTime` + live `hoverHit`).
- Extracted reusable UI primitives in `components/ui/`: `PillBadge`, `ChartCard`, `CanvasBox`, `CollapsibleCard`, `DataTable`, `MetricCard`, `ChipGroup`, `PopoverSelect`, `ActionButton`, `StatusPills`, `LegendList`, `LiveTicker`, `HoverTooltipCard`.
- Implemented interface layers, transient 60 FPS canvas adapters, and memoized views behind thin prop-sync bridges so `SalesForecastApp.tsx` requires zero changes yet while isolating 60 FPS frames strictly to Canvas 2D and quantized overlays.

### Phase 2 — `ParameterStudio` & Unified Root Simulation Store *(Next)*
- Apply the same **Store → Interface Hook → `components/ui/`** pattern to `ParameterStudio` (using reusable `RangeControl`, `DualRangeControl`, `SegmentedControl`, and `ToggleSwitch` primitives).
- Promote `params`, `currency`, `simResult`, `selectedDayIdx`, `simTime`, playback controls, and `savedScenarios` from `SalesForecastApp.tsx` into a unified root Zustand store composed from all slices, removing the temporary prop-sync bridges.

---

## Conventions for New Features

- **Never put domain formatting in `components/ui/`**: Format currencies, clocks, percentages, and semantic CSS tags in `use*Model.ts` view-model builders.
- **Keep pure view-model builders exported**: Exporting `build*ViewModel(...)` alongside `use*Model()` makes data transformations straightforward to read and unit-test without mounting React.
- **Avoid subscribing React components to `simTime`**: Prefer `store.subscribe(...)` inside canvas adapters or integer-minute selectors when displaying minute-level readouts.
- **Preserve `AGENTS.md` invariants**: Keep `sales-forecast/` untouched, maintain offline-safe static export builds, and verify with `npm run typecheck` when `next dev` may be running.

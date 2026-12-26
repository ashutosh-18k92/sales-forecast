# Sales Forecast

An interactive, client-side restaurant sales forecast simulator with a Monument Valley–inspired isometric café stage, realistic table-seating dynamics, operational P&L modeling, and live telemetry charts.

Built with **Next.js 15 (App Router, static export)**, **React 19**, **TypeScript**, and **HTML5 Canvas** — zero backend, zero database, with all simulation state and saved scenarios stored locally in the browser.

**Live Demo:** https://sales-forecast-taupe.vercel.app

---

## Features

- **Animated Isometric Café Stage**: Watch guests arrive, walk to tables, get served by staff (waiter count scales with `STAFF_COUNT`), dine, linger, and depart as lighting shifts smoothly from morning to twilight. Includes interactive table hover tooltips, floating revenue whispers, and turned-away ripples.
- **Two Seating Simulation Engines**:
  - **Realistic Tables** *(default)*: Models discrete 2-seater and 4-seater tables plus an optional advance-booked **Party Corner** for groups of 10+. Strangers never share occupied tables (locked spare seats are tracked and visualized), groups under 10 dynamically join tables with minimum seat waste, and friends can probabilistically reunite at partially filled tables with added wait time.
  - **Classic Pool (`index.js`)**: Preserves the original hand-written Node.js simulation algorithm verbatim (`sales-forecast/index.js`) for exact baseline parity.
- **Operational Costs & Margin P&L**: Configure staff count, average monthly salary, rent, electricity, cooking gas, taxes, and serving profit margin to compute Gross Profit, Fixed OpEx, Estimated Monthly Earnings, Net Margin %, and Break-even Sales live — without re-rolling guest arrivals.
- **Multi-Currency & Unit Economics**: Switch seamlessly between `INR`, `USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, and `AED`, and inspect realized **Average Ticket Size per Person** and per group.
- **Interactive Analytics & Export**: Scrubbable occupancy curve (showing seated guests vs. locked spare seats), clickable daily sales bar chart, expandable verbatim Event Ledger with table-event annotations, and one-click CSV export.
- **Built-in Presets & Local Scenarios**: Includes presets mirroring the original scripts (`Original`, `Dense Cafe`, `Evening Lounge`) plus browser `localStorage` scenario saving/loading.

---

## Project Structure

```text
.
├── app/
│   ├── globals.css              # Design system & layout styles
│   ├── layout.tsx               # Root layout, fonts, Vercel Web Analytics
│   └── page.tsx                 # App entry point
├── components/
│   ├── SalesForecastApp.tsx     # Prop-free client shell hydrating Zustand store on mount
│   ├── ParamInfoTooltip.tsx     # Portal hover/focus info tooltips for all 27 parameters
│   ├── ui/                      # 19 domain-agnostic reusable UI primitives
│   ├── topbar/                  # Header interface hook, monument emblem & view
│   ├── stage/                   # Isometric canvas adapter (transient 60 FPS), playback & view
│   ├── studio/                  # Schedule, Capacity, Costs & Saved tabs + param metadata
│   ├── kpi/                     # 6-card KPI view-model & grid view
│   └── analytics/               # Occupancy/daily chart adapters, ledger mapper & view
├── store/
│   └── simulationStore.ts       # Unified Zustand root store + localStorage persistence
├── docs/
│   └── architecture-plan.md     # Layered UI & Zustand architecture reference
├── lib/
│   ├── simulation.ts            # Classic & Realistic Table engines + OpEx P&L math
│   ├── isometric-cafe.ts        # High-DPI orthographic 2:1 isometric Canvas renderer
│   └── charts.ts                # High-DPI Occupancy & Daily Sales Canvas charts
├── sales-forecast/              # Original hand-written Node.js scripts (untouched)
│   ├── index.js
│   ├── dense_frequency.js
│   └── sparse_frequency.js
├── next.config.mjs              # Static export configuration (`output: "export"`)
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** (tested with Node 24)
- **npm**

### Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

### Typecheck & Production Build

```bash
npm run typecheck
npm run build
```

`next build` produces a static bundle in `out/` with no server runtime required.

---

## Deployment

This project is deployed on **Vercel** with automatic production builds on pushes to `main` and **Vercel Web Analytics** (`@vercel/analytics/next`) enabled in `app/layout.tsx`.

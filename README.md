# WindWatch — UK Wind Power Forecast Monitor

A full-stack application for monitoring UK national wind power generation forecasts against actuals, with accompanying data analysis notebooks.

**Live demo**: _[deploy to Vercel and paste URL here]_

---

## Table of Contents
- [Overview](#overview)
- [File Structure](#file-structure)
- [Running the Application](#running-the-application)
- [Analysis Notebooks](#analysis-notebooks)
- [Deployment (Vercel)](#deployment-vercel)
- [Technical Decisions](#technical-decisions)
- [AI Tool Usage](#ai-tool-usage)

---

## Overview

The app fetches real-time data from the [Elexon BMRS API](https://bmrs.elexon.co.uk/api-documentation) and renders:

- **Actual wind generation** (`FUELHH` endpoint, `fuelType=WIND`) — solid green line  
- **Forecasted generation** (`WINDFOR` endpoint) — dashed blue line, filtered by a configurable forecast horizon

**Horizon filtering logic**: For a given target time T and horizon H, the app shows the *latest* forecast whose `publishTime ≤ T − H hours`. At 14:00, with H=4, it shows the most recent forecast for 18:00 that was published before 14:00.

---

## File Structure

```
wind-forecast-monitor/
├── app/
│   ├── layout.tsx               Root layout & metadata
│   ├── page.tsx                 Main page — state, data fetching orchestration
│   ├── globals.css              Design system: CSS variables, fonts, animations
│   └── api/
│       ├── actuals/route.ts     Proxy → Elexon FUELHH (WIND actuals)
│       └── forecasts/route.ts   Proxy → Elexon WINDFOR (applies horizon filter)
├── components/
│   ├── ForecastChart.tsx        Recharts time-series chart, stats bar, tooltip
│   └── Controls.tsx             Date-range pickers, horizon slider, fetch button
├── lib/
│   └── dataProcessing.ts        Shared types, horizon filter, merge, MAE/RMSE
├── notebooks/
│   ├── fetch_data.py            Optional: pre-download data to JSON cache
│   ├── 01_forecast_error_analysis.ipynb
│   └── 02_wind_reliability_analysis.ipynb
├── next.config.ts
├── package.json
└── README.md
```

---

## Running the Application

### Prerequisites
- Node.js 18+

### Local Development

```bash
npm install
npm run dev
# Open http://localhost:3000
```

No environment variables needed — the Elexon BMRS API is public.

### Production Build

```bash
npm run build
npm start
```

---

## Analysis Notebooks

### Prerequisites

```bash
pip install jupyter pandas numpy matplotlib seaborn requests scipy
```

### Running

```bash
cd notebooks
jupyter notebook
```

Open both notebooks and run all cells. They fetch data live from the Elexon API (internet required).

**Notebook 1 — Forecast Error Analysis**: MAE/RMSE/MBE by horizon, p50/p90/p99 errors, error by time of day, error vs generation level, bias direction.

**Notebook 2 — Wind Reliability Analysis**: Empirical exceedance curves, P90/P95 reliability thresholds, seasonal profiles, wind drought analysis, and a final defensible MW recommendation with full reasoning.

---

## Deployment (Vercel)

```bash
npm i -g vercel
vercel --prod
```

Next.js App Router is Vercel-native. API routes deploy as serverless functions automatically.

---

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Next.js App Router | Vercel-native, file-based API routes, built-in caching |
| Recharts | Lightweight, composable, good React 18 support |
| Server-side proxy | Avoids CORS; enables caching (`revalidate: 300`) |
| date-fns | Tree-shakeable, no moment.js bundle overhead |
| CSS variables | Dark theme consistency without runtime JS |

### Data Quality
- Missing forecasts are silently dropped (not plotted), per spec
- Horizons outside [0, 48h] filtered out
- Only Jan 2025+ data included
- Duplicate actuals deduplicated by target time

---

## AI Tool Usage

AI tools (Claude) assisted with: component scaffolding, Recharts tooltip boilerplate, CSS animations, Next.js route structure, Matplotlib style config, Pandas GroupBy patterns.

**Not used for**: analytical reasoning, methodology, conclusions, the horizon-filtering algorithm, reliability recommendation framework, or debugging logic. All analytical thinking and architecture decisions are original.

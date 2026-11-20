# Atlas of When

**A time-scrubbed 3D world globe and historical serendipity workbench.**

Built from open encyclopedic, museum, and cartographic datasets alongside rare digitized primary correspondence (**Paper Lanterns**) and historical monographs (**Project Akshara**), compiled offline into static edge artifacts for Cloudflare Workers & R2.

## Workspace Layout

- [`packages/schema`](file:./packages/schema) (`@atlas/schema`) — Zod v4 schemas, astronomical BCE/CE calendar math, spatial lenses, and fail-closed citation contracts.
- [`pipeline`](file:./pipeline) (`@atlas/pipeline`) — SQLite vault (`node:sqlite`), dataset parsers (Cliopatria, Chandler, Glottolog, Commons, local _Paper Lanterns_ / _Akshara_ archives), and static API/tile compiler.
- [`apps/web`](file:./apps/web) (`@atlas/web`) — SvelteKit 3 + Svelte 5 + MapLibre GL v6 (3D Globe ↔ Flat) + PMTiles v4 spatial workbench and prerendered Broadsheet reader.
- `data/` _(gitignored)_ — organized strictly into `raw/`, `vault/`, `tiles/`, `api/`, and `research/`.

## Quickstart

Prerequisites: **Node.js `>=26.0.0`** and **npm**.

```bash
npm install          # Install workspace dependencies
npm run seed         # Compile tiles, cities, languages, and flagship dossiers into apps/web/static/
npm run dev          # Launch local dev workbench
npm run check        # Run guardrails, biome, tsc/svelte-check, depcruise, knip, jscpd, and vitest
npm run build        # Compile seed data + prerender static SvelteKit site
npx wrangler deploy --dry-run
```

See [`docs-vision.md`](file:./docs-vision.md) for the mission and [`BUILD_PLAN.md`](file:./BUILD_PLAN.md) for the full V3 technical spec and slice roadmap.

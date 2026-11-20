# Atlas of When

**A time-scrubbed 3D world globe, everyday origin trail atlas, and primary archive workbench.**

Built from open encyclopedic, museum, and cartographic datasets alongside rare digitized primary correspondence (**Paper Lanterns**) and historical monographs (**Project Akshara**), compiled offline into static SEO HTML, HTTP-Range PMTiles, and a versioned JSON API v1 for Cloudflare Workers & R2.

## Workspace Layout

- [`packages/schema`](file:./packages/schema) (`@atlas/schema`) — Zod v4 contracts, astronomical BCE/CE & warped timeline math, spherical great-circle & city interpolation math, 6 spatial lenses, and fail-closed citation/overlap invariants.
- [`pipeline`](file:./pipeline) (`@atlas/pipeline`) — SQLite vault (`node:sqlite`), cleansed dataset parsers (Cliopatria, Chandler/Modelski, Glottolog 5.3, Wikidata + multilingual Wikipedia Parsoid graph, Commons, local _Paper Lanterns_ / _Akshara_ archives with PD clearance checks), SEO/CDN artifact generator, and CI stub fallback.
- [`apps/web`](file:./apps/web) (`@atlas/web`) — SvelteKit 3 + Svelte 5 + MapLibre GL v6 (3D Globe ↔ Flat + z8–14 OHM detail) + PMTiles v4 spatial workbench alongside chain-peeking entity popovers and zero-WebGL SEO pages (`/explore`, `/dossier/[slug]`, `/trail/[slug]`, `/entity/[slug]`).
- `data/` _(gitignored)_ — organized strictly into `raw/`, `vault/`, `tiles/`, `api/`, and `research/`.

## Quickstart

Prerequisites: **Node.js `>=26.0.0`** and **npm**.

```bash
npm install          # Install workspace dependencies
npm run seed         # Compile PMTiles, cities, languages, dossiers, entities, trails, API v1 & sitemap into apps/web/static/
npm run harvest -- Q423644 --langs en,zh,ar,es  # Pin live Wikidata + Wikipedia bundles into data/vault/
npm run dev          # Launch local dev workbench
npm run check        # Run guardrails, biome, tsc/svelte-check, depcruise, knip (+production), jscpd, and vitest
npm run build        # Compile seed data + prerender static SvelteKit site
npx wrangler deploy --dry-run
```

See [`docs-vision.md`](file:./docs-vision.md) for the mission and [`BUILD_PLAN.md`](file:./BUILD_PLAN.md) for the full V3 technical spec and slice roadmap.

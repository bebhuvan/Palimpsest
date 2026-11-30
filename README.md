# Palimpsest — an atlas of when

**A time-scrubbed 3D world globe, everyday origin trail atlas, and primary archive workbench.**

Built from open encyclopedic, museum, and cartographic datasets alongside rare digitized primary correspondence (**Paper Lanterns**) and historical monographs (**Project Akshara**), compiled offline into static SEO HTML, HTTP-Range PMTiles, and a versioned JSON API v1 for Cloudflare Workers & R2.

## Workspace Layout

- [`packages/schema`](file:./packages/schema) (`@palimpsest/schema`) — Zod v4 contracts, astronomical BCE/CE & warped timeline math, spherical great-circle & city interpolation math, 6 spatial lenses, and fail-closed citation/overlap invariants.
- [`pipeline`](file:./pipeline) (`@palimpsest/pipeline`) — SQLite vault (`node:sqlite`), cleansed dataset parsers (Cliopatria, Chandler/Modelski, Glottolog 5.3, Wikidata + multilingual Wikipedia Parsoid graph, Commons, local _Paper Lanterns_ / _Akshara_ archives with PD clearance checks), SEO/CDN artifact generator, and CI stub fallback.
- [`apps/web`](file:./apps/web) (`@palimpsest/web`) — SvelteKit 3 + Svelte 5 + MapLibre GL v6 (3D Globe ↔ Flat + z8–14 OHM detail) + PMTiles v4 spatial workbench alongside chain-peeking entity popovers and zero-WebGL SEO pages (`/explore`, `/dossier/[slug]`, `/trail/[slug]`, `/entity/[slug]`).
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

### Map land and terrain (optional raw files)

Two public-domain Natural Earth files in `data/raw/` add land to the small globes and shaded terrain to the map. Without them the site still builds; the globes draw no land and the map has no relief.

- `data/raw/ne50.geojson`: Natural Earth 1:50m admin-0 countries as GeoJSON. `npm run seed` turns it into `land.json`.
- `data/raw/SR_50M.zip`: Natural Earth 1:50m shaded relief, from `https://naciscdn.org/naturalearth/50m/raster/SR_50M.zip`. Then run `node pipeline/src/cli.ts relief` once (needs the `vips` command-line tool), and `npm run seed` copies the tiles (27 MB) into the site.

See [`docs-vision.md`](file:./docs-vision.md) for the mission and [`BUILD_PLAN.md`](file:./BUILD_PLAN.md) for the full V3 technical spec and slice roadmap.

## Deploy (Cloudflare)

The site runs as one Cloudflare Worker (`wrangler.jsonc`) serving the static build from `apps/web/build`, plus a D1 database (`palimpsest-index`) for search, ground and culture queries. It is served only at `https://palimpsest.world` (the `workers.dev` address is off). Map tiles (`.pmtiles`) are served separately from the public R2 bucket `palimpsest-tiles` at `https://tiles.palimpsest.world`: Cloudflare's CDN answers the map's byte-range requests from cache there, so tiles never run (or bill) the Worker. Production builds point at that address automatically (`apps/web/src/lib/tile-origin.ts`); `npm run dev` keeps reading tiles locally.

```bash
npm run check                      # must pass
npm run build                      # rebuild site + tiles + D1 seed SQL
npx wrangler deploy --dry-run      # validate bundle and asset limits
npm run r2:sync:tiles              # upload new/changed tiles (content-hashed names, so old pages keep working)
npm run d1:seed:remote             # reload the live D1 database (drops and recreates its tables)
npx wrangler deploy                # publish
npx wrangler deploy -c wrangler.www.jsonc   # www → bare-domain redirect (only when it changes)
```

First-time setup only:

1. `npx wrangler d1 create palimpsest-index`, then put the returned `database_id` into `wrangler.jsonc`.
2. `npx wrangler r2 bucket create palimpsest-tiles`, then `npx wrangler r2 bucket cors set palimpsest-tiles --file r2-tiles-cors.json`.
3. `npx wrangler r2 bucket domain add palimpsest-tiles --domain tiles.palimpsest.world --zone-id <palimpsest.world zone ID>`.
4. Visitor counts come from Cloudflare Web Analytics (cookieless beacon injected at the edge; allowed in the CSP in `apps/web/vite.config.ts`).

## Licence

Code: MIT. Content and compiled data: CC BY-SA 4.0 (share-alike, because much of it adapts Wikipedia). Third-party material keeps its own licence, listed on `/credits`. See [`LICENSE`](./LICENSE).

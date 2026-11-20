# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S2` complete & verified green (2026-11-20).**
- **Live Seed Metrics (`npm run seed` in `live-local-archives` mode):**
  - `44,173` SQLite-indexed Wikidata items (`O(1)` sitelink index) + `2,902` revision-pinned multilingual Wikipedia Parsoid bundles
  - `12,043` non-umbrella Cliopatria polities · `1,599` cities · `1,929` Glottolog tongues & family homelands
  - `16` flagship dossiers covering all `8` `WORLD_REGIONS` (incl. `ryukyu-ming-1453`, `samarkand-herat-1445`, `cairo-mamluk-1450`, `year-1453`, `kongo-atlantic-1526`, `panipat-mohacs-1526`, `cusco-andes-1532`, `year-1857`)
  - `50` hydrated entity records (`43` with Vault Commons media) · `22` Story Beacons · `3` Everyday Origin Trails · live `npm run harvest` CLI
- **Verified Speed, SEO, Mobile API & Quality Gates (`2026-11-20`):**
  - `npm run check`: `5/5` docs (`PROGRESS.md <= 35` lines), `src=15,502` / `test=423` LOC (`2.7% <= 35%`), `biome`, `tsc` + `svelte-check` (`0`), `depcruise` (`60` modules, `0` violations), `knip` + `knip --production` (`0`), `jscpd` (`0` clones across `97` files), `vitest` (`9/9` passing)
  - `npm run build` + `wrangler deploy --dry-run`: `208` Wrangler assets / `193` build files incl. `/explore`, `16` `/dossier/*`, `3` `/trail/*`, `50` zero-WebGL `/entity/*` SEO pages (`ali-qushji.html` verified canonical + `Person` JSON-LD), `/api/v1/entities-index.json`, `sitemap.xml`
  - Clean CI checkout test (`runBuild` with no `data/`): passed with `16` dossiers, `50` fallback entities, `22` beacons & `6` PMTiles stubs (`185–189 B`)
  - Chromium E2E (`vite preview`): `/` canvas (`0` console/HTTP errors after MapLibre `peoples-dots` zoom fix + inline favicon), search `"Ali Qushji"` -> `PeekCardPopover` -> chain-peek `Nicolaus Copernicus`, `year-1857` multilingual panels (`3`) + `.inline-door` (`8`) click, `/entity/ali-qushji`, `/explore`
- **Next Slice (`S3`):** Ingest full _Paper Lanterns_ (`5,048` letters), _Akshara_ (`43` books), & CC0 Museum APIs (Met, AIC, Cleveland, Nomisma).

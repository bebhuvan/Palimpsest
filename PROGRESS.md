# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S1.5` complete & verified green (2026-11-20).**
- **Live Seed Metrics (`npm run seed` in `live-local-archives` mode):**
  - `12,043` non-umbrella Cliopatria polities (`3400 BCE–2024 CE`, 4 era `.pmtiles` + land + `z8–14` OHM detail)
  - `1,599` cleansed Chandler/Modelski cities (Memphis outlier fixed, ancient anchors + destruction caps)
  - `1,929` cleaned Glottolog 5.3 tongues & family homelands (0 `book1242`/sign-language noise)
  - `8` flagship dossiers (added `muziris-red-sea-60` _Akshara Periplus_ + `tenochtitlan-1519` _Paper Lanterns_ Cortés, fixed bios/women figures)
  - `12` Story Beacons · `3` Everyday Origin Trails (_Chili Pepper_, _Coffee & Sugar_, _Zero_) · **6 spatial lenses / 8 facets**
- **Verified Speed, SEO, Mobile API & Quality Gates (`2026-11-20`):**
  - `npm run check`: `5/5` docs, `src=9,295` / `test=252` LOC (`2.7% <= 35%`), `biome`, `tsc`+`svelte-check` (`0`), `depcruise` (`49` modules, `0` violations), `knip` + `knip --production` (`0`), `jscpd` (`0` clones), `vitest` (`7/7` passing)
  - `npm run build` + `wrangler deploy --dry-run`: `87` static files; `/explore`, 8 `/dossier/*`, 3 `/trail/*` (`0` MapLibre/index bloat), `sitemap.xml`, `_headers`, `/api/v1/manifest.json`
  - Clean CI checkout test (`runBuild` with no `data/`): passed with 148B PMTiles stubs + fallback anchors
  - Chromium E2E: `/` boots Gear-1 canvas, lens switch, _Chili Pepper_ trail runner, Newton `Modern Spelling`, canonical & JSON-LD all pass (`0` console/HTTP errors)
- **Next Slice (`S2`):** Build Wikidata + Multilingual Wikipedia graph harvester into `pipeline/src/sources/` to scale multi-place dossiers and inline peek cards across all regions.

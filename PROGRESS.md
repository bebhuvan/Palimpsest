# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 state archived at git tag `v2-reshape-archive`.
- **Current State:** **Slice 1 (`S1`) complete and verified green (2026-11-20).**
- **Live Seed Metrics (`npm run seed` in `live-local-archives` mode):**
  - `13,380` Cliopatria historical polities (`-3400` to `2024`, across 4 era `.pmtiles` + land base)
  - `1,597` Chandler/Modelski historical city timelines (`cities.json`)
  - `1,306` globally balanced Glottolog 5.3 languages incl. dated ancient tongues (`peoples.json`)
  - `6` verified flagship dossiers (`indian-ocean-1607`, `vijayanagara-1520`, `year-1543`, `constantinople-1425`, `timbuktu-1325`, `cambridge-1692`) + `10` Story Beacons, wired with verbatim _Paper Lanterns_ EIC/Newton letters, _Akshara_ Mughal Administration excerpts, and vault-verified Wikimedia Commons media
- **Verified Gates & Runtime (`2026-11-20`):**
  - `npm run check`: `5/5` docs, `5,321` src LOC / `161` test LOC (`3.0% <= 35%`), `biome` clean, `tsc` + `svelte-check` (`0` errors), `depcruise` (`0` violations across 36 modules), `knip` clean, `jscpd` (`0` clones), `vitest` (`7/7` boundary tests passing)
  - `npm run build`: prerendered static SvelteKit 3 + Svelte 5 + MapLibre GL v6 + PMTiles v4 build (`59` static assets)
  - `npx wrangler deploy --dry-run`: green (`palimpsest-beta`)
  - Headless Chromium smoke check: `/` (3D Globe canvas, 5 lenses, Towerson 1607 letter, Dynasty SVG, Same Sky lifeline) & `/dossier/year-1543` returned HTTP 200 with zero page errors or 404s
- **Next Slice (`S2`):** Build Wikidata + Multilingual Wikipedia graph harvester into `pipeline/src/sources/` to scale multi-place dossiers, dynamic network graphs, and inline peek cards across all regions.

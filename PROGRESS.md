# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S3` complete & verified green (2026-11-20).**
- **Live Seed Metrics (`npm run seed` in `live-local-archives` mode):**
  - **Primary Archives:** `39` _Paper Lanterns_ volumes (`5,048` letters, `315` stratified Postmark dispatches) · `43` _Akshara_ CC0 books (`1,002` extracted CSV tables, `374` arithmetic-verified)
  - **CC0 Museums & Wikimedia Vault:** `32` pinned Met (`12`), Cleveland (`12`), & Nomisma (`8`) items (`24` CC0 images) + pure AIC IIIF parser (`api.artic.edu` Cloudflare-403 skipped) · `44,186` Wikidata QIDs · `2,956` WP bundles · `395` Commons P18 pins
  - **Spatial & Editorial Graph:** `12,043` non-umbrella Cliopatria polities · `1,599` cities · `1,929` Glottolog tongues · `20` dossiers (incl. `hirado-ayutthaya-1615`, `deccan-surat-1665`, `mysore-malabar-1792`, `bengal-cosmopolis-1913`) · `64` entities (`57` with Vault Commons media) · `30` beacons · `4` trails (incl. `cotton-and-indigo`)
- **Verified Speed, SEO, Mobile API & Quality Gates (`2026-11-20`):**
  - `npm run check`: `5/5` docs (`PROGRESS.md <= 35` lines), `src=23,162` / `test=598` LOC (`2.6% <= 35%`), `biome` (`71` files, `0`), `tsc` + `svelte-check` (`0`), `depcruise` (`70` modules, `0` violations), `knip` + `knip --production` (`0`), `jscpd` (`0` clones across `113` files), `vitest` (`11/11` passing incl. clean-checkout `runBuild`)
  - `npm run build` + `wrangler deploy --dry-run`: `248` Wrangler assets incl. `/`, `/explore` (3-tab `ArchivesGateway`), `20` `/dossier/*`, `4` `/trail/*`, `64` zero-WebGL `/entity/*` SEO pages (`mysore-malabar-1792`, `cotton-and-indigo`, `tipu-sultan` verified canonical + JSON-LD), `/api/v1/archives.json` (`361 KiB`)
  - Chromium E2E (`vite preview` via `/usr/bin/chromium` + Playwright): `/` canvas, `Eyewitnesses` & `Craft, Science & Art` lens switches, search `"Tipu Sultan"` (`Q10088` `PeekCardPopover`) & `"Nur Jahan"`, `indian-ocean-1607` Museum Cabinet + Moreland table + Postmark arc trace, `mysore-malabar-1792`, `year-1857` (3 letters), `/trail/cotton-and-indigo`, `/entity/tipu-sultan`, & `/explore` 3-tab gateway (`0` console/page/HTTP errors)
- **Next Slice (`S4`):** Offline Batch Historian Synthesis Engine, _Stand on My Ground_ Coordinate Drill, & Global D1/Index Search.

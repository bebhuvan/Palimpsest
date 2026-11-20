# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4.6` complete & verified green (2026-11-20); `S5` next.**
- **Atlas Scale & Primary Evidence (`S4.6` Live Seed + Local D1):**
  - **Chronological & Spatial Graph:** `58` dossiers (`2100 BCE–1991 CE` across all 8 regions & 60/60 Era×Lens cells) · `580` rich interlinked entities (`median=909` words, `419` deep sections, `339` structured Wikidata relations) · `70` story beacons · `7` everyday origin trails · `12,043` polities (`69` linked to entities, `79` to dossiers; `62,704` ground cells) · `1,599` cities · `1,929` languages · `102` CC0 museum/mint works (`56/58` dossiers) · `41/58` dossiers (`52` voices) with verbatim primary texts
  - **Epistemic Hygiene & `v3.0` Synthesis:** `0` hard truth defects (`npm run audit:corpus`) · `264/264` EntityCards linked (`100%`) · `58/58` dossiers with intro `peekDoor` hits, `historiographicalNote`, & `facetBriefings` · `144/144` dossier multilingual `englishContrast` (`opencode-go/deepseek-v4.1-flash`) · `0` IPA/Wikiquote/translator-preface leaks · `0` single-node lineage stubs
  - **Edge Search, Tiles & Ground (`S4.6`):** Worker (`apps/worker` bound to `ATLAS_DB` + `ASSETS`) serving D1 FTS5 `/api/v1/search` (`9,400` all-navigable docs), `/api/v1/ground` coastal snap, streaming HTTP `206 Partial Content` `/tiles/*.pmtiles` (incl. `wrangler dev --local`), & `explore.html` `175.8 KB` (`<= 250 KB`)
- **Verified Quality, Build & Chromium E2E Gates (`2026-11-20`):**
  - `npm run check`: `5/5` docs (`PROGRESS.md <= 35` lines), `0` lint/typecheck/depcruise/knip/jscpd errors, `vitest` `22/22` passing (`4.7%` test LOC)
  - `npm run audit:corpus`: **PASS (`0` hard truth defects)**
  - `npm run build` + `wrangler deploy --dry-run`: `1,330` static assets · Worker upload `844.93 KiB` (`135.65 KiB` gzip)
  - **Chromium E2E (`wrangler dev --local`):** `0` console/page/HTTP errors · verified `/tiles/*.pmtiles` HTTP `206`, D1 FTS5 `/api/v1/search?q=Cyrus|Baghdad`, `black-death-1348` & `persepolis-cyrus-539bce` verbatim voices + facet briefings + `PeekCardPopover` chain-peeking `← Back` + museum emblem fallback, rich `/entity/ibn-al-khatib` & `/entity/gautama-buddha`, `/explore`, `/trail/*`, & `390×844` mobile zero-overflow
- **Next Slice (`S5`):** Cloudflare Custom Domain + R2 CDN Tile/JSON Split, Core Web Vitals Budget Audit, & Public Launch.

# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4.7` complete & verified green (2026-11-22); ready for Claude UI (`apps/web/src/`) or `S5`.**
- **Atlas Depth, Serendipity & Primary Evidence (`S4.7` Live Seed + Local D1):**
  - **Chronological & Spatial Graph:** `58` dossiers (`2100 BCE–1991 CE`, `60/60` Era×Lens cells) · `580` entities (`median=909` words, `419/580` sections, `382/580` relations, `579/580` galleries, `63/580` quotes) · `70` beacons · `9` origin trails (`+words-on-the-wind`, `+promissory-note-credit`) · `12,043` polities (`62,704` ground cells) · `1,599` cities · `1,929` languages · `102` CC0 museum/mint works (`56/58` dossiers) · `64` verbatim voices (`43/58` dossiers, `womenVoices=13/64`, `womenPeople=27/210`, `61` pinned Wikiquote bundles)
  - **Serendipity & `v4.0` Multi-Discipline Synthesis:** `liveArcDoors=96/163` · `bridges(direct=135, same-sky=53, rhyme=50)` · `causalChain=58/58`, `deepInsights=58/58` (all 8 `INSIGHT_DISCIPLINES`), `mythCheck=58/58`, `silences=58/58`, `facetBriefings=58/58`, `historiographicalNote=57/58`, `englishContrast=140/1204` (`opencode-go/deepseek-v4.1-flash`) · `0` hard truth defects · `0` glued non-Latin leaks
  - **Cloudflare Scalability & Speed:** Pruned `sources` (`atlas-index=183.8 KB <= 250 KB`, `archives=231.1 KB <= 320 KB`, `maxDossier=56.8 KB <= 65 KB`, `explore.html=186.4 KB <= 250 KB`) · `idx_dossiers_geo_lat_lon` + `±22°` bbox spatial query w/ nearest-12 ocean fallback (`9,398` D1 search docs) · guarded `caches.default` edge cache on R2 `/api/v1/*`
- **Verified Quality & Deployment Gates (`2026-11-22`):**
  - `npm run check`: `5/5` docs (`PROGRESS.md <= 35` lines), `0` lint (`98` files)/typecheck (`tsc` + `worker` + `svelte-check`)/depcruise (`96` modules)/knip/jscpd (`0` clones) errors, `vitest` `25/25` passing (`5.1%` test LOC)
  - `npm run audit:corpus -- --strict`: **PASS (`0` hard truth defects)**
  - `npm run d1:seed:local` + `npm run build` + `npx wrangler deploy --dry-run`: `1,336` static assets · Worker upload `848.63 KiB` (`136.48 KiB` gzip)
- **Next:** Claude UI implementation in `apps/web/src/` against frozen `@atlas/schema` (`causalChain`, `deepInsights`, `mythVsEvidence`, `archivalSilences`, `BridgeCard.bridgeKind`/`sharedSignal`, `ArcKind`) and/or Slice `S5` custom domain + R2 split.

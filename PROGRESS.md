# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑪ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /year/1543 + **/map**: banded scrubber (no year 0), client-side year filtering, quiet
  cartography, honest loading notices.
- **Next slice:** ⑫ — click → honest-gap sidebar + assembled place skeleton. Tile features
  carry name/type/fromYear/toYear/wikidata; `window.__palimpsestMap` exposes the map;
  `queryRenderedFeatures` gives the clicked polity.

## Conventions (established ①–⑪)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (176). Extra: `check:loc` (4433/8000 — counts pipeline/
  packages/worker/scripts only, not apps/web), `check:perf` (shell JS 132.4KB PASS — map
  runtime 1058KB code-split out; worst era 7.65MB PASS), `contracts` (CI fails on drift).
  Harness: `bun pipeline/src/cli.ts fixtures check`.
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (on this
  machine snap-bun cannot spawn wrangler — run the printed ordered puts from an unconfined
  shell, pointer last) → `npx wrangler deploy`. Snap-bun also can't spawn chrome or read /tmp —
  scratch scripts go in gitignored `data/`, external binaries launched from the shell.
- Tiles (I4 family 3): `tiles build` (pinned zip → 4 era tilesets + land base → content-addressed
  `tiles/<id>-<sha8>.pmtiles` → verify → manifest LAST) → `tiles sync`. Era filter: inclusive
  overlap; era featureCounts are NON-exclusive (spanners count in every era — the /map band
  bars and status line surface this quantity). tippecanoe via `scripts/install-tippecanoe.sh`
  (`.tools/bin/`); new machines need it once; CI exercises no tiles gate (known issue).
- /map timeline: bands always derive from the tiles manifest (validatedBands, fail-closed) —
  never hardcoded client-side. Scrubber math lives in apps/web/src/lib/timeline.ts (pure,
  tested from pipeline/test/timeline.test.ts against the pipeline's eraPartitions()).
- Worker serves /data/* with Range support (206); tiles/*.pmtiles immutable, manifest.json
  no-cache.
- Release family + prose lane ⑧ (HALTED on I8): /year/1543 serves the compiled release;
  `loadYearProsePack` remains a production input (owner decision ⑨).

## Known issues

- Tiles are NOT client-checksum-verified (deliberate, ⑩) — trust shape recorded in CHANGELOG.
- Era switch latency: ~5–10s cold fetch per era, covered by a loading notice; byte-cache
  behavior on ranged responses is browser discretion, not a guarantee.
- Maplibre 5.24 has no flat projection (mercator/globe only — verified in the installed
  bundle); mercator shipped, globe is a deferred taste call.
- Fusion tripwire (I8) unresolved: lane HALT stands; schedule the prose-lane fix before ⑬.
- CI never exercises the tiles gate it appears to enforce. Doors 404 until record pages
  (P1 ⑫+). R2 accumulates unreferenced superseded tilesets (harmless).
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.

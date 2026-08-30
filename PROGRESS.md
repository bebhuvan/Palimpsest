# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑫ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + **click → PolityPanel** (honest place skeleton: dated span note,
  demoted Wikidata row, named gaps, pinned provenance) + /year/1543 door.
- **Next slice:** ⑬ — place compiler: one full briefing meeting I2 + people constellation.
  **Before ⑬: schedule the prose-lane fusion fix** (I8 tripwire HALT, see known issues).

## Conventions (established ①–⑫)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (189). Extra: `check:loc` (4433/8000 — counts pipeline/
  packages/worker/scripts only, not apps/web), `check:perf` (shell JS 132.4KB PASS — map
  runtime 1062KB code-split out; worst era 7.65MB PASS), `contracts` (CI fails on drift).
  Harness: `bun pipeline/src/cli.ts fixtures check`.
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (on this
  machine snap-bun cannot spawn wrangler — run the printed ordered puts from an unconfined
  shell, pointer last) → `npx wrangler deploy`. Snap-bun can't spawn chrome or see /tmp —
  scratch scripts in gitignored `data/`, external binaries launched from the shell, screenshots
  written under `data/`.
- Tiles (I4 family 3): `tiles build` → verify → manifest LAST → `tiles sync`. Era filter:
  inclusive overlap; featureCounts NON-exclusive (spanners count in every era). tippecanoe via
  `scripts/install-tippecanoe.sh` (`.tools/bin/`); CI exercises no tiles gate (known issue).
- /map timeline: bands always from the tiles manifest (validatedBands, fail-closed). Scrubber
  math in apps/web/src/lib/timeline.ts; click-skeleton math in apps/web/src/lib/place.ts (both
  pure, tested from pipeline/test/). Click sidebar data = tile feature properties ONLY
  (name/type/fromYear/toYear/wikidata); Cliopatria splits realms into period rows (Ottoman
  1543 click → the 1540–1546 row); 6 rows end at year 0 → rendered "0 (as recorded)".
- Worker serves /data/* with Range support (206); tiles/*.pmtiles immutable, manifest.json
  no-cache.
- Release family + prose lane ⑧ (HALTED on I8): /year/1543 serves the compiled release;
  `loadYearProsePack` remains a production input (owner decision ⑨).

## Known issues

- I8 fusion tripwire unresolved: prose lane HALT stands; **fix must be scheduled before ⑬**.
- Sidebar-open <200ms (I9) is not CI-wired: measured once live (~184ms incl. CDP polling
  granularity); check-perf still SKIPs it.
- Tiles are NOT client-checksum-verified (deliberate, ⑩). Era switch latency ~5–10s cold,
  covered by a loading notice. Maplibre 5.24 has no flat projection (mercator shipped).
- CI never exercises the tiles gate it appears to enforce. Doors 404 until record pages
  (P1 ⑭ targets 100% inward doors). R2 accumulates unreferenced superseded tilesets.
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.

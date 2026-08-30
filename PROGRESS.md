# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑩ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /year/1543 (release chain, unchanged) + **/map** (per-era polity tilesets, deployed ugly).
- **Next slice:** ⑪ — banded scrubber + year filtering + quiet-cartography pass. Feature
  properties `name/type/fromYear/toYear/wikidata` are already in the tiles for within-era
  filtering; `window.__palimpsestMap` exposes the map for browser-side work.

## Conventions (established ①–⑩)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (164). Extra: `check:loc` (4433/8000), `check:perf`
  (shell JS 131.2KB PASS — map runtime 1054KB code-split out, guarded; worst era 7.7MB PASS),
  `contracts` (CI fails on drift). Harness: `bun pipeline/src/cli.ts fixtures check`.
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (on this
  machine snap-bun cannot spawn wrangler — run the printed ordered puts from an unconfined
  shell, pointer last) → `npx wrangler deploy`.
- Tiles (I4 family 3, ⑩): `tiles build` (fresh fetch of the pinned zip → 4 era tilesets +
  land base → content-addressed `tiles/<id>-<sha8>.pmtiles` → verify → manifest LAST) →
  `tiles sync` (same confinement pattern; manifest last). Pins committed in
  pipeline/src/sources/{cliopatria,natural-earth}.ts. Era filter: inclusive overlap; era
  featureCounts are NON-exclusive (spanners count in every era).
- tippecanoe: `bash scripts/install-tippecanoe.sh` (checksum-pinned 2.79.0 + snap-glibc compat
  shim) → `.tools/bin/`. REQUIRED for `tiles build`; without it the e2e test skips honestly.
  New machines need this once.
- Worker serves /data/* with Range support (single exact/suffix ranges → 206; anything else →
  full 200). tiles/*.pmtiles immutable; tiles/manifest.json + latest.json no-cache.
- Release family + prose lane ⑧ (HALTED on I8): unchanged from ⑨ — /year/1543 serves the
  compiled release; `loadYearProsePack` remains a production input (owner decision ⑨).

## Known issues

- Tiles are NOT client-checksum-verified (deliberate, ⑩): manifest is trusted same-origin
  no-cache; files are content-addressed + build-time verified. Different trust shape than the
  release family's client-side chain — recorded in CHANGELOG; revisit only if needed.
- Era switch latency: first paint of a new era takes ~5–10s (7MB pmtiles via range requests,
  no client cache warm). Ugly-authorized; ⑪'s cartography pass should add a loading state.
- tippecanoe `--drop-densest-as-needed` silently thins dense polities at low zooms — ⑪ must
  decide this deliberately (quiet cartography), not inherit it.
- Fusion tripwire (I8) unresolved: lane HALT stands; schedule the prose-lane fix before ⑬.
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.
- CI never exercises the tiles gate it appears to enforce (no .tools install step; tileset
  budget SKIPs without data/) — CI workflow still never exercised. Doors 404 until record
  pages (P1 ⑫+). R2 keeps one superseded build + will accumulate superseded tilesets
  (content-addressed, unreferenced — harmless).

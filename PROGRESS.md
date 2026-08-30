# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑬a closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel (honest place skeleton) + /year/1543 door.
- **Next slice:** ⑬ — place compiler: one full briefing meeting I2 + people constellation.
  First lane run of ⑬ must clear the FULL current gates (run 4 predates the hedge-gate fix).

## Conventions (established ①–⑬a)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (203). Extra: `check:loc` (4631/8000 — counts pipeline/
  packages/worker/scripts only, not apps/web), `check:perf` (shell JS 132.4KB PASS — map
  runtime 1062KB code-split out; worst era 7.65MB PASS), `contracts` (CI fails on drift).
  Harness: `bun pipeline/src/cli.ts fixtures check`.
- Prose lane (un-halted ⑬a): `prose year 1543` → `prose audit data/prose/year-1543.prose.json`
  (exit 2 = halt). Gates: closed-world + bounds + tells + claim-local blocking hedge
  (`hedgeReasons`) + mechanical fusion joins (`fusionReasons`: forward narration, simultaneity/
  cause markers). Recorded residual: coordination fusion ("marries X and passes Y") is prompt-
  example + audit territory (calibration: strict gate 24/57 flags, verb-shape 21/57, final 4/57
  vs 4 audit-fused). Run 4 audit: **3.3 fused/100 (was 13.3) → PASS, lane un-halted**; that run
  predates the hedge-gate line-split fix → fresh gated run required before shipping any model
  prose. LLM: Z.ai glm-5.3-flash, key in gitignored `.env` (bun auto-loads).
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (on this
  machine snap-bun cannot spawn wrangler — run the printed ordered puts from an unconfined
  shell, pointer last) → `npx wrangler deploy`. Snap-bun can't spawn chrome or see /tmp —
  scratch in gitignored `data/`, external binaries from the shell.
- Tiles (I4 family 3): `tiles build` → verify → manifest LAST → `tiles sync`. Era filter:
  inclusive overlap; featureCounts NON-exclusive. tippecanoe via `scripts/install-tippecanoe.sh`;
  CI exercises no tiles gate (known issue).
- /map: bands from the tiles manifest; scrubber math in timeline.ts, click-skeleton math in
  place.ts (both pure, tested from pipeline/test/). Click sidebar reads tile properties only;
  Cliopatria splits realms into period rows; 6 rows end at year 0 → "0 (as recorded)".
- Worker serves /data/* with Range support (206); tiles/*.pmtiles immutable, manifest.json
  no-cache. Release family: /year/1543 serves the compiled release (frozen-dream pack, ⑨).

## Known issues

- Run 4 (the audit-PASS run) predates the hedge-gate line-split fix: it contains one sentence
  the fixed gate would block (audit hedge_dropped). Fresh gated run + audit required before
  any model prose ships — first item of ⑬'s prose work if the compiler consumes the lane.
- Sidebar-open <200ms (I9) not CI-wired: measured once live (~184ms incl. CDP polling
  granularity); check-perf still SKIPs it. Tiles NOT client-checksum-verified (⑩). Era switch
  ~5–10s cold, covered by a notice. Maplibre 5.24 has no flat projection (mercator shipped).
- CI never exercises the tiles gate it appears to enforce. Doors 404 until record pages
  (P1 ⑭ targets 100% inward doors). R2 accumulates unreferenced superseded tilesets.
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.

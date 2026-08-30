# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑬ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453 (dream bytes).
- **Next slice:** ⑭ — identity (P1584 + propose-queue CLI) + publish-graph completeness verify +
  100% inward doors. Before or with it (owner call): the place-briefing ship pass — prose lane
  writes the briefing lede (fresh FULL-gate run + audit per ⑬a's rule), release family gains
  place artifacts, /place/constantinople/1453 repoints at the compiled briefing, and the now
  duplicated dream-sidebar gate retires into the compiler gates.

## Conventions (established ①–⑬)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (239). Extra: `check:loc` (4883/8000 — pipeline/packages/
  worker/scripts only), `check:perf` (shell JS 132.4KB PASS; worst era 7.65MB PASS), `contracts`
  (CI fails on drift). Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for
  /year/1543 AND /place/constantinople/1453 must both stay green (I11).
- Compilers: compose/year.ts, compose/place.ts. Authorship split: pack = approved prose +
  selection; compiler = structure + gates, schema-parsed output. Pack projections live in
  fixtures.ts, HARNESS ONLY. Compiler gates now own the sidebar quality rules (I2 150-word
  lede floor, I1 floors, moment honesty, constellation door resolution) — dream-sidebar.test.ts
  still pins the fixture; retire it at the repoint, don't loosen either.
- Prose lane (un-halted ⑬a): `prose year 1543` → `prose audit data/prose/year-1543.prose.json`
  (exit 2 = halt). Gates: closed-world + bounds + tells + claim-local hedge (`hedgeReasons`) +
  mechanical fusion joins (`fusionReasons`). Any model prose shipped needs a FRESH gated run +
  audit PASS (run 4 predates the hedge-gate fix). Residual: coordination fusion is prompt +
  audit territory. LLM: Z.ai glm-5.3-flash, key in gitignored `.env`.
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (on this
  machine snap-bun cannot spawn wrangler — run the printed ordered puts from an unconfined
  shell, pointer last) → `npx wrangler deploy`. Snap-bun can't spawn chrome or see /tmp —
  scratch in gitignored `data/`, external binaries from the shell.
- Tiles (I4): `tiles build` → verify → manifest LAST → `tiles sync`. CI exercises no tiles gate
  (known issue). /map reads tile properties only; Cliopatria rows are period rows, not realm
  lifetimes ("0 (as recorded)" for 6 rows ending at year 0).
- Worker serves /data/* with Range support (206); builds/* immutable, latest.json + tiles
  manifest no-cache.

## Known issues

- Sidebar-open <200ms (I9) not CI-wired: measured once live (~184ms incl. CDP polling
  granularity); check-perf still SKIPs it. Tiles NOT client-checksum-verified (⑩). Era switch
  ~5–10s cold, covered by a notice. Maplibre 5.24 has no flat projection (mercator shipped).
- CI never exercises the tiles gate it appears to enforce. Doors 404 until record pages
  (⑭ targets 100% inward doors). R2 accumulates unreferenced superseded tilesets.
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.
- Arc-ending ownership check accepts any mention of the moment year (ported gate parity) —
  tighten only as an owner decision, differential first.

# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑭ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (dream bytes) + /record/<slug> for all 54 doors (entities family, I3-complete).
- **Next slice:** ⑮ — search: build-time index (record/year/place) + overlay. Before or with it
  (owner call, deferred from ⑬): the place-briefing ship pass — prose lane writes the briefing lede
  (fresh FULL-gate run + audit per ⑬a's rule), release family gains place artifacts,
  /place/constantinople/1453 repoints at the compiled briefing, dream-sidebar gate retires.

## Conventions (established ①–⑭)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (285). Extra: `check:loc` (6239/8000 — pipeline/packages/
  worker/scripts only), `check:perf` (shell JS 139.2KB PASS; worst era 7.65MB PASS), `contracts`
  (CI fails on drift). Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for
  /year/1543 AND /place/constantinople/1453 must both stay green (I11) + entity-graph coverage.
- Compilers: compose/year.ts, compose/place.ts, compose/entity.ts (drafts+records; the extractor
  lives here too). Authorship split: pack = approved prose + selection; compiler = structure +
  gates, schema-parsed output. Pack projections live in fixtures.ts, HARNESS ONLY.
- **Entities (⑭):** `fixtures/identity/entity-decisions.json` is a COMMITTED BUILD INPUT
  (editorial overrides + resolved identity; format `palimpsest-entity-decisions-v1`; the git diff
  is the review surface for auto-accepts). `identity resolve` (live WD search; auto-accept lands
  in the file only on unique/exact-label matches), `identity decide <slug> <qid|none> [title]`,
  `identity status`, `identity p1584-acquire` (WDQS → data/identity/p1584-snapshot.json).
- Publish (I6 chain): `publish build <year>` (1543 only until more records exist) → `publish verify`
  → `publish sync` (on this machine snap-bun cannot spawn wrangler — run the printed ordered puts
  from an unconfined shell, pointer last) → `npx wrangler deploy`. `verifyBuild` enforces I3:
  every door in a release artifact must have a published entity record.
- Prose lane (un-halted ⑬a): `prose year 1543` → `prose audit data/prose/year-1543.prose.json`
  (exit 2 = halt). Any model prose shipped needs a FRESH gated run + audit PASS. LLM: Z.ai
  glm-5.3-flash, key in gitignored `.env`.
- Tiles (I4): `tiles build` → verify → manifest LAST → `tiles sync`. /map reads tile properties
  only; Cliopatria rows are period rows, not realm lifetimes.
- Worker serves /data/* with Range support (206); builds/* immutable, latest.json + tiles
  manifest no-cache; /record/* → SPA fallback shell (adapter-static `fallback: "record.html"`,
  `run_worker_first`).

## Known issues

- I3 verify walks release artifacts only; the /place and /lens static pages' door closure is
  enforced at compile/fixtures-check time until place artifacts join the release (repoint slice).
- Two doors share Q160077 (siege-of-constantinople-1453 + fall-of-constantinople-1453 — one
  event, deliberate; revisit at ⑲ delta strips). 5 records ship identity-null honestly
  (rome-earthquake-1349, ottoman-habsburg-war-in-hungary, ottoman-fleet-wintering-at-toulon,
  toulon-wintering, wayna-daga).
- Sidebar-open <200ms (I9) not CI-wired: measured once live (~184ms); check-perf still SKIPs it.
  Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s cold, covered by a notice.
  Maplibre 5.24 has no flat projection (mercator shipped).
- CI never exercises the tiles gate it appears to enforce. R2 accumulates unreferenced
  superseded tilesets/builds.
- wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup when next touched.
- Arc-ending ownership check accepts any mention of the moment year (ported gate parity) —
  tighten only as an owner decision, differential first.

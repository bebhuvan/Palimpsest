# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0b in progress (⑥ closed 2026-08-29). Deployed (P0a pages, unchanged):
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543, /place/constantinople/1453,
  /lens/crisis/1349 live.
- **Next slice:** ⑦ — year compiler reproduces 1543 (rubric tie-or-beat). Golden chronicles
  load via `pipeline/src/fixtures.ts` (`loadGoldenChronicles`, full 16-field V1 entries);
  compiler output must diff green against `fixtures/dream/year-1543.json` via `diffJson`.
  Fetchers call `SnapshotCache.put` (pipeline/src/cache.ts).

## Conventions (established ①–⑥)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/). Extra: `check:loc`
  (I5; 894/8000), `check:perf` (I9; SKIP prints honest), `contracts` (CI fails on drift:
  `bun run contracts && git diff --exit-code CONTRACTS.md`). Pipeline harness CLI:
  `bun pipeline/src/cli.ts fixtures check`.
- Contracts (I4, one definition): packages/contracts/src/schemas.ts = Zod schemas + ARTIFACTS;
  src/index.ts = published types (z.infer) + closed-set consts, ZERO runtime zod — the web
  app imports types/consts only; never import `@palimpsest/contracts/schemas` from apps/web.
- Golden fixtures (I11): fixtures/golden/{chronicles,prose-cells}/ = frozen V1 bytes,
  biome-excluded, byte-identical to ../History Joice. Chronicle `content_checksum_sha256`
  pins the fetched SOURCE bytes (not the JSON file); internal pins verified by the loader
  (revision_id == source_ref.version, checksum pair). Prose cells: 8 files, 30 cells;
  `checks` objects carry the ⑧ gate calibrations. Dream fixtures (P0a) are the differential
  baselines — diffJson/mutation tests in pipeline/test/fixtures.test.ts.
- Cache: data/raw/ (gitignored); objects sharded by sha256 prefix, manifest.json maps
  sourceId:recordId → pinned revision. get(): null = not pinned, throw = digest drift.
  Single-writer per manifest.
- Dream fixtures are FROZEN: schema-locked via the three dream gates (which parse in CI) +
  quality gates. Fixture import in routes stays byte-cast; routes trust bytes the gates parse.
- Build: `bun run build` → apps/web/build. Deploy: `npx wrangler deploy` **from the shell**
  (snap-bun HOME override). Map frame: static/map/land-110m.svg — replaced by PMTiles at ⑩.
- Crisis grammar reference (I12): wash depth = duration (0.55/0.4/0.25), plum #6d2f78 + rim
  stroke, no SVG blur filters; glyphs: dashed epidemic ring / earthquake zigzag / hollow panic
  triangle / neutral dot. Renderer rule: ruler realm suppressed when the title contains it.
- Visual verification: puppeteer-core + system Chrome from /tmp/opencode/raster.

## Known issues

- Shell JS 138.9KB / 150KB (~11KB headroom). Route chunks inline fixture JSON.
- Doors point at /record/* and 404 (I3 by design until record pages, P1); svelte.config
  `handleHttpError` suppresses exactly that prefix — delete once records ship.
- Gennadius blurb drifts past the 29 May 1453 moment frame — owner-accepted at ⑤; revisit at
  the P1 place-compiler pass.
- Short-field quality floors dropped at ⑤ — ⑦/⑧ compiler gates must reinstate real floors
  (the golden prose cells' `checks` objects are the calibration reference).
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨
  writes its own prefix; clearing V1 keys is an owner call. `wrangler r2 object` needs
  `--remote` inside the repo (miniflare default).
- Perf budgets (I9): four SKIP-stubbed; must be real CI numbers by P1 ⑩–⑬.
- CI workflow never exercised (no remote run yet).

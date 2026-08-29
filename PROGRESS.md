# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0b in progress (⑦ closed 2026-08-29). Deployed (P0a pages, unchanged):
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543, /place/constantinople/1453,
  /lens/crisis/1349 live. The year compiler's output now diffs green against the /year/1543
  fixture the live page serves.
- **Next slice:** ⑧ — prose lane + gates on 1543 themes + fusion audit script. The pack input
  contract already exists (pipeline/src/compose/year.ts `YearProsePack`): the lane fills
  lede/throughlines/register texts under I7 gates; calibrate floors against the golden prose
  cells' `checks` objects (packages/llm is still an empty placeholder). **Delete or demote
  `loadYearProsePack` to test-only** — it is ⑦ scaffolding, never a second authoring path.

## Conventions (established ①–⑦)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/). Extra: `check:loc`
  (I5; 1375/8000), `check:perf` (I9; SKIP prints honest), `contracts` (CI fails on drift:
  `bun run contracts && git diff --exit-code CONTRACTS.md`). Pipeline harness CLI:
  `bun pipeline/src/cli.ts fixtures check` (now runs the real 1543 differential).
- Year compiler (pipeline/src/compose/year.ts): records (`GoldenChronicle`) + `YearProsePack`
  (approved prose + editorial composition) → `YearDossier`, schema-parsed. Threads' dates/names
  compile from chronicle records by subject-slug join; editorial hedges win; join misses must
  flag `editorialOnly`. Structure (lens grouping in contract order, ids, gates) is compiler-
  owned; within-lens sequence/selection/starring is editorial composition carried in the pack.
- Fetcher: pipeline/src/sources/wikipedia.ts `pinRevision` — host-allowlisted, UA header,
  redirect:error, size caps, digest verified before `SnapshotCache.put` (I6).
  `bun pipeline/src/cli.ts sources pin <year>` pins live; 1543's 10 revisions already in
  data/raw (digests match golden pins).
- Contracts (I4, one definition): packages/contracts/src/schemas.ts = Zod schemas + ARTIFACTS;
  src/index.ts = published types (z.infer) + closed-set consts, ZERO runtime zod — the web
  app imports types/consts only; never import `@palimpsest/contracts/schemas` from apps/web.
- Golden fixtures (I11): fixtures/golden/{chronicles,prose-cells}/ = frozen V1 bytes,
  biome-excluded. Chronicle `content_checksum_sha256` pins the fetched SOURCE bytes. Dream
  fixtures (P0a) are the differential baselines — now consumed by the compiler differential,
  not just loader checks.
- Cache: data/raw/ (gitignored); objects sharded by sha256 prefix, manifest.json maps
  sourceId:recordId → pinned revision. get(): null = not pinned, throw = digest drift.
  Single-writer per manifest.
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
- Thread identity joins are label-slug today (Gragn = editorialOnly); QID joins are P1 ⑭.
- Compiler prose floors (lede 200 / throughline 150 / register 60 / whyHere 10) are permissive
  minimums; ⑧ calibrates real floors from the golden prose cells' `checks` objects.
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨
  writes its own prefix; clearing V1 keys is an owner call. `wrangler r2 object` needs
  `--remote` inside the repo (miniflare default).
- Perf budgets (I9): four SKIP-stubbed; must be real CI numbers by P1 ⑩–⑬.
- CI workflow never exercised (no remote run yet).

# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0a COMPLETE (⑤ closed 2026-08-29). Deployed:
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543, /place/constantinople/1453,
  /lens/crisis/1349 live. P0b begins at ledger row ⑥.
- **Next slice:** ⑥ — pipeline scaffold + cache + fixture harness (golden chronicles load;
  diff green). Copy golden chronicles (−600, 1066, 1543) and the 8 reference prose cells from
  `../History Joice` into `fixtures/`; build the content-addressed cache; the dream fixtures
  become differential baselines.

## Conventions (established ①–⑤)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/). Extra: `check:loc`
  (I5), `check:perf` (I9; SKIP prints honest), `contracts` (regenerates CONTRACTS.md; CI
  fails on drift: `bun run contracts && git diff --exit-code CONTRACTS.md`).
- Contracts (I4, one definition): packages/contracts/src/schemas.ts = Zod schemas + ARTIFACTS;
  src/index.ts = published types (z.infer) + closed-set consts, ZERO runtime zod — the web
  app imports types/consts only; never import `@palimpsest/contracts/schemas` from apps/web
  (it would pull zod into the shell bundle; I9 headroom ~11KB).
- Dream fixtures are FROZEN: schema-locked via the three dream gates (which parse in CI) +
  quality gates. Fixture import in routes stays byte-cast; routes trust bytes the gates parse.
- Build: `bun run build` → apps/web/build. Deploy: `npx wrangler deploy` **from the shell**
  (snap-bun HOME override). Map frame: static/map/land-110m.svg (NE 110m, equirectangular
  lon −180..180 / lat −56..88, viewBox 1000×400) — replaced by PMTiles at ⑩.
- Crisis grammar reference (I12): wash depth = duration (0.55/0.4/0.25 = 1347–48/1348/1349),
  plum #6d2f78 + rim stroke, no SVG blur filters; glyphs: dashed epidemic ring / earthquake
  zigzag / hollow panic triangle / neutral dot. Renderer rule: ruler realm suppressed when
  the title contains it.
- Visual verification: puppeteer-core + system Chrome from /tmp/opencode/raster (screenshots
  of live pages); librsvg rasters need a `:where()` CSS shim before being trusted (LEARNINGS).

## Known issues

- Shell JS 138.9KB / 150KB (~11KB headroom). Route chunks inline fixture JSON.
- Doors point at /record/* and 404 (I3 by design until record pages, P1); svelte.config
  `handleHttpError` suppresses exactly that prefix — delete once records ship.
- Gennadius blurb ("installed as patriarch in January 1454") drifts past the 29 May 1453
  moment frame — owner-accepted at the ⑤ read; revisit at the P1 place-compiler pass.
- Short-field quality floors (title > 3 chars etc.) were dropped at ⑤ with schema min(1)
  taking over only the empty case — P0b compiler gates must reinstate real floors.
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨
  writes its own prefix; clearing V1 keys is an owner call. `wrangler r2 object` needs
  `--remote` inside the repo (miniflare default).
- Perf budgets (I9): four SKIP-stubbed; must be real CI numbers by P1 ⑩–⑬.
- CI workflow never exercised (no remote run yet).

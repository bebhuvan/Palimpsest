# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0a — render the dream. Slices ①–② done (② on 2026-08-29). Deployed:
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543 live.
- **Next slice:** ledger row ③ — dream sidebar (Constantinople 1453): lede + moment strip +
  delta mock + people constellation.
- **After ③:** ④ one lens treatment (Crisis 1349 extent wash) on a static map snapshot; then
  ⑤ owner rubric read → freeze dream pages as fixtures, derive CONTRACTS.md + Zod from shapes.

## Conventions (established ①, extended ②)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/).
- svelte-check added at ② — Svelte script blocks are type-checked; biome still excludes .svelte
  (2.5.11 parses scripts but can't see template usage → false positives).
- Extra gates: `bun run check:loc` (I5; counts src code, not tests — interpretation recorded in
  CHANGELOG ②) and `bun run check:perf` (I9; unmeasurable budgets print SKIP, don't fail).
- Build: `bun run build` (vite build → apps/web/build). Deploy: `npx wrangler deploy` **from the
  shell** — `bun run deploy` breaks (snap-bun HOME override). CI runs install → check → loc → build → perf.
- Layout: apps/web (SvelteKit static, Svelte 5 runes), packages/contracts (YearDossier shape),
  packages/llm (empty), pipeline/src/cli.ts (stub), worker/ (assets + /data/* from R2), fixtures/dream/.
- Fixture import path: routes use relative `../../../../../..` to fixtures/ — the frozen bytes are
  the source; apps/web tsconfig needs resolveJsonModule (set).
- YearDossier shape: types in packages/contracts (one definition per family, I4); byte-level cast
  at the route until Zod lands at ⑤. Places vs born/died split: `when` required only for born/died
  (enforced by test, not type — resolve at ⑤).

## Known issues

- Doors on /year/1543 point at /record/* and 404 (I3 by design until record pages exist, P1).
  svelte.config.js `handleHttpError` suppresses exactly that prefix — delete once records ship.
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨ writes
  its own prefix; clearing V1 keys is an owner call.
- `wrangler r2 object` inside the repo defaults to the local miniflare simulator — always `--remote`.
- Perf budgets (I9): four SKIP-stubbed until their surfaces exist; must be real CI numbers by P1 ⑩–⑬.
- Shell JS grew 79.4KB → 105.9KB at ② (year page JS is in the shared chunk); 44KB headroom left.
- Fixture facts (1541 Esztergom attempt, Toulon arrival month, Nice "first time" superlative)
  were softened/flagged by review; owner does a final factual pass at the ⑤ rubric read.

## Fixture debt (must exist before P0b ⑥)

- Copy golden chronicles (−600, 1066, 1543) and the 8 reference prose cells from `../History Joice`
  into `fixtures/`; dream pages from P0a ⑤ freeze here too.

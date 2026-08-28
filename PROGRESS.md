# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0a — render the dream. Slice ① done (2026-08-28). Deployed: https://palimpsest.r-bhuvanesh2007.workers.dev
- **Next slice:** ledger row ② — dream `/year/1543` from hand-assembled fixture JSON (type-driven
  layout, register, threads). Hand-build from real fixture bytes; no pipeline yet.
- **Before ②:** the first session's fixture debt note still applies (below). The dream pages
  freeze as fixtures at ⑤, which is also when CONTRACTS.md gets derived from their shapes.

## Conventions (established at ①)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web has its own) + `bun test` (bun test runner; pipeline/test/cli.test.ts).
- Extra gates: `bun run check:loc` (I5) and `bun run check:perf` (I9 — unmeasurable budgets print
  SKIP and don't fail; shell JS is measured on `apps/web/build/_app/immutable/**`).
- Build: `bun run build` (vite build → apps/web/build). Deploy: `npx wrangler deploy` **from the
  shell** — `bun run deploy` breaks on this machine because snap-bun overrides HOME for spawned
  processes so wrangler can't find the OAuth token. CI (.github/workflows/ci.yml) runs
  install → check → check:loc → build → check:perf.
- Layout: apps/web (SvelteKit static, adapter-static, Svelte 5), packages/contracts + packages/llm
  (empty placeholders), pipeline/src/cli.ts (stub), worker/index.ts (assets + /data/* from R2),
  wrangler.jsonc at root. fixtures/ arrives with ②/⑤; data/raw + data/builds gitignored.
- R2 key contract (worker): /data/<key>, decodeURIComponent'd, empty key or `..` → 400; missing
  object → fail-closed JSON 404 (I6). Keys are immutable once published — decide prefixes before ⑨.
- tsconfig gotcha: apps/web sets `"types": ["vite/client"]` or bun-types + vite import.meta clash.

## Known issues

- R2 bucket `palimpsest-data` already holds V1's data (~16.5k objects, 594MB, `v1/` key prefix).
  Untouched. Slice ⑨'s publish step writes under its own prefix; clearing V1 keys is an owner call.
- `wrangler r2 object put/get` run inside this repo defaults to a **local miniflare simulator**
  (no remote write!) — always pass `--remote`.
- Svelte files are not linted (Biome 2 doesn't process .svelte; no svelte-check). Decide whether to
  add svelte-check before the dream pages (②③④) grow real markup.
- Perf budgets (I9): map first paint, sidebar open, briefing JSON, per-era tileset are SKIP-stubbed
  until their surfaces exist; they must become real CI numbers by P1 ⑩–⑬.

## Fixture debt (must exist before P0b ⑥)

- Copy golden chronicles (−600, 1066, 1543) and the 8 reference prose cells from `../History Joice`
  into `fixtures/`; dream pages from P0a ⑤ freeze here too.

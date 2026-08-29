# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0a — render the dream. Slices ①–③ done (③ on 2026-08-29). Deployed:
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543 and /place/constantinople/1453 live.
- **Next slice:** ledger row ④ — one lens treatment (Crisis 1349 extent wash) on a static map
  snapshot. Do NOT build map machinery — a static snapshot gets the first lens grammar.
- **After ④:** ⑤ owner rubric read → freeze dream pages as fixtures, derive CONTRACTS.md + Zod
  from shapes.

## Conventions (established ①–③)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/).
- Extra gates: `bun run check:loc` (I5; counts src code, not tests — recorded in CHANGELOG ②)
  and `bun run check:perf` (I9; unmeasurable budgets print SKIP, don't fail).
- Build: `bun run build` (vite build → apps/web/build). Deploy: `npx wrangler deploy` **from the
  shell** — `bun run deploy` breaks (snap-bun HOME override). CI runs install → check → loc → build → perf.
- Layout: apps/web (SvelteKit static, Svelte 5 runes), packages/contracts (YearDossier +
  PlaceMomentSidebar shapes), packages/llm (empty), pipeline/src/cli.ts (stub), worker/ (assets +
  /data/* from R2), fixtures/dream/.
- Fixture import path: routes use relative `../` chains to fixtures/ — the frozen bytes are the
  source; apps/web tsconfig has resolveJsonModule. Byte-level cast at the route until Zod at ⑤.
- Sidebar shape (③): delta kinds + presence kinds are closed sets exported from contracts;
  constellation `domains` list is the closed set itself (fixture-supplied order); presence
  "died" means died *at the place* — deaths elsewhere use the blurb, not the kind.
- Biome exits 0 with "info" findings; only errors block. Don't chase infos unless new.

## Known issues

- Doors on /year/1543 and the sidebar point at /record/* and 404 (I3 by design until record
  pages exist, P1). svelte.config.js `handleHttpError` suppresses exactly that prefix — delete
  once records ship.
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨ writes
  its own prefix; clearing V1 keys is an owner call.
- `wrangler r2 object` inside the repo defaults to the local miniflare simulator — always `--remote`.
- Perf budgets (I9): four SKIP-stubbed until their surfaces exist; must be real CI numbers by P1 ⑩–⑬.
- Shell JS 105.9KB → ~121KB at ③ (sidebar JS joined the shared chunk); ~29KB headroom of 150KB.
- Fixture facts (1541 Esztergom attempt, Toulon arrival month, Nice "first time" superlative;
  ③'s Mehmed "nineteen" at accession, "seven weeks" siege, fleet "five days later") were
  softened/flagged by review; owner does a final factual pass at the ⑤ rubric read.
- Dream gates are fixture-only — no test catches a renderer regression (inherited from ②);
  renderer is covered by svelte-check + prerender success. Revisit if this survives past ⑤.

## Fixture debt (must exist before P0b ⑥)

- Copy golden chronicles (−600, 1066, 1543) and the 8 reference prose cells from `../History Joice`
  into `fixtures/`; dream pages from P0a ⑤ freeze here too.

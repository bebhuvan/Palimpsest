# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0a — render the dream. Slices ①–④ done (④ on 2026-08-29). Deployed:
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543, /place/constantinople/1453,
  /lens/crisis/1349 live.
- **Next slice:** ledger row ⑤ — owner rubric read → freeze dream pages as fixtures, derive
  CONTRACTS.md + Zod from their shapes. The owner reads all three pages against the 5-question
  rubric; agent then drafts Zod + CONTRACTS.md and freezes fixtures.
- **⑤ carries three queued decisions:** (1) `LensMapSnapshot`/`MAP_EVENT_KINDS` — "panic" is a
  deliberate 6th crisis kind beyond vision §4's five (Strasbourg massacre; I12 symbol set) —
  fold into a family or make the trade explicit (I4); (2) softened fixture facts from ③/④
  review (Esztergom attempt, Toulon month, Nice superlative, Mehmed's age, Baltic timing) get
  the owner's factual pass; (3) delete svelte.config handleHttpError allowance only when
  records ship (P1), not at ⑤.

## Conventions (established ①–④)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/).
- Extra gates: `bun run check:loc` (I5) and `bun run check:perf` (I9; unmeasurable budgets
  print SKIP). Build: `bun run build` → apps/web/build. Deploy: `npx wrangler deploy` **from
  the shell** (snap-bun HOME override breaks it under bun run). CI: install → check → loc →
  build → perf.
- Layout: apps/web (SvelteKit static, Svelte 5 runes; components in src/lib render whole
  pages from one fixture prop), packages/contracts (drafted types; Zod lands at ⑤),
  packages/llm (empty), pipeline/src/cli.ts (stub), worker/ (assets + /data/* from R2),
  fixtures/dream/.
- Fixture import: routes use relative `../` chains; byte-level cast until Zod at ⑤.
- Static map: apps/web/static/map/land-110m.svg (NE 110m @ pinned commit, equirectangular
  lon −180..180 / lat −56..88, viewBox 1000×400) — LensMap.svelte must match that frame.
  Replaced by PMTiles at P1 ⑩.
- Crisis grammar (the I12 reference): wash depth = duration (0.55/0.4/0.25 for first-struck
  1347–48/1348/1349), plum #6d2f78 + rim stroke, no SVG blur filters (renderer-unfaithful);
  glyphs: dashed epidemic ring / earthquake zigzag / hollow panic triangle / neutral dot.

## Known issues

- Shell JS 138.4KB / 150KB — headroom ~11.6KB. Route chunks inline their fixture JSON; each
  dream page costs ~5–8KB shared. Zod at ⑤ will add more; consider route-level code splitting
  or dynamic import before P0b stacks pages.
- Doors point at /record/* and 404 (I3 by design until record pages, P1); svelte.config
  `handleHttpError` suppresses exactly that prefix — delete once records ship.
- R2 bucket `palimpsest-data` holds V1's data (~16.5k objects, `v1/` prefix). Untouched; ⑨
  writes its own prefix; clearing V1 keys is an owner call.
- `wrangler r2 object` inside the repo defaults to the local miniflare simulator — always
  `--remote`.
- Perf budgets (I9): four SKIP-stubbed until their surfaces exist; must be real CI numbers by
  P1 ⑩–⑬.
- Dream gates are fixture-only; renderers are covered by svelte-check + prerender success.
  Visual verification is a composed-raster eyeball (librsvg drops `:where()` scoped CSS and
  misblurs group filters — shim before trusting it; see LEARNINGS).

## Fixture debt (must exist before P0b ⑥)

- Copy golden chronicles (−600, 1066, 1543) and the 8 reference prose cells from
  `../History Joice` into `fixtures/`; dream pages from P0a ⑤ freeze here too.

# CHANGELOG — append-only history

## 2026-08-28 — P0a ① — scaffold monorepo + Worker/R2 skeleton, deployed hello
- Bun workspaces monorepo: apps/web (SvelteKit static, adapter-static, Svelte 5, hello page),
  packages/contracts + packages/llm (empty placeholders per plan §4), pipeline/ (CLI stub +
  subprocess smoke tests), worker/ (app shell via assets binding; /data/* from R2 with
  fail-closed 404, 400 on empty/`..` keys), fixtures/ + data/ reserved.
- Gates: `bun run check` (biome + tsc + bun test), `bun run check:loc` (I5: 163/8000),
  `bun run check:perf` (I9: shell JS 79.4KB PASS vs 150KB; four budgets SKIP-stubbed honestly).
- CI workflow (install → check → loc → build → perf). GitHub Actions not yet exercised (no remote).
- Deployed: https://palimpsest.r-bhuvanesh2007.workers.dev — hello page 200; /data/* fail-closed
  verified live (404 missing, 400 bad key, object round-trip 200 then cleaned up).
- Decisions: Worker assets + R2 binding (V1 shape); /data/* key = decoded pathname, immutable-key
  contract to be fixed at ⑨. Biome over eslint for zero-config lint. bun test as runner.
- Review fixes (palimpsest-review): CI missing build before check:perf (blocker); duplicate title
  in app.html; shell-JS measurement widened to all _app/immutable JS; worker key decode + guards;
  dropped pipeline bin stub and inert biome-ignore.
- Deviations/quirks: snap-bun overrides HOME for spawned processes → `bun run deploy` can't find
  wrangler OAuth; deploy via shell `npx wrangler deploy`. `wrangler r2 object` inside the repo
  defaults to a local miniflare simulator — `--remote` required (cost a debugging detour).

## 2026-08-28 — pre-P0 — boot kit
- Wrote BUILD_PLAN.md (constitution: principles, invariants I1–I14, architecture, surfaces,
  phases P0a→P5 with pre-authorized degradations, scoreboard, execution protocol) from the
  adversarial review of the two prior versions and the owner's ground-up product rethink.
- Adapted the Harness skill system: generic engineering skills copied verbatim; project
  `palimpsest-session` / `palimpsest-review` written against this plan's invariants.
- AGENTS.md, PROGRESS.md, LEARNINGS.md (seeded from V1 and the salvage/v2 rewrite), docs-vision.md
  copied as the self-contained vision statement.

## 2026-08-28 — pre-P0 — repo moved + naming settled
- Repo moved to `V2 Palimpsest Rebuild/` (owner decision). Lineage: V1 = `../History Joice`;
  this repo = the V2 rebuild. The deleted in-repo rewrite is now always "the salvage/v2
  rewrite" in docs to avoid ambiguity; all "V3" mentions were renamed to this build.
- Session Ledger (BUILD_PLAN §12) added as the append-only source of truth; "start building"
  is now the owner's only standing instruction.

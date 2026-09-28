# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** RESHAPE (adopted 2026-09-28). R0 done: constitution + vision rewritten; lens and
  accuracy spike reported (data/spike-2026-09-28/, gitignored; summary in CHANGELOG).
- **Next slice:** R1 skeleton (layout, contracts, guardrail CI, thin CLI, agent runner,
  deletions).
- **Model access:** OpenCode Go paid balance exhausted 2026-09-28 (opencode-go/* fails with
  "insufficient funds"); opencode/*-free models work. Owner to top up or name another provider.
- **Live site:** frozen on the pre-reshape build b-20260921T065350Z-8043a6f7 (git tag
  `pre-reshape`), https://palimpsest.r-bhuvanesh2007.workers.dev — untouched until R6 cutover.
- **Open owner decisions:** buy a domain for the R2 custom-domain hosting (R4); pick the
  non-European R4 dossier pair; pick one of three R4 design directions.
- **Known issues carried from pre-reshape (to be resolved by the rewrite, not patched):**
  every /data and tile request runs through the Worker (free-plan 100k/day cap); shell JS at
  149,980/150,000; four prose lanes; 12 sidebars 9 Europe/US and 11/12 post-1880; GLM grader
  content-filters violence/death.

## Conventions

- Gate: `bun run check` (biome + tsc + svelte-check + `bun test`). Run it bare, check the exit
  code. Pre-reshape extras (`check:loc`, `check:perf`, `contracts`, `fixtures check`) are
  replaced in R1 by the I5 guardrails (dependency-cruiser, knip, jscpd) and I17.
- Cheap models: `opencode run -m <provider/model> "<prompt>"` works headless on this machine
  (verified 2026-09-28: opencode-go/deepseek-v4-flash, opencode/mimo-v2.6-flash-free,
  opencode/space-bunny-free, opencode/longcat-2.5-preview-free; full list via `opencode models`).
  Long runs: `setsid nohup … < /dev/null &`.
- Keys live in gitignored `.env` (`ZAI_API_KEY`, `OPENCODE_GO_KEY`); never echo them.
- Deploy (pre-reshape path, still valid for the frozen site): `publish sync` under snap-bun
  hits EACCES and prints ordered puts; run them from the shell with `--remote`, re-put
  `latest.json` alone last, then `npx wrangler deploy`. Run node CLIs under node, not bun.
- Old repo `../History Joice` (V1) is read-only reference; its 1543 expanded dossier and
  `src/lib/components/ExpandedYearReader.svelte` are the R4 design lineage.

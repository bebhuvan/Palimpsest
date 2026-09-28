# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** RESHAPE (adopted 2026-09-28). R0 + R1 done (constitution, spike, contracts, guardrail
  gate, agent runner). Spike reports: data/spike-2026-09-28/ (gitignored).
- **Next slice:** R2 foundations: vault (content-addressed cache), sources (Wikidata,
  Wikipedia all languages, Commons, Cliopatria, Glottolog, Reba/Chandler) rewritten and
  proven byte-identical against `fixtures/`, graph with date precision/calendar and
  region/era tags, fairness grid, map accuracy audit.
- **Model routing:** coding via `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash` (v4-flash is "access disabled"; v4-pro also works). Dossier prose
  (R3) via Space Bunny on OpenRouter (`OPENROUTER_API_KEY` in `.env`, verified; $250 limit,
  expires 2026-10-28), called directly over the chat-completions API. Free: opencode/*-free.
- **Live site:** frozen on the pre-reshape build b-20260921T065350Z-8043a6f7 (git tag
  `pre-reshape`), https://palimpsest.r-bhuvanesh2007.workers.dev — untouched until R6 cutover.
- **Open owner decisions:** buy a domain for the R2 custom-domain hosting (R4); pick the
  non-European R4 dossier pair; pick one of three R4 design directions.
- **Known issues carried from pre-reshape (to be resolved by the rewrite, not patched):**
  every /data and tile request runs through the Worker (free-plan 100k/day cap); shell JS at
  149,980/150,000; four prose lanes; 12 sidebars 9 Europe/US and 11/12 post-1880; GLM grader
  content-filters violence/death.

## Conventions

- Gate: `bun run check` = biome, strict tsc, dependency-cruiser (I17 layering, no deep imports,
  no cycles), knip (zero unused exports/files/deps), jscpd (zero clones), `bun test`. Run it
  bare and check the exit code. TypeScript stays on 5.x (7.x has no JS API for the tooling).
- Agents: `opencode run -m <provider/model>` works headless; `scripts/agent.sh` fences writer
  and reviewer with a gitignored per-worktree opencode.json (never weaken it: a reviewer once
  copied the repo into $HOME). Long runs: `setsid nohup … < /dev/null &`.
- Keys live in gitignored `.env` (`ZAI_API_KEY`, `OPENCODE_GO_KEY`, `OPENROUTER_API_KEY`);
  never echo them, never put them in commands or configs.
- The pre-reshape deploy path no longer exists in the tree (see tag `pre-reshape`); the next
  deploy is R4's, under a new Worker name so it cannot overwrite the live site by accident.
- Old repo `../History Joice` (V1) is read-only reference; its 1543 expanded dossier and
  `src/lib/components/ExpandedYearReader.svelte` are the R4 design lineage.

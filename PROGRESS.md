# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations in progress (ledger row ☐), R3 `packages/llm` and the R4 page built
  alongside (owner-approved). Owner decisions 2026-09-28 are in BUILD_PLAN (§8 five agents,
  §9 R4 beta scope, §6.6 multi-pass, §4.3 elastic dossiers + register, I2 floor 2,500/1,500,
  §6.5 nullable audit, §4.3 visual blocks and rulers panel).
- **Built (master green, 488 tests):** sources (Wikipedia paragraphs + nested items, title→QID,
  Wikidata fetch + year and decade discovery, infobox reader, datasets), graph (regions, fairness
  grid, border audit, year harvest with location chain, tagging, rulers route 1, specimen
  blocks), packets (full multilingual text, no truncation), llm (truth + quality gates, provider
  with upstream-error retries), prose (the scout: closed selection, bookkeeping in code, one
  story per thread), web (prerendered page with register). Contracts: elastic dossier, register,
  blocks (battle/work/discovery/treaty/disaster/reign), rulers panel, nullable audit.
- **Live 1543:** 1,141 candidates (220 decade-only); 79% located; scout plan 10 chapters /
  45 threads / register 147 with an opening across four continents; rulers found for 12 of 128
  polities (route 1). Europe dominates the candidates (~73%): fairness work in flight.
- **In flight:** `r2-fair-pool` (works located where made; pool budget shared by region),
  `r2-rulers-2` (offices that point at their polity + route-1 edge fixes).
- **Next:** the writer lane on scout plans (per-chapter packets → write → gates → audit by a
  different model → repair), block/rulers wiring into the compiler, the three design directions
  (with specimen-block glosses), beta deploy. Harvest follow-ups: filter concept/list items
  ("1543 in music", Islamic-calendar years); Cliopatria QID join issues (1543 Korea → Gojoseon).
- **Agent runner:** `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash`; `REVIEW_ONLY=1` re-reviews an existing worktree. Tickets in
  data/tickets/ (gitignored). Review diffs exclude fixtures and *.txt. After merging, run
  `bun install --frozen-lockfile` before the gate. Every source/harvest change gets a live
  run whose numbers the architect reads before merge.
- **Models:** prose — Space Bunny (OpenRouter, needs reasoning effort low), LongCat 2.5 and Mimo
  2.6 Flash (OpenCode Go, needs x-opencode-session); audit must be a different model
  (DeepSeek v4 Pro). Mimo on OpenCode Go spends its whole budget on hidden reasoning for large prompts (a 16k-token scout run returned nothing): cap its reasoning before using it there. Coding — DeepSeek writes, Mimo reviews. All free.
- **Live site:** frozen on `pre-reshape` until R6; the beta deploys under a new Worker name.
- **Overnight 2026-09-28 (owner asleep):** build only, NO deploy (owner said "Build only, don't deploy"); draw three design directions on the real 1543 dossier for the owner to pick; aim beta-ready (1543 end to end audited; place-era units if time).
- **Open owner decisions:** pick one of three design directions (when drawn); custom domain
  before public launch.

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

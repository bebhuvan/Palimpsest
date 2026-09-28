# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** RESHAPE (adopted 2026-09-28). R0 + R1 done (constitution, spike, contracts, guardrail
  gate, agent runner). Spike reports: data/spike-2026-09-28/ (gitignored).
- **Current slice:** R2 foundations, in progress (ledger row R2 still ☐). Merged on master
  (gate green, 139 tests): vault; Wikidata parse + fetch (live-verified, no maxlag on reads);
  polite HTTP client (serial per host, body timeouts, manual + allowlisted redirects); Wikipedia
  core-REST fetch + section/paragraph/link extraction in any language; pinned datasets
  (Cliopatria v0.2.0 13,380 polities, Glottolog CLDF v5.3 8,618 languages, Chandler v2 cities —
  real-data tests pass on master only, downloads live in data/downloads/).
- **In flight (agents, 2026-09-28 ~15:30):** `r2-datasets-fixes` (committed b357c08 in
  .worktrees/r2-datasets-fixes, awaiting Mimo review) and `r2-regions` (Natural Earth
  region locator with historian's overrides; writer still running). Check
  `data/agent-runs-<ticket>.log` for `gate:`/`review:` lines, read
  `data/agent-runs/<ticket>/review.md`, read the diff, merge with `--no-ff`, fix small review
  items directly, run real-data tests on master. Tickets: data/tickets/ (gitignored).
- **Next in R2:** harvest (candidate entities per year/place-era: year articles in several
  languages — note extraction keeps only <p>, year articles are mostly lists, so extraction
  must gain list items — plus Wikidata discovery; SPARQL for QIDs only, never dates),
  graph (entity store, kinds, dated relations, region/era tags), fairness grid, map accuracy
  audit, CLI commands. Then R3 prose lane, R4 first rendered dossiers.
- **Labor model (owner to choose):** proposed hybrid — Claude writes small/tricky/architectural
  code and fixes, agents write large well-specified modules, Mimo reviews everything
  (incl. Claude's code). Full delegation remains the default until the owner decides.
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

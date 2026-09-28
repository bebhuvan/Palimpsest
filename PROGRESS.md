# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations in progress (ledger row still ☐), with the R3 `packages/llm` port and
  the R4 dossier page running alongside (owner, 2026-09-28: five agents in parallel,
  dossiers-first beta on a new workers.dev Worker, R4 pairs Constantinople 1400–1450,
  Timbuktu 1300–1350, Vijayanagara 1500–1550; multi-pass lane for rich units, §6.6).
- **Merged on master (gate green, 270 tests; 3 LIVE-only skips):** vault, HTTP, Wikidata
  parse/fetch, Wikipedia fetch + extraction (paragraphs **and list items** with parent
  nesting; live-swept 29 articles, 13 languages), title→QID resolution (normalise, script
  conversion, redirects; 1,088 live titles), Wikidata year discovery (SPARQL with
  `hint:rangeSafe`, astronomical BCE window, Julian padding, articles-only; 1543 → 1,660,
  1950 → 87,931 items), pinned datasets (Cliopatria, Glottolog, Chandler, Natural Earth),
  region locator (historian's overrides, Russia/Hawaii splits), fairness grid (floor ≥ 1
  where sources exist), modern border audit (2020: 9.9% raw; 150 pts identity join, 167
  Greenland, ~61 to review incl. Mali "Mali Federation", UK "Kingdom of Great Britain").
- **In flight:** `r2-harvest-year` (writer), `r3-llm-gates` (re-review; its list rule must be
  changed before merge: count runs of ≥5 short segments, not commas — it flags verified
  prose), `r4-dossier-page` (writer). Queued: `r3-llm-provider` (after gates merges).
  Tickets in data/tickets/ (gitignored). Re-review a branch with `REVIEW_ONLY=1 scripts/agent.sh`.
- **Next:** harvest → packet builder (full untruncated articles; richness measured) → scout
  recall test per model → one-chapter lane end to end → writer bake-off (Space Bunny,
  LongCat 2.5, Mimo 2.6 Flash; DeepSeek v4 Pro audits) → three design directions on the
  R4 page for the owner → beta deploy. R2 also owes: historical border audit leg, identity.
- **Writer trial 2026-09-28** (data/bakeoff/2026-09-28-1543-science/, hand-checked): full
  184 KB packet → Space Bunny 0 hard errors (9.7 s), Mimo 0 (148 s under load); 36 KB packet
  → Space Bunny 1 reversal, LongCat ~4 unsupported/fused. Space Bunny needs
  `reasoning: {effort: "low"}` or returns empty. OpenCode Go needs `x-opencode-session`.
- **Live site:** frozen on `pre-reshape` (https://palimpsest.r-bhuvanesh2007.workers.dev) until
  R6; the beta deploys under a new Worker name.
- **Open owner decisions:** pick one of three R4 design directions (when drawn); custom domain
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

# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations + R3 lane + R4 page built together (owner-approved); ledger rows still ☐
  until the owner reads the beta. Master green: 570 tests (+ LIVE-only skips).
- **The lane runs end to end:** `bun pipeline/src/cli.ts year 1543` and
  `bun pipeline/src/cli.ts place <qid> <record-id> <band>` → harvest (year or place-era; concepts
  and anachronisms dropped; fair per-region pool) → scout (closed selection, bookkeeping in code) →
  writer (Space Bunny; multi-pass above 1.2M chars per pass) → mechanism sentences removed →
  audit + repair (DeepSeek v4 Pro, 8k budget) → blocks (infobox + Wikidata) and rulers (routes 1+2)
  → compile → `data/builds/dossiers/<unit>.json` + `.report.json`.
- **Web beta shell:** prerendered, 0 JS; blocks, rulers panel, register, front page, 404; doors
  jump to register notes (record pages later); `PALIMPSEST_DOSSIERS=<dir>` points the build at
  pipeline output; `wrangler.jsonc` = separate Worker "palimpsest-beta" (dry-run verified; the
  owner deploys: `npx wrangler deploy` after `bun run --cwd apps/web build`).
- **Overnight 2026-09-28 (owner asleep, "build only, don't deploy"):** runs for 1543 and
  Timbuktu 1301–1350, Constantinople 1401–1450, Vijayanagara (Hampi, Q26732) 1501–1550 — see
  `data/builds/run-*.log` and the reports. Three design directions drawn on real data:
  `data/scratch/design/{vellum,atlas,almanac}.html` + screenshots — **owner picks one**, then it is
  ported into the Svelte components (the page's classes already match the prototypes).
- **Known gaps:** Atlas map outline is 480 KB (must be simplified or cached if chosen); Vijayanagara's
  place harvest is thin (only the Hampi article: add the holding polities' history sections);
  rulers 33/121 in 1543 (Safavid, Songhai, Sur, Spain are gaps); Europe dominates year candidates
  (source skew); cross-chapter stitch pass for multi-pass chapters not built; record pages not built;
  Cliopatria join oddities (Korea label).
- **Agent runner:** `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash`; `REVIEW_ONLY=1` re-reviews. Tickets in data/tickets/. After merging,
  `bun install --frozen-lockfile` before the gate. Every source/harvest change gets a live run.
- **Models:** prose Space Bunny (OpenRouter, reasoning low); audit DeepSeek v4 Pro (OpenCode Go,
  x-opencode-session, give 8k tokens; `thinking:{type:"disabled"}` is honoured there); coding
  DeepSeek v4.1 Flash writes, Mimo 2.6 Flash reviews (reviews time out on big diffs: read them).
- **Live site:** frozen on `pre-reshape` until R6. **Open owner decisions:** the design direction;
  whether to deploy the beta; custom domain before public launch.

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

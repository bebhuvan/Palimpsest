# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations + R3 lane + R4 page built together (owner-approved); ledger rows still ☐
  until the owner reads the beta. Master green: 606 tests (+ LIVE-only skips).
- **All four beta dossiers audited (2026-10-11).** 1543: 633 sentences, 66 repaired, 0 lost;
  Constantinople 468/57/1; Vijayanagara 396/52/0; Timbuktu 258/53 (09-29). First-pass fusion
  5.1–10.5/100, still above the 4/100 tripwire (measured before repair).
- **Beta deployed (owner: workers.dev):** https://palimpsest-beta.r-bhuvanesh2007.workers.dev — build
  `PALIMPSEST_DOSSIERS=$PWD/data/builds/dossiers bun run --cwd apps/web build`, then `npx wrangler deploy`.
- **Next slice (needs owner go-ahead): R3 writer bake-off** (§8): space-bunny, step-5, longcat-2.5 on
  identical 1543 packets, DeepSeek v4 Pro grading; record fused/100, unsupported, repairs, wall time.
- **Pictures (2026-10-11):** Commons P18 images for classed register items; chapter strips, register
  thumbnails, born/died. Next visual: a build-time SVG "where it happened" map (71/79 of 1543 have points).
- **Flags (owner: keep, fix later):** `bun pipeline/src/cli.ts flags [name…]` lists sentences dropped
  unjudged (`ungraded`, `repair-lost`). Open: 4 in Vijayanagara, the Beijing note, refused by
  DeepSeek's content filter ("Content Exists Risk"; I15 regional loss). Fix later with a fallback auditor.
- **CLI:** `year <y>` | `place <qid> <record> <band>` → `data/builds/dossiers/<name>.{drafts,input,report}.json`
  + `<name>.json`; `resume`, `preview`, `recompile <name>` (seconds; adds images once), `flags`. The run stops when lost grades + repairs exceed 20%
  of sentences, or lost repairs exceed max(2, 20% of flagged). Probe the Go account before a batch.
- **Free models (verified 2026-10-11):** only `step-5-preview-free` and `longcat-2.5-preview-free` on Go
  (free, limited time, zero retention). Zen's free tier refuses API calls outside OpenCode (403).
- **Models:** writer `opencode-go/space-bunny` — **paid** on Go ($30/mo limit; OpenRouter withdrew the alpha);
  audit `opencode-go/deepseek-v4-pro` (x-opencode-session, 16k tokens). A new model needs a display
  name in `MODEL_NAMES` (compile/run.ts) or the compile stops. Checkpoints record their writer.
- **Design:** three directions on the real 1543 preview: `data/scratch/design/{vellum,atlas,almanac}.html`
  + `shot-*.png` — **owner picks one**, then it is ported into the Svelte components.
- **Known gaps:** In view openers can be weak; regional skew (1543 register 56/79 Europe); Wikidata
  makes Irene Gattilusio a "Byzantine emperor" 1399–1408; undated works (Ramayana, Tarikh al-Sudan)
  earn blocks; "Hampi" titles the Vijayanagara unit; `namaste` passed the concept filter; rulers gaps
  (Safavid, Songhai, Sur, Spain); record pages; cross-chapter stitch pass.
- **Agent runner:** `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash`. `REVIEW_ONLY=1` re-reviews. Every source/harvest change gets a live
  run. Commit before launching a run (code loads at launch).
- **Live site:** frozen on `pre-reshape` until R6. **Open owner decisions:** bake-off go-ahead
  (free writers); the design direction (later); custom domain before public launch.

## Conventions

- Gate: `bun run check` = biome, strict tsc, dependency-cruiser (I17 layering, no deep imports,
  no cycles), knip, jscpd, `bun test`. Run it in the foreground and chain `&& git commit`, never
  with a trailing `&`. TypeScript stays on 5.x (7.x has no JS API for the tooling).
- Scripted edits (python replace) must assert the old text matched.
- Long runs: `setsid nohup bun pipeline/src/cli.ts … < /dev/null &`; logs in `data/scratch/logs/`.
  Snap bun has a private /tmp: scratch bun reads lives in gitignored `data/scratch/`.
- Agents: `opencode run -m <provider/model>` works headless; `scripts/agent.sh` fences writer
  and reviewer with a gitignored per-worktree opencode.json (never weaken it).
- Keys live in gitignored `.env` (`ZAI_API_KEY`, `OPENCODE_GO_KEY`, `OPENROUTER_API_KEY`);
  never echo them, never put them in commands or configs.
- Old repo `../History Joice` (V1) is read-only reference; its 1543 expanded dossier and
  `src/lib/components/ExpandedYearReader.svelte` are the R4 design lineage.

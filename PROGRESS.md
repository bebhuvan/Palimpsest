# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations + R3 lane + R4 page built together (owner-approved); ledger rows still ☐
  until the owner reads the beta. Master green: 606 tests (+ LIVE-only skips).
- **All four beta dossiers audited (2026-10-11).** 1543: 633 sentences, 66 repaired, 0 lost;
  Constantinople 468/57/1; Vijayanagara 396/52/0; Timbuktu 258/53 (09-29). First-pass fusion
  5.1–10.5/100, still above the 4/100 tripwire (measured before repair).
- **Beta (build only, not deployed):** `PALIMPSEST_DOSSIERS=$PWD/data/builds/dossiers bun run
  --cwd apps/web build`; 4 pages 53–136 KB, 0 JS. Disclosure names drafter + repairer by display name.
- **Next slice (needs owner go-ahead): R3 writer bake-off** (BUILD_PLAN §8): space-bunny (Go),
  step-5-preview-free, longcat-2.5 on identical 1543 packets, DeepSeek v4 Pro grading; record
  fused/100, unsupported, repairs, wall time. Step 5 probed: correct JSON repair, ~5 s at low reasoning.
- **Open issue — grader content filter (I15):** DeepSeek's upstream refuses some China-politics
  sentences ("Content Exists Risk", HTTP 400): 4 Ming Beijing sentences in Vijayanagara went
  ungraded and were dropped. Systematic regional loss; needs a fallback auditor (owner picks; must
  differ from the writer). Also: a re-grade refused this way still counts as a lost repair.
- **CLI:** `year <y>` | `place <qid> <record> <band>` → `data/builds/dossiers/<name>.{drafts,input,report}.json`
  + `<name>.json`; `resume <name>` (audit onward), `preview <name>` (unaudited, marked),
  `recompile <name>` (compile only, seconds). The run stops when lost grades + repairs exceed 20%
  of sentences, or lost repairs exceed max(2, 20% of flagged). Probe the Go account before a batch.
- **Models:** writer `opencode-go/space-bunny` (OpenRouter withdrew the stealth alpha, HTTP 404);
  audit `opencode-go/deepseek-v4-pro` (x-opencode-session, 16k tokens). A new model needs a display
  name in `MODEL_NAMES` (compile/run.ts) or the compile stops. Checkpoints record their writer.
- **Design:** three directions on the real 1543 preview: `data/scratch/design/{vellum,atlas,almanac}.html`
  + `shot-*.png` — **owner picks one**, then it is ported into the Svelte components.
- **Known gaps:** In view openers can be weak; regional skew (1543 register 56/79 Europe); Wikidata
  makes Irene Gattilusio a "Byzantine emperor" 1399–1408; undated works (Ramayana, Tarikh al-Sudan)
  earn blocks; "Hampi" titles the Vijayanagara unit; `namaste` passed the concept filter; rulers gaps
  (Safavid, Songhai, Sur, Spain); record pages; cross-chapter stitch pass.
- **Coding-model trial:** branches `agent/trial-headings-*` kept, not merged (see CHANGELOG 09-29).
  Codex CLI cannot sandbox here (Ubuntu userns restriction).
- **Disk:** root disk ~99% (7 GB free); other projects' scratch in /tmp/claude-* is the bulk.
- **Agent runner:** `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash`. `REVIEW_ONLY=1` re-reviews. Every source/harvest change gets a live
  run. Commit before launching a run (code loads at launch).
- **Live site:** frozen on `pre-reshape` until R6. **Open owner decisions:** fallback auditor;
  bake-off go-ahead; the design direction; whether to deploy the beta; custom domain.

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

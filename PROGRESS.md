# PROGRESS — current state (rewrite each session; ≤50 lines; history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12; if this file disagrees, the ledger wins.
- **Phase:** R2 foundations + R3 lane + R4 page built together (owner-approved); ledger rows still ☐
  until the owner reads the beta. Master green: 591 tests (+ LIVE-only skips).
- **BLOCKER — OpenCode Go out of funds again (HTTP 402).** The audit now grades a paragraph per
  call (evidence sent once, 16k tokens). Audited so far: Timbuktu 1301–1350 clean (258 sentences,
  0 ungraded, 53 repaired, 10.5 fused/100). Constantinople and Vijayanagara compiled but their
  repairs were lost to the 402 (116 and 43 sentences dropped instead of fixed); 1543 stopped
  (229 ungraded). After a top-up: `bun pipeline/src/cli.ts resume <name>` for `year-1543`,
  `place-constantinople-1401-1450`, `place-vijayanagara-1501-1550`. A run now stops when ungraded
  plus repairs lost exceed 20%, so a dry account can no longer thin a dossier silently.
- **Beta (build only, not deployed):** `PALIMPSEST_DOSSIERS=$PWD/data/builds/dossiers bun run
  --cwd apps/web build`; pages 50–131 KB, 0 JS, 0 dead links; screenshots in `data/scratch/beta-shots/`.
  First-pass fusion across units 6.6–10.5/100 (was 16–29), still above the 4/100 tripwire.
- **Coding-model trial (one ticket, same brief):** Muse Spark 1.3 (13 min, cleanest headings,
  committed a formatting-red gate), DeepSeek v4.1 Flash (15 min, only green gate), GPT-6-Luna
  (10 min, best test, formatting-red). Branches `agent/trial-headings-*` kept, not merged.
  Codex CLI cannot sandbox here (Ubuntu userns restriction; needs an AppArmor profile).
- **Disk:** the root disk hit 100% (other projects' scratch in /tmp/claude-*, 7 GB); ~2 GB free.
- **CLI:** `year <y>` | `place <qid> <record> <band>` → `data/builds/dossiers/<name>.{drafts,input,report}.json`
  + `<name>.json`; `resume <name>` (audit onward), `preview <name>` (unaudited, marked),
  `recompile <name>` (compile only, seconds). A grader outage (>20% ungraded) stops before compiling.
- **Quality measured tonight:** writer house rules naming the grader's refusals cut Timbuktu's
  first-pass fusion 28.7 → 16.0/100 (grader fixed); the grader's "fused" now means an asserted
  relation, not facts listed together (calibrated on 25 read verdicts). Still above the 4/100
  tripwire: expect the first audited batch to halt; flagged sentences are in each report.
- **Design:** three directions on the real 1543 preview: `data/scratch/design/{vellum,atlas,almanac}.html`
  + `shot-*.png` — **owner picks one**, then it is ported into the Svelte components. The beta
  meanwhile uses a restrained baseline (blocks styled in app.css).
- **Known gaps:** In view openers can be weak ("The available sources give…"); regional skew (1543
  register 56/79 Europe); Wikidata error makes Irene Gattilusio a "Byzantine emperor" 1399–1408, and
  the overlap rule (latest start wins) shows her for 1401; undated works (Ramayana, Tarikh al-Sudan)
  still earn blocks; "Hampi" titles the Vijayanagara unit; `namaste` (a gesture) passed the concept
  filter; rulers gaps (Safavid, Songhai, Sur, Spain); record pages; cross-chapter stitch pass.
- **Agent runner:** `scripts/agent.sh <ticket> opencode-go/deepseek-v4.1-flash
  opencode-go/mimo-v2.6-flash` (needs OpenCode Go funds). `REVIEW_ONLY=1` re-reviews. Every
  source/harvest change gets a live run. Commit before launching a run (code loads at launch).
- **Models:** prose Space Bunny (OpenRouter, reasoning low; transient "upstream 502", now retried
  ~1 min); audit DeepSeek v4 Pro (OpenCode Go, x-opencode-session, 8k grade / 16k repair tokens).
- **Live site:** frozen on `pre-reshape` until R6. **Open owner decisions:** top up OpenCode Go;
  the design direction; whether to deploy the beta (previews or audited only); custom domain.

## Conventions

- Gate: `bun run check` = biome, strict tsc, dependency-cruiser (I17 layering, no deep imports,
  no cycles), knip, jscpd, `bun test`. Run it in the foreground and chain `&& git commit`, never
  with a trailing `&`. TypeScript stays on 5.x (7.x has no JS API for the tooling).
- Scripted edits (python replace) must assert the old text matched; one silently no-op'd tonight.
- Agents: `opencode run -m <provider/model>` works headless; `scripts/agent.sh` fences writer
  and reviewer with a gitignored per-worktree opencode.json (never weaken it).
- Keys live in gitignored `.env` (`ZAI_API_KEY`, `OPENCODE_GO_KEY`, `OPENROUTER_API_KEY`);
  never echo them, never put them in commands or configs.
- Old repo `../History Joice` (V1) is read-only reference; its 1543 expanded dossier and
  `src/lib/components/ExpandedYearReader.svelte` are the R4 design lineage.

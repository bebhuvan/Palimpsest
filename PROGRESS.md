# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only); if this file and
  the ledger disagree, the ledger wins.
- **Phase:** SP3 CLOSED (2026-09-19) — 297 gated standing lines adopted for the unwritten
  records (Muse Spark 1.3 via OpenCode Go's Responses wire), live on /record and in the 12
  briefings' constellations; v1 halted (4.1 fused/100), prompt v2 + re-run passed at 0.3/100.
  Release b-20260919T174039Z-3ef91b4d (pointer last), no worker deploy.
- **Next slices:** ① ㉘ who-walked-this-ground + today-in-time. ② SP4 narrative dossier pilot
  (owner-directed; the ledger row carries the spec — one place first, then the owner's rubric
  read). ③ ㉙ WHE/Wikisource; parked: ㉔ lens pick, the 14 audit-flagged cells call.
- **Known issues:**
  - Blurb coverage 297/395: 26 hedge refusals + 70 gateway failures (503/429/504) + 2 refused
    cells. Gap-fill is cheap now: `prose blurbs` skips doors already carrying the current
    prompt's `summaryLane`, then `prose audit` + `prose adopt`.
  - Adopted prose is committed input; the run audit is per-run and `laneAudits.blurbs` is not
    re-derived. Re-adopt without `places compile` desyncs sidebars from the scoreboard.
    `fixtures check` gates constellation blurbs against the decisions (109 verified); lede
    prose still has no offline gate beyond `places compile`.
  - Trial-gateway terms: Muse Contributor trains on prompts/outputs (public Wikipedia evidence
    only, no ZDR); omen-alpha undocumented. Key in gitignored `.env`; model/base-url/headers
    stay per-command env, never defaults.
  - **OHM:** `tiles build` requires cached raw extracts (gitignored data/raw, 483.6MB; a fresh
    clone must `ohm acquire --refresh`); parser residuals (inner-ring holes, greedy rings, open
    ends) ride the manifest skip accounting; Overpass under-fetches month-precision BCE.
  - Walk lines are human editorial beyond the closed world (LEARNINGS 2026-09-19);
    `verifyBuild` re-checks walk closure, not derived names; `publish verify` on pre-㉗ builds
    fails (walk index required); /explore's featured trail is computed per page load.
  - Unmeasured I9 budgets (map first paint, sidebar open, briefing JSON); lazy maplibre in a
    non-map route escapes perf; BC-vs-BCE split outside briefing sections.
  - briefingProblems doesn't reject year-0 event dates or duplicate qids; identity P1584-only;
    corpus gaps; search overlay aria-modal without focus trap; two doors share Q160077; 6
    identity-null doors; tiles not client-checksummed; CI never exercises the tiles gate; R2
    accumulates superseded builds; elsewhere co-presence lacks alive-at-moment anchors (㉖).

## Conventions (established ①–SP3)

- Gate: `bun run check` = biome + tsc (+ web svelte-check) + `bun test` (561). Run it BARE and
  check the exit code. Extras: `check:loc` (12028/12100), `check:perf` (after `bun run build`),
  `contracts` (9), `fixtures check` (differentials + OHM lock + walk closure + standing lines).
- Commands: `places acquire|records|compile` / `prose year|blurbs|adopt|audit|place` /
  `publish build|verify|sync` / `tiles build|sync` / `ohm acquire [--refresh]`.
- Deploy: publish sync (439 puts, latest.json last; run unconfined with Node ≥22 when snap-bun
  prints them) → `npx wrangler deploy` only when worker/shell changed. The R2 API throttles long
  syncs — re-run to finish (keys are immutable/idempotent).
- Free-model recipe (owner-directed): key `.env`; per-command env `PROSE_LLM_API_KEY=$OPENCODE_GO_KEY
  PROSE_LLM_BASE_URL=https://opencode.ai/zen/go/v1 PROSE_LLM_MODEL=muse-spark-1.3-contributor
  PROSE_LLM_PROTOCOL=responses PROSE_LLM_HEADERS='{"x-opencode-session":"<uuid>","User-Agent":"palimpsest-lane/1.0"}'`.
  The audit grader stays GLM (a different model, I8). Curated content: committed fixtures, owner
  reviews the git diff, compiler/verify gates it.

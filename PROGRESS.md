# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only); if this file and
  the ledger disagree, the ledger wins.
- **Phase:** P4 — ㉘ CLOSED (2026-09-20): ground index (release-family artifact, 50 seats / 512
  evidence rows) + geolocate ground panel on **/map** (owner decision — the map is outside the
  I9 shell budget) + today-in-time on /explore. Release b-20260920T071341Z-c097fdbf (441 objects),
  worker d9505a1a; live CDP-verified with a Berlin geolocation override.
- **Next slices:** ① SP4 narrative dossier pilot (owner-directed; the ledger row carries the
  spec — one place first, then the owner's rubric read). ② ㉙ WHE/Wikisource; parked: ㉔ lens
  pick, the 14 audit-flagged cells call.
- **Known issues:**
  - `publish verify` now requires exactly one ground index (like the walk index): pre-㉘ builds
    fail verify; same for pre-㉗ walks.
  - Ground data limits: evidence is anchored at the 50 seats (no per-entity coordinates), event
    rows may postdate the seat's moment, UNESCO ships as a `person` row (pre-existing joins
    data), and 37 seats link their record page rather than a briefing.
  - R2 sync: the CLI's sequential puts take ~40 min under snap-bun (441 objects); parallel
    `xargs` runs finish fast but arm the pointer mid-run — always re-put `latest.json` last.
  - I9: shell 145,535/150,000 PASS; map runtime 1,083.4KB lazy; map first paint, sidebar open
    and briefing JSON budgets remain unmeasured SKIPs.
  - Blurb coverage 297/395: 26 hedge refusals + 70 gateway failures + 2 refused cells; gap-fill
    is cheap via `prose blurbs` (skips doors already carrying the current `summaryLane`), then
    `prose audit` + `prose adopt`.
  - Adopted prose is committed input; re-adopt without `places compile` desyncs sidebars from the
    scoreboard. `fixtures check` gates constellation blurbs (109) and the ground index offline;
    lede prose has no offline gate beyond `places compile`.
  - Trial-gateway terms: Muse Contributor trains on prompts/outputs (public Wikipedia evidence
    only, no ZDR); key in gitignored `.env`; model/base-url/headers stay per-command env.
  - **OHM:** `tiles build` requires cached raw extracts (gitignored data/raw, 483.6MB; a fresh
    clone must `ohm acquire --refresh`); parser residuals (inner-ring holes, greedy rings, open
    ends) ride the manifest skip accounting; Overpass under-fetches month-precision BCE.
  - Walk lines are human editorial beyond the closed world (LEARNINGS 2026-09-19); `verifyBuild`
    re-checks walk closure, not derived names; /explore's featured trail is computed per page load.
  - briefingProblems doesn't reject year-0 event dates or duplicate qids; identity P1584-only;
    corpus gaps; search overlay aria-modal without focus trap; two doors share Q160077; 6
    identity-null doors; tiles not client-checksummed; CI never exercises the tiles gate; R2
    accumulates superseded builds; elsewhere co-presence lacks alive-at-moment anchors (㉖).

## Conventions (established ①–㉘)

- Gate: `bun run check` = biome + tsc (+ web svelte-check) + `bun test` (597). Run it BARE and
  check the exit code. Extras: `check:loc` (12351/12450), `check:perf` (after `bun run build`),
  `contracts` (10), `fixtures check` (differentials + OHM lock + walk closure + ground index +
  standing lines).
- Commands: `places acquire|records|compile` / `prose year|blurbs|adopt|audit|place` /
  `publish build|verify|sync` / `tiles build|sync` / `ohm acquire [--refresh]`.
- Deploy: publish sync (sequential under snap-bun prints its 441 puts — run them unconfined;
  parallel runs must re-put latest.json last) → `npx wrangler deploy` when worker/shell changed.
- Free-model recipe (owner-directed): key `.env`; per-command env `PROSE_LLM_API_KEY=$OPENCODE_GO_KEY
  PROSE_LLM_BASE_URL=https://opencode.ai/zen/go/v1 PROSE_LLM_MODEL=muse-spark-1.3-contributor
  PROSE_LLM_PROTOCOL=responses PROSE_LLM_HEADERS='{"x-opencode-session":"<uuid>","User-Agent":"palimpsest-lane/1.0"}'`.
  The audit grader stays GLM (a different model, I8). Curated content: committed fixtures, owner
  reviews the git diff, compiler/verify gates it.

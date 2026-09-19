# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P4 ㉗ CLOSED (2026-09-19) — curated walks + serendipity landing live at `/explore`.
  The trail is the walk index: 10 human-pinned walks (65 steps; every step opens a published
  record, the 1543 dossier, or one of the 13 briefings), compiled inside `buildRelease` with
  display names DERIVED from the published artifacts; verify closes every step door (I3).
  Live: /explore + /map + /year/1543 + 13 briefings + 421 records + /lens/spike + search.
  Worker 1570a904; release b-20260919T043711Z-de963d07 (pointer armed last).
- **Next slices, in order:** ① ㉘ who-walked-this-ground + today-in-time. ② ㉙ WHE/Wikisource
  fetchers or a written deferral. Parked with owner: ㉔ lens pick (route grammars wait on it),
  the 14 audit-flagged cells call.
- **Known issues:**
  - Walk lines are human editorial (owner reviews via git diff); unlike model prose (I7) they
    may range beyond the release's closed world. Policy recorded in LEARNINGS 2026-09-19.
  - `verifyBuild` re-checks walk closure, not the derived names (compiler-only guarantee); a
    fully-forged manifest could rename a step. `publish verify` on pre-㉗ builds now fails
    (walk index required, like point layers and briefings).
  - `/explore`'s "today's trail" is computed per page load — a tab held over midnight keeps
    yesterday's pick until reload.
  - **OHM raw path (live build constraint):** `tiles build` hard-requires the lock's cached raw
    extracts (gitignored data/raw, 483.6MB); a fresh clone must `ohm acquire --refresh` (re-pin)
    or restore data/raw. Decide R2/raw hosting before the next fresh-clone build.
  - OHM parser residuals: inner-ring holes (1,586) dropped, greedy ring assembly, unparsable end
    dates ship open (all in the manifest skip accounting); Overpass's string comparison
    under-fetches month-precision BCE dates (the 13 committed extracts are unaffected).
  - Unmeasured I9 budgets: map first paint, sidebar open, briefing JSON (three honest SKIPs).
  - From ㉖: elsewhere co-presence without alive-at-moment anchors; a lazy maplibre import in a
    non-map route escapes the perf check; BC-vs-BCE format split outside briefing sections.
  - briefingProblems doesn't reject year-0 event dates or duplicate qids; identity is
    P1584-only (3 doors); corpus gaps persist; search overlay aria-modal without focus trap;
    two doors share Q160077; 6 identity-null doors; tiles not client-checksummed; CI never
    exercises the tiles gate; R2 accumulates superseded tilesets/builds.

## Conventions (established ①–㉗)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (546). Run it BARE and check the exit code. Extras:
  `check:loc` (11619/11650), `check:perf` (after `bun run build`; the per-tileset budget
  includes the OHM detail archive), `contracts` (9 artifacts), `fixtures check` (differentials
  + the OHM lock closure + the walk fixture's door closure).
- Commands: `places acquire|records|compile` / `prose place|audit` / `publish build|verify|sync`
  / `tiles build|sync` / `ohm acquire [--refresh]`.
- Deploy order: publish sync (latest.json last) → `npx wrangler deploy` when worker/shell
  changed → release pointer arms via sync. A raw sync under snap confinement prints the ordered
  wrangler puts; run them unconfined with Node ≥22 on PATH (parallelize the immutable objects,
  pointer strictly last). LLM: Z.ai glm-5.3-flash in gitignored `.env`.
- Curated content lives in committed fixtures (blurbs/identity in `fixtures/identity/`, walks in
  `fixtures/walks/`); the owner reviews it as a git diff, the compiler/verify gates it.

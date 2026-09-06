# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P4 ㉖ CLOSED (ledger row ㉖ ☑ 2026-09-06). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map + /year/1543 + 13 place briefings (Constantinople ⑲ + 12) + /record/<slug> + /lens/spike + search.
  NEW (㉖): every briefing carries §5.4 cross-place sections — "Nearby, in time and space" (≤800 km, ±25 y)
  and "Elsewhere at this moment" (≥1,000 km; spanning events at any anchor, born/died ties ±5 y; cap 6,
  honest-empty allowed). Re-published b-20260906T151727Z-4736d95d (437 artifacts); live-verified.
- **DECIDED (owner-delegated):** I5 9,800→10,250 for ㉖ + the review round + the I9 repair; measured
  accounting in scripts/check-loc.ts (10,209 at close). Owner may veto at review and demand cuts.
- **Next slices, in order:** ① ㉕ OHM bounded extracts — BLOCKED on a reachable OHM service (below);
  lands with its own I5 accounting (the dream-place deletion was already paid at the ship pass, 3b67abb —
  earlier "still owed" lines were stale). ② Owner call parked: 14 audit-flagged cells of the v6 run now
  exclude at compile (566ffa8 superseded ride-the-rate); flagged-cell exclusion + floor gates hold
  briefings at 13. ③ ㉗ trails + first 10 curated walks + serendipity landing (the ㉔ lens pick is also
  still parked with the owner).
- **㉖ review residuals:** elsewhere co-presence via alive-at-moment people deliberately not anchored
  (only spanning events + point ties; "Tesla is alive in 1930" implies presence we cannot pin); a lazy
  maplibre import in a NON-map route escapes the perf check (the old sniff's horizon, now guarded for
  the second-route case); BC-vs-BCE repo-wide format split remains outside the briefing sections (the
  artifact text and the section chips now agree on "BC").

## Conventions (established ①–㉖)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web = svelte-check + tsc) + `bun test` (466).
  Run it BARE and check the exit code. Extras: `check:loc` (10209/10250), `check:perf` (after `bun run build` — the shell
  number is graph-walked since ㉖), `contracts` (8 artifacts), `bun pipeline/src/cli.ts fixtures check` (CI — differentials
  for /year/1543, sidebar strips (byte-identical), cross sections (byte-identical, ⑲ included), entity graph, search closure,
  corpus, briefing inputs, compiled sidebars).
- Commands: `places acquire` / `places records` / `places compile` (also refreshes the ⑲ artifact's cross
  sections in place; dream sections byte-identical) / `prose place` / `prose audit <file>` (the run loader
  refuses halted runs AND stale prompt versions).
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (pointer last; the snap-confined
  CLI prints the ordered wrangler puts — run the printed script with Node ≥22 on PATH, e.g.
  `PATH="$HOME/.nvm/versions/node/v22.22.3/bin:$PATH" bash data/sync-commands.sh`) → `npx wrangler deploy` only
  when worker/shell changed, AFTER the new pointer is armed (the ㉖ renderer reads new-schema bytes; deploying the
  shell first would crash /place pages on the old artifacts). LLM: Z.ai glm-5.3-flash, key in gitignored `.env`.
- Gate word lists are data in packages/llm/src/lexicon.txt (verbatim, fail-closed). Delta strip (⑲), briefing inputs (⑱),
  jewel tier (⑰), corpus (⑯), search (⑮), points (㉓) unchanged — see CHANGELOG.

## Known issues

- **㉕ BLOCKED — no reachable OHM service from this environment (verified 2026-09-06, re-checked).**
  DNS fails for overpass/tiles.openhistoricalmap.org; the main site is a JS app. Unblock paths, owner's
  choice: (a) a working OHM endpoint or an extract file (.osm.pbf / GeoJSON) in the repo; (b) network/VPN
  that resolves OHM; (c) a scope substitution (different historical-geometry source). Machinery resumes
  when a source exists; ~200 LOC headroom is reserved under the 10,250 ceiling.
- Repetition/page-talk quality class rides the v6 prompt and assembly policy; the exit-test prose verdict
  (monaco-only) consumes whatever ships, so these are reader-facing.
- briefingProblems doesn't reject year-0 event dates or duplicate event qids per seat (the compiler drops
  year-0 silently); the compiled artifact's doorless siege entries ship as recorded; a crashed write can
  leave a `.tmp` (untracked).
- **Identity (⑳):** the Wikidata Pleiades family is P1584 + P2938 only (P1566/P1667 are GeoNames/Getty —
  live-verified twice); the P1584 reverse bridge is the whole bridge (3 doors); 5 narrative doors wait for
  owner search names via `identity decide`.
- Corpus gaps: person-band scarcity keeps several 54-door QIDs out; Hagia Sophia misses the structure band;
  HIV/AIDS ships as kind epidemic via Wikidata typing; kind `event` unreachable by band (deliberate);
  `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (content filter), hagia-sophia (hedge gate), battle-of-muros-bay
  (word bound). Blurb fetcher: no `redirects=1` (fail-safe).
- Search/overlay: overlay is aria-modal without a focus trap. Two doors share Q160077 (first-wins). 6 doors
  ship identity-null honestly. Sidebar-open <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩).
  Era switch ~5–10s cold. Maplibre 5.24 has no flat projection. CI never exercises the tiles gate. R2
  accumulates unreferenced superseded tilesets/builds.

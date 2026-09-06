# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P3 ship pass part 2 CLOSED (ledger row SP2 ☑ 2026-09-06). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map (scrubber + points + PolityPanel) + /year/1543 + /place/<slug>/<year> briefings + /record/<slug> + /lens/spike + search.- **SHIPPED (SP2):** the per-sentence lede lane (prompt v6) end to end — 215 gated sentences, **full-coverage audit PASS
  2.3 fused/100** (199 supported / 5 fused / 2 hedge_dropped / 9 unsupported; tripwire >4); the audit grades EVERY cell now
  (the "0/30" verdict was a subsample). `places compile`: **23 sidebars + Constantinople = 24 briefings**; zurich-1905 dropped
  honestly (duplicate sentence in its cells — the assembly refuses, never pads); athens--429 regenerated with BC formatting
  (e1724f6 had committed pre-BC bytes). Duplicate-sentence batch crash fixed (place skips, batch survives — regression-tested).
- **DECIDED (owner-delegated):** ㉔ lens = power-conflict; ledes = per-sentence; **I5 = 9,800** (this session: part 2 cost ≈ +264 net
  vs the +55 behind 9,700; accounting in scripts/check-loc.ts — owner may veto at review and demand cuts).
- **Next slices, in order:** ① ㉕ OHM bounded extracts — must land with the still-owed dream-place deletion or its own I5 accounting.
  ② Owner call parked: the 14 audit-flagged cells (5 fused, 9 unsupported at 2.3/100) ship under the RATE decision; per-cell
  exclusion at compile would drop them but sink several seats below the I2 floor. ③ P4 (㉖+).
- **SP2 review residuals (recorded, not fixed):** formatNegativeYears misses parenthesized "(-496)"; near-duplicate restatements
  pass the exact-match dedup; the run FORMAT string stayed v1 across prompt v5→v6 (the loader now pins promptVersion); search-index
  verify still can't prove place hrefs name real pages; assembleCompiledSidebar has no direct test (its gates do).

## Conventions (established ①–㉔)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web = svelte-check + tsc) + `bun test` (441).
  Run it BARE and check the exit code. Extras: `check:loc` (9784/9800), `check:perf` (after `bun run build`), `contracts` (8
  artifacts), `bun pipeline/src/cli.ts fixtures check` (CI — differentials for /year/1543, sidebar strips (byte-identical),
  entity graph, search closure, corpus, briefing inputs, compiled sidebars).
- Commands: `places acquire` / `places records` / `places compile` / `prose place` / `prose audit <file>` (place-sentence runs
  grade every cell; `--sample` applies only to year/blurb lanes; the run loader refuses halted runs AND stale prompt versions).
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (pointer last; unconfined) → `npx wrangler
  deploy` only when worker/shell changed (Node ≥22 via fnm). Prose lanes ship only on a passing full audit. LLM: Z.ai
  glm-5.3-flash, key in gitignored `.env`. Worker serves /data/* with Range (206); builds/* immutable.
- Gate word lists are data in packages/llm/src/lexicon.txt (verbatim, fail-closed). Delta strip (⑲), briefing inputs (⑱),
  jewel tier (⑰), corpus (⑯), search (⑮) unchanged — see CHANGELOG.

## Known issues

- **㉕ BLOCKED — no reachable OHM service from this environment (verified 2026-09-06).**
  DNS fails for overpass.openhistoricalmap.org and tiles.openhistoricalmap.org; the main
  openhistoricalmap.org site resolves but is a JS app whose tile/extract providers cannot be
  discovered statically. tile.openstreetmap.org resolves fine, so it is not general network
  loss. Unblock paths, owner's choice: (a) name/provide a working OHM endpoint or place an
  OHM extract file (.osm.pbf / GeoJSON) in the repo; (b) network/VPN access that resolves
  OHM's services; (c) a scope substitution (different historical-geometry source) — a scope
  change needing the owner. I5 headroom (~200 lines) is reserved; the machinery resumes the
  moment a source exists.

- **Repetition/page-talk quality class** rides the v6 prompt and assembly policy; the exit-test prose verdict (monaco-only —
  monaco has no doored people) consumes whatever ships, so these are reader-facing.
- briefingProblems doesn't reject year-0 event dates or duplicate event qids per seat (the compiler drops year-0 silently);
  work-completed dates a ranged structure at its start (unexercised); the compiled artifact's 1411/1422 siege entries ship
  doorless. A crashed write can leave a `.tmp` (untracked).
- **Identity (⑳):** the Wikidata Pleiades family is P1584 + P2938 only (P1566/P1667 are GeoNames/Getty — live-verified twice);
  the P1584 reverse bridge is the whole bridge (3 doors); 5 narrative doors wait for owner search names via `identity decide`.
- Corpus gaps: person-band scarcity keeps several 54-door QIDs out; Hagia Sophia misses the structure band; HIV/AIDS ships as
  kind epidemic via Wikidata typing; kind `event` unreachable by band (deliberate); `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (content filter), hagia-sophia (hedge gate), battle-of-muros-bay (word bound). Blurb
  fetcher: no `redirects=1` (fail-safe).
- Search/overlay: overlay is aria-modal without a focus trap. Two doors share Q160077 (first-wins deterministic). 6 doors ship
  identity-null honestly. Sidebar-open <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s cold.
  Maplibre 5.24 has no flat projection. Shell JS headroom ~2.5KB. CI never exercises the tiles gate. R2 accumulates unreferenced
  superseded tilesets/builds.

# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P3 underway (㉒ + ㉓ + ㉔ closed; P2 complete). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map (scrubber + points + PolityPanel) + /year/1543 + /place/constantinople/1453 (compiled) +
  /record/<slug> for all 54 doors + /lens/spike (owner pick recorded: power-conflict) + search.
- **DECIDED (owner-delegated "you decide", 2026-09-05):** (a) ㉔ lens pick → **power-conflict**;
  (b) I5 → **9,700**; (c) the lede lane rebuilds as **per-sentence generation + deterministic
  assembly** — BUILT this session (v5), run live, audit verdict: **HALT at 7 fused/100** (below).
- **Next slices, in order:** ① lane v6 = **row-scoped evidence** (each cell's packet is the place
  header + its own row, not the full packet — kills the cross-row join class mechanically; thin
  rows get richer: person rows carry their domain word, conflict rows carry "pinned to this
  place", lead rows already carry themselves) + the epithet rule; fresh run + audit. ② compile +
  release + repoint /place (audit-passing run required). ③ ㉕ (OHM extracts). Then P4.
- **V5 HALT ANALYSIS (2026-09-06, sample 100): 87 supported, 7 fused, 6 unsupported.** Four
  named classes, all new-scope artifacts of per-sentence cells: (1) thin-row epithet invention
  ×6 — a person row is name+dates+relation, so the model supplies "the climate activist"/"the
  Egyptian leader" from its own knowledge; (2) conflict-location attribution ×2 — the row never
  says "here", so "was the site of" is ungrounded; (3) cross-row joins ×4 — the cell's gate
  world is the FULL packet, so the model stitches its row to another packet fact ("one of four
  times the city changed hands"); (4) recast ×1. The gate, skip, and audit layers all fired
  correctly; nothing shipped (compile requires a passing audit, by construction).
- **V5 run facts:** 43 specs (6 skipped at spec time — monaco, ho-chi-minh-city, yerevan,
  sydney, macau, kyoto have no doored people), 211 sentences across 28 places shipped by the
  lane, 15 places skipped honestly (sub-floor: rome/prague/jerusalem hedge-heavy leads;
  tbilisi 147w, tokyo 142w, shanghai 143w near-misses — never padded). $0.1032 promo /
  1.206M+50.9k tokens, $0.00049/shipped sentence. Note: monaco has no doored people, so the
  ㉑ exit-test prose comparison (monaco + singapore vs V1) can only ever cover singapore.
- **Quality finding for the assembly policy (recorded, not fixed):** consecutive lead rows
  restate each other (Istanbul says "largest city" twice) — dedupe belongs in deterministic
  assembly, but the stop rule must then over-generate (floor + margin) or dedupe pushes places
  under the I2 floor. Person sentences drift into page-talk ("listed here", "commemorated on
  this page") — the mechanism lexicon doesn't own that class yet.
- **Record universe (ship pass part 2): DONE** — `places records` admitted 319 briefing people;
  373 records, every page door resolves inward (fixtures check green).
- **Review residuals (2026-09-06):** the stale-format run walk (cli loadLatestPassingPlaceLedeRun)
  is load-bearing — it correctly refuses the passing-audit-but-stale v4 run — but untested;
  person-row name forms come straight from the ⑱ briefing inputs, and one is name-ordered
  wrong ("Kuan Yew Lee") — a compile-time `includes(p.name)` near-miss, now load-bearing.

## Conventions (established ①–⑲)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (429). Run it BARE and check the exit code. Extra:
  `check:loc` (9650/9700), `check:perf` (run AFTER `bun run build`), `contracts` (8 artifacts),
  `bun pipeline/src/cli.ts fixtures check` (CI step — differentials for /year/1543, /place
  dream sidebar, compiled artifact byte-identity, entity-graph, search closure, corpus,
  briefing inputs).
- Commands: `places acquire` / `places records` / `places compile` / `prose place` /
  `prose audit <file>` (new run format: `palimpsest-place-sentence-run-v1`; the loader walks
  newest-first and skips halted AND stale-format runs fail-closed). Compilers: compose/year.ts,
  place.ts (+ compilePlaceDeltaStrip), entity.ts, search.ts, points.ts. Pack projections in
  fixtures.ts, HARNESS ONLY.
- **Lede lane v5 (halted):** one sentence per gated call (PLACE_SENTENCE_BOUNDS 8–45 words,
  gatePlaceSentence, momentAnchoringReasons widened to word-boundary, one-sentence contract),
  rows = first-4 lead sentences + doored people + conflicts in that order; stop rule: assembled
  ≥150 words AND ≥2 person sentences; a place under floor or with 0 doored people is skipped
  honestly; assembly order lead→people→conflicts by row index. I2 floor enforced at
  compile (compose/place gateLede) — never by padding a cell.
- **Delta strip (⑲), gate word lists are data (⑲), briefing inputs (⑱), jewel tier (⑰),
  corpus (⑯), search (⑮):** unchanged — see CHANGELOG for their shapes.
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (pointer last;
  unconfined) → `npx wrangler deploy` only when worker/shell changed (Node ≥22 via fnm). Prose
  lane: fresh gated run + audit PASS before any model prose ships. LLM: Z.ai glm-5.3-flash, key
  in gitignored `.env`. Worker serves /data/* with Range (206); builds/* immutable.

## Known issues

- **SHIP PASS IN FLIGHT — the lede lane is the remaining wall.** Machinery green (lane v5 +
  tests, 50-sidebar compile, place-briefing release family + verify, dynamic /place route,
  worker rewrite). The audit halt is the honest stop: three independent fail-closed layers
  (gates → skips, audit → halt, compile → no-ship) all worked. Unblock = the v6 design above;
  re-rolling the same prompt would game the tripwire and is forbidden.
- **Repetition/page-talk quality class** (see above) rides the v6 prompt and the assembly
  policy; the exit-test prose verdict consumes whatever ships, so these are reader-facing.
- briefingProblems doesn't reject year-0 event dates or duplicate event qids per seat (the
  compiler drops year-0 silently); work-completed dates a ranged structure at its start
  (unexercised); the compiled artifact's 1411/1422 siege entries ship doorless. A crashed write
  can leave a `.tmp` (untracked).
- **Identity (⑳):** the Wikidata Pleiades family is P1584 + P2938 only (P1566/P1667 are
  GeoNames/Getty — live-verified twice); the P1584 reverse bridge is the whole bridge (3
  doors); 5 narrative doors wait for owner search names via `identity decide`.
- Corpus gaps: person-band scarcity keeps several 54-door QIDs out; Hagia Sophia misses the
  structure band; HIV/AIDS ships as kind epidemic via Wikidata typing; kind `event` unreachable
  by band (deliberate); `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (content filter), hagia-sophia (hedge gate),
  battle-of-muros-bay (word bound). Blurb fetcher: no `redirects=1` (fail-safe).
- Search: verifyBuild can't prove a place href names an existing static page (until the repoint
  slice). Overlay is aria-modal without a focus trap. Two doors share Q160077 (first-wins
  deterministic; the sharing wants a decision). 6 doors ship identity-null honestly.
  Sidebar-open <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch
  ~5–10s cold. Maplibre 5.24 has no flat projection. Shell JS headroom ~2.5KB. CI never
  exercises the tiles gate. R2 accumulates unreferenced superseded tilesets/builds.

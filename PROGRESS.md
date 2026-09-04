# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P2 underway (⑱ closed 2026-09-04). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (dream bytes) + /record/<slug> for all 54 doors (20 with jewel-tier curated summaries) + search overlay.
- **Next slice:** ⑲ — delta-strip compiler + sidebar integration, consuming
  fixtures/places/briefing-inputs.json (⑱'s 50 seated places with dated people/events).
  Owner calls parked from ⑱: (a) era mix collapsed to modern 42/50 under the evidence-peak
  moment rule — accept evidence-first moments or re-anchor to founding eras before the
  ship pass; (b) the forced Constantinople seat is evidence-thin (1 person; famous people
  sit at Istanbul Q6097) — the compiled /place replacement of the frozen dream briefing
  will be thinner unless ⑲ merges the dream fixture or the seat repoints.

## Conventions (established ①–⑱)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (402). Run it BARE and check the exit code — piping
  through `tail` reports tail's exit code (cost a session once). Extra: `check:loc`
  (8599/8600 — ~1 line headroom; I5 raised to 8,600 at ⑱ owner-approved; the ship pass
  must delete the retired dream-place path), `check:perf` (shell 147.2KB PASS, ~2.8KB
  headroom; worst era 7.65MB PASS), `contracts` (8 artifacts; CI fails on drift).
  Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for /year/1543 AND
  /place/constantinople/1453 (I11) + entity-graph coverage + search-index closure + corpus
  honesty + briefing-inputs integrity + the gap report.
- Commands: `places acquire` (seat 50 + WDQS evidence → committed inputs; corpus-gates
  first, fails fast on shortfall BEFORE the joins walk, atomic temp+rename write).
  Compilers: compose/year.ts, place.ts, entity.ts (drafts+records; extractor here too),
  search.ts. Pack projections live in fixtures.ts, HARNESS ONLY.
- **Briefing inputs (⑱):** fixtures/places/briefing-inputs.json is a COMMITTED BUILD INPUT
  (git diff is the review surface), corpus-standing — not a sixth family (I4). Seats: era
  quotas 13/13/12/12 by inception; the forced dream door consumes its era. Moment rule:
  evidence peak (alive + conflicts/100 sitelinks, scored at boundary years, year 0
  skipped), ties → earliest; era follows the peak (drift reported in gapReport.eraMix).
  Briefable floor: coords + ≥5 people + ≥1 conflict + ≥3 delta candidates → 20/50 today;
  rulers dark everywhere (no source yet). biome excludes the fixtures dirs (committed data
  is gate-owned, not formatter-owned).
- **Jewel tier (⑰):** `EntityDecision.summary` in fixtures/identity/entity-decisions.json
  outranks the assembled join, schema-checked fail-closed; 20 seeded, owner curates via
  git diff toward ~200. **Blurb lane (⑰, held from release):** `prose blurbs` — one gated
  standing line per record; run file data/prose/blurbs-*.prose.json (gitignored). I13
  measured $0.00009/shipped cell. Ships only after the publish-time fail-closed retirement
  check exists (its own slice).
- **Corpus (⑯):** fixtures/corpus/entity-corpus.json COMMITTED BUILD INPUT; bands are
  maxima. **Search (⑮):** derived RELEASE-FAMILY artifact built inside `buildRelease`;
  SearchOverlay.svelte code-split. **Entities (⑭):** identity resolve|decide|status.
- Publish (I6 chain): `publish build <year>` (1543 only) → `publish verify` → `publish
  sync` (run printed puts unconfined; quote `--file` paths; pointer last) → `npx wrangler
  deploy` only when worker/shell changed. Prose lane: fresh gated run + audit PASS before
  any model prose ships (audit exit 2 = halt). LLM: Z.ai glm-5.3-flash, key in gitignored
  `.env`. Tiles: `tiles build` → verify → manifest LAST. Worker serves /data/* with Range
  (206); builds/* immutable; /record/* → SPA fallback shell.

## Known issues

- **⑱ owner calls parked (see Next slice).** Conflicts missing P582 count as active
  forever in the moment weight; the peak scores only at boundary years (a plateau starting
  pre-window lands late). A crashed write can leave `briefing-inputs.json.tmp` (untracked
  noise, never committed bytes).
- Corpus known gaps: person-band scarcity keeps several 54-door QIDs out; Hagia Sophia
  misses the structure band; HIV/AIDS ships as kind epidemic via Wikidata's typing; kind
  `event` unreachable by band (deliberate); `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (provider content filter), hagia-sophia (hedge
  gate), battle-of-muros-bay (word bound). Z.ai grader once returned unparseable JSON
  (transient). Blurb fetcher: no `redirects=1` — redirecting titles yield #REDIRECT bodies
  (fail-safe: skipped); curated titles are canonical today.
- Search: verifyBuild can't prove a place href names an existing static page (until the
  repoint slice). Overlay is aria-modal without a focus trap. I3 verify walks release
  artifacts only; /place + /lens door closure enforced at compile/fixtures-check time
  until place artifacts join the release.
- Two doors share Q160077 (revisit ⑲). 6 doors ship identity-null honestly. Sidebar-open
  <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s
  cold, covered by a notice. Maplibre 5.24 has no flat projection (mercator shipped).
- Shell JS headroom ~2.8KB — next slice adding shell bytes must delete first or split
  honestly. CI never exercises the tiles gate it appears to enforce. R2 accumulates
  unreferenced superseded tilesets/builds.

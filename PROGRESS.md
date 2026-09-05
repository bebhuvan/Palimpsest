# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P3 underway (㉒ closed 2026-09-04; P2 complete — exit decision: no re-base).
  Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (COMPILED sidebar: dream prose + real delta strip since 1403) + /record/<slug> for all 54 doors
  (20 with jewel-tier curated summaries) + search overlay.
- **Next slice:** ship pass part 2 (append its ledger row when it lands) — extend the record
  universe to place-evidence people so briefing subjects resolve inward (I3): the 50 committed
  sidebars are pages in the ⑭ sense and can draft records for their people (qids already
  carried by the briefing inputs; decisions entries mechanically derivable), after which
  `places compile` + the release + the dynamic /place route complete the pass. ㉓ (point
  layers) follows — its I5 room comes from the same raise. ㉔ (lens spike) remains owner-pick
  work. Then: P3 ㉕, P4.
  Owner calls parked for the place-briefing ship pass (owner-gated since ⑬): (a) era mix
  collapsed to modern 42/50 under the evidence-peak moment rule; (b) the 49 non-dream places'
  full sidebars need the lede prose lane (fresh FULL-gate run + audit) before any page ships —
  the exit test's prose verdict rides it, and its cheapest fulfillment is compiling Monaco +
  Singapore (the 2 entities shared with V1's staged dossiers) for a real same-entity prose
  comparison.
- **Wars-in-progress (㉒):** `compileWarsInProgress` — spanning windows only (start ≤ y ≤ end,
  both carried); missing P582 = unknown, never ongoing; parties dark. The evidence view is a
  LOWER BOUND by construction. I5 sits at exactly 8600/8600 — the next pipeline growth must
  land with the ship-pass dream-place deletion (the last word list already moved to
  lexicon.txt).

## Conventions (established ①–⑲)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (415). Run it BARE and check the exit code — piping
  through `tail` reports tail's exit code. Extra: `check:loc` (8599/8600 — 1 line headroom;
  I5 raised to 8,600 at ⑱ owner-approved; ship pass must delete the retired dream-place
  path), `check:perf` (shell 147,479B PASS, ~2.5KB headroom; worst era 7.65MB PASS — run
  AFTER `bun run build` or it measures stale bytes), `contracts` (8 artifacts; CI fails on
  drift). Harness: `bun pipeline/src/cli.ts fixtures check` (also a CI step now) —
  differentials for /year/1543, /place dream (I11), AND the compiled sidebar artifact
  (byte-identical recompile + non-strip sections dream-equal) + entity-graph coverage +
  search-index closure + corpus + briefing-inputs integrity.
- Commands: `places acquire` (⑱: seat 50 + WDQS evidence → committed inputs) and `places
  compile` (⑲: recompile the /place sidebar artifact from dream pack + committed joins;
  atomic write; `git diff` is the review surface). Compilers: compose/year.ts, place.ts
  (+ compilePlaceDeltaStrip ⑲), entity.ts, search.ts. Pack projections live in fixtures.ts,
  HARNESS ONLY.
- **Delta strip (⑲):** assembled only — conflict-open→war-begun, carried-over end→war-ended,
  work/structure→work-completed; people never emit; editorial wins (year,kind); spans hold
  at the moment; I1 floor or honest refusal; unresolved qids ship doorless. Windows:
  since = moment−50. Doors resolve identity.qid→record, first-in-canonical-order wins on a
  shared qid (Q160077 today).
- **Gate word lists are data (⑲):** packages/llm/src/lexicon.txt (function words, denied/
  mechanism phrases, fusion tells — VERBATIM entries, the markers' space-padding is
  semantic) loaded through parseLexicon (fail-closed: dup/empty/section-less throw; counts
  pinned in tests). Don't re-add lists as TS arrays.
- **Briefing inputs (⑱):** fixtures/places/briefing-inputs.json COMMITTED BUILD INPUT; seats
  13/13/12/12 by inception + forced Constantinople; moment = evidence peak (era follows the
  peak, drift reported); briefable floor → 20/50; rulers dark everywhere. **Jewel tier (⑰):**
  EntityDecision.summary outranks the assembled join. **Blurb lane (⑰, held from release):**
  ships only after the publish-time fail-closed retirement check exists. **Corpus (⑯):**
  committed build input; bands are maxima. **Search (⑮):** derived release artifact built
  inside buildRelease.
- Publish (I6 chain): `publish build <year>` (1543 only) → `publish verify` → `publish sync`
  (run printed puts unconfined; quote `--file` paths; pointer last) → `npx wrangler deploy`
  only when worker/shell changed — wrangler needs Node ≥22 (fnm: PATH via
  ~/.local/share/fnm/node-versions/v22.21.1). Prose lane: fresh gated run + audit PASS
  before any model prose ships. LLM: Z.ai glm-5.3-flash, key in gitignored `.env`. Worker
  serves /data/* with Range (206); builds/* immutable; /record/* → SPA fallback shell.

## Known issues

- **SHIP PASS IN FLIGHT — TWO walls found, both structural.** The machinery is built and
  green (place-lede lane v1→v4 + tests, 50-sidebar compile, place-briefing release family +
  verify, dynamic /place route, worker rewrite; commits 3b67abb + db3bbde + this one).
  WALL 1 — the I8 audit: v1 20 → v2 10 → v3 6.7 → v4's FIRST run passed at 3.3, but two
  further v4 runs halted at 16.7 and 10 — the pass was an outlier, not a calibration. The
  lede lane at 150–260 words + this model class is stochastically unreliable: ~70–80% of
  ledes carry at least one bridged sentence, and re-rolling until a lucky audit pass would
  game the tripwire, not clear it. The lane stays halted until a fix changes the ODDS
  (per-sentence generation with deterministic assembly, a stronger model, or an owner call
  on I8's applicability to long-form cells — the tripwire was calibrated on 12–60-word
  register lines). WALL 2 — the honest one the
  passing audit uncovered: a briefing's lede subjects must resolve inward to published
  records (I3), and the record universe (54 doors, drafted from the 1543 dream pages) does
  NOT cover the 50 places' evidence people — all 11 gate-passing ledes name zero doored
  subjects, so `places compile` honestly ships none. The v4 run: 11/49 cells passed all
  gates; 38 skipped honestly (fusion joins, hedge flattening, moment-year anchoring — the
  pre-gate works). Unblock: extend the record universe to place-evidence people (a ⑭-mechanism
  design decision: which pages draft them?) — owner-scale, changes the drafts pipeline; or
  ship briefings with unlinked ledes (requires relaxing I3 for place pages — NOT
  pre-authorized). The tripwire, the compile refusal, and I3 all worked as designed: three
  independent fail-closed layers, three honest stops.
- **㉓ BLOCKED by I5 The pass's machinery
  is built and green (place-lede lane v1→v3, 50-sidebar compile, place-briefing release family
  + verify, dynamic /place route, worker rewrite; WIP commit 3b67abb + v3). Three live runs:
  20 → 10 → 6.7 fused/100 (tripwire 4) — converging, still halted. Residual class: literary
  inference at lede length ("the streets carry the marks of its past", "was the setting of that
  founding") — the ⑬a coordination-fusion residual reborn at 150–260 words. Nothing ships
  (the compile refuses on the halt, by construction). Unblock: prompt v4 targeting
  characterization/scene-setting with a shorter cap (150–180), or the owner's call on the
  tripwire for long-form cells (weakening it is NOT pre-authorized). Until the lane passes,
  the 49 briefings, the exit test's prose verdict, and ㉓ all stay parked on this.
- **㉓ BLOCKED by I5 (8600/8600, zero headroom).** Entity point layers per lens need
  ~55–70 new pipeline/schema lines (a coords-bearing derived release artifact), and the
  build's only geolocated entities are the 50 seated briefing places — the corpus carries
  no coordinates at all (verified 2026-09-04: no lon/lat in entity-corpus.json, the records,
  or the year dossier). The ceiling's pre-authorized payment (deleting the retired
  dream-place path) belongs to the ship pass, which is owner-gated. Unblock paths, owner's
  choice: (a) authorize the ship pass — deletes the path, frees I5, AND unparks the lede
  lane that the ㉑ exit test's prose verdict rides; (b) raise I5 by a number you approve;
  (c) re-order ㉓ behind ㉔ (the lens spike is mostly apps/web + fixtures, outside the
  counted globs) — re-ordering is itself an owner call against the first-☐-row rule. Until
  then, unattended ticks hit this note and no-op.

- **Ship-pass owner calls parked (see Next slice).** briefingProblems doesn't reject year-0
  event dates or duplicate event qids per seat (the compiler drops year-0 silently — corrupt
  input hides); work-completed dates a ranged structure at its start (unexercised); the
  compiled artifact's 1411/1422 siege entries ship doorless (no records exist — fine until
  ⑳'s propose-queue pass might resolve them). A crashed write can leave a `.tmp` (untracked).
- **Identity (⑳):** the Wikidata Pleiades family is P1584 + P2938 only — the plan's
  "P1566/P1667" were GeoNames/Getty (live-verified, independently re-verified); no committed
  door asserts P2938, so the P1584 reverse bridge is the whole bridge (3 doors). The 5
  unresolved doors are narrative doors (prose-phrase draft names) — deterministic resolution
  cannot fire on them; the owner can supply editorial search names via `identity decide`.
- Corpus known gaps: person-band scarcity keeps several 54-door QIDs out; Hagia Sophia
  misses the structure band; HIV/AIDS ships as kind epidemic via Wikidata's typing; kind
  `event` unreachable by band (deliberate); `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (provider content filter), hagia-sophia (hedge gate),
  battle-of-muros-bay (word bound). Z.ai grader once returned unparseable JSON (transient).
  Blurb fetcher: no `redirects=1` — redirecting titles yield #REDIRECT bodies (fail-safe).
- Search: verifyBuild can't prove a place href names an existing static page (until the
  repoint slice). Overlay is aria-modal without a focus trap. I3 verify walks release
  artifacts only; /place + /lens door closure enforced at compile/fixtures-check time.
- Two doors share Q160077 (⑲ made the door map deterministic first-wins; the sharing itself
  still wants a decision). 6 doors ship identity-null honestly. Sidebar-open <200ms (I9) not
  CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s cold. Maplibre 5.24
  has no flat projection. Shell JS headroom ~2.5KB. CI never exercises the tiles gate. R2
  accumulates unreferenced superseded tilesets/builds.

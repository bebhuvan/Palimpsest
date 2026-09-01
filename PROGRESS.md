# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P2 underway (⑰ closed 2026-09-01). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (dream bytes) + /record/<slug> for all 54 doors (20 with jewel-tier curated summaries) + search overlay.
- **Next slice:** ⑱ — 50 place briefings across eras/regions + honest-gap audit. The corpus
  (fixtures/corpus/entity-corpus.json, 2,514 entities) is the input universe; the ⑰ blurb lane +
  measured cost is its prose economics baseline. Owner call still open (deferred from ⑬): the
  place-briefing ship pass — prose lede via a fresh FULL-gate run + audit, release family gains
  place artifacts, /place repoints at the compiled briefing, dream-sidebar gate retires.

## Conventions (established ①–⑰)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (375). Extra: `check:loc` (7900/8000 — 100 headroom),
  `check:perf` (shell JS 147.2KB PASS, ~2.8KB headroom; worst era 7.65MB PASS), `contracts`
  (CI fails on drift). Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for
  /year/1543 AND /place/constantinople/1453 (I11) + entity-graph coverage + search-index
  closure + corpus honesty.
- Compilers: compose/year.ts, place.ts, entity.ts (drafts+records; extractor here too), search.ts.
  Authorship split: pack = approved prose + selection; compiler = structure + gates, schema-parsed
  output. Pack projections live in fixtures.ts, HARNESS ONLY.
- **Jewel tier (⑰):** `EntityDecision.summary` in fixtures/identity/entity-decisions.json is the
  owner's curated standing line — it outranks the assembled join, schema-checked fail-closed.
  20 seeded (15 corpus-sitelink-ranked + 5 reader-central); owner curates via git diff toward ~200.
- **Blurb lane (⑰, held from release):** `prose blurbs` — one gated standing line per record from
  its fresh-pinned Wikipedia lead (lead-only packet, ≤12K chars), skipped-honestly on gate
  rejection. Run file data/prose/blurbs-*.prose.json (gitignored); `prose audit` auto-detects the
  run shape. I13 measured on the live batch: $0.00009/shipped cell promo ($0.0042/45 cells);
  prices verified 2026-09-01 (docs.z.ai, promo ends 09-09). Ships only after the publish-time
  fail-closed retirement check exists (its own slice).
- **Corpus (⑯):** `fixtures/corpus/entity-corpus.json` is a COMMITTED BUILD INPUT (git diff is the
  review surface) — not a sixth artifact family (I4). `corpus acquire` = live WDQS staircase walk;
  `corpus admit` = offline merge + weird-list join → committed file. Bands are maxima; 441 weird
  seats reserved (fixtures/corpus/weird-list.json).
- **Search (⑮):** derived RELEASE-FAMILY artifact (`search/index.json`, kind `search-index`) —
  built inside `buildRelease`; NOT a sixth family. Client: `SearchOverlay.svelte` code-split.
- **Entities (⑭):** `identity resolve|decide|status|p1584-acquire`.
- Publish (I6 chain): `publish build <year>` (1543 only) → `publish verify` → `publish sync`
  (snap-bun can't spawn wrangler — run the printed ordered puts unconfined; quote `--file` paths,
  they contain spaces; pointer last) → `npx wrangler deploy` only when worker/shell changed.
- Prose lane: `prose year 1543` → `prose audit data/prose/year-1543.prose.json` (exit 2 = halt).
  Any model prose shipped needs a FRESH gated run + audit PASS. LLM: Z.ai glm-5.3-flash, key in
  gitignored `.env`. Tiles: `tiles build` → verify → manifest LAST → `tiles sync`.
- Worker serves /data/* with Range support (206); builds/* immutable, latest.json + tiles manifest
  no-cache; /record/* → SPA fallback shell.

## Known issues

- Corpus known gaps: person-band scarcity keeps several 54-door QIDs out (Tokugawa Ieyasu,
  Francis I, Constantinople — ⑰ jewel ranking fell back to reader-central picks for 5 seats);
  Hagia Sophia misses the structure band; HIV/AIDS ships as kind epidemic via Wikidata's typing;
  kind `event` unreachable by band (deliberate); `wikibase:sitelinks` counts sister projects.
- ⑰ batch honest skips: constantine-xi (provider content filter), hagia-sophia (hedge gate),
  battle-of-muros-bay (word bound) — unshipped, not errors. Z.ai grader once returned unparseable
  JSON (transient; identical rerun passed) — audit has no retry.
- Blurb fetcher: no `redirects=1` on the MediaWiki resolve — a redirecting title yields a
  #REDIRECT body (fail-safe: gate-starved → skipped). Curated titles are canonical today.
- Search: verifyBuild can't prove a place href names an existing static page (until the repoint
  slice). Overlay is aria-modal without a focus trap.
- I3 verify walks release artifacts only; /place + /lens door closure enforced at
  compile/fixtures-check time until place artifacts join the release (repoint slice).
- Two doors share Q160077 (revisit ⑲). 6 doors ship identity-null honestly.
- Sidebar-open <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s
  cold, covered by a notice. Maplibre 5.24 has no flat projection (mercator shipped).
- Shell JS headroom ~2.8KB — next slice adding shell bytes must delete first or split honestly.
- CI never exercises the tiles gate it appears to enforce. R2 accumulates unreferenced superseded
  tilesets/builds.

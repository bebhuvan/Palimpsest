# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P2 underway (⑯ closed 2026-09-01). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (dream bytes) + /record/<slug> for all 54 doors + search overlay on every page.
- **Next slice:** ⑰ — blurb batch (cost measurement, I13) + jewel tier scaffold (first 20 curated
  records). The corpus (fixtures/corpus/entity-corpus.json, 2,514 entities) is the input universe.
  Owner call still open (deferred from ⑬): the place-briefing ship pass — prose lede via a fresh
  FULL-gate run + audit, release family gains place artifacts, /place repoints at the compiled
  briefing, dream-sidebar gate retires.

## Conventions (established ①–⑯)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (350). Extra: `check:loc` (7475/8000), `check:perf`
  (shell JS 147.2KB PASS — only ~2.8KB headroom; worst era 7.65MB PASS), `contracts` (CI fails on
  drift). Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for /year/1543 AND
  /place/constantinople/1453 (I11) + entity-graph coverage + search-index closure + corpus honesty.
- Compilers: compose/year.ts, place.ts, entity.ts (drafts+records; extractor here too), search.ts.
  Authorship split: pack = approved prose + selection; compiler = structure + gates, schema-parsed
  output. Pack projections live in fixtures.ts, HARNESS ONLY.
- **Corpus (⑯):** `fixtures/corpus/entity-corpus.json` is a COMMITTED BUILD INPUT (git diff is the
  review surface) — not a sixth artifact family (I4). `corpus acquire` = live WDQS staircase walk
  (sitelink values 500→40, batches of 3; ORDER BY sitelinks 504s); `corpus admit` = offline merge +
  weird-list join → committed file. Bands are maxima; the 15% quota reserves 450 seats for the
  owner's curated weird list (fixtures/corpus/weird-list.json — currently 9 seeds; owner curates
  onward via git diff). A snapshot from a failed band walk refuses to admit (failed_bands rides
  the envelope). Wikidata YEAR() → repo years (no year zero) shifted once in acquire.
- **Search (⑮):** the index is a derived RELEASE-FAMILY artifact (`search/index.json`, kind
  `search-index`) — built inside `buildRelease` from the release's own inputs; NOT a sixth family.
  verifyBuild: exactly one index, canonical order (lowercase-codepoint compare, never locale),
  no dup hrefs, record/year closure. Client: `SearchOverlay.svelte` code-split on first open.
- **Entities (⑭):** `fixtures/identity/entity-decisions.json` is a COMMITTED BUILD INPUT.
  `identity resolve|decide|status|p1584-acquire`.
- Publish (I6 chain): `publish build <year>` (1543 only) → `publish verify` → `publish sync`
  (snap-bun can't spawn wrangler — run the printed ordered puts unconfined; quote `--file` paths,
  they contain spaces; pointer last) → `npx wrangler deploy`.
- Prose lane: `prose year 1543` → `prose audit data/prose/year-1543.prose.json` (exit 2 = halt).
  Any model prose shipped needs a FRESH gated run + audit PASS. LLM: Z.ai glm-5.3-flash, key in
  gitignored `.env`. Tiles: `tiles build` → verify → manifest LAST → `tiles sync`.
- Worker serves /data/* with Range support (206); builds/* immutable, latest.json + tiles manifest
  no-cache; /record/* → SPA fallback shell.

## Known issues

- Corpus known gaps: Hagia Sophia (~190 sitelinks) misses the structure band (Wikidata's P31
  closure for it reaches none of the chosen roots) — recall gap, fix at next acquire or by hand;
  HIV/AIDS ships as kind epidemic via Wikidata's own typing (⑰/⑧ gates will need an override
  story); kind `event` is unreachable (no band owns it — battles ride conflict; deliberate, flag
  if wrong); `wikibase:sitelinks` counts sister projects, not just Wikipedias.
- Search: verifyBuild can't prove a place href names an existing static page (place pages aren't
  release artifacts until the repoint slice) — enforced at compile/fixtures-check time. Overlay is
  aria-modal without a focus trap (Escape works window-wide; arrows/enter from the input).
- I3 verify walks release artifacts only; /place + /lens static pages' door closure enforced at
  compile/fixtures-check time until place artifacts join the release (repoint slice).
- Two doors share Q160077 (revisit ⑲). 5 records ship identity-null honestly.
- Sidebar-open <200ms (I9) not CI-wired. Tiles NOT client-checksum-verified (⑩). Era switch ~5–10s
  cold, covered by a notice. Maplibre 5.24 has no flat projection (mercator shipped).
- Shell JS headroom ~2.8KB under the 150KB budget — next slice adding shell bytes must delete first
  or split honestly (map-runtime-style content detection).
- CI never exercises the tiles gate it appears to enforce. R2 accumulates unreferenced superseded
  tilesets/builds. wikipedia.ts fetcher duplicates fetchPinnedSource (~30 lines) — dedup next touch.
- ⑮ review ran as a fresh-context explore-scout adversarial pass; its 4 blockers were fixed +
  re-verified live. Full-reviewer pass optional: run it over the ⑮ diff before building on the
  search client.

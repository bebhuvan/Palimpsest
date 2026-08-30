# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P1 underway (⑮ closed 2026-08-30). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /map: banded scrubber + click → PolityPanel + /year/1543 (compiled release) + /place/constantinople/1453
  (dream bytes) + /record/<slug> for all 54 doors + **search overlay on every page** (`/` key or button).
- **Next slice:** ⑯ — admit ~3,000 entities incl. 15% weirdness quota (curated lists). Owner call still
  open (deferred from ⑬): the place-briefing ship pass — prose lede via a fresh FULL-gate run + audit,
  release family gains place artifacts, /place repoints at the compiled briefing, dream-sidebar gate retires.

## Conventions (established ①–⑮)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (311). Extra: `check:loc` (6486/8000), `check:perf`
  (shell JS 147.2KB PASS — only ~2.8KB headroom; worst era 7.65MB PASS), `contracts` (CI fails on
  drift). Harness: `bun pipeline/src/cli.ts fixtures check` — differentials for /year/1543 AND
  /place/constantinople/1453 (I11) + entity-graph coverage + search-index closure.
- Compilers: compose/year.ts, place.ts, entity.ts (drafts+records; extractor here too), search.ts.
  Authorship split: pack = approved prose + selection; compiler = structure + gates, schema-parsed
  output. Pack projections live in fixtures.ts, HARNESS ONLY.
- **Search (⑮):** the index is a derived RELEASE-FAMILY artifact (`search/index.json`, kind
  `search-index`) — built inside `buildRelease` from the release's own inputs; NOT a sixth family.
  places: [{href,title,detail}] is a buildRelease input (cli passes the frozen place briefing).
  verifyBuild: exactly one index, canonical order (lowercase-codepoint compare, never locale),
  no dup hrefs, record/year closure. Client: `SearchOverlay.svelte` code-split on first open;
  `loadSearchIndex()` memoizes per page load, failure un-memoizes (retry works).
- **Entities (⑭):** `fixtures/identity/entity-decisions.json` is a COMMITTED BUILD INPUT (git diff
  is the review surface). `identity resolve|decide|status|p1584-acquire`.
- Publish (I6 chain): `publish build <year>` (1543 only) → `publish verify` → `publish sync`
  (snap-bun can't spawn wrangler — run the printed ordered puts unconfined; quote `--file` paths,
  they contain spaces; pointer last) → `npx wrangler deploy`.
- Prose lane: `prose year 1543` → `prose audit data/prose/year-1543.prose.json` (exit 2 = halt).
  Any model prose shipped needs a FRESH gated run + audit PASS. LLM: Z.ai glm-5.3-flash, key in
  gitignored `.env`. Tiles: `tiles build` → verify → manifest LAST → `tiles sync`.
- Worker serves /data/* with Range support (206); builds/* immutable, latest.json + tiles manifest
  no-cache; /record/* → SPA fallback shell.

## Known issues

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
- ⑮ review ran as a fresh-context explore-scout adversarial pass (the general reviewer agent was
  network-dead all session); its 4 blockers were fixed + re-verified live. Full-reviewer pass
  optional: run it over the ⑮ diff before building on the search client.

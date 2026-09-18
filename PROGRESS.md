# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P3 ㉕a CLOSED (ledger row ㉕a ☑ 2026-09-18) — the OHM bounded-extract data half.
  ㉕'s "BLOCKED" note was a stale hostname, not the network: OHM's Overpass is
  **overpass-api.openhistoricalmap.org** (the old name is NXDOMAIN), live with same-day data.
  Live site unchanged: /map + /year/1543 + 13 briefings + /record + /lens/spike + search.
- **㉕a shipped:** `fixtures/ohm/extracts.json` pins 13 extracts (±25y moment windows, ~10km
  bbox) by OHM-db timestamp + sha256; raw 483.6MB in gitignored data/raw; the parser projects
  82,120 dated features (64,468 buildings / 9,391 roads / 2,985 rail / 214 boundaries / 27
  routes), honest skips (1,586 holes, 2,070 unnamed nodes, 2 unclosed rings). `ohm acquire` is
  cache-first and drift refuses unless `--refresh`; `fixtures check` recompiles the lock and
  closes it over the 13 shipped sidebars. 46 new tests; gate 512. No reader-visible bytes, no deploy.
- **DECIDED (owner-delegated):** I5 10,250→11,100 for ㉕a, measured 11,020 at close. The raise
  is ~2.6× the +300 estimate the session opened with — owner may veto and demand cuts.
- **Next slices, in order:** ① ㉕b detail layer — OHM PMTiles at z8+ (moment-windowed,
  scrubber-coupled) + map rendering; the parser/lock are ready, but decide where raw extracts
  live before a fresh-clone build (below). ② ㉗ trails + 10 curated walks + serendipity landing.
  Parked with owner: ㉔ lens pick (route grammar waits on it), the 14 audit-flagged cells call.
- **Known issues:**
  - **㉕b raw path:** the lock pins metadata only; raw bytes are cache-only. A fresh clone must
    `ohm acquire --refresh` (re-pin) or restore data/raw — decide R2/raw hosting before ㉕b.
  - **BCE month-precision query:** Overpass string-compares non-numeric values, so the ±25y
    `if:` under-fetches month-precision BCE dates (live A/B: "-0499-01-01" fails `< "-0402"`).
    The 13 committed extracts are unaffected (Athens is year-precision BCE); fix by filtering
    BCE windows after parse before any new BCE place ships.
  - **Inner rings dropped** (1,586 member holes) and greedy ring assembly may merge touching
    outers — ㉕b's renderer decides; skip/coverage counts stay session evidence, not lock pins.
  - From ㉖: elsewhere co-presence without alive-at-moment anchors; a lazy maplibre import in a
    non-map route escapes the perf check; BC-vs-BCE format split outside briefing sections.
  - briefingProblems doesn't reject year-0 event dates or duplicate qids; identity is
    P1584-only (3 doors); corpus gaps persist; search overlay aria-modal without focus trap;
    two doors share Q160077; 6 identity-null doors; sidebar-open I9 not CI-wired; tiles not
    client-checksummed; CI never exercises the tiles gate; R2 accumulates superseded builds.

## Conventions (established ①–㉕a)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (512). Run it BARE and check the exit code. Extras:
  `check:loc` (11020/11100), `check:perf` (after `bun run build`), `contracts` (8 artifacts),
  `bun pipeline/src/cli.ts fixtures check` (differentials + the OHM lock closure).
- Commands: `places acquire|records|compile` / `prose place|audit` / `publish build|verify|sync`
  / `tiles build|sync` / `ohm acquire [--refresh]` (cache-first; drift refuses; the lock diff is
  the review surface).
- Publish (I6 chain): `publish build <year>` → `publish verify` → `publish sync` (pointer last; the
  snap-confined CLI prints the ordered wrangler puts — run with Node ≥22 on PATH) → `npx wrangler
  deploy` only when worker/shell changed, AFTER the new pointer is armed. LLM: Z.ai glm-5.3-flash,
  key in gitignored `.env`. Gate word lists are data in packages/llm/src/lexicon.txt.

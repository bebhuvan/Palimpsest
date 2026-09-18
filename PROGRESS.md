# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P3 ㉕ CLOSED (rows ㉕a/㉕b ☑, ㉕ ☑ 2026-09-18) — OHM bounded extracts → zoom-detail
  layer live at z8+. Route geometry is pinned/parsed but stays dark per owner decision (its
  grammar waits on the ㉔ lens pick + ㉗). Live: /map + /year/1543 + 13 briefings + /record +
  /lens/spike + search; worker c3456264, tiles manifest re-armed last.
- **㉕b shipped:** `tiles/detail-295afcf1.pmtiles` (7.3MB, 81,906 features, z8-14) built from
  the 13 pinned extracts; features carry real spans + the place's ±25y window; 214 admin
  boundaries excluded (8.2M points; count + parser skips pinned in the manifest). Map detail
  layers are scrubber-coupled (span AND window), drawn above polities with points topmost.
  Live CDP: Constantinople 1543→0 / 1453→11; London 1543→0 / 1882→6,699. I9 measurable budgets
  pass (shell 140,594; worst tileset 7,691,359 incl. detail), three honest SKIPs.
- **DECIDED (owner-delegated):** I5 11,100→11,300 for ㉕b, measured 11,282 at close.
- **Next slices, in order:** ① ㉗ trails + first 10 curated walks + serendipity landing.
  ② ㉘ who-walked-this-ground + today-in-time. Parked with owner: ㉔ lens pick (route grammars
  wait on it), the 14 audit-flagged cells call.
- **Known issues:**
  - **OHM raw path (live build constraint):** `tiles build` hard-requires the lock's cached raw
    extracts (gitignored data/raw, 483.6MB); a fresh clone must `ohm acquire --refresh` (re-pin)
    or restore data/raw. Decide R2/raw hosting before the next fresh-clone build.
  - **BCE month-precision query:** Overpass string-compares non-numeric values, so the ±25y
    `if:` under-fetches month-precision BCE dates (live A/B: "-0499-01-01" fails `< "-0402"`).
    The 13 committed extracts are unaffected (Athens is year-precision BCE).
  - Inner-ring holes (1,586) are dropped and ring assembly is greedy; unparsable end dates ship
    as open (bounded by the moment window) — both recorded in the manifest skip accounting.
  - Unmeasured I9 budgets: map first paint, sidebar open, briefing JSON (three honest SKIPs).
  - From ㉖: elsewhere co-presence without alive-at-moment anchors; a lazy maplibre import in a
    non-map route escapes the perf check; BC-vs-BCE format split outside briefing sections.
  - briefingProblems doesn't reject year-0 event dates or duplicate qids; identity is
    P1584-only (3 doors); corpus gaps persist; search overlay aria-modal without focus trap;
    two doors share Q160077; 6 identity-null doors; tiles not client-checksummed; CI never
    exercises the tiles gate; R2 accumulates superseded tilesets/builds.

## Conventions (established ①–㉕b)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test` (524). Run it BARE and check the exit code. Extras:
  `check:loc` (11282/11300), `check:perf` (after `bun run build`; the per-tileset budget
  includes the OHM detail archive), `contracts` (8 artifacts), `fixtures check` (differentials
  + the OHM lock closure).
- Commands: `places acquire|records|compile` / `prose place|audit` / `publish build|verify|sync`
  / `tiles build|sync` / `ohm acquire [--refresh]`.
- Deploy order: tiles sync (manifest last) → `npx wrangler deploy` only when worker/shell
  changed; release pointer still arms last. A raw tiles sync can be blocked by snap
  confinement (bun cannot spawn the node it resolves) — the CLI prints the ordered wrangler
  puts; run them unconfined with Node ≥22 on PATH. LLM: Z.ai glm-5.3-flash in gitignored `.env`.

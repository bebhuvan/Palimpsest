# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0b COMPLETE (⑨ closed 2026-08-29). Live: https://palimpsest.r-bhuvanesh2007.workers.dev
  — /year/1543 serves the published release (compiler output) through the verified chain.
- **Next slice:** ⑩ — Cliopatria ingest → per-era PMTiles + base map, **deployed ugly** (P1 begins).
  Carried decision: the prose lane stays HALTED (I8, 13.3 fused/100); its fix (mechanical
  sentence-join gate + hedge enforcement vs accept-the-rate) is unscheduled — schedule it
  before ⑬ (the place compiler wants prose).

## Conventions (established ①–⑨)

- Gate: `bun run check` = biome + tsc (root incl. scripts/worker/pipeline/packages; web =
  svelte-check + tsc) + `bun test`. Extra: `check:loc` (3597/8000), `check:perf` (shell JS
  130.1KB PASS), `contracts` (CI fails on drift). Harness: `bun pipeline/src/cli.ts fixtures check`.
- Publish (I6 chain): `publish build <year>` (compile → verifyBuild → pointer arms LAST) →
  `publish verify` → `publish sync` (R2 puts; on this machine snap-bun cannot spawn wrangler —
  the command prints the exact ordered puts; run them from an unconfined shell, latest.json
  last) → `npx wrangler deploy`.
- Release family (ONE definition, contracts pkg): ReleaseManifest/Pointer schemas +
  zod-free `@palimpsest/contracts/release` (sha256Hex, verifyBytes, loadRelease). The client
  verifies checksums only — no zod in the shell bundle (130.1KB). buildId =
  `b-<compactUTC>-<bodySha8>`; artifacts immutable, latest.json no-cache (worker split).
- Scoreboard (in the manifest, §8): yearPages, proseWords (lede/throughlines/register text +
  whyHere/thread+plague notes; verify re-measures from shipped bytes), fusionRatePer100 —
  null here (no model prose shipped); it is as-reported by the lane audit, not re-derivable.
- Prose lane ⑧ (HALTED): packages/llm + pipeline/src/prose; provider Z.ai glm-5.3-flash
  (thinking enabled, effort low, 8192/4096 tokens). Audit: data/prose/year-1543.audit.json.
- `loadYearProsePack` is now a production input for `publish build` (owner decision ⑨: the
  frozen-dream editorial pack feeds the compiler until the lane is approved). Lives in
  fixtures.ts with the deviation noted at the call site; move it if the naming misleads.
- Fetcher (I6), golden fixtures (I11), crisis grammar (I12), dream sidebar/place/lens pages:
  unchanged — they still bundle their fixtures; only /year/1543 is release-served.

## Known issues

- Prerendered /year/1543 ships an honest "verification needs JavaScript" notice; the dossier
  renders client-side after the checksum chain. Accepted at ⑨; build-time inlining is the
  later option if no-JS/crawler coverage matters.
- Fusion tripwire (I8) unresolved: lane HALT stands; hedge enforcement warning-grade; grader =
  writer's model by default (PROSE_AUDIT_MODEL for a true second model). Lane cost v4: 323–420k
  prompt + 6–8k completion tokens/run; audit ≈ 30 grades.
- Doors 404 until record pages (P1 ⑫+); inward-door % is honestly 0 until then. Thread identity
  joins label-slug (QID = ⑭). CI workflow never exercised. R2 keeps one superseded immutable
  build (unreferenced by latest.json — harmless). publish-sync's confinement regex
  (/EACCES|posix_spawn/) could misread a wrangler-internal EACCES as confinement (harmless:
  the printed order stays correct).

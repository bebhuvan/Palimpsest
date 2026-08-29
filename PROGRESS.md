# PROGRESS — current state (rewrite each session; ≤50 lines; state only, history lives in CHANGELOG.md and the BUILD_PLAN §12 ledger)

- **Source of truth for what's done:** the Session Ledger in `BUILD_PLAN.md` §12 (append-only).
  If this file and the ledger disagree, the ledger wins.
- **Phase:** P0b in progress (⑧ closed 2026-08-29). Deployed (P0a pages, unchanged):
  https://palimpsest.r-bhuvanesh2007.workers.dev — /year/1543 still serves the frozen dream.
- **Next slice:** ⑨ — scoreboard + verify + publish. Before repointing /year/1543 at lane
  output, resolve the fusion tripwire (below) with the owner: mechanical sentence-join gate
  (reject two-event sequences at the lane) + hedge enforcement, or accept the rate.

## Conventions (established ①–⑧)

- Gate: `bun run check` = biome lint + tsc (root tsconfig incl. scripts/worker/pipeline/packages;
  apps/web typecheck = svelte-check + tsc) + `bun test` (pipeline/test/). Extra: `check:loc`
  (I5; 3021/8000), `check:perf` (I9; shell JS 138.9KB PASS), `contracts` (CI fails on drift).
  Harness CLI: `bun pipeline/src/cli.ts fixtures check` (real 1543 differential).
- Prose lane ⑧: `packages/llm` = closed-world V1 port + gates + provider + retry + fusion;
  `pipeline/src/prose/` = year lane, wikitext normalizer, audit assembly. Provider: Z.ai public
  endpoint `https://api.z.ai/api/paas/v4`, model `glm-5.3-flash` (owner choice; plan deviation
  in CHANGELOG). GLM-5.3-family ALWAYS reasons: send `thinking:{type:"enabled"}` +
  `reasoning_effort:"low"`, max_tokens 8192 (argument) / 4096 (line), else content returns empty.
- Lane granularity (V1-proven): ONE call for lede+throughlines (must cohere), ONE per register
  line (rejected line retries alone). Structure via `structureFromDossier` (doors/titles/lenses/
  ids/starred/state/threads) — never model output. Gate evidence = pinned sources + chronicle
  lines + compiler-supplied labels; checksum-bound; drift retires.
- Gates (I7): closed-world names/numbers (V1 port; `common-words.txt` corpus lexicon for
  sentence-start exemption), word bounds (lede 40–120, throughline 40–120, register 12–60,
  whyHere 4–25; dream-pinned by test), tell lists (core blocks model cells; mechanism tier warns
  on frozen V1 reference cells, blocks V2 cells — see lexicon.ts), hedge census (warning only —
  graded enforcement lives in the audit), evidence-checksum binding.
- Fusion audit (I8): `prose audit data/prose/year-<y>.prose.json [--sample N]` grades a spread
  with V1's ported rubric (buildGradePrompt), persists `year-<y>.audit.json`, prints verdicts;
  exit 2 = HALT. `loadYearProsePack` demoted to fixtures.ts (harness-only, no authoring path).
- Fetcher (I6), contracts (I4), golden fixtures (I11), cache, build/deploy, crisis grammar (I12),
  puppeteer verification: unchanged from ④–⑦.

## Known issues

- **Fusion tripwire HALT (authoritative):** v4 lane output audits at **13.3 fused/100** with the
  ported V1 rubric (an earlier 6.7 was measured with an under-specified grader prompt — corrected
  in-session; report: data/prose/year-1543.audit.json). Residue: temporal joins ("as"/"and"
  two-event sentences), attribution slips ("Henry passes the Act" vs Parliament+assent), a
  dropped legend hedge. The lane is NOT approved to repoint /year/1543.
- Hedge enforcement (I7) is warning-grade at the gate; only the audit's hedge_dropped grade
  (counted, not halting — I8's letter counts fused only) catches drops. Decide: mechanical
  hedge rule or I8 extension, with the owner.
- Lane cost (I13, measured v4): 323–420k prompt + 6–8k completion tokens per successful 1543
  run incl. retries (16 calls, prompt v1→v4 iterations this session); audit ≈ 30 grades. Grader
  defaults to the writer's model under the different rubric (V1's approximation) — set
  PROSE_AUDIT_MODEL for a true second model.
- Shell JS 138.9KB / 150KB (~11KB headroom). Doors 404 until record pages (P1); svelte.config
  suppresses exactly that prefix. Thread identity joins label-slug (QID = P1 ⑭). CI workflow
  never exercised. R2 `palimpsest-data` holds V1 data; ⑨ writes its own prefix.

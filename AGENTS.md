# Palimpsest agent guide

Time-scrubbed world map → serendipity portal. Static site, build-time everything, TS monorepo.

## Authority and scope

- `BUILD_PLAN.md` is the constitution (the 2026-09-28 Reshape): the audit (§0), principles
  (§2), invariants I1–I17 (§3), surfaces (§4), architecture + per-module LOC ceilings (§5),
  content model, dossier lane, accuracy and design (§6), fairness (§7), labor (§8), phases
  R0–R6 with pre-authorized degradations (§9), protocol (§11). When anything conflicts, the
  plan wins. The pre-reshape repo state is git tag `pre-reshape`.
- `docs-vision.md` is the idea — context and compass ("layer time"; every section answers a
  question), not a task list. Read it in full before your first slice, never again unless
  taste-questioned.
- `PROGRESS.md` is the resume token: current phase, next slice, known issues. Read it before
  any code.
- `CHANGELOG.md` and `LEARNINGS.md` are append-only history and cross-session patterns.
- Build only the current slice. Do not scaffold future phases or add abstractions, flags, or
  TODOs for hypothetical work. Two prior versions of this product died of exactly that.

## Session protocol

The owner's standing instruction is **"start building."** That means: read `AGENTS.md` (this
file) → the Session Ledger in `BUILD_PLAN.md` §12 (the first unchecked row is your session;
append-only, it is the source of truth for what is done) → `PROGRESS.md` (known issues,
conventions, commands). Then load the `palimpsest-session` skill and follow it — opening
ritual, one slice ending green, closing ritual (gate → deploy if reader-visible →
`palimpsest-review` adversarial pass → mark the ledger row ☑ → docs → rewrite `PROGRESS.md` →
append `CHANGELOG.md`/`LEARNINGS.md` → commit). If the ledger and `PROGRESS.md` disagree,
the ledger wins.

Explicit skill invocation only — no auto-activation:

| Situation | Skill |
|---|---|
| Every session start | `palimpsest-session` |
| Session close / pre-commit review | `palimpsest-review` (fresh-context sub-agent or separate chat) |
| Gates, parsers, compilers, delta strips, identity joins | `test-driven-development` |
| Multi-file changes | `incremental-implementation` |
| Debugging (after 2 failed fix attempts, stop → reproduction test) | `debugging-and-error-recovery` |
| Secrets/API keys, fetcher headers, any input boundary | `security-and-hardening` |

## Commands

Established at P0a slice ①; until then `PROGRESS.md` lists them. Expect the gate to be
`bun run check` (lint + typecheck + test) and deploy via wrangler. Run the narrowest relevant
check while iterating, the full gate before completion. Never rerun an unchanged passing
check for reassurance.

## Architecture invariants (from the plan; enforced, not advisory)

- One Zod definition per artifact family (type + validator + published contract). No JSON
  Schema files, no mirror tests, no second representation. Five artifact families, ever.
- Engineering guardrails (BUILD_PLAN §5.3): module boundaries via one `index.ts`, downward
  imports only (I17, dependency-cruiser), strict types, zero knip/jscpd findings, comments that
  explain why (never project history). No line-count ceilings. Docs cap: README, BUILD_PLAN,
  LEARNINGS, PROGRESS, CHANGELOG (the Zod sources are the contract). Nothing else without deleting something.
- Static browser: no LLM, no keys, no live source queries in the visitor app. Everything
  build-time, revision-pinned, checksummed, fail-closed on drift.
- Models write prose cells only, under gates (closed-world, hedge preservation, offset
  links, fail-closed retirement), and may *select* from closed evidence sets (the scout,
  §6.6). Structure, ordering, links, IDs are deterministic. Every generated page carries the
  disclosure block (I16); every campaign is fairness-balanced (I15).
- Hosting per BUILD_PLAN §5.4: dossier/record pages prerendered; data and tiles never routed
  through the Worker once the custom domain lands; images hotlinked from Commons, never copied. OHM consumed at build time
  only. Perf budgets are five numbers in CI.
- Golden fixtures (`fixtures/`) gate every parser/gate change — differential test first.
- Delete code replaced by the change in the same slice. No dead code, stale flags, or
  commented-out implementations.

## Honesty

- Never report an incomplete slice as complete; distinguish verified behavior from attempted
  or unverified.
- Do not claim provider capabilities from memory — verify against current official docs and
  record consequential adapter decisions in the changelog.
- Say exactly what remains unverified when runtime verification wasn't possible.
- The old V1 repo (`History Joice`) was deleted from disk by the owner on 2026-10-17; its
  `main` branch survives on GitHub (`bebhuvan/Palimpsest`) if an edge case ever needs checking.
  This repo's own pre-reshape code is at git tag `pre-reshape`. The build stays **in this
  repo**: never create a second project folder.
- **Naming:** this repo ("V2 Palimpsest Rebuild") is the V2 of this project's lineage; V1 is
  the old `History Joice` repo. The working public name is **Atlas of When** (owner, 2026-10-17). The deleted failed rewrite that lived inside V1's repo
  (`salvage/v2/`) is always called **the salvage/v2 rewrite** — never just "V2" — so no
  session confuses the living build with the dead one.

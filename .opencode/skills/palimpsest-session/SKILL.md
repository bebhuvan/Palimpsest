---
name: palimpsest-session
description: Session protocol for building the Palimpsest V2 Rebuild. Load at the start of EVERY build session in this repo, before reading or writing any code. Encodes opening/closing rituals, slice discipline, PROGRESS/CHANGELOG/LEARNINGS updates, and the guardrails from BUILD_PLAN.md that killed two prior versions.
---

# Palimpsest Session Protocol

Authority: `BUILD_PLAN.md` is the constitution (principles §2, invariants I1–I17 §3, surfaces §4, content model §6,
phases/slices §9, execution protocol §11). `PROGRESS.md` is current state. When they conflict,
the plan wins. `docs-vision.md` is the idea every decision serves.

## Opening ritual (every session, no exceptions)

1. Read the **Session Ledger** (`BUILD_PLAN.md` §12) — the first unchecked row **is** your
   session. Then read `PROGRESS.md` for known issues and conventions. If they disagree, the
   ledger wins; correct `PROGRESS.md` in this session.
2. Read the plan sections for that slice: the phase entry in §9, the surface spec in §4, the content model in §6, and
   any invariants it touches (§3).
3. Invoke skills explicitly (never rely on auto-activation):
   - Gates, parsers, compilers, delta strips, identity joins → `test-driven-development`
   - Multi-file changes → `incremental-implementation`
   - Debugging (after 2 failed fix attempts, stop → reproduction test) → `debugging-and-error-recovery`
   - Secrets/API keys, any input boundary, fetcher headers → `security-and-hardening`
4. Memory of earlier sessions is never a substitute for the brief. If `PROGRESS.md` and your
   memory disagree, `PROGRESS.md` wins.

## Session rules

- **One session = one slice, ending green.** A slice is a vertical, reader-visible-or-testing
  deliverable finishable in one sitting. Never span phases. Never end with a red suite.
- **Small diffs.** A few hundred lines, reviewable. If the slice feels bigger, split it in
  `PROGRESS.md` and do the first half.
- **Follow the plan's abstractions.** No improvised architecture mid-slice. If a plan
  assumption is wrong, record the deviation in the changelog, then adjust deliberately.
- **Render real output early.** Rendering finds bugs no test does. For any compiler or
  composer change, produce and eyeball the real artifact (1543, Constantinople 1453) before
  declaring the slice done.
- **Ask, don't guess** on product/taste questions. A wrong guess baked into a contract costs
  a later session a migration.
- **Bugs → reproduction test first.** If a fix takes more than two attempts, stop iterating
  and write a failing test that reproduces the bug.

## Hard parts (test-first, always, against `fixtures/`)

closed-world gate · hedge-preservation check · offset-verified links · chronicle parser edge
cases (BCE years, prose-by-region sections) · delta-strip computation · identity resolution
and the propose queue · publish-graph completeness · checksum/fail-closed retirement · perf
budgets. Every invariant I1–I17 needs at least one executable test or verify rule. Golden
fixtures gate every parser/gate change (I11) — differential test first, then code.

## Known traps from the two dead versions (do not relearn these)

- Models fill offered structure fields with sentences — headings, ordering, lenses, links,
  IDs are never model output. Models write prose cells only.
- Models corrupt long hex identifiers — cite with short labels (`e12`), never raw checksums.
- Tabular data narrated by a model comes back as dashes — render tables from records.
- Rejections are retried, never accommodated — loosening a check to admit a malformed name
  admits real errors too.
- Long jobs die with the session — `setsid nohup … < /dev/null &`.
- Fusion ("Copernicus published on his deathbed" — two true records, one false sentence)
  passes closed-world; only bounded cells, per-cell evidence, hedge preservation, and the
  audit tripwire contain it.
- New machinery is the reflex that killed V1: if a problem can be solved by deleting code,
  deleting wins.

## Closing ritual (every session, in order)

1. Gate: `bun run check` (or the repo's lint + typecheck + test) → green.
2. Deploy if the slice is reader-visible (pre-authorized degradations per BUILD_PLAN §9 —
   ugly-and-deployed beats perfect-and-local).
3. **Adversarial review pass** — invoke `palimpsest-review` with the session diff, the slice
   spec, and the draft `PROGRESS.md` entry. Fresh context (sub-agent or separate chat). Fix
   blockers before committing. One reviewer, one pass — no fleets.
4. Update any doc the diff invalidates (docs cap: I14).
5. **Mark the slice done in the Session Ledger** (`BUILD_PLAN.md` §12): ☐ → ☑, date, one
   line. Append-only — never rewrite a prior row.
6. Rewrite `PROGRESS.md`: current phase / next slice / done / known issues / conventions.
   Under ~50 lines, current state only.
7. Append `CHANGELOG.md` (≤5 lines: date, slice, what shipped, the scoreboard numbers it
   moved, deviations) and `LEARNINGS.md` (only genuinely new cross-session patterns).
8. If the slice did not move a reader-facing scoreboard number (BUILD_PLAN §10), say so
   plainly in the ledger note. Never weaken a guardrail (I5) yourself: ask the owner.

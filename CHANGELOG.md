# CHANGELOG — append-only history

## 2026-08-29 — P0a ③ — dream sidebar (Constantinople 1453) with delta mock + constellation
- PlaceMomentSidebar shape drafted in packages/contracts as the place-briefing family's §5.1
  surface (lede, polity arcs, ruler reign bars, wars in progress, delta strip mock, people
  constellation); DELTA_KINDS and PRESENCE_KINDS exported as closed sets; Zod + CONTRACTS.md
  entry deferred to ⑤ like YearDossier. Scope kept to the four ledger-listed pieces — Q4/Q5
  (made/lost, connections) are ⑤ contract questions, not built here.
- fixtures/dream/place-constantinople-1453.json hand-assembled from verified history: moment =
  the morning of 29 May 1453; lede 169 words; Byzantine (330–1453, ends at the moment) and
  Ottoman (1299–) arcs; Constantine XI and Mehmed II reign bars; siege as the war in progress;
  delta mock "since 1450" (5 entries: Mehmed's accession, Rumeli Hisarı, Orban's bombard,
  siege opens, polity-fallen) with an explicit mock note; 8-person constellation in 3 domains
  with 4 reasoned edges.
- apps/web: MomentSidebar.svelte (SVG moment strip — arcs, reign bars, dashed moment line,
  red endcap where an arc ends at the moment; SVG constellation — domain columns, spokes,
  dashed edges with note <title> + printed edge notes) + /place/constantinople/1453 route
  importing the fixture bytes + home-page door.
- Dream gate: pipeline/test/dream-sidebar.test.ts — identity, lede ≥150 words (I2 floor
  enforced in test), closed delta/presence/domain sets, reigns cross the moment, delta entries
  inside the since-window, link endpoints resolve to people, door uniqueness/no-collision,
  I1 sweep. 10 tests; gate green; LOC 332/8000; shell JS ~121KB/150KB PASS.
- Deployed: /place/constantinople/1453 live, 200; /year/1543 re-verified 200.
- Review fixes (palimpsest-review, 5 should-fixes): two tautological tests rewritten
  (doors test asserted membership in the set it built from; presence check duplicated the
  PRESENCE_KINDS membership test) — the doors test now checks uniqueness and cross-section
  door agreement; Giustiniani and Orban lost presence "died" (died of wounds aboard ship /
  fate disputed — "died" means died at the place); Çandarlı Halil likewise (executed at
  Edirne); lede 122→169 words to clear the I2 floor above the first list; dangling spokes
  below each column's last node guarded out.
- Decisions: presence kinds are relations to the place — death elsewhere is a blurb fact, not
  a kind (small hedge-into-structure rule, applied to Orban's disputed end); the delta strip
  ships as a marked mock per §5.1 Q2 (real strips compile in P2 ⑲); constellation portraits
  degrade to initials medallions (no portrait assets yet) — revisit at P2 ⑰.
- Not verified at runtime: interactive SVG hover beyond static HTML inspection; historical
  claims checked against model knowledge (standard accounts), owner's ⑤ pass is the backstop.

## 2026-08-29 — P0a ② — dream /year/1543 from hand-assembled fixture JSON
- YearDossier artifact shape drafted in packages/contracts (LensId, DoorRef, DatedDoorRef,
  YearDossier); Zod validator + CONTRACTS.md entry deliberately deferred to ⑤ when shapes freeze.
- fixtures/dream/year-1543.json hand-assembled: lede from named subjects, 3 throughlines
  (anatomies & heavens / the unlikely alliance / ends & beginnings), state of the world
  (5 rulers, 3 wars, London plague), 15-line register grouped by the six lenses with starred
  entries and why-here on every line, threads out (born/died/mapped places).
- apps/web: type-driven YearDossier.svelte (sections render only when data present), route
  /year/1543 importing the fixture bytes, home-page door. svelte-check added to web typecheck —
  the decision flagged for ② got made, not skipped.
- Dream gate: pipeline/test/dream-year.test.ts — I1 analog (titles + why-here everywhere), closed
  lens set, door slugs, throughline cites resolve within the page, no "assembles N records" ledes.
  9 tests pass; gate green; LOC 234/8000; shell JS 105.9KB/150KB PASS.
- Deployed: /year/1543 live, 200, content verified.
- Decisions: register entries carry a human `title` — slugs never rendered (machine-looking trap);
  throughline cites are {name, door} pairs for the same reason. I5 LOC counter counts source, not
  tests — recorded here once so it isn't relitigated. Prerender handleHttpError scoped to /record/*
  only (doors 404 by design until P1; every other broken link still fails the build).
- Review fixes (palimpsest-review): lede "marched down the Danube" → "campaigned up" (Esztergom is
  upstream); "fifteen years of war" → fourteen (1529–1543); dropped unverifiable 1541 Esztergom
  clause; Osiander preface "apologising" → "recasting as mere calculation"; Toulon "From September"
  → "in the autumn"; Nice superlative softened; home page de-jargonized; lensOrder deduped into
  contracts LENSES; orphan "·" separator when `where` absent; test 1543 hardcode → dossier.year;
  svelte-check added; .svelte-kit/ gitignored and untracked (61 committed build artifacts removed).
- Quirk: Biome 2.5.11 parses Svelte script blocks but can't see template usage → false-positive
  unused vars; .svelte stays biome-excluded, svelte-check covers it.

## 2026-08-28 — P0a ① — scaffold monorepo + Worker/R2 skeleton, deployed hello
- Bun workspaces monorepo: apps/web (SvelteKit static, adapter-static, Svelte 5, hello page),
  packages/contracts + packages/llm (empty placeholders per plan §4), pipeline/ (CLI stub +
  subprocess smoke tests), worker/ (app shell via assets binding; /data/* from R2 with
  fail-closed 404, 400 on empty/`..` keys), fixtures/ + data/ reserved.
- Gates: `bun run check` (biome + tsc + bun test), `bun run check:loc` (I5: 163/8000),
  `bun run check:perf` (I9: shell JS 79.4KB PASS vs 150KB; four budgets SKIP-stubbed honestly).
- CI workflow (install → check → loc → build → perf). GitHub Actions not yet exercised (no remote).
- Deployed: https://palimpsest.r-bhuvanesh2007.workers.dev — hello page 200; /data/* fail-closed
  verified live (404 missing, 400 bad key, object round-trip 200 then cleaned up).
- Decisions: Worker assets + R2 binding (V1 shape); /data/* key = decoded pathname, immutable-key
  contract to be fixed at ⑨. Biome over eslint for zero-config lint. bun test as runner.
- Review fixes (palimpsest-review): CI missing build before check:perf (blocker); duplicate title
  in app.html; shell-JS measurement widened to all _app/immutable JS; worker key decode + guards;
  dropped pipeline bin stub and inert biome-ignore.
- Deviations/quirks: snap-bun overrides HOME for spawned processes → `bun run deploy` can't find
  wrangler OAuth; deploy via shell `npx wrangler deploy`. `wrangler r2 object` inside the repo
  defaults to a local miniflare simulator — `--remote` required (cost a debugging detour).

## 2026-08-28 — pre-P0 — boot kit
- Wrote BUILD_PLAN.md (constitution: principles, invariants I1–I14, architecture, surfaces,
  phases P0a→P5 with pre-authorized degradations, scoreboard, execution protocol) from the
  adversarial review of the two prior versions and the owner's ground-up product rethink.
- Adapted the Harness skill system: generic engineering skills copied verbatim; project
  `palimpsest-session` / `palimpsest-review` written against this plan's invariants.
- AGENTS.md, PROGRESS.md, LEARNINGS.md (seeded from V1 and the salvage/v2 rewrite), docs-vision.md
  copied as the self-contained vision statement.

## 2026-08-28 — pre-P0 — repo moved + naming settled
- Repo moved to `V2 Palimpsest Rebuild/` (owner decision). Lineage: V1 = `../History Joice`;
  this repo = the V2 rebuild. The deleted in-repo rewrite is now always "the salvage/v2
  rewrite" in docs to avoid ambiguity; all "V3" mentions were renamed to this build.
- Session Ledger (BUILD_PLAN §12) added as the append-only source of truth; "start building"
  is now the owner's only standing instruction.

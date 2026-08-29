# LEARNINGS — cross-session patterns (append-only; one line per learning, dated)

Seeded from the flight recorders of V1 (`History Joice`) and the salvage/v2 rewrite (deleted). These were earned; do not relearn them.

- 2026-07 Models fill offered structure fields with sentences — headings/lenses/ordering/links/IDs are never model output; prose cells only.
- 2026-07 Models corrupt 16-hex-char identifiers — cite with short labels (`e12`), never raw checksums.
- 2026-07 Tabular data asked-for-as-prose comes back as dashes — render tables from records; assembled beats generated.
- 2026-07 Rejections are stochastic — retry with feedback; never loosen a check to admit a malformed name.
- 2026-07 Closed-world cannot verify relationships — fusion (two true records, one false sentence) passes every check; only bounded cells + hedge preservation + sampled audits contain it (~4/100 sentences).
- 2026-07 Rendering the data finds bugs no test does — eyeball a real artifact every slice.
- 2026-08 Long jobs die with the session — `setsid nohup … < /dev/null &`; plain nohup was killed twice.
- 2026-08 Launch gates move when the floor feels undeployable — pre-author the ugly deploy or the site rots on an old build (V1 froze 3 weeks on an Aug-11 release).
- 2026-08 Friction → new machinery is the project's fatal reflex — if a problem can be solved by deleting code, deleting wins.
- 2026-08 From-scratch rebuilds drift into infrastructure-first (the salvage/v2 rewrite shipped rollback rehearsals before a single visitor) — a slice only counts when a reader can see it within two weeks.
- 2026-08 Prominence-ranked corpora converge on the famous — schedule the weird (15% quota) or serendipity dies.
- 2026-08 The moat is joins, not re-formatted Wikipedia — deltas, co-presence, contemporaneity exist nowhere else; assembled insight beats source restatement.
- 2026-08 `wrangler r2 object put/get` inside a repo with wrangler.jsonc defaults to a local miniflare simulator that silently "succeeds" — pass `--remote` or you are writing to a phantom bucket.
- 2026-08 Snap-installed bun overrides HOME ($HOME → snap sandbox) for all spawned processes — CLIs that read ~/.config OAuth (wrangler) break under `bun run`; invoke them from the shell instead.
- 2026-08 A check that depends on another command's side effect (check:perf needing `bun run build`) passes on the author's disk and fails red on first CI — encode the dependency in the pipeline, not in workspace state.
- 2026-08 Rendered door labels derived from slugs ("italian war 1542 46") are the quiet machine-looking failure — every named thing carries a human title in the structure; never `replaceAll("-", " ")` into the DOM.
- 2026-08 Direction words are factual claims ("marched down the Danube" — Esztergom is upstream) — the fresh-context reviewer caught what the writer context approved; keep the review pass, it pays for itself every session.
- 2026-08 Presence/relationship structure must respect hedges the prose makes — if the sources disagree on where someone died, the structured kind can't assert "died here"; push disputed facts into the hedged blurb, keep the closed set honest.
- 2026-08 A test that builds its expected set from the data under test is decoration — ② and ③ both shipped one (assert `x ∈ set` where `set` was built from `x`); the delete-one check finds them in seconds.
- 2026-08 Closed sets travel with their consumers — exporting DELTA_KINDS/PRESENCE_KINDS from contracts (not re-listing them in the test) makes a new kind a deliberate contract change, not a typo that passes.
- 2026-08 A raster oracle can lie about correct code — librsvg drops Svelte 5's `:where()` scoped selectors (washes rendered black) and misblurs group filters; shim the CSS before trusting a "broken" render, and don't build designs on filter behavior that varies by renderer.
- 2026-08 Geometric data needs geometric gates — membership/length tests passed a self-intersecting ring and an event outside its wash; ring-simplicity + point-in-polygon checks in the fixture gate now catch the class (both proven to fail on the pre-fix data).
- 2026-08 Reviewers verify claims, writers assert them — the fresh-context pass ray-cast the rings and found Cairo outside its own "still burying" wash; cheap computational checks in review beat eyeballs.
- 2026-08 A refactor applied by string-replace must assert every replacement landed — the crisis gate's loader "rewrite" silently missed (import block had been reformatted) and the schema parsed nothing while tests stayed green; the reviewer caught it by grepping who actually calls `.parse`.
- 2026-08 A validator nothing calls is dead code, not safety — the one-definition invariant is only as good as the parse that enforces it; every artifact gate should visibly `.parse` its fixture.
- 2026-08 A generated doc without an enforcement step is aspirational — `bun run contracts && git diff --exit-code CONTRACTS.md` in CI is what makes "do not edit" true.
- 2026-08 Keep runtime zod out of the static client: schemas live in a dedicated module (`/schemas`), the public entry exports z.infer types + consts only, `"sideEffects": false` — verified by shell-JS budget, not by hope.
- 2026-08 svelte-check instantiates zod v4's conditional tuple types with optional slots (plain tsc resolves them fine) — helper signatures that accept the schema-derived element types contain the quirk; a third cast site should become a shared accessor.
- 2026-08 Verify what a checksum covers before asserting it in a test — V1's content_checksum_sha256 pins the fetched source bytes, not the JSON file that carries it; a python cross-check beat a plausible assumption.
- 2026-08 A green that cannot go red is decoration — diffing a baseline against itself and reporting "no differences" (fixtures check, first draft) is the differential-runner cousin of the tautological-test trap; state honestly what a check cannot yet check.
- 2026-08 Cache.get returning null conflates "never pinned" with "object lost" — fine for a refetch-on-miss cache, but ⑨'s verify pass must distinguish them or silent object loss reads as a clean miss.
- 2026-08 Never let a test write to the frozen bytes it guards — tamper a tmpdir copy; a killed CI runner between write and restore leaves the committed gate corrupted.
- 2026-08 A golden-master differential is only honest if the generator demonstrably re-derives its output — project inputs to drop anything recomputable and prove it with a record-mutation test; if the input carried the answer, the tamper test passes vacuously.
- 2026-08 A join that silently misses must be loud — when a slug join fails, carried fields need an explicit flag (editorialOnly) or no differential can tell a deliberate override ("autumn") from a broken join (al-Ghazi vs ahmad-gragn).
- 2026-08 Gates on grouped output must assert consumption — cells filtered by a closed set vanish silently on a typo; refuse strays, don't render a shorter register.

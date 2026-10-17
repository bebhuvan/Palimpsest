# Palimpsest — Build Plan (the Reshape constitution)

Status: adopted 2026-09-28. Replaces the 2026-08-28 plan (recoverable at git tag `pre-reshape`,
which is also the live build b-20260921T065350Z-8043a6f7). This file is the constitution:
when anything conflicts, it wins over every other doc, memory, and convenient shortcut.

Authority chain: `docs-vision.md` (the idea) → this plan → `PROGRESS.md` (state) → everything
else. The **Session Ledger (§12) is the single source of truth for what is done**: append-only;
if `PROGRESS.md` disagrees, the ledger wins.

---

## 0. Why a reshape (the audit, 2026-09-28)

After 25 days and 47 commits the first plan had produced: **1** year page (1543, largely a hand
fixture), **1** narrative dossier (827 words), 24 place ledes, and a pipeline of **14,220 LOC**
whose "hard" 8,000 ceiling had been raised nine times under a standing delegation. Prose came
from four separate lanes (ledes, blurbs, year themes, dossiers), each with its own prompt,
audit and repair ritual; the web app rendered four overlapping shapes (sidebar, /place,
/dossier, /year) and sat at 149,980/150,000 bytes of shell JS. The 12 shipped sidebars were
9 Europe/US, 11 of 12 after 1880. Every data request and every map tile ran through the Worker,
so the free plan's 100k requests/day would cap the site at a few hundred visitors a day.

That is V1's sin (machinery over content) in a new costume, plus a fairness failure the first
plan never measured. The foundations (pinned sources, cache, identity, tiles, gates, stack)
were sound. The reshape rewrites everything above them, from scratch, and ports the
foundations only through byte-level differentials so nothing proven is lost.

## 1. What we are building

A time-scrubbed world map that is a gateway to serendipity. A visitor drags a scrubber across
recorded history, picks a lens, clicks a place, and is **reading within seconds**: a written
dossier, with people, pictures, timelines and trees, where every name is a door. An hour later
they have crossed three centuries and four continents and want to learn more history.

## 2. Principles

1. **Layer time.** Every feature layers moments: what flowed in, what changed, who else was
   alive, what stood here before.
2. **Story-shaped, not record-shaped.** Every section answers a question; none lists a query
   result. The joins between records (deltas, co-presence, contemporaneity, lineage) are the
   moat.
3. **Content over machinery.** A session that moves no reader-facing number is a warning. If a
   problem can be solved by deleting code, deleting wins.
4. **A fair world.** No region or era is silent because English Wikipedia is. Balance is a
   build gate (I15), not an aspiration.
5. **Honest gaps.** Missing coverage is shown as missing, never dressed up and never read as
   "nothing happened".
6. **Structure is data; models write prose only.** Headings, ordering, lenses, links, IDs,
   timelines and trees are deterministic.
7. **Disclose everything.** Every generated page says which models wrote and audited it, from
   which sources and revisions, and what was translated (I16).
8. **Numbers, not adjectives.** Every phase ends on scoreboard numbers (§10) and a deployed URL.

## 3. Invariants (each has an executable test or verify rule)

- **I1 No bare labels.** A named thing ships with a blurb or a dated-join note, or not at all.
- **I2 Prose floor.** A dossier carries ≥2,500 words of narrative prose (year) / ≥1,500
  (place-era) in In view and its chapters (owner, 2026-09-28; was 600/400, which let a page read
  thin), or renders the honest-gap state. The register adds depth on top and never counts.
  Verify-counted.
- **I3 Doors resolve inward.** Every entity a published page names is in the published set.
  Outbound links (Wikipedia, Wikisource, WHE, Commons) are a demoted "keep digging" row.
- **I4 Five artifact families:** release (manifest + derived indexes), tiles, records,
  dossiers (year | place-era), map layers. A new family requires deleting one.
- **I5 Engineering guardrails** (§5.3), CI-checked. Line-count ceilings are abolished: they
  were arbitrary and got raised nine times. Size is governed by responsibility, dependency
  direction, dead-code and duplication checks, and review.
- **I6 Static, provenant, fail-closed.** No LLM, keys or live source queries in the browser.
  Every artifact carries revision pins + checksums; drift retires derived prose.
- **I7 Closed-world + hedges + offsets.** Every name/number in generated prose exists in that
  cell's evidence; evidence hedges survive; links attach at verified character offsets; models
  never write URLs.
- **I7b Prose quality gate.** Truth is not enough (the pre-reshape Constantinople dossier passed
  its audit with "prosperity, prosperity, prosperity, prosperity, prosperity" and one fact told
  four times). Mechanical checks refuse: repeated words/phrases, a fact restated within a
  dossier, runs of "X is Y. He is Z." sentences, list-narration, banned tells; and the auditor
  grades each chapter for readability and connection, not only support. A chapter that fails
  is rewritten or dropped.
- **I8 Fusion tripwire.** A different model than the writer grades every generated sentence
  of a campaign batch; >4 fused per 100 halts that batch (not the project) until the prompt or
  gate changes. The repair loop (rewrite flagged sentence with the grader's reason → re-gate →
  drop if unrepairable) runs unattended inside the batch.
- **I9 Performance budgets (CI):** map first paint <1.5 s; sidebar open <200 ms after click;
  dossier page HTML <150 KB and JS <20 KB; app shell JS <150 KB; per-tileset <25 MB.
- **I10 Two-week rule.** A phase at 150% of budget ships its pre-authorized degradation (§9).
- **I11 Golden fixtures gate parser/gate/port changes** differentially.
- **I12 Lens rule.** A lens ships only after its data test passes (§6.3) and with a distinct
  map grammar; otherwise it does not appear.
- **I13 Economics measured.** Cost per shipped dossier (tokens, retries, wall time) recorded
  per campaign batch.
- **I14 No ceremony growth.** Docs cap: README, BUILD_PLAN, LEARNINGS, PROGRESS, CHANGELOG
  (the Zod sources in `packages/contracts` are the contract; no generated mirror). CHANGELOG entries ≤5 lines. New scripts/files need a stated purpose.
- **I15 Fairness gate.** Admitted entities, place seats and each dossier campaign are balanced
  over the region × era grid (§7); the build fails when a grid cell with available sources
  falls below its floor, and the scoreboard publishes the grid.
- **I16 Disclosure.** Every dossier and record page ends with the disclosure block (§6.5);
  verify refuses a generated page without it.
- **I17 Dependency direction.** Modules import only downward (§5.1), checked in CI.

## 4. Surfaces (the shape, decided)

### 4.1 Entry points (four, no more)
**Map** (`/`, the home) · **Years** (`/years`, all of history as one browsable timeline, each
year's density visible) · **Discover** (`/discover`, the serendipity front door: today in time,
curated walks, elsewhere at this moment, surprise me) · **Search** (`/` key, everywhere). Every
page states its place in this set; there are no orphan routes, spikes or dream pages.

### 4.1a The map
Design: drawn **from scratch** (owner, 2026-10-17: minimal, refined, soft but bright, no beige,
no AI-template patterns), keeping the layout V1 proved: full-bleed labelled map, quiet lens
labels, bottom scrubber with an archive-density strip and a large year readout, right-hand
panel. What V1 got wrong and must not return: meta-prose in the panel ("a polity
reconstructed by the Seshat source"), a pasted Wikipedia lead, outbound-arrow link lists,
lenses showing 0, mixed-script labels (Cyrillic polity names beside English), and the year
page's 211-card grid with "revision-pinned evidence" chrome.
Full-bleed map, nothing competing with it. A slim continuous scrubber along the bottom with
era ticks and a large year readout (drag, arrow keys, type a year). Lens switch as quiet text
labels top-left; search and "surprise me" top-right. No instructional paragraphs: the
interface teaches by being obvious. All state (year, lens, view, selection) lives in the URL,
so back/forward and shared links restore exactly.

### 4.1b The sidebar
Opens on click: a right-hand panel (~420 px) on desktop, a bottom sheet with peek/half/full
snaps on mobile; the map stays live and the selection stays highlighted. It is a **reading
panel, not a link list**: about 1½ screens, ~300 words:
1. Period name (modern name beneath), band, one line on what the place is right now.
2. The lede: 120–180 words of prose.
3. The active lens's chapter, excerpted (~100 words), or the strongest chapter if the lens is
   empty (said honestly).
4. Five portraits with one line each.
5. Three "what changed" items with dates.
6. Two actions: **Read the full dossier** and **1453 everywhere** (the year dossier).
Inline names open a **peek card** (portrait, dates, two-line blurb, "open") instead of
navigating, so the reader follows a thread without losing their place; "open" navigates.

**Every year and every seated place has one** (owner, 2026-10-17): where no full dossier exists
yet, the sidebar is a **sketch**, a dossier at sketch depth (same artifact family, I4), mostly
data and one gated prose cell: the place right now (period name, holder, reign bar), a 120–180
word gated lede, "around this time" by dimension (war and violence, faith, science, art and
literature, trade, catastrophe and plague, deaths) from dated Wikidata items with their own
one-line descriptions, who else was alive (with ages), and doors (the dossier or "dossier
coming", the same place in other eras, elsewhere at this moment, neighbouring years, keep
digging). A year without a dossier renders its sketch at `/year/<n>`.

### 4.1c Opening a dossier
The full dossier is its own prerendered page; the sidebar header morphs into the page header
(View Transitions API, progressive enhancement). A small locator map sits at the top; back
returns to the map in the exact prior state.

### 4.2 Dossier units (two, and only two)
- **Year dossier** (`/year/<n>`): what was happening everywhere in that year. Target: every year
  with evidence (~2,600).
- **Place-era dossier** (`/place/<slug>/<band>`): one place across one scrubber band. Bands
  come from one table in contracts: 250 y before −500; 100 y to 1000; 50 y to 1800; 25 y after.
  Place × exact year is not a unit (it cannot scale); a band dossier names its key years and
  links into their year dossiers.

### 4.3 Dossier anatomy (both units; components summoned by the data present)
**Elastic, not capped** (owner, 2026-09-28): no section has a length ceiling. A dense year
(1944) may run to 30,000 words; a sparse one to 3,000. Length follows the evidence (one
paragraph per distinct evidenced thread; every admitted entity gets a register note), and
the gates, not a number, refuse padding: closed world, "longer than its source", phrase and
restatement rules. The floor (I2) is a publish threshold only. The one hard limit is page
weight (I9): a dossier heavier than one page splits, the main page carrying In view, the
chapters and a register index, with the register opening by dimension on sub-pages.
1. **In view**: at least 3 paragraphs, a historian introducing the moment and naming its
   tensions.
2. **What flowed in**: vertical timeline of the earlier events that lead here, one sentence each.
3. **Chapters**: every dimension (§6.2) the evidence supports, never a fixed template, each at
   most once. Each: connected paragraphs + a portrait/figure strip (circular Commons images
   with one-line captions) + an inline timeline, map inset or **lineage tree** where the data
   exists.
4. **A primary voice**: a pull quote from a dated Wikisource text, when one exists.
5. **Born and died**: portrait strip with one line each.
6. **Echoes**: other years/places, one sentence each on why.
7. **Curiosities**: oddities from the evidence (the serendipity ambush).
8. **The register** (owner, 2026-09-28): a gated note on every admitted person, event and work,
   as long as its evidence in this unit supports, fairness-balanced, grouped by dimension and
   region. This is where the dossier's breadth lives: V1's 1543 carried 211 such
   notes (~37,000 words) and read as deep, while a page of chapters alone read thin. Headings
   are record names from data; notes pass the same gates as chapters.
9. **Who held the ground** (owner, 2026-09-28): the polities alive in the unit, by region, each
   with its ruler at the time and a reign bar placing the unit inside the reign; changes of
   hands marked. On place-era pages the same data draws a succession timeline.
10. **Disclosure** (§6.5).

Visual rhythm: prose → figures → timeline → prose → quote. **Every visual is drawn from data,
never from a model** (owner, 2026-09-28): timelines from dated records, maps from coordinates,
trees from Wikidata relations, number panels from sourced quantities (a figure with no evidence
label cannot enter a block). **Specimen blocks** give each kind of thing its own shape — a
battle's two sides with commanders, strengths and outcome; a literary work's title page with
its opening line; a discovery's plate; a treaty's parties facing each other; a disaster's reach;
a reign's bar — and the design system gives each kind its mood (restrained: accent, rule and
type, nothing cartoonish). A model may only choose which register entries a chapter features.
The month-by-month year strip and the map of where the unit happened are derived from register
dates and points. Components are summoned by the data present and built progressively, as
**prerendered static HTML** with ≤20 KB JS; the visual design is drawn from scratch (owner,
2026-10-17), not ported from V1.

### 4.4 Records (`/record/<slug>`)
Small dossiers for people, battles, works, places: blurb, dates, relationships (incl. lineage),
media, doors. Prerendered.

### 4.5 Discover (after cutover)
Surprise-me, curated walks, elsewhere-at-this-moment, who-walked-this-ground, today-in-time:
one page of thin views over the compiled dossiers and records, never separate lanes.

**Discovery mechanisms** (owner, 2026-10-17: "help people continuously fall down rabbit holes").
Each is a deterministic join over the published graph, built at compile time, never a model:
synchronism ("meanwhile", the same moment across regions, fairness-chosen); time-distance
surprises computed from dates at their stated precision; lifelines (who else was alive, ages);
a place's strata across eras; how-we-know (contemporary vs later accounts, disagreement shown);
prosopography (teacher, patron, influence paths between people); object and idea journeys
across places; "one hop further" doors at the foot of every page (one into an under-read region
or era); a shareable trail; surprise-me weighted toward the reader's gaps.

## 5. Architecture

### 5.1 Layout and dependency direction (I17: import only from lower rows)

```
apps/web/            SvelteKit: map app (client) + prerendered dossier/record pages
packages/contracts/  Zod: one definition per artifact family + shared enums (bands, dimensions,
                     lenses, regions, eras). Type + validator + published contract.
packages/llm/        provider client (chat + responses wires), gates (I7), audit (I8), repair
pipeline/src/
  sources/           one fetcher per source; pinned, checksummed, polite (UA, rate limit)
  vault/             content-addressed cache + manifest (sha256, revision pins)
  graph/             entities, dated relations, region/era tags, prominence, identity
  packets/           evidence packet per dossier cell (multilingual, translated-marked)
  prose/             ONE lane: packet → gated cells → audit → repair → adopted run
  compile/           ONE dossier compiler (year | place-era), records, map layers, indexes
  publish/           build dir, verify, atomic pointer, R2 sync, tiles
  cli.ts             thin: parses args and dispatches to one module function per command
```
contracts ← llm ← vault ← sources ← graph ← packets ← prose ← compile ← publish ← cli
(enforced by `.dependency-cruiser.cjs`).
The web app imports contracts types only.

### 5.2 Stack (unchanged, deliberately)
TypeScript + Bun workspaces, SvelteKit (static adapter, prerender), MapLibre + PMTiles,
tippecanoe, DuckDB for bulk joins, Zod, Biome, Cloudflare Worker + R2.

### 5.3 Engineering guardrails (I5; the senior-reviewer standard)
The test: an experienced engineer reading any file should find it obvious, idiomatic and
unsurprising. Enforced mechanically where possible:
- **Boundaries:** each module exposes one `index.ts`; no deep imports; dependency direction
  (I17) checked by `dependency-cruiser` in CI; no cycles.
- **Types:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`; no `any`, no
  non-null assertions outside tests; external data is parsed by Zod at the boundary, then
  trusted inside.
- **Dead code and duplication:** `knip` (unused files, exports, dependencies) and `jscpd`
  (copy-paste) in CI, zero tolerance. Replaced code is deleted in the same change.
- **Responsibility, not length:** a file does one thing its name says; the CLI only parses and
  dispatches; config is one Zod-validated object loaded once; no god files, no `utils` junk
  drawers, no speculative options or flags.
- **Errors:** fail loud with context at boundaries; no swallowed catches; retries only at the
  network edge, with bounded backoff.
- **Comments explain why, for the next reader of the code.** Project history, slice numbers,
  session narration and owner quotes belong in git and CHANGELOG, never in source.
- **Tests:** behaviour at module boundaries; golden differentials for ports and parsers;
  every gate has a test that fails when the gate is deleted; no tautological tests.
- **Frontend:** Svelte 5 runes; design tokens as CSS custom properties; no CSS framework, no
  component library; semantic HTML; keyboard and screen-reader paths tested (axe in CI);
  perf budgets (I9) per route.
- **Review:** every agent-written change gets an adversarial review by a different model plus
  architect review of contracts, gates and boundaries before merge.

### 5.4 Hosting (fits the Cloudflare free plan; verified 2026-09-28 against official docs)
Workers free: 100k Worker requests/day, 20k static files, 25 MiB/file; **static-asset requests
are free and unlimited** and do not invoke the Worker. R2 free: 10 GB, 10M reads/month, free
egress. Therefore:
- App shell + map page: Worker static assets.
- Dossier + record pages (prerendered HTML) and all JSON/tiles: R2 behind a custom domain with
  edge caching, so reads never invoke the Worker (needs an owner-bought domain; R4 slice).
  Until then, static assets up to the 20k-file limit.
- Images: never copied. Commons thumbnails hotlinked with attribution.
- Budget math: ~2,600 years + ~10,000 place-eras + records at ~60 KB ≈ 1 GB. Fits.
The Worker keeps only what must be dynamic (nothing, today).

## 6. Content model

### 6.1 Map lenses (seven, each a question the map can answer)
| Lens | Question | Grammar | Primary data |
|---|---|---|---|
| Rulers (default) | Who held this ground? | borders, capitals, ruler on hover | Cliopatria |
| Peoples | Who lived here beyond states? | language points/families, societies, ranges | Glottolog, D-PLACE |
| War | Who fought; where did the front move? | dated battle/siege marks, war extents | Wikidata |
| Cities | Where did people gather; what rose and fell? | population circles that grow/shrink | urban population datasets |
| Movement | What travelled: goods, faiths, scripts, plagues, peoples? | routes, diffusion fronts | OHM, route datasets, Wikidata |
| Earth | What went wrong; how far did it reach? | hazard marks + extents, climate strip | NOAA/Smithsonian, Wikidata |
| Ideas & Makers | Where was the world thinking and making? | typed marks (literature, art, architecture, science, medicine, thinkers), density by century | Wikidata |

A lens opens its place's dossier at the matching chapter. Every lens carries a coverage meter.

### 6.2 Dossier dimensions (fifteen chapter dimensions; each dossier picks 4–6)
Power & politics · War · Faith · Philosophy & ideas · Money & economy · Trade · Literature ·
Art · Architecture · Science & discovery · Medicine · Society · Everyday life · Catastrophe &
climate · Movement & encounter. Four standing sections complete every dossier (§4.3): what
flowed in, born and died, echoes, curiosities. The closed sets live in
`packages/contracts/src/taxonomy.ts`.

### 6.3 Lens data test (I12)
A lens ships when its dataset (licence verified from the official page) has features in every
era it claims, across ≥3 macro-regions per era where sources exist, at ≥ a floor set per lens
at spike time. Otherwise it waits.

### 6.4 Evidence
Wikidata (identity + relations spine, incl. P1066/P802/P737 lineage), Wikipedia in **all
languages** via sitelinks (not just English), Commons, Wikisource, WHE, Cliopatria, Pleiades,
PeriodO, Seshat, Glottolog, D-PLACE, OHM, AllMaps, plus lens datasets admitted by the spike.
Non-English evidence is translated to English by the writer model inside the packet step,
marked `translated: <lang>`, and disclosed.

**Licence policy** (each source's licence recorded in its pin, quoted from the official page):
CC0 / public domain / CC BY / ODbL may ship. CC BY-NC and BY-NC-SA may ship **while the site
stays non-commercial**, each such layer named in the disclosure (commercial use would require
removing them). GPL-licensed data (e.g. historical-basemaps) and academic-use-only data (e.g.
CHGIS) are **validation-only**: used in the accuracy audit, never shipped or redistributed.

### 6.5 Disclosure block (I16)
At the foot of every generated page, deterministic: "Written with AI assistance from public
sources. Prose drafted by <writer model>, checked sentence-by-sentence by <auditor model>;
every name and number was verified against the cited evidence; measured error rate for this
batch: <n>/100 sentences. Sources: <list with revision dates>. Translated from: <languages>.
Generated <date>, build <id>. Spot an error? <report link>." Plus the per-source licence
attributions. A page not yet audited (a preview) carries `audit: null` and says "not yet
checked by a second model" in place of the audit sentence; publish refuses it.

### 6.6 How a dossier is made (the anti-generic framework)
Generic prose comes from starved packets (V1's "generic dossiers from data starvation"). Models
get **no live tool or Wikidata access** while writing: live access is unreproducible, cannot be
closed-world gated, and breaks the provenance pin. Instead, richness is engineered into the
packet by a four-stage lane, all pinned and replayable:
1. **Harvest (code):** everything the vault holds for the unit: the year/place article in every
   language (translated, marked), the full articles of every event, person, work and place
   dated to the unit, Wikidata statements with precision/calendar/qualifiers, lineage edges,
   dated Wikisource texts, Commons media metadata, nearby-in-time records. Typically
   100–400 candidate items, full text, not snippets.
2. **Scout (model, closed choice):** reads the candidate index and returns *selections only*:
   the 4–6 dimensions, the threads that connect items, the curiosities, the "what flowed in"
   chain, and **requests for more** (by QID/article title) where a thread is thin. Code
   validates every selection against the closed candidate set, fetches and pins requested
   items (one round, capped), then re-harvests. Models choose among evidence; they never
   invent structure, IDs or links (amends P6 deliberately: selection from a closed set is
   allowed, creation is not).
3. **Write (model):** one call per chapter with that chapter's full evidence (tens of KB, not a
   4 KB extract), the scout's thread notes, the house style guide, and the framing rules.
4. **Audit + repair (different model):** every sentence graded; flagged sentences rewritten with
   the reason and re-gated; unrepairable chapters dropped (I8). Output is an adopted run.
**Multi-pass for rich units** (owner, 2026-09-28). A dense unit (1950: 87,931 dated Wikidata
items) cannot be scouted or written in one call without the model skimming. The lane scales
by passes, never by cutting evidence:
- *Scout in rounds:* the candidate index is split into shards no larger than the measured
  reliable reading size; each shard's scout selects from its own closed set; a final scout
  chooses among the shard winners. Every round's output is validated against its closed set.
- *Write by thread when a chapter is heavy:* a chapter whose evidence exceeds the reliable
  size is written thread by thread (each thread with its full evidence), then a stitch pass
  may only order, connect and trim those gated sentences; its output is re-gated against the
  union of the threads' evidence.
- *Edit pass across chapters:* after every chapter is gated, one pass reads the whole dossier
  for restatement, monotony and missing connections (I7b) and returns edits, which are
  re-gated like any other prose.
- The reliable reading size is **measured, not assumed**: a recall test (plant known items
  in growing packets, ask the scout to find them) per model, recorded in the bake-off (I13),
  re-measured when a model changes. A sparse year stays single-pass.
Dossier generation is **asynchronous**: once R3 lands, campaigns run unattended on free models
in the background while R4–R6 proceed; the renderer consumes whatever adopted runs exist.

### 6.7 Accuracy of the map and dates
- **Dates:** Wikidata precision (century/decade/year/day) and calendar model (Julian/Gregorian)
  are carried and rendered honestly ("c. 1350s", "1453 (Julian)"); never widened to a false
  exact year. Earliest/latest-date and sourcing-circumstance qualifiers become hedges.
- **Names:** period-appropriate place names (Constantinople in 1453) from dated name statements
  and historical gazetteers, the modern name as a secondary line.
- **Borders:** Cliopatria stays the base; every polity carries a "borders approximate" note and
  its attested span. An **accuracy audit** (R2) samples (year, point) pairs and compares
  Cliopatria against independent sources admitted by the spike (e.g. modern-era country
  borders, regional historical GIS, OHM, Wikidata dated containment); disagreement rate is a
  scoreboard number and disagreements are reviewed, not silently resolved.
- **Places:** coordinates cross-checked between Wikidata, Pleiades and gazetteers; outliers
  (>50 km disagreement) are flagged before a place is seated.

### 6.8 Design direction (R4)
Editorial, typography-first, warm light ground (FT / NYT / Pudding tier), no template patterns.
The page must feel like a hand-edited broadsheet of that year: a large year numeral, sidenote
margins for dates and doors, circular portraits, elegant SVG timelines and lineage trees, pull
quotes set as primary voices, a palimpsest motif (the faint trace of earlier years beneath)
used with restraint. R4 renders **three distinct directions** on real 1543 evidence; the owner
picks one before it becomes the component set.

## 7. Fairness (I15)

- **Grid:** regions {Africa, West Asia & North Africa, South Asia, East Asia, Southeast Asia &
  Oceania, Central Asia & steppe, Europe, the Americas} × eras {before −500, −500–500,
  500–1000, 1000–1500, 1500–1800, 1800–now}.
- **Floors:** each cell gets ≥ 60% of the per-cell mean of the batch, unless the spike records
  the cell as source-poor (then it shows the gap meter).
- **Selection:** prominence is measured across all language editions (sitelinks + article
  length), never English alone; the 15% weirdness quota stays.
- **Framing rules** in the prose prompt and gate: no "discovered" for arrival; named local
  actors when the evidence has them; perspectives attributed.

## 8. Labor model

- **Architect (Claude):** contracts, gates, module boundaries, review at merge, taste.
- **Coders (cheap models via the `opencode` CLI, verified available 2026-09-28):**
  deepseek-v4-flash, mimo-v2.6-flash, kimi-k2.7-code, glm-5.3. Each takes one ticket in its
  own git worktree with **disjoint file ownership** and acceptance tests written first. At most
  **five** in parallel (owner, 2026-09-28: raised from three; the models are free and the
  architect's merge review is the bottleneck). Output passes the gate, then an adversarial review by a *different*
  model, then architect review for contracts/gates only.
- **Writers:** the winner of the bake-off (space-bunny, longcat-2.5, mimo-v2.6-flash,
  deepseek-v4-flash, step-5-preview (owner, 2026-10-11)) on identical packets, graded by one fixed auditor.
- **Auditor:** deepseek-v4-flash or -pro (must differ from the writer; GLM excluded because its
  provider content-filters violence and death, which history needs).
- **Owner:** reads five rendered pages per phase against the rubric (would a stranger finish
  it? did anything surprise me? is the first sentence alive? is every name a door? does this
  layer time? is the world fairly represented?).

## 9. Phases (the reshape)

The live site stays on the `pre-reshape` build until cutover (R6); old code is deleted freely
as its replacement lands.

**R0 — Constitution + data spike.** This plan; vision updated; lens datasets verified
(licence, coverage, regional balance). *Finish: plan adopted, spike report summarized in
CHANGELOG, lens list confirmed.*

**R1 — Skeleton.** Contracts for the five families (units, bands, eras, regions, lenses,
dimensions, dates with precision and calendar, doors, disclosure); the I5/I17 guardrail gate
(`bun run check`: biome, strict tsc, dependency-cruiser layering, knip, jscpd, tests);
`scripts/agent.sh` (worktree + cheap writer + gate + different-model review); all pre-reshape
code deleted. Modules, the CLI, the web app and the Worker are created by the slice that
first gives them content (no empty scaffolding).
*Degradation: contracts + layout only; agent runner by hand.*

**R2 — Foundations ported.** sources, vault, graph, identity rewritten; pinned fixtures
reproduce byte-identically; region/era tagging; multilingual sitelink fetch; fairness grid
computed; date precision/calendar carried; the map accuracy audit (§6.7) run and its
disagreement rate recorded. *Degradation: English + zh/ar/es only.*

**R3 — One prose lane.** (Its `packages/llm` port — provider, gates, audit — may run alongside R2, owner 2026-09-28: it sits below `graph` and needs nothing from it.) The §6.6 lane (harvest → scout → write → audit/repair), gates ported
against the golden fixtures, translation marking, writer bake-off recorded (I13). From here the
year campaign runs **in the background** on free models while R4–R6 proceed.
*Degradation: DeepSeek writes and Pro audits.*

**R4 — Dossiers rendered (the beta).** One compiler + prerendered renderer (V1 design lineage)
for year 1543 and place-eras Constantinople 1400–1450, Timbuktu 1300–1350 and Vijayanagara
1500–1550 (owner, 2026-09-28), plus the first years the background campaign has adopted;
disclosure. The beta ships on a new workers.dev Worker (owner, 2026-09-28); the custom domain
comes before public launch. The live map stays on `pre-reshape` until R5/R6. Owner rubric
read. *Degradation: year dossier only.*

**R5 — Map rebuilt.** Tiles ported, scrubber, Rulers + Peoples lenses, sidebar as compact
place-era dossier, search, perf budgets. *Degradation: Rulers only.*

**Launch path** (owner, 2026-10-17: go live early as a beta and grow in public): dossier
redesign + bake-off → lane depth (In view's job, regional harvest, scout checks, lifelines) →
sketches for every year and seated place → map with the sidebar → discover, perf, domain →
**public beta**, then campaigns add dossiers continuously. Models: free writers where they pass
the bake-off, DeepSeek v4.1 Flash grading within the Go plan ($10/month).

**R6 — Cutover.** New build published; remaining old code deleted; walks/explore rebuilt as
thin views. *Then campaigns:* years and place-eras in fairness-balanced batches (25 → 100 →
500), lenses added one at a time as their data tests pass. Weekly scoreboard; a zero-growth
fortnight is an alarm.

## 10. Scoreboard

Years shipped · place-eras shipped · words shipped · fairness grid (min cell fill) · fused/100
per batch · cost per dossier · doors inward % · five perf numbers · knip/jscpd findings (zero).

## 11. Execution protocol

One session = one slice ending green (`palimpsest-session` skill). Closing ritual: gate →
deploy if reader-visible → one fresh-context adversarial review → ledger row ☑ → docs →
rewrite PROGRESS (≤50 lines) → CHANGELOG (≤5 lines) / LEARNINGS (only new patterns) → commit.
Bugs get a reproduction test before the second fix attempt. V1 (`History Joice`) was deleted
from disk 2026-10-17 (its `main` is on GitHub); the build stays in this repo. Naming: V1 = History Joice; the deleted
failed rewrite inside V1 is "the salvage/v2 rewrite"; the pre-reshape state of this repo is
"pre-reshape".

## 12. Session Ledger (append-only; the source of truth for what is done)

Pre-reshape history (slices ①–㉘, SP2–SP5) is in git at tag `pre-reshape`.

| # | Slice | Status | Date | Note |
| --- | --- | --- | --- | --- |
| R0 | Constitution + vision update + lens data spike | ☑ | 2026-09-28 | Plan rewritten; V1 UI reviewed live (shell kept, content rebuilt); 5-report spike, licences hand-verified; lens order Rulers/Peoples/Cities/War first. Planning slice: no reader-facing number moved. |
| R1 | Skeleton: layout, contracts, I5/I17 CI, thin CLI, agent runner, deletions | ☑ | 2026-09-28 | Pre-reshape code deleted; contracts rewritten (21 tests); `bun run check` guardrail gate proven on planted violations; agent runner proven both halves (mimo wrote formatBand; fenced mimo review found a real untested invariant, now tested). CLI/web/Worker deferred to the slices that fill them. No reader-facing number moved (infrastructure). |
| R2 | Foundations ported (differential), multilingual, fairness grid | ☐ | | |
| R3 | One prose lane + writer bake-off | ☐ | | |
| R4 | Dossiers rendered (4 pages) + hosting on custom domain | ☐ | | |
| R5 | Map rebuilt (Rulers + Peoples), sidebar, search, perf | ☐ | | |
| R6 | Cutover + thin explore views | ☐ | | |

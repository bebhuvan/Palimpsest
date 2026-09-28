# The Vision — Palimpsest

*A standalone statement of the idea, the goal, and what success looks like. Written for every
future collaborator, agent, and instance: read this first. Every technical decision anywhere in
the project must be answerable to this document.*

---

## 1. The idea in one paragraph

**A map is the gateway to serendipity.** You land on a world map with a time scrubber spanning
all of recorded history. You drag, you click, and you are *reading within seconds* — not
metadata cards, not link lists: prose, people, pictures, timelines, battles, poems, plagues,
trade routes, ideas. Every name is a door. You follow doors — from a siege to the Ottoman court
to a Venetian glassmaker's guild to a treaty nobody talks about — and an hour later you've
crossed three centuries and four continents through nothing but internal links, and you know
things you never knew you didn't know. The product's job is to induce a yearning to know more
about history — and then to satisfy it, again and again, honestly.

## 2. Why: the purposes behind the serendipity

The rabbit holes are the mechanism, not the goal. Behind them:

1. **Identity and belonging.** Help people learn where they come from, who they are, and who
   walked the ground they stand on — the kings and the poets, and also the unnamed millions.
2. **Inspiration.** If a teenager lands here and walks away wanting to study history — to
   become a historian — that is the highest possible outcome of this site.
3. **The truth, beautiful and horrible.** Show the good, the bad, the ugly: the bloodbaths and
   the massacres, and the true beauty — poetry, architecture, ideas, the glories of the past —
   without varnish and without melodrama. The full human register.
4. **Understanding change.** How things got from there to here: borders, beliefs, knowledge,
   daily life, power. Nothing helps you feel change like dragging a time scrubber over a map.
5. **Discovery as a habit.** Serendipity should not be luck; it should be *designed*. Every
   surface must hand the reader a thread to pull.

## 3. The core product loop

1. **Land on the map.** A quiet, beautiful world map; a banded time scrubber from 3400 BCE to
   today; lens controls; search. Nothing competes with the map.
2. **Click a place.** A rich sidebar opens — the first port of call (§5).
3. **Follow doors.** People, battles, works, years, disasters — every one is an internal page
   with its own story and its own doors (§7).
4. **Open a year.** The dossier: what was happening *everywhere* in a given year, across all
   dimensions (§6).
5. **Wander.** Trails, "elsewhere at this moment", nearby-in-time-and-space — designed
   serendipity (§8).

The loop never dead-ends. Outbound links (Wikipedia, Wikisource, World History Encyclopedia,
Wikimedia Commons) exist and are honored — but they come *after* internal doors, as "keep
digging", never as the default exit.

## 4. The lenses: questions the map can answer

History is not one story. A map is good at *where*, *how far*, *what spread*, *what rose and
fell*, and *what happened at the same time*, so each lens is one such question, backed by real
data (reshaped 2026-09-28; the old six were textbook categories with no map grammar):

| Lens | The question |
| --- | --- |
| **Rulers** | Who held this ground? (borders, capitals, rulers) |
| **Peoples** | Who lived here beyond states? (languages, societies, nomadic ranges) |
| **War** | Who fought, and where did the front move? |
| **Cities** | Where did people gather, and which cities rose and fell? |
| **Movement** | What travelled: goods, faiths, scripts, plagues, peoples? |
| **Earth** | What went wrong, and how far did it reach? (eruptions, quakes, epidemics, famine, climate) |
| **Ideas & Makers** | Where was the world thinking and making? (literature, art, architecture, science, medicine, philosophy) |

Rules: a lens exists only when its data covers the eras it claims; it shows a coverage meter
where sources are thin; it changes the map's visual language, and it opens a place's dossier at
its matching chapter. The textual side is richer than the map: dossiers draw on fifteen
dimensions (power, war, faith, philosophy, money, trade, literature, art, architecture, science,
medicine, society, everyday life, catastrophe and climate, movement and encounter), choosing
the four to six each moment's evidence best supports, plus four standing sections: what flowed
in, born and died, echoes, curiosities.

**A fair world.** No region or era is silent because English Wikipedia is. Evidence is read in
every language Wikipedia offers and translated to English with disclosure; selection is balanced
across regions and eras as a build gate; peoples without states, ordinary life and the
non-canonical get deliberate room; gaps are shown, never read as "nothing happened".

## 5. The sidebar: written, not generated

When a history buff clicks a place, what opens must feel like it was written by an editor who
knows the place. The standing order:

1. **Prose first — three to five paragraphs** about what this place *was at the selected
   moment*: orientation, character, the story of then. Never metadata. This is the gate.
2. **The timeline strip** — the polity's arc (inception → dissolution), the ruler(s) *at this
   moment* with reign bars, the predecessor→successor spine.
3. **The people constellation** — the named humans of this place and time: kings, warlords,
   popes, poets, authors, scientists, philosophers, artists, generals. If Copernicus, Newton,
   Galileo, or a pope belongs here and now, they are here. Rendered as a small build-time
   diagram grouped by domain (rulers, thinkers, artists, clergy), each with a portrait, a
   one-to-two-sentence blurb from their own biography, and a door.
4. **Battles and wars** — a standing omission in every previous version; never again. Wars in
   progress, battles fought here, part-of chains.
5. **Works, buildings, landmarks, natural wonders, disasters** — what was made, built, written,
   lost.
6. **Trade routes** — what moved through here, to where, at this time. Rich, not a stub.
7. **Culture, science, religion, philosophy, poetry, art, music** — the whole register, in
   prose, tables, timelines, images — whatever the material deserves.

Hard rules that make it brilliant rather than a link salad:

- **No bare labels, ever.** Every item carries a real blurb (1–2 sentences, grounded in that
  item's own source text, generated under validation gates at build time). The compiler
  refuses to emit a naked name. "Random one-line headings with no context" is the definition
  of failure and is structurally impossible.
- **Maximum five items per chapter**, chosen by narrative connection to the place's story at
  that year — never raw popularity.
- **Every named thing is a clickable internal door.** Not a feature; the product.
- **The sidebar links into the full dossier** for the place — the sidebar is the gateway, the
  dossier is the depth. Dossiers come in two units only: the **year** (the world in that year)
  and the **place-era** (a place across one scrubber band); see BUILD_PLAN §4.
- **Every generated page discloses itself**: which models wrote and checked it, from which
  sources and revisions, what was translated, and the measured error rate.

## 6. The year dossier: every year, rich and honest

The second surface. A year page answers: *what was happening?* — and it exists for **every year
within the reasonable bounds of available evidence**, not just famous ones. Its anatomy:

- **Lede** — assembled from the year's top subjects (named, never "assembles 125 records").
- **Theme paragraphs** — 2–4 short grounded essays on the year's throughlines ("anatomies and
  heavens: Vesalius and Copernicus both appeared in 1543…"), each citing its records.
- **The world at this year** — rulers, wars in progress, plagues active, polities on the map.
- **The register** — the full record set grouped by lens, prominent ones starred, verbatim.
- **Threads out** — related years (born 1543 → died 1616), mapped places where this year's
  events happened (the map join), doors for every named subject.
- **Pictures** — portraits, works, sites, with rights-cleared captions.
- **Nice headings, sub-descriptions, real organization** — it must read as if an editor had
  been through it.

### The central challenge: deterministic, but never machine-looking

Evidence packets are assembled mechanically from the Wikimedia vault; pages are composed by
deterministic compilers; small prose cells (blurbs, ledes, themes) are generated under strict
validation — every name and number must exist in that cell's evidence, hedges preserved,
fail-closed on source drift. The floor is honest without generation; richness is additive and
checksum-bound. **Depth for every year is the point**: mechanical assembly + cheap generation
is what makes 2,700+ year pages affordable.

### The economics (measured, not hoped)

| Tier | Years | Approach | Cost/year | Total |
| --- | --- | --- | --- | --- |
| A — famous | ~300 | multi-pass rich | $0.30–1.00 | ~$150–300 |
| B — has year article | ~2,200 | single-pass rich + gated prose | $0.05–0.20 | ~$150–450 |
| C — thin/ancient | ~500 | deterministic + honest gaps | ~$0.01 | ~$5 |

Chinese frontier-adjacent models (DeepSeek/GLM class) make the whole corpus a few hundred
dollars — and **regeneration is a fraction of that**, because *the evidence pack is the durable
asset; the prose is a disposable cache*. When better models arrive, re-run the prose layer for
pennies. Storage: ~1–2 GB of text + optionally ~5 GB of images — trivial.

## 7. Doors and records

Every person, battle, work, place, year, and disaster named anywhere is a first-class record
with its own page: identity, dates, prose, media, relationships, and doors onward. Record pages
are small dossiers, not stubs. **Nothing named is ever a dead string.** The publish step
guarantees graph completeness: if a published page names it, the door resolves internally.

## 8. Designed serendipity

- **Nearby in time and space** — entities ranked by spatio-temporal distance from the current
  selection.
- **Trails** — from a person: places they touched, contemporaries, patrons, opponents. From a
  conflict: its battles, its peace. From a work: the author's other works.
- **Elsewhere at this moment** — the year's most prominent happenings in *other* regions.
- **A serendipity landing** — a curated, rotating front door of exceptional stories for
  visitors who don't yet have a place in mind.

## 9. Sources: use the whole vault

Fully leveraged, not skimmed: **Wikipedia** (extracts, sections, chronicles), **Wikidata**
(the identity and relationship spine — narrative-first predicates), **Commons** (rights-cleared
media), **Wikisource** (primary texts — the credibility layer), **Wikiquote**, **World History
Encyclopedia** (permissive license; currently unfetched — fix that), plus the map stack:
**Cliopatria** (polity shapes), **Pleiades** (ancient world gazetteer), **PeriodO** (period
definitions), **Seshat** (comparative social-science variables), **OpenHistoricalMap** (local
detail), and georeferenced scans (**AllMaps**) as an authenticity layer. Every source carries
its license and revision pin; missing coverage is shown as missing, never dressed up.

## 10. Engineering values

- **Speed from the get-go**: fast map, fast sidebar, small bundles, no giant files. Depth and
  speed are not in tension; precomputed build-time artifacts are how both are achieved.
- **Everything build-time and static.** No LLM, no keys, no live queries in the browser.
- **Provenance is not optional**: revision-pinned, checksummed, fail-closed on drift.
- **Clean isolation**: the build lives in its own folder; big work is delegated deliberately
  (fast coding models for bulk component work; the architect instance owns structure and taste).
- **Few artifacts, few docs.** Five artifact families, a handful of documents. Growth requires
  a deletion.

## 11. The test of success

Not time-on-page. It is the reader who arrives looking for one battle and leaves having fallen
down four rabbit holes they didn't know existed — a poet, a treaty, a plague, a guild — and
the honest horror and beauty of it all made them want to learn more history. If the sidebar
reads like an editor wrote it, if every year has a page worth reading, if every name opens a
door, and if a stranger's first hour feels like wandering a library that rearranges itself into
stories — the dream is real.

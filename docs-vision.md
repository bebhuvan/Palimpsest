# The Vision — Palimpsest

_A standalone statement of the idea, the goal, and what success looks like. Written for every
future collaborator, agent, and instance: read this first. Every technical decision anywhere in
the project must be answerable to this document._

---

## 1. The idea in one paragraph

**A map is the gateway to serendipity.** You land on a world map with a time scrubber spanning
all of recorded history. You drag, you click, and you are _reading within seconds_ — not
metadata cards, not link lists: prose, people, pictures, timelines, battles, poems, plagues,
trade routes, ideas. Every name is a door. You follow doors — from a siege to the Ottoman court
to a Venetian glassmaker's guild to a treaty nobody talks about — and an hour later you've
crossed three centuries and four continents through nothing but internal links, and you know
things you never knew you didn't know. The product's job is to induce a yearning to know more
about history — and then to satisfy it, again and again, honestly.

## 2. Why: the purposes behind the serendipity

The rabbit holes are the mechanism, not the goal. Behind them:

1. **Conscious historical memory — who we are and where we come from.** Help people cultivate a
   living, conscious memory of the past: who walked the ground they stand on, how their language,
   livelihood, and customs came to be — the kings and the poets, and also the unnamed millions.
   In learning history honestly, people learn something true about themselves.
2. **Cosmopolitanism, "Never Immaculate, Always Braided", and the antidote to revisionism.** Everywhere in the
   world today, history is weaponized through pointless sectarian debates, myths of civilizational
   purity, and ideological revisionism. When you actually look at a place across time — its trade,
   migrations, borrowed scripts, shared plagues, translations, marriages, food, clothing, coins,
   poems, gods, and wars — one cultural-anthropological truth becomes undeniable: **we are never
   immaculate; every person and culture is a palimpsest of encounters.** By making linkages between
   geographies and peoples viscerally visible, this project expands a reader's vision, shrinks the
   sense of "otherness," and shows humanity braided together as citizens of one small world.
   - **Scholarly honesty over forced linkage:** Show real, documented connections across space and
     time — and **never invent connections where none are attested.** Where surviving records show
     no direct contact, present _Same Sky_ simultaneity honestly as simultaneity, never fabricated
     linkage.
3. **Inspiration.** If a teenager or curious stranger lands here and walks away wanting to study
   history — or simply immune to cheap historical propaganda because they saw the primary complexity
   for themselves — that is the highest possible outcome of this site.
4. **The truth, beautiful and horrible — across the full human register.** Show the good, the bad,
   the ugly: the bloodbaths, famines, follies, and massacres alongside poetry, science, music,
   love letters, humor, mavericks, and architecture — without varnish and without melodrama.
   History belongs equally across **8 balanced human dimensions**:
   1. _States, Law & Political Thought_ (kings, republics, rebellions, political philosophers)
   2. _Math, Science, Medicine & Nature_ (astronomy, physics, atomic science, chemistry, biology, botany, medicine, psychology, neurology)
   3. _Art, Literature & Beauty_ (great poems, epics, novels, drama, painting, sculpture, architecture, music, cinema)
   4. _Faith, Philosophy & Worldviews_ (religions, heresies, ethics, logic, translation houses, pilgrimage hubs)
   5. _Trade, Money & Everyday Materiality_ (crops, spices, textiles, coinage, credit, guilds, crafts)
   6. _Shocks, Blood & Earth_ (wars, sieges, plagues, famines, earthquakes, volcanoes, climate shifts)
   7. _Mavericks, Humor, Women & Untold Lives_ (eccentrics, travelers, satirists, women scholars, comic turns)
   8. _Primary Voices & Archival Artifacts_ (letters, inscriptions, court records, district tables, museum objects)
5. **Understanding change, non-linearly.** History is not a forced textbook march from Ancient
   Greece to the modern West. Let anyone drop in at _any_ coordinate and _any_ moment in time,
   follow linkages outward, and feel how borders, beliefs, economies, and daily life actually
   shifted.
6. **Discovery as a habit & "Zero Dead Clicks."** Serendipity should not be luck; it should be
   _designed_. Every surface must hand the reader an irresistible thread to pull, and **every click
   anywhere on Earth** — any beacon, polity, city, language, map dot, or bare land/ocean coordinate
   — resolves down a deterministic 4-tier ladder (**Bespoke Enriched Record → Universal Ground /
   Maritime Stratigraphy → Verified Wikipedia / Parsoid Rabbit-Hole Fallback → _Same Sky_ / Nearby
   Serendipity**) so visitors never hit an empty stub.

## 3. The core product loop (the 3-Gear Living Spatial Workbench)

1. **Gear 1 — Land on the 3D Globe & Discovery Dock.** An interactive MapLibre 3D Globe (smoothly
   toggleable to 2D Flat) spanning 3400 BCE to 2024 CE on a piecewise-warped timeline scrubber with
   story-density sparkline & timelapse playback, **6 human-first spatial lenses**, universal search,
   **Everyday Origin Trails** (_Chili Pepper_, _Coffee_, _Zero_), and glowing **Story Beacons** across
   every region.
2. **Gear 2 — Split-Screen Lens Studio.** Click any beacon, arc, city, trail stop, or polity and
   the screen splits: a rich editorial dossier opens _beside_ the live globe — and as you read, hover
   trade partners, trace dynasty trees, or inspect primary letters, the globe choreographs **curved
   great-circle connection arcs** across the planet in real time.
3. **Gear 3 — Full-Screen Illustrated Broadsheet & Almanac (`/dossier/<slug>`, `/trail/<slug>`, `/explore`).**
   Dedicated zero-WebGL prerendered static HTML pages with canonical URLs and structured Schema.org
   metadata for deep reading, SEO, and sharing — with a one-click jump back onto the 3D globe.
4. **Wander.** Follow _No Pure People_ connection arcs, _Postmark Arcs_ from primary letters,
   _Same Sky_ contemporaries, _Everyday Origin Trails_, Bridge Cards, and _Surprise Me_ — designed
   serendipity at every click.

The loop never dead-ends. Outbound links (Wikipedia, Wikisource, World History Encyclopedia,
Wikimedia Commons, Met/Cleveland/AIC museums) are honored and cited — _after_ internal doors and
visual connections, never as the default exit.

## 4. The 6 human-first spatial lenses: questions the globe can answer

History is not one story. A map is good at _where_, _who lived & ruled there_, _what everyday things moved_,
_what faiths & scripts traveled_, _what shocks reshaped societies_, and _what people made and wrote_.
Each of the 6 map lenses transforms what the globe physically draws:

| Lens                      | The question                                                          | Visual grammar                                                                                |
| ------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Crowns & Peoples**      | Who ruled this ground, and what languages & cities thrived here?      | Polity borders (Cliopatria), Glottolog languages & family homelands, Chandler/Modelski cities |
| **Trade, Crops & Routes** | How did spices, silver, crops, and caravans braid the world?          | Great-circle trade, crop diffusion & diplomatic arcs, coastal monsoon ports & city circles    |
| **Faiths & Scripts**      | How did scripts, faiths, pilgrimages, and translations cross borders? | Pilgrimage & script transmission arcs paired with language family homelands                   |
| **Wars, Plagues & Earth** | What wars, sieges, plagues, and climate shocks reshaped societies?    | Dashed war & pandemic vectors alongside active polities & urban destruction histories         |
| **Craft, Science & Art**  | What were makers, astronomers, poets, and builders creating?          | Centers of print, astronomy, medicine, architecture & metallurgy linked across regions        |
| **Eyewitnesses**          | What did real women and men alive right then write, see, and feel?    | _Postmark Arcs_ from primary letters (_Paper Lanterns_), _Akshara_ texts, and Wikisource      |

Inside any Place or Year Dossier, up to 8 granular **facets** (_Crowns & Dynasties_, _Food & Daily Life_,
_Trade & Exchange_, _Faiths & Scripts_, _Wars & Sieges_, _Plagues & Earth_, _Craft, Science & Art_,
_Primary Voices_) are summoned **dynamically only when real evidence exists** — never empty tabs.

**A fair world.** No region or era is silent because English Wikipedia is. Peoples without states,
monsoon ports, African empires, and non-Western scholarship get first-class seats; gaps are shown
honestly, never read as "nothing happened".

## 5. The Studio & Broadsheet: rich, visual, cited

When a visitor clicks a place or year, what opens must feel written by a brilliant historian who
brings maps, trees, portraits, and primary voices onto the table:

1. **The Historian's Briefing** — sharp headline, synthesis paragraphs, and **"What to Watch Out
   For"** turning points that orient the reader immediately without dry textbook filler.
2. **Branching Dynasty & Succession Trees** — interactive SVG lineage diagrams built deterministically
   from structured ruler/parent data, paired with portraits and reign spans.
3. **"No Pure People" — Connected Geographies** — clickable connection cards wired to live curved
   arcs on the globe so interconnectedness is felt spatially.
4. **Primary Voices ("From the Archive")** — verbatim letters (_Paper Lanterns_), economic &
   district records (_Akshara_), and Wikisource/chronicle passages, with **"Trace Postmark Arc on
   Globe"** controls.
5. **"Same Sky" Contemporaries** — horizontal synchronicity bar showing who else was alive across
   the world at that exact moment, and at what age.
6. **Rich Entity Catalog** — circular portraits, paintings, works, and artifacts with short hooks
   expandable into full blurbs — never bare naked names, and every claim pinned to its citation.

## 6. Economics & the role of LLMs

- **85% deterministic ($0):** Polity polygons, coordinates, dates with precision/calendar, dynasty
  trees, city populations, language distributions, museum objects, and verbatim primary letters come
  straight from structured evidence via code — fast, exact, zero hallucination.
- **15% offline batch synthesis (pennies per dossier):** Cheap frontier/flash LLMs generate what code
  cannot: sharp _Historian's Briefings_, cross-regional connection insights, and vivid entity blurbs
  in offline batches (~$0.01–$0.03 per dossier), with strict source-citation provenance on every item.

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
- **Elsewhere at this moment** — the year's most prominent happenings in _other_ regions.
- **A serendipity landing** — a curated, rotating front door of exceptional stories for
  visitors who don't yet have a place in mind.

## 9. Sources: open gateway first, original archival soul second

1. **Stage 1 — Open encyclopedic, museum & cartographic gateway:**
   - **Encyclopedic & Linked Graph:** **Wikipedia** (multilingual), **Wikidata** (identity,
     dynasties, events), **Commons** (rights-cleared portraits & historical art), **Wikisource** &
     **Wikiquote**, **World History Encyclopedia**.
   - **CC0 Museums, Coins & Primary Texts:** **The Met Museum API**, **Art Institute of Chicago
     (IIIF)**, **Cleveland Museum of Art**, **Smithsonian Open Access**, **Nomisma.org** (coin
     mints & hoards), **Project Gutenberg / Gutendex**, **Internet Archive**, **Chinese Text
     Project**, **Sefaria**, and **Perseus / Scaife**.
   - **Historical Cartography & Demography:** **Cliopatria / Seshat** (borders & social variables),
     **Pleiades** (ancient gazetteer), **World Historical Gazetteer**, **PeriodO**, **Glottolog 5.3**
     (global languages), **Reba/Chandler/Modelski** (city populations), **Maddison Project**,
     **ORBIS / OWTRAD** (trade routes), **OpenHistoricalMap**, and **Allmaps** (georeferenced maps).
     Every source carries its license and citation; missing coverage is shown honestly, never fabricated.
2. **Stage 2 — Original primary digitization & archival research (the irreplaceable moat):**
   Progressively deepen the portal from secondary encyclopedias into rare primary material
   digitized directly by the founder:
   - **Akshara** (`~/Documents/Akshara wokspace/akshara_new_portable`): 43+ newly digitized rare
     historical books (with 1,002 extracted tables) on Indian history, economic history, and
     _Indian District Handbooks_ — granular local history almost nobody online has seen.
   - **Paper Lanterns** (`~/Documents/Akshara wokspace/Paper Lanterns New`): 5,048+ compiled primary
     letters across 45 volumes — East India Company dispatches (1602–1617), Tipu Sultan, Aurangzeb,
     Newton, Tagore, Dostoevsky, and historical love letters — anchored to exact places and dates.
     Dropping into a place and year shouldn't stop at a Wikipedia summary; it opens an actual letter
     written from that port in that monsoon, or a district gazetteer table of who lived there and what
     they wove.

## 10. Engineering values

- **Speed from the get-go:** Node 26 + TypeScript 6 + SvelteKit + MapLibre GL + PMTiles. Precomputed
  static artifacts + HTTP Range vector tiles mean instant loads and 60 fps time-scrubbing.
- **100% Cloudflare static edge + mobile-ready API:** Served from Cloudflare Workers Static Assets
  and Cloudflare R2 CDN (`/tiles/*.pmtiles` + `/api/v1/*.json`), sharing one clean JSON + PMTiles
  contract across Web today and native mobile later. No browser LLM calls or keys.
- **Evidence-based rigor, zero ceremony bloat:** Mechanical checks enforce boundaries, dead code,
  duplication, strict 5-doc cap, and real boundary tests (no test sprawl).
- **Provenance is non-optional:** Every claim carries a `SourceCitation`; missing links fail build.

## 11. The test of success

Not time-on-page. It is the reader who arrives looking for one battle and leaves having fallen down
four rabbit holes they didn't know existed — a monsoon dispatch, a dynasty split, a coin hoard, a
poet — and saw in one glance that no civilization was ever an island. When the globe choreographs
connections as you read and serendipity ambushes you at every click, the dream is real.

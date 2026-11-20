# Atlas of When — V3 Master Specification & Build Plan

Status: adopted 2026-11-20 (clean-slate V3 rebuild; prior V2 state preserved at git tag `v2-reshape-archive`).
Authority chain: `docs-vision.md` (why & soul) → `BUILD_PLAN.md` (this spec) → `PROGRESS.md` (live state).
This repository enforces a **strict 5-document cap** (`README.md`, `AGENTS.md`, `BUILD_PLAN.md`, `docs-vision.md`, `PROGRESS.md`).

---

## 1. Core Paradigm: The 3-Gear Living Spatial Workbench

Instead of a silent map lobby leading away to an isolated essay wall, Atlas of When keeps geography, visual structure, and rich historical synthesis fused across three fluid gears:

1. **Gear 1 — 3D Globe ↔ 2D Flat Map + Discovery Dock + Warped Scrubber:**
   - Default MapLibre GL v6 `globe` projection (no Mercator distortion shrinking Africa or South Asia; ocean and Silk Road arcs curve truthfully) with 1-click Globe / Flat toggle and z8–z14 OpenHistoricalMap detail overlay.
   - Piecewise-warped timeline scrubber (`3400 BCE` → `2024 CE`, skipping year zero) with story-density sparkline and `▶ Play` timelapse filtering GPU-backed `.pmtiles` era layers (`ancient`, `medieval`, `early-modern`, `modern`) and surfacing **Story Beacons** alongside a collapsible **Discovery Dock** (_Everyday Origin Trails_ & _3 Threads to Pull_).
2. **Gear 2 — Split-Screen Lens Studio + Trail Runner (~48% panel + live reactive globe):**
   - Clicking any Story Beacon, Connection Arc, City, Polity, or Origin Trail opens interactive exploration alongside the living globe (with a 3-snap bottom sheet on mobile viewports).
   - Hovering trade routes, clicking **"Trace Postmark Arc on Globe"**, toggling **`[Original Print ↔ Modern Spelling]`**, or stepping across stops animates curved spherical great-circle arcs (safely split across `±180°`).
3. **Gear 3 — Dedicated SEO Broadsheet, Trail & Almanac Pages (`/dossier/<slug>`, `/trail/<slug>`, `/explore`):**
   - Static zero-WebGL HTML routes (zero `maplibre-gl` CSS/JS, self-contained JSON payload — no `O(N²)` index embedding) emitting canonical links, OpenGraph tags, `sitemap.xml`, `robots.txt`, and Schema.org `application/ld+json`.

---

## 2. The 6 Human-First Spatial Lenses & 8 Dynamic Dossier Facets

Every map lens changes **what the globe physically draws** (both on Gear-1 explore and while a dossier is open):

| #   | Lens ID   | Display Name              | Visual Grammar on Globe                                                              | Core Question                                                           |
| --- | --------- | ------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| 1   | `peoples` | **Crowns & Peoples**      | Non-umbrella Cliopatria polities + Glottolog family homelands/tongues + cities       | _Who ruled this ground, and what languages & cities thrived here?_      |
| 2   | `routes`  | **Trade, Crops & Routes** | Maritime/overland trade, Columbian crop swaps & diplomacy arcs + port/market cities  | _How did spices, silver, crops, and caravans braid the world together?_ |
| 3   | `beliefs` | **Faiths & Scripts**      | Pilgrimage & script-transmission arcs paired with linguistic family homelands        | _How did scripts, faiths, pilgrimages, and translations cross borders?_ |
| 4   | `shocks`  | **Wars, Plagues & Earth** | Dashed conflict & plague arcs, active borders & urban destruction history            | _What wars, sieges, plagues, and climate shocks reshaped societies?_    |
| 5   | `craft`   | **Craft, Science & Art**  | Print, astronomy, anatomy & metallurgical arcs alongside urban centers               | _What were makers, astronomers, poets, and builders creating?_          |
| 6   | `voices`  | **Eyewitnesses**          | _Postmark Arcs_ from primary letters (_Paper Lanterns_), _Akshara_ texts, Wikisource | _What did real women and men alive right then write, see, and feel?_    |

**8 Dynamic Dossier Facets:** Inside any Place or Year Dossier, granular tabs (`rulers`, `daily-life`, `exchange`, `beliefs`, `conflict`, `earth`, `craft`, `voices`) appear **strictly when real evidence exists** — never empty tabs, never `0` counters.

---

## 3. Seven Signature Discovery Innovations

1. **Everyday Origin Trails ("Where Did My Morning Come From?"):** Multi-hop globe journeys starting from familiar everyday things (_Chili Pepper_, _Coffee_, _Digit Zero (0)_) for readers who aren't historians.
2. **Stand on My Ground (Stratigraphic Political & Linguistic View):** Click any polity, city, arc, or language point on Earth to inspect its span, population timeline, family homeland, and concurrent dossiers.
3. **No Pure People (Live Connection & Lineage Arcs):** Clicking any place or dossier lights up curved global links across regions proving civilizational interconnectedness.
4. **Postmark Arcs (_Paper Lanterns_ & _Akshara_ Integration):** Primary letters fly across the period globe from sender to recipient alongside diplomatic print transcriptions and optional `[Modern Spelling]` reader view.
5. **Same Sky Synchronicity Lifelines:** Every dossier displays a pixel-aligned horizontal bar chart of overlapping contemporaries alive worldwide (validating chronological overlap at compile time).
6. **Artifacts & Tables Returned Home:** CC0 public-domain works plus digitized archival manifests (e.g., _Periplus_ §56 cargo table) grounded at exact coordinates and centuries.
7. **Serendipity Roulette & Bridge Cards:** Balanced _"Surprise Me"_ jumps, universal city/trail/dossier `/` search, and narrative **Bridge Cards** explaining _why_ two stories connect.

---

## 4. Evidence, Provenance & Offline LLM Role

- **Zero Browser LLMs / Keys:** Everything builds offline and serves statically from edge storage.
- **Deterministic Spine (\$0):** Dates (astronomical BCE/CE conversion, precision, Julian/Gregorian calendars), coordinates, Cliopatria polygons, dynasty edge kinds, bounded city interpolation with terminal destruction caps, cleaned Glottolog families, and primary archive quotes come directly from structured datasets via code — never generated prose.
- **Fail-Closed Citation & Temporal Overlap Contract:** Every `historianIntro`, `ConnectionArc`, `DynastyNode`, `Contemporary`, `ArchiveVoice`, `EntityCard`, `archivalTable`, and `OriginTrail` stop must carry valid `citations` AND overlapping contemporary lifespans validated by `@atlas/schema`. Every archive source records its single-domain/open `pdBasis` via `verifyArchiveClearance`.
- **Offline Batch Historian Synthesis (~\$0.01–\$0.03/dossier):** Starting in S4, cheap batch LLMs write sharp _Historian's Briefings_ and entity blurbs in offline batches without V2's brittle dual-LLM sentence courtroom.

---

## 5. Architecture, Cloudflare Hosting, SEO & Headless Mobile API v1

### Monorepo Layout & Strict Downward Dependencies (Checked by `dependency-cruiser`)

```text
packages/schema/     @atlas/schema   — Zod v4 contracts, BCE/CE time & warped scrubber, spherical geo, 6 lenses (zero internal deps)
pipeline/            @atlas/pipeline — vault (node:sqlite) → sources → compile → cli.ts (with clean-checkout PMTiles stub fallback)
apps/web/            @atlas/web      — SvelteKit 3 + Svelte 5 + MapLibre GL v6 + PMTiles v4 + zero-WebGL SEO routes
data/                gitignored      — ONLY raw/ | vault/ | tiles/ | api/ | research/
```

- Dependency rules: `schema` imports nothing; `vault` imports `schema`; `sources` imports `schema, vault`; `compile` imports `schema, vault, sources`; `apps/web` imports **only** `@atlas/schema`. Zero cycles, zero `jscpd` clones, zero `knip` & `knip --production` issues.

### Cloudflare Stack, SEO & Headless Mobile API v1 Contract

- **Hosting & Headers:** **Cloudflare Workers + Workers Static Assets** (`wrangler.jsonc` + generated `_headers` enabling immutable 1-year caching and `Access-Control-Allow-Origin` + `Range`/`Content-Range` exposure on `/tiles/*`, and SWR CORS JSON caching on `/api/v1/*`), ready for Cloudflare R2 CDN custom-domain cutover (S5).
- **SEO & Discovery:** `sitemap.xml`, `robots.txt`, canonical links, OpenGraph, and Schema.org JSON-LD (`WebSite`, `CollectionPage`, `Article`, `ItemList`, `Person`/`Event`/`CreativeWork`/`Place`, `BreadcrumbList`, `spatialCoverage`, `temporalCoverage`) rendered onto `/`, `/explore`, `/dossier/<slug>`, `/trail/<slug>`, and `/entity/<slug>`.
- **Headless Mobile API v1:** `/api/v1/manifest.json`, `/api/v1/atlas-index.json`, `/api/v1/entities-index.json`, `/api/v1/trails.json`, `/api/v1/trails/<slug>.json`, `/api/v1/dossiers/<slug>.json`, `/api/v1/entities/<slug>.json`, `/api/v1/cities.json`, `/api/v1/peoples.json`, and `/tiles/*.pmtiles` validate against `@atlas/schema` and share exact geometry (`greatCircleSegments`, `interpolateCityPopulation`, `warpedSliderToYear`) across Web and future React Native + MapLibre Native mobile apps.

---

## 6. Anti-Sprawl & Quality Guardrails (`npm run check`)

Every commit must exit `0` across all 7 checks in `npm run check`:

1. **`guardrails` (`scripts/guardrails.mjs`):** Strict 5-doc cap, `PROGRESS.md <= 35` lines, test LOC `<= 35%` of source LOC, zero V2 leftover artifacts.
2. **`lint`:** `biome check .` (strict `noExplicitAny`, `useImportType`, `noNonNullAssertion`, max cognitive complexity `15`).
3. **`typecheck`:** `tsc -p tsconfig.json` + `svelte-check` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
4. **`deps`:** `depcruise` enforcing strict downward layer boundaries & `@atlas/web → @atlas/schema` only.
5. **`dead`:** `knip && knip --production` enforcing zero unused files, exports, or dependencies.
6. **`dup`:** `jscpd` enforcing `0` clones across `packages`, `pipeline`, and `apps/web/src`.
7. **`test`:** `vitest run` running focused high-signal boundary tests (parser quirks, spherical antimeridian/antipodal geometry, archive clearance, temporal & citation invariants).

---

## 7. Vertical Slice Roadmap & Session Ledger

| Slice    | Scope                                                                                                                                                              | Status | Date       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S1**   | Clean Reset + 3D Globe, Time Scrubber, 5 Lenses, Split Studio & Broadsheet Seed (Cliopatria, Chandler, Glottolog, _Paper Lanterns_, _Akshara_)                     | ☑      | 2026-11-20 | V2 archived at `v2-reshape-archive`; 13,380 polities, 1,597 cities, 1,306 languages, 6 dossiers, 10 beacons; full gate & smoke green.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **S1.5** | Hardening: 6 Human-First Lenses, 8 Facets, Gear-1 Landing + 3 Everyday Origin Trails, Warped Scrubber/Timelapse, Data Hygiene, SEO Routes & Headless Mobile API v1 | ☑      | 2026-11-20 | 12,043 non-umbrella polities (+z8–14 OHM detail overlay), 1,599 sanitized/capped cities, 1,929 cleaned languages + family homelands, 8 dossiers (incl. Muziris & Tenochtitlan), 12 beacons, 3 trails; CI green.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **S2**   | Full Wikidata/Wikipedia Graph Harvest, Multi-Place Dossier Scaling, & Interactive Peek Cards                                                                       | ☑      | 2026-11-20 | `44,173` indexed Wikidata QIDs & `2,902` multilingual Wikipedia bundles; `16` global dossiers across all 8 regions, `50` entity records (`43` with Commons media), `22` beacons, inline prose doors, chain-peeking `PeekCardPopover`, `/entity/[slug]` SEO pages, `npm run harvest`; all 7 gates & Chromium E2E green.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **S3**   | Full _Paper Lanterns_ (5,048 letters), _Akshara_ (43 books), & CC0 Museum APIs (Met, AIC, Cleveland, Nomisma)                                                      | ☑      | 2026-11-20 | `39` _Paper Lanterns_ volumes (`5,048` letters / `315` Postmark dispatches), `43` _Akshara_ books (`1,002` tables), `32` pinned CC0 Met/CMA/Nomisma items (+ AIC IIIF parser; `api.artic.edu` Cloudflare-gated), `44,186` Wikidata QIDs, `2,956` WP bundles, `395` Commons pins; `20` dossiers, `64` entities, `30` beacons, `4` trails, `/api/v1/archives.json`, Globe _Eyewitnesses_/_Craft_ overlays, Museum Cabinet & `/explore` Gateway; all 7 gates & Chromium E2E green.                                                                                                                                                                                                                                                                                                                                                                          |
| **S4**   | Offline Batch Historian Synthesis Engine, _Stand on My Ground_ Coordinate Drill, & Global D1/Index Search                                                          | ☑      | 2026-11-20 | **S4a + S4b complete:** 0.5° Cliopatria stratigraphy (`62,704` cells, `1,540` unique polities), _Stand on My Ground_ (`/?ground=lat,lon`, SVG timeline, coastal snap, cities, Glottolog, nearby archives), Worker (`ATLAS_DB` D1 FTS5 across `11,369` docs incl. `5,048` letters & `1,002` tables + `/tiles/*` `206` Range) w/ static zero-404 fallback; multi-route batch historian synthesis (`zai/`, `opencode-go/`, `openrouter/`) w/ SHA-256 Vault `syntheses` & fail-closed citation check (`12/12` synthesized via `zai/glm-5.3-flash`); scaled to `32` dossiers (`2100 BCE–1913 CE` across 8 regions), `100` entities, `44` beacons, `5` trails (`paper-and-print`), `44,225` QIDs / `3,143` WP / `436` Commons pins; `npm run check` (`17/17` tests), `402` static assets, & dual Chromium E2E (`vite preview` + `wrangler dev --local`) green. |
| **S5**   | Cloudflare Custom Domain + R2 CDN Tile/JSON Split, Core Web Vitals Budget Audit, & Public Launch                                                                   | ☐      |            |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

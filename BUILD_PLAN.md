# Atlas of When — V3 Master Specification & Build Plan

Status: adopted 2026-11-20 (clean-slate V3 rebuild; prior V2 state preserved at git tag `v2-reshape-archive`).
Authority chain: `docs-vision.md` (why & soul) → `BUILD_PLAN.md` (this spec) → `PROGRESS.md` (live state).
This repository enforces a **strict 5-document cap** (`README.md`, `AGENTS.md`, `BUILD_PLAN.md`, `docs-vision.md`, `PROGRESS.md`).

---

## 1. Core Paradigm: The 3-Gear Living Spatial Workbench

Instead of a silent map lobby leading away to an isolated essay wall, Atlas of When keeps geography, visual structure, and rich historical synthesis fused across three fluid gears:

1. **Gear 1 — 3D Globe ↔ 2D Flat Map + Time Scrubber:**
   - Default MapLibre GL v6 `globe` projection (no Mercator distortion shrinking Africa or South Asia; ocean and Silk Road arcs curve truthfully) with 1-click Globe / Flat toggle.
   - Continuous historical scrubber (`3500 BCE` → `2025 CE`, skipping year zero) filtering GPU-backed `.pmtiles` era layers (`ancient`, `medieval`, `early-modern`, `modern`) and surfacing **Story Beacons** across all regions so the canvas never feels dead.
2. **Gear 2 — Split-Screen Lens Studio (~48% panel + live reactive globe):**
   - Clicking any Story Beacon, Connection Arc, or polity opens the **Dossier Studio** alongside the living globe.
   - Hovering trade routes, clicking **"Trace Postmark Arc on Globe"**, or pivoting across connected regions immediately animates and highlights curved great-circle arcs and endpoints on the map.
3. **Gear 3 — 100% Full-Screen Illustrated Broadsheet (`/dossier/<slug>`):**
   - One click expands the active dossier into a dedicated prerendered broadsheet for deep reading, deep linking, and SEO — with a one-click jump right back onto the globe at that exact place and year.

---

## 2. The 5 Spatial Map Lenses & Dynamic Dossier Facets

Every map lens changes **what the globe physically draws**:

| #   | Lens ID    | Display Name              | Visual Grammar on Globe                                                              | Core Question                                                 |
| --- | ---------- | ------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| 1   | `realms`   | **Realms & Peoples**      | Cliopatria polity polygons + Glottolog language families + Chandler city circles     | _Who held this ground, and who lived here beyond states?_     |
| 2   | `exchange` | **Web of Exchange**       | Great-circle trade routes, migration corridors, script/faith spread, coin hoards     | _How was this place braided into the wider world?_            |
| 3   | `conflict` | **Conflict & Shockwaves** | Active wars, siege/battle arcs, plague corridors, famines, natural catastrophes      | _What wars, plagues, and disasters tore or reshaped regions?_ |
| 4   | `makers`   | **Makers, Science & Art** | Hubs of discovery, literature, architecture, and repatriated CC0 museum artifacts    | _What was humanity building, painting, and discovering?_      |
| 5   | `voices`   | **Voices & Archives**     | _Postmark Arcs_ from primary letters (_Paper Lanterns_), _Akshara_ texts, Wikisource | _What did real people alive right then see, feel, and write?_ |

**Dynamic Dossier Facets:** Inside any Place or Year Dossier, granular tabs (_Rulers & Dynasties_, _Exchange_, _Conflict_, _Science & Discovery_, _Culture & Art_, _Primary Voices_) appear **strictly when real evidence exists** — never empty tabs, never `0` counters.

---

## 3. Six Signature Discovery Innovations

1. **Stand on My Ground (5,000-Year Stratigraphic Drill):** Drop a pin anywhere on Earth to inspect its vertical time-core from 3500 BCE to today — rulers, shifting names, languages spoken, nearby battles, unearthed artifacts, and letters written there.
2. **No Pure People (Live Connection & Lineage Arcs):** Clicking any place or dossier lights up curved global links (horse imports, bullion flows, scholarly migrations, dynastic marriages, wars) directly proving civilizational interconnectedness.
3. **Postmark Arcs (_Paper Lanterns_ Integration):** Primary letters fly across the period globe from sender coordinate to recipient coordinate (e.g., _Bantam → London, 1607_ or _Cambridge → Westminster, 1692_) alongside diplomatic transcription.
4. **Same Sky Synchronicity Lifelines:** Every dossier displays a horizontal SVG bar of contemporaries alive across the planet during the dossier's focal year, showing their exact ages and regions.
5. **Artifacts Returned Home (CC0 Museum Repatriation):** Place CC0 public-domain works from The Met, Art Institute of Chicago, Cleveland Museum of Art, Smithsonian, and Nomisma back onto the coordinates and centuries where they were created.
6. **Serendipity Roulette & Rabbit-Hole Trails:** Balanced cross-regional _"Surprise Me"_ jumps + expandable Entity Cards where every named person, event, work, and place pivots cleanly into the next story.

---

## 4. Evidence, Provenance & Offline LLM Role

- **Zero Browser LLMs / Keys:** Everything builds offline and serves statically from edge storage.
- **Deterministic Spine ($0):** Dates (astronomical BCE/CE conversion, precision, Julian/Gregorian calendars), coordinates, Cliopatria polygons, dynasty parent/child trees, city populations, language distributions, museum metadata, and primary archive quotes come directly from structured datasets via code — never generated prose.
- **Fail-Closed Citation Contract:** Every `historianIntro`, `ConnectionArc`, `ArchiveVoice`, and `EntityCard` must carry `citations` matching entries in the dossier's `sources[]` table. `@atlas/schema` rejects dangling or uncited claims at build time.
- **Offline Batch Historian Synthesis (~$0.01–$0.03/dossier):** Starting in S4, cheap batch LLMs (DeepSeek / Gemini Flash Batch) write what structured tables cannot — sharp **Historian's Briefings ("What to Watch For")**, connection narratives, and rich short/long blurbs — without V2's brittle dual-LLM sentence courtroom.

---

## 5. Architecture, Cloudflare Hosting & Mobile Readiness

### Monorepo Layout & Strict Downward Dependencies (Checked by `dependency-cruiser`)

```text
packages/schema/     @atlas/schema   — Zod v4 contracts, BCE/CE time math, lens enums (zero internal deps)
pipeline/            @atlas/pipeline — vault (node:sqlite) → sources → compile → cli.ts
apps/web/            @atlas/web      — SvelteKit 3 + Svelte 5 + MapLibre GL v6 + PMTiles v4
data/                gitignored      — ONLY raw/ | vault/ | tiles/ | api/ | research/
```

- Dependency rules: `schema` imports nothing; `vault` imports `schema`; `sources` imports `schema, vault`; `compile` imports `schema, vault, sources`; `apps/web` imports **only** `@atlas/schema`. No circular dependencies.

### Cloudflare Stack & Headless Mobile API Contract

- **Hosting:** **Cloudflare Workers + Workers Static Assets** (`wrangler.jsonc`, static asset requests are free and unlimited; per-file ceiling 25 MiB) backed by **Cloudflare R2 CDN** at custom-domain cutover (S5) for `/tiles/*.pmtiles` and `/api/v1/*.json`.
- **Headless API Contract:** Every dataset emitted into `/api/v1/` (`atlas-index.json`, `cities.json`, `peoples.json`, `dossiers/<slug>.json`) + `/tiles/*.pmtiles` conforms to `@atlas/schema`. A future React Native + MapLibre Native mobile app consumes the exact same edge endpoints with zero backend rewrite.

---

## 6. Anti-Sprawl & Quality Guardrails (`npm run check`)

Every commit must exit `0` across all 7 checks in `npm run check`:

1. **`guardrails` (`scripts/guardrails.mjs`):**
   - **Strict 5-Doc Cap:** Fails if any `*.md` exists outside `{README.md, AGENTS.md, BUILD_PLAN.md, docs-vision.md, PROGRESS.md}` (excluding `node_modules` / `data`).
   - **Evidence-Based Testing Law (Anti-Test-Sprawl):** Test LOC across `**/test/**/*.test.ts` must never exceed **35% of source LOC**. Tests exist strictly to guard real parser edge cases, historical year/precision math, vault tamper checks, and fail-closed schema invariants — never getters, CSS, or tautological mocks.
   - **Zero Leftover Junk:** Fails on `.opencode`, `.worktrees`, `bun.lock`, or root `*.log`.
2. **`lint`:** `biome check .` (strict `noExplicitAny`, `useImportType`, `noNonNullAssertion`).
3. **`typecheck`:** `tsc -p tsconfig.json` + `svelte-check` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
4. **`deps`:** `depcruise` enforcing module boundaries & zero cycles.
5. **`dead`:** `knip` enforcing zero unused files, exports, or dependencies.
6. **`dup`:** `jscpd` enforcing zero copy-paste duplication.
7. **`test`:** `vitest run` running focused boundary tests.

---

## 7. Vertical Slice Roadmap & Session Ledger

| Slice  | Scope                                                                                                                                               | Status | Date       | Notes                                                                                                                                                                                  |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S1** | Clean Reset + 3D Globe, Time Scrubber, 5 Lenses, Split Studio & Broadsheet Seed (real Cliopatria, Chandler, Glottolog, _Paper Lanterns_, _Akshara_) | ☑      | 2026-11-20 | V2 tagged `v2-reshape-archive`; 13,380 polities, 1,597 cities, 1,306 languages, 6 dossiers, 10 beacons; `npm run check`, `build`, Chromium smoke, & `wrangler deploy --dry-run` green. |
| **S2** | Full Wikidata/Wikipedia Graph Harvest, Multi-Place Dossier Scaling, & Interactive Peek Cards                                                        | ☐      |            |                                                                                                                                                                                        |
| **S3** | Full _Paper Lanterns_ (5,048 letters), _Akshara_ (43 books), & CC0 Museum APIs (Met, AIC, Cleveland, Nomisma)                                       | ☐      |            |                                                                                                                                                                                        |
| **S4** | Offline Batch Historian Synthesis Engine, _Stand on My Ground_ Coordinate Drill, & Global D1/Index Search                                           | ☐      |            |                                                                                                                                                                                        |
| **S5** | Cloudflare Custom Domain + R2 CDN Tile/JSON Split, Core Web Vitals Budget Audit, & Public Launch                                                    | ☐      |            |                                                                                                                                                                                        |

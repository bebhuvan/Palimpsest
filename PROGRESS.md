# PROGRESS — Palimpsest (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **`master` at S5c + Full Free-Model Corpus Completion (2026-11-25).** `0` strict audit defects, `39/39` tests, `0` clones, `@palimpsest/web` production build + Gear-3 `/polity` directory green.
- **Discovery, Almanac & Lens Upgrades:**
  - **Realm Tab 1 & Navigation:** Shared `RealmTimelineChart` + `RealmAlmanac` tab first in `DossierStudio` (`Realm`/`Lineage`, `113/129` place dossiers anchored via `hostPolitySlug`) & `PolityStudio`; `Realms` (`/polity`) in `SiteHeader`/`SiteFooter`, direct `kind: "polity"` search routing (`searchHitHref`), `Realm almanac` button in `DossierPage`, and region/Almanac filtering on `/polity` (`1,540` with `region`, `1,436` with `hasAlmanac`).
  - **Unlocked Synthesis:** Exposed `facetBriefings` (`142/142`), `historiographicalNote` (`138/142`), and `multilingualPerspectives` (`449/492` contrasts) in `DossierStudio` & `DossierPage`.
  - **100% Free-Model Corpus Completion (`$0.0000`):** `1,550/1,550` compiled entities enriched (`1,562` vault rows, median `1,191` words), `1,436/1,436` non-sparse `polity.almanac` realms (`opencode-go/hy4-flash-free`=`705`, `opencode-go/beam-free`=`511`, `opencode/hy4-flash-free`=`124`, `opencode/beam-free`=`78`, `opencode-go/hungerg-free`=`18`), and `1,436/1,436` non-sparse `links.graph` vault records (`1,229` compiled polities with graph links).
  - **Expanded Lens Catalogs (`0` Wikipedia misses, `0` failures):** Shocks `144` → **`208`** (`26`/region), Belief Sites `64` → **`128`** (`16`/region), Primary Voices `64` → **`128`** (`16`/region, strong women & pre-1500 non-Western coverage).
- **Verified Budgets & Gates (`audit:corpus --strict` `0` defects):**
  - `atlas-index=165.2 KB` (`<=250`), `archives=349.6 KB` (`<=360`), `maxDossier=61.6 KB` (`<=65`), `maxPolityBrief=53.5 KB` (`<=56`), `explore.html=255.5 KB` (`<=280`); `npm run check` (`4.0%` test LOC, `0` clones, `39/39` tests) green.
- **Palimpsest rename & design pass (2026-11-25):** site and all internal names renamed from Atlas of When (`@palimpsest/*`, `PALIMPSEST_*`, D1/R2 names); P-globe-needle logo; level ruler timeline (astrolabe arc retired); realm register chart (fixes story lineage leaking into realm rulers, +1 test, `40/40`); locator globes on home headlines; quieter map markers; colour-keyed lenses; `/ai` disclosure page; book-like sidebar typography.
- **Next Steps:**
  - **Design (owner-directed):** Explore page trails map (`AtlasPlate`) and dossier chart (`ChronicleChart`), `/polity` Realms page, sidebar lineage bars, phone lens tabs still use pictograms; model self-references ("The Palimpsest records…") in 6 almanac texts need a compile-time scrub.
  - **S5d:** Upload sharded assets to Cloudflare R2 (`npm run r2:sync`), seed D1, run `npx wrangler deploy`, bind domain, and verify live production deployment.

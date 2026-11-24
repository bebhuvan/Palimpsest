# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **`master` at S5c ☑ (2026-11-24).** `0` strict audit defects, `38/38` tests, `@atlas/web` production build green. Ready for **S5d** Cloudflare R2/D1/Workers production launch (plus optional **"Realm & Timeline"** first-tab UX if confirmed).
- **Verified Post-S5c Corpus (`audit:corpus --strict` `0` defects):**
  - **Core Scale:** `142` dossiers across all 8 regions (`15–21` each, `142/142` `v6.1` insights & intro `peekDoor` hits, `615/615` `EntityCards`, dossier `englishContrast=449/492` = `91.3%`), `1,550` entities (`1,139` `entity.core`-enriched, median `1,173` words), `40` Everyday Origin Trails (`"How We Are Braided"`), `208` `discoveries` dots (`discovery.core` `208/208`).
  - **Map & Archives:** `1,540` polities (`1,540` briefs, `1,436` deep-lenses, `571` graph-links), `1,599` cities (`1,577` enriched), `1,929` languages, `144` conflicts, `64` belief sites, `64` voices, `132` museum/mint items, `5,691` letters, `66` Akshara books, `11,737` search docs.
  - **Budgets & Gates:** `atlas-index=165.2 KB` (`<=250`), `archives=348.8 KB` (`<=360`), `archiveShards=2` (`max=231.9 KB`), `discoveryShards=2` (`max=143.5 KB`), `maxDossier=61.6 KB` (`<=65`), `noteShards=36` (`3,476` notes, `max=207.5 KB`), `explore.html=255.3 KB` (`<=280`); `npm run check` (`4.1%` test LOC, `0` clones, `38/38` tests) green.
- **Next Steps:**
  - Confirm with user whether to build the proposed **"Realm & Timeline"** first tab (`PolityBrief` overview + shared SVG Reign/Wars Timeline Chart in `DossierStudio` & `PolityStudio`) before S5d cutover.
  - **S5d:** Upload sharded tiles/assets to Cloudflare R2 (`npm run r2:sync`), seed production D1, run `npx wrangler deploy`, bind custom domain, and verify live production deployment.

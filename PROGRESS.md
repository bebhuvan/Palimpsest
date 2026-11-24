# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **`master` at S5b ☑ (2026-11-24).** `0` strict audit defects, `38/38` tests, `wrangler deploy --dry-run` (`853.89 KiB` / `137.78 KiB` gzip). Active slices: **S5a** Wave-2 `$0` saturation (background) + **S5c** Part 1.
- **Verified Post-S5b & Wave-1 Corpus:**
  - `1,540` polities (`1,540` briefs, `1,436` deep lenses, `247` `links.graph` v2.0 / `218` live), `1,599` cities (`1,078` `place.core`), `1,929` languages (`902` `language.core`), `82` dossiers, `580` entities (`678` `entity.core`), `16` trails, `144` conflicts, `64` belief sites, `64` voices, `132` museum objects, `315` postmark dispatches, `47` Akshara books (`1,004` tables), `10,683` search docs.
  - **Shards & Edge (`audit:corpus --strict` 0 defects):** `atlas-index=94.9 KB`, `archiveShards=2` (`max=231.9 KB`), `noteShards=36` (`2,427` notes, `max=143.1 KB`), `explore.html=205.8 KB`, `relief-3134d0c1.pmtiles` (`1,365` tiles), `r2:sync --dry-run` (`2,330` objects / `90.36 MiB`), Zero-Dead-Clicks `findNearestSeaBasin` + `/api/v1/nearby-wiki`.
- **Next Steps (S5a Wave-2 + S5c):**
  - Wait for Wave-2 `$0` enrichment (`place.core` -> ~100%, `language.core`, `links.graph` v2.0) while keeping `npm run seed` paused until SQLite writers finish.
  - Expand Everyday Origin Trails (`16 -> 40`) across 6 braided themes + slim `/explore` (`explore/+page.server.ts`).
  - Scale `discoveries` Science/Math/Art/Lit layer (`200+`), Dossiers (`82 -> 140+`), Entities (`580 -> 1,500+`), `englishContrast` (`90%+`), then S5d live Cloudflare R2 + custom domain deploy.

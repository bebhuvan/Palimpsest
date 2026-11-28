# PROGRESS — Palimpsest (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State (`2026-11-29`):** **`master` at Milestone M5 Complete — 50/50 E2E, Blind Factual Audit & Edge Dry-Run Verified & Committed Locally.**
- **Spend Ledger:** Anthropic cumulative **`$3.789847 / $10.00`** (`$3.703805` M0–M2 · `$0.00` M3 · `$0.086042` M4 · `$0.00` M5; **`~$6.21` remaining**). `MOONSHOT_API_KEY` (`$10.00`) untouched. NIM & OpenCode passes: `$0.00`.
- **M4 (`6c74ba0`, `$0.086042`):** Added `8` untold-history dossiers (`164`), `5` Origin Trails (`55`), pinned `280` WP bundles + `37` Commons thumbs, `1,508` almanacs, `1,836/1,836` enriched entities.
- **M5 — E2E, Blind Factual Spot-Audit & Wrangler Edge Dry-Run (`$0.00`):**
  - **E2E Fixes (`50/50 PASS`):** Removed `dossierSlug` from 3 heritage arcs with `>75y` gaps (`core-catalog-m4.ts`, `T1.6b` fixed), wired live `dossierSlug`/`entitySlug` doors on all 17 stops of the 5 M4 Origin Trails (`seed-trails-m4.ts`, `T1.9a` & `J4.3` fixed).
  - **Blind Spot-Audit Remediations (`30/30` checked, `error=0`):** Fixed `parseValidYear` in `literature-archives.ts` so `"AD 62"`–`"AD 64"` & `"BCE"` parse accurately instead of defaulting to `1900` (fixing all 9 Seneca letters' dates & polity/dossier links), added lexical keyword ranking in `matchRelatedSlugs`, and corrected Toussaint Louverture's 1802 Fort de Joux hook (`literature-canon.ts`).
- **Verified Gates & Payloads (M5):**
  - `npm run build` (`12,043` polities, `1,556` briefs, `1,599` cities, `164` dossiers, `1,836` entities, `55` trails, `259` lit works, `13,616` D1 search docs, `62,740` ground cells).
  - `npm run audit:corpus -- --strict`: **`0` hard truth defects** · `index.html=272.1 KB <= 275 KB` · `explore.html=253.3 KB <= 280 KB` · `atlas-index=192.8 KB <= 250 KB` · `archives=356.1 KB <= 360 KB` · `archiveShards<=228.6 KB <= 260 KB`.
  - `e2e_verify.mjs --tier all --skip-repo-scripts`: **`50/50 PASS, 0 FAIL`** · `npm run check`: **`7/7` PASS** (`4/4` test files, `68/68` tests, `test=6.8%`).
  - `npx wrangler deploy --dry-run`: **`5,899` assets (`855.59 KiB` / `gzip: 138.05 KiB`)** · `PRAGMA quick_check = ok` · secret scan `0` hits.
- **Next:** **Phase 6A** (`llm-client.ts` `"moonshot"` + Anthropic `output_config` / 2nd `1h` cache breakpoint + `evidence-packet.ts`) → re-plan payload headroom (`index.html <= 275 KB`) → **Phase 6B–6E**.

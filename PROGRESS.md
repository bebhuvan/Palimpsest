# PROGRESS — Palimpsest (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State (`2026-11-28`):** **`master` at Milestone M4 Complete — Untold-History Breadth, Origin Trails & Residual Cleanup Verified & Committed Locally.**
- **Spend Ledger:** Anthropic cumulative **`$3.789847 / $10.00`** (`$3.703805` M0–M2 · `$0.00` M3 · `$0.086042` M4 across Haiku Batch/sync; **`~$6.21` remaining**). `MOONSHOT_API_KEY` (`$10.00`) untouched. NVIDIA NIM & OpenCode Go passes: `$0.00`.
- **M3 (`5b58c93`, `$0.00`):** Culture & Literature Engine (`gutendex.ts`, `standard-ebooks.ts`, `internet-archive.ts` with Tier D colonial hard-ban, multilingual `wikisource.ts`, `259` works in `/api/v1/archives/literature.json`, lazy `LiteratureShelf.svelte` + `/explore` Literature view, `index.html <= 275 KB` gate).
- **M4 — Untold-History Dossiers, Origin Trails & M2 Residual Cleanup (`$0.086042`):**
  - **8 New Zero-Overlap Dossiers (`156 -> 164`):** `igbo-ukwu-nri-bronzes-850`, `budj-bim-eel-aquaculture-1500bce`, `dholavira-lothal-indus-2200bce`, `anyang-yinxu-fu-hao-1200bce`, `bmac-gonur-oxus-2000bce`, `petra-nabataean-babatha-50`, `haudenosaunee-great-law-1450`, `iceland-althing-sagas-1000` (all `8/8` world regions represented: `19–23` each).
  - **5 Net-New Origin Trails (`50 -> 55`):** `fermented-sauce-garum-to-soy`, `calendar-leap-and-almanac`, `ice-house-to-fridge`, `lock-key-and-seal`, `university-degree-and-exam`.
  - **Vault Pins & Residual Lifts:** Pinned `280` Wikipedia bundles + `37` Commons thumbnails across M4 QIDs; upgraded `18/20` almanac residual slugs (`almanac-v1.2`), lifted `62/66` thin `place.core` notes and `172` M4/thin `work`/`artifact` entities (`1,836/1,836` enriched, median `1,184` words).
- **Verified Gates & Payloads (M4):**
  - `PRAGMA quick_check = ok` · `npm run build` (`12,043` polities, `1,556` briefs, `1,599` cities, `164` dossiers, `1,836` entities enriched, `176` beacons, `55` trails, `259` lit works, `13,616` search docs, `62,740` ground cells).
  - `npm run audit:corpus -- --strict`: **`0` hard truth defects** · `index.html=272.1 KB <= 275 KB` · `explore.html=253.3 KB <= 280 KB` · `atlas-index=192.8 KB <= 250 KB` · `archives=356.1 KB <= 360 KB` · `archiveShards<=228.6 KB <= 260 KB` · `maxDossier=56.2 KB <= 65 KB`.
  - `npm run check`: `7/7` PASS (`4/4` test files, `68/68` tests); secret scan `0` hits.
- **Next:** **M5** (`e2e_verify.mjs --tier all`, `npx wrangler deploy --dry-run`, 30-record blind MiniMax factual spot-audit, local commit) → **Phase 6** (6A–6E).

# PROGRESS — Palimpsest (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State (`2026-11-28`):** **`master` at Milestone M3 Complete — Culture & Literature Engine + Lazy Zero-WebGL UI Verified & Committed Locally.**
- **Phase 0 (`c617f83`), M1 (`ed3f0d2`, `$1.286613`) & M2 (`990e1c8`, `$2.396405`):**
  - Rebuilt Vault backup, nested-`<table>` infobox extraction, `grounding-gate.ts`, `156/156` flagship dossiers (`v7.0`), `1,548/1,556` `polity_syntheses`, and `1,381/1,508` `polity.almanac`.
  - Spend so far: **`$3.703805 / $4.25`** Anthropic (`~$6.29` remaining of `$10`; `$10.00` `MOONSHOT_API_KEY` untouched).
- **M3 — Culture & Literature Engine + Lazy Zero-WebGL UI (`$0.00`):**
  - **Schemas:** Added `"gutenberg"`, `"standard-ebooks"`, `"internet-archive"` to `SourceKindSchema`, `CuratedFairUseQuoteSchema` (`furtherReadingQuotes` on `DossierSchema` & `PolityBriefSchema`), and `LiteratureWorkSchema` / `LiteratureArchivesShardSchema` (`packages/schema/src/`).
  - **Adapters & Anti-Bastardization:** Built `gutendex.ts` (PG boilerplate strip), `standard-ebooks.ts` (`api.github.com/orgs/standardebooks/repos`), `internet-archive.ts` (Tier D pre-1930 colonial hard-ban + Victorian preface strip), multilingual `wikisource.ts` (`en/zh/ar/fr/es/sa/fa/hi/ta`), `curated-external-quotes.ts` (30 non-scraped `worldhistory.org` fair-use quotes), and `literature-archives.ts` (vetted Tier B canon + `Paper Lanterns` curated + Tier B `Akshara` books).
  - **Vault Pins & Lazy Shard:** Pinned `37` Standard Ebooks + `6` multilingual Wikisource + `1` IA primary text into `pins.sqlite`; emitted `/api/v1/archives/literature.json` (`259` works, `<= 260 KB` shard cap; `archives.json` untouched at `356.1 KB`).
  - **Lazy Zero-WebGL UI & Audit:** Added `literature-client.ts`, shared `LiteratureShelf.svelte` (lazy-loaded & cached in `PolityStudio` Culture & Letters tab, `DossierStudio`, `PolityPage`, `DossierPage`), zero-WebGL Literature view in `/explore`, and `index.html <= 275 KB` enforcement in `audit-corpus.mjs`.
- **Verified Gates & Payloads (M3):**
  - `PRAGMA quick_check = ok` · `npm run build` (`156` dossiers, `1,556` briefs, `1,812` entities, `50` trails, `259` lit works) · `npm run audit:corpus -- --strict`: `0` hard truth defects · `index.html=261.2 KB <= 275 KB` · `explore.html=239.3 KB <= 280 KB` · `atlas-index=183.2 KB <= 250 KB` · `archives=356.1 KB <= 360 KB` · `archiveShards<=228.6 KB <= 260 KB`.
  - `npm run check`: `7/7` PASS (`5/5` docs · `test=6.9% <= 35%` · `0` lint/type/dep/dead/dup · `68/68` tests); secret scan `0` hits.
- **Next:** **M4** (`6–8` untold-history dossiers via Haiku Batch `<= $0.54`, `5` origin trails `50 -> 55`, thin entity/place lifts & M2 residual `$0` cleanup) → **M5** → **Phase 6**.

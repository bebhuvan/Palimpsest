# PROGRESS — Palimpsest (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State (`2026-11-29`):** **`master` at Phase 6B Complete — `188` Dossiers (`24` Balanced New), `68` Origin Trails (`13` New), `1,850` Enriched Entities, & `50/50` E2E Verified Locally.**
- **Spend Ledger:** Anthropic cumulative **`$3.907345 / $10.00`** (`$3.789847` M0–M5 · `$0.117498` Phase 6B; **`~$6.09` remaining**). `MOONSHOT_API_KEY` (`$10.00`) untouched. NIM & OpenCode passes: `$0.00`.
- **Phase 6A (`3147da3`):** Added `"moonshot"` routing + `sk-ms-` redaction + Anthropic `output_config` / 2nd `ttl: "1h"` cache breakpoint (`llm-client.ts`, `anthropic-batch.ts`), `resolveModelRates` (`llm-batch.ts`), and `evidence-packet.ts` (Blocks A–F + `checkEvidenceRichness`).
- **Phase 6B (Current):**
  - **Catalog Expansion (`164 -> 188` Dossiers, `55 -> 68` Trails):** Harvested `99` QIDs across 8 languages (`463` WP bundles, `66` Commons thumbs), added `24` balanced dossiers (`3`/region, `core-catalog-p6.ts` + Modu Chanyu & Miwnay primary voices) and `13` Origin Trails (`seed-trails-p6.ts`). Synthesized `20` dossiers via Haiku Batch (`$0.117498`) + `4` via `$0` MiniMax; enriched all `1,850/1,850` entities via `$0` Nemotron (`64`) + `hy4-flash-free` (`8`).
  - **SSR Payload Headroom:** Switched `/` to `+page.server.ts` (avoiding `244.3 KB` inline fetch script) and stripped SSR-unused prose in `explore/+page.server.ts`.
- **Verified Gates & Payloads (Phase 6B):**
  - `npm run build`: `12,043` polities (`1,556` briefs), `1,599` cities, `188` dossiers, `1,850` entities (`1,850` enriched), `200` beacons, `68` trails, `13,667` search docs, `62,740` ground cells.
  - `npm run audit:corpus -- --strict`: **`0` hard truth defects** · `index.html=127.7 KB <= 275 KB` · `explore.html=262.3 KB <= 280 KB` · `atlas-index=222.1 KB <= 250 KB` · `archives=356.1 KB <= 360 KB` · `maxDossier=56.4 KB <= 65 KB`.
  - `e2e_verify.mjs --tier all --skip-repo-scripts`: **`50/50 PASS, 0 FAIL`** · `npm run check`: **`7/7` PASS** (`4/4` files, `69/69` tests) · `PRAGMA quick_check = ok` · secret scan clean.
- **Next:** **Phase 6C** (4 lazy Thematic Insight shards `<= 260 KB` each via `evidence-packet.ts` + `moonshot/kimi-k2.6` + Haiku Batch `output_config`, `/explore` Deep Themes UI, and strict byte/hygiene audit) -> **Phase 6D & 6E**.

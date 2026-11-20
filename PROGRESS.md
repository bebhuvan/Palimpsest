# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4` (`S4a` + `S4b`) complete & verified green (2026-11-20); `S5` next.**
- **Atlas Scale & Primary Evidence (`S4` Live Seed + Local D1):**
  - **Chronological & Spatial Graph:** `32` dossiers (`2100 BCE–1913 CE` across all 8 regions) · `100` entity records · `44` story beacons · `5` everyday origin trails (incl. `paper-and-print`) · `12,043` polities (`1,540` unique, `62,704` 0.5° cells) · `1,599` cities · `1,929` languages · `39` _Paper Lanterns_ vols (`5,048` letters) · `43` _Akshara_ books (`1,002` tables) · `32` CC0 museum/mint works
  - **Vault & Batch Historian Synthesis (`S4b`):** `44,225` Wikidata QIDs · `3,143` multilingual WP bundles · `436` Commons pins · `12` vault-pinned batch syntheses via `zai/glm-5.3-flash` (`npm run synthesize` supporting `zai/`, `opencode-go/`, `openrouter/`, SHA-256 cache-hit idempotency, fail-closed `verifySynthesisOverlay`, `DossierStudio` provenance pill)
  - **Edge Search & Ground (`S4a`):** Worker (`apps/worker` bound to `ATLAS_DB` + `ASSETS`) serving D1 FTS5 `/api/v1/search` (`11,369` docs), `/api/v1/ground` coastal snap, `/tiles/*` HTTP `206` Range, & static zero-404 fallback (`/?ground=lat,lon`)
- **Verified Quality, Build & Dual E2E Gates (`2026-11-20`):**
  - `npm run check`: `5/5` docs (`PROGRESS.md <= 35` lines), `0` lint/typecheck/depcruise/knip/jscpd errors, `vitest` `17/17` passing
  - `npm run build` + `wrangler deploy --dry-run`: `402` static assets (all `32` dossiers, `100` entities, `5` trails prerendered) · Worker upload `827.82 KiB` (`132.75 KiB` gzip)
  - **Dual Chromium E2E (`0` console/page/local-HTTP errors):** `vite preview` (`127.0.0.1:4173`) & `wrangler dev --local` (`127.0.0.1:8787`) verified PMTiles `206`, D1 FTS5 (`Khwarizmi`, `Cahokia`, `Lubna`, `Tipu`), Angkor/Córdoba/Baghdad D1 ground strata, `synth-badge`, inline door `PeekCardPopover`, & prerendered S4b routes
- **Next Slice (`S5`):** Cloudflare Custom Domain + R2 CDN Tile/JSON Split, Core Web Vitals Budget Audit, & Public Launch.

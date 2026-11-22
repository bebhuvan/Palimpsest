# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4.8` atlas frontend built on branch `feat/glaze-frontend` (2026-11-22); not merged, not deployed.** `S4.7` backend is on `master` (`33e67ea`).
- **Atlas frontend (`S4.8`):**
  - Design: "ink and pigment" printed-atlas grammar on the Glaze base: pigment palette, paper grain, Literata small capitals and old-style figures, engraved icons in medallions, region colour fields, provenance seal, rubric numerals and ornaments. No pills, cards or filled buttons.
  - Map: adjacency tones, hand-coloured frontier ribbons, dotted borders, water-lined coasts, sea names, dashed tropics, medallion beacons, focus-polity wash. Flat view is Mercator (MapLibre has no Equal Earth). Mini globes draw Natural Earth land with lifted, travelling routes.
  - Pages: `/` globe + lens key + side panel + timeline landscape; `/dossier/[slug]`; `/explore`; `/entity/[slug]`; `/trail/[slug]`; `/about`; shared not-found and error page.
- **Verified (2026-11-22):** `npm run check` green (`29/29` tests, `5.2%` test LOC, `0` clones, `0` dependency violations); `npm run build` green (`1,360` files, `explore.html=100 KB`); `wrangler deploy --dry-run` `849.15 KiB` / `136.55 KiB` gzip. Pages checked by headless Chromium screenshots at 1440 px and 390 px.
- **Known gaps:** no shaded terrain (needs a decision on bundling Natural Earth relief, ~10–30 MB); live 3D map only verified in headless Chromium; rhyme cards with lowercase single-word signals hidden until the backend marks meaningful signals; site text licence unconfirmed, so none is claimed.
- **Next:** owner review of the branch, then merge; fresh-eyes review; terrain decision; backend fixes listed in the Glaze handoff (§6, §9); Slice `S5` custom domain + R2 split.

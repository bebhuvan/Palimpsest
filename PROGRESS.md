# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4.8` atlas frontend built on branch `feat/glaze-frontend` (2026-11-22); not merged, not deployed.** `S4.7` backend is on `master` (`33e67ea`).
- **Atlas frontend (`S4.8`):**
  - Design (owner-review pass, 2026-11-22): paper and ink with a vermilion rubric, Newsreader + Figtree, light and dark modes (header switch), astrolabe mark, one ringless 24-unit icon set, diamond beacons, timeline ridge with a naming needle, broadsheet story pages. No pills, cards, washes, rings or filled buttons.
  - Map: adjacency tones, hand-coloured frontier ribbons, dotted borders, water-lined coasts, sea names, dashed tropics, medallion beacons, focus-polity wash. Flat view is Mercator (MapLibre has no Equal Earth). Shaded terrain from Natural Earth 1:50m relief (public domain, 27 MB, z0–5 WebP tiles built with `vips`). Mini globes draw Natural Earth land with lifted, travelling routes.
  - Pages: `/` globe + lens key + side panel + timeline landscape; `/dossier/[slug]`; `/explore`; `/entity/[slug]`; `/trail/[slug]`; `/about`; shared not-found and error page.
- **Verified (2026-11-22):** `npm run check` green (`32/32` tests, `0` clones, `0` dependency violations); `npm run build` green (`2,727` files with relief tiles); `wrangler deploy --dry-run` `849.23 KiB` / `136.69 KiB` gzip. Fresh-eyes review done and fixed (CSP, http-only URLs, model-drafted labels, image fallbacks, trail/explore navigation). Seven pages checked in headless Chromium with no CSP violations.
- **Known gaps:** live 3D map only verified in headless Chromium (real-browser check pending); `land.json` and relief need raw files downloaded by hand (README); rhyme cards with lowercase single-word signals hidden until the backend marks meaningful signals; site text licence unconfirmed, so none is claimed.
- **Next:** owner review of the branch, then merge; backend fixes listed in the Glaze handoff (§6, §9); Slice `S5` custom domain + R2 split.

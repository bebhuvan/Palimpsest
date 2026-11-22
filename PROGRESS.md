# PROGRESS — Atlas of When (V3)

- **Source of truth:** `BUILD_PLAN.md` §7 (Session Ledger). Prior V2 archive tag: `v2-reshape-archive`.
- **Current State:** **Slice `S4.8` Glaze frontend built on branch `feat/glaze-frontend` (2026-11-22); not merged, not deployed.** `S4.7` backend is on `master` (`33e67ea`).
- **Glaze frontend (`S4.8`):**
  - Tokens and type: white/neutral surfaces, cobalt `#2443C9`, Literata (reading) + Figtree (interface), self-hosted via Fontsource (OFL-1.1). No pills, chips or coloured dot tags: filters and section nav are text tabs.
  - Map: 8 polity tones from pipeline `polity-tones.json` (greedy colouring over 0.5° ground adjacency), focus polity under the open dossier, white edge + navy hairline, coast, 10° graticule, cobalt arcs, lens-filled beacons, HTML polity labels. Flat view is Mercator (MapLibre has no Equal Earth).
  - Pages: `/` globe + lens panel + side studio + timeline (mobile bottom sheet); `/dossier/[slug]` broadsheet incl. `causalChain`, `deepInsights`, `mythVsEvidence`, `archivalSilences`, keep-going bridge rules; `/explore` directory and `?q=` results; `/entity/[slug]`; `/trail/[slug]`; `/about`; 404.
- **Verified (2026-11-22):** `npm run check` green (`29/29` tests, `5.4%` test LOC, `0` clones, `0` dependency violations); `npm run build` green (`1,356` files, `explore.html=98.6 KB`, `about.html=14 KB`); `wrangler deploy --dry-run` `848.87 KiB` / `136.52 KiB` gzip. Pages checked by headless Chromium screenshots at 1440 px and 390 px.
- **Known gaps:** mini globes (dossier hero, record, trail) draw no land; sea names are not drawn; rhyme cards with lowercase single-word signals are hidden until the backend marks meaningful signals; site text licence (CC BY 4.0?) unconfirmed, so no licence is claimed in the footer.
- **Next:** owner review of the branch, then merge; land outline for mini globes; backend fixes listed in the Glaze handoff (§6, §9); Slice `S5` custom domain + R2 split.

# CHANGELOG — append-only; newest first; ≤5 lines per entry

Pre-reshape history (2026-08-28 → 2026-09-21, 1,428 lines) lives at git tag `pre-reshape`.

## 2026-09-28 — R1 — skeleton
- All pre-reshape code deleted (tag pre-reshape). Contracts rewritten: historical years with no zero, date precision + calendar, bands/eras/regions/lenses/dimensions, offset-verified doors, record, dossier (I2 floor, I3 closure), layers, release; 21 tests.
- Gate `bun run check`: biome, strict tsc (TS 5.9; TS 7 lacks the JS API), dependency-cruiser layering (proven on planted violations), knip, jscpd, tests. LOC caps gone. CONTRACTS.md dropped (the Zod sources are the contract).
- scripts/agent.sh: worktree + cheap writer + fenced different-model reviewer. Writer path proven (mimo wrote formatBand, merged); reviewer path proven after a fence fix (reviewers once escaped to $HOME): a fenced Mimo review flagged the untested band-straddle invariant, now a test. Coding models: DeepSeek v4.1 Flash writes, Mimo 2.6 Flash reviews (OpenCode Go); dossier prose will use Space Bunny via OpenRouter.

## 2026-09-28 — R0 — the Reshape constitution + lens data spike
- Audit: 1 year page, 1 dossier, 14,220 LOC after 9 cap raises, 9/12 sidebars Europe/US. V1 run locally on its R2 data: its app shell was right, its content (meta-prose, link lists, 211-card year grid) wrong. BUILD_PLAN rewritten: two dossier units, 7 lenses, 19 dimensions, I15 fairness, I16 disclosure, I17 deps, I7b prose quality, LOC caps → engineering guardrails, licence policy, phases R0–R6.
- Spike (5 cheap-model reports; key licences re-verified by hand; kept in gitignored data/spike-2026-09-28/). Ship-ready CC BY/CC0: Cliopatria, Glottolog 5.3 (8,618 langs, globally balanced), Reba/Chandler cities, Pleiades, PeriodO, Maddison, ORBIS. NC-only: D-PLACE, OWTRAD, Slave Voyages, CShapes. Validation-only: historical-basemaps (GPL), CHGIS. Unresolved: NOAA hazards (licence, bulk), GREG (no licence), UNESCO WHC.
- Measured bias: Wikidata battles with coords + date = 7,827; by crude region box Europe 4,273, Americas 1,335, Africa 1,212, Asia 978, Oceania 12. No open data for pre-colonial African or SE Asian polygons, Oceania cities/routes, South Asian archaeology in bulk.
- Lens order from the data: Rulers, Peoples, Cities, War first; Movement, Earth, Ideas & Makers wait on their data tests. The OpenCode Go (paid) balance ran out mid-spike ("insufficient funds"); free models unaffected.

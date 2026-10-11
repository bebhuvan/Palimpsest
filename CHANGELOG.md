# CHANGELOG — append-only; newest first; ≤5 lines per entry

Pre-reshape history (2026-08-28 → 2026-09-21, 1,428 lines) lives at git tag `pre-reshape`.

## 2026-10-11 (evening) — pictures in the dossiers
- Commons images from each register item's P18, hotlinked, pinned per file page at its revision and read back as dossier sources (I6); credit + licence linked under every picture. Shown only for classed items (people, works, battles, sieges): places' and unclassed items' P18s were modern photos (a hotel employee for "namaste", a 1912 wildfowler for heliocentrism).
- Chapter strips (≤4, after the opening paragraph), register thumbnails, born/died portraits. Live: 1543 37/79 entries, Constantinople 20/60, Vijayanagara 10/44, Timbuktu 3/32. Credits: placeholder "Own work" falls to the uploader; attribution-required credits never cut; licence templates stripped.
- `recompile` resolves images once for an input saved without them, then compiles offline. Deviation: plates are 4:5 rectangles, not §4.3's circles (battle paintings crop badly in a circle); owner's design pick decides.

## 2026-10-11 (afternoon) — beta deployed; flags
- Beta deployed to the workers.dev Worker `palimpsest-beta` (owner): 4 pages 200, 404 page, live `palimpsest` untouched.
- Verdicts carry a `flag` (`ungraded`, `repair-lost`) for sentences dropped unjudged; CLI `flags` lists them. Open: the 4-sentence Beijing note in Vijayanagara (DeepSeek content filter), kept dropped and flagged per owner. Reports migrated; Constantinople's one "lost" repair was budget exhaustion, now a refusal.
- Free models: only Step 5 Preview and LongCat 2.5 Preview on Go; Space Bunny on Go is paid; Zen free tier refuses API use outside OpenCode.

## 2026-10-11 — all four beta dossiers audited; the writer moves to OpenCode Go
- OpenRouter withdrew `stealth/space-bunny-alpha` (HTTP 404): a resume lost all 82/57/55 repairs and still compiled, as 13% of sentences sat under the stop share. The stop rule now also measures lost repairs against flagged sentences (floor 2), and a writer's malformed reply counts as refused, not lost. Writer is `opencode-go/space-bunny`; Step 5 Preview joins the bake-off (owner).
- Audited: 1543 633 sentences, 66 repaired, 0 lost, 5.1 fused/100; Constantinople 468, 57, 1, 9.0; Vijayanagara 396, 52, 0, 8.2 (4 Ming Beijing sentences refused by DeepSeek's content filter, dropped); Timbuktu unchanged. Beta rebuilt: 4 pages, 53–136 KB, 0 JS, not deployed.
- Disclosure names the drafting model from the checkpoint and the repairing one if different, by display name; an unnamed model id stops the compile. The four saved checkpoints and inputs were migrated (all drafts were written via OpenRouter, per git history of cli.ts) and recompiled.
- Vault sets busy_timeout before the WAL switch: three runs launched together had crashed one with SQLITE_BUSY.

## 2026-09-29 (morning) — paragraph grading; first audited dossier; coding-model trial
- Audit grades a paragraph per call (one verdict per numbered sentence, shared rubric, per-sentence fallback on a misaligned reply), 16k tokens; Timbuktu audited clean: 258 sentences, 0 ungraded, 53 repaired, 3 dropped, 10.5 fused/100. The account ran dry again mid-batch; repairs lost to HTTP 402 now count toward stopping the run.
- Restored the block-kind pass lost in a tidy (three trial agents' lint flagged the unused table); its test now puts War second so it can fail.
- Trial of one ticket by Muse Spark 1.3, DeepSeek v4.1 Flash and GPT-6-Luna (see PROGRESS); Codex CLI blocked by Ubuntu's userns restriction.

## 2026-09-29 (night, continued) — four preview dossiers; the grader ran out of funds
- Built, not deployed: previews of 1543, Constantinople 1401–1450, Timbuktu 1301–1350 and Vijayanagara (Hampi) 1501–1550 (1,943–3,809 narrative words, 3,537–9,729 register words each), pages 50–131 KB, 0 JS, 0 dead links. OpenCode Go returned HTTP 402 (insufficient funds) for every call, so none is audited; each page says it is a preview.
- Lane: every register entry gets its note (1543 had kept 9 of 119); writer house rules name the grader's refusals (Timbuktu first-pass fusion 28.7 → 16.0/100); the grader reads the paragraph as context and "fused" means an asserted relation; drafts saved before the audit, a grader outage stops the run, `resume` / `preview` / `recompile`; provider retries last ~1 min; scout lists default empty.
- Compile and blocks: blocks carry their evidence pin (every dossier with a block had failed to compile); register entries group by the chapter that tells them; unclaimed blocks shown by the chapter their kind belongs in; blocks only for things dated in the unit (Kosovo 1389 left Constantinople 1401–1450); grouped strength fields stay verbatim; "Supported by:" is not a party; doors never open inside a longer name; entities fall back to mul labels (Krishna).
- Web: place-era route, shared DossierPage, doors link only to records on the page, preview notice at the top, hydration markers stripped (1543 154 → 131 KB), baseline block style.

## 2026-09-29 (small hours) — place-era sources and polity identity
- A place-era also reads the articles of the polities that held it, under the same year filter: Timbuktu 1301–1350 went from 21 to 48 candidates (the Mali Empire's article), Hampi/Vijayanagara 1501–1550 from 23 to 51.
- A place in no polity border takes the single nearest within 25 km: Constantinople sat in the water between the simplified Byzantine (8 km) and Ottoman (13 km) outlines and had no holder.
- Cliopatria polity QIDs reconciled against their own Wikipedia titles at every run: 76 of 1,457 pairs disagree; the item whose inception–dissolution lifespan best overlaps the drawn years wins (never a disambiguation page). 42 corrections live, among them Byzantine Empire (was "Foreign relations of…"), Roman Empire (was Byzantium), Roman Republic (was the 1798 sister republic), Cao (was Cao Cao). Title resolution now reports disambiguation pages.
- Vault waits 30 s for another run's write lock (three concurrent runs collided on SQLITE_BUSY). Run reports list every sentence the grader did not pass, with its reason.

## 2026-09-28 (night) — the lane end to end, visual data, the beta shell
- Merged: rulers (routes 1+2: 33 of 121 polities in 1543, Jiajing, Gelawdewos, Sadasiva Raya…; subordinate offices refused), specimen blocks (infobox + Wikidata; alternative figures kept verbatim; winner only from "<side> victory"; flag icons dropped), decade candidates, fair pool (works located where made; budget shared by region), scout (bookkeeping in code, one story per thread), writer (multi-pass when a chapter exceeds a pass: the first run overflowed 1M tokens), audit (DeepSeek v4 Pro grades every sentence; caught the trial's Copernicus reversal), compiler, `bun pipeline/src/cli.ts year <y>`.
- Contracts: elastic dossier (no ceilings), register, blocks, rulers, featured, nullable audit. Web: blocks, rulers, front page, 404, doors to register notes; wrangler.jsonc for a separate "palimpsest-beta" Worker (dry-run only; owner said build, don't deploy).
- Three design directions drawn on real data (data/scratch/design: vellum, atlas, almanac) for the owner to choose.
- Measured: more languages do not fix the regional skew (1543 Africa 7→8 at 16 languages); OpenCode Go honours thinking:disabled, not reasoning_effort; graders need room (1,024 tokens returned nothing).

## 2026-09-28 — R2 in progress (with R3 llm and R4 page alongside, owner-approved)
- Sources merged: list-item extraction (29 live articles, 13 languages), title→QID (script conversion + redirects), Wikidata year discovery (rangeSafe hint; astronomical BCE; window padded only for day/month dates by the Julian–Gregorian gap; articles-only: 1950 316,088 → 63,687), Natural Earth regions (Russia/Hawaii splits), fairness grid (floor ≥1 where sources exist), year harvest (1543: 1,023 candidates, 4 languages, 40 s warm; 433/528 located in Europe — the fairness step's job).
- Map accuracy, modern leg (2020, 2° lattice, 3,857 points): raw disagreement 9.9%; 150 points one country under two QIDs, 167 Greenland (NE separate vs Denmark); ~61 (1.6%) for review, incl. Mali as "Mali Federation" and the UK as "Kingdom of Great Britain" in 2020.
- packages/llm: truth gates ported, quality gate (I7b) new with architect rulings (names exempt from overuse/phrase; lists = ≥5 short items); provider for OpenRouter + OpenCode Go (body read inside the deadline, JSON recovered from prose, key scrubbed). Writer trial (hand-checked): full 184 KB packets gave Space Bunny and Mimo 0 hard errors; a 36 KB packet gave Space Bunny 1 reversal, LongCat ~4.
- Owner decisions: 5 agents; dossiers-first beta on workers.dev; R4 pairs Constantinople, Timbuktu, Vijayanagara; multi-pass lane; register + floor 2,500/1,500; **no content ceilings** (length follows evidence, gates refuse padding); audit nullable so previews say they are unaudited.
- R4 page merged: prerendered, 0 JS; 1543 preview (Space Bunny, hand-scouted, gated, unaudited): 3,767 narrative words + 30 register notes, 82 KB. Visible defects: Scotland told in two chapters, a Eurocentric opening, one Kanō Eitoku fusion — the scout, edit pass and audit exist for these.

## 2026-09-28 — R1 — skeleton
- All pre-reshape code deleted (tag pre-reshape). Contracts rewritten: historical years with no zero, date precision + calendar, bands/eras/regions/lenses/dimensions, offset-verified doors, record, dossier (I2 floor, I3 closure), layers, release; 21 tests.
- Gate `bun run check`: biome, strict tsc (TS 5.9; TS 7 lacks the JS API), dependency-cruiser layering (proven on planted violations), knip, jscpd, tests. LOC caps gone. CONTRACTS.md dropped (the Zod sources are the contract).
- scripts/agent.sh: worktree + cheap writer + fenced different-model reviewer. Writer path proven (mimo wrote formatBand, merged); reviewer path proven after a fence fix (reviewers once escaped to $HOME): a fenced Mimo review flagged the untested band-straddle invariant, now a test. Coding models: DeepSeek v4.1 Flash writes, Mimo 2.6 Flash reviews (OpenCode Go); dossier prose will use Space Bunny via OpenRouter.

## 2026-09-28 — R0 — the Reshape constitution + lens data spike
- Audit: 1 year page, 1 dossier, 14,220 LOC after 9 cap raises, 9/12 sidebars Europe/US. V1 run locally on its R2 data: its app shell was right, its content (meta-prose, link lists, 211-card year grid) wrong. BUILD_PLAN rewritten: two dossier units, 7 lenses, 19 dimensions, I15 fairness, I16 disclosure, I17 deps, I7b prose quality, LOC caps → engineering guardrails, licence policy, phases R0–R6.
- Spike (5 cheap-model reports; key licences re-verified by hand; kept in gitignored data/spike-2026-09-28/). Ship-ready CC BY/CC0: Cliopatria, Glottolog 5.3 (8,618 langs, globally balanced), Reba/Chandler cities, Pleiades, PeriodO, Maddison, ORBIS. NC-only: D-PLACE, OWTRAD, Slave Voyages, CShapes. Validation-only: historical-basemaps (GPL), CHGIS. Unresolved: NOAA hazards (licence, bulk), GREG (no licence), UNESCO WHC.
- Measured bias: Wikidata battles with coords + date = 7,827; by crude region box Europe 4,273, Americas 1,335, Africa 1,212, Asia 978, Oceania 12. No open data for pre-colonial African or SE Asian polygons, Oceania cities/routes, South Asian archaeology in bulk.
- Lens order from the data: Rulers, Peoples, Cities, War first; Movement, Earth, Ideas & Makers wait on their data tests. The OpenCode Go (paid) balance ran out mid-spike ("insufficient funds"); free models unaffected.

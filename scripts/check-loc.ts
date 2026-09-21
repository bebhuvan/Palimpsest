// I5: pipeline LOC ceiling. History: 8,000→8,600 (P2 ⑱, owner-approved),
// 8,600→9,200 and 9,200→9,500 (ship pass, owner-delegated), 9,500→9,700 (same
// delegation, 2026-09-05), 9,700→9,800 (same delegation, 2026-09-06): ship
// pass part 2 (per-sentence lede lane, records/compile/verify machinery, the
// adversarial-review fixes and their fail-closed bindings) cost ≈ +264 net
// since the 9,500 baseline — the 9,700 allocation assumed +55 — after
// in-slice consolidation (shared briefing/door helpers) and trims. 9,800→
// 10,250 (same delegation, 2026-09-06, P4 ㉖, one raise for the whole session):
// the §5.4 cross-place sections (nearby + elsewhere-at-this-moment — the
// ledger's own P4 row), the adversarial-review round (nearest-to-moment anchor
// rule + regression, the span-aware elsewhere gate + schema end field, the
// one-route map-runtime guard), and the I9 measurement repair in check-perf.ts
// (the shell budget now walks the build's import graph; the old content sniff
// miscounted pmtiles' inflate chunk and the /map node's own chunks as shell —
// SP2 shipped the budget silently red at 151,244/150,000). Measured 10,208 at
// close: cross compiler and gates +186 (incl. the worked-tie fusion fix),
// contracts +57, cli wiring + fixtures-check differential +40, verifyBuild +9,
// check-perf graph walk +105, check-loc accounting +23, paid back −11 by
// consolidating personBlurb onto the entity presenceLine (which also fixed its
// BC single-year dates). The dream fixture's structural seed and the 12+⑲
// regenerated sidebar bytes are fixtures/, not counted. ㉕ OHM still lands
// with its own accounting.
// 10,250→11,100 (owner-delegated "you decide", 2026-09-18, P3 ㉕a, one raise
// for the session): the OHM bounded-extract lane — sources/ohm.ts +688 (query
// builder with ±25y moment windows and BCE ISO years, parser/projection with
// multipolygon ring assembly and honest skip accounting, cache-first
// acquisition with drift refusal, offline lock validation) and cli +101
// (`ohm acquire` + the fixtures-check closure gate). Measured 10,999 before
// this note; the owner may veto at review and demand cuts (standing
// delegation). This is ~2.6× the +300 estimate the session opened with — the
// overshoot is real and recorded, not hidden.
// 11,100→11,300 (same delegation, 2026-09-18, P3 ㉕b, one raise for the session):
// the reader-visible detail half — publish/tiles.ts +~100 (detail projection
// with place moment windows, boundary exclusion and parser-skip accounting,
// z8-14 tippecanoe build, manifest/verify integration), contracts +~35
// (TileDetail + skipped schemas + generated description), cli +~25 (lock
// validation, sync file list, coverage print), check-perf +~10 (detail under
// the per-tileset budget, I9 stays five numbers). Measured 11,281 at close
// (11,231 before the review fixes surfaced the skip accounting and lock
// validation); the map rendering is apps/web, not counted. Owner may veto.
// 11,300→11,650 (same delegation, 2026-09-19, P4 ㉗, one raise for the session):
// the reader-visible trails half — compose/walks.ts (+~145: fixture compiler
// with derived step names and I1/I3 gates), contracts (+~62: Walk/WalkStep/
// WalkIndex schemas, walk-index artifact kind, registry description), publish.ts
// (+~48: compile inside buildRelease, walk artifact, verify closure against
// records/years/shipped briefings), cli.ts (+~58: fixture loader, fixtures-check
// closure gate, source pin), check-loc note (this block), paid back −1 by
// deleting the dead COMPILED_SIDEBAR_PATH. The /explore landing is apps/web,
// not counted. Measured at close below; owner may veto and demand cuts.
// 11,650→11,975 (same delegation, 2026-09-19, SP3, one raise for the session):
// the blurb-refresh lane — packages/llm provider +~95 (the OpenAI Responses
// wire for Muse Spark, gateway headers, the reasoning-params knob), cli +~135
// (passing-run loader, prose adopt, scoreboard worst-of-lanes, lane cost note,
// prompt-version skip), compose/entity +~55 (adoptBlurbSummaries + laneAudit
// record), compose/place +~8 (standing-line constellations), prose/blurb +~16
// (prompt v2 + per-cell progress), audit +~4 (full-sample blurbs, overwrite
// guard). Measured 11,942 before this note; the fresh-context review fixes
// (cross-page standing-line leak + its fixtures-check gate, any-non-supported
// cell refusal, ungraded-cell accounting, loader unaudited bucket, reserved
// header guard) measured +83 net — 12,025 at close, ceiling 12,100.
// 12,100→12,450 (same delegation, 2026-09-20, P4 ㉘, one raise for the session):
// the reader-visible ground half — compose/ground.ts (+135: the briefing-join
// re-projection with the I1 line floor, the drop-undooored rule, the seat
// href derivation, year-0 and coordinate refusals), contracts (+63: GroundRow/
// GroundSeat/GroundIndex schemas, the ground-index artifact kind and registry
// description, the derived types), publish.ts (+69: compile inside buildRelease
// against the release's own records/briefings, the artifact + file, and the
// verify rules — exactly one index, seat page/moment/doors, the I1 floor, row
// year 0), cli.ts (+30 net: the ground input wiring, the offline fixtures-check
// compile + closure print, minus the doorsOf duplication), entity.ts (+11: the
// doorsOf join centralized where the record compiler lives). Measured 12,318
// before this note; the /explore reader code and its client math live in
// apps/web, not counted. Owner may veto and demand cuts.
// 12,450→14,000 (same delegation, 2026-09-20, SP4, one raise for the session):
// the narrative-dossier lane — prose/dossier.ts +651 (the chapter-scoped
// evidence packets with the section-role map and moment cut, the 16KB-budget
// cell call, the sentence-scope repair loop with duplicate handling, the run
// file and cost accounting, per-chapter progress), compose/dossier.ts +127
// (the deterministic offset-door attacher and the published-bounds compiler),
// contracts +138 (DossierProse/Cell/Chapter/PlaceDossier schemas with the
// offset superRefine, the closed chapter set + questions, the sidebar field),
// llm gates +57 (gateDossierSentence, placeChapterShapeReasons extracted as
// the one definition of V1's bounds, the hedge-retry steering), provider +26
// (the Responses-wire `reasoning: minimal` + named empty-reply causes — the
// trial model over-reasoned every larger budget), cli +321 (prose dossier,
// the sidebar-derived pinned facts, the passing-run loader, the compile
// adoption with audit-flagged chapter refusal, the offline fixtures-check
// dossier gate), audit +77 (auditDossierRun full-sample + grader-refusal
// accounting), wikitext +12 (media-caption residue dropped from evidence),
// worker +11 (/dossier SPA route), check-loc note (this block), plus the
// fresh-context review fixes (dossier doors in verifyBuild, the per-seat
// dossier carry-forward read before the output wipe, drift rethrow in
// compile, refused-chapter usage accounting, the ordinal repair anchor, the
// per-section evidence trim, and their tests — tests are not counted).
// Measured 13,890 at close (this note included); the /dossier reader (route)
// is apps/web, not counted. Owner may veto and demand cuts.
// 14,000→14,450 (same delegation, 2026-09-21, SP5, one raise for the session):
// the dossier context register + audit-driven repair — prose/dossier.ts +~200
// (the moment year's article at large with its optional-fetch accounting,
// fuller per-section budgets, the dated-joins block, the dedicated repair
// system prompt, and repairDossierRun with its no-op-repair refusal and
// per-chapter drop), cli.ts +~80 (the year title + joined facts in the spec,
// `prose dossier-repair`, the fresh-timestamp output naming), tests not
// counted. Measured 14,212 before this note; owner may veto and demand cuts.
const CEILING = 14450;

const patterns = [
  "pipeline/src/**/*.ts",
  "packages/llm/src/**/*.ts",
  "packages/contracts/src/**/*.ts",
  "worker/**/*.ts",
  "scripts/**/*.ts",
];

async function countLines(pattern: string): Promise<number> {
  let lines = 0;
  for await (const file of new Bun.Glob(pattern).scan({ cwd: process.cwd() })) {
    if (file.includes("node_modules")) continue;
    const text = await Bun.file(file).text();
    lines += text.split("\n").length;
  }
  return lines;
}

let total = 0;
for (const pattern of patterns) {
  const n = await countLines(pattern);
  console.log(`${pattern.padEnd(40)} ${n}`);
  total += n;
}
console.log(`total: ${total} / ${CEILING}`);
if (total > CEILING) {
  console.error(
    `FAIL: pipeline LOC ${total} exceeds ceiling ${CEILING} (I5) — delete code or stop.`,
  );
  process.exit(1);
}

export {};

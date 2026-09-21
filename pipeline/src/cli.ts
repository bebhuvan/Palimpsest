#!/usr/bin/env bun
import { renameSync, rmSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Commands land with their slices:
// fixtures check at ⑥–⑦, publish/verify at ⑨.
import { fileURLToPath } from "node:url";
import type { PlaceMomentSidebar } from "@palimpsest/contracts";
import {
  LensMapSnapshotSchema,
  PlaceMomentSidebarSchema,
  YearDossierSchema,
} from "@palimpsest/contracts/schemas";
import {
  bindEvidence,
  placeChapterShapeReasons,
  providerConfigFromEnv,
  tripwire,
} from "@palimpsest/llm";
import { SnapshotCache } from "./cache";
import { compilePlaceDossier, type LinkableName } from "./compose/dossier";
import {
  adoptBlurbSummaries,
  collectEntityDrafts,
  collectPlacePeopleDrafts,
  compileEntityRecords,
  DECISIONS_FORMAT,
  doorsOf,
  type EntityDecisionFile,
  mergePlacePeopleDrafts,
  placePeopleDoors,
} from "./compose/entity";
import { compileGroundIndex } from "./compose/ground";
import {
  assembleCompiledSidebar,
  compileNearbyElsewhere,
  compilePlaceDeltaStrip,
  compileWarsInProgress,
  warStripContradictions,
} from "./compose/place";
import { buildPointLayers } from "./compose/points";
import { buildSearchIndex, placeSearchEntry } from "./compose/search";
import { compileWalkIndex, type WalkFixture } from "./compose/walks";
import { compileYearDossier } from "./compose/year";
import {
  diffJson,
  formatDiffs,
  loadGoldenChronicles,
  loadProseCells,
  loadYearProsePack,
} from "./fixtures";
import { acquireCandidates, loadCandidates } from "./graph/acquire";
import {
  type AdmittedCorpus,
  admitCorpus,
  corpusProblems,
  WEIRD_LIST_FORMAT,
  type WeirdList,
  weirdQuotaTarget,
} from "./graph/corpus";
import {
  acquireBriefingInputs,
  type BriefingInputs,
  briefingProblems,
  gapReport,
} from "./graph/places";
import { acquireP1584Snapshot, digestOf, loadP1584Snapshot, qidToPleiades } from "./identity/p1584";
import {
  applyDecision,
  decideFromCandidates,
  IDENTITY_QUEUE_FORMAT,
  type QueueFile,
} from "./identity/resolve";
import { fetchWikidataEntity, searchWikidata } from "./identity/wikidata";
import {
  auditBlurbRun,
  auditDossierRun,
  auditLaneRun,
  auditPlaceLedeRun,
  flaggedDoorIds,
} from "./prose/audit";
import {
  BLURB_PROMPT_VERSION,
  type BlurbSpec,
  blurbCostUsd,
  generateBlurbBatch,
} from "./prose/blurb";
import {
  DOSSIER_PROMPT_VERSION,
  type DossierRun,
  type DossierSpec,
  dossierCostUsd,
  generateDossierRun,
  repairDossierRun,
  yearArticleTitle,
} from "./prose/dossier";
import {
  assembleLede,
  generatePlaceSentenceBatch,
  PLACE_SENTENCE_PROMPT_VERSION,
  type PlaceLedeSpec,
  placeSentenceCostUsd,
  type SentenceCell,
} from "./prose/place";
import { generateYearProse, structureFromDossier } from "./prose/year";
import {
  buildRelease,
  verifyBuild,
  verifyReleaseTree,
  writeLatestPointer,
  writeReleaseFiles,
} from "./publish";
import { buildTiles, eraPartitions, verifyTilesTree } from "./publish/tiles";
import { acquireOhmExtracts, type OhmExtractLock, ohmProblems } from "./sources/ohm";
import { pinRevision } from "./sources/wikipedia";

const name = "palimpsest";
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

/**
 * The committed compiled briefings (ship pass): the ⑲ Constantinople artifact
 * plus every per-place sidebar `places compile` writes. Parsed fail-closed.
 */
async function loadCommittedSidebars(): Promise<PlaceMomentSidebar[]> {
  const sidebars: PlaceMomentSidebar[] = [
    PlaceMomentSidebarSchema.parse(
      await Bun.file(`${repoRoot}fixtures/places/sidebar-constantinople-1453.json`).json(),
    ),
  ];
  let names: string[] = [];
  try {
    names = await readdir(`${repoRoot}fixtures/places/sidebars`);
  } catch {
    names = [];
  }
  for (const name of names.filter((n) => n.endsWith(".json")).sort()) {
    sidebars.push(
      PlaceMomentSidebarSchema.parse(
        await Bun.file(`${repoRoot}fixtures/places/sidebars/${name}`).json(),
      ),
    );
  }
  return sidebars;
}

/** The committed curated walks (P4 ㉗): editorial content, gated by the
 * compiler against the release's own inputs at build time. */
const WALK_FIXTURE_PATH = "fixtures/walks/walks.json";

async function loadWalkFixture(): Promise<WalkFixture> {
  const path = `${repoRoot}${WALK_FIXTURE_PATH}`;
  if (!(await Bun.file(path).exists())) {
    throw new Error(`${WALK_FIXTURE_PATH} missing — the walks are not curated`);
  }
  return (await Bun.file(path).json()) as WalkFixture;
}

async function fixturesCheck(): Promise<number> {
  const golden = `${repoRoot}fixtures/golden`;
  try {
    const chronicles = await loadGoldenChronicles(`${golden}/chronicles`);
    for (const c of chronicles) {
      console.log(
        `chronicle ${c.chronicleId} rev ${c.revisionId} — ${c.entries.length} entries, pinned ${c.contentChecksum.slice(0, 12)}…`,
      );
    }
    const proseFiles = await loadProseCells(`${golden}/prose-cells`);
    const cellCount = proseFiles.reduce((n, f) => n + f.cells.length, 0);
    console.log(`prose cells: ${proseFiles.length} files, ${cellCount} cells`);

    // Differential (I11): the compiler must reproduce the frozen dream dossier
    // from records + the projected editorial pack.
    const chronicle1543 = chronicles.find((c) => c.year === 1543);
    if (!chronicle1543) throw new Error("golden chronicle for 1543 not found");
    const baseline = YearDossierSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/year-1543.json`).json(),
    );
    const pack = loadYearProsePack(baseline, chronicle1543);
    const compiled = compileYearDossier(pack, chronicle1543);
    const diffs = diffJson(compiled, baseline);
    if (diffs.length > 0) {
      console.error(`differential /year/1543 FAILED:\n${formatDiffs(diffs)}`);
      return 1;
    }
    console.log(
      `differential /year/1543: green — compiler reproduces the frozen page (${baseline.register.length} register lines, threads compiled from ${chronicle1543.entries.length} records)`,
    );

    // Entity graph (I3, P1 ⑭): the record set must exist and cover exactly the
    // door universe of the reader-visible pages.
    const records = await entityRecordsFor1543();
    const withIdentity = records.filter((r) => r.identity).length;
    console.log(
      `entity records: ${records.length} — every page door resolves inward; ` +
        `${withIdentity} carry resolved identity (the rest ship the honest gap)`,
    );

    // Search index (P1 ⑮): derived from the same inputs the release ships, so
    // its doors close over the record set by construction — assert it anyway.
    const sidebars = await loadCommittedSidebars();
    const index = buildSearchIndex(compiled, records, sidebars.map(placeSearchEntry));
    const bySection = (section: string) =>
      index.entries.filter((e) => e.section === section).length;
    const unclosed = index.entries.filter(
      (e) =>
        e.section === "record" && !records.some((r) => r.id === e.href.slice("/record/".length)),
    );
    if (unclosed.length > 0) {
      throw new Error(
        `search index names unpublished records: ${unclosed.map((e) => e.href).join(", ")}`,
      );
    }
    console.log(
      `search index: ${index.entries.length} doors — ${bySection("record")} records, ` +
        `${bySection("year")} year, ${bySection("place")} place; every record door closes`,
    );

    // Committed corpus (P2 ⑯): the admitted corpus is a build input, so the
    // harness gates its honesty — format, quota accounting, canonical order,
    // closed kinds, a why on every weird seat. CI runs this offline (no
    // data/ snapshot needed).
    const corpusPath = `${repoRoot}${CORPUS_PATH}`;
    if (!(await Bun.file(corpusPath).exists())) {
      throw new Error(
        "fixtures/corpus/entity-corpus.json missing — the corpus is not admitted (run `corpus acquire` then `corpus admit`)",
      );
    }
    const corpus = (await Bun.file(corpusPath).json()) as AdmittedCorpus;
    const problems = corpusProblems(corpus);
    if (problems.length > 0) {
      throw new Error(`committed corpus is dishonest: ${problems.join("; ")}`);
    }
    const byAdmission = corpus.entities.reduce(
      (acc, e) => {
        acc[e.admittedVia] += 1;
        return acc;
      },
      { prominence: 0, weird: 0 } as Record<"prominence" | "weird", number>,
    );
    console.log(
      `corpus: ${corpus.entities.length} admitted against a target of ${corpus.target} — ` +
        `${byAdmission.prominence} by prominence, ${byAdmission.weird} weird seats filled, ` +
        `${corpus.quota.reserved} reserved for the owner's picks`,
    );

    // Committed briefing inputs (P2 ⑱): corpus-standing build input; the
    // harness gates integrity offline, the report prints the honest gaps.
    if (!(await Bun.file(`${repoRoot}${BRIEFING_INPUTS_PATH}`).exists()))
      throw new Error(
        "fixtures/places/briefing-inputs.json missing — the 50 seats are not evidenced (run `places acquire`)",
      );
    const briefings = await loadBriefings();
    const gap = gapReport(briefings, eraPartitions());
    const mix = gap.eraMix
      .map((m) => `${m.era} ${m.briefable}/${m.achieved} of ${m.target}`)
      .join(", ");
    console.log(
      `briefing inputs: ${gap.places} places — ${mix}; coords ${gap.withCoords}; rulers dark (no source yet)`,
    );

    // Committed compiled briefings (ship pass): every sidebar parses, its
    // delta strip recompiles byte-identically from the pinned joins (the ⑲
    // Constantinople artifact carries dream editorial entries — verified by
    // its own committed bytes), every door resolves inward (I3), and every
    // briefing is searchable (the year↔place join, ㉒).
    const seatBySlug = new Map(briefings.places.map((place) => [place.slug, place]));
    const doorByQid = doorsOf(records);
    const doorOf = (qid: string) => doorByQid.get(qid);
    for (const sidebar of sidebars) {
      const seat = seatBySlug.get(sidebar.place.door);
      if (!seat)
        throw new Error(
          `sidebar ${sidebar.place.door}: no briefing seat — a briefing without evidence is unshippable`,
        );
      const spanProblems = warStripContradictions(
        sidebar.wars,
        compileWarsInProgress({ year: seat.moment, events: seat.events, doorOf }),
      );
      if (spanProblems.length > 0) throw new Error(`wars strip: ${spanProblems.join("; ")}`);
      if (sidebar.place.door !== "constantinople") {
        // non-⑲ sidebars: the strip is pure evidence — it must recompile exactly
        const strip = compilePlaceDeltaStrip({
          moment: seat.moment,
          editorial: [],
          events: seat.events,
          doorOf,
        });
        const deltaDiffs = diffJson(strip, sidebar.delta);
        if (deltaDiffs.length > 0)
          throw new Error(`sidebar ${sidebar.place.door} delta drift:\n${formatDiffs(deltaDiffs)}`);
      }
      // The §5.4 cross sections are pure evidence for every briefing, ⑲
      // included — they recompile exactly against the pinned seats (P4 ㉖).
      const cross = compileNearbyElsewhere({
        seat,
        allSeats: briefings.places,
        doorOf,
      });
      const crossDiffs = [
        ...diffJson(cross.nearby, sidebar.nearby),
        ...diffJson(cross.elsewhere, sidebar.elsewhere),
      ];
      if (crossDiffs.length > 0)
        throw new Error(
          `sidebar ${sidebar.place.door} cross-section drift:\n${formatDiffs(crossDiffs)}`,
        );
      const joinHref = `/place/${sidebar.place.door}/${sidebar.moment.year}`;
      if (!index.entries.some((entry) => entry.href === joinHref))
        throw new Error(`year↔place join: ${joinHref} is not searchable`);
      const recordIds = new Set(records.map((r) => r.id));
      const crossDoors = [sidebar.nearby, sidebar.elsewhere].flatMap((s) =>
        s.items.flatMap((item) => [item.place.door, item.door]),
      );
      const doors = [
        sidebar.place.door,
        ...sidebar.lede.subjects.map((s2) => s2.door),
        ...sidebar.constellation.people.map((p) => p.door),
        ...sidebar.constellation.links.flatMap((l) => l.between),
        ...sidebar.wars.map((w) => w.door),
        ...crossDoors,
      ].filter((d): d is string => d !== undefined && !recordIds.has(d));
      if (doors.length > 0)
        throw new Error(
          `sidebar ${sidebar.place.door}: unresolved door(s) ${doors.join(", ")} (I3)`,
        );
    }
    console.log(
      `briefings: ${sidebars.length} compiled sidebars — deltas, cross sections and doors verified, all searchable`,
    );

    // Standing lines (SP3): a constellation blurb backed by a decision summary
    // must BE that summary (sans the renderer's full stop). This is the check
    // that catches a cross-page join note leaking onto the wrong briefing.
    const standingLines = new Map(
      Object.entries((await loadEntityDecisions()).overrides)
        .filter(([, decision]) => decision.summary)
        .map(([door, decision]) => [door, (decision.summary as string).replace(/\.$/, "")]),
    );
    let standingChecked = 0;
    for (const sidebar of sidebars) {
      // The ⑲ owner-frozen artifact keeps its moment-specific prose.
      if (sidebar.place.door === "constantinople") continue;
      for (const person of sidebar.constellation.people) {
        const standing = standingLines.get(person.door);
        if (standing === undefined) continue;
        standingChecked += 1;
        if (person.blurb !== standing) {
          throw new Error(
            `sidebar ${sidebar.place.door}: ${person.door} carries a blurb that is not its standing line`,
          );
        }
      }
    }
    console.log(
      `standing lines: ${standingChecked} constellation blurbs verified against the decisions`,
    );

    // Narrative dossiers (SP4): every committed dossier parses (the schema
    // asserts each link's span at its offsets), holds V1's published cell
    // bounds, and opens only published records (I3). The compile-time binding
    // to the model run lives in `places compile`; this is its offline gate.
    let dossierCount = 0;
    let dossierChapters = 0;
    let dossierLinks = 0;
    const publishedRecordIds = new Set(records.map((record) => record.id));
    for (const sidebar of sidebars) {
      const dossier = sidebar.dossier;
      if (!dossier) continue;
      dossierCount += 1;
      for (const chapter of dossier.chapters) {
        dossierChapters += 1;
        const shape = placeChapterShapeReasons({
          overview: chapter.cell.overview.text,
          shortAnswer: chapter.cell.shortAnswer.text,
          paragraphs: chapter.cell.paragraphs.map((paragraph) => paragraph.text),
        });
        if (shape.length > 0) {
          throw new Error(
            `dossier ${sidebar.place.door}:${chapter.id}: ${shape.join("; ")} — the committed cell is outside V1's published bounds`,
          );
        }
        for (const field of [
          chapter.cell.overview,
          chapter.cell.shortAnswer,
          ...chapter.cell.paragraphs,
        ]) {
          for (const link of field.links) {
            dossierLinks += 1;
            if (!publishedRecordIds.has(link.door)) {
              throw new Error(
                `dossier ${sidebar.place.door}:${chapter.id}: link opens unpublished record ${link.door} (I3)`,
              );
            }
          }
        }
      }
    }
    console.log(
      `dossiers: ${dossierCount} — ${dossierChapters} chapters, ${dossierLinks} offset-verified doors, bounds clear`,
    );

    // Curated walks (P4 ㉗): the committed fixture compiles against the
    // committed universe — every step names a shipped record, the year
    // dossier, or a committed briefing (I3), and the compiler derives the
    // display names, so the fixture can carry no stale labels.
    const walkIndex = compileWalkIndex(await loadWalkFixture(), {
      records,
      sidebars,
      year: compiled.year,
    });
    const stepKinds = { record: 0, place: 0, year: 0 };
    let walkSteps = 0;
    for (const walk of walkIndex.walks) {
      for (const step of walk.steps) {
        const kind = step.href.startsWith("/record/")
          ? "record"
          : step.href.startsWith("/place/")
            ? "place"
            : "year";
        stepKinds[kind] += 1;
        walkSteps += 1;
      }
    }
    console.log(
      `walks: ${walkIndex.walks.length} curated — ${walkSteps} steps, every door resolves ` +
        `(${stepKinds.record} records, ${stepKinds.place} places, ${stepKinds.year} years)`,
    );

    // Who walked this ground (P4 ㉘): the committed joins compile offline
    // against the committed universe — every seat, row door and seat page
    // closes (I3), and every line clears the I1 floor.
    const groundIndex = compileGroundIndex(briefings, {
      doorOf,
      briefings: new Map(sidebars.map((s) => [s.place.door, s.moment.year])),
      recordIds: new Set(records.map((record) => record.id)),
    });
    const groundRows = groundIndex.seats.reduce((n, seat) => n + seat.evidence.length, 0);
    const groundDoors = groundIndex.seats.reduce(
      (n, seat) => n + seat.evidence.filter((row) => row.door !== undefined).length,
      0,
    );
    console.log(
      `ground index: ${groundIndex.seats.length} seats, ${groundRows} evidence rows ` +
        `(${groundDoors} with their own record) — every seat page resolves`,
    );

    // Committed OHM bounded extracts (P3 ㉕a): the lock must recompile from its
    // own fields and cover exactly the shipped briefings' places. Raw bytes are
    // cache-only (gitignored); the lock pins sha256 + OHM database timestamp.
    const ohmLockPath = `${repoRoot}${OHM_LOCK_PATH}`;
    if (!(await Bun.file(ohmLockPath).exists()))
      throw new Error(
        "fixtures/ohm/extracts.json missing — OHM extracts are not pinned (run `ohm acquire`)",
      );
    const ohmLock = (await Bun.file(ohmLockPath).json()) as OhmExtractLock;
    const ohmIssues = ohmProblems(
      ohmLock,
      sidebars.map((sidebar) => ({
        slug: sidebar.place.door,
        label: sidebar.place.name,
        moment: sidebar.moment.year,
      })),
    );
    if (ohmIssues.length > 0) throw new Error(`OHM lock is dishonest: ${ohmIssues.join("; ")}`);
    const ohmElements = ohmLock.extracts.reduce((n, extract) => n + extract.counts.total, 0);
    const ohmBytes = ohmLock.extracts.reduce((n, extract) => n + extract.bytes, 0);
    console.log(
      `OHM extracts: ${ohmLock.extracts.length} pinned — ${ohmElements} elements, ` +
        `${(ohmBytes / 1024 / 1024).toFixed(1)}MB raw, OHM db ` +
        `${ohmLock.extracts
          .map((e) => e.osmTimestamp)
          .sort()
          .at(-1)}`,
    );
    return 0;
  } catch (err) {
    console.error(`fixtures check FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Identity (P1 ⑭): the paths and loaders the entity graph shares. The dream
 * pages are the door universe; the decisions file is the committed editorial +
 * identity input; the queue is data/ scratch the propose-queue CLI works on.
 */
const ENTITY_DECISIONS_PATH = "fixtures/identity/entity-decisions.json";
const ENTITY_QUEUE_PATH = "data/identity/queue.json";

async function loadEntityDecisions(): Promise<EntityDecisionFile> {
  const path = `${repoRoot}${ENTITY_DECISIONS_PATH}`;
  if (!(await Bun.file(path).exists())) {
    throw new Error(`${ENTITY_DECISIONS_PATH} missing — write the editorial decisions first`);
  }
  const parsed = (await Bun.file(path).json()) as EntityDecisionFile;
  if (parsed.format !== DECISIONS_FORMAT) {
    throw new Error(`${ENTITY_DECISIONS_PATH}: unexpected format ${String(parsed.format)}`);
  }
  return parsed;
}

/**
 * The three dream pages are the door universe (P1 ⑭): parse them + the golden
 * 1543 chronicle and collect the entity drafts the pages name.
 */
async function draftsForDreamPages(decisions: EntityDecisionFile) {
  const year = YearDossierSchema.parse(
    await Bun.file(`${repoRoot}fixtures/dream/year-1543.json`).json(),
  );
  const place = PlaceMomentSidebarSchema.parse(
    await Bun.file(`${repoRoot}fixtures/dream/place-constantinople-1453.json`).json(),
  );
  const lens = LensMapSnapshotSchema.parse(
    await Bun.file(`${repoRoot}fixtures/dream/crisis-1349.json`).json(),
  );
  const chronicles = await loadGoldenChronicles(`${repoRoot}fixtures/golden/chronicles`);
  const chronicle = chronicles.find((c) => c.year === 1543);
  if (!chronicle) throw new Error("no golden chronicle for 1543");
  return collectEntityDrafts(
    year,
    "year/1543",
    place,
    "place/constantinople/1453",
    lens,
    "lens/crisis/1349",
    chronicle,
    decisions.overrides,
  );
}

async function entityRecordsFor1543(): Promise<ReturnType<typeof compileEntityRecords>> {
  const decisions = await loadEntityDecisions();
  const briefings = (await Bun.file(`${repoRoot}${BRIEFING_INPUTS_PATH}`).json()) as BriefingInputs;
  const doors = placePeopleDoors(briefings);
  const drafts = mergePlacePeopleDrafts({
    dream: await draftsForDreamPages(decisions),
    briefing: collectPlacePeopleDrafts(briefings, doors),
    doors,
    decisions,
  });
  return compileEntityRecords(drafts, decisions);
}

/**
 * Propose-queue resolution (P1 ⑭): every door without a decision gets a live
 * Wikidata search; deterministic survivors auto-accept (with sitelink +
 * P1584 facts), the rest queue for the owner. Writes nothing into the repo —
 * the owner freezes choices with `identity decide`.
 */
async function identityResolve(): Promise<number> {
  try {
    const decisions = await loadEntityDecisions();
    const drafts = await draftsForDreamPages(decisions);

    let autoAccepted = 0;
    const queueEntries: QueueFile["entries"] = [];
    for (const draft of drafts) {
      if (decisions.overrides[draft.door]?.qid) continue; // already decided
      const candidates = await searchWikidata(draft.name);
      const decision = decideFromCandidates(candidates, draft.name);
      if (decision.decision === "auto_accept" && decision.chosen) {
        const facts = await fetchWikidataEntity(decision.chosen.qid);
        decisions.overrides[draft.door] = {
          ...decisions.overrides[draft.door],
          qid: facts.qid,
          resolvedVia: "label",
          ...(facts.enwikiTitle ? { wikipediaTitle: facts.enwikiTitle } : {}),
          ...(facts.pleiadesId ? { pleiadesId: facts.pleiadesId } : {}),
        };
        autoAccepted += 1;
        console.log(
          `auto_accept ${draft.door} → ${facts.qid}${facts.pleiadesId ? ` (P1584 ${facts.pleiadesId})` : ""}${facts.enwikiTitle ? ` [${facts.enwikiTitle}]` : ""}`,
        );
      } else {
        queueEntries.push({
          slug: draft.door,
          name: draft.name,
          kind: draft.kind ?? "unclassified",
          status: decision.decision === "propose" ? "propose" : "none",
          reason: decision.reason,
          candidates: decision.kept,
        });
      }
    }

    // Reverse P1584 bridge: committed QIDs pick up their Pleiades id from the snapshot.
    // ⑳ verified live: the family is P1584+P2938 (categories); no door asserts P2938.
    const snapshotPath = `${repoRoot}data/identity/p1584-snapshot.json`;
    if (await Bun.file(snapshotPath).exists()) {
      const snapshot = await loadP1584Snapshot(snapshotPath);
      const reverse = qidToPleiades(snapshot);
      for (const [slug, entry] of Object.entries(decisions.overrides)) {
        if (entry.qid && !entry.pleiadesId) {
          const pleiades = reverse.get(entry.qid);
          if (pleiades && pleiades.length === 1) {
            entry.pleiadesId = pleiades[0];
            console.log(`p1584 bridge ${slug} → Pleiades ${pleiades[0]}`);
          }
        }
      }
    }

    // Auto-accepts are deterministic identifier matches — they land directly in
    // the committed decisions file, where the git diff is the review surface.
    // Ambiguity never auto-lands: it queues for the owner.
    await Bun.write(
      `${repoRoot}${ENTITY_DECISIONS_PATH}`,
      `${JSON.stringify(decisions, null, 2)}\n`,
    );
    const queue: QueueFile = {
      format: IDENTITY_QUEUE_FORMAT,
      generatedAt: new Date().toISOString(),
      entries: queueEntries,
    };
    await Bun.write(`${repoRoot}${ENTITY_QUEUE_PATH}`, `${JSON.stringify(queue, null, 2)}\n`);
    console.log(
      `identity resolve: ${drafts.length} doors, ${autoAccepted} auto-accepted (decisions file updated — review the diff), ` +
        `${queueEntries.filter((e) => e.status === "propose").length} proposed, ` +
        `${queueEntries.filter((e) => e.status === "none").length} unresolved — queue: ${ENTITY_QUEUE_PATH}`,
    );
    return 0;
  } catch (err) {
    console.error(`identity resolve FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** Propose-queue decision: merge one owner choice into the committed file.
 * With a qid but no sitelink title, the enwiki sitelink is fetched so the
 * demoted outbound row is complete. */
async function identityDecide(
  slug: string,
  qid: string | null,
  wikipediaTitle?: string,
): Promise<number> {
  try {
    const decisions = await loadEntityDecisions();
    if (qid !== null && !wikipediaTitle) {
      const facts = await fetchWikidataEntity(qid);
      wikipediaTitle = facts.enwikiTitle;
    }
    const next = applyDecision(decisions, slug, {
      qid,
      wikipediaTitle,
      resolvedVia: "owner",
    });
    await Bun.write(`${repoRoot}${ENTITY_DECISIONS_PATH}`, `${JSON.stringify(next, null, 2)}\n`);
    console.log(
      `identity decide: ${slug} → ${qid ?? "kept unresolved"}${wikipediaTitle ? ` [${wikipediaTitle}]` : ""} → ${ENTITY_DECISIONS_PATH}`,
    );
    return 0;
  } catch (err) {
    console.error(`identity decide FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** Queue + decisions coverage at a glance. */
async function identityStatus(): Promise<number> {
  try {
    const decisions = await loadEntityDecisions();
    const records = await entityRecordsFor1543();
    const resolved = records.filter((r) => r.identity).length;
    const queue = (await Bun.file(`${repoRoot}${ENTITY_QUEUE_PATH}`).json()) as QueueFile;
    console.log(
      `entity decisions: ${Object.keys(decisions.overrides).length} entries, ` +
        `${resolved}/${records.length} records carry identity`,
    );
    for (const entry of queue.entries) {
      console.log(
        `  [${entry.status}] ${entry.slug} (${entry.name}) — ${entry.reason}, ` +
          `${entry.candidates.length} candidate(s)`,
      );
    }
    return 0;
  } catch (err) {
    console.error(`identity status FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function sourcesPin(year: number): Promise<number> {
  try {
    const chronicles = await loadGoldenChronicles(`${repoRoot}fixtures/golden/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const cache = new SnapshotCache(`${repoRoot}data/raw`);
    for (const ref of chronicle.sourceRefs) {
      const entry = await pinRevision(
        {
          sourceId: ref.sourceId,
          recordId: ref.recordId,
          title: ref.title,
          url: ref.url,
          version: ref.version,
          checksumSha256: ref.checksumSha256,
        },
        cache,
      );
      console.log(
        `pinned ${ref.sourceId}:${ref.recordId} "${ref.title}" rev ${ref.version} → sha256 ${entry.sha256.slice(0, 12)}…`,
      );
    }
    return 0;
  } catch (err) {
    console.error(`sources pin FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Run the prose lane on one year (P0b ⑧). The frozen dream dossier supplies the
 * page's editorial structure ONLY (register lines, allowed doors, state and
 * thread specs — never prose); the lane writes lede/throughline/register prose
 * from the pinned evidence packet under I7 gates. Outputs under data/prose/.
 */
async function proseYear(year: number): Promise<number> {
  try {
    const chronicles = await loadGoldenChronicles(`${repoRoot}fixtures/golden/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const dreamPath = `${repoRoot}fixtures/dream/year-${year}.json`;
    if (!(await Bun.file(dreamPath).exists())) {
      throw new Error(
        `no dream baseline at fixtures/dream/year-${year}.json — the editorial structure must come from an approved page`,
      );
    }
    const dream = YearDossierSchema.parse(await Bun.file(dreamPath).json());
    const { structure, editorial } = structureFromDossier(dream);

    const result = await generateYearProse(chronicle, structure, `${repoRoot}data/raw`, {
      config: providerConfigFromEnv(),
      // Applies to EVERY call: the argument call and each register line. The
      // join + hedge gates make the argument call the slow one to converge.
      attempts: 12,
    });
    const { evidence } = result;

    const pack = {
      year,
      ...result.pack,
      state: editorial.state,
      born: editorial.born,
      died: editorial.died,
      places: editorial.places,
    };
    const compiled = compileYearDossier(pack, chronicle);

    const outDir = `${repoRoot}data/prose`;
    await mkdir(outDir, { recursive: true });
    const runFile = join(outDir, `year-${year}.prose.json`);
    await Bun.write(runFile, `${JSON.stringify({ year, ...result, evidence }, null, 2)}\n`);
    await Bun.write(join(outDir, `year-${year}.pack.json`), `${JSON.stringify(pack, null, 2)}\n`);
    await Bun.write(
      join(outDir, `year-${year}.dossier.json`),
      `${JSON.stringify(compiled, null, 2)}\n`,
    );
    console.log(
      `prose year ${year}: gated green in ${result.attemptsUsed} attempt(s) — ` +
        `${result.usage.promptTokens} prompt + ${result.usage.completionTokens} completion tokens, ` +
        `model ${result.provenance.model}, evidence ${result.provenance.evidenceChecksumSha256.slice(0, 12)}…`,
    );
    console.log(
      `run: ${runFile}\ndossier compiled: year-${year}.dossier.json (eyeball against the dream)`,
    );
    return 0;
  } catch (err) {
    console.error(`prose year FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** Fusion audit (I8) over a lane run file. Exit 2 = tripwire: halt the lane. */
async function proseAudit(runPath: string, sample: number): Promise<number> {
  try {
    const config = providerConfigFromEnv();
    // I8: a different model grades the sample than wrote it. With one key, set
    // PROSE_AUDIT_MODEL to the grader; default is the lane model under a
    // different prompt (V1's approximation), recorded in the changelog.
    const grader = { ...config, model: process.env.PROSE_AUDIT_MODEL ?? config.model };
    const run = (await Bun.file(runPath).json()) as { format?: string; year?: number };
    const report =
      run.format === "palimpsest-blurb-run-v1"
        ? await auditBlurbRun(run as never, { config: grader, sample })
        : run.format === "palimpsest-place-sentence-run-v1"
          ? await auditPlaceLedeRun(run as never, { config: grader, sample })
          : run.format === "palimpsest-place-dossier-run-v1"
            ? await auditDossierRun(run as never, { config: grader, sample })
            : typeof run.year === "number"
              ? await auditLaneRun(run as never, { config: grader, sample })
              : (() => {
                  throw new Error(`audit: unknown run format in ${runPath}`);
                })();
    const reportPath = runPath.replace(/\.prose\.json$/, ".audit.json");
    if (reportPath === runPath) {
      throw new Error(
        `audit: ${runPath} is not a *.prose.json lane run — refusing to overwrite it`,
      );
    }
    await Bun.write(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
      `fusion audit (${runPath}): sampled ${report.sampled} — ` +
        `supported ${report.counts.supported}, fused ${report.counts.fused}, ` +
        `hedge_dropped ${report.counts.hedge_dropped}, unsupported ${report.counts.unsupported}`,
    );
    for (const verdict of report.verdicts) {
      if (verdict.grade !== "supported") {
        console.log(`  [${verdict.grade}] ${verdict.cellId}: ${verdict.sentence}`);
        console.log(`    ↳ ${verdict.reason}`);
      }
    }
    console.log(`report: ${reportPath}`);
    console.log(
      `fused per 100 sampled: ${report.fusedPer100} (tripwire at >4) — ${report.halt ? "HALT: change the prompt or the gate before shipping this lane" : "pass"}`,
    );
    return report.halt ? 2 : 0;
  } catch (err) {
    console.error(`prose audit FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Blurb batch (P2 ⑰, I13): one gated standing line per published record that
 * has a pinned Wikipedia title. The run measures cost per SHIPPED cell —
 * retries and skipped cells bill to the batch. Held from the release: the
 * fail-closed retirement check at publish is a later slice's machinery.
 */
async function proseBlurbs(): Promise<number> {
  try {
    const [records, decisions] = await Promise.all([entityRecordsFor1543(), loadEntityDecisions()]);
    const noSource: string[] = [];
    const specs: BlurbSpec[] = [];
    for (const record of records) {
      const override = decisions.overrides[record.id];
      // Owner prose is final; an adopted summary from the CURRENT prompt is
      // fresh cache (skip — a re-run fills only the gaps); an older prompt's
      // summary is regenerated under the new prompt, then re-adopted.
      if (override?.summary && !override.summaryLane) continue;
      if (override?.summaryLane?.endsWith(`@${BLURB_PROMPT_VERSION}`)) continue;
      const title = override?.wikipediaTitle;
      if (!record.identity || !title) {
        noSource.push(record.id);
        continue;
      }
      specs.push({
        door: record.id,
        name: record.name,
        kind: record.kind,
        when: record.when,
        wikipediaTitle: title,
      });
    }
    const run = await generateBlurbBatch(specs, `${repoRoot}data/raw`, {
      config: providerConfigFromEnv(),
      progress: (line) => console.log(line),
    });
    const outDir = `${repoRoot}data/prose`;
    await mkdir(outDir, { recursive: true });
    const stamp = run.generatedAt.replace(/[:.]/g, "-");
    const runFile = join(outDir, `blurbs-${stamp}.prose.json`);
    await Bun.write(runFile, `${JSON.stringify(run, null, 2)}\n`);
    const cost = blurbCostUsd(run);
    console.log(
      `prose blurbs: ${run.cells.length}/${specs.length} shipped in ${run.attemptsUsed} attempt(s), ` +
        `${run.skipped.length} gate-skipped, ${noSource.length} without a pinned source (${noSource.join(", ")})`,
    );
    for (const skip of run.skipped) console.log(`  skipped ${skip.door}: ${skip.reason}`);
    const glmPriced =
      `at GLM promo prices (I13, verified 2026-09-01): $${cost.totalUsd.toFixed(4)} total, ` +
      `$${cost.perShippedCellUsd?.toFixed(5) ?? "—"} per shipped cell ` +
      `(list: $${cost.listTotalUsd.toFixed(4)})`;
    console.log(
      `tokens: ${run.usage.promptTokens} prompt + ${run.usage.completionTokens} completion\n` +
        (run.model === "glm-5.3-flash"
          ? `cost ${glmPriced}`
          : `cost: ${run.model} is a $0 trial gateway — record its own billing, not the GLM-price figure ` +
            `(${glmPriced})`),
    );
    console.log(`run: ${runFile}\naudit it: prose audit ${runFile}`);
    return 0;
  } catch (err) {
    console.error(`prose blurbs FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Build the publishable release for one year (P0b ⑨): the golden chronicle +
 * the frozen dream editorial pack for the YEAR page (⑨'s decision, unchanged),
 * plus the ship-pass place briefings (2026-09-04, owner-delegated): the 49
 * seated places' ledes are gated model prose carrying their audited fusion
 * rate; Constantinople's briefing keeps its owner-frozen dream prose.
 */
async function publishBuild(year: number): Promise<number> {
  if (year !== 1543) {
    console.error(
      `publish build: the entity graph compiles from the 1543 dream pages (P1 ⑭) — ` +
        `only year 1543 publishes until another year's records exist`,
    );
    return 1;
  }
  try {
    const golden = `${repoRoot}fixtures/golden`;
    const chronicles = await loadGoldenChronicles(`${golden}/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const baseline = YearDossierSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/year-${year}.json`).json(),
    );
    const pack = loadYearProsePack(baseline, chronicle);
    const dossier = compileYearDossier(pack, chronicle);

    // The entities family (P1 ⑭): one record per door the pages name, compiled
    // from drafts + the committed decisions file. Its presence is what makes
    // the I3 completeness verify pass — the release refuses to ship otherwise.
    const records = await entityRecordsFor1543();

    // The place-briefing family (ship pass): committed briefings ship as
    // artifacts and seed the search index's place section.
    const sidebars = await loadCommittedSidebars();
    const briefingsPath = `${repoRoot}${BRIEFING_INPUTS_PATH}`;
    const briefings = (await Bun.file(briefingsPath).json()) as BriefingInputs;
    const issues = briefingProblems(briefings, eraPartitions());
    if (issues.length > 0)
      throw new Error(`committed briefing inputs are dishonest: ${issues.join("; ")}`);

    // Entity point layers (P3 ㉓): derived from the same committed briefing
    // inputs the sidebars' evidence comes from.
    const pointLayers = buildPointLayers(briefings);

    // Curated walks (P4 ㉗): the committed fixture; buildRelease compiles it
    // against its own inputs, so an unpublished door is unrepresentable.
    const walks = await loadWalkFixture();

    // Who walked this ground (P4 ㉘): compiled inside the release from the same
    // committed joins the sidebars and point layers derive from.

    // The shipped model prose (the place ledes) carries its audited fusion
    // rate — fail-closed: no audit beside the run, no release (I8).
    const { fusedPer100 } = await loadLatestPassingPlaceLedeRun();
    const decisions = await loadEntityDecisions();
    // Three prose lanes can ship (place ledes, adopted record blurbs, narrative
    // dossiers): the scoreboard reports the WORST audited rate, never the
    // friendlier one. The dossier's rate rides the committed artifact it was
    // adopted into, so publish re-reads the shipped bytes, not the run dir.
    const blurbRate = decisions.laneAudits?.blurbs?.fusedPer100 ?? null;
    const dossierRates = sidebars
      .map((sidebar) => sidebar.dossier?.fusedPer100)
      .filter((rate): rate is number => rate !== undefined);
    const dossierRate = dossierRates.length > 0 ? Math.max(...dossierRates) : null;
    const worstFusionRate = Math.max(fusedPer100, blurbRate ?? 0, dossierRate ?? 0);

    const built = await buildRelease({
      dossier,
      records,
      sidebars,
      pointLayers,
      walks,
      ground: briefings,
      places: sidebars.map(placeSearchEntry),
      sourceRevisions: [
        ...chronicle.sourceRefs,
        {
          sourceId: "entity-decisions",
          recordId: "entity-decisions",
          title: "Committed entity editorial + identity decisions",
          url: `file://${repoRoot}${ENTITY_DECISIONS_PATH}`,
          version: decisions.frozenAt,
          checksumSha256: digestOf(
            new Uint8Array(await Bun.file(`${repoRoot}${ENTITY_DECISIONS_PATH}`).arrayBuffer()),
          ),
        },
        {
          sourceId: "walks",
          recordId: "walks-fixture",
          title: "Committed curated walks",
          url: `file://${repoRoot}${WALK_FIXTURE_PATH}`,
          version: walks.frozenAt,
          checksumSha256: digestOf(
            new Uint8Array(await Bun.file(`${repoRoot}${WALK_FIXTURE_PATH}`).arrayBuffer()),
          ),
        },
      ],
      createdAt: new Date().toISOString(),
      fusionRatePer100: worstFusionRate,
    });
    const root = `${repoRoot}data/builds`;
    // Fail-closed order: the build must prove itself BEFORE the pointer arms.
    await writeReleaseFiles(root, built);
    const report = await verifyBuild(root, built.manifest.buildId);
    await writeLatestPointer(root, built);

    const sb = report.manifest.scoreboard;
    console.log(`published build ${report.manifest.buildId} (verified fail-closed):`);
    for (const file of built.files) console.log(`  ${file.key} (${file.bytes.length} bytes)`);
    console.log(`  latest.json → ${report.manifest.buildId}`);
    console.log(
      `scoreboard: yearPages ${sb.yearPages}, proseWords ${sb.proseWords}, ` +
        `fusionRatePer100 ${sb.fusionRatePer100} (the worst audited rate over the shipping prose lanes: ` +
        `place ledes ${fusedPer100}${blurbRate === null ? "" : `, record blurbs ${blurbRate}`}` +
        `${dossierRate === null ? "" : `, dossiers ${dossierRate}`})`,
    );
    console.log(
      `sources: ${report.manifest.sourceRevisions.map((r) => `${r.sourceId}:${r.recordId}@${r.version}`).join(", ")}`,
    );
    console.log(`next: bun pipeline/src/cli.ts publish sync`);
    return 0;
  } catch (err) {
    console.error(`publish build FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function publishVerify(root: string): Promise<number> {
  try {
    const report = await verifyReleaseTree(root);
    console.log(
      `verify ${root}: green — ${report.manifest.buildId}, ` +
        `${report.manifest.artifacts.length} artifact(s) — checksums verified; scoreboard counts re-measured, fusion rate as reported by the lane audit`,
    );
    return 0;
  } catch (err) {
    console.error(`publish verify FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Locate a node executable for spawning node CLIs (wrangler). Snap-packaged bun
 * scrubs PATH, so version-manager installs (fnm/nvm) are invisible to children;
 * probe the usual locations under the real home before giving up.
 */
async function resolveNode(): Promise<string> {
  const onPath = Bun.which("node");
  if (onPath) return onPath;
  const home = process.env.SNAP_REAL_HOME ?? process.env.HOME;
  // Snap confinement denies directory listing, so probe exact paths: version
  // managers' default aliases first, then common locations.
  const candidates = [
    `${home}/.local/share/fnm/aliases/default/bin/node`,
    `${home}/.nvm/current/bin/node`,
    `${home}/.volta/bin/node`,
    `${home}/.local/bin/node`,
    "/usr/local/bin/node",
    "/usr/bin/node",
  ];
  for (const candidate of candidates) {
    if (await Bun.file(candidate).exists()) return candidate;
  }
  throw new Error(
    "node not found on PATH or at a known default-alias location — needed for wrangler",
  );
}

/** One ordered R2 object put. */
interface R2Put {
  key: string;
  abs: string;
  type: string;
}

/**
 * Shared R2 put runner (publish + tiles sync): every object in the caller's
 * order — pointers/manifests LAST, so readers never see a half sync. Snap-
 * confined bun may be unable to spawn wrangler at all (EACCES on posix_spawn,
 * node invisible on a scrubbed PATH): fail loudly and print the exact puts
 * for an unconfined shell, in order.
 */
async function r2PutOrdered(
  label: string,
  putOrder: () => Promise<R2Put[]>,
  dryRun: boolean,
  doneNote: string,
): Promise<number> {
  let puts: R2Put[] = [];
  try {
    puts = await putOrder();
    const node = await resolveNode();
    for (const put of puts) {
      if (dryRun) {
        console.log(`dry-run: would put palimpsest-data/${put.key} ← ${put.abs}`);
        continue;
      }
      const proc = Bun.spawnSync({
        cmd: [
          node,
          join(repoRoot, "node_modules", "wrangler", "bin", "wrangler.js"),
          "r2",
          "object",
          "put",
          `palimpsest-data/${put.key}`,
          "--file",
          put.abs,
          "--content-type",
          put.type,
          "--remote",
          "-y",
        ],
        // Snap-packaged bun remaps HOME into its sandbox; wrangler's credentials
        // live in the real one. No-op outside snap installs.
        env: { ...process.env, HOME: process.env.SNAP_REAL_HOME ?? process.env.HOME },
        stdout: "inherit",
        stderr: "inherit",
      });
      if (proc.exitCode !== 0)
        throw new Error(`wrangler put failed for ${put.key} (exit ${proc.exitCode})`);
      console.log(`put palimpsest-data/${put.key}`);
    }
    console.log(
      `${label} synced: ${puts.length} object(s)${dryRun ? " (dry-run, nothing written)" : doneNote}`,
    );
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (puts.length > 0 && /EACCES|posix_spawn|not found/i.test(message)) {
      console.error(`${label} sync BLOCKED by environment confinement: ${message}`);
      console.error("run these from an unconfined shell, in order:");
      for (const put of puts) {
        console.error(
          `  npx wrangler r2 object put palimpsest-data/${put.key} --file "${put.abs}" --content-type ${put.type} --remote -y`,
        );
      }
      return 1;
    }
    console.error(`${label} sync FAILED: ${message}`);
    return 1;
  }
}

/** R2 sync (builds/<id>/… immutable, then latest.json LAST). */
function publishSync(root: string, dryRun: boolean): Promise<number> {
  return r2PutOrdered(
    "publish",
    async () => {
      await verifyReleaseTree(root);
      const pointer = (await Bun.file(join(root, "latest.json")).json()) as { buildId: string };
      const buildDir = join(root, "builds", pointer.buildId);
      const keys: string[] = [];
      for await (const rel of new Bun.Glob("**/*.json").scan({ cwd: buildDir, onlyFiles: true })) {
        keys.push(`builds/${pointer.buildId}/${rel}`);
      }
      keys.push("latest.json"); // the pointer goes last: readers never see a half build
      return keys.map((key) => ({ key, abs: join(root, key), type: "application/json" }));
    },
    dryRun,
    " — latest.json last, atomic for readers",
  );
}

/**
 * Build the tiles family (P1 ⑩): Cliopatria → per-era PMTiles + land base,
 * content-addressed under data/tiles/, fail-closed verified before anything
 * syncs. The manifest is the pointer — written last, only after every tileset
 * verified.
 */
async function tilesBuild(): Promise<number> {
  try {
    const cache = new SnapshotCache(`${repoRoot}data/raw`);
    const ohmLockPath = `${repoRoot}${OHM_LOCK_PATH}`;
    if (!(await Bun.file(ohmLockPath).exists())) {
      throw new Error(
        "fixtures/ohm/extracts.json missing — run `ohm acquire` first (the detail layer needs its pins)",
      );
    }
    const ohmLock = (await Bun.file(ohmLockPath).json()) as OhmExtractLock;
    // The lock is the trust anchor, so validate it before consuming it: query
    // recompilation, window, and exact coverage of the shipped sidebars (the
    // same gate fixtures check runs — a build must not trust a hand-edited lock).
    const sidebars = await loadCommittedSidebars();
    const ohmIssues = ohmProblems(
      ohmLock,
      sidebars.map((sidebar) => ({
        slug: sidebar.place.door,
        label: sidebar.place.name,
        moment: sidebar.moment.year,
      })),
    );
    if (ohmIssues.length > 0) throw new Error(`OHM lock is dishonest: ${ohmIssues.join("; ")}`);
    const manifest = await buildTiles({
      cache,
      outRoot: `${repoRoot}data`,
      ohm: { lock: ohmLock },
    });
    await verifyTilesTree(`${repoRoot}data`);
    console.log(`tiles built (verified fail-closed):`);
    for (const era of manifest.eras) {
      console.log(
        `  ${era.id} ${era.startYear}–${era.endYear}: ${era.file} ` +
          `${(era.bytes / 1024 / 1024).toFixed(1)}MB, ${era.featureCount} polities`,
      );
    }
    console.log(
      `  ${manifest.base.id}: ${manifest.base.file} ${(manifest.base.bytes / 1024 / 1024).toFixed(1)}MB`,
    );
    if (manifest.detail) {
      const s = manifest.detail.skipped;
      console.log(
        `  detail z${manifest.detail.minZoom}-${manifest.detail.maxZoom}: ${manifest.detail.file} ` +
          `${(manifest.detail.bytes / 1024 / 1024).toFixed(1)}MB, ${manifest.detail.featureCount} ` +
          `city features (OpenHistoricalMap, moment-windowed; ` +
          `${manifest.detail.boundariesDropped} admin boundaries excluded)`,
      );
      console.log(
        `    parser skips: ${s.unnamedOtherNodes} unnamed nodes, ${s.innerRings} holes, ` +
          `${s.containers} containers, ${s.noGeometry} geometry-less, ` +
          `${s.memberNoGeometry} member geometries, ${s.unclosedRings} unclosed rings, ` +
          `${s.unparsableDate} dates`,
      );
    }
    for (const s of manifest.sources) {
      console.log(
        `  source ${s.sourceId}:${s.recordId}@${s.version} → ${s.checksumSha256.slice(0, 12)}…`,
      );
    }
    console.log(`next: bun pipeline/src/cli.ts tiles sync`);
    return 0;
  } catch (err) {
    console.error(`tiles build FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** R2 sync for tiles: content-addressed .pmtiles first, the manifest LAST. */
function tilesSync(dryRun: boolean): Promise<number> {
  return r2PutOrdered(
    "tiles",
    async () => {
      await verifyTilesTree(`${repoRoot}data`);
      const manifest = (await Bun.file(`${repoRoot}data/tiles/manifest.json`).json()) as {
        eras: { file: string }[];
        base: { file: string };
        detail?: { file: string };
      };
      const files = [...manifest.eras.map((e) => e.file), manifest.base.file];
      if (manifest.detail) files.push(manifest.detail.file);
      const puts = files.map((file) => ({
        key: file,
        abs: join(repoRoot, "data", file),
        type: "application/vnd.pmtiles",
      }));
      puts.push({
        key: "tiles/manifest.json",
        abs: `${repoRoot}data/tiles/manifest.json`,
        type: "application/json",
      });
      return puts;
    },
    dryRun,
    " — manifest last, atomic for readers",
  );
}

/**
 * Corpus admission (P2 ⑯): the paths the corpus shares. The weird list and
 * the admitted corpus are committed build inputs (git diff is the review
 * surface); the candidate snapshot is data/ scratch the acquirer pins.
 */
const WEIRD_LIST_PATH = "fixtures/corpus/weird-list.json";
const CANDIDATES_PATH = "data/corpus/candidates.json";
const CORPUS_PATH = "fixtures/corpus/entity-corpus.json";
const CORPUS_TARGET = 3000;
const BRIEFING_INPUTS_PATH = "fixtures/places/briefing-inputs.json";
const OHM_LOCK_PATH = "fixtures/ohm/extracts.json";

/**
 * OHM bounded extracts (P3 ㉕a): one ±25-year Overpass extract per shipped
 * briefing, pinned by sha256 + OHM database timestamp. Raw responses stay in
 * data/raw (content-addressed, gitignored); the committed lock is the review
 * surface. Drift refuses — `--refresh` re-pins after review (I6).
 */
async function ohmAcquire(refresh: boolean): Promise<number> {
  try {
    const sidebars = await loadCommittedSidebars();
    const briefings = await loadBriefings();
    const seatBySlug = new Map(briefings.places.map((place) => [place.slug, place]));
    const places = sidebars.map((sidebar) => {
      const seat = seatBySlug.get(sidebar.place.door);
      if (!seat || seat.lon === undefined || seat.lat === undefined) {
        throw new Error(`ohm: no seated coordinates for ${sidebar.place.door}`);
      }
      return {
        slug: sidebar.place.door,
        label: sidebar.place.name,
        moment: sidebar.moment.year,
        lon: seat.lon,
        lat: seat.lat,
      };
    });
    const lockPath = `${repoRoot}${OHM_LOCK_PATH}`;
    const lockExists = await Bun.file(lockPath).exists();
    const prior = lockExists ? ((await Bun.file(lockPath).json()) as OhmExtractLock) : null;
    const lock = await acquireOhmExtracts({
      cache: new SnapshotCache(`${repoRoot}data/raw`),
      places,
      prior,
      refresh,
    });
    const serialized = `${JSON.stringify(lock, null, 2)}\n`;
    const existing = lockExists ? await Bun.file(lockPath).text() : null;
    if (serialized === existing) {
      console.log(`OHM extracts: ${lock.extracts.length} pinned, lock unchanged`);
    } else {
      await mkdir(`${repoRoot}fixtures/ohm`, { recursive: true });
      await Bun.write(`${lockPath}.tmp`, serialized);
      renameSync(`${lockPath}.tmp`, lockPath);
    }
    let elements = 0;
    let bytes = 0;
    for (const extract of lock.extracts) {
      elements += extract.counts.total;
      bytes += extract.bytes;
      console.log(
        `  ${extract.slug} ${extract.moment}: ${extract.counts.total} elements ` +
          `(${extract.counts.nodes}n/${extract.counts.ways}w/${extract.counts.relations}r), ` +
          `${(extract.bytes / 1024).toFixed(0)}KB, OHM db ${extract.osmTimestamp}`,
      );
    }
    console.log(
      `OHM extracts: ${lock.extracts.length} pinned — ${elements} elements, ` +
        `${(bytes / 1024 / 1024).toFixed(1)}MB raw in data/raw; review the git diff of ${OHM_LOCK_PATH}`,
    );
    return 0;
  } catch (err) {
    console.error(`ohm acquire FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

// Place-briefing evidence (P2 ⑱): seat 50 places + acquire dated joins
// into the committed inputs file.
async function placesAcquire(): Promise<number> {
  try {
    const corpus = (await Bun.file(`${repoRoot}${CORPUS_PATH}`).json()) as AdmittedCorpus;
    const corpusIssues = corpusProblems(corpus);
    if (corpusIssues.length > 0)
      throw new Error(`committed corpus is dishonest: ${corpusIssues.join("; ")}`);
    const decisions = await loadEntityDecisions();
    const constantinople = decisions.overrides.constantinople;
    if (!constantinople?.qid)
      throw new Error("the constantinople door has no committed QID — identity decide it first");
    const inputs = await acquireBriefingInputs({
      outputPath: `${repoRoot}${BRIEFING_INPUTS_PATH}`,
      // The corpus's committed rows say `name`; the acquirer's say `label`.
      candidates: corpus.entities.map(({ qid, name, kind, sitelinks, enwikiTitle }) => ({
        qid,
        label: name,
        kind,
        sitelinks,
        enwikiTitle,
      })),
      forced: [
        {
          slug: "constantinople",
          qid: constantinople.qid,
          why: "the reader-visible dream door — its compiled replacement must exist",
          era: "medieval",
        },
      ],
      userAgent:
        "palimpsest-pipeline/0.2 (build-time place-briefing evidence; static history atlas)",
      log: console.log,
    });
    const report = gapReport(inputs, eraPartitions());
    const floor = (rows: string[]) =>
      rows.length
        ? `${rows.length} (${rows.slice(0, 6).join(", ")}${rows.length > 6 ? "…" : ""})`
        : "none";
    const mix = report.eraMix.map((m) => `${m.era} ${m.achieved}/${m.target}`).join(", ");
    console.log(
      `places acquire: ${report.places} seats — coords ${report.withCoords}, briefable ${report.briefable}\n` +
        `  era mix achieved/planned: ${mix}\n` +
        `  below floor — people: ${floor(report.belowFloor.people)}; conflicts: ${floor(report.belowFloor.conflicts)}; ${floor(report.belowFloor.delta)} short on delta`,
    );
    return 0;
  } catch (err) {
    console.error(`places acquire FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** The committed briefing inputs, gated for honesty at every load site. */
async function loadBriefings(): Promise<BriefingInputs> {
  const briefings = (await Bun.file(`${repoRoot}${BRIEFING_INPUTS_PATH}`).json()) as BriefingInputs;
  const issues = briefingProblems(briefings, eraPartitions());
  if (issues.length > 0)
    throw new Error(`committed briefing inputs are dishonest: ${issues.join("; ")}`);
  return briefings;
}

// ⑲ + ship pass: /place sidebars are committed artifacts; git diff is the
// review surface, fixtures check recompiles their strips differentially.
// Newest-first walk over the run dir; a run ships only when its audit PASSED
// the I8 tripwire AND its format and prompt version match the current lane —
// a halted or stale run is recorded in the refusal, never consumed (I8).
export async function loadLatestPassingPlaceLedeRun(proseDir: string = `${repoRoot}data/prose`) {
  let names: string[] = [];
  try {
    names = await readdir(proseDir);
  } catch {
    names = [];
  }
  const runs = names
    .filter((n) => n.startsWith("place-ledes-") && n.endsWith(".prose.json"))
    .sort();
  const halted: string[] = [];
  const stale: string[] = [];
  for (const name of [...runs].reverse()) {
    const runPath = `${proseDir}/${name}`;
    const auditPath = runPath.replace(/\.prose\.json$/, ".audit.json");
    if (!(await Bun.file(auditPath).exists())) continue; // unaudited: not shippable
    const audit = (await Bun.file(auditPath).json()) as {
      sampled: number;
      counts: { fused: number };
      verdicts: Array<{ cellId: string; grade: string }>;
    };
    const { fusedPer100, halt } = tripwire(audit.counts.fused, audit.sampled);
    if (halt) {
      halted.push(`${name} (${fusedPer100}/100)`);
      continue; // a halted run is recorded, never shipped — walk back
    }
    const raw = (await Bun.file(runPath).json()) as {
      format?: string;
      promptVersion?: string;
    };
    if (
      raw.format !== "palimpsest-place-sentence-run-v1" ||
      raw.promptVersion !== PLACE_SENTENCE_PROMPT_VERSION
    ) {
      stale.push(
        `${name} (${raw.format ?? "unparseable"}${raw.promptVersion ? ` / ${raw.promptVersion}` : ""})`,
      );
      continue; // a superseded lane's runs are never consumed fail-closed
    }
    const run = (await Bun.file(runPath).json()) as {
      cells: SentenceCell[];
      skipped: Array<{ slug: string; reason: string }>;
    };
    return { run, fusedPer100, halted, report: audit };
  }
  throw new Error(
    `no place-lede run with a passing audit in ${proseDir}` +
      `${halted.length ? ` — halted: ${halted.join(", ")}` : ""}` +
      `${stale.length ? ` — stale format: ${stale.join(", ")}` : ""}` +
      ` — run \`prose place\` + \`prose audit\` first (I8)`,
  );
}

/**
 * Newest-first walk over dossier runs; a run is consumable only when its
 * audit PASSED the I8 tripwire and its format and prompt version match the
 * current lane. Every cell's evidence binding is re-verified here (I6) before
 * compile consumes it; the returned report lets compile refuse any chapter
 * the full-sample audit did not support.
 */
export async function loadLatestPassingDossierRun(proseDir: string = `${repoRoot}data/prose`) {
  let names: string[] = [];
  try {
    names = await readdir(proseDir);
  } catch {
    names = [];
  }
  const runs = names.filter((n) => n.startsWith("dossiers-") && n.endsWith(".prose.json")).sort();
  const halted: string[] = [];
  const stale: string[] = [];
  const unaudited: string[] = [];
  for (const name of [...runs].reverse()) {
    const runPath = `${proseDir}/${name}`;
    const auditPath = runPath.replace(/\.prose\.json$/, ".audit.json");
    if (!(await Bun.file(auditPath).exists())) {
      unaudited.push(name);
      continue; // unaudited is not shippable
    }
    const audit = (await Bun.file(auditPath).json()) as {
      sampled: number;
      counts: { fused: number };
      verdicts: Array<{ cellId: string; grade: string }>;
    };
    const { fusedPer100, halt } = tripwire(audit.counts.fused, audit.sampled);
    if (halt) {
      halted.push(`${name} (${fusedPer100}/100)`);
      continue; // a halted run is recorded, never shipped — walk back
    }
    const raw = (await Bun.file(runPath).json()) as { format?: string; promptVersion?: string };
    if (
      raw.format !== "palimpsest-place-dossier-run-v1" ||
      raw.promptVersion !== DOSSIER_PROMPT_VERSION
    ) {
      stale.push(
        `${name} (${raw.format ?? "unparseable"}${raw.promptVersion ? ` / ${raw.promptVersion}` : ""})`,
      );
      continue; // a superseded lane's runs are never consumed fail-closed
    }
    const run = (await Bun.file(runPath).json()) as DossierRun;
    for (const cell of run.cells) {
      if (bindEvidence(cell.evidence) !== cell.evidenceChecksum) {
        throw new Error(
          `dossier ${cell.slug}:${cell.chapterId} evidence checksum drift — retire this run (I6)`,
        );
      }
    }
    return { run, fusedPer100, halted, stale, unaudited, report: audit };
  }
  throw new Error(
    `no dossier run with a passing audit in ${proseDir}` +
      `${halted.length ? ` — halted: ${halted.join(", ")}` : ""}` +
      `${stale.length ? ` — stale format: ${stale.join(", ")}` : ""}` +
      `${unaudited.length ? ` — unaudited: ${unaudited.join(", ")}` : ""}`,
  );
}

/**
 * Newest-first walk over blurb runs; a run is consumable only when its audit
 * PASSED the I8 tripwire and its format and prompt version match the current
 * lane. A halted or stale run is recorded in the refusal, never adopted (I8).
 */
export async function loadLatestPassingBlurbRun(proseDir: string = `${repoRoot}data/prose`) {
  let names: string[] = [];
  try {
    names = await readdir(proseDir);
  } catch {
    names = [];
  }
  const runs = names.filter((n) => n.startsWith("blurbs-") && n.endsWith(".prose.json")).sort();
  const halted: string[] = [];
  const stale: string[] = [];
  const unaudited: string[] = [];
  for (const name of [...runs].reverse()) {
    const runPath = `${proseDir}/${name}`;
    const auditPath = runPath.replace(/\.prose\.json$/, ".audit.json");
    if (!(await Bun.file(auditPath).exists())) {
      unaudited.push(name); // never shippable; named so a forgotten audit is loud
      continue;
    }
    const audit = (await Bun.file(auditPath).json()) as {
      sampled: number;
      counts: { fused: number };
      verdicts: Array<{ cellId: string; grade: string }>;
    };
    const { fusedPer100, halt } = tripwire(audit.counts.fused, audit.sampled);
    if (halt) {
      halted.push(`${name} (${fusedPer100}/100)`);
      continue; // a halted run is recorded, never adopted — walk back
    }
    const raw = (await Bun.file(runPath).json()) as {
      format?: string;
      promptVersion?: string;
      cells?: Array<{
        door: string;
        text: string;
        revision: string;
        evidenceChecksum: string;
        evidence: string;
      }>;
      skipped?: Array<{ door: string; reason: string }>;
    };
    if (
      raw.format !== "palimpsest-blurb-run-v1" ||
      raw.promptVersion !== BLURB_PROMPT_VERSION ||
      !Array.isArray(raw.cells)
    ) {
      stale.push(
        `${name} (${raw.format ?? "unparseable"}${raw.promptVersion ? ` / ${raw.promptVersion}` : ""})`,
      );
      continue; // a superseded lane's runs are never consumed fail-closed
    }
    return {
      run: raw as {
        cells: NonNullable<typeof raw.cells>;
        skipped: NonNullable<typeof raw.skipped>;
      },
      fusedPer100,
      halted,
      unaudited,
      report: audit,
      runFile: name,
    };
  }
  throw new Error(
    `no blurb run with a passing audit in ${proseDir}` +
      `${halted.length ? ` — halted: ${halted.join(", ")}` : ""}` +
      `${stale.length ? ` — stale format: ${stale.join(", ")}` : ""}` +
      `${unaudited.length ? ` — unaudited: ${unaudited.join(", ")}` : ""}` +
      ` — run \`prose blurbs\` + \`prose audit\` first (I8)`,
  );
}

/**
 * Adopt the latest passing blurb run into the committed decisions file (SP3):
 * the git diff is the owner's review surface (⑭ precedent). Evidence bindings
 * are re-verified before anything is written (I6), audit-flagged cells never
 * adopt, and owner prose is never touched.
 */
async function proseAdopt(): Promise<number> {
  try {
    const decisions = await loadEntityDecisions();
    const { run, report, fusedPer100, runFile, unaudited } = await loadLatestPassingBlurbRun();
    for (const cell of run.cells) {
      if (bindEvidence(cell.evidence) !== cell.evidenceChecksum) {
        throw new Error(`blurb ${cell.door}: evidence checksum drift — retire this run (I6)`);
      }
    }
    if (unaudited.length > 0) {
      console.warn(
        `prose adopt: newer unaudited run(s) ignored: ${unaudited.join(", ")} — audit them to supersede`,
      );
    }
    const gradeByDoor = new Map(report.verdicts.map((v) => [v.cellId, v.grade]));
    const flaggedDoors = flaggedDoorIds(report);
    const { file, adopted, keptOwner, flagged } = adoptBlurbSummaries(
      decisions,
      run.cells.map((cell) => ({
        door: cell.door,
        text: cell.text,
        // One non-supported sentence refuses the whole cell (not last-wins).
        grade: flaggedDoors.has(cell.door) ? "flagged" : (gradeByDoor.get(cell.door) ?? "ungraded"),
      })),
      { runFile, promptVersion: BLURB_PROMPT_VERSION, sampled: report.sampled, fusedPer100 },
      new Date().toISOString(),
    );
    await Bun.write(`${repoRoot}${ENTITY_DECISIONS_PATH}`, `${JSON.stringify(file, null, 2)}\n`);
    console.log(
      `prose adopt: ${adopted.length} lane summaries adopted from ${runFile} — ` +
        `${keptOwner.length} owner lines kept, ${flagged.length} flagged cells refused; ` +
        `run audit ${fusedPer100} fused/100 → ${ENTITY_DECISIONS_PATH}`,
    );
    return 0;
  } catch (err) {
    console.error(`prose adopt FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function placesCompile(): Promise<number> {
  try {
    const briefings = await loadBriefings();
    const records = await entityRecordsFor1543();
    const doorByQid = doorsOf(records);
    const doorOf = (qid: string) => doorByQid.get(qid);
    const { run, report } = await loadLatestPassingPlaceLedeRun();
    // I6 symmetry with the audit: the run is re-verified at consumption,
    // before the output dir is touched — drifted evidence retires the WHOLE
    // compile, never a partial ship.
    for (const cell of run.cells) {
      if (bindEvidence(cell.evidence) !== cell.evidenceChecksum) {
        throw new Error(
          `cell ${cell.slug}:${cell.rowKind}${cell.rowIndex} evidence checksum drift — retire this run`,
        );
      }
    }
    // B2 exclusion: a cell the audit flagged (fused, hedge-dropped,
    // unsupported) never compiles — the artifact carries only audited-clean
    // sentences. The audit's verdicts are the ground truth on each cell.
    const flagged = new Set(
      report.verdicts.filter((v) => v.grade !== "supported").map((v) => v.cellId),
    );
    const cellsBySlug = new Map<string, SentenceCell[]>();
    for (const cell of run.cells) {
      if (flagged.has(`${cell.slug}:${cell.rowKind}${cell.rowIndex}`)) continue;
      const list = cellsBySlug.get(cell.slug) ?? [];
      list.push(cell);
      cellsBySlug.set(cell.slug, list);
    }
    const skipBySlug = new Map(run.skipped.map((s2) => [s2.slug, s2.reason]));
    // SP3: a person's standing line (owner-curated or lane-adopted) outranks
    // the assembled presence join in the constellation. Source it from the
    // DECISIONS only — a record's compiled summary may be a cross-page join
    // note ("died here per the pinned joins" authored for another briefing).
    const standingByDoor = new Map<string, string>();
    for (const [door, decision] of Object.entries((await loadEntityDecisions()).overrides)) {
      if (decision.summary) standingByDoor.set(door, decision.summary);
    }
    // SP4: the narrative dossier compiles beside the sidebar for any seat with
    // an audit-passing run. A chapter the full-sample audit did not support is
    // refused here (never rendered); a seat whose run is absent keeps the
    // dossier already committed beside it (compiled bytes are the shipped
    // bytes — a rerun without the run must not drop them).
    const dossierBySlug = new Map<string, PlaceMomentSidebar["dossier"]>();
    try {
      const {
        run: dossierRun,
        report: dossierReport,
        fusedPer100,
      } = await loadLatestPassingDossierRun();
      const dossierFlagged = flaggedDoorIds(dossierReport);
      const chaptersBySlug = new Map<
        string,
        Parameters<typeof compilePlaceDossier>[0]["chapters"]
      >();
      for (const cell of dossierRun.cells) {
        if (dossierFlagged.has(`${cell.slug}:${cell.chapterId}`)) continue;
        const chapters = chaptersBySlug.get(cell.slug) ?? [];
        chapters.push({
          id: cell.chapterId,
          overview: cell.overview,
          shortAnswer: cell.shortAnswer,
          paragraphs: cell.paragraphs,
          revision: cell.revision,
          evidenceChecksum: cell.evidenceChecksum,
        });
        chaptersBySlug.set(cell.slug, chapters);
      }
      const linkables: LinkableName[] = records.map((record) => ({
        name: record.name,
        door: record.id,
      }));
      for (const [slug, chapters] of chaptersBySlug) {
        try {
          dossierBySlug.set(
            slug,
            compilePlaceDossier({
              chapters,
              linkables,
              provenance: {
                generatedAt: dossierRun.generatedAt,
                promptVersion: dossierRun.promptVersion,
                model: dossierRun.model,
                fusedPer100,
              },
            }),
          );
        } catch (err) {
          console.log(
            `dossier ${slug}: refused at compile — ${err instanceof Error ? err.message : err}`,
          );
        }
      }
      console.log(
        `places compile: dossier adoption — ${dossierBySlug.size} dossier(s) from ` +
          `${dossierRun.cells.length} audited chapters, fused ${fusedPer100}/100 ` +
          `(${dossierReport.sampled} sentences graded)`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // Evidence drift retires the run and fails the compile (I6, same as the
      // lede lane); a missing or unaudited run is benign here — the committed
      // bytes stay as they are.
      if (/checksum drift|retire this run/.test(message)) throw err;
      console.log(`places compile: no dossier adopted (${message})`);
    }
    await mkdir(`${repoRoot}fixtures/places/sidebars`, { recursive: true });
    // Read the committed sidebars BEFORE the wipe: a seat that already carries
    // a dossier keeps it when no passing run is present (the compiled bytes
    // are the shipped bytes). The dir is this command's deterministic output,
    // so stale sidebars from earlier runs are removed.
    const existingBySlug = new Map<string, PlaceMomentSidebar>();
    for (const name of await readdir(`${repoRoot}fixtures/places/sidebars`)) {
      if (!name.endsWith(".json")) continue;
      const parsed = PlaceMomentSidebarSchema.parse(
        await Bun.file(`${repoRoot}fixtures/places/sidebars/${name}`).json(),
      );
      existingBySlug.set(parsed.place.door, parsed);
    }
    for (const stale of await readdir(`${repoRoot}fixtures/places/sidebars`)) {
      if (stale.endsWith(".json")) rmSync(`${repoRoot}fixtures/places/sidebars/${stale}`);
    }
    let written = 0;
    const skipped: string[] = [];
    for (const seat of briefings.places) {
      if (seat.slug === "constantinople") continue; // the ⑲ artifact stands
      const cells = cellsBySlug.get(seat.slug);
      if (!cells) {
        skipped.push(`${seat.slug} (${skipBySlug.get(seat.slug) ?? "no cells in the run"})`);
        continue;
      }
      let sidebar: ReturnType<typeof assembleCompiledSidebar>;
      try {
        // Deterministic assembly (lead → people → conflicts + the §5.4 cross
        // sections); the compiler's own I2 floor and I3 subject gates still run
        // inside — fail-closed.
        sidebar = assembleCompiledSidebar({
          seat,
          allSeats: briefings.places,
          lede: assembleLede(cells),
          doorOf,
          standingByDoor,
          dossier: dossierBySlug.get(seat.slug) ?? existingBySlug.get(seat.slug)?.dossier,
        });
      } catch (err) {
        skipped.push(
          `${seat.slug} (assembly: ${err instanceof Error ? err.message : String(err)})`,
        );
        continue;
      }
      const path = `${repoRoot}fixtures/places/sidebars/${seat.slug}-${seat.moment}.json`;
      await Bun.write(`${path}.tmp`, `${JSON.stringify(sidebar, null, 2)}\n`);
      renameSync(`${path}.tmp`, path);
      written += 1;
    }
    // The ⑲ artifact's dream sections and editorial strip stand byte-for-byte;
    // its §5.4 cross sections are pure evidence like every other briefing's,
    // so compile refreshes them in place (P4 ㉖). No-op when nothing moved.
    const dreamSeat = briefings.places.find((p) => p.slug === "constantinople");
    if (dreamSeat) {
      const dreamPath = `${repoRoot}fixtures/places/sidebar-constantinople-1453.json`;
      const dream = PlaceMomentSidebarSchema.parse(await Bun.file(dreamPath).json());
      const cross = compileNearbyElsewhere({ seat: dreamSeat, allSeats: briefings.places, doorOf });
      const dossier = dossierBySlug.get("constantinople");
      const updated = {
        ...dream,
        nearby: cross.nearby,
        elsewhere: cross.elsewhere,
        ...(dossier ? { dossier } : {}),
      };
      const bytes = `${JSON.stringify(updated, null, 2)}\n`;
      if (bytes !== `${JSON.stringify(dream, null, 2)}\n`) {
        await Bun.write(`${dreamPath}.tmp`, bytes);
        renameSync(`${dreamPath}.tmp`, dreamPath);
        written += 1;
      }
    }
    console.log(
      `places compile: ${written} sidebars written, ${skipped.length} without a gated lede` +
        `${skipped.length ? ` (${skipped.join("; ")})` : ""} — review the diff`,
    );
    return 0;
  } catch (err) {
    console.error(`places compile FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** Gated I2 ledes for the seated briefings (ship pass): one closed packet per
 * place — its fresh-pinned Wikipedia lead plus the doored people and pinned
 * conflict windows. Constantinople is skipped: its dream prose stands. */
async function prosePlace(): Promise<number> {
  try {
    const briefings = await loadBriefings();
    const records = await entityRecordsFor1543();
    const doorByQid = doorsOf(records);
    const specs: PlaceLedeSpec[] = [];
    const skipped: string[] = [];
    for (const seat of briefings.places) {
      if (seat.slug === "constantinople") continue;
      if (!seat.enwikiTitle) {
        skipped.push(`${seat.slug}: no enwiki title to pin`);
        continue;
      }
      const people = seat.people.flatMap((p) => {
        const door = doorByQid.get(p.qid);
        if (!door) return [];
        const dates =
          p.born !== undefined || p.died !== undefined
            ? `${p.born ?? "?"}–${p.died ?? "?"}`
            : undefined;
        return [{ name: p.name, door, dates, relations: p.relations }];
      });
      if (people.length === 0) {
        skipped.push(`${seat.slug}: no doored people — a lede here could not resolve inward (I3)`);
        continue;
      }
      const conflicts = seat.events
        .filter((e) => e.kind === "conflict" && e.start !== undefined)
        .map((e) => ({
          name: e.name,
          window: `${e.start}${e.end !== undefined ? `–${e.end}` : ", end unrecorded"}`,
        }));
      specs.push({
        slug: seat.slug,
        qid: seat.qid,
        name: seat.label,
        moment: seat.moment,
        wikipediaTitle: seat.enwikiTitle,
        people,
        conflicts,
      });
    }
    console.log(
      `prose place: ${specs.length} places, one gated sentence per evidence row ` +
        "(constantinople keeps its dream prose)" +
        `${skipped.length ? `; skipped at spec time: ${skipped.join("; ")}` : ""}`,
    );
    const run = await generatePlaceSentenceBatch(specs, `${repoRoot}data/cache`, {
      config: providerConfigFromEnv(),
    });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const runPath = `${repoRoot}data/prose/place-ledes-${stamp}.prose.json`;
    await Bun.write(runPath, `${JSON.stringify(run, null, 2)}\n`);
    const cost = placeSentenceCostUsd(run);
    console.log(
      `prose place: ${run.cells.length} sentences across ` +
        `${new Set(run.cells.map((c) => c.slug)).size} places, ${run.skipped.length} places skipped — ` +
        `${run.usage.promptTokens}+${run.usage.completionTokens} tokens, $${cost.totalUsd.toFixed(4)} promo / ` +
        `$${cost.listTotalUsd.toFixed(4)} list` +
        `${cost.perShippedCellUsd ? ` ($${cost.perShippedCellUsd.toFixed(5)}/shipped sentence)` : ""}`,
    );
    for (const s2 of run.skipped) console.log(`  skipped ${s2.slug}: ${s2.reason}`);
    console.log(`next: bun pipeline/src/cli.ts prose audit ${runPath.replace(repoRoot, "")}`);
    return 0;
  } catch (err) {
    console.error(`prose place FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * The compiled sidebar of one seat (the §5.1 surface whose facts the dossier
 * chapters are pinned to): the ⑲ Constantinople artifact or a ship-pass
 * sidebar. Fail-closed parse; a seat without one cannot run the lane.
 */
async function loadSidebarForSeat(slug: string): Promise<PlaceMomentSidebar> {
  const candidates: string[] = [];
  for (const dir of ["fixtures/places", "fixtures/places/sidebars"]) {
    try {
      for (const name of await readdir(`${repoRoot}${dir}`)) {
        if (!name.endsWith(".json")) continue;
        const matches =
          dir === "fixtures/places"
            ? name.startsWith(`sidebar-${slug}-`)
            : name.startsWith(`${slug}-`);
        if (matches) candidates.push(`${dir}/${name}`);
      }
    } catch {
      // a missing dir is simply no candidate
    }
  }
  const path = candidates.sort()[0];
  if (!path) {
    throw new Error(`no compiled sidebar for ${slug} — run \`places compile\` first`);
  }
  return PlaceMomentSidebarSchema.parse(await Bun.file(`${repoRoot}${path}`).json());
}

/** The pinned facts a dossier chapter may restate: the sidebar's own compiled
 * structure — arcs, rulers, wars, the strip, the constellation's presence
 * lines. Owner-frozen facts, deterministic bytes, never model output. */
function dossierPinnedFacts(sidebar: PlaceMomentSidebar): string[] {
  const lines: string[] = [];
  for (const arc of sidebar.polityArc) {
    lines.push(
      `polity arc: ${arc.name} — ${arc.span[0]} to ${arc.span[1] ?? "still standing"} (${arc.note})`,
    );
  }
  for (const ruler of sidebar.rulers) {
    lines.push(
      `ruler at the moment: ${ruler.name}, ${ruler.title}, reign ${ruler.reign[0]}–${ruler.reign[1]} (${ruler.note})`,
    );
  }
  for (const war of sidebar.wars) {
    lines.push(
      `war in progress: ${war.name} — parties ${war.parties}, begun ${war.begun} (${war.status})`,
    );
  }
  for (const entry of sidebar.delta.entries) {
    lines.push(`${entry.year} — ${entry.text}`);
  }
  for (const person of sidebar.constellation.people) {
    lines.push(`person here: ${person.name} — ${person.blurb}`);
  }
  return lines;
}

/** Dated record joins naming this place (SP5): the release's own records
 * already carry them, so the register adds no fetch. Names the pinned block
 * already covers (the constellation) are skipped rather than repeated. */
function dossierJoinedFacts(
  records: Awaited<ReturnType<typeof entityRecordsFor1543>>,
  slug: string,
  moment: number,
  sidebar: PlaceMomentSidebar,
): string[] {
  const pinnedNames = sidebar.constellation.people.map((person) => person.name);
  const lines: string[] = [];
  for (const record of records) {
    const join = record.joins.find((entry) => entry.page === `place/${slug}/${moment}`);
    if (!join) continue;
    if (pinnedNames.some((name) => record.name.includes(name) || name.includes(record.name))) {
      continue;
    }
    lines.push(`${record.name} (${record.kind}) — ${join.note}`);
  }
  return lines.sort();
}

/**
 * The narrative-dossier lane (SP4 pilot, deepened at SP5): one place, one
 * model call per lens chapter, sentence-scope I7 gates with per-sentence
 * retry, and a context register — the place's pinned article at fuller
 * budgets, the moment year's article at large, and the dated record joins.
 * Run files live in data/prose/ (gitignored); `places compile` adopts only
 * chapters whose full-sample audit stayed clean (I8).
 */
async function proseDossier(slug: string): Promise<number> {
  try {
    const briefings = await loadBriefings();
    const seat = briefings.places.find((p) => p.slug === slug);
    if (!seat) throw new Error(`no seated briefing for ${slug}`);
    if (!seat.enwikiTitle) throw new Error(`${slug}: no enwiki title to pin`);
    const sidebar = await loadSidebarForSeat(slug);
    const records = await entityRecordsFor1543();
    const joined = dossierJoinedFacts(records, seat.slug, seat.moment, sidebar);
    const spec: DossierSpec = {
      slug: seat.slug,
      qid: seat.qid,
      name: seat.label,
      moment: seat.moment,
      momentLabel: sidebar.moment.label,
      wikipediaTitle: seat.enwikiTitle,
      yearTitle: yearArticleTitle(seat.moment),
      pinned: dossierPinnedFacts(sidebar),
      joined,
    };
    console.log(
      `prose dossier ${slug}: ${spec.pinned.length} pinned facts + ${joined.length} dated joins, ` +
        `the year at large (${spec.yearTitle}), one call per chapter (moment ${seat.moment})`,
    );
    const run = await generateDossierRun([spec], `${repoRoot}data/cache`, {
      config: providerConfigFromEnv(),
      onProgress: (message) => console.log(`  ${message}`),
    });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const runPath = `${repoRoot}data/prose/dossiers-${stamp}.prose.json`;
    await Bun.write(runPath, `${JSON.stringify(run, null, 2)}\n`);
    const cost = dossierCostUsd(run);
    const repaired = run.cells.reduce((n, c) => n + c.sentencesRepaired, 0);
    console.log(
      `prose dossier ${slug}: ${run.cells.length} chapters shipped, ${run.skipped.length} skipped, ` +
        `${repaired} sentence(s) repaired, ${run.usage.promptTokens}+${run.usage.completionTokens} tokens, ` +
        `$${cost.totalUsd.toFixed(4)} promo / $${cost.listTotalUsd.toFixed(4)} list` +
        `${cost.perShippedChapterUsd ? ` ($${cost.perShippedChapterUsd.toFixed(4)}/shipped chapter)` : ""}`,
    );
    for (const skip of run.skipped) console.log(`  skipped ${skip.chapterId}: ${skip.reason}`);
    console.log(`next: bun pipeline/src/cli.ts prose audit ${runPath.replace(repoRoot, "")}`);
    return 0;
  } catch (err) {
    console.error(`prose dossier FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * The audit-driven dossier repair (SP5b): the fusion audit's verdicts name the
 * flagged sentence and reason; rewrite each on its own, re-gate, and write a
 * new run for a fresh audit. A chapter that cannot be repaired is dropped from
 * the new run (recorded), so the re-audit grades only shippable prose.
 */
async function proseDossierRepair(runPath: string, auditPath: string): Promise<number> {
  try {
    const run = (await Bun.file(runPath).json()) as DossierRun;
    if (run.format !== "palimpsest-place-dossier-run-v1") {
      throw new Error(`${runPath}: not a dossier run`);
    }
    if (run.promptVersion !== DOSSIER_PROMPT_VERSION) {
      throw new Error(
        `${runPath}: stale prompt ${run.promptVersion} (current ${DOSSIER_PROMPT_VERSION})`,
      );
    }
    const report = (await Bun.file(auditPath).json()) as {
      verdicts: Array<{ cellId: string; sentence: string; grade: string; reason: string }>;
    };
    if (!Array.isArray(report.verdicts)) throw new Error(`${auditPath}: no verdicts in the report`);
    const result = await repairDossierRun(run, report, {
      config: providerConfigFromEnv(),
      onProgress: (message) => console.log(`  ${message}`),
    });
    // A fresh timestamp, not a suffix: the loader walks runs newest-first by
    // filename, and a "-repaired" suffix sorts BEFORE its own source ("-" <
    // "."), so suffixed rounds were invisible to it (the SP5b lesson).
    if (!runPath.endsWith(".prose.json")) {
      throw new Error(`${runPath} is not a *.prose.json lane run`);
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const outPath = `${repoRoot}data/prose/dossiers-${stamp}.prose.json`;
    await Bun.write(outPath, `${JSON.stringify(result.run, null, 2)}\n`);
    console.log(
      `prose dossier-repair: ${result.repairedSentences} sentence(s) rewritten, ` +
        `${result.droppedChapters.length} chapter(s) dropped, ${result.unlocated.length} unlocated` +
        ` — ${result.run.usage.promptTokens}+${result.run.usage.completionTokens} tokens`,
    );
    for (const dropped of result.droppedChapters) {
      console.log(`  dropped ${dropped.slug}:${dropped.chapterId} — ${dropped.reason}`);
    }
    console.log(`next: bun pipeline/src/cli.ts prose audit ${outPath.replace(repoRoot, "")}`);
    return 0;
  } catch (err) {
    console.error(`prose dossier-repair FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

// Ship pass part 2: evidence people become records. QIDs arrive from the ⑱
// acquisition rows; decisions entries are mechanical and ADD-ONLY — the
// owner's curated entries are never touched.
async function placesRecords(): Promise<number> {
  try {
    const briefings = await loadBriefings();
    const doors = placePeopleDoors(briefings);
    const decisions = await loadEntityDecisions();
    let added = 0;
    const admit = (door: string, entry: Record<string, unknown>): void => {
      if (decisions.overrides[door]?.qid) return;
      decisions.overrides[door] = entry;
      added += 1;
    };
    // Astronomical years never ship raw in reader data either (assembled at
    // compile time by formatNegativeYears for prose).
    const recordYear = (n?: number) =>
      n === undefined ? "?" : `${Math.abs(n)}${n < 0 ? " BC" : ""}`;
    for (const place of briefings.places) {
      // the place itself: its /place page and point need their own record (I3)
      admit(place.slug, {
        qid: place.qid,
        resolvedVia: "briefing",
        kind: "place",
        wikipediaTitle: place.enwikiTitle,
      });
      for (const p of place.people) {
        const door = doors.get(p.qid);
        if (!door) continue;
        admit(door, {
          qid: p.qid,
          resolvedVia: "briefing",
          kind: "person",
          wikipediaTitle: p.enwikiTitle,
          when:
            p.born !== undefined || p.died !== undefined
              ? `${recordYear(p.born)}–${recordYear(p.died)}`
              : undefined,
        });
      }
    }
    await Bun.write(
      `${repoRoot}${ENTITY_DECISIONS_PATH}`,
      `${JSON.stringify(decisions, null, 2)}\n`,
    );
    console.log(
      `places records: ${added} evidence people admitted as records (decisions file updated — review the diff)`,
    );
    return 0;
  } catch (err) {
    console.error(`places records FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function loadWeirdList(): Promise<WeirdList> {
  const path = `${repoRoot}${WEIRD_LIST_PATH}`;
  if (!(await Bun.file(path).exists())) {
    return { format: WEIRD_LIST_FORMAT, picks: [] };
  }
  const list = (await Bun.file(path).json()) as WeirdList;
  if (list.format !== WEIRD_LIST_FORMAT) {
    throw new Error(`${WEIRD_LIST_PATH}: unexpected format ${String(list.format)}`);
  }
  return list;
}

async function corpusAcquire(): Promise<number> {
  try {
    const weird = await loadWeirdList();
    if (weird.picks.length === 0) {
      console.log(
        `no picks in ${WEIRD_LIST_PATH} — acquiring prominence bands only (the quota stays reserved, honestly empty)`,
      );
    }
    const out = `${repoRoot}${CANDIDATES_PATH}`;
    const result = await acquireCandidates({
      outputPath: out,
      picks: weird.picks,
      userAgent: "palimpsest-pipeline/0.2 (build-time corpus acquisition; static history atlas)",
      log: console.log,
    });
    console.log(
      `corpus acquire: ${result.total} candidates → ${out} (sha256 ${result.sha256.slice(0, 12)}…)\n` +
        `  per band: ${Object.entries(result.perBand)
          .map(([k, n]) => `${k} ${n}`)
          .join(", ")}\n` +
        `  weird picks fetched: ${result.weird}`,
    );
    if (result.failedBands.length > 0) {
      // The snapshot is written (what completed is banked and admit's floor
      // still judges it) but the run is honestly a failure.
      console.error(
        `corpus acquire INCOMPLETE — bands that failed even after retries: ${result.failedBands
          .map((b) => `${b.kind} (${b.where})`)
          .join(", ")} — rerun when WDQS is calm`,
      );
      return 1;
    }
    return 0;
  } catch (err) {
    console.error(`corpus acquire FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function corpusAdmit(): Promise<number> {
  try {
    const { rows: candidates, failedBands } = await loadCandidates(`${repoRoot}${CANDIDATES_PATH}`);
    if (failedBands.length > 0) {
      // A snapshot from a failed walk is a truncated corpus that would admit
      // silently — the shortfall is a hard failure, not a thin band.
      console.error(
        `corpus admit REFUSED — the candidate snapshot came from an incomplete walk: ${failedBands
          .map((b) => `${b.kind} (${b.where})`)
          .join(", ")} — rerun \`corpus acquire\` when WDQS is calm`,
      );
      return 1;
    }
    const weird = await loadWeirdList();
    const quotaTarget = weirdQuotaTarget(CORPUS_TARGET);
    const floor = CORPUS_TARGET - quotaTarget;
    // Bands are maxima, not quotas: a thin band (fewer entities with ≥40
    // sitelinks than the cap) may undershoot. Admit allows 5% slack and the
    // shortfall is printed below — a quiet gap would be a lie, a reported
    // one is not.
    const minProminence = floor - Math.ceil(floor * 0.05);
    const admitted = admitCorpus(candidates, weird, {
      target: CORPUS_TARGET,
      now: new Date().toISOString(),
      minProminence,
    });
    await Bun.write(`${repoRoot}${CORPUS_PATH}`, `${JSON.stringify(admitted, null, 2)}\n`);
    const byKind = new Map<string, number>();
    for (const entity of admitted.entities) {
      byKind.set(entity.kind, (byKind.get(entity.kind) ?? 0) + 1);
    }
    const bandRows = admitted.entities.filter((e) => e.admittedVia === "prominence").length;
    const sample = admitted.entities
      .filter((e) => e.admittedVia === "weird")
      .slice(0, 5)
      .map((e) => `${e.name} (${e.qid})`);
    console.log(
      `corpus admit: ${admitted.entities.length} entities → ${CORPUS_PATH}\n` +
        `  prominence: ${bandRows}/${floor}${bandRows < floor ? ` (−${floor - bandRows}, within the 5% slack — a reported gap)` : ""}\n` +
        `  quota: ${admitted.quota.filled} filled / ${admitted.quota.reserved} reserved of ${quotaTarget}\n` +
        `  kind mix: ${[...byKind.entries()]
          .sort()
          .map(([k, n]) => `${k} ${n}`)
          .join(", ")}\n` +
        (sample.length > 0 ? `  weird sample: ${sample.join("; ")}\n` : "") +
        `  review the diff — this file is a committed build input`,
    );
    return 0;
  } catch (err) {
    console.error(`corpus admit FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** One-line purpose per command — help output only, never parsed. */
const USAGE_NOTES: Record<string, string> = {
  "fixtures check": "load golden fixtures + differential baselines (I11)",
  "sources pin <year>": "fetch + verify + cache the chronicle's pinned source revisions",
  "identity resolve":
    "live resolution for undecided doors; auto-accepts land in the decisions file, ambiguity queues",
  "identity decide <slug> <qid|none> [enwikiTitle]":
    "merge one owner decision into the committed decisions file",
  "identity status": "decisions + queue coverage at a glance",
  "identity p1584-acquire":
    "one-time WDQS acquisition of every P1584 statement into a pinned snapshot",
  "corpus acquire":
    "live WDQS acquisition of the candidate pool (per-kind sitelink bands + weird picks)",
  "corpus admit":
    "admit the corpus → committed fixtures/corpus/entity-corpus.json (review the diff)",
  "places acquire":
    "seat 50 places across eras + acquire WDQS evidence → committed briefing inputs (review the diff)",
  "places compile":
    "recompile the /place sidebar — dream pack + delta strip from the committed joins (review the diff)",
  "prose year <year>": "run the gated prose lane on a year (dream structure + pinned sources)",
  "prose blurbs": "gated blurb batch over the records without prose; cost measured (I13)",
  "prose dossier <slug>":
    "SP4/SP5 narrative dossier lane: one gated cell per lens chapter + the context register",
  "prose dossier-repair <run> <audit>":
    "SP5b: rewrite the audit's flagged sentences, drop unrepairable chapters, write a new run",
  "prose adopt":
    "merge the latest passing blurb run's cells into the decisions file (owner reviews the diff)",
  "prose audit <file> [--sample N]  (blurb and place-sentence runs grade every cell)":
    "fusion audit (I8) over a lane run; exit 2 = halt",
  "publish build <year>": "compile + write builds/<id>/ + atomic latest.json + verify",
  "publish verify [root]": "fail-closed verification of a build tree (default data/builds)",
  "publish sync [--dry-run]": "R2 sync of the verified build; latest.json last",
  "tiles build": "Cliopatria → per-era PMTiles + land base, verified (P1 ⑩)",
  "tiles sync [--dry-run]": "R2 sync of verified tiles; the manifest goes last",
  "ohm acquire [--refresh]":
    "bounded Overpass extracts (±25y) per shipped briefing → committed lock (review the diff)",
  help: "show this message",
};

if (import.meta.main) {
  const intYear = (raw: string | undefined, usage: string): number => {
    const year = Number(raw);
    if (!Number.isInteger(year)) {
      console.error(`usage: ${usage}`);
      process.exit(1);
    }
    return year;
  };
  const argv = process.argv.slice(2);
  const table: Record<string, { usage: string; run: (args: string[]) => Promise<number> }> = {
    "fixtures check": { usage: "fixtures check", run: async () => fixturesCheck() },
    "sources pin": {
      usage: "sources pin <year>",
      run: async (a) => sourcesPin(intYear(a[0], "sources pin <year>")),
    },
    "identity resolve": { usage: "identity resolve", run: async () => identityResolve() },
    "identity decide": {
      usage: "identity decide <slug> <qid|none> [enwikiTitle]",
      run: async (a) => {
        if (!a[0] || !a[1]) {
          console.error("usage: identity decide <slug> <qid|none> [enwikiTitle]");
          process.exit(1);
        }
        return identityDecide(a[0], a[1] === "none" ? null : a[1], a[2]);
      },
    },
    "identity status": { usage: "identity status", run: async () => identityStatus() },
    "identity p1584-acquire": {
      usage: "identity p1584-acquire",
      run: async () => {
        try {
          const out = `${repoRoot}data/identity/p1584-snapshot.json`;
          const result = await acquireP1584Snapshot(out, {
            userAgent:
              "palimpsest-pipeline/0.1 (build-time identity resolver; static history atlas)",
          });
          console.log(
            `p1584 snapshot: ${result.pairCount} pairs → ${out} (sha256 ${result.sha256.slice(0, 12)}…, acquired ${result.acquiredAt})`,
          );
          return 0;
        } catch (err) {
          console.error(
            `identity p1584-acquire FAILED: ${err instanceof Error ? err.message : err}`,
          );
          return 1;
        }
      },
    },
    "corpus acquire": { usage: "corpus acquire", run: async () => corpusAcquire() },
    "corpus admit": { usage: "corpus admit", run: async () => corpusAdmit() },
    "places acquire": { usage: "places acquire", run: async () => placesAcquire() },
    "places compile": { usage: "places compile", run: async () => placesCompile() },
    "prose place": { usage: "prose place", run: async () => prosePlace() },
    "places records": { usage: "places records", run: async () => placesRecords() },
    "prose year": {
      usage: "prose year <year>",
      run: async (a) => proseYear(intYear(a[0], "prose year <year>")),
    },
    "prose blurbs": { usage: "prose blurbs", run: async () => proseBlurbs() },
    "prose dossier": {
      usage: "prose dossier <slug>",
      run: async (a) => {
        const slug = a[0];
        if (!slug) {
          console.error("usage: prose dossier <slug>");
          process.exit(1);
        }
        return proseDossier(slug);
      },
    },
    "prose dossier-repair": {
      usage: "prose dossier-repair <run> <audit>",
      run: async (a) => {
        const [runPath, auditPath] = [a[0], a[1]];
        if (!runPath || !auditPath) {
          console.error("usage: prose dossier-repair <run> <audit>");
          process.exit(1);
        }
        return proseDossierRepair(runPath, auditPath);
      },
    },
    "prose adopt": { usage: "prose adopt", run: async () => proseAdopt() },
    "prose audit": {
      usage: "prose audit <file> [--sample N]  (place-sentence runs grade every cell)",
      run: async (a) => {
        const runPath = a[0];
        if (!runPath) {
          console.error("usage: prose audit <file> [--sample N]");
          process.exit(1);
        }
        const sampleFlag = a.indexOf("--sample");
        return proseAudit(runPath, sampleFlag === -1 ? 30 : Number(a[sampleFlag + 1]));
      },
    },
    "publish build": {
      usage: "publish build <year>",
      run: async (a) => publishBuild(intYear(a[0], "publish build <year>")),
    },
    "publish verify": {
      usage: "publish verify [root]",
      run: async (a) => publishVerify(a[0] ?? `${repoRoot}data/builds`),
    },
    "publish sync": {
      usage: "publish sync [--dry-run]",
      run: async (a) => publishSync(`${repoRoot}data/builds`, a.includes("--dry-run")),
    },
    "tiles build": { usage: "tiles build", run: async () => tilesBuild() },
    "tiles sync": {
      usage: "tiles sync [--dry-run]",
      run: async (a) => tilesSync(a.includes("--dry-run")),
    },
    "ohm acquire": {
      usage: "ohm acquire [--refresh]",
      run: async (a) => ohmAcquire(a.includes("--refresh")),
    },
    help: { usage: "help", run: async () => 0 },
  };
  const key = argv.length >= 2 ? `${argv[0]} ${argv[1]}` : (argv[0] ?? "help");
  const command = table[key];
  if (!command) {
    console.error(`unknown command: ${argv[0] ?? ""} (not built yet — see BUILD_PLAN §9)`);
    process.exit(1);
  }
  if (key === "help") {
    console.log(`usage: ${name} <command>\n\ncommands:`);
    for (const { usage } of Object.values(table)) {
      console.log(`  ${usage.padEnd(48)}  ${USAGE_NOTES[usage] ?? ""}`);
    }
    process.exit(0);
  }
  process.exit(await command.run(argv.slice(key.split(" ").length)));
}

#!/usr/bin/env bun
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Commands land with their slices:
// fixtures check at ⑥–⑦, publish/verify at ⑨.
import { fileURLToPath } from "node:url";
import {
  EntityRecordSchema,
  LensMapSnapshotSchema,
  PlaceMomentSidebarSchema,
  YearDossierSchema,
} from "@palimpsest/contracts/schemas";
import { providerConfigFromEnv } from "@palimpsest/llm";
import { SnapshotCache } from "./cache";
import {
  collectEntityDrafts,
  compileEntityRecords,
  DECISIONS_FORMAT,
  type EntityDecisionFile,
} from "./compose/entity";
import { compilePlaceSidebar } from "./compose/place";
import { buildSearchIndex, placeSearchEntry } from "./compose/search";
import { compileYearDossier } from "./compose/year";
import {
  diffJson,
  formatDiffs,
  loadGoldenChronicles,
  loadPlaceProsePack,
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
import { acquireP1584Snapshot, digestOf, loadP1584Snapshot, qidToPleiades } from "./identity/p1584";
import {
  applyDecision,
  decideFromCandidates,
  IDENTITY_QUEUE_FORMAT,
  type QueueFile,
} from "./identity/resolve";
import { fetchWikidataEntity, searchWikidata } from "./identity/wikidata";
import { auditBlurbRun, auditLaneRun } from "./prose/audit";
import { type BlurbSpec, blurbCostUsd, generateBlurbBatch } from "./prose/blurb";
import { generateYearProse, structureFromDossier } from "./prose/year";
import {
  buildRelease,
  verifyBuild,
  verifyReleaseTree,
  writeLatestPointer,
  writeReleaseFiles,
} from "./publish";
import { buildTiles, verifyTilesTree } from "./publish/tiles";
import { pinRevision } from "./sources/wikipedia";

const name = "palimpsest";
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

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

    // Differential (I11): the place compiler must reproduce the frozen dream
    // briefing — the sidebar surface of the place-briefing family.
    const placeBaseline = PlaceMomentSidebarSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/place-constantinople-1453.json`).json(),
    );
    const placeCompiled = compilePlaceSidebar(loadPlaceProsePack(placeBaseline));
    const placeDiffs = diffJson(placeCompiled, placeBaseline);
    if (placeDiffs.length > 0) {
      console.error(`differential /place/constantinople/1453 FAILED:\n${formatDiffs(placeDiffs)}`);
      return 1;
    }
    console.log(
      `differential /place/constantinople/1453: green — compiler reproduces the frozen briefing (${placeBaseline.constellation.people.length} people, ${placeBaseline.delta.entries.length} strip entries)`,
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
    const index = buildSearchIndex(compiled, records, [placeSearchEntry(placeBaseline)]);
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

async function entityRecordsFor1543(): Promise<ReturnType<typeof compileEntityRecords>> {
  const decisions = await loadEntityDecisions();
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
  const drafts = collectEntityDrafts(
    year,
    "year/1543",
    place,
    "place/constantinople/1453",
    lens,
    "lens/crisis/1349",
    chronicle,
    decisions.overrides,
  );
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
    const drafts = collectEntityDrafts(
      year,
      "year/1543",
      place,
      "place/constantinople/1453",
      lens,
      "lens/crisis/1349",
      chronicle,
      decisions.overrides,
    );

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

    // Reverse P1584 bridge: committed QIDs pick up their Pleiades id from the
    // acquired snapshot (what ⑳'s Pleiades bridges will widen).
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
        : typeof run.year === "number"
          ? await auditLaneRun(run as never, { config: grader, sample })
          : (() => {
              throw new Error(`audit: unknown run format in ${runPath}`);
            })();
    const reportPath = runPath.replace(/\.prose\.json$/, ".audit.json");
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
      const title = decisions.overrides[record.id]?.wikipediaTitle;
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
    console.log(
      `tokens: ${run.usage.promptTokens} prompt + ${run.usage.completionTokens} completion\n` +
        `cost (I13, promo prices verified 2026-09-01): $${cost.totalUsd.toFixed(4)} total, ` +
        `$${cost.perShippedCellUsd?.toFixed(5) ?? "—"} per shipped cell ` +
        `(list price once the promo lapses: $${cost.listTotalUsd.toFixed(4)})`,
    );
    console.log(`run: ${runFile}\naudit it: prose audit ${runFile}`);
    return 0;
  } catch (err) {
    console.error(`prose blurbs FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Build the publishable release for one year (P0b ⑨). Owner decision ⑨: the
 * release compiles from the golden chronicle + the FROZEN DREAM editorial pack
 * (owner-approved at ⑤) — the exact path the fixture differential proves. The
 * pack projection is therefore a production input until a lane run ships (the
 * I8 audit passed at 3.3/100 on 2026-08-30, un-halting the lane — but that run
 * predates the strengthened hedge gate, so a FRESH gated run is required
 * before any model prose ships). The frozen pack remains the release source,
 * so shipped model prose is none and the scoreboard's fusion rate is null.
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

    // The search index (P1 ⑮) also covers the statically served place page.
    const place = PlaceMomentSidebarSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/place-constantinople-1453.json`).json(),
    );

    const built = await buildRelease({
      dossier,
      records,
      places: [placeSearchEntry(place)],
      sourceRevisions: [
        ...chronicle.sourceRefs,
        {
          sourceId: "entity-decisions",
          recordId: "entity-decisions",
          title: "Committed entity editorial + identity decisions",
          url: `file://${repoRoot}${ENTITY_DECISIONS_PATH}`,
          version: (await loadEntityDecisions()).frozenAt,
          checksumSha256: digestOf(
            new Uint8Array(await Bun.file(`${repoRoot}${ENTITY_DECISIONS_PATH}`).arrayBuffer()),
          ),
        },
      ],
      createdAt: new Date().toISOString(),
      fusionRatePer100: null,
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
        `fusionRatePer100 ${sb.fusionRatePer100} (no model prose shipped yet)`,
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

/** R2 sync (builds/<id>/… immutable, then latest.json LAST). Wrangler puts each object. */
async function publishSync(root: string, dryRun: boolean): Promise<number> {
  try {
    await verifyReleaseTree(root);
    const node = await resolveNode();
    const pointer = (await Bun.file(join(root, "latest.json")).json()) as { buildId: string };
    const buildDir = join(root, "builds", pointer.buildId);
    const keys: string[] = [];
    for await (const rel of new Bun.Glob("**/*.json").scan({ cwd: buildDir, onlyFiles: true })) {
      keys.push(`builds/${pointer.buildId}/${rel}`);
    }
    keys.push("latest.json"); // the pointer goes last: readers never see a half build

    for (const key of keys) {
      const abs = join(root, key);
      if (dryRun) {
        console.log(`dry-run: would put palimpsest-data/${key} ← ${abs}`);
        continue;
      }
      const proc = Bun.spawnSync({
        cmd: [
          node,
          join(repoRoot, "node_modules", "wrangler", "bin", "wrangler.js"),
          "r2",
          "object",
          "put",
          `palimpsest-data/${key}`,
          "--file",
          abs,
          "--content-type",
          "application/json",
          "--remote",
          "-y",
        ],
        // Snap-packaged bun remaps HOME into its sandbox; wrangler's credentials
        // live in the real one. No-op outside snap installs.
        env: { ...process.env, HOME: process.env.SNAP_REAL_HOME ?? process.env.HOME },
        stdout: "inherit",
        stderr: "inherit",
      });
      if (proc.exitCode !== 0) {
        throw new Error(`wrangler put failed for ${key} (exit ${proc.exitCode})`);
      }
      console.log(`put palimpsest-data/${key}`);
    }
    console.log(
      `synced ${keys.length} object(s)${dryRun ? " (dry-run, nothing written)" : " — latest.json last, atomic for readers"}`,
    );
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Snap-confined bun may be unable to spawn wrangler at all (EACCES on
    // posix_spawn). Fail loudly, never half-synced: the operator runs the puts
    // from an unconfined shell, in the printed order (pointer last).
    if (/EACCES|posix_spawn/.test(message)) {
      console.error(`publish sync BLOCKED by environment confinement: ${message}`);
      console.error("run these from an unconfined shell, in order:");
      const pointer = (await Bun.file(join(root, "latest.json")).json()) as { buildId: string };
      const buildDir = join(root, "builds", pointer.buildId);
      for await (const rel of new Bun.Glob("**/*.json").scan({ cwd: buildDir, onlyFiles: true })) {
        console.error(
          `  npx wrangler r2 object put palimpsest-data/builds/${pointer.buildId}/${rel} --file ${join(buildDir, rel)} --content-type application/json --remote -y`,
        );
      }
      console.error(
        `  npx wrangler r2 object put palimpsest-data/latest.json --file ${join(root, "latest.json")} --content-type application/json --remote -y`,
      );
      return 1;
    }
    console.error(`publish sync FAILED: ${message}`);
    return 1;
  }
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
    const manifest = await buildTiles({ cache, outRoot: `${repoRoot}data` });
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
async function tilesSync(dryRun: boolean): Promise<number> {
  const putOrder = async (): Promise<Array<{ key: string; abs: string; type: string }>> => {
    await verifyTilesTree(`${repoRoot}data`);
    const manifest = (await Bun.file(`${repoRoot}data/tiles/manifest.json`).json()) as {
      eras: { file: string }[];
      base: { file: string };
    };
    const files = [...manifest.eras.map((e) => e.file), manifest.base.file];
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
  };
  try {
    const node = await resolveNode();
    const puts = await putOrder();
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
        env: { ...process.env, HOME: process.env.SNAP_REAL_HOME ?? process.env.HOME },
        stdout: "inherit",
        stderr: "inherit",
      });
      if (proc.exitCode !== 0) {
        throw new Error(`wrangler put failed for ${put.key} (exit ${proc.exitCode})`);
      }
      console.log(`put palimpsest-data/${put.key}`);
    }
    console.log(
      `tiles synced${dryRun ? " (dry-run, nothing written)" : " — manifest last, atomic for readers"}`,
    );
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Same confinement escape hatch as publish sync: fail loudly, print the
    // exact ordered puts for an unconfined shell, manifest last.
    if (/EACCES|posix_spawn|not found/i.test(message)) {
      console.error(`tiles sync BLOCKED by environment confinement: ${message}`);
      console.error("run these from an unconfined shell, in order:");
      try {
        for (const put of await putOrder()) {
          console.error(
            `  npx wrangler r2 object put palimpsest-data/${put.key} --file ${put.abs} --content-type ${put.type} --remote -y`,
          );
        }
      } catch {
        console.error("  (no tiles manifest to print)");
      }
      return 1;
    }
    console.error(`tiles sync FAILED: ${message}`);
    return 1;
  }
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

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (!command || command === "help") {
    console.log(`usage: ${name} <command>

commands:
  fixtures check   load golden fixtures + differential baselines (I11)
  sources pin <year>  fetch + verify + cache the chronicle's pinned source revisions
  identity resolve  live Wikidata resolution for undecided doors; auto-accepts land in the decisions file, ambiguity queues
  identity decide <slug> <qid|none> [enwikiTitle]  merge one owner decision into the committed decisions file
  identity status  decisions + queue coverage at a glance
  identity p1584-acquire  one-time WDQS acquisition of every P1584 statement into a pinned snapshot
  corpus acquire   live WDQS acquisition of the candidate pool (per-kind sitelink bands + weird picks)
  corpus admit     admit the corpus → committed fixtures/corpus/entity-corpus.json (review the diff)
  prose year <year>   run the gated prose lane on a year (dream structure + pinned sources)
  prose blurbs        gated blurb batch over the published records; cost measured (I13), held from release
  prose audit <file> [--sample N]  fusion audit (I8) over a lane run; exit 2 = halt
  publish build <year>  compile + write builds/<id>/ + atomic latest.json + verify
  publish verify [root]  fail-closed verification of a build tree (default data/builds)
  publish sync [--dry-run]  R2 sync of the verified build; latest.json last
  tiles build   Cliopatria → per-era PMTiles + land base, verified (P1 ⑩)
  tiles sync [--dry-run]  R2 sync of verified tiles; the manifest goes last
  help             show this message`);
    process.exit(0);
  }
  if (command === "fixtures" && process.argv[3] === "check") {
    process.exit(await fixturesCheck());
  }
  if (command === "sources" && process.argv[3] === "pin") {
    const year = Number(process.argv[4]);
    if (!Number.isInteger(year)) {
      console.error("usage: sources pin <year>");
      process.exit(1);
    }
    process.exit(await sourcesPin(year));
  }
  if (command === "prose" && process.argv[3] === "year") {
    const year = Number(process.argv[4]);
    if (!Number.isInteger(year)) {
      console.error("usage: prose year <year>");
      process.exit(1);
    }
    process.exit(await proseYear(year));
  }
  if (command === "prose" && process.argv[3] === "blurbs") {
    process.exit(await proseBlurbs());
  }
  if (command === "prose" && process.argv[3] === "audit") {
    const runPath = process.argv[4];
    if (!runPath) {
      console.error("usage: prose audit <file> [--sample N]");
      process.exit(1);
    }
    const sampleFlag = process.argv.indexOf("--sample");
    const sample = sampleFlag === -1 ? 30 : Number(process.argv[sampleFlag + 1]);
    process.exit(await proseAudit(runPath, sample));
  }
  if (command === "identity") {
    const sub = process.argv[3];
    if (sub === "resolve") process.exit(await identityResolve());
    if (sub === "status") process.exit(await identityStatus());
    if (sub === "p1584-acquire") {
      try {
        const out = `${repoRoot}data/identity/p1584-snapshot.json`;
        const result = await acquireP1584Snapshot(out, {
          userAgent: "palimpsest-pipeline/0.1 (build-time identity resolver; static history atlas)",
        });
        console.log(
          `p1584 snapshot: ${result.pairCount} pairs → ${out} (sha256 ${result.sha256.slice(0, 12)}…, acquired ${result.acquiredAt})`,
        );
        process.exit(0);
      } catch (err) {
        console.error(`identity p1584-acquire FAILED: ${err instanceof Error ? err.message : err}`);
        process.exit(1);
      }
    }
    if (sub === "decide") {
      const slug = process.argv[4];
      const qid = process.argv[5];
      if (!slug || !qid) {
        console.error("usage: identity decide <slug> <qid|none> [enwikiTitle]");
        process.exit(1);
      }
      const title = process.argv[6];
      process.exit(await identityDecide(slug, qid === "none" ? null : qid, title));
    }
    console.error(
      "usage: identity resolve | decide <slug> <qid|none> [enwikiTitle] | status | p1584-acquire",
    );
    process.exit(1);
  }
  if (command === "corpus") {
    const sub = process.argv[3];
    if (sub === "acquire") process.exit(await corpusAcquire());
    if (sub === "admit") process.exit(await corpusAdmit());
    console.error("usage: corpus acquire | admit");
    process.exit(1);
  }
  if (command === "publish") {
    const sub = process.argv[3];
    if (sub === "build") {
      const year = Number(process.argv[4]);
      if (!Number.isInteger(year)) {
        console.error("usage: publish build <year>");
        process.exit(1);
      }
      process.exit(await publishBuild(year));
    }
    if (sub === "verify") {
      process.exit(await publishVerify(process.argv[4] ?? `${repoRoot}data/builds`));
    }
    if (sub === "sync") {
      process.exit(await publishSync(`${repoRoot}data/builds`, process.argv.includes("--dry-run")));
    }
    console.error("usage: publish build <year> | verify [root] | sync [--dry-run]");
    process.exit(1);
  }
  if (command === "tiles") {
    const sub = process.argv[3];
    if (sub === "build") {
      process.exit(await tilesBuild());
    }
    if (sub === "sync") {
      process.exit(await tilesSync(process.argv.includes("--dry-run")));
    }
    console.error("usage: tiles build | sync [--dry-run]");
    process.exit(1);
  }
  console.error(`unknown command: ${command} (not built yet — see BUILD_PLAN §9)`);
  process.exit(1);
}

import {
  type Band,
  type Block,
  bandById,
  DIMENSIONS,
  type DossierUnit,
  type Qid,
  type Year,
} from "@palimpsest/contracts";
import { type ChatClient, mechanismReasons, splitSentences } from "@palimpsest/llm";
import {
  buildBlock,
  fetchLabels,
  happensIn,
  harvestPlace,
  harvestYear,
  politiesHolding,
  type RegionLocator,
  type RulerRow,
  rulersInYear,
  type TaggedCandidate,
  tagCandidates,
} from "../graph";
import { buildPacket } from "../packets";
import {
  type AuditResult,
  type AuditUnit,
  auditAndRepair,
  auditOutage,
  type Drafts,
  runScout,
  scoutIndex,
  writeDrafts,
} from "../prose";
import {
  type CliopatriaRow,
  coordinates,
  fetchArticle,
  fetchCommonsImages,
  fetchEntities,
  type HttpClient,
  imageFile,
  parseEntity,
  readInfobox,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";
import { type CompileInput, compileDossier } from "./dossier";

interface RunDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
  locator: RegionLocator;
  polities: CliopatriaRow[];
  writer: ChatClient;
  grader: ChatClient;
  languages: string[];
  build: string;
  log: (line: string) => void;
  /** Written drafts, saved before the audit so a grader outage never costs the writing. */
  saveDrafts?: (checkpoint: DraftCheckpoint) => Promise<void>;
  /** A saved checkpoint: the run starts at the audit instead of harvesting and writing again. */
  resume?: DraftCheckpoint;
  /**
   * Compile without the audit, as a preview: the dossier's audit is null, the page says it is
   * unchecked, and publishing refuses it (§6.5). For reading drafts while the grader is down.
   */
  preview?: boolean;
}

/** Everything the audit and compile need from the harvest, scout and writer. */
export interface DraftCheckpoint {
  /** The route-qualified model that wrote the drafts; a resume may repair with another. */
  writer: string;
  candidates: TaggedCandidate[];
  plan: Awaited<ReturnType<typeof runScout>>;
  drafts: Drafts;
  removed: number;
}

interface RunReport {
  unit: DossierUnit;
  candidates: number;
  chapters: number;
  registerNotes: number;
  mechanismSentencesRemoved: number;
  audit: AuditResult["report"] | null;
  /** Every sentence the grader did not pass, with its reason and fate: the halt is judged on these. */
  flagged: AuditResult["verdicts"];
  compiled: { ok: true; notes: string[] } | { ok: false; reasons: string[] };
}

const DECODER = new TextDecoder();

type Base = { vault: Vault; http: HttpClient; today: string };

/** What differs between a year and a place-era: its unit, its candidates, who held the ground. */
interface UnitSpec {
  unit: DossierUnit;
  harvest: (deps: RunDeps & Base) => Promise<TaggedCandidate[]>;
  rulers: (deps: RunDeps & Base) => Promise<RulerRow[]>;
  /** The reader-facing name of a place-era's place; a year is its own name. */
  name?: (deps: RunDeps & Base) => Promise<string | undefined>;
}

/** One year, end to end. */
export function runYearDossier(deps: RunDeps, year: Year) {
  return runDossier(deps, {
    unit: { kind: "year", year },
    harvest: async (d) => {
      const harvest = await harvestYear({ ...d, locator: d.locator }, year);
      return tagCandidates(harvest.candidates, d.locator, year);
    },
    rulers: (d) => rulersInYear(d, d.polities, d.locator, year),
  });
}

/**
 * One place across one band, end to end. Who held the ground is every polity whose border
 * contains the place during the band, with its rulers at the band's start, middle and end; their
 * own articles join the place's as harvest sources.
 */
export function runPlaceDossier(deps: RunDeps, place: Qid, record: string, band: Band) {
  return runDossier(deps, {
    unit: { kind: "place-era", place: record, band: band.id },
    harvest: async (d) => {
      const holders = (await holdingPolities(d, place, band)).flatMap(
        (polity) => polity.wikidata ?? [],
      );
      const harvest = await harvestPlace(d, place, band, [...new Set(holders)]);
      return tagCandidates(harvest.candidates, d.locator, band.start);
    },
    rulers: async (d) => placeRulers(d, await holdingPolities(d, place, band), band),
    name: async (d) => (await readEntity(d, place))?.label,
  });
}

async function readEntity(deps: RunDeps & Base, qid: Qid): Promise<WikidataEntity | undefined> {
  await fetchEntities(deps, [qid]);
  const stored = await deps.vault.get("wikidata", qid);
  return stored.status === "hit"
    ? parseEntity(JSON.parse(DECODER.decode(stored.bytes)))
    : undefined;
}

async function holdingPolities(
  deps: RunDeps & Base,
  place: Qid,
  band: Band,
): Promise<CliopatriaRow[]> {
  const entity = await readEntity(deps, place);
  const point = entity === undefined ? undefined : coordinates(entity);
  if (point === undefined) return [];
  return politiesHolding(deps.polities, point, band);
}

async function placeRulers(
  deps: RunDeps & Base,
  holding: CliopatriaRow[],
  band: Band,
): Promise<RulerRow[]> {
  const years = [band.start, Math.round((band.start + band.end) / 2) as Year, band.end];
  const rows: RulerRow[] = [];
  const seen = new Set<string>();
  for (const year of years) {
    for (const row of await rulersInYear(deps, holding, deps.locator, year)) {
      const key = `${row.polity.qid}:${row.ruler?.qid ?? "none"}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(row);
    }
  }
  return rows;
}

/**
 * One unit, end to end: harvest → scout → write → remove mechanism sentences → audit and repair
 * by a different model → blocks and rulers from data → compile. Every stage is one of the lane's
 * own modules; this function only sequences them and records what each did.
 */
async function runDossier(
  deps: RunDeps,
  spec: UnitSpec,
): Promise<{ dossier: unknown; report: RunReport; input: CompileInput }> {
  const unit = spec.unit;
  const base = { vault: deps.vault, http: deps.http, today: deps.today };
  const run = { ...deps, ...base };

  const checkpoint = deps.resume ?? {
    writer: reportedModel(deps.writer),
    ...(await draft(deps, spec, run)),
  };
  if (deps.resume === undefined) await deps.saveDrafts?.(checkpoint);
  const { candidates, plan, drafts, removed } = checkpoint;

  const audited = deps.preview === true ? null : await audit(deps, base, drafts);

  deps.log("blocks and rulers");
  const { blocks, evidence: blockEvidence } = await registerBlocks(
    base,
    plan.register,
    unitSpan(unit),
  );
  const rulers = await spec.rulers(run);
  const { images, refused } = await registerImages(base, plan.register);
  deps.log(
    `images: ${images.size} of ${plan.register.length} register items have one; ${refused} refused`,
  );

  const name = await spec.name?.(run);
  const input: CompileInput = {
    unit,
    ...(name === undefined ? {} : { name }),
    plan: {
      opening: plan.opening,
      chapters: plan.chapters.map((chapter) => ({
        dimension: chapter.dimension,
        featured: chapter.featured,
        told: chapter.threads.flatMap((thread) => thread.ids),
      })),
      curiosities: plan.curiosities,
      register: plan.register,
    },
    drafts: { chapters: drafts.chapters, inView: drafts.inView, register: drafts.register },
    candidates,
    blocks,
    images,
    rulers,
    evidence: {
      ...Object.fromEntries(
        Object.entries(drafts.evidence).map(([label, source]) => [
          label,
          { key: `${source.lang}:${source.title}`, source: "wikipedia" as const },
        ]),
      ),
      ...blockEvidence,
    },
    disclosure: {
      // Named from the models that ran, so a route change cannot leave the disclosure stale.
      writer: writerDisclosure(
        checkpoint.writer,
        audited === null ? null : reportedModel(deps.writer),
      ),
      audit:
        audited === null
          ? null
          : {
              auditor: modelName(reportedModel(deps.grader)),
              sentencesAudited: Math.max(1, audited.report.sentences - audited.report.ungraded),
              fusedPer100: Number(audited.report.fusedPer100.toFixed(1)),
            },
      translatedFrom: translatedFrom(drafts),
      generated: deps.today,
      build: deps.build,
    },
  };
  const compiled = await compileDossier({ vault: deps.vault }, input);

  const report: RunReport = {
    unit,
    candidates: candidates.length,
    chapters: drafts.chapters.length,
    registerNotes: drafts.register.length,
    mechanismSentencesRemoved: removed,
    audit: audited?.report ?? null,
    flagged: (audited?.verdicts ?? []).filter((verdict) => verdict.grade !== "supported"),
    compiled: compiled.ok
      ? { ok: true, notes: compiled.notes }
      : { ok: false, reasons: compiled.reasons },
  };
  return { dossier: compiled.ok ? compiled.dossier : null, report, input };
}

/**
 * Every sentence graded by a different model and repaired or dropped (I8). A grader or
 * writer outage stops the run instead of shipping what fail-closed drops would leave.
 */
export async function audit(
  deps: Pick<RunDeps, "grader" | "writer" | "log">,
  base: Base,
  drafts: Drafts,
): Promise<AuditResult> {
  deps.log("audit and repair");
  const evidenceText = await evidenceTexts(base, drafts);
  const audited = await auditAndRepair(
    {
      grader: deps.grader,
      writer: deps.writer,
      evidenceText: (label) => evidenceText.get(label) ?? "",
    },
    auditUnits(drafts),
  );
  deps.log(
    `audit: ${audited.report.sentences} sentences, ${audited.report.fusedPer100.toFixed(1)} fused/100, halt ${audited.report.halt}`,
  );
  // The run stops before compiling a dossier gutted by fail-closed drops, and resumes from
  // its saved drafts.
  if (auditOutage(audited.report)) {
    const cause = audited.verdicts.find(
      (verdict) => verdict.grade === "ungraded" || verdict.reason.includes("failed:"),
    )?.reason;
    throw new Error(
      `grader or writer unavailable: ${audited.report.ungraded} of ${audited.report.sentences} sentences ungraded and ${audited.report.repairsLost} repairs lost (${cause}); the drafts are saved, resume when both are back`,
    );
  }
  applyAudit(drafts, audited);
  return audited;
}

/**
 * Reader-facing names for the models a run reports. A model missing here stops the compile
 * rather than putting a route id on a page or naming the wrong model (I16).
 */
const MODEL_NAMES: Readonly<Record<string, string>> = {
  "openrouter/stealth/space-bunny-alpha": "Space Bunny (via OpenRouter)",
  "opencode-go/space-bunny": "Space Bunny (via OpenCode Go)",
  "opencode-go/deepseek-v4-pro": "DeepSeek v4 Pro",
  "opencode-go/beam-free": "Beam (via OpenCode Go)",
  "opencode-go/deepseek-v4.1-flash": "DeepSeek v4.1 Flash",
};

export function modelName(model: string): string {
  const name = MODEL_NAMES[model];
  if (name === undefined) throw new Error(`no disclosure name for model "${model}"`);
  return name;
}

function reportedModel(client: ChatClient): string {
  if (client.model === undefined) throw new Error("the disclosure needs each client's model id");
  return client.model;
}

/** The drafting model, and the repairing one when a resumed run repaired with another. */
export function writerDisclosure(drafter: string, repairer: string | null): string {
  const drafted = modelName(drafter);
  if (repairer === null || repairer === drafter) return drafted;
  return `${drafted}, with repairs by ${modelName(repairer)}`;
}

function unitSpan(unit: DossierUnit): { start: number; end: number } {
  if (unit.kind === "year") return { start: unit.year, end: unit.year };
  const band = bandById(unit.band);
  return { start: band.start, end: band.end };
}

/** Harvest → scout → write → remove mechanism sentences: the half of a run a checkpoint saves. */
async function draft(
  deps: RunDeps,
  spec: UnitSpec,
  run: RunDeps & Base,
): Promise<Omit<DraftCheckpoint, "writer">> {
  const unit = spec.unit;
  deps.log(`harvest ${JSON.stringify(unit)}`);
  const candidates = await spec.harvest(run);

  deps.log(`scout over ${candidates.length} candidates`);
  const plan = await runScout(deps.writer, unit, scoutIndex(candidates), DIMENSIONS);

  deps.log(`write ${plan.chapters.length} chapters and ${plan.register.length} register notes`);
  const drafts = await writeDrafts(
    { vault: deps.vault, http: deps.http, today: deps.today, client: deps.writer },
    unit,
    plan,
    deps.languages,
  );

  const removed = removeMechanismSentences(drafts);
  deps.log(`removed ${removed} sentences carrying mechanism language`);
  return { candidates, plan, drafts, removed };
}

/**
 * The writer is told never to talk about its evidence, and still does ("the evidence says"):
 * such a sentence is removed, never shipped. Returns how many were removed.
 */
export function removeMechanismSentences(drafts: Drafts): number {
  let removed = 0;
  const clean = (paragraphs: { text: string; evidence: string[] }[]) =>
    paragraphs
      .map((paragraph) => {
        const kept = splitSentences(paragraph.text).filter((sentence) => {
          const meta = mechanismReasons(sentence).length > 0;
          if (meta) removed += 1;
          return !meta;
        });
        return { ...paragraph, text: kept.join(" ") };
      })
      .filter((paragraph) => paragraph.text.trim() !== "");
  for (const chapter of drafts.chapters) chapter.paragraphs = clean(chapter.paragraphs);
  drafts.inView = clean(drafts.inView);
  for (const note of drafts.register) note.paragraphs = clean(note.paragraphs);
  return removed;
}

function auditUnits(drafts: Drafts): AuditUnit[] {
  return [
    { id: "inview", paragraphs: drafts.inView },
    ...drafts.chapters.map((chapter) => ({
      id: `chapter:${chapter.dimension}`,
      paragraphs: chapter.paragraphs,
    })),
    ...drafts.register.map((note) => ({ id: `note:${note.qid}`, paragraphs: note.paragraphs })),
  ];
}

function applyAudit(drafts: Drafts, audited: AuditResult): void {
  const byId = new Map(audited.units.map((unit) => [unit.id, unit.paragraphs]));
  drafts.inView = byId.get("inview") ?? [];
  for (const chapter of drafts.chapters) {
    chapter.paragraphs = byId.get(`chapter:${chapter.dimension}`) ?? [];
  }
  for (const note of drafts.register) note.paragraphs = byId.get(`note:${note.qid}`) ?? [];
}

/** The text behind every label the drafts cite, re-read from the vault-cached packets. */
async function evidenceTexts(
  base: { vault: Vault; http: HttpClient; today: string },
  drafts: Drafts,
): Promise<Map<string, string>> {
  const texts = new Map<string, string>();
  for (const [label, source] of Object.entries(drafts.evidence)) {
    const packet = await buildPacket(base, [{ qid: source.qid }], [source.lang]);
    const entry = packet.entries[0];
    if (entry !== undefined) texts.set(label, entry.text);
  }
  return texts;
}

function translatedFrom(drafts: Drafts): string[] {
  return [...new Set(Object.values(drafts.evidence).map((source) => source.lang))]
    .filter((lang) => lang !== "en")
    .sort();
}

/**
 * Each register item's Commons image (its best-ranked P18), pinned. The compiler decides which
 * entries show one; a file Commons cannot attribute or serve is left out and counted.
 */
export async function registerImages(
  base: { vault: Vault; http: HttpClient; today: string },
  register: readonly Qid[],
): Promise<{ images: CompileInput["images"]; refused: number }> {
  await fetchEntities(base, [...register]);
  const fileByQid = new Map<Qid, string>();
  for (const qid of register) {
    const stored = await base.vault.get("wikidata", qid);
    if (stored.status !== "hit") continue;
    const file = imageFile(parseEntity(JSON.parse(DECODER.decode(stored.bytes))));
    if (file !== undefined) fileByQid.set(qid, file);
  }
  const { images, refused } = await fetchCommonsImages(base, [...fileByQid.values()]);
  const byQid: CompileInput["images"] = new Map();
  for (const [qid, file] of fileByQid) {
    const image = images.get(file);
    if (image !== undefined) byQid.set(qid, image);
  }
  return { images: byQid, refused: refused.size };
}

/**
 * Specimen blocks from each register entry's infobox and Wikidata, with the evidence entry each
 * block cites: its label names the article pin it was read from, so the compile can find it.
 */
async function registerBlocks(
  base: { vault: Vault; http: HttpClient; today: string },
  register: Qid[],
  span: { start: number; end: number },
): Promise<{ blocks: Map<Qid, Block>; evidence: CompileInput["evidence"] }> {
  const blocks = new Map<Qid, Block>();
  const evidence: CompileInput["evidence"] = {};
  await fetchEntities(base, register);
  for (const qid of register) {
    const stored = await base.vault.get("wikidata", qid);
    if (stored.status !== "hit") continue;
    const entity = parseEntity(JSON.parse(DECODER.decode(stored.bytes)));
    if (!happensIn(entity, span)) continue;
    const title = entity.sitelinks.enwiki;
    if (title === undefined) continue;
    const article = await fetchArticle(base, "en", title);
    const page = await base.vault.get("wikipedia", article.pin.key);
    if (page.status !== "hit") continue;
    const infobox = readInfobox(JSON.parse(DECODER.decode(page.bytes)).html);
    const itemQids = ["P407", "P136", "P50"].flatMap((property) =>
      (entity.claims[property] ?? []).flatMap((statement) =>
        statement.value.kind === "item" ? [statement.value.qid] : [],
      ),
    );
    const labels = await fetchLabels(base, itemQids);
    const label = `wikipedia:${article.pin.key}`;
    const block = buildBlock(entity, infobox, label, () => undefined, labels);
    if (block === undefined) continue;
    blocks.set(qid, block);
    evidence[label] = { key: article.pin.key, source: "wikipedia" };
  }
  return { blocks, evidence };
}

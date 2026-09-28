import {
  type Block,
  DIMENSIONS,
  type DossierUnit,
  type Qid,
  type Year,
} from "@palimpsest/contracts";
import { type ChatClient, mechanismReasons, splitSentences } from "@palimpsest/llm";
import {
  buildBlock,
  fetchLabels,
  harvestYear,
  type RegionLocator,
  rulersInYear,
  tagCandidates,
} from "../graph";
import { buildPacket } from "../packets";
import {
  type AuditResult,
  type AuditUnit,
  auditAndRepair,
  type Drafts,
  runScout,
  scoutIndex,
  writeDrafts,
} from "../prose";
import {
  type CliopatriaRow,
  fetchArticle,
  fetchEntities,
  type HttpClient,
  parseEntity,
  readInfobox,
} from "../sources";
import type { Vault } from "../vault";
import { compileDossier } from "./dossier";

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
}

interface YearRunReport {
  year: Year;
  candidates: number;
  chapters: number;
  registerNotes: number;
  mechanismSentencesRemoved: number;
  audit: AuditResult["report"];
  compiled: { ok: true; notes: string[] } | { ok: false; reasons: string[] };
}

const DECODER = new TextDecoder();

/**
 * One year, end to end: harvest → tag → scout → write → remove mechanism sentences → audit and
 * repair by a different model → blocks and rulers from data → compile. Every stage is one of the
 * lane's own modules; this function only sequences them and records what each did.
 */
export async function runYearDossier(
  deps: RunDeps,
  year: Year,
): Promise<{ dossier: unknown; report: YearRunReport }> {
  const unit: DossierUnit = { kind: "year", year };
  const base = { vault: deps.vault, http: deps.http, today: deps.today };

  deps.log(`harvest ${year}`);
  const harvest = await harvestYear({ ...base, locator: deps.locator }, year);
  const candidates = tagCandidates(harvest.candidates, deps.locator, year);

  deps.log(`scout over ${candidates.length} candidates`);
  const plan = await runScout(deps.writer, unit, scoutIndex(candidates), DIMENSIONS);

  deps.log(`write ${plan.chapters.length} chapters and ${plan.register.length} register notes`);
  const drafts = await writeDrafts({ ...base, client: deps.writer }, unit, plan, deps.languages);

  const removed = removeMechanismSentences(drafts);
  deps.log(`removed ${removed} sentences carrying mechanism language`);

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
  applyAudit(drafts, audited);
  deps.log(
    `audit: ${audited.report.sentences} sentences, ${audited.report.fusedPer100.toFixed(1)} fused/100, halt ${audited.report.halt}`,
  );

  deps.log("blocks and rulers");
  const blocks = await registerBlocks(base, plan.register);
  const rulers = await rulersInYear(base, deps.polities, deps.locator, year);

  const compiled = await compileDossier(
    { vault: deps.vault },
    {
      unit,
      plan: {
        opening: plan.opening,
        chapters: plan.chapters.map((chapter) => ({
          dimension: chapter.dimension,
          featured: chapter.featured,
        })),
        curiosities: plan.curiosities,
        register: plan.register,
      },
      drafts: { chapters: drafts.chapters, inView: drafts.inView, register: drafts.register },
      candidates,
      blocks,
      rulers,
      evidence: Object.fromEntries(
        Object.entries(drafts.evidence).map(([label, source]) => [
          label,
          { key: `${source.lang}:${source.title}`, source: "wikipedia" as const },
        ]),
      ),
      disclosure: {
        writer: "Space Bunny (stealth/space-bunny-alpha)",
        audit: {
          auditor: "DeepSeek v4 Pro",
          sentencesAudited: Math.max(1, audited.report.sentences - audited.report.ungraded),
          fusedPer100: Number(audited.report.fusedPer100.toFixed(1)),
        },
        translatedFrom: translatedFrom(drafts),
        generated: deps.today,
        build: deps.build,
      },
    },
  );

  const report: YearRunReport = {
    year,
    candidates: candidates.length,
    chapters: drafts.chapters.length,
    registerNotes: drafts.register.length,
    mechanismSentencesRemoved: removed,
    audit: audited.report,
    compiled: compiled.ok
      ? { ok: true, notes: compiled.notes }
      : { ok: false, reasons: compiled.reasons },
  };
  return { dossier: compiled.ok ? compiled.dossier : null, report };
}

/**
 * The writer is told never to talk about its evidence, and still does ("the evidence says"):
 * such a sentence is removed, never shipped. Returns how many were removed.
 */
function removeMechanismSentences(drafts: Drafts): number {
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

/** A specimen block for each register entry whose kind and infobox earn one. */
async function registerBlocks(
  base: { vault: Vault; http: HttpClient; today: string },
  register: Qid[],
): Promise<Map<Qid, Block>> {
  const blocks = new Map<Qid, Block>();
  await fetchEntities(base, register);
  for (const qid of register) {
    const stored = await base.vault.get("wikidata", qid);
    if (stored.status !== "hit") continue;
    const entity = parseEntity(JSON.parse(DECODER.decode(stored.bytes)));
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
    const block = buildBlock(entity, infobox, `wikipedia:en:${title}`, () => undefined, labels);
    if (block !== undefined) blocks.set(qid, block);
  }
  return blocks;
}

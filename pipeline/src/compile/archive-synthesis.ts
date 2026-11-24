import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ArchiveContextPayloadSchema,
  type ArchivesIndex,
  ArchivesIndexSchema,
  classifyRegionFromCoords,
  EntityRecordSchema,
  formatYear,
  MUSEUM_PROVIDER_LABELS,
  type MuseumArtifact,
  type PostmarkDispatch,
  REGION_LABELS,
  toPassSlug,
} from "@atlas/schema";
import type { ParsedWikipediaArticle } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  resolveCleanWikiArticle,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";
import { extractEnWikiTitleFromUrl } from "./rabbit-holes.ts";

export const ARTIFACT_PASS_ID = "artifact.core";
export const POSTMARK_PASS_ID = "postmark.core";
export const ARCHIVE_PROMPT_VERSION = "archive-v1.0";

const DEFAULT_ARTIFACT_MODEL = "opencode-go/hy4-flash-free";
const DEFAULT_POSTMARK_MODEL = "opencode-go/deepseek-v4.1-flash";

interface ArchiveWorkItem<T> {
  raw: T;
  slug: string;
  bucket: string;
  priority: number;
  wp?: ParsedWikipediaArticle | undefined;
  wpCiteId?: string | undefined;
  allowedSourceIds: Set<string>;
  evidenceSha256: string;
  userPrompt: string;
}

const ARTIFACT_SYSTEM_PROMPT = `You write crisp, intriguing miniature stories about historical coins, metalwork, manuscripts, textiles, weapons, and ceramics for curious lay readers in Atlas of When.

MISSION:
Using ONLY the museum metadata and any accompanying historical encyclopedia notes, bring the object to life in plain, fluent English:
- "blurb": 45-235 chars. Tell the reader why this object existed in real human hands—trade routes, coin silver content, court vanity, warship timber, astronomical measurement, burial custom, or stubborn survival.
- "detail": OPTIONAL 30-260 chars. One concrete verified surprise from the supplied notes—exact metal/material, findspot, inscription line, royal patron, or irony of its preservation. OMIT if the supplied record gives no extra concrete detail beyond the blurb.

STYLE & HONESTY RULES:
- Write warmly and directly for smart non-specialists; explain craft or numismatic terms in plain words instead of catalog jargon.
- Zero staccato slogans, zero AI clichés ("testament", "tapestry", "vibrant", "complex web", "pivotal"), zero academic parentheticals like "Smith (2012)".
- Never refer to prompt containers ("the packet", "the archive records", "source dossier", "museum metadata shows"). State facts directly.
- Never invent measurements, rulers, dates, or findspots not present in the supplied notes. End every sentence cleanly on words and punctuation.
- Every ID in "citations" MUST match an exact string from "Allowed citation IDs".
- Return ONLY raw JSON: {"blurb": "...", "detail": "...", "citations": [...]}.`;

const POSTMARK_SYSTEM_PROMPT = `You introduce surviving historical letters in Atlas of When so readers feel the real person holding the pen.

MISSION:
Using ONLY the letter dateline, corridor, opening words ("incipit"), volume context, and any sender notes supplied, write a vivid human micro-story in fluent, natural English:
- "blurb": 45-235 chars. Capture what sits inside this letter—longing, grief, political danger, debt, gossip, war news, or restless curiosity—in plain, human language without summarizing like a dry index card.
- "detail": OPTIONAL 30-260 chars. Add one sharp factual detail from the sender notes or historical moment (who the recipient was, why the sender was in exile, camp, or transit, or what happened soon after). OMIT if the notes only show the letter itself.

STYLE & HONESTY RULES:
- Plain, evocative, fluent English—no scholarly abstractions, no staccato bullet style, no invented dialogue or facts outside the supplied text.
- Zero AI clichés ("testament", "tapestry", "vibrant", "complex web", "pivotal") and zero meta-prompt words ("the packet", "the archive records", "source dossier").
- Every ID in "citations" MUST appear verbatim in "Allowed citation IDs".
- Return ONLY raw JSON: {"blurb": "...", "detail": "...", "citations": [...]}.`;

function loadArchivesJson(rootDir: string): ArchivesIndex {
  const path = join(rootDir, "data/api/v1/archives.json");
  if (!existsSync(path)) {
    throw new Error(`Missing ${path}. Run "npm run seed" first.`);
  }
  return ArchivesIndexSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

async function resolveArtifactWiki(
  vault: Vault,
  rootDir: string,
  artifact: MuseumArtifact,
): Promise<ParsedWikipediaArticle | undefined> {
  if (artifact.entitySlug) {
    const entPath = join(rootDir, "data/api/v1/entities", `${artifact.entitySlug}.json`);
    if (existsSync(entPath)) {
      const entity = EntityRecordSchema.safeParse(JSON.parse(readFileSync(entPath, "utf8")));
      if (entity.success) {
        const title = extractEnWikiTitleFromUrl(entity.data.wikipediaUrl);
        if (title) {
          const article = await resolveCleanWikiArticle(vault, title);
          if (article) return article;
        }
      }
    }
  }
  return resolveCleanWikiArticle(vault, artifact.creatorOrCulture);
}

function scoreArtifact(a: MuseumArtifact): number {
  const numismatic = a.kind === "mint" || a.kind === "hoard" ? 30 : 12;
  return numismatic + (a.dossierSlug ? 10 : 0) + (a.entitySlug ? 8 : 0) + (a.media ? 6 : 0);
}

function buildArtifactPrompt(
  a: MuseumArtifact,
  wp: ParsedWikipediaArticle | undefined,
  allowedSourceIds: ReadonlySet<string>,
): string {
  const wikiLines = wp
    ? [
        `Related background article: ${wp.title}`,
        ...(wp.leadSummary ? [`Summary: ${wp.leadSummary}`] : []),
        ...collectArticleSectionSlices(wp, 3200).map((s) => `${s.heading}: ${s.body}`),
      ]
    : ["Background article: unavailable (stick strictly to object details below)."];
  return [
    `MUSEUM / MINT RECORD:`,
    `Title: ${a.title}`,
    `Kind: ${a.kind} · Collection: ${MUSEUM_PROVIDER_LABELS[a.provider]} (${a.repository})`,
    `Creator / Culture: ${a.creatorOrCulture}`,
    `Date: ${a.dateLabel} (focal ~${formatYear(a.focalYear)})`,
    `Place: ${a.origin.name} (${REGION_LABELS[a.region]})`,
    `Medium: ${a.medium}`,
    `Catalog note: ${a.description}`,
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

function buildPostmarkPrompt(
  d: PostmarkDispatch,
  wp: ParsedWikipediaArticle | undefined,
  allowedSourceIds: ReadonlySet<string>,
): string {
  const wikiLines = wp
    ? [
        `Sender biography article: ${wp.title}`,
        ...(wp.leadSummary ? [`Summary: ${wp.leadSummary}`] : []),
        ...wp.leadParagraphs.slice(0, 2).map((p) => p.text),
      ]
    : ["Sender biography: unavailable (ground detail strictly in letter fields below)."];
  const route = d.destination ? `${d.origin.name} -> ${d.destination.name}` : `${d.origin.name}`;
  return [
    `HISTORICAL LETTER RECORD:`,
    `Sender: ${d.sender}`,
    ...(d.recipient ? [`Recipient: ${d.recipient}`] : []),
    `Dateline: ${d.dateline} (${formatYear(d.year)})`,
    `Route: ${route}`,
    `Published in: ${d.volumeTitle}`,
    `Opening words: "${d.incipit}"`,
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

function sha256Hex(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function prepareArtifactItems(
  archives: ArchivesIndex,
  vault: Vault,
  rootDir: string,
): Promise<Array<ArchiveWorkItem<MuseumArtifact>>> {
  const items: Array<ArchiveWorkItem<MuseumArtifact>> = [];
  for (const raw of archives.museumArtifacts) {
    const slug = toPassSlug(raw.id);
    const wp = await resolveArtifactWiki(vault, rootDir, raw);
    const wpCiteId = wp ? `wp-${slug.slice(0, 24)}` : undefined;
    const allowedSourceIds = new Set([raw.citationId, ...(wpCiteId ? [wpCiteId] : [])]);
    items.push({
      raw,
      slug,
      bucket: raw.region,
      priority: scoreArtifact(raw),
      wp,
      wpCiteId,
      allowedSourceIds,
      evidenceSha256: sha256Hex({
        v: ARCHIVE_PROMPT_VERSION,
        id: raw.id,
        title: raw.title,
        desc: raw.description,
        wp: wp?.title ?? null,
      }),
      userPrompt: buildArtifactPrompt(raw, wp, allowedSourceIds),
    });
  }
  return items;
}

async function preparePostmarkItems(
  archives: ArchivesIndex,
  vault: Vault,
): Promise<Array<ArchiveWorkItem<PostmarkDispatch>>> {
  const items: Array<ArchiveWorkItem<PostmarkDispatch>> = [];
  for (const raw of archives.postmarkDispatches) {
    const slug = toPassSlug(raw.id);
    const wp = await resolveCleanWikiArticle(vault, raw.sender);
    const wpCiteId = wp ? `wp-${slug.slice(0, 24)}` : undefined;
    const allowedSourceIds = new Set([raw.citationId, ...(wpCiteId ? [wpCiteId] : [])]);
    items.push({
      raw,
      slug,
      bucket: classifyRegionFromCoords(raw.origin.coords),
      priority: (raw.destination ? 20 : 8) + (raw.dossierSlug ? 12 : 0),
      wp,
      wpCiteId,
      allowedSourceIds,
      evidenceSha256: sha256Hex({
        v: ARCHIVE_PROMPT_VERSION,
        id: raw.id,
        sender: raw.sender,
        incipit: raw.incipit,
        wp: wp?.title ?? null,
      }),
      userPrompt: buildPostmarkPrompt(raw, wp, allowedSourceIds),
    });
  }
  return items;
}

async function runArchiveBatch<T>(cfg: {
  passId: string;
  domain: "material" | "mind";
  systemPrompt: string;
  repairHint: string;
  defaultModel: string;
  opts: BatchPassOptions;
  loadItems: (
    archives: ArchivesIndex,
    vault: Vault,
    rootDir: string,
  ) => Promise<ArchiveWorkItem<T>[]>;
}): Promise<{ synthesized: number; skipped: number; failed: string[]; estimatedUsd: number }> {
  const rootDir = cfg.opts.rootDir ?? process.cwd();
  const models = createModelSelector(cfg.opts, cfg.defaultModel);
  const reasoningEffort = cfg.opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(6, cfg.opts.concurrency ?? 3));
  const maxUsd = cfg.opts.maxUsd ?? 0.5;
  const archives = loadArchivesJson(rootDir);
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const allItems = await cfg.loadItems(archives, vault, rootDir);
    const selected = selectBalancedBatch(allItems, cfg.opts, {
      getSlug: (item) => item.slug,
      score: (item) => item.priority,
      getBucket: (item) => item.bucket,
      label: cfg.passId,
    });
    const queue: ArchiveWorkItem<T>[] = [];
    let skipped = 0;
    for (const item of selected) {
      const existing = await vault.getEnrichmentPass("archive", item.slug, cfg.passId);
      const fresh =
        !cfg.opts.force &&
        existing?.evidenceSha256 === item.evidenceSha256 &&
        existing.promptVersion === ARCHIVE_PROMPT_VERSION;
      if (fresh) skipped += 1;
      else queue.push(item);
    }

    if (cfg.opts.dryRun || queue.length === 0) {
      console.log(
        `Pass "${cfg.passId}"${cfg.opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${cfg.passId}" [${ARCHIVE_PROMPT_VERSION}] -> ${models.summary}: running ${queue.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.slug,
          targetKind: "archive",
          passId: cfg.passId,
          domain: cfg.domain,
          promptVersion: ARCHIVE_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.wp ? "medium" : "sparse",
          allowedSourceIds: item.allowedSourceIds,
          payloadSchema: ArchiveContextPayloadSchema,
          systemPrompt: cfg.systemPrompt,
          userPrompt: item.userPrompt,
          repairHint: cfg.repairHint,
          ...picked,
          reasoningEffort,
          maxTokens: 1100,
          temperature: 0.45,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(cfg.passId, skipped, state);
  } finally {
    vault.close();
  }
}

/** Synthesize lay-readable artifact & coin stories (`artifact.core`) from museum metadata + Vault articles. */
export async function runSynthesizeArtifacts(opts: BatchPassOptions = {}) {
  return runArchiveBatch({
    passId: ARTIFACT_PASS_ID,
    domain: "material",
    systemPrompt: ARTIFACT_SYSTEM_PROMPT,
    repairHint:
      "Return valid JSON matching {blurb (35-260 chars), optional detail (25-280 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
    defaultModel: DEFAULT_ARTIFACT_MODEL,
    opts,
    loadItems: prepareArtifactItems,
  });
}

/** Synthesize human stories behind historical dispatches (`postmark.core`) from Paper Lanterns + Vault bios. */
export async function runSynthesizePostmarks(opts: BatchPassOptions = {}) {
  return runArchiveBatch({
    passId: POSTMARK_PASS_ID,
    domain: "mind",
    systemPrompt: POSTMARK_SYSTEM_PROMPT,
    repairHint:
      "Return valid JSON matching {blurb (35-260 chars), optional detail (25-280 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
    defaultModel: DEFAULT_POSTMARK_MODEL,
    opts,
    loadItems: (archives, vault) => preparePostmarkItems(archives, vault),
  });
}

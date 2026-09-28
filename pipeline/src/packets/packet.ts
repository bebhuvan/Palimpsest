import type { Qid } from "@palimpsest/contracts";
import { z } from "zod";
import {
  type Article,
  extractArticle,
  fetchArticle,
  fetchEntities,
  type HttpClient,
  parseEntity,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";

/** One article's full text, as the writer reads it: tagged with the candidate it evidences. */
export interface PacketEntry {
  label: string;
  qid: Qid;
  lang: string;
  title: string;
  revision: string;
  text: string;
}

/** The measured richness of a packet: what a writer is actually handed, and what it lacks. */
export interface Packet {
  entries: PacketEntry[];
  stats: {
    chars: number;
    entries: number;
    languages: Record<string, number>;
    /** Characters per candidate, including candidates that contributed no article (0). */
    perCandidate: Record<Qid, number>;
  };
  missing: { qid: Qid; lang: string; reason: string }[];
}

interface PacketDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

interface CandidateRef {
  qid: Qid;
}

const DECODER = new TextDecoder();

const ArticlePageSchema = z.looseObject({ html: z.string() });

type Item = Article["sections"][number]["items"][number];

/**
 * The evidence a dossier cell needs, fetched whole (BUILD_PLAN §6.6): for every candidate, the
 * full article in each requested language its pinned entity links to, never a snippet and never
 * truncated. Models cite entries by their short label, so the packet hands out `e1`-`eN` rather
 * than checksums they corrupt. A gap is named in `missing`, so a thin packet is visible rather
 * than mistaken for a full one.
 */
export async function buildPacket(
  deps: PacketDeps,
  candidates: CandidateRef[],
  languages: string[],
): Promise<Packet> {
  const { entities, deleted } = await readCandidateEntities(deps, candidates);
  const uniqueLanguages = [...new Set(languages)];
  const entries: PacketEntry[] = [];
  const missing: Packet["missing"] = [];
  const languageCounts: Record<string, number> = {};
  const perCandidate: Record<Qid, number> = {};
  for (const { qid } of candidates) perCandidate[qid] = 0;

  for (const { qid } of candidates) {
    for (const lang of uniqueLanguages) {
      const outcome = await readEvidence(deps, qid, lang, entities, deleted);
      if ("reason" in outcome) {
        missing.push({ qid, lang, reason: outcome.reason });
        continue;
      }
      entries.push({ label: `e${entries.length + 1}`, qid, lang, ...outcome });
      languageCounts[lang] = (languageCounts[lang] ?? 0) + 1;
      perCandidate[qid] = (perCandidate[qid] ?? 0) + outcome.text.length;
    }
  }

  return {
    entries,
    stats: {
      chars: entries.reduce((total, entry) => total + entry.text.length, 0),
      entries: entries.length,
      languages: languageCounts,
      perCandidate,
    },
    missing,
  };
}

/** One candidate's article in one language, or the reason the packet has a gap there. */
async function readEvidence(
  deps: PacketDeps,
  qid: Qid,
  lang: string,
  entities: Map<Qid, WikidataEntity>,
  deleted: Set<Qid>,
): Promise<RenderedArticle | { reason: string }> {
  if (deleted.has(qid)) return { reason: "deleted" };
  const sitelink = entities.get(qid)?.sitelinks[`${lang}wiki`];
  if (sitelink === undefined) return { reason: "no-article" };
  let rendered: RenderedArticle;
  try {
    rendered = await readArticle(deps, lang, sitelink);
  } catch (error) {
    return { reason: describeError(error) };
  }
  // An article whose sections are all scaffolding carries no evidence: report the gap.
  return rendered.text.trim() === "" ? { reason: "no-text" } : rendered;
}

/**
 * The pinned entity of each candidate, keyed by the QID asked for so a merged item is read under
 * the target it now redirects to. Candidates come from the harvest, so reading is a cache hit.
 */
async function readCandidateEntities(
  deps: PacketDeps,
  candidates: CandidateRef[],
): Promise<{ entities: Map<Qid, WikidataEntity>; deleted: Set<Qid> }> {
  const requested = [...new Set(candidates.map((candidate) => candidate.qid))];
  const fetched = await fetchEntities(deps, requested);
  const deleted = new Set(fetched.missing);
  const entities = new Map<Qid, WikidataEntity>();
  for (const qid of requested) {
    if (deleted.has(qid)) continue;
    const stored = await deps.vault.get("wikidata", fetched.redirects[qid] ?? qid);
    if (stored.status !== "hit") {
      throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetchEntities`);
    }
    const raw: unknown = JSON.parse(DECODER.decode(stored.bytes));
    entities.set(qid, parseEntity(raw));
  }
  return { entities, deleted };
}

interface RenderedArticle {
  title: string;
  revision: string;
  text: string;
}

async function readArticle(
  deps: PacketDeps,
  lang: string,
  title: string,
): Promise<RenderedArticle> {
  const fetched = await fetchArticle(deps, lang, title);
  const stored = await deps.vault.get("wikipedia", fetched.pin.key);
  if (stored.status !== "hit") {
    throw new Error(`vault holds no pinned Wikipedia page ${fetched.pin.key} after fetch`);
  }
  const page = ArticlePageSchema.safeParse(JSON.parse(DECODER.decode(stored.bytes)));
  if (!page.success) {
    throw new Error(`Wikipedia page ${fetched.pin.key} carries no html: ${page.error.message}`);
  }
  return {
    title: fetched.resolvedTitle,
    revision: fetched.pin.revision,
    text: renderArticle(extractArticle(page.data.html)),
  };
}

/**
 * The article as plain text: a heading line per kept section (the lead has none), its paragraphs,
 * then its list items. An item carries its ancestors' text joined with " › ", so the date or hedge
 * a parent states travels with the fact it qualifies instead of being stranded above it.
 */
function renderArticle(article: Article): string {
  const lines: string[] = [];
  for (const section of article.sections) {
    if (section.heading !== null) lines.push(`## ${section.heading}`);
    for (const paragraph of section.paragraphs) lines.push(paragraph.text);
    section.items.forEach((item, index) => {
      lines.push([...ancestorContext(section.items, index), item.text].join(" › "));
    });
  }
  return lines.join("\n");
}

/** Every ancestor item's text, outermost first, by walking the extractor's parent chain. */
function ancestorContext(items: Item[], index: number): string[] {
  const context: string[] = [];
  let parent = items[index]?.parent ?? null;
  while (parent !== null) {
    const ancestor = items[parent];
    if (ancestor === undefined) break;
    context.push(ancestor.text);
    parent = ancestor.parent;
  }
  return context.reverse();
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

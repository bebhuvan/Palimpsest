import { type Qid, QidSchema } from "@palimpsest/contracts";
import { z } from "zod";
import type { HttpClient } from "./http";
import { requireWikipediaLanguage } from "./wikipedia-fetch";

const BATCH_SIZE = 50;
// MediaWiki resolves a title through at most one hop per map: normalization, then script
// conversion, then redirects. A chain that needs more is cyclic or malformed.
const MAX_RESOLUTION_HOPS = 3;
const DECODER = new TextDecoder();

const PairSchema = z.object({ from: z.string(), to: z.string() });

const PageSchema = z.looseObject({
  title: z.string(),
  missing: z.literal(true).optional(),
  lastrevid: z.number().int().optional(),
  length: z.number().int().optional(),
  pageid: z.number().int().optional(),
  invalid: z.literal(true).optional(),
  invalidreason: z.string().optional(),
  pageprops: z
    .object({ wikibase_item: QidSchema.optional(), disambiguation: z.string().optional() })
    .optional(),
});

const QuerySchema = z.looseObject({
  normalized: z.array(PairSchema).optional(),
  converted: z.array(PairSchema).optional(),
  redirects: z.array(PairSchema).optional(),
  pages: z.array(PageSchema).optional(),
});

const ResponseSchema = z.looseObject({
  batchcomplete: z.unknown().optional(),
  continue: z.unknown().optional(),
  error: z.looseObject({ code: z.string(), info: z.string().optional() }).optional(),
  query: QuerySchema.optional(),
});

type Page = z.infer<typeof PageSchema>;
type Response = z.infer<typeof ResponseSchema>;

/**
 * One requested title's outcome: a Wikidata item, a missing page, or a page with no item. A
 * disambiguation page still has an item, so the flag says the title names no single thing.
 */
export type TitleResolution =
  | {
      status: "found";
      qid: Qid;
      title: string;
      length: number;
      revision: number;
      disambiguation: boolean;
    }
  | { status: "missing" }
  | { status: "no-item" };

interface ResolveTitlesDeps {
  http: HttpClient;
}

/**
 * Resolve up to 50 Wikipedia titles per batched MediaWiki query into Wikidata QIDs, keyed by
 * each requested title. The response carries the article length (a prominence signal) with the
 * QID, so one call answers identity and salience together; nothing is cached here.
 */
export async function resolveTitles(
  deps: ResolveTitlesDeps,
  lang: string,
  titles: string[],
): Promise<Map<string, TitleResolution>> {
  requireWikipediaLanguage(lang);
  const unique = [...new Set(titles)];
  const resolutions = new Map<string, TitleResolution>();
  for (let start = 0; start < unique.length; start += BATCH_SIZE) {
    const batch = unique.slice(start, start + BATCH_SIZE);
    const response = await fetchBatch(deps, lang, batch);
    applyBatch(batch, response, resolutions);
  }
  return resolutions;
}

async function fetchBatch(
  deps: ResolveTitlesDeps,
  lang: string,
  batch: string[],
): Promise<Response> {
  const url = apiUrl(lang, batch);
  const first = batch[0] ?? "";
  const last = batch[batch.length - 1] ?? "";
  const bytes = await deps.http.getBytes(url);
  let response: Response;
  try {
    response = ResponseSchema.parse(JSON.parse(DECODER.decode(bytes)));
  } catch (error) {
    throw new Error(
      `Wikipedia query ${lang} titles ${first}..${last} failed to parse from ${url}: ${describeError(error)}`,
    );
  }
  if (response.error !== undefined) {
    throw new Error(
      `Wikipedia query ${lang} titles ${first}..${last} failed: ${response.error.code} ${response.error.info ?? ""} (${url})`,
    );
  }
  if (response.batchcomplete === undefined || response.continue !== undefined) {
    throw new Error(
      `Wikipedia query ${lang} titles ${first}..${last} returned a partial answer from ${url}`,
    );
  }
  return response;
}

function applyBatch(
  batch: string[],
  response: Response,
  resolutions: Map<string, TitleResolution>,
): void {
  const query = response.query ?? {};
  const pages = new Map((query.pages ?? []).map((page) => [page.title, page]));
  const maps = [toMap(query.normalized), toMap(query.converted), toMap(query.redirects)];
  for (const requested of batch) {
    const resolved = resolveChain(requested, maps);
    const page = pages.get(resolved);
    if (page === undefined) {
      throw new Error(
        `Wikipedia response did not account for requested title "${requested}" (resolved to "${resolved}")`,
      );
    }
    resolutions.set(requested, toResolution(page));
  }
}

// The maps are chained in the order MediaWiki resolves a title; seen guards a cycle, and the
// hop cap refuses a response whose chain is longer than the three maps can represent.
function resolveChain(requested: string, maps: readonly Map<string, string>[]): string {
  const step = (title: string): string | undefined =>
    maps.map((map) => map.get(title)).find((next) => next !== undefined);
  let current = requested;
  const seen = new Set([current]);
  for (let hop = 0; hop < MAX_RESOLUTION_HOPS; hop += 1) {
    const next = step(current);
    if (next === undefined) return current;
    if (seen.has(next)) {
      throw new Error(`Wikipedia title "${requested}" is in a redirect cycle`);
    }
    seen.add(next);
    current = next;
  }
  if (step(current) !== undefined) {
    throw new Error(
      `Wikipedia title "${requested}" resolves through a chain longer than ${MAX_RESOLUTION_HOPS} hops`,
    );
  }
  return current;
}

function toResolution(page: Page): TitleResolution {
  if (page.invalid === true) {
    throw new Error(
      `Wikipedia title "${page.title}" is invalid: ${page.invalidreason ?? "no reason given"}`,
    );
  }
  if (page.missing === true) return { status: "missing" };
  // Only a page id proves the page exists; any other shape is one we do not understand.
  if (page.pageid === undefined) {
    throw new Error(`Wikipedia page "${page.title}" is neither missing nor has a page id`);
  }
  const qid = page.pageprops?.wikibase_item;
  if (qid === undefined) return { status: "no-item" };
  if (page.length === undefined || page.lastrevid === undefined) {
    throw new Error(`Wikipedia page "${page.title}" has a wikibase_item but no length or revision`);
  }
  return {
    status: "found",
    qid,
    title: page.title,
    length: page.length,
    revision: page.lastrevid,
    disambiguation: page.pageprops?.disambiguation !== undefined,
  };
}

function toMap(pairs: { from: string; to: string }[] | undefined): Map<string, string> {
  return new Map((pairs ?? []).map((pair) => [pair.from, pair.to]));
}

function apiUrl(lang: string, titles: string[]): string {
  const encoded = titles.map((title) => encodeURIComponent(title)).join("|");
  return (
    `https://${lang}.wikipedia.org/w/api.php` +
    "?action=query&prop=pageprops|info&ppprop=wikibase_item|disambiguation&redirects=1&converttitles=1" +
    `&format=json&formatversion=2&titles=${encoded}`
  );
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

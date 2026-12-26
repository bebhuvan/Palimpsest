import type { Qid } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { parseWikidataEntity } from "./wikidata.ts";

const USER_AGENT = "Palimpsest/3.0 (https://palimpsest.world)";
const ENCODER = new TextEncoder();
const WIKIMEDIA_REQUEST_GAP_MS = 220;

interface ParseApiResponse {
  error?: { code?: string; info?: string };
  parse?: { title?: string; revid?: number; text?: { "*"?: string } };
}

interface ParseHarvestOpts {
  source: "wikisource" | "wikiquote";
  host: string;
  gapMs: number;
  vaultKey?: string | undefined;
  validate: (bytes: Uint8Array) => string | undefined;
}

async function harvestSingleParsePage(
  vault: Vault,
  title: string,
  today: string,
  opts: ParseHarvestOpts,
): Promise<"pinned" | "skipped" | string> {
  const key = opts.vaultKey ?? title;
  if ((await vault.get(opts.source, key)).status === "hit") return "skipped";
  await sleep(opts.gapMs);
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  const apiUrl = `https://${opts.host}/w/api.php?action=parse&page=${enc}&prop=text|revid|displaytitle&redirects=1&format=json`;
  try {
    const data = (await fetchWikimediaJson(apiUrl)) as ParseApiResponse;
    const html = data.parse?.text?.["*"];
    const resolvedTitle = data.parse?.title ?? title;
    const revid = data.parse?.revid ?? 1;
    if (data.error || typeof html !== "string" || html.trim() === "") {
      return `${title}: ${data.error?.info ?? "empty parse output"}`;
    }
    const url = `https://${opts.host}/w/index.php?title=${encodeURIComponent(resolvedTitle.replace(/ /g, "_"))}&oldid=${revid}`;
    const bytes = ENCODER.encode(JSON.stringify({ title: resolvedTitle, revid, url, html }));
    const invalidReason = opts.validate(bytes);
    if (invalidReason) return `${title}: ${invalidReason}`;
    await vault.put(
      {
        source: opts.source,
        key,
        revision: String(revid),
        retrieved: today,
        licence: "CC-BY-SA-4.0",
      },
      bytes,
    );
    return "pinned";
  } catch (error) {
    return `${title}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export async function harvestWikimediaParsePages(
  vault: Vault,
  titles: readonly string[],
  opts: ParseHarvestOpts,
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  const summary = { pinned: 0, skipped: 0, failed: [] as string[] };
  for (const title of titles) {
    const status = await harvestSingleParsePage(vault, title, today, opts);
    if (status === "pinned") summary.pinned += 1;
    else if (status === "skipped") summary.skipped += 1;
    else summary.failed.push(status);
  }
  return summary;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryWaitMs(res: Response, attempt: number): number {
  const retryAfter = Number(res.headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, 30000);
  return 1500 * 2 ** attempt;
}

export async function fetchWithRetry(url: string): Promise<Response> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status !== 429 && res.status < 500) return res;
    if (attempt < 3) {
      const wait = retryWaitMs(res, attempt);
      // A 429 means the whole client is over its minute; hold every worker, not just this one.
      if (res.status === 429) nextPageSlot = Math.max(nextPageSlot, Date.now() + wait);
      await sleep(wait);
    } else return res;
  }
  throw new Error(`Exhausted retries fetching ${url}`);
}

export async function fetchWikimediaJson(url: string): Promise<unknown> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetchWithRetry(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
    const text = await res.text();
    if (text.trimStart().startsWith("{")) return JSON.parse(text);
    if (attempt < 3) await sleep(2000 * 2 ** attempt);
  }
  throw new Error(`Non-JSON response fetching ${url}`);
}

async function fetchWikimediaEntityBatch(
  vault: Vault,
  qids: readonly Qid[],
  today: string,
): Promise<{ pinned: number; skipped: number }> {
  const missing: Qid[] = [];
  for (const qid of qids) {
    if ((await vault.get("wikidata", qid)).status !== "hit") missing.push(qid);
  }
  let pinned = 0;
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    await sleep(WIKIMEDIA_REQUEST_GAP_MS);
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${batch.join("|")}&format=json`;
    const data = (await fetchWikimediaJson(url)) as {
      entities?: Record<string, { id?: string; lastrevid?: number }>;
    };
    for (const qid of batch) {
      const entity = data.entities?.[qid];
      if (!entity?.id) continue;
      await vault.put(
        {
          source: "wikidata",
          key: qid,
          revision: String(entity.lastrevid ?? 1),
          retrieved: today,
          licence: "CC0-1.0",
        },
        ENCODER.encode(JSON.stringify(entity)),
      );
      pinned += 1;
    }
  }
  return { pinned, skipped: qids.length - missing.length };
}

/**
 * Wikimedia allows a compliant unauthenticated bot 200 requests a minute across its APIs (2026
 * limits, mediawiki.org/wiki/Wikimedia_APIs/Rate_limits). Page fetches start at most one per
 * 330 ms process-wide (~180/min), whatever the worker count, so a harvest runs at the limit
 * instead of spending its time in 429 back-off.
 */
const WIKIPEDIA_PAGE_GAP_MS = 330;
let nextPageSlot = 0;

async function wikipediaPageSlot(): Promise<void> {
  const now = Date.now();
  const slot = Math.max(now, nextPageSlot);
  nextPageSlot = slot + WIKIPEDIA_PAGE_GAP_MS;
  if (slot > now) await sleep(slot - now);
}

const ENTITY_RE = /&(?:amp|quot|#0?39|lt|gt);/g;
const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&#39;": "'",
  "&#039;": "'",
  "&lt;": "<",
  "&gt;": ">",
};

/**
 * The revision and title of a Parsoid page, read from the response itself so one request
 * suffices: the ETag is `W/"<revision>/<render id>"`, and the document's `about` names
 * `Special:Redirect/revision/<revision>`. Returns null rather than guess a revision.
 * @internal exported for tests
 */
export function parsoidPageMeta(
  etag: string | null,
  html: string,
): { title: string; revision: number } | null {
  const fromEtag = etag?.match(/^(?:W\/)?"(\d+)\//)?.[1];
  const fromAbout = html.slice(0, 4000).match(/Special:Redirect\/revision\/(\d+)/)?.[1];
  const revision = Number(fromEtag ?? fromAbout);
  const title = html
    .slice(0, 4000)
    .match(/<title>([^<]+)<\/title>/)?.[1]
    ?.replace(ENTITY_RE, (e) => ENTITIES[e] ?? e)
    .trim();
  if (!Number.isSafeInteger(revision) || revision <= 0 || !title) return null;
  return { title, revision };
}

export async function fetchWikipediaPage(
  vault: Vault,
  lang: string,
  title: string,
  today: string,
): Promise<"pinned" | "skipped" | "failed"> {
  const key = `${lang}:${title}`;
  if ((await vault.get("wikipedia", key)).status === "hit") return "skipped";
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  await wikipediaPageSlot();
  const htmlRes = await fetchWithRetry(
    `https://${lang}.wikipedia.org/w/rest.php/v1/page/${enc}/html`,
  );
  if (!htmlRes.ok) return "failed";
  const html = await htmlRes.text();
  const meta = parsoidPageMeta(htmlRes.headers.get("etag"), html);
  if (!meta) return "failed";
  const payload = { title: meta.title, latest: { id: meta.revision }, html };
  await vault.put(
    {
      source: "wikipedia",
      key,
      revision: String(meta.revision),
      retrieved: today,
      licence: "CC-BY-SA-4.0",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
  return "pinned";
}

/** Harvest missing Wikidata entities (in 50-QID batches) into the SHA-256 Vault. */
export async function fetchWikidataQidsIntoVault(
  vault: Vault,
  qids: readonly Qid[],
): Promise<{ pinned: number; skipped: number }> {
  const unique = [...new Set(qids)];
  const today = new Date().toISOString().slice(0, 10);
  return fetchWikimediaEntityBatch(vault, unique, today);
}

function logWikiProgress(
  done: number,
  total: number,
  summary: { pinned: number; skipped: number; failed: string[] },
): void {
  if (total < 25) return;
  if (done % 25 !== 0 && done !== total) return;
  console.log(
    `  wiki harvest: ${done}/${total} (pinned=${summary.pinned}, skipped=${summary.skipped}, failed=${summary.failed.length})`,
  );
}

/** Harvest missing Wikipedia articles by exact title, tolerating per-title HTTP 404/network errors. */
export async function fetchWikipediaTitlesIntoVault(
  vault: Vault,
  titles: readonly string[],
  lang = "en",
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  const unique = [...new Set(titles.map((t) => t.trim()).filter(Boolean))];
  const summary = { pinned: 0, skipped: 0, failed: [] as string[] };
  for (const [idx, title] of unique.entries()) {
    try {
      const status = await fetchWikipediaPage(vault, lang, title, today);
      if (status === "pinned") summary.pinned += 1;
      else if (status === "skipped") summary.skipped += 1;
      else summary.failed.push(`${title}: empty or non-OK HTML response`);
    } catch (error) {
      summary.failed.push(`${title}: ${error instanceof Error ? error.message : String(error)}`);
    }
    logWikiProgress(idx + 1, unique.length, summary);
  }
  return summary;
}

async function harvestQidLangPages(
  vault: Vault,
  qid: Qid,
  langs: readonly string[],
  today: string,
): Promise<number> {
  const hit = await vault.get("wikidata", qid);
  if (hit.status !== "hit") return 0;
  const entity = parseWikidataEntity(hit.bytes);
  let harvested = 0;
  for (const lang of langs) {
    const title = entity.sitelinks[`${lang}wiki`];
    if (!title) continue;
    try {
      const status = await fetchWikipediaPage(vault, lang, title, today);
      if (status === "pinned") harvested += 1;
    } catch (error) {
      console.warn(
        `  wiki harvest skip ${qid} (${lang}:${title}): ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  return harvested;
}

/**
 * Explicitly harvest & SHA-256-pin Wikidata entities, linked multilingual Wikipedia pages,
 * and Commons P18 metadata into `data/vault` on demand (never run automatically during offline `seed`).
 */
export async function harvestQidsIntoVault(
  vault: Vault,
  qids: readonly Qid[],
  langs: readonly string[] = ["en"],
): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  await fetchWikimediaEntityBatch(vault, qids, today);
  let harvested = 0;

  for (const [idx, qid] of qids.entries()) {
    harvested += await harvestQidLangPages(vault, qid, langs, today);
    if (qids.length >= 25 && ((idx + 1) % 25 === 0 || idx + 1 === qids.length)) {
      console.log(`  qid harvest: ${idx + 1}/${qids.length} (newly pinned=${harvested})`);
    }
  }
  return harvested;
}

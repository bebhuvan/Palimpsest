import type { Qid } from "@atlas/schema";
import type { Vault } from "../vault/index.ts";
import { parseWikidataEntity } from "./wikidata.ts";

const USER_AGENT = "AtlasOfWhen/3.0 (historical-atlas; static-offline-builder)";
const ENCODER = new TextEncoder();
const WIKIMEDIA_REQUEST_GAP_MS = 220;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryWaitMs(res: Response, attempt: number): number {
  const retryAfter = Number(res.headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, 30000);
  return 1500 * 2 ** attempt;
}

async function fetchWithRetry(url: string): Promise<Response> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status !== 429 && res.status < 500) return res;
    if (attempt < 3) await sleep(retryWaitMs(res, attempt));
    else return res;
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
): Promise<void> {
  const missing: Qid[] = [];
  for (const qid of qids) {
    if ((await vault.get("wikidata", qid)).status !== "hit") missing.push(qid);
  }
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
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
    }
  }
}

async function fetchWikipediaPage(
  vault: Vault,
  lang: string,
  title: string,
  today: string,
): Promise<void> {
  const key = `${lang}:${title}`;
  if ((await vault.get("wikipedia", key)).status === "hit") return;
  const enc = encodeURIComponent(title.replace(/ /g, "_"));
  await sleep(WIKIMEDIA_REQUEST_GAP_MS);
  const meta = (await fetchWikimediaJson(
    `https://${lang}.wikipedia.org/w/rest.php/v1/page/${enc}/bare`,
  )) as {
    id?: number;
    key?: string;
    title?: string;
    latest?: { id?: number; timestamp?: string };
    license?: { url?: string; title?: string };
  };
  await sleep(WIKIMEDIA_REQUEST_GAP_MS);
  const htmlRes = await fetchWithRetry(
    `https://${lang}.wikipedia.org/w/rest.php/v1/page/${enc}/html`,
  );
  if (!htmlRes.ok) return;
  const html = await htmlRes.text();
  const payload = { ...meta, html };
  await vault.put(
    {
      source: "wikipedia",
      key,
      revision: String(meta.latest?.id ?? 1),
      retrieved: today,
      licence: "CC-BY-SA-4.0",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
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

  for (const qid of qids) {
    const hit = await vault.get("wikidata", qid);
    if (hit.status !== "hit") continue;
    const entity = parseWikidataEntity(hit.bytes);
    for (const lang of langs) {
      const title = entity.sitelinks[`${lang}wiki`];
      if (title) {
        await fetchWikipediaPage(vault, lang, title, today);
        harvested += 1;
      }
    }
  }
  return harvested;
}

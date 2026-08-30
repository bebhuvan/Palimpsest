// Live Wikidata fetchers (P1 ⑭, CLI-only): search, entity facts, and the P1584
// snapshot acquisition. These are acquisition-time dependencies, exactly like
// the Wikipedia pin fetcher — deterministic builds read pinned snapshots and
// the committed decisions file, never the network (I6). Responses are
// shape-checked before use: external bytes are untrusted input.
import { acquireP1584Snapshot } from "./p1584";
import type { Candidate } from "./resolve";

export { acquireP1584Snapshot };

const USER_AGENT = "palimpsest-pipeline/0.1 (build-time identity resolver; static history atlas)";
const TIMEOUT_MS = 30_000;
const WD_API = "https://www.wikidata.org/w/api.php";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function api(params: Record<string, string>): Promise<unknown> {
  const url = `${WD_API}?${new URLSearchParams({ format: "json", ...params })}`;
  // The search endpoint rate-limits aggressively: sequential calls with a
  // pause, and a 429/5xx backs off (Retry-After wins when present).
  await sleep(1_200);
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return await response.json();
    const retryAfter = Number(response.headers.get("retry-after"));
    const backoffMs =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1_000
        : Math.min(5_000 * attempt, 30_000);
    if ((response.status !== 429 && response.status < 500) || attempt >= 6) {
      throw new Error(`Wikidata API ${params.action}: HTTP ${response.status}`);
    }
    await sleep(backoffMs);
  }
}

/** wbsearchentities: candidates for a door's label (acquisition-time only). */
export async function searchWikidata(label: string, limit = 8): Promise<Candidate[]> {
  const payload = (await api({
    action: "wbsearchentities",
    search: label,
    language: "en",
    uselang: "en",
    limit: String(limit),
  })) as {
    search?: Array<{
      id?: string;
      label?: string;
      description?: string;
      match?: { type?: string };
    }>;
  };
  const candidates: Candidate[] = [];
  for (const hit of payload.search ?? []) {
    if (!hit.id || !/^Q\d+$/.test(hit.id) || !hit.label) continue;
    candidates.push({
      qid: hit.id,
      label: hit.label,
      description: hit.description,
      matchType: hit.match?.type,
    });
  }
  return candidates;
}

export interface WikidataEntityFacts {
  qid: string;
  /** P1584 Pleiades id when the item asserts one. */
  pleiadesId?: string;
  /** English Wikipedia sitelink title, when present. */
  enwikiTitle?: string;
}

/** wbgetentities: the facts one resolved QID contributes to its record. */
export async function fetchWikidataEntity(qid: string): Promise<WikidataEntityFacts> {
  const payload = (await api({
    action: "wbgetentities",
    ids: qid,
    props: "claims|sitelinks",
  })) as {
    entities?: Record<
      string,
      {
        claims?: Record<string, Array<{ mainsnak?: { datavalue?: { value?: unknown } } }>>;
        sitelinks?: Record<string, { title?: string }>;
      }
    >;
  };
  const entity = payload.entities?.[qid];
  if (!entity) throw new Error(`Wikidata entity ${qid}: missing from response`);
  const claims = entity.claims ?? {};
  const pleiadesClaim = claims.P1584?.[0]?.mainsnak?.datavalue?.value;
  const enwiki = entity.sitelinks?.enwiki?.title;

  const facts: WikidataEntityFacts = { qid };
  if (typeof pleiadesClaim === "string" && /^\d+$/.test(pleiadesClaim)) {
    facts.pleiadesId = pleiadesClaim;
  }
  if (enwiki) facts.enwikiTitle = enwiki;
  return facts;
}

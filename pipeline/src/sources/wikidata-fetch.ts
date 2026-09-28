import { QidSchema } from "@palimpsest/contracts";
import { z } from "zod";
import type { Vault } from "../vault/index";
import type { HttpClient } from "./http";

const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const BATCH_SIZE = 50;
const PROPS = "info|claims|sitelinks|labels|descriptions";
const LICENCE = "CC0-1.0";
const ENCODER = new TextEncoder();

// The envelope is loose on purpose: every entity field is stored verbatim for the pin,
// and only the fields the fetcher needs to route on are asserted.
const EntitySchema = z.looseObject({
  id: QidSchema,
  lastrevid: z.number().optional(),
  missing: z.unknown().optional(),
});

const ResponseSchema = z.looseObject({
  entities: z.record(z.string(), EntitySchema).optional(),
  error: z.looseObject({ code: z.string() }).optional(),
});

type FetchResponse = z.infer<typeof ResponseSchema>;

export interface FetchEntitiesDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

export interface FetchEntitiesOptions {
  refresh?: boolean;
}

export interface FetchEntitiesResult {
  fetched: string[];
  cached: string[];
  missing: string[];
  redirects: Record<string, string>;
}

/**
 * Fetch Wikidata items into the vault, one pinned object per entity. Cache hits are
 * reported without a request unless `refresh` is set; a `maxlag` refusal, should the API
 * still send one, is retried rather than cached; a redirect is stored under its target and named in `redirects`.
 */
export async function fetchEntities(
  deps: FetchEntitiesDeps,
  qids: string[],
  options: FetchEntitiesOptions = {},
): Promise<FetchEntitiesResult> {
  const unique = [...new Set(qids.map((qid) => QidSchema.parse(qid)))];
  const result: FetchEntitiesResult = { fetched: [], cached: [], missing: [], redirects: {} };

  const toFetch: string[] = [];
  for (const qid of unique) {
    if (!options.refresh && (await deps.vault.get("wikidata", qid)).status === "hit") {
      result.cached.push(qid);
    } else {
      toFetch.push(qid);
    }
  }

  for (let start = 0; start < toFetch.length; start += BATCH_SIZE) {
    const batch = toFetch.slice(start, start + BATCH_SIZE);
    await applyBatch(deps, batch, await fetchBatch(deps, batch), result);
  }

  return result;
}

function batchUrl(batch: string[]): string {
  // No maxlag: Wikidata folds query-service lag into it to throttle editing bots, and that
  // lag says nothing about the replicas serving these reads (measured 2026-09-28: query
  // service 6.5 s behind, replicas 0.5 s). Serial requests and Retry-After keep us polite.
  return `${WIKIDATA_API}?action=wbgetentities&ids=${batch.join("|")}&props=${PROPS}&languages=en|mul&format=json&formatversion=2`;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function fetchBatch(deps: FetchEntitiesDeps, batch: string[]): Promise<FetchResponse> {
  const url = batchUrl(batch);
  const first = batch[0] ?? "";
  const last = batch[batch.length - 1] ?? "";
  let lastError = "no response";
  for (let attempt = 1; attempt <= deps.http.maxAttempts; attempt += 1) {
    // Transport failures surface as themselves (HttpError, retries exhausted); only the
    // decode and schema steps below are source-data faults.
    const bytes = await deps.http.getBytes(url);
    let response: FetchResponse;
    try {
      response = ResponseSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (error) {
      // A malformed batch is a source-data fault; name its ends and url so it can be located.
      throw new Error(
        `Wikidata batch ${first}..${last} failed to parse from ${url}: ${describeError(error)}`,
      );
    }
    if (response.error === undefined) return response;
    lastError = `Wikidata API error ${response.error.code}`;
    if (response.error.code !== "maxlag") throw new Error(`${lastError} for ${url}`);
    if (attempt < deps.http.maxAttempts) await deps.http.sleep(1000 * 2 ** (attempt - 1));
  }
  throw new Error(
    `Wikidata request to ${url} failed after ${deps.http.maxAttempts} attempts: ${lastError}`,
  );
}

async function applyBatch(
  deps: FetchEntitiesDeps,
  batch: string[],
  response: FetchResponse,
  result: FetchEntitiesResult,
): Promise<void> {
  const entities = response.entities ?? {};
  for (const requested of batch) {
    const entity = entities[requested];
    if (entity === undefined) {
      throw new Error(`Wikidata response omitted requested entity ${requested}`);
    }
    if (entity.missing !== undefined) {
      result.missing.push(requested);
      continue;
    }
    const target = entity.id;
    if (target !== requested) result.redirects[requested] = target;
    if (entity.lastrevid === undefined) {
      throw new Error(`Wikidata entity ${target} has no lastrevid to pin`);
    }
    await deps.vault.put(
      {
        source: "wikidata",
        key: target,
        revision: String(entity.lastrevid),
        retrieved: deps.today,
        licence: LICENCE,
      },
      ENCODER.encode(JSON.stringify(entity)),
    );
    result.fetched.push(requested);
  }
}

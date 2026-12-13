import type { MuseumProvider } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { parseCommonsPage } from "./commons.ts";
import {
  MUSEUM_ARTIFACT_SPECS,
  type MuseumArtifactSpec,
  parseAicArtwork,
  parseCmaArtwork,
  parseMetObject,
  parseNomismaJsonLd,
} from "./museums.ts";
import { fetchWithRetry } from "./wikimedia-fetch.ts";

const USER_AGENT = "Palimpsest/3.0 (https://palimpsest.world; historical-atlas builder)";
const ENCODER = new TextEncoder();
const REQUEST_GAP_MS = 220;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function museumEndpoint(spec: MuseumArtifactSpec): string | undefined {
  switch (spec.provider) {
    case "met":
      return `https://collectionapi.metmuseum.org/public/collection/v1/objects/${encodeURIComponent(spec.objectId)}`;
    case "cma":
      return `https://openaccess-api.clevelandart.org/api/artworks/${encodeURIComponent(spec.objectId)}`;
    case "nomisma":
      return `https://nomisma.org/id/${encodeURIComponent(spec.objectId)}.jsonld`;
    case "aic":
    case "smithsonian":
      return undefined;
  }
}

function extractRevision(provider: MuseumProvider, payload: unknown, today: string): string {
  if (typeof payload !== "object" || payload === null) return today;
  const obj = payload as Record<string, unknown>;
  if (
    provider === "met" &&
    typeof obj.metadataDate === "string" &&
    obj.metadataDate.trim() !== ""
  ) {
    return obj.metadataDate.trim();
  }
  if (provider === "cma") {
    const inner =
      typeof obj.data === "object" && obj.data !== null
        ? (obj.data as Record<string, unknown>)
        : obj;
    if (typeof inner.updated_at === "string" && inner.updated_at.trim() !== "") {
      return inner.updated_at.trim();
    }
  }
  return today;
}

function validateMuseumPayload(spec: MuseumArtifactSpec, payload: unknown): string | undefined {
  if (spec.provider === "met") {
    const r = parseMetObject(payload);
    return r.ok ? undefined : r.reason;
  }
  if (spec.provider === "cma") {
    const r = parseCmaArtwork(payload);
    return r.ok ? undefined : r.reason;
  }
  if (spec.provider === "aic") {
    const r = parseAicArtwork(payload);
    return r.ok ? undefined : r.reason;
  }
  if (spec.provider === "nomisma") {
    const r = parseNomismaJsonLd(payload, spec.objectId);
    return r.ok ? undefined : r.reason;
  }
  return `Provider ${spec.provider} unsupported`;
}

const RETRY_STATUSES = new Set([429, 502, 503, 504]);
const RETRY_DELAYS_MS = [600, 1500] as const;

type FetchResult =
  | { ok: true; text: string; json: unknown }
  | { ok: false; retryable: boolean; error: string };

async function fetchSingleAttempt(
  spec: MuseumArtifactSpec,
  url: string,
  headers: Record<string, string>,
): Promise<FetchResult> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      return {
        ok: false,
        retryable: RETRY_STATUSES.has(res.status),
        error: `${spec.vaultKey} (HTTP ${res.status})`,
      };
    }
    const text = await res.text();
    const json: unknown = JSON.parse(text);
    const rejection = validateMuseumPayload(spec, json);
    if (rejection !== undefined) {
      return { ok: false, retryable: false, error: `${spec.vaultKey} (${rejection})` };
    }
    return { ok: true, text, json };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return { ok: false, retryable: true, error: `${spec.vaultKey} (${msg})` };
  }
}

async function fetchSingleMuseumRecord(
  spec: MuseumArtifactSpec,
  url: string,
): Promise<{ ok: true; text: string; json: unknown } | { ok: false; error: string }> {
  const headers: Record<string, string> = { "User-Agent": USER_AGENT };
  if (spec.provider === "nomisma") headers.Accept = "application/ld+json, application/json";

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const result = await fetchSingleAttempt(spec, url, headers);
    if (result.ok) return result;
    if (!result.retryable || attempt >= RETRY_DELAYS_MS.length) {
      return { ok: false, error: result.error };
    }
    await sleep(RETRY_DELAYS_MS[attempt] ?? 600);
  }
  return { ok: false, error: `${spec.vaultKey} (retries exhausted)` };
}

/**
 * Fetch and SHA-256-pin missing Met, Cleveland Museum of Art, and Nomisma records into `data/vault`.
 * Never queries `api.artic.edu`.
 */
export async function harvestMuseumsIntoVault(
  vault: Vault,
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  let pinned = 0;
  let skipped = 0;
  const failed: string[] = [];
  let madeNetworkCall = false;

  for (const spec of MUSEUM_ARTIFACT_SPECS) {
    const existing = await vault.get("museum-cc0", spec.vaultKey);
    if (existing.status === "hit") {
      skipped += 1;
      continue;
    }
    const url = museumEndpoint(spec);
    if (url === undefined) {
      failed.push(`${spec.vaultKey} (live fetch disabled for ${spec.provider})`);
      continue;
    }
    if (madeNetworkCall) await sleep(REQUEST_GAP_MS);
    madeNetworkCall = true;

    const fetched = await fetchSingleMuseumRecord(spec, url);
    if (!fetched.ok) {
      failed.push(fetched.error);
      continue;
    }
    const revision = extractRevision(spec.provider, fetched.json, today);
    const licence = spec.provider === "nomisma" ? "CC-BY-3.0" : "CC0-1.0";
    await vault.put(
      { source: "museum-cc0", key: spec.vaultKey, revision, retrieved: today, licence },
      ENCODER.encode(fetched.text),
    );
    pinned += 1;
  }

  return { pinned, skipped, failed };
}

interface CommonsQueryPage {
  title?: string;
  pageid?: number;
  lastrevid?: number;
}

async function pinCommonsBatch(
  vault: Vault,
  batch: readonly string[],
  today: string,
): Promise<number> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|size|mime|user|extmetadata&iiurlwidth=640&format=json&titles=${encodeURIComponent(batch.join("|"))}`;
  // Retries 429s after Retry-After: a person harvest asks for thousands of portraits at once.
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching Commons imageinfo`);
  const data = (await res.json()) as { query?: { pages?: Record<string, CommonsQueryPage> } };

  let pinned = 0;
  for (const page of Object.values(data.query?.pages ?? {})) {
    const parsed = parseCommonsPage(page);
    if (!parsed.ok || typeof page.title !== "string" || page.title === "") continue;
    if ((await vault.get("commons", page.title)).status === "hit") continue;
    await vault.put(
      {
        source: "commons",
        key: page.title,
        revision: String(page.lastrevid ?? page.pageid ?? 1),
        retrieved: today,
        licence: parsed.media.license,
      },
      ENCODER.encode(JSON.stringify(page)),
    );
    pinned += 1;
  }
  return pinned;
}

/**
 * Query Wikimedia Commons `imageinfo` API for `fileTitles`, validate with `parseCommonsPage`,
 * and SHA-256-pin free-licensed image metadata into `data/vault`.
 */
export async function harvestCommonsFilesIntoVault(
  vault: Vault,
  fileTitles: readonly string[],
): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const normalized = [
    ...new Set(
      fileTitles
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
        .map((t) => (t.startsWith("File:") ? t : `File:${t}`)),
    ),
  ];

  const missing: string[] = [];
  for (const title of normalized) {
    if ((await vault.get("commons", title)).status !== "hit") missing.push(title);
  }

  let pinned = 0;
  for (let i = 0; i < missing.length; i += 50) {
    if (i > 0) await sleep(REQUEST_GAP_MS);
    pinned += await pinCommonsBatch(vault, missing.slice(i, i + 50), today);
  }
  return pinned;
}

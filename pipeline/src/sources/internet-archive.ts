import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { trimCleanSentences } from "./html-clean.ts";

const USER_AGENT =
  "Palimpsest/3.0 (https://palimpsest-beta.workers.dev; atlas@palimpsest-beta.workers.dev)";
const ENCODER = new TextEncoder();

/**
 * Anti-Bastardization Tier D hard ban: pre-1930 secondary & colonial histories
 * (James Mill, Macaulay, Vincent Smith, colonial "tribes & castes" manuals, etc.).
 */
const BANNED_TIER_D_TITLE_RE =
  /\b(?:history of british india|history of england from the accession of james|early history of india|oxford history of india|castes and tribes of|tribes and castes of|peoples of india|native races of|savage life|mutiny of the bengal army|sepoy mutiny|indian mutiny|history of the sepoy war)\b/i;

const BANNED_TIER_D_AUTHOR_RE =
  /\b(?:james mill|thomas babington macaulay|vincent a\.?\s*smith|henry beveridge|mountstuart elphinstone|john clark marshman|herbert hope risley|edgar thurston|william crooke|denzil ibbetson|r\.\s*v\.\s*russell)\b/i;

const VICTORIAN_PREFACE_START_RE =
  /^(?:translator(?:'s)? preface|editor(?:'s)? preface|preface|introduction|preliminary discourse|biographical sketch|memoir of the author|to the reader|advertisement)\b/i;

const PRIMARY_BODY_START_RE =
  /^(?:chapter\s+(?:i|1)\b|book\s+(?:i|1)\b|part\s+(?:i|1)\b|canto\s+(?:i|1)\b|act\s+(?:i|1)\b|letter\s+(?:i|1)\b|section\s+(?:i|1)\b)/i;

const COLONIAL_COMMENTARY_LINE_RE =
  /\b(?:this (?:translation|edition|volume) (?:was|is)|translated from the|printed for|all rights reserved|library of congress|digitized by google|colonial office|native superstition)\b/i;

/** Reject banned Tier D pre-1930 colonial/secondary syntheses. */
export function isBannedTierDWork(title: string, creator = ""): boolean {
  return BANNED_TIER_D_TITLE_RE.test(title) || BANNED_TIER_D_AUTHOR_RE.test(creator);
}

/**
 * @internal exported for tests
 * Strip 19th-century Victorian translator prefaces, introductions, and colonial commentary
 * from translated Tier B primary texts before excerpting.
 */
export function stripVictorianPreface(raw: string): string {
  const blocks = raw
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.replace(/\s+/g, " ").trim())
    .filter((b) => b.length > 0);

  let startIdx = 0;
  let inPreface = false;
  for (let i = 0; i < Math.min(blocks.length, 40); i += 1) {
    const block = blocks[i] ?? "";
    if (PRIMARY_BODY_START_RE.test(block)) {
      startIdx = i + 1;
      inPreface = false;
      break;
    }
    if (VICTORIAN_PREFACE_START_RE.test(block)) {
      inPreface = true;
      startIdx = i + 1;
      continue;
    }
    if (inPreface && block.length > 40) {
      startIdx = i + 1;
    }
  }

  const kept = blocks
    .slice(startIdx)
    .filter((b) => !COLONIAL_COMMENTARY_LINE_RE.test(b) && !/^\[\s*Note\s*\d*/i.test(b));
  return kept.join("\n\n");
}

function parseIaYear(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isInteger(raw)) return raw;
  if (typeof raw === "string") {
    const m = /\b(1[4-9]\d{2}|20[0-2]\d)\b/.exec(raw);
    if (m?.[1]) return Number(m[1]);
  }
  return undefined;
}

async function fetchIaDjvuExcerpt(
  id: string,
  files: Array<{ name?: string }> | undefined,
  fetchImpl: typeof fetch,
): Promise<string> {
  const djvuFile = files?.find((f) => f.name?.endsWith("_djvu.txt"))?.name;
  if (!djvuFile) return "";
  const txtRes = await fetchImpl(
    `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(djvuFile)}`,
    {
      headers: { "User-Agent": USER_AGENT, Range: "bytes=0-32767" },
      signal: AbortSignal.timeout(20_000),
    },
  ).catch(() => undefined);
  if (!txtRes?.ok) return "";
  const cleaned = stripVictorianPreface(await txtRes.text());
  const firstPara = cleaned
    .split(/\n{2,}/)
    .find((p) => p.length >= 120 && !PRIMARY_BODY_START_RE.test(p));
  return firstPara ? trimCleanSentences(firstPara, 520) : "";
}

async function harvestSingleIaItem(
  vault: Vault,
  id: string,
  today: string,
  fetchImpl: typeof fetch,
): Promise<"pinned" | "skipped" | string> {
  if ((await vault.get("internet-archive", id)).status === "hit") return "skipped";
  const metaRes = await fetchImpl(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (!metaRes.ok) return `${id}: metadata HTTP ${metaRes.status}`;
  const data = (await metaRes.json()) as {
    metadata?: Record<string, unknown>;
    files?: Array<{ name?: string }>;
  };
  const meta = data.metadata ?? {};
  const mediatype = String(meta.mediatype ?? "");
  const title = String(meta.title ?? id);
  const creator = Array.isArray(meta.creator)
    ? meta.creator.join(", ")
    : String(meta.creator ?? "");
  const year = parseIaYear(meta.year ?? meta.date);
  if (mediatype !== "texts") return `${id}: rejected non-text mediatype "${mediatype}"`;
  if (isBannedTierDWork(title, creator)) return `${id}: rejected by Tier D colonial/secondary ban`;
  if (year === undefined || year > 1928)
    return `${id}: missing or post-1928 year (${String(year)})`;
  verifyArchiveClearance({ id, pubYear: year, pdBasis: "pd-us" });
  const excerpt = await fetchIaDjvuExcerpt(id, data.files, fetchImpl);
  const payload = {
    identifier: id,
    title,
    creator,
    year,
    url: `https://archive.org/details/${encodeURIComponent(id)}`,
    excerpt,
  };
  await vault.put(
    {
      source: "internet-archive",
      key: id,
      revision: `ia-${year}`,
      retrieved: today,
      licence: "PD-US",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
  return "pinned";
}

/**
 * Harvest strictly whitelisted Tier B primary works from Internet Archive (`mediatype:texts`,
 * `year <= 1928`, public domain only, Tier D banned). Never crawls generic `subject:history`.
 */
export async function harvestInternetArchiveWhitelistIntoVault(
  vault: Vault,
  identifiers: readonly string[],
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  const summary = { pinned: 0, skipped: 0, failed: [] as string[] };
  for (const id of new Set(identifiers.map((x) => x.trim()).filter(Boolean))) {
    try {
      const outcome = await harvestSingleIaItem(vault, id, today, fetchImpl);
      if (outcome === "pinned") summary.pinned += 1;
      else if (outcome === "skipped") summary.skipped += 1;
      else summary.failed.push(outcome);
    } catch (error) {
      summary.failed.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return summary;
}

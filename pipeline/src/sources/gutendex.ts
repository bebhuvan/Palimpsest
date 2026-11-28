import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { trimCleanSentences } from "./html-clean.ts";
import { isBannedTierDWork } from "./internet-archive.ts";

const USER_AGENT =
  "Palimpsest/3.0 (https://palimpsest-beta.workers.dev; atlas@palimpsest-beta.workers.dev)";
const ENCODER = new TextEncoder();
const PG_START_RE = /\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\r\n]*\*{3}/i;
const PG_END_RE = /\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\r\n]*\*{3}/i;
const PG_ALT_END_RE = /^End of (?:the )?Project Gutenberg(?:'s)?\b/im;

interface GutendexPerson {
  name: string;
  birth_year?: number | null;
  death_year?: number | null;
}

interface GutendexBook {
  id: number;
  title: string;
  authors: GutendexPerson[];
  languages: string[];
  subjects?: string[];
  copyright?: boolean | null;
  formats: Record<string, string>;
}

/**
 * @internal exported for tests
 * Strip Project Gutenberg start/end boilerplate, trademark notices, and transcription headers.
 */
export function stripGutenbergBoilerplate(raw: string): string {
  let text = raw.replace(/\r\n/g, "\n");
  const startMatch = PG_START_RE.exec(text);
  if (startMatch) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }
  const endMatch = PG_END_RE.exec(text) ?? PG_ALT_END_RE.exec(text);
  if (endMatch) {
    text = text.slice(0, endMatch.index);
  }
  return text
    .trim()
    .replace(/^Produced by [^\n]+\n+/i, "")
    .replace(/^Transcribed from [^\n]+\n+/i, "")
    .replace(/^\s*\[Illustration[^\]]*\]\s*$/gim, "")
    .trim();
}

function selectPlainTextUrl(formats: Record<string, string>): string | undefined {
  return (
    formats["text/plain; charset=utf-8"] ??
    formats["text/plain; charset=us-ascii"] ??
    formats["text/plain"]
  );
}

function extractOpeningExcerpt(cleanedBody: string): string {
  const paras = cleanedBody
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(
      (p) =>
        p.length >= 90 &&
        !/^(?:CHAPTER|BOOK|PART|VOLUME|CONTENTS|PREFACE|INTRODUCTION)\b/i.test(p) &&
        !/\.{4,}/.test(p),
    );
  const picked = paras.find((p) => p.length >= 140) ?? paras[0] ?? cleanedBody.slice(0, 600);
  return trimCleanSentences(picked, 520);
}

async function pinSingleGutendexBook(
  vault: Vault,
  book: GutendexBook,
  today: string,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const authorNames = book.authors.map((a) => a.name).join(", ");
  if (book.copyright === true || isBannedTierDWork(book.title, authorNames)) {
    return `pg:${book.id} (${book.title}): failed Tier B / PD filter`;
  }
  const deathYear = book.authors[0]?.death_year ?? undefined;
  verifyArchiveClearance({
    id: `pg-${book.id}`,
    pubYear: deathYear ?? 1900,
    ...(deathYear !== undefined ? { authorDeathYear: deathYear } : {}),
    pdBasis: "pd-us",
  });
  let excerpt = "";
  const txtUrl = selectPlainTextUrl(book.formats);
  if (txtUrl) {
    const txtRes = await fetchImpl(txtUrl, {
      headers: { "User-Agent": USER_AGENT, Range: "bytes=0-32767" },
      signal: AbortSignal.timeout(20_000),
    }).catch(() => undefined);
    if (txtRes?.ok) {
      excerpt = extractOpeningExcerpt(stripGutenbergBoilerplate(await txtRes.text()));
    }
  }
  const payload = {
    id: book.id,
    title: book.title,
    authors: book.authors,
    languages: book.languages,
    subjects: book.subjects ?? [],
    url: `https://www.gutenberg.org/ebooks/${book.id}`,
    excerpt,
  };
  await vault.put(
    {
      source: "gutenberg",
      key: `pg:${book.id}`,
      revision: `pg-${book.id}`,
      retrieved: today,
      licence: "PD-US",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
  return null;
}

async function harvestGutendexBatch(
  vault: Vault,
  batch: readonly number[],
  today: string,
  fetchImpl: typeof fetch,
): Promise<{ pinned: number; failed: string[] }> {
  const failed: string[] = [];
  let pinned = 0;
  try {
    const res = await fetchImpl(`https://gutendex.com/books?ids=${batch.join(",")}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) return { pinned: 0, failed: [`gutendex batch HTTP ${res.status}`] };
    const data = (await res.json()) as { results?: GutendexBook[] };
    for (const book of data.results ?? []) {
      const err = await pinSingleGutendexBook(vault, book, today, fetchImpl);
      if (err) failed.push(err);
      else pinned += 1;
    }
  } catch (error) {
    failed.push(error instanceof Error ? error.message : String(error));
  }
  return { pinned, failed };
}

/**
 * Fetch and SHA-256-pin public-domain Project Gutenberg works via Gutendex metadata + text slice.
 */
export async function harvestGutendexIntoVault(
  vault: Vault,
  bookIds: readonly number[],
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<{ pinned: number; skipped: number; failed: string[] }> {
  const today = new Date().toISOString().slice(0, 10);
  const missing: number[] = [];
  let skipped = 0;
  for (const id of [...new Set(bookIds)]) {
    if ((await vault.get("gutenberg", `pg:${id}`)).status === "hit") skipped += 1;
    else missing.push(id);
  }
  if (missing.length === 0) return { pinned: 0, skipped, failed: [] };

  let pinned = 0;
  const failed: string[] = [];
  for (let i = 0; i < missing.length; i += 25) {
    const res = await harvestGutendexBatch(vault, missing.slice(i, i + 25), today, fetchImpl);
    pinned += res.pinned;
    failed.push(...res.failed);
  }
  return { pinned, skipped, failed };
}

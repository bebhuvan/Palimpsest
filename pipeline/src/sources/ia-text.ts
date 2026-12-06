import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fetchWithRetry, sleepMs } from "./culture-wikisource.ts";

/** Bytes read from the start of a scan's OCR text: title page, preface and contents, never the book. */
const OPENING_BYTES = 40_000;

function textDir(rawRoot: string): string {
  return join(rawRoot, "ia-text");
}

/**
 * The opening of one scanned book's OCR text from archive.org (a byte-range request, not the whole
 * book), kept exactly as received with a manifest line naming URL, date and hash. A book already
 * fetched is read from disk.
 */
export async function fetchOpeningText(
  rawRoot: string,
  iaId: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<string | undefined> {
  if (!/^[A-Za-z0-9._-]+$/.test(iaId))
    throw new Error(`Unexpected archive.org identifier "${iaId}"`);
  const dir = textDir(rawRoot);
  const file = join(dir, `${iaId}.txt`);
  if (existsSync(file)) return readFileSync(file, "utf8");
  const url = `https://archive.org/download/${iaId}/${iaId}_djvu.txt`;
  const res = await fetchWithRetry(
    url,
    { headers: { Range: `bytes=0-${OPENING_BYTES - 1}` }, signal: AbortSignal.timeout(60_000) },
    fetchImpl,
    4,
  );
  // Restricted (401/403), missing (404) or withheld (451) scans have no text we may read.
  if ([401, 403, 404, 451].includes(res.status)) return undefined;
  if (!res.ok) throw new Error(`archive.org HTTP ${res.status} for ${iaId}`);
  const bytes = Buffer.from(await res.arrayBuffer()).subarray(0, OPENING_BYTES);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, bytes);
  const entry = {
    iaId,
    url,
    retrieved: new Date().toISOString(),
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  appendFileSync(join(dir, "manifest.jsonl"), `${JSON.stringify(entry)}\n`);
  await sleepMs(1000);
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

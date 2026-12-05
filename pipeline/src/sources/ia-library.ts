import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip, gzipSync } from "node:zlib";
import { z } from "zod";
import { fetchWithRetry, sleepMs } from "./culture-wikisource.ts";

/**
 * The great scanning libraries on the Internet Archive. Only catalogue records are read (no book
 * text). `iaCollection` is the archive.org collection id, which is case-sensitive.
 */
export const LIBRARY_COLLECTIONS = [
  { key: "toronto", iaCollection: "toronto", label: "University of Toronto Libraries" },
  { key: "california", iaCollection: "cdl", label: "University of California Libraries" },
  { key: "cornell", iaCollection: "cornell", label: "Cornell University Library" },
  {
    key: "princeton-theological",
    iaCollection: "Princeton",
    label: "Princeton Theological Seminary Library",
  },
  { key: "getty", iaCollection: "getty", label: "Getty Research Institute" },
  { key: "wellcome", iaCollection: "wellcomelibrary", label: "Wellcome Collection" },
  { key: "uconn", iaCollection: "uconn_libraries", label: "University of Connecticut Libraries" },
] as const;
export type LibraryCollectionKey = (typeof LIBRARY_COLLECTIONS)[number]["key"];

const SCRAPE_URL = "https://archive.org/services/search/v1/scrape";
const PAGE_SIZE = 10_000;
/** Public-domain window in the US as of 2026: published before 1931. Later items are never read. */
const LAST_PRINTED_YEAR = 1930;
const FIELDS = [
  "identifier",
  "title",
  "creator",
  "date",
  "year",
  "language",
  "subject",
  "publisher",
  "contributor",
  "sponsor",
  "volume",
  "imagecount",
  "downloads",
  "licenseurl",
  "possible-copyright-status",
  "collection",
] as const;

const StringOrList = z.union([z.string(), z.array(z.string())]).optional();

/** One archive.org catalogue record as the scrape API returns it (checked once, here). */
const IaRecordSchema = z.object({
  identifier: z.string().min(1),
  title: StringOrList,
  creator: StringOrList,
  date: StringOrList,
  year: z.union([z.number(), z.string()]).optional(),
  language: StringOrList,
  subject: StringOrList,
  publisher: StringOrList,
  contributor: StringOrList,
  sponsor: StringOrList,
  volume: StringOrList,
  imagecount: z.union([z.number(), z.string()]).optional(),
  downloads: z.number().optional(),
  licenseurl: StringOrList,
  "possible-copyright-status": StringOrList,
  collection: StringOrList,
});
export type IaRecord = z.infer<typeof IaRecordSchema>;

const ScrapePageSchema = z.object({
  items: z.array(z.unknown()),
  count: z.number(),
  total: z.number().optional(),
  cursor: z.string().optional(),
});

export interface LibraryHarvestManifest {
  collection: LibraryCollectionKey;
  query: string;
  retrieved: string;
  total: number;
  pages: number;
  sha256: string;
}

function rawDir(rawRoot: string, key: LibraryCollectionKey): string {
  return join(rawRoot, "ia-library", key);
}

function scrapeQuery(iaCollection: string): string {
  return `collection:${iaCollection} AND mediatype:texts AND year:[1 TO ${LAST_PRINTED_YEAR}]`;
}

/**
 * Download every catalogue record of one collection, page by page, and keep the responses exactly
 * as received (one JSON body per line, gzipped) with a manifest naming the query and date.
 */
export async function harvestLibraryCollection(
  rawRoot: string,
  key: LibraryCollectionKey,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<LibraryHarvestManifest> {
  const entry = LIBRARY_COLLECTIONS.find((c) => c.key === key);
  if (entry === undefined) throw new Error(`Unknown library collection "${key}"`);
  const query = scrapeQuery(entry.iaCollection);
  // Each page is gzipped on its own and the pieces concatenated (a valid multi-member gzip file):
  // the largest collections are too big to hold as one string.
  const parts: Buffer[] = [];
  let cursor: string | undefined;
  let total = 0;
  do {
    const params = new URLSearchParams({
      q: query,
      fields: FIELDS.join(","),
      count: String(PAGE_SIZE),
    });
    if (cursor !== undefined) params.set("cursor", cursor);
    const res = await fetchWithRetry(`${SCRAPE_URL}?${params}`, {}, fetchImpl, 5);
    if (!res.ok) throw new Error(`archive.org scrape HTTP ${res.status} for ${key}`);
    const body = await res.text();
    const page = ScrapePageSchema.parse(JSON.parse(body));
    parts.push(gzipSync(`${body}\n`));
    // `total` counts what is left from this page on, so the first page carries the whole size.
    if (parts.length === 1) total = page.total ?? page.count;
    cursor = page.cursor;
    console.log(`  ${key}: page ${parts.length}, ${page.count} records (of ${total})`);
    await sleepMs(1000);
  } while (cursor !== undefined);

  const dir = rawDir(rawRoot, key);
  mkdirSync(dir, { recursive: true });
  const gz = Buffer.concat(parts);
  writeFileSync(join(dir, "records.jsonl.gz"), gz);
  const manifest: LibraryHarvestManifest = {
    collection: key,
    query,
    retrieved: new Date().toISOString(),
    total,
    pages: parts.length,
    sha256: createHash("sha256").update(gz).digest("hex"),
  };
  writeFileSync(join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

/** Read a harvested collection back, line by line, checking its hash and every record's shape. */
export async function readLibraryCollection(
  rawRoot: string,
  key: LibraryCollectionKey,
): Promise<{ manifest: LibraryHarvestManifest; records: IaRecord[] } | undefined> {
  const dir = rawDir(rawRoot, key);
  if (!existsSync(join(dir, "manifest.json"))) return undefined;
  const manifest = JSON.parse(
    readFileSync(join(dir, "manifest.json"), "utf8"),
  ) as LibraryHarvestManifest;
  const file = join(dir, "records.jsonl.gz");
  const sha = createHash("sha256").update(readFileSync(file)).digest("hex");
  if (sha !== manifest.sha256)
    throw new Error(`ia-library/${key}: file hash does not match its manifest`);
  const records: IaRecord[] = [];
  const lines = createInterface({ input: createReadStream(file).pipe(createGunzip()) });
  for await (const line of lines) {
    if (line.trim() === "") continue;
    const page = ScrapePageSchema.parse(JSON.parse(line));
    for (const item of page.items) records.push(IaRecordSchema.parse(item));
  }
  return { manifest, records };
}

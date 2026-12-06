import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_BUCKET = "palimpsest-assets";
const TILE_CACHE_CONTROL = "public, max-age=31536000, immutable, no-transform";
const DATA_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";

export interface R2SyncOptions {
  rootDir?: string | undefined;
  bucket?: string | undefined;
  tilesBucket?: string | undefined;
  dataBucket?: string | undefined;
  dryRun?: boolean | undefined;
  tilesOnly?: boolean | undefined;
  force?: boolean | undefined;
  concurrency?: number | undefined;
}

interface UploadItem {
  bucket: string;
  key: string;
  filePath: string;
  contentType: string;
  cacheControl: string;
  sha256: string;
  bytes: number;
}

type SyncState = Record<string, string>;

function sha256File(filePath: string): { sha256: string; bytes: number } {
  const buf = readFileSync(filePath);
  return {
    sha256: createHash("sha256").update(buf).digest("hex"),
    bytes: buf.byteLength,
  };
}

function collectTileUploads(tilesDir: string, bucket: string): UploadItem[] {
  if (!existsSync(tilesDir)) return [];
  const out: UploadItem[] = [];
  for (const file of readdirSync(tilesDir).sort()) {
    if (!file.endsWith(".pmtiles")) continue;
    const filePath = join(tilesDir, file);
    const { sha256, bytes } = sha256File(filePath);
    out.push({
      bucket,
      key: `tiles/${file}`,
      filePath,
      contentType: "application/octet-stream",
      cacheControl: TILE_CACHE_CONTROL,
      sha256,
      bytes,
    });
  }
  return out;
}

function walkJsonFiles(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === "d1" || entry.name === "d1-library") continue;
      walkJsonFiles(join(dir, entry.name), out);
    } else if (entry.name.endsWith(".json")) {
      out.push(join(dir, entry.name));
    }
  }
}

function collectApiUploads(apiDir: string, bucket: string): UploadItem[] {
  if (!existsSync(apiDir)) return [];
  const files: string[] = [];
  walkJsonFiles(apiDir, files);
  files.sort();
  return files.map((filePath) => {
    const rel = relative(apiDir, filePath).split("\\").join("/");
    const { sha256, bytes } = sha256File(filePath);
    return {
      bucket,
      key: `api/v1/${rel}`,
      filePath,
      contentType: "application/json; charset=utf-8",
      cacheControl: DATA_CACHE_CONTROL,
      sha256,
      bytes,
    };
  });
}

function loadSyncState(statePath: string): SyncState {
  if (!existsSync(statePath)) return {};
  try {
    return JSON.parse(readFileSync(statePath, "utf8")) as SyncState;
  } catch {
    return {};
  }
}

async function uploadR2Object(item: UploadItem): Promise<void> {
  await execFileAsync("npx", [
    "wrangler",
    "r2",
    "object",
    "put",
    `${item.bucket}/${item.key}`,
    "--file",
    item.filePath,
    "--remote",
    "--content-type",
    item.contentType,
    "--cache-control",
    item.cacheControl,
  ]);
}

async function runUploadPool(
  queue: readonly UploadItem[],
  concurrency: number,
  state: SyncState,
): Promise<number> {
  let cursor = 0;
  let uploaded = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (cursor < queue.length) {
        const item = queue[cursor];
        cursor += 1;
        if (!item) continue;
        await uploadR2Object(item);
        state[`${item.bucket}/${item.key}`] = item.sha256;
        uploaded += 1;
        if (uploaded % 50 === 0 || uploaded === queue.length) {
          console.log(`  R2 uploaded ${uploaded}/${queue.length}: ${item.bucket}/${item.key}`);
        }
      }
    }),
  );
  return uploaded;
}

/**
 * Incrementally upload `.pmtiles` and API v1 `.json` artifacts to Cloudflare R2 buckets,
 * skipping unchanged files tracked by SHA-256 in `data/.r2-sync-state.json`.
 */
export async function runR2Sync(
  opts: R2SyncOptions = {},
): Promise<{ total: number; pending: number; uploaded: number; bytes: number }> {
  const rootDir = opts.rootDir ?? process.cwd();
  const dataDir = join(rootDir, "data");
  const defaultBucket = opts.bucket ?? DEFAULT_BUCKET;
  const tilesBucket = opts.tilesBucket ?? defaultBucket;
  const dataBucket = opts.dataBucket ?? defaultBucket;
  const concurrency = Math.max(1, Math.min(8, opts.concurrency ?? 4));
  const statePath = join(dataDir, ".r2-sync-state.json");

  const allItems = [
    ...collectTileUploads(join(dataDir, "tiles"), tilesBucket),
    ...(opts.tilesOnly ? [] : collectApiUploads(join(dataDir, "api/v1"), dataBucket)),
  ];
  const prevState = opts.force ? {} : loadSyncState(statePath);
  const pending = allItems.filter(
    (item) => prevState[`${item.bucket}/${item.key}`] !== item.sha256,
  );
  const pendingBytes = pending.reduce((sum, item) => sum + item.bytes, 0);

  console.log(
    `R2 sync${opts.dryRun ? " (dry-run)" : ""}: total=${allItems.length}, pending=${pending.length} (${(pendingBytes / 1024 / 1024).toFixed(2)} MiB), skipped=${allItems.length - pending.length}`,
  );
  if (opts.dryRun || pending.length === 0) {
    return { total: allItems.length, pending: pending.length, uploaded: 0, bytes: pendingBytes };
  }

  const nextState: SyncState = { ...prevState };
  let uploaded = 0;
  try {
    uploaded = await runUploadPool(pending, concurrency, nextState);
  } finally {
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(statePath, JSON.stringify(nextState, null, 2), "utf8");
  }
  return { total: allItems.length, pending: pending.length, uploaded, bytes: pendingBytes };
}

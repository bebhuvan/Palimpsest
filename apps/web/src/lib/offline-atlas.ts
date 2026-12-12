import { type AtlasIndex, AtlasIndexSchema } from "@palimpsest/schema";
import { ATLAS_CACHE } from "../service-worker/route.ts";
import { dataUrl, tileOrigin } from "./api.ts";

/*
 * The map on the device. Map archives are named by their content (`modern-6026a356.pmtiles`), so a
 * saved copy is never stale: a new map is a new file. Two stores, shared with the service worker:
 *
 *   tiles  the pieces of map the reader has looked at, kept as they are read
 *   atlas  whole archives the reader chose to save from the menu, so every era works offline
 *
 * The shaded relief (about half the bytes) is left out of the whole-map save: the borders, coasts
 * and names are the atlas, the relief only its shading, and the relief the reader has seen is kept
 * in `tiles` anyway. The store names and the reading of byte ranges live with the service worker
 * (`service-worker/route.ts`), which answers the map from these stores.
 */

/**
 * The archives a whole-map save downloads: the land, the coastline detail, and every era's borders.
 * @internal exported for its test
 */
export function atlasFiles(tiles: AtlasIndex["tiles"], origin: string): string[] {
  const paths = [tiles.landFile, tiles.detailFile, ...tiles.eras.map((era) => era.file)];
  return paths
    .filter((p): p is string => typeof p === "string" && p.length > 0)
    .map((p) => new URL(p.replace(/^\//, ""), `${origin}/`).href);
}

/** The current map archives, read from the atlas index the globe itself uses. */
export async function currentAtlasFiles(): Promise<string[]> {
  const res = await fetch(dataUrl("/api/v1/atlas-index.json"));
  if (!res.ok) throw new Error(`Could not read the atlas index: ${res.status}`);
  const index = AtlasIndexSchema.parse(await res.json());
  return atlasFiles(index.tiles, tileOrigin(window.location.origin));
}

/** The byte size of each archive, asked of the server without downloading it. */
export async function archiveSizes(files: readonly string[]): Promise<number> {
  const sizes = await Promise.all(
    files.map(async (url) => {
      const res = await fetch(url, { method: "HEAD" });
      const length = Number(res.headers.get("content-length"));
      if (!res.ok || !Number.isFinite(length)) throw new Error(`No size for ${url}: ${res.status}`);
      return length;
    }),
  );
  return sizes.reduce((a, b) => a + b, 0);
}

/** How many of the current archives are already saved. */
export async function savedCount(files: readonly string[]): Promise<number> {
  const cache = await caches.open(ATLAS_CACHE);
  const hits = await Promise.all(files.map((url) => cache.match(url)));
  return hits.filter(Boolean).length;
}

/** One whole archive, read chunk by chunk so the menu can show progress, as a response to keep. */
async function download(
  url: string,
  signal: AbortSignal,
  onChunk: (bytes: number) => void,
): Promise<Response> {
  const res = await fetch(url, { signal, cache: "no-store" });
  if (!res.ok || !res.body) throw new Error(`Could not download ${url}: ${res.status}`);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onChunk(value.byteLength);
  }
  const body = new Blob(chunks as BlobPart[]);
  const headers = new Headers({ "content-length": String(body.size) });
  const etag = res.headers.get("etag");
  if (etag) headers.set("etag", etag);
  return new Response(body, { headers });
}

/**
 * Downloads every archive not yet saved, one at a time, reporting bytes as they arrive. Archives
 * of an older map are dropped once the new set is complete. A failure stops the save and leaves
 * what was saved in place, so trying again resumes.
 */
export async function saveAtlas(
  files: readonly string[],
  onBytes: (received: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const cache = await caches.open(ATLAS_CACHE);
  let received = 0;
  const add = (bytes: number) => {
    received += bytes;
    onBytes(received);
  };
  for (const url of files) {
    const saved = await cache.match(url);
    if (saved) add(Number(saved.headers.get("content-length") ?? 0));
    else await cache.put(url, await download(url, signal, add));
  }
  const keep = new Set(files);
  for (const key of await cache.keys()) {
    if (!keep.has(key.url)) await cache.delete(key);
  }
}

/** Removes the whole-map save; the pieces kept from reading stay. */
export async function removeAtlas(): Promise<void> {
  await caches.delete(ATLAS_CACHE);
}

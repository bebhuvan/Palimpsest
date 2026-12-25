import { version } from "$app/env";
import { immutable } from "$app/manifest";
import { self } from "$app/service-worker";
import { PRODUCTION_TILE_ORIGIN } from "../lib/tile-origin.ts";
import { ATLAS_CACHE, decide, parseByteRange, pieceKey, TILE_CACHE } from "./route.ts";

/*
 * The installed app's offline memory. Every deploy has its own `version`, so a new edition installs
 * beside the old one and waits; the page asks the reader before swapping (see AppNotices.svelte),
 * and only then are the old edition's caches cleared.
 *
 *   shell   the built scripts, styles and fonts, the icons, the home and map pages, the offline page,
 *           saved on install and served from the device first
 *   pages   pages the reader has opened, served at once and refreshed behind the scenes
 *   data    the JSON the pages read, served the same way
 *   images  pictures the reader has seen (this site's, and others' that allow it), fetched fresh
 *           while online and kept for offline
 *   tiles   the pieces of map archive the reader has looked at, answered from the device first
 *   atlas   whole map archives the reader saved from the menu (lib/offline-atlas.ts writes it)
 *
 * Map archives are content-named, so `tiles` and `atlas` outlive editions. Never touched: other
 * byte-range requests, audio and video, and anything that is not a GET.
 */

const SHELL = `shell-${version}`;
const PAGES = `pages-${version}`;
const DATA = `data-${version}`;
// Pictures do not change with a deploy, so they outlive editions; the cap keeps the store modest.
const IMAGES = "images";
const KEEP = new Set([SHELL, PAGES, DATA, IMAGES, TILE_CACHE, ATLAS_CACHE]);
const PAGE_LIMIT = 150;
const DATA_LIMIT = 300;
const IMAGE_LIMIT = 120;
// A piece is a directory or one tile, mostly a few to a few dozen kilobytes.
const TILE_LIMIT = 3000;

const OFFLINE_PAGE = "/offline";
const SHELL_PAGES = ["/", "/atlas", OFFLINE_PAGE];
/** What the home page, and a press from it to the map, read besides the pages themselves. */
const SHELL_DATA = ["/__data.json", "/opening.json", "/atlas/__data.json", "/atlas/side.json"];
// `immutable` paths are relative to the site root; the fetch handler compares URL pathnames. The
// few static files are named here rather than taken from `assets`, which would put all ~7,800
// files of the static folder (data, tiles, preview cards) into this script.
const SHELL_ASSETS = [
  ...immutable.map((file) => `/${file.path}`),
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/apple-touch-icon.png",
];
const SHELL_ASSET_SET = new Set(SHELL_ASSETS);
// Servers mark files "Vary: Origin" for CORS, and a module a page imports carries an Origin header
// the install-time copy did not, so lookups ignore Vary; every stored URL has one body regardless.

const DATA_ORIGIN = (import.meta.env.PUBLIC_DATA_ORIGIN ?? "").trim().replace(/\/+$/, "");
// The same rule as `tileOrigin` in lib/api.ts, which the globe reads tiles through.
const TILE_ORIGIN = DATA_ORIGIN || (import.meta.env.PROD ? PRODUCTION_TILE_ORIGIN : "");

/** A page fetched through a redirect cannot answer a navigation, so it is stored as a fresh copy. */
async function storable(response: Response): Promise<Response> {
  if (!response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function precache(): Promise<void> {
  const cache = await caches.open(SHELL);
  await cache.addAll(SHELL_ASSETS);
  for (const path of [...SHELL_PAGES, ...SHELL_DATA]) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Could not save ${path} for offline use: ${response.status}`);
    await cache.put(path, await storable(response));
  }
}

/** Drops the oldest entries past `limit`; cache keys come back in the order they were stored. */
async function trim(cache: Cache, limit: number): Promise<void> {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(key);
}

async function remember(
  cacheName: string,
  key: Request | string,
  response: Response,
  limit: number,
) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, await storable(response));
    await trim(cache, limit);
  } catch (error) {
    // A full disk or quota only means this copy is not kept; the reader still has the live one.
    console.warn("Palimpsest offline store: could not keep a copy", error);
  }
}

async function fromShell(request: Request): Promise<Response> {
  const cached = await caches.match(request, { cacheName: SHELL, ignoreVary: true });
  return cached ?? fetch(request);
}

/** Pages answer from the device when they can and refresh in the background. */
async function page(event: FetchEvent, url: URL): Promise<Response> {
  const key = url.origin + url.pathname;
  const cached =
    (await caches.match(key, { cacheName: PAGES, ignoreVary: true })) ??
    (await caches.match(key, { cacheName: SHELL, ignoreVary: true }));
  const network = fetch(event.request).then((response) => {
    if (response.ok && response.type === "basic") {
      event.waitUntil(remember(PAGES, key, response.clone(), PAGE_LIMIT));
    }
    return response;
  });
  if (cached) {
    event.waitUntil(network.catch(() => undefined));
    return cached;
  }
  try {
    return await network;
  } catch {
    return (
      (await caches.match(OFFLINE_PAGE, { cacheName: SHELL, ignoreVary: true })) ?? Response.error()
    );
  }
}

/** A page whose address has a query: the network answers, and the saved page only when offline. */
async function freshPage(event: FetchEvent, url: URL): Promise<Response> {
  try {
    return await fetch(event.request);
  } catch {
    const key = url.origin + url.pathname;
    return (
      (await caches.match(key, { cacheName: PAGES, ignoreVary: true })) ??
      (await caches.match(key, { cacheName: SHELL, ignoreVary: true })) ??
      (await caches.match(OFFLINE_PAGE, { cacheName: SHELL, ignoreVary: true })) ??
      Response.error()
    );
  }
}

async function staleWhileRevalidate(event: FetchEvent): Promise<Response> {
  const cached =
    (await caches.match(event.request, { cacheName: DATA, ignoreVary: true })) ??
    // Pages are written in the build, so the query a press adds to their data changes nothing.
    (await caches.match(event.request, { cacheName: SHELL, ignoreVary: true, ignoreSearch: true }));
  const network = fetch(event.request).then((response) => {
    if (response.ok) event.waitUntil(remember(DATA, event.request, response.clone(), DATA_LIMIT));
    return response;
  });
  if (cached) {
    event.waitUntil(network.catch(() => undefined));
    return cached;
  }
  return network;
}

/**
 * Pictures go to the network first: museum and Wikimedia servers sometimes refuse a burst, and a
 * refusal kept on the device would hide that picture for good. The saved copy is for offline.
 */
async function image(event: FetchEvent): Promise<Response> {
  try {
    const response = await fetch(event.request);
    // Only a readable success is kept: a cross-site picture without CORS is opaque, so its status is
    // hidden (a refusal would be kept as if it were the picture) and browsers count each one as
    // megabytes of quota.
    if (response.ok) {
      event.waitUntil(remember(IMAGES, event.request, response.clone(), IMAGE_LIMIT));
    }
    return response;
  } catch (error) {
    const cached = await caches.match(event.request, { cacheName: IMAGES, ignoreVary: true });
    if (cached) return cached;
    throw error;
  }
}

/** A piece of an archive as the answer to a byte-range request, with the archive's ETag kept. */
function partial(
  body: BodyInit,
  start: number,
  end: number,
  size: string,
  etag: string | null,
): Response {
  const headers = new Headers({
    "content-range": `bytes ${start}-${end}/${size}`,
    "content-length": String(end - start + 1),
    "content-type": "application/octet-stream",
  });
  if (etag) headers.set("etag", etag);
  return new Response(body, { status: 206, headers });
}

/**
 * A piece of map: from the saved whole archive if there is one, else from the pieces kept, else
 * from the network, keeping what comes back. The Cache API cannot hold a 206, so a piece is kept
 * as a 200 under a key naming its bytes, with the server's Content-Range and ETag beside it.
 */
async function tile(event: FetchEvent, url: URL): Promise<Response> {
  const range = parseByteRange(event.request.headers.get("range"));
  if (!range) return fetch(event.request);
  const archive = url.origin + url.pathname;

  const whole = await caches.match(archive, { cacheName: ATLAS_CACHE, ignoreVary: true });
  if (whole) {
    const blob = await whole.blob();
    if (range.start < blob.size) {
      const end = Math.min(range.end, blob.size - 1);
      const piece = blob.slice(range.start, end + 1);
      return partial(piece, range.start, end, String(blob.size), whole.headers.get("etag"));
    }
  }

  const key = pieceKey(url, range.start, range.end);
  const kept = await caches.match(key, { cacheName: TILE_CACHE, ignoreVary: true });
  if (kept) {
    const contentRange = kept.headers.get("content-range") ?? "";
    const m = /^bytes (\d+)-(\d+)\/(\d+|\*)$/.exec(contentRange);
    if (m)
      return partial(
        await kept.blob(),
        Number(m[1]),
        Number(m[2]),
        m[3] ?? "*",
        kept.headers.get("etag"),
      );
  }

  const response = await fetch(event.request);
  if (response.status === 206 && response.headers.get("content-range")) {
    const copy = response.clone();
    event.waitUntil(
      (async () => {
        const headers = new Headers({ "content-range": copy.headers.get("content-range") ?? "" });
        const etag = copy.headers.get("etag");
        if (etag) headers.set("etag", etag);
        await remember(TILE_CACHE, key, new Response(await copy.blob(), { headers }), TILE_LIMIT);
      })(),
    );
  }
  return response;
}

function route(event: FetchEvent): Promise<Response> | null {
  const { request } = event;
  const url = new URL(request.url);
  const choice = decide(
    {
      method: request.method,
      hasRange: request.headers.has("range"),
      destination: request.destination,
      mode: request.mode,
      url,
    },
    {
      origin: self.location.origin,
      dataOrigin: DATA_ORIGIN,
      tileOrigin: TILE_ORIGIN || self.location.origin,
      shellAssets: SHELL_ASSET_SET,
    },
  );
  switch (choice) {
    case "shell":
      return fromShell(request);
    case "page":
      return page(event, url);
    case "fresh-page":
      return freshPage(event, url);
    case "data":
      return staleWhileRevalidate(event);
    case "image":
      return image(event);
    case "tile":
      return tile(event, url);
    case null:
      return null;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (!KEEP.has(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const response = route(event);
  if (response) event.respondWith(response);
});

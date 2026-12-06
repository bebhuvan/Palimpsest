import { version } from "$app/env";
import { immutable } from "$app/manifest";
import { self } from "$app/service-worker";
import { decide } from "./route.ts";

/*
 * The installed app's offline memory. Every deploy has its own `version`, so a new edition installs
 * beside the old one and waits; the page asks the reader before swapping (see AppNotices.svelte),
 * and only then are the old edition's caches cleared.
 *
 *   shell   the built scripts, styles and fonts, the icons, the globe page and the offline page,
 *           saved on install and served from the device first
 *   pages   pages the reader has opened, served at once and refreshed behind the scenes
 *   data    the JSON the pages read, served the same way
 *   images  pictures the reader has seen (this site's, and others' that allow it), fetched fresh
 *           while online and kept for offline
 *
 * Never touched: map tiles (huge byte-range archives that already sit on Cloudflare's CDN), any
 * request with a Range header, audio and video, and anything that is not a GET.
 */

const SHELL = `shell-${version}`;
const PAGES = `pages-${version}`;
const DATA = `data-${version}`;
// Pictures do not change with a deploy, so they outlive editions; the cap keeps the store modest.
const IMAGES = "images";
const KEEP = new Set([SHELL, PAGES, DATA, IMAGES]);
const PAGE_LIMIT = 150;
const DATA_LIMIT = 300;
const IMAGE_LIMIT = 120;

const OFFLINE_PAGE = "/offline";
const SHELL_PAGES = ["/", OFFLINE_PAGE];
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
  for (const path of SHELL_PAGES) {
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
  const cached = await caches.match(event.request, { cacheName: DATA, ignoreVary: true });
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
    { origin: self.location.origin, dataOrigin: DATA_ORIGIN, shellAssets: SHELL_ASSET_SET },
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

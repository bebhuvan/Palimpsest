import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { olderBrowsers } from "./older-browsers.ts";
import { PRODUCTION_TILE_ORIGIN } from "./src/lib/tile-origin.ts";

type CspScheme = "http" | "https";
type CspOrigin =
  | `${CspScheme}://${string}.${string}`
  | `${CspScheme}://${string}.${string}:${number}`
  | `${CspScheme}://localhost`
  | `${CspScheme}://localhost:${number}`;

function formatHostWithPort(
  scheme: CspScheme,
  hostname: string,
  portNum: number | null,
): CspOrigin | undefined {
  if (hostname === "localhost") {
    return portNum !== null ? `${scheme}://localhost:${portNum}` : `${scheme}://localhost`;
  }
  const dot = hostname.indexOf(".");
  if (dot <= 0 || dot >= hostname.length - 1) return undefined;
  const head = hostname.slice(0, dot);
  const tail = hostname.slice(dot + 1);
  return portNum !== null
    ? `${scheme}://${head}.${tail}:${portNum}`
    : `${scheme}://${head}.${tail}`;
}

function parseCspOrigin(raw: string | undefined): CspOrigin | undefined {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return undefined;
  try {
    const url = new URL(trimmed);
    const scheme: CspScheme | null =
      url.protocol === "https:" ? "https" : url.protocol === "http:" ? "http" : null;
    if (!scheme || !url.hostname) return undefined;
    const portNum = url.port ? Number(url.port) : null;
    if (portNum !== null && (!Number.isInteger(portNum) || portNum <= 0)) return undefined;
    return formatHostWithPort(scheme, url.hostname, portNum);
  } catch {
    return undefined;
  }
}

const vaultDir = fileURLToPath(new URL("../../data/vault", import.meta.url));
const dataOrigin = parseCspOrigin(process.env.PUBLIC_DATA_ORIGIN);

export default defineConfig({
  envPrefix: ["VITE_", "PUBLIC_"],
  // These browsers read light-dark() themselves, so the build leaves it alone; older ones get plain
  // colours from older-browsers.ts.
  build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"] },
  plugins: [
    olderBrowsers(),
    sveltekit({
      // Stylesheets up to 16 KB go inline in the page so first paint waits only for the large page
      // sheet; PageSpeed counted 9 render-blocking sheets on the home page.
      inlineStyleThreshold: 16 * 1024,
      // Root-relative `/_app/...` URLs so nested 404 routes (`/story/missing`, `/dossier/missing`)
      // still load stylesheets and scripts cleanly instead of resolving `./_app/` against the subpath.
      paths: { relative: false },
      adapter: adapter({
        pages: "build",
        assets: "build",
        strict: true,
      }),
      // AppNotices.svelte registers the service worker itself, so a new edition waits for the
      // reader's word instead of swapping in mid-read.
      serviceWorker: { register: false },
      prerender: {
        // Short histories are staged in the gitignored data/ folder, so a fresh checkout (CI) has
        // none and their route draws no page. With the vault present, losing them is still an error.
        handleUnseenRoutes: ({ routes, message }) => {
          const onlyStories = routes.every((route) => route === "/story/[slug]");
          if (!onlyStories || existsSync(vaultDir)) throw new Error(message);
        },
      },
      // Strict CSP as a <meta> tag on every prerendered page, with hashes for SvelteKit's own
      // inline boot script. Images may come only from the four open-access hosts in the data.
      csp: {
        mode: "hash",
        directives: {
          "default-src": ["self"],
          // Cloudflare Web Analytics: the edge injects this cookieless beacon to count visitors; it
          // reports to this site's own /cdn-cgi/rum, which connect-src 'self' already allows.
          "script-src": ["self", "https://static.cloudflareinsights.com"],
          "style-src": ["self", "unsafe-inline"],
          "img-src": [
            "self",
            "data:",
            "blob:",
            "https://thumb.wikimedia.org",
            "https://upload.wikimedia.org",
            "https://images.metmuseum.org",
            // images.metmuseum.org answers every picture with a redirect here.
            "https://images2.metmuseum.org",
            "https://openaccess-cdn.clevelandart.org",
            "https://www.artic.edu",
            "https://archive.org",
            "https://*.archive.org",
            "https://*.us.archive.org",
            ...(dataOrigin ? [dataOrigin] : []),
          ],
          "media-src": [
            "self",
            "https://upload.wikimedia.org",
            "https://archive.org",
            "https://*.archive.org",
            "https://*.us.archive.org",
          ],
          "font-src": ["self"],
          "connect-src": ["self", PRODUCTION_TILE_ORIGIN, ...(dataOrigin ? [dataOrigin] : [])],
          "worker-src": ["self", "blob:"],
          "manifest-src": ["self"],
          "object-src": ["none"],
          "base-uri": ["self"],
          "form-action": ["self"],
        },
      },
    }),
  ],
});

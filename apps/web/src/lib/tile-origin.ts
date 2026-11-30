/**
 * Production home of the `.pmtiles` map archives: a public R2 bucket on its own subdomain.
 * Cloudflare's CDN answers the map's byte-range requests from cache there, so tiles never
 * invoke (or bill) the Worker. Read by `api.ts` and by the CSP in `vite.config.ts`.
 */
export const PRODUCTION_TILE_ORIGIN = "https://tiles.palimpsest.world";

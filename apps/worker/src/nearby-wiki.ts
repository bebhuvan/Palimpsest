import {
  CoordsSchema,
  type NearbyWikiPlace,
  NearbyWikiPlaceSchema,
  NearbyWikiResponseSchema,
  roundCoordToGrid,
} from "@palimpsest/schema";
import { errorResponse, jsonResponse } from "./http.ts";

const WIKI_USER_AGENT =
  "Palimpsest/1.0 (https://palimpsest-beta.workers.dev; cosmopolitan historical atlas)";
const LONG_CACHE = "public, max-age=604800, stale-while-revalidate=86400";

function toWikiPlace(raw: unknown): NearbyWikiPlace | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const pageId = item.pageid;
  if (typeof pageId !== "number" || !Number.isInteger(pageId) || pageId <= 0) return null;
  const dist = typeof item.dist === "number" ? Math.round(item.dist) : -1;
  const parsed = NearbyWikiPlaceSchema.safeParse({
    title: item.title,
    pageId,
    distMeters: dist,
    lat: item.lat,
    lon: item.lon,
    url: `https://en.wikipedia.org/?curid=${pageId}`,
  });
  return parsed.success ? parsed.data : null;
}

/**
 * Query English Wikipedia GeoSearch around quantized 0.05-degree coordinates, caching upstream
 * responses for 7 days at Cloudflare's edge and failing closed with an empty list on error.
 */
export async function handleNearbyWikiRequest(
  url: URL,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const rawLat = url.searchParams.get("lat");
  const rawLon = url.searchParams.get("lon");
  if (!rawLat?.trim() || !rawLon?.trim()) {
    return errorResponse(400, "Missing lat or lon parameter");
  }
  const coordsRes = CoordsSchema.safeParse([Number(rawLon), Number(rawLat)]);
  if (!coordsRes.success) return errorResponse(400, "Invalid lat/lon coordinates");

  const rLon = roundCoordToGrid(coordsRes.data[0]);
  const rLat = roundCoordToGrid(coordsRes.data[1]);
  const emptyPayload = NearbyWikiResponseSchema.parse({
    schemaVersion: 1,
    lat: rLat,
    lon: rLon,
    places: [],
  });
  const wikiUrl =
    "https://en.wikipedia.org/w/api.php?action=query&list=geosearch" +
    `&gscoord=${rLat}%7C${rLon}&gsradius=10000&gslimit=6&format=json`;

  try {
    const res = await fetchFn(wikiUrl, {
      headers: { "User-Agent": WIKI_USER_AGENT },
      cf: { cacheTtl: 604800, cacheEverything: true },
    });
    if (!res.ok) return jsonResponse(emptyPayload, 200, "public, max-age=300");
    const json = (await res.json()) as { query?: { geosearch?: unknown } };
    const rawList = Array.isArray(json.query?.geosearch) ? json.query.geosearch : [];
    const places = rawList
      .map(toWikiPlace)
      .filter((place): place is NearbyWikiPlace => place !== null);
    return jsonResponse(
      NearbyWikiResponseSchema.parse({ schemaVersion: 1, lat: rLat, lon: rLon, places }),
      200,
      LONG_CACHE,
    );
  } catch {
    return jsonResponse(emptyPayload, 200, "public, max-age=300");
  }
}

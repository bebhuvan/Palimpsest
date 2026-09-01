// Natural Earth source fetcher (P1 ⑩): the base map's land polygons. NE 110m
// land is public domain; pinned to an immutable tag of the canonical vector
// repo. Same pin-verified discipline as every fetcher (I6).

import type { CacheEntry, SnapshotCache } from "../cache";
import { type FetchLike, fetchPinnedSource, type PinnedSource } from "./cliopatria";

/** v5.1.2 geojson/ne_110m_land.geojson — 138,160 bytes, sha256 verified at download. */
export const NATURAL_EARTH_LAND_PIN: PinnedSource = {
  sourceId: "natural-earth",
  recordId: "ne_110m_land",
  title: "Natural Earth 110m land polygons",
  url: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson",
  version: "v5.1.2",
  checksumSha256: "9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9",
};

export function fetchNaturalEarthLand(
  cache: SnapshotCache,
  fetchImpl: FetchLike = fetch as FetchLike,
  pin: PinnedSource = NATURAL_EARTH_LAND_PIN,
): Promise<CacheEntry & { bytes: Uint8Array }> {
  return fetchPinnedSource(pin, cache, fetchImpl, { maxBytes: 8 * 1024 * 1024 });
}

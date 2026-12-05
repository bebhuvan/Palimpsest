import {
  type LibraryAxis,
  type LibraryQueryResponse,
  LibraryQueryResponseSchema,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";

export interface LibraryQueryParams {
  year: Year;
  window: number;
  axis: LibraryAxis;
  region?: WorldRegion | "all" | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
}

/**
 * Ask the Worker for scanned books around a year. Returns null when the Library index is not
 * available (local `npm run dev`, or before it is seeded), so the shelf simply stays hidden.
 */
export async function queryLibrary(
  params: LibraryQueryParams,
): Promise<LibraryQueryResponse | null> {
  const sp = new URLSearchParams({
    year: String(params.year),
    window: String(params.window),
    axis: params.axis,
  });
  if (params.region !== undefined && params.region !== "all") sp.set("region", params.region);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (params.offset !== undefined) sp.set("offset", String(params.offset));
  try {
    const res = await fetch(`/api/v1/library?${sp}`);
    if (!res.ok) return null;
    return LibraryQueryResponseSchema.parse(await res.json());
  } catch {
    return null;
  }
}

/** The scan's cover image and its reading page at the Internet Archive. */
export function iaCoverUrl(iaId: string): string {
  return `https://archive.org/services/img/${encodeURIComponent(iaId)}`;
}

export function iaReadUrl(iaId: string): string {
  return `https://archive.org/details/${encodeURIComponent(iaId)}`;
}

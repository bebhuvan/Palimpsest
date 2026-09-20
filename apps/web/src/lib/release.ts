// Client-side release reader (I6): resolves latest.json → release manifest →
// artifact bytes through the shared fail-closed loader in @palimpsest/contracts.
// The browser verifies checksums; it never renders unverified bytes.
import type {
  EntityRecord,
  GroundIndex,
  PlaceMomentSidebar,
  PointLayers,
  SearchIndex,
  WalkIndex,
  YearDossier,
} from "@palimpsest/contracts";
import { loadRelease, type ReleaseLoader } from "@palimpsest/contracts/release";

async function releaseLoader(): Promise<ReleaseLoader> {
  return {
    fetchObject: async (key) => {
      const response = await fetch(
        `/data/${key}`,
        key === "latest.json" ? { cache: "no-cache" } : { cache: "force-cache" },
      );
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`/data/${key}: HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}

/** Load one year dossier from the published release, checksum-verified. */
export async function loadYearDossier(year: number): Promise<YearDossier> {
  const release = await loadRelease(await releaseLoader());
  const bytes = await release.artifact(`year/${year}.json`);
  return JSON.parse(new TextDecoder().decode(bytes)) as YearDossier;
}

/** Distinguishing absence: an unlisted artifact means no record is published. */
export class RecordNotPublished extends Error {
  constructor(slug: string) {
    super(`no record published for ${slug}`);
  }
}

/** Load one entity record from the published release, checksum-verified. */
export async function loadEntityRecord(slug: string): Promise<EntityRecord> {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new RecordNotPublished(slug);
  const release = await loadRelease(await releaseLoader());
  const key = `entities/${slug}.json`;
  if (!release.manifest.artifacts.some((a) => a.key === key)) {
    throw new RecordNotPublished(slug);
  }
  const bytes = await release.artifact(key);
  return JSON.parse(new TextDecoder().decode(bytes)) as EntityRecord;
}

let searchIndexPromise: Promise<SearchIndex> | null = null;

/** Load the release's search index (checksum-verified), memoized per page load.
 * A failure is not memoized — closing and reopening the overlay retries. */
export function loadSearchIndex(): Promise<SearchIndex> {
  searchIndexPromise ??= (async () => {
    try {
      const release = await loadRelease(await releaseLoader());
      const bytes = await release.artifact("search/index.json");
      return JSON.parse(new TextDecoder().decode(bytes)) as SearchIndex;
    } catch (err) {
      searchIndexPromise = null;
      throw err;
    }
  })();
  return searchIndexPromise;
}

/** Distinguishing absence: no briefing is published for this door+year. */
export class BriefingNotPublished extends Error {
  constructor(slug: string, year: number) {
    super(`no place briefing published for ${slug} at ${year}`);
  }
}

/** Load one compiled place briefing from the published release,
 * checksum-verified (ship pass). */
export async function loadPlaceSidebar(slug: string, year: number): Promise<PlaceMomentSidebar> {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new BriefingNotPublished(slug, year);
  const release = await loadRelease(await releaseLoader());
  const key = `places/${slug}/${year}.json`;
  if (!release.manifest.artifacts.some((a) => a.key === key)) {
    throw new BriefingNotPublished(slug, year);
  }
  const bytes = await release.artifact(key);
  return JSON.parse(new TextDecoder().decode(bytes)) as PlaceMomentSidebar;
}

/** Load the entity point layers (P3 ㉓) from the published release,
 * checksum-verified. */
export async function loadPointLayers(): Promise<PointLayers> {
  const release = await loadRelease(await releaseLoader());
  const bytes = await release.artifact("points/layers.json");
  return JSON.parse(new TextDecoder().decode(bytes)) as PointLayers;
}

let groundIndexPromise: Promise<GroundIndex> | null = null;

/** Load the who-walked-this-ground index (P4 ㉘) from the published release,
 * checksum-verified; memoized per page load. A failure is not memoized — the
 * locate button can retry. */
export function loadGroundIndex(): Promise<GroundIndex> {
  groundIndexPromise ??= (async () => {
    try {
      const release = await loadRelease(await releaseLoader());
      const bytes = await release.artifact("ground/index.json");
      return JSON.parse(new TextDecoder().decode(bytes)) as GroundIndex;
    } catch (err) {
      groundIndexPromise = null;
      throw err;
    }
  })();
  return groundIndexPromise;
}

let walkIndexPromise: Promise<WalkIndex> | null = null;

/** Load the curated walks (P4 ㉗) from the published release,
 * checksum-verified; memoized per page load. A failure is not memoized. */
export function loadWalkIndex(): Promise<WalkIndex> {
  walkIndexPromise ??= (async () => {
    try {
      const release = await loadRelease(await releaseLoader());
      const bytes = await release.artifact("walks/index.json");
      return JSON.parse(new TextDecoder().decode(bytes)) as WalkIndex;
    } catch (err) {
      walkIndexPromise = null;
      throw err;
    }
  })();
  return walkIndexPromise;
}

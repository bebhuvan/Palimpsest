// Client-side release reader (I6): resolves latest.json → release manifest →
// artifact bytes through the shared fail-closed loader in @palimpsest/contracts.
// The browser verifies checksums; it never renders unverified bytes.
import type { EntityRecord, SearchIndex, YearDossier } from "@palimpsest/contracts";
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

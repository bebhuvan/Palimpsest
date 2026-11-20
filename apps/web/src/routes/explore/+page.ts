import {
  type ArchivesIndex,
  ArchivesIndexSchema,
  AtlasIndexSchema,
  EntitySummariesSchema,
} from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [idxRes, entRes, archRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/entities-index.json"),
    fetch("/api/v1/archives.json").catch(() => null),
  ]);
  if (!idxRes.ok) throw new Error(`Failed to load atlas-index.json (${idxRes.status})`);
  if (!entRes.ok) throw new Error(`Failed to load entities-index.json (${entRes.status})`);

  let archives: ArchivesIndex | null = null;
  if (archRes?.ok) {
    try {
      archives = ArchivesIndexSchema.parse(await archRes.json());
    } catch {
      archives = null;
    }
  }

  return {
    index: AtlasIndexSchema.parse(await idxRes.json()),
    entities: EntitySummariesSchema.parse(await entRes.json()),
    archives,
  };
};

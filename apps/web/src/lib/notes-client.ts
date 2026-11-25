import { type DotNote, type DotNotesShard, DotNotesShardSchema } from "@palimpsest/schema";
import { dataUrl } from "#lib/api.ts";

const shardCache = new Map<string, Promise<DotNotesShard | null>>();

function loadShard(shardName: string): Promise<DotNotesShard | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const existing = shardCache.get(shardName);
  if (existing) return existing;
  const promise = fetch(dataUrl(`/api/v1/notes/${encodeURIComponent(shardName)}.json`))
    .then(async (res) => {
      if (!res.ok) return null;
      const parsed = DotNotesShardSchema.safeParse(await res.json());
      return parsed.success ? parsed.data : null;
    })
    .catch(() => {
      shardCache.delete(shardName);
      return null;
    });
  shardCache.set(shardName, promise);
  return promise;
}

/** Lazy-load and cache a compiled sharded dot note for a city, language, or archive dot. */
export async function loadDotNote(shardName: string, key: string): Promise<DotNote | null> {
  if (!shardName || !key) return null;
  const shard = await loadShard(shardName);
  return shard?.[key] ?? null;
}

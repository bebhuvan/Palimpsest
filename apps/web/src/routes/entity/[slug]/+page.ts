import { EntityRecordSchema, PeopleShardSchema, personShard } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

/**
 * Curated entities have a file each; People of the Age live in 256 shared shards (to keep the
 * deploy under its file cap), so a missing entity file falls through to the person's shard.
 */
export const load: PageLoad = async ({ fetch, params }) => {
  const res = await fetch(`/api/v1/entities/${params.slug}.json`);
  if (res.ok) return { entity: EntityRecordSchema.parse(await res.json()) };
  const shard = await fetch(`/api/v1/people/${personShard(params.slug)}.json`);
  const person = shard.ok ? PeopleShardSchema.parse(await shard.json())[params.slug] : undefined;
  if (!person) throw new Error(`Entity "${params.slug}" not found (${res.status})`);
  return { entity: person };
};

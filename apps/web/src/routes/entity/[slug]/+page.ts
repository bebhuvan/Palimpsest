import { EntityRecordSchema, seaOf } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch, params, data }) => {
  const res = await fetch(`/api/v1/entities/${params.slug}.json`);
  if (!res.ok) throw new Error(`Entity "${params.slug}" not found (${res.status})`);
  return {
    ...data,
    entity: EntityRecordSchema.parse(await res.json()),
    water: seaOf(data.realm?.sheet.year ?? data.years.year),
  };
};

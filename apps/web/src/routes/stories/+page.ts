import { ShortHistoriesIndexSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const res = await fetch("/api/v1/stories-index.json");
  if (!res.ok) {
    return { stories: [] };
  }
  const index = ShortHistoriesIndexSchema.parse(await res.json());
  return { stories: index.stories };
};

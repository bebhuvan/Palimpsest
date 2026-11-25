import { AtlasIndexSchema, GlobalArcsSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [indexRes, arcsRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/global-arcs.json"),
  ]);
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  if (!arcsRes.ok) throw new Error(`Failed to load global-arcs.json (${arcsRes.status})`);
  const parsedIndex = AtlasIndexSchema.parse(await indexRes.json());
  const globalArcs = GlobalArcsSchema.parse(await arcsRes.json());
  return {
    index: {
      ...parsedIndex,
      globalArcs: parsedIndex.globalArcs.length > 0 ? parsedIndex.globalArcs : globalArcs,
    },
  };
};

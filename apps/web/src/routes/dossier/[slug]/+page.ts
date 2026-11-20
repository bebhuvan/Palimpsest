import { AtlasIndexSchema, DossierSchema } from "@atlas/schema";
import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () => [
  { slug: "indian-ocean-1607" },
  { slug: "vijayanagara-1520" },
  { slug: "year-1543" },
  { slug: "constantinople-1425" },
  { slug: "timbuktu-1325" },
  { slug: "cambridge-1692" },
];

export const load: PageLoad = async ({ params, fetch }) => {
  const [indexRes, dossierRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch(`/api/v1/dossiers/${params.slug}.json`),
  ]);
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  if (!dossierRes.ok) throw new Error(`Unknown dossier "${params.slug}" (${dossierRes.status})`);
  return {
    index: AtlasIndexSchema.parse(await indexRes.json()),
    dossier: DossierSchema.parse(await dossierRes.json()),
  };
};

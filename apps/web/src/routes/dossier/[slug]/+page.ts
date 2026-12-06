import { DossierSchema } from "@palimpsest/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params, fetch, data }) => {
  const dossierRes = await fetch(`/api/v1/dossiers/${params.slug}.json`);
  if (!dossierRes.ok) throw new Error(`Unknown dossier "${params.slug}" (${dossierRes.status})`);
  return {
    ...data,
    dossier: DossierSchema.parse(await dossierRes.json()),
  };
};

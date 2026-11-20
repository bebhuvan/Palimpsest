import { AtlasIndexSchema, DossierSchema } from "@atlas/schema";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const [indexRes, dossierRes] = await Promise.all([
    fetch("/api/v1/atlas-index.json"),
    fetch("/api/v1/dossiers/indian-ocean-1607.json"),
  ]);
  if (!indexRes.ok) throw new Error(`Failed to load atlas-index.json (${indexRes.status})`);
  if (!dossierRes.ok) throw new Error(`Failed to load seed dossier (${dossierRes.status})`);
  const index = AtlasIndexSchema.parse(await indexRes.json());
  const initialDossier = DossierSchema.parse(await dossierRes.json());
  return { index, initialDossier };
};

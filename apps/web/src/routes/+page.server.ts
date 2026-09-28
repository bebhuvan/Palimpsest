import { readDossiers } from "$lib/fixtures.server";
import type { PageServerLoad } from "./$types";

/** The front page lists every dossier the build holds, years first in time order. */
export const load: PageServerLoad = () => {
  const years = readDossiers()
    .flatMap((dossier) => (dossier.unit.kind === "year" ? [dossier.unit.year] : []))
    .sort((a, b) => a - b);
  return { years };
};

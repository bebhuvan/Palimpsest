import { readDossiers } from "$lib/fixtures.server";
import type { PageServerLoad } from "./$types";

/** The front page lists every dossier the build holds: years in time order, then place-eras. */
export const load: PageServerLoad = () => {
  const dossiers = readDossiers();
  const years = dossiers
    .flatMap((dossier) => (dossier.unit.kind === "year" ? [dossier.unit.year] : []))
    .sort((a, b) => a - b);
  const places = dossiers
    .flatMap((dossier) =>
      dossier.unit.kind === "place-era"
        ? [{ href: `/place/${dossier.unit.place}/${dossier.unit.band}`, title: dossier.title }]
        : [],
    )
    .sort((a, b) => a.title.localeCompare(b.title));
  return { years, places };
};

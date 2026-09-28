import { error } from "@sveltejs/kit";
import { readDossiers } from "$lib/fixtures.server";
import type { EntryGenerator, PageServerLoad } from "./$types";

/** One prerendered page per place-era dossier the build holds. */
export const entries: EntryGenerator = () =>
  readDossiers().flatMap((dossier) =>
    dossier.unit.kind === "place-era"
      ? [{ place: dossier.unit.place, band: dossier.unit.band }]
      : [],
  );

export const load: PageServerLoad = ({ params }) => {
  const dossier = readDossiers().find(
    (candidate) =>
      candidate.unit.kind === "place-era" &&
      candidate.unit.place === params.place &&
      candidate.unit.band === params.band,
  );
  if (dossier === undefined) error(404, `no dossier for ${params.place}, ${params.band}`);
  return { dossier };
};

import { error } from "@sveltejs/kit";
import { readDossiers } from "$lib/fixtures.server";
import type { EntryGenerator, PageServerLoad } from "./$types";

/** One prerendered page per year dossier fixture; the compile step points this at build output. */
export const entries: EntryGenerator = () => {
  const years: { year: string }[] = [];
  for (const dossier of readDossiers()) {
    if (dossier.unit.kind === "year") years.push({ year: String(dossier.unit.year) });
  }
  return years;
};

export const load: PageServerLoad = ({ params }) => {
  const year = Number(params.year);
  const dossier = readDossiers().find(
    (candidate) => candidate.unit.kind === "year" && candidate.unit.year === year,
  );
  if (dossier === undefined) error(404, `no dossier for year ${params.year}`);
  return { dossier };
};

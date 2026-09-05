// /lens/spike/<lens> (P3 ㉔): static design artifact — the params select which
// of the six treatments renders. Prerendered with the pages the spike index
// links to.
import { error } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

export const prerender = true;

export const load: PageLoad = async ({ params, fetch }) => {
  const spike = (await (await fetch("/spike/treatments.json")).json()) as {
    note: string;
    treatments: Record<string, { lens: string }>;
  };
  if (!(params.lens in spike.treatments))
    throw error(404, `no spike treatment for "${params.lens}"`);
  return {
    lens: params.lens,
    note: spike.note,
    treatment: spike.treatments[params.lens as keyof typeof spike.treatments],
  };
};

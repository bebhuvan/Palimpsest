// /lens/spike (P3 ㉔): the design spike's menu — six treatments of 1543, one
// per lens, each proposing a map grammar. The owner picks; the winner becomes
// the production grammar (I12) and this route retires with the spike.
import type { PageLoad } from "./$types";

export const prerender = true;

export const load: PageLoad = async ({ fetch }) => {
  const spike = (await (await fetch("/spike/treatments.json")).json()) as {
    note: string;
    treatments: Record<
      string,
      { lens: string; name: string; idea: string; hue: string; lines: unknown[]; nodes: unknown[] }
    >;
  };
  return {
    note: spike.note,
    treatments: Object.values(spike.treatments).map((t) => ({
      lens: t.lens,
      name: t.name,
      idea: t.idea,
      hue: t.hue,
      lines: t.lines.length,
      nodes: t.nodes.length,
    })),
  };
};

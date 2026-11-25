import type { PdBasis } from "@palimpsest/schema";

export interface ClearanceMeta {
  id: string;
  pubYear: number;
  authorDeathYear?: number;
  pdBasis: PdBasis;
}

/**
 * Light public-domain safety check: passes as soon as the edition is clear under at least one
 * recognized regime (e.g., pre-1930 US PD, India 60-year post-mortem, global life+70, or open CC).
 */
export function verifyArchiveClearance(meta: ClearanceMeta): PdBasis {
  const { id, pubYear, authorDeathYear, pdBasis } = meta;
  const open = pdBasis === "cc0" || pdBasis === "cc-by" || pdBasis === "cc-by-sa";
  const usPd = pdBasis === "pd-us" && pubYear <= 1930;
  const indiaPd =
    pdBasis === "pd-india" &&
    ((authorDeathYear !== undefined && authorDeathYear <= 1965) || pubYear <= 1925);
  const worldPd =
    pdBasis === "pd-worldwide" &&
    ((authorDeathYear !== undefined && authorDeathYear <= 1955) || pubYear <= 1900);
  if (open || usPd || indiaPd || worldPd) return pdBasis;
  throw new Error(`Archive "${id}" fails ${pdBasis} clearance check (pub=${pubYear})`);
}

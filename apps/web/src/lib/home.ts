import type { Coords, Year } from "@palimpsest/schema";
import type { Temper } from "#lib/tempers.ts";

/** A story as the home globe knows it. */
export interface HomeStory {
  slug: string;
  year: Year;
  title: string;
  at: Coords;
  temper: Temper;
}

/** Address queries that open the map itself; before the home page had its own globe they led here. */
const ATLAS_QUERIES = ["year", "lens", "dossier", "polity", "trail", "ground", "surprise"] as const;

/** Where an old map link to the home page should go now, or null for a plain visit. */
export function atlasAddress(search: string): string | null {
  const params = new URLSearchParams(search);
  return ATLAS_QUERIES.some((q) => params.has(q)) ? `/atlas${search}` : null;
}

const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** One flat colour part of the way to another. */
export function blend(from: string, to: string, t: number): string {
  const [a, b] = [channels(from), channels(to)];
  const mixed = a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

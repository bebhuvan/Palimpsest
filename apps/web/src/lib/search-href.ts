import type { SearchHit, Year } from "@palimpsest/schema";
import { polityHref } from "./polity-href.ts";

export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function coordsOrLensHref(hit: SearchHit, fallbackYear: Year, lens: string): string {
  if (!hit.coords) return `/atlas?year=${hit.year ?? fallbackYear}&lens=${lens}`;
  const lat = round3(hit.coords[1]);
  const lon = round3(hit.coords[0]);
  return `/atlas?ground=${lat},${lon}&year=${hit.year ?? fallbackYear}&lens=${lens}`;
}

function resolveDirectHitHref(hit: SearchHit): string | undefined {
  if (hit.kind === "trail") return `/trail/${hit.slug ?? hit.id.replace(/^trail:/, "")}`;
  if (hit.kind === "dossier") {
    return `/dossier/${hit.dossierSlug ?? hit.slug ?? hit.id.replace(/^dossier:/, "")}`;
  }
  if (hit.kind === "entity") {
    return `/entity/${hit.entitySlug ?? hit.slug ?? hit.id.replace(/^entity:/, "")}`;
  }
  if (hit.kind === "artifact" && hit.entitySlug) return `/entity/${hit.entitySlug}`;
  if (hit.kind === "polity" && hit.slug) return polityHref(hit.slug);
  return undefined;
}

/** Resolve a canonical browse/globe URL for any global search hit kind. */
export function searchHitHref(hit: SearchHit): string {
  const direct = resolveDirectHitHref(hit);
  if (direct) return direct;
  if (hit.kind === "polity" || hit.kind === "city" || hit.kind === "language") {
    return coordsOrLensHref(hit, 1543 as Year, "peoples");
  }
  if (hit.dossierSlug) return `/dossier/${hit.dossierSlug}`;
  const isVoice = hit.kind === "letter" || hit.kind === "volume";
  return coordsOrLensHref(hit, (isVoice ? 1800 : 1600) as Year, isVoice ? "voices" : "craft");
}

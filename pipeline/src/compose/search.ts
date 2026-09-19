// Search index compiler (P1 ⑮): derives the overlay's index from the release's
// own inputs at build time — the entity records, the year dossier, and the
// place pages the app serves statically. Deterministic, schema-parsed output.
// Because the inputs are exactly what the release ships, the index can never
// name an unpublished door (I3); every entry carries a standing line (I1).
import type {
  EntityRecord,
  PlaceMomentSidebar,
  SearchSection,
  YearDossier,
} from "@palimpsest/contracts";
import { SearchIndexSchema } from "@palimpsest/contracts/schemas";

/** A place page's search entry as the build inputs it: the sidebar surface the
 * static page renders. (Place artifacts join the release family at the repoint
 * slice; until then the pages are static, so their entries are explicit.) */
export interface PlaceSearchInput {
  href: string;
  title: string;
  detail: string;
}

/** The place page's display title ("Athens, 429 BC") — one formatting shared by
 * the search index and the walk compiler, so the two cannot drift. */
export function placeTitle(sidebar: PlaceMomentSidebar): string {
  const { year } = sidebar.moment;
  return `${sidebar.place.name}, ${year < 0 ? Math.abs(year) + " BC" : year}`;
}

/** The one place briefing the app serves statically, as a search input. */
export function placeSearchEntry(sidebar: PlaceMomentSidebar): PlaceSearchInput {
  return {
    href: `/place/${sidebar.place.door}/${sidebar.moment.year}`,
    title: placeTitle(sidebar),
    detail: sidebar.lede.text,
  };
}

const SECTION_RANK: Record<SearchSection, number> = { record: 0, year: 1, place: 2 };

/** Codepoint compare — deterministic across platforms (never localeCompare). */
function byText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function compareSearchEntries(
  a: { section: SearchSection; title: string; href: string },
  b: { section: SearchSection; title: string; href: string },
): number {
  return (
    SECTION_RANK[a.section] - SECTION_RANK[b.section] ||
    byText(a.title.toLowerCase(), b.title.toLowerCase()) ||
    byText(a.title, b.title) ||
    byText(a.href, b.href)
  );
}

export function buildSearchIndex(
  dossier: YearDossier,
  records: readonly EntityRecord[],
  places: readonly PlaceSearchInput[] = [],
): ReturnType<typeof SearchIndexSchema.parse> {
  // Door paths carry years as canonical decimal strings (±6 digits); a dossier
  // outside that range must die here with the cause named, not deep in a regex.
  if (Math.abs(dossier.year) > 999_999) {
    throw new Error(`year ${dossier.year} cannot be a door path — the index refuses it`);
  }
  const entries = [
    ...records.map((r) => ({
      href: `/record/${r.id}`,
      section: "record" as const,
      title: r.name,
      detail: r.summary,
    })),
    {
      href: `/year/${dossier.year}`,
      section: "year" as const,
      title: String(dossier.year),
      detail: dossier.lede.text,
    },
    ...places.map((p) => ({
      href: p.href,
      section: "place" as const,
      title: p.title,
      detail: p.detail,
    })),
  ];
  entries.sort(compareSearchEntries);
  const seen = new Set<string>();
  const deduped = entries.filter((entry) => {
    if (seen.has(entry.href)) return false;
    seen.add(entry.href);
    return true;
  });
  return SearchIndexSchema.parse({ entries: deduped });
}

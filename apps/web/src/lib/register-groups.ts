import { DIMENSIONS, type Dossier } from "@palimpsest/contracts";
import { DIMENSION_LABELS } from "./display";
import { markOf, type RegisterEntry } from "./records";

const MARK_ORDER = { event: 0, person: 1, work: 2, place: 3 } as const;

/**
 * The register grouped as a reader meets it: the chapters' dimensions in chapter order, then the
 * rest in the taxonomy's order; inside a group events first, then people, works and places, each
 * by heading.
 */
export function registerByChapter(dossier: Dossier): { label: string; entries: RegisterEntry[] }[] {
  const chapterOrder = dossier.chapters.map((chapter) => chapter.dimension);
  const order = [
    ...chapterOrder,
    ...DIMENSIONS.filter((dimension) => !chapterOrder.includes(dimension)),
  ];
  return order.flatMap((dimension) => {
    const entries = dossier.register
      .filter((entry) => entry.dimension === dimension)
      .sort(
        (a, b) =>
          MARK_ORDER[markOf(a.kind)] - MARK_ORDER[markOf(b.kind)] ||
          a.heading.localeCompare(b.heading),
      );
    return entries.length === 0 ? [] : [{ label: DIMENSION_LABELS[dimension], entries }];
  });
}

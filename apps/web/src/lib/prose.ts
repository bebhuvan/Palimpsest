import type { Paragraph } from "@palimpsest/contracts";

/**
 * One paragraph split at its verified door offsets. Doors are the only links in model text
 * (I7); everything outside a door stays plain text so the renderer never interprets it as
 * markup. Offsets are UTF-16 code units, matching the contract's own `.slice` validation, so
 * an astral character before a door shifts both bounds together.
 */
export type Segment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "door"; readonly record: string; readonly value: string };

export function paragraphSegments(paragraph: Paragraph): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const door of paragraph.doors) {
    if (door.start > cursor) {
      segments.push({ kind: "text", value: paragraph.text.slice(cursor, door.start) });
    }
    segments.push({
      kind: "door",
      record: door.record,
      value: paragraph.text.slice(door.start, door.end),
    });
    cursor = door.end;
  }
  if (cursor < paragraph.text.length) {
    segments.push({ kind: "text", value: paragraph.text.slice(cursor) });
  }
  return segments;
}

/**
 * Where a door leads. Record pages are not built yet (they arrive with the record slice), so a
 * door jumps to the entity's register note on the same page. The compiler opens doors to every
 * candidate's record, and most candidates have no register note, so a door whose record is not
 * on the page has nowhere to go and renders as plain text. Changing this one function moves
 * every door when records ship.
 */
export function recordHref(record: string, onPage: ReadonlySet<string>): string | undefined {
  return onPage.has(record) ? `#${record}` : undefined;
}

/** The context key under which a dossier page shares the records its register holds. */
export const RECORDS_ON_PAGE = Symbol("records-on-page");

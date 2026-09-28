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

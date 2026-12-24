/**
 * Lettering for a map plate: each place name tries the right of its mark, then the left, above and
 * below, and takes the first spot that stays inside the frame and clear of names already set and of
 * every mark. A name with no free spot is left out rather than printed over another.
 */
export interface PlateLabelInput {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The story's own place is lettered first, so it is never the one left out. */
  focal?: boolean;
}

export interface PlacedPlateLabel {
  name: string;
  left: number;
  top: number;
  side: "right" | "left" | "above" | "below";
}

interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

const GAP = 10;
const MARK = 9;

const overlaps = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

export function placePlateLabels(
  labels: readonly PlateLabelInput[],
  frame: { width: number; height: number },
  inset = 4,
): PlacedPlateLabel[] {
  const marks: Box[] = labels.map((p) => ({
    l: p.x - MARK,
    t: p.y - MARK,
    r: p.x + MARK,
    b: p.y + MARK,
  }));
  const taken: Box[] = [];
  const placed: PlacedPlateLabel[] = [];
  const order = [...labels].sort((a, b) => Number(Boolean(b.focal)) - Number(Boolean(a.focal)));
  for (const p of order) {
    const spots: [PlacedPlateLabel["side"], number, number][] = [
      ["right", p.x + GAP, p.y - p.height / 2],
      ["left", p.x - GAP - p.width, p.y - p.height / 2],
      ["above", p.x - p.width / 2, p.y - GAP - p.height],
      ["below", p.x - p.width / 2, p.y + GAP],
    ];
    for (const [side, left, top] of spots) {
      const box = { l: left, t: top, r: left + p.width, b: top + p.height };
      const inside =
        box.l >= inset &&
        box.t >= inset &&
        box.r <= frame.width - inset &&
        box.b <= frame.height - inset;
      if (!inside || taken.some((o) => overlaps(o, box)) || marks.some((m) => overlaps(m, box)))
        continue;
      taken.push(box);
      placed.push({ name: p.name, left, top, side });
      break;
    }
  }
  return placed;
}

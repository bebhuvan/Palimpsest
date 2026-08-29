// Dream crisis-lens gate: the hand-assembled Crisis 1349 snapshot must obey the lens
// grammar's own rules before the renderer is allowed to show it. Shape (kinds, depths,
// frames, slug patterns) is the schema's job — the parse below enforces it; this gate
// holds what a schema cannot: grammar completeness, prose honesty, geometry (ring
// simplicity, event-inside-wash). The real lens layers compile from entity data in P3.
import { describe, expect, it } from "bun:test";
import { LENSES, WASH_DEPTHS } from "@palimpsest/contracts";
import { LensMapSnapshotSchema } from "@palimpsest/contracts/schemas";

const FIXTURE_PATH = new URL("../../fixtures/dream/crisis-1349.json", import.meta.url);

const snapshot = LensMapSnapshotSchema.parse(JSON.parse(await Bun.file(FIXTURE_PATH).text()));

/** A ring is simple: non-adjacent edges must not cross (a bowtie draws a hole in the wash). */
function segmentsCross(
  a: [number, number],
  b: [number, number],
  c: [number, number],
  d: [number, number],
): boolean {
  const o = (p: [number, number], q: [number, number], r: [number, number]) =>
    Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
function ringIsSimple(ring: [number, number][]): boolean {
  const n = ring.length;
  const edge = (i: number): [[number, number], [number, number]] | null => {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    return a && b ? [a, b] : null;
  };
  for (let i = 0; i < n; i++) {
    const e1 = edge(i);
    if (!e1) continue;
    for (let j = i + 1; j < n; j++) {
      if ((j + 1) % n === i || (i + 1) % n === j) continue;
      const e2 = edge(j);
      if (!e2) continue;
      if (segmentsCross(e1[0], e1[1], e2[0], e2[1])) return false;
    }
  }
  return true;
}

/** Ray-cast point-in-ring; a glyph floating in the sea outside every wash is a defect. */
function pointInRing(lon: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  const cross = (a: [number, number], b: [number, number]) => {
    const [xi, yi] = a;
    const [xj, yj] = b;
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  };
  let prev: [number, number] | undefined;
  for (const pt of ring) {
    if (prev) cross(prev, pt);
    prev = pt;
  }
  const first = ring[0];
  if (first && prev) cross(prev, first);
  return inside;
}

describe("dream fixture /lens/crisis/1349", () => {
  it("carries the expected identity: the crisis lens at 1349", () => {
    expect(LENSES).toContain(snapshot.lens);
    expect(snapshot.lens).toBe("crisis-catastrophe");
    expect(snapshot.year).toBe(1349);
  });

  it("lede opens with real prose and names its catastrophes, never 'assembles N records'", () => {
    expect(snapshot.lede.text.split(/\s+/).length).toBeGreaterThanOrEqual(100);
    expect(snapshot.lede.text).not.toMatch(/assembl/i);
    expect(snapshot.lede.text).not.toMatch(/\d+ records/);
    expect(snapshot.lede.subjects.length).toBeGreaterThanOrEqual(2);
  });

  it("washes: coarse rings in the renderer frame, all three depths demonstrated (I12)", () => {
    expect(snapshot.washes.length).toBeGreaterThanOrEqual(4);
    const ids = snapshot.washes.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    const depths = new Set(snapshot.washes.map((w) => w.depth));
    for (const d of WASH_DEPTHS) {
      expect(depths.has(d), `no wash at depth ${d} — the density rule is not demonstrated`).toBe(
        true,
      );
    }
    for (const w of snapshot.washes) {
      expect(w.text.length).toBeGreaterThan(40);
      let prev: [number, number] | undefined;
      for (const pt of w.ring) {
        expect(pt).not.toEqual(prev);
        prev = pt;
      }
      expect(ringIsSimple(w.ring), `wash ${w.id} ring self-intersects — the drawn wash holes`).toBe(
        true,
      );
    }
  });

  it("every event glyph sits inside at least one wash extent (no catastrophes floating at sea)", () => {
    for (const e of snapshot.events) {
      const inSomeWash = snapshot.washes.some((w) => pointInRing(e.lon, e.lat, w.ring));
      expect(inSomeWash, `event ${e.id} at (${e.lon},${e.lat}) lies outside every wash`).toBe(true);
    }
  });

  it("events: dated catastrophes with blurbs, ≥3 glyph classes used (the symbol set is a set)", () => {
    expect(snapshot.events.length).toBeGreaterThanOrEqual(5);
    const kinds = new Set(snapshot.events.map((e) => e.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(3);
    for (const e of snapshot.events) {
      expect(e.text.length).toBeGreaterThan(40);
    }
  });

  it("legend states the density rule in words, not just pixels", () => {
    expect(snapshot.legend.washes.toLowerCase()).toMatch(/depth|deeper|deepest/);
    expect(snapshot.legend.glyphs.length).toBeGreaterThan(20);
  });

  it("honest gaps: at least one thing the lens refuses to show, stated plainly (§2 principle 4)", () => {
    expect(snapshot.gaps.length).toBeGreaterThanOrEqual(1);
    for (const g of snapshot.gaps) {
      expect(g.length).toBeGreaterThan(30);
    }
  });

  it("provenance says the snapshot is hand-assembled and what arrives later", () => {
    expect(snapshot.provenance).toMatch(/hand-assembled|mock/i);
    expect(snapshot.provenance.length).toBeGreaterThan(40);
  });
});

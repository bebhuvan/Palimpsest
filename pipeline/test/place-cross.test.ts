// Cross-place sections (P4 ㉖): "nearby in time and space" and "elsewhere at
// this moment" — pure assembly from the committed briefing joins, exactly like
// the delta strip and the wars view. Gate tests run on synthetic seats; the
// real-data test runs against the committed ⑲ artifact's inputs so nothing
// here is self-referential.
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import {
  assembleCompiledSidebar,
  type CompiledSidebarSeat,
  CROSS_SECTION_CAP,
  compileNearbyElsewhere,
  compilePlaceSidebar,
  ELSEWHERE_MIN_KM,
  ELSEWHERE_WINDOW_YEARS,
  formatKm,
  greatCircleKm,
  NEARBY_RADIUS_KM,
  NEARBY_WINDOW_YEARS,
  type PlaceProsePack,
} from "../src/compose/place";

const seat = (
  over: Partial<CompiledSidebarSeat> & { slug: string; qid: string },
): CompiledSidebarSeat => ({
  label: over.slug,
  moment: 1600,
  lon: 10,
  lat: 10,
  people: [],
  events: [],
  ...over,
});

// Generic deterministic resolver: every well-formed qid gets a door, so tests
// assert the doors that matter; the unknown-qid test covers the doorless path.
const doorOf = (qid: string): string | undefined => `door-${qid.toLowerCase()}`;

const OK_TEXT = "A perfectly honest assembled line with real content, past the floor.";

// ---- Distance ----------------------------------------------------------------

describe("greatCircleKm", () => {
  it("measures a known pairing to within a honest band", () => {
    // Constantinople (41.0082, 28.9784) → Athens (37.9838, 23.7284): ~560 km.
    const km = greatCircleKm({ lon: 28.9784, lat: 41.0082 }, { lon: 23.7284, lat: 37.9838 });
    expect(km).toBeGreaterThan(500);
    expect(km).toBeLessThan(620);
  });

  it("is symmetric and zero at the same point", () => {
    const a = { lon: 28.9784, lat: 41.0082 };
    const b = { lon: 2.3522, lat: 48.8566 };
    expect(greatCircleKm(a, a)).toBe(0);
    expect(greatCircleKm(a, b)).toBe(greatCircleKm(b, a));
  });
});

describe("formatKm", () => {
  it("renders thousands deterministically (bytes are checksummed)", () => {
    expect(formatKm(6384)).toBe("6,384");
    expect(formatKm(44)).toBe("44");
    expect(formatKm(0)).toBe("0");
  });
});

// ---- Nearby: near in BOTH space and time --------------------------------------

describe("compileNearbyElsewhere — nearby", () => {
  it("keeps seats inside the radius and year window, excludes the seat itself", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const near = seat({
      slug: "near-place",
      qid: "Q100",
      label: "Near Place",
      lon: 10.5,
      people: [{ qid: "Q900", name: "Someone", born: 1580, relations: ["born"], domains: [] }],
    });
    const farAway = seat({ slug: "far-away", qid: "Q200", label: "Far Away", lon: 25 });
    const offTime = seat({
      slug: "off-time",
      qid: "Q300",
      label: "Off Time",
      lon: 10.2,
      people: [{ qid: "Q901", name: "Earlier", born: 1500, relations: ["born"], domains: [] }],
    });
    const out = compileNearbyElsewhere({
      seat: self,
      allSeats: [self, near, farAway, offTime],
      doorOf,
    });
    const slugs = out.nearby.items.map((i) => i.place.door ?? i.place.name);
    expect(slugs).toContain("door-q100");
    expect(slugs).not.toContain("door-q200"); // beyond the radius
    expect(slugs).not.toContain("door-q300"); // outside the year window
    expect(slugs).not.toContain("self-place");
  });

  it("picks exactly one anchor per place — the one closest to the MOMENT, in any input order", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const otherWith = (order: number[]) =>
      seat({
        slug: "near-place",
        qid: "Q100",
        label: "Near Place",
        lon: 10.2,
        people: order.map((born, i) => ({
          qid: `Q9${i}`,
          name: `Person ${i}`,
          born,
          relations: ["born" as const],
          domains: [] as string[],
        })),
      });
    // Both anchors qualify (Δ20 and Δ1, inside ±25): the Δ1 one must win
    // whichever row came first — the sort key is distance to the moment.
    for (const order of [
      [1599, 1580],
      [1580, 1599],
    ]) {
      const out = compileNearbyElsewhere({
        seat: self,
        allSeats: [self, otherWith(order)],
        doorOf,
      });
      expect(out.nearby.items).toHaveLength(1);
      expect(out.nearby.items[0]!.year).toBe(1599);
    }
  });

  it("orders by time distance, then distance, and caps the section", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const mk = (slug: string, qid: string, kmDegrees: number, born: number) =>
      seat({
        slug,
        qid,
        label: slug,
        lon: 10 + kmDegrees,
        people: [
          {
            qid: `Q9${qid.slice(1)}`,
            name: `P of ${slug}`,
            born,
            relations: ["born"],
            domains: [],
          },
        ],
      });
    const allSeats = [
      self,
      mk("a", "Q100", 0.5, 1605),
      mk("b", "Q200", 1.5, 1605),
      mk("c", "Q300", 2.5, 1610),
      mk("d", "Q400", 0.9, 1601),
      mk("e", "Q500", 1.9, 1603),
      mk("f", "Q600", 2.9, 1602),
      mk("g", "Q700", 3.9, 1604),
    ];
    const out = compileNearbyElsewhere({ seat: self, allSeats, doorOf });
    expect(out.nearby.items).toHaveLength(CROSS_SECTION_CAP);
    const deltas = out.nearby.items.map((i) => Math.abs(i.year - 1600));
    expect([...deltas].sort((x, y) => x - y)).toEqual(deltas);
    // ties in time break by distance, nearer first: Δ1, Δ2, Δ3, Δ4, Δ5(near), Δ5(far)
    expect(out.nearby.items.map((i) => i.place.door)).toEqual([
      "door-q400",
      "door-q600",
      "door-q500",
      "door-q700",
      "door-q100",
      "door-q200",
    ]);
  });

  it("skips year-0 anchors; a year-0 birth with a usable death anchors on the death", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const zeroBorn = seat({
      slug: "zero-place",
      qid: "Q100",
      label: "Zero Place",
      lon: 10.1,
      people: [{ qid: "Q900", name: "Zero Born", born: 0, relations: ["born"], domains: [] }],
    });
    const zeroThenDated = seat({
      slug: "zero-dated-place",
      qid: "Q200",
      label: "Zero Dated Place",
      lon: 10.1,
      people: [
        { qid: "Q901", name: "Dated Death", born: 0, died: 1620, relations: ["born"], domains: [] },
      ],
    });
    const out = compileNearbyElsewhere({
      seat: self,
      allSeats: [self, zeroBorn, zeroThenDated],
      doorOf,
    });
    expect(out.nearby.items).toHaveLength(1);
    expect(out.nearby.items[0]!.year).toBe(1620);
  });

  it("never fuses a worked tie into a birth-at claim (two true records, one false sentence)", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const other = seat({
      slug: "far-place",
      qid: "Q100",
      label: "Far Place",
      lon: 60,
      people: [
        // The fusion pattern: born in 1598 somewhere else entirely, tied to
        // THIS seat only by work — the birth must never claim the place.
        { qid: "Q900", name: "A Master", born: 1598, relations: ["worked"], domains: [] },
      ],
    });
    const out = compileNearbyElsewhere({ seat: self, allSeats: [self, other], doorOf });
    const item = out.elsewhere.items[0]!;
    expect(item.text).not.toMatch(/born at Far Place/);
    expect(item.text).toContain("born in 1598");
    expect(item.text).toContain("tie them to Far Place");
  });

  it("formats BC anchors and carries the join text with distance (I1)", () => {
    const self = seat({ slug: "self-place", qid: "Q1", moment: -429 });
    const other = seat({
      slug: "near-place",
      qid: "Q100",
      label: "Near Place",
      lon: 10.4,
      people: [
        { qid: "Q900", name: "Ancient Person", born: -450, relations: ["born"], domains: [] },
      ],
    });
    const out = compileNearbyElsewhere({ seat: self, allSeats: [self, other], doorOf });
    expect(out.nearby.items).toHaveLength(1);
    expect(out.nearby.items[0]!.text).toContain("450 BC");
    expect(out.nearby.items[0]!.text).toMatch(/\d[\d,]* km away/);
  });
});

// ---- Elsewhere: far away, AT the moment ----------------------------------------

describe("compileNearbyElsewhere — elsewhere", () => {
  it("takes spanning events far away and dates the span honestly", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const other = seat({
      slug: "far-place",
      qid: "Q100",
      label: "Far Place",
      lon: 60,
      events: [{ qid: "Q800", name: "A Distant War", kind: "conflict", start: 1596, end: 1603 }],
    });
    const out = compileNearbyElsewhere({ seat: self, allSeats: [self, other], doorOf });
    expect(out.elsewhere.items).toHaveLength(1);
    const item = out.elsewhere.items[0]!;
    expect(item.year).toBe(1596);
    expect(item.end).toBe(1603);
    expect(item.text).toContain("underway");
    expect(item.text).toContain("1596");
    expect(item.door).toBe("door-q800");
  });

  it("refuses seats below the elsewhere floor and anchors outside the window", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const notFarEnough = seat({
      slug: "mid-place",
      qid: "Q100",
      label: "Mid Place",
      lon: 18, // ~890 km — near enough for someone's nearby, too close for elsewhere
      people: [{ qid: "Q900", name: "Middle", born: 1600, relations: ["born"], domains: [] }],
    });
    const stale = seat({
      slug: "stale-place",
      qid: "Q200",
      label: "Stale Place",
      lon: 60,
      people: [
        {
          qid: "Q901",
          name: "Stale",
          born: 1600 + ELSEWHERE_WINDOW_YEARS + 6,
          relations: ["born"],
          domains: [],
        },
      ],
    });
    const out = compileNearbyElsewhere({
      seat: self,
      allSeats: [self, notFarEnough, stale],
      doorOf,
    });
    expect(out.elsewhere.items).toHaveLength(0);
  });

  it("keeps the two sections honest: a mid-distance seat can appear nearby only", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const mid = seat({
      slug: "mid-place",
      qid: "Q100",
      label: "Mid Place",
      lon: 16.5, // ~700 km — inside nearby, below the elsewhere floor
      people: [{ qid: "Q900", name: "Middle", born: 1600, relations: ["born"], domains: [] }],
    });
    const out = compileNearbyElsewhere({ seat: self, allSeats: [self, mid], doorOf });
    expect(out.nearby.items).toHaveLength(1);
    expect(out.elsewhere.items).toHaveLength(0);
    expect(out.nearby.items[0]!.km).toBeLessThan(NEARBY_RADIUS_KM);
    expect(out.nearby.items[0]!.km).toBeGreaterThan(0);
  });
});

// ---- Doors and honesty -----------------------------------------------------------

describe("compileNearbyElsewhere — doors and honesty", () => {
  it("omits doors it cannot resolve (I3: never invents a target)", () => {
    const self = seat({ slug: "self-place", qid: "Q1" });
    const unknown = seat({
      slug: "unknown-place",
      qid: "Q999",
      label: "Unknown Place",
      lon: 10.2,
      people: [{ qid: "Q900", name: "Someone", born: 1600, relations: ["born"], domains: [] }],
    });
    const out = compileNearbyElsewhere({
      seat: self,
      allSeats: [self, unknown],
      doorOf: () => undefined,
    });
    expect(out.nearby.items[0]!.place.door).toBeUndefined();
    expect(out.nearby.items[0]!.door).toBeUndefined();
  });
});

// ---- Gates on the compiled artifact ----------------------------------------------

const basePack = (): PlaceProsePack => ({
  place: { name: "Test Place", door: "test-place" },
  moment: { year: 1600, label: "1600" },
  lede: {
    text:
      "Test Place stands at the center of its recorded moment, and the pinned evidence keeps the " +
      "focus there: the people the joins carry were born here, died here, or worked here across the " +
      "window the strip covers, and every name on this page resolves inward to a published record. " +
      "The evidence is deliberately thin where the joins are thin, and the honest gaps are stated " +
      "rather than papered over: rulers the joins do not carry stay dark, arcs without dates stay " +
      "dark, and the constellation shows only the people the pins actually name. What follows pads " +
      "the paragraph past the I2 floor without adding a single fact the packet does not already " +
      "hold, because the floor exists to make the lede worth a reader's time and not to invite " +
      "invention; the words above are the claim, and these are the weight that carries it. The " +
      "reader finishes knowing exactly what the page can and cannot claim, which is the entire " +
      "point of the floor and of the honesty rules that stand behind it, and the reason a stranger " +
      "arriving here cold can tell the difference between what the joins assert and what the page " +
      "merely wishes were true.",
    subjects: [{ name: "Someone", door: "someone" }],
  },
  polityArc: [],
  rulers: [],
  wars: [],
  delta: {
    since: 1550,
    note: "compiled from dated joins",
    entries: [
      {
        year: 1598,
        kind: "war-begun",
        text: "A war the editorial record carries into this moment, dated 1598 by the pinned sources.",
        door: "a-war",
      },
    ],
  },
  constellation: { domains: [], people: [], links: [] },
  nearby: { note: "nearby note", items: [] },
  elsewhere: { note: "elsewhere note", items: [] },
});

describe("compilePlaceSidebar — cross-section gates", () => {
  it("accepts honest empty sections", () => {
    const out = compilePlaceSidebar(basePack());
    expect(out.nearby.items).toHaveLength(0);
    expect(out.elsewhere.items).toHaveLength(0);
  });

  it("refuses a nearby item beyond the radius or the year window", () => {
    for (const bad of [
      { place: { name: "X", door: "x" }, km: NEARBY_RADIUS_KM + 1, year: 1600, text: OK_TEXT },
      {
        place: { name: "X", door: "x" },
        km: 100,
        year: 1600 + NEARBY_WINDOW_YEARS + 1,
        text: OK_TEXT,
      },
    ]) {
      expect(() => compileWith({ nearby: { note: "n", items: [bad] } })).toThrow();
    }
  });

  it("honors an elsewhere item whose pinned span holds at the moment", () => {
    // |1590 - 1600| = 10 > 5, but the span 1590-1603 holds at 1600.
    const out = compileWith({
      elsewhere: {
        note: "n",
        items: [
          { place: { name: "X", door: "x" }, km: 3000, year: 1590, end: 1603, text: OK_TEXT },
        ],
      },
    });
    expect(out.elsewhere.items).toHaveLength(1);
  });

  it("refuses an elsewhere item below the distance floor or outside the window", () => {
    for (const bad of [
      { place: { name: "X", door: "x" }, km: ELSEWHERE_MIN_KM - 1, year: 1600, text: OK_TEXT },
      {
        place: { name: "X", door: "x" },
        km: 3000,
        year: 1600 + ELSEWHERE_WINDOW_YEARS + 1,
        text: OK_TEXT,
      },
    ]) {
      expect(() => compileWith({ elsewhere: { note: "n", items: [bad] } })).toThrow();
    }
  });

  it("refuses thin lines (I1)", () => {
    expect(() => compileWith({ nearby: { note: "n", items: [thinItem()] } })).toThrow(/floor/);
  });

  it("refuses self-reference (a place may not be its own elsewhere)", () => {
    expect(() =>
      compileWith({
        nearby: {
          note: "n",
          items: [
            { place: { name: "Self", door: "test-place" }, km: 10, year: 1600, text: OK_TEXT },
          ],
        },
      }),
    ).toThrow(/self/i);
  });

  it("refuses year-0 anchors (no year zero, as recorded)", () => {
    expect(() =>
      compileWith({
        nearby: {
          note: "n",
          items: [{ place: { name: "X", door: "x" }, km: 10, year: 0, text: OK_TEXT }],
        },
      }),
    ).toThrow(/year 0/i);
  });

  it("refuses duplicate items", () => {
    const dup = { place: { name: "X", door: "x" }, km: 10, year: 1600, text: OK_TEXT };
    expect(() => compileWith({ nearby: { note: "n", items: [dup, { ...dup }] } })).toThrow(
      /duplicate/i,
    );
  });

  it("carries the assembled sections through assembly from real seats", () => {
    const self = seat({
      slug: "self-place",
      qid: "Q1",
      label: "Self Place",
      people: [
        {
          qid: "Q900",
          name: "Resident Person",
          born: 1590,
          died: 1650,
          relations: ["worked"],
          domains: ["thinkers"],
        },
      ],
      events: [{ qid: "Q801", name: "The Home War", kind: "conflict", start: 1595, end: 1602 }],
    });
    const other = seat({
      slug: "near-place",
      qid: "Q100",
      label: "Near Place",
      lon: 10.3,
      people: [{ qid: "Q901", name: "Neighbour", born: 1601, relations: ["born"], domains: [] }],
    });
    const sidebar = assembleCompiledSidebar({
      seat: self,
      allSeats: [self, other],
      lede: ledeNaming("Resident Person"),
      doorOf,
    });
    expect(sidebar.nearby.items.map((i) => i.place.door)).toEqual(["door-q100"]);
    expect(sidebar.elsewhere.items).toHaveLength(0);
  });

  it("a record's standing line outranks the assembled presence join (SP3)", () => {
    const self = seat({
      slug: "self-place",
      qid: "Q1",
      people: [
        {
          qid: "Q900",
          name: "Resident Person",
          born: 1590,
          died: 1650,
          relations: ["worked"],
          domains: ["thinkers"],
        },
      ],
    });
    const standing = "Resident Person was the adopted standing line, rich and past every floor.";
    const withStanding = assembleCompiledSidebar({
      seat: self,
      allSeats: [self],
      lede: ledeNaming("Resident Person"),
      doorOf,
      standingByDoor: new Map([["door-q900", standing]]),
    });
    const without = assembleCompiledSidebar({
      seat: self,
      allSeats: [self],
      lede: ledeNaming("Resident Person"),
      doorOf,
    });
    // The renderer supplies the full stop; the artifact carries the line bare.
    expect(withStanding.constellation.people[0]?.blurb).toBe(standing.replace(/\.$/, ""));
    expect(without.constellation.people[0]?.blurb).toMatch(/Resident Person: 1590–1650/);
  });
});

// ---- Schema ---------------------------------------------------------------------

describe("PlaceMomentSidebarSchema — cross sections are structural", () => {
  const minimal = {
    place: { name: "P", door: "p" },
    moment: { year: 1600, label: "1600" },
    lede: { text: "A lede.", subjects: [] },
    polityArc: [],
    rulers: [],
    wars: [],
    delta: { since: 1550, note: "n", entries: [] },
    constellation: { domains: [], people: [], links: [] },
  };

  it("refuses a briefing without the cross sections", () => {
    expect(() => PlaceMomentSidebarSchema.parse(minimal)).toThrow();
  });

  it("accepts honest empty sections (prose floors are gate logic, not schema)", () => {
    expect(() =>
      PlaceMomentSidebarSchema.parse({
        ...minimal,
        nearby: { note: "n", items: [] },
        elsewhere: { note: "n", items: [] },
      }),
    ).not.toThrow();
  });
});

// ---- Real data: the committed ⑲ artifact's inputs ---------------------------------

describe("compileNearbyElsewhere — committed briefing inputs", () => {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
  const briefings: { places: CompiledSidebarSeat[] } = JSON.parse(
    readFileSync(`${repoRoot}fixtures/places/briefing-inputs.json`, "utf8"),
  );
  const sidebar: PlaceMomentSidebar = PlaceMomentSidebarSchema.parse(
    JSON.parse(readFileSync(`${repoRoot}fixtures/places/sidebar-constantinople-1453.json`, "utf8")),
  );

  it("compiles parseable, rule-holding sections for the ⑲ seat", () => {
    const self = briefings.places.find((p) => p.slug === "constantinople");
    expect(self).toBeDefined();
    const out = compileNearbyElsewhere({
      seat: self!,
      allSeats: briefings.places,
      doorOf: () => undefined,
    });
    const moment = sidebar.moment.year;
    for (const section of [out.nearby, out.elsewhere]) {
      for (const item of section.items) {
        expect(item.text.length).toBeGreaterThan(40);
        expect(item.year).not.toBe(0);
      }
      expect(section.items.length).toBeLessThanOrEqual(CROSS_SECTION_CAP);
    }
    for (const item of out.nearby.items) {
      expect(item.km).toBeLessThanOrEqual(NEARBY_RADIUS_KM);
      expect(Math.abs(item.year - moment)).toBeLessThanOrEqual(NEARBY_WINDOW_YEARS);
    }
    for (const item of out.elsewhere.items) {
      expect(item.km).toBeGreaterThanOrEqual(ELSEWHERE_MIN_KM);
      expect(Math.abs(item.year - moment)).toBeLessThanOrEqual(ELSEWHERE_WINDOW_YEARS);
    }
  });
});

// ---- helpers -----------------------------------------------------------------------

function thinItem() {
  return { place: { name: "X", door: "x" }, km: 10, year: 1600, text: "too short" };
}

function compileWith(over: Partial<PlaceProsePack>): PlaceMomentSidebar {
  return compilePlaceSidebar({ ...basePack(), ...over });
}

function ledeNaming(name: string): string {
  return (
    `${name} stands at the center of Self Place's recorded moment, and the pinned evidence keeps ` +
    `the focus there: the people the joins carry were born here, died here, or worked here across ` +
    `the window the strip covers, and every name on this page resolves inward to a published ` +
    `record. The evidence is deliberately thin where the joins are thin, and the honest gaps are ` +
    `stated rather than papered over: rulers the joins do not carry stay dark, arcs without dates ` +
    `stay dark, and the constellation shows only the people the pins actually name. What follows ` +
    `pads the paragraph past the I2 floor without adding a single fact the packet does not already ` +
    `hold, because the floor exists to make the lede worth a reader's time and not to invite ` +
    `invention; the words above are the claim, and these are the weight that carries it. The ` +
    `reader finishes knowing exactly what the page can and cannot claim, which is the entire ` +
    `point of the floor and of the honesty rules that stand behind it, and the reason a stranger ` +
    `arriving here cold can tell the difference between what the joins assert and what the page ` +
    `merely wishes were true.`
  );
}

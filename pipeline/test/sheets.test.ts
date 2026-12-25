import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Coords, PolityBrief } from "@palimpsest/schema";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { greyOf, onGlobe } from "../src/compile/sheets/globe.ts";
import { groundOf } from "../src/compile/sheets/ground.ts";
import { wantsStandIns } from "../src/compile/sheets/index.ts";
import { letter, placeName } from "../src/compile/sheets/lettering.ts";
import {
  drawWay,
  project,
  spaced,
  unbroken,
  viewOfLand,
  viewsOf,
} from "../src/compile/sheets/projection.ts";
import { layStandIns } from "../src/compile/sheets/publish.ts";
import { planRealm } from "../src/compile/sheets/realms.ts";
import { wayBetween } from "../src/compile/sheets/sea-lane.ts";
import { turnsOf } from "../src/compile/sheets/turns.ts";
import { washedApart } from "../src/compile/sheets/years.ts";

const POTOSI: Coords = [-65.75, -19.58];
const MANILA: Coords = [121, 14.6];

describe("a story map's view", () => {
  it("finds the same place again from where it was drawn", () => {
    const { wide, tall } = viewsOf(POTOSI, [MANILA, [-99.9, 16.85]]);
    for (const view of [wide, tall]) {
      const flat = project(view);
      const [x, y] = flat.to(POTOSI);
      const back = flat.from(x, y);
      expect(back?.[0]).toBeCloseTo(POTOSI[0], 6);
      expect(back?.[1]).toBeCloseTo(POTOSI[1], 6);
    }
  });

  it("keeps the story's own place well inside both sheets, however far its routes go", () => {
    for (const home of [POTOSI, MANILA, [18.4, -33.9], [-22, 64]] as Coords[]) {
      const { wide, tall } = viewsOf(home, [POTOSI, MANILA, [2.35, 48.85]]);
      for (const view of [wide, tall]) {
        const [x, y] = project(view).to(home);
        expect(x / view.w).toBeGreaterThan(0.09);
        expect(x / view.w).toBeLessThan(0.85);
        expect(y / view.h).toBeGreaterThan(0.19);
        expect(y / view.h).toBeLessThan(0.79);
      }
    }
  });
});

describe("sea lanes on a story map", () => {
  it("goes round Arabia and through the strait, not across the desert", () => {
    const lane = wayBetween([35.47, 23.91], [76.21, 10.16], 100);
    expect(lane.some(([lon, lat]) => Math.hypot(lon - 43.3, lat - 12.6) < 1.5)).toBe(true);
    const desert = ([lon, lat]: Coords) => lon > 44 && lon < 55 && lat > 17 && lat < 30;
    expect(lane.some(desert)).toBe(false);
  });

  it("crosses the date line instead of running round the world", () => {
    const lane = wayBetween(MANILA, [-99.9, 16.8], 1600);
    expect(lane.some(([lon]) => Math.abs(lon) > 178)).toBe(true);
    expect(lane.every(([lon]) => Math.abs(lon) > 90)).toBe(true);
  });

  it("sends ships from Atlantic Europe round Africa until the Suez Canal opens", () => {
    const [lisbon, goa]: Coords[] = [
      [-9.14, 38.72],
      [73.9, 15.5],
    ];
    const south = (year: number) =>
      Math.min(...wayBetween(lisbon as Coords, goa as Coords, year).map(([, lat]) => lat));
    expect(south(1535)).toBeLessThan(-34);
    expect(south(1535)).toBeGreaterThan(-45);
    expect(south(1880)).toBeGreaterThan(5);
    const venice = wayBetween([12.3, 45.4], [73.9, 15.5], 1535);
    expect(Math.min(...venice.map(([, lat]) => lat))).toBeGreaterThan(5);
  });

  it("goes straight where the way is over land", () => {
    expect(wayBetween([108.9, 34.3], [66.9, 39.6], 700)).toHaveLength(41);
  });

  it("spaces one point for each life along a crossing, clear of both ends", () => {
    const flat = project(viewsOf(MANILA, [POTOSI]).wide);
    const line = drawWay(flat, wayBetween(MANILA, [100, 5], 1600));
    const points = spaced(line, 132);
    expect(points).toHaveLength(132);
    const gaps = points.slice(1).map((p, i) => {
      const q = points[i] ?? p;
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    expect(Math.max(...gaps)).toBeLessThan(Math.min(...gaps) * 2);
    expect(points[0]).not.toEqual(line[0]);
  });
});

describe("a map of what goes too far round the globe to face", () => {
  const places: Coords[] = [POTOSI, MANILA, [2.35, 48.85], [28, -26]];
  const view = viewOfLand(places, { w: 2880, h: 1560, half: [900, 520], min: 40 });

  it("lays the whole world flat, and finds each place again", () => {
    expect(view.world).toBe(true);
    const flat = project(view);
    for (const at of places) {
      const [x, y] = flat.to(at);
      expect(x > 0 && x < view.w && y > 0 && y < view.h).toBe(true);
      const back = flat.from(x, y);
      expect(back?.[0]).toBeCloseTo(at[0], 5);
      expect(back?.[1]).toBeCloseTo(at[1], 5);
    }
    expect(flat.from(2, 2)).toBeNull();
  });

  it("never runs a border back across the map from one edge to the other", () => {
    const far: [number, number][] = [
      [-172, 60],
      [-166, 60],
      [-166, 66],
      [-172, 66],
      [-172, 60],
    ];
    const lines = project({ ...view, at: [11, 0] }).ring(far);
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const xs = line.map(([x]) => x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(view.w / 20);
    }
  });

  it("tints neighbours apart", () => {
    const box = (w: number): [number, number][][] => [
      [
        [w, 0],
        [w + 10, 0],
        [w + 10, 10],
        [w, 10],
        [w, 0],
      ],
    ];
    const realms = ["A", "B", "C", "D"].map((name, i) => ({ name, land: [box(i * 10)] }));
    const washes = washedApart(realms, 1900).map((r) => r.wash);
    for (const [i, wash] of washes.slice(1).entries()) expect(wash).not.toBe(washes[i]);
  });

  it("breaks a way over the Pacific where the map ends", () => {
    const way = wayBetween(MANILA, [-99.9, 16.8], 1600);
    const pieces = unbroken(project(view), way, view.w);
    expect(pieces).toHaveLength(2);
    expect(pieces.flat().length).toBeGreaterThan(way.length - 3);
  });
});

describe("a realm's map", () => {
  const box = (w: number, s: number, e: number, n: number): [number, number][][] => [
    [
      [w, s],
      [e, s],
      [e, n],
      [w, n],
      [w, s],
    ],
  ];
  const brief = { slug: "a-realm", name: "A Realm", coords: [20, 20], peakYear: 500, cities: [] };
  const plan = (land: [number, number][][][]) =>
    planRealm(
      brief as unknown as PolityBrief,
      land.length > 0 ? [{ name: "A Realm", from: 400, to: 600, land }] : [],
    ).sheet;

  it("leaves a large realm unmarked, and points to one too small to see", () => {
    expect(plan([box(0, 10, 40, 30)]).bordered).toBe(true);
    expect(plan([box(0, 10, 40, 30)]).wide.marks).toEqual([]);
    expect(plan([box(20, 20, 20.2, 20.2)]).wide.marks).toMatchObject([
      { name: "A Realm", kind: "here" },
    ]);
  });

  it("says so where no border is recorded, and still marks where it stood", () => {
    const sheet = plan([]);
    expect(sheet.bordered).toBe(false);
    expect(sheet.wide.marks[0]?.x).toBeCloseTo(50, 0);
  });
});

describe("names on a story map", () => {
  it("never sets two names over each other", () => {
    const home: Coords = [12.3, 45.4];
    const places = [
      { name: "Venice", at: home, here: true },
      { name: "Padua", at: [10.4, 45.4] as Coords, here: false },
      { name: "Ravenna", at: [12.2, 43.6] as Coords, here: false },
      { name: "Constantinople", at: [28.9, 41] as Coords, here: false },
    ];
    const { wide } = viewsOf(
      home,
      places.map((p) => p.at),
    );
    const marks = letter(wide, "wide", places, []);
    expect(marks.map((m) => m.name)).toEqual(places.map((p) => p.name));
    expect(marks[0]?.side).not.toBe("none");
    expect(new Set(marks.map((m) => `${m.x} ${m.y}`)).size).toBe(places.length);
  });

  it("takes the city that is really there from a name that holds several", () => {
    const cities = [{ name: "Acapulco", coords: [-99.9, 16.85] as Coords }];
    expect(placeName("Potosí & Acapulco", [-99.9, 16.8], cities, ["Potosí"])).toBe("Acapulco");
    expect(placeName("Mari & Larsa", [45.85, 31.29], cities, ["Babylon", "Mari"])).toBe("Larsa");
    expect(placeName("Canton (Guangzhou)", [113.3, 23.1], cities)).toBe("Canton");
  });
});

describe("who has ruled a story's ground", () => {
  const square = (w: number, s: number, e: number, n: number) => [
    [
      [w, s],
      [e, s],
      [e, n],
      [w, n],
      [w, s],
    ] as [number, number][],
  ];
  it("joins a realm's years, drops slivers, and leaves out realms that lay elsewhere", () => {
    const land = [square(0, 0, 10, 10)];
    const held = groundOf(
      [5, 5],
      [
        { name: "First", from: 100, to: 150, land },
        { name: "First", from: 151, to: 200, land },
        { name: "Passing", from: 201, to: 203, land },
        { name: "Second", from: 204, to: 300, land },
        { name: "Elsewhere", from: 100, to: 300, land: [square(40, 40, 50, 50)] },
        {
          name: "Ringed",
          from: 301,
          to: 400,
          land: [[...square(0, 0, 10, 10), ...square(3, 3, 7, 7)]],
        },
      ],
      new Map([["Second", "second"]]),
    );
    expect(held).toEqual([
      { name: "First", slug: null, from: 100, to: 200 },
      { name: "Second", slug: "second", from: 204, to: 300 },
    ]);
  });
});

describe("the year a step turns on", () => {
  const step = (title: string, detail: string) => ({ title, detail });
  const read = (...steps: ReturnType<typeof step>[]) => turnsOf("a-story", steps, [1400, 1460]);

  it("reads years, not counts, reigns or measures", () => {
    expect(
      read(
        step("Ships", "The fleet carried 1200 men and 300 horses. In 1415 it reached Ceuta."),
        step("Walls", "Builders raised 1,450 metres of wall by 1453."),
      ),
    ).toEqual([1415, 1453]);
  });

  it("prefers the sentence that names what the title names, and passes over scene-setting", () => {
    expect(
      read(
        step(
          "Murad lays siege",
          "After Mehmed died in 1421, his heirs fought. In 1422 Murad attacked.",
        ),
        step("Varna", "A truce came in 1443. The armies met at Varna in 1444."),
      ),
    ).toEqual([1422, 1444]);
  });

  it("leaves steps blank when they never run forward or stand alone", () => {
    expect(read(step("One", "It began in 1410."), step("Two", "No date is given."))).toEqual([
      null,
      null,
    ]);
  });

  it("counts BCE backwards and lets a reading by hand win", () => {
    const bce = [
      step("Ionia", "The revolt ran between 499 and 494 BCE."),
      step("Salamis", "In 480 BCE the fleets met."),
    ];
    expect(turnsOf("a-story", bce, [-500, -440])).toEqual([-499, -480]);
    const tibet = [
      step("Tang weakness", "It began in 751."),
      step("Debate", "Monks were ordained in 779."),
    ];
    expect(turnsOf("tibetan-empire-samye-780", tibet, [630, 842])).toEqual([763, 779]);
  });
});

describe("the home page's globe", () => {
  it("keeps the shore finest, land lighter than sea, and nothing past the reach", () => {
    expect([greyOf(0), greyOf(6), greyOf(90), greyOf(-90)]).toEqual([128, 255, 255, 1]);
    expect(greyOf(0.1) - greyOf(0)).toBeGreaterThan(greyOf(3.1) - greyOf(3));
    expect(greyOf(-0.2)).toBeLessThan(128);
  });

  it("drops a realm's islets but never the whole of a small realm", () => {
    const square = (x: number, y: number, side: number): [number, number][] =>
      [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((t) => [
        x + side * Math.min(1, t),
        y + side * Math.max(0, t - 1),
      ]);
    const main = [square(10, 10, 8)];
    const islet = [square(30, 10, 0.2)];
    expect(onGlobe([main, islet])).toEqual([main]);
    expect(onGlobe([islet])).toEqual([islet]);
  });
});

describe("stand-in maps", () => {
  it("are used only when asked for by name, and never where the real data is", () => {
    expect(wantsStandIns(undefined, false)).toBe(false);
    expect(wantsStandIns("1", false)).toBe(true);
    expect(() => wantsStandIns("1", true)).toThrow("unset it");
  });

  it("give every map a picture that opens", async () => {
    const dir = mkdtempSync(join(tmpdir(), "stand-ins-"));
    await layStandIns(dir, ["a.avif", "b.webp"]);
    const kinds = await Promise.all(
      ["a.avif", "b.webp"].map(async (f) => (await sharp(join(dir, f)).metadata()).format),
    );
    expect(kinds).toEqual(["heif", "webp"]);
  });
});

import type { WorldRegion, Year } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import {
  aliveIn,
  arrowAt,
  frameOf,
  type Life,
  nearestStory,
  OPENING,
  openingOf,
  storyLine,
} from "../src/lib/home.ts";

const life = (slug: string, from: number, to: number, region: WorldRegion): Life => ({
  slug,
  name: slug,
  about: "",
  picture: "",
  region,
  from: from as Year,
  to: to as Year,
});

describe("the home page", () => {
  it("opens on the same story all day and on another tomorrow", () => {
    const morning = new Date(2026, 11, 25, 0, 5);
    expect(openingOf(new Date(2026, 11, 25, 23, 55))).toBe(openingOf(morning));
    expect(openingOf(new Date(2026, 11, 26, 0, 5))).not.toBe(openingOf(morning));
    const month = Array.from({ length: 30 }, (_, i) => openingOf(new Date(2026, 11, 1 + i)));
    expect(new Set(month).size).toBe(OPENING.length);
  });

  it("lays the first and last stories on the ends of the line, and rests on the nearest", () => {
    const at = storyLine(-2600 as Year, 1991 as Year);
    expect([at(-2600 as Year), at(1991 as Year)]).toEqual([0, 1]);
    const places = ([-2600, -1500, 60, 1445, 1991] as Year[]).map(at);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(nearestStory(places, (places[3] ?? 0) + 0.01)).toBe(3);
    expect(nearestStory(places, 1)).toBe(4);
  });

  it("knows a tap on the handle's arrows from a tap on its year", () => {
    expect([12, 60, 108].map((x) => arrowAt(x, 120))).toEqual([-1, 0, 1]);
  });

  it("counts nobody alive before their childhood is over or after their death, Europe last", () => {
    const lives = [
      life("jan", 1395, 1441, "europe"),
      life("ulugh", 1394, 1449, "central-asia-steppe"),
      life("child", 1435, 1500, "east-asia"),
      life("dead", 1300, 1439, "africa"),
    ];
    expect(aliveIn(lives, 1440 as Year).map((l) => l.slug)).toEqual(["ulugh", "jan"]);
  });

  it("keeps the globe's near edge in view, clear of the words, on a desk and on a phone", () => {
    for (const [w, h] of [
      [1024, 560],
      [1440, 704],
      [2560, 984],
    ] as const) {
      const { r, x, y } = frameOf(w, h, false);
      expect(x - r).toBeGreaterThanOrEqual(w * 0.45);
      expect(x - r).toBeLessThan(w);
      expect(y - r).toBeGreaterThan(0);
    }
    const phone = frameOf(390, 384, true);
    expect(phone.x - phone.r).toBeGreaterThan(0);
    expect(phone.y + phone.r).toBeLessThanOrEqual(384);
  });
});

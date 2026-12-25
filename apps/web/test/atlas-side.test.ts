import type { PolityIndexEntry, Year } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import {
  type AtlasSide,
  aroundThen,
  type Happening,
  largestDrawn,
  onThrone,
  type Reign,
} from "../src/lib/atlas-side.ts";

const reign = (name: string, from: number, to: number, picture = `${name}.jpg`): Reign => ({
  name,
  slug: name.toLowerCase(),
  picture,
  from: from as Year,
  to: to as Year,
  label: "",
});
const happening = (lens: Happening["lens"], year: number): Happening => ({
  lens,
  year: year as Year,
  name: `${lens} ${year}`,
});

describe("the column beside the atlas", () => {
  it("shows each sitting ruler once, though two records carry the same face", () => {
    const reigns = [
      reign("Akbar", 1556, 1605),
      reign("Akbar", 1556, 1605, "other.jpg"),
      reign("Jalal", 1556, 1605, "Akbar.jpg"),
      reign("Babur", 1526, 1530),
    ];
    expect(onThrone(reigns, 1580 as Year)).toEqual([reigns[0]]);
    expect(onThrone(reigns, 1605 as Year)).toHaveLength(1);
    expect(onThrone(reigns, 1606 as Year)).toEqual([]);
  });

  it("keeps the nearest three of each kind, in the order they came, and nothing far off", () => {
    const wars = [1385, 1390, 1396, 1399, 1402].map((y) => happening("shocks", y));
    const near = aroundThen(
      [...wars, happening("craft", 1395), happening("craft", 1300)],
      1400 as Year,
    );
    expect(near.map((h) => h.year)).toEqual([1395, 1396, 1399, 1402]);
    expect(aroundThen([happening("beliefs", -1350)], -1200 as Year)).toHaveLength(1);
  });

  it("lists the largest realms standing, without unions of several, drawn or not", () => {
    const realm = (name: string, maxAreaKm2: number, to = 1500) =>
      ({ name, slug: name.toLowerCase(), from: 1300, to, maxAreaKm2 }) as PolityIndexEntry;
    const realms = [
      realm("Small", 1),
      realm("Gone", 90, 1350),
      realm("(Union)", 99),
      realm("Big", 9),
    ];
    const side = { realms: { big: "M0 0" } } as unknown as AtlasSide;
    expect(largestDrawn(realms, side, 1400 as Year).map((r) => [r.name, r.shape])).toEqual([
      ["Big", "M0 0"],
      ["Small", undefined],
    ]);
  });
});

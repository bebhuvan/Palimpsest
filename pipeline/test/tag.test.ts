import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Region } from "@palimpsest/contracts";
import {
  type Candidate,
  createRegionLocator,
  harvestYear,
  type TaggedCandidate,
  tagCandidates,
  yearGrid,
} from "../src/graph";
import { type Coordinates, createHttpClient, parseNaturalEarthCountries } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";

function candidate(qid: string, coordinates?: Coordinates): Candidate {
  const built: Candidate = { qid, sitelinks: 1, p31: [], via: [], mentions: [], dates: [] };
  if (coordinates !== undefined) built.coordinates = coordinates;
  return built;
}

/** A stub locator: the northern hemisphere is Europe, the southern is sub-Saharan Africa. */
const locator = {
  regionOf(lat: number): Region | undefined {
    return lat >= 0 ? "europe" : "sub-saharan-africa";
  },
};

describe("tagCandidates", () => {
  test("adds the point's region and the year's era, preserving order", () => {
    const tagged: TaggedCandidate[] = tagCandidates(
      [
        candidate("Q1", { latitude: 48, longitude: 2 }),
        candidate("Q2", { latitude: -10, longitude: 20 }),
        candidate("Q3"),
      ],
      locator,
      1543,
    );

    expect(tagged.map((entry) => entry.qid)).toEqual(["Q1", "Q2", "Q3"]);
    expect(tagged[0]).toMatchObject({ qid: "Q1", region: "europe", era: "early-modern" });
    expect(tagged[1]).toMatchObject({
      qid: "Q2",
      region: "sub-saharan-africa",
      era: "early-modern",
    });
    expect(tagged[2]?.region).toBeUndefined();
    expect(tagged[2]?.era).toBe("early-modern");
  });

  test("reads the era from the harvest year, not the coordinates", () => {
    const at = (year: number): string | undefined =>
      tagCandidates([candidate("Q1", { latitude: 48, longitude: 2 })], locator, year)[0]?.era;

    expect(at(-300)).toBe("classical");
    expect(at(900)).toBe("early-medieval");
  });

  test("counts the batch over the region × era grid with unplaced candidates reported", () => {
    const grid = yearGrid(
      tagCandidates(
        [
          candidate("Q1", { latitude: 48, longitude: 2 }),
          candidate("Q2", { latitude: -10, longitude: 20 }),
          candidate("Q3"),
        ],
        locator,
        1543,
      ),
    );

    expect(grid.cells["europe|early-modern"]).toBe(1);
    expect(grid.cells["sub-saharan-africa|early-modern"]).toBe(1);
    expect(grid.unplaced).toBe(1);
  });
});

const REAL_PATH = "data/downloads/ne50.geojson";
const hasReal = await Bun.file(REAL_PATH).exists();
const realLocator = hasReal
  ? createRegionLocator(
      parseNaturalEarthCountries(new Uint8Array(await Bun.file(REAL_PATH).arrayBuffer())),
    )
  : undefined;

const roots: string[] = [];

afterAll(async () => {
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

// Without the real map file every point would be unplaced and the printed regions meaningless.
describe.skipIf(!process.env.LIVE || !hasReal)("tagCandidates live", () => {
  test("1543: prints the located share and region counts, and asserts most are located", async () => {
    const temporary = process.env.PALIMPSEST_VAULT === undefined;
    const root =
      process.env.PALIMPSEST_VAULT ?? (await mkdtemp(join(tmpdir(), "palimpsest-live-tag-")));
    if (temporary) roots.push(root);
    const vault = new Vault(root);
    try {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });
      if (realLocator === undefined) throw new Error("live tagging needs the Natural Earth file");
      const harvest = await harvestYear({ vault, http, today: TODAY, locator: realLocator }, 1543);
      const tagged = tagCandidates(harvest.candidates, realLocator, 1543);
      const located = tagged.filter((entry) => entry.coordinates !== undefined).length;
      const share = tagged.length === 0 ? 0 : located / tagged.length;

      const grid = yearGrid(tagged);
      const perRegion: Record<string, number> = {};
      for (const [cell, count] of Object.entries(grid.cells)) {
        if (count === 0) continue;
        const region = cell.slice(0, cell.indexOf("|"));
        perRegion[region] = (perRegion[region] ?? 0) + count;
      }
      console.log(`1543 located ${located}/${tagged.length} (${(share * 100).toFixed(1)}%)`);
      console.log(`1543 regions ${JSON.stringify(perRegion)} unplaced ${grid.unplaced}`);

      expect(share).toBeGreaterThanOrEqual(0.6);
    } finally {
      vault.close();
    }
  }, 600_000);
});

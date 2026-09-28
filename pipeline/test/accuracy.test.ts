import { describe, expect, test } from "bun:test";
import { auditModernBorders, type ModernAudit } from "../src/graph";
import type { CliopatriaRow, CountryGeometry, NaturalEarthCountry, Position } from "../src/sources";
import { parseCliopatria, parseNaturalEarthCountries } from "../src/sources";

function polygon(west: number, south: number, east: number, north: number): CountryGeometry {
  const ring: Position[] = [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ];
  return { type: "Polygon", coordinates: [ring] };
}

function country(
  adm0: string,
  name: string,
  wikidata: string,
  geometry: CountryGeometry,
): NaturalEarthCountry {
  return { adm0, name, subregion: "Western Asia", wikidata, geometry };
}

function polity(
  name: string,
  wikidata: string,
  from: number,
  to: number,
  geometry: CountryGeometry,
): CliopatriaRow {
  return { name, from, to, wikidata, areaKm2: 1, geometry };
}

describe("auditModernBorders", () => {
  test("counts the lattice points inside a known square", () => {
    const audit = auditModernBorders(
      [],
      [country("TST", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.points).toBe(100);
    expect(audit.noPolity).toBe(100);
    expect(audit.agree).toBe(0);
    expect(audit.disagree).toBe(0);
    expect(audit.overlaps).toBe(0);
    expect(audit.disagreementRate).toBe(0);
    expect(audit.pairs).toEqual([]);
  });

  test("agrees when a containing polity shares the country's QID", () => {
    const audit = auditModernBorders(
      [polity("Polity", "Q1", 1900, 2025, polygon(0, 0, 10, 10))],
      [country("TST", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.agree).toBe(100);
    expect(audit.disagree).toBe(0);
    expect(audit.noPolity).toBe(0);
    expect(audit.disagreementRate).toBe(0);
  });

  test("disagrees when containing polities share no QID with the country", () => {
    const audit = auditModernBorders(
      [polity("Other", "Q2", 1900, 2025, polygon(0, 0, 10, 10))],
      [country("TST", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.disagree).toBe(100);
    expect(audit.agree).toBe(0);
    expect(audit.disagreementRate).toBe(1);
  });

  test("keeps a polity whose span ends in the audited year", () => {
    const audit = auditModernBorders(
      [polity("EndsNow", "Q1", 1900, 2020, polygon(0, 0, 10, 10))],
      [country("AAA", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.agree).toBe(100);
  });

  test("refuses a step that is not a positive finite number", () => {
    expect(() => auditModernBorders([], [], 2020, Number.NaN)).toThrow(/stepDegrees/);
  });

  test("excludes a polity whose span ends before the year", () => {
    const audit = auditModernBorders(
      [
        polity("Ended", "Q2", 1900, 2010, polygon(0, 0, 10, 10)),
        polity("NotYet", "Q3", 2025, 2025, polygon(20, 0, 30, 10)),
      ],
      [
        country("AAA", "Testland", "Q1", polygon(0, 0, 10, 10)),
        country("BBB", "Otherland", "Q4", polygon(20, 0, 30, 10)),
      ],
      2020,
      1,
    );
    expect(audit.noPolity).toBe(200);
    expect(audit.disagree).toBe(0);
  });

  test("flags overlap and still agrees when either polity matches", () => {
    const audit = auditModernBorders(
      [
        polity("Other", "Q2", 1900, 2025, polygon(0, 0, 10, 10)),
        polity("Polity", "Q1", 1900, 2025, polygon(0, 0, 10, 10)),
      ],
      [country("TST", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.overlaps).toBe(100);
    expect(audit.agree).toBe(100);
    expect(audit.disagree).toBe(0);
  });

  test("flags overlap on a disagreement", () => {
    const audit = auditModernBorders(
      [
        polity("Other", "Q2", 1900, 2025, polygon(0, 0, 10, 10)),
        polity("Third", "Q3", 1900, 2025, polygon(0, 0, 10, 10)),
      ],
      [country("TST", "Testland", "Q1", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(audit.overlaps).toBe(100);
    expect(audit.disagree).toBe(100);
  });

  test("drops Antarctica points", () => {
    const onlyAntarctica = auditModernBorders(
      [],
      [country("ATA", "Antarctica", "Q51", polygon(0, 0, 10, 10))],
      2020,
      1,
    );
    expect(onlyAntarctica.points).toBe(0);

    const mixed = auditModernBorders(
      [],
      [
        country("ATA", "Antarctica", "Q51", polygon(0, 0, 10, 10)),
        country("TST", "Testland", "Q1", polygon(20, 0, 30, 10)),
      ],
      2020,
      1,
    );
    expect(mixed.points).toBe(100);
  });

  test("groups disagreements by country and containing polities, most common first", () => {
    const audit = auditModernBorders(
      [
        polity("Beta", "Q2", 1900, 2025, polygon(0, 0, 20, 10)),
        polity("Alpha", "Q3", 1900, 2025, polygon(0, 0, 20, 10)),
        polity("Gamma", "Q8", 1900, 2025, polygon(40, 0, 50, 10)),
      ],
      [
        country("AAA", "Aaa", "Q1", polygon(0, 0, 20, 10)),
        country("BBB", "Bbb", "Q4", polygon(40, 0, 50, 10)),
      ],
      2020,
      1,
    );
    expect(audit.disagree).toBe(300);
    expect(audit.pairs).toHaveLength(2);
    const [first, second] = audit.pairs;
    expect(first?.country.name).toBe("Aaa");
    expect(first?.count).toBe(200);
    expect(first?.sample).toEqual({ lat: 0.5, lon: 0.5 });
    expect(first?.polities.map((ref) => ref.name)).toEqual(["Beta", "Alpha"]);
    expect(first?.polities.map((ref) => ref.wikidata)).toEqual(["Q2", "Q3"]);
    expect(second?.country.name).toBe("Bbb");
    expect(second?.count).toBe(100);
  });

  test("breaks equal-count ties by country name", () => {
    const audit = auditModernBorders(
      [
        polity("Zeta polity", "Q9", 1900, 2025, polygon(0, 0, 10, 10)),
        polity("Alpha polity", "Q8", 1900, 2025, polygon(20, 0, 30, 10)),
      ],
      [
        country("ZZZ", "Zeta", "Q1", polygon(0, 0, 10, 10)),
        country("AAA", "Alpha", "Q2", polygon(20, 0, 30, 10)),
      ],
      2020,
      1,
    );
    expect(audit.pairs.map((pair) => pair.country.name)).toEqual(["Alpha", "Zeta"]);
  });

  test("excludes no-polity points from the disagreement rate", () => {
    const audit = auditModernBorders(
      [
        polity("Match", "Q1", 1900, 2025, polygon(0, 0, 10, 10)),
        polity("Mismatch", "Q9", 1900, 2025, polygon(20, 0, 30, 10)),
      ],
      [
        country("AAA", "Agree", "Q1", polygon(0, 0, 10, 10)),
        country("BBB", "Disagree", "Q2", polygon(20, 0, 30, 10)),
        country("CCC", "Empty", "Q3", polygon(40, 0, 50, 10)),
      ],
      2020,
      1,
    );
    expect(audit.agree).toBe(100);
    expect(audit.disagree).toBe(100);
    expect(audit.noPolity).toBe(100);
    expect(audit.points).toBe(300);
    expect(audit.disagreementRate).toBe(0.5);
  });

  test("rejects a non-positive step", () => {
    expect(() => auditModernBorders([], [], 2020, 0)).toThrow(/stepDegrees/);
  });
});

const nePath = "data/downloads/ne50.geojson";
const cliopatriaPath = "data/downloads/cliopatria-v0.2.0.zip";
const hasReal = (await Bun.file(nePath).exists()) && (await Bun.file(cliopatriaPath).exists());

describe("auditModernBorders against the pinned datasets", () => {
  test.skipIf(!hasReal)("samples 2020 and prints the review queue", async () => {
    const countries = parseNaturalEarthCountries(
      new Uint8Array(await Bun.file(nePath).arrayBuffer()),
    );
    const polities = parseCliopatria(new Uint8Array(await Bun.file(cliopatriaPath).arrayBuffer()));

    const audit: ModernAudit = auditModernBorders(polities, countries, 2020, 2);

    console.log(
      `modern border audit 2020: ${audit.points} points, disagreement rate ${audit.disagreementRate.toFixed(4)}`,
    );
    for (const pair of audit.pairs.slice(0, 10)) {
      const polityNames = pair.polities.map((ref) => ref.name).join(", ");
      console.log(`${pair.count}\t${pair.country.name}\t${polityNames}`);
    }

    expect(audit.points).toBeGreaterThanOrEqual(2000);
    // A broken QID join or alive window would leave every point no-polity and a rate of 0.
    expect(audit.agree + audit.disagree).toBeGreaterThan(audit.points / 2);
    expect(audit.disagreementRate).toBeLessThan(0.5);
  });
});

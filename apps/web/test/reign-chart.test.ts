import { describe, expect, test } from "bun:test";
import type { Dossier, DossierUnit, HistoricalDate, Region } from "@palimpsest/contracts";
import { reignSection } from "../src/lib/reign-chart";

type Row = Dossier["rulers"][number];

const YEAR_1543: DossierUnit = { kind: "year", year: 1543 };

function date(year: number): HistoricalDate {
  return { year, precision: "year", calendar: "gregorian" };
}

interface RowInput {
  polity: string;
  region?: Region;
  ruler?: string;
  rulerRecord?: string;
  start?: number;
  end?: number;
  startDate?: HistoricalDate;
  endDate?: HistoricalDate;
  changedHands?: boolean;
}

function row(input: RowInput): Row {
  const result: Row = {
    polity: { name: input.polity },
    changedHands: input.changedHands ?? false,
    evidence: ["test"],
  };
  if (input.region !== undefined) result.region = input.region;
  if (input.ruler !== undefined) {
    result.ruler =
      input.rulerRecord === undefined
        ? { name: input.ruler }
        : { name: input.ruler, record: input.rulerRecord };
  }
  const start = input.startDate ?? (input.start === undefined ? undefined : date(input.start));
  const end = input.endDate ?? (input.end === undefined ? undefined : date(input.end));
  if (start !== undefined || end !== undefined) {
    const reign: { start?: HistoricalDate; end?: HistoricalDate } = {};
    if (start !== undefined) reign.start = start;
    if (end !== undefined) reign.end = end;
    result.reign = reign;
  }
  return result;
}

describe("reignSection", () => {
  test("axis, ticks and bar geometry match the approved design's 1543 mockup", () => {
    const chart = reignSection(
      [
        row({ polity: "Old dynasty", region: "europe", ruler: "Old king", start: 1490, end: 1590 }),
        row({
          polity: "Sennar Sultanate",
          region: "sub-saharan-africa",
          ruler: "Nayil of Sennar",
          start: 1533,
          end: 1550,
        }),
        row({
          polity: "Ethiopian Empire",
          region: "sub-saharan-africa",
          ruler: "Gelawdewos",
          start: 1540,
          end: 1559,
        }),
        row({
          polity: "Kingdom of Kongo",
          region: "sub-saharan-africa",
          ruler: "Peter I of Kongo",
          start: 1543,
          end: 1545,
          changedHands: true,
        }),
      ],
      YEAR_1543,
    );
    expect(chart?.polities).toBe(4);
    expect(chart?.ruled).toBe(4);
    expect(chart?.keyLabel).toBe("1543");
    expect(chart?.groups.map((group) => group.region)).toEqual(["sub-saharan-africa", "europe"]);
    expect(chart?.groups.map((group) => group.label)).toEqual(["Sub-Saharan Africa", "Europe"]);

    const group = chart?.groups[0];
    expect(group?.count).toBe(3);
    expect(group?.svg?.height).toBe(140);
    expect(group?.svg?.aria).toBe("Reigns in Sub-Saharan Africa with 1543 marked");
    expect(group?.svg?.ticks.map((tick) => [tick.label, tick.px, tick.anchor])).toEqual([
      ["1475", 208, "start"],
      ["1500", 274, "middle"],
      ["1525", 340, "middle"],
      ["1550", 407, "middle"],
      ["1575", 473, "middle"],
      ["1600", 539, "end"],
    ]);
    expect(group?.svg?.marker).toEqual({ kind: "line", px: 388.1 });
    expect(group?.svg?.bars.map((bar) => [bar.polity, bar.y, bar.shape])).toEqual([
      ["Sennar Sultanate", 22, { cls: "r-bar now", px: 362, width: 45 }],
      ["Ethiopian Empire", 60, { cls: "r-bar now", px: 380, width: 50 }],
      ["Kingdom of Kongo", 98, { cls: "r-bar now", px: 388, width: 5 }],
    ]);
    expect(group?.bars[2]?.label).toBe("1543–1545");
    expect(group?.bars[2]?.changed).toBe(true);
    expect(group?.bars[2]?.notch?.px).toBe(387);
    const europe = chart?.groups[1];
    expect(europe?.svg?.height).toBe(64);
  });

  test("a long dynasty cannot stretch the axis: 60 years past the unit span caps it", () => {
    const chart = reignSection(
      [
        row({
          polity: "Great dynasty",
          region: "europe",
          ruler: "Founder",
          start: 1200,
          end: 1700,
        }),
      ],
      YEAR_1543,
    );
    // Python rounds reign years out to 25s; the cap holds the axis to 60 beyond 1543 (+1).
    const svg = chart?.groups[0]?.svg;
    expect(svg?.ticks.map((tick) => [tick.label, tick.px, tick.anchor])).toEqual([
      ["1475", 208, "start"],
      ["1500", 263, "middle"],
      ["1525", 318, "middle"],
      ["1550", 374, "middle"],
      ["1575", 429, "middle"],
      ["1600", 484, "middle"],
      ["1625", 539, "end"],
    ]);
    expect(svg?.bars[0]?.shape).toEqual({ cls: "r-bar now", px: 208, width: 331 });
    expect(svg?.marker).toEqual({ kind: "line", px: 358.1 });
  });

  test("a measured reign stays within 25-rounded edges around itself", () => {
    const chart = reignSection(
      [row({ polity: "Polity", region: "europe", ruler: "Ruler", start: 1533, end: 1550 })],
      YEAR_1543,
    );
    const svg = chart?.groups[0]?.svg;
    expect(svg?.ticks.map((tick) => [tick.label, tick.px, tick.anchor])).toEqual([
      ["1525", 208, "start"],
      ["1550", 539, "end"],
    ]);
    expect(svg?.marker).toEqual({ kind: "line", px: 446.3 });
    expect(svg?.bars[0]?.shape).toEqual({ cls: "r-bar now", px: 314, width: 225 });
  });

  test("a reign with no end draws a dotted stub and says 'from' with the honest label", () => {
    const chart = reignSection(
      [row({ polity: "Polity", region: "europe", ruler: "Ruler", start: 1490 })],
      YEAR_1543,
    );
    const bar = chart?.groups[0]?.svg?.bars[0];
    expect(bar?.shape).toBeUndefined();
    expect(bar?.label).toBe("from 1490");
    expect(bar?.open).toEqual({ x1: 274, x2: 407 });
  });

  test("labels keep a coarse date's own form and print a day or month as its year", () => {
    const chart = reignSection(
      [
        row({
          polity: "Polity",
          region: "europe",
          ruler: "Someone",
          startDate: { year: 1530, precision: "decade", calendar: "gregorian", qualifier: "circa" },
          endDate: { year: 1449, precision: "month", month: 7, calendar: "julian" },
        }),
      ],
      YEAR_1543,
    );
    expect(chart?.groups[0]?.svg?.bars[0]?.label).toBe("c. 1530s–1449");
  });

  test("rows group by region in fairness order with an Elsewhere group last", () => {
    const chart = reignSection(
      [
        row({ polity: "Ternate", ruler: "Hairun", start: 1535, end: 1570 }),
        row({
          polity: "Kingdom of England",
          region: "europe",
          ruler: "Henry VIII",
          start: 1509,
          end: 1547,
        }),
        row({ polity: "Joseon", region: "east-asia" }),
        row({
          polity: "Ming dynasty",
          region: "east-asia",
          ruler: "Jiajing",
          start: 1521,
          end: 1566,
        }),
      ],
      YEAR_1543,
    );
    expect(chart?.groups.map((group) => [group.region, group.label])).toEqual([
      ["east-asia", "East Asia"],
      ["europe", "Europe"],
      ["elsewhere", "Elsewhere"],
    ]);
    expect(chart?.groups.at(-1)?.bars[0]?.polity).toBe("Ternate");
  });

  test("rows with a ruler but no reign are listed, not drawn, in input order", () => {
    const chart = reignSection(
      [
        row({ polity: "Safavid dynasty", region: "west-asia-north-africa", ruler: "Shah Tahmasp" }),
        row({ polity: "Ming dynasty", region: "east-asia" }),
        row({ polity: "Songhai Empire", region: "sub-saharan-africa" }),
        row({ polity: "Zayyanid dynasty", region: "west-asia-north-africa", ruler: "Idris" }),
        row({
          polity: "Ottoman Empire",
          region: "west-asia-north-africa",
          ruler: "Suleiman",
          start: 1520,
          end: 1566,
        }),
      ],
      YEAR_1543,
    );
    const group = chart?.groups.find((entry) => entry.region === "west-asia-north-africa");
    expect(group?.bars.map((bar) => bar.polity)).toEqual(["Ottoman Empire"]);
    expect(group?.others).toEqual(["Safavid dynasty", "Zayyanid dynasty"]);
    expect(chart?.groups.find((entry) => entry.region === "east-asia")).toEqual({
      region: "east-asia",
      label: "East Asia",
      count: 1,
      bars: [],
      others: ["Ming dynasty"],
    });
    expect(chart?.polities).toBe(5);
    expect(chart?.ruled).toBe(1);
  });

  test("a place-era unit draws its whole band from start to end+1", () => {
    const unit: DossierUnit = { kind: "place-era", place: "constantinople", band: "1451-1500" };
    const chart = reignSection(
      [
        row({
          polity: "Byzantine Empire",
          region: "europe",
          ruler: "Constantine XI Palaiologos",
          start: 1449,
          end: 1453,
          changedHands: true,
        }),
        row({
          polity: "Ottoman Empire",
          region: "west-asia-north-africa",
          ruler: "Mehmed II",
          start: 1451,
          end: 1481,
        }),
      ],
      unit,
    );
    expect(chart?.keyLabel).toBe("1451–1500");
    const group = (region: Region) => chart?.groups.find((each) => each.region === region);
    const svg = group("europe")?.svg;
    expect(svg?.height).toBe(64);
    expect(svg?.aria).toBe("Reigns in Europe with 1451–1500 marked");
    expect(svg?.ticks).toEqual([
      { label: "1425", px: 208, anchor: "start" },
      { label: "1450", px: 291, anchor: "middle" },
      { label: "1475", px: 374, anchor: "middle" },
      { label: "1500", px: 456, anchor: "middle" },
      { label: "1525", px: 539, anchor: "end" },
    ]);
    expect(svg?.marker).toEqual({ kind: "band", px: 294.1, width: 165.5 });
    expect(svg?.bars.map((bar) => [bar.polity, bar.shape, bar.notch?.px])).toEqual([
      ["Byzantine Empire", { cls: "r-bar now", px: 287, width: 13 }, 286],
    ]);
    expect(group("west-asia-north-africa")?.bars[0]?.shape).toEqual({
      cls: "r-bar now",
      px: 294,
      width: 99,
    });
  });

  test("the 'now' class marks only reigns that span the unit", () => {
    const chart = reignSection(
      [
        row({ polity: "Before", region: "europe", ruler: "Early", start: 1452, end: 1460 }),
        row({ polity: "Overlapping", region: "europe", ruler: "Middle", start: 1533, end: 1550 }),
        row({ polity: "On the year", region: "europe", ruler: "Now", start: 1543, end: 1545 }),
        row({ polity: "Ended early", region: "europe", ruler: "Past", start: 1520, end: 1542 }),
        row({ polity: "Not yet", region: "europe", ruler: "Late", start: 1544, end: 1560 }),
      ],
      YEAR_1543,
    );
    expect(chart?.groups[0]?.svg?.bars.map((bar) => [bar.polity, bar.shape])).toEqual([
      ["Before", { cls: "r-bar", px: 208, width: 2 }],
      ["Ended early", { cls: "r-bar", px: 357, width: 73 }],
      ["Overlapping", { cls: "r-bar now", px: 400, width: 56 }],
      ["On the year", { cls: "r-bar now", px: 433, width: 7 }],
      ["Not yet", { cls: "r-bar", px: 436, width: 53 }],
    ]);
  });

  test("a place-era band's 'now' class marks reigns that overlap the band", () => {
    const unit: DossierUnit = { kind: "place-era", place: "constantinople", band: "1451-1500" };
    const chart = reignSection(
      [
        row({ polity: "Ended before", region: "europe", ruler: "Early", start: 1440, end: 1450 }),
        row({ polity: "Began after", region: "europe", ruler: "Late", start: 1501, end: 1520 }),
        row({ polity: "Spans", region: "europe", ruler: "Spanning", start: 1449, end: 1453 }),
      ],
      unit,
    );
    expect(chart?.groups[0]?.svg?.bars.map((bar) => bar.shape?.cls)).toEqual([
      "r-bar",
      "r-bar now",
      "r-bar",
    ]);
  });
});

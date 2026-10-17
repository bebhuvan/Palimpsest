import { describe, expect, test } from "bun:test";
import type { Dossier, DossierUnit, HistoricalDate, Region } from "@palimpsest/contracts";
import {
  type ReignBar,
  type ReignChart,
  type ReignGroup,
  reignChart,
} from "../src/lib/reign-chart";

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
  title?: string;
  start?: number;
  end?: number;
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
  if (input.title !== undefined) result.title = input.title;
  if (input.start !== undefined || input.end !== undefined) {
    const reign: { start?: HistoricalDate; end?: HistoricalDate } = {};
    if (input.start !== undefined) reign.start = date(input.start);
    if (input.end !== undefined) reign.end = date(input.end);
    result.reign = reign;
  }
  return result;
}

describe("reignChart", () => {
  test("a 1543 year axis places a 1533–1550 reign on it", () => {
    const chart: ReignChart = reignChart(
      [
        row({
          polity: "Sennar Sultanate",
          region: "sub-saharan-africa",
          ruler: "Nayil of Sennar",
          title: "Sultan of Sennar",
          start: 1533,
          end: 1550,
        }),
      ],
      YEAR_1543,
    );
    expect(chart.axis.start).toBe(1500);
    expect(chart.axis.end).toBe(1590);
    expect(chart.focus).toEqual({ from: 47.78, to: 48.89 });
    expect(chart.axis.ticks[0]).toEqual({ at: 0, label: "1500" });
    expect(chart.axis.ticks.at(-1)).toEqual({ at: 100, label: "1590" });
    const bar: ReignBar | undefined = chart.groups[0]?.bars[0];
    expect(bar?.from).toBe(36.67);
    expect(bar?.to).toBe(55.56);
    expect(bar?.startLabel).toBe("1533");
    expect(bar?.endLabel).toBe("1550");
    expect(bar?.openStart).toBe(false);
    expect(bar?.openEnd).toBe(false);
  });

  test("an unknown reign end is open and labelled ?", () => {
    const chart = reignChart(
      [
        row({
          polity: "Sennar Sultanate",
          region: "sub-saharan-africa",
          ruler: "Nayil of Sennar",
          start: 1543,
        }),
      ],
      YEAR_1543,
    );
    const bar = chart.groups[0]?.bars[0];
    expect(bar?.openStart).toBe(false);
    expect(bar?.startLabel).toBe("1543");
    expect(bar?.openEnd).toBe(true);
    expect(bar?.endLabel).toBe("?");
    expect(bar?.to).toBe(100);
  });

  test("a 300-year reign is capped 60 years past the padded axis", () => {
    const chart = reignChart(
      [
        row({
          polity: "Kingdom of Kongo",
          region: "sub-saharan-africa",
          ruler: "Afonso I",
          start: 1200,
          end: 1700,
        }),
      ],
      YEAR_1543,
    );
    expect(chart.axis.start).toBe(1440);
    expect(chart.axis.end).toBe(1650);
    const bar = chart.groups[0]?.bars[0];
    expect(bar?.from).toBe(0);
    expect(bar?.to).toBe(100);
    expect(bar?.openStart).toBe(true);
    expect(bar?.openEnd).toBe(true);
  });

  test("rows without a ruler collect as a de-duplicated sorted unruled list", () => {
    const chart = reignChart(
      [
        row({ polity: "Ming dynasty", region: "east-asia" }),
        row({ polity: "Joseon", region: "east-asia" }),
        row({ polity: "Ming dynasty", region: "east-asia" }),
        row({
          polity: "Ashikaga shogunate",
          region: "east-asia",
          ruler: "Ashikaga Yoshiteru",
          start: 1546,
          end: 1565,
        }),
      ],
      YEAR_1543,
    );
    const group: ReignGroup | undefined = chart.groups.find(
      (entry) => entry.region === "east-asia",
    );
    expect(group?.unruled).toEqual(["Joseon", "Ming dynasty"]);
    expect(group?.bars.map((b) => b.polity)).toEqual(["Ashikaga shogunate"]);
  });

  test("groups follow the regions order then an elsewhere group", () => {
    const chart = reignChart(
      [
        row({ polity: "Ternate", ruler: "Hairun", start: 1535, end: 1570 }),
        row({
          polity: "Kingdom of England",
          region: "europe",
          ruler: "Henry VIII",
          start: 1509,
          end: 1547,
        }),
        row({
          polity: "Sennar Sultanate",
          region: "sub-saharan-africa",
          ruler: "Nayil of Sennar",
          start: 1533,
          end: 1550,
        }),
      ],
      YEAR_1543,
    );
    expect(chart.groups.map((entry) => entry.region)).toEqual([
      "sub-saharan-africa",
      "europe",
      "elsewhere",
    ]);
    expect(chart.groups.map((entry) => entry.label)).toEqual(["Africa", "Europe", "Elsewhere"]);
  });

  test("a place-era band sets the axis from half the band's length", () => {
    const unit: DossierUnit = { kind: "place-era", place: "constantinople", band: "1451-1500" };
    const chart = reignChart(
      [
        row({
          polity: "Byzantine Empire",
          region: "europe",
          ruler: "Constantine XI Palaiologos",
          start: 1449,
          end: 1453,
          changedHands: true,
        }),
      ],
      unit,
    );
    expect(chart.axis.start).toBe(1420);
    expect(chart.axis.end).toBe(1530);
    expect(chart.focus).toEqual({ from: 28.18, to: 73.64 });
    const bar = chart.groups[0]?.bars[0];
    expect(bar?.from).toBe(26.36);
    expect(bar?.to).toBe(30);
    expect(bar?.changedHands).toBe(true);
  });
});

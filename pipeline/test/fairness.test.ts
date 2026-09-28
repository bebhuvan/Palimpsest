import { describe, expect, test } from "bun:test";
import { ERAS, REGIONS } from "@palimpsest/contracts";
import {
  type Cell,
  type CellVerdict,
  checkFairness,
  countGrid,
  type FairnessReport,
  FLOOR_RATIO,
  type Grid,
} from "../src/graph";

const ALL_CELLS: readonly Cell[] = REGIONS.flatMap((region) =>
  ERAS.map((era): Cell => `${region}|${era.id}`),
);

function grid(counts: Partial<Record<Cell, number>>): Grid {
  const cells = {} as Record<Cell, number>;
  for (const cell of ALL_CELLS) cells[cell] = counts[cell] ?? 0;
  return { cells, unplaced: 0 };
}

function cellVerdict(report: FairnessReport, cell: Cell): CellVerdict {
  const verdict = report.cells.find((candidate) => candidate.cell === cell);
  if (verdict === undefined) throw new Error(`no verdict for ${cell}`);
  return verdict;
}

describe("countGrid", () => {
  test("returns all 48 cells, zeros included", () => {
    const result = countGrid([]);
    expect(Object.keys(result.cells)).toHaveLength(48);
    for (const region of REGIONS) {
      for (const era of ERAS) {
        expect(result.cells[`${region}|${era.id}`]).toBe(0);
      }
    }
  });

  test("counts placed items per region and era", () => {
    const result = countGrid([
      { region: "europe", era: "modern" },
      { region: "europe", era: "modern" },
      { region: "europe", era: "classical" },
    ]);
    expect(result.cells["europe|modern"]).toBe(2);
    expect(result.cells["europe|classical"]).toBe(1);
    expect(result.unplaced).toBe(0);
  });

  test("counts unplaced items separately, never in a cell", () => {
    const result = countGrid([
      { region: undefined, era: "modern" },
      { region: undefined, era: "classical" },
      { region: "europe", era: "modern" },
    ]);
    expect(result.unplaced).toBe(2);
    expect(result.cells["europe|modern"]).toBe(1);
  });

  test("an unknown era is rejected at compile time", () => {
    // @ts-expect-error "space-age" is not an EraId
    const items: Parameters<typeof countGrid>[0] = [{ region: "europe", era: "space-age" }];
    expect(items).toHaveLength(1);
  });
});

describe("checkFairness", () => {
  test("FLOOR_RATIO is 0.6", () => {
    expect(FLOOR_RATIO).toBe(0.6);
  });

  test("excludes empty cells from the mean", () => {
    const batch = grid({ "europe|modern": 5, "south-asia|modern": 5 });
    const report = checkFairness(batch, batch);
    expect(report.meanAdmitted).toBe(5);
    expect(cellVerdict(report, "europe|modern").floor).toBe(3);
  });

  test("rounds the floor up from the mean", () => {
    const meanFive = grid({ "europe|modern": 5, "south-asia|modern": 5 });
    expect(cellVerdict(checkFairness(meanFive, meanFive), "europe|modern").floor).toBe(3);

    const meanFour = grid({ "europe|modern": 4, "south-asia|modern": 4 });
    expect(cellVerdict(checkFairness(meanFour, meanFour), "europe|modern").floor).toBe(3);
  });

  test("marks a cell source-poor when its sources cannot reach the floor", () => {
    const batch = grid({ "sub-saharan-africa|modern": 7, "europe|modern": 1 });
    const report = checkFairness(batch, batch);
    const poor = cellVerdict(report, "europe|modern");
    expect(poor.floor).toBe(3);
    expect(poor.required).toBe(1);
    expect(poor.status).toBe("source-poor");
    expect(report.failing).not.toContain("europe|modern");
    expect(report.sourcePoor).toEqual(["europe|modern"]);
  });

  test("a source-poor cell still fails when it leaves available material unused", () => {
    const admitted = grid({ "sub-saharan-africa|modern": 7, "europe|modern": 0 });
    const available = grid({ "sub-saharan-africa|modern": 7, "europe|modern": 1 });
    const report = checkFairness(admitted, available);
    const poor = cellVerdict(report, "europe|modern");
    expect(poor.floor).toBe(3);
    expect(poor.required).toBe(1);
    expect(poor.status).toBe("below-floor");
    expect(report.failing).toContain("europe|modern");
    expect(report.sourcePoor).toContain("europe|modern");
  });

  test("lists below-floor cells in REGIONS × ERAS order", () => {
    const counts: Partial<Record<Cell, number>> = {};
    for (const cell of ALL_CELLS) counts[cell] = 5;
    const admitted = grid({
      ...counts,
      "europe|before-500-bce": 0,
      "sub-saharan-africa|modern": 0,
    });
    const report = checkFairness(admitted, grid(counts));
    // Era-major order would put europe|before-500-bce first.
    expect(report.failing).toEqual(["sub-saharan-africa|modern", "europe|before-500-bce"]);
  });

  test("a batch that admits nothing fails every cell that has sources", () => {
    const available = grid({ "europe|modern": 4, "south-asia|modern": 2 });
    const report = checkFairness(grid({}), available);
    expect(cellVerdict(report, "europe|modern").floor).toBe(1);
    expect(report.failing).toEqual(["south-asia|modern", "europe|modern"]);
  });

  test("reports a verdict for all 48 cells, empty ones with no floor", () => {
    const batch = grid({ "europe|modern": 5 });
    const report = checkFairness(batch, batch);
    expect(report.cells.map((verdict) => verdict.cell)).toEqual([...ALL_CELLS]);
    expect(cellVerdict(report, "east-asia|classical")).toMatchObject({ floor: 0, required: 0 });
  });

  test("an all-empty grid has no failures and a zero mean", () => {
    const report = checkFairness(grid({}), grid({}));
    expect(report.meanAdmitted).toBe(0);
    expect(report.failing).toEqual([]);
    expect(report.sourcePoor).toEqual([]);
    expect(report.cells.every((verdict) => verdict.status === "empty")).toBe(true);
  });

  test("throws when admitted exceeds available, naming the cell", () => {
    const admitted = grid({ "europe|modern": 3 });
    const available = grid({ "europe|modern": 1 });
    expect(() => checkFairness(admitted, available)).toThrow(/europe\|modern/);
  });

  test("respects a custom floorRatio", () => {
    const batch = grid({ "europe|modern": 4, "south-asia|modern": 4 });
    const report = checkFairness(batch, batch, 0.5);
    expect(report.floorRatio).toBe(0.5);
    expect(cellVerdict(report, "europe|modern").floor).toBe(2);
  });
});

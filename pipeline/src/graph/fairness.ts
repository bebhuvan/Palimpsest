import { ERAS, type EraId, REGIONS, type Region } from "@palimpsest/contracts";

/**
 * The fairness contract (BUILD_PLAN §7, I15).
 *
 * The grid is regions × eras; a cell is `<region>|<era>`. Every function here is pure and
 * iterates cells in REGIONS order, then ERAS order, so reports are deterministic.
 *
 * - `FLOOR_RATIO = 0.6`: a cell's floor is this share of the per-cell mean of the batch.
 * - A cell is **empty** when `available === 0`: no floor, never failing, excluded from the mean.
 * - `meanAdmitted` is the mean of `admitted` over non-empty cells (0 when every cell is empty).
 * - `floor = max(1, ceil(floorRatio × meanAdmitted))` and `required = min(floor, available)`;
 *   an empty cell carries floor and required 0.
 * - **source-poor** when `available < floor`: the sources cannot reach the floor, so the cell
 *   shows a gap meter. It still fails when `admitted < required` (available material was left
 *   unused), and in that case its status is `below-floor`.
 * - **below-floor** when `admitted < required`; otherwise `ok`, or `source-poor` when that
 *   applies and the cell still meets `required`.
 * - `failing` lists every cell with `admitted < required`; `sourcePoor` lists every non-empty
 *   cell with `available < floor`. Both are in grid order.
 * - `unplaced` (no region: open ocean, Antarctica, or untagged) is reported, never a cell.
 * - `admitted[cell] > available[cell]` is a caller bug and throws, naming the cell.
 */

/** BUILD_PLAN §7: a cell must hold at least this share of the batch's per-cell mean. */
export const FLOOR_RATIO = 0.6;

/** A region × era cell, e.g. "europe|modern". */
export type Cell = `${Region}|${EraId}`;

/** Counts over the fairness grid; all 48 cells are present, zeros included. */
export interface Grid {
  cells: Record<Cell, number>;
  unplaced: number;
}

/** One cell's verdict; `status` is the single label the scoreboard renders. */
export interface CellVerdict {
  cell: Cell;
  admitted: number;
  available: number;
  floor: number;
  required: number;
  status: "ok" | "below-floor" | "source-poor" | "empty";
}

export interface FairnessReport {
  floorRatio: number;
  meanAdmitted: number;
  cells: CellVerdict[];
  failing: Cell[];
  sourcePoor: Cell[];
}

/** The 48 cells, in REGIONS × ERAS order. */
const CELLS: readonly Cell[] = REGIONS.flatMap((region) =>
  ERAS.map((era): Cell => `${region}|${era.id}`),
);

export function countGrid(items: readonly { region: Region | undefined; era: EraId }[]): Grid {
  const cells = {} as Record<Cell, number>;
  for (const cell of CELLS) cells[cell] = 0;

  let unplaced = 0;
  for (const item of items) {
    if (item.region === undefined) {
      unplaced += 1;
    } else {
      cells[`${item.region}|${item.era}`] += 1;
    }
  }

  return { cells, unplaced };
}

export function checkFairness(
  admitted: Grid,
  available: Grid,
  floorRatio = FLOOR_RATIO,
): FairnessReport {
  for (const cell of CELLS) {
    if (admitted.cells[cell] > available.cells[cell]) {
      throw new Error(
        `cell ${cell}: admitted ${admitted.cells[cell]} exceeds available ${available.cells[cell]}`,
      );
    }
  }

  const nonEmpty = CELLS.filter((cell) => available.cells[cell] > 0);
  const meanAdmitted =
    nonEmpty.length === 0
      ? 0
      : nonEmpty.reduce((sum, cell) => sum + admitted.cells[cell], 0) / nonEmpty.length;
  // At least one: a batch that admits nothing has a zero mean, and a zero floor would pass it
  // while every cell with sources sat empty.
  const floor = nonEmpty.length === 0 ? 0 : Math.max(1, Math.ceil(floorRatio * meanAdmitted));

  const cells = CELLS.map((cell): CellVerdict => {
    const cellAdmitted = admitted.cells[cell];
    const cellAvailable = available.cells[cell];
    if (cellAvailable === 0) {
      return { cell, admitted: cellAdmitted, available: 0, floor: 0, required: 0, status: "empty" };
    }
    const required = Math.min(floor, cellAvailable);
    const status: CellVerdict["status"] =
      cellAdmitted < required ? "below-floor" : cellAvailable < floor ? "source-poor" : "ok";
    return { cell, admitted: cellAdmitted, available: cellAvailable, floor, required, status };
  });

  const failing = cells.filter((verdict) => verdict.admitted < verdict.required).map((v) => v.cell);
  const sourcePoor = cells
    .filter((verdict) => verdict.available > 0 && verdict.available < verdict.floor)
    .map((verdict) => verdict.cell);

  return { floorRatio, meanAdmitted, cells, failing, sourcePoor };
}

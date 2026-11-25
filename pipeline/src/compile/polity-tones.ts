import { GROUND_NX, POLITY_TONE_COUNT, type PolityTones } from "@palimpsest/schema";

interface Stratum {
  name: string;
  from: number;
  to: number;
}

type Adjacency = Map<string, Set<string>>;

function unpack(flat: readonly number[], nameById: ReadonlyMap<number, string>): Stratum[] {
  const out: Stratum[] = [];
  for (let i = 0; i + 2 < flat.length; i += 3) {
    const name = nameById.get(flat[i] as number);
    if (name !== undefined) {
      out.push({ name, from: flat[i + 1] as number, to: flat[i + 2] as number });
    }
  }
  return out;
}

function neighboursOf(adj: Adjacency, name: string): Set<string> {
  const existing = adj.get(name);
  if (existing) return existing;
  const created = new Set<string>();
  adj.set(name, created);
  return created;
}

function linkOverlapping(
  adj: Adjacency,
  here: readonly Stratum[],
  there: readonly Stratum[],
): void {
  for (const a of here) {
    for (const b of there) {
      if (a.name === b.name || a.from > b.to || b.from > a.to) continue;
      neighboursOf(adj, a.name).add(b.name);
      neighboursOf(adj, b.name).add(a.name);
    }
  }
}

/** Names are neighbours when they hold the same or 4-adjacent cells during overlapping years. */
function buildAdjacency(strataByCell: ReadonlyMap<number, Stratum[]>): Adjacency {
  const adj: Adjacency = new Map();
  for (const [cellId, here] of strataByCell) {
    const ix = cellId % GROUND_NX;
    const east = ix === GROUND_NX - 1 ? cellId - ix : cellId + 1;
    linkOverlapping(adj, here, here);
    for (const otherId of [east, cellId + GROUND_NX]) {
      const there = strataByCell.get(otherId);
      if (there) linkOverlapping(adj, here, there);
    }
  }
  return adj;
}

function pickTone(neighbours: Iterable<string>, toneOf: ReadonlyMap<string, number>): number {
  const used = new Array<number>(POLITY_TONE_COUNT).fill(0);
  for (const n of neighbours) {
    const t = toneOf.get(n);
    if (t !== undefined) used[t] = (used[t] as number) + 1;
  }
  const free = used.indexOf(0);
  return free >= 0 ? free : used.indexOf(Math.min(...used));
}

/**
 * Greedy (Welsh–Powell) colouring of polity names over the 0.5° ground grid, so the map never
 * paints touching states in one tone. Keyed by name, so a polity keeps its tone in every year.
 */
export function compilePolityTones(
  polities: readonly { id: number; name: string }[],
  cells: ReadonlyMap<number, readonly number[]>,
): PolityTones {
  const nameById = new Map(polities.map((p) => [p.id, p.name]));
  const strataByCell = new Map<number, Stratum[]>();
  for (const [cellId, flat] of cells) strataByCell.set(cellId, unpack(flat, nameById));
  const adj = buildAdjacency(strataByCell);

  const names = [...new Set(polities.map((p) => p.name))];
  names.sort((a, b) => (adj.get(b)?.size ?? 0) - (adj.get(a)?.size ?? 0) || a.localeCompare(b));
  const toneOf = new Map<string, number>();
  for (const name of names) toneOf.set(name, pickTone(adj.get(name) ?? [], toneOf));

  const tones: string[][] = Array.from({ length: POLITY_TONE_COUNT }, () => []);
  for (const [name, tone] of toneOf) (tones[tone] as string[]).push(name);
  for (const list of tones) list.sort();
  return { schemaVersion: 1, tones };
}

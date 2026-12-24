import { VectorTile } from "@mapbox/vector-tile";
import type { Coords, Year } from "@palimpsest/schema";
import { PbfReader } from "pbf";
import { PMTiles } from "pmtiles";
import { resolveTilePmtilesUrl, tileOrigin } from "#lib/api.ts";

/** The home globe is small enough that the borders' second zoom step holds every bend it can show. */
const ZOOM = 2;
const SIDE = 2 ** ZOOM;

interface Realm {
  from: Year;
  to: Year;
  lines: Coords[][];
}

export interface EraFile {
  file: string;
  startYear: Year;
  endYear: Year;
}

const eras = new Map<string, Promise<Realm[]>>();

/** Web Mercator tile units to longitude and latitude. */
function unproject(x: number, y: number, extent: number, tx: number, ty: number): Coords {
  const lon = ((tx + x / extent) / SIDE) * 360 - 180;
  const n = Math.PI * (1 - (2 * (ty + y / extent)) / SIDE);
  return [lon, (Math.atan(Math.sinh(n)) * 180) / Math.PI];
}

/**
 * A ring's own border, without the cuts the tile grid made: a stretch lying outside the tile, or
 * along its very edge, belongs to the neighbouring tile or to no one.
 */
function borderLines(ring: readonly { x: number; y: number }[], extent: number) {
  const lines: { x: number; y: number }[][] = [];
  let line: { x: number; y: number }[] = [];
  const beyond = (a: number, b: number) => (a <= 0 && b <= 0) || (a >= extent && b >= extent);
  for (const [i, p] of ring.entries()) {
    const last = ring[i - 1];
    if (last && (beyond(last.x, p.x) || beyond(last.y, p.y))) {
      if (line.length > 1) lines.push(line);
      line = [];
    }
    line.push(p);
  }
  if (line.length > 1) lines.push(line);
  return lines;
}

async function readTile(archive: PMTiles, tx: number, ty: number): Promise<Realm[]> {
  const tile = await archive.getZxy(ZOOM, tx, ty);
  const layer = tile && new VectorTile(new PbfReader(new Uint8Array(tile.data))).layers.polities;
  if (!layer) return [];
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { name, fromYear, toYear } = feature.properties;
    // Names in brackets are the border data's placeholder shapes, not realms.
    if (typeof fromYear !== "number" || typeof toYear !== "number") return [];
    if (String(name).startsWith("(")) return [];
    const lines = feature
      .loadGeometry()
      .flatMap((ring) => borderLines(ring, layer.extent))
      .map((line) => line.map((p) => unproject(p.x, p.y, layer.extent, tx, ty)));
    return [{ from: fromYear, to: toYear, lines }];
  });
}

async function readEra(file: string): Promise<Realm[]> {
  const url = resolveTilePmtilesUrl(file, tileOrigin(window.location.origin));
  const archive = new PMTiles(url.replace(/^pmtiles:\/\//, ""));
  const cells = Array.from({ length: SIDE * SIDE }, (_, i) => [i % SIDE, Math.floor(i / SIDE)]);
  return (await Promise.all(cells.map(([x = 0, y = 0]) => readTile(archive, x, y)))).flat();
}

/**
 * Every realm's border in one year. An era is read once and kept; a failure is logged and the globe
 * goes on without borders, as it does before they arrive.
 */
export async function bordersIn(year: Year, files: readonly EraFile[]): Promise<Coords[][]> {
  const file = files.find((e) => year >= e.startYear && year <= e.endYear)?.file;
  if (!file) return [];
  const era =
    eras.get(file) ??
    readEra(file).catch((err: unknown) => {
      console.error("Realm borders unavailable", err);
      eras.delete(file);
      return [];
    });
  eras.set(file, era);
  return (await era).filter((r) => r.from <= year && r.to >= year).flatMap((r) => r.lines);
}

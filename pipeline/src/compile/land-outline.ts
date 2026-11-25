import type { LandOutline } from "@palimpsest/schema";
import { z } from "zod";

const Ring = z.array(z.tuple([z.number(), z.number()]).rest(z.number()));
const Geometry = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: z.array(Ring) }),
  z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(z.array(Ring)) }),
]);
const Collection = z.object({
  features: z.array(z.object({ geometry: Geometry.nullable() })),
});

const STEP_DEG = 1;
const MIN_POINTS = 5;

function simplify(ring: readonly (readonly number[])[]): [number, number][] {
  const out: [number, number][] = [];
  for (const p of ring) {
    const x = Math.round((p[0] as number) * 10) / 10;
    const y = Math.round((p[1] as number) * 10) / 10;
    const last = out[out.length - 1];
    if (!last || Math.hypot(x - last[0], y - last[1]) >= STEP_DEG) out.push([x, y]);
  }
  return out;
}

/**
 * A light land silhouette for the small decorative globes: outer rings of Natural Earth 1:50m
 * countries, thinned to roughly 1° steps. Not used for any boundary or claim.
 */
export function compileLandOutline(geojson: unknown): LandOutline {
  const rings: [number, number][][] = [];
  for (const f of Collection.parse(geojson).features) {
    if (!f.geometry) continue;
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) {
      const outer = poly[0];
      if (!outer) continue;
      const thin = simplify(outer);
      if (thin.length >= MIN_POINTS) rings.push(thin);
    }
  }
  return { schemaVersion: 1, source: "Natural Earth 1:50m admin-0, public domain", rings };
}

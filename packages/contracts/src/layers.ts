import { z } from "zod";
import { RecordIdSchema } from "./prose";
import { LensSchema, RegionSchema } from "./taxonomy";
import { DateSpanSchema } from "./time";

/** One mark on a lens's map layer; its door opens the record. */
const LayerFeatureSchema = z.object({
  record: RecordIdSchema,
  lon: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  span: DateSpanSchema,
  /** The lens's own sub-type (e.g. "siege", "painting"), a closed set per lens. */
  type: z.string().min(1),
  /** Size encoding where the lens has one (city population); absent otherwise. */
  magnitude: z.number().positive().optional(),
});

/** Coverage per region, shown as the lens's gap meter (I15). */
const CoverageSchema = z.object({
  region: RegionSchema,
  features: z.number().int().nonnegative(),
  sourcePoor: z.boolean(),
});

export const MapLayerSchema = z.object({
  lens: LensSchema,
  types: z.array(z.string().min(1)).min(1),
  features: z.array(LayerFeatureSchema),
  coverage: z.array(CoverageSchema),
});
export type MapLayer = z.infer<typeof MapLayerSchema>;

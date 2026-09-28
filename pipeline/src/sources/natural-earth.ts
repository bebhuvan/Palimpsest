import { type Qid, QidSchema } from "@palimpsest/contracts";
import { z } from "zod";

/** A GeoJSON longitude/latitude pair, exactly as Natural Earth writes it. */
export type Position = [number, number];

interface PolygonGeometry {
  type: "Polygon";
  /** One exterior ring followed by its hole rings. */
  coordinates: Position[][];
}

interface MultiPolygonGeometry {
  type: "MultiPolygon";
  /** One array of rings per disjoint part. */
  coordinates: Position[][][];
}

export type CountryGeometry = PolygonGeometry | MultiPolygonGeometry;

/** One admin-0 country, reduced to what region tagging and the modern border audit need. */
export interface NaturalEarthCountry {
  /** Natural Earth's ADM0_A3 code, the stable country key. */
  adm0: string;
  name: string;
  /** UN subregion name, e.g. "Northern Africa"; mapped to a fairness region downstream. */
  subregion: string;
  /**
   * The country's Wikidata item, the join key for the modern border audit. The pinned release
   * carries one per feature and the parser always sets it; optional only because region
   * tagging does not need it.
   */
  wikidata?: Qid;
  geometry: CountryGeometry;
}

const PositionSchema = z.tuple([z.number(), z.number()]);
const RingSchema = z.array(PositionSchema).min(4);
const PolygonSchema = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(RingSchema).min(1),
});
const MultiPolygonSchema = z.object({
  type: z.literal("MultiPolygon"),
  coordinates: z.array(z.array(RingSchema).min(1)).min(1),
});
export const GeometrySchema = z.discriminatedUnion("type", [PolygonSchema, MultiPolygonSchema]);

const FeatureSchema = z.object({
  type: z.literal("Feature"),
  properties: z.object({
    ADM0_A3: z.string().min(1),
    NAME: z.string().min(1),
    SUBREGION: z.string().min(1),
    WIKIDATAID: QidSchema,
  }),
  geometry: GeometrySchema,
});

const CollectionSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(FeatureSchema),
});

/**
 * Parse the pinned Natural Earth 1:50m admin-0 countries GeoJSON. Every feature is kept:
 * unlike the polity datasets, there is no feature class to filter, and a country missing
 * from the locator would silently drop a region from the fairness grid.
 */
export function parseNaturalEarthCountries(bytes: Uint8Array): NaturalEarthCountry[] {
  const collection = CollectionSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  return collection.features.map((feature) => ({
    adm0: feature.properties.ADM0_A3,
    name: feature.properties.NAME,
    subregion: feature.properties.SUBREGION,
    wikidata: feature.properties.WIKIDATAID,
    geometry: feature.geometry,
  }));
}

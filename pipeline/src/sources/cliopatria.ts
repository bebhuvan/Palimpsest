import { type Qid, QidSchema, type Year, YearSchema } from "@palimpsest/contracts";
import { unzipSync } from "fflate";
import { z } from "zod";
import { type CountryGeometry, GeometrySchema } from "./natural-earth";

export interface CliopatriaRow {
  name: string;
  from: Year;
  to: Year;
  wikidata?: Qid;
  wikipedia?: string;
  areaKm2: number;
  /** A border polygon or multipolygon; the only geometries the map draws or the audit tests. */
  geometry: CountryGeometry;
}

const MEMBER = "cliopatria_polities_only.geojson";

const RawFeatureSchema = z.looseObject({
  properties: z.looseObject({ Type: z.string() }),
});

const FeatureSchema = z.looseObject({
  type: z.literal("Feature"),
  properties: z.looseObject({ Type: z.string() }),
  geometry: z.unknown(),
});

const CollectionSchema = z.looseObject({
  type: z.literal("FeatureCollection"),
  features: z.array(z.unknown()),
});

function stringField(properties: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

function numberField(properties: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "number") return value;
  }
  return undefined;
}

function yearsFrom(properties: Record<string, unknown>): { from: Year; to: Year } {
  const from = numberField(properties, ["FromYear"]);
  const to = numberField(properties, ["ToYear"]);
  if (from === undefined || to === undefined) {
    throw new Error("Cliopatria polity is missing FromYear or ToYear");
  }
  // The dataset numbers years historically but writes the last BCE year of an interval as
  // 0; 1 BCE is -1. A FromYear of 0 is unobserved, so it means the numbering has changed.
  if (from === 0) throw new Error("Cliopatria FromYear 0: the year numbering is not historical");
  return { from: YearSchema.parse(from), to: YearSchema.parse(to === 0 ? -1 : to) };
}

/** Validate the border at the source boundary, naming the polity so a bad geometry is traceable. */
function parseGeometry(geometry: unknown, name: string): CountryGeometry {
  const result = GeometrySchema.safeParse(geometry);
  if (!result.success) {
    throw new Error(
      `Cliopatria polity ${name} has an unsupported geometry: ${result.error.message}`,
    );
  }
  return result.data;
}

function toRow(properties: Record<string, unknown>, rawGeometry: unknown): CliopatriaRow {
  const name = stringField(properties, ["Name"]);
  if (name === undefined) throw new Error("Cliopatria POLITY feature has no Name");
  const areaKm2 = numberField(properties, ["AreaKm2", "Area"]);
  if (areaKm2 === undefined) throw new Error(`Cliopatria polity ${name} has no Area`);
  const { from, to } = yearsFrom(properties);
  const row: CliopatriaRow = {
    name,
    from,
    to,
    areaKm2,
    geometry: parseGeometry(rawGeometry, name),
  };
  const wikidata = stringField(properties, ["Wikidata"]);
  if (wikidata !== undefined) row.wikidata = QidSchema.parse(wikidata);
  const wikipedia = stringField(properties, ["Wikipedia"]);
  if (wikipedia !== undefined) row.wikipedia = wikipedia;
  return row;
}

/**
 * Read the polity GeoJSON out of the pinned Cliopatria zip. Only POLITY features carry a
 * polity's borders and span; RELATION features (overlaps and successions) are for another
 * step. The macOS resource-fork members some zippers add are not data.
 */
export function parseCliopatria(zipBytes: Uint8Array): CliopatriaRow[] {
  const files = unzipSync(zipBytes);
  const member = Object.keys(files).find(
    (name) => !name.startsWith("__MACOSX/") && name.endsWith(MEMBER),
  );
  if (member === undefined) throw new Error(`Cliopatria zip has no ${MEMBER}`);
  const bytes = files[member];
  if (bytes === undefined) throw new Error(`Cliopatria zip reader lost ${member}`);
  const collection = CollectionSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  const rows: CliopatriaRow[] = [];
  for (const raw of collection.features) {
    if (RawFeatureSchema.parse(raw).properties.Type !== "POLITY") continue;
    const feature = FeatureSchema.parse(raw);
    rows.push(toRow(feature.properties, feature.geometry));
  }
  return rows;
}

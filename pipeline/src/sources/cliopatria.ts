import { type Qid, QidSchema, type Year, YearSchema } from "@atlas/schema";
import { unzipSync } from "fflate";
import { z } from "zod";

export interface CliopatriaRow {
  name: string;
  from: Year;
  to: Year;
  wikidata?: Qid;
  areaKm2: number;
}

const MEMBER = "cliopatria_polities_only.geojson";

/** Known upstream Cliopatria non-polity or swapped Wikidata links corrected at parse time. */
const CLIOPATRIA_QID_FIXES = new Map<string, Qid>([
  ["Sumerian City-States", "Q35355"],
  ["Byzantine Empire", "Q12544"],
  ["Roman Empire", "Q2277"],
]);

const PositionSchema = z.tuple([z.number(), z.number()]);
const RingSchema = z.array(PositionSchema).min(4);
const GeometrySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: z.array(RingSchema).min(1) }),
  z.object({
    type: z.literal("MultiPolygon"),
    coordinates: z.array(z.array(RingSchema).min(1)).min(1),
  }),
]);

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
  // Cliopatria encodes 1 BCE as 0 when terminating an interval.
  if (from === 0) throw new Error("Cliopatria FromYear 0: unexpected year numbering");
  return { from: YearSchema.parse(from), to: YearSchema.parse(to === 0 ? -1 : to) };
}

function resolvePolityQid(name: string, rawQid: string | undefined): Qid | undefined {
  const fixed = CLIOPATRIA_QID_FIXES.get(name);
  if (fixed !== undefined) return fixed;
  return rawQid !== undefined ? QidSchema.parse(rawQid) : undefined;
}

function parsePolityFeature(raw: unknown): CliopatriaRow | undefined {
  if (RawFeatureSchema.parse(raw).properties.Type !== "POLITY") return undefined;
  const feature = FeatureSchema.parse(raw);
  const name = stringField(feature.properties, ["Name"]);
  if (name === undefined) throw new Error("Cliopatria POLITY feature has no Name");
  // Skip Cliopatria parenthesized macro-containers that overlap constituent states.
  if (name.startsWith("(") && name.endsWith(")")) return undefined;
  const areaKm2 = numberField(feature.properties, ["AreaKm2", "Area"]);
  if (areaKm2 === undefined) throw new Error(`Cliopatria polity ${name} has no Area`);
  const geom = GeometrySchema.safeParse(feature.geometry);
  if (!geom.success) throw new Error(`Cliopatria polity ${name} invalid geometry`);
  const { from, to } = yearsFrom(feature.properties);
  const wikidata = resolvePolityQid(name, stringField(feature.properties, ["Wikidata"]));
  return { name, from, to, areaKm2, ...(wikidata !== undefined ? { wikidata } : {}) };
}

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
    const row = parsePolityFeature(raw);
    if (row) rows.push(row);
  }
  return rows;
}

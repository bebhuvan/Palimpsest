import { z } from "zod";
import { EntityRecordSchema } from "./atlas.ts";
import { CoordsSchema } from "./geo.ts";
import { WorldRegionSchema } from "./lenses.ts";
import { HttpUrlSchema, QidSchema } from "./provenance.ts";
import { YearSchema } from "./time.ts";

/**
 * People of the Age (BUILD_PLAN §14): short profiles of the people who mattered in each era.
 * The year panel reads one era list at a time; a person's page reads one small shard.
 */

export const PEOPLE_ERA_BANDS = [
  { id: "before-500bce", from: -3400, to: -500 },
  { id: "500bce-1", from: -500, to: 1 },
  { id: "1-500", from: 1, to: 500 },
  { id: "500-1000", from: 500, to: 1000 },
  { id: "1000-1300", from: 1000, to: 1300 },
  { id: "1300-1500", from: 1300, to: 1500 },
  { id: "1500-1700", from: 1500, to: 1700 },
  { id: "1700-1800", from: 1700, to: 1800 },
  { id: "1800-1850", from: 1800, to: 1850 },
  { id: "1850-1900", from: 1850, to: 1900 },
  { id: "1900-1950", from: 1900, to: 1950 },
] as const;
export type PeopleEraId = (typeof PEOPLE_ERA_BANDS)[number]["id"];

/** The era list files that can hold someone alive in `year` (lives cross era lines). */
export function peopleErasAround(year: number): PeopleEraId[] {
  return PEOPLE_ERA_BANDS.filter((b) => year >= b.from - 80 && year < b.to + 20).map((b) => b.id);
}

export const PersonSummarySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  qid: QidSchema,
  name: z.string().min(1),
  role: z.string().min(1),
  dateLabel: z.string().min(1),
  /** Years of life used to decide who was alive in a given year; estimated ±25 when unknown. */
  born: YearSchema,
  died: YearSchema,
  focalYear: YearSchema,
  region: WorldRegionSchema,
  coords: CoordsSchema,
  blurb: z.string().min(1),
  thumbUrl: HttpUrlSchema.optional(),
  /** How widely documented (Wikimedia sitelinks): the order people are listed in. */
  weight: z.number().int().nonnegative(),
});
export type PersonSummary = z.infer<typeof PersonSummarySchema>;

export const PeopleEraFileSchema = z.object({
  schemaVersion: z.literal(1),
  era: z.string().min(1),
  people: z.array(PersonSummarySchema),
});
export type PeopleEraFile = z.infer<typeof PeopleEraFileSchema>;

export const PeopleShardSchema = z.record(z.string(), EntityRecordSchema);
export type PeopleShard = z.infer<typeof PeopleShardSchema>;

/** 256 shards keep each person file small (~20 profiles) and the deploy under its file cap. */
export function personShard(slug: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `people-${((hash >>> 0) % 256).toString(16).padStart(2, "0")}`;
}

/**
 * The dossier link a People of the Age profile carries is the nearest story in time from the
 * same region, not one the person appears in; pages show it as "Read next", never "Appears in".
 */
export const NEAREST_STORY_ROLE = "Nearest story in time from the same part of the world";

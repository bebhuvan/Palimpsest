// One definition per artifact shape lives in this package (I4): the Zod schema is the
// definition (`./schemas.ts`); the published type is derived from it, so shape and
// validator cannot drift. This module re-exports the published TYPES and the closed-set
// constants — with zero runtime Zod — so the static browser app can import them without
// pulling a validator into the shell bundle (I9, I6: validation is build-time).
//
// Five families, ever: release, tiles, entities, place briefing, year dossier.
// The lens-map snapshot (P0a ④) is folded into the year-dossier family by owner
// decision at ⑤ — it is how a year renders in a lens, not a sixth family.
//
// Prose floors, word counts, and hedge rules are GATE logic (pipeline/test, and the
// real gates in P0b) — the schemas hold the structural contract: shapes, closed sets,
// slug patterns, coordinate frames. Fail-closed at parse time.
//
// Generated docs: CONTRACTS.md (via scripts/gen-contracts.ts, z.toJSONSchema).

// ---- Closed sets (the single source for both the const and the union type) ----

export const LENSES = [
  "power-conflict",
  "belief-meaning",
  "knowledge-ideas",
  "society-culture",
  "exchange-movement",
  "crisis-catastrophe",
] as const;
export type LensId = (typeof LENSES)[number];

export const DELTA_KINDS = [
  "polity-risen",
  "polity-fallen",
  "war-begun",
  "war-ended",
  "succession",
  "work-completed",
  "disaster",
] as const;
export type DeltaKind = (typeof DELTA_KINDS)[number];

export const PRESENCE_KINDS = ["born", "died", "lived", "worked", "fought", "ruled"] as const;
export type PresenceKind = (typeof PRESENCE_KINDS)[number];

/** Crisis-lens glyph classes; the symbol set a Crisis map may draw (I12). */
export const MAP_EVENT_KINDS = [
  "epidemic",
  "famine",
  "earthquake",
  "eruption",
  "flood",
  "panic",
] as const;
export type MapEventKind = (typeof MAP_EVENT_KINDS)[number];

/** Wash intensity = duration: how long the land beneath had been struck as of the year. */
export const WASH_DEPTHS = [1, 2, 3] as const;
export type WashDepth = (typeof WASH_DEPTHS)[number];

/** Search sections of the release family's derived index (P1 ⑮). Fixed order. */
export const SEARCH_SECTIONS = ["record", "year", "place"] as const;
export type SearchSection = (typeof SEARCH_SECTIONS)[number];

/** Ground-evidence row kinds (P4 ㉘): who walked the ground (person) and what
 * the joins pin to it (conflict/work/structure). Closed: an unmapped kind
 * refuses rather than misfiles. */
export const GROUND_ROW_KINDS = ["person", "conflict", "work", "structure"] as const;
export type GroundRowKind = (typeof GROUND_ROW_KINDS)[number];

/** A place dossier's chapters (SP4 pilot): the place-briefing family's depth
 * surface, one narrative chapter per lens — V1's prose chapter taxonomy,
 * carried into V2 as the closed set. Each id maps to its fixed reader
 * question below; chapters absent from the artifact are honestly empty. */
export const DOSSIER_CHAPTERS = [
  "people",
  "power-conflict",
  "belief",
  "knowledge",
  "exchange",
  "society",
  "crisis",
] as const;
export type DossierChapterId = (typeof DOSSIER_CHAPTERS)[number];

/** The chapter questions (deterministic structure, never model output). */
export const DOSSIER_CHAPTER_QUESTIONS: Record<DossierChapterId, string> = {
  people: "Who was here?",
  "power-conflict": "Who ruled, and what was fought over?",
  belief: "What did people believe?",
  knowledge: "What was known and taught?",
  exchange: "What moved through here?",
  society: "How did people live, and what was made?",
  crisis: "What disasters struck?",
};

/** Entity-record kinds (entities family, P1 ⑭). Coarse by design: a wrong fine
 * kind is a false claim; "event" is the honest remainder. */
export const ENTITY_KINDS = [
  "person",
  "place",
  "polity",
  "conflict",
  "work",
  "structure",
  "epidemic",
  "event",
] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

// ---- Published artifact types (derived; see ./schemas.ts for the definitions) ----

import type { z } from "zod";
import type {
  ConstellationLinkSchema,
  ConstellationPersonSchema,
  CrossPlaceSectionSchema,
  DatedDoorRefSchema,
  DeltaEntrySchema,
  DoorRefSchema,
  DossierCellSchema,
  DossierChapterSchema,
  DossierProseSchema,
  EntityPointSchema,
  EntityRecordSchema,
  ExtentWashSchema,
  GroundIndexSchema,
  GroundRowSchema,
  GroundSeatSchema,
  LensMapSnapshotSchema,
  MapEventSchema,
  PlaceDossierSchema,
  PlaceMomentSidebarSchema,
  PointLayersSchema,
  ReleaseManifestSchema,
  ReleasePointerSchema,
  SearchEntrySchema,
  SearchIndexSchema,
  TileArtifactSchema,
  TileDetailSchema,
  TileEraSchema,
  TilesManifestSchema,
  WalkIndexSchema,
  WalkSchema,
  WalkStepSchema,
  YearDossierSchema,
} from "./schemas";

/** A named thing with its internal door target (record id; resolves to /record/<door>). */
export type DoorRef = z.infer<typeof DoorRefSchema>;

export type DatedDoorRef = z.infer<typeof DatedDoorRefSchema>;

/** The year dossier artifact: the /year/<year> page, assembled at build time. */
export type YearDossier = z.infer<typeof YearDossierSchema>;

/** The /record/<id> artifact: one named thing's honest record (entities family). */
export type EntityRecord = z.infer<typeof EntityRecordSchema>;

/** One change since the previous band (§5.1 Q2). The strip itself is pure assembly. */
export type DeltaEntry = z.infer<typeof DeltaEntrySchema>;

export type ConstellationPerson = z.infer<typeof ConstellationPersonSchema>;

export type ConstellationLink = z.infer<typeof ConstellationLinkSchema>;

/** One other seat's dated evidence in the §5.4 cross-place sections (P4 ㉖). */
export type CrossPlaceSection = z.infer<typeof CrossPlaceSectionSchema>;

/** One prose field of a dossier cell with its offset-verified doors (I7). */
export type DossierProse = z.infer<typeof DossierProseSchema>;

/** One chapter's narrative cell (SP4): overview, short answer, paragraphs. */
export type DossierCell = z.infer<typeof DossierCellSchema>;

/** One lens chapter of a place's narrative dossier. */
export type DossierChapter = z.infer<typeof DossierChapterSchema>;

/** A place's narrative dossier — the depth behind the sidebar (SP4). */
export type PlaceDossier = z.infer<typeof PlaceDossierSchema>;

/** The place-briefing family's §5.1 sidebar surface (five questions). */
export type PlaceMomentSidebar = z.infer<typeof PlaceMomentSidebarSchema>;

export type EntityPoint = z.infer<typeof EntityPointSchema>;
export type PointLayers = z.infer<typeof PointLayersSchema>;

/** One catastrophe's extent: a coarse lon/lat ring, honestly coarse. */
export type ExtentWash = z.infer<typeof ExtentWashSchema>;

/** One dated catastrophe of the snapshot year, drawn with its class's glyph. */
export type MapEvent = z.infer<typeof MapEventSchema>;

/** One lens's grammar on one static year (year-dossier family extension, P0a ④). */
export type LensMapSnapshot = z.infer<typeof LensMapSnapshotSchema>;

/** The release family's manifest (builds/<id>/release.json, P0b ⑨). */
export type ReleaseManifest = z.infer<typeof ReleaseManifestSchema>;

/** The release family's atomic pointer (latest.json, P0b ⑨). */
export type ReleasePointer = z.infer<typeof ReleasePointerSchema>;

/** One published PMTiles archive (tiles family, P1 ⑩). */
export type TileArtifact = z.infer<typeof TileArtifactSchema>;

/** One era bucket of the polity layer. */
export type TileEra = z.infer<typeof TileEraSchema>;

/** The OHM city-detail tileset (P3 ㉕b): one archive, z8+ only. */
export type TileDetail = z.infer<typeof TileDetailSchema>;

/** The tiles manifest (tiles/manifest.json, P1 ⑩): base + era tilesets + source pins. */
export type TilesManifest = z.infer<typeof TilesManifestSchema>;

/** One searchable door in the release family's derived search index (P1 ⑮). */
export type SearchEntry = z.infer<typeof SearchEntrySchema>;

/** The search overlay's index (search/index.json, a release-family artifact). */
export type SearchIndex = z.infer<typeof SearchIndexSchema>;

/** One step of a curated walk (P4 ㉗): door + one-line hand-off. */
export type WalkStep = z.infer<typeof WalkStepSchema>;

/** One human-pinned sequence of published doors. */
export type Walk = z.infer<typeof WalkSchema>;

/** The serendipity landing's walk index (walks/index.json). */
export type WalkIndex = z.infer<typeof WalkIndexSchema>;

/** One dated evidence row of the ground index (a person or an event, P4 ㉘). */
export type GroundRow = z.infer<typeof GroundRowSchema>;

/** One seated place with its joined ground evidence. */
export type GroundSeat = z.infer<typeof GroundSeatSchema>;

/** The who-walked-this-ground index (ground/index.json, P4 ㉘). */
export type GroundIndex = z.infer<typeof GroundIndexSchema>;

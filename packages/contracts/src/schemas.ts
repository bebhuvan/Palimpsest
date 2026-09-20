// The Zod schemas — the ONE definition per artifact shape (I4). Types in ./index.ts
// are derived from these. Parsing an artifact against its schema is the fail-closed
// step: drift between bytes and contract dies at parse, never renders (I6).
//
// Structural contract only: shapes, closed sets, slug patterns, coordinate frames.
// Prose floors, word counts, and hedge rules are gate logic (pipeline/test, and the
// real gates in P0b), intentionally not schema.
//
// CONTRACTS.md is generated from ARTIFACTS below (scripts/gen-contracts.ts).

import { z } from "zod";
import {
  DELTA_KINDS,
  DOSSIER_CHAPTERS,
  ENTITY_KINDS,
  GROUND_ROW_KINDS,
  LENSES,
  MAP_EVENT_KINDS,
  PRESENCE_KINDS,
  SEARCH_SECTIONS,
  WASH_DEPTHS,
} from "./index";

const year = z.number().int();
const doorSlug = z.string().regex(/^[a-z0-9-]+$/);
/** The published map frame (static/map/land-110m.svg): lon −180..180, lat −56..88. */
const mapLon = z.number().min(-180).max(180);
const mapLat = z.number().min(-56).max(88);

// ---- Shared references ----------------------------------------------------

/** A named thing with its internal door target (record id; resolves to /record/<door>). */
export const DoorRefSchema = z.object({
  name: z.string().min(1),
  door: doorSlug,
});

export const DatedDoorRefSchema = DoorRefSchema.extend({
  /** Human-readable date or date range as it should appear ("21 February", "autumn"). */
  when: z.string().optional(),
  where: z.string().optional(),
  note: z.string().optional(),
});

// ---- Year dossier family --------------------------------------------------

/** The year dossier artifact: the /year/<year> page, assembled at build time. */
export const YearDossierSchema = z.object({
  year,
  /** Assembled from the year's top named subjects — never "assembles N records". */
  lede: z.object({
    text: z.string().min(1),
    subjects: z.array(DoorRefSchema),
    /** Model-written ledes carry their pinned-evidence provenance (I6);
     * owner-frozen editorial ledes omit it. */
    revision: z.string().min(1).optional(),
    evidenceChecksum: z.string().length(64).optional(),
  }),
  /** 2–4 contrast themes; juxtaposition earns the place. Each cites its records. */
  throughlines: z
    .array(
      z.object({
        id: z.string().min(1),
        lens: z.enum(LENSES),
        title: z.string().min(1),
        text: z.string().min(1),
        cites: z.array(DoorRefSchema),
      }),
    )
    .min(2)
    .max(4),
  /** Rulers, wars in progress, plagues by extent, polities. */
  state: z.object({
    rulers: z.array(
      z.object({
        name: z.string().min(1),
        title: z.string().min(1),
        realm: z.string().min(1),
        reign: z.tuple([year, year]),
        door: doorSlug,
      }),
    ),
    wars: z.array(
      z.object({
        name: z.string().min(1),
        parties: z.string().min(1),
        status: z.string().min(1),
        door: doorSlug,
      }),
    ),
    plagues: z
      .array(z.object({ name: z.string().min(1), note: z.string().min(1), door: doorSlug }))
      .optional(),
  }),
  /** The register: verbatim lines grouped by lens, starred, every line with why-here. */
  register: z
    .array(
      z.object({
        id: z.string().min(1),
        /** The named thing as displayed ("Székesfehérvár falls") — never derived from the slug. */
        title: z.string().min(1),
        lens: z.enum(LENSES),
        text: z.string().min(1),
        whyHere: z.string().min(1),
        where: z.string().optional(),
        starred: z.boolean().optional(),
        door: doorSlug,
      }),
    )
    .min(1),
  /** Threads out: born/died doors, mapped places, record doors. */
  threads: z.object({
    born: z.array(DatedDoorRefSchema).optional(),
    died: z.array(DatedDoorRefSchema).optional(),
    places: z.array(DatedDoorRefSchema),
  }),
});

// ---- Place briefing family (sidebar surface) ------------------------------

/** One change since the previous band (§5.1 Q2). The strip itself is pure assembly. */
export const DeltaEntrySchema = z.object({
  year,
  kind: z.enum(DELTA_KINDS),
  text: z.string().min(1),
  door: doorSlug.optional(),
});

export const ConstellationPersonSchema = z.object({
  name: z.string().min(1),
  door: doorSlug,
  /** Human domain title; the sidebar's closed set is the fixture's own `domains` list. */
  domain: z.string().min(1),
  presence: z.array(z.enum(PRESENCE_KINDS)).min(1),
  /** One dated line: what this person is doing at the selected moment (I1). */
  blurb: z.string().min(1),
  /** Medallion text for the dream constellation; portraits arrive with real assets. */
  initials: z.string().min(1).max(4),
});

export const ConstellationLinkSchema = z.object({
  between: z.tuple([doorSlug, doorSlug]),
  /** Why the line exists — a naked edge is a bare label (I1). */
  note: z.string().min(1),
});

/** One other seated place's dated evidence, near this briefing in space and
 * time (P4 ㉖, §5.4). The place door is honest-absent when that seat carries
 * no record; `door` names the evidence row's own record when resolved. */
export const CrossPlaceItemSchema = z.object({
  place: z.object({ name: z.string().min(1), door: doorSlug.optional() }),
  /** Great-circle distance from the briefing's place, in km. */
  km: z.number().int().min(0),
  /** The evidence's anchor year — never 0 (no year zero, as recorded). */
  year,
  /** For an underway event: the pinned span end, so the window gate honors
   * the span rather than the point-anchor window. */
  end: z.number().int().optional(),
  /** The I1 dated join line as it should read. */
  text: z.string().min(1),
  door: doorSlug.optional(),
});

/** The §5.4 cross-place sections: pure assembly, one per briefing. */
export const CrossPlaceSectionSchema = z.object({
  note: z.string().min(1),
  items: z.array(CrossPlaceItemSchema),
});

// ---- Place dossier: the place-briefing family's depth surface (SP4 pilot) --

/** One prose field with its offset-verified internal doors (I7): the model
 * never writes URLs, and the link text is asserted at exactly these offsets,
 * so a drifted link dies at parse (superRefine below). */
export const DossierProseSchema = z.object({
  text: z.string().min(1),
  links: z.array(
    z.object({
      /** The exact substring covered, in the field's own text. */
      text: z.string().min(2),
      offset: z.number().int().nonnegative(),
      /** The published record door the span opens (I3). */
      door: doorSlug,
    }),
  ),
});

/** One chapter's model-written narrative cell (V1's published chapter shape:
 * an overview, a short answer, two or three paragraphs). Word bounds are gate
 * logic, not schema; the offsets are structural and verified here. */
export const DossierCellSchema = z
  .object({
    overview: DossierProseSchema,
    shortAnswer: DossierProseSchema,
    paragraphs: z.array(DossierProseSchema).min(2).max(3),
  })
  .superRefine((cell, ctx) => {
    const fields = [cell.overview, cell.shortAnswer, ...cell.paragraphs];
    for (const field of fields) {
      let previousEnd = 0;
      for (const link of field.links) {
        if (field.text.slice(link.offset, link.offset + link.text.length) !== link.text) {
          ctx.addIssue({
            code: "custom",
            message: `dossier link "${link.text}" does not sit at offset ${link.offset} — retire this cell`,
          });
        }
        if (link.offset < previousEnd) {
          ctx.addIssue({
            code: "custom",
            message: `dossier link "${link.text}" overlaps the previous span`,
          });
        }
        previousEnd = link.offset + link.text.length;
      }
    }
  });

/** One lens chapter: the closed chapter id, its model-written cell. The
 * chapter's reader question is deterministic (DOSSIER_CHAPTER_QUESTIONS) —
 * never carried in the artifact, so it cannot drift. */
export const DossierChapterSchema = z.object({
  id: z.enum(DOSSIER_CHAPTERS),
  /** Model-written cells carry their pinned-evidence provenance (I6). */
  revision: z.string().min(1),
  evidenceChecksum: z.string().length(64),
  cell: DossierCellSchema,
});

/** A place's narrative dossier — the depth behind the sidebar (§5 vision:
 * "the sidebar is the gateway, the dossier is the depth"). Adopted only from a
 * run whose full-sample fusion audit stayed under the I8 tripwire; the
 * provenance block makes the committed bytes self-describing. */
export const PlaceDossierSchema = z
  .object({
    generatedAt: z.string().min(1),
    promptVersion: z.string().min(1),
    model: z.string().min(1),
    /** The adopted run's full-sample fused rate (I8, as audited). */
    fusedPer100: z.number().min(0),
    chapters: z.array(DossierChapterSchema).min(1),
  })
  .superRefine((dossier, ctx) => {
    const seen = new Set<string>();
    for (const chapter of dossier.chapters) {
      if (seen.has(chapter.id)) {
        ctx.addIssue({
          code: "custom",
          message: `dossier chapter ${chapter.id} appears twice — one cell per chapter`,
        });
      }
      seen.add(chapter.id);
    }
  });

/** The place-briefing family's §5.1 sidebar surface (five questions). Delta is a mock
 * at P0a — real strips compile from dated records in P2. */
export const PlaceMomentSidebarSchema = z.object({
  /** The place the sidebar belongs to. */
  place: DoorRefSchema,
  /** The selected moment within the year — "29 May 1453, the morning of the fall". */
  moment: z.object({ year, label: z.string().min(1) }),
  lede: z.object({
    text: z.string().min(1),
    subjects: z.array(DoorRefSchema),
    /** Model-written ledes carry their pinned-evidence provenance (I6);
     * owner-frozen editorial ledes omit it. */
    revision: z.string().min(1).optional(),
    evidenceChecksum: z.string().length(64).optional(),
  }),
  /** Q1 — polity arcs with open or ended spans (null = still standing). */
  polityArc: z.array(
    z.object({
      name: z.string().min(1),
      door: doorSlug,
      span: z.tuple([year, z.number().int().nullable()]),
      note: z.string().min(1),
    }),
  ),
  /** Q1 — rulers whose reign bars cross the moment. */
  rulers: z.array(
    z.object({
      name: z.string().min(1),
      title: z.string().min(1),
      realm: z.string().min(1),
      reign: z.tuple([year, year]),
      door: doorSlug,
      note: z.string().min(1),
    }),
  ),
  /** Q1 — wars in progress at the moment. */
  wars: z.array(
    z.object({
      name: z.string().min(1),
      parties: z.string().min(1),
      status: z.string().min(1),
      begun: year,
      door: doorSlug,
    }),
  ),
  /** Q2 — what changed since the previous band (mock at P0a). */
  delta: z.object({
    since: year,
    note: z.string().min(1),
    entries: z.array(DeltaEntrySchema),
  }),
  /** Q3 — presence-based people, grouped by domain, edges only with reasons. */
  constellation: z.object({
    domains: z.array(z.string().min(1)),
    people: z.array(ConstellationPersonSchema),
    links: z.array(ConstellationLinkSchema),
  }),
  /** §5.4 — other seats' dated evidence near this place and moment (P4 ㉖). */
  nearby: CrossPlaceSectionSchema,
  /** §5.4 — seats far away whose dated evidence crosses this moment (P4 ㉖). */
  elsewhere: CrossPlaceSectionSchema,
  /** The place's narrative dossier (SP4): the depth behind the sidebar. Model
   * prose, adopted only from an audit-passing run (I8); absent where no run
   * has cleared the gates yet. */
  dossier: PlaceDossierSchema.optional(),
});

// ---- Entity point layers (P3 ㉓, release-family derived artifact) ------------

/** One evidenced place on one lens's map layer. Doors are deliberately absent:
 * a point is provenance-weighted evidence, not a promised page (I3 applies to
 * doors, and most seated places have no record yet). */
export const EntityPointSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  lon: mapLon,
  lat: mapLat,
  /** Lens classes this place's evidence matches (subset of LENSES). */
  lenses: z.array(z.enum(LENSES)).min(1),
  people: z.number().int().nonnegative(),
  conflicts: z.number().int().nonnegative(),
  works: z.number().int().nonnegative(),
});

export const PointLayersSchema = z.object({
  format: z.literal("palimpsest-point-layers-v1"),
  layers: z.array(
    z.object({
      lens: z.enum(LENSES),
      points: z.array(EntityPointSchema),
    }),
  ),
});

// ---- Entity-record family (P1 ⑭) ------------------------------------------

/**
 * The /record/<id> artifact: one named thing's honest record. Structure is
 * deterministic; every prose cell is an assembled dated join from the pages
 * that name the record — never model output. I3 (doors resolve inward) is the
 * publish-graph verify rule over these ids; I1 (no bare labels) is the
 * summary/joins floor.
 */
export const EntityRecordSchema = z.object({
  /** The door slug; the record page lives at /record/<id>. */
  id: doorSlug,
  /** The display name as the naming pages show it — never derived from the slug. */
  name: z.string().min(1),
  kind: z.enum(ENTITY_KINDS),
  /** Human date line as known ("1453", "r. 1520–1566", "first struck 1347–48").
   * Absent = honestly unknown, never guessed. */
  when: z.string().optional(),
  /** Wikidata identity when resolved. Absent = unresolved (honest gap), and no
   * outbound row may exist without it. */
  identity: z
    .object({
      qid: z.string().regex(/^Q\d+$/),
      /** Pleiades ancient-place id asserted by the item via P1584. */
      pleiadesId: z.string().regex(/^\d+$/).optional(),
      resolvedVia: z.enum(["p1584", "label", "owner", "briefing"]),
    })
    .optional(),
  /** The record's standing line (I1): an assembled blurb or the first dated join. */
  summary: z.string().min(1),
  /** The published pages that name this record, each with its dated join (I1). */
  joins: z
    .array(
      z.object({
        /** The page that carries the door ("year/1543", "place/x/1453", "lens/y/1349").
         * Years carry no leading zeros — same canonical form as the search index. */
        page: z.string().regex(/^(year|place|lens)\/[a-z0-9-]+(\/-?(0|[1-9]\d{0,5}))?$/),
        note: z.string().min(1),
      }),
    )
    .min(1),
  /** Outbound Wikipedia — a demoted final row (I3); only with resolved identity. */
  outbound: z.object({ label: z.literal("Wikipedia"), url: z.string().url() }).optional(),
});

// ---- Lens-map snapshot (year-dossier family extension, P0a ④) -------------

/** One catastrophe's extent: a coarse lon/lat ring, honestly coarse. */
export const ExtentWashSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Human phase label — "first struck 1347–48", not a false-precision date. */
  phase: z.string().min(1),
  depth: z.literal(WASH_DEPTHS),
  /** What this extent claims and how coarse it is (I1; no mapped death numbers). */
  text: z.string().min(1),
  ring: z.array(z.tuple([mapLon, mapLat])).min(8),
});

/** One dated catastrophe of the snapshot year, drawn with its class's glyph. */
export const MapEventSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(MAP_EVENT_KINDS),
  name: z.string().min(1),
  when: z.string().min(1),
  /** Blurb with real content (I1). */
  text: z.string().min(1),
  lon: mapLon,
  lat: mapLat,
  door: doorSlug.optional(),
  /** Label placement hint to avoid collisions on the static map. */
  labelSide: z.enum(["left", "right"]),
});

export const LensMapSnapshotSchema = z.object({
  lens: z.enum(LENSES),
  year,
  /** Opens the page; assembled from the year's catastrophes, never "assembles N records". */
  lede: z.object({
    text: z.string().min(1),
    subjects: z.array(DoorRefSchema),
    /** Model-written ledes carry their pinned-evidence provenance (I6);
     * owner-frozen editorial ledes omit it. */
    revision: z.string().min(1).optional(),
    evidenceChecksum: z.string().length(64).optional(),
  }),
  /** The density rule, stated to the reader in words. */
  legend: z.object({ washes: z.string().min(1), glyphs: z.string().min(1) }),
  washes: z.array(ExtentWashSchema),
  events: z.array(MapEventSchema),
  /** Catastrophes we cannot honestly map — shown as missing, never dressed up. */
  gaps: z.array(z.string().min(1)),
  /** Dream-page provenance: hand-assembled, and what arrives later. */
  provenance: z.string().min(1),
});

// ---- Release family --------------------------------------------------------

const sha256hex = z.string().regex(/^[a-f0-9]{64}$/);
const buildId = z.string().regex(/^b-\d{8}T\d{6}Z-[a-f0-9]{8}$/);

/** One published object: keyed relative to its build (builds/<id>/<key>). */
export const ReleaseArtifactSchema = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9/-]*(\/[a-z0-9][a-z0-9.-]*)*\.json$/),
  kind: z.enum([
    "year-dossier",
    "entity-record",
    "search-index",
    "place-briefing",
    "point-layers",
    "walk-index",
    "ground-index",
  ]),
  sha256: sha256hex,
  bytes: z.number().int().positive(),
});

/** The pinned source revision an artifact derives from (I6 provenance). */
export const SourcePinSchema = z.object({
  sourceId: z.string().min(1),
  recordId: z.string().min(1),
  title: z.string().min(1),
  url: z.string().min(1),
  version: z.string().min(1),
  checksumSha256: sha256hex,
});

/** The release manifest: the build's artifacts, provenance, and scoreboard (§8). */
export const ReleaseManifestSchema = z.object({
  buildId,
  createdAt: z.string().min(1),
  artifacts: z.array(ReleaseArtifactSchema).min(1),
  sourceRevisions: z.array(SourcePinSchema),
  scoreboard: z.object({
    yearPages: z.number().int().min(0),
    proseWords: z.number().int().min(0),
    /** Audited fusion rate of SHIPPED model prose: the WORST per-lane rate
     * when several prose lanes ship (place ledes, adopted record blurbs);
     * null when none shipped. As reported by the lane audits, not re-derived. */
    fusionRatePer100: z.number().nullable(),
  }),
});

/** The atomic pointer, written last: names the build and its manifest checksum. */
export const ReleasePointerSchema = z.object({
  buildId,
  releaseSha256: sha256hex,
});

// ---- Search index (release family's derived artifact, P1 ⑮) ----------------

/** A year in a door path: no leading zeros, so the string form is canonical
 * and verify's string comparison against the shipped artifact years is exact. */
const pathYear = "-?(0|[1-9]\\d{0,5})";

/** One searchable door. Derived at build time from the release's own inputs,
 * so it can never name an unpublished page (I3); the standing line keeps every
 * result from being a bare label (I1). Section and href must agree — a
 * mislabeled entry cannot dress a record up as a place (refined below). */
export const SearchEntrySchema = z
  .object({
    href: z
      .string()
      .regex(
        new RegExp(
          `^\\/(record\\/[a-z0-9-]+|year\\/${pathYear}|place\\/[a-z0-9-]+\\/${pathYear})$`,
        ),
      ),
    section: z.enum(SEARCH_SECTIONS),
    title: z.string().min(1),
    /** The standing line shown under the title. */
    detail: z.string().min(1),
  })
  .superRefine((entry, ctx) => {
    if (!entry.href.startsWith(`/${entry.section}/`)) {
      ctx.addIssue({
        code: "custom",
        message: `href ${entry.href} does not belong to section ${entry.section}`,
      });
    }
  });

/** The search overlay's index (search/index.json): one entry per published
 * door — records, years, the statically served places. Shipped inside the
 * build, checksum-pinned like every artifact; not a sixth family (I4). */
export const SearchIndexSchema = z.object({
  entries: z.array(SearchEntrySchema).min(1),
});

// ---- Walks (release family's derived artifact, P4 ㉗) -----------------------

/** One step of a curated walk: the door and the one-line hand-off into it.
 * `name` is derived at compile time from the published artifact the door
 * resolves to (never from the slug), so a page rename cannot leave a stale
 * label here; `line` is the editorial transition (I1: no bare labels). */
export const WalkStepSchema = z.object({
  href: z
    .string()
    .regex(
      new RegExp(`^\\/(record\\/[a-z0-9-]+|year\\/${pathYear}|place\\/[a-z0-9-]+\\/${pathYear})$`),
    ),
  name: z.string().min(1),
  line: z.string().min(1),
});

/** One human-pinned sequence of published doors (P4 ㉗ §5.4). */
export const WalkSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  standfirst: z.string().min(1),
  steps: z.array(WalkStepSchema).min(4),
});

/** The serendipity landing's walk index (walks/index.json): the curated walks,
 * every step resolving to a door this release publishes (I3). Built inside the
 * release from the committed fixture, so an unpublished door is unrepresentable;
 * shipped checksum-pinned like every artifact — not a sixth family (I4). */
export const WalkIndexSchema = z.object({
  format: z.literal("palimpsest-walks-v1"),
  walks: z.array(WalkSchema).min(1),
});

// ---- Ground index (release family's derived artifact, P4 ㉘) ----------------

/** One dated evidence row pinned to a seated place — a person the joins tie to
 * it, or an event pinned to it. The line is the I1 dated join as it reads;
 * `year` anchors the row in time (absent = the joins carry no date); `door` is
 * the row's own record when one is published (I3), absent = doorless evidence. */
export const GroundRowSchema = z.object({
  kind: z.enum(GROUND_ROW_KINDS),
  name: z.string().min(1),
  line: z.string().min(1),
  year: year.optional(),
  door: doorSlug.optional(),
});

/** One seated place as the ground index carries it: where it is, when the
 * archive seats it, and its joined evidence, time-ordered. `href` is the best
 * published page for the seat (its briefing when one ships, else its record);
 * `door` is the seat's own record id (always published). */
export const GroundSeatSchema = z.object({
  slug: doorSlug,
  name: z.string().min(1),
  lon: mapLon,
  lat: mapLat,
  moment: year,
  era: z.string().min(1),
  door: doorSlug,
  href: z.string().regex(new RegExp(`^\\/(record\\/[a-z0-9-]+|place\\/[a-z0-9-]+\\/${pathYear})$`)),
  evidence: z.array(GroundRowSchema),
});

/** The who-walked-this-ground index (ground/index.json): the seated places with
 * their joined evidence, ranked client-side by distance from the visitor's
 * location. Built inside the release from the committed briefing joins, so a
 * named row can never open an unpublished page (I3); shipped checksum-pinned
 * like every artifact — not a sixth family (I4). */
export const GroundIndexSchema = z.object({
  format: z.literal("palimpsest-ground-v1"),
  seats: z.array(GroundSeatSchema).min(1),
});

// ---- Tiles family (P1 ⑩): per-era PMTiles + the manifest that points at them ----

/** One published PMTiles archive; content-addressed file name, immutable. */
export const TileArtifactSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  file: z.string().regex(/^tiles\/[a-z0-9-]+-[a-f0-9]{8}\.pmtiles$/),
  sha256: sha256hex,
  bytes: z.number().int().positive(),
});

/** One era bucket of the polity layer: features whose validity interval overlaps. */
export const TileEraSchema = TileArtifactSchema.extend({
  startYear: z.number().int(),
  endYear: z.number().int(),
  featureCount: z.number().int().min(0),
});

/** Parser exclusions the detail build reports from the OHM extracts. */
export const OhmSkipsSchema = z.object({
  unparsableDate: z.number().int().min(0),
  noGeometry: z.number().int().min(0),
  unclosedRings: z.number().int().min(0),
  innerRings: z.number().int().min(0),
  containers: z.number().int().min(0),
  unnamedOtherNodes: z.number().int().min(0),
  memberNoGeometry: z.number().int().min(0),
});

/**
 * The OHM city-detail tileset (P3 ㉕b): bounded extracts around the shipped
 * briefings' moments, rendered at z8+ only. Feature spans are real; each
 * feature also carries the place's moment window, so the map can refuse to
 * show detail outside the years the extract actually evidences. The minZoom ≤
 * maxZoom rule is build-gate logic (not expressible in the generated JSON
 * Schema); `skipped` reports the parser's honest exclusions.
 */
export const TileDetailSchema = TileArtifactSchema.extend({
  minZoom: z.number().int().min(0).max(22),
  maxZoom: z.number().int().min(0).max(22),
  featureCount: z.number().int().min(0),
  /** Parsed-but-excluded administrative boundaries (full-region geometry). */
  boundariesDropped: z.number().int().min(0),
  skipped: OhmSkipsSchema,
}).refine((detail) => detail.minZoom <= detail.maxZoom, {
  message: "detail minZoom must not exceed maxZoom",
});

/**
 * The tiles manifest (tiles/manifest.json, served no-cache): the base layer, the
 * per-era polity tilesets, the optional OHM detail tileset (P3 ㉕b), and the
 * pinned sources they derive from (I6). The .pmtiles files are content-addressed
 * and immutable; this manifest is their pointer, verified at build time (client
 * trusts immutable keys — the bytes are far over any client-side hashing budget).
 */
export const TilesManifestSchema = z.object({
  generatedAt: z.string().min(1),
  eras: z.array(TileEraSchema).min(1),
  base: TileArtifactSchema,
  detail: TileDetailSchema.optional(),
  sources: z.array(SourcePinSchema).min(1),
});

// ---- Published-contract registry (consumed by scripts/gen-contracts.ts) ----

export const ARTIFACTS: Record<string, { schema: z.ZodType; description: string }> = {
  ReleaseManifest: {
    schema: ReleaseManifestSchema,
    description:
      "The release family (release manifest, builds/<id>/release.json): every published object " +
      "pinned by sha256, the source revisions it derives from (I6), and the scoreboard (§8) — " +
      "prose words shipped, fusion rate of shipped model prose (null when none shipped). " +
      "Written atomically: artifacts first, latest.json pointer last.",
  },
  ReleasePointer: {
    schema: ReleasePointerSchema,
    description:
      "The release family's atomic pointer (latest.json): names the current build and carries " +
      "the release manifest's checksum, so readers verify the manifest before trusting it. " +
      "Served with no-cache; everything under builds/<id>/ is immutable.",
  },
  YearDossier: {
    schema: YearDossierSchema,
    description:
      "The /year/<year> page (year-dossier family). Type-driven layout: lede, 2–4 throughlines, " +
      "state of the world, register grouped by lens, threads out. Renderer rule: a ruler realm " +
      "is suppressed when the title already contains it. Prose floors and the " +
      "'never assembles N records' rule are gate logic, not schema.",
  },
  PlaceMomentSidebar: {
    schema: PlaceMomentSidebarSchema,
    description:
      "The place-briefing family's §5.1 sidebar surface: lede, polity arcs + reign bars, wars in " +
      "progress, delta strip, presence-based people constellation, plus the §5.4 cross-place " +
      "sections (P4 ㉖): other seats' dated evidence nearby in time and space, and elsewhere " +
      "(far away) at this moment — pure assembly from the committed briefing joins. The optional " +
      "dossier (SP4) carries the place's narrative chapters: model-written cells adopted only " +
      "from an audit-passing run, each prose field's internal doors attached at verified " +
      "character offsets (I7) — the depth behind the sidebar.",
  },
  EntityRecord: {
    schema: EntityRecordSchema,
    description:
      "The /record/<id> page (entities family): one named thing's honest record — kind, human " +
      "date line when known, Wikidata identity when resolved (P1584 Pleiades id where asserted), " +
      "an I1 standing line, the dated joins from the pages that name it, and a demoted outbound " +
      "Wikipedia row (I3). Unresolved identity ships as absence, never a guess.",
  },
  LensMapSnapshot: {
    schema: LensMapSnapshotSchema,
    description:
      "One lens's grammar on one static year (year-dossier family extension, folded by owner " +
      "decision at ⑤): extent washes whose depth encodes duration, glyph events, honest gaps. " +
      "Rings and event coordinates live in the published map frame lon −180..180 / lat −56..88.",
  },
  SearchIndex: {
    schema: SearchIndexSchema,
    description:
      "The search overlay's index (release family's derived artifact, search/index.json): one " +
      "entry per published door — records, years, statically served places — each with its " +
      "standing line (I1). Derived at build time from the release's own inputs, so it can never " +
      "name an unpublished page (I3); shipped inside the build, checksum-pinned like every " +
      "artifact — not a sixth family (I4).",
  },
  WalkIndex: {
    schema: WalkIndexSchema,
    description:
      "The serendipity landing's walk index (release family's derived artifact, walks/index.json): " +
      "the first curated walks (P4 ㉗), each a human-pinned sequence of published doors with a " +
      "one-line hand-off at every step. Step display names are derived at build time from the " +
      "published artifacts the doors resolve to, so labels cannot drift from the pages they open; " +
      "the index is compiled inside the release from its own inputs (I3), shipped checksum-pinned " +
      "like every artifact — not a sixth family (I4).",
  },
  GroundIndex: {
    schema: GroundIndexSchema,
    description:
      "The who-walked-this-ground index (release family's derived artifact, ground/index.json, " +
      "P4 ㉘): every seated place of the committed briefing joins with the people tied to it and " +
      "the events pinned to it, each row carrying its dated line (I1) and its record door when " +
      "one is published (I3). The browser ranks seats by distance from the visitor's location " +
      "and renders the ground under them; compiled inside the release from its own inputs, " +
      "shipped checksum-pinned like every artifact — not a sixth family (I4).",
  },
  TilesManifest: {
    schema: TilesManifestSchema,
    description:
      "The tiles family (tiles/manifest.json): the base land layer, one PMTiles archive per " +
      "era of the polity layer, and the optional OHM city-detail archive (P3 ㉕b, z8+, with " +
      "minZoom ≤ maxZoom enforced by the build gate and the parser's exclusions reported), " +
      "each content-addressed (tiles/<id>-<sha8>.pmtiles, immutable) and pinned by sha256. " +
      "Sources are the pinned Cliopatria + Natural Earth + OpenHistoricalMap revisions the " +
      "tiles derive from (I6). Verified at build/publish time; clients follow the manifest.",
  },
};

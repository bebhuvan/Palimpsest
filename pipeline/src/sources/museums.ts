import {
  type Coords,
  CoordsSchema,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  type MediaAsset,
  type MuseumArtifact,
  type MuseumArtifactKind,
  MuseumArtifactSchema,
  type MuseumProvider,
  type Qid,
  QidSchema,
  type SourceCitation,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@atlas/schema";
import { z } from "zod";
import type { Vault } from "../vault/index.ts";

const DECODER = new TextDecoder();

export type ParsedMuseumObject =
  | {
      ok: true;
      media: Omit<MediaAsset, "alt">;
      title: string;
      dateLabel: string;
      beginYear?: Year;
      endYear?: Year;
      medium?: string;
      culture?: string;
      museumUrl: string;
      repository: string;
    }
  | { ok: false; reason: string };

export type ParsedNomismaRecord =
  | {
      ok: true;
      label: string;
      definition?: string;
      coords: Coords;
      closingYear?: Year;
      qid?: Qid;
      museumUrl: string;
    }
  | { ok: false; reason: string };

export interface MuseumArtifactSpec {
  id: string;
  provider: MuseumProvider;
  objectId: string;
  vaultKey: string;
  kind: MuseumArtifactKind;
  title: string;
  creatorOrCulture: string;
  dateLabel: string;
  yearSpan: readonly [Year, Year];
  focalYear: Year;
  placeName: string;
  coords: Coords;
  region: WorldRegion;
  medium: string;
  repository: string;
  museumUrl: string;
  description: string;
  dossierSlug?: string;
  entitySlug?: string;
  qid?: Qid;
}

const MUSEUM_CITATIONS: Record<MuseumProvider, SourceCitation> = {
  met: {
    id: "metCc0",
    source: "museum-cc0",
    title: "The Metropolitan Museum of Art — Open Access CC0 Collection API",
    url: "https://www.metmuseum.org/about-the-met/policies-and-documents/open-access",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
  cma: {
    id: "cmaCc0",
    source: "museum-cc0",
    title: "The Cleveland Museum of Art — Open Access CC0 Collection API",
    url: "https://www.clevelandart.org/open-access-overview",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
  aic: {
    id: "aicCc0",
    source: "museum-cc0",
    title: "Art Institute of Chicago — CC0 Public Domain Collection & IIIF",
    url: "https://www.artic.edu/open-access/public-domain-images",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
  nomisma: {
    id: "nomismaCc0",
    source: "museum-cc0",
    title: "Nomisma.org — Linked Open Numismatic Mint & Hoard Gazetteer",
    url: "https://nomisma.org/",
    license: "CC-BY-3.0",
    pdBasis: "cc-by",
  },
  smithsonian: {
    id: "smithsonianCc0",
    source: "museum-cc0",
    title: "Smithsonian Institution — Open Access CC0 Collection",
    url: "https://www.si.edu/openaccess",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmpty(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function httpsUrl(value: string | null | undefined): string | undefined {
  const clean = nonEmpty(value);
  if (!clean?.startsWith("https://")) return undefined;
  return z.string().url().safeParse(clean).success ? clean : undefined;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function clampYear(raw: number | null | undefined): Year | undefined {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return undefined;
  let y = Math.trunc(raw);
  if (y === 0) y = -1;
  if (y < HISTORY_START) y = HISTORY_START;
  if (y > HISTORY_END) y = HISTORY_END;
  return YearSchema.parse(y);
}

function positiveInt(raw: string | number | null | undefined): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

function formatDateFallback(beginYear: Year | undefined, endYear: Year | undefined): string {
  if (beginYear !== undefined && endYear !== undefined) {
    return beginYear === endYear ? formatYear(beginYear) : formatYearSpan(beginYear, endYear);
  }
  if (beginYear !== undefined) return formatYear(beginYear);
  if (endYear !== undefined) return formatYear(endYear);
  return "Historical";
}

function buildParsedObject(input: {
  imageUrl: string;
  credit: string;
  width?: number | undefined;
  height?: number | undefined;
  title: string;
  rawDateLabel?: string | null | undefined;
  rawBegin?: number | null | undefined;
  rawEnd?: number | null | undefined;
  medium?: string | undefined;
  culture?: string | undefined;
  museumUrl: string;
  repository: string;
}): ParsedMuseumObject {
  const beginYear = clampYear(input.rawBegin);
  const endYear = clampYear(input.rawEnd);
  const dateLabel = nonEmpty(input.rawDateLabel) ?? formatDateFallback(beginYear, endYear);
  const media: Omit<MediaAsset, "alt"> = {
    url: input.imageUrl,
    credit: input.credit,
    license: "CC0-1.0",
    sourceUrl: input.museumUrl,
    ...(input.width !== undefined ? { width: input.width } : {}),
    ...(input.height !== undefined ? { height: input.height } : {}),
  };
  return {
    ok: true,
    media,
    title: input.title,
    dateLabel,
    ...(beginYear !== undefined ? { beginYear } : {}),
    ...(endYear !== undefined ? { endYear } : {}),
    ...(input.medium !== undefined ? { medium: input.medium } : {}),
    ...(input.culture !== undefined ? { culture: input.culture } : {}),
    museumUrl: input.museumUrl,
    repository: input.repository,
  };
}

const RawMetSchema = z.looseObject({
  objectID: z.number().int().positive().optional(),
  isPublicDomain: z.boolean().optional(),
  primaryImage: z.string().optional(),
  primaryImageSmall: z.string().optional(),
  title: z.string().optional(),
  objectName: z.string().optional(),
  objectDate: z.string().optional(),
  objectBeginDate: z.number().optional(),
  objectEndDate: z.number().optional(),
  medium: z.string().optional(),
  culture: z.string().optional(),
  artistDisplayName: z.string().optional(),
  period: z.string().optional(),
  repository: z.string().optional(),
  objectURL: z.string().optional(),
});

export function parseMetObject(raw: unknown): ParsedMuseumObject {
  const parsed = RawMetSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "Invalid Met object JSON" };
  const d = parsed.data;
  if (d.isPublicDomain !== true) {
    return { ok: false, reason: "Met object is not public domain (CC0)" };
  }
  const imageUrl = httpsUrl(d.primaryImageSmall) ?? httpsUrl(d.primaryImage);
  if (!imageUrl) return { ok: false, reason: "Met object missing https primary image" };
  const title = nonEmpty(d.title) ?? nonEmpty(d.objectName);
  if (!title) return { ok: false, reason: "Met object missing title" };
  const museumUrl =
    httpsUrl(d.objectURL) ??
    (d.objectID !== undefined
      ? `https://www.metmuseum.org/art/collection/search/${d.objectID}`
      : undefined);
  if (!museumUrl) return { ok: false, reason: "Met object missing valid objectURL" };
  const medium = nonEmpty(d.medium);
  const culture = nonEmpty(d.culture) ?? nonEmpty(d.artistDisplayName) ?? nonEmpty(d.period);
  return buildParsedObject({
    imageUrl,
    credit: "The Metropolitan Museum of Art (Open Access CC0)",
    title,
    rawDateLabel: d.objectDate,
    rawBegin: d.objectBeginDate,
    rawEnd: d.objectEndDate,
    medium,
    culture,
    museumUrl,
    repository: nonEmpty(d.repository) ?? "The Metropolitan Museum of Art",
  });
}

const RawCmaSchema = z.looseObject({
  accession_number: z.string().nullable().optional(),
  share_license_status: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  creation_date: z.string().nullable().optional(),
  date_text: z.string().nullable().optional(),
  creation_date_earliest: z.number().nullable().optional(),
  creation_date_latest: z.number().nullable().optional(),
  technique: z.string().nullable().optional(),
  culture: z
    .union([z.array(z.string()), z.string()])
    .nullable()
    .optional(),
  creators: z
    .array(z.looseObject({ description: z.string().nullable().optional() }))
    .nullable()
    .optional(),
  url: z.string().nullable().optional(),
  images: z
    .looseObject({
      web: z
        .looseObject({
          url: z.string().nullable().optional(),
          width: z.union([z.number(), z.string()]).nullable().optional(),
          height: z.union([z.number(), z.string()]).nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

function extractCmaCulture(d: z.infer<typeof RawCmaSchema>): string | undefined {
  if (Array.isArray(d.culture)) {
    const joined = d.culture
      .map((entry) => nonEmpty(entry))
      .filter((entry): entry is string => entry !== undefined)
      .join("; ");
    if (joined.length > 0) return joined;
  } else {
    const single = nonEmpty(d.culture);
    if (single) return single;
  }
  for (const creator of d.creators ?? []) {
    const desc = nonEmpty(creator.description);
    if (desc) return desc;
  }
  return undefined;
}

export function parseCmaArtwork(raw: unknown): ParsedMuseumObject {
  const payload = isRecord(raw) && "data" in raw && isRecord(raw.data) ? raw.data : raw;
  const parsed = RawCmaSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, reason: "Invalid CMA artwork JSON" };
  const d = parsed.data;
  if (d.share_license_status !== "CC0") {
    return { ok: false, reason: "CMA artwork is not CC0" };
  }
  const imageUrl = httpsUrl(d.images?.web?.url);
  if (!imageUrl) return { ok: false, reason: "CMA artwork missing https web image" };
  const title = nonEmpty(d.title);
  if (!title) return { ok: false, reason: "CMA artwork missing title" };
  const acc = nonEmpty(d.accession_number);
  const museumUrl =
    httpsUrl(d.url) ??
    (acc ? `https://clevelandart.org/art/${encodeURIComponent(acc)}` : undefined);
  if (!museumUrl) return { ok: false, reason: "CMA artwork missing valid museum URL" };
  return buildParsedObject({
    imageUrl,
    credit: "The Cleveland Museum of Art (Open Access CC0)",
    width: positiveInt(d.images?.web?.width),
    height: positiveInt(d.images?.web?.height),
    title,
    rawDateLabel: d.creation_date ?? d.date_text,
    rawBegin: d.creation_date_earliest,
    rawEnd: d.creation_date_latest,
    medium: nonEmpty(d.technique),
    culture: extractCmaCulture(d),
    museumUrl,
    repository: "The Cleveland Museum of Art",
  });
}

const RawAicSchema = z.looseObject({
  id: z.union([z.number(), z.string()]).nullable().optional(),
  is_public_domain: z.boolean().nullable().optional(),
  image_id: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  date_display: z.string().nullable().optional(),
  date_start: z.number().nullable().optional(),
  date_end: z.number().nullable().optional(),
  medium_display: z.string().nullable().optional(),
  place_of_origin: z.string().nullable().optional(),
  artist_display: z.string().nullable().optional(),
  artist_title: z.string().nullable().optional(),
  style_title: z.string().nullable().optional(),
});

export function parseAicArtwork(
  raw: unknown,
  iiifBase = "https://www.artic.edu/iiif/2",
): ParsedMuseumObject {
  const payload = isRecord(raw) && "data" in raw && isRecord(raw.data) ? raw.data : raw;
  const parsed = RawAicSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, reason: "Invalid AIC artwork JSON" };
  const d = parsed.data;
  if (d.is_public_domain !== true) {
    return { ok: false, reason: "AIC artwork is not public domain (CC0)" };
  }
  const imageId = nonEmpty(d.image_id);
  if (!imageId) return { ok: false, reason: "AIC artwork missing image_id" };
  const cleanBase = httpsUrl(iiifBase.replace(/\/+$/, ""));
  if (!cleanBase) return { ok: false, reason: "AIC invalid IIIF base URL" };
  const title = nonEmpty(d.title);
  if (!title) return { ok: false, reason: "AIC artwork missing title" };
  const rawId = d.id !== undefined && d.id !== null ? nonEmpty(String(d.id)) : undefined;
  const museumUrl = rawId
    ? `https://www.artic.edu/artworks/${encodeURIComponent(rawId)}`
    : "https://www.artic.edu/collection";
  const culture =
    nonEmpty(d.place_of_origin) ??
    nonEmpty(d.artist_display) ??
    nonEmpty(d.artist_title) ??
    nonEmpty(d.style_title);
  return buildParsedObject({
    imageUrl: `${cleanBase}/${encodeURIComponent(imageId)}/full/843,/0/default.jpg`,
    credit: "Art Institute of Chicago (CC0 Public Domain)",
    title,
    rawDateLabel: d.date_display,
    rawBegin: d.date_start,
    rawEnd: d.date_end,
    medium: nonEmpty(d.medium_display),
    culture,
    museumUrl,
    repository: "Art Institute of Chicago",
  });
}

function hasRdfType(node: Record<string, unknown>, target: string): boolean {
  const t = node["@type"];
  if (typeof t === "string")
    return t === target || t.endsWith(`#${target.split(":")[1] ?? target}`);
  if (Array.isArray(t)) return t.some((entry) => typeof entry === "string" && entry === target);
  return false;
}

function readLiteralEntry(item: unknown): { text: string; lang?: string } | undefined {
  if (!isRecord(item) || typeof item["@value"] !== "string") return undefined;
  const text = nonEmpty(item["@value"]);
  if (!text) return undefined;
  const lang = typeof item["@language"] === "string" ? item["@language"].toLowerCase() : undefined;
  return lang !== undefined ? { text, lang } : { text };
}

function extractEnglishLiteral(value: unknown): string | undefined {
  if (typeof value === "string") return nonEmpty(value);
  const items = Array.isArray(value) ? value : [value];
  const entries = items
    .map(readLiteralEntry)
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
  const english = entries.find((e) => e.lang === "en" || e.lang?.startsWith("en-"));
  return english?.text ?? entries.find((e) => e.lang === undefined)?.text;
}

function extractRdfNumber(value: unknown): number | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const raw = isRecord(first) ? first["@value"] : first;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

function extractClosingYear(value: unknown): Year | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const raw = isRecord(first) ? first["@value"] : first;
  if (typeof raw === "number") return clampYear(raw);
  if (typeof raw === "string") {
    const match = /^(-?\d+)/.exec(raw.trim());
    if (match?.[1]) return clampYear(Number(match[1]));
  }
  return undefined;
}

function extractCloseMatchQid(value: unknown): Qid | undefined {
  const items = Array.isArray(value) ? value : [value];
  for (const item of items) {
    const id = typeof item === "string" ? item : isRecord(item) ? item["@id"] : undefined;
    if (typeof id !== "string") continue;
    const match = /^https?:\/\/(?:www\.)?wikidata\.org\/entity\/(Q[1-9]\d*)/.exec(id.trim());
    const qid = match?.[1] ? QidSchema.safeParse(match[1]) : undefined;
    if (qid?.success) return qid.data;
  }
  return undefined;
}

function findNomismaNodes(graph: unknown[], fallbackId: string) {
  const nodes = graph.filter(isRecord);
  const concept =
    nodes.find(
      (n) =>
        n["@id"] === `nm:${fallbackId}` ||
        n["@id"] === `http://nomisma.org/id/${fallbackId}` ||
        n["@id"] === `https://nomisma.org/id/${fallbackId}`,
    ) ?? nodes.find((n) => "skos:prefLabel" in n && !hasRdfType(n, "dcterms:ProvenanceStatement"));
  const locRef =
    concept &&
    isRecord(concept["geo:location"]) &&
    typeof concept["geo:location"]["@id"] === "string"
      ? concept["geo:location"]["@id"]
      : undefined;
  const spatial =
    (locRef ? nodes.find((n) => n["@id"] === locRef) : undefined) ??
    nodes.find((n) => hasRdfType(n, "geo:SpatialThing"));
  return { concept, spatial };
}

export function parseNomismaJsonLd(raw: unknown, fallbackId: string): ParsedNomismaRecord {
  if (!isRecord(raw) || !Array.isArray(raw["@graph"])) {
    return { ok: false, reason: "Nomisma JSON-LD missing @graph array" };
  }
  const { concept, spatial } = findNomismaNodes(raw["@graph"], fallbackId);
  if (!concept) return { ok: false, reason: `Nomisma ${fallbackId} concept node not found` };
  const label = extractEnglishLiteral(concept["skos:prefLabel"]);
  if (!label) return { ok: false, reason: `Nomisma ${fallbackId} missing English skos:prefLabel` };

  const lat = spatial ? extractRdfNumber(spatial["geo:lat"]) : undefined;
  const lon = spatial ? extractRdfNumber(spatial["geo:long"] ?? spatial["geo:lon"]) : undefined;
  const coords =
    lat !== undefined && lon !== undefined
      ? CoordsSchema.safeParse([round3(lon), round3(lat)])
      : undefined;
  if (!coords?.success) {
    return {
      ok: false,
      reason: `Nomisma ${fallbackId} missing valid geo:SpatialThing coordinates`,
    };
  }

  const definition = extractEnglishLiteral(concept["skos:definition"]);
  const closingYear = extractClosingYear(concept["nmo:hasClosingDate"]);
  const qid = extractCloseMatchQid(concept["skos:closeMatch"]);

  return {
    ok: true,
    label,
    ...(definition !== undefined ? { definition } : {}),
    coords: coords.data,
    ...(closingYear !== undefined ? { closingYear } : {}),
    ...(qid !== undefined ? { qid } : {}),
    museumUrl: `https://nomisma.org/id/${fallbackId}`,
  };
}

export const MUSEUM_ARTIFACT_SPECS: readonly MuseumArtifactSpec[] = [
  // --- The Metropolitan Museum of Art (12) ---
  {
    id: "met-449534",
    provider: "met",
    objectId: "449534",
    vaultKey: "met:449534",
    kind: "manuscript",
    title: "Süleiman Tughra",
    creatorOrCulture: "Ottoman imperial chancery (Istanbul)",
    dateLabel: "ca. 1555–60",
    yearSpan: [1530, 1585],
    focalYear: 1555,
    placeName: "Istanbul",
    coords: [28.98, 41.01],
    region: "west-asia-north-africa",
    medium: "Ink, opaque watercolor, and gold on paper",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/449534",
    description:
      "Calligraphic imperial monogram (tughra) of Sultan Süleiman the Magnificent used to authenticate Ottoman state decrees.",
    dossierSlug: "panipat-mohacs-1526",
    qid: "Q29385098",
  },
  {
    id: "met-452680",
    provider: "met",
    objectId: "452680",
    vaultKey: "met:452680",
    kind: "artwork",
    title: "Mughal Prince & Persian Ambassador",
    creatorOrCulture: "Mughal court atelier (Agra)",
    dateLabel: "early 17th century",
    yearSpan: [1600, 1625],
    focalYear: 1610,
    placeName: "Agra",
    coords: [78.02, 27.18],
    region: "south-asia",
    medium: "Opaque watercolor and gold on paper",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/452680",
    description:
      "Mughal court painting depicting diplomatic reception between a Mughal prince and a Safavid Persian envoy.",
    dossierSlug: "indian-ocean-1607",
  },
  {
    id: "met-453183",
    provider: "met",
    objectId: "453183",
    vaultKey: "met:453183",
    kind: "artwork",
    title: "The House of Bijapur",
    creatorOrCulture: "Kamal Muhammad (Deccan court)",
    dateLabel: "ca. 1680",
    yearSpan: [1655, 1705],
    focalYear: 1680,
    placeName: "Bijapur",
    coords: [75.71, 16.83],
    region: "south-asia",
    medium: "Ink, opaque watercolor, gold, and silver on paper",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/453183",
    description:
      "Group dynastic portrait of the Adil Shahi rulers of Bijapur painted shortly before the Mughal annexation of the Deccan.",
    dossierSlug: "deccan-surat-1665",
    qid: "Q29385220",
  },
  {
    id: "met-451287",
    provider: "met",
    objectId: "451287",
    vaultKey: "met:451287",
    kind: "manuscript",
    title: "Illuminated Shah Jahan Album Folio",
    creatorOrCulture: "Nanha (Timurid–Mughal atelier)",
    dateLabel: "recto ca. 1535–45; verso ca. 1610–15",
    yearSpan: [1510, 1640],
    focalYear: 1540,
    placeName: "Herat",
    coords: [62.2, 34.34],
    region: "central-asia-steppe",
    medium: "Ink, opaque watercolor, and gold on paper",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/451287",
    description:
      "Calligraphy folio linking Timurid Herat illumination traditions with the imperial Mughal Shah Jahan Album.",
    dossierSlug: "samarkand-herat-1445",
  },
  {
    id: "met-24490",
    provider: "met",
    objectId: "24490",
    vaultKey: "met:24490",
    kind: "arms",
    title: "Tipu Sultan Flintlock Blunderbuss",
    creatorOrCulture: "Indian, Seringapatam",
    dateLabel: "Mauludi era 1222 / 1793–94 CE",
    yearSpan: [1793, 1794],
    focalYear: 1793,
    placeName: "Seringapatam",
    coords: [76.68, 12.42],
    region: "south-asia",
    medium: "Steel, wood, gold, silver",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/24490",
    description:
      "Gold- and silver-inlaid flintlock blunderbuss inscribed for Tipu Sultan's armory at Seringapatam in Mysore.",
    dossierSlug: "mysore-malabar-1792",
    qid: "Q116327170",
  },
  {
    id: "met-29616",
    provider: "met",
    objectId: "29616",
    vaultKey: "met:29616",
    kind: "arms",
    title: "Tipu Sultan Silver-Mounted Blunderbuss",
    creatorOrCulture: "Indian, Mysore, Srirangapatna",
    dateLabel: "Mauludi era 1225 / 1796–97 CE",
    yearSpan: [1793, 1797],
    focalYear: 1794,
    placeName: "Seringapatam",
    coords: [76.68, 12.42],
    region: "south-asia",
    medium: "Steel, wood, silver, gold, copper alloy",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/29616",
    description:
      "Silver-mounted Mysore royal flintlock bearing Persian Mauludi-era dating and tiger-stripe motifs from Tipu Sultan's workshops.",
    dossierSlug: "mysore-malabar-1792",
  },
  {
    id: "met-444718",
    provider: "met",
    objectId: "444718",
    vaultKey: "met:444718",
    kind: "artwork",
    title: "Mamluk Mosque Lamp",
    creatorOrCulture: "Mamluk Egypt & Syria",
    dateLabel: "14th century",
    yearSpan: [1300, 1399],
    focalYear: 1360,
    placeName: "Cairo",
    coords: [31.26, 30.03],
    region: "west-asia-north-africa",
    medium: "Glass; blown, enameled, and gilded",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/444718",
    description:
      "Enameled and gilded glass mosque lamp crafted for Cairo's Mamluk madrasas and religious foundations.",
    dossierSlug: "cairo-mamluk-1450",
    qid: "Q116242707",
  },
  {
    id: "met-318324",
    provider: "met",
    objectId: "318324",
    vaultKey: "met:318324",
    kind: "sculpture",
    title: "Kongo Brass Crucifix",
    creatorOrCulture: "Kongo peoples",
    dateLabel: "16th–17th century",
    yearSpan: [1500, 1699],
    focalYear: 1550,
    placeName: "Mbanza Kongo",
    coords: [14.25, -6.27],
    region: "africa",
    medium: "Cast brass, copper alloy, bronze, and wood",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/318324",
    description:
      "Locally cast Kongolese Christian crucifix (nkangi kiditu) uniting Central African metallurgy and royal liturgy.",
    dossierSlug: "kongo-atlantic-1526",
  },
  {
    id: "met-31521",
    provider: "met",
    objectId: "31521",
    vaultKey: "met:31521",
    kind: "arms",
    title: "South Indian Court Katar Dagger",
    creatorOrCulture: "Indian, Vijayanagara",
    dateLabel: "17th century",
    yearSpan: [1601, 1700],
    focalYear: 1620,
    placeName: "Thanjavur / Vijayanagara",
    coords: [76.46, 15.335],
    region: "south-asia",
    medium: "Steel",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/31521",
    description:
      "Chiseled steel push-dagger (katar) attributed to South Indian royal armories inheriting Vijayanagara court craft.",
    dossierSlug: "vijayanagara-1520",
  },
  {
    id: "met-249215",
    provider: "met",
    objectId: "249215",
    vaultKey: "met:249215",
    kind: "artwork",
    title: "Roman Gold Coin Necklace",
    creatorOrCulture: "Roman, Late Imperial",
    dateLabel: "3rd century CE",
    yearSpan: [200, 299],
    focalYear: 220,
    placeName: "Alexandria",
    coords: [29.92, 31.2],
    region: "west-asia-north-africa",
    medium: "Gold",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/249215",
    description:
      "Gold necklace mounted with imperial aurei reflecting Mediterranean–Red Sea bullion circulation toward South India.",
    dossierSlug: "rome-kushan-han-150",
    qid: "Q116290313",
  },
  {
    id: "met-39739",
    provider: "met",
    objectId: "39739",
    vaultKey: "met:39739",
    kind: "textile",
    title: "Yuan/Early Ming Silk Tapestry with Phoenix",
    creatorOrCulture: "Yuan–early Ming China",
    dateLabel: "13th–early 14th century",
    yearSpan: [1271, 1333],
    focalYear: 1320,
    placeName: "Hangzhou",
    coords: [120.15, 30.27],
    region: "east-asia",
    medium: "Silk and metal thread lampas",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/39739",
    description:
      "Woven silk and gold-thread lampas textile exemplifying East Asian luxury weaves traded across maritime tribute networks.",
    dossierSlug: "ryukyu-ming-1453",
  },
  {
    id: "met-248132",
    provider: "met",
    objectId: "248132",
    vaultKey: "met:248132",
    kind: "sculpture",
    title: "Julio-Claudian Roman Marble Statue",
    creatorOrCulture: "Roman, Early Imperial",
    dateLabel: "14–68 CE",
    yearSpan: [14, 68],
    focalYear: 50,
    placeName: "Rome",
    coords: [12.5, 41.9],
    region: "europe",
    medium: "Marble, Pentelic",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/248132",
    description:
      "Julio-Claudian Pentelic marble sculpture contemporary with the Periplus of the Erythraean Sea's Red Sea spice voyages.",
    dossierSlug: "muziris-red-sea-60",
    qid: "Q29383752",
  },
  // --- The Cleveland Museum of Art (12) ---
  {
    id: "cma-2013.325",
    provider: "cma",
    objectId: "2013.325",
    vaultKey: "cma:2013.325",
    kind: "artwork",
    title: "Nur Jahan holding a portrait of Emperor Jahangir",
    creatorOrCulture: "Mughal India (attributed to Bishandas)",
    dateLabel: "c. 1627",
    yearSpan: [1622, 1632],
    focalYear: 1627,
    placeName: "Agra",
    coords: [78.02, 27.18],
    region: "south-asia",
    medium: "Gum tempera and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2013.325",
    description:
      "Rare imperial portrait of Mughal co-sovereign Empress Nur Jahan holding a miniature portrait of Emperor Jahangir.",
    dossierSlug: "indian-ocean-1607",
    entitySlug: "nur-jahan",
    qid: "Q541530",
  },
  {
    id: "cma-1944.496",
    provider: "cma",
    objectId: "1944.496",
    vaultKey: "cma:1944.496",
    kind: "artwork",
    title: "Portrait Jewel of Emperor Jahangir",
    creatorOrCulture: "Mughal India, court of Jahangir",
    dateLabel: "early 1600s",
    yearSpan: [1600, 1625],
    focalYear: 1615,
    placeName: "Agra",
    coords: [78.02, 27.18],
    region: "south-asia",
    medium: "Gum tempera and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1944.496",
    description:
      "Miniature imperial portrait framed like a wearable court jewel from the Agra atelier of Jahangir.",
    dossierSlug: "indian-ocean-1607",
  },
  {
    id: "cma-1957.136",
    provider: "cma",
    objectId: "1957.136",
    vaultKey: "cma:1957.136",
    kind: "textile",
    title: "Inca Tunic",
    creatorOrCulture: "Peru, Inca",
    dateLabel: "c. 1400–1540",
    yearSpan: [1400, 1540],
    focalYear: 1500,
    placeName: "Cusco",
    coords: [-71.97, -13.52],
    region: "americas",
    medium: "Tapestry; cotton and camelid fiber",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1957.136",
    description:
      "Finely woven Andean unku tunic using coastal cotton and highland camelid fibers woven under Inca imperial patronage.",
    dossierSlug: "cusco-andes-1532",
  },
  {
    id: "cma-1951.182",
    provider: "cma",
    objectId: "1951.182",
    vaultKey: "cma:1951.182",
    kind: "ceramics",
    title: "Andean Silver Llama with Cargo Packs",
    creatorOrCulture: "Peru, Chimú or Inca",
    dateLabel: "before 1532",
    yearSpan: [1400, 1532],
    focalYear: 1500,
    placeName: "Peru",
    coords: [-78.51, -7.16],
    region: "americas",
    medium: "Pottery",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1951.182",
    description:
      "Andean vessel portraying a pack llama carrying provisions along high-altitude Tawantinsuyu caravan roads.",
    dossierSlug: "cusco-andes-1532",
  },
  {
    id: "cma-1949.555",
    provider: "cma",
    objectId: "1949.555",
    vaultKey: "cma:1949.555",
    kind: "sculpture",
    title: "Aztec Seated Maize Deity",
    creatorOrCulture: "Central Mexico, Aztec",
    dateLabel: "1325–1521",
    yearSpan: [1325, 1521],
    focalYear: 1480,
    placeName: "Tenochtitlan",
    coords: [-99.13, 19.43],
    region: "americas",
    medium: "Stone, pigment",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1949.555",
    description:
      "Carved Mexica agricultural sculpture honoring maize abundance from the chinampa gardens of Tenochtitlan.",
    dossierSlug: "tenochtitlan-1519",
  },
  {
    id: "cma-1984.37",
    provider: "cma",
    objectId: "1984.37",
    vaultKey: "cma:1984.37",
    kind: "sculpture",
    title: "Aztec Eagle/Jaguar Warrior Figure",
    creatorOrCulture: "Central Mexico, Tetzcoco, Aztec",
    dateLabel: "after 1325",
    yearSpan: [1325, 1575],
    focalYear: 1490,
    placeName: "Texcoco",
    coords: [-98.88, 19.51],
    region: "americas",
    medium: "Gold-silver-copper alloy (cast)",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1984.37",
    description:
      "Lost-wax cast tumbaga figure from the Valley of Mexico portraying a Triple Alliance warrior order.",
    dossierSlug: "tenochtitlan-1519",
  },
  {
    id: "cma-1995.17",
    provider: "cma",
    objectId: "1995.17",
    vaultKey: "cma:1995.17",
    kind: "ceramics",
    title: "Ottoman Iznik Dish with Artichokes",
    creatorOrCulture: "Turkey, Iznik, Ottoman period",
    dateLabel: "c. 1535–40",
    yearSpan: [1530, 1545],
    focalYear: 1538,
    placeName: "Iznik",
    coords: [29.72, 40.43],
    region: "west-asia-north-africa",
    medium: "Fritware with underglaze-painted design",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1995.17",
    description:
      "Early cobalt-blue and turquoise Iznik fritware charger produced during Sultan Süleiman's golden age of Ottoman ceramics.",
    dossierSlug: "panipat-mohacs-1526",
  },
  {
    id: "cma-1985.199",
    provider: "cma",
    objectId: "1985.199",
    vaultKey: "cma:1985.199",
    kind: "sculpture",
    title: "Inland Niger Delta Terracotta Male Figure",
    creatorOrCulture: "Inland Niger Delta, Mali",
    dateLabel: "possibly 1300s–1600s",
    yearSpan: [1300, 1600],
    focalYear: 1350,
    placeName: "Inland Niger Delta, Mali",
    coords: [-4.55, 13.9],
    region: "africa",
    medium: "Terracotta",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1985.199",
    description:
      "Expressive terracotta sculpture from the Inland Niger Delta of Mali contemporaneous with the Mali Empire and Timbuktu.",
    dossierSlug: "timbuktu-1325",
  },
  {
    id: "cma-1960.193",
    provider: "cma",
    objectId: "1960.193",
    vaultKey: "cma:1960.193",
    kind: "artwork",
    title: 'Arrival of the "Southern Barbarians" Namban Screen',
    creatorOrCulture: "Japan, Momoyama period",
    dateLabel: "c. 1600",
    yearSpan: [1595, 1605],
    focalYear: 1600,
    placeName: "Nagasaki / Hirado",
    coords: [129.55, 33.37],
    region: "east-asia",
    medium: "Pair of six-panel folding screens; ink, color, and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1960.193",
    description:
      "Momoyama gold-ground folding screens depicting Portuguese carracks, South Asian sailors, and Jesuit missionaries landing in Kyushu.",
    dossierSlug: "hirado-ayutthaya-1615",
  },
  {
    id: "cma-1957.61",
    provider: "cma",
    objectId: "1957.61",
    vaultKey: "cma:1957.61",
    kind: "ceramics",
    title: "Ming Chenghua Porcelain Wine Cup",
    creatorOrCulture: "China, Jingdezhen, Ming dynasty (Chenghua reign)",
    dateLabel: "1465–1487",
    yearSpan: [1465, 1487],
    focalYear: 1475,
    placeName: "Jingdezhen / Ryukyu",
    coords: [117.18, 29.27],
    region: "east-asia",
    medium: "Porcelain with underglaze blue and overglaze enamels",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1957.61",
    description:
      "Imperial Ming Chenghua-era porcelain wine cup from the golden age of Chinese–Ryukyuan maritime tribute trade.",
    dossierSlug: "ryukyu-ming-1453",
  },
  {
    id: "cma-1996.298",
    provider: "cma",
    objectId: "1996.298",
    vaultKey: "cma:1996.298",
    kind: "ceramics",
    title: "Samarkand Albarello Ceramic Jar",
    creatorOrCulture: "Central Asia, Samarkand, Samanid period",
    dateLabel: "900s",
    yearSpan: [900, 999],
    focalYear: 960,
    placeName: "Samarkand",
    coords: [66.96, 39.65],
    region: "central-asia-steppe",
    medium: "Earthenware with underglaze decoration",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1996.298",
    description:
      "Slip-painted Samanid apothecary jar from Samarkand inscribed in kufic Arabic calligraphy with a scholarly aphorism.",
    dossierSlug: "baghdad-house-of-wisdom-830",
  },
  {
    id: "cma-1930.331",
    provider: "cma",
    objectId: "1930.331",
    vaultKey: "cma:1930.331",
    kind: "sculpture",
    title: "Chola Bronze Shiva Nataraja",
    creatorOrCulture: "South India, Tamil Nadu, Chola period",
    dateLabel: "1000s",
    yearSpan: [1000, 1099],
    focalYear: 1050,
    placeName: "Tamil Nadu",
    coords: [79.13, 10.79],
    region: "south-asia",
    medium: "Bronze",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1930.331",
    description:
      "Lost-wax cast Chola bronze portraying Shiva as Lord of the Dance, testament to South Indian maritime metallurgy.",
    dossierSlug: "srivijaya-chola-1025",
  },
  // --- Nomisma.org Mints (8) ---
  {
    id: "nomisma-rome",
    provider: "nomisma",
    objectId: "rome",
    vaultKey: "nomisma:rome",
    kind: "mint",
    title: "Rome Mint",
    creatorOrCulture: "Roman Numismatics (Nomisma.org)",
    dateLabel: "c. 60 CE",
    yearSpan: [-269, 476],
    focalYear: 60,
    placeName: "Rome",
    coords: [12.5, 41.9],
    region: "europe",
    medium: "Gold aurei & silver denarii mint",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/rome",
    description: "The mint at the ancient site of Rome in Latium.",
    dossierSlug: "muziris-red-sea-60",
    qid: "Q220",
  },
  {
    id: "nomisma-alexandreia_egypt",
    provider: "nomisma",
    objectId: "alexandreia_egypt",
    vaultKey: "nomisma:alexandreia_egypt",
    kind: "mint",
    title: "Alexandreia (Egypt) Mint",
    creatorOrCulture: "Ptolemaic & Roman Egypt (Nomisma.org)",
    dateLabel: "c. 60 CE",
    yearSpan: [-331, 641],
    focalYear: 60,
    placeName: "Alexandria",
    coords: [29.91, 31.201],
    region: "west-asia-north-africa",
    medium: "Billon tetradrachms & Nile transit coinage",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/alexandreia_egypt",
    description: "The mint at the ancient site of Alexandreia in Egypt.",
    dossierSlug: "muziris-red-sea-60",
    qid: "Q87",
  },
  {
    id: "nomisma-taxila",
    provider: "nomisma",
    objectId: "taxila",
    vaultKey: "nomisma:taxila",
    kind: "mint",
    title: "Taxila Mint",
    creatorOrCulture: "Indo-Greek, Saka & Kushan mint (Nomisma.org)",
    dateLabel: "c. 60 CE",
    yearSpan: [-300, 300],
    focalYear: 60,
    placeName: "Taxila",
    coords: [72.815, 33.746],
    region: "south-asia",
    medium: "Punch-marked, bilingual drachms & Kushan bullion",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/taxila",
    description: "The mint at the ancient site of Taxila in India.",
    dossierSlug: "muziris-red-sea-60",
  },
  {
    id: "nomisma-constantinople",
    provider: "nomisma",
    objectId: "constantinople",
    vaultKey: "nomisma:constantinople",
    kind: "mint",
    title: "Constantinople Mint",
    creatorOrCulture: "Byzantine imperial mint (Nomisma.org)",
    dateLabel: "c. 1425 CE",
    yearSpan: [330, 1453],
    focalYear: 1425,
    placeName: "Constantinople",
    coords: [28.976, 41.012],
    region: "west-asia-north-africa",
    medium: "Gold solidi, hyperpyra & silver stavrata",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/constantinople",
    description: "The mint at the ancient site of Constantinople in Thrace.",
    dossierSlug: "constantinople-1425",
    qid: "Q16869",
  },
  {
    id: "nomisma-venice",
    provider: "nomisma",
    objectId: "venice",
    vaultKey: "nomisma:venice",
    kind: "mint",
    title: "Venice Mint",
    creatorOrCulture: "Republic of Venice Zecca (Nomisma.org)",
    dateLabel: "c. 1450 CE",
    yearSpan: [1284, 1797],
    focalYear: 1450,
    placeName: "Venice",
    coords: [12.333, 45.437],
    region: "europe",
    medium: "Gold ducats & silver grossi",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/venice",
    description:
      "The Zecca mint of Venice striking gold ducats bound for Alexandria, Cairo, and the Levant spice markets.",
    dossierSlug: "cairo-mamluk-1450",
    qid: "Q641",
  },
  {
    id: "nomisma-damascus",
    provider: "nomisma",
    objectId: "damascus",
    vaultKey: "nomisma:damascus",
    kind: "mint",
    title: "Damascus Mint",
    creatorOrCulture: "Mamluk & Levant mint (Nomisma.org)",
    dateLabel: "c. 1450 CE",
    yearSpan: [690, 1516],
    focalYear: 1450,
    placeName: "Damascus",
    coords: [36.292, 33.513],
    region: "west-asia-north-africa",
    medium: "Gold ashrafi dinars & silver dirhams",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/damascus",
    description: "The mint at the ancient site of Damascus in Coele Syria.",
    dossierSlug: "cairo-mamluk-1450",
    qid: "Q3766",
  },
  {
    id: "nomisma-baghdad",
    provider: "nomisma",
    objectId: "baghdad",
    vaultKey: "nomisma:baghdad",
    kind: "mint",
    title: "Baghdad Mint",
    creatorOrCulture: "Mesopotamian & Timurid mint (Nomisma.org)",
    dateLabel: "c. 1445 CE",
    yearSpan: [762, 1534],
    focalYear: 1445,
    placeName: "Baghdad",
    coords: [44.401, 33.341],
    region: "west-asia-north-africa",
    medium: "Gold dinars & silver tankas",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/baghdad",
    description:
      "Historical mint of Baghdad linking Persian Gulf bullion flows with Samarkand and Herat.",
    dossierSlug: "samarkand-herat-1445",
    qid: "Q1530",
  },
  {
    id: "nomisma-london",
    provider: "nomisma",
    objectId: "london",
    vaultKey: "nomisma:london",
    kind: "mint",
    title: "London Mint",
    creatorOrCulture: "Royal Mint of London (Nomisma.org)",
    dateLabel: "c. 1692 CE",
    yearSpan: [886, 1967],
    focalYear: 1692,
    placeName: "London",
    coords: [-0.126, 51.509],
    region: "europe",
    medium: "Milled silver & gold guineas",
    repository: "Nomisma.org",
    museumUrl: "https://nomisma.org/id/london",
    description:
      "The Tower of London Royal Mint, soon to be led by Sir Isaac Newton as Warden and Master.",
    dossierSlug: "cambridge-1692",
    qid: "Q84",
  },
  // --- Expanded Global CC0 Cabinet (Wave 1, 66 verified CMA + Met objects) ---
  {
    id: "cma-1917.976",
    provider: "cma",
    objectId: "1917.976",
    vaultKey: "cma:1917.976",
    kind: "sculpture",
    title: "Head of Queen Hatshepsut (?)",
    creatorOrCulture: "Egypt, New Kingdom, Dynasty 18",
    dateLabel: "c. 1479–1457 BCE",
    yearSpan: [-1479, -1457],
    focalYear: -1468,
    placeName: "Thebes",
    coords: [32.61, 25.74],
    region: "africa",
    medium: "Limestone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1917.976",
    description:
      "Eighteenth-Dynasty royal limestone head contemporary with Hatshepsut's Red Sea expedition to Punt.",
    dossierSlug: "hatshepsut-punt-1470bce",
  },
  {
    id: "cma-1920.1995",
    provider: "cma",
    objectId: "1920.1995",
    vaultKey: "cma:1920.1995",
    kind: "sculpture",
    title: "Relief of Hatshepsut or Tuthmosis III",
    creatorOrCulture: "Egypt, New Kingdom, Dynasty 18",
    dateLabel: "c. 1479–1425 BCE",
    yearSpan: [-1479, -1425],
    focalYear: -1458,
    placeName: "Deir el-Bahari",
    coords: [32.607, 25.738],
    region: "africa",
    medium: "Painted limestone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1920.1995",
    description:
      "Carved and painted limestone temple relief from the era of Hatshepsut's Punt incense voyages.",
    dossierSlug: "hatshepsut-punt-1470bce",
  },
  {
    id: "cma-1968.45",
    provider: "cma",
    objectId: "1968.45",
    vaultKey: "cma:1968.45",
    kind: "sculpture",
    title: "Phoenician Ivory Plaque: Man and Griffin",
    creatorOrCulture: "Phoenician / Levant",
    dateLabel: "900–800 BCE",
    yearSpan: [-900, -800],
    focalYear: -850,
    placeName: "Tyre / Levant",
    coords: [35.2, 33.27],
    region: "africa",
    medium: "Ivory",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1968.45",
    description:
      "Carved Levantine ivory plaque reflecting Phoenician luxury craft traded across Mediterranean ports toward Carthage.",
    dossierSlug: "carthage-phoenicia-800bce",
  },
  {
    id: "cma-1968.48",
    provider: "cma",
    objectId: "1968.48",
    vaultKey: "cma:1968.48",
    kind: "sculpture",
    title: "Phoenician Ivory Plaque: Cow Nursing Its Calf",
    creatorOrCulture: "Phoenician / Levant",
    dateLabel: "900–800 BCE",
    yearSpan: [-900, -800],
    focalYear: -850,
    placeName: "Tyre / Carthage",
    coords: [10.32, 36.85],
    region: "africa",
    medium: "Ivory",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1968.48",
    description:
      "Phoenician openwork ivory carving combining Egyptianizing motifs and Mediterranean workshop technique.",
    dossierSlug: "carthage-phoenicia-800bce",
  },
  {
    id: "cma-1930.227",
    provider: "cma",
    objectId: "1930.227",
    vaultKey: "cma:1930.227",
    kind: "artwork",
    title: "Late Roman Gold Crossbow Fibula",
    creatorOrCulture: "Eastern Mediterranean / Late Roman",
    dateLabel: "350–400 CE",
    yearSpan: [350, 400],
    focalYear: 365,
    placeName: "Red Sea / Alexandria",
    coords: [39.45, 15.26],
    region: "africa",
    medium: "Gold",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1930.227",
    description:
      "Fourth-century imperial gold cloak-pin reflecting Red Sea diplomatic and luxury exchange connecting Constantinople and Aksum.",
    dossierSlug: "aksum-red-sea-350",
  },
  {
    id: "met-256732",
    provider: "met",
    objectId: "256732",
    vaultKey: "met:256732",
    kind: "ceramics",
    title: "Roman Mold-Blown Grape Glass Flask",
    creatorOrCulture: "Roman, Eastern Mediterranean",
    dateLabel: "3rd century CE",
    yearSpan: [200, 299],
    focalYear: 250,
    placeName: "Adulis / Red Sea",
    coords: [39.66, 15.26],
    region: "africa",
    medium: "Glass",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/256732",
    description:
      "Roman mold-blown glass vessel of the exact type shipped southward through Red Sea ports toward Aksum and Adulis.",
    dossierSlug: "aksum-red-sea-350",
  },
  {
    id: "met-51050",
    provider: "met",
    objectId: "51050",
    vaultKey: "met:51050",
    kind: "ceramics",
    title: "Longquan Celadon Export Bottle Vase",
    creatorOrCulture: "China, Southern Song dynasty",
    dateLabel: "13th century",
    yearSpan: [1200, 1279],
    focalYear: 1250,
    placeName: "Kilwa Kisiwani",
    coords: [39.51, -8.96],
    region: "africa",
    medium: "Porcelain with celadon glaze (Longquan ware)",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/51050",
    description:
      "Chinese Longquan celadon porcelain of the kind prized along the Swahili coast and set into coral-stone mosques at Kilwa.",
    dossierSlug: "kilwa-zimbabwe-1331",
  },
  {
    id: "cma-1953.425",
    provider: "cma",
    objectId: "1953.425",
    vaultKey: "cma:1953.425",
    kind: "sculpture",
    title: "Benin Royal Court Brass Plaque",
    creatorOrCulture: "Edo, Kingdom of Benin, Nigeria",
    dateLabel: "16th–17th century",
    yearSpan: [1500, 1699],
    focalYear: 1550,
    placeName: "Benin City",
    coords: [5.626, 6.335],
    region: "africa",
    medium: "Cast brass",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1953.425",
    description:
      "Lost-wax cast Edo brass relief plaque crafted by Benin City's royal brasscasters' guild (Igun Eronmwon).",
    dossierSlug: "benin-west-africa-1515",
    entitySlug: "benin-bronzes",
  },
  {
    id: "cma-1938.6",
    provider: "cma",
    objectId: "1938.6",
    vaultKey: "cma:1938.6",
    kind: "sculpture",
    title: "Benin Commemorative Brass Head",
    creatorOrCulture: "Edo, Kingdom of Benin, Nigeria",
    dateLabel: "1550–1625",
    yearSpan: [1550, 1625],
    focalYear: 1575,
    placeName: "Benin City",
    coords: [5.626, 6.335],
    region: "africa",
    medium: "Cast brass",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1938.6",
    description:
      "Royal ancestral commemorative brass head cast in the Edo court tradition inaugurated under Oba Esigie and Queen Mother Idia.",
    dossierSlug: "benin-west-africa-1515",
    entitySlug: "iyoba-idia",
  },
  {
    id: "met-313145",
    provider: "met",
    objectId: "313145",
    vaultKey: "met:313145",
    kind: "ceramics",
    title: "Monte Albán Zapotec Spouted Jar",
    creatorOrCulture: "Zapotec, Monte Albán, Oaxaca",
    dateLabel: "300–1 BCE",
    yearSpan: [-300, -1],
    focalYear: -200,
    placeName: "Monte Albán",
    coords: [-96.768, 17.044],
    region: "americas",
    medium: "Ceramic",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/313145",
    description:
      "Burnished grayware spouted vessel from Monte Albán's early urban hilltop confederation in Oaxaca.",
    dossierSlug: "monte-alban-zapotec-300bce",
  },
  {
    id: "cma-1921.1709",
    provider: "cma",
    objectId: "1921.1709",
    vaultKey: "cma:1921.1709",
    kind: "sculpture",
    title: "Teotihuacan Terracotta Figurine Head",
    creatorOrCulture: "Central Mexico, Teotihuacan",
    dateLabel: "150–350 CE",
    yearSpan: [150, 350],
    focalYear: 300,
    placeName: "Teotihuacan",
    coords: [-98.84, 19.69],
    region: "americas",
    medium: "Terracotta",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1921.1709",
    description:
      "Mold-made Classic Teotihuacan terracotta portrait head from the Valley of Mexico metropolis.",
    dossierSlug: "teotihuacan-tikal-378",
  },
  {
    id: "cma-1989.65",
    provider: "cma",
    objectId: "1989.65",
    vaultKey: "cma:1989.65",
    kind: "artwork",
    title: "Teotihuacan Mirror Back with Great Goddess",
    creatorOrCulture: "Central Mexico, Teotihuacan",
    dateLabel: "400–550 CE",
    yearSpan: [400, 550],
    focalYear: 450,
    placeName: "Teotihuacan",
    coords: [-98.84, 19.69],
    region: "americas",
    medium: "Slate and pyrite",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1989.65",
    description:
      "Carved slate mirror backing depicting Teotihuacan's Great Goddess flanked by ritual insignia.",
    dossierSlug: "teotihuacan-tikal-378",
    entitySlug: "teotihuacan-apartments",
  },
  {
    id: "met-319468",
    provider: "met",
    objectId: "319468",
    vaultKey: "met:319468",
    kind: "ceramics",
    title: "Zapotec Ceramic Effigy Urn",
    creatorOrCulture: "Zapotec, Oaxaca, Mexico",
    dateLabel: "350–600 CE",
    yearSpan: [350, 600],
    focalYear: 450,
    placeName: "Oaxaca",
    coords: [-96.768, 17.044],
    region: "americas",
    medium: "Ceramic",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/319468",
    description:
      "Classic-period Zapotec ceramic effigy urn testifying to Oaxaca's Teotihuacan-era diplomatic links.",
    dossierSlug: "teotihuacan-tikal-378",
  },
  {
    id: "cma-2007.193",
    provider: "cma",
    objectId: "2007.193",
    vaultKey: "cma:2007.193",
    kind: "ceramics",
    title: "Wari Ceramic Sacrificer Vessel",
    creatorOrCulture: "Peru, Wari",
    dateLabel: "770–890 CE",
    yearSpan: [770, 890],
    focalYear: 820,
    placeName: "Ayacucho / Wari",
    coords: [-74.22, -13.06],
    region: "americas",
    medium: "Polychrome ceramic",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2007.193",
    description:
      "Polychrome Andean ceremonial vessel embodying Wari highland iconography shared across southern Peru.",
    dossierSlug: "tiwanaku-wari-750",
  },
  {
    id: "cma-2019.169",
    provider: "cma",
    objectId: "2019.169",
    vaultKey: "cma:2019.169",
    kind: "ceramics",
    title: "Wari Polychrome Cup with Four Faces",
    creatorOrCulture: "Andes, Wari",
    dateLabel: "600–1000 CE",
    yearSpan: [600, 1000],
    focalYear: 780,
    placeName: "Andean Highlands",
    coords: [-68.67, -16.55],
    region: "americas",
    medium: "Slip-painted ceramic",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2019.169",
    description:
      "Four-faced Andean beaker used in chicha feasts binding highland Wari and Tiwanaku communities.",
    dossierSlug: "tiwanaku-wari-750",
  },
  {
    id: "cma-1973.165",
    provider: "cma",
    objectId: "1973.165",
    vaultKey: "cma:1973.165",
    kind: "ceramics",
    title: "Mimbres Black-on-White Painted Bowl",
    creatorOrCulture: "North America, Mimbres / Ancestral Southwest",
    dateLabel: "1000–1200 CE",
    yearSpan: [1000, 1200],
    focalYear: 1120,
    placeName: "Mimbres / Chaco sphere",
    coords: [-107.96, 36.06],
    region: "americas",
    medium: "Earthenware with mineral slip paint",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1973.165",
    description:
      "Finely painted black-on-white ceramic bowl from the 11th–12th century Chaco–Southwest exchange sphere.",
    dossierSlug: "cahokia-mississippi-1150",
  },
  {
    id: "cma-1984.159",
    provider: "cma",
    objectId: "1984.159",
    vaultKey: "cma:1984.159",
    kind: "ceramics",
    title: "Ancestral Pueblo Water Jar (Olla)",
    creatorOrCulture: "Ancestral Pueblo, Southwest North America",
    dateLabel: "1150–1325 CE",
    yearSpan: [1150, 1325],
    focalYear: 1200,
    placeName: "Chaco / Four Corners",
    coords: [-107.96, 36.06],
    region: "americas",
    medium: "Ceramic",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1984.159",
    description:
      "Geometric black-on-white Ancestral Pueblo water jar contemporaneous with Chaco Canyon and Cahokia.",
    dossierSlug: "cahokia-mississippi-1150",
  },
  {
    id: "met-852913",
    provider: "met",
    objectId: "852913",
    vaultKey: "met:852913",
    kind: "artwork",
    title: "Toussaint Louverture on Horseback",
    creatorOrCulture: "French / Atlantic print",
    dateLabel: "1802",
    yearSpan: [1802, 1802],
    focalYear: 1802,
    placeName: "Saint-Domingue (Haiti)",
    coords: [-72.34, 18.54],
    region: "americas",
    medium: "Hand-colored etching and aquatint",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/852913",
    description:
      "Contemporary 1802 print portraying Haitian revolutionary general and governor Toussaint Louverture.",
    dossierSlug: "haiti-atlantic-1791",
    entitySlug: "toussaint-louverture",
  },
  {
    id: "cma-1989.253",
    provider: "cma",
    objectId: "1989.253",
    vaultKey: "cma:1989.253",
    kind: "sculpture",
    title: "Neo-Sumerian Lioness Sculpture",
    creatorOrCulture: "Mesopotamia, Ur III period",
    dateLabel: "c. 2105–2095 BCE",
    yearSpan: [-2105, -2095],
    focalYear: -2100,
    placeName: "Ur",
    coords: [46.103, 30.962],
    region: "west-asia-north-africa",
    medium: "Steatite / chlorite",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1989.253",
    description:
      "Carved Ur III stone lioness from southern Mesopotamia during the maritime trade peak linking Ur, Dilmun, and Meluhha.",
    dossierSlug: "uruk-indus-2100bce",
  },
  {
    id: "met-329067",
    provider: "met",
    objectId: "329067",
    vaultKey: "met:329067",
    kind: "sculpture",
    title: "Foundation Figure of Ur-Nammu",
    creatorOrCulture: "Neo-Sumerian, Ur III",
    dateLabel: "c. 2112–2095 BCE",
    yearSpan: [-2112, -2095],
    focalYear: -2100,
    placeName: "Ur / Nippur",
    coords: [46.103, 30.962],
    region: "west-asia-north-africa",
    medium: "Copper alloy",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/329067",
    description:
      "Cast copper-alloy foundation peg depicting King Ur-Nammu of Ur carrying a basket of mortar for temple construction.",
    dossierSlug: "uruk-indus-2100bce",
  },
  {
    id: "met-327069",
    provider: "met",
    objectId: "327069",
    vaultKey: "met:327069",
    kind: "manuscript",
    title: "Ur III Cuneiform Messenger Ration Tablet",
    creatorOrCulture: "Neo-Sumerian, Umma / Ur III",
    dateLabel: "c. 2028 BCE",
    yearSpan: [-2028, -2028],
    focalYear: -2028,
    placeName: "Umma / Ur",
    coords: [45.887, 31.667],
    region: "west-asia-north-africa",
    medium: "Clay tablet with cuneiform script",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/327069",
    description:
      "Administrative Sumerian cuneiform tablet recording daily rations of beer, bread, oil, and onions issued to traveling couriers.",
    dossierSlug: "uruk-indus-2100bce",
  },
  {
    id: "met-321678",
    provider: "met",
    objectId: "321678",
    vaultKey: "met:321678",
    kind: "manuscript",
    title: "Old Babylonian Cuneiform Tablet (Balag to Aruru)",
    creatorOrCulture: "Babylonian",
    dateLabel: "c. 1900–1500 BCE",
    yearSpan: [-1900, -1500],
    focalYear: -1750,
    placeName: "Babylon",
    coords: [44.42, 32.54],
    region: "west-asia-north-africa",
    medium: "Clay",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/321678",
    description:
      "Old Babylonian cuneiform clay tablet preserving a Sumerian liturgical lament from the era of Hammurabi.",
    dossierSlug: "babylon-hammurabi-1750bce",
  },
  {
    id: "met-322603",
    provider: "met",
    objectId: "322603",
    vaultKey: "met:322603",
    kind: "sculpture",
    title: "Old Babylonian Terracotta Plaque of a King",
    creatorOrCulture: "Isin-Larsa–Old Babylonian",
    dateLabel: "c. 2000–1700 BCE",
    yearSpan: [-2000, -1700],
    focalYear: -1780,
    placeName: "Babylon / Mesopotamia",
    coords: [44.42, 32.54],
    region: "west-asia-north-africa",
    medium: "Terracotta",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/322603",
    description:
      "Molded terracotta relief depicting a Mesopotamian ruler or deity carrying a ceremonial mace.",
    dossierSlug: "babylon-hammurabi-1750bce",
  },
  {
    id: "cma-1916.2002",
    provider: "cma",
    objectId: "1916.2002",
    vaultKey: "cma:1916.2002",
    kind: "ceramics",
    title: "Mycenaean Miniature Stirrup Jar",
    creatorOrCulture: "Aegean, Mycenaean",
    dateLabel: "c. 1350–1300 BCE",
    yearSpan: [-1350, -1300],
    focalYear: -1325,
    placeName: "Mycenae / Aegean",
    coords: [22.756, 37.731],
    region: "west-asia-north-africa",
    medium: "Painted terracotta",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1916.2002",
    description:
      "Late Bronze Age Mycenaean stirrup jar used to ship perfumed olive oil across the Eastern Mediterranean prior to the 1177 BCE collapse.",
    dossierSlug: "bronze-age-collapse-1177bce",
  },
  {
    id: "cma-1943.279",
    provider: "cma",
    objectId: "1943.279",
    vaultKey: "cma:1943.279",
    kind: "sculpture",
    title: "Persepolis Relief of a Royal Guardsman",
    creatorOrCulture: "Iran, Achaemenid period, Persepolis",
    dateLabel: "486–465 BCE",
    yearSpan: [-486, -465],
    focalYear: -475,
    placeName: "Persepolis",
    coords: [52.891, 29.935],
    region: "west-asia-north-africa",
    medium: "Limestone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1943.279",
    description:
      "Carved limestone procession relief from the Achaemenid ceremonial capital at Persepolis.",
    dossierSlug: "persepolis-cyrus-539bce",
    entitySlug: "persepolis-complex",
  },
  {
    id: "cma-1961.199",
    provider: "cma",
    objectId: "1961.199",
    vaultKey: "cma:1961.199",
    kind: "artwork",
    title: "Achaemenid Gold Ibex-Head Ornament",
    creatorOrCulture: "Iran, Achaemenid period",
    dateLabel: "c. 525–450 BCE",
    yearSpan: [-525, -450],
    focalYear: -490,
    placeName: "Iran / Persepolis",
    coords: [52.891, 29.935],
    region: "west-asia-north-africa",
    medium: "Gold",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1961.199",
    description:
      "Chased Achaemenid gold ibex-head appliqué exemplifying imperial Persian metalwork across the satrapies.",
    dossierSlug: "persepolis-cyrus-539bce",
  },
  {
    id: "met-245577",
    provider: "met",
    objectId: "245577",
    vaultKey: "met:245577",
    kind: "ceramics",
    title: "Ptolemaic Alexandria Hadra Hydria",
    creatorOrCulture: "Greek, Ptolemaic, Alexandria",
    dateLabel: "c. 225–200 BCE",
    yearSpan: [-225, -200],
    focalYear: -220,
    placeName: "Alexandria",
    coords: [29.92, 31.2],
    region: "west-asia-north-africa",
    medium: "Terracotta",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/245577",
    description:
      "Inscribed Ptolemaic Alexandrian water jar (hydria) contemporary with Eratosthenes and Ashoka's western envoys.",
    dossierSlug: "alexandria-maurya-250bce",
  },
  {
    id: "cma-1948.25",
    provider: "cma",
    objectId: "1948.25",
    vaultKey: "cma:1948.25",
    kind: "sculpture",
    title: "Byzantine 6th-Century Carved Altar Front",
    creatorOrCulture: "Early Byzantine, Eastern Mediterranean",
    dateLabel: "540–600 CE",
    yearSpan: [540, 600],
    focalYear: 550,
    placeName: "Constantinople / Syria",
    coords: [28.98, 41.01],
    region: "west-asia-north-africa",
    medium: "Limestone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1948.25",
    description:
      "Carved Justinianic-era ecclesiastical stone relief from the Eastern Mediterranean.",
    dossierSlug: "justinian-plague-541",
  },
  {
    id: "cma-1965.551",
    provider: "cma",
    objectId: "1965.551",
    vaultKey: "cma:1965.551",
    kind: "artwork",
    title: "Byzantine Gold & Enamel Chrismon",
    creatorOrCulture: "Byzantine",
    dateLabel: "500–599 CE",
    yearSpan: [500, 599],
    focalYear: 545,
    placeName: "Constantinople",
    coords: [28.98, 41.01],
    region: "west-asia-north-africa",
    medium: "Gold and enamel",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1965.551",
    description:
      "Sixth-century Byzantine goldwork bearing the Christogram monogram from the reign of Emperor Justinian I.",
    dossierSlug: "justinian-plague-541",
  },
  {
    id: "cma-1969.38",
    provider: "cma",
    objectId: "1969.38",
    vaultKey: "cma:1969.38",
    kind: "textile",
    title: "Early Abbasid Woven Silk & Linen Segmentum",
    creatorOrCulture: "Early Islamic / Abbasid sphere",
    dateLabel: "750–799 CE",
    yearSpan: [750, 799],
    focalYear: 786,
    placeName: "Baghdad / Egypt",
    coords: [44.4, 33.34],
    region: "west-asia-north-africa",
    medium: "Woven textile",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1969.38",
    description:
      "Early Abbasid woven roundel textile demonstrating the synthesis of Sasanian and Mediterranean motifs.",
    dossierSlug: "baghdad-house-of-wisdom-830",
  },
  {
    id: "cma-1928.660",
    provider: "cma",
    objectId: "1928.660",
    vaultKey: "cma:1928.660",
    kind: "ceramics",
    title: "Attic Red-Figure Lekythos: Warrior Cutting Hair",
    creatorOrCulture: "Greece, Athens, Classical period",
    dateLabel: "c. 485–465 BCE",
    yearSpan: [-485, -465],
    focalYear: -475,
    placeName: "Athens",
    coords: [23.727, 37.972],
    region: "europe",
    medium: "Terracotta, red-figure technique",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1928.660",
    description:
      "Athenian red-figure oil vessel painted during the Greco-Persian Wars, showing a citizen-hoplite preparing for battle.",
    dossierSlug: "athens-persia-480bce",
  },
  {
    id: "cma-1924.197",
    provider: "cma",
    objectId: "1924.197",
    vaultKey: "cma:1924.197",
    kind: "ceramics",
    title: "Attic Red-Figure Column Krater (Komos)",
    creatorOrCulture: "Greece, Athens, Classical period",
    dateLabel: "470–460 BCE",
    yearSpan: [-470, -460],
    focalYear: -465,
    placeName: "Athens",
    coords: [23.727, 37.972],
    region: "europe",
    medium: "Terracotta, red-figure technique",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1924.197",
    description:
      "Classical Athenian wine-mixing krater exported around the Aegean and Mediterranean in the aftermath of Salamis.",
    dossierSlug: "athens-persia-480bce",
  },
  {
    id: "cma-2021.4",
    provider: "cma",
    objectId: "2021.4",
    vaultKey: "cma:2021.4",
    kind: "sculpture",
    title: "Umayyad Córdoba Carved Marble Capital",
    creatorOrCulture: "Spain, Córdoba, Umayyad Caliphate",
    dateLabel: "960–976 CE",
    yearSpan: [960, 976],
    focalYear: 968,
    placeName: "Madinat al-Zahra / Córdoba",
    coords: [-4.779, 37.888],
    region: "europe",
    medium: "Carved marble",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2021.4",
    description:
      "Deeply undercut Umayyad marble column capital carved in the palace workshops of Madinat al-Zahra near Córdoba.",
    dossierSlug: "cordoba-al-andalus-965",
  },
  {
    id: "cma-1977.188",
    provider: "cma",
    objectId: "1977.188",
    vaultKey: "cma:1977.188",
    kind: "textile",
    title: "Tiraz Textile of Caliph 'Abd al-Rahman III",
    creatorOrCulture: "Spain, Córdoba, Umayyad Caliphate",
    dateLabel: "941–942 CE",
    yearSpan: [941, 942],
    focalYear: 942,
    placeName: "Córdoba",
    coords: [-4.779, 37.888],
    region: "europe",
    medium: "Linen and silk tapestry weave",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1977.188",
    description:
      "Dated royal Umayyad tiraz silk bearing Arabic inscription for Caliph 'Abd al-Rahman III, preserved in a Castilian cathedral reliquary.",
    dossierSlug: "cordoba-al-andalus-965",
  },
  {
    id: "cma-1977.14",
    provider: "cma",
    objectId: "1977.14",
    vaultKey: "cma:1977.14",
    kind: "textile",
    title: "Italian Silk Lampas with Dogs & Birds",
    creatorOrCulture: "Northern Italy / Venetian trade sphere",
    dateLabel: "1350–1400",
    yearSpan: [1350, 1400],
    focalYear: 1375,
    placeName: "Venice / Northern Italy",
    coords: [12.33, 45.44],
    region: "europe",
    medium: "Silk and gilded membrane thread lampas",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1977.14",
    description:
      "Fourteenth-century Italian luxury lampas weave uniting Tartar-inspired animal motifs with Mediterranean silk loom craft.",
    dossierSlug: "venice-alexandria-1295",
  },
  {
    id: "met-359215",
    provider: "met",
    objectId: "359215",
    vaultKey: "met:359215",
    kind: "artwork",
    title: "Fourteenth-Century Italian Head of a Bearded Man",
    creatorOrCulture: "Italian, late 14th century",
    dateLabel: "1360–1380",
    yearSpan: [1360, 1380],
    focalYear: 1370,
    placeName: "Florence / Tuscany",
    coords: [11.255, 43.77],
    region: "europe",
    medium: "Metalpoint on prepared paper",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/359215",
    description:
      "Trecento Italian silverpoint drawing created in the generation immediately following the 1348 Black Death.",
    dossierSlug: "black-death-1348",
  },
  {
    id: "cma-1968.261",
    provider: "cma",
    objectId: "1968.261",
    vaultKey: "cma:1968.261",
    kind: "manuscript",
    title: "Leaf from the 42-Line Gutenberg Bible",
    creatorOrCulture: "Johannes Gutenberg workshop, Mainz",
    dateLabel: "c. 1450–1455",
    yearSpan: [1450, 1455],
    focalYear: 1453,
    placeName: "Mainz",
    coords: [8.27, 50.0],
    region: "europe",
    medium: "Movable-type letterpress ink on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1968.261",
    description:
      "Original printed leaf from Gutenberg's 42-line movable-type workshop in Mainz, contemporary with 1453.",
    dossierSlug: "year-1453",
  },
  {
    id: "cma-2016.32",
    provider: "cma",
    objectId: "2016.32",
    vaultKey: "cma:2016.32",
    kind: "artwork",
    title: "Novgorod Icon of the New Testament Trinity",
    creatorOrCulture: "Russia, Novgorod school",
    dateLabel: "c. 1445–1455",
    yearSpan: [1445, 1455],
    focalYear: 1450,
    placeName: "Novgorod",
    coords: [31.275, 58.525],
    region: "europe",
    medium: "Tempera and gold leaf on wood panel",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2016.32",
    description:
      "Mid-15th-century Orthodox panel painting created on the eve of Constantinople's 1453 fall.",
    dossierSlug: "year-1453",
  },
  {
    id: "met-204716",
    provider: "met",
    objectId: "204716",
    vaultKey: "met:204716",
    kind: "ceramics",
    title: "Tin-Glazed Dish with Armillary Sphere",
    creatorOrCulture: "Iberian / Portuguese royal commission",
    dateLabel: "c. 1515–1545",
    yearSpan: [1515, 1545],
    focalYear: 1543,
    placeName: "Lisbon / Valencia",
    coords: [-9.14, 38.72],
    region: "europe",
    medium: "Tin-glazed earthenware",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/204716",
    description:
      "Renaissance ceramic charger emblazoned with a maritime armillary sphere, emblem of celestial navigation in 1543.",
    dossierSlug: "year-1543",
  },
  {
    id: "met-366537",
    provider: "met",
    objectId: "366537",
    vaultKey: "met:366537",
    kind: "artwork",
    title: "Woman Examining an Armillary Sphere",
    creatorOrCulture: "16th-century European printmaker",
    dateLabel: "16th century",
    yearSpan: [1500, 1599],
    focalYear: 1550,
    placeName: "Antwerp / Nuremberg",
    coords: [11.08, 49.45],
    region: "europe",
    medium: "Engraving",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/366537",
    description:
      "Sixteenth-century engraving celebrating astronomical geometry and celestial globes in the age of Copernicus.",
    dossierSlug: "year-1543",
  },
  {
    id: "cma-1964.285",
    provider: "cma",
    objectId: "1964.285",
    vaultKey: "cma:1964.285",
    kind: "artwork",
    title: "Portrait of a Child (Anton Peschka Jr.)",
    creatorOrCulture: "Anton Peschka (Vienna)",
    dateLabel: "1916",
    yearSpan: [1916, 1916],
    focalYear: 1916,
    placeName: "Vienna",
    coords: [16.37, 48.21],
    region: "europe",
    medium: "Oil on canvas",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1964.285",
    description:
      "Wartime Viennese portrait painted on the threshold of the 1918–19 influenza pandemic in Central Europe.",
    dossierSlug: "world-1918-influenza",
  },
  {
    id: "cma-1967.243",
    provider: "cma",
    objectId: "1967.243",
    vaultKey: "cma:1967.243",
    kind: "mint",
    title: "Magadha Silver Punch-Marked Coin",
    creatorOrCulture: "India, Magadha / early Maurya",
    dateLabel: "400–300 BCE",
    yearSpan: [-400, -300],
    focalYear: -350,
    placeName: "Magadha / Rajgir",
    coords: [85.42, 25.02],
    region: "south-asia",
    medium: "Silver karshapana",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1967.243",
    description:
      "Early Gangetic silver punch-marked karshapana coin circulating along the northern Uttarapatha trade corridor.",
    dossierSlug: "magadha-axial-500bce",
  },
  {
    id: "cma-1977.36",
    provider: "cma",
    objectId: "1977.36",
    vaultKey: "cma:1977.36",
    kind: "sculpture",
    title: "Mauryan Carved Stone Ringstone",
    creatorOrCulture: "India, Mauryan period",
    dateLabel: "300–200 BCE",
    yearSpan: [-300, -200],
    focalYear: -250,
    placeName: "Pataliputra / North India",
    coords: [85.14, 25.61],
    region: "south-asia",
    medium: "Steatite / soapstone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1977.36",
    description:
      "Finely incised Mauryan ritual ringstone carved in polished stone from the Gangetic basin.",
    dossierSlug: "alexandria-maurya-250bce",
  },
  {
    id: "cma-1972.43",
    provider: "cma",
    objectId: "1972.43",
    vaultKey: "cma:1972.43",
    kind: "sculpture",
    title: "Gandhara Kushan Standing Buddha",
    creatorOrCulture: "Gandhara, Kushan Empire",
    dateLabel: "150–200 CE",
    yearSpan: [150, 200],
    focalYear: 165,
    placeName: "Gandhara / Peshawar",
    coords: [71.52, 34.01],
    region: "south-asia",
    medium: "Gray schist",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1972.43",
    description:
      "Kushan-period Gandharan schist Buddha fusing South Asian iconography with Mediterranean draped folds.",
    dossierSlug: "rome-kushan-han-150",
  },
  {
    id: "cma-1965.476",
    provider: "cma",
    objectId: "1965.476",
    vaultKey: "cma:1965.476",
    kind: "sculpture",
    title: "Gandhara Kushan Bodhisattva",
    creatorOrCulture: "Gandhara, Kushan Empire",
    dateLabel: "175–199 CE",
    yearSpan: [175, 199],
    focalYear: 180,
    placeName: "Taxila / Gandhara",
    coords: [72.815, 33.746],
    region: "south-asia",
    medium: "Gray schist",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1965.476",
    description:
      "Bejeweled Gandharan bodhisattva carved at the height of Kushan Silk Road patronage.",
    dossierSlug: "rome-kushan-han-150",
  },
  {
    id: "cma-1973.214",
    provider: "cma",
    objectId: "1973.214",
    vaultKey: "cma:1973.214",
    kind: "sculpture",
    title: "Gupta-Era Seated Buddha",
    creatorOrCulture: "North India, Gupta period",
    dateLabel: "400–430 CE",
    yearSpan: [400, 430],
    focalYear: 420,
    placeName: "Bihar / North India",
    coords: [85.44, 25.14],
    region: "south-asia",
    medium: "Sandstone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1973.214",
    description:
      "Early 5th-century Gupta sandstone Buddha contemporary with Kumaragupta I and Faxian's visit to Magadha.",
    dossierSlug: "nalanda-gupta-420",
  },
  {
    id: "cma-1963.504",
    provider: "cma",
    objectId: "1963.504",
    vaultKey: "cma:1963.504",
    kind: "sculpture",
    title: "Gupta Sandstone Head of Buddha",
    creatorOrCulture: "North India, Gupta period",
    dateLabel: "5th century CE",
    yearSpan: [400, 499],
    focalYear: 440,
    placeName: "Sarnath / Bihar",
    coords: [83.02, 25.38],
    region: "south-asia",
    medium: "Chunar sandstone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1963.504",
    description:
      "Classical Gupta sandstone sculpture exemplifying the serene aesthetic associated with Sarnath and Nalanda.",
    dossierSlug: "nalanda-gupta-420",
  },
  {
    id: "met-30169",
    provider: "met",
    objectId: "30169",
    vaultKey: "met:30169",
    kind: "arms",
    title: "Sikh Steel Quoit (Chakram)",
    creatorOrCulture: "Indian, Sikh (Punjab)",
    dateLabel: "18th–19th century",
    yearSpan: [1701, 1900],
    focalYear: 1760,
    placeName: "Amritsar / Punjab",
    coords: [74.88, 31.62],
    region: "south-asia",
    medium: "Steel, gold",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/30169",
    description:
      "Gold-koftgari inlaid Sikh steel throwing quoit (chakram) emblem of the Khalsa martial tradition.",
    dossierSlug: "amritsar-dara-shikoh-1708",
  },
  {
    id: "cma-1925.1338",
    provider: "cma",
    objectId: "1925.1338",
    vaultKey: "cma:1925.1338",
    kind: "artwork",
    title: "Portrait of Raja Gulab Singh of Jammu",
    creatorOrCulture: "North India, Pahari / Punjab Hills",
    dateLabel: "1825–1845",
    yearSpan: [1825, 1845],
    focalYear: 1835,
    placeName: "Jammu / North India",
    coords: [77.23, 28.65],
    region: "south-asia",
    medium: "Opaque watercolor and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1925.1338",
    description:
      "Mid-19th-century North Indian court miniature depicting Raja Gulab Singh (1792–1857).",
    dossierSlug: "year-1857",
  },
  {
    id: "cma-1916.439",
    provider: "cma",
    objectId: "1916.439",
    vaultKey: "cma:1916.439",
    kind: "artwork",
    title: "North Indian Engraved Brass Inkstand",
    creatorOrCulture: "India, 18th–19th century",
    dateLabel: "1750–1915",
    yearSpan: [1750, 1915],
    focalYear: 1850,
    placeName: "Lucknow / Delhi",
    coords: [80.95, 26.85],
    region: "south-asia",
    medium: "Engraved brass",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1916.439",
    description:
      "Calligrapher's brass pen-case and inkstand (qalamdan) from 19th-century North India.",
    dossierSlug: "year-1857",
  },
  {
    id: "met-386528",
    provider: "met",
    objectId: "386528",
    vaultKey: "met:386528",
    kind: "artwork",
    title: "Our Quarters, Calcutta (1875)",
    creatorOrCulture: "Calcutta colonial print",
    dateLabel: "1875",
    yearSpan: [1875, 1875],
    focalYear: 1875,
    placeName: "Kolkata (Calcutta)",
    coords: [88.36, 22.57],
    region: "south-asia",
    medium: "Lithograph",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/386528",
    description:
      "Late 19th-century view of Calcutta's residential streets during the urban boom of the Bengal Renaissance.",
    dossierSlug: "bengal-cosmopolis-1913",
  },
  {
    id: "cma-1974.73",
    provider: "cma",
    objectId: "1974.73",
    vaultKey: "cma:1974.73",
    kind: "sculpture",
    title: "Eastern Zhou Bronze Ritual Vessel (Gui)",
    creatorOrCulture: "China, Eastern Zhou dynasty",
    dateLabel: "600–500 BCE",
    yearSpan: [-600, -500],
    focalYear: -550,
    placeName: "Luoyang / Central Plain",
    coords: [112.45, 34.62],
    region: "east-asia",
    medium: "Cast bronze",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1974.73",
    description:
      "Piece-mold cast Eastern Zhou ritual food vessel (gui) from the Spring and Autumn period.",
    dossierSlug: "zhou-iron-chariots-650bce",
  },
  {
    id: "cma-1962.44",
    provider: "cma",
    objectId: "1962.44",
    vaultKey: "cma:1962.44",
    kind: "sculpture",
    title: "Eastern Zhou Bronze Chime Bell (Bo Zhong)",
    creatorOrCulture: "China, Eastern Zhou dynasty",
    dateLabel: "499–475 BCE",
    yearSpan: [-499, -475],
    focalYear: -487,
    placeName: "Luoyang / Qi",
    coords: [118.3, 36.8],
    region: "east-asia",
    medium: "Cast bronze",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1962.44",
    description:
      "Acoustically tuned Eastern Zhou bronze bell reflecting ritual music and state metallurgy.",
    dossierSlug: "zhou-iron-chariots-650bce",
  },
  {
    id: "cma-1994.203",
    provider: "cma",
    objectId: "1994.203",
    vaultKey: "cma:1994.203",
    kind: "sculpture",
    title: "Western Han Gilt-Bronze Bear Mat Weight",
    creatorOrCulture: "China, Western Han dynasty",
    dateLabel: "202 BCE – 9 CE",
    yearSpan: [-202, 9],
    focalYear: -120,
    placeName: "Chang'an",
    coords: [108.94, 34.34],
    region: "east-asia",
    medium: "Gilt bronze inlaid with turquoise",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1994.203",
    description:
      "Western Han aristocratic bronze mat weight crafted in the era of Emperor Wu and Zhang Qian's western mission.",
    dossierSlug: "changan-silk-road-126bce",
  },
  {
    id: "cma-1925.135",
    provider: "cma",
    objectId: "1925.135",
    vaultKey: "cma:1925.135",
    kind: "ceramics",
    title: "Western Han Relief: Rider & Tiger",
    creatorOrCulture: "China, Western Han dynasty",
    dateLabel: "100–1 BCE",
    yearSpan: [-100, -1],
    focalYear: -50,
    placeName: "Chang'an / Henan",
    coords: [108.94, 34.34],
    region: "east-asia",
    medium: "Earthenware",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1925.135",
    description:
      "Western Han stamped architectural ceramic panel depicting mounted steppe-style archery.",
    dossierSlug: "changan-silk-road-126bce",
  },
  {
    id: "cma-1955.295",
    provider: "cma",
    objectId: "1955.295",
    vaultKey: "cma:1955.295",
    kind: "ceramics",
    title: "Tang Sancai Glazed Ceramic Horse",
    creatorOrCulture: "China, Tang dynasty",
    dateLabel: "675–800 CE",
    yearSpan: [675, 800],
    focalYear: 740,
    placeName: "Chang'an / Luoyang",
    coords: [108.94, 34.34],
    region: "east-asia",
    medium: "Earthenware with three-color (sancai) lead glaze",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1955.295",
    description:
      "High Tang lead-glazed Fergana-bred funerary horse symbolizing Silk Road cavalry and cobalt imports.",
    dossierSlug: "changan-sogdiana-750",
  },
  {
    id: "cma-2000.118.1",
    provider: "cma",
    objectId: "2000.118.1",
    vaultKey: "cma:2000.118.1",
    kind: "ceramics",
    title: "Tang Glazed Tomb Guardian Figure",
    creatorOrCulture: "China, Tang dynasty",
    dateLabel: "700–725 CE",
    yearSpan: [700, 725],
    focalYear: 715,
    placeName: "Chang'an",
    coords: [108.94, 34.34],
    region: "east-asia",
    medium: "Sancai glazed earthenware",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2000.118.1",
    description:
      "High Tang tomb guardian blending Central Asian iconography with Chang'an kiln craftsmanship.",
    dossierSlug: "changan-sogdiana-750",
  },
  {
    id: "cma-1974.72",
    provider: "cma",
    objectId: "1974.72",
    vaultKey: "cma:1974.72",
    kind: "artwork",
    title: "Ming Carved Lacquer: Gathering at Lanting",
    creatorOrCulture: "China, Ming dynasty",
    dateLabel: "15th–16th century",
    yearSpan: [1400, 1599],
    focalYear: 1460,
    placeName: "Beijing / Ryukyu trade",
    coords: [116.4, 39.9],
    region: "east-asia",
    medium: "Carved red lacquer over wood",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1974.72",
    description:
      "Ming dynasty carved red lacquer vessel exemplifying luxury diplomatic gifts carried by Ming–Ryukyu tribute fleets.",
    dossierSlug: "ryukyu-ming-1453",
  },
  {
    id: "cma-1964.213",
    provider: "cma",
    objectId: "1964.213",
    vaultKey: "cma:1964.213",
    kind: "ceramics",
    title: "Kangxi Famille Verte Porcelain Dish",
    creatorOrCulture: "China, Qing dynasty, Kangxi reign",
    dateLabel: "1662–1722",
    yearSpan: [1662, 1722],
    focalYear: 1680,
    placeName: "Jingdezhen / Beijing",
    coords: [116.4, 39.9],
    region: "east-asia",
    medium: "Porcelain with overglaze enamels",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1964.213",
    description:
      "Imperial Kangxi-period porcelain dish crafted during the zenith of Qing court astronomy and European trade.",
    dossierSlug: "beijing-jesuit-observatory-1674",
  },
  {
    id: "met-264743",
    provider: "met",
    objectId: "264743",
    vaultKey: "met:264743",
    kind: "artwork",
    title: "Mutsuhito, The Meiji Emperor (1873 Portrait)",
    creatorOrCulture: "Uchida Kuichi (Tokyo)",
    dateLabel: "1873",
    yearSpan: [1873, 1873],
    focalYear: 1873,
    placeName: "Tokyo",
    coords: [139.75, 35.68],
    region: "east-asia",
    medium: "Albumen silver print",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/264743",
    description:
      "Iconic 1873 photographic portrait of Emperor Meiji taken in Tokyo during the Iwakura Mission era.",
    dossierSlug: "meiji-tokyo-1871",
  },
  {
    id: "met-55232",
    provider: "met",
    objectId: "55232",
    vaultKey: "met:55232",
    kind: "artwork",
    title: "Woodblock Triptych: Issuing the Meiji Constitution",
    creatorOrCulture: "Yōshū Chikanobu (Japan)",
    dateLabel: "1889",
    yearSpan: [1889, 1889],
    focalYear: 1889,
    placeName: "Tokyo",
    coords: [139.75, 35.68],
    region: "east-asia",
    medium: "Polychrome woodblock print (nishiki-e)",
    repository: "The Metropolitan Museum of Art",
    museumUrl: "https://www.metmuseum.org/art/collection/search/55232",
    description:
      "Meiji-era color woodblock triptych depicting the constitutional transformation of the imperial state in Tokyo.",
    dossierSlug: "meiji-tokyo-1871",
  },
  {
    id: "cma-1915.589",
    provider: "cma",
    objectId: "1915.589",
    vaultKey: "cma:1915.589",
    kind: "ceramics",
    title: "Ilkhanid Lajvardina Bowl with Flying Birds",
    creatorOrCulture: "Iran, Ilkhanid Mongol period",
    dateLabel: "1280–1400",
    yearSpan: [1280, 1400],
    focalYear: 1320,
    placeName: "Tabriz / Kashan",
    coords: [46.29, 38.08],
    region: "central-asia-steppe",
    medium: "Fritware with cobalt and gold leaf",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1915.589",
    description:
      "Pax Mongolica ceramic bowl adorned with East Asian-inspired flying cranes over cobalt glaze.",
    dossierSlug: "karakorum-pax-mongolica-1254",
  },
  {
    id: "cma-1943.658.b",
    provider: "cma",
    objectId: "1943.658.b",
    vaultKey: "cma:1943.658.b",
    kind: "manuscript",
    title: "Great Mongol Shahnama Folio: Bahram Gur",
    creatorOrCulture: "Ilkhanid court atelier, Tabriz",
    dateLabel: "c. 1330–1335",
    yearSpan: [1330, 1335],
    focalYear: 1332,
    placeName: "Tabriz",
    coords: [46.29, 38.08],
    region: "central-asia-steppe",
    medium: "Ink, opaque watercolor, and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1943.658.b",
    description:
      "Illustrated folio from the Ilkhanid Great Mongol Shahnama, landmark fusion of Persian epic and Chinese ink landscape.",
    dossierSlug: "karakorum-pax-mongolica-1254",
  },
  {
    id: "cma-1945.169",
    provider: "cma",
    objectId: "1945.169",
    vaultKey: "cma:1945.169",
    kind: "manuscript",
    title: "Timurid Shahnama Frontispiece (Right Folio)",
    creatorOrCulture: "Iran, Timurid period",
    dateLabel: "1444",
    yearSpan: [1444, 1444],
    focalYear: 1444,
    placeName: "Herat / Shiraz",
    coords: [62.2, 34.34],
    region: "central-asia-steppe",
    medium: "Opaque watercolor, ink, and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1945.169",
    description:
      "Dated 1444 Timurid royal manuscript painting created during the cultural golden age of Shah Rukh and Ulugh Beg.",
    dossierSlug: "samarkand-herat-1445",
  },
  {
    id: "cma-1956.10",
    provider: "cma",
    objectId: "1956.10",
    vaultKey: "cma:1956.10",
    kind: "manuscript",
    title: "Timurid Shahnama Frontispiece (Left Folio)",
    creatorOrCulture: "Iran, Timurid period",
    dateLabel: "1444",
    yearSpan: [1444, 1444],
    focalYear: 1444,
    placeName: "Herat / Shiraz",
    coords: [62.2, 34.34],
    region: "central-asia-steppe",
    medium: "Opaque watercolor, ink, and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1956.10",
    description:
      "Companion 1444 Timurid frontispiece folio depicting court musicians, scribes, and attendants in a garden landscape.",
    dossierSlug: "samarkand-herat-1445",
  },
  {
    id: "cma-1926.533",
    provider: "cma",
    objectId: "1926.533",
    vaultKey: "cma:1926.533",
    kind: "textile",
    title: "Safavid Royal Silk & Metal-Thread Carpet",
    creatorOrCulture: "Iran, Safavid period, Isfahan / Kashan",
    dateLabel: "1600–1625",
    yearSpan: [1600, 1625],
    focalYear: 1615,
    placeName: "Isfahan",
    coords: [51.67, 32.65],
    region: "central-asia-steppe",
    medium: "Silk and silver-gilt thread",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1926.533",
    description:
      "So-called Polonaise silk-and-metallic carpet woven in Shah Abbas's Safavid workshops for European and Asian diplomatic export.",
    dossierSlug: "isfahan-silk-1615",
  },
  {
    id: "cma-1944.494.b",
    provider: "cma",
    objectId: "1944.494.b",
    vaultKey: "cma:1944.494.b",
    kind: "artwork",
    title: "Safavid Isfahan Album Page: Sleeping Youth",
    creatorOrCulture: "Iran, Safavid period (Isfahan)",
    dateLabel: "1600–1625",
    yearSpan: [1600, 1625],
    focalYear: 1612,
    placeName: "Isfahan",
    coords: [51.67, 32.65],
    region: "central-asia-steppe",
    medium: "Ink, opaque watercolor, and gold on paper",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1944.494.b",
    description:
      "Safavid single-sheet ink-and-gold painting from Shah Abbas's cosmopolitan capital at Isfahan.",
    dossierSlug: "isfahan-silk-1615",
  },
  {
    id: "cma-1938.433",
    provider: "cma",
    objectId: "1938.433",
    vaultKey: "cma:1938.433",
    kind: "sculpture",
    title: "Khmer Bayon-Style Frieze with Apsaras",
    creatorOrCulture: "Cambodia, Angkor period, Bayon style",
    dateLabel: "c. 1175–1199",
    yearSpan: [1175, 1199],
    focalYear: 1190,
    placeName: "Angkor Thom",
    coords: [103.859, 13.441],
    region: "southeast-asia-oceania",
    medium: "Sandstone",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1938.433",
    description:
      "Carved Bayon-style Angkor sandstone architectural frieze dating directly to Jayavarman VII's reign.",
    dossierSlug: "angkor-khmer-1190",
  },
  {
    id: "cma-2011.142",
    provider: "cma",
    objectId: "2011.142",
    vaultKey: "cma:2011.142",
    kind: "sculpture",
    title: "Khmer Bronze Palanquin Hooks & Rings",
    creatorOrCulture: "Cambodia, Angkor Wat–Bayon transition",
    dateLabel: "1100–1175",
    yearSpan: [1100, 1175],
    focalYear: 1150,
    placeName: "Angkor",
    coords: [103.867, 13.412],
    region: "southeast-asia-oceania",
    medium: "Cast bronze",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/2011.142",
    description:
      "Lost-wax cast Khmer bronze processional palanquin fittings from 12th-century Angkor.",
    dossierSlug: "angkor-khmer-1190",
  },
  {
    id: "cma-1917.27",
    provider: "cma",
    objectId: "1917.27",
    vaultKey: "cma:1917.27",
    kind: "textile",
    title: "Indonesian Batik Sarong",
    creatorOrCulture: "Indonesia, Java",
    dateLabel: "1900–1915",
    yearSpan: [1900, 1915],
    focalYear: 1910,
    placeName: "Java / Bandung",
    coords: [107.61, -6.91],
    region: "southeast-asia-oceania",
    medium: "Wax-resist dyed cotton (batik)",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1917.27",
    description:
      "Javanese batik cotton textile from the early 20th-century Indonesian cultural and nationalist awakening.",
    dossierSlug: "bandung-decolonization-1955",
  },
];

function resolveYearSpan(
  fallback: readonly [Year, Year],
  focalYear: Year,
  beginYear: Year | undefined,
  endYear: Year | undefined,
): [Year, Year] {
  if (beginYear !== undefined && endYear !== undefined) {
    return beginYear <= endYear ? [beginYear, endYear] : [endYear, beginYear];
  }
  if (beginYear !== undefined) {
    return [beginYear, beginYear <= focalYear ? focalYear : beginYear];
  }
  if (endYear !== undefined) {
    return [focalYear <= endYear ? focalYear : endYear, endYear];
  }
  return [fallback[0], fallback[1]];
}

interface ArtifactPatch {
  creatorOrCulture?: string | undefined;
  dateLabel?: string | undefined;
  yearSpan?: [Year, Year] | undefined;
  origin?: { name: string; coords: Coords } | undefined;
  medium?: string | undefined;
  repository?: string | undefined;
  museumUrl?: string | undefined;
  media?: MediaAsset | undefined;
  description?: string | undefined;
  qid?: Qid | undefined;
}

function buildMuseumArtifact(
  spec: MuseumArtifactSpec,
  citationId: string,
  patch: ArtifactPatch = {},
): MuseumArtifact {
  const qid = patch.qid ?? spec.qid;
  return MuseumArtifactSchema.parse({
    id: spec.id,
    provider: spec.provider,
    objectId: spec.objectId,
    kind: spec.kind,
    title: spec.title,
    creatorOrCulture: patch.creatorOrCulture ?? spec.creatorOrCulture,
    dateLabel: patch.dateLabel ?? spec.dateLabel,
    yearSpan: patch.yearSpan ?? [spec.yearSpan[0], spec.yearSpan[1]],
    focalYear: spec.focalYear,
    origin: patch.origin ?? { name: spec.placeName, coords: spec.coords },
    region: spec.region,
    medium: patch.medium ?? spec.medium,
    repository: patch.repository ?? spec.repository,
    museumUrl: patch.museumUrl ?? spec.museumUrl,
    ...(patch.media !== undefined ? { media: patch.media } : {}),
    description: patch.description ?? spec.description,
    ...(spec.dossierSlug !== undefined ? { dossierSlug: spec.dossierSlug } : {}),
    ...(spec.entitySlug !== undefined ? { entitySlug: spec.entitySlug } : {}),
    ...(qid !== undefined ? { qid } : {}),
    citationId,
  });
}

function hydrateNomismaArtifact(
  spec: MuseumArtifactSpec,
  raw: unknown,
  citationId: string,
): MuseumArtifact {
  const parsed = raw !== undefined ? parseNomismaJsonLd(raw, spec.objectId) : undefined;
  if (!parsed?.ok) return buildMuseumArtifact(spec, citationId);
  return buildMuseumArtifact(spec, citationId, {
    yearSpan: resolveYearSpan(spec.yearSpan, spec.focalYear, undefined, parsed.closingYear),
    origin: { name: parsed.label, coords: parsed.coords },
    museumUrl: parsed.museumUrl,
    description: parsed.definition,
    qid: parsed.qid,
  });
}

function parseProviderObject(provider: MuseumProvider, raw: unknown): ParsedMuseumObject {
  if (provider === "met") return parseMetObject(raw);
  if (provider === "cma") return parseCmaArtwork(raw);
  if (provider === "aic") return parseAicArtwork(raw);
  return { ok: false, reason: "Unsupported object provider" };
}

function hydrateObjectArtifact(
  spec: MuseumArtifactSpec,
  raw: unknown | undefined,
  citationId: string,
): MuseumArtifact {
  const parsed = raw !== undefined ? parseProviderObject(spec.provider, raw) : undefined;
  if (!parsed?.ok) return buildMuseumArtifact(spec, citationId);
  return buildMuseumArtifact(spec, citationId, {
    creatorOrCulture: parsed.culture,
    dateLabel: parsed.dateLabel,
    yearSpan: resolveYearSpan(spec.yearSpan, spec.focalYear, parsed.beginYear, parsed.endYear),
    medium: parsed.medium,
    repository: parsed.repository,
    museumUrl: parsed.museumUrl,
    media: { ...parsed.media, alt: `${spec.title} (${parsed.dateLabel})` },
  });
}

function safeParseJsonBytes(bytes: Uint8Array): unknown | undefined {
  try {
    return JSON.parse(DECODER.decode(bytes));
  } catch {
    return undefined;
  }
}

export async function resolvePinnedMuseumArtifacts(vault: Vault | null): Promise<{
  artifacts: MuseumArtifact[];
  byId: Map<string, MuseumArtifact>;
  sources: SourceCitation[];
}> {
  const artifacts: MuseumArtifact[] = [];
  const usedProviders = new Set<MuseumProvider>();

  for (const spec of MUSEUM_ARTIFACT_SPECS) {
    usedProviders.add(spec.provider);
    const citationId = MUSEUM_CITATIONS[spec.provider].id;
    const hit = vault ? await vault.get("museum-cc0", spec.vaultKey) : undefined;
    const raw = hit?.status === "hit" ? safeParseJsonBytes(hit.bytes) : undefined;
    const item =
      spec.provider === "nomisma"
        ? hydrateNomismaArtifact(spec, raw, citationId)
        : hydrateObjectArtifact(spec, raw, citationId);
    artifacts.push(item);
  }

  const byId = new Map(artifacts.map((a) => [a.id, a]));
  const sources = [...usedProviders].map((p) => MUSEUM_CITATIONS[p]);
  return { artifacts, byId, sources };
}

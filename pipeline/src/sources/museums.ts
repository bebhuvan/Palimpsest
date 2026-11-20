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
    dossierSlug: "muziris-red-sea-60",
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
    id: "cma-1980.82",
    provider: "cma",
    objectId: "1980.82",
    vaultKey: "cma:1980.82",
    kind: "ceramics",
    title: "Ryukyu Namban Ware Sake Flask",
    creatorOrCulture: "Ryukyu Kingdom / Okinawa",
    dateLabel: "1700s",
    yearSpan: [1700, 1799],
    focalYear: 1720,
    placeName: "Okinawa",
    coords: [127.68, 26.21],
    region: "east-asia",
    medium: "Ryukyu Namban Ware: stoneware",
    repository: "The Cleveland Museum of Art",
    museumUrl: "https://clevelandart.org/art/1980.82",
    description:
      "Unglazed Okinawan stoneware bottle reflecting Ryukyu's maritime ceramic lineages linking Southeast Asia and Japan.",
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
    dossierSlug: "samarkand-herat-1445",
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
    dossierSlug: "muziris-red-sea-60",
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

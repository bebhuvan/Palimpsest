import type {
  ArchivalTable,
  ArcKind,
  Coords,
  DossierFacet,
  MapLens,
  Qid,
  SourceCitation,
  WorldRegion,
  Year,
} from "@palimpsest/schema";

interface CoreArcSpec {
  id: string;
  kind: ArcKind;
  lenses: readonly MapLens[];
  from: readonly [string, Coords];
  to: readonly [string, Coords];
  /** When it happened, if narrower than the dossier and not said in the label. */
  yearSpan?: readonly [Year, Year];
  label: string;
  summary: string;
  dossierSlug?: string;
}

interface CoreBeaconSpec {
  id: string;
  title: string;
  placeLabel: string;
  hook: string;
  lenses: readonly MapLens[];
  coords?: Coords;
}

interface CoreRulerSpec {
  id?: string;
  name: string;
  role: string;
  reignLabel: string;
  startYear: Year;
  endYear: Year;
  parentIds?: readonly string[];
  edgeKind?: "parent" | "sibling" | "consort" | "predecessor" | "usurper";
  qid?: Qid;
  highlight?: boolean;
  blurb: string;
}

interface CoreContemporarySpec {
  name: string;
  role: string;
  place: string;
  region: WorldRegion;
  birthYear: Year;
  deathYear: Year;
  qid?: Qid;
  blurb: string;
}

export interface CoreEntitySpec {
  slug: string;
  qid: Qid;
  wpTitle: string;
  kind: "person" | "event" | "work" | "artifact";
  facet: DossierFacet;
  region?: WorldRegion;
  name: string;
  subtitle: string;
  dateLabel: string;
  shortBlurb: string;
  longBlurb: string;
  coords?: Coords;
  facts: readonly [string, string][];
  relatedSlugs: readonly string[];
}

export interface CoreVoiceSpec {
  archive: "wikisource" | "paper-lanterns" | "akshara";
  title: string;
  author: string;
  recipient?: string;
  dateline: string;
  year: Year;
  origin: readonly [string, Coords];
  destination?: readonly [string, Coords];
  wikisourceTitle?: string;
  wikisourceKeyword?: string;
  wikisourceMaxChars?: number;
  wikisourceMinChars?: number;
  citationId?: string;
  fallbackExcerpt: string;
  editorialContext: string;
}

export interface CoreDossierSpec {
  slug: string;
  kind: "place" | "year";
  title: string;
  subtitle: string;
  eraLabel: string;
  focalYear: Year;
  yearSpan: readonly [Year, Year];
  region: WorldRegion;
  coords: Coords;
  zoom: number;
  primaryQid: Qid;
  wpTitle: string;
  headline: string;
  paragraphs: readonly [string, string];
  watchFor: readonly [string, string];
  arcs: readonly CoreArcSpec[];
  beacons: readonly CoreBeaconSpec[];
  lineageKind?: "dynasty" | "intellectual" | "institutional";
  hostPolitySlug?: string;
  archivalTable?: ArchivalTable;
  archivalTableSpec?: {
    bookId: string;
    tableId: string;
    title: string;
    subtitle?: string;
    citationId: string;
    columns?: readonly string[];
    skipRows?: number;
    citation?: SourceCitation;
    fallback: ArchivalTable;
  };
  rulers: readonly CoreRulerSpec[];
  contemporaries: readonly CoreContemporarySpec[];
  entities: readonly CoreEntitySpec[];
  voice?: CoreVoiceSpec;
}

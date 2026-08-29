// One definition per artifact family lives here (I4).
// Five families, ever: release, tiles, entities, place briefing, year dossier.
//
// Year dossier: the shape below is DRAFTED by the dream page (P0a ②) and freezes
// at P0a ⑤, where it becomes the Zod validator and CONTRACTS.md entry.

export type LensId =
  | "power-conflict"
  | "belief-meaning"
  | "knowledge-ideas"
  | "society-culture"
  | "exchange-movement"
  | "crisis-catastrophe";

export const LENSES: LensId[] = [
  "power-conflict",
  "belief-meaning",
  "knowledge-ideas",
  "society-culture",
  "exchange-movement",
  "crisis-catastrophe",
];

/** A named thing with its internal door target (record id; resolves to /record/<door>). */
export interface DoorRef {
  name: string;
  door: string;
}

export interface DatedDoorRef extends DoorRef {
  /** Human-readable date or date range as it should appear ("21 February", "autumn"). */
  when?: string;
  where?: string;
  note?: string;
}

/** The year dossier artifact: the /year/<year> page, assembled at build time. */
export interface YearDossier {
  year: number;
  /** Assembled from the year's top named subjects — never "assembles N records". */
  lede: { text: string; subjects: DoorRef[] };
  /** 2–4 contrast themes; juxtaposition earns the place. Each cites its records. */
  throughlines: {
    id: string;
    lens: LensId;
    title: string;
    text: string;
    cites: DoorRef[];
  }[];
  /** Rulers, wars in progress, plagues by extent, polities. */
  state: {
    rulers: { name: string; title: string; realm: string; reign: [number, number]; door: string }[];
    wars: { name: string; parties: string; status: string; door: string }[];
    plagues?: { name: string; note: string; door: string }[];
  };
  /** The register: verbatim lines grouped by lens, starred, every line with why-here. */
  register: {
    id: string;
    /** The named thing as it should be displayed ("Székesfehérvár falls") — never derived from the slug. */
    title: string;
    lens: LensId;
    text: string;
    whyHere: string;
    where?: string;
    starred?: boolean;
    door: string;
  }[];
  /** Threads out: born/died doors, mapped places, record doors. */
  threads: {
    born?: DatedDoorRef[];
    died?: DatedDoorRef[];
    places: DatedDoorRef[];
  };
}

// Sidebar at a moment: the place-briefing family's §5.1 surface (five questions),
// drafted by the dream page (P0a ③) and freezing at P0a ⑤ alongside YearDossier.
// The delta strip is a mock here — real strips compile from dated records in P2.

export type DeltaKind =
  | "polity-risen"
  | "polity-fallen"
  | "war-begun"
  | "war-ended"
  | "succession"
  | "work-completed"
  | "disaster";

export const DELTA_KINDS: DeltaKind[] = [
  "polity-risen",
  "polity-fallen",
  "war-begun",
  "war-ended",
  "succession",
  "work-completed",
  "disaster",
];

export type PresenceKind = "born" | "died" | "lived" | "worked" | "fought" | "ruled";

export const PRESENCE_KINDS: PresenceKind[] = [
  "born",
  "died",
  "lived",
  "worked",
  "fought",
  "ruled",
];

/** One change since the previous band (§5.1 Q2). The strip itself is pure assembly. */
export interface DeltaEntry {
  year: number;
  kind: DeltaKind;
  text: string;
  door?: string;
}

export interface ConstellationPerson {
  name: string;
  door: string;
  /** Human domain title; the sidebar's closed set is the fixture's own `domains` list. */
  domain: string;
  presence: PresenceKind[];
  /** One dated line: what this person is doing at the selected moment (I1). */
  blurb: string;
  /** Medallion text for the dream constellation; portraits arrive with real assets. */
  initials: string;
}

export interface ConstellationLink {
  between: [string, string];
  /** Why the line exists — a naked edge is a bare label (I1). */
  note: string;
}

export interface PlaceMomentSidebar {
  /** The place the sidebar belongs to. */
  place: DoorRef;
  /** The selected moment within the year — "29 May 1453, the morning of the fall". */
  moment: { year: number; label: string };
  lede: { text: string; subjects: DoorRef[] };
  /** Q1 — polity arcs with open or ended spans (null = still standing). */
  polityArc: {
    name: string;
    door: string;
    span: [number, number | null];
    note: string;
  }[];
  /** Q1 — rulers whose reign bars cross the moment. */
  rulers: {
    name: string;
    title: string;
    realm: string;
    reign: [number, number];
    door: string;
    note: string;
  }[];
  /** Q1 — wars in progress at the moment. */
  wars: { name: string; parties: string; status: string; begun: number; door: string }[];
  /** Q2 — what changed since the previous band (mock at P0a). */
  delta: {
    since: number;
    note: string;
    entries: DeltaEntry[];
  };
  /** Q3 — presence-based people, grouped by domain, edges only with reasons. */
  constellation: {
    domains: string[];
    people: ConstellationPerson[];
    links: ConstellationLink[];
  };
}

// Lens map snapshot: one lens's grammar applied to one static year (P0a ④), drafted
// by the dream page. Not a published artifact family — the real lens layers compile
// from entity data in P3 (§5.3); this shape freezes at ⑤ only if the owner keeps it.

/** Crisis-lens glyph classes; the symbol set a Crisis map may draw (I12). */
export type MapEventKind = "epidemic" | "famine" | "earthquake" | "eruption" | "flood" | "panic";

export const MAP_EVENT_KINDS: MapEventKind[] = [
  "epidemic",
  "famine",
  "earthquake",
  "eruption",
  "flood",
  "panic",
];

/** Wash intensity = duration: how long the land beneath had been struck as of the year. */
export type WashDepth = 1 | 2 | 3;

export const WASH_DEPTHS: WashDepth[] = [1, 2, 3];

/** One catastrophe's extent: a coarse lon/lat ring drawn with soft edges, honestly. */
export interface ExtentWash {
  id: string;
  name: string;
  /** Human phase label — "first struck 1347–48", not a false-precision date. */
  phase: string;
  depth: WashDepth;
  /** What this extent claims and how coarse it is (I1; no mapped death numbers). */
  text: string;
  /** WGS84 lon/lat ring; the renderer softens the edges. */
  ring: [number, number][];
}

/** One dated catastrophe of the snapshot year, drawn with its class's glyph. */
export interface MapEvent {
  id: string;
  kind: MapEventKind;
  name: string;
  when: string;
  /** Blurb with real content (I1). */
  text: string;
  lon: number;
  lat: number;
  door?: string;
  /** Label placement hint to avoid collisions on the static map. */
  labelSide: "left" | "right";
}

export interface LensMapSnapshot {
  lens: LensId;
  year: number;
  /** Opens the page; assembled from the year's catastrophes, never "assembles N records". */
  lede: { text: string; subjects: DoorRef[] };
  /** The density rule, stated to the reader in words. */
  legend: { washes: string; glyphs: string };
  washes: ExtentWash[];
  events: MapEvent[];
  /** Catastrophes we cannot honestly map — shown as missing, never dressed up. */
  gaps: string[];
  /** Dream-page provenance: hand-assembled, and what arrives later. */
  provenance: string;
}

import type { Coords, SourceCitation } from "@palimpsest/schema";

/** One flat colour each for the page, the sea and the land. The ink follows from the ground. */
export interface Palette {
  ground: string;
  sea: string;
  land: string;
}

export interface JourneyMark {
  name: string;
  at: Coords;
  /** `dot` is a place, `open` a place lost or silent, `sun` the coloured sun seen there. */
  kind?: "dot" | "open" | "sun";
  /** Which side of the mark its name is set on. */
  side?: "left" | "right";
}

export interface JourneyScene {
  id: string;
  when?: string;
  /** Set very large, for the few moments that carry a scene alone. */
  figure?: string;
  quote?: { text: string; original?: string; by: string };
  text: readonly string[];
  /** A quiet line on how to read the map or how sure the evidence is. */
  note?: string;
  cites: readonly string[];
  camera: {
    at: Coords /** Kilometres across the map's shorter side; the whole globe when absent. */;
    span?: number;
  };
  palette: Palette;
  marks?: readonly JourneyMark[];
  /** A front spreading from the origin, in kilometres travelled from the scene's start to its end. */
  front?: readonly [number, number];
  /** Hours after the explosion at which one instrument recorded the wave. */
  passages?: { place: string; hours: readonly number[] };
}

/** Somebody who heard the sound, and what they took it for. */
export interface HeardReport {
  place: string;
  at: Coords;
  took: string;
}

type JourneySource = Omit<SourceCitation, "source">;

export interface Journey {
  slug: string;
  title: string;
  dek: string;
  description: string;
  yearSpan: readonly [number, number];
  origin: JourneyMark;
  before: readonly JourneyScene[];
  toll: {
    total: number;
    text: string;
    after: string;
    districts: readonly { name: string; dead: number }[];
    cites: readonly string[];
  };
  after: readonly JourneyScene[];
  reports: readonly HeardReport[];
  sources: readonly JourneySource[];
  doors: readonly { href: string; kicker: string; title: string; meta: string }[];
}

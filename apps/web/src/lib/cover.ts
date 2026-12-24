/** What a story's cover draws, worked out at build time (lib/server/cover.ts). */
export type FrameName = "wide" | "tall";

export interface CoverPlace {
  x: number;
  y: number;
  focal: boolean;
  /** Its name, or null where no clear room was left for it. */
  text: { name: string; x: number; y: number; anchor: "start" | "end" | "middle" } | null;
}

/** A line, or for a crossing told in lives, one mark for each. */
export type CoverRoute = { d: string } | { marks: [number, number][] };

export interface CoverFrame {
  w: number;
  h: number;
  letter: number;
  routes: CoverRoute[];
  places: CoverPlace[];
}

export type Cover = Record<FrameName, CoverFrame>;

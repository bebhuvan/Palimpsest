/** What a side-by-side year page and the "same years, elsewhere" blocks are made of. */
import type { ArcKind, Coords, Year, WorldRegion } from "@palimpsest/schema";

export interface WorldItem {
  title: string;
  href: string;
  /** Its own date, said plainly: "1498 CE", "aged 48". */
  when: string;
  note?: string;
  /** True for the nearest thing on record when the page's own years hold nothing. */
  outside?: boolean;
}

export interface WorldRegionRow {
  region: WorldRegion;
  realms: WorldItem[];
  /** Realms on the map in this year beyond the ones named. */
  moreRealms: number;
  people: WorldItem[];
  happened: WorldItem[];
  made: WorldItem[];
  stories: WorldItem[];
  /** The nearest story in time, offered when nothing in these years has been written up. */
  nearestStory: WorldItem | null;
}

export interface WorldContact {
  id: string;
  kind: ArcKind;
  label: string;
  summary: string;
  span: string;
  from: { name: string; coords: Coords };
  to: { name: string; coords: Coords };
  href: string | null;
}

export interface WorldCity {
  name: string;
  population: number;
  sampleYear: Year;
  href: string;
}

export interface WorldYearPage {
  year: Year;
  window: [Year, Year];
  prev: Year | null;
  next: Year | null;
  /** People alive together, one from each region, with their ages. */
  ages: { name: string; href: string; age: number; circa: boolean }[];
  rows: WorldRegionRow[];
  contacts: WorldContact[];
  cities: WorldCity[];
  risen: WorldItem[];
  fallen: WorldItem[];
}

export type WorldColumn = "realms" | "people" | "happened" | "made" | "stories";
export const WORLD_COLUMNS: readonly { id: WorldColumn; label: string; question: string }[] = [
  { id: "realms", label: "Who ruled", question: "The largest realms on the map" },
  { id: "people", label: "Who was alive", question: "People in the atlas, with their ages" },
  { id: "happened", label: "What happened", question: "Wars, revolts and turning points" },
  { id: "made", label: "Made and believed", question: "Books, ideas, faiths, buildings" },
  { id: "stories", label: "Read further", question: "Places written up in full" },
];

/** Somebody alive in the same years, and how long the two lives ran side by side. */
export interface Contemporary {
  name: string;
  href: string;
  subtitle: string;
  region: WorldRegion;
  from: Year;
  to: Year;
  circa: boolean;
  /** Years both were alive; for a record that is not a life, the person's age that year. */
  shared: number | null;
}

export interface LifeMoment extends WorldItem {
  year: Year;
  age: number;
}

/** What a record's own years held elsewhere. */
export interface RecordYears {
  /** The year the comparison is made in, always inside the record's own dates. */
  year: Year;
  worldYear: Year;
  /** The life itself, when birth and death are recorded. */
  life: { from: Year; to: Year; circa: boolean } | null;
  contemporaries: Contemporary[];
  moments: LifeMoment[];
}

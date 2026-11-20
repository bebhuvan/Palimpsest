import { z } from "zod";

export const MAP_LENSES = ["realms", "exchange", "conflict", "makers", "voices"] as const;
export const MapLensSchema = z.enum(MAP_LENSES);
export type MapLens = z.infer<typeof MapLensSchema>;

export const LENS_META: Record<
  MapLens,
  { label: string; shortLabel: string; question: string; color: string }
> = {
  realms: {
    label: "Realms & Peoples",
    shortLabel: "Realms",
    question: "Who held this ground, and who lived here beyond states?",
    color: "#26547C",
  },
  exchange: {
    label: "Web of Exchange",
    shortLabel: "Exchange",
    question: "How was this place braided into the wider world?",
    color: "#1B7A6E",
  },
  conflict: {
    label: "Conflict & Shockwaves",
    shortLabel: "Conflict",
    question: "What wars, plagues, and disasters reshaped regions?",
    color: "#C83E2B",
  },
  makers: {
    label: "Makers, Science & Art",
    shortLabel: "Makers",
    question: "What was humanity building, painting, and discovering?",
    color: "#B87D1E",
  },
  voices: {
    label: "Voices & Archives",
    shortLabel: "Voices",
    question: "What did real people alive right then see, feel, and write?",
    color: "#7C3AED",
  },
};

export const DOSSIER_FACETS = [
  "rulers",
  "exchange",
  "conflict",
  "science",
  "culture",
  "voices",
] as const;
export const DossierFacetSchema = z.enum(DOSSIER_FACETS);
export type DossierFacet = z.infer<typeof DossierFacetSchema>;

export const FACET_LABELS: Record<DossierFacet, string> = {
  rulers: "Rulers & Dynasties",
  exchange: "Trade & Exchange",
  conflict: "Wars & Crises",
  science: "Science & Discovery",
  culture: "Literature & Art",
  voices: "Primary Voices",
};

export const WORLD_REGIONS = [
  "south-asia",
  "east-asia",
  "southeast-asia-oceania",
  "west-asia-north-africa",
  "africa",
  "central-asia-steppe",
  "europe",
  "americas",
] as const;
export const WorldRegionSchema = z.enum(WORLD_REGIONS);
export type WorldRegion = z.infer<typeof WorldRegionSchema>;

export const REGION_LABELS: Record<WorldRegion, string> = {
  "south-asia": "South Asia",
  "east-asia": "East Asia",
  "southeast-asia-oceania": "SE Asia & Oceania",
  "west-asia-north-africa": "West Asia & N. Africa",
  africa: "Sub-Saharan Africa",
  "central-asia-steppe": "Central Asia & Steppe",
  europe: "Europe",
  americas: "Americas",
};

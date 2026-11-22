import { z } from "zod";

export const MAP_LENSES = ["peoples", "routes", "beliefs", "shocks", "craft", "voices"] as const;
export const MapLensSchema = z.enum(MAP_LENSES);
export type MapLens = z.infer<typeof MapLensSchema>;

export interface LensConfig {
  label: string;
  shortLabel: string;
  question: string;
  color: string;
  polityOpacity: number;
  showCities: boolean;
  showPeoples: boolean;
  showDetail: boolean;
}

export const LENS_META: Record<MapLens, LensConfig> = {
  peoples: {
    label: "Crowns & Peoples",
    shortLabel: "Peoples",
    question: "Who ruled this ground, and what languages & cities thrived here?",
    color: "#26547C",
    polityOpacity: 0.36,
    showCities: true,
    showPeoples: true,
    showDetail: true,
  },
  routes: {
    label: "Trade, Crops & Routes",
    shortLabel: "Routes",
    question: "How did spices, silver, crops, and caravans braid the world together?",
    color: "#147D64",
    polityOpacity: 0.14,
    showCities: true,
    showPeoples: false,
    showDetail: true,
  },
  beliefs: {
    label: "Faiths & Scripts",
    shortLabel: "Beliefs",
    question: "How did scripts, faiths, pilgrimages, and translations cross borders?",
    color: "#B45309",
    polityOpacity: 0.16,
    showCities: false,
    showPeoples: true,
    showDetail: false,
  },
  shocks: {
    label: "Wars, Plagues & Earth",
    shortLabel: "Shocks",
    question: "What wars, sieges, plagues, and climate shocks reshaped societies?",
    color: "#C83E2B",
    polityOpacity: 0.24,
    showCities: true,
    showPeoples: false,
    showDetail: true,
  },
  craft: {
    label: "Craft, Science & Art",
    shortLabel: "Craft",
    question: "What were makers, astronomers, poets, and builders creating?",
    color: "#0F62FE",
    polityOpacity: 0.12,
    showCities: true,
    showPeoples: false,
    showDetail: true,
  },
  voices: {
    label: "Eyewitnesses",
    shortLabel: "Voices",
    question: "What did real women and men alive right then write, see, and feel?",
    color: "#7C3AED",
    polityOpacity: 0.14,
    showCities: false,
    showPeoples: false,
    showDetail: true,
  },
};

export const DOSSIER_FACETS = [
  "rulers",
  "daily-life",
  "exchange",
  "beliefs",
  "conflict",
  "earth",
  "craft",
  "voices",
] as const;
export const DossierFacetSchema = z.enum(DOSSIER_FACETS);
export type DossierFacet = z.infer<typeof DossierFacetSchema>;

export const FACET_LABELS: Record<DossierFacet, string> = {
  rulers: "Crowns & Dynasties",
  "daily-life": "Food & Daily Life",
  exchange: "Trade & Exchange",
  beliefs: "Faiths & Scripts",
  conflict: "Wars & Sieges",
  earth: "Plagues & Earth",
  craft: "Craft, Science & Art",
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

export const INSIGHT_DISCIPLINES = [
  "archaeology",
  "sky-time",
  "matter-tech",
  "ecology-body",
  "mind-cognition",
  "economy-law",
  "language-script",
  "voices-below",
] as const;
export const InsightDisciplineSchema = z.enum(INSIGHT_DISCIPLINES);
export type InsightDiscipline = z.infer<typeof InsightDisciplineSchema>;

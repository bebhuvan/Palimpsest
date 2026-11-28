import type { PdBasis } from "@palimpsest/schema";

type SourceAdapterCategory =
  | "encyclopedia"
  | "knowledge-graph"
  | "geography"
  | "archive"
  | "museum"
  | "map-overlay";

interface SourceAdapterSpec {
  id: string;
  label: string;
  category: SourceAdapterCategory;
  pdBasis: PdBasis;
  licenseLabel: string;
  vaultSource: string;
  rateLimitMs: number;
  status: "active" | "planned";
  entrypoint: string;
}

/**
 * Declarative registry of ingestion adapters under `pipeline/src/sources/`.
 * Every adapter must pass Pillar-3 license clearance (`PdBasis`) before entering Vault/compile.
 */
export const SOURCE_ADAPTERS: readonly SourceAdapterSpec[] = [
  {
    id: "wikipedia",
    label: "Wikipedia REST / Action HTML (17 languages)",
    category: "encyclopedia",
    pdBasis: "cc-by-sa",
    licenseLabel: "CC BY-SA 4.0",
    vaultSource: "wikipedia",
    rateLimitMs: 120,
    status: "active",
    entrypoint: "pipeline/src/sources/wikipedia.ts",
  },
  {
    id: "wikidata",
    label: "Wikidata Entity JSON & Sitelinks",
    category: "knowledge-graph",
    pdBasis: "cc0",
    licenseLabel: "CC0 1.0",
    vaultSource: "wikidata",
    rateLimitMs: 120,
    status: "active",
    entrypoint: "pipeline/src/sources/wikidata.ts",
  },
  {
    id: "commons",
    label: "Wikimedia Commons Open Media",
    category: "archive",
    pdBasis: "cc-by-sa",
    licenseLabel: "CC0 / CC BY / CC BY-SA / PD",
    vaultSource: "commons",
    rateLimitMs: 150,
    status: "active",
    entrypoint: "pipeline/src/sources/commons.ts",
  },
  {
    id: "wikisource",
    label: "Wikisource Primary Texts",
    category: "archive",
    pdBasis: "cc-by-sa",
    licenseLabel: "CC BY-SA 4.0 / PD",
    vaultSource: "wikisource",
    rateLimitMs: 150,
    status: "active",
    entrypoint: "pipeline/src/sources/wikisource.ts",
  },
  {
    id: "wikiquote",
    label: "Wikiquote Attributed Quotations",
    category: "archive",
    pdBasis: "cc-by-sa",
    licenseLabel: "CC BY-SA 4.0",
    vaultSource: "wikiquote",
    rateLimitMs: 150,
    status: "active",
    entrypoint: "pipeline/src/sources/wikiquote.ts",
  },
  {
    id: "cliopatria",
    label: "Cliopatria Historical Polity Polygons",
    category: "geography",
    pdBasis: "cc-by",
    licenseLabel: "CC BY 4.0",
    vaultSource: "local-raw",
    rateLimitMs: 0,
    status: "active",
    entrypoint: "pipeline/src/sources/cliopatria.ts",
  },
  {
    id: "chandler",
    label: "Chandler Historical Urban Populations",
    category: "geography",
    pdBasis: "cc-by",
    licenseLabel: "CC BY 4.0",
    vaultSource: "local-raw",
    rateLimitMs: 0,
    status: "active",
    entrypoint: "pipeline/src/sources/chandler.ts",
  },
  {
    id: "glottolog",
    label: "Glottolog v5.3 Language & Family Tree",
    category: "geography",
    pdBasis: "cc-by",
    licenseLabel: "CC BY 4.0",
    vaultSource: "local-raw",
    rateLimitMs: 0,
    status: "active",
    entrypoint: "pipeline/src/sources/glottolog.ts",
  },
  {
    id: "paper-lanterns",
    label: "Paper Lanterns Epistolary & Essay Corpus",
    category: "archive",
    pdBasis: "cc-by",
    licenseLabel: "CC BY 4.0 / PD",
    vaultSource: "local-archives",
    rateLimitMs: 0,
    status: "active",
    entrypoint: "pipeline/src/sources/paper-lanterns.ts",
  },
  {
    id: "akshara",
    label: "Project Akshara Historical Tables & Editions",
    category: "archive",
    pdBasis: "cc0",
    licenseLabel: "CC0 1.0 / CC BY 4.0",
    vaultSource: "local-archives",
    rateLimitMs: 0,
    status: "active",
    entrypoint: "pipeline/src/sources/akshara.ts",
  },
  {
    id: "museums-open-access",
    label: "Met / CMA / AIC / Nomisma Open Access",
    category: "museum",
    pdBasis: "cc0",
    licenseLabel: "CC0 1.0 / CC BY 3.0",
    vaultSource: "museum-cc0",
    rateLimitMs: 120,
    status: "active",
    entrypoint: "pipeline/src/sources/museum-fetch.ts",
  },
  {
    id: "gutendex",
    label: "Project Gutenberg / Gutendex Literary & History Texts",
    category: "archive",
    pdBasis: "pd-us",
    licenseLabel: "Public Domain (US/World, PG header stripped)",
    vaultSource: "gutenberg",
    rateLimitMs: 250,
    status: "active",
    entrypoint: "pipeline/src/sources/gutendex.ts",
  },
  {
    id: "standard-ebooks",
    label: "Standard Ebooks Public GitHub Editions (No OPDS)",
    category: "archive",
    pdBasis: "cc0",
    licenseLabel: "CC0 1.0 typesetting + PD-US texts",
    vaultSource: "standard-ebooks",
    rateLimitMs: 250,
    status: "active",
    entrypoint: "pipeline/src/sources/standard-ebooks.ts",
  },
  {
    id: "internet-archive",
    label: "Internet Archive Whitelisted Tier B Primary Works (pre-1929 PD)",
    category: "archive",
    pdBasis: "pd-us",
    licenseLabel: "Public Domain (texts <= 1928, Victorian prefaces stripped)",
    vaultSource: "internet-archive",
    rateLimitMs: 300,
    status: "active",
    entrypoint: "pipeline/src/sources/internet-archive.ts",
  },
  {
    id: "allmaps",
    label: "Allmaps Georeferenced IIIF Historical Maps",
    category: "map-overlay",
    pdBasis: "cc0",
    licenseLabel: "CC0 annotations + PD/CC0/CC-BY IIIF manifests only",
    vaultSource: "allmaps",
    rateLimitMs: 200,
    status: "planned",
    entrypoint: "pipeline/src/sources/allmaps.ts",
  },
  {
    id: "pleiades",
    label: "Pleiades Gazetteer of Ancient Places",
    category: "geography",
    pdBasis: "cc-by",
    licenseLabel: "CC BY 3.0",
    vaultSource: "pleiades",
    rateLimitMs: 150,
    status: "planned",
    entrypoint: "pipeline/src/sources/pleiades.ts",
  },
  {
    id: "europeana-open",
    label: "Europeana Open-Reusability Heritage API",
    category: "museum",
    pdBasis: "cc0",
    licenseLabel: "reusability=open (CC0 / PDM / CC BY / CC BY-SA)",
    vaultSource: "europeana",
    rateLimitMs: 200,
    status: "planned",
    entrypoint: "pipeline/src/sources/europeana.ts",
  },
];

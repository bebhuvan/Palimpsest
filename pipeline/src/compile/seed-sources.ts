import type { MediaAsset, SourceCitation } from "@atlas/schema";
import { parseCommonsPage, verifyArchiveClearance } from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

const DECODER = new TextDecoder();

async function mediaFromVault(
  vault: Vault | null,
  fileTitle: string,
  alt: string,
): Promise<MediaAsset | undefined> {
  if (vault === null) return undefined;
  const key = fileTitle.startsWith("File:") ? fileTitle : `File:${fileTitle}`;
  const hit = await vault.get("commons", key);
  if (hit.status !== "hit") return undefined;
  const parsed = parseCommonsPage(JSON.parse(DECODER.decode(hit.bytes)));
  return parsed.ok ? { ...parsed.media, alt } : undefined;
}

export function optMedia<K extends "portrait" | "media">(
  key: K,
  asset: MediaAsset | undefined,
): Partial<Record<K, MediaAsset>> {
  return asset ? ({ [key]: asset } as Partial<Record<K, MediaAsset>>) : {};
}

export function makeMediaHelper(vault: Vault | null) {
  return (file: string, alt: string) => mediaFromVault(vault, file, alt);
}

export const COMMON_SOURCES = {
  wp1543: {
    id: "wp1543",
    source: "wikipedia",
    title: "Wikipedia — 1543, Copernicus, Vesalius, Wayna Daga & Tanegashima",
    url: "https://en.wikipedia.org/wiki/1543",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpVijayanagara: {
    id: "wpVijayanagara",
    source: "wikipedia",
    title: "Wikipedia — Vijayanagara Empire & Krishnadevaraya",
    url: "https://en.wikipedia.org/wiki/Vijayanagara_Empire",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpConstantinople: {
    id: "wpConstantinople",
    source: "wikipedia",
    title: "Wikipedia — Palaiologos Dynasty, Battle of Ankara & Sieges of Constantinople",
    url: "https://en.wikipedia.org/wiki/Siege_of_Constantinople_(1422)",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpTimbuktu: {
    id: "wpTimbuktu",
    source: "wikipedia",
    title: "Wikipedia — Mali Empire, Mansa Musa, Sankore & Ibn Battuta",
    url: "https://en.wikipedia.org/wiki/Mali_Empire",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpMuziris: {
    id: "wpMuziris",
    source: "wikipedia",
    title: "Wikipedia — Muziris, Indo-Roman Trade & Sangam Cheras",
    url: "https://en.wikipedia.org/wiki/Muziris",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpTenochtitlan: {
    id: "wpTenochtitlan",
    source: "wikipedia",
    title: "Wikipedia — Tenochtitlan, Chinampas & Aztec Triple Alliance",
    url: "https://en.wikipedia.org/wiki/Tenochtitlan",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpSpices: {
    id: "wpSpices",
    source: "wikipedia",
    title: "Wikipedia — Columbian Exchange & Chili Pepper Dispersion",
    url: "https://en.wikipedia.org/wiki/Columbian_exchange",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpCoffee: {
    id: "wpCoffee",
    source: "wikipedia",
    title: "Wikipedia — History of Coffee & Early Modern Coffeehouses",
    url: "https://en.wikipedia.org/wiki/History_of_coffee",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpZero: {
    id: "wpZero",
    source: "wikipedia",
    title: "Wikipedia — History of 0, Brāhmasphuṭasiddhānta & Hindu–Arabic Numerals",
    url: "https://en.wikipedia.org/wiki/0",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wpMulti: {
    id: "wpMulti",
    source: "wikipedia",
    title:
      "Multilingual Wikipedia Editions (en · zh · ar · es · hi · ta · ja · sw) Revision-Pinned Graph",
    url: "https://www.wikipedia.org/",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
  wdSpine: {
    id: "wdSpine",
    source: "wikidata",
    title: "Wikidata Historical Entities & Lineage Spine",
    url: "https://www.wikidata.org/",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
  cliopatria: {
    id: "cliopatria",
    source: "cliopatria",
    title: "Cliopatria Historical Polity Borders v0.2.0 (Seshat Databank)",
    url: "https://github.com/Seshat-Global-History-Databank/cliopatria",
    license: "CC-BY-4.0",
    pdBasis: "cc-by",
  },
  chandler: {
    id: "chandler",
    source: "chandler",
    title: "Reba / Chandler Historical Urban Population Estimates (3700 BCE–1975 CE)",
    license: "CC-BY-4.0",
    pdBasis: "cc-by",
  },
  modelski: {
    id: "modelski",
    source: "modelski",
    title: "Modelski & Archaeological Ancient Urban Population Estimates",
    license: "CC0-1.0",
    pdBasis: "cc0",
  },
  glottolog: {
    id: "glottolog",
    source: "glottolog",
    title: "Glottolog 5.3 Global Language & Family Classification",
    url: "https://glottolog.org/",
    license: "CC-BY-4.0",
    pdBasis: "cc-by",
  },
  plEic1: {
    id: "plEic1",
    source: "paper-lanterns",
    title: "Paper Lanterns — Letters Received by the East India Company, Vol. I (1602–1613)",
    license: "Public domain (US pre-1930 print; diplomatic digitization)",
    pdBasis: verifyArchiveClearance({ id: "plEic1", pubYear: 1896, pdBasis: "pd-us" }),
  },
  plNewton: {
    id: "plNewton",
    source: "paper-lanterns",
    title: "Paper Lanterns — Four Letters from Sir Isaac Newton to Doctor Bentley (1756)",
    license: "Public domain worldwide (author d. 1727)",
    pdBasis: verifyArchiveClearance({
      id: "plNewton",
      pubYear: 1756,
      authorDeathYear: 1727,
      pdBasis: "pd-worldwide",
    }),
  },
  plCortes: {
    id: "plCortes",
    source: "paper-lanterns",
    title: "Paper Lanterns — Letters of Cortes: Five Letters of Relation (1908 MacNutt ed.)",
    license: "Public domain (US 1908 print; diplomatic digitization)",
    pdBasis: verifyArchiveClearance({ id: "plCortes", pubYear: 1908, pdBasis: "pd-us" }),
  },
  akMughal: {
    id: "akMughal",
    source: "akshara",
    title: "Project Akshara — Jadunath Sarkar, The Mughal Administration (1920)",
    license: "Public domain in India (author d. 1958)",
    pdBasis: verifyArchiveClearance({
      id: "akMughal",
      pubYear: 1920,
      authorDeathYear: 1958,
      pdBasis: "pd-india",
    }),
  },
  akPeriplus: {
    id: "akPeriplus",
    source: "akshara",
    title: "Project Akshara — The Periplus of the Erythraean Sea (tr. Wilfred H. Schoff, 1912)",
    license: "Public domain worldwide (translator d. 1932; 1912 US print)",
    pdBasis: verifyArchiveClearance({
      id: "akPeriplus",
      pubYear: 1912,
      authorDeathYear: 1932,
      pdBasis: "pd-worldwide",
    }),
  },
  wsPaes: {
    id: "wsPaes",
    source: "wikisource",
    title: "Domingo Paes — Narrative of Vijayanagara (c. 1520, tr. Robert Sewell 1900)",
    url: "https://en.wikisource.org/wiki/A_Forgotten_Empire:_Vijayanagar",
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  },
} satisfies Record<string, SourceCitation>;

export function collectSources(ids: readonly (keyof typeof COMMON_SOURCES)[]): SourceCitation[] {
  return ids.map((id) => COMMON_SOURCES[id]);
}

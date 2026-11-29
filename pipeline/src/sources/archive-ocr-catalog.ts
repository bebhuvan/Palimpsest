import { type PdBasis, WORLD_REGIONS, type WorldRegion, type Year } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import { harvestArchiveOcrBookIntoVault } from "./culture-ocr.ts";
import { isBannedTierDWork } from "./internet-archive.ts";

export interface CuratedArchiveOcrEntry {
  iaId: string;
  title: string;
  creator: string;
  year: number;
  historicalYear: Year;
  region: WorldRegion;
  dossierSlugs?: readonly string[] | undefined;
  politySlugs?: readonly string[] | undefined;
  topics: readonly string[];
  sourceBasis: PdBasis;
}

export interface HarvestCatalogOptions {
  fetchImpl?: typeof fetch | undefined;
  minReadability?: number | undefined;
  maxChapters?: number | undefined;
  limit?: number | undefined;
  region?: WorldRegion | undefined;
  iaIds?: readonly string[] | undefined;
}

export interface HarvestCatalogResult {
  pinned: number;
  rejected: number;
  failed: string[];
  skipped: number;
}

/**
 * 32 verified Public Domain primary works on Internet Archive (4 per world region across all 8 regions):
 * travelogues, chronicles, memoirs, legal codes, diplomatic dispatches, and scientific/civic treatises.
 */
export const CURATED_ARCHIVE_OCR_CATALOG: readonly CuratedArchiveOcrEntry[] = [
  // ── South Asia (4) ──────────────────────────────────────────────────────────
  {
    iaId: "in.ernet.dli.2015.280235",
    title: "Arthasastra of Kautilya",
    creator: "Kautilya (tr. R. Shamasastry)",
    year: 1924,
    historicalYear: -260,
    region: "south-asia",
    dossierSlugs: ["arthashastra-ashoka-edicts-260bce", "alexandria-maurya-250bce"],
    politySlugs: ["mauryan-empire", "magadha"],
    topics: ["statecraft", "taxation", "irrigation", "metallurgy", "law"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "RajataranginiVol1",
    title: "Kalhana's Rajatarangini, Vol. 1",
    creator: "Kalhana (tr. M. A. Stein)",
    year: 1900,
    historicalYear: 1148,
    region: "south-asia",
    dossierSlugs: ["kashmir-kalhana-lal-ded-1148"],
    politySlugs: ["kashmir", "lohara-dynasty"],
    topics: ["chronicle", "kashmir", "historiography", "hydraulic-engineering"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "baburnamainengli01babuuoft",
    title: "The Babur-nama in English (Memoirs of Babur), Vol. 1",
    creator: "Zahir al-Din Muhammad Babur (tr. Annette S. Beveridge)",
    year: 1922,
    historicalYear: 1526,
    region: "south-asia",
    dossierSlugs: ["panipat-mohacs-1526", "samarkand-herat-1445"],
    politySlugs: ["mughal-empire", "timurid-empire"],
    topics: ["memoir", "botany", "artillery", "central-asia", "hindustan"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "theenglishworks01rammuoft",
    title: "The English Works of Raja Rammohun Roy, Vol. 1",
    creator: "Raja Rammohun Roy",
    year: 1901,
    historicalYear: 1823,
    region: "south-asia",
    dossierSlugs: ["calcutta-rammohun-press-1823", "bengal-cosmopolis-1913"],
    topics: ["press-freedom", "civic-reform", "multilingual-print", "petitions"],
    sourceBasis: "pd-us",
  },

  // ── East Asia (4) ───────────────────────────────────────────────────────────
  {
    iaId: "recordofbuddhist00fahsuoft",
    title: "A Record of Buddhistic Kingdoms",
    creator: "Faxian (tr. James Legge)",
    year: 1886,
    historicalYear: 414,
    region: "east-asia",
    dossierSlugs: ["nalanda-gupta-420", "silk-road-dunhuang-400"],
    politySlugs: ["eastern-jin", "gupta-empire"],
    topics: ["pilgrimage", "silk-road", "indian-ocean", "monasteries"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "siyukibuddhistre01hsuoft",
    title: "Si-yu-ki: Buddhist Records of the Western World, Vol. 1",
    creator: "Xuanzang (tr. Samuel Beal)",
    year: 1884,
    historicalYear: 646,
    region: "east-asia",
    dossierSlugs: ["changan-xuanzang-pilgrimage-645", "changan-sogdiana-750", "nalanda-gupta-420"],
    politySlugs: ["tang-dynasty"],
    topics: ["travelogue", "translation", "tang-china", "central-asia"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "cu31924023289345",
    title: "Chau Ju-Kua: His Work on the Chinese and Arab Trade (Chu-fan-chi)",
    creator: "Zhao Rugua (tr. Friedrich Hirth & W. W. Rockhill)",
    year: 1911,
    historicalYear: 1225,
    region: "east-asia",
    dossierSlugs: [
      "quanzhou-zaytun-port-1280",
      "hangzhou-song-printing-1200",
      "srivijaya-chola-1025",
    ],
    politySlugs: ["song-dynasty", "southern-song"],
    topics: ["maritime-trade", "quanzhou", "spices", "porcelain", "navigation"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "b29353452_0001",
    title:
      "The History of Japan, Together with a Description of the Kingdom of Siam, 1690–92, Vol. 1",
    creator: "Engelbert Kaempfer",
    year: 1906,
    historicalYear: 1692,
    region: "east-asia",
    dossierSlugs: ["nagasaki-rangaku-edo-1774", "hirado-ayutthaya-1615"],
    politySlugs: ["tokugawa-shogunate", "ayutthaya-kingdom"],
    topics: ["dejima", "edo-roads", "botany", "diplomacy", "ayutthaya"],
    sourceBasis: "pd-us",
  },

  // ── West Asia & North Africa (4) ────────────────────────────────────────────
  {
    iaId: "cu31924074445523",
    title: "The Code of Hammurabi, King of Babylon",
    creator: "Hammurabi (tr. Robert Francis Harper)",
    year: 1904,
    historicalYear: -1750,
    region: "west-asia-north-africa",
    dossierSlugs: ["babylon-hammurabi-1750bce"],
    politySlugs: ["babylonia", "old-babylonian-empire"],
    topics: ["cuneiform-law", "contracts", "irrigation", "silver-weights"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "chronologyofanci00biru",
    title: "The Chronology of Ancient Nations (Al-Athar al-Baqiya)",
    creator: "Abu Rayhan al-Biruni (tr. C. Eduard Sachau)",
    year: 1879,
    historicalYear: 1000,
    region: "west-asia-north-africa",
    dossierSlugs: ["baghdad-house-of-wisdom-830", "ghazna-nandana-al-biruni-1030"],
    politySlugs: ["abbasid-caliphate", "ghaznavid-empire"],
    topics: ["calendars", "astronomy", "comparative-chronology", "mathematics"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "revisedtranslati00nizauoft",
    title: "Chahar Maqala (Four Discourses) of Nizami-i-Arudi of Samarqand",
    creator: "Nizami Arudi (tr. Edward G. Browne)",
    year: 1921,
    historicalYear: 1156,
    region: "west-asia-north-africa",
    dossierSlugs: ["merv-khayyam-observatory-1118", "samarkand-herat-1445"],
    politySlugs: ["ghurid-dynasty", "seljuk-empire"],
    topics: ["chancery", "astronomy", "medicine", "persian-literature"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "guideforperplexe00maimiala",
    title: "The Guide for the Perplexed",
    creator: "Moses Maimonides (tr. Michael Friedländer)",
    year: 1904,
    historicalYear: 1190,
    region: "west-asia-north-africa",
    dossierSlugs: ["fustat-maimonides-geniza-1190", "cordoba-al-andalus-965", "cairo-mamluk-1450"],
    politySlugs: ["ayyubid-sultanate"],
    topics: ["philosophy", "judeo-arabic", "astronomy", "fustat", "ethics"],
    sourceBasis: "pd-us",
  },

  // ── Africa (4) ──────────────────────────────────────────────────────────────
  {
    iaId: "queenofshebahero00budgrich",
    title: "The Queen of Sheba & Her Only Son Menyelek (Kebra Nagast)",
    creator: "Nebura'ed Yeshaq (tr. E. A. Wallis Budge)",
    year: 1922,
    historicalYear: 1322,
    region: "africa",
    dossierSlugs: ["aksum-red-sea-350", "lalibela-zagwe-ethiopia-1200"],
    politySlugs: ["ethiopian-empire", "kingdom-of-aksum"],
    topics: ["geez-chronicle", "aksum", "red-sea", "solomonic-tradition"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "historydescripti93leoa",
    title: "The History and Description of Africa, Vol. 1",
    creator: "Leo Africanus (tr. John Pory)",
    year: 1896,
    historicalYear: 1526,
    region: "africa",
    dossierSlugs: ["timbuktu-1325", "fez-qayrawan-learning-980", "bornu-kanem-sahara-1575"],
    politySlugs: ["songhai-empire", "wattasid-dynasty"],
    topics: ["trans-saharan-trade", "timbuktu", "fez", "urban-geography"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "narrativeofportu00alvarich",
    title: "Narrative of the Portuguese Embassy to Abyssinia during the Years 1520–1527",
    creator: "Francisco Álvares",
    year: 1881,
    historicalYear: 1540,
    region: "africa",
    dossierSlugs: ["lalibela-zagwe-ethiopia-1200", "gondar-zara-yaqob-hatata-1667"],
    politySlugs: ["ethiopian-empire"],
    topics: ["diplomatic-embassy", "lalibela", "highland-ethiopia", "monastic-libraries"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "fanticustomaryla00sarbuoft",
    title: "Fanti Customary Laws",
    creator: "John Mensah Sarbah",
    year: 1904,
    historicalYear: 1897,
    region: "africa",
    dossierSlugs: ["cape-coast-fanti-law-1897", "kumasi-asante-gold-1815"],
    politySlugs: ["fante-confederacy", "ashanti-empire"],
    topics: ["customary-law", "land-tenure", "civic-courts", "gold-coast"],
    sourceBasis: "pd-us",
  },

  // ── Central Asia & Steppe (4) ───────────────────────────────────────────────
  {
    iaId: "RuinsOfDesertCathayVolI",
    title: "Ruins of Desert Cathay, Vol. 1",
    creator: "Aurel Stein",
    year: 1912,
    historicalYear: 280,
    region: "central-asia-steppe",
    dossierSlugs: ["niya-loulan-kharoshthi-280", "khotan-turfan-oasis-400"],
    topics: ["kharoshthi-tablets", "niya", "tarim-basin", "archaeology"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "textsversionsofj00hakluoft",
    title: "The Texts and Versions of John de Plano Carpini and William de Rubruquis",
    creator: "Giovanni da Pian del Carpine & William of Rubruck",
    year: 1903,
    historicalYear: 1254,
    region: "central-asia-steppe",
    dossierSlugs: ["karakorum-pax-mongolica-1254"],
    politySlugs: ["mongol-empire"],
    topics: ["karakorum", "diplomatic-dispatch", "steppe-logistics", "pax-mongolica"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "travelsofmarcopo00polo",
    title: "The Travels of Marco Polo",
    creator: "Marco Polo & Rustichello da Pisa (ed. Hugh Murray)",
    year: 1844,
    historicalYear: 1295,
    region: "central-asia-steppe",
    dossierSlugs: ["venice-alexandria-1295", "karakorum-pax-mongolica-1254"],
    politySlugs: ["yuan-dynasty", "ilkhanate"],
    topics: ["silk-road", "postal-relay", "paper-money", "pamirs"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "journeytolhasace00dass",
    title: "Journey to Lhasa and Central Tibet",
    creator: "Sarat Chandra Das",
    year: 1902,
    historicalYear: 1882,
    region: "central-asia-steppe",
    dossierSlugs: ["tibetan-empire-samye-780"],
    politySlugs: ["tibet"],
    topics: ["lhasa", "tashilhunpo", "sanskrit-tibetan-manuscripts", "travelogue"],
    sourceBasis: "pd-us",
  },

  // ── Europe (4) ──────────────────────────────────────────────────────────────
  {
    iaId: "historiesofherod00hero",
    title: "The Histories of Herodotus",
    creator: "Herodotus (tr. Henry Cary)",
    year: 1904,
    historicalYear: -440,
    region: "europe",
    dossierSlugs: ["athens-persia-480bce", "persepolis-cyrus-539bce"],
    politySlugs: ["athenian-empire", "achaemenid-empire"],
    topics: ["historiography", "mediterranean", "ethnography", "achaemenid-roads"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "dialoguesconcern00galiuoft",
    title: "Dialogues Concerning Two New Sciences",
    creator: "Galileo Galilei (tr. Henry Crew & Alfonso de Salvio)",
    year: 1914,
    historicalYear: 1638,
    region: "europe",
    dossierSlugs: ["galileo-scientific-revolution-1610", "cambridge-1692"],
    topics: ["mechanics", "pendulum", "materials", "experimental-physics"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "wealthofnations00smituoft",
    title: "An Inquiry into the Nature and Causes of the Wealth of Nations",
    creator: "Adam Smith",
    year: 1902,
    historicalYear: 1776,
    region: "europe",
    dossierSlugs: ["manchester-steam-1785"],
    politySlugs: ["kingdom-of-great-britain"],
    topics: ["political-economy", "division-of-labor", "coinage", "maritime-commerce"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "vindicationofrig00woll",
    title: "A Vindication of the Rights of Woman",
    creator: "Mary Wollstonecraft",
    year: 1891,
    historicalYear: 1792,
    region: "europe",
    dossierSlugs: ["london-wollstonecraft-rights-1792", "haiti-atlantic-1791"],
    topics: ["civic-rights", "education", "enlightenment", "legal-personhood"],
    sourceBasis: "pd-us",
  },

  // ── Southeast Asia & Oceania (4) ────────────────────────────────────────────
  {
    iaId: "firstvoyageround00piga",
    title: "The First Voyage Round the World, by Magellan",
    creator: "Antonio Pigafetta (tr. Lord Stanley of Alderley)",
    year: 1874,
    historicalYear: 1525,
    region: "southeast-asia-oceania",
    dossierSlugs: ["manila-acapulco-galleons-1680", "banda-ternate-spices-1610"],
    topics: ["circumnavigation", "visayas", "moluccas", "cebu-vocabulary"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "in.ernet.dli.2015.83132",
    title: "Malay Annals (Sejarah Melayu)",
    creator: "Tun Sri Lanang (tr. John Leyden)",
    year: 1821,
    historicalYear: 1612,
    region: "southeast-asia-oceania",
    dossierSlugs: ["srivijaya-chola-1025", "hoi-an-johor-trade-1650"],
    politySlugs: ["malacca-sultanate", "johor-sultanate"],
    topics: ["malacca-strait", "court-chronicle", "maritime-law", "diplomacy"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "philippinescentu00riza",
    title: "The Philippines a Century Hence",
    creator: "José Rizal (tr. Charles E. Derbyshire)",
    year: 1912,
    historicalYear: 1890,
    region: "southeast-asia-oceania",
    dossierSlugs: ["manila-acapulco-galleons-1680"],
    topics: ["civic-reform", "print-culture", "philippines", "historical-essay"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "lettersofjavanes00kart",
    title: "Letters of a Javanese Princess",
    creator: "Raden Adjeng Kartini (tr. Agnes Louise Symmers)",
    year: 1921,
    historicalYear: 1900,
    region: "southeast-asia-oceania",
    dossierSlugs: ["jepara-kartini-java-1900", "bali-subak-temples-1071"],
    topics: ["letters", "womens-education", "batik-craft", "java"],
    sourceBasis: "pd-us",
  },

  // ── Americas (4) ────────────────────────────────────────────────────────────
  {
    iaId: "memoirsofconquis01dauoft",
    title: "Memoirs of the Conquistador Bernal Díaz del Castillo, Vol. 1",
    creator: "Bernal Díaz del Castillo (tr. John Ingram Lockhart)",
    year: 1844,
    historicalYear: 1568,
    region: "americas",
    dossierSlugs: ["tenochtitlan-1519", "texcoco-nezahualcoyotl-1465"],
    politySlugs: ["aztec-empire"],
    topics: ["tenochtitlan", "tlatelolco-market", "mesoamerica", "eyewitness-chronicle"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "firstpartroyalc01markgoog",
    title: "First Part of the Royal Commentaries of the Yncas, Vol. 1",
    creator: "Inca Garcilaso de la Vega (tr. Clements R. Markham)",
    year: 1871,
    historicalYear: 1609,
    region: "americas",
    dossierSlugs: ["cusco-andes-1532", "tiwanaku-wari-750"],
    politySlugs: ["inca-empire"],
    topics: ["cusco", "khipu", "andean-roads", "agricultural-terraces"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "personalnarrati00humbgoog",
    title:
      "Personal Narrative of Travels to the Equinoctial Regions of the New Continent, 1799–1804",
    creator: "Alexander von Humboldt (tr. Helen Maria Williams)",
    year: 1814,
    historicalYear: 1800,
    region: "americas",
    dossierSlugs: ["loja-cinchona-botany-1640", "amazonia-terra-preta-moxos-1000"],
    topics: ["orinoco", "botany", "geomagnetism", "ecology", "earthquakes"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "douglasfred00dougrich",
    title: "Narrative of the Life of Frederick Douglass, an American Slave",
    creator: "Frederick Douglass",
    year: 1847,
    historicalYear: 1845,
    region: "americas",
    dossierSlugs: ["rochester-frederick-douglass-1845", "haiti-atlantic-1791"],
    topics: ["abolitionism", "autobiography", "literacy", "labor", "atlantic-reform"],
    sourceBasis: "pd-us",
  },
];

/**
 * @internal exported for tests
 * Assert that every curated entry satisfies Tier D anti-bastardization and PD clearance checks.
 */
export function validateCuratedArchiveOcrCatalog(
  entries: readonly CuratedArchiveOcrEntry[] = CURATED_ARCHIVE_OCR_CATALOG,
): { ok: true; regionCounts: Record<WorldRegion, number> } {
  const regionCounts = Object.fromEntries(WORLD_REGIONS.map((r) => [r, 0])) as Record<
    WorldRegion,
    number
  >;
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.iaId)) {
      throw new Error(`Duplicate iaId "${entry.iaId}" in CURATED_ARCHIVE_OCR_CATALOG`);
    }
    seen.add(entry.iaId);
    if (isBannedTierDWork(entry.title, entry.creator)) {
      throw new Error(`Banned Tier D work in CURATED_ARCHIVE_OCR_CATALOG: "${entry.title}"`);
    }
    verifyArchiveClearance({
      id: entry.iaId,
      pubYear: entry.year,
      pdBasis: entry.sourceBasis,
    });
    regionCounts[entry.region] += 1;
  }
  return { ok: true, regionCounts };
}

function selectCatalogSubset(options?: HarvestCatalogOptions): CuratedArchiveOcrEntry[] {
  let pool = [...CURATED_ARCHIVE_OCR_CATALOG];
  if (options?.region) {
    pool = pool.filter((e) => e.region === options.region);
  }
  if (options?.iaIds && options.iaIds.length > 0) {
    const wanted = new Set(options.iaIds);
    pool = pool.filter((e) => wanted.has(e.iaId));
  }
  if (options?.limit !== undefined && options.limit > 0) {
    return pool.slice(0, options.limit);
  }
  return pool;
}

function buildOcrHarvestOptions(options?: HarvestCatalogOptions) {
  return {
    ...(options?.fetchImpl !== undefined ? { fetchImpl: options.fetchImpl } : {}),
    ...(options?.minReadability !== undefined ? { minReadability: options.minReadability } : {}),
    ...(options?.maxChapters !== undefined ? { maxChapters: options.maxChapters } : {}),
  };
}

async function harvestCatalogEntry(
  vault: Vault,
  iaId: string,
  ocrOpts: ReturnType<typeof buildOcrHarvestOptions>,
  result: HarvestCatalogResult,
): Promise<void> {
  try {
    const outcome = await harvestArchiveOcrBookIntoVault(vault, iaId, ocrOpts);
    if (outcome.status === "pinned") result.pinned += 1;
    else if (outcome.status === "skipped") result.skipped += 1;
    else {
      result.rejected += 1;
      if (outcome.reason) result.failed.push(outcome.reason);
    }
  } catch (error) {
    result.failed.push(`${iaId}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Iterate `CURATED_ARCHIVE_OCR_CATALOG`, enforce Tier D + PD clearance, and pin cleaned OCR
 * chapter bundles into Vault under `("internet-archive", "ocr:<iaId>")`.
 */
export async function harvestCuratedArchiveOcrCatalog(
  vault: Vault,
  options?: HarvestCatalogOptions,
): Promise<HarvestCatalogResult> {
  validateCuratedArchiveOcrCatalog(CURATED_ARCHIVE_OCR_CATALOG);
  const selected = selectCatalogSubset(options);
  const ocrOpts = buildOcrHarvestOptions(options);
  const result: HarvestCatalogResult = { pinned: 0, rejected: 0, failed: [], skipped: 0 };
  for (const entry of selected) {
    await harvestCatalogEntry(vault, entry.iaId, ocrOpts, result);
  }
  return result;
}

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
 * 56 verified Public Domain primary works on Internet Archive (7 per world region across all 8 regions):
 * travelogues, chronicles, memoirs, legal codes, diplomatic dispatches, and scientific/civic treatises.
 */
export const CURATED_ARCHIVE_OCR_CATALOG: readonly CuratedArchiveOcrEntry[] = [
  // ── South Asia (7) ──────────────────────────────────────────────────────────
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
  {
    iaId: "alberunisindiaac01biru",
    title: "Alberuni's India (Kitab al-Hind), Vol. 1",
    creator: "Abu Rayhan al-Biruni (tr. Edward C. Sachau)",
    year: 1910,
    historicalYear: 1030,
    region: "south-asia",
    dossierSlugs: ["ghazna-nandana-al-biruni-1030", "kashmir-kalhana-lal-ded-1148"],
    politySlugs: ["ghaznavid-empire"],
    topics: ["astronomy", "comparative-religion", "mathematics", "sanskrit", "metrology"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "ainiakbarivolum00mubgoog",
    title: "The Ain-i-Akbari, Vol. 1",
    creator: "Abu'l-Fazl ibn Mubarak (tr. H. Blochmann)",
    year: 1873,
    historicalYear: 1597,
    region: "south-asia",
    dossierSlugs: ["fatehpur-sikri-ibadat-1578", "gujarat-indigo-dyevats-1630"],
    politySlugs: ["mughal-empire"],
    topics: ["fiscal-survey", "imperial-administration", "guilds", "weights-measures", "astronomy"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "india.history.resource.84791",
    title: "The High-Caste Hindu Woman",
    creator: "Pandita Ramabai Sarasvati",
    year: 1887,
    historicalYear: 1887,
    region: "south-asia",
    dossierSlugs: ["calcutta-rammohun-press-1823"],
    topics: ["womens-education", "social-reform", "print-advocacy", "legal-reform"],
    sourceBasis: "pd-us",
  },

  // ── East Asia (7) ───────────────────────────────────────────────────────────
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
  {
    iaId: "ost-history-the_chinese_classics",
    title:
      "The Chinese Classics, Vol. 1: Confucian Analects, Great Learning, and Doctrine of the Mean",
    creator: "Confucius (tr. James Legge)",
    year: 1895,
    historicalYear: -479,
    region: "east-asia",
    dossierSlugs: ["zhou-iron-chariots-650bce", "sima-qian-ban-zhao-han-91bce"],
    politySlugs: ["zhou-dynasty"],
    topics: ["ethics", "civil-governance", "ritual", "classical-chinese"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "artofwaroldestmi00suntuoft",
    title: "Sun Tzu on the Art of War",
    creator: "Sunzi (tr. Lionel Giles)",
    year: 1910,
    historicalYear: -500,
    region: "east-asia",
    dossierSlugs: ["zhou-iron-chariots-650bce"],
    politySlugs: ["zhou-dynasty"],
    topics: ["logistics", "statecraft", "diplomacy", "strategy"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "diariesofcourtla00omoruoft",
    title: "Diaries of Court Ladies of Old Japan",
    creator:
      "Murasaki Shikibu, Izumi Shikibu & Takasue's Daughter (tr. Annie Shepley Omori & Kochi Doi)",
    year: 1920,
    historicalYear: 1008,
    region: "east-asia",
    dossierSlugs: ["heian-kyoto-1008"],
    politySlugs: ["heian-japan"],
    topics: ["heian-court", "kana-literature", "womens-diaries", "poetry"],
    sourceBasis: "pd-us",
  },

  // ── West Asia & North Africa (7) ────────────────────────────────────────────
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
  {
    iaId: "in.ernet.dli.2015.120232",
    title: "The Travels of Ibn Batuta",
    creator: "Ibn Battuta (tr. Samuel Lee)",
    year: 1829,
    historicalYear: 1354,
    region: "west-asia-north-africa",
    dossierSlugs: ["black-death-1348", "timbuktu-1325", "quanzhou-zaytun-port-1280"],
    politySlugs: ["mamluk-sultanate"],
    topics: ["rihla", "indian-ocean", "trans-saharan-trade", "legal-courts"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "in.ernet.dli.2015.106792",
    title: "The Confessions of Al Ghazzali (Al-Munqidh min al-Dalal)",
    creator: "Abu Hamid al-Ghazali (tr. Claud Field)",
    year: 1909,
    historicalYear: 1108,
    region: "west-asia-north-africa",
    dossierSlugs: ["merv-khayyam-observatory-1118", "fez-qayrawan-learning-980"],
    politySlugs: ["great-seljuk-empire"],
    topics: ["epistemology", "skepticism", "philosophy", "nishapur"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "narrativeoftrave02evli",
    title: "Narrative of Travels in Europe, Asia, and Africa, in the Seventeenth Century",
    creator: "Evliya Çelebi (tr. Joseph von Hammer)",
    year: 1834,
    historicalYear: 1670,
    region: "west-asia-north-africa",
    dossierSlugs: ["istanbul-edirne-sinan-1575", "cairo-beirut-nahda-1885"],
    politySlugs: ["ottoman-empire"],
    topics: ["ottoman-guilds", "istanbul", "urban-topography", "travelogue"],
    sourceBasis: "pd-us",
  },

  // ── Africa (7) ──────────────────────────────────────────────────────────────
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
  {
    iaId: "interestingnarra0000olau_b8d0",
    title: "The Interesting Narrative of the Life of Olaudah Equiano",
    creator: "Olaudah Equiano",
    year: 1789,
    historicalYear: 1789,
    region: "africa",
    dossierSlugs: ["haiti-atlantic-1791", "london-wollstonecraft-rights-1792"],
    topics: ["abolitionism", "autobiography", "atlantic-trade", "igbo-childhood"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "periplusoferythr00schouoft",
    title: "The Periplus of the Erythraean Sea: Travel and Trade in the Indian Ocean",
    creator: "Anonymous Alexandrian Navigator (tr. Wilfred H. Schoff)",
    year: 1912,
    historicalYear: 60,
    region: "africa",
    dossierSlugs: ["aksum-red-sea-350", "meroe-kush-25bce", "madurai-sangam-literature-200"],
    politySlugs: ["kingdom-of-kush"],
    topics: ["red-sea", "adulis", "monsoon-navigation", "ivory-spices"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "historyofyorubas00john",
    title:
      "The History of the Yorubas: From the Earliest Times to the Beginning of the British Protectorate",
    creator: "Samuel Johnson",
    year: 1921,
    historicalYear: 1897,
    region: "africa",
    dossierSlugs: ["ile-ife-oyo-yoruba-1300"],
    politySlugs: ["oyo-empire"],
    topics: ["oyo-empire", "ile-ife", "oral-chronicle", "yoruba-institutions"],
    sourceBasis: "pd-us",
  },

  // ── Central Asia & Steppe (7) ───────────────────────────────────────────────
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
  {
    iaId: "india.history.resource.105828",
    title: "The Tarikh-i-Rashidi: A History of the Moghuls of Central Asia",
    creator: "Mirza Muhammad Haidar Dughlat (tr. E. Denison Ross & N. Elias)",
    year: 1895,
    historicalYear: 1546,
    region: "central-asia-steppe",
    dossierSlugs: ["kashgar-balasagun-1070", "herat-nishapur-khorasan-1480"],
    topics: ["kashgar", "chagatai-chronicle", "pamirs", "kashmir"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "narrativeembass01markgoog",
    title:
      "Narrative of the Embassy of Ruy Gonzalez de Clavijo to the Court of Timour at Samarcand, A.D. 1403–6",
    creator: "Ruy González de Clavijo (tr. Clements R. Markham)",
    year: 1859,
    historicalYear: 1406,
    region: "central-asia-steppe",
    dossierSlugs: ["herat-nishapur-khorasan-1480", "merv-khayyam-observatory-1118"],
    politySlugs: ["timurid-empire"],
    topics: ["samarkand", "timurid-court", "postal-stations", "silk-caravans"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "turkistannotesa03schugoog",
    title: "Turkistan: Notes of a Journey in Russian Turkistan, Khokand, Bukhara, and Kuldja",
    creator: "Eugene Schuyler",
    year: 1876,
    historicalYear: 1873,
    region: "central-asia-steppe",
    dossierSlugs: ["tashkent-bukhara-jadids-1880", "samanid-bukhara-950"],
    topics: ["tashkent", "bukhara", "oasis-irrigation", "bazaars"],
    sourceBasis: "pd-us",
  },

  // ── Europe (7) ──────────────────────────────────────────────────────────────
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
  {
    iaId: "praisefolly01erasgoog",
    title: "The Praise of Folly",
    creator: "Desiderius Erasmus",
    year: 1887,
    historicalYear: 1511,
    region: "europe",
    dossierSlugs: ["florence-venice-anatomy-1510"],
    topics: ["satire", "humanism", "renaissance-print", "scholasticism"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "chiefworksofbene02spin",
    title: "The Chief Works of Benedict de Spinoza, Vol. 2 (Ethics & Correspondence)",
    creator: "Baruch Spinoza (tr. R. H. M. Elwes)",
    year: 1891,
    historicalYear: 1677,
    region: "europe",
    dossierSlugs: ["amsterdam-finance-1602", "galileo-scientific-revolution-1610"],
    politySlugs: ["dutch-republic"],
    topics: ["ethics", "natural-philosophy", "tolerance", "optics"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "onthenatureof00lucruoft",
    title: "On the Nature of Things (De Rerum Natura)",
    creator: "Titus Lucretius Carus (tr. Robert Allison)",
    year: 1919,
    historicalYear: -55,
    region: "europe",
    dossierSlugs: ["florence-venice-anatomy-1510", "athens-persia-480bce"],
    topics: ["atomism", "epicureanism", "natural-philosophy", "didactic-verse"],
    sourceBasis: "pd-us",
  },

  // ── Southeast Asia & Oceania (7) ────────────────────────────────────────────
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
  {
    iaId: "historyofsumatra00mars",
    title: "The History of Sumatra",
    creator: "William Marsden",
    year: 1811,
    historicalYear: 1783,
    region: "southeast-asia-oceania",
    dossierSlugs: ["srivijaya-chola-1025", "banda-ternate-spices-1610"],
    topics: ["sumatra", "rejang-script", "pepper-trade", "customary-law"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "in.ernet.dli.2015.189298",
    title: "The Book of Duarte Barbosa, Vol. 1",
    creator: "Duarte Barbosa (tr. Mansel Longworth Dames)",
    year: 1918,
    historicalYear: 1518,
    region: "southeast-asia-oceania",
    dossierSlugs: [
      "hoi-an-johor-trade-1650",
      "banda-ternate-spices-1610",
      "calicut-muscat-kamal-1495",
    ],
    topics: ["indian-ocean", "malacca", "spice-trade", "port-customs"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "hawaiianantiquit00malorich",
    title: "Hawaiian Antiquities (Moolelo Hawaii)",
    creator: "Davida Malo (tr. Nathaniel B. Emerson)",
    year: 1903,
    historicalYear: 1853,
    region: "southeast-asia-oceania",
    dossierSlugs: ["polynesia-wayfinding-900", "hokulea-pacific-revival-1976"],
    topics: ["polynesian-canoes", "hawaii", "astronomy", "oral-tradition"],
    sourceBasis: "pd-us",
  },

  // ── Americas (7) ────────────────────────────────────────────────────────────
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
  {
    iaId: "india.history.resource.110615",
    title: "The Popol Vuh: The Mythic and Heroic Sagas of the Kiches of Central America",
    creator: "K'iche' Maya Tradition (ed. Lewis Spence)",
    year: 1908,
    historicalYear: 1554,
    region: "americas",
    dossierSlugs: ["palenque-maya-science-680", "teotihuacan-tikal-378"],
    politySlugs: ["mayan-city-states"],
    topics: ["maya-cosmology", "kiche", "maize", "oral-chronicle"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "travelsofpedrode33ciez",
    title: "The Travels of Pedro de Cieza de León, A.D. 1532–50",
    creator: "Pedro de Cieza de León (tr. Clements R. Markham)",
    year: 1864,
    historicalYear: 1553,
    region: "americas",
    dossierSlugs: ["cusco-andes-1532", "tiwanaku-wari-750", "potosi-manila-1580"],
    politySlugs: ["inca-empire"],
    topics: ["andean-highways", "potosi", "tambo-storehouses", "cusco"],
    sourceBasis: "pd-us",
  },
  {
    iaId: "soulsblackfolke03boisgoog",
    title: "The Souls of Black Folk: Essays and Sketches",
    creator: "W. E. B. Du Bois",
    year: 1903,
    historicalYear: 1903,
    region: "americas",
    dossierSlugs: ["rochester-frederick-douglass-1845"],
    politySlugs: ["united-states-of-america"],
    topics: ["reconstruction", "education", "sorrow-songs", "civic-rights"],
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

import type { MediaAsset, PdBasis, SourceCitation } from "@palimpsest/schema";
import { parseCommonsPage, verifyArchiveClearance } from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

const DECODER = new TextDecoder();

function archiveCitation(
  id: string,
  source: "paper-lanterns" | "akshara",
  title: string,
  license: string,
  clearance: { pubYear: number; authorDeathYear?: number; pdBasis: PdBasis },
  url?: string,
): SourceCitation {
  return {
    id,
    source,
    title,
    ...(url ? { url } : {}),
    license,
    pdBasis: verifyArchiveClearance({ id, ...clearance }),
  };
}

function museumCitation(id: string, title: string, url: string): SourceCitation {
  return { id, source: "museum-cc0", title, url, license: "CC0-1.0", pdBasis: "cc0" };
}

function wpCitation(id: string, title: string, url: string): SourceCitation {
  return {
    id,
    source: "wikipedia",
    title: `Wikipedia — ${title}`,
    url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

function wsCitation(id: string, title: string, url: string): SourceCitation {
  return {
    id,
    source: "wikisource",
    title,
    url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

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
    url: "https://doi.org/10.1038/sdata.2016.34",
    license: "CC-BY-4.0",
    pdBasis: "cc-by",
  },
  modelski: {
    id: "modelski",
    source: "modelski",
    title: "Modelski & Archaeological Ancient Urban Population Estimates",
    url: "https://doi.org/10.1038/sdata.2016.34",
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
    url: "https://archive.org/details/lettersreceivedb01east",
    license: "Public domain (US pre-1930 print; diplomatic digitization)",
    pdBasis: verifyArchiveClearance({ id: "plEic1", pubYear: 1896, pdBasis: "pd-us" }),
  },
  plNewton: {
    id: "plNewton",
    source: "paper-lanterns",
    title: "Paper Lanterns — Four Letters from Sir Isaac Newton to Doctor Bentley (1756)",
    url: "https://en.wikisource.org/wiki/Four_Letters_from_Sir_Isaac_Newton_to_Doctor_Bentley",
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
    url: "https://archive.org/details/lettersofcortesf01cort",
    license: "Public domain (US 1908 print; diplomatic digitization)",
    pdBasis: verifyArchiveClearance({ id: "plCortes", pubYear: 1908, pdBasis: "pd-us" }),
  },
  akMughal: {
    id: "akMughal",
    source: "akshara",
    title: "Project Akshara — Jadunath Sarkar, The Mughal Administration (1920)",
    url: "https://archive.org/details/mughaladministra00sark",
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
    url: "https://en.wikisource.org/wiki/Periplus_of_the_Erythraean_Sea",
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
  plFiftyFamous: archiveCitation(
    "plFiftyFamous",
    "paper-lanterns",
    "Paper Lanterns — Curtis Gentry (ed.), Fifty Famous Letters of History (1930)",
    "Public domain (US 1930 print; diplomatic digitization)",
    { pubYear: 1930, pdBasis: "pd-us" },
    "https://archive.org/details/fiftyfamouslette0000curt",
  ),
  plEic4: archiveCitation(
    "plEic4",
    "paper-lanterns",
    "Paper Lanterns — Letters Received by the East India Company, Vol. IV (1616, ed. William Foster 1900)",
    "Public domain worldwide (1900 print)",
    { pubYear: 1900, pdBasis: "pd-worldwide" },
    "https://archive.org/details/lettersreceivedb04east",
  ),
  plEic5: archiveCitation(
    "plEic5",
    "paper-lanterns",
    "Paper Lanterns — Letters Received by the East India Company, Vol. V (1617, ed. William Foster 1901)",
    "Public domain (US 1901 print; diplomatic digitization)",
    { pubYear: 1901, pdBasis: "pd-us" },
    "https://archive.org/details/in.ernet.dli.2015.529466",
  ),
  plAurangzeb: archiveCitation(
    "plAurangzeb",
    "paper-lanterns",
    "Paper Lanterns — Aurangzeb, Ruka'at-i-Alamgiri (tr. Jamshedji Hormasji Bilimoriya, 1908)",
    "Public domain (US 1908 print; diplomatic digitization)",
    { pubYear: 1908, pdBasis: "pd-us" },
    "https://archive.org/details/rukaatialamgirio00aurarich",
  ),
  plTipu: archiveCitation(
    "plTipu",
    "paper-lanterns",
    "Paper Lanterns — Select Letters of Tippoo Sultan to Various Public Functionaries (tr. William Kirkpatrick, 1811)",
    "Public domain worldwide (1811 print)",
    { pubYear: 1811, pdBasis: "pd-worldwide" },
    "https://archive.org/details/selectlettersoft00tipu",
  ),
  plMill: archiveCitation(
    "plMill",
    "paper-lanterns",
    "Paper Lanterns — The Letters of John Stuart Mill, Vol. I (ed. Hugh S. R. Elliot, 1910)",
    "Public domain (US 1910 print; diplomatic digitization)",
    { pubYear: 1910, pdBasis: "pd-us" },
    "https://archive.org/details/lettersofjsmill01milluoft",
  ),
  plFaraday: archiveCitation(
    "plFaraday",
    "paper-lanterns",
    "Paper Lanterns — The Letters of Faraday and Schoenbein, 1836–1862 (ed. Kahlbaum & Darbishire, 1899)",
    "Public domain worldwide (1899 print)",
    { pubYear: 1899, pdBasis: "pd-worldwide" },
    "https://archive.org/details/lettersoffaraday00fararich",
  ),
  plHumboldt: archiveCitation(
    "plHumboldt",
    "paper-lanterns",
    "Paper Lanterns — Letters of Alexander von Humboldt to Varnhagen von Ense, 1827–1858 (tr. Friedrich Kapp, 1860)",
    "Public domain worldwide (1860 print)",
    { pubYear: 1860, pdBasis: "pd-worldwide" },
    "https://archive.org/details/alexandlettersof00humbrich",
  ),
  plTagoreFriend: archiveCitation(
    "plTagoreFriend",
    "paper-lanterns",
    "Paper Lanterns — Rabindranath Tagore, Letters to a Friend (ed. C. F. Andrews, 1928)",
    "Public domain (US 1928 print; diplomatic digitization)",
    { pubYear: 1928, pdBasis: "pd-us" },
    "https://archive.org/details/letterstofriend00tago",
  ),
  plBapuMira: archiveCitation(
    "plBapuMira",
    "paper-lanterns",
    "Paper Lanterns — M. K. Gandhi, Bapu's Letters to Mira [1924–1948] (1949)",
    "Public domain worldwide (author d. 1948)",
    { pubYear: 1949, authorDeathYear: 1948, pdBasis: "pd-worldwide" },
    "https://archive.org/details/bapusletterstomi00gand",
  ),
  plVivekananda: archiveCitation(
    "plVivekananda",
    "paper-lanterns",
    "Paper Lanterns — Letters of Swami Vivekananda (1944)",
    "Public domain worldwide (author d. 1902)",
    { pubYear: 1944, authorDeathYear: 1902, pdBasis: "pd-worldwide" },
    "https://en.wikisource.org/wiki/The_Complete_Works_of_Swami_Vivekananda/Volume_6/Epistles_-_Second_Series",
  ),
  plToruDutt: archiveCitation(
    "plToruDutt",
    "paper-lanterns",
    "Paper Lanterns — Harihar Das (ed.), Life and Letters of Toru Dutt (1921)",
    "Public domain (US 1921 print; diplomatic digitization)",
    { pubYear: 1921, pdBasis: "pd-us" },
    "https://archive.org/details/lifelettersoftor00duttuoft",
  ),
  akMoreland1623: archiveCitation(
    "akMoreland1623",
    "akshara",
    "Project Akshara — W. H. Moreland, From Akbar to Aurangzeb (1923)",
    "Public domain worldwide (author d. 1938; 1923 print)",
    { pubYear: 1923, authorDeathYear: 1938, pdBasis: "pd-worldwide" },
    "https://archive.org/details/bwb_KV-449-199",
  ),
  akEicFirstBook: archiveCitation(
    "akEicFirstBook",
    "akshara",
    "Project Akshara — Birdwood & Foster, EIC First Letter Book (1600–1619, pub. 1893)",
    "Public domain worldwide (1893 print)",
    { pubYear: 1893, pdBasis: "pd-worldwide" },
    "https://archive.org/details/registerofletter00eastuoft",
  ),
  akFoster1661: archiveCitation(
    "akFoster1661",
    "akshara",
    "Project Akshara — William Foster, The English Factories in India, 1661–1664 (1923)",
    "Public domain (US 1923 print; diplomatic digitization)",
    { pubYear: 1923, pdBasis: "pd-us" },
    "https://archive.org/details/englishfactories11fost",
  ),
  akBuchanan1: archiveCitation(
    "akBuchanan1",
    "akshara",
    "Project Akshara — Francis Buchanan, A Journey from Madras through Mysore, Canara, and Malabar, Vol. I (1807)",
    "Public domain worldwide (1807 print; author d. 1829)",
    { pubYear: 1807, authorDeathYear: 1829, pdBasis: "pd-worldwide" },
    "https://archive.org/details/journeyfrommadra01hami_2",
  ),
  akJackFaridpur: archiveCitation(
    "akJackFaridpur",
    "akshara",
    "Project Akshara — J. C. Jack, The Economic Life of a Bengal District (1916)",
    "Public domain (US 1916 print; diplomatic digitization)",
    { pubYear: 1916, pdBasis: "pd-us" },
    "https://archive.org/details/economiclifeofbe00jackuoft",
  ),
  akNaoroji: archiveCitation(
    "akNaoroji",
    "akshara",
    "Project Akshara — Dadabhai Naoroji, Poverty and Un-British Rule in India (1901)",
    "Public domain worldwide (author d. 1917)",
    { pubYear: 1901, authorDeathYear: 1917, pdBasis: "pd-worldwide" },
    "https://archive.org/details/povertyunbritish00naoruoft",
  ),
  akDuttEarly: archiveCitation(
    "akDuttEarly",
    "akshara",
    "Project Akshara — Romesh Chunder Dutt, The Economic History of India Under Early British Rule (1906)",
    "Public domain worldwide (author d. 1909)",
    { pubYear: 1906, authorDeathYear: 1909, pdBasis: "pd-worldwide" },
    "https://archive.org/details/ed2economichisto00dutt",
  ),
  metCc0: museumCitation(
    "metCc0",
    "The Metropolitan Museum of Art — Open Access CC0 Collection",
    "https://www.metmuseum.org/about-the-met/policies-and-documents/open-access",
  ),
  cmaCc0: museumCitation(
    "cmaCc0",
    "Cleveland Museum of Art — Open Access CC0 Collection",
    "https://www.clevelandart.org/open-access-overview",
  ),
  nomismaCc0: museumCitation(
    "nomismaCc0",
    "Nomisma.org — Open Numismatic Linked Data (Mints & Coinage)",
    "https://nomisma.org/",
  ),
  wpUrIndus: wpCitation(
    "wpUrIndus",
    "Ur III, Dilmun & Indus Valley Civilization",
    "https://en.wikipedia.org/wiki/Ur",
  ),
  wpAlexandriaMaurya: wpCitation(
    "wpAlexandriaMaurya",
    "Ptolemaic Alexandria & the Maurya Empire",
    "https://en.wikipedia.org/wiki/Ashoka",
  ),
  wpChangan: wpCitation(
    "wpChangan",
    "Tang Chang'an, Dunhuang & Battle of Talas",
    "https://en.wikipedia.org/wiki/Chang%27an",
  ),
  wpBaghdad: wpCitation(
    "wpBaghdad",
    "Abbasid Baghdad & the House of Wisdom",
    "https://en.wikipedia.org/wiki/House_of_Wisdom",
  ),
  wpCordoba: wpCitation(
    "wpCordoba",
    "Caliphate of Córdoba & Andalusi Scholarship",
    "https://en.wikipedia.org/wiki/Caliphate_of_C%C3%B3rdoba",
  ),
  wpSrivijayaChola: wpCitation(
    "wpSrivijayaChola",
    "Srivijaya, Nagapattinam & Chola Maritime Expeditions",
    "https://en.wikipedia.org/wiki/Chola_invasion_of_Srivijaya",
  ),
  wpCahokia: wpCitation(
    "wpCahokia",
    "Cahokia Mounds, Mississippian Networks & Chaco Canyon",
    "https://en.wikipedia.org/wiki/Cahokia",
  ),
  wpAngkor: wpCitation(
    "wpAngkor",
    "Angkor Thom, Baray Hydraulics & Jayavarman VII",
    "https://en.wikipedia.org/wiki/Angkor_Thom",
  ),
  wpKarakorum: wpCitation(
    "wpKarakorum",
    "Karakorum & the Mongol Yam Relay",
    "https://en.wikipedia.org/wiki/Karakorum",
  ),
  wpKilwaZimbabwe: wpCitation(
    "wpKilwaZimbabwe",
    "Kilwa Kisiwani & Great Zimbabwe",
    "https://en.wikipedia.org/wiki/Kilwa_Sultanate",
  ),
  wpBenin: wpCitation(
    "wpBenin",
    "Kingdom of Benin, Queen Idia & Edo Brassworks",
    "https://en.wikipedia.org/wiki/Kingdom_of_Benin",
  ),
  wpIsfahan: wpCitation(
    "wpIsfahan",
    "Safavid Isfahan & New Julfa Silk Networks",
    "https://en.wikipedia.org/wiki/New_Julfa",
  ),
  wpPaper: wpCitation(
    "wpPaper",
    "History of Paper & Eurasian Print Diffusion",
    "https://en.wikipedia.org/wiki/History_of_paper",
  ),
  wpSpiceTrade: wpCitation(
    "wpSpiceTrade",
    "Spice Trade & Maritime Compass Navigation",
    "https://en.wikipedia.org/wiki/Spice_trade",
  ),
  wpQuarantine: wpCitation(
    "wpQuarantine",
    "History of Quarantine, Public Hospitals & Epidemiology",
    "https://en.wikipedia.org/wiki/Quarantine",
  ),
  wpLoanwords: wpCitation(
    "wpLoanwords",
    "Loanwords, Sanskrit/Arabic Etymology & Monsoon Trade Vocabularies",
    "https://en.wikipedia.org/wiki/Loanword",
  ),
  wpHundiFinance: wpCitation(
    "wpHundiFinance",
    "Flying Cash (Feiqian), Suftaja, Hundi & Bills of Exchange",
    "https://en.wikipedia.org/wiki/Hundi",
  ),
  wsAshoka: wsCitation(
    "wsAshoka",
    "Ashoka — Edicts of Asoka (Pillar & Rock Edicts; tr. Vincent Smith 1909)",
    "https://en.wikisource.org/wiki/Asoka_-_the_Buddhist_Emperor_of_India/Chapter_5",
  ),
  wsRubruck: wsCitation(
    "wsRubruck",
    "William of Rubruck — Journey to the Eastern Parts of the World (tr. W. W. Rockhill 1900)",
    "https://en.wikisource.org/wiki/The_journey_of_William_of_Rubruck_to_the_eastern_parts_of_the_world,_1253-55",
  ),
  wsZhouDaguan: wsCitation(
    "wsZhouDaguan",
    "Zhou Daguan — The Customs of Cambodia (1297, tr. Paul Pelliot 1902)",
    "https://archive.org/details/b29004967",
  ),
  wpSilkRoadBuddhism: wpCitation(
    "wpSilkRoadBuddhism",
    "Silk Road Transmission of Buddhism, Gandhara & Dunhuang",
    "https://en.wikipedia.org/wiki/Silk_Road_transmission_of_Buddhism",
  ),
  wpSilverTrade: wpCitation(
    "wpSilverTrade",
    "Global Silver Trade from the 16th to 19th Centuries & Manila Galleons",
    "https://en.wikipedia.org/wiki/Global_silver_trade_from_the_16th_to_19th_centuries",
  ),
  wpGunpowder: wpCitation(
    "wpGunpowder",
    "History of Gunpowder & Early Firearms Diffusion",
    "https://en.wikipedia.org/wiki/History_of_gunpowder",
  ),
  wpMonsoonIslam: wpCitation(
    "wpMonsoonIslam",
    "Spread of Islam in Southeast Asia & the Indian Ocean World",
    "https://en.wikipedia.org/wiki/Spread_of_Islam_in_Southeast_Asia",
  ),
  wpHistoryOfScience: wpCitation(
    "wpHistoryOfScience",
    "History of Medicine, Chemistry, Antibiotics & Molecular Biology",
    "https://en.wikipedia.org/wiki/History_of_science",
  ),
  wpTelegraphInternet: wpCitation(
    "wpTelegraphInternet",
    "Submarine Communications Cable, Transistor & History of the Internet",
    "https://en.wikipedia.org/wiki/Submarine_communications_cable",
  ),
  wpTeaTrade: wpCitation(
    "wpTeaTrade",
    "History of Tea, Canton System & Global Commodity Exchanges",
    "https://en.wikipedia.org/wiki/History_of_tea",
  ),
  wpRiceHistory: wpCitation(
    "wpRiceHistory",
    "History of Rice Cultivation Across Monsoon Asia, West Africa & the Americas",
    "https://en.wikipedia.org/wiki/History_of_rice_cultivation",
  ),
  wpCacaoChocolate: wpCitation(
    "wpCacaoChocolate",
    "History of Cacao Cultivation & Global Chocolate Drinks",
    "https://en.wikipedia.org/wiki/History_of_chocolate",
  ),
  wpCitrusHistory: wpCitation(
    "wpCitrusHistory",
    "Citrus Domestication & Diffusion Across the Indian Ocean & Mediterranean",
    "https://en.wikipedia.org/wiki/Citrus",
  ),
  wpPotatoHistory: wpCitation(
    "wpPotatoHistory",
    "Andean Potato Domestication & Eurasian Agrarian Transformation",
    "https://en.wikipedia.org/wiki/History_of_the_potato",
  ),
  wpAlphabetHistory: wpCitation(
    "wpAlphabetHistory",
    "Proto-Sinaitic, Phoenician, Aramaic, Brahmi & Hangul Writing Traditions",
    "https://en.wikipedia.org/wiki/History_of_the_alphabet",
  ),
  wpPanchatantra: wpCitation(
    "wpPanchatantra",
    "Panchatantra, Kalila wa-Dimna & Cross-Cultural Fable Transmission",
    "https://en.wikipedia.org/wiki/Panchatantra",
  ),
  wpDictionaryHistory: wpCitation(
    "wpDictionaryHistory",
    "History of Bilingual Lexicons, Glossary Scrolls & Modern Dictionaries",
    "https://en.wikipedia.org/wiki/Dictionary",
  ),
  wpLibrariesHistory: wpCitation(
    "wpLibrariesHistory",
    "History of Libraries from Nineveh & Alexandria to Timbuktu & Public Reading Rooms",
    "https://en.wikipedia.org/wiki/History_of_libraries",
  ),
  wpCoinageHistory: wpCitation(
    "wpCoinageHistory",
    "History of Coinage, Stamped Bullion & Maritime Silver Standards",
    "https://en.wikipedia.org/wiki/History_of_coins",
  ),
  wpCalendarClock: wpCitation(
    "wpCalendarClock",
    "History of the Seven-Day Week, Astronomical Water Clocks & Mechanical Timekeeping",
    "https://en.wikipedia.org/wiki/Seven-day_week",
  ),
  wpDoubleEntry: wpCitation(
    "wpDoubleEntry",
    "Maritime Insurance, Commenda Partnerships & Double-Entry Bookkeeping",
    "https://en.wikipedia.org/wiki/Double-entry_bookkeeping",
  ),
  wpConstitutionLaw: wpCitation(
    "wpConstitutionLaw",
    "Law Codes, Written Constitutions, Habeas Corpus & Abolitionist Declarations",
    "https://en.wikipedia.org/wiki/Constitution",
  ),
  wpEyeglassesOptics: wpCitation(
    "wpEyeglassesOptics",
    "History of Optics, Ibn al-Haytham's Kitab al-Manazir & Eyeglasses",
    "https://en.wikipedia.org/wiki/Glasses",
  ),
  wpBimaristan: wpCitation(
    "wpBimaristan",
    "Bimaristan Teaching Hospitals, Dispensaries & Civic Public Medicine",
    "https://en.wikipedia.org/wiki/Bimaristan",
  ),
  wpAlgebraAlgorithm: wpCitation(
    "wpAlgebraAlgorithm",
    "Al-Khwarizmi, Hindu-Arabic Calculation & the Etymology of Algorithm",
    "https://en.wikipedia.org/wiki/Muhammad_ibn_Musa_al-Khwarizmi",
  ),
  wpVaccinationHistory: wpCitation(
    "wpVaccinationHistory",
    "Inoculation & Variolation Practices Across Asia, Africa, Europe & the Americas",
    "https://en.wikipedia.org/wiki/Variolation",
  ),
  wpChessHistory: wpCitation(
    "wpChessHistory",
    "History of Chess: Chaturanga, Shatranj & European Board Rules",
    "https://en.wikipedia.org/wiki/History_of_chess",
  ),
  wpLuteOud: wpCitation(
    "wpLuteOud",
    "Barbat, Oud, Pipa & European Lute to Modern Six-String Guitar",
    "https://en.wikipedia.org/wiki/Oud",
  ),
  wpPorcelainCobalt: wpCitation(
    "wpPorcelainCobalt",
    "Persian Cobalt Pigment, Jingdezhen Blue-and-White Porcelain & Global Ceramics",
    "https://en.wikipedia.org/wiki/Blue_and_white_pottery",
  ),
  wpSilkDrawloom: wpCitation(
    "wpSilkDrawloom",
    "Chinese Drawlooms, Persian Brocade, Jacquard Punch Cards & Computing History",
    "https://en.wikipedia.org/wiki/Drawloom",
  ),
  wpArchDome: wpCitation(
    "wpArchDome",
    "Roman, Byzantine, Islamic & Persian Dome Engineering Across Eurasia",
    "https://en.wikipedia.org/wiki/Dome",
  ),
  wpAstrolabe: wpCitation(
    "wpAstrolabe",
    "History of the Planispheric Astrolabe & Navigational Star Tables",
    "https://en.wikipedia.org/wiki/Astrolabe",
  ),
  wpBotanicalGarden: wpCitation(
    "wpBotanicalGarden",
    "Persian Gardens, Aztec Chinampas, Paduan & Colonial Botanical Gardens",
    "https://en.wikipedia.org/wiki/Botanical_garden",
  ),
} satisfies Record<string, SourceCitation>;

export function collectSources(ids: readonly (keyof typeof COMMON_SOURCES)[]): SourceCitation[] {
  return ids.map((id) => COMMON_SOURCES[id]);
}

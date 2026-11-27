import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  type HistoricalCity,
  HistoricalCitySchema,
  type LanguagePoint,
  type Year,
} from "@palimpsest/schema";
import { type GlottologFamily, type GlottologLanguage, parseChandler } from "../sources/index.ts";

const CHANDLER_WIKI_OVERRIDES = new Map<string, string>([
  ["Achin|Indonesia", "Banda Aceh"],
  ["Aksu|China", "Aksu City"],
  ["Albany|United States of America", "Albany, New York"],
  ["Al-Hasa|Saudi Arabia", "Al-Ahsa Oasis"],
  ["Amber|India", "Amber, India"],
  ["Anantpur|India", "Anantapur"],
  ["Ao|China", "Zhengzhou Shang City"],
  ["Apamea|Turkey", "Apamea, Syria"],
  ["Ayutthaya|Thailand", "Phra Nakhon Si Ayutthaya (city)"],
  ["Bantam|Indonesia", "Old Banten"],
  ["Broach|India", "Bharuch"],
  ["Chanchan|Peru", "Chan Chan"],
  ["Cholula|Mexico", "Cholula, Puebla"],
  ["Cyrene|Libya", "Cyrene, Libya"],
  ["Dali|China", "Dali City"],
  ["Daulatabad|India", "Daulatabad Fort"],
  ["Dienne|Mali", "Djenné"],
  ["Dienne|Senegal", "Djenné"],
  ["Dongo|Angola", "Kingdom of Ndongo"],
  ["Duhuang|China", "Dunhuang"],
  ["Dumyat|Egypt", "Damietta"],
  ["Fez|Morocco", "Fez, Morocco"],
  ["Gauda|India", "Gauḍa (city)"],
  ["Hazor|Israel", "Tel Hazor"],
  ["Ho Chi Minh|Vietnam", "Ho Chi Minh City"],
  ["Hormuz|Iran", "Kingdom of Hormuz"],
  ["Hue|Vietnam", "Huế"],
  ["Jaunpur|India", "Jaunpur, Uttar Pradesh"],
  ["Kanauji|India", "Kannauj"],
  ["Kano|Nigeria", "Kano (city)"],
  ["Kashi|China", "Kashgar"],
  ["Katsina|Nigeria", "Katsina (city)"],
  ["Kebbi|Nigeria", "Kingdom of Kebbi"],
  ["Kolar|India", "Kolar, Karnataka"],
  ["Kush|Egypt", "Napata"],
  ["Loango|Congo", "Kingdom of Loango"],
  ["Lucheng|China", "Lucheng District, Changzhi"],
  ["Mandu|India", "Mandu, Madhya Pradesh"],
  ["Mansura|Pakistan", "Mansura, Sindh"],
  ["Masenya|Chad", "Massénya"],
  ["Mengo|Uganda", "Mengo, Uganda"],
  ["Merida|Mexico", "Mérida, Yucatán"],
  ["Nanhai|China", "Nanhai, Foshan"],
  ["New York|United States of America", "New York City"],
  ["Nkazargamu|Nigeria", "Ngazargamu"],
  ["Oyo|Nigeria", "Oyo-Ile"],
  ["Patan|India", "Patan, Gujarat"],
  ["Perm|Russian Federation", "Perm, Russia"],
  ["Potosi|Bolivia", "Potosí"],
  ["Providence|United States of America", "Providence, Rhode Island"],
  ["Rabba|Nigeria", ""],
  ["Richmond|United States of America", "Richmond, Virginia"],
  ["Salvador|Brazil", "Salvador, Bahia"],
  ["Shizuoka|Japan", "Shizuoka (city)"],
  ["Sukhothai|Thailand", "Sukhothai Historical Park"],
  ["Syracuse|Greece", "Syracuse, Sicily"],
  ["Targoviste|Romania", "Târgoviște"],
  ["Texcoco|Mexico", "Tetzcoco (altepetl)"],
  ["Thebes|Egypt", "Thebes, Egypt"],
  ["Tripoli|Libya", "Tripoli, Libya"],
  ["Tyre|Lebanon", "Tyre, Lebanon"],
  ["Tzintzuntzan|Mexico", "Tzintzuntzan (Mesoamerican site)"],
  ["Uralsk|Kazakhstan", "Oral, Kazakhstan"],
  ["Vaishali|India", "Vaishali (ancient city)"],
  ["Xian|China", "Xi'an"],
  ["Yadz|Iran", "Yazd"],
  ["Yamaguchi|Japan", "Yamaguchi (city)"],
  ["Tombouctou|Mali", "Timbuktu"],
  ["Cordoba|Spain", "Córdoba, Spain"],
  ["Alexandria|Egypt", "Alexandria"],
  ["Benin|Nigeria", "Benin City"],
  ["Santiago|Chile", "Santiago"],
  ["Toledo|Spain", "Toledo, Spain"],
  ["Valencia|Spain", "Valencia"],
  ["Leon|Spain", "León, Spain"],
  ["Peking|China", "Beijing"],
  ["Canton|China", "Guangzhou"],
  ["Madras|India", "Chennai"],
  ["Bombay|India", "Mumbai"],
  ["Calcutta|India", "Kolkata"],
  ["Nanking|China", "Nanjing"],
  ["Kiev|Ukraine", "Kyiv"],
  ["Smyrna|Turkey", "İzmir"],
  ["Constantinople|Turkey", "Istanbul"],
]);

/** Resolve an English Wikipedia candidate title for a Chandler city record. */
export function resolveCityWikiTitle(name: string, country: string): string {
  return CHANDLER_WIKI_OVERRIDES.get(`${name}|${country}`) ?? name;
}

function mergeAnchorCity(byKey: Map<string, HistoricalCity>, anchor: HistoricalCity): void {
  const key = `${anchor.name}|${anchor.country}`;
  const existing = byKey.get(key);
  if (!existing) {
    byKey.set(key, HistoricalCitySchema.parse(anchor));
    return;
  }
  const merged = new Map(existing.samples);
  for (const [y, pop] of anchor.samples) {
    if (!merged.has(y)) merged.set(y, pop);
  }
  const sorted = [...merged.entries()].sort((a, b) => a[0] - b[0]);
  const endedYear = anchor.endedYear ?? existing.endedYear;
  byKey.set(
    key,
    HistoricalCitySchema.parse({
      ...existing,
      samples: sorted,
      ...(endedYear !== undefined ? { endedYear } : {}),
    }),
  );
}

/** Parse Chandler urban population CSV + curated archaeological anchors into HistoricalCity records. */
export function buildCities(csvPath: string): HistoricalCity[] {
  const byKey = new Map<string, HistoricalCity>();
  if (existsSync(csvPath)) {
    for (const c of parseChandler(new Uint8Array(readFileSync(csvPath)))) {
      if (c.populations.length === 0 || Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180) continue;
      const key = `${c.city}|${c.country}`;
      const endedYear = CITY_ENDED_YEARS.get(key);
      byKey.set(
        key,
        HistoricalCitySchema.parse({
          name: c.city,
          country: c.country,
          coords: [round3(c.lon), round3(c.lat)],
          samples: c.populations.map((p) => [p.year, p.population] as const),
          ...(endedYear !== undefined ? { endedYear } : {}),
        }),
      );
    }
  }
  for (const anchor of ANCHOR_CITIES) mergeAnchorCity(byKey, anchor);
  return [...byKey.values()];
}

/** Historical terminal dates for destroyed or abandoned pre-modern cities in Chandler/Modelski. */
const CITY_ENDED_YEARS = new Map<string, Year>([
  ["Vijayanagar|India", 1565],
  ["Nineveh|Iraq", -612],
  ["Babylon|Iraq", -275],
  ["Angkor|Cambodia", 1431],
  ["Memphis|Egypt", 400],
  ["Teotihuacan|Mexico", 650],
]);

/** Extra Modelski / archaeological city anchors + early extensions missing in chandlerV2.csv. */
const ANCHOR_CITIES: readonly HistoricalCity[] = [
  {
    name: "Uruk",
    country: "Iraq",
    coords: [45.636, 31.322],
    samples: [
      [-3400, 20000],
      [-3100, 40000],
      [-2800, 80000],
      [-2300, 50000],
      [-1360, 25000],
    ],
    endedYear: -300,
  },
  {
    name: "Mohenjo-daro",
    country: "Pakistan",
    coords: [68.139, 27.329],
    samples: [
      [-2500, 35000],
      [-2200, 41000],
      [-1900, 20000],
    ],
    endedYear: -1700,
  },
  {
    name: "Harappa",
    country: "Pakistan",
    coords: [72.867, 30.629],
    samples: [
      [-2500, 23000],
      [-2100, 35000],
      [-1800, 15000],
    ],
    endedYear: -1700,
  },
  {
    name: "Muziris",
    country: "India",
    coords: [76.21, 10.16],
    samples: [
      [-100, 15000],
      [60, 35000],
      [300, 25000],
    ],
    endedYear: 1341,
  },
  {
    name: "Aksum",
    country: "Ethiopia",
    coords: [38.72, 14.12],
    samples: [
      [100, 20000],
      [400, 40000],
      [600, 30000],
    ],
    endedYear: 950,
  },
  {
    name: "Timbuktu",
    country: "Mali",
    coords: [-3.01, 16.77],
    samples: [
      [1325, 35000],
      [1500, 50000],
      [1600, 40000],
    ],
  },
  {
    name: "Great Zimbabwe",
    country: "Zimbabwe",
    coords: [30.933, -20.268],
    samples: [
      [1250, 12000],
      [1350, 18000],
      [1450, 10000],
    ],
    endedYear: 1500,
  },
  {
    name: "Tenochtitlan",
    country: "Mexico",
    coords: [-99.133, 19.435],
    samples: [
      [1400, 60000],
      [1500, 200000],
      [1519, 212500],
    ],
    endedYear: 1521,
  },
];

/** Top-level linguistic family homelands shown from 3400 BCE onward as cultural anchors. */
const TOP_FAMILY_IDS = new Set([
  "indo1319",
  "sino1245",
  "afro1255",
  "drav1251",
  "atla1278",
  "utoa1244",
  "aust1307",
  "turk1311",
  "ural1272",
  "maya1287",
  "quec1387",
  "taik1256",
  "aust1305",
  "mong1329",
  "nilo1247",
  "tupi1275",
]);

/** Priority living/classical ISO-639-3 codes guaranteed in global language sampling. */
export const PRIORITY_ISO_CODES = new Set([
  "san",
  "lat",
  "grc",
  "oty",
  "tam",
  "hin",
  "cmn",
  "arb",
  "swh",
  "pes",
  "pli",
  "xct",
  "nci",
  "non",
  "chu",
  "syc",
  "sux",
  "akk",
  "egy",
  "gez",
  "hbo",
  "ojp",
  "lzh",
  "jpn",
  "kor",
  "ben",
  "tel",
  "mar",
  "tur",
  "eng",
  "fra",
  "spa",
  "por",
  "rus",
  "amh",
  "yor",
  "hau",
  "ind",
  "tha",
  "vie",
]);

/** True historical lifespans overriding Glottolog's narrow grammatical documentation dates. */
const HISTORICAL_WINDOWS = new Map<string, readonly [Year, Year]>([
  ["sume1241", [-3400, -100]],
  ["egyp1246", [-3400, 400]],
  ["akka1240", [-2800, 100]],
  ["anci1244", [-1200, 200]],
  ["sans1269", [-1500, 1600]],
  ["lati1261", [-300, 1800]],
  ["anci1242", [-800, 300]],
  ["lite1248", [-500, 1919]],
  ["pali1273", [-300, 1200]],
  ["oldt1248", [-300, 700]],
  ["clas1252", [100, 1400]],
  ["geez1241", [100, 1700]],
  ["clas1254", [600, 1950]],
  ["oldj1239", [500, 1200]],
  ["oldn1244", [700, 1400]],
  ["chur1257", [860, 1700]],
  ["clas1250", [1300, 1800]],
]);

export const FALLBACK_LANGUAGES: readonly LanguagePoint[] = [
  {
    id: "fam-indo1319",
    name: "Indo-European Homeland",
    family: "Indo-European",
    macroarea: "Eurasia",
    coords: [33.207, 41.837],
    activeFrom: -3400,
    activeTo: 2024,
    isFamilyHomeland: true,
  },
  {
    id: "fam-drav1251",
    name: "Dravidian Homeland",
    family: "Dravidian",
    macroarea: "Eurasia",
    coords: [79.458, 22.001],
    activeFrom: -3400,
    activeTo: 2024,
    isFamilyHomeland: true,
  },
  {
    id: "sume1241",
    name: "Sumerian",
    family: "Sumerian isolate",
    macroarea: "Eurasia",
    coords: [45.667, 31.3],
    activeFrom: -3400,
    activeTo: -100,
  },
  {
    id: "sans1269",
    name: "Sanskrit",
    family: "Indo-European",
    macroarea: "Eurasia",
    coords: [77.0, 20.0],
    activeFrom: -1500,
    activeTo: 1600,
  },
  {
    id: "oldt1248",
    name: "Old Tamil",
    family: "Dravidian",
    macroarea: "Eurasia",
    coords: [78.0, 11.0],
    activeFrom: -300,
    activeTo: 700,
  },
  {
    id: "lati1261",
    name: "Latin",
    family: "Indo-European",
    macroarea: "Eurasia",
    coords: [12.45, 41.903],
    activeFrom: -300,
    activeTo: 1800,
  },
  {
    id: "clas1250",
    name: "Classical Nahuatl",
    family: "Uto-Aztecan",
    macroarea: "North America",
    coords: [-96.97, 19.72],
    activeFrom: 1300,
    activeTo: 1800,
  },
  {
    id: "stan1318",
    name: "Standard Arabic",
    family: "Afro-Asiatic",
    macroarea: "Eurasia",
    coords: [43.853, 27.963],
    activeFrom: 700,
    activeTo: 2024,
  },
  {
    id: "mand1415",
    name: "Mandarin Chinese",
    family: "Sino-Tibetan",
    macroarea: "Eurasia",
    coords: [116.228, 40.021],
    activeFrom: 1100,
    activeTo: 2024,
  },
  {
    id: "swah1253",
    name: "Swahili",
    family: "Atlantic-Congo",
    macroarea: "Africa",
    coords: [37.624, -8.256],
    activeFrom: 1100,
    activeTo: 2024,
  },
];

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function clampYear(y: number): Year {
  const c = Math.max(-3400, Math.min(2024, Math.round(y)));
  return (c === 0 ? 1 : c) as Year;
}

export function resolveLanguageSpan(lang: GlottologLanguage): { from: Year; to: Year } {
  const manual = HISTORICAL_WINDOWS.get(lang.glottocode);
  if (manual) return { from: manual[0], to: manual[1] };
  if (lang.firstDocumented !== undefined || lang.lastDocumented !== undefined) {
    const start = lang.firstDocumented ?? lang.lastDocumented ?? 1100;
    const end = lang.lastDocumented ?? lang.firstDocumented ?? 1800;
    return { from: clampYear(start), to: clampYear(end + 450) };
  }
  return { from: 1100, to: 2024 };
}

export function extractTopFamilyHomelands(families: readonly GlottologFamily[]): LanguagePoint[] {
  const points: LanguagePoint[] = [];
  for (const fam of families) {
    if (!TOP_FAMILY_IDS.has(fam.glottocode)) continue;
    if (fam.lat === undefined || fam.lon === undefined) continue;
    points.push({
      id: `fam-${fam.glottocode}`,
      name: `${fam.name} Homeland`,
      family: fam.name,
      macroarea: fam.macroarea ?? "Global",
      coords: [round3(fam.lon), round3(fam.lat)],
      activeFrom: -3400,
      activeTo: 2024,
      isFamilyHomeland: true,
    });
  }
  return points;
}

/** Write a valid empty 148-byte PMTiles v3 MVT archive stub for clean CI checkouts without data/. */
export function writePmtilesStub(
  destPath: string,
  layerId: string,
  minZoom: number,
  maxZoom: number,
): void {
  const meta = new TextEncoder().encode(
    JSON.stringify({ vector_layers: [{ id: layerId, minzoom: minZoom, maxzoom: maxZoom }] }),
  );
  const rootDir = new Uint8Array([0]);
  const buf = new Uint8Array(127 + rootDir.length + meta.length);
  const dv = new DataView(buf.buffer);
  buf.set(new TextEncoder().encode("PMTiles"), 0);
  buf[7] = 3;
  const setU64 = (off: number, val: number) => dv.setBigUint64(off, BigInt(val), true);
  setU64(8, 127);
  setU64(16, rootDir.length);
  setU64(24, 127 + rootDir.length);
  setU64(32, meta.length);
  setU64(40, 127 + rootDir.length + meta.length);
  setU64(48, 0);
  setU64(56, 127 + rootDir.length + meta.length);
  setU64(64, 0);
  buf[97] = 1;
  buf[98] = 1;
  buf[99] = 1;
  buf[100] = minZoom;
  buf[101] = maxZoom;
  dv.setInt32(102, -1800000000, true);
  dv.setInt32(106, -850000000, true);
  dv.setInt32(110, 1800000000, true);
  dv.setInt32(114, 850000000, true);
  buf.set(rootDir, 127);
  buf.set(meta, 127 + rootDir.length);
  mkdirSync(dirname(destPath), { recursive: true });
  writeFileSync(destPath, buf);
}

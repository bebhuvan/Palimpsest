import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { HistoricalCity, LanguagePoint, Year } from "@atlas/schema";
import type { GlottologFamily, GlottologLanguage } from "../sources/index.ts";

/** Historical terminal dates for destroyed or abandoned pre-modern cities in Chandler/Modelski. */
export const CITY_ENDED_YEARS = new Map<string, Year>([
  ["Vijayanagar|India", 1565],
  ["Nineveh|Iraq", -612],
  ["Babylon|Iraq", -275],
  ["Angkor|Cambodia", 1431],
  ["Memphis|Egypt", 400],
  ["Teotihuacan|Mexico", 650],
]);

/** Extra Modelski / archaeological city anchors + early extensions missing in chandlerV2.csv. */
export const ANCHOR_CITIES: readonly HistoricalCity[] = [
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

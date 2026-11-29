import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Coords,
  type PaperLanternsCollection,
  PaperLanternsCollectionSchema,
  type PaperLanternsVolumeSummary,
  PaperLanternsVolumeSummarySchema,
  type PdBasis,
  type PostmarkDispatch,
  PostmarkDispatchSchema,
  type SourceCitation,
  type WorldRegion,
  type Year,
  YearSchema,
} from "@palimpsest/schema";
import { z } from "zod";
import { verifyArchiveClearance } from "./clearance.ts";

const ManifestSchema = z.object({
  book_id: z.string().min(1),
  collection: z.string().min(1),
  title: z.string().min(1),
  letter_count: z.number().int().nonnegative(),
  rubric_score: z.number().min(0).max(100),
});

const IndexEntrySchema = z.object({
  letter_id: z.string().min(1),
  sender: z.string().nullable().optional(),
  recipient: z.string().nullable().optional(),
  header_label: z.string().nullable().optional(),
  dateline: z.string().nullable().optional(),
  incipit: z.string().nullable().optional(),
});

const LetterIndexSchema = z.object({
  letters: z.array(IndexEntrySchema),
});

const LetterBlocksSchema = z.object({
  blocks: z.array(
    z.object({
      type: z.string(),
      plain_text: z.string(),
      tagged_text: z.string().nullable().optional(),
    }),
  ),
});

interface PlacePin {
  name: string;
  coords: Coords;
}

interface GazetteerEntry extends PlacePin {
  patterns: readonly RegExp[];
}

interface VolumeRoutingMeta {
  region: WorldRegion;
  linkedDossierSlug?: string;
}

interface Post1930Clearance {
  pubYear: number;
  authorDeathYear: number;
  pdBasis: PdBasis;
}

const POST_1930_CLEARANCES: Readonly<Record<string, Post1930Clearance>> = {
  "vivekananda-letters-1944": { pubYear: 1944, authorDeathYear: 1902, pdBasis: "pd-worldwide" },
  "bapu-mira-letters": { pubYear: 1949, authorDeathYear: 1948, pdBasis: "pd-worldwide" },
  "gandhi-famous-letters-1947": { pubYear: 1947, authorDeathYear: 1948, pdBasis: "pd-india" },
  "gandhi-sardar-patel": { pubYear: 1957, authorDeathYear: 1948, pdBasis: "pd-india" },
  "rammohun-roy-letters-and-petitions": {
    pubYear: 1962,
    authorDeathYear: 1833,
    pdBasis: "pd-india",
  },
};

const VOLUME_ROUTING: Readonly<Record<string, VolumeRoutingMeta>> = {
  "eic-letters-received-vol-1-1602-1613": {
    region: "southeast-asia-oceania",
    linkedDossierSlug: "indian-ocean-1607",
  },
  "eic-letters-received-vol-2-1613-1615": {
    region: "east-asia",
    linkedDossierSlug: "hirado-ayutthaya-1615",
  },
  "eic-letters-received-vol-3-1615": {
    region: "south-asia",
    linkedDossierSlug: "hirado-ayutthaya-1615",
  },
  "eic-letters-received-vol-4-1616": {
    region: "east-asia",
    linkedDossierSlug: "hirado-ayutthaya-1615",
  },
  "eic-letters-received-vol-5-1617a": {
    region: "east-asia",
    linkedDossierSlug: "hirado-ayutthaya-1615",
  },
  "eic-letters-received-vol-6-1617b": {
    region: "south-asia",
    linkedDossierSlug: "indian-ocean-1607",
  },
  "rukaat-i-alamgiri-aurangzeb-1908": {
    region: "south-asia",
    linkedDossierSlug: "deccan-surat-1665",
  },
  "tipu-sultan-select-letters-1811": {
    region: "south-asia",
    linkedDossierSlug: "mysore-malabar-1792",
  },
  "broughton-mahratta-1809": { region: "south-asia" },
  "anandabai-joshee-life-letters-1888": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "rammohun-roy-life-letters-1914": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "rammohun-roy-letters-and-petitions": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "tagore-glimpses-of-bengal-1921": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "tagore-letters-1917": { region: "south-asia", linkedDossierSlug: "bengal-cosmopolis-1913" },
  "tagore-letters-to-a-friend-1928": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "toru-dutt-life-letters-1921": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "vivekananda-letters-1944": {
    region: "south-asia",
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
  "nehru-father-daughter-letters-1929": {
    region: "south-asia",
    linkedDossierSlug: "india-partition-1947",
  },
  "bapu-mira-letters": { region: "south-asia" },
  "gandhi-famous-letters-1947": {
    region: "south-asia",
    linkedDossierSlug: "india-partition-1947",
  },
  "gandhi-sardar-patel": { region: "south-asia", linkedDossierSlug: "india-partition-1947" },
  "forrest-bombay-state-papers-1885": {
    region: "south-asia",
    linkedDossierSlug: "deccan-surat-1665",
  },
  "hooker-tour-1848": { region: "south-asia", linkedDossierSlug: "darwin-pasteur-science-1859" },
  "newton-bentley-1756": { region: "europe", linkedDossierSlug: "cambridge-1692" },
  "pascal-miscellaneous-writings-1849": {
    region: "europe",
    linkedDossierSlug: "galileo-scientific-revolution-1610",
  },
  "pascal-provincial-letters-1847": {
    region: "europe",
    linkedDossierSlug: "galileo-scientific-revolution-1610",
  },
  "faraday-letters": { region: "europe", linkedDossierSlug: "year-1857" },
  "faraday-schoenbein-1899": { region: "europe", linkedDossierSlug: "year-1857" },
  "humboldt-varnhagen-letters-1860": { region: "europe", linkedDossierSlug: "year-1857" },
  "mill-letters-vol1-1910": { region: "europe", linkedDossierSlug: "year-1857" },
  "cortes-letters-vol1-1908": { region: "americas", linkedDossierSlug: "tenochtitlan-1519" },
  "hammurabi-letters-1900": {
    region: "west-asia-north-africa",
    linkedDossierSlug: "babylon-hammurabi-1750bce",
  },
  "michelangelo-letters-1913": {
    region: "europe",
    linkedDossierSlug: "florence-venice-anatomy-1510",
  },
  "erasmus-epistles": { region: "europe", linkedDossierSlug: "florence-venice-anatomy-1510" },
  "voltaire-in-his-letters-1919": { region: "europe", linkedDossierSlug: "amsterdam-finance-1602" },
  "goethe-zelter": { region: "europe", linkedDossierSlug: "manchester-steam-1785" },
  "napoleon-joseph-vol1": { region: "europe", linkedDossierSlug: "haiti-atlantic-1791" },
  "brahms-herzogenberg-1909": {
    region: "europe",
    linkedDossierSlug: "bern-greenwich-standard-time-1884",
  },
  "dostoevsky-family-friends-1914": {
    region: "europe",
    linkedDossierSlug: "bern-greenwich-standard-time-1884",
  },
  "dostoevsky-letters-reminiscences-1923": { region: "europe" },
  "hugo-letters-vol1-1896": { region: "europe" },
  "hugo-letters-vol2-1898": { region: "europe" },
  "literature-in-letters-1870": { region: "europe", linkedDossierSlug: "cambridge-1692" },
  "nietzsche-wagner-1921": { region: "europe" },
  "nineteenth-century-letters-1919": {
    region: "europe",
    linkedDossierSlug: "manchester-steam-1785",
  },
  "old-love-letters-1883": { region: "europe" },
  "sand-flaubert-letters-1922": { region: "europe" },
  "schumann-letters-1907": { region: "europe" },
  "selected-english-letters-1914": {
    region: "europe",
    linkedDossierSlug: "smallpox-eradication-1977",
  },
  "tolstoy-essays-letters-1903": { region: "europe" },
  "fifty-famous-letters-1930": { region: "europe", linkedDossierSlug: "muziris-red-sea-60" },
  "emily-dickinson-letters-1894": { region: "americas" },
  "poe-valentine-letters-1925": { region: "americas" },
  "poe-whitman-last-letters-1909": { region: "americas" },
  "letters-from-famous-people-1925": { region: "americas" },
};

const GAZETTEER: readonly GazetteerEntry[] = [
  // Southeast & East Asia
  { name: "Aceh", coords: [95.322, 5.548], patterns: [/\b(?:Dachem|Ache[in]+|Aceh)\b/i] },
  { name: "Bantam", coords: [106.154, -6.036], patterns: [/\bBantam\b/i] },
  {
    name: "Hirado",
    coords: [129.553, 33.37],
    patterns: [/\b(?:Firando|Ferando|Ferrando|Hirado)\b/i],
  },
  { name: "Sakai", coords: [135.483, 34.573], patterns: [/\b(?:Sackea|Sakai)\b/i] },
  { name: "Osaka", coords: [135.502, 34.694], patterns: [/\b(?:Osaka|Ossakey)\b/i] },
  { name: "Edo", coords: [139.767, 35.681], patterns: [/\b(?:Edo|Edow|Tokyo)\b/i] },
  {
    name: "Ayutthaya",
    coords: [100.569, 14.353],
    patterns: [/\b(?:Ayutthaya|Siam|Syam|Sciam)\b/i],
  },
  { name: "Patani", coords: [101.25, 6.869], patterns: [/\b(?:Patt?ania|Pattani)\b/i] },
  { name: "Jambi", coords: [103.613, -1.61], patterns: [/\b(?:Jambee?|Jambi)\b/i] },
  { name: "Tiku", coords: [99.92, -0.39], patterns: [/\b(?:Tecoo|Tecco|Tiku|Pryaman)\b/i] },
  { name: "Makassar", coords: [119.433, -5.148], patterns: [/\b(?:Macassar|Mocashar)\b/i] },
  { name: "Batavia", coords: [106.846, -6.209], patterns: [/\b(?:Jacatra|Batavia|Jakarta)\b/i] },
  { name: "Malacca", coords: [102.25, 2.189], patterns: [/\bMalacca\b/i] },
  { name: "Canton", coords: [113.264, 23.129], patterns: [/\b(?:Canton|Guangzhou)\b/i] },
  { name: "Beijing", coords: [116.407, 39.904], patterns: [/\b(?:Peking?|Beijing)\b/i] },
  // South Asia
  {
    name: "Machilipatnam",
    coords: [81.13, 16.187],
    patterns: [/\b(?:Musulapatam|Musulpatam|Masulipat[na]+m)\b/i],
  },
  {
    name: "Surat",
    coords: [72.831, 21.17],
    patterns: [/\b(?:Swall(?:e?y|ie)(?:\s+Road)?|Surr?att?)\b/i],
  },
  {
    name: "Ajmer",
    coords: [74.639, 26.45],
    patterns: [/\b(?:Ajmer|Ajmere|Adgmere|Adsmere|Agemere|Agimeere|Agimer)\b/i],
  },
  { name: "Agra", coords: [78.008, 27.177], patterns: [/\bAgra\b/i] },
  {
    name: "Seringapatam",
    coords: [76.683, 12.423],
    patterns: [/\b(?:Putn|Seringapatam|Srirangapatna)\b/i],
  },
  { name: "Bednore", coords: [75.041, 13.822], patterns: [/\b(?:Nugr|Bednore|Nagara)\b/i] },
  { name: "Mangalore", coords: [74.856, 12.914], patterns: [/\bMangalore\b/i] },
  { name: "Pondicherry", coords: [79.808, 11.942], patterns: [/\bPondicherry\b/i] },
  { name: "Bangalore", coords: [77.595, 12.972], patterns: [/\bBangalore\b/i] },
  { name: "Gooty", coords: [77.638, 15.118], patterns: [/\bGooty\b/i] },
  {
    name: "Calcutta",
    coords: [88.364, 22.573],
    patterns: [/\b(?:Calcutta|Kolkata|Baranagore)\b/i],
  },
  { name: "Bombay", coords: [72.878, 19.076], patterns: [/\b(?:Bombay|Mumbai)\b/i] },
  { name: "Madras", coords: [80.271, 13.083], patterns: [/\b(?:Madras|Chennai)\b/i] },
  { name: "Delhi", coords: [77.209, 28.614], patterns: [/\bDelhi\b/i] },
  { name: "Cuttack", coords: [85.883, 20.462], patterns: [/\bCuttack\b/i] },
  { name: "Puri", coords: [85.831, 19.813], patterns: [/\bPuri\b/i] },
  { name: "Santiniketan", coords: [87.685, 23.677], patterns: [/\b(?:Santiniketan|Bolpur)\b/i] },
  { name: "Shelidah", coords: [89.222, 23.918], patterns: [/\b(?:Shelidah|Shilaidaha)\b/i] },
  { name: "Almora", coords: [79.659, 29.589], patterns: [/\b(?:Almora|Mayavati)\b/i] },
  { name: "Darjeeling", coords: [88.266, 27.041], patterns: [/\bDarjeeling\b/i] },
  { name: "Brindaban", coords: [77.706, 27.581], patterns: [/\b(?:Brindaban|Vrindavan)\b/i] },
  { name: "Benares", coords: [82.974, 25.318], patterns: [/\b(?:Benares|Kashi|Varanasi)\b/i] },
  {
    name: "Ahmedabad",
    coords: [72.58, 23.06],
    patterns: [/\b(?:Sabarmati|Ahmedabad|Amadavar)\b/i],
  },
  { name: "Wardha", coords: [78.602, 20.745], patterns: [/\b(?:Wardha|Segaon|Sevagram)\b/i] },
  { name: "Poona", coords: [73.857, 18.52], patterns: [/\b(?:Poonah?|Pune|Yerawada)\b/i] },
  { name: "Deolali", coords: [73.829, 19.95], patterns: [/\bDeolali\b/i] },
  { name: "Rajkot", coords: [70.802, 22.304], patterns: [/\bRajkot\b/i] },
  { name: "Dabhol", coords: [73.176, 17.583], patterns: [/\bDabull?\b/i] },
  { name: "Bharuch", coords: [72.996, 21.705], patterns: [/\b(?:Baroch|Broach|Bharuch)\b/i] },
  { name: "Lahore", coords: [74.359, 31.52], patterns: [/\bLahore\b/i] },
  // Americas (place Cambridge, Mass before UK Cambridge)
  { name: "Cambridge (MA)", coords: [-71.11, 42.374], patterns: [/\bCambridge,\s*Mass/i] },
  {
    name: "Tepeaca",
    coords: [-97.903, 18.969],
    patterns: [/\b(?:Tepeaca|Segura de la Frontera)\b/i],
  },
  { name: "Veracruz", coords: [-96.134, 19.174], patterns: [/\bVera\s*Cruz\b/i] },
  { name: "Tenochtitlan", coords: [-99.133, 19.433], patterns: [/\bTenochtitlan\b/i] },
  { name: "Chicago", coords: [-87.63, 41.878], patterns: [/\bChicago\b/i] },
  { name: "Boston", coords: [-71.059, 42.36], patterns: [/\bBoston\b/i] },
  { name: "Nahant", coords: [-70.919, 42.426], patterns: [/\bNahant\b/i] },
  { name: "New York", coords: [-74.006, 40.713], patterns: [/\b(?:New\s+York|Fordham)\b/i] },
  { name: "Philadelphia", coords: [-75.165, 39.953], patterns: [/\bPhiladelphia\b/i] },
  { name: "Richmond", coords: [-77.436, 37.541], patterns: [/\bRichmond\b/i] },
  { name: "West Point", coords: [-73.956, 41.391], patterns: [/\bWest\s+Point\b/i] },
  { name: "Monticello", coords: [-78.453, 38.01], patterns: [/\bMonticello\b/i] },
  {
    name: "Washington",
    coords: [-77.037, 38.907],
    patterns: [/\b(?:Washington|White\s+House)\b/i],
  },
  { name: "San Francisco", coords: [-122.419, 37.775], patterns: [/\bSan\s+Francisco\b/i] },
  { name: "Trenton", coords: [-74.743, 40.217], patterns: [/\bTrenton\b/i] },
  // Europe & Britain
  {
    name: "London",
    coords: [-0.128, 51.507],
    patterns: [
      /\b(?:London|Royal\s+Institution|(?:East\s+)?India\s+House|Westminster|Blackheath|Kentish\s+Town|Denmark\s+Hill|Brompton|Jermyn\s+Street|The\s+Tower)\b/i,
    ],
  },
  {
    name: "Cambridge",
    coords: [0.122, 52.205],
    patterns: [/\b(?:Cambridge|Trinity\s+College)\b/i],
  },
  { name: "Worcester", coords: [-2.222, 52.193], patterns: [/\bWorce[sſ]ter\b/i] },
  { name: "Oxford", coords: [-1.258, 51.752], patterns: [/\bOxford\b/i] },
  { name: "Bath", coords: [-2.359, 51.376], patterns: [/\bBath\b/i] },
  { name: "Edinburgh", coords: [-3.188, 55.953], patterns: [/\bEdinburgh\b/i] },
  { name: "Bristol", coords: [-2.588, 51.454], patterns: [/\bBristol\b/i] },
  {
    name: "Woodbridge",
    coords: [1.317, 52.093],
    patterns: [/\b(?:Woodbridge|Boulge|Little\s+Grange)\b/i],
  },
  { name: "Basel", coords: [7.589, 47.559], patterns: [/\b(?:Bâle|Basle|Basel|Bale)\b/] },
  { name: "Berlin", coords: [13.405, 52.52], patterns: [/\bBerlin\b/i] },
  { name: "Weimar", coords: [11.324, 50.979], patterns: [/\bWeimar\b/i] },
  { name: "Darmstadt", coords: [8.651, 49.873], patterns: [/\bDarmstadt\b/i] },
  { name: "Bayreuth", coords: [11.571, 49.946], patterns: [/\bBayreuth\b/i] },
  { name: "Leipzig", coords: [12.373, 51.34], patterns: [/\bLeipzig\b/i] },
  { name: "Zwickau", coords: [12.496, 50.719], patterns: [/\bZwickau\b/i] },
  { name: "Lucerne", coords: [8.309, 47.05], patterns: [/\b(?:Lucerne|Tribschen)\b/i] },
  { name: "Paris", coords: [2.352, 48.857], patterns: [/\b(?:Paris|Châtenay|Passy)\b/i] },
  {
    name: "Guernsey",
    coords: [-2.536, 49.455],
    patterns: [/\b(?:Guernsey|Hauteville\s+House)\b/i],
  },
  { name: "Brussels", coords: [4.352, 50.85], patterns: [/\bBrussels\b/i] },
  { name: "The Hague", coords: [4.301, 52.071], patterns: [/\bThe\s+Hague\b/i] },
  { name: "Ferney", coords: [6.108, 46.256], patterns: [/\bFerney\b/i] },
  { name: "Geneva", coords: [6.143, 46.204], patterns: [/\bGeneva\b/i] },
  { name: "Nice", coords: [7.262, 43.71], patterns: [/\bNice\b/] },
  { name: "Rouen", coords: [1.099, 49.443], patterns: [/\b(?:Rouen|Croisset)\b/i] },
  { name: "Reims", coords: [4.032, 49.258], patterns: [/\bReims\b/i] },
  { name: "Nohant", coords: [1.976, 46.625], patterns: [/\bNohant\b/i] },
  { name: "Florence", coords: [11.256, 43.77], patterns: [/\bFlorence\b/i] },
  { name: "Milan", coords: [9.19, 45.464], patterns: [/\bMilan\b/i] },
  { name: "Rome", coords: [12.496, 41.903], patterns: [/\bRome\b/i] },
  { name: "Misenum", coords: [14.086, 40.786], patterns: [/\bMisenum\b/i] },
  { name: "Naples", coords: [14.268, 40.852], patterns: [/\bNaples\b/i] },
  { name: "Lisbon", coords: [-9.139, 38.722], patterns: [/\bLisbon\b/i] },
  { name: "Seville", coords: [-5.984, 37.389], patterns: [/\bSeville\b/i] },
  { name: "Valladolid", coords: [-4.724, 41.652], patterns: [/\bValladolid\b/i] },
  { name: "Gibraltar", coords: [-5.354, 36.141], patterns: [/\bGibraltar\b/i] },
  // Russia
  {
    name: "St. Petersburg",
    coords: [30.335, 59.934],
    patterns: [/\b(?:St\.?\s+Petersburg|Petersburg|Peter\s+and\s+Paul\s+Fortress)\b/i],
  },
  { name: "Moscow", coords: [37.617, 55.756], patterns: [/\bMoscow\b/i] },
  { name: "Yasnaya Polyana", coords: [37.526, 54.076], patterns: [/\bYasnaya\s+Polyana\b/i] },
  // West Asia & North Africa
  {
    name: "Constantinople",
    coords: [28.978, 41.008],
    patterns: [/\b(?:Constantinople|Istanbul)\b/i],
  },
  { name: "Muscat", coords: [58.406, 23.588], patterns: [/\bMuscat\b/i] },
  { name: "Mocha", coords: [43.25, 13.318], patterns: [/\b(?:Mocha|Moho)\b/i] },
  { name: "Jask", coords: [57.774, 25.643], patterns: [/\b(?:Jasques|Jask)\b/i] },
  { name: "Isfahan", coords: [51.666, 32.654], patterns: [/\b(?:Ispahan|Isfahan)\b/i] },
  { name: "Cairo", coords: [31.236, 30.044], patterns: [/\bCairo\b/i] },
  { name: "Aden", coords: [45.019, 12.785], patterns: [/\bAden\b/i] },
  { name: "Socotra", coords: [53.98, 12.63], patterns: [/\b(?:Socotra|Delisha)\b/i] },
  { name: "Palmyra", coords: [38.267, 34.55], patterns: [/\bPalmyra\b/i] },
];

const CLASSICAL_HEADER_YEARS: readonly (readonly [RegExp, Year])[] = [
  [/PLINY.*VESUVIUS|ERUPTION OF VESUVIUS/i, 79],
  [/ALEXANDER THE GREAT TO DARIUS/i, -332],
  [/SOCRATES TO KING OCHUS/i, -399],
  [/DIOGENES TO/i, -350],
  [/CICERO TO JULIUS/i, -46],
  [/BRUTUS AND CASSIUS TO MARK ANTONY/i, -44],
  [/HEROD THE GREAT TO AUGUSTUS/i, -20],
  [/AUGUSTUS C[ÆE]SAR TO ROMAN BACHELORS/i, 9],
  [/ST\.?\s*PAUL TO TIMOTHY/i, 64],
  [/AGRIPPINA TO HER SON,?\s*NERO/i, 59],
  [/MARCUS AURELIUS TO SOME WOMEN/i, 175],
  [/AURELIAN TO QUEEN ZENOBIA|A WOMAN'S REPLY/i, 272],
];

function normalizeBengaliDigits(text: string): string {
  return text.replace(/[\u09e6-\u09ef]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6));
}

function validateYear(year: number): Year | undefined {
  const parsed = YearSchema.safeParse(year);
  return parsed.success ? parsed.data : undefined;
}

function validateHistoricalFourDigit(year: number): Year | undefined {
  if (year < 1000 || year > 1948) return undefined;
  return validateYear(year);
}

function parseDualYearBracket(text: string): Year | undefined {
  const dual = /\b(1[4-7]\d\d)\s*[[(]\s*(1[4-7]\d\d)\.?[\])]/.exec(text);
  if (dual?.[1] && dual[2]) {
    const first = Number(dual[1]);
    const second = Number(dual[2]);
    if (second >= first && second - first <= 1) return validateHistoricalFourDigit(second);
  }
  const dashDual = /\b(1[5-7]\d\d)-(\d{1,2})\b/.exec(text);
  if (!dashDual?.[1] || !dashDual[2]) return undefined;
  const start = Number(dashDual[1]);
  const suffix = Number(dashDual[2]);
  const base =
    dashDual[2].length === 1 ? Math.floor(start / 10) * 10 : Math.floor(start / 100) * 100;
  const resolved = base + suffix;
  return resolved > start && resolved - start <= 2
    ? validateHistoricalFourDigit(resolved)
    : undefined;
}

function parseParenthesizedGregorian(text: string): Year | undefined {
  const match = /\([^)]*\b(1[0-9]{3})\b[^)]*\)/.exec(text);
  return match?.[1] ? validateHistoricalFourDigit(Number(match[1])) : undefined;
}

function isExcludedYearToken(text: string, startIdx: number, endIdx: number): boolean {
  const before = text.slice(Math.max(0, startIdx - 28), startIdx);
  if (/\b(?:A\.?\s*H\.?|Hijri|Mahomet|Ziadja,?|Letter|No\.?|pp?\.|page|vol\.?)\s*$/i.test(before)) {
    return true;
  }
  const after = text.slice(endIdx, endIdx + 40);
  if (/^\s*·/.test(after)) return true;
  if (
    /^\s*,?\s*(?:[A-Z][a-zA-Z.]+\s+){0,2}(?:Street|St\.?|Road|Rd\.?|Ave\.?|Avenue|Place|Square|Lane|Broadway|Boulevard)\b/i.test(
      after,
    )
  ) {
    return true;
  }
  return /^\s*[–-]\s*1[5-9]\d\d\b/.test(after);
}

function parseStandardFourDigit(text: string): Year | undefined {
  for (const match of text.matchAll(/\b(1[0-9]{3})\b/g)) {
    const raw = match[1];
    const idx = match.index;
    if (raw === undefined || idx === undefined) continue;
    if (isExcludedYearToken(text, idx, idx + raw.length)) continue;
    const valid = validateHistoricalFourDigit(Number(raw));
    if (valid !== undefined) return valid;
  }
  return undefined;
}

function parseApostropheYear(
  text: string,
  volumeSpan?: readonly [number, number],
): Year | undefined {
  if (!volumeSpan) return undefined;
  const match = /(?:^|[\s,\-/(])[’'](\d{2})(?=\b|[.\s/,;)])/.exec(text);
  if (!match?.[1]) return undefined;
  const yy = Number(match[1]);
  const [spanStart, spanEnd] = volumeSpan;
  const minCentury = Math.floor(Math.max(1000, spanStart - 10) / 100) * 100;
  const maxCentury = Math.floor(Math.min(1900, spanEnd + 10) / 100) * 100;
  for (let century = maxCentury; century >= minCentury; century -= 100) {
    const candidate = century + yy;
    if (candidate >= spanStart - 2 && candidate <= spanEnd + 2) {
      const valid = validateHistoricalFourDigit(candidate);
      if (valid !== undefined) return valid;
    }
  }
  return undefined;
}

function parseClassicalYear(text: string): Year | undefined {
  for (const [pattern, year] of CLASSICAL_HEADER_YEARS) {
    if (pattern.test(text)) return validateYear(year);
  }
  return undefined;
}

/**
 * Parse historical year from Paper Lanterns letter datelines and headers using 5 prioritized passes.
 */
export function parseEpistolaryYear(
  dateline: string | null | undefined,
  headerLabel?: string | null,
  volumeSpan?: readonly [number, number],
): Year | undefined {
  const d = dateline ? normalizeBengaliDigits(dateline) : "";
  const h = headerLabel ? normalizeBengaliDigits(headerLabel) : "";
  const sources = [d, h].filter((s) => s.length > 0);
  for (const src of sources) {
    const y = parseDualYearBracket(src);
    if (y !== undefined) return y;
  }
  for (const src of sources) {
    const y = parseParenthesizedGregorian(src);
    if (y !== undefined) return y;
  }
  for (const src of sources) {
    const y = parseStandardFourDigit(src);
    if (y !== undefined) return y;
  }
  for (const src of sources) {
    const y = parseApostropheYear(src, volumeSpan);
    if (y !== undefined) return y;
  }
  return parseClassicalYear(h || d);
}

function matchPlace(text: string): PlacePin | undefined {
  const normalized = text.replace(/\u017f/g, "s");
  for (const entry of GAZETTEER) {
    if (entry.patterns.some((pat) => pat.test(normalized))) {
      return { name: entry.name, coords: entry.coords };
    }
  }
  return undefined;
}

function extractOriginPlace(
  dateline: string | null | undefined,
  headerLabel: string | null | undefined,
): PlacePin | undefined {
  if (dateline) {
    const pin = matchPlace(dateline);
    if (pin) return pin;
  }
  if (!headerLabel) return undefined;
  const fromClause = /\bfrom\s+([^,.;]+?)(?:\s+to\s+|\s+the\s+\d|,|\.|$)/i.exec(headerLabel);
  return fromClause?.[1] ? matchPlace(fromClause[1]) : undefined;
}

const RECIPIENT_CITY_RULES: readonly (readonly [RegExp, PlacePin])[] = [
  [
    /\b(?:East India Company|East India Merchants|Thomas Smy?the?|Faraday)\b/i,
    { name: "London", coords: [-0.128, 51.507] },
  ],
  [/\bSch[œo]e?nbein\b/i, { name: "Basel", coords: [7.589, 47.559] }],
  [/\b(?:Humboldt|Varnhagen)\b/i, { name: "Berlin", coords: [13.405, 52.52] }],
];

function matchRecipientPlace(recipient: string): PlacePin | undefined {
  const cleanRecip = recipient.replace(/,\s*dated\b[\s\S]*$/i, "");
  const direct = matchPlace(cleanRecip);
  if (direct) return direct;
  return RECIPIENT_CITY_RULES.find(([pattern]) => pattern.test(cleanRecip))?.[1];
}

function extractDestinationPlace(
  recipient: string | null | undefined,
  headerLabel: string | null | undefined,
  origin: PlacePin | undefined,
): PlacePin | undefined {
  let dest = recipient ? matchRecipientPlace(recipient) : undefined;
  if (!dest && headerLabel) {
    const toMatch = /\bto\s+([\s\S]+)$/i.exec(headerLabel);
    if (toMatch?.[1]) dest = matchPlace(toMatch[1]);
  }
  return dest && origin && dest.name === origin.name ? undefined : dest;
}

function parseTomlString(toml: string, key: string): string {
  const match = new RegExp(`^${key}\\s*=\\s*"([^"]*)"`, "m").exec(toml);
  return match?.[1]?.trim() ?? "";
}

function parseTomlNumber(toml: string, key: string): number {
  const match = new RegExp(`^${key}\\s*=\\s*(\\d+)`, "m").exec(toml);
  return match?.[1] ? Number(match[1]) : 0;
}

function resolveClearance(bookId: string, pubYear: number): PdBasis {
  const override = POST_1930_CLEARANCES[bookId];
  if (override) {
    return verifyArchiveClearance({ id: bookId, ...override });
  }
  return verifyArchiveClearance({
    id: bookId,
    pubYear,
    pdBasis: pubYear <= 1900 ? "pd-worldwide" : "pd-us",
  });
}

function inferSender(
  rawSender: string | null | undefined,
  headerLabel: string | null | undefined,
  fallbackAuthor: string,
): string {
  const trimmed = rawSender?.trim();
  if (trimmed) return trimmed;
  if (headerLabel) {
    const cleaned = headerLabel.replace(/^(?:\(\d+\)|\d+[a-z]?)\s*·\s*/i, "");
    const toSplit = /^From\s+([^·]+?)\s+from\b|^([^·]+?)\s+to\s+/i.exec(cleaned);
    const candidate = (toSplit?.[1] ?? toSplit?.[2] ?? "").replace(/^(?:From|By)\s+/i, "").trim();
    if (candidate.length >= 2 && candidate.length <= 80) return candidate;
  }
  return fallbackAuthor;
}

function cleanLetterBodyText(raw: string): string {
  return raw
    .replace(/<fnref>[^<]*<\/fnref>/gi, "")
    .replace(/(?<=\d)<sup>\s*0\s*<\/sup>/gi, "°")
    .replace(
      /(?<!\d)<sup>\s*(?:\(\d+\*?\)?|\[\d+\*?\]|\d+\*?|[*\u2020\u2021\u00a7]+)\s*<\/sup>(?!\s*\/)/gi,
      "",
    )
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\[p\.\s*\d+\]/gi, "")
    .replace(/\(\d+\*?\)/g, "")
    .replace(/\.{2}(?!\.)/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

function sliceAtSentenceBoundary(clean: string, maxChars: number): string {
  if (clean.length <= maxChars) return clean;
  if (maxChars >= 120) {
    const match = /^([\s\S]{120,}[.!?])(?:\s|$)/.exec(clean.slice(0, maxChars + 1));
    if (match?.[1] && match[1].trim().length <= maxChars) return match[1].trim();
  }
  const window = clean.slice(0, maxChars);
  const space = window.lastIndexOf(" ");
  const minCut = Math.max(12, Math.floor(maxChars * 0.5));
  const cut = space > minCut ? window.slice(0, space) : clean.slice(0, Math.max(1, maxChars - 1));
  return `${cut.trim()}…`;
}

function modernizeArchivalSpelling(text: string): string {
  return text
    .replace(/\u017f/g, "s")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "Oe")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "Ae");
}

function resolveLibraryDir(paperLib: string): string {
  const nested = join(paperLib, "library");
  return existsSync(nested) ? nested : paperLib;
}

function findLetterJsonPath(
  libDir: string,
  bookId: string,
  letterFilePrefix: string,
): string | undefined {
  if (!existsSync(libDir)) return undefined;
  for (const col of readdirSync(libDir)) {
    const lettersDir = join(libDir, col, bookId, "letters");
    if (!existsSync(lettersDir)) continue;
    const files = readdirSync(lettersDir).filter(
      (f) =>
        f.endsWith(".json") &&
        f !== "index.json" &&
        (f === `${letterFilePrefix}.json` || f.startsWith(`${letterFilePrefix}-`)),
    );
    if (files[0]) return join(lettersDir, files[0]);
  }
  return undefined;
}

function readPaperLanternsLetterBody(
  paperLib: string,
  bookId: string,
  letterFilePrefix: string,
): string | undefined {
  const filePath = findLetterJsonPath(resolveLibraryDir(paperLib), bookId, letterFilePrefix);
  if (!filePath) return undefined;
  const parsed = LetterBlocksSchema.parse(JSON.parse(readFileSync(filePath, "utf8")));
  const body = parsed.blocks
    .filter((b) => b.type === "body")
    .map((b) => cleanLetterBodyText(b.tagged_text ?? b.plain_text))
    .filter((s) => s.length > 0)
    .join(" ");
  return body.length > 0 ? cleanLetterBodyText(body) : undefined;
}

/**
 * Locate and extract a verbatim diplomatic letter excerpt (plus optional modernized spelling)
 * from a compiled Paper Lanterns volume, optionally starting at `marker`.
 */
export function readPaperLanternsLetter(
  paperLib: string,
  bookId: string,
  letterFilePrefix: string,
  maxChars = 640,
  marker?: string,
): { excerpt: string; modernizedExcerpt?: string } | undefined {
  const body = readPaperLanternsLetterBody(paperLib, bookId, letterFilePrefix);
  if (!body) return undefined;
  const idx = marker ? body.indexOf(marker) : 0;
  if (marker && idx < 0) return undefined;
  const target = idx > 0 ? body.slice(idx) : body;
  const excerpt = sliceAtSentenceBoundary(target, maxChars);
  const modernized = modernizeArchivalSpelling(excerpt);
  return {
    excerpt,
    ...(modernized !== excerpt && modernized.length >= 20 ? { modernizedExcerpt: modernized } : {}),
  };
}

function pickStrided<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  const out: T[] = [];
  for (let i = 0; i < count; i += 1) {
    const idx = Math.floor((i * items.length) / count);
    const item = items[idx];
    if (item !== undefined) out.push(item);
  }
  return out;
}

function selectVolumeDispatches(
  candidates: readonly PostmarkDispatch[],
  cap = 12,
): PostmarkDispatch[] {
  const twoEnded = candidates.filter((d) => d.destination !== undefined);
  const oneEnded = candidates.filter((d) => d.destination === undefined);
  const chosenTwo = pickStrided(twoEnded, cap);
  if (chosenTwo.length >= cap) return chosenTwo;
  return [...chosenTwo, ...pickStrided(oneEnded, cap - chosenTwo.length)];
}

function computeExplicitSpan(
  letters: readonly z.infer<typeof IndexEntrySchema>[],
): readonly [Year, Year] | undefined {
  let minY: Year | undefined;
  let maxY: Year | undefined;
  for (const l of letters) {
    const y = parseEpistolaryYear(l.dateline, l.header_label);
    if (y === undefined) continue;
    minY = minY === undefined || y < minY ? y : minY;
    maxY = maxY === undefined || y > maxY ? y : maxY;
  }
  return minY !== undefined && maxY !== undefined ? [minY, maxY] : undefined;
}

export interface IndexedLetter {
  id: string;
  bookId: string;
  volumeTitle: string;
  sender: string;
  recipient?: string;
  dateline: string;
  year?: Year;
  origin?: { name: string; coords: Coords };
  incipit: string;
  region: WorldRegion;
  dossierSlug?: string;
}

interface LetterProcessResult {
  indexed: IndexedLetter;
  dispatch?: PostmarkDispatch;
  dated: boolean;
  geolocated: boolean;
  year?: Year;
}

interface VolumeContext {
  bookId: string;
  volumeTitle: string;
  authorOrEditor: string;
  pubYear: number;
  region: WorldRegion;
  yearSpan: readonly [Year, Year] | undefined;
  linkedDossierSlug: string | undefined;
}

function resolveLetterDateline(
  entry: z.infer<typeof IndexEntrySchema>,
  year: Year | undefined,
  vol: VolumeContext,
): string {
  const raw =
    entry.dateline?.trim() ||
    entry.header_label?.trim() ||
    (year !== undefined ? String(year) : `${vol.volumeTitle} (${vol.pubYear})`);
  return raw.replace(/\s+/g, " ").trim();
}

function processVolumeLetter(
  entry: z.infer<typeof IndexEntrySchema>,
  vol: VolumeContext,
): LetterProcessResult {
  const year = parseEpistolaryYear(entry.dateline, entry.header_label, vol.yearSpan);
  const origin = extractOriginPlace(entry.dateline, entry.header_label);
  const dest = extractDestinationPlace(entry.recipient, entry.header_label, origin);
  const dated = year !== undefined;
  const geolocated = origin !== undefined || dest !== undefined;

  const sender = inferSender(entry.sender, entry.header_label, vol.authorOrEditor);
  const recipient = entry.recipient?.replace(/\s+/g, " ").trim();
  const dateline = resolveLetterDateline(entry, year, vol);
  const rawIncipit = cleanLetterBodyText(entry.incipit ?? entry.header_label ?? "");
  const id = `${vol.bookId}-${entry.letter_id}`;

  const indexed: IndexedLetter = {
    id,
    bookId: vol.bookId,
    volumeTitle: vol.volumeTitle,
    sender,
    ...(recipient ? { recipient } : {}),
    dateline,
    ...(year !== undefined ? { year } : {}),
    ...(origin ? { origin } : {}),
    incipit: sliceAtSentenceBoundary(rawIncipit || dateline || vol.volumeTitle, 240),
    region: vol.region,
    ...(vol.linkedDossierSlug ? { dossierSlug: vol.linkedDossierSlug } : {}),
  };

  if (year === undefined || origin === undefined || rawIncipit.length < 15) {
    return { indexed, dated, geolocated, ...(year !== undefined ? { year } : {}) };
  }

  const dispatch = PostmarkDispatchSchema.parse({
    id,
    bookId: vol.bookId,
    volumeTitle: sliceAtSentenceBoundary(vol.volumeTitle, 40),
    sender,
    ...(recipient ? { recipient } : {}),
    dateline,
    year,
    origin,
    ...(dest ? { destination: dest } : {}),
    incipit: sliceAtSentenceBoundary(rawIncipit, 72),
    ...(vol.linkedDossierSlug ? { dossierSlug: vol.linkedDossierSlug } : {}),
    citationId: `pl-vol-${vol.bookId}`,
  });
  return { indexed, dispatch, dated, geolocated, year };
}

interface VolumeLetterMetrics {
  datedCount: number;
  geolocatedCount: number;
  minYear?: Year;
  maxYear?: Year;
  sampleSenders: string[];
  candidates: PostmarkDispatch[];
  allLetters: IndexedLetter[];
}

interface MutableMetrics {
  datedCount: number;
  geolocatedCount: number;
  minYear?: Year;
  maxYear?: Year;
  senders: Set<string>;
  candidates: PostmarkDispatch[];
  allLetters: IndexedLetter[];
}

function recordLetterResult(
  acc: MutableMetrics,
  res: LetterProcessResult,
  rawSender: string | null | undefined,
): void {
  acc.allLetters.push(res.indexed);
  if (res.dated) acc.datedCount += 1;
  if (res.geolocated) acc.geolocatedCount += 1;
  if (res.year !== undefined) {
    acc.minYear = acc.minYear === undefined ? res.year : Math.min(acc.minYear, res.year);
    acc.maxYear = acc.maxYear === undefined ? res.year : Math.max(acc.maxYear, res.year);
  }
  const senderName = rawSender?.trim();
  if (senderName && acc.senders.size < 2) acc.senders.add(senderName);
  if (res.dispatch) acc.candidates.push(res.dispatch);
}

function collectVolumeLetters(
  letters: readonly z.infer<typeof IndexEntrySchema>[],
  bookId: string,
  volumeTitle: string,
  authorOrEditor: string,
  pubYear: number,
  region: WorldRegion,
  linkedDossierSlug: string | undefined,
): VolumeLetterMetrics {
  const yearSpan = computeExplicitSpan(letters);
  const acc: MutableMetrics = {
    datedCount: 0,
    geolocatedCount: 0,
    senders: new Set<string>(),
    candidates: [],
    allLetters: [],
  };

  for (const entry of letters) {
    const res = processVolumeLetter(entry, {
      bookId,
      volumeTitle,
      authorOrEditor,
      pubYear,
      region,
      yearSpan,
      linkedDossierSlug,
    });
    recordLetterResult(acc, res, entry.sender);
  }
  return {
    datedCount: acc.datedCount,
    geolocatedCount: acc.geolocatedCount,
    ...(acc.minYear !== undefined ? { minYear: acc.minYear } : {}),
    ...(acc.maxYear !== undefined ? { maxYear: acc.maxYear } : {}),
    sampleSenders: acc.senders.size > 0 ? [...acc.senders] : [authorOrEditor],
    candidates: acc.candidates,
    allLetters: acc.allLetters,
  };
}

function buildVolumeCitation(
  bookId: string,
  title: string,
  pubYear: number,
  pdBasis: PdBasis,
  _archiveUrl: string | undefined,
): SourceCitation {
  const license =
    pdBasis === "pd-worldwide"
      ? "Public domain worldwide (diplomatic Paper Lanterns edition)"
      : pdBasis === "pd-india"
        ? "Public domain in India (diplomatic Paper Lanterns edition)"
        : "Public domain (US pre-1930 print; diplomatic Paper Lanterns edition)";
  return {
    id: `pl-vol-${bookId}`,
    source: "paper-lanterns",
    title: `Paper Lanterns — ${title} (${pubYear})`,
    url: `https://paperlanterns.ink/collections/${encodeURIComponent(bookId)}/`,
    license,
    pdBasis,
  };
}

function loadSingleVolume(
  plRoot: string,
  collection: PaperLanternsCollection,
  bookId: string,
): {
  summary: PaperLanternsVolumeSummary;
  dispatches: PostmarkDispatch[];
  allLetters: IndexedLetter[];
  citation: SourceCitation;
} {
  const volDir = join(plRoot, "library", collection, bookId);
  const manifest = ManifestSchema.parse(
    JSON.parse(readFileSync(join(volDir, "edition_manifest.json"), "utf8")),
  );
  const index = LetterIndexSchema.parse(
    JSON.parse(readFileSync(join(volDir, "letters/index.json"), "utf8")),
  );
  const toml = readFileSync(join(plRoot, "books", bookId, "book.toml"), "utf8");
  const pubYear = parseTomlNumber(toml, "publication_year");
  const authorOrEditor = parseTomlString(toml, "author_or_editor") || manifest.title;
  const archiveId = parseTomlString(toml, "archive_id");
  const pdBasis = resolveClearance(bookId, pubYear);
  const routing = VOLUME_ROUTING[bookId] ?? { region: "europe" as const };
  const metrics = collectVolumeLetters(
    index.letters,
    bookId,
    manifest.title,
    authorOrEditor,
    pubYear,
    routing.region,
    routing.linkedDossierSlug,
  );
  const archiveUrl = archiveId ? `https://archive.org/details/${archiveId}` : undefined;
  const yearSpan =
    metrics.minYear !== undefined && metrics.maxYear !== undefined
      ? ([metrics.minYear, metrics.maxYear] as const)
      : undefined;

  const summary = PaperLanternsVolumeSummarySchema.parse({
    bookId,
    collection,
    title: manifest.title,
    authorOrEditor,
    publicationYear: pubYear,
    letterCount: index.letters.length,
    datedLetterCount: metrics.datedCount,
    geolocatedLetterCount: metrics.geolocatedCount,
    ...(yearSpan ? { yearSpan } : {}),
    region: routing.region,
    rubricScore: manifest.rubric_score,
    pdBasis,
    sampleSenders: metrics.sampleSenders,
    ...(routing.linkedDossierSlug ? { linkedDossierSlug: routing.linkedDossierSlug } : {}),
  });

  return {
    summary,
    dispatches: selectVolumeDispatches(metrics.candidates, 12),
    allLetters: metrics.allLetters,
    citation: buildVolumeCitation(bookId, manifest.title, pubYear, pdBasis, archiveUrl),
  };
}

export interface PaperLanternsCorpus {
  volumes: PaperLanternsVolumeSummary[];
  dispatches: PostmarkDispatch[];
  allLetters: IndexedLetter[];
  totalLetters: number;
  sources: SourceCitation[];
}

function capDispatchesStratified(
  byVolume: readonly PostmarkDispatch[][],
  maxTotal = 315,
): PostmarkDispatch[] {
  const flat = byVolume.flat();
  if (flat.length <= maxTotal) return flat;
  const selected: PostmarkDispatch[] = [];
  let round = 0;
  while (selected.length < maxTotal) {
    let addedInRound = false;
    for (const list of byVolume) {
      const item = list[round];
      if (!item) continue;
      selected.push(item);
      addedInRound = true;
      if (selected.length >= maxTotal) break;
    }
    if (!addedInRound) break;
    round += 1;
  }
  return selected;
}

/**
 * Scan and validate all compiled Paper Lanterns volumes (`library/<collection>/<bookId>/`),
 * producing verified volume summaries, stratified postmark dispatches, and volume citations.
 */
export function loadPaperLanternsCorpus(archivesRoot: string): PaperLanternsCorpus | undefined {
  const plRoot = join(archivesRoot, "Paper Lanterns New");
  const libDir = join(plRoot, "library");
  if (!existsSync(libDir)) return undefined;

  const volumes: PaperLanternsVolumeSummary[] = [];
  const perVolDispatches: PostmarkDispatch[][] = [];
  const allLetters: IndexedLetter[] = [];
  const sources: SourceCitation[] = [];
  let totalLetters = 0;

  for (const col of readdirSync(libDir).sort()) {
    const parsedCol = PaperLanternsCollectionSchema.safeParse(col);
    const colDir = join(libDir, col);
    if (!parsedCol.success || !existsSync(colDir)) continue;
    const collection = parsedCol.data;
    for (const bookId of readdirSync(colDir).sort()) {
      const idxPath = join(colDir, bookId, "letters/index.json");
      if (!existsSync(idxPath)) continue;
      const loaded = loadSingleVolume(plRoot, collection, bookId);
      volumes.push(loaded.summary);
      perVolDispatches.push(loaded.dispatches);
      allLetters.push(...loaded.allLetters);
      sources.push(loaded.citation);
      totalLetters += loaded.summary.letterCount;
    }
  }
  if (volumes.length === 0) return undefined;
  return {
    volumes,
    dispatches: capDispatchesStratified(perVolDispatches, 315),
    allLetters,
    totalLetters,
    sources,
  };
}

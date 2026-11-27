import {
  type Dossier,
  type EntityRecordKind,
  type EntitySummary,
  type HistoricalCity,
  haversineKm,
  type StoryBeacon,
} from "@palimpsest/schema";

const CITY_DOSSIER_MAX_KM = 22;
const CITY_ENTITY_MAX_KM = 15;

const KIND_PRIORITY: Readonly<Record<EntityRecordKind, number>> = {
  place: 6,
  work: 5,
  event: 4,
  person: 3,
  artifact: 2,
  polity: 1,
};

const CITY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  Constantinople: ["istanbul"],
  Istanbul: ["constantinople"],
  Peking: ["beijing"],
  Beijing: ["peking"],
  Canton: ["guangzhou"],
  Guangzhou: ["canton"],
  Nanking: ["nanjing"],
  Nanjing: ["nanking"],
  Xian: ["chang an", "changan"],
  Calcutta: ["kolkata"],
  Bombay: ["mumbai"],
  Madras: ["chennai"],
  Patna: ["pataliputra"],
  Duhuang: ["dunhuang"],
  Tombouctou: ["timbuktu"],
  Timbuktu: ["tombouctou"],
  Smyrna: ["izmir"],
  Kiev: ["kyiv"],
  Kashi: ["kashgar"],
  Dienne: ["djenne"],
  Esfahan: ["isfahan"],
  Nurnberg: ["nuremberg"],
  Brussel: ["brussels"],
  Brunn: ["brno"],
  Beruit: ["beirut"],
  Feodosia: ["caffa"],
  Perspolis: ["persepolis"],
  Tsinkiang: ["quanzhou", "zaytun"],
  Tiahuanaco: ["tiwanaku"],
  "M'banza-Congo": ["mbanza kongo"],
  Srirangapatna: ["seringapatam"],
  Taxilla: ["taxila"],
  Vijayanagar: ["vijayanagara", "hampi"],
  Yadz: ["yazd"],
  Dumyat: ["damietta"],
  Achin: ["aceh", "kutaraja"],
  "Ho Chi Minh": ["saigon"],
  Volgograd: ["stalingrad"],
  "Saint Petersburg": ["petrograd", "leningrad"],
  Merv: ["mary"],
  Bantam: ["banten"],
  Cuzco: ["cusco"],
  "Mexico City": ["tenochtitlan"],
  Axum: ["aksum"],
  Kush: ["napata"],
  Zimbabwe: ["great zimbabwe"],
  Mohenjodaro: ["mohenjo daro"],
  "Nara City": ["nara"],
  Tokyo: ["edo"],
  "St. Louis": ["cahokia"],
};

const CITY_DOSSIER_OVERRIDES: Readonly<Record<string, string>> = {
  "Beijing|China": "beijing-jesuit-observatory-1674",
  "Istanbul|Turkey": "constantinople-1425",
  "Delhi|India": "india-partition-1947",
  "Calcutta|India": "bengal-cosmopolis-1913",
  "Cambridge|United Kingdom": "cambridge-1692",
  "Patna|India": "magadha-axial-500bce",
  "Xian|China": "changan-silk-road-126bce",
  "Surat|India": "deccan-surat-1665",
  "Venice|Italy": "venice-alexandria-1295",
  "Padua|Italy": "galileo-scientific-revolution-1610",
  "Esfahan|Iran": "isfahan-silk-1615",
  "Ur|Iraq": "uruk-indus-2100bce",
  "Uruk|Iraq": "uruk-indus-2100bce",
  "Mohenjo-daro|Pakistan": "uruk-indus-2100bce",
  "Mohenjodaro|Pakistan": "uruk-indus-2100bce",
  "Bantam|Indonesia": "indian-ocean-1607",
  "Prambanan|Indonesia": "borobudur-sailendra-java-800",
  "Yogyakarta|Indonesia": "borobudur-sailendra-java-800",
  "San Francisco|United States of America": "silicon-internet-1991",
  "Texcoco|Mexico": "tenochtitlan-1519",
  "Ife|Nigeria": "ile-ife-oyo-yoruba-1300",
  "Kush|Egypt": "napata-kush-pyramids-700bce",
  "Axum|Ethiopia": "aksum-red-sea-350",
  "Carthage|Tunisia": "carthage-phoenicia-800bce",
  "Duhuang|China": "silk-road-dunhuang-400",
  "Fatehpur Sikri|India": "fatehpur-sikri-ibadat-1578",
  "Monte Alban|Mexico": "monte-alban-zapotec-300bce",
  "Palembang|Indonesia": "srivijaya-chola-1025",
  "Cochin|India": "kerala-mathematics-malabar-1530",
  "Palermo|Italy": "palermo-toledo-translations-1150",
  "Florence|Italy": "florence-venice-anatomy-1510",
  "Dakar|Senegal": "accra-dakar-independence-1960",
  "Dar-es-Salaam|Tanzania": "accra-dakar-independence-1960",
  "Dhaka|India": "calcutta-dhaka-physics-1924",
  "Kairouan|Tunisia": "fez-qayrawan-learning-980",
  "Kano|Nigeria": "sokoto-asmau-schools-1838",
  "Lahore|Pakistan": "india-partition-1947",
  "Karachi|Pakistan": "india-partition-1947",
  "Mumbai|India": "india-partition-1947",
  "Edirne|Turkey": "istanbul-edirne-sinan-1575",
  "Prague|Austria": "galileo-scientific-revolution-1610",
  "Kunming|China": "beijing-artemisinin-science-1972",
  "Melbourne|Australia": "anz-florey-blackburn-1940",
  "Geneva|Switzerland": "silicon-internet-1991",
  "Mainz|Germany": "year-1453",
  "Basel|Switzerland": "year-1543",
  "Guangzhou|China": "year-1857",
  "New York|United States of America": "year-1857",
  "Meerut|India": "year-1857",
  "Calicut|India": "kerala-mathematics-malabar-1530",
  "Hanoi|Vietnam": "champa-dai-viet-1050",
  "Tikal|Guatemala": "teotihuacan-tikal-378",
  "Ottawa|Canada": "bern-greenwich-standard-time-1884",
  "Washington D.C.|United States of America": "bern-greenwich-standard-time-1884",
  "Osaka|Japan": "nagasaki-rangaku-edo-1774",
  "Tabriz|Iran": "maragheh-observatory-1261",
  "Shiraz|Iran": "maragheh-observatory-1261",
  "Nishapur|Iran": "herat-nishapur-khorasan-1480",
  "Agra|India": "fatehpur-sikri-ibadat-1578",
  "Brunn|Austria": "darwin-pasteur-science-1859",
  "Paris|France": "gottingen-paris-symmetry-1918",
};

const CITY_ENTITY_OVERRIDES: Readonly<Record<string, string>> = {
  "Accra|Ghana": "kwame-nkrumah-ghana",
  "Cahokia|United States of America": "cahokia",
  "St. Louis|United States of America": "cahokia",
  "Beijing|China": "beijing-observatory",
  "Istanbul|Turkey": "suleymaniye-mosque",
  "Baghdad|Iraq": "house-of-wisdom",
  "Cairo|Egypt": "cairo-citadel",
  "Alexandria|Egypt": "library-of-alexandria",
  "Xian|China": "changan",
  "Duhuang|China": "dunhuang",
  "Esfahan|Iran": "isfahan",
  "Cordoba|Spain": "mosque-cathedral-of-cordoba",
  "Angkor|Cambodia": "angkor-wat",
  "Mohenjo-daro|Pakistan": "mohenjo-daro",
  "Mohenjodaro|Pakistan": "mohenjo-daro",
  "Great Zimbabwe|Zimbabwe": "great-zimbabwe",
  "Zimbabwe|Zimbabwe": "great-zimbabwe",
  "Cuzco|Peru": "cusco",
  "Benin|Nigeria": "benin-city",
  "Fez|Morocco": "university-of-al-qarawiyyin",
  "Delhi|India": "delhi-mint",
  "Patna|India": "pataliputra-city",
  "Tenochtitlan|Mexico": "the-1520-epidemic-island-siege",
  "Mexico City|Mexico": "aztec-empire",
  "London|United Kingdom": "greenwich-mean-time-clock",
  "Paris|France": "curie-institute-paris",
  "Rome|Italy": "roman-empire",
  "Athens|Greece": "themistocles",
  "Timbuktu|Mali": "sankore-madrasah-timbuktu-manuscripts",
  "Tombouctou|Mali": "sankore-madrasah-timbuktu-manuscripts",
  "Samarkand|Uzbekistan": "afrasiyab-samarkand-site",
  "Bukhara|Uzbekistan": "ibn-sina",
  "Vijayanagar|India": "the-imperial-capital-at-hampi",
  "Muziris|India": "cottonara-black-pepper-kitchen-globalization",
  "Aksum|Ethiopia": "ezana-of-axum",
  "Axum|Ethiopia": "ezana-of-axum",
  "Kush|Egypt": "amun-karnak-barkal",
  "Ife|Nigeria": "bronze-head-of-ife",
  "Monte Alban|Mexico": "monte-alban-site",
  "Palembang|Indonesia": "srivijaya",
  "Fatehpur Sikri|India": "ibadat-khana-debates",
  "Sukhothai|Thailand": "sukhothai-parks",
  "Prambanan|Indonesia": "prambanan-spires-java",
  "Nara City|Japan": "shosoin-cypress-vault",
  "Kyoto|Japan": "tale-of-genji",
  "Tokyo|Japan": "iwakura-mission",
  "Hangzhou|China": "southern-song-realm",
  "Kaifeng|China": "song-kaifeng-metropolis",
  "Tsinkiang|China": "qingjing-mosque-zaytun",
  "Seoul|Republic of Korea": "hangul-alphabet-1446",
  "Manila|Philippines": "intramuros-manila-port",
  "Calcutta|India": "calcutta-presses-periodicals-universities",
  "Amritsar|India": "harmandir-sahib",
  "Madurai|India": "sangam-classical-corpus",
  "Ellora|India": "ellora-caves-ridge",
  "Babylon|Iraq": "hammurabi",
  "Ur|Iraq": "great-ziggurat-of-ur-temple-archives",
  "Nineveh|Iraq": "nineveh",
  "Perspolis|Iran": "persepolis-complex",
  "Susa|Iran": "susa-mint",
  "Tiahuanaco|Bolivia": "tiwanaku-metropolis",
  "Tikal|Guatemala": "tikal-stela",
  "Teotihuacan|Mexico": "teotihuacan-apartments",
  "Potosi|Bolivia": "cerro-rico-potosi",
  "Venice|Italy": "aldine-press-venice",
  "Florence|Italy": "republic-of-florence",
  "Padua|Italy": "padua-botanical-garden",
  "Amsterdam|Netherlands": "amsterdam-stock-exchange",
  "Gottingen|Germany": "emmy-noether",
  "Mainz|Germany": "johannes-gutenberg",
  "Nurnberg|Germany": "de-revolutionibus-orbium-coelestium",
  "Geneva|Switzerland": "cern-lab",
  "Brussel|Belgium": "solvay-conference",
  "Bern|Switzerland": "albert-einstein",
  "Cap-Haitien|Haiti": "toussaint-louverture",
  "Honolulu|United States of America": "polynesian-voyaging-society",
  "M'banza-Congo|Angola": "afonso-kongo",
  "Sokoto|Nigeria": "yan-taru-educators",
  "Kano|Nigeria": "kano-dyepits-emirate",
  "Gangaikonda Cholapuram|India": "rajendra-chola",
  "Bihar|India": "nalanda-mahavihara",
  "Agra|India": "nur-jahan",
  "Kashi|China": "mahmud-al-kashgari-scholar",
  "Mumbai|India": "br-ambedkar",
  "Toledo|Spain": "gerard-of-cremona-toledo",
  "Lisbon|Portugal": "portuguese-empire",
  "Vienna|Austria": "austrian-empire",
};

/** Satellite suburbs, homonyms, and Cold-War split-city outliers excluded from live doors. */
const CITY_DOOR_EXCLUDED: ReadonlySet<string> = new Set([
  "Fua|Egypt",
  "Heliopolis|Egypt",
  "Kish|Iran",
  "Furth|Germany",
  "Weisbaden|Germany",
  "East Berlin|Germany",
  "Coatbridge|United Kingdom",
  "Paisley|United Kingdom",
  "Bury|United Kingdom",
  "Oldham|United Kingdom",
  "Stockport|United Kingdom",
  "Otsu|Japan",
  "Sakai|Japan",
  "Tenayuca|Mexico",
  "Dur-Kurigalzu|Iraq",
  "Seleucia|Iraq",
  "Vaishali|India",
  "Chhapra|India",
  "Daulatabad|India",
  "Srimantapur|India",
  "Chandannagar|India",
  "Hugli-Chuchura|India",
  "Saptagram|India",
  "Tunis|Tunisia",
  "Iraklion|Greece",
  "Gortyn|Greece",
  "Sasebo|Japan",
  "Halebidu|India",
  "Istakhr|Iran",
]);

const GENERIC_CENTROID_ENTITIES: ReadonlySet<string> = new Set(["year-1918-timeline"]);

function norm(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function wordMatch(haystack: string, needle: string): boolean {
  if (!needle || needle.length < 3) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^| )${escaped}(?: |$)`, "i").test(haystack);
}

function getCityNames(city: HistoricalCity): string[] {
  const names = new Set([norm(city.name)]);
  for (const alias of CITY_ALIASES[city.name] ?? []) {
    names.add(norm(alias));
  }
  return [...names];
}

function cityTimeRange(city: HistoricalCity): readonly [number, number] {
  const first = city.samples[0]?.[0] ?? 0;
  const lastSample = city.samples[city.samples.length - 1]?.[0] ?? first;
  const last = city.endedYear ?? lastSample;
  return [first, last];
}

function scoreCityDossierCandidate(
  city: HistoricalCity,
  names: readonly string[],
  cFirst: number,
  cLast: number,
  d: Dossier,
  dBeacons: readonly StoryBeacon[],
): number | undefined {
  const dCoordsDist = haversineKm(city.coords, d.coords);
  const bDist = dBeacons.length
    ? Math.min(...dBeacons.map((b) => haversineKm(city.coords, b.coords)))
    : 99999;
  const minDist = Math.min(dCoordsDist, bDist);
  if (minDist > CITY_DOSSIER_MAX_KM) return undefined;

  const pad = d.focalYear < 0 ? 250 : 120;
  if (cFirst > d.yearSpan[1] + pad || cLast < d.yearSpan[0] - pad) return undefined;

  const titleHay = norm(
    `${d.title} ${d.subtitle} ${dBeacons.map((b) => b.placeLabel).join(" ")} ${d.slug.replace(/-/g, " ")}`,
  );
  const nameMatch = names.some((n) => wordMatch(titleHay, n));
  if (!nameMatch && minDist > 5) return undefined;
  if (d.kind === "year" && !nameMatch) return undefined;

  return (nameMatch ? 100 : 0) + (d.kind === "place" ? 30 : 0) - minDist;
}

function resolveCityDossier(
  city: HistoricalCity,
  key: string,
  names: readonly string[],
  cFirst: number,
  cLast: number,
  dossiers: readonly Dossier[],
  dossierBySlug: ReadonlyMap<string, Dossier>,
  beaconsByDossier: ReadonlyMap<string, readonly StoryBeacon[]>,
): string | undefined {
  const override = CITY_DOSSIER_OVERRIDES[key];
  if (override) {
    return dossierBySlug.has(override) ? override : undefined;
  }

  let best: { slug: string; score: number } | undefined;
  for (const d of dossiers) {
    const score = scoreCityDossierCandidate(
      city,
      names,
      cFirst,
      cLast,
      d,
      beaconsByDossier.get(d.slug) ?? [],
    );
    if (score !== undefined && (!best || score > best.score)) best = { slug: d.slug, score };
  }
  return best?.slug;
}

function scoreCityEntityCandidate(
  city: HistoricalCity,
  names: readonly string[],
  cFirst: number,
  cLast: number,
  e: EntitySummary,
): number | undefined {
  if (!e.coords || GENERIC_CENTROID_ENTITIES.has(e.slug)) return undefined;
  const dist = haversineKm(city.coords, e.coords);
  if (dist > CITY_ENTITY_MAX_KM) return undefined;

  const eText = norm(`${e.name} ${e.subtitle}`);
  const nameInEnt = names.some((n) => wordMatch(eText, n));
  if (e.kind === "polity" && !nameInEnt) return undefined;
  if (dist > 5 && !nameInEnt) return undefined;

  const pad = e.focalYear < 0 ? 250 : 120;
  if (e.focalYear < cFirst - pad || e.focalYear > cLast + pad) return undefined;

  return KIND_PRIORITY[e.kind] * 20 + (nameInEnt ? 60 : 0) - dist;
}

function resolveCityEntity(
  city: HistoricalCity,
  key: string,
  names: readonly string[],
  cFirst: number,
  cLast: number,
  entities: readonly EntitySummary[],
  entityBySlug: ReadonlyMap<string, EntitySummary>,
): string | undefined {
  const override = CITY_ENTITY_OVERRIDES[key];
  if (override) {
    return entityBySlug.has(override) ? override : undefined;
  }

  let best: { slug: string; score: number } | undefined;
  for (const e of entities) {
    const score = scoreCityEntityCandidate(city, names, cFirst, cLast, e);
    if (score !== undefined && (!best || score > best.score)) best = { slug: e.slug, score };
  }
  return best?.slug;
}

/**
 * Deterministically bind historical `dossierSlug` and `entitySlug` live doors onto
 * Chandler cities using explicit curated overrides plus coordinate/era/homonym guards.
 */
export function assignCityLiveDoors(
  cities: HistoricalCity[],
  dossiers: readonly Dossier[],
  entitySummaries: readonly EntitySummary[],
  beacons: readonly StoryBeacon[],
): { dossierDoors: number; entityDoors: number } {
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const entityBySlug = new Map(entitySummaries.map((e) => [e.slug, e]));
  const beaconsByDossier = new Map<string, StoryBeacon[]>();
  for (const beacon of beacons) {
    const arr = beaconsByDossier.get(beacon.dossierSlug) ?? [];
    arr.push(beacon);
    beaconsByDossier.set(beacon.dossierSlug, arr);
  }

  let dossierDoors = 0;
  let entityDoors = 0;

  for (const city of cities) {
    const key = `${city.name}|${city.country}`;
    if (CITY_DOOR_EXCLUDED.has(key)) {
      delete city.dossierSlug;
      delete city.entitySlug;
      continue;
    }

    const names = getCityNames(city);
    const [cFirst, cLast] = cityTimeRange(city);
    const ds = resolveCityDossier(
      city,
      key,
      names,
      cFirst,
      cLast,
      dossiers,
      dossierBySlug,
      beaconsByDossier,
    );
    if (ds) {
      city.dossierSlug = ds;
      dossierDoors += 1;
    } else {
      delete city.dossierSlug;
    }

    const es = resolveCityEntity(city, key, names, cFirst, cLast, entitySummaries, entityBySlug);
    if (es) {
      city.entitySlug = es;
      entityDoors += 1;
    } else {
      delete city.entitySlug;
    }
  }

  return { dossierDoors, entityDoors };
}

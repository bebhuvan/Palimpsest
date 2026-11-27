import type {
  Coords,
  EntityRecordKind,
  Qid,
  StoryBeacon,
  WorldRegion,
  Year,
} from "@palimpsest/schema";

export interface EntitySeedSpec {
  slug: string;
  qid?: Qid;
  wpTitle?: string;
  kind: EntityRecordKind;
  name: string;
  nativeLabel?: string;
  subtitle: string;
  dateLabel: string;
  focalYear: Year;
  region: WorldRegion;
  coords?: Coords;
  shortBlurb: string;
  fallbackParagraphs: readonly string[];
  fallbackCommonsFile?: string;
  aliases?: readonly string[];
  facts: readonly { label: string; value: string }[];
  dossierLinks: readonly { slug: string; roleInStory: string }[];
  relatedSlugs: readonly string[];
}

export interface MultilingualSourceRef {
  lang: string;
  label: string;
  wpKey: string;
}

export const DOSSIER_MULTILINGUAL_KEYS: Record<string, readonly MultilingualSourceRef[]> = {
  "year-1543": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:天体运行论" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:الكتاب في دورات الكواكب السماوية" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:De revolutionibus orbium coelestium" },
  ],
  "year-1453": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:君士坦丁堡陷落" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:فتح القسطنطينية" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Caída de Constantinopla" },
    { lang: "hi", label: "हिन्दी (Hindi)", wpKey: "hi:कुस्तुन्तुनिया का पतन" },
    { lang: "ta", label: "தமிழ் (Tamil)", wpKey: "ta:கான்சுடன்டினோப்பிளின் வீழ்ச்சி" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:コンスタンティノープルの陥落" },
  ],
  "panipat-mohacs-1526": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:第一次帕尼帕特之戰" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:معركة باني بت" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Batalla de Panipat (1526)" },
    { lang: "hi", label: "हिन्दी (Hindi)", wpKey: "hi:पानीपत का प्रथम युद्ध" },
    { lang: "ta", label: "தமிழ் (Tamil)", wpKey: "ta:பானிபட் போர் (1526)" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:第一次パーニーパットの戦い" },
  ],
  "year-1857": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:印度民族起义" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:ثورة الهند سنة 1857" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Rebelión de la India de 1857" },
  ],
  "kongo-atlantic-1526": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:姆本巴·恩津加" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Afonso I del Congo" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Alphonse Ier (manikongo)" },
    { lang: "pt", label: "Português (Portuguese)", wpKey: "pt:Afonso I do Congo" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:アフォンソ1世 (コンゴ王)" },
    { lang: "ru", label: "Русский (Russian)", wpKey: "ru:Афонсу I (король Конго)" },
  ],
  "timbuktu-1325": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:马里帝国" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:مملكة مالي" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Abu Isaq Es Saheli" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Empire du Mali" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Mali İmparatorluğu" },
    { lang: "pt", label: "Português (Portuguese)", wpKey: "pt:Império do Mali" },
  ],
  "cairo-mamluk-1450": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:馬木留克蘇丹國" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:الدولة المملوكية" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Sultanato mameluco de Egipto" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Sultanat mamelouk d'Égypte" },
    { lang: "fa", label: "فارسی (Persian)", wpKey: "fa:سلطنت ممالیک" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Memlûk Devleti" },
  ],
  "cambridge-1692": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:艾萨克·牛顿" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:إسحاق نيوتن" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Isaac Newton" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Isaac Newton" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:アイザック・ニュートン" },
    { lang: "ru", label: "Русский (Russian)", wpKey: "ru:Ньютон, Исаак" },
  ],
  "constantinople-1425": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:君士坦丁堡之围 (1422年)" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:حصار القسطنطينية (1422)" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Sitio de Constantinopla (1422)" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Siège de Constantinople (1422)" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Konstantinopolis Kuşatması (1422)" },
    { lang: "ru", label: "Русский (Russian)", wpKey: "ru:Осада Константинополя (1422)" },
  ],
  "cusco-andes-1532": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:印加帝國" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:إمبراطورية الإنكا" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Imperio incaico" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Empire inca" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:インカ帝国" },
    { lang: "pt", label: "Português (Portuguese)", wpKey: "pt:Império Inca" },
  ],
  "indian-ocean-1607": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:英国东印度公司" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:شركة الهند الشرقية" },
    {
      lang: "es",
      label: "Español (Spanish)",
      wpKey: "es:Compañía Británica de las Indias Orientales",
    },
    {
      lang: "fr",
      label: "Français (French)",
      wpKey: "fr:Compagnie britannique des Indes orientales",
    },
    { lang: "fa", label: "فارسی (Persian)", wpKey: "fa:کمپانی هند شرقی بریتانیا" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:イギリス東インド会社" },
  ],
  "muziris-red-sea-60": [
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:موزيريس" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Muziris" },
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:爱利脱利亚海周航记" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Periplo del mar Eritreo" },
    { lang: "hi", label: "हिन्दी (Hindi)", wpKey: "hi:पेरिप्लस ऑव दि एरिथ्रीयन सी" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:エリュトゥラー海案内記" },
  ],
  "ryukyu-ming-1453": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:琉球国" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:مملكة ريوكيو" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Reino de Ryūkyū" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Royaume de Ryūkyū" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:琉球王国" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Ryukyu Krallığı" },
  ],
  "samarkand-herat-1445": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:兀鲁伯" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:ألغ بك" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Ulugh Beg" },
    { lang: "fa", label: "فارسی (Persian)", wpKey: "fa:الغ‌بیگ" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Uluğ Bey" },
    { lang: "ru", label: "Русский (Russian)", wpKey: "ru:Улугбек" },
  ],
  "tenochtitlan-1519": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:特諾奇提特蘭" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:تينوتشتيتلان" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:México-Tenochtitlan" },
    { lang: "fr", label: "Français (French)", wpKey: "fr:Mexico-Tenochtitlan" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:テノチティトラン" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Tenoçtitlan" },
  ],
  "vijayanagara-1520": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:毗奢耶那伽罗帝国" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:إمبراطورية فيجاياناغارا" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Imperio vijayanagara" },
    { lang: "hi", label: "हिन्दी (Hindi)", wpKey: "hi:विजयनगर साम्राज्य" },
    { lang: "fa", label: "فارسی (Persian)", wpKey: "fa:امپراتوری ویجایاناگارا" },
    { lang: "tr", label: "Türkçe (Turkish)", wpKey: "tr:Vijayanagar İmparatorluğu" },
  ],
  "hokulea-pacific-revival-1976": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:波利尼西亞人的航海" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Navegación polinesia" },
    { lang: "ja", label: "日本語 (Japanese)", wpKey: "ja:ウェイファインディング" },
  ],
  "hirado-ayutthaya-1615": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:德川家康" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:توكوغاوا إيه-ياسو" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Tokugawa Ieyasu" },
  ],
  "deccan-surat-1665": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:奥朗则布" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:أورنكزيب عالمكير" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Aurangzeb" },
  ],
  "mysore-malabar-1792": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:蒂普苏丹" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:السلطان تيبو" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Sultán Fateh Ali Tipu" },
  ],
  "bengal-cosmopolis-1913": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:罗宾德拉纳特·泰戈尔" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:روبندرونات طاغور" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Rabindranath Tagore" },
  ],
};

export const HARVEST_BEACONS: readonly StoryBeacon[] = [
  {
    id: "b-ryukyu-1453",
    title: "Naha, Shuri & the Ming–Ryukyu Sea Web",
    placeLabel: "Shuri / Naha, Okinawa",
    hook: "Island entrepôt carrying Malacca pepper and Japanese sulfur between Ming Beijing and Java.",
    year: 1453,
    yearSpan: [1429, 1470],
    lenses: ["routes", "peoples"],
    region: "east-asia",
    coords: [127.68, 26.21],
    dossierSlug: "ryukyu-ming-1453",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-beijing-canal-1453",
    title: "Grand Canal & Yu Qian's 1449 Defense",
    placeLabel: "Beijing / Hangzhou",
    hook: "Northern Ming defense hinged on grain barges climbing the Grand Canal.",
    year: 1449,
    yearSpan: [1420, 1470],
    lenses: ["shocks", "craft"],
    region: "east-asia",
    coords: [116.4, 39.9],
    dossierSlug: "ryukyu-ming-1453",
    citations: ["wdSpine"],
  },
  {
    id: "b-samarkand-1445",
    title: "Timurid Observatories & Hampi Envoys",
    placeLabel: "Samarkand, Uzbekistan",
    hook: "Ulugh Beg's star catalog, Ali Qushji's trigonometry, and Samarqandi's voyage to Vijayanagara.",
    year: 1445,
    yearSpan: [1420, 1475],
    lenses: ["craft", "routes", "voices"],
    region: "central-asia-steppe",
    coords: [66.96, 39.65],
    dossierSlug: "samarkand-herat-1445",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-kongo-1526",
    title: "Afonso I Writes Lisbon to Halt Slave Raids",
    placeLabel: "Mbanza Kongo, Angola",
    hook: "A multilingual Christian Kongolese sovereign confronting Atlantic human trafficking in 1526.",
    year: 1526,
    yearSpan: [1506, 1543],
    lenses: ["voices", "shocks", "beliefs"],
    region: "africa",
    coords: [14.25, -6.27],
    dossierSlug: "kongo-atlantic-1526",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-panipat-1526",
    title: "Babur's Matchlocks at Panipat (April 1526)",
    placeLabel: "Panipat, Haryana",
    hook: "Wagon-forts and gunpowder artillery forged the Mughal Empire four months before Mohács.",
    year: 1526,
    yearSpan: [1524, 1528],
    lenses: ["shocks", "peoples"],
    region: "south-asia",
    coords: [76.97, 29.39],
    dossierSlug: "panipat-mohacs-1526",
    citations: ["wdSpine", "akMughal"],
  },
  {
    id: "b-mohacs-1526",
    title: "Battle of Mohács (August 1526)",
    placeLabel: "Mohács, Hungary",
    hook: "Ottoman field artillery ended medieval Hungary, shifting Central European geopolitics.",
    year: 1526,
    yearSpan: [1524, 1528],
    lenses: ["shocks"],
    region: "europe",
    coords: [18.65, 45.94],
    dossierSlug: "panipat-mohacs-1526",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-cusco-1532",
    title: "Cusco, Quipu Accountants & the Inca Road",
    placeLabel: "Cusco, Peru",
    hook: "Forty thousand kilometers of stone highways uniting high-altitude terraced basins before 1532.",
    year: 1532,
    yearSpan: [1470, 1545],
    lenses: ["peoples", "craft", "shocks"],
    region: "americas",
    coords: [-71.97, -13.52],
    dossierSlug: "cusco-andes-1532",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-cairo-1450",
    title: "Mamluk Cairo: Gold Dinars & Spice Customs",
    placeLabel: "Cairo Citadel, Egypt",
    hook: "Where Mali gold and Malabar black pepper funded Cairo's madrasas before 1498.",
    year: 1450,
    yearSpan: [1420, 1470],
    lenses: ["routes", "peoples", "beliefs"],
    region: "west-asia-north-africa",
    coords: [31.26, 30.03],
    dossierSlug: "cairo-mamluk-1450",
    citations: ["wdSpine", "cliopatria"],
  },
  {
    id: "b-year-1453",
    title: "1453: Volcanic Winter, Golden Horn & Print",
    placeLabel: "Mainz / Constantinople",
    hook: "From Kuwae's tropical eruption cooling Eurasia to Gutenberg type and Golden Horn cannon.",
    year: 1453,
    yearSpan: [1452, 1454],
    lenses: ["shocks", "craft"],
    region: "west-asia-north-africa",
    coords: [28.95, 41.02],
    dossierSlug: "year-1453",
    citations: ["wdSpine", "wpMulti"],
  },
  {
    id: "b-year-1857",
    title: "1857: Delhi Rebellion & First Telegraph Panic",
    placeLabel: "Delhi / Canton / New York",
    hook: "A global year uniting South Asian uprising, Ohio bank collapse, Canton warships, and early audio.",
    year: 1857,
    yearSpan: [1856, 1858],
    lenses: ["shocks", "voices", "routes"],
    region: "south-asia",
    coords: [77.21, 28.65],
    dossierSlug: "year-1857",
    citations: ["wdSpine", "wpMulti"],
  },
  {
    id: "b-hirado-1616",
    title: "Hirado & Sakai: EIC Factors & Red-Seal Junks",
    placeLabel: "Hirado, Nagasaki Prefecture",
    hook: "Read Richard Cocks and William Eaton tracking monsoon voyages and post-Osaka trade in 1616.",
    year: 1616,
    yearSpan: [1613, 1618],
    lenses: ["voices", "routes"],
    region: "east-asia",
    coords: [129.55, 33.37],
    dossierSlug: "hirado-ayutthaya-1615",
    citations: ["plEic4", "plEic5"],
  },
  {
    id: "b-ayutthaya-1615",
    title: "Ayutthaya: King Songtham's Cosmopolitan Port",
    placeLabel: "Ayutthaya, Thailand",
    hook: "Japanese Red-Seal traders, Siamese royal junks, and English factors shared the Chao Phraya anchorages.",
    year: 1615,
    yearSpan: [1613, 1618],
    lenses: ["routes", "peoples"],
    region: "southeast-asia-oceania",
    coords: [100.57, 14.35],
    dossierSlug: "hirado-ayutthaya-1615",
    citations: ["plEic5", "wdSpine"],
  },
  {
    id: "b-surat-1664",
    title: "Surat Port: Shivaji, Aurangzeb & Red Sea Bullion",
    placeLabel: "Surat, Gujarat",
    hook: "Gujarati textiles, Red Sea silver, and Maratha hill-fort strategy met at India's richest port.",
    year: 1664,
    yearSpan: [1658, 1707],
    lenses: ["routes", "shocks", "voices"],
    region: "south-asia",
    coords: [72.83, 21.17],
    dossierSlug: "deccan-surat-1665",
    citations: ["akFoster1661", "plAurangzeb"],
  },
  {
    id: "b-bijapur-1665",
    title: "Bijapur & Golconda: Deccan Ateliers & Frontiers",
    placeLabel: "Bijapur, Karnataka",
    hook: "Kamal Muhammad's royal portrait captures Adil Shahi Bijapur before Aurangzeb's Deccan wars.",
    year: 1665,
    yearSpan: [1658, 1687],
    lenses: ["craft", "peoples"],
    region: "south-asia",
    coords: [75.71, 16.83],
    dossierSlug: "deccan-surat-1665",
    citations: ["metCc0", "wdSpine"],
  },
  {
    id: "b-seringapatam-1792",
    title: "Seringapatam: Tipu Sultan's Rockets & Chanceries",
    placeLabel: "Srirangapatna, Karnataka",
    hook: "Mauludi-dated flintlocks, iron-cased war rockets, and Persian orders linking Mysore to Istanbul and Paris.",
    year: 1792,
    yearSpan: [1782, 1807],
    lenses: ["craft", "voices", "shocks"],
    region: "south-asia",
    coords: [76.68, 12.42],
    dossierSlug: "mysore-malabar-1792",
    citations: ["plTipu", "akBuchanan1", "metCc0"],
  },
  {
    id: "b-faridpur-1916",
    title: "Faridpur Delta: Rice, Jute & Peasant Budgets",
    placeLabel: "Faridpur, Bengal",
    hook: "J. C. Jack's 1916 household survey reveals how delta weavers and farmers sustained Bengal's export economy.",
    year: 1916,
    yearSpan: [1888, 1928],
    lenses: ["routes", "craft"],
    region: "south-asia",
    coords: [89.84, 23.6],
    dossierSlug: "bengal-cosmopolis-1913",
    citations: ["akJackFaridpur"],
  },
  {
    id: "b-santiniketan-1913",
    title: "Santiniketan & Calcutta: Anticolonial Letters",
    placeLabel: "Santiniketan / Kolkata",
    hook: "Tagore's 1913 London dispatch, Vivekananda's Chicago voyage, and Gandhi's spinning-wheel postcard.",
    year: 1913,
    yearSpan: [1888, 1928],
    lenses: ["voices", "beliefs"],
    region: "south-asia",
    coords: [88.36, 22.57],
    dossierSlug: "bengal-cosmopolis-1913",
    citations: ["plTagoreFriend", "plBapuMira"],
  },
  {
    id: "b-london-1857",
    title: "London 1857: Mill at East India House & Faraday",
    placeLabel: "London, England",
    hook: "Read J. S. Mill writing from East India House and Faraday from the Royal Institution during 1857.",
    year: 1857,
    yearSpan: [1856, 1858],
    lenses: ["voices", "craft"],
    region: "europe",
    coords: [-0.14, 51.51],
    dossierSlug: "year-1857",
    citations: ["plFaraday", "plMill"],
  },
];

export const ENTITY_SEEDS: readonly EntitySeedSpec[] = [
  {
    slug: "krishnadevaraya",
    qid: "Q121235",
    wpTitle: "Krishnadevaraya",
    kind: "person",
    name: "Krishnadevaraya",
    subtitle: "Emperor of Vijayanagara · Poet & Strategist",
    dateLabel: "1471–1529 CE (reigned 1509–1529)",
    focalYear: 1520,
    region: "south-asia",
    coords: [76.46, 15.335],
    shortBlurb:
      "Tuluva sovereign who routed Bijapur at Raichur (1520) and composed the Telugu epic Amuktamalyada.",
    fallbackParagraphs: [
      "Emperor of the Vijayanagara Empire from 1509 to 1529, widely celebrated by South Indian, Mughal, and Portuguese contemporaries as South Asia's most formidable Renaissance-era ruler.",
    ],
    fallbackCommonsFile:
      "File:Chinnadevi, Krishnadevaraya, Tirumaladevi statues at Chandragiri Museum.jpg",
    facts: [
      { label: "Dynasty", value: "Tuluva (Vijayanagara)" },
      { label: "Reign", value: "1509–1529 CE" },
      { label: "Major Work", value: "Āmuktamālyada (Telugu)" },
    ],
    dossierLinks: [
      { slug: "vijayanagara-1520", roleInStory: "Central sovereign during Vijayanagara's zenith" },
      { slug: "tenochtitlan-1519", roleInStory: "Simultaneous 1520 global urban contemporary" },
    ],
    relatedSlugs: ["rama-raya", "babur", "suleiman-magnificent"],
  },
  {
    slug: "rama-raya",
    qid: "Q592872",
    wpTitle: "Rama Raya",
    kind: "person",
    name: "Aliya Rama Raya",
    subtitle: "Vijayanagara Regent & Aravidu Patriarch",
    dateLabel: "1484–1565 CE",
    focalYear: 1543,
    region: "south-asia",
    coords: [76.46, 15.335],
    shortBlurb:
      "Statesman whose diplomatic balancing among Deccan Sultanates reshaped South India until Talikota (1565).",
    fallbackParagraphs: [
      "Aliya Rama Raya exercised de facto imperial authority over Vijayanagara following Krishnadevaraya's succession disputes until his death at the Battle of Talikota in 1565.",
    ],
    fallbackCommonsFile: "File:Rama Raya of Vijayanagara.jpg",
    aliases: ["Rama Raya"],
    facts: [
      { label: "Dynasty", value: "Aravidu Regency" },
      { label: "Died", value: "1565 (Battle of Talikota)" },
    ],
    dossierLinks: [
      {
        slug: "vijayanagara-1520",
        roleInStory: "Late-period regent shaping 1540s Deccan politics",
      },
    ],
    relatedSlugs: ["krishnadevaraya", "babur"],
  },
  {
    slug: "nicolaus-copernicus",
    qid: "Q619",
    wpTitle: "Nicolaus Copernicus",
    kind: "person",
    name: "Nicolaus Copernicus",
    subtitle: "Renaissance Polymath & Astronomer",
    dateLabel: "1473–1543 CE",
    focalYear: 1543,
    region: "europe",
    coords: [19.68, 54.35],
    shortBlurb:
      "Formulated heliocentric planetary theory in De revolutionibus, printed months before his death in May 1543.",
    fallbackParagraphs: [
      "Canon of Warmia and mathematically trained astronomer who drew on Ptolemaic, Maragha-school, and Tusi-couple planetary geometry to displace Earth from cosmic stasis.",
    ],
    fallbackCommonsFile: "File:De Revolvtionibvs Orbium coelestium 1543 (121406887) (cropped).jpg",
    aliases: ["Copernicus", "De revolutionibus"],
    facts: [
      { label: "Breakthrough Year", value: "1543 CE (Nuremberg print)" },
      { label: "Key Treatise", value: "De revolutionibus orbium coelestium" },
    ],
    dossierLinks: [
      { slug: "year-1543", roleInStory: "Co-anchored the twin print revolutions of spring 1543" },
      { slug: "vijayanagara-1520", roleInStory: "Contemporary calculating orbits in 1520" },
    ],
    relatedSlugs: ["andreas-vesalius", "ali-qushji", "johannes-gutenberg"],
  },
  {
    slug: "andreas-vesalius",
    qid: "Q170267",
    wpTitle: "Andreas Vesalius",
    kind: "person",
    name: "Andreas Vesalius",
    subtitle: "Founder of Modern Human Anatomy",
    dateLabel: "1514–1564 CE",
    focalYear: 1543,
    region: "europe",
    coords: [7.59, 47.56],
    shortBlurb:
      "Published De humani corporis fabrica in Basel in June 1543, overturning Galenic animal-derived dogma.",
    fallbackParagraphs: [
      "Brabantian anatomist teaching at Padua who insisted physicians dissect with their own hands and commissioned Venice's finest woodcut artists to map human muscles and vessels.",
    ],
    fallbackCommonsFile: "File:Vesalius Fabrica portrait.jpg",
    aliases: ["Vesalius", "Fabrica"],
    facts: [
      { label: "Age at Publication", value: "28 years old (June 1543)" },
      { label: "University", value: "University of Padua / Printed in Basel" },
    ],
    dossierLinks: [
      {
        slug: "year-1543",
        roleInStory: "Published Fabrica in Basel the same season as Copernicus",
      },
    ],
    relatedSlugs: ["nicolaus-copernicus", "johannes-gutenberg"],
  },
  {
    slug: "gelawdewos",
    qid: "Q887847",
    wpTitle: "Gelawdewos",
    kind: "person",
    name: "Emperor Gelawdewos",
    subtitle: "Solomonic Emperor of Ethiopia",
    dateLabel: "1521–1559 CE",
    focalYear: 1543,
    region: "africa",
    coords: [37.5, 11.8],
    shortBlurb:
      "Coordinated the February 1543 Ethiopian–Portuguese victory at Wayna Daga alongside Empress Seble Wongel.",
    fallbackParagraphs: [
      "Solomonic monarch who preserved Christian highland Ethiopia after fifteen years of Red Sea conflict and authored a celebrated theological confession defending Ethiopian liturgy.",
    ],
    fallbackCommonsFile: "File:GelawdewosEthiopia.jpg",
    aliases: ["Gelawdewos", "Wayna Daga"],
    facts: [
      { label: "Reign", value: "1540–1559 CE" },
      { label: "Key Turning Point", value: "Battle of Wayna Daga (1543)" },
    ],
    dossierLinks: [
      { slug: "year-1543", roleInStory: "Hero of the 1543 Lake Tana highland coalition" },
    ],
    relatedSlugs: ["ahmad-ibn-ibrahim-al-ghazi", "afonso-kongo"],
  },
  {
    slug: "ahmad-ibn-ibrahim-al-ghazi",
    qid: "Q335728",
    wpTitle: "Ahmad ibn Ibrahim al-Ghazi",
    kind: "person",
    name: "Imam Ahmad ibn Ibrahim al-Ghazi",
    subtitle: "Commander of the Adal Sultanate",
    dateLabel: "c. 1506–1543 CE",
    focalYear: 1543,
    region: "africa",
    coords: [42.13, 9.31],
    shortBlurb:
      "Adal Sultanate leader armed with Ottoman matchlocks whose Horn of Africa campaigns reshaped Red Sea geopolitics.",
    fallbackParagraphs: [
      "Remembered across Harari, Arabic, and Ethiopian chronicles as Imam Ahmad Gragn, his Red Sea alliances drew both Ottoman and Portuguese musketeers into highland East Africa.",
    ],
    fallbackCommonsFile: "File:Gragne.jpg",
    aliases: ["Ahmad ibn Ibrahim al-Ghazi", "Adal Sultanate"],
    facts: [
      { label: "State", value: "Adal Sultanate (Harar / Zeila)" },
      { label: "Fell in Battle", value: "21 February 1543" },
    ],
    dossierLinks: [
      { slug: "year-1543", roleInStory: "Ottoman-allied protagonist at Wayna Daga (1543)" },
    ],
    relatedSlugs: ["gelawdewos", "suleiman-magnificent"],
  },
  {
    slug: "timur",
    qid: "Q8462",
    wpTitle: "Timur",
    kind: "person",
    name: "Timur (Tamerlane)",
    subtitle: "Founder of the Timurid Empire",
    dateLabel: "1336–1405 CE",
    focalYear: 1402,
    region: "central-asia-steppe",
    coords: [66.96, 39.65],
    shortBlurb:
      "Defeated Sultan Bayezid I at Ankara in 1402, inadvertently giving Constantinople fifty extra years.",
    fallbackParagraphs: [
      "Turco-Mongol conqueror born near Kesh whose Samarkand court gathered artisans from Delhi, Damascus, and Shiraz, sparking the Timurid Renaissance under his son Shah Rukh.",
    ],
    fallbackCommonsFile:
      "File:Timur seated (earliest known portrait), Timurid genealogy, 1405-1409, Samarkand (TSMK, H2152).jpg",
    aliases: ["Timur", "Battle of Ankara"],
    facts: [
      { label: "Capital", value: "Samarkand" },
      { label: "Key Clash", value: "Ankara (1402)" },
    ],
    dossierLinks: [
      {
        slug: "constantinople-1425",
        roleInStory: "Lifted the Ottoman blockade of Byzantium in 1402",
      },
      {
        slug: "samarkand-herat-1445",
        roleInStory: "Established the Timurid realm centered at Samarkand",
      },
    ],
    relatedSlugs: ["manuel-ii", "ali-qushji", "babur"],
  },
  {
    slug: "manuel-ii",
    qid: "Q37097",
    wpTitle: "Manuel II Palaiologos",
    kind: "person",
    name: "Manuel II Palaiologos",
    subtitle: "Byzantine Emperor & Scholar",
    dateLabel: "1350–1425 CE",
    focalYear: 1425,
    region: "west-asia-north-africa",
    coords: [28.98, 41.01],
    shortBlurb:
      "Toured Paris and London seeking Western support while defending Constantinople from Murad II's cannon.",
    fallbackParagraphs: [
      "Philosopher-emperor whose diplomatic missions carried Byzantine scholarship to Florence even as the empire shrank to the Marmara walls.",
    ],
    fallbackCommonsFile: "File:Manuel II Paleologus.jpg",
    aliases: ["Manuel II", "Palaiologos"],
    facts: [
      { label: "Reign", value: "1391–1425 CE" },
      { label: "Treaty", value: "Treaty of Gallipoli (1403)" },
    ],
    dossierLinks: [
      {
        slug: "constantinople-1425",
        roleInStory: "Emperor anchoring Byzantium's 1402–1425 reprieve",
      },
    ],
    relatedSlugs: ["constantine-xi", "timur"],
  },
  {
    slug: "constantine-xi",
    qid: "Q37142",
    wpTitle: "Constantine XI Palaiologos",
    kind: "person",
    name: "Constantine XI Palaiologos",
    subtitle: "Last Byzantine Emperor",
    dateLabel: "1405–1453 CE",
    focalYear: 1453,
    region: "west-asia-north-africa",
    coords: [28.95, 41.02],
    shortBlurb:
      "Refused surrender in 1453 and fell defending the breached Theodosian Walls on 29 May.",
    fallbackParagraphs: [
      "Former Despot of the Morea crowned at Mystras who rallied Greek, Genoese, and Venetian defenders against Mehmed II's bombardment in 1453.",
    ],
    fallbackCommonsFile: "File:Konstantinos XI Palaiologos fresco (less edited).jpg",
    aliases: ["Constantine XI"],
    facts: [
      { label: "Reign", value: "1449–1453 CE" },
      { label: "Final Stand", value: "29 May 1453" },
    ],
    dossierLinks: [
      { slug: "constantinople-1425", roleInStory: "Final ruler of the Palaiologos lineage" },
      { slug: "year-1453", roleInStory: "Fell at the St. Romanus Gate on 29 May 1453" },
    ],
    relatedSlugs: ["manuel-ii", "mehmed-ii", "fall-of-constantinople"],
  },
  {
    slug: "mansa-musa",
    qid: "Q309333",
    wpTitle: "Mansa Musa",
    kind: "person",
    name: "Mansa Musa I",
    subtitle: "Mansa of the Mali Empire",
    dateLabel: "c. 1280–1337 CE",
    focalYear: 1325,
    region: "africa",
    coords: [-3.01, 16.77],
    shortBlurb:
      "His 1324 Sahara-to-Cairo gold caravan depressed Mediterranean bullion prices and anchored Mali on world maps.",
    fallbackParagraphs: [
      "Ruler of Mali who linked West African alluvial gold mines in Bure and Bambuk with Cairo, Mecca, and Timbuktu's emerging Sankore manuscript schools.",
    ],
    fallbackCommonsFile: "File:Kanga Moussa Atlas Catalan.jpg",
    aliases: ["Mansa Musa"],
    facts: [
      { label: "Reign", value: "c. 1312–1337 CE" },
      { label: "Major City", value: "Timbuktu & Niani" },
    ],
    dossierLinks: [
      { slug: "timbuktu-1325", roleInStory: "Centerpiece sovereign of the Mali Golden Age" },
      {
        slug: "cairo-mamluk-1450",
        roleInStory: "Earlier trans-Saharan supplier of Cairo's gold dinars",
      },
    ],
    relatedSlugs: ["ibn-battuta", "mali-empire"],
  },
  {
    slug: "ibn-battuta",
    qid: "Q7331",
    wpTitle: "Ibn Battuta",
    kind: "person",
    name: "Ibn Battuta",
    subtitle: "Moroccan Jurist & Global Chronicler",
    dateLabel: "1304–1369 CE",
    focalYear: 1352,
    region: "west-asia-north-africa",
    coords: [-5.81, 35.76],
    shortBlurb:
      "Crossed 117,000 km from Tangier to Delhi, Maldives, Quanzhou, and Mali, chronicling 14th-century Afro-Eurasia.",
    fallbackParagraphs: [
      "Trained in Maliki jurisprudence, Ibn Battuta served as Qazi in Muhammad bin Tughluq's Delhi court before journeying across the Sahara to Mali in 1352–1353.",
    ],
    fallbackCommonsFile: "File:Bust of Ibn Battuta at Ibn Battuta museum.jpg",
    aliases: ["Ibn Battuta", "Rihla"],
    facts: [
      { label: "Origin", value: "Tangier, Marinid Morocco" },
      { label: "Chronicle", value: "The Rihla (dictated 1355)" },
    ],
    dossierLinks: [
      {
        slug: "timbuktu-1325",
        roleInStory: "Provided the sharpest 1352 eyewitness portrait of Mali",
      },
    ],
    relatedSlugs: ["mansa-musa", "abd-al-razzaq-samarqandi"],
  },
  {
    slug: "hernan-cortes",
    qid: "Q7326",
    wpTitle: "Hernán Cortés",
    kind: "person",
    name: "Hernán Cortés",
    subtitle: "Conquistador & Eyewitness Correspondent",
    dateLabel: "1485–1547 CE",
    focalYear: 1520,
    region: "americas",
    coords: [-99.13, 19.43],
    shortBlurb:
      "Author of the Five Letters of Relation preserved in Paper Lanterns describing Tlatelolco's immense markets.",
    fallbackParagraphs: [
      "Led Castilian and allied Tlaxcalan armies into the Valley of Mexico in 1519 while sending printed dispatches directly to Emperor Charles V.",
    ],
    fallbackCommonsFile: "File:Retrato de Hernán Cortés.jpg",
    aliases: ["Cortés", "Second Letter"],
    facts: [
      { label: "Archive Voice", value: "Paper Lanterns (1520 Second Letter)" },
      { label: "Theatre", value: "Valley of Mexico" },
    ],
    dossierLinks: [
      {
        slug: "tenochtitlan-1519",
        roleInStory: "Author of the 1520 Tlatelolco marketplace eyewitness dispatch",
      },
    ],
    relatedSlugs: ["francisco-pizarro", "inca-garcilaso"],
  },
  {
    slug: "babur",
    qid: "Q797848",
    wpTitle: "Babur",
    kind: "person",
    name: "Zahir-ud-din Muhammad Babur",
    subtitle: "Founder of the Mughal Empire & Diarist",
    dateLabel: "1483–1530 CE",
    focalYear: 1526,
    region: "central-asia-steppe",
    coords: [76.97, 29.39],
    shortBlurb:
      "Timurid prince from Fergana and Kabul whose Chagatai memoir praised Krishnadevaraya and won Panipat in 1526.",
    fallbackParagraphs: [
      "Direct descendant of Timur and Genghis Khan who paired Central Asian cavalry maneuvers with Ottoman-style matchlock gunners at Panipat in April 1526.",
    ],
    fallbackCommonsFile: "File:Humayun and Babur (Late Shah Jahan Album) Babur detail.jpg",
    aliases: ["Babur", "Baburnama"],
    facts: [
      { label: "Birthplace", value: "Andijan, Fergana Valley" },
      { label: "Literary Legacy", value: "Baburnama (Chagatai Turkic)" },
    ],
    dossierLinks: [
      {
        slug: "panipat-mohacs-1526",
        roleInStory: "Led Timurid-Mughal victory at Panipat (April 1526)",
      },
      { slug: "vijayanagara-1520", roleInStory: "Admired Krishnadevaraya inside the Baburnama" },
      { slug: "indian-ocean-1607", roleInStory: "Patriarch of the Mughal coastal dynasty" },
    ],
    relatedSlugs: ["first-battle-of-panipat", "timur", "krishnadevaraya"],
  },
  {
    slug: "suleiman-magnificent",
    qid: "Q8474",
    wpTitle: "Suleiman the Magnificent",
    kind: "person",
    name: "Suleiman I (the Magnificent)",
    subtitle: "Tenth Ottoman Sultan & Lawgiver (Kanuni)",
    dateLabel: "1494–1566 CE",
    focalYear: 1526,
    region: "west-asia-north-africa",
    coords: [28.98, 41.01],
    shortBlurb:
      "Ascended the throne in 1520 and shattered the Hungarian royal army at Mohács in August 1526.",
    fallbackParagraphs: [
      "Sultan of the Ottoman Empire at its geopolitical zenith across the Danube, Levant, North Africa, and Red Sea corridors.",
    ],
    fallbackCommonsFile:
      "File:Suleiman I. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg",
    aliases: ["Suleiman", "Suleiman I"],
    facts: [
      { label: "Reign", value: "1520–1566 CE" },
      { label: "1526 Campaign", value: "Mohács & Buda" },
    ],
    dossierLinks: [
      {
        slug: "panipat-mohacs-1526",
        roleInStory: "Led Ottoman artillery at Mohács in August 1526",
      },
      { slug: "vijayanagara-1520", roleInStory: "Ascended the throne in 1520" },
    ],
    relatedSlugs: ["battle-of-mohacs", "mehmed-ii", "babur"],
  },
  {
    slug: "first-battle-of-panipat",
    qid: "Q605321",
    wpTitle: "First Battle of Panipat",
    kind: "event",
    name: "First Battle of Panipat",
    subtitle: "Babur vs. Sultan Ibrahim Lodi (20 April 1526)",
    dateLabel: "20 April 1526 CE",
    focalYear: 1526,
    region: "south-asia",
    coords: [76.973, 29.402],
    shortBlurb:
      "Wagon-laagers, culverins, and matchlocks ended Delhi's Lodi Sultanate and inaugurated Mughal rule.",
    fallbackParagraphs: [
      "Fought north of Delhi using chained supply wagons shielding matchlock infantry and Ottoman artillery master Ustad Ali Quli.",
    ],
    fallbackCommonsFile: "File:Battle of Panipat (20 April 1526). Baburnama of 1598.jpg",
    aliases: ["Panipat"],
    facts: [
      { label: "Date", value: "20 April 1526" },
      { label: "Innovation", value: "Ottoman-style Araba Wagon-Fort" },
    ],
    dossierLinks: [
      { slug: "panipat-mohacs-1526", roleInStory: "South Asian anchor of 1526 gunpowder year" },
      { slug: "indian-ocean-1607", roleInStory: "Founding battle behind Mughal Gujarat ports" },
    ],
    relatedSlugs: ["babur", "battle-of-mohacs"],
  },
  {
    slug: "battle-of-mohacs",
    qid: "Q178510",
    wpTitle: "Battle of Mohács",
    kind: "event",
    name: "Battle of Mohács",
    subtitle: "Ottoman Empire vs. Kingdom of Hungary (29 August 1526)",
    dateLabel: "29 August 1526 CE",
    focalYear: 1526,
    region: "europe",
    coords: [18.647, 45.941],
    shortBlurb:
      "Janissary volley fire broke the Hungarian heavy cavalry charge on the Danube plain in ninety minutes.",
    fallbackParagraphs: [
      "One of Central Europe's decisive battles, resulting in the death of King Louis II and the tripartite division of medieval Hungary.",
    ],
    fallbackCommonsFile: "File:Than Mór Mohácsi csata.jpg",
    aliases: ["Mohács"],
    facts: [
      { label: "Date", value: "29 August 1526" },
      { label: "Outcome", value: "Habsburg–Ottoman Danubian frontier emerges" },
    ],
    dossierLinks: [
      { slug: "panipat-mohacs-1526", roleInStory: "European hinge four months after Panipat" },
    ],
    relatedSlugs: ["suleiman-magnificent", "first-battle-of-panipat"],
  },
  {
    slug: "ryukyu-kingdom",
    qid: "Q28025",
    wpTitle: "Ryukyu Kingdom",
    kind: "polity",
    name: "Ryukyu Kingdom",
    nativeLabel: "琉球國",
    subtitle: "Maritime Bridge Linking China, Japan, Korea & Java",
    dateLabel: "1429–1879 CE",
    focalYear: 1453,
    region: "east-asia",
    coords: [127.683, 26.2],
    shortBlurb:
      "Unified by Shō Hashi in 1429, Ryukyuan junks carried Ming porcelain, Siamese sappanwood, and Japanese silver across Asia.",
    fallbackParagraphs: [
      "Operating from Naha harbor and Shuri Castle, the Ryukyu Kingdom turned small island geography into East Asia's premier neutral maritime broker.",
    ],
    fallbackCommonsFile: "File:King Sho Shin.jpg",
    aliases: ["Ryukyu"],
    facts: [
      { label: "Capital", value: "Shuri / Naha (Okinawa)" },
      { label: "Span", value: "1429–1879 CE" },
    ],
    dossierLinks: [
      {
        slug: "ryukyu-ming-1453",
        roleInStory: "Core polity of the 15th-c. Okinawa maritime network",
      },
    ],
    relatedSlugs: ["grand-canal-china", "yu-qian"],
  },
  {
    slug: "grand-canal-china",
    qid: "Q31347",
    wpTitle: "Grand Canal (China)",
    kind: "artifact",
    name: "Grand Canal of China",
    nativeLabel: "大運河",
    subtitle: "1,776 km Hydraulic Artery Uniting Yangtze & Yellow Basins",
    dateLabel: "5th c. BCE – Modern",
    focalYear: 1453,
    region: "east-asia",
    coords: [120.224, 30.261],
    shortBlurb:
      "Re-engineered in 1411–1415 under Ming Emperor Yongle so Yangtze grain barges supplied northern Beijing year-round.",
    fallbackParagraphs: [
      "The world's longest human-built waterway; after Ming relocation of the capital to Beijing, locking mechanisms along Shandong carried millions of piculs of tax rice northward.",
    ],
    fallbackCommonsFile: "File:大運河.png",
    aliases: ["Grand Canal"],
    facts: [
      { label: "Terminals", value: "Hangzhou ↔ Beijing (Tongzhou)" },
      { label: "Strategic Role", value: "Sustained Ming northern defense & grain stabilization" },
    ],
    dossierLinks: [
      {
        slug: "ryukyu-ming-1453",
        roleInStory: "Inland artery feeding Ming maritime port provinces",
      },
      { slug: "year-1453", roleInStory: "Strained by the 1453 Yellow River flood catastrophe" },
    ],
    relatedSlugs: ["ryukyu-kingdom", "yu-qian"],
  },
  {
    slug: "yu-qian",
    qid: "Q706876",
    wpTitle: "Yu Qian",
    kind: "person",
    name: "Yu Qian",
    nativeLabel: "于謙",
    subtitle: "Ming Minister of War & Defender of Beijing",
    dateLabel: "1398–1457 CE",
    focalYear: 1449,
    region: "east-asia",
    coords: [116.4, 39.9],
    shortBlurb:
      "Rallied Beijing after Emperor Yingzong's 1449 capture at Tumu, holding northern Ming lines against Oirat cavalry.",
    fallbackParagraphs: [
      "Ming statesman whose calm mobilization of Grand Canal grain reserves and provincial militias defeated Esen Taishi outside Beijing's gates in 1449.",
    ],
    fallbackCommonsFile: "File:Yu Qian.jpg",
    aliases: ["Yu Qian"],
    facts: [
      { label: "Dynasty", value: "Ming Dynasty" },
      { label: "Triumph", value: "Defense of Beijing (1449)" },
    ],
    dossierLinks: [
      {
        slug: "ryukyu-ming-1453",
        roleInStory: "Key Ming strategist guarding Beijing & canal grain lifelines",
      },
      {
        slug: "year-1453",
        roleInStory: "Directed flood & border logistics across North China in 1453",
      },
    ],
    relatedSlugs: ["esen-taishi", "grand-canal-china"],
  },
  {
    slug: "esen-taishi",
    qid: "Q9263",
    wpTitle: "Esen Taishi",
    kind: "person",
    name: "Esen Taishi",
    nativeLabel: "也先",
    subtitle: "Oirat Mongol Taishi & Khagan",
    dateLabel: "1407–1454 CE",
    focalYear: 1449,
    region: "central-asia-steppe",
    coords: [106.9, 47.9],
    shortBlurb:
      "United the Four Oirats and captured the Ming Emperor at Tumu in 1449 over frontier horse-trade disputes.",
    fallbackParagraphs: [
      "Oirat military leader whose brief steppe hegemony stretched from Hami silk oases to Korea's borders.",
    ],
    facts: [
      { label: "Confederation", value: "Oirat Mongols (Northern Yuan)" },
      { label: "Died", value: "1454 CE" },
    ],
    dossierLinks: [
      {
        slug: "ryukyu-ming-1453",
        roleInStory: "Steppe rival pushing Ming frontier defenses in 1449–1453",
      },
    ],
    relatedSlugs: ["yu-qian", "timur"],
  },
  {
    slug: "ali-qushji",
    qid: "Q423644",
    wpTitle: "Ali Qushji",
    kind: "person",
    name: "Ali Qushji",
    nativeLabel: "علي قوشجي",
    subtitle: "Timurid–Ottoman Astronomer & Mathematician",
    dateLabel: "1403–1474 CE",
    focalYear: 1445,
    region: "central-asia-steppe",
    coords: [66.96, 39.65],
    shortBlurb:
      "Co-authored Samarkand's Zij-i-Sultani, broke Aristotelian physics apart from astronomy, and later taught in Istanbul.",
    fallbackParagraphs: [
      "Directed Ulugh Beg's observatory in Samarkand before Mehmed II invited him to Istanbul, carrying Timurid planetary models westward toward Copernicus's Europe.",
    ],
    fallbackCommonsFile: "File:Taqi al din.jpg",
    aliases: ["Ali Qushji", "Alī Qūshjī"],
    facts: [
      { label: "Centers", value: "Samarkand · Tabriz · Constantinople" },
      {
        label: "Key Treatise",
        value: "Concerning the Supposed Dependence of Astronomy upon Philosophy",
      },
    ],
    dossierLinks: [
      {
        slug: "samarkand-herat-1445",
        roleInStory: "Carried Samarkand's mathematical legacy across West Asia",
      },
      {
        slug: "constantinople-1425",
        roleInStory: "Settled in Constantinople after 1453 under Mehmed II",
      },
    ],
    relatedSlugs: ["nicolaus-copernicus", "abd-al-razzaq-samarqandi", "mehmed-ii"],
  },
  {
    slug: "abd-al-razzaq-samarqandi",
    qid: "Q2511004",
    wpTitle: "Abd al-Razzaq Samarqandi",
    kind: "person",
    name: "Abd al-Razzaq Samarqandi",
    nativeLabel: "عبد الرزاق سمرقندي",
    subtitle: "Timurid Historian & Ambassador to Vijayanagara",
    dateLabel: "1413–1482 CE",
    focalYear: 1443,
    region: "central-asia-steppe",
    coords: [62.2, 34.35],
    shortBlurb:
      "Dispatched from Herat by Shah Rukh, his Persian travelogue left the richest pre-1500 description of Calicut and Hampi.",
    fallbackParagraphs: [
      "Author of Matla-us-Sadain wa Majma-ul-Bahrain, chronicling his 1442–1444 embassy through Hormuz, the Malabar ports, and Devaraya II's Vijayanagara.",
    ],
    aliases: ["Samarqandi"],
    facts: [
      { label: "Patron", value: "Shah Rukh (Herat)" },
      { label: "Embassy", value: "Hormuz · Calicut · Vijayanagara (1442–1444)" },
    ],
    dossierLinks: [
      { slug: "samarkand-herat-1445", roleInStory: "Timurid envoy bridging Herat and South India" },
      { slug: "vijayanagara-1520", roleInStory: "Earlier eyewitness inside Vijayanagara's bazaar" },
    ],
    relatedSlugs: ["ali-qushji", "afanasy-nikitin", "krishnadevaraya"],
  },
  {
    slug: "afanasy-nikitin",
    qid: "Q48624",
    wpTitle: "Afanasy Nikitin",
    kind: "person",
    name: "Afanasy Nikitin",
    nativeLabel: "Афанасий Никитин",
    subtitle: "Russian Tver Merchant & Traveler to India",
    dateLabel: "d. 1472 CE",
    focalYear: 1469,
    region: "central-asia-steppe",
    coords: [77.52, 17.91],
    shortBlurb:
      "Sailed down the Volga, crossed Persia to Hormuz, and spent three years trading warhorses in the Bahmani Deccan.",
    fallbackParagraphs: [
      "Author of A Journey Beyond the Three Seas (1466–1472), writing candidly in Russian, Arabic, and Turkic phrases about Bidar, Parvat, and Deccan horse markets.",
    ],
    fallbackCommonsFile: "File:RR5110-0019R 525 лет путешествию Афанасия Никитина в Индию.gif",
    aliases: ["Afanasy Nikitin"],
    facts: [
      { label: "Origin", value: "Tver (Grand Duchy of Moscow)" },
      { label: "Work", value: "Voyage Beyond Three Seas (1466–1472)" },
    ],
    dossierLinks: [
      {
        slug: "samarkand-herat-1445",
        roleInStory: "Traveler connecting Volga-Caspian trade to Deccan India",
      },
    ],
    relatedSlugs: ["abd-al-razzaq-samarqandi", "ali-qushji"],
  },
  {
    slug: "afonso-kongo",
    qid: "Q383455",
    wpTitle: "Afonso I of Kongo",
    kind: "person",
    name: "King Afonso I (Mvemba a Nzinga)",
    subtitle: "Manikongo of the Kingdom of Kongo",
    dateLabel: "c. 1456–1543 CE",
    focalYear: 1526,
    region: "africa",
    coords: [14.25, -6.27],
    shortBlurb:
      "Fluent in Kikongo, Latin, and Portuguese; wrote 24 surviving royal dispatches in 1526 protesting illegal slave kidnappings.",
    fallbackParagraphs: [
      "Ruled Kongo from 1506 to 1543, built Kongolese schools, sent his son Henrique to be ordained bishop in Rome (1518), and demanded Lisbon obey his sovereign trade jurisdiction.",
    ],
    aliases: ["Afonso I of Kongo", "Mvemba a Nzinga"],
    facts: [
      { label: "Reign", value: "1506–1543 CE" },
      { label: "1526 Protest", value: "Sent Royal Letters condemning illegal slave raids" },
    ],
    dossierLinks: [
      {
        slug: "kongo-atlantic-1526",
        roleInStory: "Central monarch and letter-writer in Mbanza Kongo",
      },
    ],
    relatedSlugs: ["gelawdewos", "mansa-musa"],
  },
  {
    slug: "inca-empire",
    qid: "Q28573",
    wpTitle: "Inca Empire",
    kind: "polity",
    name: "Tawantinsuyu (Inca Empire)",
    nativeLabel: "Tawantinsuyu",
    subtitle: "Four-Quarter Andean State Connected by Roads & Quipus",
    dateLabel: "1438–1533 CE",
    focalYear: 1532,
    region: "americas",
    coords: [-71.967, -13.517],
    shortBlurb:
      "Largest pre-Columbian state in the Americas, sustaining ten million residents across coastal deserts and high puna via state storehouses.",
    fallbackParagraphs: [
      "Stretching from southern Colombia to central Chile, Tawantinsuyu coordinated labor taxes (mit'a), llama caravans, and knotted-string quipus without Old World draft animals.",
    ],
    fallbackCommonsFile: "File:80 - Machu Picchu - Juin 2009 - edit.2.jpg",
    aliases: ["Inca Empire", "Tawantinsuyu"],
    facts: [
      { label: "Capital", value: "Cusco (Qosqo)" },
      { label: "Highway Network", value: "~40,000 km Qhapaq Ñan" },
    ],
    dossierLinks: [
      {
        slug: "cusco-andes-1532",
        roleInStory: "Andean polity examined at its 1532 transformation",
      },
    ],
    relatedSlugs: ["francisco-pizarro", "inca-garcilaso", "aztec-empire"],
  },
  {
    slug: "francisco-pizarro",
    qid: "Q44741",
    wpTitle: "Francisco Pizarro",
    kind: "person",
    name: "Francisco Pizarro",
    subtitle: "Spanish Expeditionary Commander in Peru",
    dateLabel: "c. 1478–1541 CE",
    focalYear: 1532,
    region: "europe",
    coords: [-78.52, -7.16],
    shortBlurb:
      "Exploited the Inca civil war and smallpox destabilization to capture Atahualpa at Cajamarca in November 1532.",
    fallbackParagraphs: [
      "Spanish commander born in Trujillo who entered the Andes in 1532 immediately following the Huáscar–Atahualpa succession conflict.",
    ],
    fallbackCommonsFile: "File:Portrait of Francisco Pizarro.jpg",
    aliases: ["Pizarro"],
    facts: [
      { label: "Encounter", value: "Cajamarca (16 November 1532)" },
      { label: "Founded", value: "Ciudad de los Reyes / Lima (1535)" },
    ],
    dossierLinks: [
      {
        slug: "cusco-andes-1532",
        roleInStory: "Commander entering the post-epidemic Inca succession war",
      },
    ],
    relatedSlugs: ["inca-empire", "hernan-cortes", "inca-garcilaso"],
  },
  {
    slug: "inca-garcilaso",
    qid: "Q334711",
    wpTitle: "Inca Garcilaso de la Vega",
    kind: "person",
    name: "Inca Garcilaso de la Vega",
    subtitle: "Mestizo Historian of Cusco (Gómez Suárez de Figueroa)",
    dateLabel: "1539–1616 CE",
    focalYear: 1539,
    region: "americas",
    coords: [-71.97, -13.52],
    shortBlurb:
      "Son of an Inca noblewoman Chimpu Ocllo and a Spanish captain; authored Royal Commentaries of the Incas.",
    fallbackParagraphs: [
      "Raised bilingual in Quechua and Spanish in Cusco, he preserved Inca oral memory, agricultural engineering, and quipu customs for global readers.",
    ],
    aliases: ["Garcilaso de la Vega", "Royal Commentaries"],
    facts: [
      { label: "Birthplace", value: "Cusco (1539 CE)" },
      { label: "Masterwork", value: "Comentarios Reales de los Incas (1609)" },
    ],
    dossierLinks: [
      {
        slug: "cusco-andes-1532",
        roleInStory: "Cusco chronicler bridging Indigenous Andean and Spanish memory",
      },
    ],
    relatedSlugs: ["inca-empire", "francisco-pizarro"],
  },
  {
    slug: "mamluk-sultanate",
    qid: "Q282428",
    wpTitle: "Mamluk Sultanate",
    kind: "polity",
    name: "Mamluk Sultanate of Cairo",
    nativeLabel: "سلطنة المماليك",
    subtitle: "Mediterranean–Red Sea Gatekeeper (1250–1517 CE)",
    dateLabel: "1250–1517 CE",
    focalYear: 1450,
    region: "west-asia-north-africa",
    coords: [31.367, 30.083],
    shortBlurb:
      "Controlled the Suez spice customs between Indian Ocean dhows and Venetian galleys until Ottoman conquest in 1517.",
    fallbackParagraphs: [
      "Ruled Egypt, the Levant, and the Hejaz holy cities from Cairo Citadel, drawing immense revenues from Karimite spice guilds and gold coinage.",
    ],
    fallbackCommonsFile: "File:دولة مصر والشام في عصر المماليك.jpg",
    aliases: ["Mamluk Sultanate", "Mamluks"],
    facts: [
      { label: "Capital", value: "Cairo (Egypt)" },
      { label: "Currency", value: "Ashrafi Gold Dinar (after 1425)" },
    ],
    dossierLinks: [
      {
        slug: "cairo-mamluk-1450",
        roleInStory: "State framing mid-15th c. Cairo spice and bullion networks",
      },
      { slug: "timbuktu-1325", roleInStory: "Destination for Mansa Musa's 1324 Sahara caravan" },
    ],
    relatedSlugs: ["cairo-citadel", "mansa-musa"],
  },
  {
    slug: "cairo-citadel",
    qid: "Q1988240",
    wpTitle: "Cairo Citadel",
    kind: "place",
    name: "Saladin's Citadel of Cairo",
    nativeLabel: "قلعة صلاح الدين الأيوبي",
    subtitle: "Seat of the Mamluk Court & Shadow Caliphate",
    dateLabel: "1176 CE – Modern",
    focalYear: 1450,
    region: "west-asia-north-africa",
    coords: [31.261, 30.029],
    shortBlurb:
      "Fortified Muqattam hill complex housing royal chanceries, embassies from Ethiopia and Europe, and the Mint of Cairo.",
    fallbackParagraphs: [
      "Perched above Cairo since the 12th century, the Citadel served for nearly seven centuries as the administrative nerve center of Egypt.",
    ],
    fallbackCommonsFile: "File:Gold dinar of Jaqmaq.jpg",
    aliases: ["Cairo Citadel"],
    facts: [
      { label: "Site", value: "Muqattam Hills, Cairo" },
      { label: "Patron in 1450", value: "Sultan Sayf al-Din Jaqmaq" },
    ],
    dossierLinks: [
      {
        slug: "cairo-mamluk-1450",
        roleInStory: "Architectural and financial heart of Mamluk Cairo",
      },
    ],
    relatedSlugs: ["mamluk-sultanate", "mehmed-ii"],
  },
  {
    slug: "mehmed-ii",
    qid: "Q34503",
    wpTitle: "Mehmed II",
    kind: "person",
    name: "Sultan Mehmed II (Fatih)",
    nativeLabel: "محمد الفاتح",
    subtitle: "Ottoman Sultan & Patron of Multicultural Constantinople",
    dateLabel: "1432–1481 CE",
    focalYear: 1453,
    region: "west-asia-north-africa",
    coords: [28.98, 41.01],
    shortBlurb:
      "Took Constantinople in 1453 at age 21, repopulated it across faiths, and summoned Ali Qushji & Bellini to court.",
    fallbackParagraphs: [
      "Fluent in Turkish, Greek, Arabic, Persian, and Slavic, Mehmed II styled himself Kayser-i Rûm and rebuilt Istanbul as a cosmopolitan imperial capital.",
    ],
    fallbackCommonsFile:
      "File:Mehmed II. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg",
    aliases: ["Mehmed II", "Mehmed the Conqueror"],
    facts: [
      { label: "Conquest", value: "Constantinople (29 May 1453)" },
      { label: "Patronage", value: "Ali Qushji · Gentile Bellini · Fatih Kulliye" },
    ],
    dossierLinks: [
      { slug: "year-1453", roleInStory: "Central figure of the May 1453 Marmara siege" },
      { slug: "cairo-mamluk-1450", roleInStory: "Contemporary Anatolian-Levantine rival to Cairo" },
    ],
    relatedSlugs: ["fall-of-constantinople", "constantine-xi", "ali-qushji"],
  },
  {
    slug: "fall-of-constantinople",
    qid: "Q160077",
    wpTitle: "Fall of Constantinople",
    kind: "event",
    name: "Siege & Fall of Constantinople",
    subtitle: "53-Day Ottoman Artillery Siege (6 April – 29 May 1453)",
    dateLabel: "29 May 1453 CE",
    focalYear: 1453,
    region: "west-asia-north-africa",
    coords: [28.935, 41.03],
    shortBlurb:
      "Orban's super-bombards battered walls built by Emperor Theodosius II while ships hauled overland bypassed the Golden Horn chain.",
    fallbackParagraphs: [
      "The 1453 siege accelerated Mediterranean maritime exploration while transforming Ottoman Istanbul into the crossroads of Eurasia.",
    ],
    fallbackCommonsFile:
      "File:Le siège de Constantinople (1453) by Jean Le Tavernier after 1455.jpg",
    aliases: ["Golden Horn", "1453 siege"],
    facts: [
      { label: "Dates", value: "6 April – 29 May 1453" },
      { label: "Celestial Witness", value: "22 May 1453 Lunar Eclipse" },
    ],
    dossierLinks: [
      { slug: "year-1453", roleInStory: "Headline geopolitical turning point of May 1453" },
      {
        slug: "constantinople-1425",
        roleInStory: "Culmination of fifty years of Marmara pressures",
      },
    ],
    relatedSlugs: ["mehmed-ii", "constantine-xi", "kuwae-eruption"],
  },
  {
    slug: "kuwae-eruption",
    qid: "Q111947974",
    wpTitle: "1452/1453 mystery eruption",
    kind: "event",
    name: "The 1452/1453 Kuwae Volcanic Winter",
    subtitle: "Stratospheric Sulfate Veil Tracked in Ice Cores & Chronicles",
    dateLabel: "1452–1454 CE",
    focalYear: 1453,
    region: "southeast-asia-oceania",
    coords: [168.54, -16.83],
    shortBlurb:
      "One of the largest volcanic eruptions of the past 2,000 years dimmed Mediterranean skies and chilled 1453 harvests from China to England.",
    fallbackParagraphs: [
      "Greenland and Antarctic ice cores show a massive bipolar sulfate spike in 1453–1458, matched by European tree-ring frost rings and Ming records of eerie snowstorms along the Lower Yangtze.",
    ],
    fallbackCommonsFile: "File:Lunar eclipse chart close-1453May22.png",
    aliases: ["1452/1453 mystery eruption", "Kuwae"],
    facts: [
      { label: "Archive Clues", value: "Polar Ice Cores · Tree Rings · 1453 Eclipse Hazing" },
      { label: "Climate Effect", value: "Multi-year hemispheric summer cooling" },
    ],
    dossierLinks: [
      {
        slug: "year-1453",
        roleInStory: "Planetary climate backdrop spanning China, Oceania & Europe in 1453",
      },
    ],
    relatedSlugs: ["fall-of-constantinople", "johannes-gutenberg"],
  },
  {
    slug: "johannes-gutenberg",
    qid: "Q8958",
    wpTitle: "Johannes Gutenberg",
    kind: "person",
    name: "Johannes Gutenberg",
    subtitle: "Inventor of European Movable Metal Type Printing",
    dateLabel: "c. 1400–1468 CE",
    focalYear: 1453,
    region: "europe",
    coords: [8.27, 50.0],
    shortBlurb:
      "Paired oil-based ink, adjustable hand-mold alloy type, and screw presses in Mainz right around 1453.",
    fallbackParagraphs: [
      "Trained as a goldsmith, Gutenberg turned alloy metallurgy and screw pressing into reproducible books that scaled literacy across Renaissance Europe.",
    ],
    fallbackCommonsFile:
      "File:Gutenberg Bible, Lenox Copy, New York Public Library, 2009. Pic 01.jpg",
    aliases: ["Gutenberg", "Gutenberg Bible"],
    facts: [
      { label: "Workshop", value: "Mainz (Holy Roman Empire)" },
      { label: "Printing Breakthrough", value: "c. 1450–1455 CE" },
    ],
    dossierLinks: [
      { slug: "year-1453", roleInStory: "Setting the 42-line Bible while Constantinople fell" },
      { slug: "constantinople-1425", roleInStory: "Mid-century printing contemporary" },
    ],
    relatedSlugs: ["nicolaus-copernicus", "fall-of-constantinople"],
  },
  {
    slug: "battle-of-castillon",
    qid: "Q932613",
    wpTitle: "Battle of Castillon",
    kind: "event",
    name: "Battle of Castillon (17 July 1453)",
    subtitle: "Field Artillery Ends the Hundred Years' War",
    dateLabel: "17 July 1453 CE",
    focalYear: 1453,
    region: "europe",
    coords: [-0.019, 44.852],
    shortBlurb:
      "Jean Bureau's three hundred French field guns annihilated English forces in Gascony seven weeks after Constantinople.",
    fallbackParagraphs: [
      "The first major Western European field battle decided primarily by entrenched cannon rather than cavalry or longbows.",
    ],
    fallbackCommonsFile: "File:Battle of Castillon.jpg",
    aliases: ["Castillon"],
    facts: [
      { label: "Date", value: "17 July 1453" },
      { label: "Outcome", value: "Ended English rule in Aquitaine" },
    ],
    dossierLinks: [
      { slug: "year-1453", roleInStory: "Western European artillery hinge in summer 1453" },
    ],
    relatedSlugs: ["fall-of-constantinople", "first-battle-of-panipat"],
  },
  {
    slug: "indian-rebellion-1857",
    qid: "Q129864",
    wpTitle: "Indian Rebellion of 1857",
    kind: "event",
    name: "The Indian Uprising of 1857",
    subtitle: "Sepoy Mutinies, Civic Revolts & Fall of Company Rule",
    dateLabel: "May 1857 – July 1858",
    focalYear: 1857,
    region: "south-asia",
    coords: [77.7, 28.98],
    shortBlurb:
      "Sparked at Meerut and spreading across Delhi, Kanpur, Awadh, and Jhansi, ending the East India Company charter forever.",
    fallbackParagraphs: [
      "Spanning northern and central India, agrarian revolt fused with Bengal Army regiments under nominal restoration of Mughal Emperor Bahadur Shah II before British suppression via telegraph and Punjab levies.",
    ],
    fallbackCommonsFile: "File:Indian Rebellion of 1857.jpg",
    aliases: ["Indian Rebellion of 1857", "Indian Uprising"],
    facts: [
      { label: "Flashpoints", value: "Meerut · Delhi · Lucknow · Kanpur · Jhansi" },
      { label: "Structural Result", value: "Government of India Act 1858" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Subcontinental upheaval at the center of 1857" },
    ],
    relatedSlugs: ["bahadur-shah-zafar", "panic-of-1857", "second-opium-war"],
  },
  {
    slug: "bahadur-shah-zafar",
    qid: "Q127369",
    wpTitle: "Bahadur Shah Zafar",
    kind: "person",
    name: "Bahadur Shah II (Zafar)",
    subtitle: "Last Mughal Emperor & Urdu Poet",
    dateLabel: "1775–1862 CE",
    focalYear: 1857,
    region: "south-asia",
    coords: [77.24, 28.656],
    shortBlurb:
      "Reluctantly proclaimed constitutional symbol of the 1857 Delhi uprising before exile to Rangoon.",
    fallbackParagraphs: [
      "Devoted patron of Urdu ghazal masters Ghalib and Zauq inside Delhi's Red Fort, Bahadur Shah Zafar became the rallying focal point of the 1857 rebels at age 81.",
    ],
    fallbackCommonsFile: "File:Bahadur Shah II.jpg",
    aliases: ["Bahadur Shah", "Bahadur Shah Zafar"],
    facts: [
      { label: "Reign", value: "1837–1857 CE" },
      { label: "Exile", value: "Yangon, Burma (1858–1862)" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Symbolic sovereign inside besieged Delhi in summer 1857" },
      {
        slug: "indian-ocean-1607",
        roleInStory: "Final descendent of Babur and Jahangir's Mughal line",
      },
    ],
    relatedSlugs: ["indian-rebellion-1857", "babur"],
  },
  {
    slug: "panic-of-1857",
    qid: "Q1000158",
    wpTitle: "Panic of 1857",
    kind: "event",
    name: "The Panic of 1857",
    subtitle: "First Telegraph-Synchronized Global Financial Crisis",
    dateLabel: "August–December 1857",
    focalYear: 1857,
    region: "americas",
    coords: [-74.01, 40.71],
    shortBlurb:
      "Triggered when Ohio Life Insurance collapsed and worsened after the SS Central America sank carrying California gold.",
    fallbackParagraphs: [
      "As documented across American and Chinese-language chronicles, undersea and overland telegraphs transmitted market panic instantly across New York, London, Hamburg, and Shanghai.",
    ],
    fallbackCommonsFile: "File:1857 panic.jpeg",
    aliases: ["Panic of 1857"],
    facts: [
      { label: "Trigger", value: "Ohio Life Failure (August 1857)" },
      { label: "Catalyst", value: "Loss of SS Central America gold cargo (Sept 1857)" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Transatlantic credit contagion rippling across 1857" },
    ],
    relatedSlugs: ["dred-scott", "indian-rebellion-1857"],
  },
  {
    slug: "second-opium-war",
    qid: "Q418151",
    wpTitle: "Second Opium War",
    kind: "event",
    name: "Second Opium War (1856–1860)",
    subtitle: "Anglo-French Assault on Canton & Beijing",
    dateLabel: "1856–1860 CE",
    focalYear: 1857,
    region: "east-asia",
    coords: [113.26, 23.13],
    shortBlurb:
      "British and French steam gunboats diverted directly between Calcutta's 1857 theater and the December bombardment of Guangzhou.",
    fallbackParagraphs: [
      "Demonstrating the global logistics of mid-19th-century imperialism, identical European troop transports rotated between the Pearl River and the Ganges Valley in 1857.",
    ],
    fallbackCommonsFile: "File:Second Opium War-guangzhou.jpg",
    aliases: ["Second Opium War", "Canton"],
    facts: [
      { label: "Flashpoint in 1857", value: "Bombardment & Capture of Canton (Dec 1857)" },
      { label: "Troop Nexus", value: "Regiments diverted to Calcutta during Indian Uprising" },
    ],
    dossierLinks: [
      {
        slug: "year-1857",
        roleInStory: "East Asian war colliding with Calcutta logistics in 1857",
      },
    ],
    relatedSlugs: ["ye-mingchen", "indian-rebellion-1857"],
  },
  {
    slug: "ye-mingchen",
    qid: "Q708910",
    wpTitle: "Ye Mingchen",
    kind: "person",
    name: "Viceroy Ye Mingchen",
    nativeLabel: "葉名琛",
    subtitle: "Qing Viceroy of Liangguang & Imperial Commissioner",
    dateLabel: "1807–1859 CE",
    focalYear: 1857,
    region: "east-asia",
    coords: [113.26, 23.13],
    shortBlurb:
      "Defended Guangdong simultaneously against Taiping rebels and Anglo-French warships before exile and hunger strike in Calcutta.",
    fallbackParagraphs: [
      "Captured in Guangzhou at the close of 1857, Ye Mingchen was exiled by British authorities to Calcutta, linking Canton and Bengal inside one tragic personal itinerary.",
    ],
    fallbackCommonsFile: "File:Ye Mingchen.jpg",
    aliases: ["Ye Mingchen"],
    facts: [
      { label: "Office", value: "Viceroy of Liangguang" },
      { label: "Exile Site", value: "Calcutta, India (1858–1859)" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Qing Viceroy captured in 1857 and exiled to Calcutta" },
    ],
    relatedSlugs: ["second-opium-war", "bahadur-shah-zafar"],
  },
  {
    slug: "dred-scott",
    qid: "Q480427",
    wpTitle: "Dred Scott",
    kind: "person",
    name: "Dred Scott & Harriet Robinson Scott",
    subtitle: "Enslaved Litigants Challenging US Constitutional Slavery (1857)",
    dateLabel: "c. 1799–1858 CE",
    focalYear: 1857,
    region: "americas",
    coords: [-90.19, 38.63],
    shortBlurb:
      "Their eleven-year legal battle culminated in the March 1857 Supreme Court decision that accelerated the American Civil War.",
    fallbackParagraphs: [
      "Dred and Harriet Scott sued in St. Louis courts for freedom after living in free Illinois and Wisconsin territories, sparking furious debates that split national parties in 1857.",
    ],
    fallbackCommonsFile: "File:Dred Scott photograph (circa 1857).jpg",
    aliases: ["Dred Scott"],
    facts: [
      { label: "Ruling", value: "6 March 1857" },
      { label: "Site", value: "St. Louis, Missouri" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Americas constitutional crisis exploding in March 1857" },
    ],
    relatedSlugs: ["panic-of-1857", "charles-baudelaire"],
  },
  {
    slug: "charles-baudelaire",
    qid: "Q501",
    wpTitle: "Charles Baudelaire",
    kind: "person",
    name: "Charles Baudelaire",
    subtitle: "French Poet & Translator of Poe",
    dateLabel: "1821–1867 CE",
    focalYear: 1857,
    region: "europe",
    coords: [2.35, 48.85],
    shortBlurb:
      "Put on trial for obscenity alongside Flaubert in 1857 after publishing Les Fleurs du mal.",
    fallbackParagraphs: [
      "Parisian poet who invented modern urban lyric poetry while championing Edgar Allan Poe and modern visual criticism.",
    ],
    fallbackCommonsFile: "File:Baudelaire crop.jpg",
    aliases: ["Baudelaire", "Les Fleurs du mal"],
    facts: [
      { label: "1857 Book", value: "Les Fleurs du mal (June 1857)" },
      { label: "Contemporary Trial", value: "Gustave Flaubert (Madame Bovary)" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Literary modernism & censorship trials of Paris 1857" },
    ],
    relatedSlugs: ["gustave-flaubert", "dred-scott"],
  },
  {
    slug: "gustave-flaubert",
    qid: "Q43444",
    wpTitle: "Gustave Flaubert",
    kind: "person",
    name: "Gustave Flaubert",
    subtitle: "French Realist Novelist & Letter Writer",
    dateLabel: "1821–1880 CE",
    focalYear: 1857,
    region: "europe",
    coords: [1.1, 49.44],
    shortBlurb:
      "Published Madame Bovary in 1857 (and preserved in Paper Lanterns correspondence with George Sand).",
    fallbackParagraphs: [
      "Author of Madame Bovary whose acquittal in February 1857 cemented modern psychological realism in European fiction.",
    ],
    fallbackCommonsFile: "File:Gustave Flaubert.jpg",
    aliases: ["Flaubert", "Madame Bovary"],
    facts: [
      { label: "1857 Novel", value: "Madame Bovary" },
      { label: "Trial", value: "Acquitted February 1857" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Co-defendant of European realism during 1857" },
    ],
    relatedSlugs: ["charles-baudelaire"],
  },
  {
    slug: "vijayanagara-empire",
    qid: "Q167639",
    wpTitle: "Vijayanagara Empire",
    kind: "polity",
    name: "Vijayanagara Empire",
    nativeLabel: "విజయనగర సామ్రాజ్యము",
    subtitle: "Deccan Imperial Federation (1336–1646)",
    dateLabel: "1336–1646 CE",
    focalYear: 1520,
    region: "south-asia",
    coords: [76.46, 15.335],
    shortBlurb:
      "Granite riverine capital on the Tungabhadra linking Ormuz horse traders, Telugu/Kannada poets, and coastal pepper ports.",
    fallbackParagraphs: [
      "Founded in 1336 across southern India, the Vijayanagara polity grew under Krishnadevaraya into one of Eurasia's largest fortified urban capitals at Hampi.",
    ],
    fallbackCommonsFile: "File:Vijayanagara Vitthala Temple Stone Chariot.jpg",
    aliases: ["Vijayanagara"],
    facts: [
      { label: "Capital", value: "Vijayanagara (Hampi)" },
      { label: "Peak Reign", value: "Krishnadevaraya (1509–1529)" },
    ],
    dossierLinks: [
      { slug: "vijayanagara-1520", roleInStory: "Heartland polity of the 1520 dossier" },
      {
        slug: "samarkand-herat-1445",
        roleInStory: "Destination of Abd al-Razzaq Samarqandi's 1443 mission",
      },
    ],
    relatedSlugs: ["krishnadevaraya", "rama-raya", "abd-al-razzaq-samarqandi"],
  },
  {
    slug: "aztec-empire",
    qid: "Q2608489",
    wpTitle: "Aztec Empire",
    kind: "polity",
    name: "Mexica Triple Alliance (Aztec Empire)",
    nativeLabel: "Ēxcān Tlahtōlōyān",
    subtitle: "Valley of Mexico Confederated Lake Polity",
    dateLabel: "1428–1521 CE",
    focalYear: 1519,
    region: "americas",
    coords: [-99.13, 19.43],
    shortBlurb:
      "Hydraulic island empire centered at Tenochtitlan linking chinampa gardens, Gulf cacao corridors, and obsidian workshops.",
    fallbackParagraphs: [
      "The Mexica Triple Alliance united Tenochtitlan, Texcoco, and Tlacopan into Mesoamerica's dominant imperial network on Lake Texcoco.",
    ],
    aliases: ["Aztec Empire", "Mexica Triple Alliance", "Tenochtitlan"],
    facts: [
      { label: "Capitals", value: "Tenochtitlan · Texcoco · Tlacopan" },
      { label: "Scale (1519)", value: "~200,000+ island metro inhabitants" },
    ],
    dossierLinks: [
      {
        slug: "tenochtitlan-1519",
        roleInStory: "Primary imperial network of the 1519 Mexico dossier",
      },
    ],
    relatedSlugs: ["hernan-cortes", "inca-empire"],
  },
  {
    slug: "byzantine-empire",
    qid: "Q12544",
    wpTitle: "Byzantine Empire",
    kind: "polity",
    name: "Eastern Roman (Byzantine) Empire",
    nativeLabel: "Βασιλεία Ῥωμαίων",
    subtitle: "Continuity of Roman Statehood on the Bosphorus",
    dateLabel: "330–1453 CE",
    focalYear: 1425,
    region: "europe",
    coords: [28.98, 41.01],
    shortBlurb:
      "Thousand-year imperial state linking Greek scholarship, Mediterranean trade, and Italian Renaissance libraries through 1453.",
    fallbackParagraphs: [
      "Preserving Roman law and Greek literary canons in Constantinople, late Palaiologan scholars carried philosophical manuscripts directly across the Adriatic before and after 1453.",
    ],
    aliases: ["Byzantine Empire", "Byzantium"],
    facts: [
      { label: "Capital", value: "Constantinople" },
      { label: "Final Dynasty", value: "Palaiologoi (1261–1453)" },
    ],
    dossierLinks: [
      { slug: "constantinople-1425", roleInStory: "Embattled Bosphorus core under Manuel II" },
      { slug: "year-1453", roleInStory: "Final imperial defense of May 1453" },
    ],
    relatedSlugs: ["manuel-ii", "constantine-xi", "mehmed-ii"],
  },
  {
    slug: "mali-empire",
    qid: "Q184536",
    wpTitle: "Mali Empire",
    kind: "polity",
    name: "Mali Empire",
    nativeLabel: "Manden Kurufaba",
    subtitle: "West African Sahelian Gold & Manuscript State",
    dateLabel: "c. 1226–1670 CE",
    focalYear: 1325,
    region: "africa",
    coords: [-3.01, 16.77],
    shortBlurb:
      "Supplied much of Afro-Eurasia's gold bullion while anchoring Sankore legal scholarship along the Niger Bend.",
    fallbackParagraphs: [
      "Founded by Sundiata Keita and brought to trans-continental fame under Mansa Musa, the Mali Empire linked Niger riverine cities with Mediterranean and Egyptian coinage.",
    ],
    fallbackCommonsFile: "File:Catalan Atlas BNF Sheet 6 Western Sahara.jpg",
    aliases: ["Mali Empire"],
    facts: [
      { label: "Cities", value: "Niani · Timbuktu · Gao · Djenné" },
      { label: "Peak Era", value: "Mansa Musa (r. c. 1312–1337)" },
    ],
    dossierLinks: [
      {
        slug: "timbuktu-1325",
        roleInStory: "Sahelian imperial commonwealth anchored on Niger trade",
      },
      {
        slug: "cairo-mamluk-1450",
        roleInStory: "Upstream West African source of Mamluk gold dinars",
      },
    ],
    relatedSlugs: ["mansa-musa", "ibn-battuta", "mamluk-sultanate"],
  },
  {
    slug: "mughal-empire",
    qid: "Q33296",
    wpTitle: "Mughal Empire",
    kind: "polity",
    name: "Mughal Empire",
    nativeLabel: "گورکانیان",
    subtitle: "Early Modern South Asian Gunpowder & Textile Empire",
    dateLabel: "1526–1857 CE",
    focalYear: 1607,
    region: "south-asia",
    coords: [77.21, 28.65],
    shortBlurb:
      "Founded at Panipat in 1526 and ending formally with Bahadur Shah Zafar's exile after Delhi 1857.",
    fallbackParagraphs: [
      "Forged by Babur across northern India in 1526 and spanning more than three centuries until the 1857 uprising, Mughal agrarian administration and textile exports stood near the center of early modern commerce.",
    ],
    fallbackCommonsFile: "File:MughalEmpire1700.svg",
    aliases: ["Mughal Empire", "Mughal"],
    facts: [
      { label: "Span", value: "Panipat (1526) to Delhi (1857)" },
      { label: "Chronicles", value: "Bāburnāma · Akbarnāma" },
    ],
    dossierLinks: [
      { slug: "panipat-mohacs-1526", roleInStory: "Imperial founding in April 1526" },
      { slug: "indian-ocean-1607", roleInStory: "Surat and Deccan sovereignty around 1607" },
      { slug: "year-1857", roleInStory: "Formal dissolution of the Timurid-Mughal crown in 1857" },
    ],
    relatedSlugs: ["babur", "bahadur-shah-zafar", "first-battle-of-panipat"],
  },
  {
    slug: "afonso-de-albuquerque",
    qid: "Q204397",
    wpTitle: "Afonso de Albuquerque",
    kind: "person",
    name: "Afonso de Albuquerque",
    subtitle: "Governor of Portuguese India & Maritime Strategist",
    dateLabel: "c. 1453–1515 CE",
    focalYear: 1511,
    region: "europe",
    coords: [73.82, 15.49],
    shortBlurb:
      "Architect of Goa, Malacca, and Hormuz chokepoint fortresses linking Iberian ambition into Vijayanagara horse trade.",
    fallbackParagraphs: [
      "Serving as Viceroy-Governor in Asia (1509–1515), Albuquerque sought an alliance with Krishnadevaraya's Vijayanagara while attempting a Red Sea–Ethiopia coalition.",
    ],
    fallbackCommonsFile: "File:Afonso de Albuquerque 2.jpg",
    aliases: ["Albuquerque"],
    facts: [
      { label: "Major Ports Seized", value: "Goa (1510) · Malacca (1511) · Hormuz (1515)" },
      { label: "Diplomacy", value: "Envoys to Vijayanagara & Ethiopia" },
    ],
    dossierLinks: [
      {
        slug: "vijayanagara-1520",
        roleInStory: "Immediate Portuguese precursor shaping Goa horse trade",
      },
      {
        slug: "kongo-atlantic-1526",
        roleInStory: "Contemporary architect of Iberian oceanic cartaz checkpoints",
      },
    ],
    relatedSlugs: ["krishnadevaraya", "gelawdewos"],
  },
  {
    slug: "martin-luther",
    qid: "Q9554",
    wpTitle: "Martin Luther",
    kind: "person",
    name: "Martin Luther",
    subtitle: "Reformation Theologian & Bible Translator",
    dateLabel: "1483–1546 CE",
    focalYear: 1543,
    region: "europe",
    coords: [12.64, 51.87],
    shortBlurb:
      "Wittenberg contemporary of 1543 whose German Bible translations accelerated European print networks and confessional debates.",
    fallbackParagraphs: [
      "Active in Wittenberg until 1546, Luther's pamphlets and vernacular Scripture demonstrated the rapid continent-wide velocity of Gutenberg movable type.",
    ],
    fallbackCommonsFile: "File:Lucas Cranach d.Ä. - Martin Luther, 1528 (Veste Coburg).jpg",
    facts: [
      { label: "Center", value: "Wittenberg, Saxony" },
      { label: "1543 Print World", value: "Direct contemporary of Copernicus & Vesalius" },
    ],
    dossierLinks: [
      {
        slug: "year-1543",
        roleInStory: "Active Reformation figure in the 1543 European contemporary ring",
      },
      { slug: "year-1453", roleInStory: "Beneficiary of Gutenberg's 1453 Mainz print watershed" },
    ],
    relatedSlugs: ["johannes-gutenberg", "nicolaus-copernicus"],
  },
  {
    slug: "titian",
    qid: "Q47551",
    wpTitle: "Titian",
    kind: "person",
    name: "Titian (Tiziano Vecellio)",
    subtitle: "Venetian Renaissance Painter",
    dateLabel: "c. 1488/1490–1576 CE",
    focalYear: 1543,
    region: "europe",
    coords: [12.33, 45.44],
    shortBlurb:
      "Leading Venetian painter in 1543 whose workshop received pigments arriving overland from Badakhshan, Cairo, and Anatolia.",
    fallbackParagraphs: [
      "Working in maritime Venice during the exact decade Vesalius illustrated his anatomy in Padua and Nuremberg printed Copernicus, Titian painted Charles V, Paul III, and Ottoman-connected patricians.",
    ],
    fallbackCommonsFile: "File:Vecellio di Gregorio Tiziano - autoritratto.jpg",
    aliases: ["Tiziano Vecellio"],
    facts: [
      { label: "Workshop", value: "Venice (active 1543)" },
      { label: "Trade Link", value: "Ultramarine & Levant pigment imports" },
    ],
    dossierLinks: [
      { slug: "year-1543", roleInStory: "Venetian artistic contemporary in the 1543 global ring" },
    ],
    relatedSlugs: ["andreas-vesalius", "suleiman-magnificent"],
  },
  {
    slug: "tipu-sultan",
    qid: "Q10088",
    wpTitle: "Tipu Sultan",
    kind: "person",
    name: "Tipu Sultan",
    nativeLabel: "টিপু সুলতান",
    subtitle: "Sultan of Mysore · Strategist & Rocket Pioneer",
    dateLabel: "1751–1799 CE (reigned 1782–1799)",
    focalYear: 1792,
    region: "south-asia",
    coords: [76.68, 12.42],
    shortBlurb:
      "Modernized Mysore's iron-cased war rockets, gilded Seringapatam arms, and diplomatic correspondence with Istanbul and Versailles.",
    fallbackParagraphs: [
      "Ruler of Mysore from 1782 to 1799 whose state workshops built precision flintlocks and iron rockets while his Persian chancery ran overseas factories in Muscat.",
    ],
    fallbackCommonsFile: "File:TipuSultan1790.jpg",
    aliases: ["Tipu Sultan"],
    facts: [
      { label: "Capital", value: "Seringapatam (Srirangapatna)" },
      { label: "Calendar", value: "Mauludi Solar-Lunar Era" },
    ],
    dossierLinks: [
      { slug: "mysore-malabar-1792", roleInStory: "Central sovereign of the 1792 Mysore dossier" },
    ],
    relatedSlugs: ["aurangzeb", "shivaji"],
  },
  {
    slug: "aurangzeb",
    qid: "Q485547",
    wpTitle: "Aurangzeb",
    kind: "person",
    name: "Aurangzeb (Alamgir)",
    subtitle: "Sixth Mughal Emperor",
    dateLabel: "1618–1707 CE (reigned 1658–1707)",
    focalYear: 1665,
    region: "south-asia",
    coords: [75.34, 19.88],
    shortBlurb:
      "Directed five decades of Mughal imperial and Deccan campaigns while dictating the Persian letters collected in Ruka'at-i-Alamgiri.",
    fallbackParagraphs: [
      "Expanded the Mughal Empire across the Deccan while authoring terse Persian dispatches to sons and commanders from Aurangabad and field camps.",
    ],
    fallbackCommonsFile: "File:Aurangzeb (r. 1658-1707).jpg (Cropped).jpg",
    aliases: ["Aurangzeb", "Aurangzeb (Alamgir)"],
    facts: [
      { label: "Reign", value: "1658–1707 CE" },
      { label: "Correspondence", value: "Ruka'at-i-Alamgiri" },
    ],
    dossierLinks: [
      {
        slug: "deccan-surat-1665",
        roleInStory: "Imperial correspondent across the Deccan frontier",
      },
      { slug: "cambridge-1692", roleInStory: "Global contemporary of Isaac Newton in 1692" },
    ],
    relatedSlugs: ["shivaji", "mughal-empire", "babur"],
  },
  {
    slug: "shivaji",
    qid: "Q239505",
    wpTitle: "Shivaji",
    kind: "person",
    name: "Chhatrapati Shivaji Bhonsle",
    subtitle: "Founder of the Maratha State",
    dateLabel: "1630–1680 CE (crowned 1674)",
    focalYear: 1665,
    region: "south-asia",
    coords: [73.68, 18.25],
    shortBlurb:
      "Forged a hill-fort and coastal naval polity in western India, striking Surat in 1664 before negotiating Purandar in 1665.",
    fallbackParagraphs: [
      "Built the Maratha Swarajya across Sahyadri mountain strongholds and Konkan sea forts, challenging Mughal overland and maritime dominance.",
    ],
    fallbackCommonsFile: "File:Shivaji British Museum.jpg",
    aliases: ["Shivaji", "Chhatrapati Shivaji"],
    facts: [
      { label: "Coronation", value: "Raigad (1674 CE)" },
      { label: "1664 Campaign", value: "Expedition to Surat" },
    ],
    dossierLinks: [
      {
        slug: "deccan-surat-1665",
        roleInStory: "Architect of Maratha resistance and Surat expeditions",
      },
    ],
    relatedSlugs: ["aurangzeb", "tipu-sultan"],
  },
  {
    slug: "nur-jahan",
    qid: "Q541530",
    wpTitle: "Nur Jahan",
    kind: "person",
    name: "Nur Jahan (Mihr un-Nissa)",
    subtitle: "Mughal Empress & Oceanic Patron",
    dateLabel: "1577–1645 CE",
    focalYear: 1615,
    region: "south-asia",
    coords: [78.02, 27.18],
    shortBlurb:
      "Co-governed alongside Emperor Jahangir, struck coins in her own name, and traded indigo and textiles out of Surat.",
    fallbackParagraphs: [
      "Mughal Empress who exercised sovereign authority through imperial firmans while owning sea-going vessels linking Gujarat to Mocha and Red Sea markets.",
    ],
    fallbackCommonsFile:
      "File:Idealized Portrait of the Mughal Empress Nur Jahan (1577-1645)? LACMA M.81.271.7.jpg",
    aliases: ["Nur Jahan", "Nur Jahan (Mihr un-Nissa)"],
    facts: [
      { label: "Port Commerce", value: "Surat–Mocha Indigo & Pilgrim Ships" },
      { label: "Reign Influence", value: "1611–1627 CE" },
    ],
    dossierLinks: [
      { slug: "indian-ocean-1607", roleInStory: "Mughal empress anchoring Surat's oceanic trade" },
    ],
    relatedSlugs: ["mughal-empire", "aurangzeb"],
  },
  {
    slug: "william-adams",
    qid: "Q313866",
    wpTitle: "William Adams (samurai)",
    kind: "person",
    name: "William Adams (Miura Anjin)",
    nativeLabel: "ウィリアム・アダムス",
    subtitle: "English Pilot & Tokugawa Hatamoto Retainer",
    dateLabel: "1564–1620 CE",
    focalYear: 1615,
    region: "east-asia",
    coords: [129.55, 33.37],
    shortBlurb:
      "First Englishman in Japan; advised Tokugawa Ieyasu in Edo and piloted Red-Seal ventures from Hirado to Ayutthaya and Okinawa.",
    fallbackParagraphs: [
      "Arriving aboard the Dutch ship Liefde in 1600, Adams built ocean vessels for Tokugawa Ieyasu and brokered early Anglo-Japanese and Siamese shipping at Hirado.",
    ],
    fallbackCommonsFile: "File:William-Adams-before-Shogun-Tokugawa-Ieyasu.png",
    aliases: ["William Adams", "Miura Anjin"],
    facts: [
      { label: "Title", value: "Hatamoto (Miura Anjin)" },
      { label: "Ports", value: "Hirado · Uraga · Ayutthaya" },
    ],
    dossierLinks: [
      { slug: "hirado-ayutthaya-1615", roleInStory: "Pilot and broker linking Hirado and Siam" },
    ],
    relatedSlugs: ["ryukyu-kingdom"],
  },
  {
    slug: "rabindranath-tagore",
    qid: "Q7241",
    wpTitle: "Rabindranath Tagore",
    kind: "person",
    name: "Rabindranath Tagore",
    nativeLabel: "রবীন্দ্রনাথ ঠাকুর",
    subtitle: "Bengali Poet, Polymath & Nobel Laureate (1913)",
    dateLabel: "1861–1941 CE",
    focalYear: 1913,
    region: "south-asia",
    coords: [87.68, 23.68],
    shortBlurb:
      "Wrote from London to C. F. Andrews in August 1913 longing for Santiniketan months before winning the Nobel Prize.",
    fallbackParagraphs: [
      "Poet, composer, painter, and educator who founded Visva-Bharati at Santiniketan and championed cosmopolitan human fellowship against imperial nationalism.",
    ],
    fallbackCommonsFile: "File:Rabindranath Tagore in 1909.jpg",
    aliases: ["Tagore", "Rabindranath Tagore"],
    facts: [
      { label: "Institution", value: "Santiniketan (Visva-Bharati)" },
      { label: "Nobel Prize", value: "Literature, 1913 (Gitanjali)" },
    ],
    dossierLinks: [
      {
        slug: "bengal-cosmopolis-1913",
        roleInStory: "Central voice of the 1913 Bengal cosmopolis",
      },
    ],
    relatedSlugs: ["swami-vivekananda", "toru-dutt", "dadabhai-naoroji"],
  },
  {
    slug: "swami-vivekananda",
    qid: "Q47478",
    wpTitle: "Swami Vivekananda",
    kind: "person",
    name: "Swami Vivekananda",
    nativeLabel: "স্বামী বিবেকানন্দ",
    subtitle: "Philosopher & Global Correspondent",
    dateLabel: "1863–1902 CE",
    focalYear: 1893,
    region: "south-asia",
    coords: [88.36, 22.57],
    shortBlurb:
      "Traveled from Calcutta through Yokohama to the 1893 Chicago Parliament of Religions, leaving over three hundred letters.",
    fallbackParagraphs: [
      "Reformed modern Vedanta civic thought while writing voluminous letters across India, Japan, Europe, and North America urging education and self-respect.",
    ],
    fallbackCommonsFile: "File:Swami Vivekananda-1893-09-signed.jpg",
    aliases: ["Vivekananda", "Swami Vivekananda"],
    facts: [
      { label: "1893 Milestone", value: "World's Parliament of Religions, Chicago" },
      { label: "Archive", value: "Letters of Swami Vivekananda (Paper Lanterns)" },
    ],
    dossierLinks: [
      {
        slug: "bengal-cosmopolis-1913",
        roleInStory: "Global precursor linking Calcutta and Chicago",
      },
    ],
    relatedSlugs: ["rabindranath-tagore", "dadabhai-naoroji"],
  },
  {
    slug: "dadabhai-naoroji",
    qid: "Q10240",
    wpTitle: "Dadabhai Naoroji",
    kind: "person",
    name: "Dadabhai Naoroji",
    nativeLabel: "দাদাভাই নওরোজি",
    subtitle: "Economist, Drain Theorist & British MP",
    dateLabel: "1825–1917 CE",
    focalYear: 1901,
    region: "south-asia",
    coords: [72.83, 18.96],
    shortBlurb:
      "Formulated the Drain Theory in Poverty and Un-British Rule in India (1901) using official colonial trade ledgers.",
    fallbackParagraphs: [
      "Mathematician, cotton merchant, and first Asian Member of the UK Parliament whose statistical critique transformed Indian economic nationalism.",
    ],
    fallbackCommonsFile: "File:Dadabhai Naoroji, 1892.jpg",
    aliases: ["Naoroji", "Dadabhai Naoroji"],
    facts: [
      { label: "Masterwork", value: "Poverty and Un-British Rule in India (1901)" },
      { label: "Parliament", value: "MP for Central Finsbury (1892–1895)" },
    ],
    dossierLinks: [
      { slug: "bengal-cosmopolis-1913", roleInStory: "Economic analyst behind Swadeshi critique" },
    ],
    relatedSlugs: ["rabindranath-tagore", "swami-vivekananda"],
  },
  {
    slug: "toru-dutt",
    qid: "Q7827414",
    wpTitle: "Toru Dutt",
    kind: "person",
    name: "Toru Dutt",
    nativeLabel: "তরু দত্ত",
    subtitle: "Bengali Poet & Multilingual Correspondent",
    dateLabel: "1856–1877 CE",
    focalYear: 1876,
    region: "south-asia",
    coords: [88.36, 22.57],
    shortBlurb:
      "Composed poetry and vivid letters across Bengali, Sanskrit, French, and English between Calcutta, France, and Cambridge.",
    fallbackParagraphs: [
      "Before her early death at twenty-one, Toru Dutt authored French and English verse alongside sharp literary correspondence preserved in Paper Lanterns.",
    ],
    fallbackCommonsFile: "File:Toru Dutt portrait.jpg",
    aliases: ["Toru Dutt"],
    facts: [
      { label: "Languages", value: "Bengali · English · French · Sanskrit" },
      { label: "Archive", value: "Life and Letters of Toru Dutt (1921)" },
    ],
    dossierLinks: [
      {
        slug: "bengal-cosmopolis-1913",
        roleInStory: "Foundational multilingual Bengali correspondent",
      },
    ],
    relatedSlugs: ["rabindranath-tagore", "swami-vivekananda"],
  },
  {
    slug: "michael-faraday",
    qid: "Q8750",
    wpTitle: "Michael Faraday",
    kind: "person",
    name: "Michael Faraday",
    subtitle: "Experimental Physicist & Chemist",
    dateLabel: "1791–1867 CE",
    focalYear: 1857,
    region: "europe",
    coords: [-0.14, 51.51],
    shortBlurb:
      "Bookbinder's apprentice turned Royal Institution pioneer whose 1857 Basel correspondence links London science and Europe.",
    fallbackParagraphs: [
      "Discovered electromagnetic induction and electrochemistry while maintaining decades of warm scientific correspondence with Basel chemist Christian Schoenbein.",
    ],
    fallbackCommonsFile: "File:M Faraday Th Phillips oil 1842.jpg",
    aliases: ["Faraday", "Michael Faraday"],
    facts: [
      { label: "Laboratory", value: "Royal Institution, London" },
      { label: "1857 Letter", value: "23 January 1857 to Schoenbein" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "London scientific voice inside the 1857 global year" },
    ],
    relatedSlugs: ["alexander-von-humboldt", "john-stuart-mill"],
  },
  {
    slug: "alexander-von-humboldt",
    qid: "Q6694",
    wpTitle: "Alexander von Humboldt",
    kind: "person",
    name: "Alexander von Humboldt",
    subtitle: "Naturalist, Geographer & Kosmos Author",
    dateLabel: "1769–1859 CE",
    focalYear: 1857,
    region: "europe",
    coords: [13.4, 52.52],
    shortBlurb:
      "Mapped planetary isotherms from the Andes to Siberia and wrote sharp Berlin letters to Varnhagen von Ense in February 1857.",
    fallbackParagraphs: [
      "Pioneered Earth-systems science and comparative geography while remaining an outspoken abolitionist and networker of global scientists until age 89.",
    ],
    fallbackCommonsFile: "File:Stieler, Joseph Karl - Alexander von Humboldt - 1843.jpg",
    aliases: ["Humboldt", "Alexander von Humboldt"],
    facts: [
      { label: "Masterwork", value: "Kosmos (1845–1862)" },
      { label: "1857 Letter", value: "7 February 1857, Berlin" },
    ],
    dossierLinks: [
      { slug: "year-1857", roleInStory: "Berlin scientific correspondent in February 1857" },
    ],
    relatedSlugs: ["michael-faraday", "john-stuart-mill"],
  },
  {
    slug: "john-stuart-mill",
    qid: "Q50020",
    wpTitle: "John Stuart Mill",
    kind: "person",
    name: "John Stuart Mill",
    subtitle: "Philosopher & East India House Examiner",
    dateLabel: "1806–1873 CE",
    focalYear: 1857,
    region: "europe",
    coords: [-0.08, 51.51],
    shortBlurb:
      "Drafted East India Company dispatches in London during June 1857 while writing in French to historian Pasquale Villari.",
    fallbackParagraphs: [
      "Philosopher of On Liberty who worked thirty-five years inside East India House's Examiner's Office until the Company's dissolution after 1857.",
    ],
    fallbackCommonsFile: "File:John Stuart Mill by London Stereoscopic Company, c1870.jpg",
    aliases: ["J. S. Mill", "John Stuart Mill"],
    facts: [
      { label: "Office", value: "East India House, Leadenhall Street" },
      { label: "1857 Letter", value: "30 June 1857 to Pasquale Villari" },
    ],
    dossierLinks: [{ slug: "year-1857", roleInStory: "East India House voice during summer 1857" }],
    relatedSlugs: ["indian-rebellion-1857", "michael-faraday"],
  },
  {
    slug: "pliny-the-younger",
    qid: "Q168707",
    wpTitle: "Pliny the Younger",
    kind: "person",
    name: "Pliny the Younger",
    subtitle: "Roman Magistrate & Eyewitness of Vesuvius (79 CE)",
    dateLabel: "61–c. 113 CE",
    focalYear: 79,
    region: "europe",
    coords: [14.08, 40.79],
    shortBlurb:
      "Nephew of Pliny the Elder whose letters to Tacitus preserved an eyewitness account of Mount Vesuvius's 79 CE eruption.",
    fallbackParagraphs: [
      "While his uncle Pliny the Elder recorded Roman gold sailing to Muziris, Pliny the Younger survived Vesuvius at Misenum and chronicled the disaster in famous letters.",
    ],
    fallbackCommonsFile: "File:Plinio il Giovane.jpg",
    aliases: ["Pliny the Younger"],
    facts: [
      { label: "Witness Event", value: "Eruption of Vesuvius (79 CE)" },
      { label: "Recipient", value: "Historian Cornelius Tacitus" },
    ],
    dossierLinks: [
      {
        slug: "muziris-red-sea-60",
        roleInStory: "Eyewitness voice linking 1st-century Rome and Misenum",
      },
    ],
    relatedSlugs: ["periplus-erythraean-sea"],
  },
  {
    slug: "periplus-erythraean-sea",
    qid: "Q664162",
    wpTitle: "Periplus of the Erythraean Sea",
    kind: "work",
    name: "Periplus of the Erythraean Sea",
    subtitle: "1st-Century Alexandrian Monsoon Navigation & Trade Manual",
    dateLabel: "c. 40–70 CE",
    focalYear: 60,
    region: "west-asia-north-africa",
    coords: [29.92, 31.2],
    shortBlurb:
      "Anonymous Greek merchant guide cataloging Red Sea harbors, East African ivory, and Kerala pepper exports at Muziris.",
    fallbackParagraphs: [
      "Digitized in Project Akshara via Wilfrid Schoff's 1912 translation, the Periplus maps ports from Myos Hormos and Berenike across the Indian Ocean to the Ganges delta.",
    ],
    fallbackCommonsFile: "File:Periplus Erythraen Sea.png",
    aliases: ["Periplus of the Erythraean Sea", "Periplus"],
    facts: [
      { label: "Language", value: "Koine Greek (Alexandria)" },
      { label: "Key Port", value: "Muziris (§§54–56)" },
    ],
    dossierLinks: [
      {
        slug: "muziris-red-sea-60",
        roleInStory: "Primary navigation manual for the Muziris dossier",
      },
    ],
    relatedSlugs: ["pliny-the-younger"],
  },
];

export const S2_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "indian-ocean-1607": {
    "muziris-red-sea-60":
      "Follow this exact spice corridor 1,550 years earlier when Roman gold bought Malabar pepper",
    "ryukyu-ming-1453":
      "Chinese raw silk and Java spices in Towerson's 1607 port already moved along Ming–Ryukyu shipping lanes",
    "samarkand-herat-1445":
      "Timurid ancestors of Jahangir & Nur Jahan built Samarkand and sent 1440s envoys into Indian ports",
    "cambridge-1692":
      "Aurangzeb's late-17th c. Mughal court overlapped Newton's letters inside Paper Lanterns",
    "hirado-ayutthaya-1615":
      "Follow EIC factors sailing out of Bantam north to Hirado, Sakai, and Ayutthaya just eight years later",
    "deccan-surat-1665":
      "Follow Surat's oceanic textile and silver network half a century later under Aurangzeb and Shivaji",
  },
  "vijayanagara-1520": {
    "samarkand-herat-1445":
      "Read Abd al-Razzaq Samarqandi's 1443 Timurid embassy report from inside Hampi's bazaars",
    "tenochtitlan-1519":
      "Simultaneous 1520 urban wonders: twin granite and lake-island metropolises at peak scale",
    "panipat-mohacs-1526":
      "Babur fought Panipat six years after Raichur while praising Krishnadevaraya in the Baburnama",
    "mysore-malabar-1792":
      "270 years south along the Kaveri–Malabar axis, Tipu Sultan's Mysore reshaped South Indian arms and pepper trade",
  },
  "year-1543": {
    "year-1453":
      "Ninety years earlier: Gutenberg print and refugee Greek manuscripts prepared 1543 Copernicus",
    "kongo-atlantic-1526":
      "African Christian monarchy confronting early-modern Iberian gunpowder along Atlantic coasts",
    "ryukyu-ming-1453":
      "Compare Wang Zhi's 1543 smuggling network to Tanegashima with earlier licensed Ryukyu sea trade",
  },
  "constantinople-1425": {
    "year-1453":
      "Witness the dramatic May 1453 culmination of fifty years of Marmara sieges & diplomacy",
    "samarkand-herat-1445":
      "Timur lifted Bayezid's siege in 1402 and Samarkand's Ali Qushji later taught in Mehmed II's Istanbul",
    "cairo-mamluk-1450":
      "Across the Eastern Mediterranean, Mamluk Cairo balanced Ottoman diplomacy and Italian merchants",
  },
  "timbuktu-1325": {
    "cairo-mamluk-1450":
      "Follow West African gold across the Sahara straight to Cairo's 15th-century Ashrafi gold mint",
    "kongo-atlantic-1526":
      "Compare trans-Saharan literacy networks in Timbuktu with Kongolese diplomacy on the 1526 Atlantic",
    "muziris-red-sea-60": "Compare trans-Saharan caravans with ancient Red Sea monsoon shipping",
  },
  "cambridge-1692": {
    "year-1543":
      "Walk back 149 years from Newton's gravity letters to Copernicus's heliocentric revolution",
    "samarkand-herat-1445":
      "From Samarkand's trigonometric star tables (1437) to 1543 Nuremberg and 1692 Cambridge physics",
    "year-1857":
      "Skip forward 165 years from Newton's correspondence to telegraph-era science and sound recording",
    "deccan-surat-1665":
      "While Newton probed gravity in Cambridge, Aurangzeb dictated Ruka'at-i-Alamgiri letters from the Deccan",
  },
  "muziris-red-sea-60": {
    "indian-ocean-1607":
      "Fast-forward 1,550 years to Bantam and Surat riding the exact same July monsoon winds",
    "cairo-mamluk-1450":
      "Red Sea spice galleys continued carrying Malabar pepper toward Cairo right until 1498",
    "vijayanagara-1520":
      "Fourteen centuries later, South Indian kingdoms still wired inland empires into Indian Ocean commerce",
    "mysore-malabar-1792":
      "Track Malabar black pepper seventeen centuries later when Mysore contested Tellicherry spice routes",
  },
  "tenochtitlan-1519": {
    "cusco-andes-1532":
      "Compare Mesoamerica's floating lake empire with Tawantinsuyu's high-altitude stone highways thirteen years later",
    "vijayanagara-1520":
      "Compare Lake Texcoco chinampas with Hampi's Tungabhadra aqueducts at the exact same historical hour",
    "panipat-mohacs-1526":
      "Seven years after Cortés marched inland, wagon-forts and artillery reordered India and Hungary",
  },
  "ryukyu-ming-1453": {
    "year-1453":
      "Compare the 1453 Yellow River flood and Beijing's canal defense with Constantinople and Mainz",
    "indian-ocean-1607":
      "East Asia's 15th-c. Ryukyu spice-and-ceramic web laid routes used by 1607 Bantam junks",
    "samarkand-herat-1445":
      "Overland Silk Road embassies leaving Samarkand met maritime tribute missions arriving in Ming Beijing",
    "hirado-ayutthaya-1615":
      "Follow licensed East Asian sea brokers from 15th-c. Naha to Tokugawa Hirado and Ayutthaya",
  },
  "samarkand-herat-1445": {
    "vijayanagara-1520":
      "Abd al-Razzaq traveled straight from Herat via Hormuz into Hampi's walled royal quarter",
    "panipat-mohacs-1526":
      "Babur descended directly from Samarkand's Timurids to establish Mughal Delhi in 1526",
    "constantinople-1425": "Ali Qushji carried Samarkand observatory geometry into Constantinople",
  },
  "kongo-atlantic-1526": {
    "panipat-mohacs-1526":
      "While artillery decided Panipat and Mohács in 1526, Afonso I penned his Atlantic sovereign protests",
    "year-1543":
      "See both African diplomatic strategies of the era: Kongo letters in the west and Ethiopia in the east",
    "timbuktu-1325":
      "Contrast West African Islamic literacy with Central African Catholic royal chanceries",
  },
  "panipat-mohacs-1526": {
    "vijayanagara-1520":
      "Babur wrote admiringly of Krishnadevaraya's power in southern India even as Lodi fell at Panipat",
    "cusco-andes-1532":
      "Compare Old World wagon gunpowder transformations with 1532 Andean mountain resistance",
    "indian-ocean-1607":
      "Trace how the Mughal polity born at Panipat evolved into 17th-century coastal power",
    "deccan-surat-1665":
      "Trace Babur's dynasty 140 years on as Aurangzeb fought Maratha forts and defended Surat",
  },
  "cusco-andes-1532": {
    "tenochtitlan-1519":
      "Both imperial capitals suffered Eurasian epidemic shocks ahead of military collision",
    "kongo-atlantic-1526":
      "Six years before Cajamarca, African and American societies navigated sudden Atlantic entanglement",
    "vijayanagara-1520":
      "Compare massive stone masonry at Hampi with Cusco's seismic ashlar stonework",
  },
  "cairo-mamluk-1450": {
    "timbuktu-1325":
      "Egyptian Ashrafi gold coinage depended directly on trans-Saharan West African gold",
    "muziris-red-sea-60":
      "Egyptian Red Sea corridors from Berenike to Alexandria thrived continuously from Rome to the Mamluks",
    "year-1453":
      "Cairo stood as Byzantium's southern Mediterranean neighbor when Ottoman cannon ringed the Golden Horn",
  },
  "year-1453": {
    "constantinople-1425": "Walk back across the fifty-year countdown leading up to May 29, 1453",
    "ryukyu-ming-1453":
      "Across Eurasia in 1453: Yellow River floods in China, Ryukyu junks at sea, and Kuwae's cold winter",
    "year-1543":
      "Ninety years on from Gutenberg's Mainz shop to Copernicus & Vesalius reshaping print science",
  },
  "year-1857": {
    "indian-ocean-1607":
      "Compare EIC factors begging for coastal charters in 1607 with the fall of East India Company rule in 1857",
    "panipat-mohacs-1526":
      "The Mughal dynasty launched at Panipat in 1526 reached its tragic end at Delhi in September 1857",
    "cambridge-1692":
      "From 1692 postal dispatches to 1857 submarine cables synchronizing financial panic worldwide",
    "bengal-cosmopolis-1913":
      "Move two generations forward from 1857 to Tagore, Gandhi, Naoroji, and Faridpur's delta economy",
  },
  "hirado-ayutthaya-1615": {
    "indian-ocean-1607":
      "Step eight years past Towerson's Bantam dispatch as ships beat north toward Siam, Sakai, and Hirado",
    "ryukyu-ming-1453":
      "Trace East Asian licensed sea diplomacy from 15th-c. Naha to Tokugawa Red-Seal junks",
    "deccan-surat-1665":
      "Compare Tokugawa maritime control in Kyushu with Mughal port regulation at Surat",
  },
  "deccan-surat-1665": {
    "indian-ocean-1607":
      "Revisit Surat fifty-eight years after 1607 as Shivaji's raids and Aurangzeb's camps remade western India",
    "mysore-malabar-1792":
      "Follow 17th-century Deccan statecraft south to Tipu Sultan's Seringapatam chanceries a century later",
    "cambridge-1692":
      "Aurangzeb's late-17th-century Deccan letters overlap Isaac Newton's 1692 Cambridge correspondence",
    "panipat-mohacs-1526":
      "See the Timurid-Mughal polity forged at Panipat now tested along Sahyadri hill forts and Bijapur",
  },
  "mysore-malabar-1792": {
    "deccan-surat-1665":
      "Step forward a century from Shivaji's western forts to Tipu Sultan's rockets and Mauludi chanceries",
    "vijayanagara-1520":
      "Follow Karnataka's political geography along the Tungabhadra–Kaveri corridor after Vijayanagara",
    "bengal-cosmopolis-1913":
      "Trace South Asia from Mysore's 1792–1799 defense against Company rule to Bengal's anticolonial republic of letters",
    "muziris-red-sea-60":
      "Malabar pepper remained the strategic magnet linking inland South India to Red Sea ports from 60 CE to 1792",
  },
  "bengal-cosmopolis-1913": {
    "year-1857":
      "Two generations after the 1857 uprising ended Company rule, Bengal's poets and economists forged Swadeshi alternatives",
    "mysore-malabar-1792":
      "Compare Tipu Sultan's anti-Company state factories with 20th-century khadi spinning and economic critique",
    "indian-ocean-1607":
      "Contrast 1607 Indian calicoes powering Asian trade with 1916 Faridpur peasant budgets and Drain Theory",
    "deccan-surat-1665":
      "Compare 17th-century Surat textile corridors with Bengal's jute delta and anticolonial correspondence",
  },
};

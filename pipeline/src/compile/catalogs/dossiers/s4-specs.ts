import type { StoryBeacon } from "@palimpsest/schema";
import type { EntitySeedSpec, MultilingualSourceRef } from "./harvest-specs.ts";

export const S4_DOSSIER_MULTILINGUAL_KEYS: Record<string, readonly MultilingualSourceRef[]> = {
  "uruk-indus-2100bce": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:乌尔" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:أور" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Ur" },
  ],
  "alexandria-maurya-250bce": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:阿育王" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:أشوكا" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Aśoka" },
  ],
  "changan-sogdiana-750": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:长安" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:تشانغآن" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Chang'an" },
  ],
  "baghdad-house-of-wisdom-830": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:智慧之家" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:بيت الحكمة" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Casa de la Sabiduría" },
  ],
  "cordoba-al-andalus-965": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:科尔多瓦哈里发国" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:خلافة قرطبة" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Califato de Córdoba" },
  ],
  "srivijaya-chola-1025": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:三佛齐" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:سريفيجايا" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Srivijaya" },
  ],
  "cahokia-mississippi-1150": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:卡霍基亞土墩遺址" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:كاهوكيا" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Cahokia" },
  ],
  "angkor-khmer-1190": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:大吳哥" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:أنغكور ثوم" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Angkor Thom" },
  ],
  "karakorum-pax-mongolica-1254": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:哈拉和林" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:قراقورم" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Karakórum (ciudad)" },
  ],
  "kilwa-zimbabwe-1331": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:基尔瓦基斯瓦尼" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:جزيرة كلوة" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Kilwa Kisiwani" },
  ],
  "benin-west-africa-1515": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:貝寧王國" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:إمبراطورية بنين" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Reino de Benín" },
  ],
  "isfahan-silk-1615": [
    { lang: "zh", label: "中文 (Chinese)", wpKey: "zh:伊斯法罕" },
    { lang: "ar", label: "العربية (Arabic)", wpKey: "ar:أصفهان" },
    { lang: "es", label: "Español (Spanish)", wpKey: "es:Isfahán" },
  ],
};

export const S4_BEACONS: readonly StoryBeacon[] = [
  {
    id: "b-ur-2100bce",
    title: "Ur III & the Dilmun–Meluhha Sea Lane",
    placeLabel: "Ur, Southern Mesopotamia",
    hook: "Sumerian cuneiform ledgers track copper from Magan, Dilmun merchants, and carnelian from the Indus.",
    year: -2100,
    yearSpan: [-2150, -2000],
    lenses: ["routes", "craft"],
    region: "west-asia-north-africa",
    coords: [46.103, 30.963],
    dossierSlug: "uruk-indus-2100bce",
    citations: ["wpUrIndus", "cliopatria"],
  },
  {
    id: "b-mohenjo-daro-2100bce",
    title: "Mohenjo-daro: Brick Grids & Indus Weights",
    placeLabel: "Mohenjo-daro, Sindh",
    hook: "Standardized chert weights, covered street drains, and maritime seals linked Indus workshops to Bahrain and Ur.",
    year: -2100,
    yearSpan: [-2150, -2000],
    lenses: ["craft", "routes"],
    region: "south-asia",
    coords: [68.139, 27.329],
    dossierSlug: "uruk-indus-2100bce",
    citations: ["wpUrIndus", "cliopatria"],
  },
  {
    id: "b-alexandria-250bce",
    title: "Alexandria Library & Eratosthenes' Meridian",
    placeLabel: "Alexandria, Egypt",
    hook: "Ptolemaic scholars cataloged Mediterranean scrolls, calculated Earth's girth, and exchanged envoys with India.",
    year: -250,
    yearSpan: [-275, -220],
    lenses: ["craft", "beliefs"],
    region: "west-asia-north-africa",
    coords: [29.918, 31.2],
    dossierSlug: "alexandria-maurya-250bce",
    citations: ["wpAlexandriaMaurya", "nomismaCc0"],
  },
  {
    id: "b-pataliputra-250bce",
    title: "Pataliputra & Ashoka's Greek-Speaking Rock Edicts",
    placeLabel: "Pataliputra (Patna) & Kandahar",
    hook: "Mauryan stone edicts in Prakrit, Greek, and Aramaic record peaceful embassies to Antiochus and Ptolemy II.",
    year: -250,
    yearSpan: [-275, -220],
    lenses: ["beliefs", "voices", "peoples"],
    region: "south-asia",
    coords: [85.141, 25.61],
    dossierSlug: "alexandria-maurya-250bce",
    citations: ["wpAlexandriaMaurya", "wsAshoka"],
  },
  {
    id: "b-changan-750",
    title: "Tang Chang'an, Dunhuang & Talas Papermakers",
    placeLabel: "Chang'an (Xi'an), Shaanxi",
    hook: "A million-person Silk Road metropolis where Sogdian traders, Buddhist cave libraries, and paper craft met Central Asia.",
    year: 750,
    yearSpan: [712, 763],
    lenses: ["routes", "beliefs", "craft"],
    region: "east-asia",
    coords: [108.94, 34.26],
    dossierSlug: "changan-sogdiana-750",
    citations: ["wpChangan", "cliopatria"],
  },
  {
    id: "b-baghdad-830",
    title: "Baghdad's House of Wisdom & Hindu Numerals",
    placeLabel: "Baghdad, Abbasid Caliphate",
    hook: "Where al-Khwarizmi taught zero and algebra alongside Hunayn ibn Ishaq's multilingual translation teams.",
    year: 830,
    yearSpan: [786, 860],
    lenses: ["beliefs", "craft", "routes"],
    region: "west-asia-north-africa",
    coords: [44.366, 33.315],
    dossierSlug: "baghdad-house-of-wisdom-830",
    citations: ["wpBaghdad", "nomismaCc0"],
  },
  {
    id: "b-cordoba-965",
    title: "Córdoba: Lubna's Library & Andalusi Paper",
    placeLabel: "Córdoba, Al-Andalus",
    hook: "Caliph al-Hakam II's library, Lubna of Córdoba, Hasdai ibn Shaprut, and Mediterranean botany in one Iberian hub.",
    year: 965,
    yearSpan: [929, 985],
    lenses: ["beliefs", "craft", "voices"],
    region: "europe",
    coords: [-4.779, 37.888],
    dossierSlug: "cordoba-al-andalus-965",
    citations: ["wpCordoba", "cliopatria"],
  },
  {
    id: "b-srivijaya-chola-1025",
    title: "Palembang & Nagapattinam: Chola–Srivijaya Seas",
    placeLabel: "Palembang, Sumatra & Tamil Nadu",
    hook: "Before Rajendra I's 1025 naval raid, Srivijayan kings endowed Buddhist viharas right inside Chola ports.",
    year: 1025,
    yearSpan: [985, 1055],
    lenses: ["routes", "shocks", "beliefs"],
    region: "southeast-asia-oceania",
    coords: [104.745, -2.976],
    dossierSlug: "srivijaya-chola-1025",
    citations: ["wpSrivijayaChola", "cmaCc0"],
  },
  {
    id: "b-cahokia-1150",
    title: "Cahokia, Monks Mound & Continental Exchange",
    placeLabel: "Cahokia, Illinois",
    hook: "North America's largest earthen pyramid plaza drew Lake Superior copper, Gulf whelk shells, and solar calendars.",
    year: 1150,
    yearSpan: [1050, 1220],
    lenses: ["peoples", "routes", "craft"],
    region: "americas",
    coords: [-90.062, 38.655],
    dossierSlug: "cahokia-mississippi-1150",
    citations: ["wpCahokia", "cliopatria"],
  },
  {
    id: "b-angkor-1190",
    title: "Angkor Thom: Barays, Hospitals & Zhou Daguan",
    placeLabel: "Angkor Thom, Cambodia",
    hook: "Jayavarman VII engineered stone reservoirs and 102 hospitals recorded in Sanskrit inscriptions and Chinese memoirs.",
    year: 1190,
    yearSpan: [1150, 1225],
    lenses: ["craft", "peoples", "voices"],
    region: "southeast-asia-oceania",
    coords: [103.867, 13.412],
    dossierSlug: "angkor-khmer-1190",
    citations: ["wpAngkor", "wsZhouDaguan"],
  },
  {
    id: "b-karakorum-1254",
    title: "Karakorum: Möngke's Silver Tree & 1254 Colloquy",
    placeLabel: "Karakorum, Orkhon Valley",
    hook: "Friar William of Rubruck debated Buddhist, Muslim, and Nestorian scholars beside a Parisian goldsmith's fountain.",
    year: 1254,
    yearSpan: [1220, 1265],
    lenses: ["voices", "beliefs", "routes"],
    region: "central-asia-steppe",
    coords: [102.842, 47.197],
    dossierSlug: "karakorum-pax-mongolica-1254",
    citations: ["wpKarakorum", "wsRubruck"],
  },
  {
    id: "b-kilwa-1331",
    title: "Kilwa Kisiwani & Great Zimbabwe Gold Trade",
    placeLabel: "Kilwa Island, Tanzania",
    hook: "Coral-stone palaces on the Swahili coast linked Zimbabwe goldfields with Cambay beads and Yuan celadon.",
    year: 1331,
    yearSpan: [1300, 1360],
    lenses: ["routes", "craft", "peoples"],
    region: "africa",
    coords: [39.512, -8.961],
    dossierSlug: "kilwa-zimbabwe-1331",
    citations: ["wpKilwaZimbabwe", "wdSpine"],
  },
  {
    id: "b-benin-1515",
    title: "Benin City: Queen Idia & Lost-Wax Brass Guilds",
    placeLabel: "Benin City, Nigeria",
    hook: "Monumental earthwork ramparts and royal brass casters turned Atlantic and Saharan manillas into court history.",
    year: 1515,
    yearSpan: [1485, 1550],
    lenses: ["craft", "peoples", "routes"],
    region: "africa",
    coords: [5.626, 6.335],
    dossierSlug: "benin-west-africa-1515",
    citations: ["wpBenin", "wdSpine"],
  },
  {
    id: "b-isfahan-1615",
    title: "Safavid Isfahan & New Julfa Silk Brokers",
    placeLabel: "Isfahan, Iran",
    hook: "Shah Abbas I's imperial plaza partnered with Armenian commenda merchants spanning Venice, Agra, and Manila.",
    year: 1615,
    yearSpan: [1598, 1635],
    lenses: ["routes", "peoples", "craft"],
    region: "central-asia-steppe",
    coords: [51.677, 32.657],
    dossierSlug: "isfahan-silk-1615",
    citations: ["wpIsfahan", "metCc0"],
  },
];

export const S4_ENTITY_SEEDS: readonly EntitySeedSpec[] = [
  {
    slug: "ur-nammu",
    qid: "Q297417",
    wpTitle: "Ur-Nammu",
    kind: "person",
    name: "Ur-Nammu",
    subtitle: "Founder of the Third Dynasty of Ur & Lawgiver",
    dateLabel: "r. c. 2112–2095 BCE",
    focalYear: -2100,
    region: "west-asia-north-africa",
    coords: [46.103, 30.963],
    shortBlurb:
      "Built the Great Ziggurat of Ur, dug southern Mesopotamian canals, and promulgated the earliest surviving law code.",
    fallbackParagraphs: [
      "Founder of the Third Dynasty of Ur who restored Sumerian maritime commerce through the Persian Gulf toward Dilmun and Meluhha while issuing the Code of Ur-Nammu.",
    ],
    fallbackCommonsFile: "File:Ur-Nammu (name).jpg",
    aliases: ["Ur-Namma"],
    facts: [
      { label: "Dynasty", value: "Third Dynasty of Ur (Ur III)" },
      { label: "Monument", value: "Great Ziggurat of Ur" },
    ],
    dossierLinks: [
      {
        slug: "uruk-indus-2100bce",
        roleInStory: "Builder of Ur's ziggurat and gulf trade revival",
      },
    ],
    relatedSlugs: ["mohenjo-daro", "dilmun"],
  },
  {
    slug: "mohenjo-daro",
    qid: "Q5725",
    wpTitle: "Mohenjo-daro",
    kind: "place",
    name: "Mohenjo-daro",
    subtitle: "Planned Brick Metropolis of the Indus Civilization",
    dateLabel: "c. 2500–1900 BCE",
    focalYear: -2100,
    region: "south-asia",
    coords: [68.139, 27.329],
    shortBlurb:
      "Indus Valley urban center famed for the Great Bath, covered brick sewers, and bronze lost-wax sculpture.",
    fallbackParagraphs: [
      "Standing beside the Indus River in Sindh, Mohenjo-daro coordinated standardized stone weights, steatite stamp seals, and carnelian bead workshops supplying Mesopotamian markets.",
    ],
    fallbackCommonsFile: "File:Mohenjodaro Sindh.jpeg",
    aliases: ["Mohenjodaro"],
    facts: [
      { label: "Location", value: "Larkana District, Sindh" },
      { label: "Trade Link", value: "Meluhha maritime shipments to Ur" },
    ],
    dossierLinks: [
      {
        slug: "uruk-indus-2100bce",
        roleInStory: "Indus Valley twin pole of the 2100 BCE Gulf trade",
      },
    ],
    relatedSlugs: ["ur-nammu", "dilmun"],
  },
  {
    slug: "dilmun",
    qid: "Q748846",
    wpTitle: "Dilmun",
    kind: "polity",
    name: "Dilmun (Bahrain Crossroads)",
    subtitle: "Bronze Age Gulf Entrepôt Between Ur and Meluhha",
    dateLabel: "c. 3000–1600 BCE",
    focalYear: -2100,
    region: "west-asia-north-africa",
    coords: [50.55, 26.22],
    shortBlurb:
      "Island commercial hub linking Sumerian wool and silver with Magan copper and Indus carnelian.",
    fallbackParagraphs: [
      "Described in cuneiform tablets as an island of sweet springs and maritime brokers, Dilmun mediated transshipment between Mesopotamian river ports and Indus cities.",
    ],
    fallbackCommonsFile: "File:Moyen Orient 3mil aC.svg",
    facts: [
      { label: "Modern Site", value: "Bahrain & Eastern Arabia" },
      { label: "Signature Artifact", value: "Circular Dilmun stamp seals" },
    ],
    dossierLinks: [
      {
        slug: "uruk-indus-2100bce",
        roleInStory: "Mid-gulf transshipment bridge between Ur and Indus",
      },
    ],
    relatedSlugs: ["ur-nammu", "mohenjo-daro"],
  },
  {
    slug: "ashoka",
    qid: "Q8589",
    wpTitle: "Ashoka",
    kind: "person",
    name: "Ashoka Maurya",
    subtitle: "Mauryan Emperor & Author of the Multilingual Rock Edicts",
    dateLabel: "c. 304–232 BCE (r. 268–232 BCE)",
    focalYear: -250,
    region: "south-asia",
    coords: [85.141, 25.61],
    shortBlurb:
      "Sent Buddhist and medical missions across South Asia and toward five named Hellenistic monarchs.",
    fallbackParagraphs: [
      "After the Kalinga war, Emperor Ashoka inscribed ethical and diplomatic proclamations in Prakrit, Greek, and Aramaic naming Antiochus II and Ptolemy II Philadelphus.",
    ],
    fallbackCommonsFile:
      "File:Ashoka's visit to the Ramagrama stupa Sanchi Stupa 1 Southern gateway.jpg",
    aliases: ["Asoka", "Ashoka the Great"],
    facts: [
      { label: "Capital", value: "Pataliputra (modern Patna)" },
      { label: "Key Source", value: "Major Rock Edicts II & XIII" },
    ],
    dossierLinks: [
      {
        slug: "alexandria-maurya-250bce",
        roleInStory: "Mauryan sovereign dispatching Hellenistic envoys",
      },
    ],
    relatedSlugs: ["library-of-alexandria", "eratosthenes"],
  },
  {
    slug: "library-of-alexandria",
    qid: "Q435",
    wpTitle: "Library of Alexandria",
    kind: "place",
    name: "Library of Alexandria",
    subtitle: "Ptolemaic Royal Research Complex & Mouseion",
    dateLabel: "c. 295 BCE–3rd c. CE",
    focalYear: -250,
    region: "west-asia-north-africa",
    coords: [29.909, 31.209],
    shortBlurb:
      "Mediterranean center of philology, astronomy, and Red Sea geographic cataloging under Ptolemy II.",
    fallbackParagraphs: [
      "Founded under the early Ptolemies alongside the Mouseion, the Library gathered Greek, Egyptian, and Near Eastern scrolls while sponsoring Red Sea exploration.",
    ],
    fallbackCommonsFile: "File:Ancientlibraryalex.jpg",
    facts: [
      { label: "Patron", value: "Ptolemy I & Ptolemy II Philadelphus" },
      { label: "Chief Librarian", value: "Eratosthenes of Cyrene" },
    ],
    dossierLinks: [
      {
        slug: "alexandria-maurya-250bce",
        roleInStory: "Hellenistic archive linked to Red Sea ports",
      },
      { slug: "muziris-red-sea-60", roleInStory: "Anchor port for later Red Sea Periplus voyages" },
    ],
    relatedSlugs: ["eratosthenes", "ashoka", "periplus-erythraean-sea"],
  },
  {
    slug: "eratosthenes",
    qid: "Q43182",
    wpTitle: "Eratosthenes",
    kind: "person",
    name: "Eratosthenes of Cyrene",
    subtitle: "Chief Librarian of Alexandria & Founder of Mathematical Geography",
    dateLabel: "c. 276–194 BCE",
    focalYear: -240,
    region: "west-asia-north-africa",
    coords: [29.918, 31.2],
    shortBlurb:
      "Calculated Earth's circumference from Syene–Alexandria solstice shadows and mapped the inhabited world.",
    fallbackParagraphs: [
      "Astronomer, poet, and director of the Library of Alexandria who coined 'geography', devised the prime-number sieve, and measured the globe with remarkable precision.",
    ],
    fallbackCommonsFile: "File:Eratosthenes.jpg",
    facts: [
      { label: "Baseline", value: "Alexandria to Syene (Aswan)" },
      { label: "Treatise", value: "Geographika" },
    ],
    dossierLinks: [
      {
        slug: "alexandria-maurya-250bce",
        roleInStory: "Alexandrian geographer mapping Eurasia to India",
      },
    ],
    relatedSlugs: ["library-of-alexandria", "ashoka"],
  },
  {
    slug: "changan",
    qid: "Q6501000",
    wpTitle: "Chang'an",
    kind: "place",
    name: "Tang Chang'an",
    subtitle: "Cosmopolitan Capital of the Tang Dynasty",
    dateLabel: "618–907 CE (zenith c. 750 CE)",
    focalYear: 750,
    region: "east-asia",
    coords: [108.858, 34.308],
    shortBlurb:
      "Grid-planned imperial city hosting Sogdian markets, Nestorian steles, Buddhist pagodas, and Japanese students.",
    fallbackParagraphs: [
      "At the eastern terminus of the overland Silk Road, Chang'an housed over one million residents across walled wards including the West Market frequented by Central Asian merchants.",
    ],
    fallbackCommonsFile: "File:ChinaTrip2005-110.jpg",
    aliases: ["Chang'an", "Xi'an"],
    facts: [
      { label: "Dynasty", value: "Tang Dynasty (Emperor Xuanzong)" },
      { label: "Hub", value: "West Market & Giant Wild Goose Pagoda" },
    ],
    dossierLinks: [
      { slug: "changan-sogdiana-750", roleInStory: "Eastern anchor of 8th-century Silk Road life" },
    ],
    relatedSlugs: ["dunhuang", "battle-of-talas"],
  },
  {
    slug: "battle-of-talas",
    qid: "Q492415",
    wpTitle: "Battle of Talas",
    kind: "event",
    name: "Battle of Talas (751 CE)",
    subtitle: "Tang–Abbasid Frontier Clash in the Talas Valley",
    dateLabel: "July 751 CE",
    focalYear: 751,
    region: "central-asia-steppe",
    coords: [72.233, 42.525],
    shortBlurb:
      "Border encounter between Abbasid and Tang armies remembered in Arabic chronicles for Samarkand papermaking.",
    fallbackParagraphs: [
      "Fought along the Talas River in modern Kyrgyzstan/Kazakhstan, the battle halted Tang westward expansion and preceded Samarkand's rise as the Islamic world's premier paper center.",
    ],
    fallbackCommonsFile: "File:Tang Dynasty circa 700 CE.png",
    facts: [
      { label: "Date", value: "751 CE" },
      { label: "Chronicler", value: "Du Huan (captured Tang witness)" },
    ],
    dossierLinks: [
      {
        slug: "changan-sogdiana-750",
        roleInStory: "751 hinge linking Tang China and Abbasid Central Asia",
      },
    ],
    relatedSlugs: ["changan", "house-of-wisdom"],
  },
  {
    slug: "dunhuang",
    qid: "Q319114",
    wpTitle: "Dunhuang",
    kind: "place",
    name: "Dunhuang & the Mogao Caves",
    subtitle: "Oasis Gateway & Multilingual Manuscript Vault",
    dateLabel: "4th–11th centuries CE",
    focalYear: 750,
    region: "east-asia",
    coords: [94.664, 40.141],
    shortBlurb:
      "Hexi Corridor oasis where Chinese, Tibetan, Sogdian, Sanskrit, and Hebrew manuscripts were preserved in Cave 17.",
    fallbackParagraphs: [
      "Guarding the western rim of Tang China where northern and southern Tarim routes converged, Dunhuang's cliffside monasteries preserved dated woodblock prints and travel records.",
    ],
    fallbackCommonsFile:
      "File:The view from my room at the Yang Guan Hotel, Dunhuang, Gansu, China, June 6, 2010 - panoramio.jpg",
    facts: [
      { label: "Corridor", value: "Hexi Corridor / Taklamakan rim" },
      { label: "Legacy", value: "Cave 17 Library Cave manuscripts" },
    ],
    dossierLinks: [
      {
        slug: "changan-sogdiana-750",
        roleInStory: "Silk Road oasis connecting Chang'an and Sogdiana",
      },
    ],
    relatedSlugs: ["changan", "battle-of-talas"],
  },
  {
    slug: "al-khwarizmi",
    qid: "Q9038",
    wpTitle: "Al-Khwarizmi",
    kind: "person",
    name: "Muhammad ibn Musa al-Khwarizmi",
    subtitle: "Baghdad Mathematician, Astronomer & Geographer",
    dateLabel: "c. 780–850 CE",
    focalYear: 825,
    region: "west-asia-north-africa",
    coords: [44.366, 33.315],
    shortBlurb:
      "Authored foundational Arabic treatises on algebra (al-jabr) and Hindu-Arabic decimal numerals (algorithm).",
    fallbackParagraphs: [
      "Working in Caliph al-Ma'mun's Baghdad, al-Khwarizmi synthesized Sanskrit astronomical tables (Zij al-Sindhind), Babylonian algebra, and Ptolemaic geography.",
    ],
    fallbackCommonsFile: "File:Maqamat hariri.jpg",
    aliases: ["Al-Khwarizmi"],
    facts: [
      { label: "Origin", value: "Khwarazm (Central Asia)" },
      { label: "Works", value: "Al-Jabr & Calculation with Hindu Numerals" },
    ],
    dossierLinks: [
      {
        slug: "baghdad-house-of-wisdom-830",
        roleInStory: "Scholar bridging Indian numerals and Baghdad science",
      },
      {
        slug: "cordoba-al-andalus-965",
        roleInStory: "Tables studied and adapted across Andalusi observatories",
      },
    ],
    relatedSlugs: ["house-of-wisdom", "hunayn-ibn-ishaq"],
  },
  {
    slug: "house-of-wisdom",
    qid: "Q33018",
    wpTitle: "House of Wisdom",
    kind: "place",
    name: "House of Wisdom (Bayt al-Hikma)",
    subtitle: "Abbasid Imperial Library & Translation Hub",
    dateLabel: "c. 786–860 CE",
    focalYear: 830,
    region: "west-asia-north-africa",
    coords: [44.384, 33.342],
    shortBlurb:
      "Baghdad scholarly institution supported by Harun al-Rashid and al-Ma'mun uniting multilingual translators.",
    fallbackParagraphs: [
      "Backed by paper mills spreading from Khorasan and Baghdad, Abbasid patronage assembled Persian, Syriac, Christian, Jewish, and Muslim translators working from Greek, Sanskrit, and Pahlavi.",
    ],
    fallbackCommonsFile: "File:Maqamat hariri.jpg",
    aliases: ["Bayt al-Hikma"],
    facts: [
      { label: "Caliphs", value: "Harun al-Rashid & al-Ma'mun" },
      { label: "Medium", value: "Abbasid rag paper codices" },
    ],
    dossierLinks: [
      {
        slug: "baghdad-house-of-wisdom-830",
        roleInStory: "Central translation house of 9th-century Baghdad",
      },
    ],
    relatedSlugs: ["al-khwarizmi", "hunayn-ibn-ishaq", "battle-of-talas"],
  },
  {
    slug: "hunayn-ibn-ishaq",
    qid: "Q503130",
    wpTitle: "Hunayn ibn Ishaq",
    kind: "person",
    name: "Hunayn ibn Ishaq",
    subtitle: "Assyrian Christian Physician & Chief Medical Translator",
    dateLabel: "808–873 CE",
    focalYear: 840,
    region: "west-asia-north-africa",
    coords: [44.366, 33.315],
    shortBlurb:
      "Led Baghdad's Syriac-and-Arabic translation workshops rendering Galen, Hippocrates, and Aristotle into living medical texts.",
    fallbackParagraphs: [
      "Born in al-Hira and trained in Baghdad and Gondeshapur traditions, Hunayn collated multiple Greek manuscripts to build exact Syriac and Arabic medical terminology.",
    ],
    fallbackCommonsFile: "File:Hunayn ibn-Ishaq al-'Ibadi Isagoge.jpg",
    facts: [
      { label: "Languages", value: "Arabic, Syriac, Greek, Persian" },
      { label: "Legacy", value: "Treatise on Ophthalmology & Galenic corpus" },
    ],
    dossierLinks: [
      {
        slug: "baghdad-house-of-wisdom-830",
        roleInStory: "Architect of Baghdad's clinical translation method",
      },
    ],
    relatedSlugs: ["house-of-wisdom", "al-khwarizmi", "hasdai-ibn-shaprut"],
  },
  {
    slug: "lubna-of-cordoba",
    qid: "Q3264654",
    wpTitle: "Lubna of Córdoba",
    kind: "person",
    name: "Lubna of Córdoba",
    subtitle: "Royal Secretary, Mathematician & Librarian of Madinat al-Zahra",
    dateLabel: "fl. 960–984 CE",
    focalYear: 965,
    region: "europe",
    coords: [-4.779, 37.888],
    shortBlurb:
      "Directed Caliph al-Hakam II's palatine library in Córdoba, copying manuscripts and teaching geometry to city children.",
    fallbackParagraphs: [
      "Rising from enslaved palace status to private secretary of Caliph al-Hakam II, Lubna oversaw copyists and book acquisitions pouring into Córdoba from Cairo, Baghdad, and Damascus.",
    ],
    fallbackCommonsFile: "File:Mezquita de Córdoba desde el aire (Córdoba, España).jpg",
    facts: [
      { label: "Court", value: "Caliph al-Hakam II (Madinat al-Zahra)" },
      { label: "Disciplines", value: "Philology, poetry & mathematics" },
    ],
    dossierLinks: [
      {
        slug: "cordoba-al-andalus-965",
        roleInStory: "Scholarly steward of Córdoba's royal library",
      },
    ],
    relatedSlugs: ["hasdai-ibn-shaprut", "mosque-cathedral-of-cordoba"],
  },
  {
    slug: "hasdai-ibn-shaprut",
    qid: "Q182498",
    wpTitle: "Hasdai ibn Shaprut",
    kind: "person",
    name: "Hasdai ibn Shaprut",
    subtitle: "Andalusi Physician, Customs Official & Diplomat",
    dateLabel: "c. 915–970 CE",
    focalYear: 955,
    region: "europe",
    coords: [-4.779, 37.888],
    shortBlurb:
      "Supervised Córdoba's Byzantine–Andalusi translation of Dioscorides' botany and corresponded with Mediterranean Jewish centers.",
    fallbackParagraphs: [
      "Serving Abd al-Rahman III and al-Hakam II as customs chief and diplomat, Hasdai collaborated with Byzantine monk Nicholas to translate an illustrated Greek manuscript of Dioscorides into Arabic.",
    ],
    fallbackCommonsFile: "File:MonAlhakenII01.jpg",
    facts: [
      { label: "Diplomacy", value: "Constantinople, León & Khazaria" },
      { label: "Translation", value: "Dioscorides' De Materia Medica" },
    ],
    dossierLinks: [
      {
        slug: "cordoba-al-andalus-965",
        roleInStory: "Broker of multilingual medicine and diplomacy",
      },
    ],
    relatedSlugs: ["lubna-of-cordoba", "mosque-cathedral-of-cordoba", "hunayn-ibn-ishaq"],
  },
  {
    slug: "mosque-cathedral-of-cordoba",
    qid: "Q33200",
    wpTitle: "Mosque–Cathedral of Córdoba",
    kind: "place",
    name: "Great Mosque of Córdoba",
    subtitle: "Umayyad Architectural Monument & Civic Precinct",
    dateLabel: "785–987 CE (960s expansion)",
    focalYear: 965,
    region: "europe",
    coords: [-4.779, 37.879],
    shortBlurb:
      "Double-tiered horseshoe arches and Byzantine-gifted gold mosaics expanded by Caliph al-Hakam II in the 960s.",
    fallbackParagraphs: [
      "Expanded dramatically under al-Hakam II with an intricate ribbed maqsura dome and tesserae sent by Emperor Nikephoros II Phokas from Constantinople, anchoring Córdoba's learned quarters.",
    ],
    fallbackCommonsFile: "File:Mezquita de Córdoba desde el aire (Córdoba, España).jpg",
    facts: [
      { label: "960s Patron", value: "Caliph al-Hakam II" },
      { label: "Craft Link", value: "Byzantine mosaicists & Andalusi stonecraft" },
    ],
    dossierLinks: [
      {
        slug: "cordoba-al-andalus-965",
        roleInStory: "Architectural centerpiece of 10th-century Córdoba",
      },
    ],
    relatedSlugs: ["lubna-of-cordoba", "hasdai-ibn-shaprut"],
  },
  {
    slug: "rajendra-chola",
    qid: "Q211483",
    wpTitle: "Rajendra I",
    kind: "person",
    name: "Rajendra Chola I",
    subtitle: "Chola Emperor & Commander of the 1025 Maritime Expedition",
    dateLabel: "r. 1014–1044 CE",
    focalYear: 1025,
    region: "south-asia",
    coords: [79.45, 11.2],
    shortBlurb:
      "Launched an unprecedented Bay of Bengal fleet across Srivijaya's ports from Palembang to Kedah in 1025.",
    fallbackParagraphs: [
      "Son of Rajaraja I who built Gangaikonda Cholapuram and projected South Indian naval and guild power across the Malacca Strait to reshape maritime diplomacy with Song China.",
    ],
    fallbackCommonsFile: "File:Rajendra Chola.JPG",
    aliases: ["Rajendra I"],
    facts: [
      { label: "Capital", value: "Gangaikonda Cholapuram" },
      { label: "Key Campaign", value: "1025 CE Srivijaya naval expedition" },
    ],
    dossierLinks: [
      {
        slug: "srivijaya-chola-1025",
        roleInStory: "Chola sovereign leading the 1025 Bay of Bengal crossing",
      },
    ],
    relatedSlugs: ["srivijaya", "chola-dynasty"],
  },
  {
    slug: "srivijaya",
    qid: "Q234197",
    wpTitle: "Srivijaya",
    kind: "polity",
    name: "Srivijaya Thalassocracy",
    subtitle: "Sumatran Buddhist Maritime Confederation",
    dateLabel: "c. 650–1275 CE",
    focalYear: 1025,
    region: "southeast-asia-oceania",
    coords: [104.745, -2.976],
    shortBlurb:
      "Controlled Malacca and Sunda Strait shipping while patronizing Sanskrit scholarship and Chola port temples.",
    fallbackParagraphs: [
      "Centered at Palembang in Sumatra, Srivijaya linked Song Chinese spice buyers with Indian Buddhist monasteries—building the Chudamani Vihara at Nagapattinam shortly before 1025.",
    ],
    fallbackCommonsFile: "File:Darasuram, Airavatesvara Temple, Entrance, India.jpg",
    facts: [
      { label: "Heartland", value: "Palembang & Jambi, Sumatra" },
      { label: "Diplomatic Ties", value: "Nalanda, Nagapattinam & Song Kaifeng" },
    ],
    dossierLinks: [
      {
        slug: "srivijaya-chola-1025",
        roleInStory: "Southeast Asian maritime power across the 1025 strait",
      },
    ],
    relatedSlugs: ["rajendra-chola", "chola-dynasty"],
  },
  {
    slug: "chola-dynasty",
    qid: "Q151148",
    wpTitle: "Chola dynasty",
    kind: "polity",
    name: "Imperial Chola Dynasty",
    subtitle: "South Indian Maritime Empire & Bronze Atelier Tradition",
    dateLabel: "c. 850–1279 CE",
    focalYear: 1025,
    region: "south-asia",
    coords: [79.13, 10.79],
    shortBlurb:
      "Backed merchant guilds such as the Ayyavole 500 across Kerala, Sri Lanka, Sumatra, and Guangzhou.",
    fallbackParagraphs: [
      "Anchored in the fertile Kaveri delta, the Imperial Cholas paired village sabha governance and bronze temple workshops with oceanic fleets sailing to Southeast Asia and Song China.",
    ],
    fallbackCommonsFile: "File:Darasuram, Airavatesvara Temple, Entrance, India.jpg",
    facts: [
      { label: "Delta Core", value: "Thanjavur & Kaveri Basin" },
      { label: "Guilds", value: "Manigramam & Ayyavole 500" },
    ],
    dossierLinks: [
      {
        slug: "srivijaya-chola-1025",
        roleInStory: "Maritime polity projecting Tamil merchant guilds east",
      },
      {
        slug: "muziris-red-sea-60",
        roleInStory: "Later South Indian heir to Malabar-Coromandel trade",
      },
    ],
    relatedSlugs: ["rajendra-chola", "srivijaya"],
  },
  {
    slug: "cahokia",
    qid: "Q333661",
    wpTitle: "Cahokia",
    kind: "place",
    name: "Cahokia Mounds",
    subtitle: "Mississippian Metropolis at the Illinois Confluence",
    dateLabel: "c. 1050–1350 CE",
    focalYear: 1150,
    region: "americas",
    coords: [-90.064, 38.654],
    shortBlurb:
      "Largest pre-Columbian city north of Mexico, organized around earthen pyramids, timber henges, and river trade.",
    fallbackParagraphs: [
      "Positioned where the Missouri, Illinois, and Mississippi rivers meet, Cahokia gathered maize harvests, chert hoes, marine whelk shells, and Great Lakes copper into a planned ceremonial city.",
    ],
    fallbackCommonsFile: "File:Monks Mound in July.JPG",
    facts: [
      { label: "Peak Era", value: "c. 1050–1200 CE" },
      { label: "Trade Radius", value: "Lake Superior to the Gulf Coast" },
    ],
    dossierLinks: [
      {
        slug: "cahokia-mississippi-1150",
        roleInStory: "Central Mississippian city of the 12th century",
      },
    ],
    relatedSlugs: ["monks-mound", "chaco-canyon", "aztec-empire"],
  },
  {
    slug: "monks-mound",
    qid: "Q280444",
    wpTitle: "Monks Mound",
    kind: "place",
    name: "Monks Mound",
    subtitle: "Four-Terraced Earthen Pyramid of Cahokia",
    dateLabel: "c. 900–1200 CE",
    focalYear: 1150,
    region: "americas",
    coords: [-90.062, 38.661],
    shortBlurb:
      "Thirty-meter engineered earthwork built in basketloads of clay to resist slumping over a 6-hectare base.",
    fallbackParagraphs: [
      "Engineered in distinct soil layers with drained clay buttresses overlooking Cahokia's 20-hectare Grand Plaza, Monks Mound remains the largest ancient earthwork north of Mesoamerica.",
    ],
    fallbackCommonsFile: "File:Monks Mound in July.JPG",
    facts: [
      { label: "Height", value: "c. 30 meters (100 ft)" },
      { label: "Engineering", value: "Alternating clay and silt strata" },
    ],
    dossierLinks: [
      {
        slug: "cahokia-mississippi-1150",
        roleInStory: "Monumental architectural heart of Cahokia",
      },
    ],
    relatedSlugs: ["cahokia", "chaco-canyon"],
  },
  {
    slug: "chaco-canyon",
    qid: "Q732463",
    wpTitle: "Chaco Culture National Historical Park",
    kind: "place",
    name: "Chaco Canyon Great Houses",
    subtitle: "Ancestral Puebloan Sandstone Ceremonial Center",
    dateLabel: "c. 850–1150 CE",
    focalYear: 1120,
    region: "americas",
    coords: [-107.97, 36.06],
    shortBlurb:
      "Solar-aligned multi-story stone complexes importing Mesoamerican macaws and cacao across engineered roads.",
    fallbackParagraphs: [
      "Simultaneous with Cahokia's rise, Ancestral Puebloan builders at Pueblo Bonito and Chetro Ketl hauled hundreds of thousands of ponderosa beams to erect multi-story masonry hubs.",
    ],
    fallbackCommonsFile: "File:Chaco Canyon Chetro Ketl great kiva plaza NPS.jpg",
    facts: [
      { label: "Architecture", value: "Core-and-veneer sandstone Great Houses" },
      { label: "Long-Distance Goods", value: "Macaw feathers, copper bells, cacao" },
    ],
    dossierLinks: [
      {
        slug: "cahokia-mississippi-1150",
        roleInStory: "Contemporary North American urban network in the Southwest",
      },
    ],
    relatedSlugs: ["cahokia", "monks-mound"],
  },
  {
    slug: "jayavarman-vii",
    qid: "Q335273",
    wpTitle: "Jayavarman VII",
    kind: "person",
    name: "Jayavarman VII",
    subtitle: "Khmer Sovereign & Builder of Angkor Thom",
    dateLabel: "1122–1218 CE (r. 1181–1218 CE)",
    focalYear: 1190,
    region: "southeast-asia-oceania",
    coords: [103.86, 13.443],
    shortBlurb:
      "Constructed Angkor Thom, the Bayon temple, and 102 public hospitals across the Khmer Empire.",
    fallbackParagraphs: [
      "After repelling Cham invasions in 1181, Mahayana Buddhist ruler Jayavarman VII built walled Angkor Thom, stone rest-houses along highways, and hospitals welcoming all four varnas.",
    ],
    fallbackCommonsFile: "File:JayavarmanVII.jpg",
    facts: [
      { label: "Capital", value: "Angkor Thom & the Bayon" },
      { label: "Civic Network", value: "102 royal arogyaśālā hospitals" },
    ],
    dossierLinks: [
      {
        slug: "angkor-khmer-1190",
        roleInStory: "Principal architect of Angkor's late-12th c. apogee",
      },
    ],
    relatedSlugs: ["angkor-wat", "zhou-daguan"],
  },
  {
    slug: "angkor-wat",
    qid: "Q43473",
    wpTitle: "Angkor Wat",
    kind: "place",
    name: "Angkor Wat & Hydraulic Plain",
    subtitle: "Stone Temple-Mountain & Baray Reservoir System",
    dateLabel: "12th century CE onward",
    focalYear: 1150,
    region: "southeast-asia-oceania",
    coords: [103.867, 13.413],
    shortBlurb:
      "Monumental sandstone complex set inside Angkor's vast network of rainwater reservoirs, dikes, and rice paddies.",
    fallbackParagraphs: [
      "Built initially under Suryavarman II and integrated into Angkor's living hydraulic metropolis during Jayavarman VII's era, Angkor Wat remains Earth's largest religious monument.",
    ],
    fallbackCommonsFile: "File:Bayon-temple.JPG",
    facts: [
      { label: "Builder", value: "Suryavarman II (early 12th c.)" },
      { label: "Infrastructure", value: "Moated hydraulic baray grid" },
    ],
    dossierLinks: [
      { slug: "angkor-khmer-1190", roleInStory: "Iconic anchor of Angkor's hydraulic urban plain" },
    ],
    relatedSlugs: ["jayavarman-vii", "zhou-daguan"],
  },
  {
    slug: "zhou-daguan",
    qid: "Q197958",
    wpTitle: "Zhou Daguan",
    kind: "person",
    name: "Zhou Daguan",
    subtitle: "Yuan Envoy & Author of The Customs of Cambodia",
    dateLabel: "c. 1270–1346 CE (in Angkor 1296–1297)",
    focalYear: 1296,
    region: "east-asia",
    coords: [103.86, 13.443],
    shortBlurb:
      "Chinese diplomat from Wenzhou whose year at Angkor left the sole surviving eyewitness prose portrait of Khmer daily life.",
    fallbackParagraphs: [
      "Dispatched by Temür Khan from Mingzhou (Ningbo) in 1296, Zhou Daguan recorded Angkor's women-led morning markets, gold towers, royal processions, and multi-crop rice harvests.",
    ],
    fallbackCommonsFile: "File:Bayon-temple.JPG",
    facts: [
      { label: "Mission", value: "1296–1297 Yuan Embassy to Angkor" },
      { label: "Memoir", value: "Zhenla Fengtu Ji (tr. Paul Pelliot)" },
    ],
    dossierLinks: [
      {
        slug: "angkor-khmer-1190",
        roleInStory: "Primary Chinese eyewitness to Angkor Thom's urban life",
      },
    ],
    relatedSlugs: ["jayavarman-vii", "angkor-wat", "mongke-khan"],
  },
  {
    slug: "mongke-khan",
    qid: "Q7521",
    wpTitle: "Möngke Khan",
    kind: "person",
    name: "Möngke Khan",
    subtitle: "Fourth Great Khan of the Mongol Empire",
    dateLabel: "1209–1259 CE (r. 1251–1259 CE)",
    focalYear: 1254,
    region: "central-asia-steppe",
    coords: [102.824, 47.198],
    shortBlurb:
      "Presided over Karakorum's cosmopolitan court, imperial censuses, and the 1254 interfaith debate.",
    fallbackParagraphs: [
      "Grandson of Genghis Khan and son of Sorghaghtani Beki, Möngke dispatched brothers Kublai and Hulagu across Eurasia while hosting Franciscan, Islamic, and Buddhist debaters in Karakorum.",
    ],
    fallbackCommonsFile: "File:Möngke Khan.jpg",
    aliases: ["Möngke"],
    facts: [
      { label: "Capital", value: "Karakorum (Orkhon Valley)" },
      { label: "Reign", value: "1251–1259 CE" },
    ],
    dossierLinks: [
      {
        slug: "karakorum-pax-mongolica-1254",
        roleInStory: "Great Khan welcoming global artisans and envoys",
      },
    ],
    relatedSlugs: ["karakorum", "william-of-rubruck"],
  },
  {
    slug: "karakorum",
    qid: "Q62677",
    wpTitle: "Karakorum",
    kind: "place",
    name: "Karakorum",
    subtitle: "13th-Century Capital of the Mongol Empire",
    dateLabel: "c. 1220–1260 CE",
    focalYear: 1254,
    region: "central-asia-steppe",
    coords: [102.824, 47.198],
    shortBlurb:
      "Walled steppe capital housing Chinese artisans, Muslim bazaars, Christian churches, and the Silver Tree palace.",
    fallbackParagraphs: [
      "Founded in Mongolia's Orkhon Valley and fortified under Ögedei Khan, Karakorum connected Yam horse-relay couriers from Korea and Northern China to Hungary and the Levant.",
    ],
    fallbackCommonsFile: "File:Karakorum Silver Tree.jpg",
    facts: [
      { label: "Location", value: "Orkhon Valley, Mongolia" },
      { label: "Landmark", value: "Guillaume Boucher's Silver Tree" },
    ],
    dossierLinks: [
      {
        slug: "karakorum-pax-mongolica-1254",
        roleInStory: "Steppe metropolis at the center of Pax Mongolica",
      },
    ],
    relatedSlugs: ["mongke-khan", "william-of-rubruck"],
  },
  {
    slug: "william-of-rubruck",
    qid: "Q316083",
    wpTitle: "William of Rubruck",
    kind: "person",
    name: "William of Rubruck",
    subtitle: "Flemish Franciscan Envoy & Chronicler of Karakorum",
    dateLabel: "c. 1220–1293 CE (journey 1253–1255)",
    focalYear: 1254,
    region: "europe",
    coords: [102.824, 47.198],
    shortBlurb:
      "Recorded Karakorum's multilingual craft quarters, paper money, Tibetan lamas, and the 1254 court debate.",
    fallbackParagraphs: [
      "Sent overland from Constantinople to Möngke Khan's court on behalf of Louis IX, Rubruck wrote one of medieval Eurasia's sharpest ethnographic travel reports.",
    ],
    fallbackCommonsFile: "File:Guillaume de Rubrouck detail.jpg",
    facts: [
      { label: "Journey", value: "1253–1255 CE (Crimea to Karakorum)" },
      { label: "Text", value: "Itinerarium (tr. W. W. Rockhill)" },
    ],
    dossierLinks: [
      {
        slug: "karakorum-pax-mongolica-1254",
        roleInStory: "Eyewitness to Karakorum's 1254 court and Silver Tree",
      },
    ],
    relatedSlugs: ["mongke-khan", "karakorum"],
  },
  {
    slug: "kilwa-kisiwani",
    qid: "Q1741475",
    wpTitle: "Kilwa Kisiwani",
    kind: "place",
    name: "Kilwa Kisiwani",
    subtitle: "Swahili Coral-Stone Island Port off Tanzania",
    dateLabel: "11th–16th centuries CE",
    focalYear: 1331,
    region: "africa",
    coords: [39.517, -8.982],
    shortBlurb:
      "Site of the Great Mosque and Husuni Kubwa palace, praised by Ibn Battuta in 1331 as a jewel of coastal East Africa.",
    fallbackParagraphs: [
      "Built from quarried Porites coral stone and mangrove timber, Kilwa Kisiwani taxed gold traveling north from Sofala and distributed Chinese celadon and Indian textiles along the Swahili coast.",
    ],
    fallbackCommonsFile: "File:GreatMosque.jpg",
    facts: [
      { label: "Monuments", value: "Great Mosque & Husuni Kubwa" },
      { label: "Visitor", value: "Ibn Battuta (1331 CE)" },
    ],
    dossierLinks: [
      {
        slug: "kilwa-zimbabwe-1331",
        roleInStory: "Swahili island harbor anchoring East African trade",
      },
    ],
    relatedSlugs: ["kilwa-sultanate", "great-zimbabwe", "ibn-battuta"],
  },
  {
    slug: "kilwa-sultanate",
    qid: "Q3107156",
    wpTitle: "Kilwa Sultanate",
    kind: "polity",
    name: "Kilwa Sultanate",
    subtitle: "East African Swahili Maritime Realm",
    dateLabel: "c. 957–1513 CE",
    focalYear: 1331,
    region: "africa",
    coords: [39.523, -8.958],
    shortBlurb:
      "Minted its own copper and silver coinage while uniting Swahili harbors from Pemba and Mafia down to Sofala.",
    fallbackParagraphs: [
      "Under the Mahdali dynasty around 1331, Sultan al-Hasan ibn Sulaiman expanded Kilwa's Great Mosque and sent ivory, gold, and timber across Indian Ocean monsoons.",
    ],
    fallbackCommonsFile: "File:GreatMosque.jpg",
    facts: [
      { label: "Dynasty", value: "Mahdali Sultans (c. 1277–1505)" },
      { label: "Southern Port", value: "Sofala (Mozambique coast)" },
    ],
    dossierLinks: [
      {
        slug: "kilwa-zimbabwe-1331",
        roleInStory: "Coastal sultanate connecting Zimbabwe gold to Asia",
      },
      {
        slug: "timbuktu-1325",
        roleInStory: "Simultaneous 14th-century African gold-and-literacy pole",
      },
    ],
    relatedSlugs: ["kilwa-kisiwani", "great-zimbabwe", "ibn-battuta", "mansa-musa"],
  },
  {
    slug: "great-zimbabwe",
    qid: "Q209217",
    wpTitle: "Great Zimbabwe",
    kind: "place",
    name: "Great Zimbabwe",
    subtitle: "Dry-Stone Capital of the Zimbabwe Plateau",
    dateLabel: "c. 1100–1450 CE",
    focalYear: 1331,
    region: "africa",
    coords: [30.933, -20.27],
    shortBlurb:
      "Mortarless granite enclosures and soapstone bird pillars at the heart of southern Africa's gold and ivory network.",
    fallbackParagraphs: [
      "Built by Shona-speaking masons without mortar from split granite blocks, Great Zimbabwe yielded Song/Yuan celadon, Persian glass, and Kilwa copper coins documenting long-distance exchange.",
    ],
    fallbackCommonsFile: "File:Great-Zimbabwe-6.jpg",
    facts: [
      { label: "Masonry", value: "Great Enclosure dry-stone granite" },
      { label: "Exports", value: "Alluvial gold & elephant ivory" },
    ],
    dossierLinks: [
      {
        slug: "kilwa-zimbabwe-1331",
        roleInStory: "Inland highland supplier of Kilwa's Indian Ocean gold",
      },
    ],
    relatedSlugs: ["kilwa-kisiwani", "kilwa-sultanate"],
  },
  {
    slug: "kingdom-of-benin",
    qid: "Q171203",
    wpTitle: "Kingdom of Benin",
    kind: "polity",
    name: "Kingdom of Benin (Edo)",
    subtitle: "West African Forest State & Urban Guild Federation",
    dateLabel: "c. 1180–1897 CE",
    focalYear: 1515,
    region: "africa",
    coords: [5.6, 6.317],
    shortBlurb:
      "Surrounded Benin City with thousands of kilometers of earthworks and dispatched ambassadors directly to Lisbon.",
    fallbackParagraphs: [
      "From the 15th through 16th centuries, Edo Obas organized specialized craft quarters, wide torch-lit avenues, and controlled trade in ivory, pepper, cloth, and brass.",
    ],
    fallbackCommonsFile: "File:Benin kingdom Louvre A97-4-1.jpg",
    facts: [
      { label: "Capital", value: "Benin City (Edo State, Nigeria)" },
      { label: "16th c. Rulers", value: "Oba Esigie & Iyoba Idia" },
    ],
    dossierLinks: [
      {
        slug: "benin-west-africa-1515",
        roleInStory: "Central West African kingdom of the 1515 dossier",
      },
      {
        slug: "kongo-atlantic-1526",
        roleInStory: "Contemporary Atlantic African diplomatic counterpart",
      },
    ],
    relatedSlugs: ["iyoba-idia", "benin-bronzes", "afonso-kongo"],
  },
  {
    slug: "iyoba-idia",
    qid: "Q16846394",
    wpTitle: "Idia",
    kind: "person",
    name: "Queen Mother Idia (Iyoba)",
    subtitle: "First Iyoba of Benin & Strategist Under Oba Esigie",
    dateLabel: "fl. c. 1504–1550 CE",
    focalYear: 1515,
    region: "africa",
    coords: [5.626, 6.335],
    shortBlurb:
      "Honored with Benin's first Queen Mother court at Uselu and immortalized in cast brass and carved ivory pendants.",
    fallbackParagraphs: [
      "Mother of Oba Esigie, Iyoba Idia advised political and military campaigns—including the Idah war—and inspired iconic brass heads and belt-mask ivories crafted by royal guilds.",
    ],
    fallbackCommonsFile: "File:Afrikaabteilung in Ethnological Museum Berlin 29.JPG",
    aliases: ["Idia", "Queen Idia"],
    facts: [
      { label: "Title", value: "First Iyoba (Queen Mother) of Benin" },
      { label: "Palace", value: "Uselu, Benin City" },
    ],
    dossierLinks: [
      {
        slug: "benin-west-africa-1515",
        roleInStory: "Co-architect of Benin's early 16th-century zenith",
      },
    ],
    relatedSlugs: ["kingdom-of-benin", "benin-bronzes"],
  },
  {
    slug: "benin-bronzes",
    qid: "Q248101",
    wpTitle: "Benin Bronzes",
    kind: "artifact",
    name: "Benin Brass Plaques & Court Castings",
    subtitle: "Igun Eronmwon Lost-Wax Royal Archive",
    dateLabel: "15th–19th centuries CE",
    focalYear: 1515,
    region: "africa",
    coords: [5.626, 6.335],
    shortBlurb:
      "Cast brass plaques and commemorative heads recording Benin's court ceremonies, kingship, and Portuguese envoys.",
    fallbackParagraphs: [
      "Produced by Benin's royal Igun Eronmwon guild using imported Saharan and Atlantic copper-alloy manillas, these castings formed a visual historical archive across the Oba's palace pillars.",
    ],
    fallbackCommonsFile: "File:Brooklyn Museum 55.87 Figure of a Hornblower (4).jpg",
    facts: [
      { label: "Guild", value: "Igun Eronmwon brass casters" },
      { label: "Technique", value: "Lost-wax (cire perdue) brass casting" },
    ],
    dossierLinks: [
      {
        slug: "benin-west-africa-1515",
        roleInStory: "Metallurgical chronicle of Benin court and diplomacy",
      },
    ],
    relatedSlugs: ["kingdom-of-benin", "iyoba-idia"],
  },
  {
    slug: "abbas-the-great",
    qid: "Q171349",
    wpTitle: "Abbas the Great",
    kind: "person",
    name: "Shah Abbas I (the Great)",
    subtitle: "Safavid Shah & Builder of Imperial Isfahan",
    dateLabel: "1571–1629 CE (r. 1588–1629 CE)",
    focalYear: 1615,
    region: "central-asia-steppe",
    coords: [51.675, 32.653],
    shortBlurb:
      "Centralized Safavid Iran, moved his capital to Isfahan, and backed Armenian silk guilds across Eurasia.",
    fallbackParagraphs: [
      "Reforming Iran's military and royal silk exports, Shah Abbas I rebuilt Isfahan around Naqsh-e Jahan Square while dispatching embassies to Mughal Agra, Moscow, Venice, and Madrid.",
    ],
    fallbackCommonsFile: "File:Sultan Abbas I, Chehel Sotoun, 1647 painting.jpg",
    aliases: ["Abbas I", "Shah Abbas"],
    facts: [
      { label: "Capital", value: "Isfahan (from 1598)" },
      { label: "Export Monopoly", value: "Gilan raw silk" },
    ],
    dossierLinks: [
      {
        slug: "isfahan-silk-1615",
        roleInStory: "Safavid architect of Isfahan and New Julfa silk trade",
      },
      {
        slug: "indian-ocean-1607",
        roleInStory: "Diplomatic partner and rival to Jahangir across Hormuz",
      },
    ],
    relatedSlugs: ["isfahan", "new-julfa", "nur-jahan"],
  },
  {
    slug: "isfahan",
    qid: "Q42053",
    wpTitle: "Isfahan",
    kind: "place",
    name: "Safavid Isfahan",
    subtitle: "Planned Capital on the Zayandeh Rud",
    dateLabel: "1598–1722 CE (Safavid peak)",
    focalYear: 1615,
    region: "central-asia-steppe",
    coords: [51.675, 32.653],
    shortBlurb:
      "Celebrated as 'Half the World' (Nesf-e Jahan), uniting tiled mosques, royal caravanserais, and Chahar Bagh avenues.",
    fallbackParagraphs: [
      "Re-planned by architect Shaykh Bahai and Shah Abbas I after 1598, Isfahan connected Caspian silk farms, Persian Gulf ports, and overland caravans from Aleppo to Lahore.",
    ],
    fallbackCommonsFile: "File:Naghshe jahan 01.jpg",
    facts: [
      { label: "Civic Core", value: "Naqsh-e Jahan Square" },
      { label: "River", value: "Zayandeh Rud & Allahverdi Khan Bridge" },
    ],
    dossierLinks: [
      { slug: "isfahan-silk-1615", roleInStory: "Early 17th-century Safavid metropolis" },
    ],
    relatedSlugs: ["abbas-the-great", "new-julfa"],
  },
  {
    slug: "new-julfa",
    qid: "Q1711781",
    wpTitle: "New Julfa",
    kind: "place",
    name: "New Julfa (Isfahan)",
    subtitle: "Armenian Merchant Quarter & Global Commenda Hub",
    dateLabel: "Founded 1605 CE",
    focalYear: 1615,
    region: "central-asia-steppe",
    coords: [51.656, 32.636],
    shortBlurb:
      "Self-governing quarter south of Isfahan directing Armenian silk houses from Amsterdam and Venice to Surat and Manila.",
    fallbackParagraphs: [
      "Established after Shah Abbas I resettled Armenian merchants from Old Julfa on the Aras River, New Julfa built one of early modern Eurasia's farthest-flung commenda credit networks.",
    ],
    fallbackCommonsFile: "File:Vank Cathedral courtyard.jpg",
    facts: [
      { label: "Landmark", value: "Holy Savior (Vank) Cathedral" },
      { label: "Network", value: "Venice, Astrakhan, Surat, Agra & Manila" },
    ],
    dossierLinks: [
      {
        slug: "isfahan-silk-1615",
        roleInStory: "Commercial heart of Safavid global silk brokerage",
      },
    ],
    relatedSlugs: ["abbas-the-great", "isfahan"],
  },
];

export const S4_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "uruk-indus-2100bce": {
    "alexandria-maurya-250bce":
      "Jump 1,850 years forward along South Asia–West Asia corridors from Indus-Ur boats to Mauryan–Ptolemaic diplomacy",
    "muziris-red-sea-60":
      "Compare Bronze Age Dilmun–Meluhha maritime ledgers with 1st-century Red Sea monsoon ships at Muziris",
    "baghdad-house-of-wisdom-830":
      "Three millennia after Ur III cuneiform scribes, Baghdad's Tigris scholars turned Mesopotamian cities into global hubs again",
  },
  "alexandria-maurya-250bce": {
    "muziris-red-sea-60":
      "Three centuries after Ptolemy II and Ashoka exchanged envoys, Alexandrian hulls rode the monsoon directly to Kerala",
    "uruk-indus-2100bce":
      "Look back 1,850 years to the Bronze Age Indus–Mesopotamia sea route preceding Taxila and Alexandria",
    "baghdad-house-of-wisdom-830":
      "Trace Greek science and Indian mathematics converging again eleven centuries later in Abbasid Baghdad",
  },
  "changan-sogdiana-750": {
    "baghdad-house-of-wisdom-830":
      "Follow paper technology across the 751 Talas frontier straight into Baghdad's 9th-century manuscript boom",
    "karakorum-pax-mongolica-1254":
      "Five centuries after Tang Chang'an, Mongol Yam relays re-wired the Eurasian steppe from China to Europe",
    "ryukyu-ming-1453":
      "Compare Tang China's overland Silk Road metropolis with Ming-era East Asian maritime exchange at Naha",
  },
  "baghdad-house-of-wisdom-830": {
    "cordoba-al-andalus-965":
      "Follow Abbasid books, Hindu numerals, and rag paper westward across North Africa into 10th-century Córdoba",
    "changan-sogdiana-750":
      "Step back eighty years to Tang Chang'an and the 751 Talas frontier where East Asian papermaking met Abbasid Asia",
    "samarkand-herat-1445":
      "Trace Central Asian astronomy from Khwarazm-born al-Khwarizmi in Baghdad to Ulugh Beg's Samarkand observatory",
    "alexandria-maurya-250bce":
      "See how Baghdad translators fused Hellenistic Alexandria's treatises with Indian decimal reckoning",
  },
  "cordoba-al-andalus-965": {
    "baghdad-house-of-wisdom-830":
      "Read the eastern source of Córdoba's libraries: Abbasid Baghdad's 9th-century translation movement",
    "cairo-mamluk-1450":
      "Track Arabic book-trade routes across the Mediterranean linking Andalusi scholars with Cairo's bookshops",
    "year-1453":
      "Trace how Andalusi paper mills at Xàtiva laid the material base for Gutenberg's 1453 print revolution",
  },
  "srivijaya-chola-1025": {
    "angkor-khmer-1190":
      "Move forward 165 years across Southeast Asia from Srivijayan ports to Angkor Thom's hydraulic metropolis",
    "indian-ocean-1607":
      "Revisit Sumatra and the Malay Archipelago six centuries later when Bantam and Aceh anchored global spice fleets",
    "muziris-red-sea-60":
      "Follow South Indian maritime guilds from 1st-century Chera ports across to 11th-century Chola fleets",
  },
  "cahokia-mississippi-1150": {
    "tenochtitlan-1519":
      "Compare Mississippi Valley earthen pyramid urbanism with Lake Texcoco's floating chinampa metropolis",
    "angkor-khmer-1190":
      "Simultaneous 12th-century hydraulic and earthwork cities built across opposite hemispheres",
    "cusco-andes-1532":
      "Compare North American copper-and-shell networks with Andean mountain highways and terrace engineering",
  },
  "angkor-khmer-1190": {
    "srivijaya-chola-1025":
      "Step back 165 years to see Khmer sea-lanes beside Srivijaya and Rajendra Chola across Southeast Asia",
    "karakorum-pax-mongolica-1254":
      "Zhou Daguan's 1296–1297 mission to Angkor sailed directly out of the Yuan Empire forged after Möngke Khan",
    "hirado-ayutthaya-1615":
      "Four centuries later, Red-Seal ships traded up the Chao Phraya in mainland Southeast Asia's successor ports",
  },
  "karakorum-pax-mongolica-1254": {
    "samarkand-herat-1445":
      "Two centuries after Möngke Khan, Timurid Samarkand inherited Mongol steppe diplomacy and Persianate astronomy",
    "angkor-khmer-1190":
      "Connect Karakorum's Yuan successors to Zhou Daguan's 1296–1297 embassy inside Angkor Thom",
    "changan-sogdiana-750":
      "Compare 13th-century Pax Mongolica postal relays with Tang-era overland Silk Road corridors",
  },
  "kilwa-zimbabwe-1331": {
    "timbuktu-1325":
      "In the exact same decade Ibn Battuta toured Kilwa's coral palaces, Mansa Musa's Mali powered West African gold routes",
    "indian-ocean-1607":
      "Follow Swahili-Gujarati Indian Ocean monsoons forward from 1331 Kilwa to early 17th-century Bantam and Surat",
    "cairo-mamluk-1450":
      "Compare East African Indian Ocean gold-and-spice tariffs with Mamluk Cairo's Red Sea customs",
  },
  "benin-west-africa-1515": {
    "kongo-atlantic-1526":
      "Eleven years apart along West-Central Africa's Atlantic rim: Oba Esigie's Lisbon embassies and Afonso I's protests",
    "timbuktu-1325":
      "Connect Benin's forest-savanna brass supply routes northward across West Africa toward Timbuktu and Songhai",
    "vijayanagara-1520":
      "Simultaneous 1515–1520 walled metropolises in West Africa and South India managing guild craft and royal trade",
  },
  "isfahan-silk-1615": {
    "indian-ocean-1607":
      "Shah Abbas I's New Julfa Armenian brokers moved Safavid raw silk straight into Mughal Surat and Bantam ports",
    "hirado-ayutthaya-1615":
      "In the exact year 1615, Safavid Isfahan and Tokugawa Hirado anchored rival ends of Asian silk and silver trade",
    "deccan-surat-1665":
      "Trace Safavid-Mughal Persianate diplomacy and Gujarat port silver exchange half a century on",
  },
  "timbuktu-1325": {
    "kilwa-zimbabwe-1331":
      "Cross the continent in the 1330s to Kilwa Kisiwani, where Ibn Battuta saw East Africa's own gold-funded coast",
  },
  "hirado-ayutthaya-1615": {
    "isfahan-silk-1615":
      "While Red-Seal junks anchored at Hirado in 1615, Shah Abbas I rebuilt Isfahan as a Eurasian silk hub",
  },
  "kongo-atlantic-1526": {
    "benin-west-africa-1515":
      "Compare Afonso I's 1526 diplomatic protests in Kongo with Benin's earlier embassies and brass guilds under Oba Esigie",
  },
  "muziris-red-sea-60": {
    "alexandria-maurya-250bce":
      "Step back three centuries to Ashoka and Ptolemy II laying the diplomatic groundwork for Red Sea–India voyages",
    "srivijaya-chola-1025":
      "Follow Tamil maritime heritage nearly a millennium east to Rajendra Chola's crossings to Srivijaya",
  },
  "samarkand-herat-1445": {
    "baghdad-house-of-wisdom-830":
      "Trace Persian and Central Asian astronomy back six centuries from Ulugh Beg to al-Khwarizmi in Baghdad",
    "karakorum-pax-mongolica-1254":
      "Explore the 13th-century Mongol steppe imperial order that preceded Timurid Samarkand",
  },
  "tenochtitlan-1519": {
    "cahokia-mississippi-1150":
      "Compare Mesoamerica's floating metropolis with Cahokia's Mississippi earthen pyramid city centuries north",
  },
  "indian-ocean-1607": {
    "isfahan-silk-1615":
      "Follow the Persian Gulf silk caravans from Safavid Isfahan and New Julfa straight to Mughal Surat and Bantam",
    "srivijaya-chola-1025":
      "See Sumatra and the Strait of Malacca six centuries earlier under Srivijaya and Chola fleets",
  },
  "year-1453": {
    "cordoba-al-andalus-965":
      "Trace European print back five centuries to Andalusi paper mills in Córdoba and Xàtiva",
  },
  "cairo-mamluk-1450": {
    "baghdad-house-of-wisdom-830":
      "Trace Cairo's madrasa libraries back to Abbasid Baghdad's 9th-century manuscript explosion",
    "kilwa-zimbabwe-1331":
      "Follow Red Sea and Swahili dhows connecting Mamluk Alexandria to Kilwa's gold and spice coast",
  },
};

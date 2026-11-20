import type { BridgeCard, ConnectionArc, Dossier, MediaAsset, StoryBeacon } from "@atlas/schema";
import type { ArchiveExcerptBundle } from "../sources/index.ts";
import { collectSources, optMedia } from "./seed-sources.ts";

export interface ExtraMedia {
  papyrus?: MediaAsset | undefined;
  cortes?: MediaAsset | undefined;
  valleMexico?: MediaAsset | undefined;
  iximche?: MediaAsset | undefined;
  goldDinar?: MediaAsset | undefined;
}

export function buildMuzirisDossier(archives: ArchiveExcerptBundle, media: ExtraMedia): Dossier {
  return {
    schemaVersion: 1,
    slug: "muziris-red-sea-60",
    kind: "place",
    title: "Muziris & the Red Sea Monsoon: Roman Gold for Malabar Pepper",
    subtitle:
      "How a Kerala river port plugged Mediterranean galleys, Arabian dhows, and Sangam Tamil poets into one trade grid",
    eraLabel: "Classical Era · 1–100 CE",
    focalYear: 60,
    yearSpan: [1, 100],
    region: "south-asia",
    coords: [76.21, 10.16],
    zoom: 3.4,
    historianIntro: {
      headline:
        "Before Roman emperors finished rebuilding the Forum, merchant hulls rode July monsoon winds from Egypt straight to Kerala in forty days.",
      paragraphs: [
        "Walk the quays of Muziris (Muciri) near modern Kodungallur around 60 CE and the myth of East and West living in separate antiquity collapses on contact. Greek-speaking crews out of Berenike, Nabataean pilots, Roman silver and gold denarii, Tamil Sangam bards, and inland pepper growers from the Western Ghats all converged along the Periyar estuary.",
        "Digitized verbatim in Project Akshara's 1912 Wilfrid Schoff edition, the anonymous 1st-century Alexandrian mariner's manual Periplus of the Erythraean Sea itemizes Muziris harbor traffic down to copper, tin, wine, coral, black pepper, pearls, and Gangetic spikenard — confirming Sangam Tamil poetry describing 'Yavana ships arriving with gold and returning laden with pepper'.",
      ],
      watchFor: [
        "Pliny the Elder complained around 77 CE that Roman demand for Indian pepper, pearls, and silk drained tens of millions of sesterces eastward annually.",
        "The Wiener Papyrus (P. Vindob. G 40822) documents a single cargo contract from Muziris worth nearly seven million sesterces — enough to buy a senator's estates.",
      ],
      citations: ["akPeriplus", "wpMuziris", "cliopatria"],
    },
    connections: [
      {
        id: "arc-berenike-muziris-60",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Berenike & Myos Hormos (Egypt)", coords: [35.47, 23.91] },
        to: { name: "Muziris (Kodungallur, Kerala)", coords: [76.21, 10.16] },
        yearSpan: [1, 100],
        label: "Hippalus Southwest Monsoon Crossing (40 Days)",
        summary:
          "Roman Egypt merchant freighters sailed down the Nile and across the Arabian Sea in summer winds to unload amphorae, glass, and gold coin.",
        citations: ["akPeriplus", "wpMuziris"],
      },
      {
        id: "arc-ganges-muziris-60",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Ganges Delta & Himalaya", coords: [88.36, 22.57] },
        to: { name: "Muziris", coords: [76.21, 10.16] },
        yearSpan: [1, 100],
        label: "Spikenard, Malabathrum & Silk Feeder",
        summary:
          "Coastal Indian craft brought Himalayan spikenard, Bengali muslins, and overland Chinese silk south for Mediterranean export.",
        citations: ["akPeriplus"],
      },
      {
        id: "arc-rome-st-thomas-script",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: { name: "Alexandria & Levant", coords: [29.92, 31.2] },
        to: { name: "Malabar Coast", coords: [76.21, 10.16] },
        yearSpan: [1, 100],
        label: "Early Syriac & Jewish–Mediterranean Maritime Ties",
        summary:
          "The same Red Sea monsoon lanes carried multilingual scripts, Torah scrolls, and early Christian communities to Kerala harbors.",
        citations: ["wpMuziris", "akPeriplus"],
      },
    ],
    dynastyTree: [
      {
        id: "ch-udiyan",
        name: "Uthiyan Cheralathan",
        role: "Early Chera King (Sangam Era)",
        reignLabel: "c. 1st c. CE",
        startYear: 1,
        endYear: 55,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Chera monarch of Vanji and Muziris celebrated in Sangam verse for hosting lavish feasts for Yavana guests.",
        citations: ["wpMuziris"],
      },
      {
        id: "ch-nedunjeral",
        name: "Nedunjeral Adan",
        role: "Chera King",
        reignLabel: "c. 55–85 CE",
        startYear: 55,
        endYear: 85,
        parentIds: ["ch-udiyan"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Secured the Malabar coast against coastal pirates described in Periplus §53–54, keeping Muziris open to Alexandria fleets.",
        citations: ["wpMuziris", "akPeriplus"],
      },
      {
        id: "ch-senguttuvan",
        name: "Cheran Senguttuvan",
        role: "Chera Sovereign",
        reignLabel: "c. 2nd c. CE",
        startYear: 85,
        endYear: 140,
        parentIds: ["ch-nedunjeral"],
        edgeKind: "parent",
        blurb: "Consolidated Chera maritime power praised across Silappatikaram and Patitruppattu.",
        citations: ["wpMuziris"],
      },
    ],
    contemporaries: [
      {
        id: "c-pliny-60",
        name: "Pliny the Elder",
        role: "Roman Naturalist & Admiral",
        place: "Rome / Misenum",
        region: "europe",
        birthYear: 23,
        deathYear: 79,
        blurb:
          "Recorded exact sailing routes to Muziris in Natural History VI — while warning senators of Rome's gold flight to India.",
        citations: ["wpMuziris"],
      },
      {
        id: "c-banzhao-60",
        name: "Ban Zhao",
        role: "Han Court Historian & Scholar",
        place: "Luoyang, Han China",
        region: "east-asia",
        birthYear: 45,
        deathYear: 117,
        blurb:
          "First known female Chinese historian; completed the Book of Han while Han silk traveled southwest toward Indian Ocean ports.",
        citations: ["wdSpine"],
      },
      {
        id: "c-kadphises-60",
        name: "Kujula Kadphises",
        role: "Founder of the Kushan Empire",
        place: "Bactria & Taxila",
        region: "central-asia-steppe",
        birthYear: 20,
        deathYear: 80,
        blurb:
          "United northern Steppe, Gandhara, and Indus corridors linking Silk Road caravans toward western Indian ports.",
        citations: ["cliopatria", "wdSpine"],
      },
      {
        id: "c-dioscorides-60",
        name: "Pedanius Dioscorides",
        role: "Pharmacologist & Physician",
        place: "Anazarbus (Cilicia)",
        region: "west-asia-north-africa",
        birthYear: 40,
        deathYear: 90,
        blurb:
          "Cataloged Indian black pepper, ginger, and spikenard inside De Materia Medica from Red Sea shipments.",
        citations: ["wpMuziris"],
      },
    ],
    voices: [
      {
        id: "v-periplus-60",
        archive: "akshara",
        title: "Periplus of the Erythraean Sea (§§54–56) · Entering Muziris Harbor",
        author: "Anonymous Alexandrian Merchant (tr. Wilfrid H. Schoff, 1912)",
        dateline: "c. 40–70 CE · Alexandria / Malabar Coast",
        year: 60,
        origin: { name: "Alexandria / Berenike", coords: [35.47, 23.91] },
        destination: { name: "Muziris, Kerala", coords: [76.21, 10.16] },
        arcId: "arc-berenike-muziris-60",
        excerpt: archives.periplusMuziris60,
        editorialContext:
          "Digitized in Project Akshara's Indian Economic History library. This firsthand pilot log proves Red Sea–South Asia commerce moved bulk agricultural commodities — not merely rare trinkets.",
        citationId: "akPeriplus",
      },
    ],
    entities: [
      {
        id: "e-muziris-pepper",
        kind: "artifact",
        facet: "daily-life",
        name: "Cottonara Black Pepper & Kitchen Globalization",
        subtitle: "Piper nigrum from the Western Ghats to Roman stews",
        dateLabel: "1st Century CE",
        region: "south-asia",
        coords: [76.21, 10.16],
        shortBlurb:
          "Monsoon hulls carried tons of Malabar black pepper so Roman cooks seasoned porridge and sausages from Britain to Egypt.",
        longBlurb:
          "Even Roman frontier fort garrisons at Vindolanda near Hadrian's Wall left wooden tablet receipts ordering Malabar pepper sold miles from the Mediterranean.",
        ...optMedia("media", media.goldDinar),
        citations: ["akPeriplus", "wpMuziris"],
      },
      {
        id: "e-papyrus-contract",
        kind: "work",
        facet: "exchange",
        name: "P. Vindob. G 40822 (The Muziris Papyrus)",
        subtitle: "Alexandrian maritime loan & customs invoice",
        dateLabel: "mid-2nd Century CE",
        region: "west-asia-north-africa",
        coords: [29.92, 31.2],
        shortBlurb:
          "Surviving maritime loan contract detailing elephant ivory, nard, and Gangetic textiles aboard the Hermapollon.",
        longBlurb:
          "Calculated by modern economic historians at over 130 tons of pepper and aromatic freight in a single ship, illustrating ancient capital markets.",
        ...optMedia("media", media.papyrus),
        citations: ["wpMuziris"],
      },
    ],
    archivalTable: {
      title: "Harbor Manifest at Muziris (Periplus §56)",
      subtitle: "Recorded inbound Mediterranean cargoes vs. outbound South Asian exports",
      columns: ["Direction", "Primary Cargo Classes", "Geographic Origin / Market"],
      rows: [
        [
          "Inbound to Kerala",
          "Roman gold/silver coin, topaz, thin linens, coral, crude glass, copper, tin, lead",
          "Alexandria, Italy, Aegean, Arabian Red Sea",
        ],
        [
          "Outbound to Red Sea",
          "Black pepper (Cottonara), fine pearls, ivory, silk cloth, Gangetic spikenard, diamonds",
          "Chera Kerala, Tamil interior, Ganges delta, China",
        ],
      ],
      citationId: "akPeriplus",
    },
    relatedCards: [],
    sources: collectSources(["akPeriplus", "wpMuziris", "cliopatria", "wdSpine"]),
  };
}

export function buildTenochtitlanDossier(
  archives: ArchiveExcerptBundle,
  media: ExtraMedia,
): Dossier {
  return {
    schemaVersion: 1,
    slug: "tenochtitlan-1519",
    kind: "place",
    title: "Tenochtitlan on Lake Texcoco: The Floating Metropolis",
    subtitle:
      "Chinampa agriculture, the Tlatelolco market, Nahua astronomy, and the 1519–1521 Atlantic collision",
    eraLabel: "Early Modern · 1500–1525 CE",
    focalYear: 1519,
    yearSpan: [1500, 1525],
    region: "americas",
    coords: [-99.13, 19.43],
    zoom: 3.7,
    historianIntro: {
      headline:
        "Tenochtitlan matched Paris and Vijayanagara in urban engineering — built entirely atop shallow lake islands through wetland hydraulics.",
      paragraphs: [
        "When Castilian expeditionaries crested the volcanic saddle of Lake Texcoco in November 1519, they mistook Tenochtitlan's plastered white causeways and twin temple pyramids for a dream. Over 200,000 residents lived amid dike-controlled freshwater gardens (chinampas) yielding seven crops a year — tomatoes, maize, amaranth, cacao, and hundreds of chili varieties.",
        "In his Second Letter digitized in Paper Lanterns, Cortés himself marveled at Tlatelolco's great arcaded square drawing sixty thousand daily traders under strict market magistrates — only for imported smallpox and measles in 1520 to fracture the Triple Alliance months before the city fell.",
      ],
      watchFor: [
        "The Triple Alliance (Tenochtitlan, Texcoco, and Tlacopan) balanced tribute networks from the Pacific to the Gulf, while neighboring Tlaxcala remained independent.",
        "Pay close attention to translator Malintzin (Doña Marina): multilingual diplomacy decided coalitions long before gunpowder settled sieges.",
      ],
      citations: ["plCortes", "wpTenochtitlan", "cliopatria"],
    },
    connections: [
      {
        id: "arc-lake-veracruz-1519",
        kind: "letter",
        lenses: ["voices", "shocks"],
        from: { name: "Tepeaca / Tenochtitlan Basin", coords: [-99.13, 19.43] },
        to: { name: "Toledo / Seville (Charles V)", coords: [-5.98, 37.39] },
        yearSpan: [1519, 1522],
        label: "Cortés Second Letter Dispatched Across the Atlantic",
        summary:
          "Eye-witness 1520 dispatch describing Tlatelolco's market crowds, dike causeways, and the collapse of Moctezuma's city.",
        citations: ["plCortes"],
      },
      {
        id: "arc-chili-atlantic-1520",
        kind: "crop",
        lenses: ["routes", "craft"],
        from: { name: "Valley of Mexico", coords: [-99.13, 19.43] },
        to: { name: "Seville → Goa Maritime Chain", coords: [-5.98, 37.39] },
        yearSpan: [1500, 1545],
        label: "Maize, Chili, Cacao & Tomato Enter Old World Diets",
        summary:
          "Mesoamerican domesticated crops sailed east, transforming Sichuan, Italian, West African, and Indian kitchens within decades.",
        citations: ["wpTenochtitlan", "wpSpices"],
      },
      {
        id: "arc-cocoliztli-1520",
        kind: "plague",
        lenses: ["shocks"],
        from: { name: "Veracruz Landing", coords: [-96.13, 19.17] },
        to: { name: "Tenochtitlan", coords: [-99.13, 19.43] },
        yearSpan: [1520, 1521],
        label: "1520 Smallpox Pandemic (Huey Zahuatl)",
        summary:
          "Epidemic contagion struck an immunologically unexposed capital mid-siege, killing Emperor Cuitláhuac after 80 days.",
        citations: ["wpTenochtitlan"],
      },
    ],
    dynastyTree: [
      {
        id: "az-moctezuma1",
        name: "Moctezuma I Ilhuicamina",
        role: "Huey Tlatoani of Tenochtitlan",
        reignLabel: "1440–1469 CE",
        startYear: 1440,
        endYear: 1469,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Expanded Triple Alliance tribute zones and commissioned Nezahualcoyotl's great lake dike.",
        citations: ["wpTenochtitlan"],
      },
      {
        id: "az-ahuitzotl",
        name: "Ahuitzotl",
        role: "Huey Tlatoani",
        reignLabel: "1486–1502 CE",
        startYear: 1486,
        endYear: 1502,
        parentIds: ["az-moctezuma1"],
        edgeKind: "predecessor",
        blurb: "Grandson of Moctezuma I who stretched Mexica trade to Soconusco cacao groves.",
        citations: ["wpTenochtitlan"],
      },
      {
        id: "az-moctezuma2",
        name: "Moctezuma II Xocoyotzin",
        role: "Huey Tlatoani",
        reignLabel: "1502–1520 CE",
        startYear: 1502,
        endYear: 1520,
        parentIds: ["az-ahuitzotl"],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Presided over Tenochtitlan's urban apogee and botanical gardens before dying in 1520.",
        citations: ["wpTenochtitlan", "plCortes"],
      },
      {
        id: "az-cuauhtemoc",
        name: "Cuauhtémoc",
        role: "Last Independent Tlatoani",
        reignLabel: "1520–1521 CE",
        startYear: 1520,
        endYear: 1521,
        parentIds: ["az-moctezuma2"],
        edgeKind: "predecessor",
        blurb:
          "Organized lake-canoe resistance during the 1521 siege after smallpox claimed Cuitláhuac.",
        citations: ["wpTenochtitlan"],
      },
    ],
    contemporaries: [
      {
        id: "c-malintzin",
        name: "Malintzin (Doña Marina)",
        role: "Nahua Interpreter & Strategist",
        place: "Potonchán → Tenochtitlan",
        region: "americas",
        birthYear: 1500,
        deathYear: 1529,
        blurb:
          "Enslaved across Maya–Nahuatl borders as a girl, she became the indispensable multilingual broker of 1519–1521 diplomacy.",
        citations: ["wpTenochtitlan"],
      },
      {
        id: "c-krishnadeva-t",
        name: "Krishnadevaraya",
        role: "Emperor of Vijayanagara",
        place: "Hampi",
        region: "south-asia",
        birthYear: 1471,
        deathYear: 1529,
        blurb:
          "Fought Raichur (1520) and expanded Hampi's canals in the exact twelve months Tenochtitlan's causeways came under siege.",
        citations: ["wpVijayanagara"],
      },
      {
        id: "c-wangyangming",
        name: "Wang Yangming",
        role: "Ming Philosopher & General",
        place: "Nanchang / Jiangxi",
        region: "east-asia",
        birthYear: 1472,
        deathYear: 1529,
        blurb: "Formulated 'unity of knowledge and action' in Ming China in the late 1510s.",
        citations: ["wdSpine"],
      },
      {
        id: "c-leonardo-19",
        name: "Leonardo da Vinci",
        role: "Polymath & Painter",
        place: "Amboise, France",
        region: "europe",
        birthYear: 1452,
        deathYear: 1519,
        blurb:
          "Died in May 1519, six months before Tenochtitlan welcomed foreign embassies on its causeway.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-cortes-1520",
        archive: "paper-lanterns",
        title: "Second Letter of Relation · Inside the Great Bazaar of Tlatelolco",
        author: "Hernán Cortés (ed. F. A. MacNutt, 1908)",
        recipient: "Emperor Charles V",
        dateline: "30 October 1520 · Segura de la Frontera, Mexico",
        year: 1520,
        origin: { name: "Tepeaca / Tenochtitlan", coords: [-99.13, 19.43] },
        destination: { name: "Seville / Valladolid", coords: [-5.98, 37.39] },
        arcId: "arc-lake-veracruz-1519",
        excerpt: archives.cortesTenochtitlan1520,
        editorialContext:
          "Preserved in Paper Lanterns' World Correspondence archive — a hostile conqueror accidentally leaving one of the finest descriptions of Indigenous Mesoamerican urban trade.",
        citationId: "plCortes",
      },
    ],
    entities: [
      {
        id: "e-chinampas",
        kind: "artifact",
        facet: "daily-life",
        name: "Chinampas & Maize-Chili-Amaranth Gardens",
        subtitle: "Anchored lakebed polyculture feeding 200,000+ people",
        dateLabel: "c. 1350–1521 CE",
        region: "americas",
        coords: [-99.1, 19.26],
        shortBlurb:
          "Willow-rooted island beds yielded multiple harvests a year with recycled canal mud fertilizer.",
        longBlurb:
          "Separating saline Lake Texcoco from sweet spring waters behind the Dike of Nezahualcoyotl turned marshland into one of early modern Earth's most productive agricultural engines.",
        ...optMedia("media", media.valleMexico),
        citations: ["wpTenochtitlan"],
      },
      {
        id: "e-tlatelolco-plaza",
        kind: "event",
        facet: "earth",
        name: "The 1520 Epidemic & Island Siege",
        subtitle: "Pathogens and Indigenous alliances converge on Lake Texcoco",
        dateLabel: "1520–1521 CE",
        region: "americas",
        coords: [-99.13, 19.43],
        shortBlurb:
          "Tens of thousands perished in the first smallpox outbreak while Tlaxcalan–Spanish brigantines cut the lake dikes.",
        longBlurb:
          "European firearms alone did not topple Tenochtitlan: Indigenous Tlaxcalan allies numbering tens of thousands plus catastrophic Old World viruses determined the siege.",
        ...optMedia("media", media.iximche),
        citations: ["wpTenochtitlan", "plCortes"],
      },
      {
        id: "e-cortes-dispatch",
        kind: "person",
        facet: "voices",
        name: "Cortés & Charles V Printed Letters",
        subtitle: "First Atlantic dispatches circulating in Seville & Nuremberg",
        dateLabel: "1520–1524 CE",
        region: "americas",
        coords: [-99.13, 19.43],
        shortBlurb:
          "Firsthand letters printed in Nuremberg alongside woodcut maps of the island city of Tenochtitlan.",
        longBlurb:
          "Within four years of writing in Tepeaca, Latin translations of Cortés's urban map were admired by Albrecht Dürer and Renaissance readers across Europe.",
        ...optMedia("media", media.cortes),
        citations: ["plCortes"],
      },
    ],
    relatedCards: [],
    sources: collectSources([
      "plCortes",
      "wpTenochtitlan",
      "wpSpices",
      "wpVijayanagara",
      "cliopatria",
      "wdSpine",
    ]),
  };
}

export function buildSeedBeacons(): StoryBeacon[] {
  return [
    {
      id: "b-muziris-60",
      title: "Muziris & the Red Sea Pepper Fleet",
      placeLabel: "Muziris, Kerala",
      hook: "Alexandrian ships rode July monsoon winds directly to Kerala for black pepper and silk.",
      year: 60,
      yearSpan: [1, 120],
      lenses: ["routes", "voices"],
      region: "south-asia",
      coords: [76.21, 10.16],
      dossierSlug: "muziris-red-sea-60",
      citations: ["akPeriplus", "wpMuziris"],
    },
    {
      id: "b-bantam-1607",
      title: "Monsoon Letters & Spice Factors at Bantam",
      placeLabel: "Bantam, Java",
      hook: "Read Gabriel Towerson's 1607 EIC dispatch tracking Banda mace, Chinese silk, and Siamese envoys.",
      year: 1607,
      yearSpan: [1600, 1620],
      lenses: ["voices", "routes"],
      region: "southeast-asia-oceania",
      coords: [106.15, -6.04],
      dossierSlug: "indian-ocean-1607",
      citations: ["plEic1"],
    },
    {
      id: "b-aceh-1603",
      title: "King of Aceh's Charter to Elizabeth I",
      placeLabel: "Aceh, Sumatra",
      hook: "Equal sovereign treaty granting English sailors customs-free trade in Sumatra.",
      year: 1603,
      yearSpan: [1600, 1620],
      lenses: ["voices", "peoples"],
      region: "southeast-asia-oceania",
      coords: [95.32, 5.55],
      dossierSlug: "indian-ocean-1607",
      citations: ["plEic1"],
    },
    {
      id: "b-mughal-surat",
      title: "Mughal Hybrid Statecraft & Surat Trade",
      placeLabel: "Surat / Agra",
      hook: "Project Akshara reveals how Persian, Egyptian, and village panchayat rules fused under Nur Jahan & Jahangir.",
      year: 1607,
      yearSpan: [1556, 1707],
      lenses: ["peoples", "routes"],
      region: "south-asia",
      coords: [72.83, 21.17],
      dossierSlug: "indian-ocean-1607",
      citations: ["akMughal"],
    },
    {
      id: "b-hampi-1520",
      title: "Vijayanagara: Granite Metropolis & Warhorses",
      placeLabel: "Hampi, Karnataka",
      hook: "Krishnadevaraya's capital bought Persian Gulf horses via Goa while patronizing Telugu epics.",
      year: 1520,
      yearSpan: [1500, 1550],
      lenses: ["peoples", "routes", "craft"],
      region: "south-asia",
      coords: [76.46, 15.335],
      dossierSlug: "vijayanagara-1520",
      citations: ["wpVijayanagara"],
    },
    {
      id: "b-tenochtitlan-1519",
      title: "Tenochtitlan & the Tlatelolco Market",
      placeLabel: "Tenochtitlan, Mexico",
      hook: "200,000+ residents fed by floating lake gardens, linking Mesoamerica to the Chili Pepper Plot.",
      year: 1519,
      yearSpan: [1495, 1530],
      lenses: ["routes", "shocks", "voices"],
      region: "americas",
      coords: [-99.13, 19.43],
      dossierSlug: "tenochtitlan-1519",
      citations: ["plCortes", "wpTenochtitlan"],
    },
    {
      id: "b-copernicus-1543",
      title: "Copernicus & Vesalius Print in 1543",
      placeLabel: "Nuremberg / Basel",
      hook: "Twin 1543 books dethroned Earth from the cosmos and rewrote human anatomy.",
      year: 1543,
      yearSpan: [1535, 1555],
      lenses: ["craft"],
      region: "europe",
      coords: [11.08, 49.45],
      dossierSlug: "year-1543",
      citations: ["wp1543"],
    },
    {
      id: "b-tanegashima-1543",
      title: "Gunpowder Lands on Tanegashima",
      placeLabel: "Tanegashima, Japan",
      hook: "A Chinese junk blown off course brought Portuguese matchlocks into Japanese smithies.",
      year: 1543,
      yearSpan: [1540, 1565],
      lenses: ["routes", "craft"],
      region: "east-asia",
      coords: [130.98, 30.6],
      dossierSlug: "year-1543",
      citations: ["wp1543"],
    },
    {
      id: "b-wayna-daga-1543",
      title: "Clash at Wayna Daga Near Lake Tana",
      placeLabel: "Lake Tana, Ethiopia",
      hook: "Empress Seble Wongel's Solomonic forces and Portuguese gunners turned the war near Lake Tana.",
      year: 1543,
      yearSpan: [1540, 1555],
      lenses: ["shocks", "peoples"],
      region: "africa",
      coords: [37.5, 11.8],
      dossierSlug: "year-1543",
      citations: ["wp1543"],
    },
    {
      id: "b-constantinople-1425",
      title: "Constantinople Between Timur & Cannon",
      placeLabel: "Constantinople",
      hook: "Timur's 1402 victory at Ankara bought Byzantium 50 years while Greek manuscripts sailed west.",
      year: 1425,
      yearSpan: [1401, 1453],
      lenses: ["shocks", "beliefs", "craft"],
      region: "west-asia-north-africa",
      coords: [28.98, 41.01],
      dossierSlug: "constantinople-1425",
      citations: ["wpConstantinople"],
    },
    {
      id: "b-timbuktu-1325",
      title: "Timbuktu & Mansa Musa's Gold Wave",
      placeLabel: "Timbuktu, Mali",
      hook: "Trans-Saharan salt, gold, and Sankore manuscripts made West Africa unmissable on world maps.",
      year: 1325,
      yearSpan: [1300, 1355],
      lenses: ["beliefs", "routes", "craft"],
      region: "africa",
      coords: [-3.01, 16.77],
      dossierSlug: "timbuktu-1325",
      citations: ["wpTimbuktu"],
    },
    {
      id: "b-cambridge-1692",
      title: "Newton Writes Bentley on Infinite Gravity",
      placeLabel: "Cambridge, England",
      hook: "Read Isaac Newton's December 1692 letter verbatim in both 1692 print and modern spelling.",
      year: 1692,
      yearSpan: [1685, 1705],
      lenses: ["voices", "craft"],
      region: "europe",
      coords: [0.12, 52.21],
      dossierSlug: "cambridge-1692",
      citations: ["plNewton"],
    },
  ];
}

const BRIDGE_WHY: Record<string, Record<string, string>> = {
  "indian-ocean-1607": {
    "vijayanagara-1520":
      "Gujarat cloth, Hormuz horses & Deccan ports forged the pre-EIC Indian Ocean network",
    "muziris-red-sea-60":
      "Follow this exact spice corridor 1,550 years earlier when Roman gold bought Malabar pepper",
    "cambridge-1692":
      "Aurangzeb's late-17th c. Mughal court overlapped Newton's letters inside Paper Lanterns",
  },
  "vijayanagara-1520": {
    "tenochtitlan-1519":
      "Same decade on opposite oceans: twin granite and lake-island metropolises at peak scale",
    "indian-ocean-1607":
      "Track what happened to Indian Ocean spice ports two generations after Talikota (1565)",
    "year-1543":
      "Mid-century court succession unfolded alongside the 1543 Ethiopian and Japanese gunpowder shifts",
  },
  "year-1543": {
    "tenochtitlan-1519":
      "Castilian conquest and Columbian crops still reverberated into 1543 Nuremberg and Edo",
    "vijayanagara-1520":
      "Rama Raya's faction consolidated at Hampi in 1542–43 just as Goa musketeers sailed to Ethiopia",
    "constantinople-1425":
      "Greek astronomical manuscripts carried west before 1453 laid foundations for Copernicus's 1543 print",
  },
  "constantinople-1425": {
    "year-1543":
      "Trace the rescued Greek texts from Constantinople into Nuremberg & Basel printing presses",
    "timbuktu-1325":
      "A century after Mansa Musa, Eurasian–African gold and manuscript cities traded across seas",
    "muziris-red-sea-60":
      "Earlier Roman-Byzantine East Mediterranean routes connected Alexandria straight to India",
  },
  "timbuktu-1325": {
    "constantinople-1425":
      "Mamluk Egypt and Mediterranean mints ran on West African gold reaching Cairo",
    "muziris-red-sea-60":
      "Compare medieval trans-Saharan caravans with ancient Red Sea monsoon shipping",
    "indian-ocean-1607":
      "See how later Afro-Indian statesmen like Malik Ambar reshaped Deccan history across oceans",
  },
  "cambridge-1692": {
    "year-1543":
      "Walk back 149 years from Newton's gravity letters to Copernicus's heliocentric revolution",
    "indian-ocean-1607":
      "Compare London's EIC postmark dispatches (1607) with Royal Society mail in the same century",
    "muziris-red-sea-60":
      "How did Indian arithmetic (Zero) make Newton's infinite-space physics possible?",
  },
  "muziris-red-sea-60": {
    "indian-ocean-1607":
      "Fast-forward 1,550 years to Bantam and Surat using the exact same July monsoon winds",
    "vijayanagara-1520":
      "Fourteen centuries later, South Indian kingdoms still wired inland empires into Indian Ocean trade",
    "tenochtitlan-1519":
      "Compare Muziris's Black Pepper globalization with Mesoamerica's Chili & Cacao exchange",
  },
  "tenochtitlan-1519": {
    "vijayanagara-1520":
      "Simultaneous urban wonders: compare 1519 Lake Texcoco causeways with 1520 Hampi canals",
    "indian-ocean-1607":
      "Silver extracted from Spanish America financed the very Bantam spice cargos of 1607",
    "year-1543":
      "Within twenty-four years of 1519, American crops and bullion were reshaping Eurasia",
  },
};

export function attachBridgeCards(dossiers: Dossier[]): void {
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));
  for (const dossier of dossiers) {
    const reasons = BRIDGE_WHY[dossier.slug] ?? {};
    const cards: BridgeCard[] = [];
    for (const [targetSlug, whyRelated] of Object.entries(reasons)) {
      const target = bySlug.get(targetSlug);
      if (!target) continue;
      cards.push({
        slug: target.slug,
        title: target.title,
        subtitle: target.subtitle,
        eraLabel: target.eraLabel,
        focalYear: target.focalYear,
        region: target.region,
        whyRelated,
      });
    }
    dossier.relatedCards = cards;
  }
}

export function tagGlobalArcsWithSlug(dossiers: readonly Dossier[]): ConnectionArc[] {
  return dossiers.flatMap((d) =>
    d.connections.map((arc) => ({ ...arc, dossierSlug: arc.dossierSlug ?? d.slug })),
  );
}

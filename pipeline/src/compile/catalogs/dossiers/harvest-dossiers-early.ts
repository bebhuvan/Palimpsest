import type { Dossier } from "@palimpsest/schema";
import { collectSources, type makeMediaHelper, optMedia } from "../../seed-sources.ts";

type MediaFn = ReturnType<typeof makeMediaHelper>;

async function buildRyukyuDossier(m: MediaFn): Promise<Dossier> {
  const [imgShoShin, imgShuri, imgCanal, imgYuQian, imgYingzong, imgGutenberg] = await Promise.all([
    m("File:King Sho Shin.jpg", "King Shō Shin portrait of the Second Shō Dynasty"),
    m("File:Naha Shuri Castle51s3s4200.jpg", "Shuri Castle, royal seat of the Ryukyu Kingdom"),
    m("File:大運河.png", "China's Grand Canal hydraulic grain artery"),
    m("File:Yu Qian.jpg", "Yu Qian, Ming Minister of War who defended Beijing in 1449"),
    m("File:明英宗.jpg", "Emperor Yingzong of Ming"),
    m("File:Gutenberg.jpg", "Johannes Gutenberg portrait"),
  ]);

  return {
    schemaVersion: 1,
    slug: "ryukyu-ming-1453",
    kind: "place",
    title: "Shuri & Naha: The Ryukyu–Ming Maritime Web (1453)",
    subtitle:
      "How a coral island kingdom carried Malacca pepper, Siamese sappanwood, and Japanese sulfur between Ming Beijing, Korea, and Java",
    eraLabel: "First Shō Dynasty & Jingtai Ming · 1429–1470 CE",
    focalYear: 1453,
    yearSpan: [1429, 1470],
    region: "east-asia",
    coords: [127.68, 26.21],
    zoom: 4.0,
    historianIntro: {
      headline:
        "Between the Zheng He voyages and European arrival, Okinawa stood at the crossroads of East and Southeast Asian navigation.",
      paragraphs: [
        "When the Ming court restricted private overseas voyages in the 1430s, the newly unified Ryukyu Kingdom at Shuri turned geopolitical constraint into extraordinary commercial leverage. Licensed Ryukyu junks sailed seamlessly between Naha, Fuzhou, Ayutthaya, Palembang, and Malacca—exchanging Okinawan sulfur and Japanese silver or swords for Southeast Asian pepper, sappanwood dye, and Ming porcelain.",
        "Inside China itself around 1453, Beijing's survival depended on grain barges climbing the Grand Canal while Minister Yu Qian rebuilt northern defenses after the Tumu Crisis of 1449, even as catastrophic 1453 Yellow River floods tore across the North China Plain.",
      ],
      watchFor: [
        "King Shō Taikyū's 1458 Bridge of Nations Bell in Shuri explicitly describes Ryukyu as the 'ferry across myriad nations' linking China, Korea, Japan, and the Southern Seas.",
        "Ryukyu's diplomatic chancery in Kuninda preserved bilingual Chinese–Ryukyuan shipping dispatches (Rekidai Hōan) across centuries.",
      ],
      citations: ["wdSpine", "wpMulti", "cliopatria"],
    },
    connections: [
      {
        id: "arc-ryukyu-fuzhou-1453",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Naha & Shuri (Ryukyu)", coords: [127.68, 26.21] },
        to: { name: "Quanzhou & Fuzhou (Ming)", coords: [119.3, 26.07] },
        yearSpan: [1429, 1470],
        label: "Licensed Tribute & Kuninda Scholar Missions",
        summary:
          "Official Ryukyu sea junks brought volcanic sulfur and bred horses while importing silk damask, copper cash, and ceramic bowls.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-ryukyu-malacca-1453",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Naha Harbor", coords: [127.68, 26.21] },
        to: { name: "Malacca Sultanate", coords: [102.25, 2.19] },
        yearSpan: [1429, 1470],
        label: "Malacca & Ayutthaya Pepper–Porcelain Shuttle",
        summary:
          "Ryukyuan navigators loaded red sappanwood and black pepper in Southeast Asia to supply Ming, Joseon, and Ashikaga ports.",
        citations: ["wdSpine", "wpMulti"],
      },
      {
        id: "arc-grand-canal-1453",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: { name: "Hangzhou & Suzhou", coords: [120.15, 30.27] },
        to: { name: "Beijing", coords: [116.4, 39.9] },
        yearSpan: [1429, 1470],
        label: "Grand Canal Tax-Grain Lifeblood",
        summary:
          "Millions of dan of southern rice ascended lock gates across Shandong—threatened repeatedly by the 1453 Yellow River avulsions.",
        dossierSlug: "beijing-grand-canal-1449",
        citations: ["wdSpine"],
      },
      {
        id: "arc-tumu-1449",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: { name: "Oirat Steppe (Esen Taishi)", coords: [106.9, 47.9] },
        to: { name: "Tumu Fortress (Hebei)", coords: [115.61, 40.37] },
        yearSpan: [1449, 1450],
        label: "1449 Tumu Crisis & Yu Qian's Defense of Beijing",
        summary:
          "After Oirat cavalry captured Emperor Yingzong at Tumu, Yu Qian refused court flight south and held Beijing's gates.",
        dossierSlug: "beijing-grand-canal-1449",
        citations: ["wdSpine", "wpMulti"],
      },
    ],
    dynastyTree: [
      {
        id: "ryu-hashi",
        name: "Shō Hashi",
        role: "Unifier of Ryukyu",
        reignLabel: "r. 1422–1439",
        startYear: 1422,
        endYear: 1439,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Merged Hokuzan, Chūzan, and Nanzan into the unified Ryukyu Kingdom centered at Shuri.",
        citations: ["wdSpine"],
      },
      {
        id: "ryu-taikyu",
        name: "Shō Taikyū",
        role: "King of Ryukyu",
        reignLabel: "r. 1454–1460",
        startYear: 1454,
        endYear: 1460,
        parentIds: ["ryu-hashi"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Cast the 1458 Bridge of Nations Bell proclaiming Ryukyu's maritime brotherhood across East Asia and Malacca.",
        citations: ["wdSpine"],
      },
      {
        id: "ryu-en",
        name: "Shō En (Kanemaru)",
        role: "Founder, Second Shō Dynasty",
        reignLabel: "r. 1469–1476",
        startYear: 1469,
        endYear: 1476,
        parentIds: ["ryu-taikyu"],
        edgeKind: "usurper",
        blurb:
          "Harbor customs official who navigated succession upheaval to inaugurate the Second Shō royal house.",
        citations: ["wdSpine"],
      },
      {
        id: "ryu-shin",
        name: "Shō Shin",
        role: "Golden-Age King of Ryukyu",
        reignLabel: "r. 1477–1526",
        startYear: 1477,
        endYear: 1526,
        parentIds: ["ryu-en"],
        edgeKind: "parent",
        ...optMedia("portrait", imgShoShin),
        blurb:
          "Built Shuri's stone causeways and institutionalized the kingdom's classic Southeast Asian commerce.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-yuqian-1453",
        name: "Yu Qian",
        role: "Ming Minister of War",
        place: "Beijing & Hangzhou",
        region: "east-asia",
        birthYear: 1398,
        deathYear: 1457,
        ...optMedia("portrait", imgYuQian),
        blurb:
          "Organized Beijing's defense after 1449 and stabilized Grand Canal grain deliveries against northern raids.",
        citations: ["wdSpine"],
      },
      {
        id: "c-esen-1453",
        name: "Esen Taishi",
        role: "Oirat Mongol Leader",
        place: "Mongolian Steppe",
        region: "central-asia-steppe",
        birthYear: 1407,
        deathYear: 1454,
        blurb:
          "Commanded Oirat confederate cavalry from Hami to Beijing's northern frontier until 1454.",
        citations: ["wdSpine"],
      },
      {
        id: "c-gutenberg-ryu",
        name: "Johannes Gutenberg",
        role: "Movable-Type Printer",
        place: "Mainz, Rhineland",
        region: "europe",
        birthYear: 1400,
        deathYear: 1468,
        ...optMedia("portrait", imgGutenberg),
        blurb:
          "Casting oil-inked Latin lead type in Mainz centuries after East Asia had pioneered woodblock and metal type.",
        citations: ["wdSpine"],
      },
      {
        id: "c-samarqandi-ryu",
        name: "Abd al-Razzaq Samarqandi",
        role: "Timurid Chronicler & Envoy",
        place: "Herat",
        region: "central-asia-steppe",
        birthYear: 1413,
        deathYear: 1482,
        blurb:
          "Penning his Matla al-Sa'dayn world chronicle connecting Herat, Hormuz, and Vijayanagara ports.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-ryukyu-shuri",
        kind: "artifact",
        facet: "exchange",
        name: "Ryukyu Kingdom & the Bridge of Nations",
        subtitle: "Sovereign island entrepôt at Shuri",
        dateLabel: "1429–1470 CE",
        region: "east-asia",
        shortBlurb:
          "Ryukyuan merchant mariners turned an island archipelago into East Asia's premier maritime broker.",
        longBlurb:
          "Anchored at Naha's deep lagoon and diplomatic village of Kuninda, the Ryukyu Kingdom dispatched more tribute-trade fleets to Ming Fuzhou than any other neighbor while sustaining direct voyages to Palembang, Siam, and Java.",
        coords: [127.68, 26.21],
        ...optMedia("media", imgShuri),
        entitySlug: "ryukyu-kingdom",
        citations: ["wdSpine"],
      },
      {
        id: "e-grand-canal-1453",
        kind: "artifact",
        facet: "craft",
        name: "The Grand Canal & 1453 Flood Relief",
        subtitle: "1,700 km freshwater infrastructure",
        dateLabel: "1411–1453 CE",
        region: "east-asia",
        shortBlurb:
          "Over 100,000 laborers worked yearly along Shandong's lock gates to keep grain moving northward.",
        longBlurb:
          "When Yellow River overflows shattered dikes around Zhangqiu in 1453, Ming engineers led by Xu Youzhen built masonry sluices to salvage grain barges needed for Beijing.",
        coords: [116.3, 35.4],
        ...optMedia("media", imgCanal),
        entitySlug: "grand-canal-china",
        citations: ["wdSpine"],
      },
      {
        id: "e-tumu-yingzong",
        kind: "event",
        facet: "conflict",
        name: "Tumu Crisis & Jingtai Regency",
        subtitle: "Ming frontier rupture (1449–1457)",
        dateLabel: "1449–1457 CE",
        region: "east-asia",
        shortBlurb:
          "Emperor Yingzong's capture transformed Ming steppe diplomacy and fortress engineering.",
        longBlurb:
          "Following the capture of Emperor Yingzong by Esen Taishi, Beijing's military reconstruction laid foundations for later stone border walls across Hebei and Shanxi.",
        coords: [115.61, 40.37],
        qid: "Q1196236",
        ...optMedia("media", imgYingzong),
        citations: ["wdSpine"],
      },
    ],
    archivalTable: {
      title: "Ryukyu Maritime Entrepôt Nodes (c. 1429–1470)",
      subtitle: "Verified Rekidai Hōan & regional shipping partners",
      columns: ["Port / State", "Exports Carried North", "Imports Carried South"],
      rows: [
        [
          "Fuzhou / Quanzhou (Ming)",
          "Sulfur, copper, Southeast pepper",
          "Blue-and-white porcelain, raw silk, coin",
        ],
        [
          "Malacca & Ayutthaya",
          "Ming ceramics, Japanese swords",
          "Black pepper, sappanwood, tin, aromatics",
        ],
        [
          "Busan / Joseon & Kyoto",
          "Sappanwood, pepper, ginger",
          "Buddhist Tripitaka sutras, ginseng, blades",
        ],
      ],
      citationId: "wdSpine",
    },
    relatedCards: [],
    sources: collectSources(["wdSpine", "wpMulti", "cliopatria"]),
  };
}

async function buildSamarkandDossier(m: MediaFn): Promise<Dossier> {
  const [imgTimur, imgObservatory, imgNikitin] = await Promise.all([
    m(
      "File:Timur seated (earliest known portrait), Timurid genealogy, 1405-1409, Samarkand (TSMK, H2152).jpg",
      "Timur portrait, Samarkand Timurid genealogy",
    ),
    m("File:Taqi al din.jpg", "Islamic observatory astronomers and astrolabe instruments"),
    m(
      "File:RR5110-0019R 525 лет путешествию Афанасия Никитина в Индию.gif",
      "Route map of Afanasy Nikitin's 1468–1474 journey from Tver across Iran to Bidar",
    ),
  ]);

  return {
    schemaVersion: 1,
    slug: "samarkand-herat-1445",
    kind: "place",
    title: "Samarkand & Herat: Observatories & Silk Road Embassies (1445)",
    subtitle:
      "How Timurid astronomers, female architectural patrons, and Persian–Russian travelers linked Central Asia with Hampi, Ming Beijing, and Istanbul",
    eraLabel: "Timurid Renaissance · 1405–1475 CE",
    focalYear: 1445,
    yearSpan: [1405, 1475],
    region: "central-asia-steppe",
    coords: [66.96, 39.65],
    zoom: 4.1,
    historianIntro: {
      headline:
        "Mid-15th-century Samarkand calculated star coordinates to the arc-minute while Herat dispatched envoys straight into Deccan India and China.",
      paragraphs: [
        "Far from closing down overland Afro-Eurasia, the Timurid workshops of Samarkand and Herat ran a transcontinental knowledge exchange between 1405 and 1475. At Samarkand's giant marble sextant, Ulugh Beg, Qadi Zada al-Rumi, al-Kashi, and young Ali Qushji compiled the Zij-i Sultani star catalogue of nearly a thousand stars and refined sine tables to sixteen decimal places.",
        "Simultaneously, diplomatic and mercantile itineraries knit Samarkand and Herat directly to neighboring worlds: Gawhar Shad financed Herat and Mashhad's azure-tiled complexes, Abd al-Razzaq Samarqandi sailed from Hormuz to Vijayanagara in 1442–1444, Ali Qushji migrated in 1472 to teach mathematics in Ottoman Istanbul, and Tver merchant Afanasy Nikitin crossed Shirvan, Hormuz, and Bidar leaving his multilingual diary A Journey Beyond the Three Seas.",
      ],
      watchFor: [
        "When Tycho Brahe and Johannes Hevelius compared European star charts a century later, Samarkand's Zij-i Sultani remained a crucial empirical benchmark.",
        "Abd al-Razzaq Samarqandi's eyewitness chapters on Calicut and Hampi corroborate Italian, Sanskrit, and Portuguese descriptions of 15th-century South India.",
      ],
      citations: ["wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-herat-hampi-1443",
        kind: "diplomacy",
        lenses: ["routes", "voices"],
        from: { name: "Herat (Timurid Capital)", coords: [62.2, 34.34] },
        to: { name: "Hampi / Calicut (Vijayanagara)", coords: [76.46, 15.33] },
        yearSpan: [1442, 1444],
        label: "Abd al-Razzaq Samarqandi's Indian Ocean Embassy",
        summary:
          "Voyaged down the Strait of Hormuz on monsoon ships to witness Calicut's port customs and Hampi's walled bazaar avenues.",
        dossierSlug: "calicut-muscat-kamal-1495",
        citations: ["wdSpine"],
      },
      {
        id: "arc-samarkand-istanbul-1472",
        kind: "script",
        lenses: ["craft", "voices"],
        from: { name: "Samarkand Observatory", coords: [66.96, 39.65] },
        to: { name: "Ottoman Istanbul", coords: [28.98, 41.01] },
        yearSpan: [1449, 1474],
        label: "Ali Qushji Carries Samarkand Astronomy West",
        summary:
          "Discussed planetary earth rotation and taught mathematical astronomy at Mehmed II's Sahn-i Seman madrasa in Istanbul.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-tver-bidar-1470",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Tver / Caspian Sea", coords: [35.9, 56.86] },
        to: { name: "Bidar & Dabhol (Bahmani Deccan)", coords: [77.52, 17.91] },
        yearSpan: [1468, 1474],
        label: "Afanasy Nikitin Beyond the Three Seas",
        summary:
          "Wrote a trilingual Russian–Turkic–Persian travelogue recording horse prices, Hindu shrines, and Bahmani nobility.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-herat-beijing-1420",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Herat & Samarkand", coords: [66.96, 39.65] },
        to: { name: "Ming Beijing", coords: [116.4, 39.9] },
        yearSpan: [1419, 1422],
        label: "Shah Rukh's Embassy Diary Across the Gobi",
        summary:
          "Painter Ghiyath al-Din Naqqash recorded caravanserais, post stations, and silk reception halls from Transoxiana to Beijing.",
        dossierSlug: "beijing-grand-canal-1449",
        citations: ["wdSpine"],
      },
    ],
    dynastyTree: [
      {
        id: "tm-timur",
        name: "Timur (Tamerlane)",
        role: "Founder of the Timurid Empire",
        reignLabel: "r. 1370–1405",
        startYear: 1370,
        endYear: 1405,
        parentIds: [],
        edgeKind: "parent",
        ...optMedia("portrait", imgTimur),
        blurb:
          "Assembled artisans from Delhi, Damascus, and Shiraz at Samarkand; ancestor of both Ulugh Beg and Mughal founder Babur.",
        citations: ["wdSpine"],
      },
      {
        id: "tm-shahrukh",
        name: "Shah Rukh & Gawhar Shad",
        role: "Sovereign & Royal Patron at Herat",
        reignLabel: "r. 1405–1447",
        startYear: 1405,
        endYear: 1447,
        parentIds: ["tm-timur"],
        edgeKind: "parent",
        blurb:
          "Shifted cultural patronage to Herat and maintained diplomatic correspondence with Ming Beijing and Mamluk Cairo.",
        citations: ["wdSpine"],
      },
      {
        id: "tm-ulugh",
        name: "Ulugh Beg",
        role: "Astronomer-Sultan of Samarkand",
        reignLabel: "r. 1409–1449",
        startYear: 1409,
        endYear: 1449,
        parentIds: ["tm-shahrukh"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Built Samarkand's madrasa and observatory, directing empirical planetary measurements until 1449.",
        citations: ["wdSpine"],
      },
      {
        id: "tm-abusaid",
        name: "Abu Sa'id Mirza",
        role: "Timurid Ruler & Babur's Grandfather",
        reignLabel: "r. 1451–1469",
        startYear: 1451,
        endYear: 1469,
        parentIds: ["tm-timur"],
        edgeKind: "predecessor",
        blurb:
          "Paternal grandfather of Babur; reunified Transoxiana and Khurasan before the Timurids' later Kabul–Delhi chapter.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-qushji",
        name: "Ali Qushji",
        role: "Astronomer & Mathematician",
        place: "Samarkand → Tabriz → Istanbul",
        region: "central-asia-steppe",
        birthYear: 1403,
        deathYear: 1474,
        blurb:
          "Co-completed Ulugh Beg's astronomical tables and wrote treatises proposing observational criteria independent of Aristotle.",
        citations: ["wdSpine"],
      },
      {
        id: "c-gawhar",
        name: "Gawhar Shad",
        role: "Architect-Patron & Stateswoman",
        place: "Herat & Mashhad",
        region: "central-asia-steppe",
        birthYear: 1378,
        deathYear: 1457,
        blurb:
          "Sponsored the Goharshad Mosque in Mashhad and Herat's Musalla complex while directing Timurid court diplomacy.",
        citations: ["wdSpine"],
      },
      {
        id: "c-samarqandi",
        name: "Abd al-Razzaq Samarqandi",
        role: "Ambassador & Historian",
        place: "Herat ↔ Calicut & Hampi",
        region: "south-asia",
        birthYear: 1413,
        deathYear: 1482,
        blurb:
          "Authored an eyewitness Persian chronicle of his 1442–1444 voyage into South India's courts and spice harbors.",
        citations: ["wdSpine"],
      },
      {
        id: "c-nikitin",
        name: "Afanasy Nikitin",
        role: "Tver Horse Merchant",
        place: "Tver → Hormuz → Bidar",
        region: "europe",
        birthYear: 1433,
        deathYear: 1475,
        blurb:
          "Documented Afro-Eurasian routes from the Volga to the Deccan twenty-five years before Vasco da Gama.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-ali-qushji-card",
        kind: "person",
        facet: "craft",
        name: "Ali Qushji & Samarkand Trigonometry",
        subtitle: "Bridge from Timurid observatory to Istanbul",
        dateLabel: "1403–1474 CE",
        region: "central-asia-steppe",
        shortBlurb:
          "Astronomer who defended empirical star observation over speculative philosophy across Samarkand and Istanbul.",
        longBlurb:
          "After Ulugh Beg's death, Ali Qushji guarded the Zij-i Sultani manuscripts and carried Timurid mathematical astronomy directly into Ottoman higher education.",
        coords: [66.96, 39.65],
        ...optMedia("media", imgObservatory),
        entitySlug: "ali-qushji",
        citations: ["wdSpine"],
      },
      {
        id: "e-nikitin-card",
        kind: "work",
        facet: "exchange",
        name: "Nikitin's Journey Beyond Three Seas",
        subtitle: "15th-century Volga-to-Deccan travelogue",
        dateLabel: "1468–1474 CE",
        region: "south-asia",
        shortBlurb:
          "Written in mixed Church Slavonic, Turkic, and Persian by a Russian trader wintering in India.",
        longBlurb:
          "Crossing the Caspian Sea, Iranian deserts, and Arabian Sea aboard Arab dhow vessels, Nikitin traded stallions in Bidar and recorded Vijayanagara–Bahmani politics firsthand.",
        coords: [77.52, 17.91],
        ...optMedia("media", imgNikitin),
        entitySlug: "afanasy-nikitin",
        citations: ["wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wdSpine", "cliopatria"]),
  };
}

async function buildCairoMamlukDossier(m: MediaFn): Promise<Dossier> {
  const [imgMamlukMap, imgCitadel, imgDinar, imgGutenberg] = await Promise.all([
    m(
      "File:دولة مصر والشام في عصر المماليك.jpg",
      "Mamluk Sultanate extent across Egypt, Levant and Hejaz",
    ),
    m(
      "File:Flickr - HuTect ShOts - Citadel of Salah El.Din and Masjid Muhammad Ali قلعة صلاح الدين الأيوبي ومسجد محمد علي - Cairo - Egypt - 17 04 2010 (4).jpg",
      "Cairo Citadel overlooking the Nile valley",
    ),
    m("File:Gold dinar of Jaqmaq.jpg", "Ashrafi gold dinar struck under Burji Mamluk Cairo"),
    m("File:Gutenberg.jpg", "Johannes Gutenberg portrait"),
  ]);

  return {
    schemaVersion: 1,
    slug: "cairo-mamluk-1450",
    kind: "place",
    title: "Mamluk Cairo: Gold Dinars, Red Sea Pepper & Scholarly Courts (1450)",
    subtitle:
      "Why Venice, Mali caravans, and Calicut pepper captains all met at Cairo Citadel forty-eight years before Vasco da Gama",
    eraLabel: "Burji Mamluk Sultanate · 1422–1470 CE",
    focalYear: 1450,
    yearSpan: [1422, 1470],
    region: "west-asia-north-africa",
    coords: [31.26, 30.03],
    zoom: 4.2,
    historianIntro: {
      headline:
        "Before Atlantic routes bypassed Egypt, Cairo Citadel taxed and coined the vital hinge between West African gold and Indian Ocean pepper.",
      paragraphs: [
        "Around 1450 under Sultan Jaqmaq, Mamluk Cairo operated an interconnected tri-continental fiscal machine. Trans-Saharan caravans departing Timbuktu and Djenné poured alluvial gold north into Cairo's mints, which struck the celebrated Ashrafi gold dinar explicitly calibrated to rival the Venetian gold ducat.",
        "Eastward through Quseir and Tor to Jeddah, fleets from Calicut and Aden discharged Malabar black pepper, Sri Lankan cinnamon, and Chinese porcelain for Alexandria's European buyers—while inside Cairo itself historians Al-Maqrizi and Ibn Taghribirdi and women scholars of Hadith transformed the city into the Arabic-speaking world's intellectual archive.",
      ],
      watchFor: [
        "Sultan Barsbay's 1428 royal pepper monopoly reshaped prices in Venice and Florence overnight.",
        "Mamluk diplomatic correspondence in the 1440s–1450s carefully monitored both Timurid Herat to the east and Ethiopian highlands to the south.",
      ],
      citations: ["wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-calicut-cairo-1450",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Calicut & Aden", coords: [45.03, 12.79] },
        to: { name: "Jeddah → Suez → Cairo", coords: [31.26, 30.03] },
        yearSpan: [1422, 1470],
        label: "Karimi & Imperial Red Sea Pepper Conduit",
        summary:
          "Over 1,000 tons of Malabar pepper annually sailed up the Red Sea and crossed Egypt's desert caravan tracks to Alexandria.",
        dossierSlug: "kerala-mathematics-malabar-1530",
        citations: ["wdSpine"],
      },
      {
        id: "arc-mali-cairo-1450",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Timbuktu & Sahel Goldfields", coords: [-3.01, 16.77] },
        to: { name: "Cairo Mint (Ashrafi Dinar)", coords: [31.26, 30.03] },
        yearSpan: [1422, 1470],
        label: "West African Bullion Sustaining Mediterranean Coin",
        summary:
          "Trans-Saharan camel caravans replenished the bullion backing Cairo's Ashrafi dinar after Sultan Barsbay's 1425 currency reform.",
        dossierSlug: "timbuktu-1325",
        citations: ["wdSpine"],
      },
      {
        id: "arc-alexandria-venice-1450",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: { name: "Alexandria Funduqs", coords: [29.92, 31.2] },
        to: { name: "Venice Arsenal & Rialto", coords: [12.33, 45.44] },
        yearSpan: [1422, 1470],
        label: "Alexandria Spice Galleys (Venice's Richest Muda)",
        summary:
          "Venetian galleys traded woolen cloth, silver, and copper coins for Mamluk-taxed Indian spices and Syrian cotton.",
        citations: ["wdSpine"],
      },
    ],
    dynastyTree: [
      {
        id: "mam-barsbay",
        name: "Sultan Barsbay",
        role: "Burji Mamluk Sultan",
        reignLabel: "r. 1422–1438",
        startYear: 1422,
        endYear: 1438,
        parentIds: [],
        edgeKind: "predecessor",
        blurb:
          "Minted the Ashrafi gold dinar (1425), subjugated Cyprus (1426), and established a state spice monopoly through Jeddah.",
        citations: ["wdSpine"],
      },
      {
        id: "mam-jaqmaq",
        name: "Sultan Sayf ad-Din Jaqmaq",
        role: "Burji Mamluk Sultan",
        reignLabel: "r. 1438–1453",
        startYear: 1438,
        endYear: 1453,
        parentIds: ["mam-barsbay"],
        edgeKind: "predecessor",
        highlight: true,
        ...optMedia("portrait", imgDinar),
        blurb:
          "Held Cairo's Citadel at mid-century, patronized madrasas, and hosted Ottoman and Timurid embassies before dying at eighty.",
        citations: ["wdSpine"],
      },
      {
        id: "mam-qaitbay",
        name: "Sultan Qaitbay",
        role: "Great Builder Sultan",
        reignLabel: "r. 1468–1496",
        startYear: 1468,
        endYear: 1496,
        parentIds: ["mam-jaqmaq"],
        edgeKind: "predecessor",
        blurb:
          "Built Cairo's iconic limestone funerary complex and Alexandria's sea citadel over the ruins of the ancient Pharos.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-taghribirdi",
        name: "Ibn Taghribirdi",
        role: "Egyptian Mamluk Historian",
        place: "Cairo, Egypt",
        region: "west-asia-north-africa",
        birthYear: 1410,
        deathYear: 1470,
        blurb:
          "Recorded Nile flood levels, commodity wheat prices, and Citadel court intrigue across Cairo's 15th-century chronicles.",
        citations: ["wdSpine"],
      },
      {
        id: "c-maqrizi",
        name: "Taqi al-Din al-Maqrizi",
        role: "Economic Historian & Jurist",
        place: "Cairo & Damascus",
        region: "west-asia-north-africa",
        birthYear: 1364,
        deathYear: 1442,
        blurb:
          "Pioneered economic analysis of famine inflation, debased copper dirhams, and Cairo urban topography.",
        citations: ["wdSpine"],
      },
      {
        id: "c-zarayaqob",
        name: "Zara Yaqob",
        role: "Emperor of Ethiopia",
        place: "Debre Berhan, Ethiopia",
        region: "africa",
        birthYear: 1399,
        deathYear: 1468,
        blurb:
          "Exchanged sharp correspondence with Sultan Jaqmaq over Nile hydrology, Jerusalem chapels, and Coptic bishops.",
        citations: ["wdSpine"],
      },
      {
        id: "c-gutenberg-cai",
        name: "Johannes Gutenberg",
        role: "Movable-Type Inventor",
        place: "Mainz",
        region: "europe",
        birthYear: 1400,
        deathYear: 1468,
        ...optMedia("portrait", imgGutenberg),
        blurb:
          "Perfecting cast metal typography in Mainz while Cairo manuscript workshops copied encyclopedias by hand.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-mamluk-state",
        kind: "event",
        facet: "exchange",
        name: "Mamluk Sultanate & the Red Sea Hinge",
        subtitle: "Cairo–Jeddah–Alexandria commercial nexus",
        dateLabel: "1250–1517 CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Elective military elite whose customs bureaus bridged Afro-Eurasia's Indian Ocean and Mediterranean halves.",
        longBlurb:
          "By taxing pepper between Jeddah and Alexandria and striking West African gold into standardized dinars, Mamluk Cairo sustained urban patronage until early-16th-century Ottoman and Portuguese shifts.",
        coords: [31.26, 30.03],
        ...optMedia("media", imgMamlukMap),
        entitySlug: "mamluk-sultanate",
        citations: ["wdSpine"],
      },
      {
        id: "e-cairo-citadel",
        kind: "artifact",
        facet: "rulers",
        name: "Citadel of Cairo (Muqattam Seat)",
        subtitle: "Administrative fortress since 1176",
        dateLabel: "1176–1850 CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Stone hilltop compound housing Mamluk courts, mints, stables, and diplomatic chanceries.",
        longBlurb:
          "Overlooking Fustat and Islamic Cairo, the Citadel served as political nerve center where Mamluk sultans received Venetian bailos, Abyssinian envoys, and Timurid ambassadors.",
        coords: [31.26, 30.03],
        ...optMedia("media", imgCitadel),
        entitySlug: "cairo-citadel",
        citations: ["wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wdSpine", "cliopatria"]),
  };
}

async function buildYear1453Dossier(m: MediaFn): Promise<Dossier> {
  const [imgMehmed, imgSiege, imgEclipse, imgCastillon, imgGutenberg, imgBible] = await Promise.all(
    [
      m(
        "File:Mehmed II. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg",
        "Ottoman Sultan Mehmed II portrait miniature",
      ),
      m(
        "File:Le siège de Constantinople (1453) by Jean Le Tavernier after 1455.jpg",
        "15th-century French miniature of the 1453 Siege of Constantinople",
      ),
      m("File:Lunar eclipse chart close-1453May22.png", "Diagram of the 22 May 1453 lunar eclipse"),
      m("File:Battle of Castillon.jpg", "Battle of Castillon, 17 July 1453"),
      m("File:Gutenberg.jpg", "Johannes Gutenberg portrait"),
      m(
        "File:Gutenberg Bible, Lenox Copy, New York Public Library, 2009. Pic 01.jpg",
        "Two-page opening of the Mainz Gutenberg Bible",
      ),
    ],
  );

  return {
    schemaVersion: 1,
    slug: "year-1453",
    kind: "year",
    hostPolitySlug: "ottoman-empire",
    title: "1453: Volcanic Winter, Gutenberg Press & the Golden Horn",
    subtitle:
      "Inside one astonishing year: South Pacific sulfur aerosols cooling Eurasia, Ottoman bronze cannon at Byzantium's walls, Castillon artillery in France, and Mainz movable type",
    eraLabel: "Planetary Watershed · 1452–1454 CE",
    focalYear: 1453,
    yearSpan: [1452, 1454],
    region: "west-asia-north-africa",
    coords: [28.97, 41.01],
    zoom: 2.4,
    historianIntro: {
      headline:
        "European textbooks often treat 1453 as a single-city story; ice cores and comparative chronicles reveal a simultaneously transformed planet.",
      paragraphs: [
        "Between late 1452 and early 1453, the Kuwae submarine caldera eruption in Vanuatu injected vast sulfate clouds into the stratosphere, chilling summers from Jiangnan—where Yellow Sea winds drove ice across coastal provinces—to Swedish tree rings and darkening the 22 May 1453 blood-red lunar eclipse visible above besieged Constantinople.",
        "Within months of May 29, 1453—when Mehmed II's bronze bombards and overland Galata ship portage toppled the Eastern Roman capital—Jean Bureau's French field artillery shattered English longbows at Castillon on July 17 to close the Hundred Years' War, while Johannes Gutenberg's workshop in Mainz cast the 42-line movable-type Bible and Ming engineers battled catastrophic Yellow River floods.",
      ],
      watchFor: [
        "Compare Chinese, Arabic, and Spanish Wikipedia leads harvested below for 1453—notice how each tradition weights Ming canal floods, Mamluk diplomacy, Constantinople, and Castillon differently.",
        "Bronze foundry metallurgy linked siege cannon at Edirne, field guns in Gascony, and Gutenberg's lead-tin-antimony alloy punches.",
      ],
      citations: ["wdSpine", "wpMulti", "cliopatria"],
    },
    connections: [
      {
        id: "arc-kuwae-veil-1453",
        kind: "plague",
        lenses: ["shocks"],
        from: { name: "Kuwae Caldera (Vanuatu)", coords: [168.53, -16.83] },
        to: { name: "Nanjing & Bosphorus (Hemispheric Veil)", coords: [118.8, 32.06] },
        yearSpan: [1452, 1454],
        label: "Kuwae Aerosol Veil & May 1453 Red Eclipse",
        summary:
          "Stratospheric sulfur dimmed sunlight worldwide, causing unseasonable frosts in China, Europe, and Anatolia.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-edirne-constantinople-1453",
        kind: "conflict",
        lenses: ["shocks", "craft"],
        from: { name: "Edirne Foundry", coords: [26.55, 41.67] },
        to: { name: "Constantinople (Golden Horn)", coords: [28.97, 41.01] },
        yearSpan: [1453, 1453],
        label: "53-Day Siege & Overland Fleet Portage",
        summary:
          "Mehmed II hauled seventy vessels on greased timber rollers over Pera hills into the Golden Horn before the May 29 breach.",
        citations: ["wdSpine", "wpMulti"],
      },
      {
        id: "arc-castillon-1453",
        kind: "conflict",
        lenses: ["shocks"],
        from: { name: "Paris / French Artillery Park", coords: [2.35, 48.85] },
        to: { name: "Castillon-la-Bataille (Gascony)", coords: [-0.04, 44.85] },
        yearSpan: [1453, 1453],
        label: "Castillon Artillery Terminates the Hundred Years' War",
        summary:
          "Jean Bureau's 300 entrenched culverins decided Europe's oldest dynastic war seven weeks after Constantinople.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-mainz-print-1453",
        kind: "script",
        lenses: ["craft", "voices"],
        from: { name: "Mainz Print Workshop", coords: [8.27, 49.99] },
        to: { name: "Venice & Europe", coords: [12.33, 45.44] },
        yearSpan: [1452, 1455],
        label: "42-Line Movable-Type Bible Breakthrough",
        summary:
          "Reusable oil-ink metal type slashed book copying costs right as Greek refugees diffused Byzantine texts westward.",
        citations: ["wdSpine"],
      },
    ],
    dynastyTree: [],
    contemporaries: [
      {
        id: "c-mehmed-1453",
        name: "Mehmed II",
        role: "Ottoman Sultan",
        place: "Edirne → Istanbul",
        region: "west-asia-north-africa",
        birthYear: 1432,
        deathYear: 1481,
        ...optMedia("portrait", imgMehmed),
        blurb:
          "At age twenty-one took Constantinople, proclaimed himself Kayser-i Rûm, and later invited Italian artists and Samarkand astronomer Ali Qushji to Istanbul.",
        citations: ["wdSpine"],
      },
      {
        id: "c-constantine-1453",
        name: "Constantine XI Palaiologos",
        role: "Last Byzantine Emperor",
        place: "Constantinople",
        region: "europe",
        birthYear: 1405,
        deathYear: 1453,
        blurb:
          "Led 7,000 Greek, Genoese, and Venetian defenders along the Theodosian Walls until falling on May 29, 1453.",
        citations: ["wdSpine"],
      },
      {
        id: "c-gutenberg-1453",
        name: "Johannes Gutenberg",
        role: "Goldsmith & Printer",
        place: "Mainz",
        region: "europe",
        birthYear: 1400,
        deathYear: 1468,
        ...optMedia("portrait", imgGutenberg),
        blurb:
          "Completing punches and matrices for the 42-line Bible in the exact year Constantinople fell.",
        citations: ["wdSpine"],
      },
      {
        id: "c-yuqian-y1453",
        name: "Yu Qian",
        role: "Ming Minister of War",
        place: "Beijing",
        region: "east-asia",
        birthYear: 1398,
        deathYear: 1457,
        blurb:
          "Commanded Ming frontier logistics in 1453 as cold winters and Yellow River dike breaches strained Beijing.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-siege-1453",
        kind: "event",
        facet: "conflict",
        name: "Fall of Constantinople & Golden Horn",
        subtitle: "29 May 1453 imperial hinge",
        dateLabel: "April–May 1453 CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Ended eleven centuries of Roman governance at Constantinople and reshaped East Mediterranean commerce.",
        longBlurb:
          "Mehmed II immediately repopulated the metropolis as an Ottoman imperial seat while Greek scholars migrated toward Venice, Florence, and Crete.",
        coords: [28.97, 41.01],
        ...optMedia("media", imgSiege),
        entitySlug: "fall-of-constantinople",
        citations: ["wdSpine", "wpMulti"],
      },
      {
        id: "e-eclipse-kuwae-1453",
        kind: "event",
        facet: "earth",
        name: "Kuwae Eruption & 22 May Lunar Eclipse",
        subtitle: "Volcanic climate shock recorded across hemispheres",
        dateLabel: "1452–1453 CE",
        region: "southeast-asia-oceania",
        shortBlurb:
          "One of the Holocene's largest volcanic eruptions darkened crops and skies from Vanuatu to the Bosphorus.",
        longBlurb:
          "Antarctic and Greenland ice cores preserve a massive 1453 sulfate spike matching Chinese frost chronicles and Ottoman–Byzantine accounts of a darkened blood moon four days before the city fell.",
        coords: [168.53, -16.83],
        ...optMedia("media", imgEclipse),
        entitySlug: "kuwae-eruption",
        citations: ["wdSpine"],
      },
      {
        id: "e-castillon-1453",
        kind: "event",
        facet: "conflict",
        name: "Battle of Castillon (17 July 1453)",
        subtitle: "Gunpowder conclusion of Hundred Years' War",
        dateLabel: "17 July 1453 CE",
        region: "europe",
        shortBlurb:
          "Three hundred French cannon destroyed English cavalry and ended medieval feudal chivalry on Western battlefields.",
        longBlurb:
          "Standing beside the Dordogne River, Jean Bureau's timber gun-palisade proved disciplined field artillery now outclassed aristocratic knights.",
        coords: [-0.04, 44.85],
        ...optMedia("media", imgCastillon),
        entitySlug: "battle-of-castillon",
        citations: ["wdSpine"],
      },
      {
        id: "e-gutenberg-1453",
        kind: "work",
        facet: "craft",
        name: "Mainz 42-Line Movable-Type Bible",
        subtitle: "Hand-cast metal type & oil printing press",
        dateLabel: "c. 1453–1455 CE",
        region: "europe",
        shortBlurb:
          "Launched Europe's mechanical print explosion centuries after Korean & Chinese movable metal type.",
        longBlurb:
          "Johannes Gutenberg's hand mold, punch matrix, and linseed-oil ink inaugurated Europe's industrial print network within a single generation.",
        coords: [8.27, 49.99],
        ...optMedia("media", imgBible),
        entitySlug: "johannes-gutenberg",
        citations: ["wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wdSpine", "wpMulti", "cliopatria"]),
  };
}

export async function buildHarvestDossiersEarly(m: MediaFn): Promise<Dossier[]> {
  return Promise.all([
    buildRyukyuDossier(m),
    buildSamarkandDossier(m),
    buildCairoMamlukDossier(m),
    buildYear1453Dossier(m),
  ]);
}

import type { HistoricalBeliefSite, WorldRegion, Year } from "@palimpsest/schema";

export interface BeliefCatalogEntry {
  slug: string;
  name: string;
  kind: HistoricalBeliefSite["kind"];
  year: Year;
  yearSpan: [Year, Year];
  coords: [number, number];
  region: WorldRegion;
  wikiTitle: string;
  fallbackTradition: string;
  fallbackLegacy: string;
}

/** 64 additional global sacred sites, script birthplaces, monasteries & universities (8 per region). */
export const BELIEF_CATALOG_EXPANSION: readonly BeliefCatalogEntry[] = [
  // West Asia & North Africa (+8)
  {
    slug: "petra-nabataean-sanctuaries",
    name: "Petra Canyon Sanctuaries & Water Conduits",
    kind: "sacred",
    year: -150,
    yearSpan: [-312, 363],
    coords: [35.44, 30.33],
    region: "west-asia-north-africa",
    wikiTitle: "Petra",
    fallbackTradition:
      "Nabataean incense-caravan religion, rock-cut tombs & Nabataean-Arabic script",
    fallbackLegacy:
      "Flash-flood dams, cisterns, and Nabataean Aramaic inscriptions anchored a desert caravan metropolis",
  },
  {
    slug: "serabit-el-khadim-alphabet",
    name: "Serabit el-Khadim & Proto-Sinaitic Script",
    kind: "script",
    year: -1800,
    yearSpan: [-1850, -1500],
    coords: [33.46, 29.04],
    region: "west-asia-north-africa",
    wikiTitle: "Serabit el-Khadim",
    fallbackTradition:
      "Sinai turquoise miners adapting Egyptian hieroglyphs into a consonant alphabet",
    fallbackLegacy:
      "Acrophonic miners' graffiti laid the foundation for Phoenician, Greek, Arabic, and Latin scripts",
  },
  {
    slug: "amarna-aten-temple",
    name: "Akhetaten (Amarna) Sun Sanctuaries",
    kind: "sacred",
    year: -1345,
    yearSpan: [-1346, -1332],
    coords: [30.9, 27.64],
    region: "west-asia-north-africa",
    wikiTitle: "Amarna",
    fallbackTradition: "Akhenaten's open-air solar Aten temples & royal diplomatic correspondence",
    fallbackLegacy:
      "Brief open-sky religious experiment whose mudbrick archives preserved Bronze Age Near Eastern diplomacy",
  },
  {
    slug: "persepolis-apadana",
    name: "Persepolis Ceremonial Terrace",
    kind: "sacred",
    year: -515,
    yearSpan: [-518, -330],
    coords: [52.89, 29.93],
    region: "west-asia-north-africa",
    wikiTitle: "Persepolis",
    fallbackTradition:
      "Achaemenid imperial kingship, Ahura Mazda reliefs & multilingual Elamite-Old Persian tablets",
    fallbackLegacy:
      "Fortification ration tablets recorded women, artisans, and travelers from across Eurasia",
  },
  {
    slug: "qumran-dead-sea-scrolls",
    name: "Qumran & the Dead Sea Scrolls Caves",
    kind: "script",
    year: -150,
    yearSpan: [-250, 68],
    coords: [35.46, 31.74],
    region: "west-asia-north-africa",
    wikiTitle: "Dead Sea Scrolls",
    fallbackTradition:
      "Second Temple sectarian Jewish scribes preserving parchment and copper scrolls",
    fallbackLegacy:
      "Jar-sealed Judean desert manuscripts predating surviving medieval Hebrew Bibles by a millennium",
  },
  {
    slug: "st-catherines-monastery-sinai",
    name: "Saint Catherine's Monastery Library, Sinai",
    kind: "learning",
    year: 565,
    yearSpan: [548, 2024],
    coords: [33.98, 28.56],
    region: "west-asia-north-africa",
    wikiTitle: "Saint Catherine's Monastery",
    fallbackTradition: "Eastern Christian desert monasticism, Greek-Syriac-Arabic palimpsests",
    fallbackLegacy:
      "World's oldest continuously inhabited Christian monastery housing thousands of early manuscripts",
  },
  {
    slug: "great-mosque-of-kairouan",
    name: "Great Mosque & Ribat of Kairouan",
    kind: "learning",
    year: 670,
    yearSpan: [670, 1500],
    coords: [10.1, 35.68],
    region: "west-asia-north-africa",
    wikiTitle: "Great Mosque of Kairouan",
    fallbackTradition: "Maliki jurisprudence, medical translation & Parchment Quran calligraphy",
    fallbackLegacy:
      "Turned Ifriqiya into a western Islamic hub linking Maghrebi scholars with Córdoba and Cairo",
  },
  {
    slug: "nizamiyya-baghdad",
    name: "Al-Nizamiyya Madrasa of Baghdad",
    kind: "learning",
    year: 1066,
    yearSpan: [1065, 1393],
    coords: [44.41, 33.33],
    region: "west-asia-north-africa",
    wikiTitle: "Nizamiyya",
    fallbackTradition: "Endowed Seljuk Sunni law, theology & stipended student colleges",
    fallbackLegacy:
      "Set the endowed residential madrasa model later echoed from Syria and Egypt to Anatolia",
  },

  // South Asia (+8)
  {
    slug: "dholavira-indus-signboard",
    name: "Dholavira Reservoirs & Indus Signboard",
    kind: "script",
    year: -2500,
    yearSpan: [-2650, -1450],
    coords: [70.21, 23.89],
    region: "south-asia",
    wikiTitle: "Dholavira",
    fallbackTradition: "Harappan urban water conservation & ten-sign gypsum Indus script board",
    fallbackLegacy:
      "Monumental step-reservoirs and the large gypsum-inlaid Indus gate sign attest Bronze Age civic planning",
  },
  {
    slug: "sarnath-dhamek-stupa",
    name: "Sarnath Deer Park & Dhamek Stupa",
    kind: "pilgrimage",
    year: -528,
    yearSpan: [-528, 1200],
    coords: [83.02, 25.38],
    region: "south-asia",
    wikiTitle: "Sarnath",
    fallbackTradition: "First Buddhist sermon, Ashokan lion pillar & Gupta monastic workshops",
    fallbackLegacy:
      "Exported classic Sarnath sandstone Buddha aesthetics across Southeast and East Asia",
  },
  {
    slug: "ellora-kailasa-temple",
    name: "Ellora Monolithic Rock Temples",
    kind: "sacred",
    year: 760,
    yearSpan: [600, 1000],
    coords: [75.18, 20.03],
    region: "south-asia",
    wikiTitle: "Ellora Caves",
    fallbackTradition: "Coexisting Buddhist, Hindu & Jain basalt caves along Deccan trade routes",
    fallbackLegacy:
      "Rashtrakuta artisans carved the Kailasa temple top-down from a single basalt cliff without mortar",
  },
  {
    slug: "vikramashila-mahavihara",
    name: "Vikramashila Tantric University",
    kind: "learning",
    year: 800,
    yearSpan: [783, 1203],
    coords: [87.29, 25.32],
    region: "south-asia",
    wikiTitle: "Vikramashila",
    fallbackTradition: "Pala Buddhist logic, tantric ritual & Atiśa's mission to Tibet",
    fallbackLegacy:
      "Supplied Tibetan monasteries with Sanskrit translations and monastic lineages via Atiśa",
  },
  {
    slug: "shravanabelagola-jain-monolith",
    name: "Shravanabelagola & Bahubali Monolith",
    kind: "pilgrimage",
    year: 981,
    yearSpan: [981, 2024],
    coords: [76.49, 12.86],
    region: "south-asia",
    wikiTitle: "Shravanabelagola",
    fallbackTradition: "Digambara Jain pilgrimage, Kannada epigraphy & Vindhyagiri asceticism",
    fallbackLegacy:
      "Over 600 stone inscriptions preserve medieval Karnataka politics alongside the 17-meter granite Bahubali",
  },
  {
    slug: "thanjavur-brihadisvara",
    name: "Brihadisvara Temple of Thanjavur",
    kind: "sacred",
    year: 1010,
    yearSpan: [1003, 1600],
    coords: [79.13, 10.78],
    region: "south-asia",
    wikiTitle: "Brihadisvara Temple",
    fallbackTradition:
      "Imperial Chola granite engineering, bronze casting, dance & revenue epigraphy",
    fallbackLegacy:
      "Temple wall inscriptions record village assemblies, temple dancers, land loans, and Chola maritime wealth",
  },
  {
    slug: "srirangam-ranganathaswamy",
    name: "Srirangam Temple City",
    kind: "pilgrimage",
    year: 1320,
    yearSpan: [900, 2024],
    coords: [78.69, 10.86],
    region: "south-asia",
    wikiTitle: "Ranganathaswamy Temple, Srirangam",
    fallbackTradition: "Sri Vaishnava bhakti hymns, Tamil Prabandham & concentric gopuram urbanism",
    fallbackLegacy:
      "Ramanuja's island sanctuary transformed Tamil devotional poetry into liturgical equality across castes",
  },
  {
    slug: "jaipur-jantar-mantar",
    name: "Jantar Mantar Astronomical Observatory, Jaipur",
    kind: "learning",
    year: 1734,
    yearSpan: [1728, 1743],
    coords: [75.82, 26.92],
    region: "south-asia",
    wikiTitle: "Jantar Mantar, Jaipur",
    fallbackTradition:
      "Sawai Jai Singh II's synthesis of Sanskrit, Persian Zij & European star tables",
    fallbackLegacy:
      "Monumental masonry dials eliminated brass instrument wobble to measure time to within two seconds",
  },

  // East Asia (+8)
  {
    slug: "guozijian-imperial-academy",
    name: "Guozijian Imperial Academy",
    kind: "learning",
    year: 278,
    yearSpan: [278, 1905],
    coords: [116.41, 39.95],
    region: "east-asia",
    wikiTitle: "Guozijian",
    fallbackTradition:
      "Confucian civil-service classics carved on stone & tribute students from Korea and Vietnam",
    fallbackLegacy:
      "Trained scholar-officials and standardized the Qianlong Thirteen Classics stone steles",
  },
  {
    slug: "mount-tai-sacred-peak",
    name: "Mount Tai (Taishan) Imperial Altar",
    kind: "sacred",
    year: -219,
    yearSpan: [-500, 1900],
    coords: [117.1, 36.26],
    region: "east-asia",
    wikiTitle: "Mount Tai",
    fallbackTradition: "Fengshan state sacrifices, Taoist cosmology & cliffside calligraphy",
    fallbackLegacy:
      "Seventy-two legendary and imperial ascents anchored Chinese territorial legitimacy in sacred stone",
  },
  {
    slug: "longmen-grottoes",
    name: "Longmen Limestone Caves, Luoyang",
    kind: "sacred",
    year: 493,
    yearSpan: [493, 1127],
    coords: [112.47, 34.56],
    region: "east-asia",
    wikiTitle: "Longmen Grottoes",
    fallbackTradition:
      "Northern Wei & Tang Buddhist sculpture patronage (including Wu Zetian's Vairocana)",
    fallbackLegacy:
      "Over 100,000 carved Buddhas document both nomadic-Sinic fusion and imperial Tang art",
  },
  {
    slug: "famen-temple-tang",
    name: "Famen Temple Crypt & Silk Reliquary",
    kind: "pilgrimage",
    year: 631,
    yearSpan: [200, 874],
    coords: [107.91, 34.45],
    region: "east-asia",
    wikiTitle: "Famen Temple",
    fallbackTradition:
      "Tang imperial relic processions, secret ceramic ware & nested gold-silk reliquaries",
    fallbackLegacy:
      "Sealed crypt preserved Tang tea utensils, Sasanian glass, and Mise celadon untouched for eleven centuries",
  },
  {
    slug: "gyeongju-bulguksa",
    name: "Bulguksa & Seokguram Grotto, Gyeongju",
    kind: "sacred",
    year: 774,
    yearSpan: [751, 1600],
    coords: [129.33, 35.79],
    region: "east-asia",
    wikiTitle: "Bulguksa",
    fallbackTradition: "Unified Silla granite masonry, woodblock sutra printing & Huayan Buddhism",
    fallbackLegacy:
      "Stone stupa yielded the 8th-century Pure Light Dharani Sutra, among the world's oldest printed texts",
  },
  {
    slug: "mount-koya-shingon",
    name: "Mount Kōya & Danjō Garan",
    kind: "pilgrimage",
    year: 816,
    yearSpan: [816, 2024],
    coords: [135.58, 34.21],
    region: "east-asia",
    wikiTitle: "Mount Kōya",
    fallbackTradition:
      "Kūkai's Shingon esoteric Buddhism, Japanese kana associations & cedar forest burials",
    fallbackLegacy:
      "Kūkai brought Tang Esoteric mandalas and dictionary traditions from Chang'an into mountain temples",
  },
  {
    slug: "sungkyunkwan-seoul",
    name: "Sungkyunkwan National Confucian Academy",
    kind: "learning",
    year: 1398,
    yearSpan: [1398, 1946],
    coords: [126.99, 37.59],
    region: "east-asia",
    wikiTitle: "Sungkyunkwan",
    fallbackTradition:
      "Joseon Neo-Confucian debate, student memorials to the throne & state examinations",
    fallbackLegacy:
      "Joseon students staged strikes and submitted collective petitions challenging royal policy",
  },
  {
    slug: "temple-of-heaven-beijing",
    name: "Temple of Heaven (Tiantan), Beijing",
    kind: "sacred",
    year: 1420,
    yearSpan: [1420, 1911],
    coords: [116.41, 39.88],
    region: "east-asia",
    wikiTitle: "Temple of Heaven",
    fallbackTradition:
      "Ming-Qing winter solstice prayers for good harvests & acoustic circular geometry",
    fallbackLegacy:
      "Peg-free timber Hall of Prayer translated Chinese calendar astronomy into wood and glazed tile",
  },

  // Southeast Asia & Oceania (+8)
  {
    slug: "muaro-jambi-mahavihara",
    name: "Muaro Jambi Riverine Buddhist Temples",
    kind: "learning",
    year: 1000,
    yearSpan: [700, 1400],
    coords: [103.67, -1.48],
    region: "southeast-asia-oceania",
    wikiTitle: "Muaro Jambi Temple Compounds",
    fallbackTradition:
      "Srivijayan Buddhist monastic university where Atiśa studied under Dharmakīrtiśrī",
    fallbackLegacy:
      "Brick canal-linked candi network along the Batang Hari River connected Sumatra with Nalanda and Tibet",
  },
  {
    slug: "shwedagon-pagoda-yangon",
    name: "Shwedagon Pagoda, Yangon",
    kind: "pilgrimage",
    year: 500,
    yearSpan: [500, 2024],
    coords: [96.15, 16.8],
    region: "southeast-asia-oceania",
    wikiTitle: "Shwedagon Pagoda",
    fallbackTradition: "Mon & Burmese Theravada stupa patronage, Shin Sawbu's gold gilding",
    fallbackLegacy:
      "Mon queen Shin Sawbu matched the stupa's weight in gold leaf, cementing lower Burma's pilgrimage center",
  },
  {
    slug: "vat-phou-champasak",
    name: "Vat Phou Mountain Sanctuary",
    kind: "sacred",
    year: 500,
    yearSpan: [450, 1400],
    coords: [105.82, 14.85],
    region: "southeast-asia-oceania",
    wikiTitle: "Vat Phou",
    fallbackTradition:
      "Pre-Angkorian Chenla linga worship, mountain-spring canal alignment & Theravada reuse",
    fallbackLegacy:
      "Anchored the Mekong's earliest stone temple axis beneath Phou Kao peak centuries before Angkor Wat",
  },
  {
    slug: "cham-po-nagar",
    name: "Po Nagar Temple Towers, Nha Trang",
    kind: "sacred",
    year: 781,
    yearSpan: [750, 1653],
    coords: [109.2, 12.27],
    region: "southeast-asia-oceania",
    wikiTitle: "Po Nagar",
    fallbackTradition:
      "Cham brick-mortar temple craft, Bhagavati & Thiên Y A Na goddess syncretism",
    fallbackLegacy:
      "Later Vietnamese communities adopted the Cham mother goddess, preserving cross-cultural worship at her brick towers",
  },
  {
    slug: "pura-besakih-bali",
    name: "Pura Besakih Mother Temple, Mount Agung",
    kind: "sacred",
    year: 1000,
    yearSpan: [1000, 2024],
    coords: [115.45, -8.37],
    region: "southeast-asia-oceania",
    wikiTitle: "Besakih Temple",
    fallbackTradition:
      "Balinese Hindu-ancestral tiered shrines, volcanic water offerings & subak irrigation",
    fallbackLegacy:
      "Balinese villagers preserved their sanctuary unscathed while Mount Agung lava flowed around the courtyards in 1963",
  },
  {
    slug: "sukhothai-thai-script",
    name: "Sukhothai & the Origins of Thai Script",
    kind: "script",
    year: 1283,
    yearSpan: [1283, 1438],
    coords: [99.7, 17.02],
    region: "southeast-asia-oceania",
    wikiTitle: "Thai script",
    fallbackTradition:
      "Khmer-adapted inline vowel script enabling tonal Tai writing on palm leaf and stone",
    fallbackLegacy:
      "Traditional Ram Khamhaeng script innovations adapted Indic abugida glyphs to Tai tones",
  },
  {
    slug: "demak-great-mosque",
    name: "Great Mosque of Demak",
    kind: "sacred",
    year: 1479,
    yearSpan: [1475, 1700],
    coords: [110.64, -6.89],
    region: "southeast-asia-oceania",
    wikiTitle: "Great Mosque of Demak",
    fallbackTradition:
      "Wali Sanga Javanese Islam, three-tiered pendopo roof & shadow-puppet preaching",
    fallbackLegacy:
      "Teak-pillared Javanese timber architecture blended local cosmic mountain symbolism with coastal Islamic trade",
  },
  {
    slug: "university-santo-tomas-manila",
    name: "University of Santo Tomas, Manila",
    kind: "learning",
    year: 1611,
    yearSpan: [1611, 2024],
    coords: [120.99, 14.61],
    region: "southeast-asia-oceania",
    wikiTitle: "University of Santo Tomas",
    fallbackTradition:
      "Early Spanish-Filipino printing presses (Doctrina Christiana) & Asia's oldest chartered university",
    fallbackLegacy:
      "Maintained a multilingual library spanning Tagalog Baybayin grammars, Latin law, and Enlightenment science",
  },

  // Africa (+8)
  {
    slug: "osun-osogbo-sacred-grove",
    name: "Osun-Osogbo Sacred River Forest",
    kind: "sacred",
    year: 1400,
    yearSpan: [1300, 2024],
    coords: [4.55, 7.75],
    region: "africa",
    wikiTitle: "Osun-Osogbo",
    fallbackTradition:
      "Yoruba river-goddess shrines, primary-forest stewardship & indigo ritual heritage",
    fallbackLegacy:
      "Living forest grove along the Osun River anchors Yoruba sacred sculpture, shrines, and annual renewal",
  },
  {
    slug: "abu-simbel-temples",
    name: "Abu Simbel Cliff Sanctuaries",
    kind: "sacred",
    year: -1264,
    yearSpan: [-1264, -1244],
    coords: [31.63, 22.34],
    region: "africa",
    wikiTitle: "Abu Simbel",
    fallbackTradition:
      "Solar-aligned Nubian sandstone sanctum honoring Ramesses II, Nefertari & Hathor",
    fallbackLegacy:
      "Twice-yearly sunrise illuminates the inner sanctuary; relocated block by block above Lake Nasser in 1968",
  },
  {
    slug: "st-anthony-monastery-egypt",
    name: "Monastery of Saint Anthony, Eastern Desert",
    kind: "learning",
    year: 356,
    yearSpan: [356, 2024],
    coords: [32.35, 28.92],
    region: "africa",
    wikiTitle: "Monastery of Saint Anthony",
    fallbackTradition:
      "Coptic desert monasticism, Coptic-Arabic liturgies & medieval wall frescoes",
    fallbackLegacy:
      "Rooted Christian communal monastic life in Upper Egypt, inspiring traditions from Aksum to Gaul",
  },
  {
    slug: "nsibidi-cross-river-script",
    name: "Nsibidi Ideographic Tradition",
    kind: "script",
    year: 400,
    yearSpan: [400, 2024],
    coords: [8.34, 5.05],
    region: "africa",
    wikiTitle: "Nsibidi",
    fallbackTradition:
      "Ekpe & Cross River legal, love, and warning symbols carved on gourds, skin, and bronze",
    fallbackLegacy:
      "Indigenous West African graphic system spanning Ejagham, Igbo, Efik, and diaspora Afro-Cuban lodges",
  },
  {
    slug: "debre-damo-tigray",
    name: "Debre Damo Cliff Monastery, Tigray",
    kind: "learning",
    year: 550,
    yearSpan: [500, 2024],
    coords: [39.29, 14.37],
    region: "africa",
    wikiTitle: "Debre Damo",
    fallbackTradition:
      "Ethiopian Orthodox Ge'ez codices, Aksumite timber architecture & rope-scaled mesa",
    fallbackLegacy:
      "Preserved Aksumite stone-and-beam building methods and rare illuminated Ge'ez manuscripts aloft on a cliff",
  },
  {
    slug: "chinguetti-desert-libraries",
    name: "Chinguetti Caravan Libraries",
    kind: "learning",
    year: 1200,
    yearSpan: [1100, 2024],
    coords: [-12.36, 20.46],
    region: "africa",
    wikiTitle: "Chinguetti",
    fallbackTradition:
      "Saharan family libraries preserving astronomy, Maliki law & poetry beside salt caravans",
    fallbackLegacy:
      "Once a Saharan gathering point for West African Hajj pilgrims, still safeguarding thousands of desert manuscripts",
  },
  {
    slug: "mbanza-kongo-royal-seat",
    name: "M'banza-Kongo (São Salvador)",
    kind: "sacred",
    year: 1491,
    yearSpan: [1390, 1900],
    coords: [14.24, -6.27],
    region: "africa",
    wikiTitle: "M'banza-Kongo",
    fallbackTradition:
      "Kongo ancestor shrines syncretized with Kongo Catholic brotherhoods & Kikongo letters",
    fallbackLegacy:
      "Stone cathedral Kulumbimbi became the heart of an African-led Catholic kingdom printing catechisms in Kikongo",
  },
  {
    slug: "harar-jugol-shrines",
    name: "Harar Jugol Walled City & Awach Shrines",
    kind: "pilgrimage",
    year: 1520,
    yearSpan: [1520, 2024],
    coords: [42.14, 9.31],
    region: "africa",
    wikiTitle: "Harar",
    fallbackTradition:
      "Horn of Africa Islamic scholarship, Harari Ajami books & walled shrine ecology",
    fallbackLegacy:
      "Housed eighty-two mosques and over a hundred saint shrines linking Red Sea spice trade to the Ethiopian highlands",
  },

  // Central Asia & Steppe (+8)
  {
    slug: "gonur-tepe-oxus",
    name: "Gonur Tepe Bronze Age Sanctuary",
    kind: "sacred",
    year: -2000,
    yearSpan: [-2300, -1600],
    coords: [62.03, 38.21],
    region: "central-asia-steppe",
    wikiTitle: "Gonur Tepe",
    fallbackTradition:
      "Bactria–Margiana Oxus temple complexes, fire-water rituals & steatite seals",
    fallbackLegacy:
      "Revealed a forgotten Bronze Age oasis civilization trading tin, lapis lazuli, and ivory with Indus and Ur",
  },
  {
    slug: "khotan-silk-road-script",
    name: "Khotan Oasis Monasteries & Saka Sutras",
    kind: "script",
    year: 200,
    yearSpan: [100, 1006],
    coords: [79.92, 37.11],
    region: "central-asia-steppe",
    wikiTitle: "Kingdom of Khotan",
    fallbackTradition:
      "Mahayana Buddhist translation, Brāhmī-written Khotanese Saka & jade-silk trade",
    fallbackLegacy:
      "Connected Indian Sanskrit and Iranian Saka texts to Chinese translators centuries before Dunhuang",
  },
  {
    slug: "ordu-baliq-manichaeism",
    name: "Ordu-Baliq Uyghur Manichaean Capital",
    kind: "script",
    year: 762,
    yearSpan: [744, 840],
    coords: [102.66, 47.43],
    region: "central-asia-steppe",
    wikiTitle: "Ordu-Baliq",
    fallbackTradition:
      "Sogdian-derived Old Uyghur alphabet & state adoption of Manichaeism on the Orkhon",
    fallbackLegacy:
      "Sogdian merchants and Uyghur scribes turned Old Uyghur into an administrative script adopted by Mongols",
  },
  {
    slug: "samye-monastery-tibet",
    name: "Samye Mandala Monastery, Yarlung Valley",
    kind: "learning",
    year: 779,
    yearSpan: [775, 2024],
    coords: [91.5, 29.33],
    region: "central-asia-steppe",
    wikiTitle: "Samye",
    fallbackTradition:
      "Tibet's first Buddhist monastery & the Great Debate between Indian and Chan scholars",
    fallbackLegacy:
      "Merged Tibetan, Indian, and Chinese architectural levels while codifying Tibetan translation rules",
  },
  {
    slug: "merv-seljuk-libraries",
    name: "Merv Caravan Libraries",
    kind: "learning",
    year: 1100,
    yearSpan: [813, 1221],
    coords: [62.18, 37.66],
    region: "central-asia-steppe",
    wikiTitle: "Merv",
    fallbackTradition:
      "Ten endowed public and mosque libraries where Yaqut al-Hamawi compiled his geography",
    fallbackLegacy:
      "Once boasted liberal book-lending privileges to scholars before the 1221 Mongol sack",
  },
  {
    slug: "yasawi-turkistan-shrine",
    name: "Mausoleum of Khoja Ahmed Yasawi",
    kind: "pilgrimage",
    year: 1389,
    yearSpan: [1389, 2024],
    coords: [68.27, 43.3],
    region: "central-asia-steppe",
    wikiTitle: "Mausoleum of Khoja Ahmed Yasawi",
    fallbackTradition:
      "Chagatai Turkic Sufi poetry, Timurid glazed tile vaults & steppe pilgrimage",
    fallbackLegacy:
      "Yasawi's Turkic wisdom verses spread Islam among nomadic Kipchak and Kazakh confederations",
  },
  {
    slug: "registan-samarkand-madrasas",
    name: "Registan Madrasas, Samarkand",
    kind: "learning",
    year: 1417,
    yearSpan: [1417, 1917],
    coords: [66.98, 39.65],
    region: "central-asia-steppe",
    wikiTitle: "Registan",
    fallbackTradition: "Timurid and Shaybanid astronomy, mathematics & turquoise-tiled colleges",
    fallbackLegacy:
      "Ulugh Beg lectured personally in mathematics here while three monumental facades defined Central Asian urbanism",
  },
  {
    slug: "erdene-zuu-mongolia",
    name: "Erdene Zuu Monastery, Kharkhorin",
    kind: "sacred",
    year: 1585,
    yearSpan: [1585, 2024],
    coords: [102.84, 47.2],
    region: "central-asia-steppe",
    wikiTitle: "Erdene Zuu Monastery",
    fallbackTradition: "Mongolian Gelug Buddhism built from Karakorum ruins within 108 stupas",
    fallbackLegacy:
      "Marked Mongolia's second Buddhist synthesis, adapting Tibetan monasticism to steppe pastoral networks",
  },

  // Europe (+8)
  {
    slug: "newgrange-boyne",
    name: "Newgrange Passage Tomb",
    kind: "sacred",
    year: -3200,
    yearSpan: [-3300, -2900],
    coords: [-6.48, 53.69],
    region: "europe",
    wikiTitle: "Newgrange",
    fallbackTradition: "Neolithic winter-solstice roof-box alignment & Boyne Valley quartz cairns",
    fallbackLegacy:
      "A narrow stone corridor admits a 17-minute beam of winter-solstice sunrise deep into the chamber five millennia on",
  },
  {
    slug: "stonehenge-solstice",
    name: "Stonehenge Solstice Circle",
    kind: "sacred",
    year: -2500,
    yearSpan: [-3000, -1600],
    coords: [-1.83, 51.18],
    region: "europe",
    wikiTitle: "Stonehenge",
    fallbackTradition:
      "Long-distance Welsh bluestone transport & midwinter-midsummer cattle feasting",
    fallbackLegacy:
      "Strontium in bones shows builders traveled from Wales and Scotland for seasonal solstice gatherings",
  },
  {
    slug: "eleusis-mysteries",
    name: "Sanctuary of Demeter at Eleusis",
    kind: "pilgrimage",
    year: -600,
    yearSpan: [-1400, 396],
    coords: [23.54, 38.04],
    region: "europe",
    wikiTitle: "Eleusis",
    fallbackTradition:
      "Secret Athenian initiation mysteries open to enslaved people, women, and foreigners",
    fallbackLegacy:
      "For nearly two millennia initiates kept the secret of the Sacred Way rite promising a gentler afterlife",
  },
  {
    slug: "monte-cassino-benedictine",
    name: "Abbey of Monte Cassino",
    kind: "learning",
    year: 529,
    yearSpan: [529, 2024],
    coords: [13.81, 41.49],
    region: "europe",
    wikiTitle: "Monte Cassino",
    fallbackTradition: "Rule of Saint Benedict, Beneventan script & manuscript preservation",
    fallbackLegacy:
      "Rebuilt four times after Lombards, Saracens, earthquakes, and 1944 bombing, copying Roman texts into medieval Europe",
  },
  {
    slug: "lindisfarne-scriptorium",
    name: "Lindisfarne Priory & Gospels Scriptorium",
    kind: "script",
    year: 635,
    yearSpan: [634, 875],
    coords: [-1.8, 55.67],
    region: "europe",
    wikiTitle: "Lindisfarne",
    fallbackTradition:
      "Insular Celtic-Northumbrian illumination & earliest surviving Old English Gospel gloss",
    fallbackLegacy:
      "Tidal monastery united Irish knotwork, Mediterranean pigments, and Aldred's 10th-century Northumbrian translation",
  },
  {
    slug: "santiago-de-compostela",
    name: "Santiago de Compostela Camino",
    kind: "pilgrimage",
    year: 830,
    yearSpan: [820, 2024],
    coords: [-8.54, 42.88],
    region: "europe",
    wikiTitle: "Santiago de Compostela",
    fallbackTradition:
      "Trans-European Camino hospitality networks, Romanesque masonry & Codex Calixtinus guide",
    fallbackLegacy:
      "Drew pilgrims from Poland to Portugal, funding bridges, hostels, and polyphonic music across medieval Iberia",
  },
  {
    slug: "chartres-cathedral-school",
    name: "Chartres Cathedral & Neoplatonic School",
    kind: "learning",
    year: 1194,
    yearSpan: [1000, 1260],
    coords: [1.49, 48.45],
    region: "europe",
    wikiTitle: "Chartres Cathedral",
    fallbackTradition:
      "Gothic flying-buttress light engineering, liberal arts stained glass & natural philosophy",
    fallbackLegacy:
      "Scholars taught Plato's Timaeus alongside Arabic astrolabe tables before universities eclipsed cathedral schools",
  },
  {
    slug: "charles-university-prague",
    name: "Charles University, Prague",
    kind: "learning",
    year: 1348,
    yearSpan: [1348, 2024],
    coords: [14.42, 50.09],
    region: "europe",
    wikiTitle: "Charles University",
    fallbackTradition:
      "Central Europe's oldest university & crucible of Jan Hus's Czech vernacular reform",
    fallbackLegacy:
      "Became the intellectual engine of Hussite preaching and Prague's astronomical clock culture",
  },

  // Americas (+8)
  {
    slug: "caral-supe-plazas",
    name: "Sacred City of Caral-Supe",
    kind: "sacred",
    year: -2600,
    yearSpan: [-3000, -1800],
    coords: [-77.52, -10.89],
    region: "americas",
    wikiTitle: "Caral",
    fallbackTradition:
      "Sunken circular plazas, condor-bone flutes & shicra fiber-bag earthquake engineering",
    fallbackLegacy:
      "Earliest urban center in the Americas traded coastal anchovies for inland cotton without warfare battlements",
  },
  {
    slug: "la-venta-olmec",
    name: "La Venta Olmec Basalt Ceremonial Center",
    kind: "sacred",
    year: -900,
    yearSpan: [-1200, -400],
    coords: [-94.04, 18.1],
    region: "americas",
    wikiTitle: "La Venta",
    fallbackTradition:
      "Colossal basalt ruler heads, buried serpentine pavements & early Mesoamerican bar-and-dot calendar",
    fallbackLegacy:
      "Pioneered Mesoamerican pyramid planning, ritual ballcourts, and jade offerings centuries before Teotihuacan",
  },
  {
    slug: "nazca-lines-ceremonial",
    name: "Nazca Desert Geoglyphs & Cahuachi",
    kind: "pilgrimage",
    year: -200,
    yearSpan: [-500, 500],
    coords: [-75.13, -14.74],
    region: "americas",
    wikiTitle: "Nazca Lines",
    fallbackTradition:
      "Desert ritual processional walkways & puquios underground irrigation spirals",
    fallbackLegacy:
      "Pebble-cleared desert lines served seasonal water-pilgrimage processions to nearby adobe mounds at Cahuachi",
  },
  {
    slug: "tikal-maya-temples",
    name: "Tikal Petén Limestone Temples",
    kind: "sacred",
    year: 250,
    yearSpan: [-300, 900],
    coords: [-89.62, 17.22],
    region: "americas",
    wikiTitle: "Tikal",
    fallbackTradition:
      "Classic Maya dynastic stelae, rainforest reservoirs & stuccoed stepped pyramids",
    fallbackLegacy:
      "Supported over 60,000 residents on rainwater reservoirs before ninth-century droughts emptied its plazas",
  },
  {
    slug: "copan-hieroglyphic-stairway",
    name: "Copán Hieroglyphic Stairway",
    kind: "script",
    year: 755,
    yearSpan: [426, 822],
    coords: [-89.14, 14.84],
    region: "americas",
    wikiTitle: "Copán",
    fallbackTradition:
      "Classic Maya astronomy, jade-obsidian caches & history's longest stone Maya inscription",
    fallbackLegacy:
      "Over 2,200 carved glyphs climb sixty-three steps narrating four centuries of Copán kingship",
  },
  {
    slug: "chichen-itza-caracol",
    name: "Chichén Itzá & El Caracol Observatory",
    kind: "sacred",
    year: 900,
    yearSpan: [750, 1200],
    coords: [-88.57, 20.68],
    region: "americas",
    wikiTitle: "Chichen Itza",
    fallbackTradition:
      "Equinox serpent shadows, Sacred Cenote offerings & Maya-Toltec trade synthesis",
    fallbackLegacy:
      "Caracol window alignments tracked Venus's 584-day cycle and equinox sunsets across the Yucatán",
  },
  {
    slug: "machu-picchu-intihuatana",
    name: "Machu Picchu & Intihuatana Stone",
    kind: "sacred",
    year: 1450,
    yearSpan: [1438, 1572],
    coords: [-72.55, -13.16],
    region: "americas",
    wikiTitle: "Machu Picchu",
    fallbackTradition:
      "Inca dry-stone cloud-forest sanctuary framed around sacred mountain peaks (apus)",
    fallbackLegacy:
      "Subterranean crushed-stone drains and spring canals stabilized terraced shrines in extreme mountain rains",
  },
  {
    slug: "san-marcos-university-lima",
    name: "National University of San Marcos, Lima",
    kind: "learning",
    year: 1551,
    yearSpan: [1551, 2024],
    coords: [-77.08, -12.06],
    region: "americas",
    wikiTitle: "National University of San Marcos",
    fallbackTradition:
      "Oldest continuously operating chartered university in the Americas & Quechua chairs",
    fallbackLegacy:
      "Early chairs in Quechua grammar, civil law, and Andean medicine made Lima a continental intellectual hub",
  },
];

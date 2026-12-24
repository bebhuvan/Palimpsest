import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

/** 15 ancient braided crossroads dossiers across all eight world regions (Part A). */
export const BRAIDED_ANCIENT_A_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "dilmun-magan-gulf-2100bce",
    kind: "place",
    title: "Dilmun & Magan: Persian Gulf Copper & Pearl Trade (2100 BCE)",
    subtitle:
      "How Bahrain's sweetwater springs, Oman's copper mines, and Indus weights wired Early Bronze Age shipping",
    eraLabel: "Gulf Maritime Network · 2300–1750 BCE",
    focalYear: -2100,
    yearSpan: [-2300, -1750],
    region: "west-asia-north-africa",
    coords: [50.52, 26.22],
    zoom: 4.5,
    primaryQid: "Q748846",
    wpTitle: "Dilmun",
    headline:
      "Sailors from Ur met smelters from Oman and bead cutters from Gujarat on Bahrain's coral-stone docks.",
    paragraphs: [
      "Merchants sailing reed-and-bitumen vessels down the Persian Gulf transformed Bahrain—called Dilmun in Sumerian clay tablets—from a freshwater oasis into Eurasia's busiest Bronze Age transit port. Archaeological excavations at Saar and Qal'at al-Bahrain uncovered standardized stone balance weights built to the Harappan system alongside Mesopotamian cylinder seals, showing dockworkers weighed cargoes by Indus norms while stamping bills in cuneiform.",
      "Across the Strait of Hormuz lay Magan in coastal Oman, whose mountain furnaces roasted sulfide copper ores into heavy circular bun ingots packed on donkeys to Gulf ports. Ship manifests from Ur III broker Ea-nasir record disputes over delayed shipments, defective grades, and silver credit, revealing three distinct civilizations negotiating price and quality across salt water.",
    ],
    watchFor: [
      "Follow how Harappan chert cube weights operated as shared maritime metrology across Gulf harbors.",
      "Compare overland Elamite donkey routes with direct dhow-style copper runs between Oman, Bahrain, and Ur.",
    ],
    arcs: [
      {
        id: "arc-dilmun-magan-copper",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Magan (Oman Mines)", [56.7, 24.3]],
        to: ["Dilmun (Bahrain)", [50.52, 26.22]],
        label: "Omani Copper Ingot Maritime Lane",
        summary:
          "Coastal vessels carried smelted bun ingots north to Dilmun for transshipment to Mesopotamian workshops.",
        dossierSlug: "uruk-indus-2100bce",
      },
      {
        id: "arc-dilmun-meluhha-beads",
        kind: "craft",
        lenses: ["routes", "peoples"],
        from: ["Lothal & Meluhha", [72.25, 22.52]],
        to: ["Dilmun Oasis Docks", [50.52, 26.22]],
        label: "Indus Carnelian, Ivory & Cube-Weight Link",
        summary:
          "Guajarati bead drills and Indus stone weights anchored shared commercial standards inside Gulf trading houses.",
        dossierSlug: "uruk-indus-2100bce",
      },
    ],
    beacons: [
      {
        id: "b-dilmun-magan-gulf-2100bce",
        title: "Dilmun & Magan Gulf Trade",
        placeLabel: "Saar, Bahrain & Oman",
        hook: "Sumerian tablets, Omani copper mines, and Indus stone weights braided along Bronze Age coral harbors.",
        lenses: ["routes", "craft", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Ur-Nammu",
        role: "Founder of Ur III State Trade",
        reignLabel: "2112–2095 BCE",
        startYear: -2112,
        endYear: -2095,
        qid: "Q297417",
        highlight: true,
        blurb:
          "Reopened Persian Gulf maritime lanes directly from Ur to Magan to secure tin and copper for state temples.",
      },
      {
        name: "Ea-nasir",
        role: "Ur Merchant of Dilmun Copper",
        reignLabel: "fl. c. 1750 BCE",
        startYear: -1780,
        endYear: -1740,
        blurb:
          "Saved dozens of clay complaint letters in his mudbrick house after delivering subpar ingots to irate buyers.",
      },
    ],
    contemporaries: [
      {
        name: "Harappan Craft Guilds",
        role: "Urban Bead & Weight Makers",
        place: "Lothal & Mohenjo-daro",
        region: "south-asia",
        birthYear: -2200,
        deathYear: -1900,
        blurb:
          "Built brick tidal docks in Gujarat to ship etched carnelian beads and teakwood toward Bahrain.",
      },
      {
        name: "Mentuhotep II",
        role: "Reunifier of Middle Kingdom Egypt",
        place: "Thebes, Nile Valley",
        region: "west-asia-north-africa",
        birthYear: -2060,
        deathYear: -2010,
        blurb:
          "Rebuilt Red Sea expeditions toward Punt at the same moment Gulf fleets docked at Saar.",
      },
    ],
    entities: [
      {
        slug: "dilmun-oasis-entrepot",
        qid: "Q748846",
        wpTitle: "Dilmun",
        kind: "event",
        facet: "exchange",
        name: "Dilmun Trading Polity",
        subtitle: "Bahrain & eastern Arabian maritime hub",
        dateLabel: "2300–1750 BCE",
        shortBlurb:
          "Sweetwater limestone islands whose burial mounds and ports linked Mesopotamia directly with Indus towns.",
        longBlurb:
          "Rich artesian springs allowed sailors provisioning desert crossings to load dates, pearls, and copper while weighing cargo with Indus cubes.",
        coords: [50.52, 26.22],
        facts: [
          ["Key Site", "Qal'at al-Bahrain & Saar settlement"],
          ["Exports", "Dates, freshwater, pearls, transshipped copper"],
        ],
        relatedSlugs: ["magan-copper-land", "meluhha-indus-trade", "saar-stamp-seals"],
      },
      {
        slug: "magan-copper-land",
        qid: "Q1429914",
        wpTitle: "Magan (civilization)",
        kind: "event",
        facet: "craft",
        name: "Magan (Oman Metallurgy)",
        subtitle: "Southeastern Arabian copper mining belt",
        dateLabel: "2500–1800 BCE",
        shortBlurb:
          "Hajar Mountain smelting settlements supplying Mesopotamia's primary Bronze Age raw copper ingots.",
        longBlurb:
          "Excavations across northern Oman revealed extensive slag heaps, beehive tombs, and boat-building yards bound in imported bitumen.",
        coords: [56.7, 24.3],
        facts: [
          ["Resource", "Oman ophiolite copper deposits & diorite stone"],
          ["Shipping", "Leather-and-reed craft waterproofed with mineral pitch"],
        ],
        relatedSlugs: ["dilmun-oasis-entrepot", "copper-smelting-craft"],
      },
      {
        slug: "meluhha-indus-trade",
        qid: "Q483421",
        wpTitle: "Meluhha",
        kind: "event",
        facet: "exchange",
        name: "Meluhha (Indus Gulf Voyagers)",
        subtitle: "Sumerian exonym for Indus cities",
        dateLabel: "2350–1900 BCE",
        shortBlurb:
          "Famed sea merchants bringing lapis, carnelian, water buffalo, and ivory combs into Mesopotamian markets.",
        longBlurb:
          "Translators living in Lagash bore official Meluhha interpreter titles while Harappan villagers settled inside Sumerian suburbs.",
        coords: [68.14, 27.33],
        facts: [
          ["Identification", "Indus Valley Civilization coast & Gujarat"],
          ["Trade Goods", "Etched carnelian, lapis, shell, tropical hardwoods"],
        ],
        relatedSlugs: ["dilmun-oasis-entrepot", "saar-stamp-seals"],
      },
      {
        slug: "saar-stamp-seals",
        qid: "Q1569993",
        wpTitle: "Saar, Bahrain",
        kind: "artifact",
        facet: "daily-life",
        name: "Saar Gulf Seals",
        subtitle: "Circular steatite merchant stamps",
        dateLabel: "2000–1800 BCE",
        shortBlurb:
          "Soft soapstone button seals carved with gazelles, sailors, and palms binding Gulf partnerships.",
        longBlurb:
          "Saar's terraced limestone houses kept domestic kitchens, fish bones, and carved Dilmun stamp seals sealed beneath windblown sand.",
        coords: [50.48, 26.19],
        facts: [
          ["Material", "Chlorite-steatite fired white in kilns"],
          ["Hybrid Design", "Indus animal forms combined with Gulf circular style"],
        ],
        relatedSlugs: ["dilmun-oasis-entrepot", "copper-smelting-craft"],
      },
      {
        slug: "copper-smelting-craft",
        qid: "Q766401",
        wpTitle: "Copper extraction",
        kind: "work",
        facet: "craft",
        name: "Bronze Age Copper Smelting",
        subtitle: "Roasting malachite and chalcopyrite ores",
        dateLabel: "3000–1500 BCE",
        shortBlurb:
          "Multi-step charcoal furnace reduction turning green Omani ores into transportable heavy bun ingots.",
        longBlurb:
          "Mixing small percentages of imported arsenic or tin lowered melting temperature and multiplied hardness for sickles, adzes, and temple reliefs.",
        facts: [
          ["Alloy Shift", "Arsenical bronze giving way to tin-bronze"],
          ["Byproduct", "Vitreous black iron-silicate slag hills in Oman"],
        ],
        relatedSlugs: ["magan-copper-land", "dilmun-oasis-entrepot"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Nanni's Complaint Clay Tablet to Copper Trader Ea-nasir",
      author: "Merchant Nanni at Ur",
      recipient: "Ea-nasir",
      dateline: "Ur, c. 1750 BCE",
      year: -1750,
      origin: ["Ur, Mesopotamia", [46.1, 30.96]],
      destination: ["Dilmun Wharf Houses", [50.52, 26.22]],
      fallbackExcerpt:
        "You put ingots which were not good before my messenger and said: If you want to take them, take them; if you do not want to take them, go away! What do you take me for, that you treat somebody like me with such contempt?",
      editorialContext:
        "Old Babylonian clay letter excavated from Ur's domestic quarter showing everyday merchant accountability along the Dilmun copper route.",
    },
  },

  {
    slug: "knossos-minoan-sea-1600bce",
    kind: "place",
    title: "Knossos, Thera & the Minoan Sea Crossroads (1600 BCE)",
    subtitle:
      "Labyrinthine palace storerooms, bull-leaping frescoes, undeciphered Linear A tablets, and Aegean trade",
    eraLabel: "Bronze Age Aegean · 1900–1400 BCE",
    focalYear: -1600,
    yearSpan: [-1900, -1400],
    region: "europe",
    coords: [25.16, 35.3],
    zoom: 5.0,
    primaryQid: "Q173527",
    wpTitle: "Knossos",
    headline:
      "Multi-story Cretan palaces redistributed olive oil, saffron, and Cypriot copper long before classical Greek city-states.",
    paragraphs: [
      "Set beside fertile Cretan valleys yet built without heavy outer perimeter ramparts, Knossos and sister palaces at Phaistos and Malia functioned as seismic-engineered workshops, ritual theater courts, and textile warehouses. Fresco painters trained in techniques shared with Egyptian and Syrian Nile Delta ateliers adorned lime plaster walls while damp, capturing blue vervet monkeys, saffron pickers, and leaping acrobats.",
      "Scribes recorded palace rations and bronze tallies in Linear A, a non-Greek syllabary still undeciphered today, before volcanic devastation at nearby Thera (Santorini) shook Mediterranean trade. Within generations Mycenaean administrators adapted Minoan script into Linear B to record archaic Greek inventories before the broader Bronze Age collapse.",
    ],
    watchFor: [
      "Trace Egyptian lapis lazuli, Cypriot oxhide copper, and Baltic amber turning up inside Aegean shipwrecks.",
      "Notice how two sequential scripts—Linear A and Linear B—preserve different tongues on identical Cretan clay islands.",
    ],
    arcs: [
      {
        id: "arc-knossos-thera-akrotiri",
        kind: "ecology",
        lenses: ["shocks", "craft"],
        from: ["Thera (Santorini Volcano)", [25.4, 36.4]],
        to: ["Knossos Palace, Crete", [25.16, 35.3]],
        label: "Thera Eruption & Pumice Shockwave",
        summary:
          "Cataclysmic Aegean caldera eruption buried Akrotiri intact and sent pumice rafts and tsunamis onto Crete.",
      },
      {
        id: "arc-knossos-tell-el-dabaa",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Knossos Guilds", [25.16, 35.3]],
        to: ["Avaris (Nile Delta)", [31.82, 30.79]],
        label: "Minoan True-Fresco Artisans in Egypt",
        summary:
          "Aegean bull-leaping lime plaster murals excavated inside Hyksos-era Avaris point to traveling Cretan painters.",
      },
    ],
    beacons: [
      {
        id: "b-knossos-minoan-sea-1600bce",
        title: "Knossos & Minoan Crete",
        placeLabel: "Heraklion, Crete",
        hook: "Multi-story Minoan palaces connecting Cypriot copper, Egyptian fresco painters, and Europe's earliest scripts.",
        lenses: ["craft", "routes", "shocks"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Neopalatial Palace Builders",
        role: "Cretan Seismic Engineers",
        reignLabel: "c. 1700–1450 BCE",
        startYear: -1700,
        endYear: -1450,
        highlight: true,
        blurb:
          "Raised timber-laced ashlar gypsum halls, terracotta drains, and sunken light-wells after devastating earthquakes.",
      },
      {
        name: "Mycenaean Knossos Scribes",
        role: "Early Linear B Administrators",
        reignLabel: "c. 1450–1370 BCE",
        startYear: -1450,
        endYear: -1370,
        blurb:
          "Adapted Cretan syllabic signs to register Greek chariot wheels, coriander spice, and sheep herds on baked clay.",
      },
    ],
    contemporaries: [
      {
        name: "Hatshepsut's Red Sea Fleet",
        role: "Egyptian New Kingdom Maritime",
        place: "Thebes & Punt",
        region: "west-asia-north-africa",
        birthYear: -1507,
        deathYear: -1458,
        blurb:
          "Egyptian tomb paintings explicitly depicted Minoan envoys ('Keftiu') bringing oxhide ingots and metal vessels.",
      },
      {
        name: "Shang Early Bronze Casters",
        role: "Yellow River Foundries",
        place: "Zhengzhou, China",
        region: "east-asia",
        birthYear: -1600,
        deathYear: -1400,
        blurb:
          "Cast massive ceremonial bronze cauldrons across Eurasia at the height of Minoan Crete.",
      },
    ],
    entities: [
      {
        slug: "minoan-creta-culture",
        qid: "Q134178",
        wpTitle: "Minoan civilization",
        kind: "event",
        facet: "craft",
        name: "Minoan Crete",
        subtitle: "Europe's first literate palace society",
        dateLabel: "2700–1420 BCE",
        shortBlurb:
          "Maritime Cretan network uniting mountain shrines, polychrome Kamares pottery, and wide-ranging sea lanes.",
        longBlurb:
          "Skilled in gold granulation, rock-crystal lens carving, and urban terracotta plumbing, Minoans traded saffron and patterned cloth across the Levant.",
        coords: [25.16, 35.3],
        facts: [
          ["Core Sites", "Knossos, Phaistos, Malia, Zakros"],
          ["Exports", "Textiles, timber, saffron, stirrup jars of perfumed oil"],
        ],
        relatedSlugs: ["linear-a-cretan", "linear-b-greek", "thera-eruption-1600bce"],
      },
      {
        slug: "linear-a-cretan",
        qid: "Q30972",
        wpTitle: "Linear A",
        kind: "work",
        facet: "beliefs",
        name: "Linear A Script",
        subtitle: "Undeciphered Minoan clay syllabary",
        dateLabel: "1800–1450 BCE",
        shortBlurb:
          "Over eighty phonetic signs and commodity ideograms stamped onto clay roundels, stone libation tables, and jars.",
        longBlurb:
          "Despite sharing many glyph shapes with deciphered Linear B, the underlying Minoan language resists Indo-European and Semitic classification.",
        coords: [25.16, 35.3],
        facts: [
          ["Signs", "~90 core syllabograms plus fractions"],
          ["Status", "Language family remains an open linguistic mystery"],
        ],
        relatedSlugs: ["minoan-creta-culture", "linear-b-greek"],
      },
      {
        slug: "linear-b-greek",
        qid: "Q190102",
        wpTitle: "Linear B",
        kind: "work",
        facet: "voices",
        name: "Linear B Archive Tablets",
        subtitle: "Earliest attested written Greek",
        dateLabel: "1450–1200 BCE",
        shortBlurb:
          "Accidentally baked by palace fires, administrative clay slips cracked by Michael Ventris reveal Mycenaean Greek.",
        longBlurb:
          "Over 3,000 Linear B tablets at Knossos detail wool quotas, bronze smith allotments, and offerings to Poseidon and Athena.",
        coords: [25.16, 35.3],
        facts: [
          ["Decipherer", "Michael Ventris & Alice Kober / John Chadwick (1952)"],
          ["Age", "Five centuries older than Homeric alphabets"],
        ],
        relatedSlugs: ["linear-a-cretan", "minoan-creta-culture"],
      },
      {
        slug: "thera-eruption-1600bce",
        qid: "Q1144693",
        wpTitle: "Minoan eruption",
        kind: "event",
        facet: "earth",
        name: "Thera Volcanic Eruption",
        subtitle: "VEI 7 Bronze Age caldera blast",
        dateLabel: "c. 1620–1530 BCE",
        shortBlurb:
          "Massive Aegean volcanic blast sealing the coastal town of Akrotiri beneath meters of white pumice ash.",
        longBlurb:
          "Ash fall, acoustic blasts, and marine tsunamis battered northern Crete's ports and altered regional power across the eastern Mediterranean.",
        coords: [25.4, 36.4],
        facts: [
          ["Preservation", "Multistory Akrotiri wall frescoes frozen beneath tephra"],
          ["Impact", "Ash traces identified in Nile Delta cores and Anatolia"],
        ],
        relatedSlugs: ["minoan-creta-culture", "knossos-minoan-sea-1600bce"],
      },
    ],
  },

  {
    slug: "san-lorenzo-olmec-1100bce",
    kind: "place",
    title: "San Lorenzo, La Venta & the Olmec Heartland (1100 BCE)",
    subtitle:
      "Ten-ton basalt heads floated along riverine jungles, rubber ballcourts, jade axes, and Mesoamerica's mother matrix",
    eraLabel: "Preclassic Mesoamerica · 1400–400 BCE",
    focalYear: -1100,
    yearSpan: [-1400, -400],
    region: "americas",
    coords: [-94.75, 17.75],
    zoom: 4.5,
    primaryQid: "Q135364",
    wpTitle: "Olmecs",
    headline:
      "Along muddy Veracruz estuaries, Olmec stoneworkers hauled volcanic basalt ninety kilometers and pioneered cacao processing and rubber ballgames.",
    paragraphs: [
      "San Lorenzo rose atop a reshaped earthen plateau laced with subterranean basalt aqueduct channels above seasonal Coatzacoalcos floodplains. Teams hauled dark basalt blocks up to forty tons from the distant Tuxtla Mountains by balsa rafts and log rollers, sculpting individualized colossal heads whose flat noses, tight helmets, and expressive lips portrayed real historical rulers rather than anonymous idols.",
      "Rather than ruling an iron-fisted empire, Olmec centers exchanged stingray spines, polished iron-ore mirrors, greenstone jadite from Guatemala's Motagua Valley, and obsidian blades with highland Valley of Mexico and Oaxaca villages. Rubber spheres cured with morning-glory sap inside lowland river towns gave the world vulcanized elasticity and Mesoamerica's sacred ballgame tradition.",
    ],
    watchFor: [
      "Notice chemical signatures inside San Lorenzo bowls reveal cacao-theobromine drinks fermented centuries earlier than Maya courts.",
      "Trace green jadite and magnetite mirrors flowing outward into Monte Albán and highland Mexican sanctuaries.",
    ],
    arcs: [
      {
        id: "arc-olmec-tuxtla-basalt",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Tuxtla Basalt Quarries", [-95.2, 18.45]],
        to: ["San Lorenzo Terrace", [-94.75, 17.75]],
        label: "Long-Distance Volcanic Basalt Rafting",
        summary:
          "Crews hauled multi-ton monolithic boulders over coastal wetlands and rivers to carve royal portraits.",
      },
      {
        id: "arc-olmec-motagua-jade",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: ["Motagua Jadeite Valleys", [-89.5, 15.0]],
        to: ["La Venta Plaza", [-94.04, 18.1]],
        label: "Blue-Green Jadeite Ritual Exchange",
        summary:
          "Rare translucent jade celts moved overland from Guatemalan mountains to lowland Olmec mound burials.",
      },
    ],
    beacons: [
      {
        id: "b-san-lorenzo-olmec-1100bce",
        title: "Olmec Gulf Coast Heartland",
        placeLabel: "San Lorenzo & La Venta, Veracruz",
        hook: "Monolithic basalt portraits, natural-rubber ballcourts, and early Mesoamerican jade and cacao routes.",
        lenses: ["craft", "routes", "beliefs"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "olmec-civilization",
    rulers: [
      {
        name: "San Lorenzo Monarchs",
        role: "Portrayed on Basalt Heads 1–10",
        reignLabel: "c. 1200–900 BCE",
        startYear: -1200,
        endYear: -900,
        highlight: true,
        blurb:
          "Monumental thrones later recarved into distinct ruler portrait heads across San Lorenzo's red-clay ridge.",
      },
      {
        name: "La Venta Astronomer-Chiefs",
        role: "Complex A & Great Pyramid",
        reignLabel: "c. 900–400 BCE",
        startYear: -900,
        endYear: -400,
        blurb:
          "Buried serpentine mosaic pavements three meters underground along a strict astronomical north-south axis.",
      },
    ],
    contemporaries: [
      {
        name: "Chavín Stone Carvers",
        role: "Highland Andean Sanctuary Builders",
        place: "Ancash, Peru",
        region: "americas",
        birthYear: -1100,
        deathYear: -500,
        blurb:
          "Developed granite jaguar-serpent iconography across Andean passes as La Venta rose in Tabasco.",
      },
      {
        name: "Zhou Bronze Guilds",
        role: "Chinese Ritual Inscription Casters",
        place: "Luoyang & Chang'an",
        region: "east-asia",
        birthYear: -1046,
        deathYear: -771,
        blurb:
          "Inscribed dynasty-founding bronzes on the far side of the Pacific while Olmec sculptors raised La Venta.",
      },
    ],
    entities: [
      {
        slug: "san-lorenzo-veracruz",
        qid: "Q772613",
        wpTitle: "San Lorenzo Tenochtitlán",
        kind: "event",
        facet: "rulers",
        name: "San Lorenzo Tenochtitlán",
        subtitle: "Oldest Olmec urban terrace complex",
        dateLabel: "1400–900 BCE",
        shortBlurb:
          "Artificial gravel-and-clay plateau hosting basalt drain pipes, workshops, and royal monumental portraits.",
        longBlurb:
          "Excavations revealed tiered domestic elites and artisan quarters recycling royal basalt thrones into memorial heads.",
        coords: [-94.75, 17.75],
        facts: [
          ["Engineering", "Carved interlocking U-shaped basalt aqueduct channels"],
          ["Scale", "Estimated 10,000 inhabitants at peak"],
        ],
        relatedSlugs: ["olmec-colossal-heads", "la-venta-tabasco"],
      },
      {
        slug: "olmec-colossal-heads",
        qid: "Q3062269",
        wpTitle: "Olmec colossal heads",
        kind: "artifact",
        facet: "craft",
        name: "Colossal Heads",
        subtitle: "Monolithic basalt ruler portraits",
        dateLabel: "1200–900 BCE",
        shortBlurb:
          "Seventeen monumental helmeted basalt sculptures weighing up to 50 tons with distinct individual features.",
        longBlurb:
          "Crafted using stone hammers and wooden drills without iron tools, each head preserves specific headgear insignias.",
        coords: [-94.75, 17.75],
        facts: [
          ["Max Height", "3.4 meters (Cobata head)"],
          ["Quarries", "Cerro Cintepec volcano, Tuxtla range"],
        ],
        relatedSlugs: ["san-lorenzo-veracruz", "la-venta-tabasco"],
      },
      {
        slug: "la-venta-tabasco",
        qid: "Q913166",
        wpTitle: "La Venta",
        kind: "event",
        facet: "beliefs",
        name: "La Venta Ceremonial City",
        subtitle: "Fluted clay volcano pyramid & buried mosaics",
        dateLabel: "900–400 BCE",
        shortBlurb:
          "Island mound complex famous for monumental basalt columns and 1,000-ton serpentine offerings.",
        longBlurb:
          "La Venta's rulers interred emerald-green serpentine blocks beneath clean colored sands as ritual offerings to earth deities.",
        coords: [-94.04, 18.1],
        facts: [
          ["Landmark", "33-meter fluted earthen Complex C pyramid"],
          ["Astronomy", "Aligned 8 degrees west of true north"],
        ],
        relatedSlugs: ["san-lorenzo-veracruz", "mesoamerican-ballgame"],
      },
      {
        slug: "mesoamerican-ballgame",
        qid: "Q610098",
        wpTitle: "Mesoamerican ballgame",
        kind: "work",
        facet: "daily-life",
        name: "Latex Rubber Ballgame",
        subtitle: "Polymer vulcanization & civic sport",
        dateLabel: "1600 BCE–1520 CE",
        shortBlurb:
          "Hip-ball contest invented along Gulf rubber groves where 'Olmec' literally meant Nahuatl 'Rubber People'.",
        longBlurb:
          "El Manatí bog excavations yielded actual preserved rubber spheres dated to 1600 BCE treated with Ipomoea morning-glory latex chemistry.",
        coords: [-94.68, 17.73],
        facts: [
          ["Chemistry", "Castilla elastica sap mixed with vine sulfur"],
          ["Etymology", "Nahuatl 'Olman': land of rubber"],
        ],
        relatedSlugs: ["la-venta-tabasco", "olmec-colossal-heads"],
      },
    ],
  },

  {
    slug: "chavin-de-huantar-700bce",
    kind: "place",
    title: "Chavín de Huántar: Andean Acoustic Temples & Shell Links (700 BCE)",
    subtitle:
      "Subterranean water-roaring stone labyrinths, Pacific Spondylus shells, and high-altitude South American exchange",
    eraLabel: "Andean Early Horizon · 900–200 BCE",
    focalYear: -700,
    yearSpan: [-900, -200],
    region: "americas",
    coords: [-77.18, -9.59],
    zoom: 4.7,
    primaryQid: "Q732554",
    wpTitle: "Chavín de Huántar",
    headline:
      "At 3,150 meters in Peru's Cordillera Blanca, priests engineered roaring underground water galleries uniting rainforest, desert, and coast.",
    paragraphs: [
      "Nestled where two mountain streams meet between Ecuador's thorny coast and the Amazon foothills, Chavín de Huántar served not as an imperial fortress but as an oracle pilgrimage center. Stone builders threaded pressurized hydraulic canals beneath dressed granite plazas so torrential rush echoed through dark galleries around the 4.5-meter Lanzón dagger monolith, synchronizing conch-shell trumpets with crashing mountain acoustic resonance.",
      "Because Chavín artists blended highland llamas with Amazonian harpy eagles, black caimans, jaguars, and fiery red coastal Spondylus shells, pilgrims returned home wearing shared ceramic and woven motifs from Piura to Cusco. Metallurgy in hammered gold, textiles painted with coastal dyes, and coastal obsidian linked diverse ecological zones without conquering armies.",
    ],
    watchFor: [
      "Notice how warm-water Ecuadorian Spondylus shells functioned as sacred rain-divination currency atop freezing Andean passes.",
      "Hear the deliberate acoustic engineering of Strombus conch pututus inside stone drainage ducts.",
    ],
    arcs: [
      {
        id: "arc-chavin-spondylus-ecuador",
        kind: "pilgrimage",
        lenses: ["routes", "beliefs"],
        from: ["Santa Elena Coast (Ecuador)", [-80.9, -2.2]],
        to: ["Chavín de Huántar", [-77.18, -9.59]],
        label: "Warm-Water Spondylus & Conch Route",
        summary:
          "Divers harvested spiky red oysters off Ecuador for rituals atop Peru's Cordillera Blanca.",
      },
      {
        id: "arc-chavin-paracas-textiles",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Chavín Valley", [-77.18, -9.59]],
        to: ["Paracas Peninsula", [-76.25, -13.86]],
        label: "Staff-Deity Motifs & Alpaca Dye Exchange",
        summary:
          "Chavín feline and staff symbols traveled south to inspire shimmering Paracas coastal cotton and camelid wool mantles.",
      },
    ],
    beacons: [
      {
        id: "b-chavin-de-huantar-700bce",
        title: "Chavín de Huántar Oracle",
        placeLabel: "Ancash, Peruvian Andes",
        hook: "Hydraulic-acoustic stone labyrinths connecting Amazon jaguars, highland llamas, and Ecuadorian ocean shells.",
        lenses: ["beliefs", "craft", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Old Temple Stone Designers",
        role: "Galleries & Lanzón Builders",
        reignLabel: "c. 900–500 BCE",
        startYear: -900,
        endYear: -500,
        highlight: true,
        blurb:
          "Laid out U-shaped granite courts and subterranean hydraulic acoustics around the central Lanzón shaft.",
      },
      {
        name: "New Temple Black-and-White Portal",
        role: "Later Horizon Craftsmen",
        reignLabel: "c. 500–200 BCE",
        startYear: -500,
        endYear: -200,
        blurb:
          "Added sunken circular courts, tenoned stone transformation heads, and monumental Raimondi Stela reliefs.",
      },
    ],
    contemporaries: [
      {
        name: "Chankillo Solar Observers",
        role: "Coastal Peruvian Horizon Towers",
        place: "Casma Valley, Peru",
        region: "americas",
        birthYear: -400,
        deathYear: -100,
        blurb:
          "Built thirteen hilltop observatory towers on Peru's coast during Chavín's late Horizon centuries.",
      },
      {
        name: "Ashurbanipal of Nineveh",
        role: "Neo-Assyrian Library Patron",
        place: "Nineveh, Mesopotamia",
        region: "west-asia-north-africa",
        birthYear: -685,
        deathYear: -631,
        blurb:
          "Assembled cuneiform scholarly libraries in Iraq while Chavín priests expanded their circular plaza.",
      },
    ],
    entities: [
      {
        slug: "chavin-culture-horizon",
        qid: "Q13341477",
        wpTitle: "Chavín culture",
        kind: "event",
        facet: "beliefs",
        name: "Chavín Horizon Tradition",
        subtitle: "Pan-Andean religious & artisan network",
        dateLabel: "900–200 BCE",
        shortBlurb:
          "First widespread cultural synthesis linking coast, highlands, and upper Amazon through carved stone and wool textiles.",
        longBlurb:
          "Unlike centralized states, Chavín spread prestige styles, painted cotton wall hangings, and silverwork along llama caravan trails.",
        coords: [-77.18, -9.59],
        facts: [
          ["Elevation", "3,150 m in the Mosna river valley"],
          ["Acoustic Tools", "Twenty Strombus galeatus shell trumpets found intact"],
        ],
        relatedSlugs: ["lanzon-deity-stele", "spondylus-mullu-shell", "paracas-peninsula-weavers"],
      },
      {
        slug: "lanzon-deity-stele",
        qid: "Q1444526",
        wpTitle: "Lanzón",
        kind: "artifact",
        facet: "beliefs",
        name: "Lanzón Monolith",
        subtitle: "4.5-meter subterranean granite pillar",
        dateLabel: "c. 850 BCE",
        shortBlurb:
          "Pointed white granite blade wedged floor-to-ceiling inside dark stone chambers depicting a fanged smiling deity.",
        longBlurb:
          "Channels carved atop its shaft received liquid offerings poured from chambers immediately above, dripping onto the smiling fanged face.",
        coords: [-77.18, -9.59],
        facts: [
          ["Height", "4.53 meters of single dressed white granite"],
          ["Setting", "Cruciform chamber inside Old Temple labyrinth"],
        ],
        relatedSlugs: ["chavin-culture-horizon", "spondylus-mullu-shell"],
      },
      {
        slug: "spondylus-mullu-shell",
        qid: "Q649156",
        wpTitle: "Spondylus",
        kind: "work",
        facet: "exchange",
        name: "Spondylus (Mullu) Shells",
        subtitle: "Sacred warm-ocean rain barometer",
        dateLabel: "1000 BCE–1532 CE",
        shortBlurb:
          "Deep-diving coastal thorny oysters prized across Andean peaks as offerings for mountain rains and fertile harvests.",
        longBlurb:
          "Because Spondylus thrives in tropical waters near Guayaquil, thousands of kilometers north of Lima, carrying it south required relay trade.",
        coords: [-80.9, -2.2],
        facts: [
          ["Quechua Name", "Mullu ('food of the gods')"],
          ["Carving", "Ground into luminous crimson beads and temple inlays"],
        ],
        relatedSlugs: ["chavin-culture-horizon", "paracas-peninsula-weavers"],
      },
      {
        slug: "paracas-peninsula-weavers",
        qid: "Q1127723",
        wpTitle: "Paracas culture",
        kind: "event",
        facet: "craft",
        name: "Paracas Desert Textile Guilds",
        subtitle: "Embroidered funerary mantles & cranial care",
        dateLabel: "800–100 BCE",
        shortBlurb:
          "Hyper-arid coastal ateliers knitting highland alpaca wool with local cotton in over 190 vivid mineral-and-cochineal hues.",
        longBlurb:
          "Desert sands preserved complex polychrome textiles alongside remarkably high surgical survival rates in cranial trepanation.",
        coords: [-76.25, -13.86],
        facts: [
          ["Materials", "Coastal cotton blended with highland vicuña and alpaca hair"],
          ["Color Range", "Cochineal crimson, indigo, and iron-oxideochres"],
        ],
        relatedSlugs: ["chavin-culture-horizon", "spondylus-mullu-shell"],
      },
    ],
  },

  {
    slug: "napata-kush-pyramids-700bce",
    kind: "place",
    title: "Napata, Gebel Barkal & Kush's 25th Dynasty (700 BCE)",
    subtitle:
      "Nubian pharaohs reuniting the Nile from Khartoum to the Mediterranean while raising steep sandstone pyramids",
    eraLabel: "Kingdom of Kush · 800–650 BCE",
    focalYear: -700,
    yearSpan: [-800, -590],
    region: "africa",
    coords: [31.83, 18.54],
    zoom: 4.5,
    primaryQid: "Q743282",
    wpTitle: "Napata",
    headline:
      "Emerging from Upper Nubia's fourth cataract, Kushite kings sailed north to rescue crumbling Egyptian temples and preserve classical texts.",
    paragraphs: [
      "Founded beneath the sheer sandstone mesa of Gebel Barkal near Nubia's fourth cataract, Napata controlled the Nile bend where desert trails bypassed treacherous rapids. King Piye and his successors Shabaka and Taharqa united Kush and divided Egypt into the Twenty-fifth Dynasty, governing the Nile valley from the Ethiopian foothills to Gaza for nearly a century.",
      "Far from destroying Nile monuments, Kushite rulers commissioned massive repairs at Karnak, engraved an archaic creation theology onto the black-basalt Shabaka Stone to save rotting papyrus lore, and revived pyramid tombs at El-Kurru and Nuri. High-status Kushite women held pivotal diplomatic roles as Divine Adoratrices of Amun in Thebes, cementing unity through religion and scholarship.",
    ],
    watchFor: [
      "Notice how Nubian steep-angled sandstone pyramids far outnumber Egypt's surviving pyramids.",
      "Read Piye's Victory Stela ordering mercy for citizens and strict care for captured horses.",
    ],
    arcs: [
      {
        id: "arc-napata-thebes-nile",
        kind: "diplomacy",
        lenses: ["peoples", "beliefs"],
        from: ["Gebel Barkal (Napata)", [31.83, 18.54]],
        to: ["Karnak & Thebes", [32.66, 25.72]],
        label: "Twenty-fifth Dynasty Nile Unification",
        summary:
          "Kushite monarchs and Divine Adoratrices governed Upper and Lower Egypt while restoring temples.",
      },
      {
        id: "arc-napata-tyre-levant",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Napata & Memphis", [31.2, 29.85]],
        to: ["Levant Frontier (Judah)", [35.2, 31.8]],
        label: "Kushite-Assyrian Clashes in the Levant",
        summary:
          "Taharqa's armies marched into Canaan to check Neo-Assyrian expansion under Sennacherib and Esarhaddon.",
      },
    ],
    beacons: [
      {
        id: "b-napata-kush-pyramids-700bce",
        title: "Napata & Kushite Nubia",
        placeLabel: "Karima, Northern Sudan",
        hook: "Nubian sandstone pyramids, Nile reunification, and the preservation of ancient Egyptian texts.",
        lenses: ["peoples", "beliefs", "craft"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Piye (Piankhi)",
        role: "Founder of 25th Kushite Dynasty",
        reignLabel: "744–714 BCE",
        startYear: -744,
        endYear: -714,
        qid: "Q315695",
        highlight: true,
        blurb:
          "Marched north from Napata, united divided Delta princes, and built the first Nubian pyramids at El-Kurru.",
      },
      {
        name: "Taharqa",
        role: "King of Kush & Egypt",
        reignLabel: "690–664 BCE",
        startYear: -690,
        endYear: -664,
        qid: "Q315714",
        blurb:
          "Monumental builder across Karnak, Kawa, and Nuri who defended Nile frontiers against Assyrian invasions.",
      },
    ],
    contemporaries: [
      {
        name: "Sargonid Assyrian Kings",
        role: "Mesopotamian Empire",
        place: "Nineveh, Iraq",
        region: "west-asia-north-africa",
        birthYear: -722,
        deathYear: -627,
        blurb:
          "Clashed repeatedly with Taharqa across the Sinai before Nubian power withdrew south to Napata and Meroë.",
      },
      {
        name: "Etruscan Iron Cities",
        role: "Mediterranean Confederations",
        place: "Tarquinia, Italy",
        region: "europe",
        birthYear: -750,
        deathYear: -600,
        blurb: "Imported Egyptian scarabs and ivory while Kush ruled Memphis.",
      },
    ],
    entities: [
      {
        slug: "twenty-fifth-dynasty-kush",
        qid: "Q737648",
        wpTitle: "Twenty-fifth Dynasty of Egypt",
        kind: "event",
        facet: "rulers",
        name: "25th Dynasty (Kushite Pharaohs)",
        subtitle: "Nubian monarchs governing the whole Nile",
        dateLabel: "744–656 BCE",
        shortBlurb:
          "Kushite kings reunified fragmented Egypt, restored Memphite texts, and erected colonnades across Thebes.",
        longBlurb:
          "By appointing princesses like Amenirdis I as High Priestesses at Karnak, Kush secured smooth governance without mass purges.",
        coords: [32.66, 25.72],
        facts: [
          ["Capital", "Napata & Memphis"],
          ["Legacy", "Saved archaic Memphite creation theology on stone"],
        ],
        relatedSlugs: ["piye-king-kush", "nubian-pyramids-el-kurru"],
      },
      {
        slug: "piye-king-kush",
        qid: "Q315695",
        wpTitle: "Piye",
        kind: "person",
        facet: "voices",
        name: "King Piye of Kush",
        subtitle: "Author of the Victory Stela",
        dateLabel: "r. 744–714 BCE",
        shortBlurb:
          "Devout reformer and horse enthusiast whose granite stela rebuked Delta lords for starving war-besieged steeds.",
        longBlurb:
          "After taking Hermopolis, Piye bypassed spoils first to inspect the city's stables, grieving that horses had suffered famine.",
        facts: [
          ["Tomb", "El-Kurru Pyramid Ku.17"],
          ["Inscription", "159 lines carved at Gebel Barkal Temple"],
        ],
        relatedSlugs: ["twenty-fifth-dynasty-kush", "nubian-pyramids-el-kurru"],
      },
      {
        slug: "nubian-pyramids-el-kurru",
        qid: "Q511686",
        wpTitle: "Nubian pyramids",
        kind: "artifact",
        facet: "craft",
        name: "Nubian Pyramids",
        subtitle: "Steep-faced royal tombs of Napata & Meroë",
        dateLabel: "720 BCE–350 CE",
        shortBlurb:
          "Over two hundred steep sandstone pyramids built for Kushite kings and queens across northern Sudan.",
        longBlurb:
          "Rising at sharper 60–75 degree angles than Giza, Napatan tombs topped rock-cut chambers with painted astronomical ceilings.",
        coords: [31.77, 18.41],
        facts: [
          ["Major Cemeteries", "El-Kurru, Nuri, Gebel Barkal, Meroë"],
          ["Count", "Roughly twice as many royal pyramids as Egypt"],
        ],
        relatedSlugs: ["twenty-fifth-dynasty-kush", "amun-karnak-barkal"],
      },
      {
        slug: "amun-karnak-barkal",
        qid: "Q58373",
        wpTitle: "Amun",
        kind: "work",
        facet: "beliefs",
        name: "Temple Cult of Amun (Pure Mountain)",
        subtitle: "Shared Nubian-Egyptian solar sovereignty",
        dateLabel: "1500 BCE–300 CE",
        shortBlurb:
          "Deity revered equally at Thebes and inside Gebel Barkal's sandstone pinnacle as guarantor of Nile floods.",
        longBlurb:
          "Kushite coronation processions marched between regional Amun shrines where priests affirmed royal legitimacy.",
        coords: [31.83, 18.54],
        facts: [
          ["Sacred Landmark", "Gebel Barkal ('Pure Mountain')"],
          ["Symbol", "Ram-headed deity crowned with sun disk"],
        ],
        relatedSlugs: ["twenty-fifth-dynasty-kush", "piye-king-kush"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Piye's Victory Stela Inspection of Hermopolis Stables",
      author: "King Piye of Napata",
      dateline: "Gebel Barkal, c. 728 BCE",
      year: -728,
      origin: ["Napata / Hermopolis", [31.83, 18.54]],
      fallbackExcerpt:
        "I swear, as Re loves me, as my nostrils are rejuvenated with life, that my horses were made to hunger is more grievous to my heart than every evil thing you have done in your wantonness!",
      editorialContext:
        "Carved into red granite at Gebel Barkal, Piye's royal annals vividly reveal Kushite ethical standards alongside military conquest.",
    },
  },

  {
    slug: "carthage-etruria-iberians-500bce",
    kind: "place",
    title: "Etruria, Tartessos & Phoenician West Mediterranean (500 BCE)",
    subtitle:
      "Bilingual gold tablets at Pyrgi, Iberian silver mines, Etruscan alphabets, and maritime craft before Rome",
    eraLabel: "West Mediterranean Triangle · 700–350 BCE",
    focalYear: -500,
    yearSpan: [-700, -350],
    region: "europe",
    coords: [11.75, 42.25],
    zoom: 4.5,
    primaryQid: "Q17161",
    wpTitle: "Etruscan civilization",
    headline:
      "Before Rome expanded, Etruscan smiths, Phoenician captains, and Iberian silver miners turned central-western sea lanes into a cosmopolitan craft web.",
    paragraphs: [
      "Along coastal Tuscany and Latium, Etruscan city-states drained marshes, dug arched stone sewers, mined Elba Island iron ores, and crafted refined filigree gold and glossy black bucchero pottery. Sailors from Carthage and Levantine cities docked right beside them—evidenced by the 500 BCE Pyrgi Tablets excavated north of Rome, bearing parallel inscriptions in Etruscan and Punic Phoencian on thin hammered gold.",
      "Meanwhile at Tartessos near southwestern Iberia's Río Tinto hills, local miners tapped vast silver seams coveted from Sardinian workshops at Tharros to Corinth and Tyre. Rather than living in isolation, women held property and legal names in Etruscan tombs, alphabets hopped from Euboean Greeks through Etruscans straight to early Latins, and Sardinian bronzes mingled with Punic glass beads.",
    ],
    watchFor: [
      "Compare Rome's later patriotic histories with actual bilingual Punic-Etruscan alliances carved in gold at Pyrgi.",
      "Follow how Etruscan letterforms bequeathed C, Q, and Latin script conventions directly to modern European writing.",
    ],
    arcs: [
      {
        id: "arc-pyrgi-carthage-etruria",
        kind: "diplomacy",
        lenses: ["beliefs", "routes"],
        from: ["Carthage Harbor", [10.33, 36.85]],
        to: ["Pyrgi & Caere (Etruria)", [11.96, 42.02]],
        label: "Punic–Etruscan Maritime Alliance",
        summary:
          "Shared naval treaties against Phocaean rivals accompanied bilingual Punic-Etruscan temple dedications.",
      },
      {
        id: "arc-tartessos-sardinia-silver",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Tartessos (Guadalquivir)", [-6.0, 37.3]],
        to: ["Tharros & Etruria", [8.44, 39.87]],
        label: "Iberian Silver & Cornish Tin Lane",
        summary:
          "Phoenician merchant hulls linked Spanish silver cupellation furnaces with Sardinian harbors and Tuscan foundries.",
      },
    ],
    beacons: [
      {
        id: "b-carthage-etruria-iberians-500bce",
        title: "Etruria, Tartessos & Sea Links",
        placeLabel: "Tarquinia & Pyrgi, Italy",
        hook: "Bilingual gold tablets, egalitarian Etruscan tombs, and Spanish silver mines predating Roman hegemony.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Thefarie Velianas",
        role: "Magistrate (Zilath) of Caere",
        reignLabel: "fl. c. 500 BCE",
        startYear: -520,
        endYear: -480,
        highlight: true,
        blurb:
          "Dedicated Pyrgi's twin gold tablets uniting Etruscan sanctuary devotion with Phoenician-Carthaginian Astarte.",
      },
      {
        name: "Arganthonios of Tartessos",
        role: "Silver-Rich Iberian Ruler",
        reignLabel: "c. 630–550 BCE",
        startYear: -630,
        endYear: -550,
        blurb:
          "Renowned in Mediterranean lore for silver hospitality offered to Ionian Phocaean maritime traders.",
      },
    ],
    contemporaries: [
      {
        name: "Themistocles of Athens",
        role: "Athenian Naval Strategist",
        place: "Athens, Greece",
        region: "europe",
        birthYear: -524,
        deathYear: -459,
        blurb:
          "Used Laureion silver to build triremes in the same decades Pyrgi traders traded with Carthage.",
      },
      {
        name: "Darius the Great",
        role: "Achaemenid Persian Emperor",
        place: "Persepolis, Iran",
        region: "west-asia-north-africa",
        birthYear: -550,
        deathYear: -486,
        blurb:
          "Integrated Levantine Phoenician fleets at Sidon while western Punic captains sealed treaties in Italy.",
      },
    ],
    entities: [
      {
        slug: "etruscan-federation",
        qid: "Q17161",
        wpTitle: "Etruscan civilization",
        kind: "event",
        facet: "craft",
        name: "Etruscan City-State Federation",
        subtitle: "Tuscan metallurgists, sewers & fresco artists",
        dateLabel: "800–250 BCE",
        shortBlurb:
          "Twelve Tuscan cities renowned for iron mining, arch architecture, hepatoscopy divination, and equal tomb banquets.",
        longBlurb:
          "Unlike classical Athens, Etruscan women dined openly at banquets, kept personal family names, and owned inscribed bronze mirrors.",
        coords: [11.75, 42.25],
        facts: [
          ["League Cities", "Tarquinia, Caere, Veii, Vulci, Volterra"],
          ["Craft", "Granulated goldwork and black bucchero ware"],
        ],
        relatedSlugs: [
          "etruscan-alphabet-script",
          "tartessos-iberia-silver",
          "tharros-sardinia-port",
        ],
      },
      {
        slug: "etruscan-alphabet-script",
        qid: "Q271565",
        wpTitle: "Etruscan alphabet",
        kind: "work",
        facet: "voices",
        name: "Etruscan Alphabet",
        subtitle: "Bridge from Greek to Latin letters",
        dateLabel: "700–100 BCE",
        shortBlurb:
          "Adapted from Euboean Greek colonists at Cumae and passed north directly into Roman and Alpine runes.",
        longBlurb:
          "Thousands of linen mummy wraps, mirror inscriptions, and bronze boundary stones preserve Etruscan's non-Indo-European tongue.",
        coords: [11.96, 42.02],
        facts: [
          ["Notable Text", "Liber Linteus mummy wrapping (Zagreb)"],
          ["Legacy", "Shaped Roman C/G phonetic split and numeral style"],
        ],
        relatedSlugs: ["etruscan-federation", "tharros-sardinia-port"],
      },
      {
        slug: "tartessos-iberia-silver",
        qid: "Q320416",
        wpTitle: "Tartessos",
        kind: "event",
        facet: "exchange",
        name: "Tartessos Silver Culture",
        subtitle: "Andalusian Atlantic-Mediterranean crossroads",
        dateLabel: "850–500 BCE",
        shortBlurb:
          "Southwestern Iberian network smelting Río Tinto silver ores for export across Phoenician and Greek markets.",
        longBlurb:
          "Archaeological finds at Cancho Roano and El Carambolo showcase native gold treasure chests crafted with Orientalizing motifs.",
        coords: [-6.0, 37.3],
        facts: [
          ["Mineral Core", "Río Tinto & Sierra Morena silver-lead veins"],
          ["Ports", "Huelva, Gadir (Cádiz) nearby"],
        ],
        relatedSlugs: ["etruscan-federation", "tharros-sardinia-port"],
      },
      {
        slug: "tharros-sardinia-port",
        qid: "Q736689",
        wpTitle: "Tharros",
        kind: "event",
        facet: "exchange",
        name: "Tharros Punic-Nuragic Port",
        subtitle: "Western Mediterranean Sardinia hub",
        dateLabel: "750–200 BCE",
        shortBlurb:
          "Peninsular Phoenician and Carthaginian harbor perched atop Nuragic stone settlements overlooking Tyrrhenian lanes.",
        longBlurb:
          "Goldsmith workshops at Tharros produced jasper scarab rings, obsidian blades, and glass pendants traded across Sardinia and Italy.",
        coords: [8.44, 39.87],
        facts: [
          ["Location", "Sinis Peninsula, western Sardinia"],
          ["Heritage", "Merged indigenous Nuragic stone towers with Punic urbanism"],
        ],
        relatedSlugs: ["tartessos-iberia-silver", "etruscan-federation"],
      },
    ],
  },

  {
    slug: "nok-niger-iron-400bce",
    kind: "place",
    title: "Nok, Taruga & Early West African Iron Smelters (400 BCE)",
    subtitle:
      "Independent clay-shaft bloomery iron, hollow terracotta portraits, and forest-savanna oil-palm agronomy",
    eraLabel: "West African Early Iron Age · 900 BCE–200 CE",
    focalYear: -400,
    yearSpan: [-900, 200],
    region: "africa",
    coords: [8.03, 9.5],
    zoom: 4.5,
    primaryQid: "Q927291",
    wpTitle: "Nok culture",
    headline:
      "Along central Nigeria's Jos foothills, villagers smelted iron inside tall clay chimneys while firing expressive hollow terracotta busts.",
    paragraphs: [
      "Archaeological fieldwork at Taruga, Samun Dukiya, and Janruwa overturned colonial assumptions that metalworking arrived south of the Sahara only late via North Africa. Radiocarbon dates across central Nigeria show Nok ironworkers firing clay bloomery furnaces and forging iron axes alongside ground stone celts by the first millennium BCE, cultivating pearl millet, cowpeas, and savanna oil palms.",
      "Over hundreds of square kilometers on Nigeria's plateau, potters using identical mineral clay mixes—even across distant villages—sculpted life-sized hollow terracotta heads marked by perforated triangular eyes, intricate hairstyles, and calm dignity before open bonfires. Rather than a top-down imperial court, standardized ceramic clays imply traveling specialists or shrine rituals linking dozens of dispersed farming communities.",
    ],
    watchFor: [
      "Look at how iron-working efficiency cleared tough savanna soils for pearl millet and cowpea expansion across West Africa.",
      "Compare Taruga's natural-draft clay furnace chimneys with open charcoal ceramic bonfires producing unshattered life-size heads.",
    ],
    arcs: [
      {
        id: "arc-nok-taruga-smelting",
        kind: "craft",
        lenses: ["craft", "peoples"],
        from: ["Jos Tin & Iron Plateau", [8.89, 9.9]],
        to: ["Taruga & Nok Valleys", [8.03, 9.5]],
        label: "Jos Plateau Clay-Furnace Iron Belt",
        summary:
          "Ore smelters supplied durable agricultural hoes, chisels, and arrowheads to pearl-millet farmers.",
      },
      {
        id: "arc-nok-sahel-millet",
        kind: "crop",
        lenses: ["routes", "craft"],
        from: ["West Sahel Pearl Millet Belt", [-2.0, 14.0]],
        to: ["Central Nigerian Nok Farms", [8.03, 9.5]],
        label: "Sahel Millet & Cowpea Savanna Diet",
        summary:
          "Charred seeds inside Nok cooking pots combine Sahelian grains with Niger forest oil-palm fruits.",
      },
    ],
    beacons: [
      {
        id: "b-nok-niger-iron-400bce",
        title: "Nok & Taruga Iron Age",
        placeLabel: "Jos Plateau, Nigeria",
        hook: "West Africa's pioneering bloomery iron smelters and iconic life-size terracotta figure sculptors.",
        lenses: ["craft", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Taruga Furnace Guilds",
        role: "Early African Ironworkers",
        reignLabel: "c. 700–200 BCE",
        startYear: -700,
        endYear: -200,
        highlight: true,
        blurb:
          "Thirteen slag-ringed clay furnace batteries excavated near Abuja mark early Sub-Saharan iron mastery.",
      },
      {
        name: "Nok Sanctuary Ceramicists",
        role: "Terracotta Portrait Artisans",
        reignLabel: "c. 900 BCE–200 CE",
        startYear: -900,
        endYear: 200,
        blurb:
          "Shared single clay recipes and expressive coiffed figures across non-royal ceremonial gathering sites.",
      },
    ],
    contemporaries: [
      {
        name: "Meroitic Kushite Smiths",
        role: "Middle Nile Ironmakers",
        place: "Meroë, Sudan",
        region: "africa",
        birthYear: -500,
        deathYear: -100,
        blurb:
          "Raised parallel iron slag mounds beside the Nile as Nok smelters worked Niger plateau ores.",
      },
      {
        name: "Mauryan Terracotta Potters",
        role: "Gangetic Ceramic Traditions",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: -400,
        deathYear: -200,
        blurb:
          "Fired delicate northern black polished wares across South Asia during Nok's classical height.",
      },
    ],
    entities: [
      {
        slug: "taruga-iron-site",
        qid: "Q501308",
        wpTitle: "Taruga",
        kind: "event",
        facet: "craft",
        name: "Taruga Iron-Smelting Site",
        subtitle: "Dated Early Iron Age furnace cluster",
        dateLabel: "7th–3rd c. BCE",
        shortBlurb:
          "Savanna valley southwest of Jos preserving intact clay furnace bases, tuyere pipes, and Nok pottery.",
        longBlurb:
          "Excavations by Bernard Fagg established indisputable radiocarbon chronologies linking Nok ceramics directly to working iron bloomeries.",
        coords: [7.49, 8.95],
        facts: [
          ["Finds", "13 slag pits, quartz microliths, and terracotta fragments"],
          ["Fuel", "Managed hardwood savanna charcoal production"],
        ],
        relatedSlugs: ["african-iron-metallurgy", "nok-terracotta-craft"],
      },
      {
        slug: "african-iron-metallurgy",
        qid: "Q22673834",
        wpTitle: "Iron metallurgy in Africa",
        kind: "work",
        facet: "craft",
        name: "African Natural-Draft Iron",
        subtitle: "Independent continental metallurgy",
        dateLabel: "1000 BCE–1500 CE",
        shortBlurb:
          "Diverse tall clay-shaft furnaces converting laterite ores directly into forged iron and carbon steel.",
        longBlurb:
          "Lacking an intervening Copper Age over vast stretches of tropical Africa, societies transitioned directly from stone tools to iron craft.",
        facts: [
          ["Centers", "Niger, Termit (Niger), Central African Republic, Great Lakes"],
          ["Impact", "Enabled dense agricultural expansion across tropical zones"],
        ],
        relatedSlugs: ["taruga-iron-site", "nok-terracotta-craft"],
      },
      {
        slug: "nok-terracotta-craft",
        qid: "Q60424",
        wpTitle: "Terracotta",
        kind: "artifact",
        facet: "craft",
        name: "Nok Terracotta",
        subtitle: "Hollow open-fired Nigerian sculptures",
        dateLabel: "900 BCE–200 CE",
        shortBlurb:
          "Earliest surviving large-scale figurative sculpture south of the Sahara, crafted from coarse quartz-grog clay.",
        longBlurb:
          "Hole openings at pupils, nostrils, and mouths vented hot expanding steam safely during fast open wood firing.",
        coords: [8.03, 9.5],
        facts: [
          ["Style", "Triangular pierced eyes and elaborate braided hairdos"],
          ["Dating", "Thermoluminescence & charcoal alignment to 1st millennium BCE"],
        ],
        relatedSlugs: ["taruga-iron-site", "djenne-jeno-early-town"],
      },
      {
        slug: "djenne-jeno-early-town",
        qid: "Q607668",
        wpTitle: "Djenné-Djenno",
        kind: "event",
        facet: "daily-life",
        name: "Djenné-Jeno Delta Mound",
        subtitle: "Ancient West African floodplain town",
        dateLabel: "250 BCE–1400 CE",
        shortBlurb:
          "Urban tell rising along Mali's Bani River combining African rice cultivation, fishing, and blacksmith guilds without kings.",
        longBlurb:
          "Clustering specialized occupation compounds—potters, weavers, smiths, and herders—Djenné-Jeno expanded to 27,000 residents on cooperative craft lines.",
        coords: [-4.54, 13.88],
        facts: [
          ["Crop", "African glaberrima wetland rice cultivation"],
          ["Governance", "Heterarchical guild coordination without palaces"],
        ],
        relatedSlugs: ["taruga-iron-site", "african-iron-metallurgy"],
      },
    ],
  },

  {
    slug: "pazyryk-scythian-steppe-350bce",
    kind: "place",
    title: "Pazyryk & the Scythian-Saka Steppe Corridor (350 BCE)",
    subtitle:
      "Permafrost royal burials preserving dyed Persian carpets, Chinese silk, felt swans, and horse armor high in the Altai",
    eraLabel: "Eurasian Steppe Network · 700–200 BCE",
    focalYear: -350,
    yearSpan: [-700, -200],
    region: "central-asia-steppe",
    coords: [88.0, 50.7],
    zoom: 4.1,
    primaryQid: "Q3273537",
    wpTitle: "Pazyryk burials",
    headline:
      "Ice lenses inside Altai mountain log chambers preserved 2,400-year-old silk from China, wool pile rugs from Iran, and tattooed steppe horsemen.",
    paragraphs: [
      "Far from isolating nomads from settled empires, seasonal highland trails through the Altai Mountains connected Siberian pastures directly with Achaemenid Persia and Warring States China. At Pazyryk, water seeping into timber-lined burial vaults froze solid into permafrost, locking intact textiles, wooden wagons, bronze censers lined with coriander seeds, and gold-leaf reindeer masks in natural ice.",
      "Inside Barrow 5 lay the world's oldest surviving knotted pile carpet, woven with asymmetrical Persian-type knots framing fallow deer and horseback processions alongside Chinese embroidered silk phoenix cloth. Farther west and south at Arzhan in Tuva and Issyk near Almaty, Saka goldsmiths beat sheet gold into horned griffins and snow leopards, proving mobile pastoralists were Eurasia's original long-distance integrators.",
    ],
    watchFor: [
      "Spot how the Pazyryk carpet joins Central Asian nomad imagery with Achaemenid textile borders.",
      "Notice female steppe warriors and tattooed mummies overturning stereotypes of nomadic life.",
    ],
    arcs: [
      {
        id: "arc-pazyryk-persia-carpet",
        kind: "craft",
        lenses: ["routes", "craft"],
        from: ["Achaemenid & Khorasan Looms", [59.5, 36.3]],
        to: ["Pazyryk High Altai", [88.0, 50.7]],
        label: "Highland Iranian Carpet & Coriander Exchange",
        summary:
          "Fine dyed wool pile rugs, coriander spices, and silver horns reached Siberian mountain valleys centuries before Han silk routes.",
      },
      {
        id: "arc-pazyryk-china-silk",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Warring States Silk Towns", [112.4, 34.6]],
        to: ["Pazyryk Barrow Chambers", [88.0, 50.7]],
        label: "Pre-Silk-Road Steppe Silk Relay",
        summary:
          "Phoenix-embroidered Chinese silk saddle cloths and bronze mirrors traveled northwest across steppe pastures by 300 BCE.",
      },
    ],
    beacons: [
      {
        id: "b-pazyryk-scythian-steppe-350bce",
        title: "Pazyryk Permafrost Tombs",
        placeLabel: "Ukok Plateau, Altai Mountains",
        hook: "Ice-locked tombs preserving Eurasia's earliest pile carpet, Chinese phoenix silk, and nomad tattoos.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Arzhan Steppe Chieftains",
        role: "Early Saka Horsemen",
        reignLabel: "c. 800–650 BCE",
        startYear: -800,
        endYear: -650,
        highlight: true,
        blurb:
          "Raised radial timber kurgans in Tuva containing over 5,000 solid animal-style gold plaques and bridged horses.",
      },
      {
        name: "Ukok Ice Maiden & Pazyryk Elites",
        role: "Altai Equestrian Clans",
        reignLabel: "c. 450–250 BCE",
        startYear: -450,
        endYear: -250,
        blurb:
          "Buried in larch coffins with silk blouses, felt leggings, harp frames, and horned headdress masks for prized horses.",
      },
    ],
    contemporaries: [
      {
        name: "Qin & Chu Artisans",
        role: "Chinese Lacquer & Silk Makers",
        place: "Guizhou & Shaanxi",
        region: "east-asia",
        birthYear: -400,
        deathYear: -250,
        blurb: "Wove the delicate phoenix-and-plum silk buried deep inside Pazyryk's Barrow 5.",
      },
      {
        name: "Herodotus of Halicarnassus",
        role: "Greek Ethnographer",
        place: "Athens & Black Sea",
        region: "europe",
        birthYear: -484,
        deathYear: -425,
        blurb:
          "Recorded Black Sea Scythian cannabis-steam tents later corroborated identically by Pazyryk braziers.",
      },
    ],
    entities: [
      {
        slug: "scytho-siberian-art",
        qid: "Q1092377",
        wpTitle: "Scytho-Siberian art",
        kind: "work",
        facet: "craft",
        name: "Steppe Animal-Style Art",
        subtitle: "Kinetic nomad gold & felt aesthetic",
        dateLabel: "800–200 BCE",
        shortBlurb:
          "Stretched stags, coiled panthers, and combatting predators dynamically fitted to saddle buckles, belts, and skin tattoos.",
        longBlurb:
          "Portable wealth turned bridles and felt wall hangings into glittering status banners moving smoothly across thousands of steppe miles.",
        facts: [
          ["Media", "Sheet gold, carved larchwood, dyed felt, birchbark"],
          ["Tattooing", "Mineral soot spirals of mythical cervids preserved on frozen arms"],
        ],
        relatedSlugs: ["arzhan-tuva-kurgans", "issyk-golden-kurgan", "nomad-pastoral-economy"],
      },
      {
        slug: "arzhan-tuva-kurgans",
        qid: "Q704240",
        wpTitle: "Arzhan culture",
        kind: "event",
        facet: "rulers",
        name: "Arzhan Kurgans (Tuva)",
        subtitle: "Monumental early Saka steppe mounds",
        dateLabel: "9th–7th c. BCE",
        shortBlurb:
          "Earliest grand nomadic Scythian-era timber burial complexes spanning over 120 meters near the Yenisei headwaters.",
        longBlurb:
          "Arzhan-2 surrendered more than 20 kilograms of untouched hammered gold jewelry revealing sophisticated eastern origins for Scythian art.",
        coords: [93.62, 52.06],
        facts: [
          ["Region", "Tuva Valley, upper Yenisei Basin"],
          ["Chronology", "Predates Black Sea Scythian hoards by two centuries"],
        ],
        relatedSlugs: ["scytho-siberian-art", "issyk-golden-kurgan"],
      },
      {
        slug: "issyk-golden-kurgan",
        qid: "Q2605056",
        wpTitle: "Issyk kurgan",
        kind: "artifact",
        facet: "craft",
        name: "Issyk Kurgan Armor",
        subtitle: "Gold-clad Saka burial & silver bowl",
        dateLabel: "c. 4th–3rd c. BCE",
        shortBlurb:
          "Semirechye burial adorned in 4,000 tiny gold leaf plaques alongside an enigmatic twenty-six-character inscribed silver bowl.",
        longBlurb:
          "Long-pointed wing-and-arrow headgear modeled snow-mountain cosmology across Kazakhstan's northern Tian Shan foothills.",
        coords: [77.46, 43.38],
        facts: [
          ["Inscribed Silver", "Undeciphered Kharosthi-like/runic graffito dish"],
          ["Weight", "Thousands of stitched gold plaques over leather tunic"],
        ],
        relatedSlugs: ["scytho-siberian-art", "arzhan-tuva-kurgans"],
      },
      {
        slug: "nomad-pastoral-economy",
        qid: "Q9056738",
        wpTitle: "Pastoralism",
        kind: "work",
        facet: "daily-life",
        name: "Mobile Steppe Pastoralism",
        subtitle: "Multi-species herd ecology & felting",
        dateLabel: "2500 BCE–modern",
        shortBlurb:
          "Calibrated seasonal grazing combining horses, sheep, goats, and camels to convert sparse grass into dairy, meat, and wool felt.",
        longBlurb:
          "Collapsible felt yurts, fermented mare's milk (koumiss), and paired riding gear supported mobile steppe federations across Eurasia.",
        facts: [
          ["Innovation", "Portable wood-lattice dwellings & compressed sheep-wool felt"],
          ["Mobility", "Enabled rapid relay networks linking East Asia and Mediterranean"],
        ],
        relatedSlugs: ["scytho-siberian-art", "issyk-golden-kurgan"],
      },
    ],
  },

  {
    slug: "taxila-gandhara-300bce",
    kind: "place",
    title: "Taxila & Gandhara: Buddhist, Sanskrit & Greek Learning (300 BCE)",
    subtitle:
      "Where Panini's Sanskrit grammar, Ashokan Aramaic edicts, coin dies, and Mediterranean drapery fused",
    eraLabel: "Gandharan Crossroads · 450 BCE–250 CE",
    focalYear: -300,
    yearSpan: [-450, 250],
    region: "south-asia",
    coords: [72.79, 33.75],
    zoom: 4.5,
    primaryQid: "Q156093",
    wpTitle: "Taxila",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["taxila-gandhara-300bce"],
    headline:
      "Guard-gate to the Khyber Pass, Taxila hosted Achaemenid scribes, Mauryan princes, Greek kings, and Central Asian scholars on three shifting hills.",
    paragraphs: [
      "Sitting astride the junction of routes from the Gangetic plain, Central Asia, and Iran, Taxila became South Asia's premier cosmopolitan center of higher apprenticeship across seven centuries. Near nearby Attock, grammarian Pāṇini distilled Sanskrit speech into 3,959 generative rules, while students traveled up the Grand Trunk Road to study surgery, astronomy, statecraft, and archery alongside Aramaic-reading imperial clerks.",
      "After Alexander's fleeting passage, Indo-Greek monarchs like Menander I debated philosophy with Buddhist elder Nagasena and struck bilingual silver coins in Greek and Kharosthi Prakrit. By Kushan times, Gandharan stone ateliers draped serene Mediterranean robes over seated Bodhisattvas, carving humanity's earliest monumental Buddha statues directly at the crossroads where Indian thought set out for China.",
    ],
    watchFor: [
      "Notice Taxila's inscribed edicts in Greek and Aramaic demonstrating how Persian imperial chanceries persisted into Mauryan rule.",
      "Trace how Greco-Roman sculptural curls and acanthus leaves transformed Buddhist iconography bound for Dunhuang.",
    ],
    arcs: [
      {
        id: "arc-taxila-pataliputra-gtr",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: ["Pataliputra (Bihar)", [85.14, 25.61]],
        to: ["Taxila Universities", [72.79, 33.75]],
        label: "Uttarapatha Northern Highway",
        summary:
          "Students, medical herbs, Mauryan imperial dispatches, and silver punch-marked coins traveled up the Grand Trunk corridor.",
        dossierSlug: "magadha-axial-500bce",
      },
      {
        id: "arc-taxila-bactria-greece",
        kind: "craft",
        lenses: ["craft", "peoples"],
        from: ["Ai-Khanoum (Bactria)", [69.41, 37.17]],
        to: ["Sirkap & Gandhara", [72.79, 33.75]],
        label: "Indo-Greek Bilingual Coinage & Carving",
        summary:
          "Bactrian die-engravers introduced naturalistic portraiture and flowing classical drapery into Gandharan stone.",
      },
    ],
    beacons: [
      {
        id: "b-taxila-gandhara-300bce",
        title: "Taxila & Gandhara",
        placeLabel: "Punjab, Pakistan",
        hook: "Cosmopolitan university city blending Panini's formal grammar, Mauryan Aramaic edicts, and Greco-Buddhist stone.",
        lenses: ["beliefs", "craft", "routes"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Chanakya & Mauryan Viceroys",
        role: "Taxila Administrative School",
        reignLabel: "c. 320–230 BCE",
        startYear: -320,
        endYear: -230,
        highlight: true,
        blurb:
          "Both Chandragupta and Ashoka governed Taxila before ascending Pataliputra's imperial throne.",
      },
      {
        name: "Menander I (Milinda)",
        role: "Indo-Greek King of Sagala & Taxila",
        reignLabel: "c. 165–130 BCE",
        startYear: -165,
        endYear: -130,
        qid: "Q347878",
        blurb:
          "Famous Greek-descended monarch immortalized debating karma and selflessness with monk Nagasena in the Milinda Panha.",
      },
    ],
    contemporaries: [
      {
        name: "Callimachus at Alexandria",
        role: "Ptolemaic Library Cataloger",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: -310,
        deathYear: -240,
        blurb:
          "Cataloged Alexandria's scrolls while Mauryan Aramaic and Kharosthi scribes worked in Gandhara.",
      },
      {
        name: "Li Si of Qin",
        role: "Chinese Script Standardizer",
        place: "Xianyang, China",
        region: "east-asia",
        birthYear: -280,
        deathYear: -208,
        blurb: "Unified Qin seal characters while Indian Brahmi and Kharosthi inscriptions spread.",
      },
    ],
    entities: [
      {
        slug: "gandhara-crossroads",
        qid: "Q213651",
        wpTitle: "Gandhara",
        kind: "event",
        facet: "beliefs",
        name: "Gandhara Heartland",
        subtitle: "Peshawar-Taxila Buddhist launchpad",
        dateLabel: "500 BCE–600 CE",
        shortBlurb:
          "Peshawar basin valley whose monasteries trained the missionary translators carrying Buddhism across the Pamirs.",
        longBlurb:
          "Gandhari Prakrit written right-to-left in Kharosthi script formed the earliest surviving Buddhist manuscripts on birch bark.",
        coords: [71.58, 34.01],
        facts: [
          ["Scripts", "Aramaic, Kharosthi, Greek, and Brahmi"],
          ["Key Texts", "1st-century BCE British Library Gandhari scrolls"],
        ],
        relatedSlugs: [
          "panini-grammarian",
          "greco-buddhist-sculpture",
          "indo-greek-bilingual-state",
        ],
      },
      {
        slug: "panini-grammarian",
        qid: "Q189725",
        wpTitle: "Pāṇini",
        kind: "person",
        facet: "craft",
        name: "Panini of Gandhara",
        subtitle: "Architect of generative grammar",
        dateLabel: "c. 5th–4th c. BCE",
        shortBlurb:
          "Syntactic theorist from Shalatula near Taxila whose Ashtadhyayi formalized linguistics with algorithmic precision.",
        longBlurb:
          "Using recursive meta-rules, zero morphemes, and symbolic variables, Panini's oral treatise anticipated Backus-Naur computer notation.",
        facts: [
          ["Birthplace", "Shalatula at the Indus-Kabul confluence"],
          ["Masterwork", "Ashtadhyayi (Eight Chapters, 3,959 sutras)"],
        ],
        relatedSlugs: ["gandhara-crossroads", "greco-buddhist-sculpture"],
      },
      {
        slug: "indo-greek-bilingual-state",
        qid: "Q215643",
        wpTitle: "Indo-Greek Kingdom",
        kind: "event",
        facet: "exchange",
        name: "Indo-Greek Kingdoms",
        subtitle: "Bilingual coinage from Kabul to Punjab",
        dateLabel: "200 BCE–10 CE",
        shortBlurb:
          "Hellenistic kingdoms anchored south of the Hindu Kush minting bilingual drachms honored by local Indian merchants.",
        longBlurb:
          "Ambassador Heliodorus raised a Garuda pillar near Vidisha proclaiming his Greek devotion to Vasudeva around 110 BCE.",
        coords: [74.53, 32.49],
        facts: [
          ["Coinage", "Square and circular bilingual Greek/Kharosthi silver"],
          ["Grid City", "Sirkap stone-grid quarter inside Taxila"],
        ],
        relatedSlugs: ["gandhara-crossroads", "greco-buddhist-sculpture"],
      },
      {
        slug: "greco-buddhist-sculpture",
        qid: "Q1008014",
        wpTitle: "Greco-Buddhist art",
        kind: "work",
        facet: "craft",
        name: "Gandharan Schist & Stucco Art",
        subtitle: "Mediterranean folds meeting Indian mudras",
        dateLabel: "1st c. BCE–4th c. CE",
        shortBlurb:
          "Dark blue schist and lime-stucco carvings fusing Apollonian symmetry and Corinthian pillars with Buddhist narrative.",
        longBlurb:
          "Rather than copying one template, multi-ethnic guilds invented iconic standing Buddhas later adapted along the Silk Road.",
        coords: [72.79, 33.75],
        facts: [
          ["Stone", "Swat blue-grey schist & moulded lime stucco"],
          ["Export", "Bamiyan colossi and Dunhuang clay forms"],
        ],
        relatedSlugs: ["gandhara-crossroads", "indo-greek-bilingual-state"],
      },
    ],
  },

  {
    slug: "ban-chiang-dong-son-300bce",
    kind: "place",
    title: "Ban Chiang, Đông Sơn & Early SE Asian Sea Trade (300 BCE)",
    subtitle:
      "Decorated bronze kettledrums, Vietnamese wetland foundries, and Mekong beads crossing early Bay of Bengal lanes",
    eraLabel: "SE Asian Bronze-Iron Web · 1200 BCE–200 CE",
    focalYear: -300,
    yearSpan: [-1200, 200],
    region: "southeast-asia-oceania",
    coords: [105.78, 19.81],
    zoom: 4.5,
    primaryQid: "Q996912",
    wpTitle: "Đông Sơn culture",
    headline:
      "Before Chinese or Indian empires wrote about Southeast Asia, village foundries along the Red and Mekong rivers traded colossal cast drums from Java to Sulawesi.",
    paragraphs: [
      "From rice-farming villages around Ban Chiang on Thailand's Khorat Plateau to Red River communities at Đông Sơn in northern Vietnam, metallurgical workshops cast bronze socketed spears, plowshares, and colossal ceremonial kettledrums without single imperial capitals. Lost-wax craftsmen incised drums up to 1.8 meters wide with sunlit stars, stilted houses, feathered dancers, and long canoes navigating coastal currents.",
      "By 300 BCE, early Austronesian and Mon-Khmer skippers exchanged nephrite ear ornaments ('lingling-o') from Taiwan across the Philippines to Sa Huynh beaches in Vietnam, while agate, glass, and Indian carnelian beads began arriving across the Kra Isthmus. Far from being passive cultural sponges, Southeast Asian chiefdoms forged dense maritime commerce centuries before Sanskrit inscriptions appeared.",
    ],
    watchFor: [
      "Trace how lost-wax bronze drums found across Thailand, Malaysia, Sumatra, and eastern Indonesia map ancient sea routes.",
      "Follow Taiwanese jade ear-pendants showing shared trans-South China Sea sailing networks before 100 BCE.",
    ],
    arcs: [
      {
        id: "arc-dongson-nusantara-drums",
        kind: "craft",
        lenses: ["routes", "craft"],
        from: ["Đông Sơn Foundries (Red River)", [105.78, 19.81]],
        to: ["Java & Pejeng Archipelago", [115.26, -8.5]],
        label: "Maritime Bronze Kettledrum Sea Route",
        summary:
          "Over two hundred ancient Heger-I bronze drums traveled overland and by sea from northern Vietnam across Indonesia.",
      },
      {
        id: "arc-oc-eo-india-beads",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Arikamedu & South India", [79.83, 11.9]],
        to: ["Khao Sam Kaeo & Óc Eo", [105.15, 10.25]],
        label: "Bay of Bengal Early Glass & Gold Beads",
        summary:
          "Indian carnelian drills, Roman-style cameos, and Southeast Asian tin crossed the Thai-Malay peninsula.",
      },
    ],
    beacons: [
      {
        id: "b-ban-chiang-dong-son-300bce",
        title: "Ban Chiang & Đông Sơn Bronze",
        placeLabel: "Thanh Hóa & Khorat Plateau",
        hook: "Decentralized village bronze metallurgy, 1.8-meter incised ceremonial drums, and pre-imperial Pacific-Indian links.",
        lenses: ["craft", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Khorat & Phu Lon Copper Miners",
        role: "Isan Bronze Villages",
        reignLabel: "c. 1500–300 BCE",
        startYear: -1500,
        endYear: -300,
        highlight: true,
        blurb:
          "Cooperatively shared sandstone molds, copper ingots, and red-swirl funerary pottery across non-hierarchical towns.",
      },
      {
        name: "Lạc Việt Drum Masters",
        role: "Red River Chiefdoms",
        reignLabel: "c. 600–100 BCE",
        startYear: -600,
        endYear: -100,
        blurb:
          "Organized deep wet-rice dike cultivation alongside complex leaded-bronze lost-wax casting at Cổ Loa.",
      },
    ],
    contemporaries: [
      {
        name: "Nanyue Port of Panyu",
        role: "Pearl River Maritime Entrepot",
        place: "Guangzhou, China",
        region: "east-asia",
        birthYear: -204,
        deathYear: -111,
        blurb:
          "Tomb burials in Guangzhou held frankincense, ivory, and Southeast Asian bronze drums side by side.",
      },
      {
        name: "Sātavāhana Seafarers",
        role: "Deccan Coastal Guilds",
        place: "Amaravati, India",
        region: "south-asia",
        birthYear: -200,
        deathYear: 200,
        blurb:
          "Struck twin-masted ship lead coins as Bay of Bengal crossings connected India to Peninsular Siam.",
      },
    ],
    entities: [
      {
        slug: "ban-chiang-villages",
        qid: "Q584125",
        wpTitle: "Ban Chiang",
        kind: "event",
        facet: "craft",
        name: "Ban Chiang Bronze Settlements",
        subtitle: "Swirl-painted jars & early Mekong bronze",
        dateLabel: "1500–300 BCE",
        shortBlurb:
          "Northeast Thai village site revealing skilled tin-bronze smithing alongside iron spears without fortified palaces.",
        longBlurb:
          "Skeletal evidence highlights quiet heterarchical rice villages rather than constant bronze warfare across the Khorat Plateau.",
        coords: [103.24, 17.41],
        facts: [
          ["Diagnostic Art", "Red-on-buff swirling ceramic urns"],
          ["Crops", "Domesticated wet-field rice & water buffalo"],
        ],
        relatedSlugs: ["dong-son-bronze-drum", "oc-eo-funan-port", "maritime-silk-corridor"],
      },
      {
        slug: "dong-son-bronze-drum",
        qid: "Q1078822",
        wpTitle: "Dong Son drum",
        kind: "artifact",
        facet: "craft",
        name: "Đông Sơn Drums",
        subtitle: "Incised ceremonial bronze kettledrums",
        dateLabel: "600 BCE–200 CE",
        shortBlurb:
          "Cast hollow bronze drums adorned with celestial stars, plumed warriors, and rice mortars sounding tribal rituals.",
        longBlurb:
          "Ngọc Lũ drum details show bronze players sitting inside raised thatched houses flanked by paired war canoes.",
        coords: [105.78, 19.81],
        facts: [
          ["Weight", "Up to 70–100 kg single-pour castings"],
          ["Reach", "Recovered from Yunnan to eastern Indonesia"],
        ],
        relatedSlugs: ["ban-chiang-villages", "oc-eo-funan-port"],
      },
      {
        slug: "oc-eo-funan-port",
        qid: "Q2344822",
        wpTitle: "Óc Eo",
        kind: "event",
        facet: "exchange",
        name: "Óc Eo Mekong Emporium",
        subtitle: "Ancient Funan canal harbor",
        dateLabel: "1st–6th c. CE",
        shortBlurb:
          "Mekong Delta port crisscrossed by stone-and-mud drainage canals trading tin, gold seals, and Roman Antonine medallions.",
        longBlurb:
          "Digs unearthed Brahmi ring seals alongside Iranian glassware and Chinese Han bronze mirror fragments.",
        coords: [105.15, 10.25],
        facts: [
          ["Polity", "Earliest Funan delta maritime federation"],
          ["Canals", "Artificial grids draining seasonal Mekong marshes"],
        ],
        relatedSlugs: ["ban-chiang-villages", "maritime-silk-corridor"],
      },
      {
        slug: "maritime-silk-corridor",
        qid: "Q11149509",
        wpTitle: "Maritime Silk Road",
        kind: "work",
        facet: "exchange",
        name: "Indo-Pacific Monsoon Corridors",
        subtitle: "Reversing seasonal sea network",
        dateLabel: "300 BCE–1600 CE",
        shortBlurb:
          "Outrigger sailors harnessing alternating monsoon winds from South China through Sumatra to India and Aden.",
        longBlurb:
          "Southeast Asian shipwrights sewn-planked lashed-lug vessels bore higher timber tonnage than early Mediterranean galleys.",
        facts: [
          ["Engines", "Biannual reversing northeast & southwest monsoon winds"],
          ["Cargoes", "Cloves, camphor, tin, raw silk, porcelain, pepper"],
        ],
        relatedSlugs: ["oc-eo-funan-port", "dong-son-bronze-drum"],
      },
    ],
  },

  {
    slug: "madurai-sangam-literature-200",
    kind: "place",
    title: "Madurai, Sangam Academies & Tamil Sea Trade (200 CE)",
    subtitle:
      "Landscape poetry splitting heartache and war into five wild ecologies alongside Yavana pepper ships",
    eraLabel: "Classical Sangam South India · 200 BCE–300 CE",
    focalYear: 200,
    yearSpan: [-200, 300],
    region: "south-asia",
    coords: [78.12, 9.93],
    zoom: 4.7,
    primaryQid: "Q228405",
    wpTitle: "Madurai",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["madurai-sangam-literature-200"],
    headline:
      "By the Vaigai River, Sangam poets mapped human emotions onto coastal dunes, mountain forests, and Roman wine jars landing at Pandya harbors.",
    paragraphs: [
      "Long before northern temple dynasties dominated South Indian memory, Pandyan kings patronized literary academies ('Sangam') in Madurai where over four hundred poets—many of them women such as Avvaiyar and Kakkai Patiniyar alongside salt hawkers, potters, and chiefs—crafted 2,381 Tamil secular poems. Instead of singing solely of kings, the Sangam corpus classified every love lyric and heroic verse into five natural habitats: wet hills, forest pastures, fertile rivers, coastal sands, and arid wastelands.",
      "Those poems preserve exact street scenes from Pandya port Korkai and Chera Muziris: Mediterranean 'Yavana' merchants mooring gold-bearing ships to buy fragrant black pepper, pearl divers plunging off Gulf of Mannar shoals, and coastal women bartering sun-evaporated white sea salt from wooden carts for upland paddy rice.",
    ],
    watchFor: [
      "Read Sangam poet Kanian Pungundranar's line echoed globally today: 'Every town is our hometown, everyone our kin.'",
      "Notice early Tamil-Brahmi pottery sherds excavated clear to Berenike on Egypt's Red Sea shore.",
    ],
    arcs: [
      {
        id: "arc-madurai-korkai-pearls",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Korkai Pearl Fisheries", [78.06, 8.63]],
        to: ["Madurai Sangam Courts", [78.12, 9.93]],
        label: "Vaigai Salt, Pearls & Pepper Circuit",
        summary:
          "Ox-carts hauling coastal sea salt and Mannar pearls passed Roman gold coins flowing inland into Pandya Madurai.",
      },
      {
        id: "arc-madurai-berenike-tamil",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: ["Tamil Ports (Muziris & Korkai)", [76.2, 10.16]],
        to: ["Berenike (Red Sea)", [35.47, 23.91]],
        label: "Tamil-Brahmi Sherds in Egypt",
        summary:
          "Fired potsherds inscribed with Tamil owners' names uncovered in Berenike prove resident Indian sailors camped beside Red Sea docks.",
      },
    ],
    beacons: [
      {
        id: "b-madurai-sangam-literature-200",
        title: "Madurai & Sangam Poets",
        placeLabel: "Madurai, Tamil Nadu",
        hook: "2,381 classical secular poems pairing ecological landscapes with Yavana pepper voyages.",
        lenses: ["voices", "routes", "craft"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Nedunjeliyan II",
        role: "Pandyan Patron of Madurai",
        reignLabel: "c. 180–210 CE",
        startYear: 180,
        endYear: 210,
        highlight: true,
        blurb:
          "Celebrated in Madurai Kanchi for sleepless urban markets selling pearl garlands beside Greek Yavana lamps.",
      },
      {
        name: "Avvaiyar & Sangam Poetesses",
        role: "Diplomats & Troubadours",
        reignLabel: "c. 100–250 CE",
        startYear: 100,
        endYear: 250,
        blurb:
          "Composed pointed political warnings urging rival Chera, Chola, and Pandya kings toward hospitality over slaughter.",
      },
    ],
    contemporaries: [
      {
        name: "Ptolemy of Alexandria",
        role: "Geographer Mapping Modoura",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: 100,
        deathYear: 170,
        blurb:
          "Listed Pandion's inland capital 'Modoura' and Korkai pearl fisheries in his Greek Geography.",
      },
      {
        name: "Eastern Han Poets",
        role: "Yuefu Ballad Compilers",
        place: "Luoyang, China",
        region: "east-asia",
        birthYear: 100,
        deathYear: 220,
        blurb:
          "Compiled folk-song ballads across China while Tamil poets assembled the Eight Anthologies.",
      },
    ],
    entities: [
      {
        slug: "sangam-classical-corpus",
        qid: "Q3219940",
        wpTitle: "Sangam literature",
        kind: "work",
        facet: "voices",
        name: "Sangam Classical Anthologies",
        subtitle: "2,381 secular Tamil poems",
        dateLabel: "200 BCE–300 CE",
        shortBlurb:
          "Earliest non-Sanskrit classical literary body in South Asia, balancing akam interior emotion with puram civic life.",
        longBlurb:
          "Preserved via Ettuthokai and Pattuppattu anthologies praising ecological seasons, sea traders, and cross-border kinship.",
        coords: [78.12, 9.93],
        facts: [
          ["Poets", "473 named voices including 30+ women"],
          ["Core Idea", "Five ecological landscapes (Tinai) mirroring moods"],
        ],
        relatedSlugs: ["tolkappiyam-grammar", "cilappatikaram-epic", "pandya-madurai-city"],
      },
      {
        slug: "tolkappiyam-grammar",
        qid: "Q2418484",
        wpTitle: "Tolkāppiyam",
        kind: "work",
        facet: "beliefs",
        name: "Tolkāppiyam Treatise",
        subtitle: "Tamil phonology & poetic ecology",
        dateLabel: "c. 1st c. BCE–2nd c. CE",
        shortBlurb:
          "Foundational linguistic and aesthetic manual linking sound systems directly to regional seasons, flowers, and music.",
        longBlurb:
          "Rather than abstract syntax alone, Tolkappiyam systematized emotional poetics across coastal, mountain, and agrarian terrains.",
        coords: [78.12, 9.93],
        facts: [
          ["Books", "Orthography, morphology/syntax, and poetics (Porul)"],
          ["Status", "Oldest surviving Tamil grammatical text"],
        ],
        relatedSlugs: ["sangam-classical-corpus", "cilappatikaram-epic"],
      },
      {
        slug: "cilappatikaram-epic",
        qid: "Q3115588",
        wpTitle: "Cilappatikaram",
        kind: "work",
        facet: "voices",
        name: "Silappadikaram (The Anklet Epic)",
        subtitle: "Kannagi's tragedy across three kingdoms",
        dateLabel: "c. 3rd–5th c. CE",
        shortBlurb:
          "Masterpiece by Jaina ascetic-prince Ilango Adigal where merchant daughter Kannagi indicts a king for false execution.",
        longBlurb:
          "Moving across Kaveripattinam port markets, Pandya Madurai, and Chera hills, the epic places citizen justice above royal authority.",
        coords: [79.85, 11.14],
        facts: [
          ["Author", "Ilango Adigal (Chera prince turned Jaina monk)"],
          ["Focus", "Urban guilds, dance, and civic accountability"],
        ],
        relatedSlugs: ["sangam-classical-corpus", "tolkappiyam-grammar"],
      },
      {
        slug: "pandya-madurai-city",
        qid: "Q228405",
        wpTitle: "Madurai",
        kind: "event",
        facet: "daily-life",
        name: "Vaigai Madurai Capital",
        subtitle: "Southern crossroads of pearls and verse",
        dateLabel: "300 BCE–300 CE",
        shortBlurb:
          "Lotus-planned river capital whose night markets sold frankincense, fine Madurai muslins, and Gulf pearls.",
        longBlurb:
          "Ashoka's Pillar Edicts mention Pandya realms as unconquered southern neighbors maintaining peaceful diplomatic exchange.",
        coords: [78.12, 9.93],
        facts: [
          ["River", "Vaigai floodplain"],
          ["Exports", "Muslin cloth, Gulf pearls, beryl gems"],
        ],
        relatedSlugs: ["sangam-classical-corpus", "tolkappiyam-grammar"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Purananuru 192 — Cosmopolitan Motto of Sangam Poets",
      author: "Kaniyan Pungundranar",
      dateline: "Sangam Tamilakam, c. 100–250 CE",
      year: 200,
      origin: ["Tamilakam / Madurai", [78.12, 9.93]],
      fallbackExcerpt:
        "To us all towns are one, all men our kin. Life's good comes not from others' gift, nor ill; pain and pain's healing rise from within our own deed, nor is death new.",
      editorialContext:
        "Sangam verse Purananuru 192 became South Asia's enduring statement against provincial exclusion.",
    },
  },

  {
    slug: "khotan-turfan-oasis-400",
    kind: "place",
    title: "Khotan & Turfan: Taklamakan Jade, Paper & Tunnel Oases (400 CE)",
    subtitle:
      "Melting glacier karez tunnels, Iranian Saka Buddhist kings, silk smuggling legends, and multilingual desert shrines",
    eraLabel: "Tarim Desert Rim · 100 BCE–800 CE",
    focalYear: 400,
    yearSpan: [-100, 800],
    region: "central-asia-steppe",
    coords: [79.92, 37.11],
    zoom: 4.3,
    primaryQid: "Q914898",
    wpTitle: "Kingdom of Khotan",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["khotan-turfan-oasis-400"],
    headline:
      "Encircling Asia's deadliest shifting sands, irrigated oases at Khotan and Turfan spoke Iranian, Tocharian, Tibetan, and Chinese while supplying imperial China's nephrite jade.",
    paragraphs: [
      "Ringed by Kunlun snowfields and the Taklamakan dunes, the Kingdom of Khotan turned glacial runoff into mulberry groves, vineyards, and riverbeds famous for smooth white nephrite jade pebbles. Ruled for centuries by Buddhist kings speaking Eastern Iranian Saka and writing Indian-derived Brahmi script, Khotan sent monks directly from its Gomati monastery to join Tang capitals and preserved vast wooden Kharosthi tax documents from buried desert Niya.",
      "Opposite Khotan along the scorching northern Turpan Depression—154 meters below sea level—oasis engineers dug kilometers of connected vertical shafts tapping Tian Shan snowmelt underground (karez tunnels) so scorching wind never stole water before reaching grape trellises and cotton plots. Manichaean, Nestorian Christian, Buddhist, and Daoist texts survived together inside bone-dry Turfan adobe vaults.",
    ],
    watchFor: [
      "Trace how white river jade from Khotan served Chinese emperors from Han tombs straight to Qing court ateliers.",
      "Compare Persian qanat engineering with Turfan's snowmelt karez tunnels spanning hundreds of kilometers.",
    ],
    arcs: [
      {
        id: "arc-khotan-jade-changan",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Khotan Jade Rivers", [79.92, 37.11]],
        to: ["Chang'an Imperial Markets", [108.94, 34.34]],
        label: "White Yurungkash Jade Road",
        summary:
          "Centuries before silk dominated Eurasia, camel caravans walked nephrite pebbles from Kunlun streams eastward to China.",
      },
      {
        id: "arc-turfan-iran-karez",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Iranian Plateau Qanats", [54.35, 31.89]],
        to: ["Turpan Depression Oases", [89.19, 42.95]],
        label: "Subterranean Arid-Irrigation Diffusion",
        summary:
          "Shared underground gravity channels kept desert farming productive across high-evaporation basins.",
      },
    ],
    beacons: [
      {
        id: "b-khotan-turfan-oasis-400",
        title: "Khotan & Turfan Desert Oases",
        placeLabel: "Taklamakan Rim, Xinjiang",
        hook: "Saka Buddhist jade kingdoms, underground karez snowmelt canals, and multilingual Tarim libraries.",
        lenses: ["routes", "craft", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Vijaya Sambhava & Vijaya Dynasty",
        role: "Saka Buddhist Kings of Khotan",
        reignLabel: "c. 1st–8th c. CE",
        startYear: 50,
        endYear: 790,
        highlight: true,
        blurb:
          "Sustainers of Khotan's Gomati translation monasteries, bilingual Sino-Kharosthi horse-copper coins, and jade tributes.",
      },
      {
        name: "Gaochang Qu Kings",
        role: "Turfan Oasis Rulers",
        reignLabel: "498–640 CE",
        startYear: 498,
        endYear: 640,
        blurb:
          "Synthesized Confucian civil registries, Sogdian tax terms, and Buddhist temple vineyards at Karakhoja.",
      },
    ],
    contemporaries: [
      {
        name: "Faxian at Khotan",
        role: "Chinese Buddhist Pilgrim",
        place: "Khotan & India",
        region: "east-asia",
        birthYear: 337,
        deathYear: 422,
        blurb:
          "Witnessed fourteen grand monasteries and colorful annual chariot processions in Khotan in 401 CE.",
      },
      {
        name: "Kuchean Monk Builders",
        role: "Kizil Cave Artists",
        place: "Kucha, Tarim",
        region: "central-asia-steppe",
        birthYear: 350,
        deathYear: 450,
        blurb:
          "Decorated rock-cut Kizil caves across the Taklamakan while Khotan welcomed Indian and Chinese monks.",
      },
    ],
    entities: [
      {
        slug: "hotan-jade-oasis",
        qid: "Q235389",
        wpTitle: "Hotan",
        kind: "event",
        facet: "exchange",
        name: "Yurungkash Jade Oasis",
        subtitle: "Source of Chinese imperial white nephrite",
        dateLabel: "1000 BCE–1900 CE",
        shortBlurb:
          "Moonlight wade-harvesting for pale 'mutton-fat' nephrite jade pebbles washed down from Kunlun glaciers.",
        longBlurb:
          "Besides jade and silk carpets, Khotan artisans crafted rugged hemp paper sheets later reused across Central Asian archives.",
        coords: [79.92, 37.11],
        facts: [
          ["Languages", "Khotanese Saka, Gandhari Prakrit, Tibetan, Chinese"],
          ["Exports", "White/green nephrite jade, silk, felt rugs"],
        ],
        relatedSlugs: ["turpan-oasis-city", "turpan-karez-canals", "qanat-desert-engineering"],
      },
      {
        slug: "turpan-oasis-city",
        qid: "Q868527",
        wpTitle: "Turpan",
        kind: "event",
        facet: "beliefs",
        name: "Turpan & Jiaohe Ruins",
        subtitle: "Multi-faith Silk Road basin",
        dateLabel: "2nd c. BCE–14th c. CE",
        shortBlurb:
          "Rammed-earth plateau city of Jiaohe and Gaochang preserving Christian Syriac, Sogdian, Uighur, and Manichaean folios.",
        longBlurb:
          "Turpan's dry heat left grape arbors, paper sales receipts, and silk-covered funerary slippers miraculously preserved underground.",
        coords: [89.19, 42.95],
        facts: [
          ["Lowest Point", "Ayding Lake, -154 m below sea level"],
          ["Scripts", "17+ distinct writing systems recovered in Astana/Bezeklik"],
        ],
        relatedSlugs: ["turpan-karez-canals", "hotan-jade-oasis"],
      },
      {
        slug: "turpan-karez-canals",
        qid: "Q852896",
        wpTitle: "Turpan water system",
        kind: "work",
        facet: "craft",
        name: "Turpan Karez Subterranean Tunnels",
        subtitle: "5,000+ km desert gravity aqueducts",
        dateLabel: "1st c. CE–present",
        shortBlurb:
          "Hand-dug underground gravel tunnels channeling freezing snowmelt beneath roasting desert floors without evaporation.",
        longBlurb:
          "Vertical breathing shafts linked straight across the basin let farmers plant sweet melons, cotton, and seedless grapes in extreme desert.",
        coords: [89.19, 42.95],
        facts: [
          ["Design", "Gravity flow via gentle 1–3% subterranean gradients"],
          ["Crops", "Seedless raisins, Hami melons, long-staple cotton"],
        ],
        relatedSlugs: ["turpan-oasis-city", "qanat-desert-engineering"],
      },
      {
        slug: "qanat-desert-engineering",
        qid: "Q459297",
        wpTitle: "Qanat",
        kind: "work",
        facet: "earth",
        name: "Eurasian Qanat / Karez Technique",
        subtitle: "Mountain-aquifer gravity hydrology",
        dateLabel: "1000 BCE–modern",
        shortBlurb:
          "Sustainable water-table tapping spreading from Iranian piedmonts across Arabia, North Africa, Spain, and Xinjiang.",
        longBlurb:
          "Zero pumps or dams mean qanats recharge naturally from mountain rain and snow without exhausting deep fossil aquifers.",
        facts: [
          ["Regional Names", "Qanat (Iran), Foggara (Sahara), Karez (Central Asia)"],
          ["Ecology", "Balanced aquifer draw preventing soil salinization"],
        ],
        relatedSlugs: ["turpan-karez-canals", "hotan-jade-oasis"],
      },
    ],
  },

  {
    slug: "panjikent-sogdian-merchants-680",
    kind: "place",
    title: "Panjikent & Afrasiyab: Sogdian Silk Brokers & Murals (680 CE)",
    subtitle:
      "Merchant villas along the Zeravshan River painted with Indian fables, feast halls, and mountain archive letters",
    eraLabel: "Sogdian Transoxiana · 400–722 CE",
    focalYear: 680,
    yearSpan: [400, 725],
    region: "central-asia-steppe",
    coords: [67.62, 39.49],
    zoom: 4.8,
    primaryQid: "Q630805",
    wpTitle: "Panjakent",
    headline:
      "Before Umayyad armies reached the Zarafshan, self-governing Sogdian merchant cities adorned merchant reception halls with Aesop and Panchatantra scenes.",
    paragraphs: [
      "Perched above the Zarafshan River near Samarkand, Panjikent boasted paved bazaars, fire shrines, and multi-story mudbrick merchant townhouses rather than towering imperial citadels. Nearly one-third of all excavated town dwellings featured painted reception halls where local traders feasted beneath murals illustrating Persian rustam legends, South Asian Panchatantra animal wisdom tales, and blue-robed goddess Nana riding a lion.",
      "Just east at Mount Mugh, last ruler Divashtich hid sixty diplomatic paper, leather, and willow-stick letters in Chinese, Arabic, and Sogdian right before Arab forces besieged his fortress in 722 CE. Across Samarkand's Afrasiyab palace hall, painted diplomatic frescoes confirm Turks, Koreans wearing feather caps, Tang envoys, and Iranian merchants gathered side by side.",
    ],
    watchFor: [
      "Note that merchant homes—not solely palaces—housed Panjikent's painted literary murals.",
      "Follow how Sogdian script traveled east with merchants to become both Old Uyghur and Mongolian writing.",
    ],
    arcs: [
      {
        id: "arc-panjikent-samarkand-changan",
        kind: "letter",
        lenses: ["routes", "voices"],
        from: ["Panjikent & Afrasiyab", [67.62, 39.49]],
        to: ["Dunhuang & Chang'an", [108.94, 34.34]],
        label: "Sogdian Merchant Diaspora Colonies",
        summary:
          "From Zarafshan valleys, Sogdian 'sabao' caravan heads managed trading districts deep inside Tang cities.",
      },
      {
        id: "arc-panjikent-mount-mugh",
        kind: "conflict",
        lenses: ["shocks", "voices"],
        from: ["Umayyad Khorasan Columns", [62.18, 37.66]],
        to: ["Mount Mugh Citadel", [68.25, 39.42]],
        label: "722 CE Zarafshan Diplomatic Archive",
        summary:
          "Sogdian king Divashtich's trilingual correspondence captured the violent transition into Islamic Khorasan.",
      },
    ],
    beacons: [
      {
        id: "b-panjikent-sogdian-merchants-680",
        title: "Panjikent Merchant Murals",
        placeLabel: "Panjakent, Tajikistan",
        hook: "Sogdian merchant townhouses painted with Panchatantra tales alongside Mount Mugh's trilingual crisis letters.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Varkhuman of Samarkand",
        role: "Sogdian Ikhshid Host",
        reignLabel: "fl. 650–675 CE",
        startYear: 650,
        endYear: 675,
        highlight: true,
        blurb:
          "Welcomed Korean, Chinese, Tibetan, and Iranian ambassadors inside the famous Afrasiyab Hall of Ambassadors.",
      },
      {
        name: "Divashtich of Panjikent",
        role: "Lord of Panjikent & Samarkand",
        reignLabel: "706–722 CE",
        startYear: 706,
        endYear: 722,
        qid: "Q753663",
        blurb:
          "Left an invaluable mountain fortress archive writing in Arabic to Umayyad governors while coordinating anti-caliphate allies.",
      },
    ],
    contemporaries: [
      {
        name: "Silla Dynasty Envoys",
        role: "Korean Silk Road Travelers",
        place: "Gyeongju & Chang'an",
        region: "east-asia",
        birthYear: 630,
        deathYear: 680,
        blurb:
          "Painted with two-feather caps on Samarkand's Afrasiyab walls greeting Sogdian kings.",
      },
      {
        name: "Qutayba ibn Muslim",
        role: "Umayyad Khorasan Commander",
        place: "Merv & Bukhara",
        region: "central-asia-steppe",
        birthYear: 669,
        deathYear: 715,
        blurb:
          "Led Umayyad expeditions across the Oxus, bringing Bukhara and Samarkand under Damascus.",
      },
    ],
    entities: [
      {
        slug: "afrasiyab-samarkand-site",
        qid: "Q2167520",
        wpTitle: "Afrasiyab (Samarkand)",
        kind: "event",
        facet: "rulers",
        name: "Afrasiyab Painted Palace",
        subtitle: "Ambassadors wall of ancient Samarkand",
        dateLabel: "5th–13th c. CE",
        shortBlurb:
          "Ancient fortified mound of Samarkand whose seventh-century reception chamber painted envoys from four empires.",
        longBlurb:
          "Its eastern-facing walls documented Sogdian weddings, Tang emperors boating, Indian horsemen, and Korean feathered delegates.",
        coords: [66.99, 39.67],
        facts: [
          ["Frescoes", "Hall of Ambassadors (~660 CE)"],
          ["Fate", "Abandoned after Mongol 1220 siege"],
        ],
        relatedSlugs: [
          "sogdian-alphabet-script",
          "divashtich-mount-mugh",
          "sogdian-language-lingua",
        ],
      },
      {
        slug: "divashtich-mount-mugh",
        qid: "Q753663",
        wpTitle: "Divashtich",
        kind: "person",
        facet: "voices",
        name: "Divashtich of Mount Mugh",
        subtitle: "Keeper of the 722 CE Sogdian archive",
        dateLabel: "r. 706–722 CE",
        shortBlurb:
          "Last independent ruler of Panjikent whose mountain-castle papers capture Sogdian life during the Arab conquest.",
        longBlurb:
          "Sheep-skin tax receipts, marriage contracts, and leather-envelope letters reveal everyday merchant literacy across the Zarafshan.",
        coords: [68.25, 39.42],
        facts: [
          ["Archive Size", "76 manuscripts found by a Tajik shepherd in 1932"],
          ["Languages", "Sogdian, Arabic, Bactrian, and Chinese"],
        ],
        relatedSlugs: ["afrasiyab-samarkand-site", "sogdian-alphabet-script"],
      },
      {
        slug: "sogdian-language-lingua",
        qid: "Q205979",
        wpTitle: "Sogdian language",
        kind: "work",
        facet: "voices",
        name: "Sogdian Caravan Lingua Franca",
        subtitle: "Eastern Iranian Silk Road tongue",
        dateLabel: "300–1000 CE",
        shortBlurb:
          "Everyday commercial language spoken in oasis trading colonies from Merv across the Tarim to northern China.",
        longBlurb:
          "Loanwords from Sogdian enriched Uyghur, Persian, Chinese, and Mongolian titles for wine, glass, amber, and commerce.",
        facts: [
          ["Family", "Eastern Iranian (relative of modern Yaghnobi)"],
          ["Archives", "Dunhuang, Turpan, Upper Indus rock graffiti"],
        ],
        relatedSlugs: ["sogdian-alphabet-script", "afrasiyab-samarkand-site"],
      },
      {
        slug: "sogdian-alphabet-script",
        qid: "Q578359",
        wpTitle: "Sogdian alphabet",
        kind: "work",
        facet: "beliefs",
        name: "Sogdian-to-Mongolian Script Lineage",
        subtitle: "Cursive Aramaic descendant turned vertical",
        dateLabel: "200–1400 CE",
        shortBlurb:
          "Derived from Aramaic, Sogdian merchants rotated their writing vertically to birth Old Uyghur, Mongol, and Manchu scripts.",
        longBlurb:
          "Unlike stiff epigraphic runes, fast merchant cursive bridged Near Eastern consonant alphabets clear into East Asian courts.",
        facts: [
          ["Ancestry", "Imperial Aramaic -> Sogdian -> Old Uyghur -> Mongol"],
          ["Orientation", "Rotated 90 degrees counter-clockwise into vertical columns"],
        ],
        relatedSlugs: ["sogdian-language-lingua", "divashtich-mount-mugh"],
      },
    ],
  },

  {
    slug: "orkhon-turkic-steppe-732",
    kind: "place",
    title: "Orkhon Valley: Old Turkic Stelae & Steppe Epigrams (732 CE)",
    subtitle:
      "Towering runic stone obelisks warning steppe heirs not to trade grass freedom for Tang imperial silk",
    eraLabel: "Second Turkic Khaganate · 682–744 CE",
    focalYear: 732,
    yearSpan: [682, 744],
    region: "central-asia-steppe",
    coords: [102.84, 47.55],
    zoom: 4.3,
    primaryQid: "Q334704",
    wpTitle: "Orkhon inscriptions",
    headline:
      "Beside Mongolia's Orkhon River, bilingual Turkic-Chinese obelisks gave the world its earliest surviving Turkic literary prose—a candid self-critique of steppe geopolitics.",
    paragraphs: [
      "After breaking fifty years of Tang protectorate rule in 682 CE, Bilge Khagan, warrior brother Kul Tigin, and veteran counselor Tonyukuk raised three towering limestone monuments in central Mongolia's sacred Otuken forests. Carved in thirty-eight crisp geometric glyphs adapted from Sogdian-Aramaic and Persian runes alongside Chinese imperial calligraphy on the reverse face, the Orkhon stelae speak in haunting personal voices rather than flat regnal lists.",
      "With striking honesty, Bilge Khagan warns his descendants that sweet Tang silks and soft words seduced nomadic aristocrats into forsaking pastoral autonomy for sedentary frontier posts. Equally revealing, Tonyukuk's stela explains why mobile nomads chose timber palisades rarely—for walled cities fix armies in one spot vulnerable to siege.",
    ],
    watchFor: [
      "Notice bilingual diplomatic staging: Chinese mourners and sculptors worked right alongside steppe scribes at Kul Tigin's funeral.",
      "Compare Tonyukuk's rejection of walled fortresses with later Uyghur Karabalgasun just downstream along the exact same valley.",
    ],
    arcs: [
      {
        id: "arc-orkhon-changan-diplomacy",
        kind: "diplomacy",
        lenses: ["voices", "shocks"],
        from: ["Orkhon Sacred Otuken", [102.84, 47.55]],
        to: ["Chang'an (Tang Court)", [108.94, 34.34]],
        label: "Silk Tribute & Border Horse Exchanges",
        summary:
          "Tang Emperor Xuanzong dispatched stone artisans to carve the Chinese side of Kul Tigin's memorial amid alternating war and trade.",
      },
      {
        id: "arc-orkhon-sogdia-script",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Sogdian Chanceries", [67.0, 39.65]],
        to: ["Orkhon Royal Ordu", [102.84, 47.55]],
        label: "Aramaic-Sogdian to Old Turkic Alphabet",
        summary:
          "Chancery scribes adapted Iranian cursive consonant stocks into angular stone-carved Turkic runic symbols.",
      },
    ],
    beacons: [
      {
        id: "b-orkhon-turkic-steppe-732",
        title: "Orkhon Turkic Stelae",
        placeLabel: "Kharkhorin / Orkhon Valley, Mongolia",
        hook: "Oldest surviving Turkic literature warning steppe tribes against urban traps and Tang imperial blandishments.",
        lenses: ["voices", "peoples", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Bilge Khagan",
        role: "Ruler of Second Turkic Khaganate",
        reignLabel: "716–734 CE",
        startYear: 716,
        endYear: 734,
        qid: "Q381125",
        highlight: true,
        blurb:
          "Authored Kul Tigin's fiery Orkhon admonition recalling hunger in Chinese exile before rebuilding steppe sovereignty.",
      },
      {
        name: "Tonyukuk",
        role: "Counselor & Strategist",
        reignLabel: "c. 646–726 CE",
        startYear: 682,
        endYear: 726,
        qid: "Q2384764",
        blurb:
          "Educated in China yet fiercely independent advisor to three khagans; authored his own twin stelae near Ulaanbaatar.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Xuanzong of Tang",
        role: "Chinese Emperor",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: 685,
        deathYear: 762,
        blurb:
          "Composed the complimentary Chinese memorial text carved opposite Bilge Khagan's Turkic lament.",
      },
      {
        name: "Bede of Jarrow",
        role: "Northumbrian Historian",
        place: "Jarrow, Britain",
        region: "europe",
        birthYear: 673,
        deathYear: 735,
        blurb:
          "Completed his Ecclesiastical History of English Peoples in 731 CE, one year before Kul Tigin's 732 obelisk.",
      },
    ],
    entities: [
      {
        slug: "second-turkic-khaganate",
        qid: "Q4833446",
        wpTitle: "Second Turkic Khaganate",
        kind: "event",
        facet: "rulers",
        name: "Second Turkic Khaganate",
        subtitle: "Revived Ashina steppe confederation",
        dateLabel: "682–744 CE",
        shortBlurb:
          "Resurgent Mongolian steppe state spanning from the Khingan forest passes to Transoxiana's Syr Darya.",
        longBlurb:
          "Ashina brothers Elterish and Qapaghan rebuilt herds, minted silver tribute agreements, and patronized Orkhon writing.",
        coords: [102.84, 47.55],
        facts: [
          ["Heartland", "Otuken Forest & Orkhon pasturelands"],
          ["Successor", "Uyghur Khaganate (744 CE)"],
        ],
        relatedSlugs: ["bilge-khagan-orkhon", "tonyukuk-counselor", "old-turkic-runes"],
      },
      {
        slug: "bilge-khagan-orkhon",
        qid: "Q381125",
        wpTitle: "Bilge Qaghan",
        kind: "person",
        facet: "voices",
        name: "Bilge Qaghan",
        subtitle: "Orator-king of the Orkhon stone epigrams",
        dateLabel: "683–734 CE",
        shortBlurb:
          "Turkic ruler whose memorial prose speaks plainly of naked poverty turned into settled pastoral abundance.",
        longBlurb:
          "Though besieged by Tang diplomacy and rival Kyrgyz rebellions, Bilge avoided permanent forts to retain mobile flexibility.",
        facts: [
          ["Scribal Kin", "Nephew Yollug Tigin carved the stone verses in 20–30 days"],
          ["Decipherer", "Vilhelm Thomsen (1893, Copenhagen)"],
        ],
        relatedSlugs: ["second-turkic-khaganate", "tonyukuk-counselor", "old-turkic-runes"],
      },
      {
        slug: "tonyukuk-counselor",
        qid: "Q2384764",
        wpTitle: "Tonyukuk",
        kind: "person",
        facet: "conflict",
        name: "Bilge Tonyukuk",
        subtitle: "Soldier, strategist & autobiographer",
        dateLabel: "646–726 CE",
        shortBlurb:
          "Raised in Tang garrison zones yet orchestrated Elterish's uprising and victories from Lake Baikal to Iron Gate.",
        longBlurb:
          "His monument debates Daoist/Buddhist monasticism vs nomadic martial vigilance—insisting walled piety dulls steppe speed.",
        coords: [107.36, 47.7],
        facts: [
          ["Monument", "Twin limestone stelae at Bain Tsokto"],
          ["Insight", "Early geopolitical critique of sedentarism"],
        ],
        relatedSlugs: ["bilge-khagan-orkhon", "old-turkic-runes"],
      },
      {
        slug: "old-turkic-runes",
        qid: "Q5058305",
        wpTitle: "Old Turkic script",
        kind: "work",
        facet: "beliefs",
        name: "Old Turkic Runic Script",
        subtitle: "Vowel-harmonic Eurasian steppes alphabet",
        dateLabel: "700–1000 CE",
        shortBlurb:
          "Angular right-to-left alphabet pairing distinct consonant letters for front and back rounded vowel harmony.",
        longBlurb:
          "Danish linguist Vilhelm Thomsen cracked it first via three frequent words—'Tengri' (Heaven), 'Turk', and 'Kul Tigin'.",
        coords: [102.84, 47.55],
        facts: [
          ["Letters", "38 consonantal/vowel symbols adapted to Turkic harmony"],
          ["Spread", "Found from Lena River graffiti to Hungarian Székely runes"],
        ],
        relatedSlugs: ["bilge-khagan-orkhon", "second-turkic-khaganate"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Bilge Khagan's Orkhon Admonition to the Turkic Peoples",
      author: "Bilge Khagan & Yollug Tigin",
      dateline: "Orkhon Valley, 732 CE",
      year: 732,
      origin: ["Orkhon Valley, Mongolia", [102.84, 47.55]],
      fallbackExcerpt:
        "Sweet are the words of the Chinese people and soft are their silk fabrics; deceiving with sweet words and soft silks, they bring distant tribes near, and once settled close, they plot against them.",
      editorialContext:
        "Old Turkic inscription carved for Prince Kul Tigin in 732 CE, preserving nomadic political theory from inside the Eurasian steppe.",
    },
  },

  {
    slug: "nara-tang-sea-corridor-740",
    kind: "place",
    title: "Nara, Shōsōin & the Japan–Tang–Silk Road Treasury (740 CE)",
    subtitle:
      "How a wooden imperial storehouse in ancient Japan locked Persian glass, Indian lutes, and Cham music safe for 1,280 years",
    eraLabel: "Tenpyō Nara Cosmopolis · 710–784 CE",
    focalYear: 740,
    yearSpan: [710, 784],
    region: "east-asia",
    coords: [135.84, 34.69],
    zoom: 4.9,
    primaryQid: "Q169134",
    wpTitle: "Nara, Japan",
    headline:
      "Built at the easternmost sea terminus of Eurasia's overland routes, Nara preserved undamaged Sasanian glass, Cham lutes, and Indian spices inside a pine log warehouse.",
    paragraphs: [
      "Laid out in 710 CE as Heijō-kyō on Chang'an's grid plan, Nara drew envoys, monks, dancers, and sculptors from China, Korea, Champa in Vietnam, and Persia. After multiple storms and shipwrecks in the East China Sea, blind Chinese Vinaya master Jianzhen reached Nara on his sixth attempt in 754 CE to ordain Japanese clergy—while Japanese scholar Abe no Nakamaro rose to high imperial office inside Tang China and wrote poignant homesick moon-poems never to return.",
      "When Emperor Shōmu died in 756 CE, Empress Kōmyō dedicated his personal treasures to the Great Buddha at Tōdai-ji inside an elevated triangular-log warehouse called the Shōsōin. Because cypress ventilation dried out summer damp and shrunk tight in winter, over nine thousand fragile heirlooms survived untouched—including blue Sasanian glass pitchers from Iran, four-stringed Persian barbat lutes inlaid in mother-of-pearl, Sumatran camphor, and South Indian black pepper.",
    ],
    watchFor: [
      "Follow how Japan served not as an isolated island in 750 CE, but as the safest preservation vault of Silk Road craft.",
      "Read Abe no Nakamaro's moon-verse looking back across the China Sea toward Nara's Mount Mikasa.",
    ],
    arcs: [
      {
        id: "arc-nara-changan-ships",
        kind: "pilgrimage",
        lenses: ["routes", "beliefs"],
        from: ["Yangzhou & Mingzhou Ports", [119.41, 32.39]],
        to: ["Naniwa & Nara (Heijō-kyō)", [135.84, 34.69]],
        label: "Kentōshi Sea Missions & Jianzhen",
        summary:
          "Brave wooden ships braved summer typhoons carrying Tang sutras, bronze medicine grinders, and Japanese scholars.",
      },
      {
        id: "arc-nara-persia-shosoin",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Ctesiphon / Sogdia Workshops", [44.58, 33.09]],
        to: ["Shōsōin Treasury, Nara", [135.84, 34.69]],
        label: "Eurasian Glass & Oud End-of-Road",
        summary:
          "Faceted Iranian glass ewers, lapis pigments, and barbat lutes crossed desert and sea into Nara's cypress log storehouse.",
      },
    ],
    beacons: [
      {
        id: "b-nara-tang-sea-corridor-740",
        title: "Nara & Shōsōin Silk Vault",
        placeLabel: "Nara, Honshu, Japan",
        hook: "East Asia's wooden time capsule protecting Persian glass ewers, Indian spices, and Tang instruments since 756 CE.",
        lenses: ["craft", "beliefs", "voices"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Emperor Shōmu & Empress Kōmyō",
        role: "Tenpyō Founders of Tōdai-ji",
        reignLabel: "724–756 CE",
        startYear: 724,
        endYear: 756,
        highlight: true,
        blurb:
          "Built Nara's sixteen-meter bronze Vairocana Buddha, provincial pharmacies, and dedicated Shōsōin's world treasury.",
      },
      {
        name: "Bodhisena",
        role: "South Indian Brahmin Monk in Nara",
        reignLabel: "arr. 736–760 CE",
        startYear: 736,
        endYear: 760,
        blurb:
          "Born near Madurai and traveled via China and Champa to paint the giant eyes open on Tōdai-ji's Great Buddha in 752 CE.",
      },
    ],
    contemporaries: [
      {
        name: "Li Bai & Wang Wei",
        role: "High Tang Poets in Chang'an",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: 701,
        deathYear: 762,
        blurb:
          "Wrote laments mourning Abe no Nakamaro when news mistakenly reached Tang friends of his ship's drowning.",
      },
      {
        name: "Khwaja Abu Muslim",
        role: "Abbasid Khorasan Organizer",
        place: "Merv, Khorasan",
        region: "central-asia-steppe",
        birthYear: 718,
        deathYear: 755,
        blurb:
          "Led the Abbasid movement in Khorasan during the exact decade Bodhisena officiated at Tōdai-ji in Nara.",
      },
    ],
    entities: [
      {
        slug: "todai-ji-great-buddha",
        qid: "Q460367",
        wpTitle: "Tōdai-ji",
        kind: "event",
        facet: "beliefs",
        name: "Tōdai-ji Great Buddha Complex",
        subtitle: "Eighth-century bronze engineering",
        dateLabel: "est. 752 CE",
        shortBlurb:
          "Enormous wooden hall built by Korean and Japanese founders casting 500 tons of copper and Kyushu gold.",
        longBlurb:
          "At its 752 CE eye-opening ceremony, musicians from Silla, Tang China, Champa, and India played beside Persian vessels.",
        coords: [135.84, 34.69],
        facts: [
          ["Architect", "Paekche-descended master carpenter Inabe & founders"],
          ["Multiculturalism", "Indian monk Bodhisena led eye-opening rite"],
        ],
        relatedSlugs: ["shosoin-cypress-vault", "jianzhen-sea-master", "abe-no-nakamaro-poet"],
      },
      {
        slug: "shosoin-cypress-vault",
        qid: "Q2379007",
        wpTitle: "Shōsōin",
        kind: "artifact",
        facet: "craft",
        name: "Shōsōin Treasury",
        subtitle: "Uncorrupted 756 CE Silk Road archive",
        dateLabel: "est. 756 CE",
        shortBlurb:
          "Stilted hinoki-cypress triangle-log repository holding over 9,000 pristine international objects for 12 centuries.",
        longBlurb:
          "Logs swelled seamlessly in rainy summers sealing humidity out and shrunk during dry winters for passive museum conservation.",
        coords: [135.84, 34.69],
        facts: [
          ["Holdings", "Sasanian cut glass, Tang maps, camel-riding lutes, clove caches"],
          ["Care", "Annual imperial autumn airing inventories (Shōsōin-ten)"],
        ],
        relatedSlugs: ["todai-ji-great-buddha", "jianzhen-sea-master"],
      },
      {
        slug: "jianzhen-sea-master",
        qid: "Q714061",
        wpTitle: "Jianzhen",
        kind: "person",
        facet: "beliefs",
        name: "Jianzhen (Ganjin)",
        subtitle: "Blind Tang abbot & physician in Japan",
        dateLabel: "688–763 CE",
        shortBlurb:
          "Endured five failed voyages, storms, and permanent blindness to reach Nara, carrying medicinal pharmacopoeia and vinaya texts.",
        longBlurb:
          "Unable to see with eyes, Jianzhen judged medicinal roots from Guangzhou and India by touch and smell at Tōshōdai-ji.",
        coords: [135.78, 34.68],
        facts: [
          ["Voyages", "Succeeded on 6th attempt aboard returning Kentōshi ship (753)"],
          ["Contribution", "Founded Tōshōdai-ji & standardized herbal pharmacy lore"],
        ],
        relatedSlugs: ["todai-ji-great-buddha", "abe-no-nakamaro-poet"],
      },
      {
        slug: "abe-no-nakamaro-poet",
        qid: "Q479788",
        wpTitle: "Abe no Nakamaro",
        kind: "person",
        facet: "voices",
        name: "Abe no Nakamaro (Chao Heng)",
        subtitle: "Japanese poet & Tang Governor of Annam",
        dateLabel: "c. 698–770 CE",
        shortBlurb:
          "Sailed to Chang'an at nineteen, mastered classical Chinese exams, served as Tang imperial official, and missed home forever.",
        longBlurb:
          "Shipwrecked off Vietnam trying to sail home in 753 CE, his longing moon waka became one of Japan's best-loved classic verses.",
        facts: [
          ["Tang Name", "Chao Heng"],
          ["Circle", "Friend to poets Li Bai and Wang Wei in Chang'an"],
        ],
        relatedSlugs: ["jianzhen-sea-master", "shosoin-cypress-vault"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Abe no Nakamaro's Moon Over Mingzhou Harbor Before Setting Sail",
      author: "Abe no Nakamaro",
      dateline: "Mingzhou Coast (Ningbo), 753 CE",
      year: 753,
      origin: ["Ningbo / Chang'an, China", [121.55, 29.87]],
      destination: ["Nara, Japan", [135.84, 34.69]],
      fallbackExcerpt:
        "When I look far out across the broad expanse of heaven's sea, could that be the very moon that rose above Mount Mikasa back in Kasuga?",
      editorialContext:
        "Hyakunin Isshu No. 7 — composed by Japanese scholar Abe no Nakamaro after decades in Tang service, shortly before storm winds blew his vessel down to Vietnam.",
    },
  },
];

export const BRAIDED_ANCIENT_A_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "dilmun-magan-gulf-2100bce": {
    "uruk-indus-2100bce":
      "Stay inside the exact same 2100 BCE Gulf shipping corridor binding Ur grain scribes to Indus docks.",
    "babylon-hammurabi-1750bce":
      "Follow Dilmun copper letters forward to Hammurabi's Ur merchants.",
  },
  "knossos-minoan-sea-1600bce": {
    "bronze-age-collapse-1177bce":
      "Jump four centuries forward to see Mycenaean heirs of Linear B engulfed in the Mediterranean collapse.",
    "hatshepsut-punt-1470bce":
      "See Egyptian New Kingdom murals picturing Aegean Minoan delegates arriving beside Punt spices.",
  },
  "san-lorenzo-olmec-1100bce": {
    "monte-alban-zapotec-300bce":
      "Follow how Oaxaca jade and calendrical arts evolved from early Gulf Olmec exchange.",
    "teotihuacan-tikal-378":
      "Trace Mesoamerican rubber ballgames and highland jade routes centuries forward into Teotihuacan.",
  },
  "chavin-de-huantar-700bce": {
    "caral-supe-2600bce":
      "Look backward two millennia to Peru's earliest monumental stone plazas along the coast below Chavín.",
    "tiwanaku-wari-750":
      "Follow highland acoustic stone traditions south to Lake Titicaca's monumental Wari and Tiwanaku gateways.",
  },
  "napata-kush-pyramids-700bce": {
    "meroe-kush-25bce":
      "Stay with the Kingdom of Kush as its royal capital and iron furnaces moved south from Napata to Meroë.",
    "hatshepsut-punt-1470bce":
      "Compare 15th-century BCE Egyptian rule over Nubia with Napata's reversal uniting Egypt from the south.",
  },
  "carthage-etruria-iberians-500bce": {
    "carthage-phoenicia-800bce":
      "Connect Levantine Phoenician sea towns to their western Carthaginian, Sardinian, and Etruscan allies.",
    "athens-persia-480bce":
      "Watch Aegean silver fleets at Athens fighting Persia while Etruscan-Punic fleets met off Cumae.",
  },
  "nok-niger-iron-400bce": {
    "benin-west-africa-1515":
      "Connect West Africa's earliest terracotta heads directly toward Ile-Ife and Benin City lost-wax brass.",
    "timbuktu-1325":
      "Follow Niger valley agricultural and metallurgical foundations north toward medieval Mali and Songhai.",
  },
  "pazyryk-scythian-steppe-350bce": {
    "changan-silk-road-126bce":
      "See how permafrost steppe nomad trails laid the exact mountain corridors later negotiated by Zhang Qian.",
    "zhou-iron-chariots-650bce":
      "Compare Zhou Chinese lacquer and bronze craft with contemporaneous Saka goldwork in the Altai.",
  },
  "taxila-gandhara-300bce": {
    "alexandria-maurya-250bce":
      "Travel from Mauryan Gandhara straight south to Pataliputra and west to Alexandria.",
    "silk-road-dunhuang-400":
      "Follow Gandharan Buddhist translation schools northward across the Pamirs into Dunhuang caves.",
  },
  "ban-chiang-dong-son-300bce": {
    "srivijaya-chola-1025":
      "Watch how early village kettledrum lanes across the South China Sea matured into great Srivijaya ports.",
    "polynesia-wayfinding-900":
      "Trace shared Austronesian maritime rigging from island Southeast Asia out across Oceania.",
  },
  "madurai-sangam-literature-200": {
    "muziris-red-sea-60":
      "Board Yavana ships carrying Malabar black pepper and Tamil potsherds right between Kerala, Madurai, and Egypt.",
    "srivijaya-chola-1025":
      "Follow southern Indian maritime traders centuries forward from Sangam Korkai into Chola sea expeditions.",
  },
  "khotan-turfan-oasis-400": {
    "silk-road-dunhuang-400":
      "Stay along the exact 400 CE Taklamakan oasis belt from Khotan and Turfan east to Dunhuang.",
    "nalanda-gupta-420":
      "See the Buddhist palm-leaf Sanskrit wisdom prized at Khotan's Gomati shrines.",
  },
  "panjikent-sogdian-merchants-680": {
    "changan-sogdiana-750":
      "Follow Sogdian caravan colonies eastward from Panjikent's painted merchant homes into Tang Chang'an.",
    "samanid-bukhara-950":
      "See how Zarafshan urban literacy transformed after Islamization into Samanid Bukhara's Persian renaissance.",
  },
  "orkhon-turkic-steppe-732": {
    "karakorum-pax-mongolica-1254":
      "Stand in the exact same Mongolian Orkhon River valley five centuries before Mongol Karakorum rose nearby.",
    "changan-sogdiana-750":
      "Compare Tang chang'an diplomacy with Kul Tigin's bilingual Chinese-Turkic stelae.",
  },
  "nara-tang-sea-corridor-740": {
    "heian-kyoto-1008":
      "Move north along Japan's Yamato plain as Nara scholars shifted the imperial court to Murasaki's Heian Kyoto.",
    "changan-sogdiana-750":
      "Look back across the East China Sea to Chang'an—model for Nara's grid and host to Abe no Nakamaro.",
  },
};

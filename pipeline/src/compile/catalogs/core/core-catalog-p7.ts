import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const P7_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  // 1. Central Asia & Steppe — 280 CE (Niya & Loulan Kharosthi wooden tablets; IA: RuinsOfDesertCathayVolI)
  {
    slug: "niya-loulan-kharoshthi-280",
    kind: "place",
    title: "Niya & Loulan: Kharosthi Wooden Slips on the Southern Silk Road (280 CE)",
    subtitle:
      "Gandhari Prakrit court contracts, camel taxes, and vineyard deeds sealed under desert sand along the Tarim Basin",
    eraLabel: "Kroraina Kingdom · 200–330 CE",
    focalYear: 280,
    yearSpan: [220, 330],
    region: "central-asia-steppe",
    coords: [82.71, 38.01],
    zoom: 4.3,
    primaryQid: "Q1329268",
    wpTitle: "Niya ruins",
    headline:
      "Beneath drifting Taklamakan dunes at Niya and Loulan, hundreds of wedge-shaped wooden tablets preserve everyday lawsuits, tax rolls, and family adoptions written in an Indian script.",
    paragraphs: [
      "Before Tang garrisons ever reached the Tarim Basin, the oasis kingdom of Kroraina governed towns strung along dry riverbeds between Khotan and Lop Nor. Local scribes split tamarisk and poplar wood into paired rectangular tablets, wrote administrative orders in Gandhari Prakrit using Kharosthi letters from Gandhara, and bound them with hemp cords stamped in clay seals bearing Greek Athena and Kushan motifs.",
      "Excavated rubbish heaps and ruined official residences at Niya record camel requisitions, grape-harvest tributes, runaway serf disputes, grain rations for envoys, and marriage contracts alongside Chinese silk bolts and Roman-inspired wool tapestries. When river channels shifted in the fourth century CE, desert dryness sealed those daily municipal archives intact.",
    ],
    watchFor: [
      "Compare Kroraina's Gandhari wooden tablets with the fourth-century Sogdian letters unearthed farther east near Dunhuang.",
      "Notice how royal clay seals on Taklamakan legal contracts paired Indian script with Hellenistic intaglio imagery.",
    ],
    arcs: [
      {
        id: "arc-p7-niya-taxila",
        kind: "script",
        lenses: ["voices", "routes"],
        from: ["Taxila & Gandhara", [72.83, 33.74]],
        to: ["Niya & Kroraina", [82.71, 38.01]],
        label: "Gandhari Prakrit & Kharosthi Administrative Corridor",
        summary:
          "Kushan-era scribes carried Gandhari language and right-to-left Kharosthi script across the Pamirs into oasis courts along the southern Taklamakan.",
        dossierSlug: "taxila-gandhara-300bce",
      },
      {
        id: "arc-p7-niya-khotan",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: ["Niya & Loulan", [82.71, 38.01]],
        to: ["Khotan & Dunhuang", [79.92, 37.11]],
        label: "Tarim Oasis Silk, Jade & Carpet Relay",
        summary:
          "Caravans carried Khotan jade, Han silk bolts, and dyed wool textiles past Niya's customs posts toward Dunhuang.",
        dossierSlug: "khotan-turfan-oasis-400",
      },
    ],
    beacons: [
      {
        id: "b-niya-loulan-kharoshthi-280",
        title: "Niya & Loulan Wooden Archives (280 CE)",
        placeLabel: "Niya (Minfeng), Xinjiang",
        hook: "Gandhari Prakrit contracts, clay-sealed wooden slips, and oasis tax rolls preserved beneath the Taklamakan.",
        lenses: ["voices", "routes", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-niya-amgoka",
        name: "King Amgoka of Kroraina",
        role: "Sovereign of Shan-shan / Kroraina",
        reignLabel: "c. 240–275 CE",
        startYear: 240,
        endYear: 275,
        highlight: true,
        blurb:
          "Dated dozens of surviving Niya wooden administrative decrees regulating oasis magistrates, camel pastures, and tax deliveries.",
      },
      {
        id: "r-niya-mahiri",
        name: "King Mahiri of Kroraina",
        role: "Sovereign of Shan-shan / Kroraina",
        reignLabel: "c. 275–305 CE",
        startYear: 275,
        endYear: 305,
        parentIds: ["r-niya-amgoka"],
        edgeKind: "predecessor",
        blurb:
          "Maintained bilingual Kharosthi and Chinese diplomatic contacts with Western Jin frontier garrisons at Dunhuang.",
      },
    ],
    contemporaries: [
      {
        name: "Queen Zenobia",
        role: "Ruler of Palmyra",
        place: "Palmyra, Syria",
        region: "west-asia-north-africa",
        birthYear: 240,
        deathYear: 275,
        qid: "Q189705",
        blurb:
          "Taxed Syrian caravan silk flowing westward from Central Asia during King Amgoka's reign in Kroraina.",
      },
      {
        name: "Dharmaraksa",
        role: "Yuezhi-Dunhuang Translator",
        place: "Dunhuang & Chang'an",
        region: "east-asia",
        birthYear: 233,
        deathYear: 310,
        blurb:
          "Translated Buddhist texts from Central Asian Prakrit into Chinese along the exact oasis corridor bordering Kroraina.",
      },
    ],
    entities: [
      {
        slug: "niya-ruins",
        qid: "Q1329268",
        wpTitle: "Niya ruins",
        kind: "artifact",
        facet: "daily-life",
        name: "Niya Oasis Town",
        subtitle: "Buried Kroraina settlement on the Niya River",
        dateLabel: "1st–4th c. CE",
        shortBlurb:
          "Preserved timber-framed houses, orchards, and sealed wooden administrative files under windblown Taklamakan sand.",
        longBlurb:
          "Archaeologists recovered over seven hundred wooden Kharosthi documents alongside woolen carpets and lacquerware.",
        coords: [82.71, 38.01],
        facts: [["Region", "Southern Tarim Basin"]],
        relatedSlugs: ["loulan-kroraina", "kharoshthi-script"],
      },
      {
        slug: "loulan-kroraina",
        qid: "Q1057551",
        wpTitle: "Loulan",
        kind: "event",
        facet: "exchange",
        name: "Loulan & Kroraina Kingdom",
        subtitle: "Lop Nor oasis crossroads between China and the Pamirs",
        dateLabel: "2nd c. BCE–4th c. CE",
        shortBlurb:
          "Controlled the eastern gateway of the Tarim Basin where Indian Prakrit clerks, Sogdian traders, and Jin garrisons met.",
        longBlurb:
          "Shifting Lop Nor river courses dried out the capital's canals in the fourth century, preserving its wooden archives.",
        coords: [89.92, 40.52],
        facts: [["Script", "Kharosthi Prakrit & Chinese"]],
        relatedSlugs: ["niya-ruins", "kharoshthi-script"],
      },
      {
        slug: "kharoshthi-script",
        qid: "Q1161266",
        wpTitle: "Kharosthi",
        kind: "work",
        facet: "voices",
        name: "Kharosthi Administrative Tablets",
        subtitle: "Wedge-shaped wooden deeds & court letters",
        dateLabel: "c. 220–330 CE",
        shortBlurb:
          "Written right-to-left on interlocking poplar covers that kept legal disputes and tax tallies confidential in transit.",
        longBlurb:
          "Reveals daily oasis prices, monastic rules, adoption contracts, and judicial fines across Kroraina.",
        coords: [82.71, 38.01],
        facts: [["Language", "Gandhari Prakrit"]],
        relatedSlugs: ["niya-ruins", "loulan-kroraina"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Kroraina Magistrate Decree on Oasis Water & Camel Requisitions (Niya Tablet, c. 280 CE)",
      author: "Chancery of King Mahiri at Niya",
      dateline: "Cadota (Niya), Kroraina · c. 280 CE",
      year: 280,
      origin: ["Niya (Cadota)", [82.71, 38.01]],
      destination: ["Kroraina Royal Court (Loulan)", [89.92, 40.52]],
      fallbackExcerpt:
        "His Majesty orders that the magistrates examine the complaint concerning irrigation water and camel dues without delay, and seal the true decision upon the wooden tablet before witnesses.",
      editorialContext:
        "Representative summary formula from third-century Kharosthi wooden court tablets excavated from the buried chancery ruins at Niya.",
    },
  },

  // 2. East Asia — 645 CE (Xuanzang & Chang'an; IA: siyukibuddhistre01hsuoft)
  {
    slug: "changan-xuanzang-pilgrimage-645",
    kind: "place",
    title: "Chang'an & Nalanda: Xuanzang's Western Records & Translation Bureau (645 CE)",
    subtitle:
      "Sixteen years across Pamir passes and Indian monasteries turned into a Tang state translation atelier at the Giant Wild Goose Pagoda",
    eraLabel: "Early Tang Dynasty · 629–664 CE",
    focalYear: 645,
    yearSpan: [629, 664],
    region: "east-asia",
    coords: [108.96, 34.22],
    zoom: 4.3,
    primaryQid: "Q42063",
    wpTitle: "Xuanzang",
    headline:
      "Returning to Tang Chang'an in 645 CE with 657 Sanskrit manuscripts on packhorses, Xuanzang dictated an eyewitness geography of Central and South Asia before organizing a state translation workshop.",
    paragraphs: [
      "Defying an imperial travel ban in 629 CE, Chinese monk Xuanzang slipped past Jade Gate watchtowers across the Gobi Desert, survived Samarkand and the Hindu Kush, and spent years studying logic and Sanskrit grammar at Nalanda Mahavihara in Bihar. Returning home in 645 CE to public acclaim from Emperor Taizong, he brought back palm-leaf scrolls, relics, and firsthand observations of crops, coinage, city walls, and languages from Turpan to Kanchipuram.",
      "Taizong commissioned Xuanzang and assistant Bianji to compile the Great Tang Records on the Western Regions (646 CE) and later built the seven-story brick pagoda at Da Ci'en Monastery in Chang'an to store the Indian manuscripts safely from fire. Inside the imperial translation bureau, Sanskrit specialists, Tibetan and Sogdian scholars, and Chinese stylists worked in assembly-line teams to render seventy-five works into lucid Chinese.",
    ],
    watchFor: [
      "Read Xuanzang's Chang'an translation bureau beside Baghdad's later multilingual translation workshops.",
      "Track how Xuanzang's 646 CE geographic notes still help modern archaeologists locate ancient cities across Uzbekistan, Afghanistan, and Bihar.",
    ],
    arcs: [
      {
        id: "arc-p7-xuanzang-nalanda",
        kind: "pilgrimage",
        lenses: ["beliefs", "routes"],
        from: ["Chang'an (Xi'an)", [108.96, 34.22]],
        to: ["Nalanda, Bihar", [85.44, 25.13]],
        label: "Sixteen-Year Overland Manuscript Odyssey",
        summary:
          "Xuanzang carried Sanskrit logic, monastic law, and eyewitness notes from Nalanda across the Pamirs back to Tang Chang'an.",
        dossierSlug: "nalanda-gupta-420",
      },
      {
        id: "arc-p7-xuanzang-sogdiana",
        kind: "script",
        lenses: ["voices", "peoples"],
        from: ["Samarkand & Turpan", [66.96, 39.65]],
        to: ["Chang'an Translation Hall", [108.96, 34.22]],
        label: "Multilingual Tang Translation Atelier",
        summary:
          "Central Asian and Chinese scholars collaborated in Chang'an on unified Sanskrit-to-Chinese terminology.",
        dossierSlug: "changan-sogdiana-750",
      },
    ],
    beacons: [
      {
        id: "b-changan-xuanzang-pilgrimage-645",
        title: "Xuanzang's Chang'an Translation Bureau (645 CE)",
        placeLabel: "Xi'an (Chang'an), Shaanxi",
        hook: "657 Sanskrit palm-leaf manuscripts, an eyewitness Asian geography, and Tang China's team-based translation pagoda.",
        lenses: ["beliefs", "voices", "routes"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "tang-dynasty",
    rulers: [
      {
        id: "r-changan-taizong",
        name: "Emperor Taizong of Tang",
        role: "Tang Emperor & Patron",
        reignLabel: "r. 626–649 CE",
        startYear: 626,
        endYear: 649,
        qid: "Q9701",
        highlight: true,
        blurb:
          "Pardoned Xuanzang's unauthorized departure, requested the Western Regions geography, and funded the imperial translation hall.",
      },
      {
        id: "r-changan-xuanzang",
        name: "Xuanzang",
        role: "Traveler & Chief Translator",
        reignLabel: "602–664 CE",
        startYear: 602,
        endYear: 664,
        parentIds: ["r-changan-taizong"],
        edgeKind: "predecessor",
        qid: "Q42063",
        blurb:
          "Directed dozens of specialist monks at Chang'an in translating 1,335 fascicles of Sanskrit philosophy, logic, and scripture.",
      },
    ],
    contemporaries: [
      {
        name: "Queen Seondeok of Silla",
        role: "Sovereign of Silla",
        place: "Gyeongju, Korea",
        region: "east-asia",
        birthYear: 606,
        deathYear: 647,
        qid: "Q485131",
        blurb:
          "Patronized Cheomseongdae Observatory and dispatched Korean monks to Tang Chang'an while Xuanzang built his bureau.",
      },
      {
        name: "Harsha (Harshavardhana)",
        role: "Emperor of Kannauj",
        place: "Kannauj & Prayaga, India",
        region: "south-asia",
        birthYear: 590,
        deathYear: 647,
        qid: "Q216895",
        blurb:
          "Hosted Xuanzang at the Kannauj and Prayaga assemblies before sending diplomatic envoys back to Tang China.",
      },
    ],
    entities: [
      {
        slug: "xuanzang",
        qid: "Q42063",
        wpTitle: "Xuanzang",
        kind: "person",
        facet: "beliefs",
        name: "Xuanzang",
        subtitle: "Seventh-century Tang pilgrim, geographer, and translator",
        dateLabel: "602–664 CE",
        shortBlurb:
          "Crossed deserts and mountain passes to master Sanskrit logic at Nalanda and transformed Tang translation standards.",
        longBlurb:
          "Introduced 'new translation' precision in Chang'an, pairing philological fidelity with vivid overland travel reporting.",
        coords: [108.96, 34.22],
        facts: [["Manuscripts", "657 Sanskrit works carried back in 645 CE"]],
        relatedSlugs: ["great-tang-records", "giant-wild-goose-pagoda"],
      },
      {
        slug: "great-tang-records",
        qid: "Q1146069",
        wpTitle: "Records of the Western Regions",
        kind: "work",
        facet: "voices",
        name: "Great Tang Records on the Western Regions",
        subtitle: "Twelve-scroll eyewitness survey (646 CE)",
        dateLabel: "646 CE",
        shortBlurb:
          "Documents climate, agriculture, weights, languages, scripts, and monastic cities across 110 kingdoms from Xinjiang to Tamilakam.",
        longBlurb:
          "Dictated by Xuanzang and edited by Bianji at Hongfu Monastery within a year of returning to Chang'an.",
        coords: [108.96, 34.22],
        facts: [["Scope", "110 kingdoms surveyed firsthand or by report"]],
        relatedSlugs: ["xuanzang", "giant-wild-goose-pagoda"],
      },
      {
        slug: "giant-wild-goose-pagoda",
        qid: "Q1047061",
        wpTitle: "Giant Wild Goose Pagoda",
        kind: "artifact",
        facet: "craft",
        name: "Giant Wild Goose Pagoda",
        subtitle: "Brick manuscript repository at Da Ci'en Monastery",
        dateLabel: "Built 652 CE",
        shortBlurb:
          "Erected in southern Chang'an to house Sanskrit palm-leaf manuscripts and stone-carved imperial prefaces safely above fire.",
        longBlurb:
          "Rebuilt in seven stories under Wu Zetian, the brick tower anchored Xi'an's scholarly quarter for centuries.",
        coords: [108.96, 34.22],
        facts: [["Location", "Chang'an (Xi'an), China"]],
        relatedSlugs: ["xuanzang", "great-tang-records"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Xuanzang — Great Tang Records on the Western Regions: On Nalanda (646 CE)",
      author: "Xuanzang (recorded by Bianji)",
      dateline: "Chang'an · 646 CE",
      year: 646,
      origin: ["Nalanda, Bihar", [85.44, 25.13]],
      destination: ["Chang'an (Xi'an)", [108.96, 34.22]],
      fallbackExcerpt:
        "From morning till night the young and the old mutually help one another to learn, and scholars from distant lands come here to settle their doubts before a crowded assembly of disputants.",
      editorialContext:
        "Eyewitness description from the 646 CE Chang'an travelogue detailing academic debates at Nalanda Mahavihara.",
    },
  },

  // 3. West Asia & North Africa — 1190 CE (Fustat, Cairo Geniza & Maimonides; IA: guideforperplexe00maimiala)
  {
    slug: "fustat-maimonides-geniza-1190",
    kind: "place",
    title: "Fustat & Cairo Geniza: Maimonides & Judeo-Arabic Commerce (1190 CE)",
    subtitle:
      "Ben Ezra synagogue paper vaults, India-trade partnership letters, and philosophical ethics in Ayyubid Egypt",
    eraLabel: "Ayyubid Cairo · 1168–1204 CE",
    focalYear: 1190,
    yearSpan: [1168, 1204],
    region: "west-asia-north-africa",
    coords: [31.23, 30.0],
    zoom: 4.3,
    primaryQid: "Q127398",
    wpTitle: "Maimonides",
    headline:
      "Inside old Cairo's Ben Ezra synagogue attic, merchants, women petitioners, and physician-philosopher Maimonides left behind 300,000 paper fragments wired from Cordoba to Malabar.",
    paragraphs: [
      "Fleeing Almohad persecution in Cordoba and Fez, Moshe ben Maimon (Maimonides) settled in Fustat on the Nile around 1168 CE. Supporting his household after his brother David drowned on an Indian Ocean trading voyage, he worked long days riding to Saladin's Ayyubid court in Cairo as royal physician before returning home to answer legal petitions, treat neighbors, and compose medical treatises and The Guide for the Perplexed (c. 1190 CE) in Arabic written with Hebrew letters.",
      "Just steps away in Fustat's Ben Ezra Synagogue, congregants deposited worn contracts, marriage deeds, spice invoices, divorce settlements, shopping lists, and draft responsa into a sacred storeroom known as the Cairo Geniza so writings bearing divine names would not be casually discarded. That dry chamber preserved an unmatched social ledger of Mediterranean and Indian Ocean daily life.",
    ],
    watchFor: [
      "Follow Geniza India-trade letters linking Fustat warehouses directly to Aden and Malabar pepper ports.",
      "Notice how Maimonides bridged Aristotle, Andalusi astronomy, Arabic medicine, and Jewish law in one multilingual workspace.",
    ],
    arcs: [
      {
        id: "arc-p7-fustat-cordoba",
        kind: "migration",
        lenses: ["beliefs", "voices"],
        from: ["Cordoba & Fez", [-4.77, 37.88]],
        to: ["Fustat (Old Cairo)", [31.23, 30.0]],
        label: "Andalusi-Maghrebi Scholarly Exile",
        summary:
          "Maimonides carried Cordoban and Fez philosophical training across North Africa into Ayyubid Fustat.",
        dossierSlug: "cordoba-al-andalus-965",
      },
      {
        id: "arc-p7-fustat-muziris",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Fustat & Qus", [31.23, 30.0]],
        to: ["Aden & Malabar Coast", [76.21, 10.16]],
        label: "Cairo Geniza Indian Ocean Spice Ledger",
        summary:
          "Judeo-Arabic letters archived in Fustat tracked bronze goods, silk, lacquer, and pepper shipments across the Red Sea to Kerala.",
        dossierSlug: "muziris-red-sea-60",
      },
    ],
    beacons: [
      {
        id: "b-fustat-maimonides-geniza-1190",
        title: "Fustat & Cairo Geniza (1190 CE)",
        placeLabel: "Fustat (Old Cairo), Egypt",
        hook: "Maimonides's bilingual court medicine and 300,000 everyday Mediterranean-to-India paper fragments sealed in a synagogue storeroom.",
        lenses: ["voices", "beliefs", "routes"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "ayyubid-sultanate",
    rulers: [
      {
        id: "r-fustat-saladin",
        name: "Saladin (Salah al-Din)",
        role: "Ayyubid Sultan of Egypt & Syria",
        reignLabel: "r. 1171–1193 CE",
        startYear: 1171,
        endYear: 1193,
        qid: "Q8581",
        highlight: true,
        blurb:
          "Rebuilt Cairo's Citadel and hospitals while his vizier al-Qadi al-Fadil appointed Maimonides as court physician.",
      },
      {
        id: "r-fustat-maimonides",
        name: "Maimonides (Moshe ben Maimon)",
        role: "Physician, Philosopher & Nagid",
        reignLabel: "1138–1204 CE",
        startYear: 1138,
        endYear: 1204,
        parentIds: ["r-fustat-saladin"],
        edgeKind: "predecessor",
        qid: "Q127398",
        blurb:
          "Authored the Mishneh Torah, medical compendia on asthma and poisons, and The Guide for the Perplexed in Fustat.",
      },
    ],
    contemporaries: [
      {
        name: "Ibn Rushd (Averroes)",
        role: "Jurist & Philosopher",
        place: "Cordoba & Marrakech",
        region: "west-asia-north-africa",
        birthYear: 1126,
        deathYear: 1198,
        qid: "Q39837",
        blurb:
          "Born in Cordoba within twelve years of Maimonides, he produced landmark Arabic commentaries on Aristotle studied across Cairo and Paris.",
      },
      {
        name: "Ibn Jubayr",
        role: "Andalusi Traveler & Secretary",
        place: "Granada → Cairo → Mecca",
        region: "west-asia-north-africa",
        birthYear: 1145,
        deathYear: 1217,
        qid: "Q367319",
        blurb:
          "Visited Saladin's Cairo in 1183 CE and praised its free public hospitals, colleges, and Nile customs docks.",
      },
    ],
    entities: [
      {
        slug: "maimonides",
        qid: "Q127398",
        wpTitle: "Maimonides",
        kind: "person",
        facet: "beliefs",
        name: "Maimonides",
        subtitle: "Andalusi-Egyptian philosopher, jurist, and royal physician",
        dateLabel: "1138–1204 CE",
        shortBlurb:
          "Bridged Greek philosophy, Arabic medicine, and Jewish legal codes from Fustat while answering communities from Yemen to Provence.",
        longBlurb:
          "Signed handwritten Judeo-Arabic medical consultations and legal rulings preserved in the Cairo Geniza.",
        coords: [31.23, 30.0],
        facts: [["Birthplace", "Cordoba, Al-Andalus"]],
        relatedSlugs: ["cairo-geniza", "guide-for-the-perplexed"],
      },
      {
        slug: "cairo-geniza",
        qid: "Q742963",
        wpTitle: "Cairo Geniza",
        kind: "artifact",
        facet: "daily-life",
        name: "Cairo Geniza Vault",
        subtitle: "Ben Ezra Synagogue manuscript chamber",
        dateLabel: "9th–19th c. CE",
        shortBlurb:
          "Safeguarded hundreds of thousands of everyday letters, dowry lists, merchant ledgers, and medical recipes written on linen paper.",
        longBlurb:
          "Reveals women's property rights, Red Sea shipwrecks, schoolbook exercises, and multilingual urban life in Egypt.",
        coords: [31.23, 30.0],
        facts: [["Archive", "Fustat Ben Ezra Synagogue"]],
        relatedSlugs: ["maimonides", "guide-for-the-perplexed"],
      },
      {
        slug: "guide-for-the-perplexed",
        qid: "Q1140185",
        wpTitle: "The Guide for the Perplexed",
        kind: "work",
        facet: "voices",
        name: "The Guide for the Perplexed",
        subtitle: "Dalalat al-Ha'irin (Judeo-Arabic treatise)",
        dateLabel: "c. 1190 CE",
        shortBlurb:
          "Reconciled philosophical astronomy and empirical reason with scriptural metaphor in letters addressed to his student Joseph ibn Aknin.",
        longBlurb:
          "Translated rapidly into Hebrew and Latin, shaping scholastic debates across Cairo, Baghdad, Toledo, and Paris.",
        coords: [31.23, 30.0],
        facts: [["Language", "Judeo-Arabic (Dalalat al-Ha'irin)"]],
        relatedSlugs: ["maimonides", "cairo-geniza"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Maimonides — The Guide for the Perplexed, Part I: Letter to Joseph (c. 1190 CE)",
      author: "Moses Maimonides (tr. Michael Friedländer)",
      dateline: "Fustat, Egypt · c. 1190 CE",
      year: 1190,
      origin: ["Fustat (Old Cairo)", [31.23, 30.0]],
      destination: ["Aleppo / Mediterranean Scholars", [37.16, 36.2]],
      wikisourceTitle: "The Guide for the Perplexed (Friedlander)/Part I",
      fallbackExcerpt:
        "My primary object in this work is to explain certain terms occurring in the prophetic books. Of these some are homonyms, and of their several meanings the ignorant choose the wrong ones; other terms are figurative, and are taken literally.",
      editorialContext:
        "Opening philosophical method from Maimonides's c. 1190 CE Judeo-Arabic treatise composed in Fustat.",
    },
  },

  // 4. Europe — 1792 CE (London & Newington Green, Mary Wollstonecraft; IA: vindicationofrig00woll)
  {
    slug: "london-wollstonecraft-rights-1792",
    kind: "place",
    title: "London & Newington Green: Wollstonecraft's Vindication & Radical Print (1792 CE)",
    subtitle:
      "Dissenting academies, abolitionist bookshops in St Paul's Churchyard, and civic rights philosophy",
    eraLabel: "Age of Revolutions · 1784–1797 CE",
    focalYear: 1792,
    yearSpan: [1784, 1797],
    region: "europe",
    coords: [-0.088, 51.551],
    zoom: 4.3,
    primaryQid: "Q101638",
    wpTitle: "Mary Wollstonecraft",
    headline:
      "Writing in six furious weeks above London's dissenting bookshops in 1792, Mary Wollstonecraft challenged republican charters that promised universal liberty while barring women from education, property, and citizenship.",
    paragraphs: [
      "After running a girls' school at Newington Green beside nonconformist philosopher Richard Price and abolitionist circles, Mary Wollstonecraft moved into London's Fleet Street print quarter as a paid reviewer and translator for publisher Joseph Johnson. Around Johnson's St Paul's Churchyard dinner table, she debated Olaudah Equiano's slave narrative, Thomas Paine's pamphlets, William Blake's engravings, and news arriving daily from revolutionary Paris and Saint-Domingue.",
      "When French minister Charles Maurice de Talleyrand proposed restricting public schooling for girls to domestic needlework, Wollstonecraft answered with A Vindication of the Rights of Woman (1792). Grounded in civic education rather than noble privilege, her treatise argued that legal dependence harmed both women and public morality—and sparked immediate reprints across Dublin, Boston, Paris, and Philadelphia.",
    ],
    watchFor: [
      "Connect London's St Paul's Churchyard print circles directly to Olaudah Equiano's 1789 autobiography and the 1791 Haitian uprising.",
      "Notice how Wollstonecraft turned dry parliamentary schooling reports into an international debate on equal legal personhood.",
    ],
    arcs: [
      {
        id: "arc-p7-wollstonecraft-haiti",
        kind: "diplomacy",
        lenses: ["voices", "peoples"],
        from: ["London Print Quarter", [-0.098, 51.514]],
        to: ["Port-au-Prince & Atlantic", [-72.33, 18.54]],
        label: "Abolitionist & Civic-Rights Pamphlet Atlantic",
        summary:
          "Joseph Johnson's London press published anti-slavery reviews alongside Wollstonecraft's Rights of Woman as Caribbean emancipation shook Atlantic empires.",
        dossierSlug: "haiti-atlantic-1791",
      },
      {
        id: "arc-p7-wollstonecraft-boston",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["St Paul's Churchyard, London", [-0.098, 51.514]],
        to: ["Boston & Philadelphia", [-71.06, 42.36]],
        label: "Transatlantic Rights-of-Woman Reprints",
        summary:
          "Within months of its 1792 London printing, Philadelphia and Boston presses issued American editions read by early women's academies.",
      },
    ],
    beacons: [
      {
        id: "b-london-wollstonecraft-rights-1792",
        title: "Wollstonecraft & Radical London Print (1792)",
        placeLabel: "Newington Green & London, UK",
        hook: "Dissenting schoolrooms, St Paul's Churchyard radical presses, and the 1792 manifesto for equal civic education.",
        lenses: ["voices", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "kingdom-of-great-britain",
    rulers: [
      {
        id: "r-london-wollstonecraft",
        name: "Mary Wollstonecraft",
        role: "Philosopher & Essayist",
        reignLabel: "1759–1797 CE",
        startYear: 1759,
        endYear: 1797,
        qid: "Q101638",
        highlight: true,
        blurb:
          "Published A Vindication of the Rights of Men (1790), Rights of Woman (1792), and Scandinavian travel letters (1796).",
      },
      {
        id: "r-london-johnson",
        name: "Joseph Johnson",
        role: "Publisher & Analytical Review Founder",
        reignLabel: "1738–1809 CE",
        startYear: 1738,
        endYear: 1809,
        parentIds: ["r-london-wollstonecraft"],
        edgeKind: "predecessor",
        qid: "Q3047162",
        blurb:
          "Financed Wollstonecraft's career as an independent woman writer and printed dissenting science, medical, and abolitionist books.",
      },
    ],
    contemporaries: [
      {
        name: "Olympe de Gouges",
        role: "Playwright & Abolitionist Pamphleteer",
        place: "Paris, France",
        region: "europe",
        birthYear: 1748,
        deathYear: 1793,
        qid: "Q206972",
        blurb:
          "Issued the Declaration of the Rights of Woman and of the Female Citizen in Paris in 1791, months before Wollstonecraft's London treatise.",
      },
      {
        name: "Olaudah Equiano",
        role: "Writer & Abolitionist Campaigner",
        place: "London",
        region: "africa",
        birthYear: 1745,
        deathYear: 1797,
        qid: "Q379887",
        blurb:
          "Published his 1789 Interesting Narrative in London; Wollstonecraft reviewed it in the Analytical Review.",
      },
    ],
    entities: [
      {
        slug: "mary-wollstonecraft",
        qid: "Q101638",
        wpTitle: "Mary Wollstonecraft",
        kind: "person",
        facet: "voices",
        name: "Mary Wollstonecraft",
        subtitle: "Eighteenth-century British philosopher of education and rights",
        dateLabel: "1759–1797 CE",
        shortBlurb:
          "Broke into professional journalism in London and argued that women possess identical rational capacity and civic rights.",
        longBlurb:
          "Supported herself through translations, schoolteaching, and essays while debating European revolutions firsthand in Paris.",
        coords: [-0.088, 51.551],
        facts: [["School", "Newington Green Academy (1784)"]],
        relatedSlugs: ["vindication-rights-woman", "joseph-johnson-press"],
      },
      {
        slug: "vindication-rights-woman",
        qid: "Q300646",
        wpTitle: "A Vindication of the Rights of Woman",
        kind: "work",
        facet: "voices",
        name: "A Vindication of the Rights of Woman",
        subtitle: "1792 London civic-equality treatise",
        dateLabel: "1792 CE",
        shortBlurb:
          "Argues that national schools co-educating girls and boys would replace cultivated helplessness with independent citizenship.",
        longBlurb:
          "Answered French revolutionary education bills and became a foundational work of modern political philosophy.",
        coords: [-0.098, 51.514],
        facts: [["Publisher", "Joseph Johnson, St Paul's Churchyard"]],
        relatedSlugs: ["mary-wollstonecraft", "joseph-johnson-press"],
      },
      {
        slug: "joseph-johnson-press",
        qid: "Q3047162",
        wpTitle: "Joseph Johnson (publisher)",
        kind: "artifact",
        facet: "exchange",
        name: "St Paul's Churchyard Bookshop",
        subtitle: "Joseph Johnson's radical London print house",
        dateLabel: "1761–1809 CE",
        shortBlurb:
          "Issued works by Mary Wollstonecraft, Joseph Priestley, William Cowper, Maria Edgeworth, and Erasmus Darwin.",
        longBlurb:
          "Hosted weekly Tuesday suppers connecting London chemists, engravers, abolitionists, and foreign correspondents.",
        coords: [-0.098, 51.514],
        facts: [["Journal", "Analytical Review (1788–1798)"]],
        relatedSlugs: ["mary-wollstonecraft", "vindication-rights-woman"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Mary Wollstonecraft — A Vindication of the Rights of Woman, Chapter I (1792)",
      author: "Mary Wollstonecraft",
      dateline: "London · January 1792 CE",
      year: 1792,
      origin: ["St Paul's Churchyard, London", [-0.098, 51.514]],
      destination: ["Paris & Philadelphia", [-75.16, 39.95]],
      wikisourceTitle: "A Vindication of the Rights of Woman/Chapter I",
      fallbackExcerpt:
        "In what does man's pre-eminence over the brute creation consist? The answer is as clear as that a half is less than the whole; in Reason. Consequently, the perfection of our nature and capability of happiness must be estimated by the degree of reason, virtue, and knowledge.",
      editorialContext:
        "Opening argument from Mary Wollstonecraft's 1792 London treatise preserved on Wikisource and Internet Archive.",
    },
  },

  // 5. South Asia — 1823 CE (Calcutta, Rammohun Roy & Mirat-ul-Akhbar; IA: theenglishworks01rammuoft)
  {
    slug: "calcutta-rammohun-press-1823",
    kind: "place",
    title: "Calcutta & Serampore: Rammohun Roy's Multilingual Press & Petitions (1823 CE)",
    subtitle:
      "Persian-language weeklies, Bengali typefounding, and constitutional memorials against East India Company press censorship",
    eraLabel: "Early Bengal Print Sphere · 1815–1833 CE",
    focalYear: 1823,
    yearSpan: [1815, 1833],
    region: "south-asia",
    coords: [88.364, 22.573],
    zoom: 4.3,
    primaryQid: "Q335269",
    wpTitle: "Raja Ram Mohan Roy",
    headline:
      "When East India Company officials imposed licensing censorship in 1823, Calcutta scholar Rammohun Roy suspended his Persian weekly Mirat-ul-Akhbar in protest and filed a landmark constitutional defense of a free multilingual press.",
    paragraphs: [
      "Fluent across Sanskrit, Persian, Arabic, Bengali, and English, Rammohun Roy treated Calcutta's new printing presses as civic classrooms. Alongside co-founding Hindu College in 1817 and debating Serampore Baptist missionaries over translation and theology, he edited Sambad Kaumudi in Bengali and launched Mirat-ul-Akhbar ('Mirror of News') in Persian in 1822—carrying local municipal notices beside news of Greek, Irish, and Latin American constitutional movements.",
      "After Acting Governor-General John Adam issued the 1823 Press Ordinance requiring prior government licenses for newspapers, Rammohun Roy and five Calcutta citizens petitioned the Supreme Court and the King-in-Council. Rather than accept censorship, Rammohun shut down Mirat-ul-Akhbar with a biting editorial citing Persian verse and classical precedent—leaving behind printed legal memorials that later generations of Indian journalists invoked for a century.",
    ],
    watchFor: [
      "Read Rammohun Roy's 1823 Supreme Court memorial alongside his Persian-and-Bengali journalism to see early South Asian constitutional argument.",
      "Trace the century-long arc from 1823 Calcutta print debates to Rabindranath Tagore's 1913 cosmopolitan circle.",
    ],
    arcs: [
      {
        id: "arc-p7-calcutta-tagore",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Calcutta & Serampore", [88.364, 22.573]],
        to: ["Santiniketan, Bengal", [87.685, 23.677]],
        label: "A Century of Bengali-Cosmopolitan Print",
        summary:
          "Rammohun Roy's 1820s Bengali prose and reform circles laid the civic foundations for Debendranath and Rabindranath Tagore.",
        dossierSlug: "bengal-cosmopolis-1913",
      },
      {
        id: "arc-p7-calcutta-london",
        kind: "diplomacy",
        lenses: ["voices", "routes"],
        from: ["Calcutta Supreme Court", [88.343, 22.567]],
        to: ["London Privy Council", [-0.128, 51.507]],
        label: "1823 Free-Press Appeal to London",
        summary:
          "Printed English and Persian memorials carried Calcutta civic petitions directly across the ocean to British courts and Parliament.",
        dossierSlug: "london-wollstonecraft-rights-1792",
      },
    ],
    beacons: [
      {
        id: "b-calcutta-rammohun-press-1823",
        title: "Rammohun Roy & 1823 Calcutta Press (1823)",
        placeLabel: "Kolkata & Serampore, India",
        hook: "Persian and Bengali weeklies, Hindu College debates, and South Asia's earliest constitutional petition for press freedom.",
        lenses: ["voices", "peoples", "beliefs"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "r-calcutta-rammohun",
        name: "Raja Rammohun Roy",
        role: "Journalist, Jurist & Reformer",
        reignLabel: "1772–1833 CE",
        startYear: 1772,
        endYear: 1833,
        qid: "Q335269",
        highlight: true,
        blurb:
          "Published Upanishadic translations, founded Sambad Kaumudi and Mirat-ul-Akhbar, and campaigned against sati and press licensing.",
      },
      {
        id: "r-calcutta-hare",
        name: "David Hare",
        role: "Watchmaker & Educator",
        reignLabel: "1775–1842 CE",
        startYear: 1775,
        endYear: 1842,
        parentIds: ["r-calcutta-rammohun"],
        edgeKind: "predecessor",
        qid: "Q5234723",
        blurb:
          "Co-founded Hindu College and the Calcutta School-Book Society alongside Rammohun Roy and Radhakanta Deb.",
      },
    ],
    contemporaries: [
      {
        name: "Sequoyah",
        role: "Cherokee Syllabary Inventor",
        place: "Cherokee Nation",
        region: "americas",
        birthYear: 1770,
        deathYear: 1843,
        qid: "Q313595",
        blurb:
          "Completed the Cherokee syllabary in 1821—powering the Cherokee Phoenix newspaper during the same decade Rammohun launched Bengali and Persian journals.",
      },
      {
        name: "Akbar Shah II",
        role: "Mughal Emperor",
        place: "Delhi",
        region: "south-asia",
        birthYear: 1760,
        deathYear: 1837,
        qid: "Q2091579",
        blurb:
          "Conferred the title 'Raja' on Rammohun Roy and dispatched him to London in 1830 as Mughal imperial envoy.",
      },
    ],
    entities: [
      {
        slug: "rammohun-roy",
        qid: "Q335269",
        wpTitle: "Raja Ram Mohan Roy",
        kind: "person",
        facet: "voices",
        name: "Raja Rammohun Roy",
        subtitle: "Multilingual journalist, Vedanta translator, and legal petitioner",
        dateLabel: "1772–1833 CE",
        shortBlurb:
          "Pioneered Bengali prose journalism, Persian civic commentary, and Supreme Court memorials defending public inquiry.",
        longBlurb:
          "Traveled to Britain in 1830 as Mughal envoy and testified before parliamentary committees on Indian revenue and law.",
        coords: [88.364, 22.573],
        facts: [["Languages", "Sanskrit, Persian, Arabic, Bengali, English"]],
        relatedSlugs: ["mirat-ul-akhbar", "hindu-college-calcutta"],
      },
      {
        slug: "mirat-ul-akhbar",
        qid: "Q6872915",
        wpTitle: "Mirat-ul-Akhbar",
        kind: "work",
        facet: "voices",
        name: "Mirat-ul-Akhbar (Mirror of News)",
        subtitle: "First Persian weekly newspaper of Calcutta (1822–1823)",
        dateLabel: "1822–1823 CE",
        shortBlurb:
          "Covered Calcutta courts, revenue policy, and European constitutional news in Persian until shut down in protest at 1823 licensing.",
        longBlurb:
          "Demonstrated that Persian functioned as a vigorous public political medium across northern and eastern India.",
        coords: [88.364, 22.573],
        facts: [["Language", "Persian weekly"]],
        relatedSlugs: ["rammohun-roy", "hindu-college-calcutta"],
      },
      {
        slug: "hindu-college-calcutta",
        qid: "Q2749583",
        wpTitle: "Presidency University, Kolkata",
        kind: "artifact",
        facet: "beliefs",
        name: "Hindu College of Calcutta",
        subtitle: "Civic secular academy founded 1817",
        dateLabel: "Est. 1817 CE",
        shortBlurb:
          "Trained Bengal's earliest generation of astronomers, poets, and reformers in mathematics, natural philosophy, and multilingual prose.",
        longBlurb:
          "Later reorganized as Presidency College, anchoring Calcutta's nineteenth-century scientific and literary debates.",
        coords: [88.363, 22.576],
        facts: [["Founded", "20 January 1817, Calcutta"]],
        relatedSlugs: ["rammohun-roy", "mirat-ul-akhbar"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Rammohun Roy — Memorial to the Supreme Court on Freedom of the Press (1823)",
      author: "Raja Rammohun Roy",
      dateline: "Calcutta · 31 March 1823 CE",
      year: 1823,
      origin: ["Calcutta", [88.364, 22.573]],
      destination: ["London Privy Council", [-0.128, 51.507]],
      fallbackExcerpt:
        "Every good ruler, who is convinced of the imperfection of human nature, and reverences the Eternal Governor of the world, must be conscious of the great liability to error in managing the affairs of a vast empire; and therefore he will be anxious to afford every individual the readiest means of bringing to his notice whatever may require his interference.",
      editorialContext:
        "Excerpt from the 1823 Supreme Court petition collected in The English Works of Raja Rammohun Roy.",
    },
  },

  // 6. Americas — 1845 CE (New Bedford & Rochester, Frederick Douglass; IA: douglasfred00dougrich)
  {
    slug: "rochester-frederick-douglass-1845",
    kind: "place",
    title: "New Bedford & Rochester: Frederick Douglass's Narrative & Abolitionist Press (1845 CE)",
    subtitle:
      "First-person witness from Maryland shipyards to the North Star printing office and the Underground Railroad on Lake Ontario",
    eraLabel: "Atlantic Abolitionism · 1838–1865 CE",
    focalYear: 1845,
    yearSpan: [1838, 1865],
    region: "americas",
    coords: [-77.61, 43.16],
    zoom: 4.3,
    primaryQid: "Q215562",
    wpTitle: "Frederick Douglass",
    headline:
      "Naming his enslavers in print at twenty-seven so skeptics could no longer call his speeches fiction, Frederick Douglass turned his 1845 Narrative and Rochester's North Star press into an engine of abolition.",
    paragraphs: [
      "Born enslaved on Maryland's Eastern Shore and taught to read against state law in Baltimore, Frederick Douglass escaped north in 1838 disguised as a sailor and settled first among New Bedford dockworkers before becoming an electrifying antislavery lecturer. Because pro-slavery critics claimed no formerly enslaved laborer could speak with such analytical power, he published his 1845 Narrative naming specific plantations, ships, and overseers—forcing him to sail to Britain and Ireland while supporters raised funds to purchase his legal freedom.",
      "Returning to Rochester, New York in 1847, Douglass launched The North Star newspaper in a basement print shop along the Erie Canal, backed Seneca Falls women's suffrage in 1848, and sheltered freedom seekers boarding Lake Ontario steamers for Canada. His print work united African American self-determination, women's civic equality, and transatlantic anti-slavery organizing.",
    ],
    watchFor: [
      "Read Douglass's 1845 Narrative alongside his 1848 support for Seneca Falls women's rights and Haiti's abolitionist precedent.",
      "Follow how Rochester's Erie Canal printers connected Midwestern freedom seekers directly to Lake Ontario ferries.",
    ],
    arcs: [
      {
        id: "arc-p7-douglass-haiti",
        kind: "diplomacy",
        lenses: ["voices", "peoples"],
        from: ["Rochester, New York", [-77.61, 43.16]],
        to: ["Port-au-Prince, Haiti", [-72.33, 18.54]],
        label: "Hemispheric Emancipation & Black Republic Solidarity",
        summary:
          "Douglass championed Haitian sovereignty throughout his career and later served as United States Minister Resident to Haiti.",
        dossierSlug: "haiti-atlantic-1791",
      },
      {
        id: "arc-p7-douglass-london",
        kind: "migration",
        lenses: ["voices", "routes"],
        from: ["New Bedford & Boston", [-70.93, 41.63]],
        to: ["Dublin & London", [-0.128, 51.507]],
        label: "1845–1847 Transatlantic Abolition Lecture Tour",
        summary:
          "Reprints of his 1845 Narrative funded Douglass's lectures across Ireland and Britain while abolitionists purchased his legal manumission.",
        dossierSlug: "london-wollstonecraft-rights-1792",
      },
    ],
    beacons: [
      {
        id: "b-rochester-frederick-douglass-1845",
        title: "Frederick Douglass & The North Star (1845)",
        placeLabel: "Rochester & New Bedford, USA",
        hook: "A 1845 eyewitness Narrative naming plantation realities and a Rochester basement press wiring the Underground Railroad.",
        lenses: ["voices", "peoples", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-douglass-frederick",
        name: "Frederick Douglass",
        role: "Orator, Editor & Abolitionist",
        reignLabel: "1818–1895 CE",
        startYear: 1818,
        endYear: 1895,
        qid: "Q215562",
        highlight: true,
        blurb:
          "Published three autobiographies, edited The North Star in Rochester, and championed universal suffrage and emancipation.",
      },
      {
        id: "r-douglass-delany",
        name: "Martin Delany",
        role: "Physician, Co-Editor & Explorer",
        reignLabel: "1812–1885 CE",
        startYear: 1812,
        endYear: 1885,
        parentIds: ["r-douglass-frederick"],
        edgeKind: "predecessor",
        qid: "Q1046980",
        blurb:
          "Co-edited The North Star with Douglass in Rochester while reporting on Black civic conventions across Ohio and Pennsylvania.",
      },
    ],
    contemporaries: [
      {
        name: "Harriet Tubman",
        role: "Abolitionist Conductor & Scout",
        place: "Auburn, New York",
        region: "americas",
        birthYear: 1822,
        deathYear: 1913,
        qid: "Q102870",
        blurb:
          "Guided dozens of enslaved families along the nearby Finger Lakes corridor toward Rochester and St. Catharines, Canada.",
      },
      {
        name: "Sojourner Truth",
        role: "Abolitionist & Suffrage Speaker",
        place: "Northampton & Battle Creek",
        region: "americas",
        birthYear: 1797,
        deathYear: 1883,
        qid: "Q105180",
        blurb:
          "Spoke alongside Douglass on New York and Midwest antislavery platforms demanding both emancipation and women's suffrage.",
      },
    ],
    entities: [
      {
        slug: "frederick-douglass",
        qid: "Q215562",
        wpTitle: "Frederick Douglass",
        kind: "person",
        facet: "voices",
        name: "Frederick Douglass",
        subtitle: "Self-emancipated abolitionist author, printer, and statesman",
        dateLabel: "1818–1895 CE",
        shortBlurb:
          "Turned illicit childhood literacy in Baltimore shipyards into an international campaign against chattel slavery.",
        longBlurb:
          "Advised Abraham Lincoln during the Civil War, advocated for Black regiments, and served as Marshal of D.C. and Minister to Haiti.",
        coords: [-77.61, 43.16],
        facts: [["Born", "Talbot County, Maryland"]],
        relatedSlugs: ["narrative-frederick-douglass", "north-star-rochester"],
      },
      {
        slug: "narrative-frederick-douglass",
        qid: "Q2904743",
        wpTitle: "Narrative of the Life of Frederick Douglass",
        kind: "work",
        facet: "voices",
        name: "Narrative of the Life of Frederick Douglass",
        subtitle: "1845 Boston autobiography",
        dateLabel: "1845 CE",
        shortBlurb:
          "Sold 30,000 copies in five years across North America and Europe with verifiable names, dates, and Maryland plantation testimonies.",
        longBlurb:
          "Demonstrated how literacy functioned simultaneously as survival tool and political indictment inside plantation society.",
        coords: [-71.06, 42.36],
        facts: [["First edition", "Boston Anti-Slavery Office, 1845"]],
        relatedSlugs: ["frederick-douglass", "north-star-rochester"],
      },
      {
        slug: "north-star-rochester",
        qid: "Q7056833",
        wpTitle: "The North Star (anti-slavery newspaper)",
        kind: "artifact",
        facet: "exchange",
        name: "The North Star Press",
        subtitle: "Rochester weekly antislavery newspaper (1847–1851)",
        dateLabel: "1847–1851 CE",
        shortBlurb:
          "Printed in the Talman Building in Rochester under the motto 'Right is of no Sex — Truth is of no Color'.",
        longBlurb:
          "Merged in 1851 into Frederick Douglass' Paper, circulating across northern states, Canada, and Britain.",
        coords: [-77.61, 43.16],
        facts: [["City", "Rochester, New York"]],
        relatedSlugs: ["frederick-douglass", "narrative-frederick-douglass"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Frederick Douglass — Narrative of the Life of Frederick Douglass, Chapter VI (1845)",
      author: "Frederick Douglass",
      dateline: "Baltimore / Boston · 1845 CE",
      year: 1845,
      origin: ["Baltimore, Maryland", [-76.61, 39.29]],
      destination: ["Rochester, New York", [-77.61, 43.16]],
      fallbackExcerpt:
        "From that moment, I understood the pathway from slavery to freedom. It was just what I wanted, and I got it at a time when I the least expected it. Whilst I was saddened by the thought of losing the aid of my kind mistress, I was gladdened by the invaluable instruction which, by the merest accident, I had gained from my master.",
      editorialContext:
        "Pivot passage from Douglass's 1845 autobiography describing how learning the alphabet in Baltimore revealed the link between literacy and emancipation.",
    },
  },

  // 7. Africa — 1897 CE (Cape Coast, John Mensah Sarbah & Fanti Customary Law; IA: fanticustomaryla00sarbuoft)
  {
    slug: "cape-coast-fanti-law-1897",
    kind: "place",
    title: "Cape Coast & Elmina: John Mensah Sarbah & Fanti Customary Law (1897 CE)",
    subtitle:
      "Gold Coast barristers, Fanti Asafo civic companies, and indigenous land-tenure codes defending communal forests against Crown seizure",
    eraLabel: "Gold Coast Civic Resistance · 1868–1910 CE",
    focalYear: 1897,
    yearSpan: [1868, 1910],
    region: "africa",
    coords: [-1.246, 5.105],
    zoom: 4.3,
    primaryQid: "Q6248485",
    wpTitle: "John Mensah Sarbah",
    headline:
      "Called to the London bar in 1887, Cape Coast jurist John Mensah Sarbah codified centuries of Akan and Fanti land tenure in 1897—proving in court that Gold Coast forests already belonged to lineages and stools, not vacant Crown land.",
    paragraphs: [
      "Along the Gold Coast in 1868, coastal Fanti rulers, merchants, and mission-educated clerks drafted the Mankessim Constitution to unite self-governing states with shared roads, courts, and schools. Although British officials suppressed that Fante Confederacy, its civic tradition returned in 1897 when the colonial administration proposed the Crown Lands Bill to declare all 'unoccupied' Akan forestland British state property.",
      "Barrister John Mensah Sarbah—joined by chiefs, Asafo companies, and the Cape Coast Aborigines' Rights coalition—compiled Fanti Customary Laws (1897 / 1904) directly from Cape Coast elders' judgments and family-stool inheritance records. Refusing his legal fee so the movement could buy its own printing press, Sarbah helped force London to withdraw the land-seizure bill and created a lasting benchmark of African constitutional jurisprudence.",
    ],
    watchFor: [
      "Compare Fanti communal stool-land jurisprudence with Asante gold-weight governance just inland at Kumasi.",
      "Notice how Cape Coast intellectuals founded their own newspaper and press from legal fees saved in 1897.",
    ],
    arcs: [
      {
        id: "arc-p7-capecoast-kumasi",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Cape Coast & Mankessim", [-1.246, 5.105]],
        to: ["Kumasi, Asante", [-1.624, 6.688]],
        label: "Akan Stool Law & Gold Coast Print Corridor",
        summary:
          "Shared Akan lineage and stool-land principles bound coastal Fanti courts with inland Kumasi constitutional traditions.",
        dossierSlug: "kumasi-asante-gold-1815",
      },
      {
        id: "arc-p7-capecoast-london",
        kind: "diplomacy",
        lenses: ["voices", "routes"],
        from: ["Cape Coast", [-1.246, 5.105]],
        to: ["Colonial Office, London", [-0.128, 51.507]],
        label: "1898 Aborigines' Rights Deputation to London",
        summary:
          "Gold Coast delegates sailed to London armed with Sarbah's printed customary-law volume and defeated the 1897 Crown Lands Bill.",
      },
    ],
    beacons: [
      {
        id: "b-cape-coast-fanti-law-1897",
        title: "Cape Coast & Fanti Customary Law (1897)",
        placeLabel: "Cape Coast & Mankessim, Ghana",
        hook: "Gold Coast barristers codifying Akan land tenure and refusing legal fees to defeat British Crown land seizure.",
        lenses: ["voices", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-capecoast-sarbah",
        name: "John Mensah Sarbah",
        role: "Jurist, Author & Legislator",
        reignLabel: "1864–1910 CE",
        startYear: 1864,
        endYear: 1910,
        qid: "Q6248485",
        highlight: true,
        blurb:
          "First Gold Coast barrister called at Lincoln's Inn; authored Fanti Customary Laws (1897) and Fanti National Constitution (1906).",
      },
      {
        id: "r-capecoast-casely-hayford",
        name: "J. E. Casely Hayford",
        role: "Barrister, Journalist & Pan-Africanist",
        reignLabel: "1866–1930 CE",
        startYear: 1866,
        endYear: 1930,
        parentIds: ["r-capecoast-sarbah"],
        edgeKind: "predecessor",
        qid: "Q327522",
        blurb:
          "Collaborated with Sarbah in Cape Coast legal and newspaper circles and co-founded the National Congress of British West Africa.",
      },
    ],
    contemporaries: [
      {
        name: "Yaa Asantewaa",
        role: "Queen Mother of Ejisu",
        place: "Ejisu & Kumasi, Asante",
        region: "africa",
        birthYear: 1840,
        deathYear: 1921,
        qid: "Q467803",
        blurb:
          "Led the 1900 Asante resistance defending the Golden Stool three years after Cape Coast's legal victory against land seizure.",
      },
      {
        name: "W. E. B. Du Bois",
        role: "Sociologist & Pan-African Organizer",
        place: "Atlanta & Accra",
        region: "americas",
        birthYear: 1868,
        deathYear: 1963,
        qid: "Q158060",
        blurb:
          "Published The Philadelphia Negro in 1899 and helped organize the 1900 Pan-African Conference alongside West African jurists.",
      },
    ],
    entities: [
      {
        slug: "john-mensah-sarbah",
        qid: "Q6248485",
        wpTitle: "John Mensah Sarbah",
        kind: "person",
        facet: "voices",
        name: "John Mensah Sarbah",
        subtitle: "Gold Coast constitutional jurist and historian",
        dateLabel: "1864–1910 CE",
        shortBlurb:
          "Refused his 400-guinea legal fee in 1897 so Cape Coast citizens could establish an independent civic printing press.",
        longBlurb:
          "Co-founded Mfantsipim School in Cape Coast in 1905 and served on the Gold Coast Legislative Council.",
        coords: [-1.246, 5.105],
        facts: [["Works", "Fanti Customary Laws (1897)"]],
        relatedSlugs: ["fanti-confederacy", "cape-coast-arps"],
      },
      {
        slug: "fanti-confederacy",
        qid: "Q1395929",
        wpTitle: "Fante Confederacy",
        kind: "event",
        facet: "rulers",
        name: "Fante Confederacy (1868–1873)",
        subtitle: "Mankessim constitutional union of coastal states",
        dateLabel: "1868–1873 CE",
        shortBlurb:
          "Drafted a written constitution at Mankessim establishing shared tax revenues, courts, roadbuilding, and primary schools.",
        longBlurb:
          "Served as the institutional blueprint for West African self-governance movements into the twentieth century.",
        coords: [-1.02, 5.27],
        facts: [["Seat", "Mankessim, Ghana"]],
        relatedSlugs: ["john-mensah-sarbah", "cape-coast-arps"],
      },
      {
        slug: "cape-coast-arps",
        qid: "Q4668404",
        wpTitle: "Gold Coast Aborigines' Rights Protection Society",
        kind: "artifact",
        facet: "exchange",
        name: "Aborigines' Rights Protection Society",
        subtitle: "1897 Cape Coast civic coalition & press",
        dateLabel: "Est. 1897 CE",
        shortBlurb:
          "United Fanti paramount chiefs, Asafo elders, and barristers in defending communal forest and farm rights through court briefs.",
        longBlurb:
          "Published The Gold Coast Aborigines newspaper in Cape Coast to coordinate petitions across coastal and inland provinces.",
        coords: [-1.246, 5.105],
        facts: [["Newspaper", "The Gold Coast Aborigines (1898)"]],
        relatedSlugs: ["john-mensah-sarbah", "fanti-confederacy"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "John Mensah Sarbah — Fanti Customary Laws: On Communal Land & Stool Tenure (1904)",
      author: "John Mensah Sarbah",
      dateline: "Cape Coast, Gold Coast · 1897 / 1904 CE",
      year: 1897,
      origin: ["Cape Coast, Ghana", [-1.246, 5.105]],
      destination: ["London", [-0.128, 51.507]],
      fallbackExcerpt:
        "According to native ideas there is no land without an owner. What is now a forest or unused land will, as years go on, be required by the village and cultivated by its members under the headman and elders.",
      editorialContext:
        "Legal principle articulated in Sarbah's Fanti Customary Laws demonstrating why Gold Coast forests could not be declared ownerless Crown property.",
    },
  },

  // 8. Southeast Asia & Oceania — 1900 CE (Jepara & Rembang, Kartini's Batik & Education Letters; IA: lettersofjavanes00kart)
  {
    slug: "jepara-kartini-java-1900",
    kind: "place",
    title: "Jepara & Rembang: Kartini's Letters, Girls' Schools & Woodcarvers (1900 CE)",
    subtitle:
      "Javanese batik artisans, multilingual correspondence from seclusion, and Southeast Asia's earliest modern women's school",
    eraLabel: "Late Colonial Java · 1899–1904 CE",
    focalYear: 1900,
    yearSpan: [1898, 1905],
    region: "southeast-asia-oceania",
    coords: [110.67, -6.58],
    zoom: 4.3,
    primaryQid: "Q1373764",
    wpTitle: "Kartini",
    headline:
      "Confined inside her regent father's Javanese courtyard from age twelve, Raden Adjeng Kartini wrote letters across Java and Europe organizing Jepara woodcarving cooperatives and opening schools for girls.",
    paragraphs: [
      "Along Java's north coast in Jepara, aristocratic etiquette forced daughters out of Dutch primary school into strict household seclusion (pingitan) at twelve years old. Refusing intellectual isolation, Raden Adjeng Kartini mastered Dutch alongside Javanese and Malay, corresponded with Dutch reformers, Javanese editors, and feminist writers, and studied how batik dyers and teak woodcarvers in Jepara lost income to middlemen.",
      "Together with her sisters Roekmini and Kardinah, Kartini promoted Javanese woodcarvers' guild work at Batavia exhibitions, advocated multilingual vernacular education over aristocratic privilege, and opened a girls' school in Jepara in 1903 before founding another in Rembang. Collected in 1911 as Habis Gelap Terbitlah Terang ('Out of Darkness Comes Light'), her letters inspired Kartini Schools across the Indonesian archipelago.",
    ],
    watchFor: [
      "Read Kartini's 1900 letters alongside Rokeya Sakhawat Hossain's 1905 Calcutta dream-utopia and José Rizal's Manila essays.",
      "Notice how Kartini linked girls' literacy directly to artisan cooperatives for Jepara's woodcarvers and batik makers.",
    ],
    arcs: [
      {
        id: "arc-p7-kartini-manila",
        kind: "script",
        lenses: ["voices", "peoples"],
        from: ["Jepara, Java", [110.67, -6.58]],
        to: ["Manila, Philippines", [120.98, 14.6]],
        label: "Archipelagic Reform Letters & Print Horizon",
        summary:
          "Across Java and Luzon, turn-of-the-century writers turned colonial-language print into tools for indigenous schooling and dignity.",
      },
      {
        id: "arc-p7-kartini-bali",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: ["Jepara Workshops", [110.67, -6.58]],
        to: ["Batavia & Bali", [115.18, -8.4]],
        label: "North-Coast Javanese Batik & Teak Craft",
        summary:
          "Jepara artisans exported hand-carved teak furniture and wax-resist batik textiles along the Java Sea.",
        dossierSlug: "bali-subak-temples-1071",
      },
    ],
    beacons: [
      {
        id: "b-jepara-kartini-java-1900",
        title: "Kartini's Letters & Jepara Schools (1900)",
        placeLabel: "Jepara & Rembang, Indonesia",
        hook: "Javanese letters from household seclusion sparking girls' schools, woodcarver cooperatives, and Indonesian civic reform.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "r-jepara-kartini",
        name: "Raden Adjeng Kartini",
        role: "Writer, Educator & Artisan Advocate",
        reignLabel: "1879–1904 CE",
        startYear: 1879,
        endYear: 1904,
        qid: "Q1373764",
        highlight: true,
        blurb:
          "Opened schools for Javanese girls in Jepara and Rembang and promoted local teak carving and batik livelihoods.",
      },
      {
        id: "r-jepara-sosroningrat",
        name: "Raden Mas Adipati Ario Sosroningrat",
        role: "Regent of Jepara",
        reignLabel: "r. 1881–1905 CE",
        startYear: 1881,
        endYear: 1905,
        parentIds: ["r-jepara-kartini"],
        edgeKind: "parent",
        blurb:
          "One of the earliest Javanese regents fluent in Dutch who quietly backed his daughters' library and schoolroom inside the kabupaten.",
      },
    ],
    contemporaries: [
      {
        name: "Rokeya Sakhawat Hossain",
        role: "Educator & Writer",
        place: "Calcutta & Bhagalpur",
        region: "south-asia",
        birthYear: 1880,
        deathYear: 1932,
        qid: "Q467083",
        blurb:
          "Published Sultana's Dream in 1905 and founded Sakhawat Memorial Girls' School in Bengal during the same decade.",
      },
      {
        name: "Dewi Sartika",
        role: "Sundanese Educator",
        place: "Bandung, West Java",
        region: "southeast-asia-oceania",
        birthYear: 1884,
        deathYear: 1947,
        qid: "Q3140305",
        blurb:
          "Opened Sakola Istri for Sundanese girls in Bandung in 1904, parallel to Kartini's Jepara and Rembang classrooms.",
      },
    ],
    entities: [
      {
        slug: "raden-adjeng-kartini",
        qid: "Q1373764",
        wpTitle: "Kartini",
        kind: "person",
        facet: "voices",
        name: "Raden Adjeng Kartini",
        subtitle: "Javanese letter writer and pioneer of women's education",
        dateLabel: "1879–1904 CE",
        shortBlurb:
          "Turned years of secluded correspondence in Jepara into Indonesia's earliest blueprint for girls' education and artisan dignity.",
        longBlurb:
          "Died at twenty-five days after childbirth in Rembang; her posthumous letters fueled the national Kartini Schools network.",
        coords: [110.67, -6.58],
        facts: [["Birthplace", "Mayong, Jepara, Central Java"]],
        relatedSlugs: ["letters-javanese-princess", "jepara-craft-guild"],
      },
      {
        slug: "letters-javanese-princess",
        qid: "Q13093360",
        wpTitle: "Letters of a Javanese Princess",
        kind: "work",
        facet: "voices",
        name: "Letters of a Javanese Princess",
        subtitle: "Habis Gelap Terbitlah Terang (1911)",
        dateLabel: "Written 1899–1904 CE",
        shortBlurb:
          "Chronicles Javanese wedding customs, woodcarvers' struggles, multilingual reading, and Kartini's struggle to open classrooms.",
        longBlurb:
          "Translated from Dutch into English (1920), Malay/Indonesian, Sundanese, and Javanese across Southeast Asia.",
        coords: [110.67, -6.58],
        facts: [["Indonesian title", "Habis Gelap Terbitlah Terang"]],
        relatedSlugs: ["raden-adjeng-kartini", "jepara-craft-guild"],
      },
      {
        slug: "jepara-craft-guild",
        qid: "Q635427",
        wpTitle: "Batik",
        kind: "artifact",
        facet: "craft",
        name: "Jepara Batik & Carving Guilds",
        subtitle: "North-Java textile & teak workshops",
        dateLabel: "19th–20th c. CE",
        shortBlurb:
          "Sustained Javanese coastal households through beeswax-resist canting batik dyeing and intricate floral teak relief carving.",
        longBlurb:
          "Kartini documented and championed Jepara artisans' designs in exhibitions and essays to protect fair craft wages.",
        coords: [110.67, -6.58],
        facts: [["Town", "Jepara, Central Java"]],
        relatedSlugs: ["raden-adjeng-kartini", "letters-javanese-princess"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Raden Adjeng Kartini — Letters of a Javanese Princess, Letter I (1899)",
      author: "Raden Adjeng Kartini (tr. Agnes Louise Symmers)",
      dateline: "Jepara, Java · 25 May 1899 CE",
      year: 1899,
      origin: ["Jepara, Java", [110.67, -6.58]],
      destination: ["Amsterdam & Batavia", [106.82, -6.17]],
      wikisourceTitle: "Letters of a Javanese princess/Chapter 1",
      fallbackExcerpt:
        "I have longed to make the acquaintance of a 'modern girl,' that proud, independent girl who has all my sympathy! She who, happy and self-reliant, lightly and alertly steps on her way through life, full of enthusiasm and warm feeling.",
      editorialContext:
        "Opening 1899 letter from Kartini in Jepara preserved on Wikisource and Internet Archive.",
    },
  },
];

export const P7_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "niya-loulan-kharoshthi-280": {
    "taxila-gandhara-300bce":
      "Trace the Gandhari language and Kharosthi script back to their urban homeland in Gandhara.",
    "khotan-turfan-oasis-400":
      "Follow the southern Tarim silk road westward from Niya into Khotan's jade oases and Dunhuang.",
  },
  "changan-xuanzang-pilgrimage-645": {
    "nalanda-gupta-420":
      "Visit the Bihar monastery university where Xuanzang studied Sanskrit logic and gathered 657 manuscripts.",
    "changan-sogdiana-750":
      "Stay in Tang Chang'an a century later as Sogdian merchants and poets filled its western wards.",
  },
  "fustat-maimonides-geniza-1190": {
    "cordoba-al-andalus-965":
      "Return to Maimonides's native Cordoba two centuries earlier during the height of Andalusi scholarship.",
    "muziris-red-sea-60":
      "Follow Cairo Geniza merchants down the Red Sea toward Kerala's pepper ports.",
  },
  "london-wollstonecraft-rights-1792": {
    "haiti-atlantic-1791":
      "See how Caribbean abolitionism and London's dissenting bookshops converged in 1791–1792.",
    "calcutta-rammohun-press-1823":
      "Compare Wollstonecraft's London pamphlet debates with Rammohun Roy's 1823 Calcutta press memorials.",
  },
  "calcutta-rammohun-press-1823": {
    "bengal-cosmopolis-1913":
      "Jump ninety years forward from Rammohun Roy's press petitions to Rabindranath Tagore's Bengal.",
    "tahlequah-cherokee-press-1828":
      "Compare Rammohun Roy's Bengali-Persian print sphere with the 1828 Cherokee Phoenix newspaper.",
  },
  "rochester-frederick-douglass-1845": {
    "haiti-atlantic-1791":
      "Connect Frederick Douglass's abolitionist press to Haiti's emancipation republic.",
    "london-wollstonecraft-rights-1792":
      "Follow Douglass's transatlantic speaking tour through Britain's abolitionist and civic-rights circles.",
  },
  "cape-coast-fanti-law-1897": {
    "kumasi-asante-gold-1815":
      "Compare Cape Coast's Fanti customary-law codification with inland Asante stool governance.",
  },
  "jepara-kartini-java-1900": {
    "bali-subak-temples-1071":
      "Cross eastward from Jepara's batik workshops to Bali's ancient temple-timed irrigation commons.",
    "bengal-cosmopolis-1913":
      "Compare Kartini's Javanese girls' school letters with Rokeya Sakhawat Hossain's contemporary Bengal reform.",
  },
};

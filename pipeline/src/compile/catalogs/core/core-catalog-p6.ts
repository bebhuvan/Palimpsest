import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const P6_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "makuria-dongola-baqt-750",
    kind: "place",
    title: "Makuria & Old Dongola: Nubian Cathedrals & the Baqt Treaty (750 CE)",
    subtitle:
      "Seven-century parity diplomacy with Islamic Egypt, arched cathedral murals at Faras, and Old Nubian monastery letters",
    eraLabel: "Christian Nubia · 652–1365 CE",
    focalYear: 750,
    yearSpan: [652, 850],
    region: "africa",
    coords: [30.7425, 18.2244],
    zoom: 4.3,
    primaryQid: "Q829356",
    wpTitle: "Makuria",
    headline:
      "After Nubian bowmen repelled Arab cavalry twice at Dongola, Makuria held Egypt to the written 652 CE Baqt pact for seven centuries.",
    paragraphs: [
      "Occupying the Middle Nile between the First and Fifth Cataracts, the Christian kingdom of Makuria turned Old Dongola into a riverside capital of mudbrick palaces, vaulted churches, and granite colonnades. When Umayyad and later Abbasid commanders pushed south from Aswan, Nubian archers struck enemy eyes with such precision that medieval Arabic chroniclers remembered them as the pupil-smiters; both states settled instead on the 652 CE Baqt treaty swapping Nubian captives and livestock for Egyptian grain, cloth, and safe travel.",
      "Excavations at Faras Cathedral and Qasr Ibrim uncovered painted bishop portraits, liturgical manuals, and hundreds of personal Old Nubian documents penned by women landowners, mothers writing to monastics, and regional officials. Rather than an isolated frontier, medieval Nubia read Greek, Coptic, Arabic, and Old Nubian side by side along the Cataracts.",
    ],
    watchFor: [
      "Read Al-Maqrizi's Cairo account alongside Old Nubian legal charters from Qasr Ibrim to see how long-term diplomacy operated without imperial conquest.",
      "Compare Faras wall murals preserved before the Aswan flooding with contemporaneous Deccan rock temples at Ellora.",
    ],
    arcs: [
      {
        id: "arc-p6-makuria-ellora",
        kind: "pilgrimage",
        lenses: ["beliefs", "craft"],
        from: ["Old Dongola & Faras", [30.7425, 18.2244]],
        to: ["Ellora & Deccan", [75.179, 20.026]],
        label: "Sacred Fresco & Rock-Cut Shrine Horizon",
        summary:
          "During the mid-eighth century, workshops at Faras painted saints in bright lime-plaster pigments while Rashtrakuta sculptors carved Kailasa Temple out of Deccan basalt.",
        dossierSlug: "ellora-rashtrakuta-deccan-780",
      },
      {
        id: "arc-p6-makuria-cairo",
        kind: "diplomacy",
        lenses: ["routes", "voices"],
        from: ["Old Dongola", [30.7425, 18.2244]],
        to: ["Fustat / Cairo", [31.25, 30.03]],
        label: "Baqt Nile Embassies & Passport Corridors",
        summary:
          "Structured diplomatic missions moved grain, linen, giraffes, and legal safe-conduct passes past Aswan for seven hundred years.",
      },
    ],
    beacons: [
      {
        id: "b-makuria-dongola-baqt-750",
        title: "Makuria & the Baqt Pact (750 CE)",
        placeLabel: "Old Dongola & Faras, Sudan",
        hook: "Christian Nubia's centuries-long parity treaty with Egypt and multilingual Old Nubian cathedral archives.",
        lenses: ["beliefs", "routes", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "makuria",
    rulers: [
      {
        id: "r-makuria-qalidurut",
        name: "King Qalidurut of Makuria",
        role: "Sovereign at the Siege of Dongola",
        reignLabel: "c. 640–660 CE",
        startYear: 640,
        endYear: 660,
        highlight: true,
        blurb:
          "Defended Old Dongola against Abdallah ibn Sa'd ibn Abi Sarh in 652 CE and negotiated the bilateral Baqt treaty.",
      },
      {
        id: "r-makuria-cyriacus",
        name: "King Cyriacus of Makuria",
        role: "Nubian King & Umayyad Negotiator",
        reignLabel: "r. c. 746–768 CE",
        startYear: 746,
        endYear: 768,
        parentIds: ["r-makuria-qalidurut"],
        edgeKind: "predecessor",
        blurb:
          "Led an armed expedition to Fustat in 748 CE after Egyptian authorities imprisoned the Coptic Patriarch of Alexandria.",
      },
    ],
    contemporaries: [
      {
        name: "Al-Mansur",
        role: "Abbasid Caliph & Founder of Baghdad",
        place: "Baghdad",
        region: "west-asia-north-africa",
        birthYear: 714,
        deathYear: 775,
        qid: "Q192634",
        blurb:
          "Confirmed Abbasid adherence to Nubian Baqt tribute and frontier passports during Makuria's eighth-century height.",
      },
      {
        name: "Krishna I",
        role: "Rashtrakuta Ruler",
        place: "Ellora, Deccan",
        region: "south-asia",
        birthYear: 730,
        deathYear: 773,
        blurb:
          "Commissioned the monolithic Kailasa temple at Ellora in western India while Faras and Dongola flourished on the Nile.",
      },
    ],
    entities: [
      {
        slug: "old-dongola",
        qid: "Q433112",
        wpTitle: "Old Dongola",
        kind: "artifact",
        facet: "daily-life",
        name: "Old Dongola Royal Quarter",
        subtitle: "Makurian river capital on the Middle Nile",
        dateLabel: "5th–14th c. CE",
        shortBlurb:
          "Contained terraced mudbrick villas, domed cruciform churches, plastered baptismal baths, and royal Throne Hall.",
        longBlurb:
          "Converted in 1317 CE into a mosque and preserved intact on an upper terrace overlooking the Nile.",
        coords: [30.7425, 18.2244],
        facts: [["Location", "Northern State, Sudan (East Bank of the Nile)"]],
        relatedSlugs: ["baqt-treaty", "faras-cathedral"],
      },
      {
        slug: "baqt-treaty",
        qid: "Q1283007",
        wpTitle: "Baqt",
        kind: "event",
        facet: "exchange",
        name: "The Baqt Treaty (652 CE)",
        subtitle: "Bilateral Nubian-Egyptian peace & barter agreement",
        dateLabel: "652–c. 1365 CE",
        shortBlurb:
          "Non-aggression covenant guaranteeing border access, church protection, and annual barter quotas between Makuria and Egypt.",
        longBlurb:
          "Maintained across Umayyad, Abbasid, Fatimid, and Ayyubid dynasties despite periodic frontier raids.",
        coords: [30.7425, 18.2244],
        facts: [["Duration", "Over seven centuries of diplomatic force"]],
        relatedSlugs: ["old-dongola", "faras-cathedral"],
      },
      {
        slug: "faras-cathedral",
        qid: "Q1227931",
        wpTitle: "Faras Cathedral",
        kind: "artifact",
        facet: "craft",
        name: "Faras Cathedral Frescoes",
        subtitle: "Buried Lower Nubian bishopric gallery",
        dateLabel: "c. 707–1200 CE",
        shortBlurb:
          "Over 120 tempered fresco paintings sealed under windblown sand until international salvage before Lake Nasser formed.",
        longBlurb:
          "Depicts Nubian bishops, queens, nativity scenes, and bilingual Greek-Coptic-Old Nubian wall lists.",
        coords: [31.485, 22.21],
        facts: [["Preservation", "Khartoum & Warsaw National Museums"]],
        relatedSlugs: ["old-dongola", "baqt-treaty"],
      },
    ],
  },
  {
    slug: "kano-zazzau-amina-1576",
    kind: "place",
    title: "Kano & Queen Amina of Zazzau: Hausa Walls & Dye Pits (1576)",
    subtitle:
      "Indigo-dyed cloth caravans, mud-rampart engineering, and the Arabic Kano Chronicle across northern Nigeria",
    eraLabel: "Hausa City-States · 1500–1610 CE",
    focalYear: 1576,
    yearSpan: [1510, 1610],
    region: "africa",
    coords: [8.4975, 11.9555],
    zoom: 4.3,
    primaryQid: "Q2843390",
    wpTitle: "Amina of Zazzau",
    headline:
      "Across the sixteenth-century Savanna, Kano's communal indigo dye pits clothed trans-Saharan caravans while Zazzau's Queen Amina built fortified towns along the kola road.",
    paragraphs: [
      "As the Kano Chronicle records, the walled Hausa cities of Kano, Katsina, and Zazzau operated as manufacturing and transit hubs connecting Sahara salt and North African paper with southern forest kola nuts and Benin brass. At Kano's Kofar Mata dye pits, founded in 1498 CE, guilds fermented wild indigo leaves with ash mordants inside deep clay-lined wells to produce deep blue-black robes prized from Timbuktu to Tripoli.",
      "Sometime in the sixteenth century, Amina — daughter of Bakwa Turunku — assumed military and political command of Zazzau. Expanding trade corridors toward the Niger and Benue rivers, she fortified subject settlements with concentric earthen walls known locally as Ganuwar Amina, while Kano merchants welcomed Wangara jurists and North African scholar al-Maghili.",
    ],
    watchFor: [
      "Compare the Arabic Kano Chronicle's municipal memory with strip-cleaned archaeological surveys of Kano's 19-kilometer mud ramparts.",
      "Notice how Hausa leatherwork and indigo cloth reached Songhai and Benin simultaneously through Savanna-forest brokers.",
    ],
    arcs: [
      {
        id: "arc-p6-kano-benin",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Kano & Zazzau", [8.4975, 11.9555]],
        to: ["Benin City", [5.62, 6.33]],
        label: "Savanna Indigo & Southern Kola Corridor",
        summary:
          "Kano dyed cloth, leather saddles, and salt-caravan goods moved south toward Edo and Niger-Benue markets for kola nuts and cowries.",
        dossierSlug: "benin-west-africa-1515",
      },
      {
        id: "arc-p6-kano-tripoli",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Kano City", [8.5167, 12.0]],
        to: ["Fez & Mediterranean Ports", [-4.999, 34.033]],
        label: "Trans-Saharan Wangara & Leather Route",
        summary:
          "Tanned goatskin ('Moroccan leather') and indigo robes left Kano by camel caravan across Agadez toward Fez and Mediterranean markets.",
      },
    ],
    beacons: [
      {
        id: "b-kano-zazzau-amina-1576",
        title: "Kano Dye Pits & Queen Amina (1576)",
        placeLabel: "Kano & Zaria, Nigeria",
        hook: "Sixteenth-century Hausa mud fortifications, indigo vats, and the female warrior-strategist remembered in northern Nigerian chronicles.",
        lenses: ["peoples", "craft", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "r-kano-bakwa-turunku",
        name: "Queen Bakwa Turunku",
        role: "Founder of Zaria",
        reignLabel: "c. 1536–1566 CE",
        startYear: 1536,
        endYear: 1566,
        highlight: true,
        blurb:
          "Moved Zazzau's capital from Turunku to Zaria and established an armed court open to female military commanders.",
      },
      {
        id: "r-kano-amina",
        name: "Amina of Zazzau",
        role: "Sarauniya / Warrior-Queen",
        reignLabel: "Late 16th c. CE",
        startYear: 1533,
        endYear: 1610,
        parentIds: ["r-kano-bakwa-turunku"],
        edgeKind: "parent",
        qid: "Q2843390",
        blurb:
          "Commanded Zazzau campaigns for over three decades, building walled garrison towns and receiving kola and eunuch tribute.",
      },
    ],
    contemporaries: [
      {
        name: "Muhammad Kisoki",
        role: "Sarkin Kano",
        place: "Kano",
        region: "africa",
        birthYear: 1485,
        deathYear: 1565,
        blurb:
          "Ruled Kano during its sixteenth-century expansion, patronized Islamic jurists, and defended northern Hausa trade corridors.",
      },
      {
        name: "Idris Alooma",
        role: "Mai of Kanem–Bornu",
        place: "Ngazargamu",
        region: "africa",
        birthYear: 1542,
        deathYear: 1596,
        qid: "Q1395432",
        blurb:
          "Imported Ottoman musketeers across the Sahara to Lake Chad during the exact decades Zazzau fortified Hausaland.",
      },
    ],
    entities: [
      {
        slug: "amina-of-zazzau",
        qid: "Q2843390",
        wpTitle: "Amina of Zazzau",
        kind: "person",
        facet: "rulers",
        name: "Queen Amina of Zazzau",
        subtitle: "Sixteenth-century Hausa strategist and builder",
        dateLabel: "c. 1533–1610 CE",
        shortBlurb:
          "Expanded Zazzau's military reach across Hausaland and Nupe while encircling trading camps with defensive earthworks.",
        longBlurb:
          "Remembered in the Kano Chronicle alongside Zaria oral praise songs as the ruler who introduced metal armor and kola tribute.",
        coords: [7.7, 11.06],
        facts: [["Tradition", "Sarauniya of Zazzau, northern Nigeria"]],
        relatedSlugs: ["kano-chronicle", "ancient-kano-walls"],
      },
      {
        slug: "kano-chronicle",
        qid: "Q1472901",
        wpTitle: "Kano Chronicle",
        kind: "work",
        facet: "voices",
        name: "The Kano Chronicle",
        subtitle: "Arabic civic history of Kano rulers",
        dateLabel: "Compiled late 19th c. from earlier annals",
        shortBlurb:
          "Chronicles 48 Hausa kings from Bagauda onward, logging iron-smelting guilds, market taxes, Sufi scholars, and Zazzau wars.",
        longBlurb:
          "Synthesizes multi-century Arabic court lists, sacred grove lore, and caravan arrivals in Hausaland.",
        coords: [8.5167, 12.0],
        facts: [["Language", "Arabic manuscript preserving Hausa oral annals"]],
        relatedSlugs: ["amina-of-zazzau", "ancient-kano-walls"],
      },
      {
        slug: "ancient-kano-walls",
        qid: "Q25043923",
        wpTitle: "Ancient Kano City Walls",
        kind: "artifact",
        facet: "craft",
        name: "Ancient Kano City Walls",
        subtitle: "Concentric laterite & mudbrick fortifications",
        dateLabel: "11th–16th c. CE",
        shortBlurb:
          "Extended under Gijimasu and Muhammad Rumfa to protect neighborhoods, gardens, wells, and caravan markets across 19 km.",
        longBlurb:
          "Pierced by massive timber-barred gates leading north to the Sahara and south toward Zazzau and Nupe.",
        coords: [8.5167, 12.0],
        facts: [["Circuit", "~19 km perimeter with fortified gates"]],
        relatedSlugs: ["amina-of-zazzau", "kano-chronicle"],
      },
    ],
  },
  {
    slug: "gondar-zara-yaqob-hatata-1667",
    kind: "place",
    title: "Gondar & Zara Yaqob's Hatata: Cave Rationalism in Ethiopia (1667)",
    subtitle:
      "Ge'ez critical philosophy hidden in a Tigray cave beside Gondar's Fasil Ghebbi stone libraries and Jesuit debates",
    eraLabel: "Solomonic Gondar · 1632–1706 CE",
    focalYear: 1667,
    yearSpan: [1632, 1692],
    region: "africa",
    coords: [37.47, 12.6075],
    zoom: 4.3,
    primaryQid: "Q2896591",
    wpTitle: "Zera Yacob (philosopher)",
    headline:
      "Hiding for two years inside a Tigray cliff cave from sectarian civil war, Ethiopian scholar Zara Yaqob wrote the 1667 Hatata—interrogating scripture, slavery, and dogma with pure human reason.",
    paragraphs: [
      "After Emperor Susenyos converted to Catholicism and abdicated in 1632 following brutal religious warfare, his son Fasilides expelled Portuguese Jesuits and established Gondar as a permanent stone capital north of Lake Tana. Inside Fasil Ghebbi's walled compound, emperors built turreted castles, manuscript scriptoria, baths, and royal churches frequented by Armenian, Indian, and Highland Ethiopian artisans.",
      "Years earlier, trained priest and debater Zara Yaqob (1599–1692) fled persecution during the sectarian purge and sheltered in a mountain cave on the Takkaze road. Living from alms and copying Psalms, he drafted his Ge'ez autobiography and philosophical inquiry, the Hatata (1667), arguing that no sacred text outranks conscience and reason, condemning slavery and forced fasting, and defending women's moral equality; his student Walda Heywat continued the treatise in Enfras.",
    ],
    watchFor: [
      "Compare Zara Yaqob's 1667 Hatata rationalist method with René Descartes (1637) and Dara Shikoh's simultaneous Persian philosophical translations in India.",
      "Follow how Gondar's castle libraries preserved hundreds of Ge'ez parchment codices amid Nile highland trade.",
    ],
    arcs: [
      {
        id: "arc-p6-gondar-amritsar",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Gondar Highlands", [37.47, 12.6075]],
        to: ["Delhi & Amritsar", [74.87, 31.63]],
        label: "Parallel Philosophical Critiques of Sectarian Dogma",
        summary:
          "While Dara Shikoh translated the Upanishads to bridge Hindu and Sufi inquiry in India, Zara Yaqob tested Christian, Islamic, and Jewish claims by reason in Ethiopia.",
        dossierSlug: "amritsar-dara-shikoh-1708",
      },
      {
        id: "arc-p6-gondar-beijing",
        kind: "science",
        lenses: ["beliefs", "craft"],
        from: ["Gondar Scriptoria", [37.47, 12.6075]],
        to: ["Beijing Observatory", [116.43, 39.91]],
        label: "Global Jesuit Missions & Divergent Imperial Outcomes",
        summary:
          "In the same century Rome sent astronomers to Beijing's Qing court, Gondar expelled Jesuit missionaries and forged an autonomous Orthodox renaissance.",
        dossierSlug: "beijing-jesuit-observatory-1674",
      },
    ],
    beacons: [
      {
        id: "b-gondar-zara-yaqob-hatata-1667",
        title: "Gondar & Zara Yaqob's Hatata (1667)",
        placeLabel: "Gondar & Enfras, Ethiopia",
        hook: "A 1667 Ge'ez cave philosophy interrogating religious dogma, slavery, and gender inequality while Gondar raised stone libraries.",
        lenses: ["beliefs", "voices", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "ethiopian-empire",
    rulers: [
      {
        id: "r-gondar-fasilides",
        name: "Emperor Fasilides",
        role: "Founder of Gondar Capital",
        reignLabel: "r. 1632–1667 CE",
        startYear: 1632,
        endYear: 1667,
        qid: "Q160602",
        highlight: true,
        blurb:
          "Restored the Ethiopian Orthodox church after Susenyos's Catholic crisis and erected the earliest castle in Gondar's Fasil Ghebbi.",
      },
      {
        id: "r-gondar-zera-yacob",
        name: "Zera Yacob (Philosopher)",
        role: "Ge'ez Rationalist & Teacher",
        reignLabel: "1599–1692 CE",
        startYear: 1599,
        endYear: 1692,
        parentIds: ["r-gondar-fasilides"],
        edgeKind: "predecessor",
        qid: "Q2896591",
        blurb:
          "Mediated his Hatata inquiry in a cave exile during the 1630s civil war and taught ethics for forty years in Enfras.",
      },
    ],
    contemporaries: [
      {
        name: "Walda Heywat",
        role: "Ge'ez Ethicist & Disciple",
        place: "Enfras, Ethiopia",
        region: "africa",
        birthYear: 1640,
        deathYear: 1715,
        qid: "Q7961364",
        blurb:
          "Authored a sequel Hatata expanding Zera Yacob's civic ethics into practical advice on marriage, labor, and toleration.",
      },
      {
        name: "Baruch Spinoza",
        role: "Philosopher",
        place: "Voorburg / The Hague",
        region: "europe",
        birthYear: 1632,
        deathYear: 1677,
        qid: "Q35802",
        blurb:
          "Argued for rationalist biblical critique and freedom of conscience in Holland during the decade Zera Yacob completed the Hatata.",
      },
    ],
    entities: [
      {
        slug: "zera-yacob",
        qid: "Q2896591",
        wpTitle: "Zera Yacob (philosopher)",
        kind: "person",
        facet: "beliefs",
        name: "Zera Yacob (Warqe)",
        subtitle: "Seventeenth-century Ethiopian rationalist thinker",
        dateLabel: "1599–1692 CE",
        shortBlurb:
          "Tested religious customs against 'the light of reason', opposing slavery, celibacy taboos, and sectarian violence.",
        longBlurb:
          "Taught his patron Habta Egzi'abher's household in Enfras while composing his Ge'ez confession in 1667.",
        coords: [37.47, 12.6075],
        facts: [["Work", "Hatata Zera Yacob (1667 CE, Ge'ez)"]],
        relatedSlugs: ["hatata-treatise", "fasil-ghebbi"],
      },
      {
        slug: "hatata-treatise",
        qid: "Q3378120",
        wpTitle: "Hatata",
        kind: "work",
        facet: "voices",
        name: "Hatata Zera Yacob & Walda Heywat",
        subtitle: "Paired Ge'ez philosophical inquiries",
        dateLabel: "1667–late 17th c. CE",
        shortBlurb:
          "Interrogates truth through everyday human reason rather than unexamined clerical authority.",
        longBlurb:
          "Preserved in two Ge'ez parchment manuscripts acquired by Antoine d'Abbadie in nineteenth-century Ethiopia.",
        coords: [37.47, 12.6075],
        facts: [["Script", "Ge'ez fidäl parchment codices"]],
        relatedSlugs: ["zera-yacob", "fasil-ghebbi"],
      },
      {
        slug: "fasil-ghebbi",
        qid: "Q464695",
        wpTitle: "Fasil Ghebbi",
        kind: "artifact",
        facet: "rulers",
        name: "Fasil Ghebbi Royal Enclosure",
        subtitle: "Basalt and lime-mortar castle compound of Gondar",
        dateLabel: "Founded c. 1636 CE",
        shortBlurb:
          "Seven-hectare walled capital blending highland Ethiopian church geometry with Red Sea and Indian Ocean stonework.",
        longBlurb:
          "Housed Gondar's royal chancellery, banquet halls, and Solomonic scriptoria into the eighteenth century.",
        coords: [37.47, 12.6075],
        facts: [["UNESCO", "Gondar Fortress-City Enclosure"]],
        relatedSlugs: ["zera-yacob", "hatata-treatise"],
      },
    ],
  },
  {
    slug: "pyu-sri-ksetra-myanmar-400",
    kind: "place",
    title: "Sri Ksetra & Beikthano: Pyu Moated Cities & Rising-Sun Coins (400 CE)",
    subtitle:
      "First-millennium Irrawaddy brick citadels, silver coinage, and Pyu-Pali gold-plate manuscripts",
    eraLabel: "Pyu Urban Horizon · 200 BCE–832 CE",
    focalYear: 400,
    yearSpan: [200, 650],
    region: "southeast-asia-oceania",
    coords: [95.8186, 22.47],
    zoom: 4.3,
    primaryQid: "Q1627675",
    wpTitle: "Pyu city-states",
    headline:
      "Eight centuries before Bagan rose on the Irrawaddy, Pyu engineers ringed vast agricultural cities like Beikthano and Sri Ksetra with triple brick walls, canals, and silver coinage.",
    paragraphs: [
      "Extending down the Irrawaddy basin across Beikthano, Halin, and Sri Ksetra, Tibeto-Burman-speaking Pyu communities built walled hydraulic towns larger in enclosed area than contemporary Angkor or Pagan. Kiln-fired bricks up to half a meter long formed curved ramparts, burial terraces holding terracotta urns, and irrigated rice paddies adapted to central Myanmar's dry zone.",
      "From at least the fourth century CE, Pyu workshops stamped uninscribed silver coins bearing rising-sun, conch, and srivatsa emblems—soon emulated from Arakan to Dvaravati—while scribes engraved Pali Buddhist canons onto 24-karat gold plates in an Indic-derived Pyu script later decodable through the four-language Myazedi pillar.",
    ],
    watchFor: [
      "Compare Pyu silver srivatsa coinage along Bay of Bengal ports with Aksumite gold trade currency in the Red Sea.",
      "Notice how Pali and Sanskrit learning reached mainland Southeast Asia long before Bagan's eleventh-century temples.",
    ],
    arcs: [
      {
        id: "arc-p6-pyu-nalanda",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: ["Sri Ksetra & Pyu Basin", [95.8186, 22.47]],
        to: ["Magadha & Nalanda", [85.44, 25.13]],
        label: "Bay of Bengal Pali Manuscripts & Gold-Plate Script",
        summary:
          "Brahmi-derived scripts and Buddhist canons crossed from eastern India to Pyu monasteries, preserved on fourth- and fifth-century gold leaves at Sri Ksetra.",
        dossierSlug: "nalanda-gupta-420",
      },
      {
        id: "arc-p6-pyu-aksum",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["Pyu Silver Ports", [95.8186, 22.47]],
        to: ["Adulis & Aksum", [39.66, 15.26]],
        label: "Parallel Early Monetary Standards Across Indian Ocean Rim",
        summary:
          "As Aksum minted independent gold and silver issues on the Red Sea, Pyu city-states standardized silver srivatsa trade coins along the eastern Bay of Bengal.",
        dossierSlug: "aksum-red-sea-350",
      },
    ],
    beacons: [
      {
        id: "b-pyu-sri-ksetra-myanmar-400",
        title: "Pyu Moated Cities & Gold-Leaf Pali (400 CE)",
        placeLabel: "Sri Ksetra & Beikthano, Myanmar",
        hook: "Hydraulic brick citadels on the Irrawaddy casting silver rising-sun coins centuries before Bagan.",
        lenses: ["peoples", "beliefs", "craft"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "pyu-city-states",
    rulers: [
      {
        id: "r-pyu-vikrama",
        name: "Vikrama Dynasty of Sri Ksetra",
        role: "Inscribed Stone Urn Rulers",
        reignLabel: "c. 673–718 CE",
        startYear: 673,
        endYear: 718,
        highlight: true,
        blurb:
          "Known directly from sandstone burial urns at Sri Ksetra recording regnal names Suriyavikrama, Harivikrama, and Sihavikrama in Pyu script.",
      },
      {
        id: "r-pyu-shunantuo",
        name: "King Yongqiang / Sunandana",
        role: "Dispatched 802 CE Embassy to Tang",
        reignLabel: "c. 800–832 CE",
        startYear: 800,
        endYear: 832,
        parentIds: ["r-pyu-vikrama"],
        edgeKind: "predecessor",
        blurb:
          "Sent thirty-five Pyu musicians and dancers through Nanzhao to Chang'an in 802 CE, recorded in Tang court poetry and annals.",
      },
    ],
    contemporaries: [
      {
        name: "Chandragupta II",
        role: "Gupta Emperor",
        place: "Pataliputra / Ujjain",
        region: "south-asia",
        birthYear: 350,
        deathYear: 415,
        qid: "Q217121",
        blurb:
          "Presided over northern India's Gupta coinage and script boom as Sri Ksetra engraved early Pali gold manuscripts.",
      },
      {
        name: "Faxian",
        role: "Chinese Buddhist Pilgrim",
        place: "Sri Lanka & Java Sea",
        region: "east-asia",
        birthYear: 337,
        deathYear: 422,
        qid: "Q311079",
        blurb:
          "Sailed Bay of Bengal routes searching for Vinaya texts while Pyu monasteries flourished inland.",
      },
    ],
    entities: [
      {
        slug: "sri-ksetra-citadel",
        qid: "Q1535245",
        wpTitle: "Sri Ksetra kingdom",
        kind: "event",
        facet: "rulers",
        name: "Sri Ksetra Citadel",
        subtitle: "Largest walled Pyu urban complex near Pyay",
        dateLabel: "c. 3rd–9th c. CE",
        shortBlurb:
          "Enclosed 18 square kilometers behind massive circular brick fortifications, towering cylindrical Bawbawgyi stupa, and canal grids.",
        longBlurb:
          "Excavations yielded bronze bells, dancers, stone royal urns, and gold-leaf Pali codices.",
        coords: [95.288, 18.807],
        facts: [["Area", "~18 sq km inside outer brick wall"]],
        relatedSlugs: ["beikthano-walled-town", "pyu-script"],
      },
      {
        slug: "beikthano-walled-town",
        qid: "Q814730",
        wpTitle: "Beikthano",
        kind: "artifact",
        facet: "daily-life",
        name: "Beikthano Moated Brick Town",
        subtitle: "Early Pyu brick urban center",
        dateLabel: "c. 200 BCE–5th c. CE",
        shortBlurb:
          "Radiocarbon-dated brick gateways and pillared halls demonstrating independent early urbanization in the central Myanmar dry zone.",
        longBlurb:
          "Connected to seasonal monsoon streams through sluice canals feeding adjacent rice fields.",
        coords: [95.383, 20.011],
        facts: [["Province", "Magway Region, central Myanmar"]],
        relatedSlugs: ["sri-ksetra-citadel", "pyu-script"],
      },
      {
        slug: "pyu-script",
        qid: "Q7263960",
        wpTitle: "Pyu script",
        kind: "work",
        facet: "beliefs",
        name: "Pyu Indic-Derived Script",
        subtitle: "Brahmi-based script of early Myanmar",
        dateLabel: "4th–12th c. CE",
        shortBlurb:
          "Adapted South Indian Kadamba-Pallava letterforms with tonal markers for Tibeto-Burman speech.",
        longBlurb:
          "Deciphered cleanly via the 1113 CE quadrilingual Myazedi inscription in Pyu, Mon, Old Burmese, and Pali.",
        coords: [95.288, 18.807],
        facts: [["Keystone", "Maunggan gold plates & Myazedi stone"]],
        relatedSlugs: ["sri-ksetra-citadel", "beikthano-walled-town"],
      },
    ],
  },
  {
    slug: "nan-madol-pohnpei-1250",
    kind: "place",
    title: "Nan Madol: Basalt Megaliths & Micronesian Reef-Venice (1250 CE)",
    subtitle:
      "Nearly 100 artificial coral islets stacked with 50-ton columnar basalt logs across Pohnpei's tidal lagoon",
    eraLabel: "Saudeleur Period · c. 1180–1628 CE",
    focalYear: 1250,
    yearSpan: [1180, 1500],
    region: "southeast-asia-oceania",
    coords: [158.3322, 6.8419],
    zoom: 4.5,
    primaryQid: "Q846967",
    wpTitle: "Nan Madol",
    headline:
      "Over Pohnpei's shallow coral lagoon, Micronesian builders barged hundreds of thousands of tons of columnar basalt across open reef water to stack nearly 100 canal-linked islands without mortar.",
    paragraphs: [
      "Set off the eastern reef of Pohnpei in Micronesia, Nan Madol's builders stacked prismatic hexagonal basalt logs mined from distant volcanic plugs like Sokehs onto coral-rubble foundations surrounded by tidal seawater canals. The royal funerary islet of Nandauwas rises nearly nine meters high with log-cabin stonework enclosing vaults for the ruling Saudeleur dynasty, while priests tended the sacred saltwater eel in Idehd.",
      "Preserved vividly in Pohnpeian oral history written down by elder Luelen Bernart (1934), Nan Madol reflects both monumental coastal engineering and the tension of centralized tribute: Saudeleur rulers demanded turtles, yams, and labor across the island until culture-hero Isokelekel sailed from Kosrae with 333 companions, toppled the tyranny, and established Pohnpei's decentralized Nahnmwarki chiefdoms.",
    ],
    watchFor: [
      "Notice parallel prismatic basalt log-cabin architecture on neighboring Kosrae's Lelu Island across the eastern Carolines.",
      "Compare how coastal canal cities managed rising sea swells and reef fisheries here and at contemporary Angkor.",
    ],
    arcs: [
      {
        id: "arc-p6-nanmadol-hangzhou",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Nan Madol Reef Lagoon", [158.3322, 6.8419]],
        to: ["Hangzhou Bay", [120.15, 30.27]],
        label: "Contemporaneous Hydraulic Canals & Stone Seawalls",
        summary:
          "While Song builders reinforced Hangzhou's tidal bore seawalls in stone, Pohnpeian engineers braced Nan Madol against Pacific swells with breakwater islets.",
        dossierSlug: "hangzhou-song-printing-1200",
      },
      {
        id: "arc-p6-nanmadol-angkor",
        kind: "trade",
        lenses: ["peoples", "craft"],
        from: ["Nan Madol", [158.3322, 6.8419]],
        to: ["Angkor Thom", [103.86, 13.44]],
        label: "Monsoon & Pacific Monumental Water-Cities",
        summary:
          "Both Pohnpei's artificial reef islets and Khmer barays turned water engineering into sacred political order around 1200 CE.",
        dossierSlug: "angkor-khmer-1190",
      },
    ],
    beacons: [
      {
        id: "b-nan-madol-pohnpei-1250",
        title: "Nan Madol Basalt City (1250 CE)",
        placeLabel: "Pohnpei, Micronesia",
        hook: "Nearly 100 artificial reef islets stacked from 50-ton columnar basalt logs by Micronesian sailors.",
        lenses: ["craft", "peoples", "shocks"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "r-nanmadol-olohispa",
        name: "Olisihpa & Olosohpa",
        role: "Co-Founders of Saudeleur Nan Madol",
        reignLabel: "c. 1180 CE",
        startYear: 1150,
        endYear: 1210,
        highlight: true,
        blurb:
          "Remembered in Pohnpeian clan chants as twin brothers from western Katau who selected Temwen reef to construct Nan Madol.",
      },
      {
        id: "r-nanmadol-isokelekel",
        name: "Isokelekel",
        role: "First Nahnmwarki of Madolenihmw",
        reignLabel: "Late Saudeleur Overthrow",
        startYear: 1480,
        endYear: 1540,
        parentIds: ["r-nanmadol-olohispa"],
        edgeKind: "usurper",
        qid: "Q3802592",
        blurb:
          "Sailed from Kosrae to overthrow the last oppressive Saudeleur ruler and decentralize Pohnpei into ranked titles.",
      },
    ],
    contemporaries: [
      {
        name: "Jayavarman VII",
        role: "Khmer King of Angkor",
        place: "Angkor Thom, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1122,
        deathYear: 1218,
        qid: "Q313179",
        blurb:
          "Commissioned Angkor Thom and Bayon's laterite moats during the same century Nan Madol's mortuary walls rose.",
      },
      {
        name: "Sundiata Keita",
        role: "Founder of the Mali Empire",
        place: "Kangaba & Niani",
        region: "africa",
        birthYear: 1217,
        deathYear: 1255,
        qid: "Q467068",
        blurb:
          "Consolidated West Africa's Sahelian confederation across the Sahara while Micronesia's lagoon capital reached peak stone volume.",
      },
    ],
    entities: [
      {
        slug: "nan-madol-islets",
        qid: "Q846967",
        wpTitle: "Nan Madol",
        kind: "artifact",
        facet: "craft",
        name: "Nan Madol Basalt Islets",
        subtitle: "Canal-grid ceremonial city on coral reef",
        dateLabel: "c. 1180–1628 CE",
        shortBlurb:
          "Built on 92 artificial islets divided into royal priestly quarters (Madol Powe) and administrative residential islands (Madol Pah).",
        longBlurb:
          "Radiocarbon and uranium-thorium coral assays date major megalithic construction to the late twelfth and thirteenth centuries.",
        coords: [158.3322, 6.8419],
        facts: [["Stone", "Prismatic columnar basalt logs on coral fill"]],
        relatedSlugs: ["saudeleur-dynasty", "kosrae-basalt-towns"],
      },
      {
        slug: "saudeleur-dynasty",
        qid: "Q1607505",
        wpTitle: "Saudeleur dynasty",
        kind: "event",
        facet: "rulers",
        name: "Saudeleur Chiefdom of Pohnpei",
        subtitle: "First island-wide tributary rule on Pohnpei",
        dateLabel: "c. 1180–c. 1628 CE",
        shortBlurb:
          "Unified Pohnpei's autonomous clans under tribute demands at Nan Madol before collapsing into decentralized Nahnmwarki polities.",
        longBlurb:
          "Oral histories record how escalating royal tyranny alienated farmers and sparked rebellion.",
        coords: [158.3322, 6.8419],
        facts: [["Chronicle", "Preserved in The Book of Luelen"]],
        relatedSlugs: ["nan-madol-islets", "kosrae-basalt-towns"],
      },
      {
        slug: "kosrae-basalt-towns",
        qid: "Q459848",
        wpTitle: "Kosrae",
        kind: "artifact",
        facet: "earth",
        name: "Kosrae & Lelu Ruined Stone Compounds",
        subtitle: "Sister basalt-and-coral lagoon city 550 km east",
        dateLabel: "c. 1250–1600 CE",
        shortBlurb:
          "Lelu Island on Kosrae mirrors Nan Madol's basalt enclosure walls, royal burial compounds, and freshwater canals across eastern Micronesia.",
        longBlurb:
          "Oral memory links Kosrae directly to Isokelekel's voyage ending Saudeleur rule.",
        coords: [162.98, 5.31],
        facts: [["Distance", "~550 km open-ocean sail east of Pohnpei"]],
        relatedSlugs: ["nan-madol-islets", "saudeleur-dynasty"],
      },
    ],
  },
  {
    slug: "rapa-nui-rongorongo-1450",
    kind: "place",
    title: "Rapa Nui: Moai Engineering, Rock Gardens & Rongorongo (1450)",
    subtitle:
      "How Polynesian stone engineers walked 80-ton tuff statues, grew taro in lithic mulch, and survived the 'ecocide' myth",
    eraLabel: "Polynesian Rapa Nui · 1200–1863 CE",
    focalYear: 1450,
    yearSpan: [1200, 1650],
    region: "southeast-asia-oceania",
    coords: [-109.35, -27.12],
    zoom: 4.5,
    primaryQid: "Q14452",
    wpTitle: "Easter Island",
    headline:
      "Radiocarbon, soil, and osteology studies show Rapa Nui farmers did not starve in irrational 'ecocide'—they turned volcanic cobble mulch into steady gardens until 1862 Peruvian slave raids shattered the island.",
    paragraphs: [
      "Settling one of the remotest inhabited islands on Earth around the twelfth century CE, Rapa Nui navigators carved over 900 volcanic tuff moai out of Rano Raraku crater and moved multi-ton statues kilometers along prepared coastal roads using rope-tilting balance and engineered ramps. Even as introduced Polynesian rats and dry highland clearing thinned native palms, islanders built manavai stone windbreaks and spread basalt lithic mulch that locked moisture and nitrogen into sweet potato, yam, and banana plots.",
      "Popularized in modern bestsellers as a simplistic self-inflicted collapse, the pre-contact record actually reflects a transition toward Orongo Birdman seasonal competition—broken catastrophically in 1862–1863 when Peruvian 'blackbirding' slavers abducted roughly 1,500 islanders, including the ariki and the scribes who could read the enigmatic wooden Rongorongo tablets.",
    ],
    watchFor: [
      "Distinguish pre-1722 ecological adaptation (stone mulch agriculture) from post-contact smallpox and 1862 slaving depopulation.",
      "Inspect the wooden Rongorongo glyphs alongside Andean coastal ties at Chan Chan across the eastern Pacific.",
    ],
    arcs: [
      {
        id: "arc-p6-rapanui-chanchan",
        kind: "crop",
        lenses: ["routes", "craft"],
        from: ["Rapa Nui", [-109.35, -27.12]],
        to: ["Chan Chan, Peru", [-79.07, -8.11]],
        label: "Polynesian–Andean Sweet Potato & Coastal Horizon",
        summary:
          "Polynesian double-hulled voyagers carried South American sweet potato (kumara) across the Pacific centuries before European contact; both coasts practiced desert/cobble moisture agriculture in the 1400s.",
        dossierSlug: "chan-chan-chimor-1400",
      },
      {
        id: "arc-p6-rapanui-polynesia",
        kind: "migration",
        lenses: ["peoples", "beliefs"],
        from: ["Central East Polynesia", [-149.5, -17.5]],
        to: ["Rapa Nui", [-109.35, -27.12]],
        label: "Eastward Star-Path Colonization",
        summary:
          "Voyagers crossing thousands of miles of open Pacific established marae stone platforms and sweet potato cultivation on Rapa Nui.",
      },
    ],
    beacons: [
      {
        id: "b-rapa-nui-rongorongo-1450",
        title: "Rapa Nui Moai & Rock Gardens (1450)",
        placeLabel: "Rapa Nui (Easter Island)",
        hook: "How lithic mulch gardens sustained statue-carving clans—refuting the 'ecocide' myth before 1862 Peruvian slaving raids.",
        lenses: ["craft", "shocks", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-rapanui-hotu-matua",
        name: "Hotu Matuʻa",
        role: "Founder Ariki in Oral Tradition",
        reignLabel: "Settlement Horizon · c. 12th c. CE",
        startYear: 1150,
        endYear: 1230,
        highlight: true,
        blurb:
          "Traditional paramount chief who landed at Anakena Bay in two ocean-going canoes stocked with tubers, bananas, and gourds.",
      },
      {
        id: "r-rapanui-kaimako-oi",
        name: "Kaimakoi & Maurata",
        role: "Last Ariki Abducted in 1862",
        reignLabel: "Mid-19th c. CE",
        startYear: 1800,
        endYear: 1863,
        parentIds: ["r-rapanui-hotu-matua"],
        edgeKind: "predecessor",
        blurb:
          "Abducted alongside Rongorongo elders during the 1862 Callao guano slave raids, severing direct literacy of the wooden tablets.",
      },
    ],
    contemporaries: [
      {
        name: "Minchancaman",
        role: "Final Chimu Monarch",
        place: "Chan Chan, Peru",
        region: "americas",
        birthYear: 1410,
        deathYear: 1480,
        blurb:
          "Ruled Peru's mudbrick irrigation capital on the opposite rim of the South Pacific while Rapa Nui quarried giant coastal moai.",
      },
      {
        name: "Zhu Di (Yongle Emperor)",
        role: "Ming Emperor",
        place: "Beijing & Nanjing",
        region: "east-asia",
        birthYear: 1360,
        deathYear: 1424,
        qid: "Q9965",
        blurb:
          "Dispatched Zheng He's treasure fleets across the Indian Ocean during the peak of Rapa Nui's basalt lithic-mulch expansion.",
      },
    ],
    entities: [
      {
        slug: "rapa-nui-moai",
        qid: "Q20350",
        wpTitle: "Moai",
        kind: "artifact",
        facet: "craft",
        name: "Moai Ancestral Stone Figures",
        subtitle: "Carved volcanic tuff portraits atop ahu platforms",
        dateLabel: "c. 1250–1600 CE",
        shortBlurb:
          "Over 900 monolithic basalt-and-tuff sculptures positioned inland-facing atop clan ahu platforms to protect villages with mana.",
        longBlurb:
          "Topknots of red scoria from Puna Pau crowned coastal moai, whose coral eyes were set in final ceremonies.",
        coords: [-109.35, -27.12],
        facts: [["Count", "Over 900 carved; largest finished ~10 m tall"]],
        relatedSlugs: ["rongorongo-script", "rano-raraku-quarry"],
      },
      {
        slug: "rongorongo-script",
        qid: "Q209764",
        wpTitle: "Rongorongo",
        kind: "work",
        facet: "beliefs",
        name: "Rongorongo Wooden Tablets",
        subtitle: "Boustrophedon glyph corpus of Rapa Nui",
        dateLabel: "Known wood tablets c. 17th–19th c. CE",
        shortBlurb:
          "Twenty-odd surviving toromiro, Pacific rosewood, and European ash planks incised with tiny geometric and avian glyphs read in reverse-boustrophedon turns.",
        longBlurb:
          "Notice that radiocarbon dating of one surviving Berlin tablet pre-dated or spanned early European wood availability, while its script remains undeciphered.",
        coords: [-109.35, -27.12],
        facts: [["Survivors", "26 fragmentary wooden objects worldwide"]],
        relatedSlugs: ["rapa-nui-moai", "rano-raraku-quarry"],
      },
      {
        slug: "rano-raraku-quarry",
        qid: "Q937167",
        wpTitle: "Rano Raraku",
        kind: "artifact",
        facet: "earth",
        name: "Rano Raraku Crater Quarry & Lithic Gardens",
        subtitle: "Volcanic tuff workshop and nutrient-rich crater slopes",
        dateLabel: "c. 1250–1650 CE",
        shortBlurb:
          "Supplied 95% of the island's moai while volcanic crater sediments and surrounding basalt mulch grew sustained yam and taro harvests.",
        longBlurb:
          "Excavated statues still embedded around the slope reveal basalt toko picks and progressive carving stages.",
        coords: [-109.288, -27.122],
        facts: [["Quarry Output", "~95% of all Rapa Nui moai"]],
        relatedSlugs: ["rapa-nui-moai", "rongorongo-script"],
      },
    ],
  },
  {
    slug: "arthashastra-ashoka-edicts-260bce",
    kind: "place",
    title: "Kandahar & Pataliputra: Arthashastra vs. Ashoka's Bilingual Stones (260 BCE)",
    subtitle:
      "Mauryan espionage, mines, and tax realpolitik paired against Greek-Aramaic-Prakrit rock edicts of remorse and public medicine",
    eraLabel: "Maurya Empire · 321–232 BCE",
    focalYear: -260,
    yearSpan: [-321, -232],
    region: "south-asia",
    coords: [65.664, 31.6156],
    zoom: 4.1,
    primaryQid: "Q323133",
    wpTitle: "Arthashastra",
    headline:
      "Between the Kandahar cliff face—where Ashoka addressed Greek and Aramaic citizens in their own tongues—and Kautilya's Arthashastra manual of spies and mines lies the sharpest tension in ancient South Asian statecraft.",
    paragraphs: [
      "Stretching from Karnataka's goldfields across the Gangetic plain into Arachosia (modern Kandahar), the Mauryan Empire governed dozens of languages and frontier garrisons. The Sanskrit Arthashastra—attributed to Chandragupta's counselor Kautilya and layered into its surviving form by early Common Era editors—maps an extraordinarily intricate fiscal machine: state monopolies over mines, salt, and elephant forests, standardized silver pana wages, female bodyguards, and an intelligence network disguising spies as ascetics and tavern-keepers.",
      "In 260 BCE, following the slaughter and deportation of Kalinga, Chandragupta's grandson Ashoka abandoned expansionist war rhetoric in public stone inscriptions. Across Kandahar, Girnar, Dhauli, and Maski, his rock and pillar edicts proclaimed religious forbearance across Brahmanas, Sramanas, Jainas, and Ajivikas, botanical herb gardens for humans and pack animals, and judicial audits in Prakrit, Greek, and Imperial Aramaic.",
    ],
    watchFor: [
      "Read the Kandahar Bilingual Rock Inscription alongside Major Rock Edict XIII to hear both Mauryan empire-building and remorse firsthand.",
      "Separate colonial-era editorial assumptions about Kautilya from the actual Book II bureaucratic tax and assay tables.",
    ],
    arcs: [
      {
        id: "arc-p6-ashoka-alexandria",
        kind: "diplomacy",
        lenses: ["beliefs", "voices"],
        from: ["Kandahar & Pataliputra", [65.664, 31.6156]],
        to: ["Alexandria, Egypt", [29.91, 31.2]],
        label: "Ashoka's Envoys to Ptolemy II Philadelphus",
        summary:
          "Major Rock Edict XIII names Ptolemy II of Alexandria, Antiochus II, Antigonus II, Magas of Cyrene, and Alexander of Epirus as recipients of Mauryan dhamma envoys.",
        dossierSlug: "alexandria-maurya-250bce",
      },
      {
        id: "arc-p6-ashoka-taxila",
        kind: "script",
        lenses: ["peoples", "routes"],
        from: ["Taxila", [72.79, 33.74]],
        to: ["Kandahar / Arachosia", [65.664, 31.6156]],
        label: "Aramaic & Kharoshthi Frontier Chancery Road",
        summary:
          "Kharoshthi and Imperial Aramaic scribes translated Mauryan administrative orders along the Khyber-Helmand highway.",
        dossierSlug: "taxila-gandhara-300bce",
      },
    ],
    beacons: [
      {
        id: "b-arthashastra-ashoka-edicts-260bce",
        title: "Arthashastra & Kandahar Bilingual Edict (260 BCE)",
        placeLabel: "Kandahar & Magadha",
        hook: "Kautilya's fiscal-espionage manual beside Ashoka's Greek, Aramaic, and Prakrit stone inscriptions.",
        lenses: ["peoples", "beliefs", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "maurya-empire",
    rulers: [
      {
        id: "r-maurya-chandragupta-p6",
        name: "Chandragupta Maurya",
        role: "Founder of the Mauryan Empire",
        reignLabel: "r. c. 321–297 BCE",
        startYear: -321,
        endYear: -297,
        qid: "Q188541",
        highlight: true,
        blurb:
          "Toppled the Nanda dynasty, ceded treaty elephants to Seleucus I in exchange for Arachosia and Gandhara, and standardized Mauryan revenue.",
      },
      {
        id: "r-maurya-ashoka-p6",
        name: "Ashoka Maurya",
        role: "Piyadassi Raja",
        reignLabel: "r. c. 268–232 BCE",
        startYear: -268,
        endYear: -232,
        parentIds: ["r-maurya-chandragupta-p6"],
        edgeKind: "parent",
        qid: "Q8589",
        blurb:
          "Abjured further conquest in Rock Edict XIII after the Kalinga campaign and inscribed ethical governance stones across South Asia and Afghanistan.",
      },
    ],
    contemporaries: [
      {
        name: "Ptolemy II Philadelphus",
        role: "Hellenistic King of Egypt",
        place: "Alexandria",
        region: "west-asia-north-africa",
        birthYear: -308,
        deathYear: -246,
        qid: "Q39576",
        blurb:
          "Named directly in Ashoka's Rock Edict XIII ('Tulamaya') while commissioning the Library of Alexandria.",
      },
      {
        name: "Eratosthenes",
        role: "Chief Librarian & Geographer",
        place: "Alexandria",
        region: "west-asia-north-africa",
        birthYear: -276,
        deathYear: -194,
        qid: "Q43182",
        blurb:
          "Calculated Earth's circumference in Alexandria using solstice shadow measurements as Ashoka's Greek edicts were chiseled in Kandahar.",
      },
    ],
    entities: [
      {
        slug: "arthashastra-treatise",
        qid: "Q323133",
        wpTitle: "Arthashastra",
        kind: "work",
        facet: "rulers",
        name: "Kautilya's Arthashastra",
        subtitle: "Sanskrit treatise on economy, law, and statecraft",
        dateLabel: "Mauryan core; redacted c. 2nd–3rd c. CE",
        shortBlurb:
          "Fifteen books detailing guild wages, forest sanctuaries, diplomatic mandalas, poison detection, and double-agent surveillance.",
        longBlurb:
          "Rediscovered on palm leaves in Tanjore in 1905 CE, reshaping modern scholarship on ancient Indian fiscal institutions.",
        coords: [85.137, 25.61],
        facts: [["Structure", "15 books (Adhikaranas), 150 chapters"]],
        relatedSlugs: ["edicts-of-ashoka", "kandahar-bilingual-edict"],
      },
      {
        slug: "edicts-of-ashoka",
        qid: "Q779933",
        wpTitle: "Edicts of Ashoka",
        kind: "work",
        facet: "voices",
        name: "Edicts of Ashoka",
        subtitle: "First-person royal inscriptions across 33 sites",
        dateLabel: "c. 260–236 BCE",
        shortBlurb:
          "Issued in Prakrit (Brahmi & Kharoshthi), Greek, and Aramaic banning unnecessary animal slaughter and funding traveler wells.",
        longBlurb:
          "James Prinsep and local pandits deciphered Ashoka's Brahmi script in 1837 CE after centuries of forgotten reading.",
        coords: [85.137, 25.61],
        facts: [["Scripts", "Brahmi, Kharoshthi, Greek, Imperial Aramaic"]],
        relatedSlugs: ["arthashastra-treatise", "kandahar-bilingual-edict"],
      },
      {
        slug: "kandahar-bilingual-edict",
        qid: "Q27958798",
        wpTitle: "Kandahar Bilingual Rock Inscription",
        kind: "artifact",
        facet: "beliefs",
        name: "Kandahar Bilingual Rock Edict",
        subtitle: "Greek & Aramaic proclamation of Ashoka",
        dateLabel: "c. 260 BCE (Regnal Year 10)",
        shortBlurb:
          "Unearthed in 1958 near old Kandahar, translating Mauryan dhamma ('eusebeia' in Greek, 'qsyt' in Aramaic) for Greco-Iranian citizens.",
        longBlurb:
          "Demonstrates fluent Hellenistic philosophical terminology inside Mauryan frontier administration.",
        coords: [65.664, 31.6156],
        facts: [["Discovery", "1958 CE, Chehel Zena ridge, Kandahar"]],
        relatedSlugs: ["arthashastra-treatise", "edicts-of-ashoka"],
      },
    ],
  },
  {
    slug: "vikramashila-atisa-pala-1040",
    kind: "place",
    title: "Vikramashila & Atiśa: Pala Buddhist Universities & Tibet (1040)",
    subtitle:
      "Fortified monastic colleges on the Ganges exporting logic, medicine, and Sanskrit-Tibetan translations across Himalayan passes",
    eraLabel: "Pala Renaissance · 800–1200 CE",
    focalYear: 1040,
    yearSpan: [980, 1100],
    region: "south-asia",
    coords: [87.2867, 25.3244],
    zoom: 4.3,
    primaryQid: "Q1634624",
    wpTitle: "Vikramashila",
    headline:
      "Built by Pala king Dharmapala on a bluff overlooking the Ganges, Vikramashila's central cruciform stupa trained scholar-polymaths like Atiśa before his dangerous 1040 winter crossing into western Tibet.",
    paragraphs: [
      "Founded around 800 CE in eastern Bihar alongside Odantapuri and Somapura, Vikramashila Mahavihara housed a central brick temple surrounded by more than a hundred residential cells, library vaults, and six 'gatekeeper' scholars guarding debates on Madhyamaka logic, Sanskrit grammar, medicine, and Tantric ritual. Palm-leaf ateliers there illuminated delicate Prajnaparamita manuscripts whose pigment styles reshaped Nepalese, Burmese, and Tibetan art.",
      "In 1040–1042 CE, after years teaching in Sumatran Srivijaya and guiding Vikramashila's discipline, Bengali master Atiśa Dīpaṃkara accepted an invitation from King Yeshe-Ö's successors in Guge. Carrying Sanskrit manuscripts across Nepalese passes, he composed the Bodhipathapradīpa ('Lamp for the Path to Enlightenment') in western Tibet—systematizing Tibetan monastic translations a century and a half before Vikramashila fell to Bakhtiyar Khalji's raids.",
    ],
    watchFor: [
      "Trace how Vikramashila connected Bengal, maritime Sumatra (where Atiśa studied under Serlingpa), and Guge in western Tibet.",
      "Compare Atiśa's translation committees with contemporary Baghdad and Toledo translation movements.",
    ],
    arcs: [
      {
        id: "arc-p6-vikramashila-bagan",
        kind: "pilgrimage",
        lenses: ["beliefs", "craft"],
        from: ["Vikramashila, Bihar", [87.2867, 25.3244]],
        to: ["Bagan, Irrawaddy", [94.86, 21.17]],
        label: "Pala Terracotta Plaques & Bagan Stupa Designs",
        summary:
          "Cruciform brick temple plans and stamped terracotta votive plaques spread eastward from Pala Bihar into eleventh-century Bagan and Pyu-Burmese ateliers.",
        dossierSlug: "bagan-irrawaddy-1100",
      },
      {
        id: "arc-p6-vikramashila-tibet",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Vikramashila Monastery", [87.2867, 25.3244]],
        to: ["Tholing / Guge, Tibet", [79.8, 31.48]],
        label: "Atiśa's 1040 CE Himalayan Manuscript Crossing",
        summary:
          "Tibetan lotsawa translators worked alongside Atiśa and later Indian pandits to build the Kangyur and Tengyur canons.",
      },
    ],
    beacons: [
      {
        id: "b-vikramashila-atisa-pala-1040",
        title: "Vikramashila & Atiśa Dīpaṃkara (1040)",
        placeLabel: "Antichak (Bihar), India",
        hook: "Ganges Buddhist university training Sriwijayan and Tibetan translators long before twelfth-century raids.",
        lenses: ["beliefs", "voices", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "pala-empire",
    rulers: [
      {
        id: "r-vikrama-mahipala",
        name: "Mahipala I of Pala",
        role: "Restorer of Pala Bengal & Bihar",
        reignLabel: "r. c. 988–1038 CE",
        startYear: 988,
        endYear: 1038,
        highlight: true,
        blurb:
          "Rebuilt Pala power across eastern India and sponsored manuscript illumination at Nalanda and Vikramashila.",
      },
      {
        id: "r-vikrama-atisa",
        name: "Atiśa Dīpaṃkara Śrījñāna",
        role: "Senior Scholar of Vikramashila",
        reignLabel: "982–1054 CE",
        startYear: 982,
        endYear: 1054,
        parentIds: ["r-vikrama-mahipala"],
        edgeKind: "predecessor",
        qid: "Q320150",
        blurb:
          "Born in Bikrampur (Bengal), studied twelve years in Suvarnadvipa (Sumatra), taught at Vikramashila, and reformed Tibetan Buddhism in 1042 CE.",
      },
    ],
    contemporaries: [
      {
        name: "Al-Biruni",
        role: "Polymath & Indologist",
        place: "Ghazna / Punjab",
        region: "central-asia-steppe",
        birthYear: 973,
        deathYear: 1048,
        qid: "Q11826",
        blurb:
          "Studied Sanskrit astronomy and metrology in northwestern India during Atiśa's lifetime at Vikramashila.",
      },
      {
        name: "Sei Shōnagon",
        role: "Court Diarist & Writer",
        place: "Heian-kyō (Kyoto)",
        region: "east-asia",
        birthYear: 966,
        deathYear: 1025,
        qid: "Q233900",
        blurb:
          "Completed The Pillow Book at Japan's imperial court just as Atiśa sailed to Sumatra and Vikramashila flourished.",
      },
    ],
    entities: [
      {
        slug: "vikramashila-mahavihara",
        qid: "Q1634624",
        wpTitle: "Vikramashila",
        kind: "artifact",
        facet: "beliefs",
        name: "Vikramashila Mahavihara",
        subtitle: "Cruciform brick monastery-university near Bhagalpur",
        dateLabel: "c. 800–1200 CE",
        shortBlurb:
          "Featured a massive two-story terraced stupa faced with terracotta reliefs of birds, sages, and divinities inside a gated monastic quadrangle.",
        longBlurb:
          "Protected a vast palm-leaf collection of Mahayana, Vajrayana, logic, and medical works.",
        coords: [87.2867, 25.3244],
        facts: [["Patron", "Dharmapala of the Pala Dynasty"]],
        relatedSlugs: ["atisa-dipamkara", "naropa-abbot"],
      },
      {
        slug: "atisa-dipamkara",
        qid: "Q320150",
        wpTitle: "Atiśa",
        kind: "person",
        facet: "voices",
        name: "Atiśa Dīpaṃkara Śrījñāna",
        subtitle: "Bengali scholar-traveler connecting Bengal, Sumatra & Tibet",
        dateLabel: "982–1054 CE",
        shortBlurb:
          "Synthesized Indian Buddhist schools into his 68-verse Bodhipathapradīpa ('Lamp for the Path'), co-translating dozens of treatises with Rinchen Zangpo and Dromtön.",
        longBlurb: "Died at Nyethang near Lhasa in 1054 CE after founding Tibet's Kadampa school.",
        coords: [90.85, 29.52],
        facts: [["Key Text", "Bodhipathapradīpa (1042 CE)"]],
        relatedSlugs: ["vikramashila-mahavihara", "naropa-abbot"],
      },
      {
        slug: "naropa-abbot",
        qid: "Q203060",
        wpTitle: "Naropa",
        kind: "person",
        facet: "craft",
        name: "Nāropa of Vikramashila & Nalanda",
        subtitle: "North-gate defender and tantric master",
        dateLabel: "c. 1016–1100 CE",
        shortBlurb:
          "Served as one of Vikramashila's six scholarly 'gatekeepers' and transmitted the Six Dharmas of Naropa directly to Tibetan translator Marpa.",
        longBlurb:
          "Academic rigor at Pullahari and Vikramashila anchored lineages carried back across the Himalayas.",
        coords: [85.44, 25.13],
        facts: [["Disciple", "Marpa Lotsawa (Kagyu lineage)"]],
        relatedSlugs: ["vikramashila-mahavihara", "atisa-dipamkara"],
      },
    ],
  },
  {
    slug: "kashmir-kalhana-lal-ded-1148",
    kind: "place",
    title: "Kashmir's Synthesis: Kalhana's Chronicle & Lal Ded's Verse (1148)",
    subtitle:
      "Unsparing twelfth-century Sanskirt historiography of corrupt kings, devastating famines, and ecstatic Kashmiri vakhs",
    eraLabel: "Lohara & Early Sultanate Kashmir · 1000–1392 CE",
    focalYear: 1148,
    yearSpan: [1000, 1380],
    region: "south-asia",
    coords: [74.7973, 34.0837],
    zoom: 4.4,
    primaryQid: "Q1397476",
    wpTitle: "Kalhana",
    headline:
      "Writing in Kashmir in 1148 CE without flattery for patrons, Kalhana declared a true historian 'must remain free from love or hatred like a judge'—documenting tax extortion, dam engineering, and court assassinations.",
    paragraphs: [
      "Ringed by high Himalayan passes that nurtured centuries of Sanskrit aesthetics, Shaiva philosophy, and water engineering, Kashmir produced an extraordinary trio of voices across three centuries. Earlier around 1000 CE, philosopher Abhinavagupta synthesized dramatic theory (rasa), memory, and Kashmir Shaivism; in 1148–1149 CE, chronicler Kalhana completed the 7,826-verse Rajatarangini ('River of Kings'), checking copper-plate land grants, inscriptions, and coin hoards to expose hoarding nobles and grain price collapses during winter famines.",
      "Two centuries later, mystic poetess Lalleshwari ('Lal Ded', c. 1320–1392 CE) rejected both Brahminical caste exclusion and rigid ritualism in jagged, vernacular Kashmiri vakhs—short four-line poems still sung today across Hindu and Muslim households in the Valley.",
    ],
    watchFor: [
      "Compare Kalhana's source-critical methodology in 1148 CE with Anna Komnene's Alexiad finished the exact same year in Constantinople.",
      "Strip away nineteenth-century colonial commentary on the Rajatarangini to notice Kalhana's own vivid economic data on grain prices and Suyya's irrigation canals.",
    ],
    arcs: [
      {
        id: "arc-p6-kashmir-komnene",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Srinagar, Kashmir", [74.7973, 34.0837]],
        to: ["Constantinople", [28.9572, 41.0197]],
        label: "1148 CE Parallel Masterworks of Critical History",
        summary:
          "By coincidence across Eurasia, Kalhana finished Kashmir's Rajatarangini in Sanskrit verse in 1148–49 CE just as Anna Komnene completed the Alexiad in Attic Greek.",
        dossierSlug: "komnene-pantokrator-byzantium-1140",
      },
      {
        id: "arc-p6-kashmir-hangzhou",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Kashmir Valley", [74.7973, 34.0837]],
        to: ["Hangzhou, Song China", [120.15, 30.27]],
        label: "Paper Manuscripts & Urban Verse Traditions",
        summary:
          "Birch-bark and Central Asian rag paper carried Sanskrit aesthetics north and east while Song woodblock presses democratized verse in Hangzhou.",
        dossierSlug: "hangzhou-song-printing-1200",
      },
    ],
    beacons: [
      {
        id: "b-kashmir-kalhana-lal-ded-1148",
        title: "Kalhana's Rajatarangini & Lal Ded (1148)",
        placeLabel: "Srinagar, Kashmir",
        hook: "A landmark 1148 CE critical history citing copper charters and coin hoards alongside Abhinavagupta and Lal Ded.",
        lenses: ["voices", "beliefs", "craft"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "lohara-dynasty",
    rulers: [
      {
        id: "r-kashmir-harsha",
        name: "King Harsha of Kashmir",
        role: "Lohara Monarch",
        reignLabel: "r. 1089–1101 CE",
        startYear: 1089,
        endYear: 1101,
        qid: "Q13025951",
        highlight: true,
        blurb:
          "Patron of musicians and Sanskrit poetry who ended his reign pillaging temple treasures to pay heavy mercenaries—a tragedy traced intimately in Kalhana's chronicle.",
      },
      {
        id: "r-kashmir-jayasimha",
        name: "King Jayasimha of Lohara",
        role: "Ruler During Kalhana's Chronicle",
        reignLabel: "r. 1128–1155 CE",
        startYear: 1128,
        endYear: 1155,
        parentIds: ["r-kashmir-harsha"],
        edgeKind: "predecessor",
        blurb:
          "Stabilized Kashmir after feuds among damara landed barons; served as the reigning monarch when Kalhana composed Book VIII.",
      },
    ],
    contemporaries: [
      {
        name: "Abhinavagupta",
        role: "Kashmir Shaiva Philosopher & Aesthetician",
        place: "Srinagar",
        region: "south-asia",
        birthYear: 950,
        deathYear: 1016,
        qid: "Q320619",
        blurb:
          "Earlier valley polymath whose Tantraloka and Abhinavabharati transformed Indian poetics of rasa.",
      },
      {
        name: "Anna Komnene",
        role: "Byzantine Princess & Historian",
        place: "Constantinople",
        region: "europe",
        birthYear: 1083,
        deathYear: 1153,
        qid: "Q179284",
        blurb:
          "Completed the Alexiad in Constantinople at the exact moment Kalhana finished the Rajatarangini in Srinagar.",
      },
    ],
    entities: [
      {
        slug: "kalhana-chronicler",
        qid: "Q1397476",
        wpTitle: "Kalhana",
        kind: "person",
        facet: "voices",
        name: "Kalhana Pandit",
        subtitle: "Kashmiri poet-historian and son of minister Canpaka",
        dateLabel: "fl. 1148–1150 CE",
        shortBlurb:
          "Audited older chronicles, royal grants, and temple inscriptions to write an unflinching critique of factional violence, taxes, and famine.",
        longBlurb:
          "Even when covering his own patron Jayasimha's era, Kalhana recorded treacherous politics without sycophancy.",
        coords: [74.7973, 34.0837],
        facts: [["Ethic", "'A judge without partiality between friend and foe'"]],
        relatedSlugs: ["rajatarangini-chronicle", "lalleshwari-vakhs"],
      },
      {
        slug: "rajatarangini-chronicle",
        qid: "Q1761336",
        wpTitle: "Rajatarangini",
        kind: "work",
        facet: "rulers",
        name: "Rajatarangini ('River of Kings')",
        subtitle: "Eight-cantos Sanskrit history of Kashmir",
        dateLabel: "1148–1149 CE",
        shortBlurb:
          "Logs floods, Suyya's ninth-century Jhelum river dredging, coinage debasement, and Queen Didda's regency across millennia.",
        longBlurb:
          "Became the flagship model for later Persian and Sanskrit regional chronicles of Kashmir (Jonaraja, Srivara).",
        coords: [74.7973, 34.0837],
        facts: [["Length", "7,826 Sanskrit śloka verses in 8 books"]],
        relatedSlugs: ["kalhana-chronicler", "lalleshwari-vakhs"],
      },
      {
        slug: "lalleshwari-vakhs",
        qid: "Q2667861",
        wpTitle: "Lalleshwari",
        kind: "person",
        facet: "beliefs",
        name: "Lalleshwari (Lal Ded)",
        subtitle: "Kashmiri vernacular poet-mystic",
        dateLabel: "c. 1320–1392 CE",
        shortBlurb:
          "Left an abusive household to wander singing pointed Kashmiri vakhs rejecting idol-pride, caste fences, and empty fasting.",
        longBlurb:
          "Profoundly shaped Nund Rishi (Sheikh Noor-ud-din) and Kashmir's shared spiritual vernacular.",
        coords: [74.93, 34.0],
        facts: [["Language", "Old Kashmiri vakh quatrains"]],
        relatedSlugs: ["kalhana-chronicler", "rajatarangini-chronicle"],
      },
    ],
  },
  {
    slug: "sima-qian-ban-zhao-han-91bce",
    kind: "place",
    title: "Chang'an: Sima Qian's Shiji & Ban Zhao's Han Annals (91 BCE)",
    subtitle:
      "The castrated Grand Astrologer who chose history over suicide, and East Asia's first named female imperial historian",
    eraLabel: "Han Empire · 140 BCE–116 CE",
    focalYear: -91,
    yearSpan: [-140, 116],
    region: "east-asia",
    coords: [108.954, 34.265],
    zoom: 4.1,
    primaryQid: "Q9372",
    wpTitle: "Sima Qian",
    headline:
      "Enduring court castration so he could finish his 526,000-character Shiji, Sima Qian invented a universal history tracking astronomy, salt monopolies, assassins, and steppe rivals—completed for the Later Han by Ban Zhao.",
    paragraphs: [
      "In 99 BCE, after defending defeated general Li Ling before Emperor Wu of Han, court astronomer and Grand Historian Sima Qian faced execution unless he paid an impossible fine or submitted to castration. As he explained in his searing Letter to Ren An, suicide would vanish like a hair off nine oxen; enduring humiliation let him finish the Shiji ('Records of the Grand Historian'), interleaving imperial annals with biographies of merchants, upright officials, Xiongnu chanyus, and economic treatises on grain hoarding and iron.",
      "Over a century later, Ban Zhao (c. 45–116 CE)—China's first known female historian—completed the Book of Han ('Hanshu') begun by her father Ban Biao and brother Ban Gu after Ban Gu died in prison. Advising Empress Dowager Deng and lecturing in the Dongguan library, she navigated imperial court constraints by publishing astronomy supplements alongside her controversial Lessons for Women ('Nüjie').",
    ],
    watchFor: [
      "Read Sima Qian's Letter to Ren An alongside Ban Zhao's Eastward Journey prose-poem inside Chang'an's library tradition.",
      "Follow how the Shiji documented both Zhang Qian's western expeditions and the Xiongnu Treaty system honestly.",
    ],
    arcs: [
      {
        id: "arc-p6-simaqian-silkroad",
        kind: "script",
        lenses: ["voices", "routes"],
        from: ["Chang'an (Xi'an)", [108.954, 34.265]],
        to: ["Hexi Corridor", [100.45, 38.93]],
        label: "Shiji Chapter 123: Zhang Qian's Dayuan Reports",
        summary:
          "Everything modern historians know of Zhang Qian's epic Central Asian journey survives because Sima Qian interviewed returning envoys and preserved their reports in Shiji Chapter 123.",
        dossierSlug: "changan-silk-road-126bce",
      },
      {
        id: "arc-p6-simaqian-meroe",
        kind: "craft",
        lenses: ["voices", "peoples"],
        from: ["Han Chang'an", [108.954, 34.265]],
        to: ["Meroe, Kush", [33.74, 16.93]],
        label: "Independent First-Century Scripts & Royal Annals",
        summary:
          "As Sima Qian refined brush-and-bamboo-slip historical prose, Kushite scribes along the Nile carved Meroitic cursive monuments still awaiting full grammatical decipherment.",
        dossierSlug: "meroe-kush-25bce",
      },
    ],
    beacons: [
      {
        id: "b-sima-qian-ban-zhao-han-91bce",
        title: "Sima Qian & Ban Zhao at Han Chang'an (91 BCE)",
        placeLabel: "Chang'an (Xi'an), China",
        hook: "How Sima Qian's sacrifice created China's universal Shiji and Ban Zhao completed the Book of Han.",
        lenses: ["voices", "peoples", "craft"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "han-dynasty",
    rulers: [
      {
        id: "r-han-emperor-wu",
        name: "Emperor Wu of Han",
        role: "Western Han Emperor",
        reignLabel: "r. 141–87 BCE",
        startYear: -141,
        endYear: -87,
        qid: "Q7214",
        highlight: true,
        blurb:
          "Expanded Han frontiers to Fergana and Korea, monopolized iron and salt, and sentenced Sima Qian after the 99 BCE Li Ling affair.",
      },
      {
        id: "r-han-empress-deng",
        name: "Empress Dowager Deng Sui",
        role: "Regent Patron of Ban Zhao",
        reignLabel: "81–121 CE (Regent 106–121)",
        startYear: 81,
        endYear: 121,
        parentIds: ["r-han-emperor-wu"],
        edgeKind: "predecessor",
        qid: "Q1269254",
        blurb:
          "Recruited Ban Zhao to instruct court women in astronomy, mathematics, and classics and relied on her counsel on relief budgets.",
      },
    ],
    contemporaries: [
      {
        name: "Poseidonius",
        role: "Stoic Polymath & Historian",
        place: "Rhodes",
        region: "europe",
        birthYear: -135,
        deathYear: -51,
        qid: "Q190368",
        blurb:
          "Compiled Mediterranean ethnography, tidal physics, and universal history on Rhodes in the exact decades Sima Qian wrote the Shiji.",
      },
      {
        name: "Plutarch",
        role: "Biographer & Priest",
        place: "Chaeronea / Delphi",
        region: "europe",
        birthYear: 46,
        deathYear: 119,
        qid: "Q41523",
        blurb:
          "Drafted Parallel Lives in Boeotia during the exact years Ban Zhao finished the astronomical and economic chapters of the Book of Han.",
      },
    ],
    entities: [
      {
        slug: "sima-qian",
        qid: "Q9372",
        wpTitle: "Sima Qian",
        kind: "person",
        facet: "voices",
        name: "Sima Qian",
        subtitle: "Taishi Gong (Grand Historian) of Western Han",
        dateLabel: "c. 145–86 BCE",
        shortBlurb:
          "Chose the 'palace punishment' of castration over honorable suicide in 98 BCE so he could finish his 130-chapter historical work.",
        longBlurb:
          "Included chapters on wandering knights, merchants, diviners, astrologers, and foreign frontiers alongside emperors.",
        coords: [108.954, 34.265],
        facts: [["Work", "Shiji (130 chapters, c. 91 BCE)"]],
        relatedSlugs: ["shiji-records", "ban-zhao"],
      },
      {
        slug: "shiji-records",
        qid: "Q272530",
        wpTitle: "Shiji",
        kind: "work",
        facet: "rulers",
        name: "Shiji (Records of the Grand Historian)",
        subtitle: "Foundational universal history of East Asia",
        dateLabel: "Completed c. 91 BCE",
        shortBlurb:
          "Covers 2,500 years in five interlocking forms: Basic Annals, Chronological Tables, Eight Treatises, Hereditary Houses, and Liezhuan Biographies.",
        longBlurb:
          "Pioneered economic historiography in the 'Treatise on the Balanced Standard' analyzing Han inflation, coins, and grain pricing.",
        coords: [108.954, 34.265],
        facts: [["Length", "~526,500 classical Chinese characters"]],
        relatedSlugs: ["sima-qian", "ban-zhao"],
      },
      {
        slug: "ban-zhao",
        qid: "Q177081",
        wpTitle: "Ban Zhao",
        kind: "person",
        facet: "daily-life",
        name: "Ban Zhao (Cao Dagu)",
        subtitle: "Imperial scholar & co-author of the Book of Han",
        dateLabel: "c. 45–116 CE",
        shortBlurb:
          "Compiled the Eight Chronological Tables and Astronomy Treatise of the Hanshu while lecturing aristocrats inside Luoyang's Dongguan archive.",
        longBlurb:
          "Argued girls needed formal literary education as much as boys, even while navigating Han patriarchal expectations.",
        coords: [112.45, 34.62],
        facts: [["Office", "Imperial Scholar of the Dongguan Library"]],
        relatedSlugs: ["sima-qian", "shiji-records"],
      },
    ],
  },
  {
    slug: "silla-gyeongju-seondeok-640",
    kind: "place",
    title: "Silla Gyeongju & Queen Seondeok: Star Tower & Roman Glass (640)",
    subtitle:
      "Korea's first reigning queen building Cheomseongdae Observatory amid gold-crowned tombs packed with Silk Road glass",
    eraLabel: "Three Kingdoms Silla · 500–774 CE",
    focalYear: 640,
    yearSpan: [550, 751],
    region: "east-asia",
    coords: [129.219, 35.8347],
    zoom: 4.4,
    primaryQid: "Q485131",
    wpTitle: "Queen Seondeok of Silla",
    headline:
      "In 632 CE Silla crowned its first ruling queen, Seondeok, whose Gyeongju court erected East Asia's oldest standing granite star observatory while royal tombs filled with Roman-Persian glass vessels.",
    paragraphs: [
      "Protected in a mountain basin on Korea's southeastern tip, the kingdom of Silla maintained an exceptional bone-rank hereditary order that crowned three queens regnant in their own right—starting with Queen Seondeok (r. 632–647 CE). Navigating precarious wars against Baekje and Goguryeo, Seondeok reorganized agricultural relief, patronized massive Bunhwangsa masonry pagodas, and dispatched scholar-diplomat Kim Chunchu to forge the Tang alliance that unified most of the peninsula.",
      "Still standing on the Gyeongju plain today is Seondeok's Cheomseongdae: a sleek bottle-shaped tower built of 362 cut granite blocks calibrated with solar and lunar calendar numbers. Meanwhile, nearby wooden-chambered earthen tumuli yielded filigree gold crowns, jade magatama, and cobalt-blue Mediterranean and Sasanian glass goblets hauled across the steppe and Yellow Sea.",
    ],
    watchFor: [
      "Read Hyecho's 727 CE pilgrimage diary ('Memoir of the Pilgrimage to the Five Kingdoms of India') showing Silla monks crossing Central Asia to Kashmir and Bihar.",
      "Compare Gyeongju's star-tower geometry with simultaneous Mayan astronomical staircases at Palenque.",
    ],
    arcs: [
      {
        id: "arc-p6-silla-panjikent",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Gyeongju, Silla", [129.219, 35.8347]],
        to: ["Panjikent, Sogdia", [67.61, 39.5]],
        label: "Gold Crowns & Mediterranean Glass Along the Steppe Rim",
        summary:
          "Sogdian traders and Bohai-Manchurian relays carried cobalt glass vessels, gilt-bronze ewers, and inlaid agate daggers from Persia and Byzantium into Silla royal tombs.",
        dossierSlug: "panjikent-sogdian-merchants-680",
      },
      {
        id: "arc-p6-silla-palenque",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Cheomseongdae, Gyeongju", [129.219, 35.8347]],
        to: ["Palenque, Maya", [-92.04, 17.48]],
        label: "Seventh-Century Horizon & Solstice Observatories",
        summary:
          "On opposite sides of the Pacific, Silla astronomers mounted Cheomseongdae's granite ring while Maya scribes recorded Venus tables on Palenque piers.",
        dossierSlug: "palenque-maya-science-680",
      },
    ],
    beacons: [
      {
        id: "b-silla-gyeongju-seondeok-640",
        title: "Queen Seondeok & Cheomseongdae (640 CE)",
        placeLabel: "Gyeongju, South Korea",
        hook: "East Asia's oldest standing stone observatory built under Silla's first queen regnant amid Silk Road gold tombs.",
        lenses: ["craft", "peoples", "routes"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "silla",
    rulers: [
      {
        id: "r-silla-seondeok",
        name: "Queen Seondeok of Silla",
        role: "Sovereign (Seonggol Rank)",
        reignLabel: "r. 632–647 CE",
        startYear: 632,
        endYear: 647,
        qid: "Q485131",
        highlight: true,
        blurb:
          "Built Cheomseongdae and Hwangnyongsa Nine-Story Pagoda, survived Bidam's rebellion against female rule, and launched Silla's Tang diplomatic pivot.",
      },
      {
        id: "r-silla-jindeok",
        name: "Queen Jindeok of Silla",
        role: "Second Queen Regnant of Silla",
        reignLabel: "r. 647–654 CE",
        startYear: 647,
        endYear: 654,
        parentIds: ["r-silla-seondeok"],
        edgeKind: "sibling",
        qid: "Q484546",
        blurb:
          "Adopted Tang administrative calendar dates, silk-woven diplomatic poetry, and military coordination leading toward peninsular unification.",
      },
    ],
    contemporaries: [
      {
        name: "Kim Yushin",
        role: "Silla General (Hwarang Commander)",
        place: "Gyeongju",
        region: "east-asia",
        birthYear: 595,
        deathYear: 673,
        qid: "Q483179",
        blurb:
          "Led Silla cavalry campaigns defending Queen Seondeok's throne and later unifying the Three Kingdoms.",
      },
      {
        name: "Brahmagupta",
        role: "Mathematician & Astronomer",
        place: "Bhillamala (Rajasthan)",
        region: "south-asia",
        birthYear: 598,
        deathYear: 668,
        qid: "Q202943",
        blurb:
          "Formulated arithmetic rules for zero and cyclic quadrilaterals in western India while Cheomseongdae rose in Gyeongju.",
      },
    ],
    entities: [
      {
        slug: "queen-seondeok",
        qid: "Q485131",
        wpTitle: "Queen Seondeok of Silla",
        kind: "person",
        facet: "rulers",
        name: "Queen Seondeok (Deokman)",
        subtitle: "27th monarch & first reigning queen of Silla",
        dateLabel: "r. 632–647 CE",
        shortBlurb:
          "Ruled through an acute diplomatic encirclement, fostering astronomical engineering, Buddhist translation, and alliance with Kim Chunchu.",
        longBlurb:
          "Profiled in both the twelfth-century Samguk Sagi and thirteenth-century Samguk Yusa folktales.",
        coords: [129.219, 35.8347],
        facts: [["Title", "Silla's first reigning queen (Seonggol class)"]],
        relatedSlugs: ["cheomseongdae-observatory", "bulguksa-temple"],
      },
      {
        slug: "cheomseongdae-observatory",
        qid: "Q562765",
        wpTitle: "Cheomseongdae",
        kind: "artifact",
        facet: "craft",
        name: "Cheomseongdae Star Observatory",
        subtitle: "27-course cylindrical granite tower in Gyeongju",
        dateLabel: "Built c. 632–647 CE",
        shortBlurb:
          "Uses 362 granite stones in 27 horizontal courses above a square base, aligned for agricultural forecasting and royal astrology.",
        longBlurb:
          "Survived earthquakes and invasions intact as East Asia's oldest extant masonry observatory.",
        coords: [129.219, 35.8347],
        facts: [["Height", "9.17 meters of dressed granite"]],
        relatedSlugs: ["queen-seondeok", "bulguksa-temple"],
      },
      {
        slug: "bulguksa-temple",
        qid: "Q408318",
        wpTitle: "Bulguksa",
        kind: "artifact",
        facet: "beliefs",
        name: "Bulguksa & Seokguram Complex",
        subtitle: "Unified Silla granite terrace monastery",
        dateLabel: "c. 528–774 CE",
        shortBlurb:
          "Combines interlocked seismic granite stairways with Dabotap pagoda and the earliest dated surviving woodblock dharani scroll found at Seokgatap.",
        longBlurb:
          "Reveals world-class eighth-century Korean stone joinery and early movable/woodblock Buddhist print culture.",
        coords: [129.332, 35.79],
        facts: [["Print Relic", "Pure Light Dharani Sutra (pre-751 CE)"]],
        relatedSlugs: ["queen-seondeok", "cheomseongdae-observatory"],
      },
    ],
  },
  {
    slug: "an-lushan-du-fu-tang-755",
    kind: "place",
    title: "755 An Lushan Rebellion: Tang Shattered & Du Fu's Witness (755)",
    subtitle:
      "Multi-ethnic frontier mutiny, Yang Guifei's execution at Mawei, and Du Fu's jagged eyewitness verse amid refugee roads",
    eraLabel: "High & Mid-Tang Transition · 755–763 CE",
    focalYear: 755,
    yearSpan: [755, 763],
    region: "east-asia",
    coords: [115.6189, 34.3831],
    zoom: 4.1,
    primaryQid: "Q253774",
    wpTitle: "An Lushan rebellion",
    headline:
      "In 755 CE, Sogdian-Turkic general An Lushan marched three frontier armies down from Fanyang onto Luoyang and Chang'an—tearing open the golden Tang dynasty and turning poet Du Fu into wartime conscience.",
    paragraphs: [
      "Mid-eighth-century Tang China depended on professionalized frontier military governors (jiedushi) such as An Lushan, born of Sogdian-Turkic parentage and commanding nearly a third of imperial troops in the northeast. After court rivalries erupted with chief minister Yang Guozhong, An Lushan rebelled in late 755 CE, capturing Luoyang, proclaiming the Great Yan dynasty, and forcing Emperor Xuanzong to flee Chang'an—where mutinous imperial guards forced the hanging of royal consort Yang Guifei at Mawei Relay.",
      "Eight years of civil war, Yellow River grain blockades, and desperate sieges like Suiyang broke Tang central tax registers by millions of registered households. Walking displaced roads in 757–759 CE, poet Du Fu captured the cost in dry, unsentimental vignettes: old men seized at dusk by conscription officers, refugees gnawing tree bark beside dead nobles, and spring blossoms blooming over ruined capitals.",
    ],
    watchFor: [
      "Read Du Fu's 'Spring Prospect' (757) and 'The Recruiting Officer of Xin'an' against official Tang court memorials.",
      "Compare Chang'an just before the mutiny (750 CE) with Tibet's capture of Chang'an in 763 CE once Tang pulled frontier armies inward.",
    ],
    arcs: [
      {
        id: "arc-p6-anlushan-changan",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Suiyang & Luoyang", [115.6189, 34.3831]],
        to: ["Chang'an", [108.95, 34.26]],
        label: "755–756 CE Rebels March Across the Central Plain",
        summary:
          "Frontier legions breached Tong Pass, driving Emperor Xuanzong toward Sichuan and leaving Chang'an sacked across shifting occupations.",
        dossierSlug: "changan-sogdiana-750",
      },
      {
        id: "arc-p6-anlushan-tibet",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: ["Chang'an Frontier", [108.95, 34.26]],
        to: ["Lhasa & Hexi", [91.14, 29.65]],
        label: "Tang Frontier Vacuum & Tibetan Occupation of Hexi and Chang'an (763)",
        summary:
          "To crush the rebellion, Tang withdrew western garrisons from Dunhuang and Qinghai—allowing Trisong Detsen's Tibetan armies to occupy the Hexi Corridor and briefly enter Chang'an in 763 CE.",
        dossierSlug: "tibetan-empire-samye-780",
      },
    ],
    beacons: [
      {
        id: "b-an-lushan-du-fu-tang-755",
        title: "An Lushan Mutiny & Du Fu's War Verse (755)",
        placeLabel: "Luoyang & Suiyang, China",
        hook: "How frontier rebellion shattered High Tang prosperity, tracked in Du Fu's unsparing poems of conscripts and ruins.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "tang-dynasty",
    rulers: [
      {
        id: "r-tang-xuanzong-p6",
        name: "Emperor Xuanzong of Tang",
        role: "High Tang Monarch",
        reignLabel: "r. 712–756 CE",
        startYear: 712,
        endYear: 756,
        qid: "Q7262",
        highlight: true,
        blurb:
          "Presided over Chang'an's cosmopolitan peak before fleeing to Chengdu in 756 CE when An Lushan's frontier armies broke Tong Pass.",
      },
      {
        id: "r-tang-suzong-p6",
        name: "Emperor Suzong of Tang",
        role: "Wartime Counter-Emperor",
        reignLabel: "r. 756–762 CE",
        startYear: 756,
        endYear: 762,
        parentIds: ["r-tang-xuanzong-p6"],
        edgeKind: "parent",
        qid: "Q7263",
        blurb:
          "Seized the imperial mandate at Lingwu and allied with Uyghur cavalry to recapture Chang'an and Luoyang at high economic cost.",
      },
    ],
    contemporaries: [
      {
        name: "Yang Guifei",
        role: "Imperial Consort",
        place: "Chang'an / Mawei",
        region: "east-asia",
        birthYear: 719,
        deathYear: 756,
        qid: "Q298046",
        blurb:
          "Blamed by mutinous soldiers at Mawei Slope in 756 CE and strangled before the retreating court crossed the Qinling mountains.",
      },
      {
        name: "Li Bai",
        role: "Tang Poet",
        place: "Jiujiang / Anhui",
        region: "east-asia",
        birthYear: 701,
        deathYear: 762,
        qid: "Q7071",
        blurb:
          "Imprisoned briefly after joining Prince Lin's doomed wartime navy on the Yangtze before receiving amnesty in 759 CE.",
      },
    ],
    entities: [
      {
        slug: "an-lushan-rebellion",
        qid: "Q253774",
        wpTitle: "An Lushan rebellion",
        kind: "event",
        facet: "conflict",
        name: "The An Lushan Rebellion (755–763 CE)",
        subtitle: "Frontier jiedushi civil war reshuffling Tang power",
        dateLabel: "755–763 CE",
        shortBlurb:
          "Forced Tang China to rely on regional warlords, double-tax fiscal reforms, and Uyghur cavalry loans after census collapse.",
        longBlurb:
          "Started under An Lushan (assassinated 757) and carried on under Shi Siming until 763 CE.",
        coords: [115.6189, 34.3831],
        facts: [["Span", "755–763 CE across northern China"]],
        relatedSlugs: ["du-fu-poet", "siege-of-suiyang"],
      },
      {
        slug: "du-fu-poet",
        qid: "Q33772",
        wpTitle: "Du Fu",
        kind: "person",
        facet: "voices",
        name: "Du Fu ('Poet-Historian')",
        subtitle: "Refugee civil official & wartime witness",
        dateLabel: "712–770 CE",
        shortBlurb:
          "Captured rebel-occupied Chang'an, forced conscription, and Sichuan boat-exile in over 1,400 formal poems revered as poetic history.",
        longBlurb:
          "His 'Three Officials' and 'Three Partings' record ordinary villagers torn between loyalty and starvation.",
        coords: [108.95, 34.26],
        facts: [["Title", "Shishi ('Poet-Historian')"]],
        relatedSlugs: ["an-lushan-rebellion", "siege-of-suiyang"],
      },
      {
        slug: "siege-of-suiyang",
        qid: "Q4872459",
        wpTitle: "Siege of Suiyang",
        kind: "event",
        facet: "earth",
        name: "Siege of Suiyang (757 CE)",
        subtitle: "Canal chokepoint famine siege in Henan",
        dateLabel: "Jan–Oct 757 CE",
        shortBlurb:
          "Tang defenders under Zhang Xun and Xu Yuan held the Bian Canal road into southern rice provinces during ten months of catastrophic siege cannibalism.",
        longBlurb:
          "Sparked centuries of fierce moral debate among Chinese writers over state loyalty versus human atrocity.",
        coords: [115.6189, 34.3831],
        facts: [["Commander", "Zhang Xun & Xu Yuan (757 CE)"]],
        relatedSlugs: ["an-lushan-rebellion", "du-fu-poet"],
      },
    ],
  },
  {
    slug: "xiongnu-modu-steppe-198bce",
    kind: "place",
    title: "Xiongnu & Modu Chanyu: Steppe Confederacy & Noin-Ula (198 BCE)",
    subtitle:
      "How nomadic mounted bowmen forced Han emperors into Heqin silk treaties and buried Bactrian woolens in frozen Mongolian tombs",
    eraLabel: "Xiongnu Confederacy · 209 BCE–91 CE",
    focalYear: -198,
    yearSpan: [-209, -120],
    region: "central-asia-steppe",
    coords: [105.0, 48.0],
    zoom: 4.0,
    primaryQid: "Q188836",
    wpTitle: "Xiongnu",
    headline:
      "Encircling Han Emperor Gaozu at Baideng in 200 BCE, Modu Chanyu compelled China's first unified dynasty to sign the Heqin parity pact—while Noin-Ula tombs reveal Greek, Han, and steppe fabrics sewn side by side.",
    paragraphs: [
      "Unifying pastoral clans across Mongolia, southern Siberia, and the Altai in 209 BCE through decimal military units and whistling signaling arrows, Modu Chanyu created Eurasia's first recorded imperial steppe confederacy. When Han founder Liu Bang marched north into Shanxi snowstorms in 200 BCE, Xiongnu cavalry pinned him at Baideng for seven days until court advisor Chen Ping negotiated the Heqin agreement—sending Han silk bales, wine, millet, and imperial brides north to buy peace.",
      "Archaeology confirms how far Xiongnu aristocratic networks reached far beyond Han borders. In the pine-covered valleys of Noin-Ula in northern Mongolia, deep wooden-chambered kurgans excavated in 1924 and in 2006–2012 yielded Chinese Han lacquerware dated by inscription to 2 BCE alongside wool tapestries embroidered with Hellenistic-Bactrian warriors and Kazakh silver horse trappings.",
    ],
    watchFor: [
      "Read Modu Chanyu's blunt 192 BCE diplomatic letter to Empress Dowager Lü preserved in both Shiji 110 and the Book of Han.",
      "Trace how silk sent as Heqin diplomatic payments entered Central Asian trade before Zhang Qian even left Chang'an.",
    ],
    arcs: [
      {
        id: "arc-p6-xiongnu-changan",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Orkhon & Noin-Ula Steppe", [105.0, 48.0]],
        to: ["Chang'an", [108.95, 34.26]],
        label: "198 BCE Heqin Parity Treaties & Silk Flows",
        summary:
          "Heqin shipments turned silk, grain, and iron tools into an official nomadic-imperial economic circuit across the Ordos frontier until Emperor Wu broke the truce after 133 BCE.",
        dossierSlug: "changan-silk-road-126bce",
      },
      {
        id: "arc-p6-xiongnu-alexandria",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Mongolian Steppe", [105.0, 48.0]],
        to: ["Bactria & Hellenistic Ports", [66.89, 36.75]],
        label: "Greco-Bactrian Textiles in Xiongnu Princely Burials",
        summary:
          "Woven Bactrian woolens matching Hellenistic Gandhara-Oxus iconography traveled thousands of kilometers to furnish Noin-Ula's royal grave chambers.",
      },
    ],
    beacons: [
      {
        id: "b-xiongnu-modu-steppe-198bce",
        title: "Xiongnu Confederacy & Noin-Ula (198 BCE)",
        placeLabel: "Töv Province, Mongolia",
        hook: "Mounted bowmen who imposed parity silk treaties on the early Han and traded from Chang'an to Greco-Bactria.",
        lenses: ["peoples", "routes", "shocks"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "xiongnu",
    rulers: [
      {
        id: "r-xiongnu-touman",
        name: "Touman Chanyu",
        role: "Early Xiongnu Ruler",
        reignLabel: "c. 220–209 BCE",
        startYear: -220,
        endYear: -209,
        qid: "Q1155068",
        highlight: true,
        blurb:
          "Ruled the Ordos-Mongolian tribes during Qin Meng Tian's northern campaigns before being overthrown by his son Modu.",
      },
      {
        id: "r-xiongnu-modu",
        name: "Modu Chanyu",
        role: "Founder of Imperial Xiongnu",
        reignLabel: "r. 209–174 BCE",
        startYear: -209,
        endYear: -174,
        parentIds: ["r-xiongnu-touman"],
        edgeKind: "usurper",
        qid: "Q382816",
        blurb:
          "Subdued the Donghu and Yuezhi, organized left/right wing cavalry armies, and secured the 198 BCE Heqin treaty with Han Gaozu.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Gaozu of Han (Liu Bang)",
        role: "Founder of the Han Dynasty",
        place: "Chang'an",
        region: "east-asia",
        birthYear: -256,
        deathYear: -195,
        qid: "Q7198",
        blurb:
          "Escaped encirclement at Baideng in 200 BCE and signed the Heqin silk-and-princess agreement with Modu.",
      },
      {
        name: "Euthydemus I",
        role: "Greco-Bactrian King",
        place: "Bactra (Balkh)",
        region: "central-asia-steppe",
        birthYear: -260,
        deathYear: -195,
        qid: "Q316180",
        blurb:
          "Defended Bactria against Seleucid sieges as northern steppe confederations rearranged oasis politics.",
      },
    ],
    entities: [
      {
        slug: "modu-chanyu",
        qid: "Q382816",
        wpTitle: "Modu Chanyu",
        kind: "person",
        facet: "rulers",
        name: "Modu Chanyu",
        subtitle: "Architect of the Eurasian steppe confederacy",
        dateLabel: "c. 234–174 BCE",
        shortBlurb:
          "Trained mounted archers to loose whistling arrows in total discipline and expanded Xiongnu tribute over twenty-six Tarim oasis states.",
        longBlurb:
          "Established dual eastern/western Wise Kings and diplomatic chanceries using captured Han secretaries.",
        coords: [105.0, 48.0],
        facts: [["Title", "Chanyu (Supreme Steppe Sovereign)"]],
        relatedSlugs: ["noin-ula-tombs", "heqin-treaty-system"],
      },
      {
        slug: "noin-ula-tombs",
        qid: "Q4822100",
        wpTitle: "Noin-Ula burial site",
        kind: "artifact",
        facet: "craft",
        name: "Noin-Ula Royal Kurgans",
        subtitle: "Over 200 elite Xiongnu tombs north of Ulaanbaatar",
        dateLabel: "c. 1st c. BCE–1st c. CE",
        shortBlurb:
          "Permafrost timber vaults preserved felt carpets embroidered with battling elks, Greco-Bactrian woolen portraits, and Shanglin Han lacquer bowls.",
        longBlurb:
          "Excavated initially by Pyotr Kozlov in 1924–1925 and re-investigated by joint Mongolian-Russian teams in the 2000s.",
        coords: [106.45, 48.62],
        facts: [["Grave Goods", "Han lacquer + Bactrian woolens + steppe felt"]],
        relatedSlugs: ["modu-chanyu", "heqin-treaty-system"],
      },
      {
        slug: "heqin-treaty-system",
        qid: "Q697395",
        wpTitle: "Heqin",
        kind: "event",
        facet: "exchange",
        name: "The Heqin Marriage & Silk Pact",
        subtitle: "Brotherly parity diplomacy between Han and Xiongnu",
        dateLabel: "198–133 BCE",
        shortBlurb:
          "Recognized 'two equal brothers' at the Great Wall border, backed by annual Han shipments of silk bolts, millet, rice wine, and princesses.",
        longBlurb:
          "Frayed under border raids until Emperor Wu shifted from appeasement to deep steppe expeditions.",
        coords: [113.3, 40.08],
        facts: [["Origin", "After Battle of Baideng (200 BCE)"]],
        relatedSlugs: ["modu-chanyu", "noin-ula-tombs"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Modu Chanyu's Diplomatic Letter to Empress Dowager Lü Zhi",
      author: "Modu Chanyu",
      recipient: "Empress Dowager Lü Zhi",
      dateline: "Mongolian Steppe to Chang'an, 192 BCE",
      year: -192,
      origin: ["Orkhon & Noin-Ula Steppe", [105.0, 48.0]],
      destination: ["Han Chang'an", [108.95, 34.26]],
      fallbackExcerpt:
        "I am a lonesome ruler born in marshes and raised in plains populated by livestock. I have visited your border numerous times and wanted to tour China. Your Majesty is now alone and living in solitude. Since both of us have nothing to entertain ourselves, I am willing to use what I possess to exchange for what you lack.",
      editorialContext:
        "Preserved in Han court chronicles (Hanshu & Shiji Ch. 110); Empress Lü curbed generals seeking immediate war and renewed the Heqin parity pact.",
    },
  },
  {
    slug: "sogdian-ancient-letters-313",
    kind: "place",
    title: "The Sogdian Ancient Letters: Mailbag on the Jade Gate Road (313 CE)",
    subtitle:
      "Unposted rag-paper dispatches naming burning Luoyang, pepper prices, and a stranded wife's furious letter from Dunhuang",
    eraLabel: "Late Western Jin Collapse · 311–313 CE",
    focalYear: 313,
    yearSpan: [305, 330],
    region: "central-asia-steppe",
    coords: [69.4, 40.4],
    zoom: 4.1,
    primaryQid: "Q486244",
    wpTitle: "Sogdia",
    headline:
      "Abandoned inside a Han beacon tower west of Dunhuang in 313 CE, five sealed rag-paper letters in Sogdian preserve the earliest eyewitness merchant report of Xiongnu armies burning Luoyang alongside wife Miwnay's bitter rebuke of her absent husband.",
    paragraphs: [
      "Centuries before Tang Chang'an celebrated Sogdian musicians and silversmiths, merchant colonies from Samarkand settled inside Chinese frontier towns at Guzang, Jiuquan, Dunhuang, and Luoyang. In 1907, archaeologist Aurel Stein pulled an unopened mail pouch from the refuse layer of watchtower T.XII.a west of the Yumen (Jade Gate) Pass containing folded sheets of pure hemp and mulberry rag paper inscribed in early Sogdian cursive.",
      "Translated by W.B. Henning and Nicholas Sims-Williams, Letter II from agent Nanai-vandak to his homeland bosses calmly mixes commodity tallies of musk and white lead with news that Emperor Huai fled and 'Ye and Luoyang are no more.' Beside it sits Letter I and III from stranded woman Miwnay at Dunhuang, destitute after three years awaiting her husband Nanai-dhat: 'I would rather be a dog's or pig's wife than yours.'",
    ],
    watchFor: [
      "Read Miwnay's 313 CE letter directly—one of the rarest surviving private letters authored by a non-royal woman on the ancient Silk Road.",
      "Compare Sogdian paper mail technology in 313 CE with contemporaneous Aksumite ports and pre-Codex papyri.",
    ],
    arcs: [
      {
        id: "arc-p6-sogdia-yumen",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: ["Samarkand, Sogdia", [69.4, 40.4]],
        to: ["Yumen Pass (Dunhuang)", [93.86, 40.35]],
        label: "313 CE Rag-Paper Caravan Postbag",
        summary:
          "Caravan agents along the Tarim rim forwarded musk, camphor, pepper prices, and disaster warnings bound for Samarkand—dropped at a Jade Gate watchtower during border chaos.",
      },
      {
        id: "arc-p6-sogdia-aksum",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Sogdian Oasis Network", [69.4, 40.4]],
        to: ["Adulis, Red Sea", [39.66, 15.26]],
        label: "Fourth-Century Interlocking Trade Brokers",
        summary:
          "While Sogdian diasporas managed inland Silk Road silver and musk shipments across Gansu, Aksumite captains minted gold currency for Red Sea ivory and Indian pepper.",
        dossierSlug: "aksum-red-sea-350",
      },
    ],
    beacons: [
      {
        id: "b-sogdian-ancient-letters-313",
        title: "Sogdian Ancient Letters & Miwnay (313 CE)",
        placeLabel: "Samarkand to Yumen Pass",
        hook: "Rag-paper caravan letters reporting Luoyang's sack and an abandoned wife's unfiltered complaint at Dunhuang.",
        lenses: ["voices", "routes", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-sogdia-nanaivandak",
        name: "Nanai-vandak (Chief Factor)",
        role: "Sogdian Merchant Correspondent",
        reignLabel: "fl. 311–313 CE",
        startYear: 275,
        endYear: 325,
        highlight: true,
        blurb:
          "Stationed in Guzang during the Disaster of Yongjia; dispatched Ancient Letter II to Samarkand summarizing North China's collapse.",
      },
      {
        id: "r-sogdia-miwnay",
        name: "Miwnay & Daughter Shayn",
        role: "Sogdian Resident at Dunhuang",
        reignLabel: "fl. 313 CE",
        startYear: 280,
        endYear: 330,
        parentIds: ["r-sogdia-nanaivandak"],
        edgeKind: "predecessor",
        blurb:
          "Lived on temple charity at Dunhuang after Nanai-dhat vanished for three years, dictating Ancient Letters I and III to mother and husband.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Huai of Jin",
        role: "Western Jin Emperor",
        place: "Luoyang / Pingyang",
        region: "east-asia",
        birthYear: 284,
        deathYear: 313,
        qid: "Q7211",
        blurb:
          "Captured when Liu Cong's Han-Zhao troops burned Luoyang in 311 CE—an event reported fresh in Nanai-vandak's Sogdian mailbag.",
      },
      {
        name: "King Ezana of Aksum",
        role: "Red Sea Monarch",
        place: "Aksum",
        region: "africa",
        birthYear: 310,
        deathYear: 360,
        qid: "Q335833",
        blurb:
          "Inscribed trilingual Ge'ez, Sabaean, and Greek steles on the Red Sea during the generation following the Dunhuang mailbag.",
      },
    ],
    entities: [
      {
        slug: "yumen-jade-gate",
        qid: "Q1324562",
        wpTitle: "Yumen Pass",
        kind: "artifact",
        facet: "exchange",
        name: "Yumen Pass (Jade Gate)",
        subtitle: "Western Han-Jin frontier customs gate west of Dunhuang",
        dateLabel: "Est. c. 108 BCE–4th c. CE",
        shortBlurb:
          "Ram-earth customs fort and Great Wall beacon string where travelers surrendered bamboo slips—and where five Sogdian letters sat buried in rubbish.",
        longBlurb:
          "Excavated in 1907 by Aurel Stein and studied intensively by Dunhuang archaeologists.",
        coords: [93.86, 40.35],
        facts: [["Findspot", "Watchtower T.XII.a, west of Dunhuang"]],
        relatedSlugs: ["sogdian-script-letters", "aurel-stein-dunhuang"],
      },
      {
        slug: "sogdian-script-letters",
        qid: "Q205979",
        wpTitle: "Sogdian language",
        kind: "work",
        facet: "voices",
        name: "The Sogdian Ancient Letters (313 CE)",
        subtitle: "Earliest extended paper documents in an Iranian tongue",
        dateLabel: "313–314 CE",
        shortBlurb:
          "Demonstrates pure early rag paper technology and an Eastern Iranian commercial lingua franca already crossing Gansu.",
        longBlurb:
          "Preserved at the British Library after Stein's second Central Asian expedition.",
        coords: [66.96, 39.65],
        facts: [["Material", "Unmixed hemp-mulberry rag paper, ~313 CE"]],
        relatedSlugs: ["yumen-jade-gate", "aurel-stein-dunhuang"],
      },
      {
        slug: "aurel-stein-dunhuang",
        qid: "Q313061",
        wpTitle: "Aurel Stein",
        kind: "person",
        facet: "craft",
        name: "Aurel Stein",
        subtitle: "Archaeologist & explorer of Dunhuang's limes",
        dateLabel: "1862–1943 CE",
        shortBlurb:
          "Uncovered the Sogdian mailbag in 1907 and removed thousands of Cave 17 manuscripts—sparking enduring modern debates over museum provenance.",
        longBlurb:
          "Worked with Chinese secretary Jiang Xiaowan along the Tarim frontier in 1906–1908.",
        coords: [94.8, 40.04],
        facts: [["Expedition", "Second Central Asian Expedition (1906–1908)"]],
        relatedSlugs: ["yumen-jade-gate", "sogdian-script-letters"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Sogdian Ancient Letter III: Miwnay's Protest from Dunhuang",
      author: "Miwnay of Sogdia",
      recipient: "Nanai-dhat (Dunhuang to Samarkand)",
      dateline: "Dunhuang Oasis, 313 CE",
      year: 313,
      origin: ["Dunhuang / Yumen Pass", [93.86, 40.35]],
      destination: ["Samarkand, Sogdia", [66.96, 39.65]],
      fallbackExcerpt:
        "I obeyed your command and came to Dunhuang, and I did not observe my mother's bidding nor my brothers'. Three years have passed while you abandoned me here without silver, food, or clothing; I live wretchedly on temple charity and would rather be a dog's or a pig's wife than yours.",
      editorialContext:
        "Sealed on mulberry-hemp rag paper in 313 CE inside the Yumen Pass mailbag unearthed by Aurel Stein—one of the earliest private women's letters surviving along the Silk Road.",
    },
  },
  {
    slug: "tibetan-empire-samye-780",
    kind: "place",
    title: "Yarlung Tibetan Empire: Samye Debate & 821 Peace Pillar (780)",
    subtitle:
      "When Lhasa ruled Dunhuang, briefly took Tang Chang'an, staged a pan-Asian philosophical debate, and etched an equal border treaty in stone",
    eraLabel: "Imperial Tibet · 618–842 CE",
    focalYear: 780,
    yearSpan: [630, 842],
    region: "central-asia-steppe",
    coords: [91.1408, 29.6458],
    zoom: 4.1,
    primaryQid: "Q2431480",
    wpTitle: "Tibetan Empire",
    headline:
      "At its eighth-century zenith under Trisong Detsen, Tibet taxed Dunhuang's Silk Road caves, staged Indian-vs-Chinese debates inside Samye Monastery, and forced Tang China into the 821–823 CE Jokhang Treaty Pillar acknowledging 'two equal sovereigns.'",
    paragraphs: [
      "Far from a timeless pacifist hermitage, the Yarlung Tibetan Empire forged by Songtsen Gampo and expanded by Trisong Detsen fielded iron-lamellar cavalry across the Pamirs, Tarim oases, and Sichuan borders. Exploiting the Tang dynasty's post-755 vulnerability, Tibetan commanders seized Chang'an briefly in 763 CE, held Dunhuang's Caves of a Thousand Buddhas for six decades, and built central Tibet's first monumental monastery at Samye around 779 CE.",
      "Under Trisong Detsen, court sponsorship pitted Indian gradualist philosopher Kamalaśīla against Chinese Chan master Moheyan in the famous Samye philosophical debates, while imperial translation boards standardized Tibetan technical vocabulary. Decades of frontier attrition closed in 821–823 CE with a bilingual stone stele standing outside Lhasa's Jokhang temple swearing perpetual peace 'between Uncle and Nephew.'",
    ],
    watchFor: [
      "Read the surviving bilingual Tibetan-Chinese Jokhang Treaty Pillar inscriptions (821–823 CE) alongside Dunhuang's Old Tibetan Annals.",
      "Connect Samye's translation workshops directly to Atiśa's later Vikramashila-to-Tibet crossing (1040 CE).",
    ],
    arcs: [
      {
        id: "arc-p6-tibet-changan",
        kind: "diplomacy",
        lenses: ["peoples", "shocks"],
        from: ["Lhasa & Samye", [91.1408, 29.6458]],
        to: ["Chang'an", [108.95, 34.26]],
        label: "821–823 CE Sino-Tibetan Parity Pillar",
        summary:
          "After capturing Chang'an in 763 and holding Dunhuang, imperial Tibet and Tang China erected identical bilingual peace pillars in Lhasa and Chang'an recognizing equal borders.",
        dossierSlug: "changan-sogdiana-750",
      },
      {
        id: "arc-p6-tibet-baghdad",
        kind: "diplomacy",
        lenses: ["routes", "beliefs"],
        from: ["Samye & Yarlung", [91.1408, 29.6458]],
        to: ["Baghdad", [44.36, 33.31]],
        label: "Pamir & Oxus Frontier Embassies",
        summary:
          "Abbasid and Tibetan diplomats contested—and occasionally coordinated—control over Fergana, Pamir passes, and Qarluq trade routes in the late 700s.",
        dossierSlug: "baghdad-house-of-wisdom-830",
      },
    ],
    beacons: [
      {
        id: "b-tibetan-empire-samye-780",
        title: "Tibetan Empire & Samye Debate (780)",
        placeLabel: "Samye & Lhasa, Tibet",
        hook: "How imperial Tibet contested Tang Chang'an, hosted the Samye Buddhist debate, and carved equal peace into Lhasa stone.",
        lenses: ["peoples", "beliefs", "shocks"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "tibetan-empire",
    rulers: [
      {
        id: "r-tibet-trisong-detsen",
        name: "Trisong Detsen",
        role: "Emperor (Tsenpo) of Tibet",
        reignLabel: "r. 755–797/804 CE",
        startYear: 755,
        endYear: 797,
        qid: "Q366661",
        highlight: true,
        blurb:
          "Built Samye Monastery, conquered Hexi and Dunhuang, invited Śāntarakṣita and Padmasambhava, and standardized Buddhist translations.",
      },
      {
        id: "r-tibet-ralpachen",
        name: "Emperor Ralpachen",
        role: "Signatory of 821 Peace Pillar",
        reignLabel: "r. 815–838 CE",
        startYear: 815,
        endYear: 838,
        parentIds: ["r-tibet-trisong-detsen"],
        edgeKind: "parent",
        qid: "Q2353150",
        blurb:
          "Concluded the 821–823 CE bilateral peace treaties with Tang China and standardized the Mahavyutpatti lexicon.",
      },
    ],
    contemporaries: [
      {
        name: "Harun al-Rashid",
        role: "Abbasid Caliph",
        place: "Baghdad / Raqqa",
        region: "west-asia-north-africa",
        birthYear: 763,
        deathYear: 809,
        qid: "Q131002",
        blurb:
          "Fought and parleyed across Transoxiana while Tibetan garrisons guarded Wakhan and the Tarim rim.",
      },
      {
        name: "Charlemagne",
        role: "King of the Franks",
        place: "Aachen",
        region: "europe",
        birthYear: 747,
        deathYear: 814,
        qid: "Q3044",
        blurb:
          "Consolidated western European Latin script schools in Aachen while Samye convened Indian and Chinese scholars in Tibet.",
      },
    ],
    entities: [
      {
        slug: "trisong-detsen",
        qid: "Q366661",
        wpTitle: "Trisong Detsen",
        kind: "person",
        facet: "rulers",
        name: "Emperor Trisong Detsen",
        subtitle: "Imperial expansionist & dharma patron",
        dateLabel: "742–c. 800 CE",
        shortBlurb:
          "Presided over Tibet's greatest territorial span from northern Burma to Dunhuang and convened the famous Samye philosophical council.",
        longBlurb: "Commemorated in contemporary royal stone pillars at Samye and Lhasa.",
        coords: [91.5, 29.33],
        facts: [["Reign", "r. 755–c. 797 CE"]],
        relatedSlugs: ["samye-monastery", "tang-tibet-treaty-pillar"],
      },
      {
        slug: "samye-monastery",
        qid: "Q1430211",
        wpTitle: "Samye",
        kind: "artifact",
        facet: "beliefs",
        name: "Samye Monastery (c. 779 CE)",
        subtitle: "First Buddhist monastic complex in central Tibet",
        dateLabel: "Founded c. 775–779 CE",
        shortBlurb:
          "Modeled after Odantapuri on a three-style floor plan (Tibetan, Chinese, Indian levels) and dedicated by bilingual royal pillar edict.",
        longBlurb:
          "Trained Tibet's first seven native ordained monks and translated Indian logic and medicine.",
        coords: [91.503, 29.326],
        facts: [["Architecture", "Mandala layout in Yarlung Tsangpo valley"]],
        relatedSlugs: ["trisong-detsen", "tang-tibet-treaty-pillar"],
      },
      {
        slug: "tang-tibet-treaty-pillar",
        qid: "Q10922829",
        wpTitle: "Tang–Tibet relations",
        kind: "event",
        facet: "conflict",
        name: "Tang–Tibet Parity Treaties (783–823 CE)",
        subtitle: "Diplomatic steles fixing equal imperial frontiers",
        dateLabel: "821–823 CE Jokhang Pillar",
        shortBlurb:
          "Inscribed outside Lhasa's Jokhang in Classical Tibetan and Literary Chinese swearing 'neither side shall raise smoke or raid harvests.'",
        longBlurb:
          "Witnessed by oaths under the Three Jewels and sun-moon spirits from both empires.",
        coords: [91.132, 29.653],
        facts: [["Monument", "823 CE Bilingual Stele, Jokhang Square"]],
        relatedSlugs: ["trisong-detsen", "samye-monastery"],
      },
    ],
  },
  {
    slug: "ugarit-hurrian-hymn-1250bce",
    kind: "place",
    title: "Ugarit: Seven-Script Archive & Oldest Notated Melody (1250 BCE)",
    subtitle:
      "Cuneiform alphabetic abecedaries, polyglot dictionaries, and Hurrian Hymn h.6 preserved in Syrian destruction ash",
    eraLabel: "Late Bronze Levant · 1450–1185 BCE",
    focalYear: -1250,
    yearSpan: [-1400, -1185],
    region: "west-asia-north-africa",
    coords: [35.7856, 35.6019],
    zoom: 4.4,
    primaryQid: "Q191369",
    wpTitle: "Ugarit",
    headline:
      "Inside the burned libraries of Late Bronze Ugarit, excavators recovered clay tablets in seven scripts—including thirty-letter alphabetic cuneiform primers and the world's oldest surviving musical melody, Hurrian Hymn h.6.",
    paragraphs: [
      "Perched on Syria's Mediterranean coast facing Cyprus, the merchant port of Ugarit (Ras Shamra) mediated copper, purple-dyed wool, olive oil, and Hittite-Egyptian diplomacy. Merchant houses doubled as multilingual archives: tablets bake-hardened in the c. 1185 BCE destruction fire record Ugaritic, Akkadian, Sumerian, Hurrian, Hittite, Luwian, and Cypro-Minoan, alongside bilingual vocabularies for scribes.",
      "Uniquely, Ugarit invented a compact 30-sign cuneiform alphabet pressed onto clay rather than ink on perishable papyrus—yielding the poetic Baal Cycle and school practice tablets. One palace tablet (RS 15.30+49+173) pairs a Hurrian devotional hymn to goddess Nikkal with Babylonian lyre tuning intervals and syllable counts: humanity's earliest intact musical score.",
    ],
    watchFor: [
      "Contrast Ugarit's consonant cuneiform alphabet with contemporary Shang oracle-bone logographs at Anyang.",
      "Follow how the city burned cleanly in the c. 1185 BCE Bronze Age collapse just decades after these hymns were baked.",
    ],
    arcs: [
      {
        id: "arc-p6-ugarit-collapse",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: ["Ugarit, Ras Shamra", [35.7856, 35.6019]],
        to: ["Hattusa & Cyprus", [34.61, 40.02]],
        label: "The 1185 BCE Sea-Raiders Correspondence",
        summary:
          "Ugarit's final baked-in-the-kiln tablets beg Hittite allies for ships while the king's fleet stands away in Lukka—captured just before the city burned.",
        dossierSlug: "bronze-age-collapse-1177bce",
      },
      {
        id: "arc-p6-ugarit-anyang",
        kind: "script",
        lenses: ["craft", "beliefs"],
        from: ["Ugarit Alphabet Workshop", [35.7856, 35.6019]],
        to: ["Anyang (Yinxu)", [114.3, 36.12]],
        label: "Two Breakthrough Bronze Age Writing Systems",
        summary:
          "While Syrian scribes pressed a 30-letter cuneiform alphabet into clay, Shang diviners at Yinxu incised systematic oracle-bone logographs onto turtle plastrons.",
        dossierSlug: "anyang-yinxu-fu-hao-1200bce",
      },
    ],
    beacons: [
      {
        id: "b-ugarit-hurrian-hymn-1250bce",
        title: "Ugarit Script School & Hurrian Hymn h.6 (1250 BCE)",
        placeLabel: "Ras Shamra (Latakia), Syria",
        hook: "Seven-language Bronze Age tablets holding a 30-sign cuneiform alphabet and humanity's oldest notated melody.",
        lenses: ["voices", "craft", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "r-ugarit-niqmaddu-ii",
        name: "Niqmaddu II of Ugarit",
        role: "Amarna-Era Client King",
        reignLabel: "r. c. 1350–1315 BCE",
        startYear: -1350,
        endYear: -1315,
        highlight: true,
        blurb:
          "Balanced Egyptian Amarna correspondence with Hittite suzerainty while commissioning the epic Baal Cycle tablets under scribe Ilimilku.",
      },
      {
        id: "r-ugarit-ammurapi",
        name: "Ammurapi of Ugarit",
        role: "Final King of Bronze Age Ugarit",
        reignLabel: "r. c. 1215–1185 BCE",
        startYear: -1215,
        endYear: -1185,
        parentIds: ["r-ugarit-niqmaddu-ii"],
        edgeKind: "predecessor",
        qid: "Q473501",
        blurb:
          "Authored the desperate Sea Peoples warning letter to Alashiya (Cyprus) days before Ugarit perished in flames.",
      },
    ],
    contemporaries: [
      {
        name: "Fu Hao",
        role: "Shang General & High Priestess",
        place: "Yinxu (Anyang)",
        region: "east-asia",
        birthYear: -1250,
        deathYear: -1200,
        qid: "Q254556",
        blurb:
          "Led chariots and cast bronze ding vessels at Anyang in the same Late Bronze horizon as Ugarit's tablets.",
      },
      {
        name: "Ramesses II",
        role: "Pharaoh of Egypt",
        place: "Pi-Ramesses / Thebes",
        region: "west-asia-north-africa",
        birthYear: -1303,
        deathYear: -1213,
        qid: "Q1528",
        blurb:
          "Concluded the silver Kadesh treaty with Hattusa as Ugarit paid tribute and sailed Syrian cedar timber.",
      },
    ],
    entities: [
      {
        slug: "ugaritic-alphabet",
        qid: "Q332652",
        wpTitle: "Ugaritic alphabet",
        kind: "work",
        facet: "beliefs",
        name: "Ugaritic Cuneiform Abecedary",
        subtitle: "30-letter Northwest Semitic consonantal alphabet",
        dateLabel: "c. 1400–1185 BCE",
        shortBlurb:
          "Merged wedge-on-clay durability with Proto-Sinaitic alphabetic efficiency, ordered already in the ancestral sequence ancestral to aleph-bet.",
        longBlurb:
          "Used by schoolboys, palace archivists, and doctors writing equine veterinary cures.",
        coords: [35.7856, 35.6019],
        facts: [["Order", "Ancestral Levantine ABGD sequence"]],
        relatedSlugs: ["hurrian-hymn-h6", "baal-cycle"],
      },
      {
        slug: "hurrian-hymn-h6",
        qid: "Q2076491",
        wpTitle: "Hurrian songs",
        kind: "work",
        facet: "craft",
        name: "Hurrian Hymn h.6 to Nikkal",
        subtitle: "Oldest substantially complete musical notation",
        dateLabel: "c. 1400 BCE",
        shortBlurb:
          "Pairs Hurrian lyrics with named Akkadian lyre string-pairs and interval counts, transcribed by Anne Draffkorn Kilmer.",
        longBlurb: "Includes a colophon naming scribe Ammurapi (not the king) and composer Urhiya.",
        coords: [35.7856, 35.6019],
        facts: [["Museum", "National Museum of Damascus"]],
        relatedSlugs: ["ugaritic-alphabet", "baal-cycle"],
      },
      {
        slug: "baal-cycle",
        qid: "Q2735731",
        wpTitle: "Baal Cycle",
        kind: "work",
        facet: "voices",
        name: "The Baal Cycle",
        subtitle: "Ugaritic storm-god myth copied by scribe Ilimilku",
        dateLabel: "c. 1350–1200 BCE",
        shortBlurb:
          "Preserved on six alphabetic clay tablets narrating Baal's struggle against Yam (Sea) and Mot (Death) with goddess Anat.",
        longBlurb:
          "Provides vital literary parallels for early Levantine and Hebrew poetic rhythm.",
        coords: [35.7856, 35.6019],
        facts: [["Scribe", "Ilimilku the Shubanite"]],
        relatedSlugs: ["ugaritic-alphabet", "hurrian-hymn-h6"],
      },
    ],
  },
  {
    slug: "palmyra-zenobia-caravan-271",
    kind: "place",
    title: "Palmyra & Queen Zenobia: Oasis Tariff Republic Defying Rome (271)",
    subtitle:
      "Bilingual Aramaic-Greek caravan tariffs, Platonist philosophers, and the third-century queen who held Egypt and Syria",
    eraLabel: "Palmyrene Commonwealth · 137–273 CE",
    focalYear: 271,
    yearSpan: [137, 273],
    region: "west-asia-north-africa",
    coords: [38.2698, 34.5504],
    zoom: 4.3,
    primaryQid: "Q5747",
    wpTitle: "Palmyra",
    headline:
      "Between Rome and Sasanian Iran, Palmyra grew rich protecting Euphrates caravans under its bilingual 137 CE Tariff Stone—until Queen Zenobia declared independence in 270 CE with Platonist sage Cassius Longinus at her side.",
    paragraphs: [
      "Powered by sulfur springs in the Syrian desert, Palmyra operated for two centuries as an autonomous caravan republic bridging the Persian Gulf and Mediterranean. Its council raised colonnaded avenues and carved the monumental 137 CE Palmyrene Tariff inscription in Greek and Aramaic—fixing exact bronze-coin customs duties on camel loads of dried fruit, purple-dyed wool, bronze statues, olive oil, and salt.",
      "When Sasanian campaigns shattered Rome's eastern frontier in the 260s, Palmyrene nobleman Odaenathus threw back Shapur I; after his assassination, his widow Septimia Zenobia governed in the name of their son Vaballathus. Gathering Neoplatonist critic Cassius Longinus, Antioch's Paul of Samosata, and multilingual administrators, she annexed Egypt and Asia Minor before Emperor Aurelian besieged Palmyra in 272 CE and crushed the city's second uprising in 273.",
    ],
    watchFor: [
      "Examine Palmyra's 137 CE bilingual Tax Law stone for rare quantitative customs rates on everyday third-century freight.",
      "Compare Zenobia's multilingual Syrian court with third-century Sangam port trade across Madurai and the Malabar coast.",
    ],
    arcs: [
      {
        id: "arc-p6-palmyra-madurai",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Palmyra Oasis", [38.2698, 34.5504]],
        to: ["Madurai & Gulf Ports", [78.12, 9.93]],
        label: "Persian Gulf Pearls & Pepper Bound for Palmyra",
        summary:
          "Palmyrene merchants staffed Euphrates river boats and Charax Spasinu ship-yards connecting Indian Ocean silk and pepper cargos directly to Syrian customs houses.",
        dossierSlug: "madurai-sangam-literature-200",
      },
      {
        id: "arc-p6-palmyra-alexandria",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Palmyra", [38.2698, 34.5504]],
        to: ["Alexandria, Egypt", [29.91, 31.2]],
        label: "Zenobia's 270 CE Grain & Nile Annexation",
        summary:
          "Zabdas led Palmyrene heavy cavalry into Egypt in 270 CE, minting bilingual coins before Aurelian retook the Mediterranean.",
      },
    ],
    beacons: [
      {
        id: "b-palmyra-zenobia-caravan-271",
        title: "Palmyra Tariff Republic & Zenobia (271)",
        placeLabel: "Tadmor (Palmyra), Syria",
        hook: "Caravan city of Aramaic-Greek tax steles whose queen defied Aurelian with Longinus at court.",
        lenses: ["peoples", "routes", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "palmyrene-empire",
    rulers: [
      {
        id: "r-palmyra-odaenathus",
        name: "Odaenathus of Palmyra",
        role: "Corrector Totius Orientis",
        reignLabel: "r. c. 258–267 CE",
        startYear: 258,
        endYear: 267,
        qid: "Q219421",
        highlight: true,
        blurb:
          "Turned Palmyra's desert archers against Sasanian Shapur I, pushing back to Ctesiphon before being assassinated in 267 CE.",
      },
      {
        id: "r-palmyra-zenobia",
        name: "Queen Septimia Zenobia",
        role: "Augusta of Palmyra",
        reignLabel: "r. 267–272 CE",
        startYear: 267,
        endYear: 272,
        parentIds: ["r-palmyra-odaenathus"],
        edgeKind: "consort",
        qid: "Q189705",
        blurb:
          "Expanded Palmyrene control over Egypt and Anatolia, spoke Aramaic, Greek, and Egyptian, and surrendered to Aurelian in 272 CE.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Aurelian",
        role: "Roman Emperor ('Restitutor Orbis')",
        place: "Rome / Syria",
        region: "europe",
        birthYear: 214,
        deathYear: 275,
        qid: "Q46775",
        blurb:
          "Crossed Anatolia and besieged Palmyra in 272 CE, executing Longinus and parading captured royal chariots in Rome.",
      },
      {
        name: "Shapur I",
        role: "Sasanian Shahanshah",
        place: "Ctesiphon",
        region: "west-asia-north-africa",
        birthYear: 215,
        deathYear: 270,
        qid: "Q191408",
        blurb:
          "Carved the trilingual Naqsh-e Rustam triumph over Roman emperors while losing Mesopotamia borderlands to Odaenathus.",
      },
    ],
    entities: [
      {
        slug: "palmyra-oasis-city",
        qid: "Q5747",
        wpTitle: "Palmyra",
        kind: "artifact",
        facet: "exchange",
        name: "Palmyra Colonnade & 137 CE Tariff",
        subtitle: "Caravan customs metropolis of Tadmor",
        dateLabel: "1st–3rd c. CE",
        shortBlurb:
          "Maintained bilingual Greek-Aramaic city decrees, caravan statues honoring escort captains, and the famous 137 CE Customs Tax Stone.",
        longBlurb:
          "Tariff stone survives today at the Hermitage after removal from Palmyra in 1900.",
        coords: [38.2698, 34.5504],
        facts: [["Key Stone", "137 CE Aramaic-Greek Tariff Decree"]],
        relatedSlugs: ["zenobia-of-palmyra", "cassius-longinus"],
      },
      {
        slug: "zenobia-of-palmyra",
        qid: "Q189705",
        wpTitle: "Zenobia",
        kind: "person",
        facet: "rulers",
        name: "Queen Septimia Zenobia",
        subtitle: "Polyglot strategist of the Palmyrene Empire",
        dateLabel: "c. 240–c. 274 CE",
        shortBlurb:
          "Balanced Roman, Aramaic, and Hellenistic legitimacy until Aurelian crushed Palmyra's brief sovereignty in 272–273 CE.",
        longBlurb:
          "Latin and Arabic legends alike embellished her legend, though contemporary coins and papyri trace her exact titulature.",
        coords: [38.2698, 34.5504],
        facts: [["Son", "Vaballathus (Latin/Greek co-ruler coins)"]],
        relatedSlugs: ["palmyra-oasis-city", "cassius-longinus"],
      },
      {
        slug: "cassius-longinus",
        qid: "Q436634",
        wpTitle: "Cassius Longinus (philosopher)",
        kind: "person",
        facet: "voices",
        name: "Cassius Longinus",
        subtitle: "Athenian Platonist critic & Palmyrene advisor",
        dateLabel: "c. 213–273 CE",
        shortBlurb:
          "Left Athens to advise Zenobia on rhetoric, diplomacy, and civic philosophy—choosing execution by Aurelian with composure in 273 CE.",
        longBlurb:
          "Taught Porphyry in Athens before joining Zenobia's eastern intellectual circle.",
        coords: [38.2698, 34.5504],
        facts: [["Role", "Chief rhetorical & political advisor at Palmyra"]],
        relatedSlugs: ["palmyra-oasis-city", "zenobia-of-palmyra"],
      },
    ],
  },
  {
    slug: "gondishapur-sasanians-panchatantra-550",
    kind: "place",
    title: "Academy of Gondishapur: Four-Tongue Medicine & Panchatantra (550)",
    subtitle:
      "Syriac, Pahlavi, Greek, and Indian scholars trading medical tracts, chess, and Kalila wa-Dimna under Khosrow I",
    eraLabel: "Sasanian Iran · 531–579 CE",
    focalYear: 550,
    yearSpan: [525, 620],
    region: "west-asia-north-africa",
    coords: [48.5167, 32.2833],
    zoom: 4.3,
    primaryQid: "Q414464",
    wpTitle: "Academy of Gondishapur",
    headline:
      "Two centuries before Baghdad's House of Wisdom, Sasanian physician Borzuya traveled from Khuzestan to northern India to bring back Sanskrit medical recipes, chess, and the Panchatantra animal fables—translated into Middle Persian at Khosrow I's court.",
    paragraphs: [
      "Situated in fertile Khuzestan, the Sasanian royal city of Weh-Andiok-Shapur (Gondishapur) drew displaced Syriac Christians from Nisibis, refugee Athenian Neoplatonists like Simplicius after Justinian shuttered Athens' academy in 529 CE, and Persian Zoroastrian physicians. Modern historians distinguish exaggerated medieval legends about a vast 'university campus' from concrete Sasanian translation patronage: hospital care centers (bimaristans), astronomical tables (Zij-i Shah), and medical debates.",
      "Under Shahanshah Khosrow I Anushirvan, chief court physician Borzuya traveled to India seeking healing herbs and returned instead with Sanskrit medical lore, chatrang (chess), and the Panchatantra. Translated into Pahlavi as Karilag ud Damanag and into Syriac around 570 CE, those fables entered Arabic as Kalila wa-Dimna and reshaped global storytelling.",
    ],
    watchFor: [
      "Read Borzuya's startling autobiographical preface (preserved via Ibn al-Muqaffa's Arabic edition) questioning medical profit, human mortality, and sectarian certainty.",
      "Compare Khosrow I's translation court in 550 CE with contemporary plague devastation in Justinian's Constantinople (541 CE).",
    ],
    arcs: [
      {
        id: "arc-p6-gondishapur-constantinople",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Gondishapur & Ctesiphon", [48.5167, 32.2833]],
        to: ["Constantinople", [28.97, 41.01]],
        label: "Displaced Greek Philosophers & Syriac Medical Translators",
        summary:
          "Following Justinian's 529 CE closure of Athens' Academy and 540s plague wars, Greek philosophical manuscripts and Syriac physicians crossed into Sasanian refuge and returned under treaty safeguards.",
        dossierSlug: "justinian-plague-541",
      },
      {
        id: "arc-p6-gondishapur-india",
        kind: "script",
        lenses: ["routes", "voices"],
        from: ["Khuzestan / Gondishapur", [48.5167, 32.2833]],
        to: ["North India (Kanauj / Magadha)", [79.92, 27.05]],
        label: "Borzuya's Journey for Medicine, Chess & Fables",
        summary:
          "Middle Persian translators adapted Sanskrit animal fables and chess boards into Persian court literature two centuries before Abbasid Baghdad.",
      },
    ],
    beacons: [
      {
        id: "b-gondishapur-sasanians-panchatantra-550",
        title: "Gondishapur & Panchatantra Crossing (550 CE)",
        placeLabel: "Dezful / Khuzestan, Iran",
        hook: "How Sasanian court physician Borzuya brought Sanskrit Panchatantra fables and medicine to Khosrow I's court.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "sasanian-empire",
    rulers: [
      {
        id: "r-sasan-kavad",
        name: "Kavad I of Sasanian Iran",
        role: "Sasanian Shahanshah",
        reignLabel: "r. 488–531 CE",
        startYear: 488,
        endYear: 531,
        qid: "Q299272",
        highlight: true,
        blurb:
          "Survived Mazdakite social upheaval and initiated the land-survey tax reforms completed by his son Khosrow I.",
      },
      {
        id: "r-sasan-khosrow-i",
        name: "Khosrow I (Anushirvan)",
        role: "Sasanian Reformer & Patron",
        reignLabel: "r. 531–579 CE",
        startYear: 531,
        endYear: 579,
        parentIds: ["r-sasan-kavad"],
        edgeKind: "parent",
        qid: "Q207381",
        blurb:
          "Reformed taxation, received Athens' exiled Greek philosophers by treaty, and dispatched Borzuya to India for Sanskrit knowledge.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Justinian I",
        role: "Byzantine Emperor",
        place: "Constantinople",
        region: "europe",
        birthYear: 482,
        deathYear: 565,
        qid: "Q41866",
        blurb:
          "Negotiated the 532 'Eternal Peace' and 562 Fifty-Year Treaty with Khosrow I while enduring plague and rebuilding Hagia Sophia.",
      },
      {
        name: "Varahamihira",
        role: "Astronomer & Encyclopedist",
        place: "Ujjain",
        region: "south-asia",
        birthYear: 505,
        deathYear: 587,
        qid: "Q354942",
        blurb:
          "Synthesized Greek and Indian spherical astronomy in the Panchasiddhantika while Borzuya sought Indian texts.",
      },
    ],
    entities: [
      {
        slug: "gondishapur-academy",
        qid: "Q414464",
        wpTitle: "Academy of Gondishapur",
        kind: "artifact",
        facet: "craft",
        name: "Gondishapur Intellectual Circle",
        subtitle: "Khuzestan medical & philosophical crossroads",
        dateLabel: "c. 6th–9th c. CE",
        shortBlurb:
          "Home to East Syriac physicians like the Bukhtishu family, whose descendants later served Harun al-Rashid's Baghdad hospitals.",
        longBlurb:
          "Modern archaeology at Shahabad traces Sasanian brick quarters while critiquing later romantic exaggerations.",
        coords: [48.5167, 32.2833],
        facts: [["Region", "Near modern Dezful, Khuzestan Province, Iran"]],
        relatedSlugs: ["borzuya-physician", "panchatantra-fables"],
      },
      {
        slug: "borzuya-physician",
        qid: "Q1017211",
        wpTitle: "Borzuya",
        kind: "person",
        facet: "voices",
        name: "Borzuya (Burzoe)",
        subtitle: "Sasanian royal physician & autobiographer",
        dateLabel: "fl. mid-6th c. CE",
        shortBlurb:
          "Journeyed to India under Khosrow I's patronage and translated the Panchatantra into Pahlavi alongside an unusually skeptical life preface.",
        longBlurb:
          "Wrote candidly of disillusionment with greedy colleagues and sectarian priests before turning to healing and fables.",
        coords: [48.5167, 32.2833],
        facts: [["Patron", "Shahanshah Khosrow I Anushirvan"]],
        relatedSlugs: ["gondishapur-academy", "panchatantra-fables"],
      },
      {
        slug: "panchatantra-fables",
        qid: "Q233780",
        wpTitle: "Panchatantra",
        kind: "work",
        facet: "beliefs",
        name: "Panchatantra / Kalila wa-Dimna",
        subtitle: "Five-book Sanskrit mirror-for-princes fables",
        dateLabel: "c. 200 BCE–300 CE Sanskrit; 550 CE Pahlavi",
        shortBlurb:
          "Nested jackal-and-lion stories teaching political survival through wit, translated from Sanskrit into Pahlavi, Syriac, Arabic, Persian, and medieval European tongues.",
        longBlurb:
          "Demonstrates how everyday fables crossed imperial borders far more durably than armies.",
        coords: [48.5167, 32.2833],
        facts: [["Chain", "Sanskrit -> Pahlavi -> Syriac -> Arabic -> Global"]],
        relatedSlugs: ["gondishapur-academy", "borzuya-physician"],
      },
    ],
  },
  {
    slug: "amazonia-terra-preta-moxos-1000",
    kind: "place",
    title: "Amazonian Terra Preta & Llanos de Moxos: Urban Agro-Forests (1000)",
    subtitle:
      "Charcoal-engineered black soils, LiDAR-mapped causeways, and mound-island fisheries supporting millions across Amazonia",
    eraLabel: "Pre-Columbian Amazonia · 500–1542 CE",
    focalYear: 1000,
    yearSpan: [500, 1450],
    region: "americas",
    coords: [-64.9, -14.8],
    zoom: 4.1,
    primaryQid: "Q1807448",
    wpTitle: "Terra preta",
    headline:
      "Across the Amazon basin and Bolivia's Llanos de Moxos, Indigenous communities engineered deep charcoal-rich 'terra preta' soils, canal networks, and pyramid towns—refuting nineteenth-century myths of an untouched wilderness.",
    paragraphs: [
      "Natural Amazonian oxisols are acidic and nutrient-poor; yet scattered from Santarém and the Upper Xingu to Marajó Island lie thousands of hectares of dark, meter-deep 'terra preta de índio' built intentionally over centuries by mixing low-temperature biochar, fish bones, pottery shards, and compost. Even a millennium later, these human-made soils hold moisture and microbes that regenerate rainforest fruit orchards.",
      "Southwest in Bolivia's seasonally flooded Llanos de Moxos, Casarabe and hydraulic farmers constructed thousands of kilometers of straight raised causeways, earthen fish weirs capturing wet-season spawning runs, and 22-meter terraced civic pyramids revealed cleanly under dense canopy by airborne LiDAR surveys—matched farther east by Marajó's polychrome burial mounds.",
    ],
    watchFor: [
      "Read Dominican friar Gaspar de Carvajal's 1542 eyewitness account of miles of populous Amazonian river towns before Old World epidemics hit.",
      "Compare Moxos raised-wetland agro-engineering with Bali's contemporaneous subak temple water systems.",
    ],
    arcs: [
      {
        id: "arc-p6-amazonia-djenne",
        kind: "ecology",
        lenses: ["peoples", "craft"],
        from: ["Llanos de Moxos & Amazonia", [-64.9, -14.8]],
        to: ["Jenne-Jeno, Niger Delta", [-4.55, 13.9]],
        label: "Parallel Floodplain Mosaic Cities Without Kings",
        summary:
          "Across tropical river basins on separate continents around 1000 CE, floodplain towns sustained high densities through polycentric wetland farming and craft specialization.",
        dossierSlug: "djenne-jeno-niger-delta-1050",
      },
      {
        id: "arc-p6-amazonia-bali",
        kind: "ecology",
        lenses: ["craft", "shocks"],
        from: ["Moxos Raised Wetlands", [-64.9, -14.8]],
        to: ["Bali Subak Terraces", [115.18, -8.34]],
        label: "Hydraulic Commons in Tropical Basins",
        summary:
          "Just as Bali synchronized mountain crater-lake water sharing across 1071 CE village subaks, Casarabe and Moxos communities reshaped seasonal floodplains for intensive calories.",
        dossierSlug: "bali-subak-temples-1071",
      },
    ],
    beacons: [
      {
        id: "b-amazonia-terra-preta-moxos-1000",
        title: "Amazonian Terra Preta & Moxos Cities (1000)",
        placeLabel: "Beni (Bolivia) & Amazon Basin",
        hook: "LiDAR-mapped rainforest causeways, fish weirs, and biochar soils engineered by pre-Columbian communities.",
        lenses: ["craft", "shocks", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-amazon-casarabe",
        name: "Casarabe Monument Builders",
        role: "Llanos de Moxos Hydraulic Engineers",
        reignLabel: "c. 500–1400 CE",
        startYear: 500,
        endYear: 1400,
        highlight: true,
        blurb:
          "Constructed Cotoca and Landívar—walled urban centers linked by straight canals, reservoirs, and civic terraced mounds across Beni.",
      },
      {
        id: "r-amazon-marajo",
        name: "Marajoara Mound Chiefdoms",
        role: "Amazon Mouth River Builders",
        reignLabel: "c. 400–1350 CE",
        startYear: 400,
        endYear: 1350,
        parentIds: ["r-amazon-casarabe"],
        edgeKind: "predecessor",
        blurb:
          "Engineered massive artificial earthen islands above seasonal tidal floods and created intricate incised polychrome funerary urns.",
      },
    ],
    contemporaries: [
      {
        name: "Cahokia Builders",
        role: "Mississippian City Planners",
        place: "Mississippi Confluence",
        region: "americas",
        birthYear: 1000,
        deathYear: 1300,
        qid: "Q726761",
        blurb:
          "Built Monks Mound and astronomical woodhenges along North America's rivers as Casarabe and Marajó reached full scale.",
      },
      {
        name: "Suryavarman I",
        role: "Khmer King",
        place: "Angkor",
        region: "southeast-asia-oceania",
        birthYear: 980,
        deathYear: 1050,
        qid: "Q379595",
        blurb:
          "Excavated the 8-kilometer West Baray reservoir in tropical Cambodia while Moxos engineers cut wetland canals.",
      },
    ],
    entities: [
      {
        slug: "terra-preta-soils",
        qid: "Q1807448",
        wpTitle: "Terra preta",
        kind: "artifact",
        facet: "earth",
        name: "Terra Preta (Amazonian Dark Earths)",
        subtitle: "Self-regenerating biochar-enriched soil horizons",
        dateLabel: "c. 450 BCE–1500 CE",
        shortBlurb:
          "Rich in phosphorus, calcium, and stable black carbon from household cooking hearths, supporting dense orchard and manioc gardens.",
        longBlurb:
          "Studied worldwide today as a model for soil carbon sequestration and tropical agroforestry.",
        coords: [-54.7, -2.44],
        facts: [["Mechanism", "Low-pyrolysis charcoal + organic ash + sherds"]],
        relatedSlugs: ["marajoara-culture", "llanos-de-moxos"],
      },
      {
        slug: "marajoara-culture",
        qid: "Q2624476",
        wpTitle: "Marajoara culture",
        kind: "artifact",
        facet: "craft",
        name: "Marajoara Mound Ceramics",
        subtitle: "Lower Amazon estuary island civilization",
        dateLabel: "c. 400–1350 CE",
        shortBlurb:
          "Produced finely painted anthropomorphic burial urns, pubic tangas, and multi-hectare dry-season habitation mounds.",
        longBlurb:
          "Excavated by Anna Curtenius Roosevelt showing sustained urbanism led independently of Andean empires.",
        coords: [-49.6, -0.95],
        facts: [["Region", "Marajó Island, mouth of the Amazon"]],
        relatedSlugs: ["terra-preta-soils", "llanos-de-moxos"],
      },
      {
        slug: "llanos-de-moxos",
        qid: "Q2035965",
        wpTitle: "Llanos de Moxos (archaeology)",
        kind: "event",
        facet: "daily-life",
        name: "Llanos de Moxos Hydraulic Savanna",
        subtitle: "LiDAR-revealed canal & pyramid settlements",
        dateLabel: "c. 500–1400 CE",
        shortBlurb:
          "Transformed seasonal floodwaters in northern Bolivia into geometric raised-field farms, chevron fish traps, and walled urban towns.",
        longBlurb: "Mapped in 2022 LiDAR flights across dense forest islands of the Beni Basin.",
        coords: [-64.9, -14.8],
        facts: [["Discovery", "2022 airborne LiDAR mapped urban Casarabe sites"]],
        relatedSlugs: ["terra-preta-soils", "marajoara-culture"],
      },
    ],
  },
  {
    slug: "texcoco-nezahualcoyotl-1465",
    kind: "place",
    title: "Texcoco & Nezahualcoyotl: Flower-and-Song & Legal Codices (1465)",
    subtitle:
      "Nahuatl poet-king who engineered Tenochtitlan's dike and aqueduct, beside Huexotzinco painters using codices in colonial courts",
    eraLabel: "Triple Alliance · 1428–1531 CE",
    focalYear: 1465,
    yearSpan: [1430, 1531],
    region: "americas",
    coords: [-98.8967, 19.5294],
    zoom: 4.4,
    primaryQid: "Q379964",
    wpTitle: "Nezahualcoyotl (tlatoani)",
    headline:
      "Ruler of Texcoco in the Triple Alliance, poet-architect Nezahualcoyotl engineered a 16-kilometer stone dike keeping Lake Texcoco fresh—while singing in Nahuatl that gold and jade perish while 'in xochitl, in cuicatl' (flower and song) endure.",
    paragraphs: [
      "Too often compressed under Tenochtitlan's warlords, the Aztec Triple Alliance rested equally on Texcoco—a refined Acolhua city across the lake famous for law codes, music academies, and the terraced mountain water-gardens of Tetzcotzingo. After surviving his father's murder in hiding, tlatoani Nezahualcoyotl (1402–1472) designed the Chapultepec freshwater aqueduct and the monumental 16-kilometer dike sealing Tenochtitlan from salty eastern flood surges.",
      "Nezahualcoyotl's Nahuatl poetry preserved in the sixteenth-century Cantares Mexicanos questions transient imperial glory and celebrates Tloque Nahuaque ('Lord of the Near and Close'). Six decades later, in 1531, Nahua artists of neighboring Huexotzinco painted the Huexotzinco Codex on native amate bark paper—handing Hernán Cortés's own court a meticulous pictorial ledger of feathered banners, corn, and cloth extorted by corrupt Spanish judges, and winning restitution.",
    ],
    watchFor: [
      "Read Nahuatl flower-and-song poetry alongside the 1531 Huexotzinco Codex lawsuit to see Indigenous literacy fighting in colonial courts.",
      "Compare Nezahualcoyotl's hydraulic dikes across Lake Texcoco with Ming Grand Canal sluices built in the exact same decades.",
    ],
    arcs: [
      {
        id: "arc-p6-texcoco-beijing",
        kind: "craft",
        lenses: ["craft", "peoples"],
        from: ["Lake Texcoco", [-98.8967, 19.5294]],
        to: ["Ming Grand Canal", [116.4, 39.9]],
        label: "Fifteenth-Century Hydraulic Engineering on Two Continents",
        summary:
          "During the 1440s–1460s, Nezahualcoyotl engineered Lake Texcoco's salinity dike and Chapultepec aqueduct just as Ming hydraulic ministers defended Beijing's Grand Canal sluices.",
        dossierSlug: "beijing-grand-canal-1449",
      },
      {
        id: "arc-p6-texcoco-chimor",
        kind: "craft",
        lenses: ["routes", "voices"],
        from: ["Texcoco & Basin of Mexico", [-98.8967, 19.5294]],
        to: ["Chan Chan, Peru", [-79.07, -8.11]],
        label: "Pre-Contact Pacific Mesoamerican-Andean Metalworking Contrast",
        summary:
          "While Chimu artisans cast lost-wax tumi silver and gold along Peru's coast, Acolhua scholars in Texcoco wrote legal archives on amate paper and built botanical terraces.",
        dossierSlug: "chan-chan-chimor-1400",
      },
    ],
    beacons: [
      {
        id: "b-texcoco-nezahualcoyotl-1465",
        title: "Texcoco's Poet-King & Nahua Codices (1465)",
        placeLabel: "Texcoco & Mexico Valley",
        hook: "Hydraulic stone dikes, skeptical Nahuatl poetry, and an Indigenous legal victory on amate bark paper.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "texcoco",
    rulers: [
      {
        id: "r-texcoco-nezahualcoyotl",
        name: "Nezahualcoyotl (Acolmiztli)",
        role: "Tlatoani of Texcoco",
        reignLabel: "r. 1431–1472 CE",
        startYear: 1431,
        endYear: 1472,
        qid: "Q379964",
        highlight: true,
        blurb:
          "Poet, legal codifier, and hydraulic designer of Tenochtitlan's great dike and the mountain-carved Tetzcotzingo gardens.",
      },
      {
        id: "r-texcoco-nezahualpilli",
        name: "Nezahualpilli of Texcoco",
        role: "Astronomer-King of Texcoco",
        reignLabel: "r. 1472–1515 CE",
        startYear: 1472,
        endYear: 1515,
        parentIds: ["r-texcoco-nezahualcoyotl"],
        edgeKind: "parent",
        qid: "Q705091",
        blurb:
          "Established an astronomical rooftop observatory in Texcoco and governed the Triple Alliance's legal appeals council until 1515.",
      },
    ],
    contemporaries: [
      {
        name: "King Sejong the Great",
        role: "Joseon Monarch",
        place: "Hanyang (Seoul)",
        region: "east-asia",
        birthYear: 1397,
        deathYear: 1450,
        qid: "Q213870",
        blurb:
          "Sponsored Hangul script, rain gauges, and astronomical clocks in Seoul during Nezahualcoyotl's early reign in Texcoco.",
      },
      {
        name: "Pachacuti",
        role: "Sapa Inca",
        place: "Cusco",
        region: "americas",
        birthYear: 1418,
        deathYear: 1471,
        qid: "Q202336",
        blurb:
          "Redesigned Cusco in fitted masonry and initiated Tawantinsuyu highway expansion alongside Nezahualcoyotl's Basin of Mexico reforms.",
      },
    ],
    entities: [
      {
        slug: "nezahualcoyotl-poet-king",
        qid: "Q379964",
        wpTitle: "Nezahualcoyotl (tlatoani)",
        kind: "person",
        facet: "rulers",
        name: "Nezahualcoyotl ('Fasting Coyote')",
        subtitle: "Poet-philosopher, architect, and king of Texcoco",
        dateLabel: "1402–1472 CE",
        shortBlurb:
          "Built a musical and poetic academy in Texcoco, legislated eighty civic ordinances, and designed flood-control stonework for Lake Texcoco.",
        longBlurb:
          "Remembered in Nahua histories and Fernando de Alva Ixtlilxochitl's chronicles for building a waterless, bloodless temple alongside traditional state cults.",
        coords: [-98.8967, 19.5294],
        facts: [["Legacy", "16 km Lake Texcoco dike & Tetzcotzingo baths"]],
        relatedSlugs: ["chapultepec-aqueduct", "huexotzinco-codex"],
      },
      {
        slug: "chapultepec-aqueduct",
        qid: "Q523194",
        wpTitle: "Chapultepec",
        kind: "artifact",
        facet: "craft",
        name: "Chapultepec Freshwater Aqueduct",
        subtitle: "Dual-channel stone & clay pipeline across Lake Texcoco",
        dateLabel: "Engineered c. 1466 CE",
        shortBlurb:
          "Two parallel mortar troughs fed spring water from Chapultepec hill across brackish lake waters so one channel remained running while the other was cleaned.",
        longBlurb:
          "Sustained hundreds of thousands of residents across island Tenochtitlan and chinampa gardens.",
        coords: [-99.182, 19.42],
        facts: [["Engineer", "Designed by Nezahualcoyotl for Moctezuma I"]],
        relatedSlugs: ["nezahualcoyotl-poet-king", "huexotzinco-codex"],
      },
      {
        slug: "huexotzinco-codex",
        qid: "Q928233",
        wpTitle: "Huexotzinco Codex",
        kind: "work",
        facet: "voices",
        name: "1531 Huexotzinco Legal Codex",
        subtitle: "Indigenous pictorial evidence presented in colonial court",
        dateLabel: "1531 CE",
        shortBlurb:
          "Eight sheets of painted amate paper tallying gold-and-feather Virgin of Guadalupe banners, sandals, and maize seized by the first Audiencia.",
        longBlurb:
          "Preserved at the Library of Congress as one of early Mexico's clearest legal testimonies by Nahua scribes.",
        coords: [-98.407, 19.16],
        facts: [["Medium", "Native amate ficus-bark paper, 8 sheets"]],
        relatedSlugs: ["nezahualcoyotl-poet-king", "chapultepec-aqueduct"],
      },
    ],
  },
  {
    slug: "cocoliztli-epidemics-mexico-1545",
    kind: "place",
    title: "1545–1576 Cocoliztli Epidemics: Mesoamerica's Cataclysm (1545)",
    subtitle:
      "Hemorrhagic fever waves killing 50–80% of surviving Nahua and Mixtec towns, documented by Florentine Codex scribes and ancient DNA",
    eraLabel: "Early Colonial Mexico · 1545–1581 CE",
    focalYear: 1545,
    yearSpan: [1545, 1581],
    region: "americas",
    coords: [-99.1375, 19.4511],
    zoom: 4.4,
    primaryQid: "Q63472138",
    wpTitle: "Cocoliztli epidemics",
    headline:
      "Twenty-four years after Tenochtitlan fell, two hemorrhagic plagues—called cocoliztli ('pestilence') by terrified Nahua chroniclers—killed between five and fifteen million people across highland Mexico under forced resettlement.",
    paragraphs: [
      "While smallpox had struck in 1520, worse demographic devastation followed in 1545–1548 and 1576–1581, when high fever, bleeding from the ears and eyes, jaundice, and black tongue wiped out whole villages across the Valley of Mexico and Oaxaca. Spanish royal physician Francisco Hernández performed autopsies in 1576 unable to recognize the disease, while Nahua scribes at Tlatelolco drew corpses piled inside silent courtyards in the Aubin and Florentine codices.",
      "Epidemic deaths were magnified by colonial congregación policies crowding weakened survivors into dense tax villages amid silver-mining droughts. In 2018, ancient DNA extracted from buried teeth in Teposcolula-Yucundaa identified Salmonella enterica Paratyphi C in 1545 victims—illustrating how Old World pathogens interacted catastrophically with colonial displacement and drought.",
    ],
    watchFor: [
      "Consult Nahua-Spanish testimonies inside Bernardino de Sahagún's Florentine Codex compiled in Tlatelolco during these very outbreaks.",
      "Contrast sixteenth-century demographic collapse in Mexico with simultaneous Eurasian merchant expansion along Baku and Benin.",
    ],
    arcs: [
      {
        id: "arc-p6-cocoliztli-benin",
        kind: "plague",
        lenses: ["shocks", "peoples"],
        from: ["Tlatelolco & Teposcolula", [-99.1375, 19.4511]],
        to: ["Benin & Atlantic Coast", [5.62, 6.33]],
        label: "Sixteenth-Century Atlantic Disease & Forced-Labor Shockwave",
        summary:
          "As highland Mesoamerican labor perished in the 1545–1576 cocoliztli epidemics, trans-Atlantic slaving circuits forcibly dragged West African laborers across the ocean into silver mines and plantations.",
        dossierSlug: "benin-west-africa-1515",
      },
      {
        id: "arc-p6-cocoliztli-baku",
        kind: "science",
        lenses: ["shocks", "routes"],
        from: ["Central Mexico", [-99.1375, 19.4511]],
        to: ["Caspian / Baku Basin", [49.86, 40.4]],
        label: "Tree-Ring Megadroughts Across the Sixteenth Century",
        summary:
          "Paleoclimate tree-ring records document severe mid-sixteenth-century Mexican megadroughts intensifying rodent and enteric pathogen cycles in 1545 and 1576.",
        dossierSlug: "baku-caspian-naphtha-1585",
      },
    ],
    beacons: [
      {
        id: "b-cocoliztli-epidemics-mexico-1545",
        title: "Cocoliztli Epidemics & Tlatelolco Witness (1545)",
        placeLabel: "Tlatelolco & Oaxaca, Mexico",
        hook: "Devastating 1545 and 1576 hemorrhagic epidemics recorded by Nahua artists and identified in 2018 dental DNA.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-coco-mendoza",
        name: "Antonio de Mendoza",
        role: "First Viceroy of New Spain",
        reignLabel: "Viceroy 1535–1550 CE",
        startYear: 1535,
        endYear: 1550,
        qid: "Q379617",
        highlight: true,
        blurb:
          "Governed New Spain during the 1545–1548 cocoliztli catastrophe and commissioned the bilingual Codex Mendoza tribute record.",
      },
      {
        id: "r-coco-martin-de-la-cruz",
        name: "Martín de la Cruz & Juan Badiano",
        role: "Nahua Physician & Latin Translator at Tlatelolco",
        reignLabel: "fl. 1552 CE",
        startYear: 1500,
        endYear: 1560,
        parentIds: ["r-coco-mendoza"],
        edgeKind: "predecessor",
        blurb:
          "Compiled the 1552 Libellus de Medicinalibus Indorum Herbis (Badianus Manuscript), preserving Nahua botanical pharmacology amid devastating epidemics.",
      },
    ],
    contemporaries: [
      {
        name: "Chimalpahin Quauhtlehuanitzin",
        role: "Nahua Historian",
        place: "Chalco / Mexico City",
        region: "americas",
        birthYear: 1579,
        deathYear: 1660,
        qid: "Q1073129",
        blurb:
          "Logged parish death tolls and Nahua civic endurance in Nahuatl annals born in the immediate wake of 1576 cocoliztli.",
      },
      {
        name: "Akbar",
        role: "Mughal Emperor",
        place: "Fatehpur Sikri",
        region: "south-asia",
        birthYear: 1542,
        deathYear: 1605,
        qid: "Q8597",
        blurb:
          "Consolidated Mughal northern India while New Spain's surviving Nahua towns reeled from recurrent 1545–1576 mortality.",
      },
    ],
    entities: [
      {
        slug: "cocoliztli-epidemics",
        qid: "Q63472138",
        wpTitle: "Cocoliztli epidemics",
        kind: "event",
        facet: "earth",
        name: "1545 & 1576 Cocoliztli Waves",
        subtitle: "Mesoamerican demographic collapse",
        dateLabel: "1545–1548 & 1576–1581 CE",
        shortBlurb:
          "Killed over half of highland New Spain's Indigenous population; ancient tooth-pulp genomes from Oaxaca implicated Salmonella enterica Paratyphi C.",
        longBlurb:
          "Recorded visually in Codex Telleriano-Remensis and described clinically by Francisco Hernández.",
        coords: [-99.1375, 19.4511],
        facts: [["Biology", "Ancient DNA from Teposcolula-Yucundaa (2018)"]],
        relatedSlugs: ["florentine-codex", "bernardino-de-sahagun"],
      },
      {
        slug: "florentine-codex",
        qid: "Q1106019",
        wpTitle: "Florentine Codex",
        kind: "work",
        facet: "voices",
        name: "The Florentine Codex",
        subtitle: "12-book bilingual Nahuatl-Spanish encyclopedia",
        dateLabel: "Compiled c. 1545–1577 CE",
        shortBlurb:
          "Co-authored by Nahua elders and younger trilingual scribes of Colegio de Santa Cruz at Tlatelolco in 2,400 pages and 2,000 painted scenes.",
        longBlurb:
          "Book XI details Nahua herbal medicine and botany while Book XII records Mexica testimonies of the conquest and plagues.",
        coords: [-99.1375, 19.4511],
        facts: [["Scriptorium", "Colegio de Santa Cruz de Tlatelolco"]],
        relatedSlugs: ["cocoliztli-epidemics", "bernardino-de-sahagun"],
      },
      {
        slug: "bernardino-de-sahagun",
        qid: "Q379972",
        wpTitle: "Bernardino de Sahagún",
        kind: "person",
        facet: "craft",
        name: "Bernardino de Sahagún & Nahua Scribes",
        subtitle: "Franciscan lexicographer & Tlatelolco team",
        dateLabel: "1499–1590 CE",
        shortBlurb:
          "Worked alongside named Nahua scholars Antonio Valeriano, Alonso Vegerano, Martín Jacobita, and Pedro de San Buenaventura to save Nahuatl primary voices.",
        longBlurb:
          "Philip II confiscated his Spanish papers in 1577, yet the complete illuminated manuscript reached Florence safely.",
        coords: [-99.1375, 19.4511],
        facts: [["Co-editors", "Nahua trilingual scholars at Tlatelolco"]],
        relatedSlugs: ["cocoliztli-epidemics", "florentine-codex"],
      },
    ],
  },
  {
    slug: "komnene-pantokrator-byzantium-1140",
    kind: "place",
    title: "Anna Komnene & Pantokrator Hospital: Byzantium's Attic Polymath (1140)",
    subtitle:
      "Constantinople's princess-historian writing the Alexiad inside the convent whose family charter funded a 50-bed teaching hospital",
    eraLabel: "Komnenian Byzantium · 1081–1153 CE",
    focalYear: 1140,
    yearSpan: [1081, 1153],
    region: "europe",
    coords: [28.9572, 41.0197],
    zoom: 4.3,
    primaryQid: "Q179284",
    wpTitle: "Anna Komnene",
    headline:
      "Confined to Constantinople's Kecharitomene convent after a failed dynastic succession bid, Byzantine princess Anna Komnene drafted the fifteen-book Alexiad—while her brother's 1136 Pantokrator hospital charter paid salaried male and female physicians across five specialized wards.",
    paragraphs: [
      "Educated covertly and then openly in Homer, Aristotle, Euclidean geometry, and military siege mechanics, Anna Komnene (1083–1153) witnessed Norman invasions, First Crusade armies demanding passage through Constantinople, and Bogomil heretics burned in the Hippodrome. After failing to secure the throne over her brother John II Komnenos, she turned the Kecharitomene monastery into an Aristotelian commentary salon and authored the Alexiad around 1148.",
      "Just down the ridge stood the Monastery of Christ Pantokrator (modern Zeyrek Mosque), whose extraordinary 1136 CE Typikon charter details a 50-bed civilian teaching hospital divided into surgical, acute medical, and women's wards—complete with female doctors paid half-rations of money plus wheat, copper laundry pots, baths twice weekly, and a medical school teaching Galen.",
    ],
    watchFor: [
      "Read Anna Komnene's Preface to the Alexiad (preserved in Wikisource—stripped of Victorian editorial moralizing) to hear her scholarly defense of women's historical voice.",
      "Notice how Byzantine salaried hospitals differed structurally from medieval western European monastic alms-houses.",
    ],
    arcs: [
      {
        id: "arc-p6-komnene-bagan",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Constantinople", [28.9572, 41.0197]],
        to: ["Bagan, Myanmar", [94.86, 21.17]],
        label: "Twelfth-Century Monastic Capitals Across Eurasia",
        summary:
          "As Bagan built brick monastic hospitals and ordination halls along the Irrawaddy, Constantinople endowed salaried Pantokrator wards with pharmaceutical spice budgets.",
        dossierSlug: "bagan-irrawaddy-1100",
      },
      {
        id: "arc-p6-komnene-hangzhou",
        kind: "science",
        lenses: ["voices", "craft"],
        from: ["Kecharitomene Scriptorium", [28.9572, 41.0197]],
        to: ["Song Hangzhou", [120.15, 30.27]],
        label: "Female Literary & Historical Genius in the 1140s",
        summary:
          "During the same mid-twelfth-century decades Anna Komnene wrote the Alexiad in Greek, Song poet Li Qingzhao wrote brilliant ci lyrics and art colophons in Hangzhou.",
        dossierSlug: "hangzhou-song-printing-1200",
      },
    ],
    beacons: [
      {
        id: "b-komnene-pantokrator-byzantium-1140",
        title: "Anna Komnene & Pantokrator Hospital (1140)",
        placeLabel: "Constantinople (Istanbul)",
        hook: "Byzantium's princess-historian writing the Alexiad beside a 50-bed teaching hospital staffed with female doctors.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "byzantine-empire",
    rulers: [
      {
        id: "r-byz-alexios-i",
        name: "Alexios I Komnenos",
        role: "Byzantine Emperor",
        reignLabel: "r. 1081–1118 CE",
        startYear: 1081,
        endYear: 1118,
        qid: "Q41600",
        highlight: true,
        blurb:
          "Reformed Byzantine hyperpyron gold coinage, navigated First Crusade diplomacy, and served as central protagonist of daughter Anna's Alexiad.",
      },
      {
        id: "r-byz-john-ii",
        name: "John II Komnenos & Piroska-Eirene",
        role: "Co-Founders of Pantokrator Hospital",
        reignLabel: "r. 1118–1143 CE",
        startYear: 1118,
        endYear: 1143,
        parentIds: ["r-byz-alexios-i"],
        edgeKind: "parent",
        qid: "Q41628",
        blurb:
          "With Empress Piroska of Hungary, drafted the detailed 1136 Pantokrator Typikon financing physicians, pharmacists, and public surgical beds.",
      },
    ],
    contemporaries: [
      {
        name: "Li Qingzhao",
        role: "Song Poet & Antiquarian",
        place: "Hangzhou, China",
        region: "east-asia",
        birthYear: 1084,
        deathYear: 1155,
        qid: "Q464470",
        blurb:
          "Cataloged bronze inscriptions and composed searing Song lyrics of wartime exile in the exact decades Anna wrote the Alexiad.",
      },
      {
        name: "Kalhana",
        role: "Kashmiri Poet-Historian",
        place: "Srinagar, Kashmir",
        region: "south-asia",
        birthYear: 1100,
        deathYear: 1155,
        qid: "Q1397476",
        blurb:
          "Finished the critical Rajatarangini history of Kashmir in 1148 CE—the very year Anna finalized her Greek Alexiad.",
      },
    ],
    entities: [
      {
        slug: "anna-komnene",
        qid: "Q179284",
        wpTitle: "Anna Komnene",
        kind: "person",
        facet: "voices",
        name: "Anna Komnene",
        subtitle: "Porphyrogenita princess, Aristotelian patron & historian",
        dateLabel: "1083–c. 1153 CE",
        shortBlurb:
          "Commissioned Michael of Ephesus to fill gaps in Aristotelian commentaries while weaving diplomatic archives and eyewitness battles into 15 Attic Greek books.",
        longBlurb:
          "Candidly portrays crusader Bohemond, crossbow mechanics, and court medicine without hiding her own political grief.",
        coords: [28.9572, 41.0197],
        facts: [["Title", "Porphyrogenita ('Born in the Purple')"]],
        relatedSlugs: ["alexiad-chronicle", "byzantine-medicine"],
      },
      {
        slug: "alexiad-chronicle",
        qid: "Q177359",
        wpTitle: "Alexiad",
        kind: "work",
        facet: "rulers",
        name: "The Alexiad (c. 1148 CE)",
        subtitle: "Fifteen-book political & military history",
        dateLabel: "Completed c. 1148 CE",
        shortBlurb:
          "Covers 1069–1118 CE from Norman, Pecheneg, and Seljuk wars to the First Crusade through imperial treaties and family correspondence.",
        longBlurb:
          "Remains our richest Greek narrative of twelfth-century Byzantine-Crusader mutual suspicion.",
        coords: [28.9572, 41.0197],
        facts: [["Scope", "15 books covering 1069–1118 CE"]],
        relatedSlugs: ["anna-komnene", "byzantine-medicine"],
      },
      {
        slug: "byzantine-medicine",
        qid: "Q1018751",
        wpTitle: "Byzantine medicine",
        kind: "artifact",
        facet: "craft",
        name: "Pantokrator Teaching Hospital & Wards",
        subtitle: "1136 CE salaried urban medical charter",
        dateLabel: "Chartered 1136 CE",
        shortBlurb:
          "Pantokrator Typikon itemized 50 regular beds, emergency extras, herbalist teams, female doctors (iatrainai), and teaching stipends.",
        longBlurb: "Church survives today as Zeyrek Mosque overlooking the Golden Horn.",
        coords: [28.9572, 41.0197],
        facts: [["Staffing", "Doctors paid money + wheat + firewood rations"]],
        relatedSlugs: ["anna-komnene", "alexiad-chronicle"],
      },
    ],
  },
  {
    slug: "novgorod-birchbark-onfim-1250",
    kind: "place",
    title: "Novgorod Republic: Birchbark Notes & Onfim's Homework (1250)",
    subtitle:
      "Waterlogged Hanseatic merchant streets preserving 1,100+ vernacular birchbark notes from loanwives, peasants, and seven-year-old Onfim",
    eraLabel: "Novgorod Republic · 1136–1478 CE",
    focalYear: 1250,
    yearSpan: [1136, 1380],
    region: "europe",
    coords: [31.2753, 58.5214],
    zoom: 4.3,
    primaryQid: "Q151536",
    wpTitle: "Novgorod Republic",
    headline:
      "Beneath Novgorod's wooden plank streets, oxygen-free mud preserved more than 1,100 birchbark letters scribbled with bone styluses—showing everyday wives dunning debtors, peasants demanding fair rents, and seven-year-old Onfim drawing himself on horseback.",
    paragraphs: [
      "While Kiev and Vladimir fell to Mongol armies in 1237–1240 CE, northwestern forest-marsh Novgorod escaped sacking behind spring thaws and functioned as an autonomous merchant republic trading squirrel pelts and beeswax to Hanseatic Gotland and Lübeck for Flemish wool and Rhenish silver. Civic disputes went before the public Veche bell-assembly alongside an elected archbishop and prince hired by contract.",
      "Beginning in 1951, excavations into Novgorod's anoxic street muck uncovered a revelation in medieval social literacy: over a thousand rolled sheets of inner birch bark (gramoty) written by common citizens without parchment cost. Letter #9 records divorced wife Gostyata demanding her dowry back; Letter #531 sees Anna begging her brother to defend her against slanderers; and between 1240 and 1260, seven-year-old Onfim practiced his Cyrillic alphabet on scraps #199–210 before doodling winged beasts and 'Onfim slays his enemy!'",
    ],
    watchFor: [
      "Compare Novgorod's vernacular everyday literacy on cheap birch bark with Hangzhou's woodblock chapbooks and Goryeo metal type.",
      "Inspect Onfim's actual #199–206 birchbark doodles alongside serious medieval contracts signed by merchant widows.",
    ],
    arcs: [
      {
        id: "arc-p6-novgorod-ganghwa",
        kind: "script",
        lenses: ["voices", "craft"],
        from: ["Novgorod Republic", [31.2753, 58.5214]],
        to: ["Ganghwa Island, Goryeo", [126.48, 37.74]],
        label: "Two Survivors at Opposite Edges of the Mongol Conquests",
        summary:
          "While Goryeo's refugee court carved 81,000 Tripitaka blocks on Ganghwa Island, marsh-protected Novgorod paid tribute without being sacked and kept street literacy thriving.",
        dossierSlug: "goryeo-ganghwa-1234",
      },
      {
        id: "arc-p6-novgorod-hangzhou",
        kind: "craft",
        lenses: ["routes", "voices"],
        from: ["Novgorod Plank Streets", [31.2753, 58.5214]],
        to: ["Hangzhou Markets", [120.15, 30.27]],
        label: "Non-Elite Everyday Literacy Revolution",
        summary:
          "Birchbark notes in Russia and cheap woodblock manuals in Song China show everyday merchants and women writing outside Latin or court chanceries.",
        dossierSlug: "hangzhou-song-printing-1200",
      },
    ],
    beacons: [
      {
        id: "b-novgorod-birchbark-onfim-1250",
        title: "Novgorod Birchbark Letters & Onfim (1250)",
        placeLabel: "Veliky Novgorod, Russia",
        hook: "Over 1,100 mud-preserved birchbark letters—debt notes, women's lawsuits, and 7-year-old Onfim's homework sketches.",
        lenses: ["voices", "peoples", "routes"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "novgorod-republic",
    rulers: [
      {
        id: "r-novgorod-alexander-nevsky",
        name: "Alexander Nevsky",
        role: "Contracted Prince of Novgorod",
        reignLabel: "Novgorod Years · 1236–1252 CE",
        startYear: 1236,
        endYear: 1252,
        qid: "Q174044",
        highlight: true,
        blurb:
          "Defeated Swedish forces on the Neva (1240) and Livonian Knights on Lake Peipus (1242), later securing Golden Horde tax stability for Novgorod.",
      },
      {
        id: "r-novgorod-spiridon",
        name: "Archbishop Spiridon of Novgorod",
        role: "Elected Civic Archbishop",
        reignLabel: "1229–1249 CE",
        startYear: 1229,
        endYear: 1249,
        parentIds: ["r-novgorod-alexander-nevsky"],
        edgeKind: "predecessor",
        blurb:
          "Managed treasury weights, diplomacy with Lübeck merchants, and city chronicle archives during the turbulent 1230s–1240s.",
      },
    ],
    contemporaries: [
      {
        name: "Batu Khan",
        role: "Founder of the Golden Horde",
        place: "Sarai, Lower Volga",
        region: "central-asia-steppe",
        birthYear: 1205,
        deathYear: 1255,
        qid: "Q171451",
        blurb:
          "Ruled the Kipchak Steppe from Sarai, levying silver tribute across Rus principalities while leaving Novgorod intact.",
      },
      {
        name: "Choe U",
        role: "Goryeo Military Regent",
        place: "Ganghwa Island",
        region: "east-asia",
        birthYear: 1166,
        deathYear: 1249,
        qid: "Q705092",
        blurb:
          "Moved Korea's court onto Ganghwa Island to resist Mongol armies and sponsor metal movable type.",
      },
    ],
    entities: [
      {
        slug: "birch-bark-letters",
        qid: "Q865595",
        wpTitle: "Birch bark manuscript",
        kind: "artifact",
        facet: "voices",
        name: "Novgorod Birchbark Corpus (Gramoty)",
        subtitle: "1,100+ everyday medieval birch-bark notes",
        dateLabel: "11th–15th c. CE",
        shortBlurb:
          "Incised without ink using bone styluses on boiled inner birch bark; reveals high vernacular female and artisan literacy in Old Novgorodian.",
        longBlurb:
          "Deciphered linguistically by Andrey Zaliznyak, proving distinct northern East Slavic grammar.",
        coords: [31.2753, 58.5214],
        facts: [["Count", "Over 1,100 excavated in Novgorod alone"]],
        relatedSlugs: ["onfim-drawings", "novgorod-veche"],
      },
      {
        slug: "onfim-drawings",
        qid: "Q3891932",
        wpTitle: "Onfim",
        kind: "person",
        facet: "daily-life",
        name: "Onfim (Schoolboy of Novgorod)",
        subtitle: "Seven-year-old boy behind birchbarks #199–210",
        dateLabel: "fl. c. 1240–1260 CE",
        shortBlurb:
          "Wrote Cyrillic syllable drills ('ba, va, ga...') and psalms before turning the sheet over to draw six-fingered knights saying 'I am a wild beast.'",
        longBlurb:
          "Unearthed in July 1956 at the Nerevsky excavation trench and preserved in Moscow and Novgorod.",
        coords: [31.2753, 58.5214],
        facts: [["Find", "12 birchbark homework scraps (#199–210)"]],
        relatedSlugs: ["birch-bark-letters", "novgorod-veche"],
      },
      {
        slug: "novgorod-veche",
        qid: "Q847696",
        wpTitle: "Veche",
        kind: "event",
        facet: "rulers",
        name: "The Novgorod Veche Assembly",
        subtitle: "Public civic assembly & treaty tribunal",
        dateLabel: "1136–1478 CE",
        shortBlurb:
          "Summoned by bell at Yaroslav's Court to approve military princes, appoint posadnik mayors, and judge Hanseatic trade disputes.",
        longBlurb:
          "Ended in 1478 when Ivan III of Moscow confiscated the Veche bell and hauled it away.",
        coords: [31.281, 58.518],
        facts: [["Symbol", "The Novgorod Veche Bell (confiscated 1478)"]],
        relatedSlugs: ["birch-bark-letters", "onfim-drawings"],
      },
    ],
  },
  {
    slug: "ragusa-dubrovnik-quarantine-1416",
    kind: "place",
    title: "Republic of Ragusa: 1377 Quarantine & 1416 Slave-Trade Ban (1416)",
    subtitle:
      "Adriatic merchant city pioneering thirty-to-forty-day plague quarantine and banning Mediterranean slave trading in Liber Viridis",
    eraLabel: "Ragusan Republic · 1358–1558 CE",
    focalYear: 1416,
    yearSpan: [1358, 1558],
    region: "europe",
    coords: [18.0667, 42.65],
    zoom: 4.5,
    primaryQid: "Q208169",
    wpTitle: "Republic of Ragusa",
    headline:
      "Wedged diplomatically between Venice and the Ottoman Empire, Adriatic Ragusa (Dubrovnik) invented statutory maritime quarantine in 1377—and on 27 January 1416 outlawed every citizen from buying or selling enslaved people.",
    paragraphs: [
      "Breaking free from Venetian rule in 1358 while paying nominal tribute first to Hungary and later to the Ottoman Porte, the patrician Maritime Republic of Ragusa turned Dubrovnik's limestone port into an indispensable neutral clearinghouse between Bosnian silver mines and Italian textiles. Term-limited Rectors served single months inside the Rector's Palace so no ruler could entrench family tyranny.",
      "Two entries in Ragusa's statutory 'Green Book' (Liber Viridis) stand out globally. On 27 July 1377, the Great Council ordered every arriving ship and caravan from plague zones held thirty days ('trentina', later extended to forty days = 'quarantena') on neighboring islets with fresh air and bread rations—giving every modern language the word quarantine. Then on 27 January 1416, condemning human trafficking in Bosnia and the Adriatic as 'base, wicked, and abominable,' the council passed an explicit 75-to-3 ban on all slave trading under heavy fine and imprisonment.",
    ],
    watchFor: [
      "Read both Liber Viridis statutes (1377 plague detention and 1416 slave-trade prohibition) in contrast to Venice's simultaneous Mediterranean slave markets.",
      "Connect Ragusa's 1377 quarantine statute directly back to the 1348 Black Death across Caffa and Cairo.",
    ],
    arcs: [
      {
        id: "arc-p6-ragusa-blackdeath",
        kind: "plague",
        lenses: ["shocks", "craft"],
        from: ["Messina & Caffa (1348)", [15.55, 38.19]],
        to: ["Dubrovnik / Ragusa", [18.0667, 42.65]],
        label: "From 1348 Plague Chaos to 1377 Quarantine Law",
        summary:
          "Ragusa lost nearly half its population in 1348; twenty-nine years later its council turned empirical ship-tracking into permanent Mediterranean public-health law.",
        dossierSlug: "black-death-1348",
      },
      {
        id: "arc-p6-ragusa-cairo",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Ragusa (Dubrovnik)", [18.0667, 42.65]],
        to: ["Alexandria & Cairo", [31.26, 30.05]],
        label: "Adriatic Argosy Convoys & Neutral Ottoman-Mamluk Trade",
        summary:
          "Neutral Ragusan 'argosy' merchantmen carried Bosnian silver, woolen broadcloth, and spice bills between Alexandria, Bursa, and Southampton.",
        dossierSlug: "cairo-mamluk-1450",
      },
    ],
    beacons: [
      {
        id: "b-ragusa-dubrovnik-quarantine-1416",
        title: "Ragusa 1377 Quarantine & 1416 Ban (1416)",
        placeLabel: "Dubrovnik, Croatia",
        hook: "How Dubrovnik coined 'quarantine' in 1377 and outlawed slave trading in 1416 in its Liber Viridis statutes.",
        lenses: ["shocks", "peoples", "voices"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "republic-of-ragusa",
    rulers: [
      {
        id: "r-ragusa-great-council-1377",
        name: "Great Council of Ragusa (1377)",
        role: "Enactors of Maritime Trentina",
        reignLabel: "Statute of 27 July 1377 CE",
        startYear: 1358,
        endYear: 1400,
        highlight: true,
        blurb:
          "Ordered incoming crews from infected regions isolated on Mrkan, Bobara, and Cavtat for thirty days under salaried health officers.",
      },
      {
        id: "r-ragusa-great-council-1416",
        name: "Great Council of 27 January 1416",
        role: "75–3 Vote Outlawing Slave Trade",
        reignLabel: "Liber Viridis · 1416 CE",
        startYear: 1400,
        endYear: 1450,
        parentIds: ["r-ragusa-great-council-1377"],
        edgeKind: "predecessor",
        blurb:
          "Criminalized buying, selling, or transporting enslaved persons by any Ragusan citizen or vessel—carrying 6-month jail terms plus per-person fines.",
      },
    ],
    contemporaries: [
      {
        name: "Christine de Pizan",
        role: "Political Author & Poet",
        place: "Paris",
        region: "europe",
        birthYear: 1364,
        deathYear: 1430,
        qid: "Q234816",
        blurb:
          "Wrote The Book of the City of Ladies and peace treatises in France during the decade Ragusa banned slave trading.",
      },
      {
        name: "Zheng He",
        role: "Ming Fleet Admiral",
        place: "Nanjing / Indian Ocean",
        region: "east-asia",
        birthYear: 1371,
        deathYear: 1433,
        qid: "Q7333",
        blurb:
          "Commanded treasure voyages reaching Aden and Malindi while Ragusan argosy merchantmen crossed the Levant.",
      },
    ],
    entities: [
      {
        slug: "dubrovnik-maritime-quarantine",
        qid: "Q182899",
        wpTitle: "Quarantine",
        kind: "event",
        facet: "earth",
        name: "1377 Ragusan Plague Quarantine Law",
        subtitle: "World's earliest standing maritime isolation law",
        dateLabel: "27 July 1377 CE",
        shortBlurb:
          "Allowed Ragusa to stay open for Baltic-to-Levant trade without repeating the total border panic of 1348.",
        longBlurb:
          "Backed by purpose-built stone Lazareti reception compounds outside Ploce Gate still standing today.",
        coords: [18.0667, 42.65],
        facts: [["Term", "Trentina (30d, 1377) -> Quarantena (40d)"]],
        relatedSlugs: ["dubrovnik-city-archive", "marin-drzic"],
      },
      {
        slug: "dubrovnik-city-archive",
        qid: "Q1722",
        wpTitle: "Dubrovnik",
        kind: "artifact",
        facet: "exchange",
        name: "Dubrovnik & the Liber Viridis Archive",
        subtitle: "Statutes, notary ledgers, and 1416 anti-slavery law",
        dateLabel: "13th–19th c. CE",
        shortBlurb:
          "Sponza Palace archives preserve centuries of neutral maritime treaties, marine insurance policies, and the 1416 abolition decree.",
        longBlurb:
          "Survived earthquakes and modern sieges to anchor Mediterranean economic historiography.",
        coords: [18.0667, 42.65],
        facts: [["Archive", "State Archives of Dubrovnik (Sponza Palace)"]],
        relatedSlugs: ["dubrovnik-maritime-quarantine", "marin-drzic"],
      },
      {
        slug: "marin-drzic",
        qid: "Q380525",
        wpTitle: "Marin Držić",
        kind: "person",
        facet: "voices",
        name: "Marin Držić (Vidra)",
        subtitle: "Renaissance playwright & Ragusan satirist",
        dateLabel: "1508–1567 CE",
        shortBlurb:
          "Skewered greedy Ragusan patricians, scheming servants, and Adriatic bankers in Uncle Maroje (1551)—before plotting vainly in Florence to topple his home oligarchy.",
        longBlurb:
          "Pioneered razor-sharp Slavic-Italian street comedy rooted in Dubrovnik's busy port taverns.",
        coords: [18.0667, 42.65],
        facts: [["Masterwork", "Dundo Maroje (Uncle Maroje, 1551)"]],
        relatedSlugs: ["dubrovnik-maritime-quarantine", "dubrovnik-city-archive"],
      },
    ],
  },
];

export const P6_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "makuria-dongola-baqt-750": {
    "ellora-rashtrakuta-deccan-780":
      "Compare Faras Cathedral's painted saints with Rashtrakuta rock-cut monoliths at Ellora from the same mid-eighth century.",
  },
  "kano-zazzau-amina-1576": {
    "benin-west-africa-1515":
      "Trace Kano's indigo-dyed textiles and kola caravans south toward Benin's brass casters.",
  },
  "gondar-zara-yaqob-hatata-1667": {
    "amritsar-dara-shikoh-1708":
      "Pair Zara Yaqob's 1667 Ge'ez cave rationalism with Dara Shikoh's Persian philosophical translations.",
    "beijing-jesuit-observatory-1674":
      "Contrast Gondar's expulsion of Jesuit missionaries with Kangxi's astronomical court in Beijing.",
  },
  "pyu-sri-ksetra-myanmar-400": {
    "nalanda-gupta-420":
      "Follow Pali gold-leaf manuscripts from Magadha eastward into Sri Ksetra's brick citadels.",
    "aksum-red-sea-350":
      "Compare Aksumite gold coinage on the Red Sea with Pyu rising-sun silver across the Bay of Bengal.",
  },
  "nan-madol-pohnpei-1250": {
    "angkor-khmer-1190":
      "Compare Angkor Thom's laterite moats with Nan Madol's canal-linked artificial basalt islets.",
    "hangzhou-song-printing-1200":
      "See how stone sea walls defended Hangzhou Bay while Micronesian sailors barged basalt across Pohnpei's reef.",
  },
  "rapa-nui-rongorongo-1450": {
    "chan-chan-chimor-1400":
      "Look across the South Pacific between Rapa Nui's cobble gardens and Chimor's coastal irrigation capital.",
  },
  "arthashastra-ashoka-edicts-260bce": {
    "alexandria-maurya-250bce":
      "Follow Ashoka's named embassies from Kandahar directly toward Ptolemy II's Alexandria.",
    "taxila-gandhara-300bce":
      "Trace the Khyber-Helmand highway linking Taxila's Aramaic-Kharoshthi scribes to Kandahar.",
  },
  "vikramashila-atisa-pala-1040": {
    "bagan-irrawaddy-1100":
      "See Pala terracotta reliefs and monastic ground plans echo downstream in Bagan.",
  },
  "kashmir-kalhana-lal-ded-1148": {
    "komnene-pantokrator-byzantium-1140":
      "Compare Kalhana's 1148 Sanskrit source critique with Anna Komnene's Alexiad finished the exact same year.",
  },
  "sima-qian-ban-zhao-han-91bce": {
    "changan-silk-road-126bce":
      "Read Zhang Qian's western reports through the historian who preserved them in Shiji Chapter 123.",
    "meroe-kush-25bce":
      "Jump from Han bamboo-slip historiography to Kushite Meroitic steles on the Middle Nile.",
  },
  "silla-gyeongju-seondeok-640": {
    "panjikent-sogdian-merchants-680":
      "Follow Cobalt Mediterranean glass from Sogdian bazaars into Silla's royal gold-crowned tombs.",
    "palenque-maya-science-680":
      "Compare Cheomseongdae's granite solstice tower with Palenque's seventh-century Mayan astronomy.",
  },
  "an-lushan-du-fu-tang-755": {
    "changan-sogdiana-750":
      "See High Tang Chang'an on the eve of 755 before frontier armies tore the capital apart.",
    "tibetan-empire-samye-780":
      "Watch Tibetan cavalry sweep down the Hexi Corridor once An Lushan drained Tang border garrisons.",
  },
  "xiongnu-modu-steppe-198bce": {
    "changan-silk-road-126bce":
      "Understand how Modu's 198 BCE Heqin silk treaties set the stage for Han missions westward.",
  },
  "sogdian-ancient-letters-313": {
    "aksum-red-sea-350":
      "Compare fourth-century Sogdian caravan mailbags at Dunhuang with Aksum's Red Sea customs ports.",
  },
  "tibetan-empire-samye-780": {
    "changan-sogdiana-750":
      "Trace the road between Tang Chang'an and Dunhuang that ended at Lhasa's 821 bilingual peace pillar.",
    "baghdad-house-of-wisdom-830":
      "Cross the Pamirs between Tibetan Buddhist debate courts and Abbasid translation academies.",
  },
  "ugarit-hurrian-hymn-1250bce": {
    "bronze-age-collapse-1177bce":
      "Read the final kiln-baked invasion letters unearthed from Ugarit's 1185 BCE ash layer.",
    "anyang-yinxu-fu-hao-1200bce":
      "Compare Ugarit's 30-letter cuneiform alphabet with Shang China's contemporary oracle-bone script.",
  },
  "palmyra-zenobia-caravan-271": {
    "madurai-sangam-literature-200":
      "Follow Indian pepper and Gulf pearls north along Euphrates shipping routes into Palmyra's customs gates.",
  },
  "gondishapur-sasanians-panchatantra-550": {
    "justinian-plague-541":
      "Cross the Euphrates between Khosrow's Sanskrit-Pahlavi translation court and plague-struck Constantinople.",
  },
  "amazonia-terra-preta-moxos-1000": {
    "djenne-jeno-niger-delta-1050":
      "Compare Bolivia's canal-linked Casarabe mounds with Jenne-Jeno's polycentric floodplain town.",
    "bali-subak-temples-1071":
      "Compare Amazonian wetland water management with Bali's temple-timed subak rice terraces.",
  },
  "texcoco-nezahualcoyotl-1465": {
    "beijing-grand-canal-1449":
      "Compare Lake Texcoco's salinity dike and aqueduct with Ming Grand Canal lock engineering.",
    "chan-chan-chimor-1400":
      "Cross from Acolhua legal codices on Lake Texcoco to Chimor's desert irrigation capital.",
  },
  "cocoliztli-epidemics-mexico-1545": {
    "benin-west-africa-1515":
      "Follow how catastrophic Mesoamerican population loss accelerated coerced Atlantic labor networks.",
  },
  "komnene-pantokrator-byzantium-1140": {
    "bagan-irrawaddy-1100":
      "Compare Constantinople's 50-bed teaching hospital with Bagan's brick monastic complexes.",
    "hangzhou-song-printing-1200":
      "Read Anna Komnene's mid-twelfth-century prose beside Song China's literary circles in Hangzhou.",
  },
  "novgorod-birchbark-onfim-1250": {
    "goryeo-ganghwa-1234":
      "Visit two cities at opposite ends of Eurasia that endured the 1230s–1240s Mongol campaigns with intact archives.",
    "hangzhou-song-printing-1200":
      "Compare Novgorod's vernacular birchbark literacy with Hangzhou's booming woodblock bookshops.",
  },
  "ragusa-dubrovnik-quarantine-1416": {
    "black-death-1348":
      "See how 1348 pandemic devastation spurred Ragusa's pioneering 1377 maritime quarantine law.",
    "cairo-mamluk-1450":
      "Board neutral Ragusan argosy merchantmen carrying Bosnian silver and cloth toward Alexandria.",
  },
};

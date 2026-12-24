import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

/** 15 ancient & medieval braided crossroads dossiers across all eight world regions (Part B). */
export const BRAIDED_ANCIENT_B_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "ellora-rashtrakuta-deccan-780",
    kind: "place",
    title: "Ellora & the Rashtrakuta Three-Faith Rock Temples (780 CE)",
    subtitle:
      "Chiseled from top to bottom out of solid basalt cliff: Buddhist viharas, Hindu Kailasa, and Jain monoliths side by side",
    eraLabel: "Deccan Pluralist Age · 600–900 CE",
    focalYear: 780,
    yearSpan: [600, 900],
    region: "south-asia",
    coords: [75.18, 20.03],
    zoom: 4.7,
    primaryQid: "Q189616",
    wpTitle: "Ellora Caves",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["ellora-rashtrakuta-deccan-780"],
    headline:
      "Along one continuous two-kilometer Sahyadri basalt scarp, Deccan stonecutters carved Buddhist, Shaiva, and Jain sanctuaries from the living cliff downward.",
    paragraphs: [
      "Where earlier Ajanta monastic caves halted after Vakataka patronage faded, quarrymasters at Verul (Ellora) worked a sweeping two-kilometer basalt ridge across three overlapping centuries. Excavated cleanly from top ridge down to courtyard base—removing over 200,000 tons of volcanic rock without scaffolding—Cave 16 (Kailasa) under Rashtrakuta king Krishna I left an entire freestanding multi-story temple, flying bridges, and life-size stone elephants standing inside its own quarried canyon.",
      "Just steps apart along the same open path stood Buddhist Cave 12, Hindu Shaiva sanctuaries, and luminous Jain rock halls painted with cloud celestials. Rather than smashing older shrines as dynasties turned, Rashtrakuta monarchs like Kannada poet-king Amoghavarsha honored Jain logicians, patronized Sanskrit drama, welcomed Arab sea merchants from Konkan ports into tax-free mosques, and connected Deccan cotton routes straight into Abbasid Basra.",
    ],
    watchFor: [
      "Follow how cutting downward from sky to pavement ruled out additive mistakes—one cracked column meant re-engineering the entire hall.",
      "Notice Rashtrakuta ports like Chaul and Sanjan granting Muslim traders self-governing mosques recorded by Arab travelers al-Mas'udi.",
    ],
    arcs: [
      {
        id: "arc-ellora-konkan-basra",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Chaul & Konkan Ports", [72.92, 18.55]],
        to: ["Ellora & Manyakheta", [75.18, 20.03]],
        label: "Deccan Teak, Cotton & Arab Horse Imports",
        summary:
          "Abbasid chroniclers praised Rashtrakuta ('Balhara') rulers as India's most welcoming partners to Gulf sea merchants.",
      },
      {
        id: "arc-ellora-kaveri-jain",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Ellora Cave 32 Monolith", [75.18, 20.03]],
        to: ["Manyakheta Imperial Court", [77.17, 17.19]],
        label: "Kannada & Sanskrit Pluralist Patronage",
        summary:
          "Rashtrakuta poet-kings bridged Deccan vernacular Kannada aesthetics (Kavirajamarga) with rock-cut Jain math and philosophy.",
      },
    ],
    beacons: [
      {
        id: "b-ellora-rashtrakuta-deccan-780",
        title: "Ellora Cliff Monoliths",
        placeLabel: "Verul (Aurangabad), Maharashtra",
        hook: "A 2-km basalt cliff uniting Buddhist, Hindu, and Jain shrines carved from ceiling downward.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Krishna I (Rashtrakuta)",
        role: "Builder of Kailasa Monolith",
        reignLabel: "756–774 CE",
        startYear: 756,
        endYear: 774,
        highlight: true,
        blurb:
          "Ordered top-down excavation of Cave 16, leaving his amazed chief sculptor recorded as exclaiming: 'Oh, how did I make it?'",
      },
      {
        name: "Amoghavarsha I",
        role: "Scholar-King & Kannada Poet",
        reignLabel: "814–878 CE",
        startYear: 814,
        endYear: 878,
        qid: "Q3630862",
        blurb:
          "Ruled 64 years from Manyakheta while hosting Digambara Jain mathematician Mahavira and sponsoring peace over conquest.",
      },
    ],
    contemporaries: [
      {
        name: "Al-Khwarizmi in Baghdad",
        role: "Abbasid Astronomer",
        place: "Baghdad, Iraq",
        region: "west-asia-north-africa",
        birthYear: 780,
        deathYear: 850,
        blurb:
          "Translated Indian Siddhanta calculations into Arabic during Amoghavarsha's peaceful Rashtrakuta reign.",
      },
      {
        name: "Charlemagne at Aachen",
        role: "Carolingian Ruler",
        place: "Aachen, Europe",
        region: "europe",
        birthYear: 742,
        deathYear: 814,
        blurb:
          "Raised Aachen's vaulted stone chapel while Deccan quarrymen finished chiseling Ellora's Kailasa pavilion.",
      },
    ],
    entities: [
      {
        slug: "kailasa-monolith-cave16",
        qid: "Q1268562",
        wpTitle: "Kailasa Temple, Ellora",
        kind: "artifact",
        facet: "craft",
        name: "Cave 16 (Kailasa)",
        subtitle: "World's largest monolithic rock temple",
        dateLabel: "c. 757–783 CE",
        shortBlurb:
          "Cut downward out of a single living basalt cliff face, standing 30 meters tall amidst chiselled elephants and galleries.",
        longBlurb:
          "Builders started at cliff crest, carving roof finials first and emptying deep trenches downward through solid volcanic rock.",
        coords: [75.18, 20.03],
        facts: [
          ["Rock Removed", "Estimated 200,000+ tonnes by hand chisel and wedge"],
          ["Inscription", "Baroda grant records builder amazement at perfection"],
        ],
        relatedSlugs: ["rashtrakuta-deccan-empire", "amoghavarsha-poet-king", "ellora-caves-ridge"],
      },
      {
        slug: "rashtrakuta-deccan-empire",
        qid: "Q856691",
        wpTitle: "Rashtrakuta Empire",
        kind: "event",
        facet: "rulers",
        name: "Rashtrakuta Empire",
        subtitle: "Deccan bridge between North, South & Sea",
        dateLabel: "753–982 CE",
        shortBlurb:
          "Kannada dynasty uniting Konkan maritime trade, Central Indian diplomacy, and multilingual scholarly courts.",
        longBlurb:
          "Jain mathematician Mahaviracharya composed Ganita-sara-sangraha (850 CE) under Rashtrakuta protection, pioneering permutation formulas.",
        coords: [77.17, 17.19],
        facts: [
          ["Arabic Reputation", "Named among world's four greatest powers by Sulayman al-Tajir"],
          ["Languages", "Kannada, Sanskrit, Apabhramsha, Prakrit"],
        ],
        relatedSlugs: ["kailasa-monolith-cave16", "amoghavarsha-poet-king"],
      },
      {
        slug: "amoghavarsha-poet-king",
        qid: "Q3630862",
        wpTitle: "Amoghavarsha",
        kind: "person",
        facet: "voices",
        name: "Amoghavarsha Nrupatunga",
        subtitle: "Author-monarch of Kavirajamarga",
        dateLabel: "800–878 CE",
        shortBlurb:
          "Kannada-speaking ruler and Sanskrit writer who praised everyday people's dialect nuance above rigid royal pride.",
        longBlurb:
          "When epidemic famine struck the Deccan, Amoghavarsha famously preferred charitable ascetic penance to endless frontier wars.",
        facts: [
          ["Works", "Kavirajamarga (with Sri Vijaya), Prashnottara Ratnamalika"],
          ["Circle", "Patronized Jinasena and mathematician Mahavira"],
        ],
        relatedSlugs: ["rashtrakuta-deccan-empire", "ellora-caves-ridge"],
      },
      {
        slug: "ellora-caves-ridge",
        qid: "Q189616",
        wpTitle: "Ellora Caves",
        kind: "event",
        facet: "beliefs",
        name: "Verul Three-Faith Cliff Ridge",
        subtitle: "34 Buddhist, Hindu & Jain sanctuaries",
        dateLabel: "600–1000 CE",
        shortBlurb:
          "Consecutive rock-cut caves carved without sectarian erasure by overlapping Deccan guilds and caravans.",
        longBlurb:
          "Positioned right along the Dakshinapatha road linking Pratishthana to Ujjain, monks, weavers, and spice dealers funded neighboring cells.",
        coords: [75.18, 20.03],
        facts: [
          ["Breakdown", "Caves 1–12 Buddhist, 13–29 Hindu, 30–34 Jain"],
          ["Acoustics", "Carpenter's Cave (Cave 10) mimics ribbed wooden barrel vaults"],
        ],
        relatedSlugs: ["kailasa-monolith-cave16", "rashtrakuta-deccan-empire"],
      },
    ],
  },

  {
    slug: "borobudur-sailendra-java-800",
    kind: "place",
    title: "Borobudur & Prambanan: Central Java's Monastic Mountain (800 CE)",
    subtitle:
      "50,000 cubic meters of volcanic andesite carved with ocean vessels, rice harvesters, and Gandavyuha pilgrims",
    eraLabel: "Mataram & Shailendra Java · 750–900 CE",
    focalYear: 800,
    yearSpan: [750, 900],
    region: "southeast-asia-oceania",
    coords: [110.2, -7.61],
    zoom: 4.9,
    primaryQid: "Q42798",
    wpTitle: "Borobudur",
    headline:
      "Rice surplus in volcanic central Java financed both Asia's largest Buddhist step-pyramid and Prambanan's soaring Hindu spires—often sharing the very same stonecutters.",
    paragraphs: [
      "Rising out of mist-wrapped Kedu Plain rice paddies beneath Mount Merapi, Shailendra architects dressed nearly two million porous volcanic basalt-andesite blocks with interlocking mortise-and-tenon joints needing zero mortar. Pilgrims spiraling clockwise up four square galleries passed 2,672 narrative stone reliefs where Siddhartha's biographies mix effortlessly with everyday Javanese life: double-outrigger ocean ships under full tanja sails, lute players, rice mortars, and rural midwives.",
      "Just forty kilometers east stood Hindu Mataram's contemporary Prambanan spires, raised by Sanjaya partners bound by royal marriage to Shailendra princes. Rather than fighting religious wars, rival dynastic branches built complementary world-centers that linked Indian Sanskrit aesthetics directly into Nusantara boatcraft and gamelan rhythm.",
    ],
    watchFor: [
      "Spot relief Panel Ib.86 showing Southeast Asia's iconic double-outrigger sailing vessel riding deep swells.",
      "Compare Buddhist Borobudur and Hindu Prambanan thriving synchronously across the same volcanic plain.",
    ],
    arcs: [
      {
        id: "arc-borobudur-nalanda-bihar",
        kind: "pilgrimage",
        lenses: ["beliefs", "routes"],
        from: ["Nalanda Mahavihara (Bihar)", [85.44, 25.14]],
        to: ["Kedu Plain (Borobudur)", [110.2, -7.61]],
        label: "Pala–Shailendra Monastic Brotherhood",
        summary:
          "Shailendra King Balaputradeva later endowed a student monastery at Nalanda—attested on copper plates in Bihar.",
      },
      {
        id: "arc-borobudur-champa-sea",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Central Java Ports (Semarang)", [110.42, -6.97]],
        to: ["Mekong & Red River Coasts", [105.78, 19.81]],
        label: "Outrigger Shipbuilders & Clove Traders",
        summary:
          "Relief carvings immortalized Indonesian plank-built ocean traders crossing toward China and East Africa.",
      },
    ],
    beacons: [
      {
        id: "b-borobudur-sailendra-java-800",
        title: "Borobudur & Java Stone",
        placeLabel: "Magelang, Central Java",
        hook: "Two million mortarless volcanic stone blocks carving Javanese outriggers onto a cosmic pilgrimage mandala.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Samaratungga (Shailendra)",
        role: "Monumental Patron of Borobudur",
        reignLabel: "c. 792–835 CE",
        startYear: 792,
        endYear: 835,
        highlight: true,
        blurb:
          "Completed Borobudur's upper bell-stupas while marrying daughter Pramodhawardhani into the Sanjaya Hindu line.",
      },
      {
        name: "Rakai Pikatan & Pramodhawardhani",
        role: "Mataram Dual Patrons",
        reignLabel: "c. 840–856 CE",
        startYear: 840,
        endYear: 856,
        blurb:
          "Co-sponsored both Buddhist Plaosan twin shrines and the great Shivagrha towers of Prambanan.",
      },
    ],
    contemporaries: [
      {
        name: "Devapala of Pala Bengal",
        role: "Nalanda Copper-Plate Monarch",
        place: "Munger, Bihar",
        region: "south-asia",
        birthYear: 810,
        deathYear: 850,
        blurb:
          "Granted five villages in Bihar to fund Javanese-Sumatran pilgrims sent by Shailendra king Balaputradeva.",
      },
      {
        name: "Kūkai of Mount Kōya",
        role: "Japanese Esoteric Monk",
        place: "Heian-kyō & Chang'an",
        region: "east-asia",
        birthYear: 774,
        deathYear: 835,
        blurb:
          "Studied Tang esoteric Sanskrit mandalas with Kashmiri and Javanese masters in Chang'an while Borobudur rose.",
      },
    ],
    entities: [
      {
        slug: "shailendra-java-dynasty",
        qid: "Q1148477",
        wpTitle: "Shailendra dynasty",
        kind: "event",
        facet: "rulers",
        name: "Shailendra Maritime Lords",
        subtitle: "Java-Sumatra Mahayana patrons",
        dateLabel: "775–1025 CE",
        shortBlurb:
          "Dynastic builders of Borobudur and Sewu whose diplomatic ties later bridged Srivijaya Sumatra and Bengal.",
        longBlurb:
          "Sanskrit Old Malay inscriptions at Kalasan and Ligor track Shailendra architects deploying Siddhamatrka script across ports.",
        coords: [110.2, -7.61],
        facts: [
          ["Inscription", "778 CE Kalasan Temple Charter"],
          ["Overseas Gift", "Nalanda Monastery Endowments"],
        ],
        relatedSlugs: ["prambanan-spires-java", "mendut-stone-trinity", "lalitavistara-reliefs"],
      },
      {
        slug: "prambanan-spires-java",
        qid: "Q47721",
        wpTitle: "Prambanan",
        kind: "event",
        facet: "beliefs",
        name: "Prambanan Temple Complex",
        subtitle: "240-shrine Trimurti volcanic compound",
        dateLabel: "est. c. 850 CE",
        shortBlurb:
          "Forty-seven-meter central Shiva tower rising alongside Brahma, Vishnu, and Ramayana dance gallery reliefs.",
        longBlurb:
          "Co-sponsored by Hindu-Buddhist intermarried elites, Prambanan's reliefs later inspired classical Javanese dance choreography.",
        coords: [110.49, -7.75],
        facts: [
          ["Inscription", "856 CE Shivagrha Old Javanese verse dedication"],
          ["Scale", "240 concentric volcanic stone temples"],
        ],
        relatedSlugs: ["shailendra-java-dynasty", "mendut-stone-trinity"],
      },
      {
        slug: "mendut-stone-trinity",
        qid: "Q2746626",
        wpTitle: "Mendut",
        kind: "artifact",
        facet: "craft",
        name: "Mendut Triad",
        subtitle: "Three-meter monolithic preaching Buddha",
        dateLabel: "c. 800 CE",
        shortBlurb:
          "Monolithic volcanic stone Buddha seated Western-style upon a lotus throne beside Pancatantra animal fable exterior panels.",
        longBlurb:
          "Aligned cleanly along a straight ritual axis with Pawon and Borobudur across fertile Kedu paddy valleys.",
        coords: [110.23, -7.6],
        facts: [
          ["Axis", "Exact 3-km geometric alignment with Pawon and Borobudur"],
          ["Art", "Monolithic carved sandstone-andesite trio"],
        ],
        relatedSlugs: ["shailendra-java-dynasty", "lalitavistara-reliefs"],
      },
      {
        slug: "lalitavistara-reliefs",
        qid: "Q1381826",
        wpTitle: "Lalitavistara Sūtra",
        kind: "work",
        facet: "voices",
        name: "Lalitavistara & Relief Script",
        subtitle: "Sanskrit life translated into Javanese daily life",
        dateLabel: "3rd–9th c. CE",
        shortBlurb:
          "Sanskrit Mahayana biography sculpted onto 120 huge narrative stone panels dressed in Javanese cloth and architecture.",
        longBlurb:
          "Hidden base layers also carved vivid moral scenes of everyday tax gatherers, fishermen, and gossiping townsfolk buried under terrace weight.",
        coords: [110.2, -7.61],
        facts: [
          ["Carved Panels", "1,460 narrative stone frames + 1,212 decorative slabs"],
          ["Hidden Base", "Karmawibhangga everyday-life panels photographed in 1890"],
        ],
        relatedSlugs: ["shailendra-java-dynasty", "prambanan-spires-java"],
      },
    ],
  },

  {
    slug: "volga-bulgar-silver-920",
    kind: "place",
    title: "Itil, Volga Bulgaria & Viking Silver Routes (920 CE)",
    subtitle:
      "Ibn Fadlan's Baghdad embassy meets Rus boats, Khazar tolerance, and million-coin Samanid dirham hoards on the Volga",
    eraLabel: "Volga–Baltic Fur & Silver Corridor · 800–1000 CE",
    focalYear: 920,
    yearSpan: [800, 1000],
    region: "central-asia-steppe",
    coords: [49.04, 54.98],
    zoom: 4.1,
    primaryQid: "Q185488",
    wpTitle: "Volga Bulgaria",
    headline:
      "At the snowbound bend where the Kama joins the Volga, Central Asian silver coins paid for northern arctic sable pelts carried toward Gotland and Scandinavia.",
    paragraphs: [
      "Far to the north of Abbasid caliphs, merchants from Khwarazm and Bukhara drove camel trains across frozen Kazakh steppes in 921–922 CE escorting diplomat Ahmad ibn Fadlan straight to Volga Bulgaria near modern Kazan. Bulgar king Almish sought Baghdad jurists and fortress masons to counterbalance Khazar overlords downriver at Itil—a multi-faith Caspian entrepôt governed calmly by Muslim, Christian, Jewish, and Tengri magistrates.",
      "At seasonal river markets where Rus Norse boatmen unloaded Baltic amber, walrus ivory, honey, and arctic furs, traders stamped and weighed pure Samanid silver dirhams struck in Tashkent and Samarkand. Over half a million genuine Islamic silver coins dug up across Sweden, Gotland, Estonia, and Birka prove early medieval Northern Europe ran partly on Central Asian coinage mined in Afghanistan.",
    ],
    watchFor: [
      "Follow Samanid Arabic silver coins crossing thousands of kilometers from Panjshir mines to Viking farmsteads in Birka.",
      "Read Ibn Fadlan's astonishing firsthand account of northern winter auroras, Rus timber ship burials, and Volga customs.",
    ],
    arcs: [
      {
        id: "arc-volga-baghdad-khwarazm",
        kind: "diplomacy",
        lenses: ["voices", "routes"],
        from: ["Baghdad & Khwarazm", [44.36, 33.31]],
        to: ["Bolghar (Kama Confluence)", [49.04, 54.98]],
        label: "Ibn Fadlan's 921 CE Caravan Embassy",
        summary:
          "Abbasid scholars braved freezing Ust-Urt blizzards in felt boots carrying diplomatic gifts and legal instruction to the Volga.",
      },
      {
        id: "arc-volga-birka-dirhams",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Bolghar & Samarkand Mints", [49.04, 54.98]],
        to: ["Birka & Gotland (Baltic)", [17.55, 59.33]],
        label: "Baltic Furs for Samanid Silver",
        summary:
          "Rus boats exchanged arctic squirrel and black-fox pelts for pure stamped Central Asian silver bullion.",
        dossierSlug: "samanid-bukhara-950",
      },
    ],
    beacons: [
      {
        id: "b-volga-bulgar-silver-920",
        title: "Volga Bulgaria & Silver Fur Trade",
        placeLabel: "Bolghar, Tatarstan",
        hook: "Where Samanid Central Asian silver coins bought arctic furs from Rus sailors under Ibn Fadlan's watchful eyes.",
        lenses: ["routes", "voices", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Almish iltäbär (Ja'far ibn Abdallah)",
        role: "Ruler of Volga Bulgaria",
        reignLabel: "c. 895–925 CE",
        startYear: 895,
        endYear: 925,
        highlight: true,
        blurb:
          "Adopted Islam on the mid-Volga, minted local silver dirhams imitating Samanid dies, and hosted Baghdad's 922 envoy.",
      },
      {
        name: "Khazar Khagans & Beks at Itil",
        role: "Lower Volga Arbitration State",
        reignLabel: "c. 650–969 CE",
        startYear: 650,
        endYear: 969,
        blurb:
          "Taxed passing Caspian fleets under a famous seven-judge court representing Muslim, Christian, Jewish, and pagan laws.",
      },
    ],
    contemporaries: [
      {
        name: "Nasr II Samanid",
        role: "Emir of Bukhara",
        place: "Bukhara, Transoxiana",
        region: "central-asia-steppe",
        birthYear: 906,
        deathYear: 943,
        blurb:
          "Mints across his Khorasan and Transoxiana domain struck most silver dirhams reaching Sweden in 922 CE.",
      },
      {
        name: "Harald Fairhair",
        role: "Early Norwegian Unifier",
        place: "Scandinavia",
        region: "europe",
        birthYear: 850,
        deathYear: 932,
        blurb:
          "Norse longship raiders-turned-traders navigated Russian river portages down toward Bulgar markets.",
      },
    ],
    entities: [
      {
        slug: "ahmad-ibn-fadlan-traveler",
        qid: "Q200947",
        wpTitle: "Ahmad ibn Fadlan",
        kind: "person",
        facet: "voices",
        name: "Ahmad ibn Fadlan",
        subtitle: "Eyewitness to Volga & Rus 922 CE",
        dateLabel: "fl. 921–922 CE",
        shortBlurb:
          "Baghdad jurist whose Risala travel book captures Turkic steppe nomads, winter auroras, and a vivid Norse ship-cremation.",
        longBlurb:
          "Preserved intact inside an Iranian Mashhad library manuscript, Ibn Fadlan recorded northern peoples free of fantastic monsters.",
        facts: [
          ["Journey", "Baghdad -> Rayy -> Bukhara -> Khwarazm -> Bolghar"],
          ["Preservation", "Unique Mashhad compilation rediscovered 1923"],
        ],
        relatedSlugs: [
          "khazar-pluralist-khaganate",
          "silver-dirham-trade",
          "birka-viking-entrepot",
        ],
      },
      {
        slug: "khazar-pluralist-khaganate",
        qid: "Q173282",
        wpTitle: "Khazars",
        kind: "event",
        facet: "rulers",
        name: "Khazar Khaganate",
        subtitle: "Multi-faith Volga-Caspian crossroads",
        dateLabel: "650–969 CE",
        shortBlurb:
          "Semi-nomadic Turkic confederation whose ruling clan famously embraced Judaism while governing diverse river towns.",
        longBlurb:
          "Khazar peace kept Caucasian mountain passes quiet for centuries and enforced standard 10% customs tolls across Volga shipping.",
        coords: [48.04, 46.35],
        facts: [
          ["Capital", "Itil near the Volga Caspian Delta"],
          ["Justice", "Multi-confessional supreme panel of 7 civic judges"],
        ],
        relatedSlugs: ["ahmad-ibn-fadlan-traveler", "silver-dirham-trade"],
      },
      {
        slug: "birka-viking-entrepot",
        qid: "Q208177",
        wpTitle: "Birka",
        kind: "event",
        facet: "exchange",
        name: "Birka Lake-Mälaren Trading Town",
        subtitle: "Scandinavian terminal of Islamic silver",
        dateLabel: "750–975 CE",
        shortBlurb:
          "Swedish island harbor yielding Chinese silk threads, Khazar carnelian, and Samarkand silver ring brooches in burials.",
        longBlurb:
          "Burials show Norse merchants wearing Kaftan belts modeled after Eurasian steppe fashion bought at eastern river fairs.",
        coords: [17.55, 59.33],
        facts: [
          ["Finds", "Rings inscribed in Kufic Arabic 'Il-lah' ('For God')"],
          ["Trade Link", "Linked to Novgorod, Ladoga, and Volga Bolghar"],
        ],
        relatedSlugs: ["silver-dirham-trade", "ahmad-ibn-fadlan-traveler"],
      },
      {
        slug: "silver-dirham-trade",
        qid: "Q572664",
        wpTitle: "Dirham",
        kind: "artifact",
        facet: "exchange",
        name: "Silver Dirhams",
        subtitle: "Global bullion standard of the 10th century",
        dateLabel: "700–1020 CE",
        shortBlurb:
          "2.9-gram pure stamped Islamic silver coins mined in Panjshir and spent by weight from Baghdad to Gotland.",
        longBlurb:
          "Viking traders clipped dirhams into precise 'hacksilver' slivers tested by nicking edges with knife tips in Scandinavian markets.",
        facts: [
          ["Silver Mines", "Panjshir (Afghanistan) & Shash (Tashkent) mountains"],
          ["Hoards", "Over 80,000 coins found on Gotland island alone"],
        ],
        relatedSlugs: ["birka-viking-entrepot", "khazar-pluralist-khaganate"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Ibn Fadlan Entering Khwarazm Winter Markets in 921 CE",
      author: "Ahmad ibn Fadlan",
      dateline: "Jurjaniyya (Kunya-Urgench), Winter 921 CE",
      year: 921,
      origin: ["Khwarazm / Bolghar", [59.16, 42.33]],
      fallbackExcerpt:
        "We stayed at Jurjaniyya for days, and the river Jayhun froze from bank to bank until the ice reached nineteen spans thick; horses, mules, asses, and carts passed over it just as on level earth.",
      editorialContext:
        "Risala of Ibn Fadlan (922 CE) — empirical traveler prose noting climate, currency, and northern caravan hardships along the Volga fur highway.",
    },
  },

  {
    slug: "fez-qayrawan-learning-980",
    kind: "place",
    title: "Fez & Kairouan: Al-Qarawiyyin, Medicine & Women Patrons (980 CE)",
    subtitle:
      "How refugees from Kairouan founded Africa's oldest continuous degree-granting college and paper manuscript hospitals",
    eraLabel: "Maghrebi Golden Age · 859–1200 CE",
    focalYear: 980,
    yearSpan: [859, 1200],
    region: "west-asia-north-africa",
    coords: [-4.97, 34.06],
    zoom: 4.5,
    primaryQid: "Q378014",
    wpTitle: "University of al-Qarawiyyin",
    headline:
      "Using her merchant inheritance in 859 CE, Fatima al-Fihri established a mosque-academy in Fez that drew scholars from Timbuktu, Cordoba, and Christian Europe.",
    paragraphs: [
      "Founded by refugee Tunisian merchant daughter Fatima al-Fihri inside Fez's bustling Qarawiyyin quarter, Al-Qarawiyyin evolved from a serene prayer hall into North Africa's greatest library and teaching university. While her sister Mariam endowed the Andalusi Mosque across the river, Kairouan families brought Tunisian legal scholarship, Maliki debates, and medicinal compendiums westward across Morocco.",
      "From Kairouan itself physician Ibn al-Jazzar wrote 'Provisions for the Traveler', translated directly into Greek and Latin at Salerno as Europe's standard medieval medical handbook, while future Pope Sylvester II (Gerbert of Aurillac) encountered Hindu-Arabic numerals via Maghrebi-Andalusi networks. Later, Maimonides taught near Fez's narrow alleys before heading east to serve Cairo's hospitals—mirroring Kairouan and Cairo's public bimaristan clinics treating rich and poor free of charge.",
    ],
    watchFor: [
      "Trace Kairouan medical handbooks by Ibn al-Jazzar moving to southern Italy as Europe's standard clinical manual.",
      "Notice female charitable waqf endowments sustaining Fez's historic timber-ceiled library since the ninth century.",
    ],
    arcs: [
      {
        id: "arc-kairouan-fez-scholars",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Kairouan Great Mosque (Tunisia)", [10.1, 35.68]],
        to: ["Al-Qarawiyyin Library, Fez", [-4.97, 34.06]],
        label: "Ifriqiyan Scholar Migration to Fez",
        summary:
          "Migrant Tunisian artisans and legal experts turned Fez's walled river medina into the Maghreb's intellectual hub.",
      },
      {
        id: "arc-kairouan-salerno-medicine",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Kairouan Medical Schools", [10.1, 35.68]],
        to: ["Salerno & Cairo Bimaristans", [14.76, 40.68]],
        label: "Arabic-to-Latin Clinical Manuals",
        summary:
          "Constantine the African translated Kairouan textbooks by Ibn al-Jazzar at Monte Cassino, transforming European medicine.",
        dossierSlug: "salerno-trotula-medicine-1120",
      },
    ],
    beacons: [
      {
        id: "b-fez-qayrawan-learning-980",
        title: "Fez & Kairouan Academies",
        placeLabel: "Fez, Morocco & Kairouan, Tunisia",
        hook: "Fatima al-Fihri's enduring 859 CE library, Maghrebi bimaristans, and medicine crossing to Italy.",
        lenses: ["beliefs", "craft", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Fatima al-Fihri",
        role: "Founder of Al-Qarawiyyin",
        reignLabel: "est. 859 CE",
        startYear: 825,
        endYear: 880,
        qid: "Q182363",
        highlight: true,
        blurb:
          "Invested her family's Kairouan merchant fortune to carve Al-Qarawiyyin's sandstone courtyards, wells, and classrooms.",
      },
      {
        name: "Maimonides & Ibn Rushd Circles",
        role: "Maghrebi-Andalusi Thinkers",
        reignLabel: "c. 1150–1204 CE",
        startYear: 1138,
        endYear: 1204,
        blurb:
          "Studied and debated astronomy, ethics, and Aristotle across Fez, Córdoba, and Cairo.",
      },
    ],
    contemporaries: [
      {
        name: "Gerbert of Aurillac (Sylvester II)",
        role: "Scholar Pope",
        place: "Catalonia & Rome",
        region: "europe",
        birthYear: 946,
        deathYear: 1003,
        blurb:
          "Studied Arabo-Latin abacus reckoning and astrolabes on Catalonia's frontier during Fez's flourishing.",
      },
      {
        name: "Sankore Mali Scholars",
        role: "Western Saharan Jurists",
        place: "Timbuktu, Mali",
        region: "africa",
        birthYear: 1100,
        deathYear: 1350,
        blurb:
          "Carried Kairouan and Fez manuscripts by camel straight across the Sahara toward Mali.",
      },
    ],
    entities: [
      {
        slug: "fatima-al-fihri-fez",
        qid: "Q182363",
        wpTitle: "Fatima al-Fihriya",
        kind: "person",
        facet: "beliefs",
        name: "Fatima al-Fihri",
        subtitle: "Founder of Fez's enduring university",
        dateLabel: "c. 800–880 CE",
        shortBlurb:
          "Educated migrant from Tunisia whose pious family endowment turned Fez into North Africa's foremost library.",
        longBlurb:
          "Built entirely from earth and timber on land bought beside Fez's main stream, Al-Qarawiyyin's library preserved rare parchment Ibn Khaldun manuscripts.",
        facts: [
          ["Institution", "Al-Qarawiyyin (founded 859 CE)"],
          ["Endowment", "Private inheritance built without state taxation"],
        ],
        relatedSlugs: ["kairouan-great-mosque", "bimaristan-hospital-model", "fustat-cairo-geniza"],
      },
      {
        slug: "kairouan-great-mosque",
        qid: "Q179570",
        wpTitle: "Kairouan",
        kind: "event",
        facet: "beliefs",
        name: "Kairouan Scholarly Hub",
        subtitle: "North Africa's Aghlabid medical & parchment center",
        dateLabel: "670–1057 CE",
        shortBlurb:
          "Aghlabid capital famed for indigo blue-parchment Qurans, rainwater basins, and Africa's earliest public bimaristan hospital.",
        longBlurb:
          "Kairouan's Dimnah hospital (c. 830 CE) pioneered trained nurses and non-sectarian treatment before Cairo's monumental Qalawun ward.",
        coords: [10.1, 35.68],
        facts: [
          ["Hospital", "Dimnah Bimaristan (9th c. CE)"],
          ["Library", "Saved thousands of parchment folios inside Great Mosque chamber"],
        ],
        relatedSlugs: ["fatima-al-fihri-fez", "bimaristan-hospital-model"],
      },
      {
        slug: "bimaristan-hospital-model",
        qid: "Q1293141",
        wpTitle: "Bimaristan",
        kind: "work",
        facet: "craft",
        name: "Islamic Public Bimaristans",
        subtitle: "Secular teaching wards & pharmacies",
        dateLabel: "800–1600 CE",
        shortBlurb:
          "Endowed charity hospitals featuring separate fever, eye, and surgical wards, clinical licensing exams, and courtyard fountains.",
        longBlurb:
          "Originating from Persian 'house of the sick', bimaristans trained physicians bedside across Baghdad, Damascus, Kairouan, and Cairo.",
        coords: [31.26, 30.05],
        facts: [
          ["Policy", "Treated patients free of charge regardless of religion or status"],
          ["Milestone", "Al-Mansuri Cairo ward (1284 CE) held thousands of beds"],
        ],
        relatedSlugs: ["kairouan-great-mosque", "fustat-cairo-geniza"],
      },
      {
        slug: "fustat-cairo-geniza",
        qid: "Q839456",
        wpTitle: "Fustat",
        kind: "event",
        facet: "daily-life",
        name: "Fustat & Geniza Papers",
        subtitle: "Everyday medieval Cairo & Mediterranean letters",
        dateLabel: "641–1250 CE",
        shortBlurb:
          "Nile port town connecting Kairouan and Fez merchants across the Mediterranean right down to Aden and Malabar.",
        longBlurb:
          "Ben Ezra Synagogue's Geniza attic in Fustat preserved 400,000 scraps of merchant mail, marriage deeds, and herbal prescriptions.",
        coords: [31.23, 30.01],
        facts: [
          ["Archive", "400,000 Geniza fragments spanning 9th–19th centuries"],
          ["Reach", "Tracks Tunisia-Egypt-Yemen-Mangalore shipping lanes"],
        ],
        relatedSlugs: ["fatima-al-fihri-fez", "bimaristan-hospital-model"],
      },
    ],
  },

  {
    slug: "champa-dai-viet-1050",
    kind: "place",
    title: "Champa, Đại Việt & the Green-Rice Sea Corridor (1050 CE)",
    subtitle:
      "Mỹ Sơn brick temples, flood-defying Champa rice bound for Fujian terraces, and Lý coastal ceramics",
    eraLabel: "Mainland Maritime Coast · 950–1250 CE",
    focalYear: 1050,
    yearSpan: [950, 1250],
    region: "southeast-asia-oceania",
    coords: [108.11, 15.77],
    zoom: 4.8,
    primaryQid: "Q216786",
    wpTitle: "Champa",
    headline:
      "Even while rival Hindu Cham kings and Confucian-Buddhist Đại Việt rulers battled along mountain borders, Vietnamese soil and Cham drought-hardy rice transformed Asian agriculture.",
    paragraphs: [
      "Nested inside narrow fertile bays broken by steep Truong Son mountains, Austronesian Cham city-states raised coral-glue red-brick towers at Mỹ Sơn without mortar, using ground vegetable resins to hold walls tight through tropical monsoons. Their ocean ports exported fragrant eaglewood incense, camphor, ivory, and gold—and bred hardy sixty-day rice varieties thriving where ordinary wet rice withered.",
      "After breaking a millennium of northern imperial control, the Lý dynasty shifted Vietnam's capital to Thăng Long (modern Hanoi) on Red River dikes in 1010 CE, launching imperial exams, the Temple of Literature, and celadon-glazed ceramic kilns trading across East Asia. Through Fujian merchants touching Cham ports, quick-ripening Champa rice migrated north into Song China's Yangzi valley in 1012 CE—triggering Asia's greatest medieval population boom.",
    ],
    watchFor: [
      "Trace one single grain export—Champa drought-resistant rice—doubling harvests and cities across southern Song China.",
      "Notice Cham mortarless resin-fired temple brickmaking holding intact at Mỹ Sơn over twelve hundred monsoon seasons.",
    ],
    arcs: [
      {
        id: "arc-champa-fujian-rice",
        kind: "crop",
        lenses: ["routes", "craft"],
        from: ["Champa Coastal Bays", [108.9, 13.78]],
        to: ["Quanzhou & Fuzhou Hills", [119.3, 26.07]],
        label: "1012 CE Champa Early-Ripening Rice",
        summary:
          "Song Emperor Zhenzong distributed 30,000 bushels of 60-day Champa seed to Fujian and Yangzi hillside farmers.",
      },
      {
        id: "arc-thanglong-nanyang-ceramics",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Thăng Long & Chu Đậu Kilns", [105.85, 21.03]],
        to: ["Java, Manila & Ryukyu", [110.37, -7.8]],
        label: "Vietnamese Blue-and-White Export Kilns",
        summary:
          "Hội An and Red River shipwrecks carried thousands of cobalt-painted bowls across Southeast Asia and to Ottoman Topkapı.",
      },
    ],
    beacons: [
      {
        id: "b-champa-dai-viet-1050",
        title: "Champa Rice & Đại Việt",
        placeLabel: "Mỹ Sơn & Hanoi, Vietnam",
        hook: "How quick-ripening Cham rice fed Song China's cities while Thăng Long built Vietnam's autonomous kilns.",
        lenses: ["routes", "craft", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Lý Thái Tổ (Lý Công Uẩn)",
        role: "Founder of Đại Việt Thăng Long",
        reignLabel: "1009–1028 CE",
        startYear: 1009,
        endYear: 1028,
        highlight: true,
        blurb:
          "Moved Vietnam's capital to Red River plains at Hanoi and promulgated the Edict on the Transfer of the Capital.",
      },
      {
        name: "Indravarman & Harivarman Cham Rulers",
        role: "Patrons of Mỹ Sơn & Po Nagar",
        reignLabel: "c. 900–1100 CE",
        startYear: 900,
        endYear: 1100,
        blurb:
          "Balanced trade with Song Guangzhou, Khmer Angkor raids, and Cham port autonomy along Qui Nhon and Nha Trang.",
      },
    ],
    contemporaries: [
      {
        name: "Suryavarman I of Angkor",
        role: "Khmer Empire Builder",
        place: "Angkor, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1006,
        deathYear: 1050,
        blurb:
          "Expanded Angkor's hydraulic basins west of Champa during the exact decade Champa rice landed in Fujian.",
      },
      {
        name: "Emperor Zhenzong of Song",
        role: "Champa Seed Sponsor",
        place: "Kaifeng, China",
        region: "east-asia",
        birthYear: 968,
        deathYear: 1022,
        blurb:
          "Ordered Fujian commissioners to print woodblock rice-planting leaflets spreading Champa seeds up the Yangzi.",
      },
    ],
    entities: [
      {
        slug: "champa-fast-rice",
        qid: "Q5069872",
        wpTitle: "Champa rice",
        kind: "work",
        facet: "earth",
        name: "Champa 60-Day Rice Cultivar",
        subtitle: "Asian agricultural turning point",
        dateLabel: "transmitted 1012 CE",
        shortBlurb:
          "Drought-hardy upland rice ripening in 60–100 days instead of 150, permitting double-cropping across southern China.",
        longBlurb:
          "Combined with terrace bunds and buffalo plowing, Champa seed supported Song China's surge past 100 million people.",
        facts: [
          ["Advantage", "Maturation halved + terraced hill dry-soil resilience"],
          ["Sponsor", "Song Imperial Fujian Relief Office (1012 CE)"],
        ],
        relatedSlugs: ["ly-dynasty-thang-long", "my-son-brick-towers", "vietnamese-kiln-ceramics"],
      },
      {
        slug: "ly-dynasty-thang-long",
        qid: "Q878309",
        wpTitle: "Lý dynasty",
        kind: "event",
        facet: "rulers",
        name: "Lý Dynasty (Đại Việt)",
        subtitle: "Confucian exams & Red River flood dikes",
        dateLabel: "1009–1225 CE",
        shortBlurb:
          "Consolidated independent Vietnam in Hanoi, raising the Temple of Literature (1070) and defeating Song border campaigns.",
        longBlurb:
          "General Lý Thường Kiệt composed Vietnam's famous 'Mountains and Rivers of the Southern Country' sovereignty verse in 1077 CE.",
        coords: [105.85, 21.03],
        facts: [
          ["Capital", "Thăng Long (modern Hanoi), founded 1010"],
          ["Academy", "Imperial Văn Miếu established 1076"],
        ],
        relatedSlugs: ["champa-fast-rice", "hanoi-thang-long-citadel"],
      },
      {
        slug: "hanoi-thang-long-citadel",
        qid: "Q1858",
        wpTitle: "Hanoi",
        kind: "event",
        facet: "daily-life",
        name: "Thăng Long River Citadel",
        subtitle: "Soaring Dragon dike metropolis",
        dateLabel: "est. 1010 CE",
        shortBlurb:
          "Lowland Red River hub protected by hundreds of kilometers of Co Xa levees fostering ceramic guilds and cotton weaving.",
        longBlurb:
          "Thirty-six craft street associations divided silversmiths, silk dyers, and paper makers right outside palace gates.",
        coords: [105.85, 21.03],
        facts: [
          ["Old Name", "Thăng Long ('Ascending Dragon')"],
          ["Guilds", "Specialized craft streets flanking Tô Lịch river"],
        ],
        relatedSlugs: ["ly-dynasty-thang-long", "vietnamese-kiln-ceramics"],
      },
      {
        slug: "vietnamese-kiln-ceramics",
        qid: "Q7928635",
        wpTitle: "Vietnamese ceramics",
        kind: "work",
        facet: "craft",
        name: "Lý-Trần Celadon & Chu Đậu Porcelain",
        subtitle: "Independent cobalt-and-iron ceramic export",
        dateLabel: "11th–16th c. CE",
        shortBlurb:
          "Iron-spotted ivory celadons and vibrant cobalt dishes exported from Red River kilns as far west as Istanbul's Topkapı.",
        longBlurb:
          "Hội An's 15th-century shipwreck held over 240,000 pristine Vietnamese export wares rivaling Ming blue-and-white.",
        coords: [106.35, 20.99],
        facts: [
          ["Masterpiece", "1450 CE Chu Đậu flower vase signed by female potter Bùi Thị Hý"],
          ["Collections", "Preserved in Jakarta, Tokyo, and Istanbul Topkapı"],
        ],
        relatedSlugs: ["champa-fast-rice", "hanoi-thang-long-citadel"],
      },
    ],
  },

  {
    slug: "djenne-jeno-niger-delta-1050",
    kind: "place",
    title: "Djenné-Jeno & Inland Niger Delta: Cities Without Kings (1050 CE)",
    subtitle:
      "Cooperative blacksmith, fisher, and potter urban compounds thriving for sixteen centuries along Mali's Bani floodplains",
    eraLabel: "Inland Niger Delta Urbanism · 250 BCE–1400 CE",
    focalYear: 1050,
    yearSpan: [-250, 1400],
    region: "africa",
    coords: [-4.55, 13.91],
    zoom: 4.5,
    primaryQid: "Q607668",
    wpTitle: "Djenné-Djenno",
    headline:
      "Archaeology at Djenné-Jeno revealed dense walled Sahel cities of 25,000+ residents organizing rice irrigation, smithing, and trans-Saharan gold trade without palaces or standing armies.",
    paragraphs: [
      "Surrounded by seasonal flood meadows along the Bani tributary of the Niger River, Djenné-Jeno grew from an Iron Age fishing settlement into an archipelago of seventy urban cluster mounds across a single valley. Excavations led by Roderick and Susan McIntosh uncovered city walls four meters thick, copper jewelry traded 1,000 kilometers south from Saharan mines, and African wet-field rice grains alongside sorghum and cattle—yet remarkably zero royal palaces, zero elite mega-tombs, and zero signs of violent urban sacking.",
      "Rather than rigid autocracy, Djenné-Jeno coordinated interdependent craft clans—Bozo river fishermen, blacksmith guilds, Fulani cattle herders, and potters—living on adjacent mounds bound by shared ritual ties. When Islam later took root, neighboring Djenné became sister trading town to Timbuktu and raised the towering mudbrick Great Mosque rebuilt annually during joyful communal replastering festivals.",
    ],
    watchFor: [
      "Notice how Djenné-Jeno challenges Eurocentric checklists insisting urban civilization requires palaces, kings, and tax armies.",
      "Track Sahelian copper bangles arriving from Mauritania's Akjoujt mines before camel gold booms.",
    ],
    arcs: [
      {
        id: "arc-djenne-taghaza-salt",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Taghaza Desert Salt Flats", [-4.99, 23.62]],
        to: ["Djenné & Inland Delta", [-4.55, 13.91]],
        label: "Sahara Rock-Salt for Niger Rice & Gold",
        summary:
          "Camel caravans swapped mined desert rock salt slabs for flooded Niger delta dried fish, millet, rice, and Bambuk alluvial gold.",
        dossierSlug: "timbuktu-1325",
      },
      {
        id: "arc-djenne-akan-forest",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Forest Kola & Goldfields", [-1.62, 6.68]],
        to: ["Djenné River Ports", [-4.55, 13.91]],
        label: "Dyula Gold & Kola Nut Caravan Link",
        summary:
          "Muslim Mande Dyula merchants carried dried fish and Saharan copper southward for West African forest kola nuts and gold dust.",
      },
    ],
    beacons: [
      {
        id: "b-djenne-jeno-niger-delta-1050",
        title: "Djenné-Jeno Urban Mounds",
        placeLabel: "Djenné, Inland Niger Delta, Mali",
        hook: "Cooperative Sahelian cities coordinating fishers, rice farmers, and smiths without kings or standing armies.",
        lenses: ["peoples", "craft", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Heterarchical Craft Guilds",
        role: "Bozo, Blacksmith & Agro-Clans",
        reignLabel: "250 BCE–1200 CE",
        startYear: -250,
        endYear: 1200,
        highlight: true,
        blurb:
          "Maintained distinct mound specializations sharing regional market security and ritual mediation instead of royal autocracy.",
      },
      {
        name: "Koi Konboro of Djenné",
        role: "First Muslim Ruler & Mosque Founder",
        reignLabel: "c. 1240–1300 CE",
        startYear: 1240,
        endYear: 1300,
        blurb:
          "Built Djenné's original mudbrick Friday Mosque alongside Barey-Ton masons, uniting neighboring trade networks.",
      },
    ],
    contemporaries: [
      {
        name: "Ghana (Wagadou) Kings",
        role: "Sahel Gold Brokers",
        place: "Kumbi Saleh, Mauritania",
        region: "africa",
        birthYear: 800,
        deathYear: 1100,
        blurb:
          "Controlled Sahelian desert termini north-west while Djenné shipped delta grain up the Niger bend.",
      },
      {
        name: "Song Urban Guilds of Kaifeng",
        role: "Yellow River Merchants",
        place: "Kaifeng, China",
        region: "east-asia",
        birthYear: 960,
        deathYear: 1127,
        blurb:
          "Built thriving market neighborhoods in Song China at the peak of Djenné-Jeno's urban density.",
      },
    ],
    entities: [
      {
        slug: "inland-niger-delta-flood",
        qid: "Q1426627",
        wpTitle: "Inner Niger Delta",
        kind: "event",
        facet: "earth",
        name: "Inland Niger Delta Floodplain",
        subtitle: "West Africa's seasonal inland breadbasket",
        dateLabel: "1000 BCE–modern",
        shortBlurb:
          "400-km green floodplain oasis swelling annually inside Mali's dry Sahel, supporting rice, cattle, and fisheries.",
        longBlurb:
          "Alternating dry grass and monsoon flood enabled specialized communities to trade protein, milk, and grain harmoniously year-round.",
        coords: [-4.3, 14.5],
        facts: [
          ["Extent", "30,000+ km2 seasonal floodplain"],
          ["Staple", "Floating Oryza glaberrima African rice"],
        ],
        relatedSlugs: ["trans-saharan-network", "taghaza-salt-mines", "djenne-mosque-masons"],
      },
      {
        slug: "trans-saharan-network",
        qid: "Q465279",
        wpTitle: "Trans-Saharan trade",
        kind: "event",
        facet: "exchange",
        name: "Trans-Saharan Caravan Exchange",
        subtitle: "Salt, gold, books, and brass across Sahara",
        dateLabel: "5th–17th c. CE",
        shortBlurb:
          "Camel-saddle corridors connecting Sijilmasa, Tripoli, and Fez with Timbuktu, Gao, Djenné, and Kanem-Bornu.",
        longBlurb:
          "West African gold stabilized Mediterranean currencies from Cairo to Genoa, while Maghrebi paper fed Sahelian libraries.",
        coords: [-3.0, 21.0],
        facts: [
          ["Transport", "One-humped dromedary saddles holding 150 kg each"],
          ["Navigation", "Star-compass Tuareg guides (madugu)"],
        ],
        relatedSlugs: ["inland-niger-delta-flood", "taghaza-salt-mines"],
      },
      {
        slug: "taghaza-salt-mines",
        qid: "Q966431",
        wpTitle: "Taghaza",
        kind: "event",
        facet: "daily-life",
        name: "Taghaza Salt Oasis",
        subtitle: "Desert mining town built of salt blocks",
        dateLabel: "11th–16th c. CE",
        shortBlurb:
          "Hyper-arid Saharan depression where miners cut 90-kg crystalline rock-salt slabs treasured pound-for-pound in humid savanna markets.",
        longBlurb:
          "With zero local wood, workers literally raised houses from rock salt roofed with camel hides while waiting for southern rice caravans.",
        coords: [-4.99, 23.62],
        facts: [
          ["Commodity", "Two slabs fit snugly onto each camel flank"],
          ["Travel Time", "20–30 days crossing south to Timbuktu"],
        ],
        relatedSlugs: ["trans-saharan-network", "djenne-mosque-masons"],
      },
      {
        slug: "djenne-mosque-masons",
        qid: "Q683632",
        wpTitle: "Great Mosque of Djenné",
        kind: "artifact",
        facet: "craft",
        name: "Djenné Earth Mosque",
        subtitle: "Living mudbrick community architecture",
        dateLabel: "orig. 13th c. (rebuilt 1907)",
        shortBlurb:
          "Towering Sudanese banco-earth mosque studded with palm-wood beams acting as permanent ladders for annual replastering.",
        longBlurb:
          "Every spring during the Crépissage festival, the entire Djenné town gathers with music to mend rain-worn earthen walls together.",
        coords: [-4.55, 13.91],
        facts: [
          ["Guild", "Barey-Ton hereditary masons association"],
          ["Material", "Sun-dried earth bricks bound with shea-butter and rice husk mortar"],
        ],
        relatedSlugs: ["inland-niger-delta-flood", "trans-saharan-network"],
      },
    ],
  },

  {
    slug: "kashgar-balasagun-1070",
    kind: "place",
    title: "Kashgar & Balasagun: Mahmūd al-Kāshgharī & First Turkic Map (1070 CE)",
    subtitle:
      "How Qarakhanid scholars forged Turkic-Islamic letters, mapped the globe from Japan to Egypt, and compiled 7,500 Turkic idioms",
    eraLabel: "Qarakhanid Central Asia · 990–1150 CE",
    focalYear: 1070,
    yearSpan: [990, 1150],
    region: "central-asia-steppe",
    coords: [75.99, 39.47],
    zoom: 4.3,
    primaryQid: "Q170521",
    wpTitle: "Kashgar",
    headline:
      "Caught between steppe yurt camps and Persian oasis cities, Qarakhanid thinkers proved the spoken Turkic tongue could carry philosophy, lexicography, and circular world cartography.",
    paragraphs: [
      "As the first Turkic dynasty in Central Asia to adopt Islam voluntarily across Kashgar and Balasagun, the Qarakhanid khaganate bridged nomadic kinship with Samanid urban literacy. In 1069 CE Yusuf Khass Hajib from Balasagun finished his mirror-for-princes dialogue Kutadgu Bilig ('Wisdom of Royal Glory') in fluent Karakhanid Turkic verse, debating justice, merchant fairness, and poverty with no apologies to Persian orthodoxy.",
      "Just five years later, exiled prince-philologist Mahmūd al-Kāshgharī finished his Arabic Dīwān Lughāt al-Turk—wandering from Transoxiana across Kirghiz pastures to record regional dialects, proverbs, horse medicine, and women's weavers' songs, capped by the earliest world map ever oriented centered strictly on Central Asia (including 'Jabarka'—Japan—right on its eastern sea rim!).",
    ],
    watchFor: [
      "Study Kashgari's famous circular 1074 CE world map putting Balasagun at Earth's center and noting Japan accurately as an island frontier.",
      "Compare Yusuf Balasaguni's civic defense of peasants and craft artisans with Nizam al-Mulk's Persian Siyasatnama written the very same decades.",
    ],
    arcs: [
      {
        id: "arc-kashgar-balasagun-baghdad",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Kashgar & Balasagun", [75.99, 39.47]],
        to: ["Baghdad (Al-Kāshgharī Desk)", [44.36, 33.31]],
        label: "Turkic Philology Brought to Baghdad",
        summary:
          "Traveling scholars gathered comparative Turkic dialects across pastures before dedicating the Dīwān to Abbasid Caliph al-Muqtadi.",
      },
      {
        id: "arc-kashgar-china-pamir",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Bukhara & Fergana", [64.42, 39.77]],
        to: ["Kashgar Sunday Bazaar", [75.99, 39.47]],
        label: "Pamir Mountain Junction",
        summary:
          "High-altitude yak caravans swapped Samarkand metal wares and Khorasan silks before splitting north and south around the Taklamakan.",
      },
    ],
    beacons: [
      {
        id: "b-kashgar-balasagun-1070",
        title: "Kashgar & Qarakhanid Letters",
        placeLabel: "Kashgar & Balasagun (Tokmok)",
        hook: "Birth of literary Islamic Turkic, field linguistics across steppe pastures, and the 1074 Central-Asian-centered globe map.",
        lenses: ["voices", "beliefs", "routes"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Satuk Bughra Khan",
        role: "Early Qarakhanid Convert",
        reignLabel: "c. 920–955 CE",
        startYear: 920,
        endYear: 955,
        highlight: true,
        blurb:
          "Opened Kashgar's oasis markets to Samanid mystics and bilingual Turkic-Persian urban governance.",
      },
      {
        name: "Mahmūd al-Kāshgharī",
        role: "Lexicographer & Cartographer",
        reignLabel: "1005–1102 CE",
        startYear: 1005,
        endYear: 1102,
        qid: "Q563564",
        blurb:
          "Compiled 7,500+ comparative Turkic words, dialect shifts, folk quatrains, and a circular map spanning from Japan to Seville.",
      },
    ],
    contemporaries: [
      {
        name: "Shen Kuo in Kaifeng",
        role: "Northern Song Polymath",
        place: "Kaifeng & Zhenjiang",
        region: "east-asia",
        birthYear: 1031,
        deathYear: 1095,
        blurb:
          "Invented magnetic declination notes and raised wood relief cartography simultaneously with Kashgari's Turkic world map.",
      },
      {
        name: "Al-Ghazali in Nishapur",
        role: "Philosopher & Jurist",
        place: "Nishapur & Baghdad",
        region: "west-asia-north-africa",
        birthYear: 1058,
        deathYear: 1111,
        blurb:
          "Debated theology in Abbasid Iraq while Mahmūd al-Kāshgharī resided in Baghdad completing his compendium.",
      },
    ],
    entities: [
      {
        slug: "karakhanid-khaganate",
        qid: "Q494354",
        wpTitle: "Kara-Khanid Khanate",
        kind: "event",
        facet: "rulers",
        name: "Kara-Khanid State",
        subtitle: "First Islamic Turkic dynasty of Central Asia",
        dateLabel: "840–1212 CE",
        shortBlurb:
          "Federation spanning Chuy Valley steppes, Kashgar oases, and Samarkand balancing dual western and eastern khagans.",
        longBlurb:
          "Caravanserais like Ribat-i Malik and minaret brick domes blended Iranian Samanid geometry with steppe heraldry.",
        coords: [75.29, 42.75],
        facts: [
          ["Capitals", "Balasagun (Burana Tower), Kashgar, Samarkand"],
          ["Legacy", "Preserved vernacular Turkic legal terms alongside Arabic"],
        ],
        relatedSlugs: ["diwan-lughat-al-turk", "kutadgu-bilig-poem", "mahmud-al-kashgari-scholar"],
      },
      {
        slug: "mahmud-al-kashgari-scholar",
        qid: "Q563564",
        wpTitle: "Mahmud al-Kashgari",
        kind: "person",
        facet: "voices",
        name: "Mahmūd al-Kāshgharī",
        subtitle: "Pioneer of comparative Turkic linguistics",
        dateLabel: "1005–1102 CE",
        shortBlurb:
          "Noble traveler from Lake Issyk-Kul who turned exile into history's first field dictionary of Turkic tongues.",
        longBlurb:
          "Recording rhymes from Oghuz nomads, Uyghur townsfolk, and Kyrgyz hunters, he carefully marked grammatical sound changes.",
        facts: [
          ["Birthplace", "Barskhan on Lake Issyk-Kul (Kyrgyzstan)"],
          ["Masterwork", "Compendium of the Languages of the Turks (1074 CE)"],
        ],
        relatedSlugs: ["diwan-lughat-al-turk", "karakhanid-khaganate"],
      },
      {
        slug: "diwan-lughat-al-turk",
        qid: "Q737625",
        wpTitle: "Dīwān Lughāt al-Turk",
        kind: "work",
        facet: "craft",
        name: "Dīwān Lughāt & 1074 World Map",
        subtitle: "Treasury of folklore & Central Asian map",
        dateLabel: "completed 1074–1077 CE",
        shortBlurb:
          "Comprehensive Arabic-Turkic encyclopedia preserving seasonal hymns, veterinary recipes, and Japan's earliest Islamic map label.",
        longBlurb:
          "Copied intact in Damascus by Muhammad al-Sawi in 1266 CE, the single surviving manuscript sits in Istanbul's Millet Library.",
        facts: [
          ["Contents", "Over 200 Turkic quatrains, proverbs, and climate lore"],
          ["Cartography", "Shows 'Jabarka' (Japan) accurately past China"],
        ],
        relatedSlugs: ["mahmud-al-kashgari-scholar", "kutadgu-bilig-poem"],
      },
      {
        slug: "kutadgu-bilig-poem",
        qid: "Q1753178",
        wpTitle: "Kutadgu Bilig",
        kind: "work",
        facet: "beliefs",
        name: "Kutadgu Bilig (Yusuf Balasaguni)",
        subtitle: "13,000-line allegorical dialogue on justice",
        dateLabel: "1069–1070 CE",
        shortBlurb:
          "Poetic dialogue between personified Justice, Fortune, Reason, and Mortality questioning kingly power and hoarding.",
        longBlurb:
          "Advocates fair silver weights, care for peasants and physicians, and restraint from vain frontier bloodshed.",
        coords: [75.29, 42.75],
        facts: [
          ["Meter", "6,645 quantitative mutaqarib couplets in Karakhanid Turkic"],
          ["Scripts", "Preserved in both Arabic and Old Uyghur manuscripts"],
        ],
        relatedSlugs: ["diwan-lughat-al-turk", "karakhanid-khaganate"],
      },
    ],
  },

  {
    slug: "bali-subak-temples-1071",
    kind: "place",
    title: "Bali Subak: Self-Governing Water Temples & Terrace Harmony (1071 CE)",
    subtitle:
      "How ritual shrines shared scarce volcano river drops across steep rice cliffs—sustaining yields without centralized bureaucrats",
    eraLabel: "Balinese Hydraulic Democracy · 1000–1600 CE",
    focalYear: 1071,
    yearSpan: [1000, 1600],
    region: "southeast-asia-oceania",
    coords: [115.26, -8.5],
    zoom: 5.0,
    primaryQid: "Q4315",
    wpTitle: "Subak (irrigation)",
    headline:
      "First inscribed on eleventh-century royal copper plates in 1071 CE, Bali's democratically run subak associations still balance water sharing and pest ecology better than top-down dams.",
    paragraphs: [
      "Carving volcanic gorges into emerald stepped amphitheaters poses an unforgiving dilemma: if upstream villages hog monsoon creeks, downstream terraces parch; yet if every farm plants simultaneously, brown planthoppers breed endlessly; if staggered randomly, hungry pests hop smoothly down the mountain. Balinese villagers solved all three problems through the subak—autonomous irrigation cooperatives tied together by hilltop crater-lake water temples.",
      "Under Bali's 'Tri Hita Karana' ethic balancing spirit, community, and ecology, local elected water elders meet at weir shrines like Pura Ulun Danu Batur to synchronize flooding, fallowing, and canal digging across steep canyons. Modern computational ecologists J. Stephen Lansing proved that when cold-war consultants forced Green Revolution farms off the subak schedule in the 1970s, pests and water shortages surged—forcing restoration of the temple-coordinated cycle.",
    ],
    watchFor: [
      "See how ritual water-temple offerings function as distributed ecological computing syncing thousands of independent smallholders.",
      "Compare Bali's decentralized subak guilds with royal hydraulic states at Angkor and Mesopotamia.",
    ],
    arcs: [
      {
        id: "arc-bali-batur-terraces",
        kind: "ecology",
        lenses: ["craft", "beliefs"],
        from: ["Batur Crater Lake Shrines", [115.39, -8.25]],
        to: ["Ubud & Pakerisan Terraces", [115.26, -8.5]],
        label: "Mountain-to-Sea Temple Watershed Sync",
        summary:
          "Water associations negotiated upstream irrigation releases and pest-breaking dry fallows along shared river basins.",
      },
      {
        id: "arc-bali-java-warmadewa",
        kind: "craft",
        lenses: ["peoples", "craft"],
        from: ["East Java Mataram Courts", [112.4, -7.5]],
        to: ["Pejeng & Ubud (Bali)", [115.26, -8.5]],
        label: "Kawi Script Copper-Plate Charters",
        summary:
          "Udayana Warmadewa's marriage to Javanese princess Mahendradatta linked Old Balinese village charters to Javanese legal customs.",
      },
    ],
    beacons: [
      {
        id: "b-bali-subak-temples-1071",
        title: "Bali Subak Water Democracy",
        placeLabel: "Pakerisan Valley, Bali",
        hook: "Autonomous farmer temple networks solving pest control and equitable river distribution over a thousand years.",
        lenses: ["craft", "beliefs", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Udayana Warmadewa & Mahendradatta",
        role: "Balinese Charter Sovereigns",
        reignLabel: "c. 989–1011 CE",
        startYear: 989,
        endYear: 1011,
        qid: "Q4810251",
        highlight: true,
        blurb:
          "Adopted Old Javanese administrative grants while leaving local village irrigation associations free to self-manage.",
      },
      {
        name: "Anak Wungsu & Kelihan Subak Elders",
        role: "Copper-Plate Recorder & Water Masters",
        reignLabel: "1049–1077 CE",
        startYear: 1049,
        endYear: 1077,
        blurb:
          "Preserved the earliest surviving written reference to 'kasuwakan' (subak) tunnel-digging guilds in the 1071 Pandak Bandung inscription.",
      },
    ],
    contemporaries: [
      {
        name: "Chola Tank Committees (Sabhas)",
        role: "South Indian Reservoir Assemblies",
        place: "Thanjavur, India",
        region: "south-asia",
        birthYear: 985,
        deathYear: 1070,
        blurb:
          "Run via elected village lottery tank boards (eri-variyam) enforcing shared canal upkeep at the exact same century.",
      },
      {
        name: "Suryavarman I's Baray Engineers",
        role: "Cambodian Hydraulic Workers",
        place: "Angkor, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1006,
        deathYear: 1060,
        blurb:
          "Built massive flat royal reservoirs in Cambodia while Balinese villagers organized horizontal canyon subaks.",
      },
    ],
    entities: [
      {
        slug: "bali-hydraulic-island",
        qid: "Q3125978",
        wpTitle: "Bali",
        kind: "event",
        facet: "earth",
        name: "Volcanic Island Ecology of Bali",
        subtitle: "Steep gorges & bamboo water tunnels",
        dateLabel: "900 CE–present",
        shortBlurb:
          "High-rainfall volcanic ridges carved with hand-cut basalt water tunnels feeding rice plots down to sea beaches.",
        longBlurb:
          "Villagers pooled labor under Awig-Awig customary charters to maintain wooden spillways through floods and earthquakes.",
        coords: [115.26, -8.5],
        facts: [
          ["Inscriptions", "1071 CE Klungkung/Pandak Bandung charter naming subak"],
          ["Principle", "Tri Hita Karana ecological interdependence"],
        ],
        relatedSlugs: ["ubud-pakerisan-valleys", "besakih-mother-sanctuary", "udayana-bali-king"],
      },
      {
        slug: "ubud-pakerisan-valleys",
        qid: "Q210654",
        wpTitle: "Ubud",
        kind: "event",
        facet: "daily-life",
        name: "Ubud & Pakerisan River Terraces",
        subtitle: "Heart of living subak craft",
        dateLabel: "11th–21st c. CE",
        shortBlurb:
          "Terraced river valley hosting Gunung Kawi rock-cut shrines, woven textile guilds, and dense community subaks.",
        longBlurb:
          "Duck-herders patrol newly flooded plots immediately after harvest, eating snails while naturally fertilizing waiting mud.",
        coords: [115.26, -8.51],
        facts: [
          ["Hydrology", "Tunnels run kilometers beneath volcanic ridges"],
          ["Pest Control", "Coordinated simultaneous draining starves planthoppers"],
        ],
        relatedSlugs: ["bali-hydraulic-island", "besakih-mother-sanctuary"],
      },
      {
        slug: "besakih-mother-sanctuary",
        qid: "Q829418",
        wpTitle: "Besakih Temple",
        kind: "event",
        facet: "beliefs",
        name: "Pura Besakih Mountain Shrine",
        subtitle: "High-slope volcanic watershed sanctuary",
        dateLabel: "10th c. CE–present",
        shortBlurb:
          "Multi-terraced Mount Agung stone sanctuary network anchoring village ancestral shrines across volcanic Bali.",
        longBlurb:
          "Even surviving Mount Agung's catastrophic 1963 eruption unscathed beside lava paths, Besakih symbolizes cosmic upland-water harmony.",
        coords: [115.45, -8.37],
        facts: [
          ["Setting", "1,000 meters up southern flank of Mount Agung"],
          ["Structure", "23 interconnected terraced compounds"],
        ],
        relatedSlugs: ["bali-hydraulic-island", "udayana-bali-king"],
      },
      {
        slug: "udayana-bali-king",
        qid: "Q4810251",
        wpTitle: "Udayana Warmadewa",
        kind: "person",
        facet: "rulers",
        name: "King Udayana Warmadewa",
        subtitle: "Bridge between Java and Bali charters",
        dateLabel: "r. c. 989–1011 CE",
        shortBlurb:
          "Co-ruled Bali with Javanese queen Mahendradatta, blending Sanskrit epics and Kawi laws onto local governance.",
        longBlurb:
          "Son Airlangga unified East Java and strengthened cross-strait shipping along the Bali Sea.",
        facts: [
          ["Reign Partner", "Queen Mahendradatta of East Java"],
          ["Legacy", "Shaped bilingual Balinese-Javanese royal epigraphy"],
        ],
        relatedSlugs: ["bali-hydraulic-island", "besakih-mother-sanctuary"],
      },
    ],
  },

  {
    slug: "merv-khayyam-observatory-1118",
    kind: "place",
    title: "Merv: Al-Khazini's Hydrostatic Balance & Khayyam's Cubic Observatory (1118 CE)",
    subtitle:
      "Inside Seljuk Central Asia's great oasis libraries, astronomers nailed Earth's solar year to seconds while hydrostatics weighed pure gold",
    eraLabel: "Seljuk Khorasan Science · 1070–1157 CE",
    focalYear: 1118,
    yearSpan: [1070, 1157],
    region: "central-asia-steppe",
    coords: [62.18, 37.66],
    zoom: 4.3,
    primaryQid: "Q193325",
    wpTitle: "Merv",
    headline:
      "Before Mongol devastation swept Khorasan in 1221, Merv boasted ten public libraries where Omar Khayyam solved cubics and al-Khazini invented precision hydrostatics.",
    paragraphs: [
      "Watered by the Murghab delta in southern Turkmenistan, medieval Merv stood among the largest cities on Earth—walled in towering baked clay and famed for ten endowed reference libraries open without charge to visiting geographer Yaqut al-Hamawi. There Seljuk sultan Malik-Shah and vizier Nizam al-Mulk assembled astronomers under Nishapur poet-mathematician Omar Khayyam to observe eclipses and reform fiscal taxation dates.",
      "Their resulting 1079 CE Jalali solar calendar tracked Earth's tropical year more accurately than Europe's later 1582 Gregorian reform. Years later under Sultan Sanjar, Byzantine-born freed slave and scholar Abd al-Rahman al-Khazini worked quietly in Merv with wooden scales, drafting 'Book of the Balance of Wisdom'—calculating liquid-specific gravities to four decimals, noting atmospheric air weight, and anticipating gravity toward Earth's center.",
    ],
    watchFor: [
      "Spot Omar Khayyam's day job as an empirical astronomer and cubic algebraist rather than merely romantic verse author.",
      "Follow freed Byzantine enslaved scholar al-Khazini thriving peacefully in Merv's scholarly libraries.",
    ],
    arcs: [
      {
        id: "arc-merv-isfahan-jalali",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Isfahan & Rayy", [51.67, 32.65]],
        to: ["Merv Seljuk Libraries", [62.18, 37.66]],
        label: "Jalali Calendar & Khazini Hydrostatics",
        summary:
          "Shared Seljuk astronomers moved between Isfahan and Merv coordinating eclipse tables and solar vernal equinox timing.",
      },
      {
        id: "arc-merv-baghdad-books",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Merv Ten Public Libraries", [62.18, 37.66]],
        to: ["Baghdad & Aleppo Archives", [44.36, 33.31]],
        label: "Yaqut al-Hamawi's 1219 Library Copying",
        summary:
          "Syrian geographer Yaqut checked out two hundred manuscripts at a time in Merv without security deposits right before 1221.",
      },
    ],
    beacons: [
      {
        id: "b-merv-khayyam-observatory-1118",
        title: "Merv Oasis Observatories",
        placeLabel: "Mary / Ancient Merv, Turkmenistan",
        hook: "Ten free lending libraries, the ultra-accurate 1079 Jalali calendar, and precision hydrostatics.",
        lenses: ["craft", "beliefs", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Omar Khayyam",
        role: "Algebraist & Astronomical Director",
        reignLabel: "1048–1131 CE",
        startYear: 1048,
        endYear: 1131,
        qid: "Q35900",
        highlight: true,
        blurb:
          "Led Seljuk equinox observations creating the Jalali calendar while proving geometric solutions to cubic curves.",
      },
      {
        name: "Ahmad Sanjar (Sultan of Merv)",
        role: "Seljuk Patron of Letters & Architecture",
        reignLabel: "r. 1097–1157 CE",
        startYear: 1097,
        endYear: 1157,
        qid: "Q337506",
        blurb:
          "Raised Merv's vast 38-meter double-shelled mausoleum while funding al-Khazini's Sanjar Astronomical Tables.",
      },
    ],
    contemporaries: [
      {
        name: "Bhaskara II in Ujjain",
        role: "Indian Mathematician",
        place: "Ujjain & Karnataka, India",
        region: "south-asia",
        birthYear: 1114,
        deathYear: 1185,
        blurb:
          "Explored differential calculus ideas and cyclic Pell equations while al-Khazini published hydrostatic tables at Merv.",
      },
      {
        name: "Hildegard of Bingen",
        role: "Rhineland Polymath",
        place: "Rupertsberg, Germany",
        region: "europe",
        birthYear: 1098,
        deathYear: 1179,
        blurb:
          "Drafted medical natural history and liturgical polyphony during Sultan Sanjar's long reign in Khorasan.",
      },
    ],
    entities: [
      {
        slug: "omar-khayyam-merv",
        qid: "Q35900",
        wpTitle: "Omar Khayyam",
        kind: "person",
        facet: "craft",
        name: "Omar Khayyam",
        subtitle: "Mathematician of cubics & parallel lines",
        dateLabel: "1048–1131 CE",
        shortBlurb:
          "Classified every positive-root cubic equation geometrically and laid foundations for non-Euclidean quadrilaterals.",
        longBlurb:
          "His treatise on Euclid's Parallel Postulate inspired Nasir al-Din al-Tusi and later Saccheri toward hyperbolic geometry.",
        coords: [58.79, 36.21],
        facts: [
          ["Science", "Treatise on Demonstration of Problems of Algebra (1070)"],
          ["Poetry", "Philosophical Persian quatrains (Rubaiyat)"],
        ],
        relatedSlugs: ["jalali-solar-calendar", "seljuk-merv-empire", "ahmad-sanjar-sultan"],
      },
      {
        slug: "seljuk-merv-empire",
        qid: "Q3708094",
        wpTitle: "Seljuk Empire",
        kind: "event",
        facet: "rulers",
        name: "Great Seljuk Khorasan State",
        subtitle: "Oghuz Turks uniting Iranian bureaucrat sciences",
        dateLabel: "1037–1194 CE",
        shortBlurb:
          "Established Nizamiyya endowed academies and astronomical observatories from Isfahan and Baghdad east to Merv.",
        longBlurb:
          "Institutionalized salaried madrasa scholarships housing travelers, medical lectures, and open public reference collections.",
        coords: [62.18, 37.66],
        facts: [
          ["Libraries", "10 specialized public endowments documented in 1219"],
          ["Architecture", "Kyz Kala corrugated mudbrick keeps & Sanjar dome"],
        ],
        relatedSlugs: ["omar-khayyam-merv", "ahmad-sanjar-sultan", "jalali-solar-calendar"],
      },
      {
        slug: "jalali-solar-calendar",
        qid: "Q6125960",
        wpTitle: "Jalali calendar",
        kind: "work",
        facet: "craft",
        name: "Jalali Astronomical Calendar",
        subtitle: "1079 vernal-equinox solar calendar",
        dateLabel: "adopted 1079 CE",
        shortBlurb:
          "Calculated year-length error at barely one day in 5,000 years via irregular 29-to-33-year leap intervals pinned to equinox sunrise.",
        longBlurb:
          "Its seasonal spring Nowruz alignment remains the backbone of the modern Iranian solar calendar nine centuries later.",
        coords: [51.67, 32.65],
        facts: [
          ["Accuracy", "365.242198 days—more accurate than Gregorian 365.2425"],
          ["Team", "Khayyam, Khazini precursors, Bahmanyar & Isfizari"],
        ],
        relatedSlugs: ["omar-khayyam-merv", "seljuk-merv-empire"],
      },
      {
        slug: "ahmad-sanjar-sultan",
        qid: "Q337506",
        wpTitle: "Ahmad Sanjar",
        kind: "person",
        facet: "rulers",
        name: "Sultan Ahmad Sanjar",
        subtitle: "Last Great Seljuk patron at Merv",
        dateLabel: "1086–1157 CE",
        shortBlurb:
          "Governed Khorasan for sixty years while sponsoring al-Khazini's scales, Sanjari tables, and Persian court poets Anvari and Mu'izzi.",
        longBlurb:
          "His soaring brick dome built by architect Muhammad ibn Atsiz al-Sarakhsi still rises above Turkmenistan's Murghab desert.",
        coords: [62.18, 37.66],
        facts: [
          ["Tomb", "38m brick ribbed cupola designed to defy wind erosion"],
          ["Science Gift", "Refused al-Khazini's modesty, insisting work be spread"],
        ],
        relatedSlugs: ["seljuk-merv-empire", "omar-khayyam-merv"],
      },
    ],
  },

  {
    slug: "palermo-toledo-translations-1150",
    kind: "place",
    hostPolitySlug: "kingdom-of-castile",
    title: "Toledo & Palermo: Where Arabic, Hebrew, Greek & Latin Met (1150 CE)",
    subtitle:
      "Multi-ethnic translation teams rendering Ibn Sina, Euclid, and Ptolemy—plus al-Idrisi's Silver Map of the Known World",
    eraLabel: "Mediterranean Translation Bridges · 1085–1280 CE",
    focalYear: 1150,
    yearSpan: [1085, 1280],
    region: "europe",
    coords: [-4.02, 39.86],
    zoom: 4.3,
    primaryQid: "Q69199",
    wpTitle: "Toledo School of Translators",
    headline:
      "Rather than inventing modern science in isolation, Latin Europe unlocked Aristotle, algebra, medicine, and world geography inside multilingual workshops in Toledo and Palermo.",
    paragraphs: [
      "When Castilian and Norman kings captured Toledo (1085) and Sicily (1091), Europe absorbed rich Arabic, Hebrew, and Byzantine Greek book caches—and relied on Jewish, Mozarab Christian, and Muslim interpreters to decode them. Often a bilingual Jewish scholar like Avendauth or Abraham ibn Ezra read Arabic aloud into spoken Romance Castilian, while Italian Christian clerk Gerard of Cremona turned the oral draft into crisp Latin—translating over seventy works including Ptolemy's Almagest, Euclid, al-Khwarizmi's algebra, and Ibn Sina's Canon of Medicine.",
      "Simultaneously in Sicily's capital Palermo, Norman king Roger II hosted North African geographer Muhammad al-Idrisi inside a bilingual Greek-Arabic-Latin court. Interviewing returning sailors, spice brokers, and steppe scouts for fifteen years, al-Idrisi engraved a huge circular silver world planisphere and completed his Tabula Rogeriana—orienting South at top while mapping from Iceland to Korea and Lake Chad.",
    ],
    watchFor: [
      "Watch two-person collaborative translation chains—Arabic -> spoken Romance -> Latin—spanning faith lines without dogma.",
      "Examine al-Idrisi's 1154 world map synthesized directly from sailor interviews inside Palermo.",
    ],
    arcs: [
      {
        id: "arc-toledo-paris-bologna",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Toledo Cathedral Libraries", [-4.02, 39.86]],
        to: ["Bologna & Paris Universities", [2.35, 48.85]],
        label: "Latin Surge from Arabic Translations",
        summary:
          "Over 120 Arabic treatises on optics, alchemy, medicine, and stars crossed the Pyrenees into newborn medieval universities.",
      },
      {
        id: "arc-palermo-fez-idrisi",
        kind: "science",
        lenses: ["routes", "craft"],
        from: ["Ceuta & Fez (Al-Idrisi Origin)", [-5.31, 35.89]],
        to: ["Palermo Cappella Palatina", [13.36, 38.11]],
        label: "Tabula Rogeriana World Cartography",
        summary:
          "Maghrebi geographer al-Idrisi combined Ptolemy, Islamic geographies, and Norman maritime intelligence into seventy regional maps.",
      },
    ],
    beacons: [
      {
        id: "b-palermo-toledo-translations-1150",
        title: "Toledo & Palermo Translation Bridges",
        placeLabel: "Toledo, Spain & Palermo, Sicily",
        hook: "Multilingual Jewish, Muslim, and Christian workshops turning Arabic science into European university textbooks.",
        lenses: ["beliefs", "craft", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Roger II of Sicily",
        role: "Trilingual Norman Patron",
        reignLabel: "1130–1154 CE",
        startYear: 1130,
        endYear: 1154,
        qid: "Q193901",
        highlight: true,
        blurb:
          "Issued royal edicts in Greek, Arabic, and Latin beneath Palermo's gold Byzantine-mosaic & wooden muqarnas ceiling.",
      },
      {
        name: "Gerard of Cremona",
        role: "Toledo Lead Translator",
        reignLabel: "1114–1187 CE",
        startYear: 1114,
        endYear: 1187,
        qid: "Q367240",
        blurb:
          "Journeyed to Spain solely searching for Ptolemy's Almagest—stayed over forty years translating seventy-plus Arabic masterworks.",
      },
    ],
    contemporaries: [
      {
        name: "Ibn Rushd (Averroes)",
        role: "Córdoba Philosopher & Judge",
        place: "Córdoba & Marrakesh",
        region: "west-asia-north-africa",
        birthYear: 1126,
        deathYear: 1198,
        blurb:
          "Wrote systematic Arabic Aristotelian commentaries rapidly seized and translated in Toledo within decades.",
      },
      {
        name: "Adelard of Bath",
        role: "English Translator in Syria & Sicily",
        place: "Bath & Antioch",
        region: "europe",
        birthYear: 1080,
        deathYear: 1152,
        blurb:
          "Brought back Euclid's Elements and al-Khwarizmi's astronomical tables from Arab teachers before Gerard reached Toledo.",
      },
    ],
    entities: [
      {
        slug: "gerard-of-cremona-toledo",
        qid: "Q367240",
        wpTitle: "Gerard of Cremona",
        kind: "person",
        facet: "craft",
        name: "Gerard of Cremona",
        subtitle: "Translated 70+ Arabic books into Latin",
        dateLabel: "c. 1114–1187 CE",
        shortBlurb:
          "Worked closely with Mozarab interpreter Galippus to translate Al-Khwarizmi, Al-Razi, Ibn al-Haytham, and Ptolemy.",
        longBlurb:
          "Without Toledo's bilingual bridge, Latin universities would have remained cut off from Hellenistic astronomy and Islamic clinical medicine.",
        coords: [-4.02, 39.86],
        facts: [
          ["Output", "71+ astronomical, mathematical, and medical treatises"],
          ["Anchor", "Toledo Cathedral canon library"],
        ],
        relatedSlugs: ["muhammad-al-idrisi-map", "roger-ii-palermo", "abraham-ibn-ezra-tales"],
      },
      {
        slug: "muhammad-al-idrisi-map",
        qid: "Q173441",
        wpTitle: "Muhammad al-Idrisi",
        kind: "person",
        facet: "craft",
        name: "Muhammad al-Idrisi",
        subtitle: "Cartographer of Palermo's Tabula Rogeriana",
        dateLabel: "1100–1165 CE",
        shortBlurb:
          "Maghrebi-born traveler whose Nuzhat al-Mushtaq mapped seventy regional climate strips from the Canaries to China.",
        longBlurb:
          "Cross-checked eyewitness merchant interviews for contradictions rather than merely copying ancient geographical myths.",
        coords: [13.36, 38.11],
        facts: [
          ["Work", "Tabula Rogeriana & silver planisphere (1154 CE)"],
          ["Innovation", "70 systematic gridded regional map folios"],
        ],
        relatedSlugs: ["roger-ii-palermo", "gerard-of-cremona-toledo"],
      },
      {
        slug: "roger-ii-palermo",
        qid: "Q193901",
        wpTitle: "Roger II of Sicily",
        kind: "person",
        facet: "rulers",
        name: "Roger II of Sicily",
        subtitle: "Patron of trilingual Palermo",
        dateLabel: "1095–1154 CE",
        shortBlurb:
          "Norman king dressed in Kufic-embroidered Arabic silk robes who fused Muslim administration with Greek-Latin courts.",
        longBlurb:
          "Palermo's Cappella Palatina uniquely tops a Latin basilica with Islamic muqarnas honeycomb woodwork and Byzantine mosaics.",
        coords: [13.36, 38.11],
        facts: [
          ["Court Idioms", "Arabic Diwan, Greek diplomas, Latin laws"],
          ["Dress", "Arabic-inscribed red silk coronation mantle"],
        ],
        relatedSlugs: ["muhammad-al-idrisi-map", "abraham-ibn-ezra-tales"],
      },
      {
        slug: "abraham-ibn-ezra-tales",
        qid: "Q270670",
        wpTitle: "Abraham ibn Ezra",
        kind: "person",
        facet: "voices",
        name: "Abraham ibn Ezra",
        subtitle: "Wandering Navarrese Jewish polymath",
        dateLabel: "1089–1167 CE",
        shortBlurb:
          "Poet, astronomer, and Hebrew translator who spread Indian decimal 'galgal' zero notation from Navarre to London.",
        longBlurb:
          "Composing Sefer ha-Mispar across Lucca, Béziers, and London, he introduced Jewish communities across Europe to zero arithmetic.",
        facts: [
          ["Travels", "Cordoba, Rome, Verona, Rouen, London"],
          ["Contribution", "Early biblical literary criticism & decimal texts"],
        ],
        relatedSlugs: ["gerard-of-cremona-toledo", "muhammad-al-idrisi-map"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Students of Gerard of Cremona on Why He Journeyed to Toledo",
      author: "Pupils of Gerard of Cremona",
      dateline: "Toledo, c. 1187 CE",
      year: 1187,
      origin: ["Toledo, Castile", [-4.02, 39.86]],
      fallbackExcerpt:
        "Trained from youth in every branch of philosophy known to the Latins, he grew eager for Ptolemy's Almagest; finding it not among his own people, he betook himself to Toledo out of pure love of knowledge.",
      editorialContext:
        "Twelfth-century Latin biographical notice prefixed to Gerard's translation list explaining how scholars traveled across faith borders for missing books.",
    },
  },

  {
    slug: "palenque-maya-science-680",
    kind: "place",
    title: "Palenque (Lakamha'): Maya Astronomy, Zero & Temple Corbels (680 CE)",
    subtitle:
      "Rainforest limestone aqueducts, carved hieroglyphic Venus tables, and Pakal's subterranean limestone sarcophagus",
    eraLabel: "Classic Maya Epigraphy & Science · 615–790 CE",
    focalYear: 680,
    yearSpan: [600, 800],
    region: "americas",
    coords: [-92.05, 17.48],
    zoom: 4.9,
    primaryQid: "Q181427",
    wpTitle: "Palenque",
    headline:
      "Tucked against Chiapas cloud-forest waterfalls, Palenque's stucco artists and astronomer-scribes logged exact planetary cycles stretching thousands of years into deep time.",
    paragraphs: [
      "Sitting at Lakamha' ('Great Water'), Palenque's architects channelized subterranean spring waterfalls directly under palace plazas through corbel-vaulted limestone ducts equipped with stone toilets and steam sweatbaths. Ascending the throne at twelve under regent-mother Sak K'uk', Kʼinich Janaabʼ Pakal raised Palenque's airy Mansard-style roof combs—lightweight carved latticework catching winter solstice rays straight onto his own tomb stairs.",
      "Across limestone wall panels inside the Cross Group and Temple of the Inscriptions, scribes using shell-glyph positional zero tracked Venus morning stars, lunar months, and mythic creation cycles millions of years prior to Rome's founding. Decipherment of Maya phonetic syllables alongside logograms since 1952 proved sculpted reliefs read aloud with poetic royal titles, artisan signatures, and queens leading war ceremonies.",
    ],
    watchFor: [
      "Notice female rulers—Lady Sak K'uk' and Lady Yohl Ik'nal—wielded full sovereign titles inside Palenque inscriptions.",
      "Track zero-glyph base-20 calculations linking lunar tables directly to agricultural festivals.",
    ],
    arcs: [
      {
        id: "arc-palenque-tikal-calakmul",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Calakmul & Toniná", [-89.81, 18.11]],
        to: ["Palenque (Lakamha')", [-92.05, 17.48]],
        label: "Classic Maya Lowland Alliances & Wars",
        summary:
          "Regional kingdoms waged diplomatic alliances, royal captures, and long raids across Usumacinta river valleys.",
      },
      {
        id: "arc-palenque-guatemala-jade",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Motagua Jadeite Quarries", [-89.5, 15.0]],
        to: ["Pakal's Burial Vault", [-92.05, 17.48]],
        label: "Royal Green Jade Death-Mask Craft",
        summary:
          "Over two hundred cut Motagua jade mosaic pieces lined Kʼinich Janaabʼ Pakal's lifelike burial mask.",
      },
    ],
    beacons: [
      {
        id: "b-palenque-maya-science-680",
        title: "Palenque & Maya Astronomy",
        placeLabel: "Chiapas Foothills, Mexico",
        hook: "Positional zero, deep-time Venus tables, subterranean aqueducts, and royal stucco epigraphy.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Kʼinich Janaabʼ Pakal",
        role: "Ajaw of Baakal (Palenque)",
        reignLabel: "615–683 CE",
        startYear: 615,
        endYear: 683,
        qid: "Q371384",
        highlight: true,
        blurb:
          "Longest-reigning Classic Maya king; built Palenque's palace towers and deep tomb beneath the Temple of the Inscriptions.",
      },
      {
        name: "Kʼinich Kan Bahlam II",
        role: "Patron of the Cross Group",
        reignLabel: "684–702 CE",
        startYear: 684,
        endYear: 702,
        blurb:
          "Raised twin-stair Cross Temples chronicling cosmic births thousands of years earlier alongside his father's accession.",
      },
    ],
    contemporaries: [
      {
        name: "Brahmagupta in India",
        role: "Zero Algebraist",
        place: "Bhillamala, Rajasthan",
        region: "south-asia",
        birthYear: 598,
        deathYear: 668,
        blurb:
          "Published Sanskrit rules arithmeticizing zero in 628 CE during Pakal's childhood—independent positional zeros across two oceans.",
      },
      {
        name: "Empress Wu Zetian",
        role: "Tang-Zhou Sovereign",
        place: "Luoyang, China",
        region: "east-asia",
        birthYear: 624,
        deathYear: 705,
        blurb:
          "Patronized giant limestone carvings at Longmen just as Palenque raised Pakal's funerary temple.",
      },
    ],
    entities: [
      {
        slug: "pakal-the-great-palenque",
        qid: "Q371384",
        wpTitle: "Kʼinich Janaabʼ Pakal",
        kind: "person",
        facet: "rulers",
        name: "Kʼinich Janaabʼ Pakal",
        subtitle: "Sovereign builder of Lakamha'",
        dateLabel: "603–683 CE",
        shortBlurb:
          "Crowned at twelve under mother Lady Sak K'uk', transforming scarred Palenque into an architectural jewel.",
        longBlurb:
          "Excavated by Alberto Ruz Lhuillier in 1952 after four seasons clearing rubble from an unbroken interior pyramid staircase.",
        coords: [-92.05, 17.48],
        facts: [
          ["Accession", "615 CE at age twelve"],
          ["Burial", "7-ton carved limestone sarcophagus 25m below pyramid plaza"],
        ],
        relatedSlugs: [
          "temple-of-inscriptions-maya",
          "maya-shell-numerals",
          "maya-hieroglyph-script",
        ],
      },
      {
        slug: "temple-of-inscriptions-maya",
        qid: "Q2559153",
        wpTitle: "Temple of the Inscriptions",
        kind: "artifact",
        facet: "voices",
        name: "Inscriptions Temple",
        subtitle: "617-glyph deep-time historical panel",
        dateLabel: "completed c. 683 CE",
        shortBlurb:
          "Monumental nine-step funerary pyramid housing Eurasia-independent acoustic psychoduct tube and 617 carved glyphs.",
        longBlurb:
          "Unlike Egyptian pyramids built before royal death with sealed shafts, Ruz found Pakal's corbel crypt linked upward by a narrow stone tube.",
        coords: [-92.05, 17.48],
        facts: [
          ["Glyph Panels", "617 hieroglyph blocks recording dynasties & lunar dates"],
          ["Architect Feature", "Psychoduct stone conduit leading down to Pakal's coffin"],
        ],
        relatedSlugs: ["pakal-the-great-palenque", "maya-hieroglyph-script"],
      },
      {
        slug: "maya-shell-numerals",
        qid: "Q335109",
        wpTitle: "Maya numerals",
        kind: "work",
        facet: "craft",
        name: "Maya Base-20 & Zero Shell Notation",
        subtitle: "Vigesimal positional astronomy",
        dateLabel: "c. 1st c. BCE–1500 CE",
        shortBlurb:
          "Dots, bars, and scalloped shell glyphs performing crisp base-20 positional calculations across stelae and bark codices.",
        longBlurb:
          "Maya Venus eclipse intervals calculated in Copán and Palenque remained accurate within hours across half a millennium.",
        coords: [-92.05, 17.48],
        facts: [
          ["Symbols", "Dot (1), Bar (5), Shell/Flower (0)"],
          ["Astronomy", "Tracked Venus 584-day cycle and 18-year eclipse nodes"],
        ],
        relatedSlugs: ["maya-hieroglyph-script", "temple-of-inscriptions-maya"],
      },
      {
        slug: "maya-hieroglyph-script",
        qid: "Q211248",
        wpTitle: "Maya script",
        kind: "work",
        facet: "voices",
        name: "Classic Maya Logosyllabic Script",
        subtitle: "Expressive calligraphic poetry & artist signatures",
        dateLabel: "300 BCE–1697 CE",
        shortBlurb:
          "Logosyllabic writing combining semantic roots with phonetic CV signs deciphered by Knorozov and Proskouriakoff.",
        longBlurb:
          "Sculptors like Ah Maxam carved their own artisan names delicately in borders beside kings, proving signed individual workshop pride.",
        coords: [-92.05, 17.48],
        facts: [
          ["Corpus", "Over 800+ glyph variants mixing logograms & syllables"],
          ["Breakthrough", "Yuri Knorozov & Tatiana Proskouriakoff decipherments (1952–1960)"],
        ],
        relatedSlugs: ["maya-shell-numerals", "pakal-the-great-palenque"],
      },
    ],
  },

  {
    slug: "hangzhou-song-printing-1200",
    kind: "place",
    title: "Hangzhou (Lin'an): Southern Song Printing, Tea & Money (1200 CE)",
    subtitle:
      "Public bookshops, canal firefighting brigades, paper Huizi notes, porcelain kilns, and Marco Polo's 'City of Heaven'",
    eraLabel: "Southern Song Urban Metropolis · 1127–1279 CE",
    focalYear: 1200,
    yearSpan: [1127, 1279],
    region: "east-asia",
    coords: [120.16, 30.27],
    zoom: 4.8,
    primaryQid: "Q4970",
    wpTitle: "Hangzhou",
    headline:
      "After Jin Jurchen armies conquered Kaifeng in 1127, Song China moved south to lake-ringed Hangzhou—building an oceanic world city of a million citizens run on books, tea, and printed cash.",
    paragraphs: [
      "Tucked between West Lake and Qiantang tidal bores, Lin'an (Hangzhou) grew past one million people as Southern Song artisans, printers, and sea merchants turned canal wharves into a 24-hour market metropolis. Unlike walled Tang administrative blocks shut at dusk, Hangzhou's Imperial Avenue hummed past midnight with ice-cooled drinks, mutton noodle stalls, puppet plays, shadow theaters, specialized apothecary halls, and municipal fire watchtowers.",
      "Woodblock commercial publishers printed affordable agricultural handbooks, medical encyclopedias, examination study guides, and illustrated architectural manuals sold across East Asia—even as court officials printed Huizi promissory paper notes backed by tea and salt monopolies. Downstream along Hangzhou Bay at Ningbo, junks loaded luminous Lungchuan celadon stoneware for Japan, Southeast Asia, and East Africa.",
    ],
    watchFor: [
      "Follow how Song commercial printing unlocked practical botany, forensic medicine (Song Ci's 1247 manual), and everyday literacy.",
      "Compare paper Huizi currency inflation struggles in 1200 Hangzhou directly with Mongol Chao banknotes a century later.",
    ],
    arcs: [
      {
        id: "arc-hangzhou-ningbo-celadon",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Longquan Kilns & Hangzhou", [120.16, 30.27]],
        to: ["Ningbo, Hakata & Java Ports", [130.4, 33.59]],
        label: "Southern Song Longquan Celadon & Tea Ships",
        summary:
          "Merchant fleets fitted with magnetic mariner compasses carried packed jade-green porcelain and compressed tea bricks overseas.",
        dossierSlug: "quanzhou-zaytun-port-1280",
      },
      {
        id: "arc-hangzhou-kamakura-zen",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["West Lake Chan Monasteries", [120.14, 30.24]],
        to: ["Kyoto & Kamakura Temples", [139.55, 35.32]],
        label: "Chan Buddhism, Whipped Matcha & Woodblocks",
        summary:
          "Japanese monk Eisai studied tea cultivation and Rinzai meditation directly in Zhejiang hills before carrying whisked tea to Kyoto.",
      },
    ],
    beacons: [
      {
        id: "b-hangzhou-song-printing-1200",
        title: "Hangzhou Southern Song Metropolis",
        placeLabel: "Hangzhou (Lin'an), Zhejiang",
        hook: "One-million-person canal metropolis printing medicine handbooks, paper notes, and tea culture across Asia.",
        lenses: ["peoples", "craft", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Emperor Xiaozong of Song",
        role: "Hangzhou Civic Stabilizer",
        reignLabel: "r. 1162–1189 CE",
        startYear: 1162,
        endYear: 1189,
        highlight: true,
        blurb:
          "Consolidated Southern Song maritime customs revenues at Mingzhou and Quanzhou while stabilizing silver-paper Huizi exchange.",
      },
      {
        name: "Li Qingzhao & Su Shi Literary Heirs",
        role: "Zhejiang Urban Essayists & Poets",
        reignLabel: "1089–1155 CE",
        startYear: 1089,
        endYear: 1155,
        blurb:
          "Su Shi built West Lake's famous causeway dike while exiled refugee poetess Li Qingzhao finished editing epigraphy in Hangzhou.",
      },
    ],
    contemporaries: [
      {
        name: "Zhu Xi",
        role: "Neo-Confucian Philosopher",
        place: "Wuyi Mountains, Fujian",
        region: "east-asia",
        birthYear: 1130,
        deathYear: 1200,
        blurb:
          "Compiled the Four Books commentary in rural Fujian academies printed widely across Song commercial bookshops.",
      },
      {
        name: "Myōan Eisai",
        role: "Rinzai Zen & Tea Pioneer",
        place: "Kyoto & Tiantai Mountain",
        region: "east-asia",
        birthYear: 1141,
        deathYear: 1215,
        blurb:
          "Carried Southern Song powdered-tea health manuals and Chan lineages back across the East China Sea to Japan.",
      },
    ],
    entities: [
      {
        slug: "southern-song-realm",
        qid: "Q7462",
        wpTitle: "Song dynasty",
        kind: "event",
        facet: "rulers",
        name: "Song Commercial Revolution",
        subtitle: "Maritime customs, coal ironworks & guilds",
        dateLabel: "960–1279 CE",
        shortBlurb:
          "Era when sea tariffs rivaled land taxes and everyday woodblock publishers circulated poetry, recipes, and blueprints.",
        longBlurb:
          "Song municipal districts fielded public orphanages, charity pharmacies (Huimin Ju), and fire-bucket squads.",
        coords: [120.16, 30.27],
        facts: [
          ["Forensics", "Song Ci wrote world's first forensic manual (1247 CE)"],
          ["Shipping", "Bulkhead watertight compartments in sea junks"],
        ],
        relatedSlugs: ["su-shi-west-lake", "jiaozi-paper-notes", "chinese-tea-whisk"],
      },
      {
        slug: "su-shi-west-lake",
        qid: "Q36020",
        wpTitle: "Su Shi",
        kind: "person",
        facet: "voices",
        name: "Su Shi (Su Dongpo)",
        subtitle: "Prefect-poet who dredged West Lake",
        dateLabel: "1037–1101 CE",
        shortBlurb:
          "Poet, calligrapher, gastronome, and Hangzhou prefect whose public-works lake causeway kept urban channels thriving.",
        longBlurb:
          "Remembered affectionately in 'Dongpo pork' recipes and radiant lyrics celebrating moonlit water and ordinary companionship.",
        coords: [120.14, 30.24],
        facts: [
          ["Project", "Built 2.8-km Su Causeway across West Lake (1089 CE)"],
          ["Arts", "Co-shaped Chinese literati ink-painting aesthetics"],
        ],
        relatedSlugs: ["southern-song-realm", "chinese-tea-whisk"],
      },
      {
        slug: "jiaozi-paper-notes",
        qid: "Q953729",
        wpTitle: "Jiaozi (currency)",
        kind: "artifact",
        facet: "exchange",
        name: "Song Jiaozi & Huizi Paper Cash",
        subtitle: "State-issued printed fiat paper notes",
        dateLabel: "est. 1024–1275 CE",
        shortBlurb:
          "Invented by Sichuan iron-coin merchants and nationalized by Song courts into multi-color copperplate printed paper money.",
        longBlurb:
          "Hangzhou's Huizi bureau printed anti-counterfeit seals with mulberry-bark paper redeemed across southern prefectures.",
        coords: [104.06, 30.67],
        facts: [
          ["Origin", "Born in Chengdu to avoid hauling heavy iron strings"],
          ["Printing", "Six-color woodblock anti-forgery watermarks & stamps"],
        ],
        relatedSlugs: ["southern-song-realm", "su-shi-west-lake"],
      },
      {
        slug: "chinese-tea-whisk",
        qid: "Q1074090",
        wpTitle: "Chinese tea culture",
        kind: "work",
        facet: "daily-life",
        name: "Whipped-Tea Shops & Chan Ceremony",
        subtitle: "Public tea houses & bamboo whisk foam",
        dateLabel: "800–1368 CE",
        shortBlurb:
          "Song urbanites gathered in tiered canal teahouses for whisked emerald froth tea debates and landscape painting viewing.",
        longBlurb:
          "Tenmoku iron-glazed Jian ware bowls spotlighted thick snow-white tea foam—directly birthing Japanese chanoyu tea aesthetics.",
        coords: [120.16, 30.27],
        facts: [
          ["Method", "Stone-ground cake tea whisked in boiling water"],
          ["Dissemination", "Transmitted to Kyoto by monk Eisai (1191 CE)"],
        ],
        relatedSlugs: ["su-shi-west-lake", "southern-song-realm"],
      },
    ],
  },

  {
    slug: "lalibela-zagwe-ethiopia-1200",
    kind: "place",
    title: "Lalibela: Monolithic Rock Churches of the Zagwe Highlands (1200 CE)",
    subtitle:
      "Eleven cross-shaped sanctuaries carved straight downward from red volcanic rock high in Ethiopia's Lasta plateau",
    eraLabel: "Zagwe Highland Ethiopia · 1137–1270 CE",
    focalYear: 1200,
    yearSpan: [1137, 1270],
    region: "africa",
    coords: [39.04, 12.03],
    zoom: 4.8,
    primaryQid: "Q207590",
    wpTitle: "Lalibela",
    headline:
      "While Ayyubid rulers took Jerusalem from Crusaders in 1187, Zagwe Ethiopia chiseled a sunken stone pilgrimage New Jerusalem downward into volcanic highlands at 2,500 meters.",
    paragraphs: [
      "As Aksumite northern power shifted inland across Ethiopia's rugged Lasta mountains, Cushitic-speaking Zagwe kings made Roha (renamed Lalibela) their ceremonial stronghold. Because Egyptian Mamluk and Ayyubid policies made Red Sea travel hazardous for highland Ethiopian Christians, King Gebre Mesqel Lalibela commissioned artisans to sink eleven linked churches directly below highland soil into glowing rose-red volcanic basaltic scoria—even naming surrounding springs 'River Jordan'.",
      "Rather than stacking stones upward, quarry engineers cut deep rectilinear trenches downward until massive freestanding blocks remained rooted cleanly to bedrock below, then hollowed arched doors, cruciform windows, vaulted naves, and drained rainwater tunnels inside the single carved monoliths. Painted interior beams and Ge'ez parchment illuminations preserve Byzantine, Aksumite timber-joinery mimics, and Syrian monastic motifs fused high above East Africa.",
    ],
    watchFor: [
      "Compare Lalibela's subterranean downward carving against Deccan Ellora Cave 16—two volcanic monolith marvels across one ocean.",
      "Follow ancient Aksumite cedar-and-stone timber-frame notches ('monkey-head' beams) mimicked lovingly in solid carved scoria stone.",
    ],
    arcs: [
      {
        id: "arc-lalibela-egypt-abuna",
        kind: "pilgrimage",
        lenses: ["beliefs", "routes"],
        from: ["Roha (Lalibela Highlands)", [39.04, 12.03]],
        to: ["Alexandria & Cairo Coptic Sees", [31.24, 30.05]],
        label: "Nile Christian Bishop & Envoy Road",
        summary:
          "Zagwe monarchs exchanged golden embassies with Saladin and Coptic patriarchs for ordained highland bishops and Jerusalem monastery access.",
      },
      {
        id: "arc-lalibela-red-sea-dahlak",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Dahlak Islands & Zeila Ports", [40.15, 15.72]],
        to: ["Lasta Ethiopian Plateau", [39.04, 12.03]],
        label: "Highland Civet, Gold & Incense Caravans",
        summary:
          "Donkey and mule strings traded highland frankincense, ivory, and gold down mountain escarpments for Yemeni and Egyptian silks.",
      },
    ],
    beacons: [
      {
        id: "b-lalibela-zagwe-ethiopia-1200",
        title: "Lalibela Sunken Rock Churches",
        placeLabel: "Lasta Highlands, Ethiopia",
        hook: "Eleven cross-shaped volcanic monolith churches chiseled straight down out of living highland bedrock.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Gebre Mesqel Lalibela",
        role: "Zagwe King of Ethiopia",
        reignLabel: "r. c. 1181–1221 CE",
        startYear: 1181,
        endYear: 1221,
        qid: "Q471332",
        highlight: true,
        blurb:
          "Renowned builder-saint credited with designing the eleven sunken churches of Roha and sustaining diplomatic ties to Ayyubid Cairo.",
      },
      {
        name: "Na'akueto La'ab",
        role: "Late Zagwe Sovereign",
        reignLabel: "c. 1221–1268 CE",
        startYear: 1221,
        endYear: 1268,
        blurb:
          "Cave-shrine patron who negotiated peaceful transfer toward the restored Solomonic lineage according to Ethiopian chronicles.",
      },
    ],
    contemporaries: [
      {
        name: "Saladin (Salah al-Din)",
        role: "Ayyubid Sultan of Egypt & Syria",
        place: "Cairo & Jerusalem",
        region: "west-asia-north-africa",
        birthYear: 1137,
        deathYear: 1193,
        blurb:
          "Granted Ethiopian monks dedicated altars inside Jerusalem's Church of the Holy Sepulchre as Lalibela rose in Lasta.",
      },
      {
        name: "Jayavarman VII of Angkor",
        role: "Khmer Bayon Builder",
        place: "Angkor Thom, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1122,
        deathYear: 1218,
        blurb:
          "Raised sandstone Bayon towers and 102 public hospitals in Cambodia simultaneously with Lalibela's volcanic monoliths.",
      },
    ],
    entities: [
      {
        slug: "zagwe-ethiopian-dynasty",
        qid: "Q140446",
        wpTitle: "Zagwe dynasty",
        kind: "event",
        facet: "rulers",
        name: "Zagwe Kingdom (Agew)",
        subtitle: "Highland Christian bridge state",
        dateLabel: "c. 1137–1270 CE",
        shortBlurb:
          "Cushitic-Agew dynasty inheriting Aksumite writing and liturgical traditions while deepening ties south into Amhara hills.",
        longBlurb:
          "Far from an obscure interlude, Zagwe artisans carved Yemrehana Krestos, Lalibela, and bronze-inlaid processional crosses.",
        coords: [39.04, 12.03],
        facts: [
          ["Capital", "Adefa / Roha (modern Lalibela)"],
          ["Diplomacy", "Coptic Alexandria appointments & Jerusalem pilgrims"],
        ],
        relatedSlugs: [
          "rock-hewn-lalibela-churches",
          "gebre-mesqel-lalibela-king",
          "geez-ethiopic-script",
        ],
      },
      {
        slug: "gebre-mesqel-lalibela-king",
        qid: "Q471332",
        wpTitle: "Gebre Mesqel Lalibela",
        kind: "person",
        facet: "beliefs",
        name: "King Gebre Mesqel Lalibela",
        subtitle: "Patron architect of Roha sanctuaries",
        dateLabel: "fl. 1181–1221 CE",
        shortBlurb:
          "Visited Jerusalem in youth according to Ethiopian hagiography before planning a sunken mountain sanctuary network back home.",
        longBlurb:
          "His rock-cut church of Bete Giyorgis remains an active living parish worshipped weekly with drums, sistrums, and incense.",
        facts: [
          ["Feast Day", "Celebrated across Ethiopia's Christian calendar"],
          ["Inscription", "Preserved wooden Aksumite-style carved altar tables (manbar)"],
        ],
        relatedSlugs: ["zagwe-ethiopian-dynasty", "rock-hewn-lalibela-churches"],
      },
      {
        slug: "rock-hewn-lalibela-churches",
        qid: "Q642979",
        wpTitle: "Rock-Hewn Churches, Lalibela",
        kind: "artifact",
        facet: "craft",
        name: "Bete Giyorgis Monolith",
        subtitle: "Cruciform church sunk inside basalt pit",
        dateLabel: "c. 12th–13th c. CE",
        shortBlurb:
          "Free-standing Greek-cross church standing twelve meters tall beneath ground level inside a drained red basalt quarry.",
        longBlurb:
          "Engineers sloped roof ledges outward via hidden cistern channels so fierce July highlands rain drains safely without cracking stone.",
        coords: [39.04, 12.03],
        facts: [
          ["Sanctuaries", "11 linked sunken monolith and semi-monolith churches"],
          ["Medium", "Red basaltic scoria volcanic tuff"],
        ],
        relatedSlugs: ["gebre-mesqel-lalibela-king", "geez-ethiopic-script"],
      },
      {
        slug: "geez-ethiopic-script",
        qid: "Q35667",
        wpTitle: "Ge'ez",
        kind: "work",
        facet: "voices",
        name: "Ge'ez Liturgical & Literary Script",
        subtitle: "Abugida parchment books of the Horn",
        dateLabel: "300 CE–present",
        shortBlurb:
          "Voweled abugida descended from ancient South Arabian script preserving Aksumite chronicles, Christian apocrypha, and Amharic writing.",
        longBlurb:
          "Scribes tanned goatskin vellum and bound wooden-board codices sewn with red-and-black ink rubrics carried inside leather satchels.",
        facts: [
          ["Texts Saved", "Book of Enoch survived complete solely in Ethiopic Ge'ez"],
          ["Modern Legacy", "Foundation of Amharic and Tigrinya writing systems"],
        ],
        relatedSlugs: ["zagwe-ethiopian-dynasty", "rock-hewn-lalibela-churches"],
      },
    ],
  },

  {
    slug: "mapungubwe-limpopo-gold-1220",
    kind: "place",
    title: "Mapungubwe: Southern Africa's Gold Rhino, Limpopo Trade & Beads (1220 CE)",
    subtitle:
      "How farmers beside the Limpopo smelted alluvial gold foil into wood-cored rhinoceroses bound for Indian Ocean dhows",
    eraLabel: "Limpopo Iron Age Urbanism · 1050–1300 CE",
    focalYear: 1220,
    yearSpan: [1050, 1300],
    region: "africa",
    coords: [29.37, -22.21],
    zoom: 4.5,
    primaryQid: "Q98085401",
    wpTitle: "Kingdom of Mapungubwe",
    headline:
      "Over two centuries before Great Zimbabwe's high stone walls, cattle-herders atop Mapungubwe's sandstone tableland hammered gold foil and traded ivory to Indian Ocean merchants.",
    paragraphs: [
      "Rising where the Shashe River meets the Limpopo at the junction of modern South Africa, Botswana, and Zimbabwe, Mapungubwe Hill turned fertile floodplains into southern Africa's earliest complex state capital. While earlier settlements at Bambandyanalo (K2) buried cattle centrally, Mapungubwe saw elite rainmakers and smiths ascend the sheer sandstone flat-top hill separated by stone terrace walls from 5,000 lowland farmers below.",
      "Sifted graves excavated in 1933 yielded coiled gold necklaces, beaten gold scepters, Chinese Longquan celadon porcelain shards, and thousands of Indian glass beads carried overland from Mozambican ports like Sofala and Chibuene. Foremost sat a palm-sized wooden rhinoceros wrapped seamlessly in ultra-thin hammered sheet gold tacked down with microscopic gold pins—for centuries hidden or suppressed by apartheid-era censorship because it proved indigenous Black African statecraft long before European ships rounded the Cape.",
    ],
    watchFor: [
      "Trace how glass trade beads excavated at Mapungubwe confirm maritime ties through Chibuene and Kilwa to South India.",
      "Compare stone rainmaking hill architecture at Mapungubwe directly with its daughter civilization Great Zimbabwe.",
    ],
    arcs: [
      {
        id: "arc-mapungubwe-sofala-dhows",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Mapungubwe Hill (Limpopo)", [29.37, -22.21]],
        to: ["Chibuene & Sofala Ports", [34.72, -20.15]],
        label: "Limpopo Alluvial Gold & Ivory Coast Trail",
        summary:
          "Caravans carried gold dust, elephant ivory, and copper crosses eastward to Swahili coastal anchorages for Song porcelain and cloth.",
      },
      {
        id: "arc-mapungubwe-zimbabwe-transition",
        kind: "migration",
        lenses: ["peoples", "craft"],
        from: ["Mapungubwe Basin", [29.37, -22.21]],
        to: ["Great Zimbabwe Granite Plateau", [30.93, -20.27]],
        label: "Sacred Hilltop Masonry Lineage",
        summary:
          "As Little Ice Age rains shifted around 1300 CE, Karanga-Shona hilltop masonry moved north to Zimbabwe's wetter granite escarpment.",
      },
    ],
    beacons: [
      {
        id: "b-mapungubwe-limpopo-gold-1220",
        title: "Mapungubwe Gold Kingdom",
        placeLabel: "Shashe–Limpopo Basin, South Africa",
        hook: "Southern Africa's pioneering hilltop gold kingdom linked to Indian Ocean glass beads and Song celadon.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "K2 Bambandyanalo Founders",
        role: "Early Limpopo Cattle Brokers",
        reignLabel: "1030–1220 CE",
        startYear: 1030,
        endYear: 1220,
        highlight: true,
        blurb:
          "Controlled early Chibuene coastal ivory trade along the Shashe river meadows before elevating rulers atop Mapungubwe.",
      },
      {
        name: "Mapungubwe Hill Rain-Kings",
        role: "Sacred Sandstone Hill Elites",
        reignLabel: "1220–1300 CE",
        startYear: 1220,
        endYear: 1300,
        blurb:
          "Commissioned the Golden Rhinoceros, gold scepter, and Longquan celadon prestige wares above walled stone terraces.",
      },
    ],
    contemporaries: [
      {
        name: "Shirazi Kings of Kilwa",
        role: "Swahili Coast Gold Traders",
        place: "Kilwa Kisiwani, Tanzania",
        region: "africa",
        birthYear: 1180,
        deathYear: 1300,
        blurb:
          "Captured southern Mozambican coastal gold shipments flowing from Mapungubwe and inland plateaus toward Aden.",
      },
      {
        name: "Magna Carta Barons",
        role: "English Charter Signers",
        place: "Runnymede, England",
        region: "europe",
        birthYear: 1180,
        deathYear: 1230,
        blurb:
          "Sealed Runnymede charters in 1215 CE while Mapungubwe urbanites moved up onto their royal sandstone citadel.",
      },
    ],
    entities: [
      {
        slug: "mapungubwe-gold-hoard",
        qid: "Q15284730",
        wpTitle: "Mapungubwe Collection",
        kind: "artifact",
        facet: "craft",
        name: "Golden Rhinoceros",
        subtitle: "Hammered gold leaf over carved wildwood",
        dateLabel: "c. 1220–1290 CE",
        shortBlurb:
          "Iconic 15-cm carved wooden figurine sheathed seamlessly in beaten alluvial gold foil and micro-tacks.",
        longBlurb:
          "Excavated alongside gold bowls and coiled copper bangles at Mapungubwe Hill Summit in 1933.",
        coords: [29.37, -22.21],
        facts: [
          ["Craft", "Wood core covered in hammered gold sheet & tiny pins"],
          ["Symbolism", "Black rhinoceros emblem of assertive sacred power"],
        ],
        relatedSlugs: ["limpopo-river-basin", "shona-karanga-builders", "thulamela-stone-wall"],
      },
      {
        slug: "shona-karanga-builders",
        qid: "Q642613",
        wpTitle: "Shona people",
        kind: "event",
        facet: "rulers",
        name: "Kalanga–Shona Hilltop Tradition",
        subtitle: "Dry-stone architecture & mbira music",
        dateLabel: "1000 CE–present",
        shortBlurb:
          "Bantu-speaking farming, mining, and stone-building communities uniting Mapungubwe, Khami, and Great Zimbabwe.",
        longBlurb:
          "Developed layered ancestor reverence, seasonal rain petitions, and resonant iron-key lamellophone mbira music.",
        coords: [30.93, -20.27],
        facts: [
          ["Lineage", "K2 -> Mapungubwe -> Great Zimbabwe -> Mutapa/Torwa"],
          ["Craft", "Soapstone carvings, fine graphite-burnished pots, iron mining"],
        ],
        relatedSlugs: ["mapungubwe-gold-hoard", "thulamela-stone-wall"],
      },
      {
        slug: "limpopo-river-basin",
        qid: "Q173017",
        wpTitle: "Limpopo River",
        kind: "event",
        facet: "earth",
        name: "Shashe–Limpopo Floodplain Corridor",
        subtitle: "River highway to Mozambican coast",
        dateLabel: "900–1500 CE",
        shortBlurb:
          "Broad savanna river system draining gold-bearing greenstone reefs outward to Indian Ocean beaches.",
        longBlurb:
          "Sorghum, pearl millet, and cowpeas fed dense herds whenever seasonal summer floods moistened river plains.",
        coords: [31.5, -22.4],
        facts: [
          ["Length", "1,750 km draining Zimbabwe-South Africa boundary to Indian Ocean"],
          ["Crops", "Sorghum, finger millet, cowpeas, wild baobab"],
        ],
        relatedSlugs: ["mapungubwe-gold-hoard", "thulamela-stone-wall"],
      },
      {
        slug: "thulamela-stone-wall",
        qid: "Q2803449",
        wpTitle: "Thulamela",
        kind: "event",
        facet: "exchange",
        name: "Thulamela Late Zimbabwe Town",
        subtitle: "Northern Kruger gold-melting stone citadel",
        dateLabel: "1250–1700 CE",
        shortBlurb:
          "Hilltop dry-stone settlement continuing Mapungubwe-style gold crucible smelting and copper-cross currency.",
        longBlurb:
          "Burials at Thulamela paired indigenous gold bangles with imported Chinese porcelain fragments and ivory.",
        coords: [31.26, -22.43],
        facts: [
          ["Finds", "Gold smelting crucibles, copper ingots, gongs"],
          ["Continuity", "Bridges Mapungubwe plateau styles into later centuries"],
        ],
        relatedSlugs: ["mapungubwe-gold-hoard", "shona-karanga-builders"],
      },
    ],
  },

  {
    slug: "maragheh-observatory-1261",
    kind: "place",
    title:
      "Maragheh Observatory: Where Mongol Iran Host-Engineered Copernicus's Geometry (1261 CE)",
    subtitle:
      "Nasir al-Din al-Tusi, Chinese Fao Mun-ji, and Damascus astronomers unite inside a dome-library financed by tax endowments",
    eraLabel: "Ilkhanate Science Synthesis · 1259–1320 CE",
    focalYear: 1261,
    yearSpan: [1255, 1320],
    region: "west-asia-north-africa",
    coords: [46.21, 37.39],
    zoom: 4.5,
    primaryQid: "Q2461462",
    wpTitle: "Maragheh observatory",
    headline:
      "Immediately after Baghdad fell in 1258, Ilkhanid Hulagu built a sunlit hilltop observatory at Maragheh uniting Persian, Arab, Chinese, and Andalusi scientists for a twelve-year sky survey.",
    paragraphs: [
      "Financed through permanent civic tax-exempt charitable waqf lands—preventing collapse when kings died—the stone-domed Maragheh Observatory in northwestern Iran boasted bronze mural quadrants four meters wide, a 400,000-scroll rescued manuscript vault, and international guest wings. Under Shi'a polymath Nasir al-Din al-Tusi, astronomers arrived from Damascus, Tbilisi, Mosul, Qazvin, and China's Yuan court (astronomer Fao Mun-ji collaborating side-by-side to exchange Chinese cyclical calendars with Islamic trigonometry).",
      "Seeking to cure flaws inside Greek Ptolemaic epicycles that violated uniform circular motion, al-Tusi and Qutb al-Din al-Shirazi invented the 'Tusi-couple'—two tangent rolling circles producing clean straight-line oscillation solely from rotation—while Mu'ayyad al-Din al-Urdi crafted an alternative lunar lemma. Centuries later, identical geometric diagrams and lettered proof structures reappeared inside Nicolaus Copernicus's 1543 De revolutionibus in northern Europe.",
    ],
    watchFor: [
      "Spot the direct mathematical continuity from Maragheh's 1261 Tusi-couple to Copernicus's 1543 planetary orbits.",
      "Follow Yuan Chinese astronomer Fao Mun-ji teaching Chinese duodecimal zodiac cycles directly beside Iranian colleagues.",
    ],
    arcs: [
      {
        id: "arc-maragheh-khanbaliq-astronomy",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Khanbaliq (Yuan Observatory)", [116.4, 39.9]],
        to: ["Maragheh Dome Hill, Iran", [46.21, 37.39]],
        label: "Ilkhanid–Yuan Astronomical Exchange",
        summary:
          "Persian instruments flowed east to Kublai Khan's Beijing observatory while Chinese astronomers traveled west to Maragheh.",
      },
      {
        id: "arc-maragheh-padua-copernicus",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Maragheh & Tabriz Schools", [46.21, 37.39]],
        to: ["Constantinople & Padua", [11.88, 45.41]],
        label: "Tusi-Couple Geometric Transmission",
        summary:
          "Byzantine Greek translations carried Maragheh planetary mechanisms into Italian universities just before Copernicus arrived.",
      },
    ],
    beacons: [
      {
        id: "b-maragheh-observatory-1261",
        title: "Maragheh World Observatory",
        placeLabel: "Maragheh, East Azerbaijan, Iran",
        hook: "Endowed Ilkhanid science campus uniting Chinese, Arab, and Iranian astronomers on planetary theorems echoed by Copernicus.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Nasir al-Din al-Tusi",
        role: "Director of Maragheh Observatory",
        reignLabel: "1201–1274 CE",
        startYear: 1201,
        endYear: 1274,
        qid: "Q302835",
        highlight: true,
        blurb:
          "Rescued thousands of Baghdadi manuscripts and created both the Tusi-couple theorem and independent trigonometry.",
      },
      {
        name: "Qutb al-Din al-Shirazi",
        role: "Maragheh Optician & Astronomer",
        reignLabel: "1236–1311 CE",
        startYear: 1236,
        endYear: 1311,
        qid: "Q729903",
        blurb:
          "Published early accurate explanation of double rainbows alongside refined non-Ptolemaic planetary models.",
      },
    ],
    contemporaries: [
      {
        name: "Guo Shoujing at Beijing",
        role: "Yuan Hydraulic Astronomer",
        place: "Dadu / Beijing, China",
        region: "east-asia",
        birthYear: 1231,
        deathYear: 1316,
        blurb:
          "Built 40-foot Gaocheng solar gnomons calculating year length to 365.2425 days—exact same figure used later in Europe.",
      },
      {
        name: "Roger Bacon at Oxford",
        role: "Optical Experimentalist",
        place: "Oxford & Paris",
        region: "europe",
        birthYear: 1219,
        deathYear: 1292,
        blurb:
          "Championed empirical optics derived from Ibn al-Haytham right as Maragheh rose in northwestern Iran.",
      },
    ],
    entities: [
      {
        slug: "nasir-al-din-al-tusi",
        qid: "Q302835",
        wpTitle: "Nasir al-Din al-Tusi",
        kind: "person",
        facet: "craft",
        name: "Nasir al-Din al-Tusi",
        subtitle: "Inventor of the Tusi-couple & trigonometry pioneer",
        dateLabel: "1201–1274 CE",
        shortBlurb:
          "Persian polymath who extracted spherical trigonometry out from astronomy and proposed proto-ecological adaptation ideas in Akhlaq-i Nasiri.",
        longBlurb:
          "Protected Alamut and Baghdad scholars amidst Mongol devastation by convincing Hulagu of scientific tables' imperial value.",
        coords: [46.21, 37.39],
        facts: [
          ["Book", "Tadhkira fi 'ilm al-hay'a (Memoir on Astronomy)"],
          ["Endowment", "Secured permanent agricultural waqf funds for science"],
        ],
        relatedSlugs: ["qutb-al-din-al-shirazi", "zij-i-ilkhani-tables", "ilkhanate-iran"],
      },
      {
        slug: "qutb-al-din-al-shirazi",
        qid: "Q729903",
        wpTitle: "Qutb al-Din al-Shirazi",
        kind: "person",
        facet: "craft",
        name: "Qutb al-Din al-Shirazi",
        subtitle: "Astronomer, physician & rainbow pioneer",
        dateLabel: "1236–1311 CE",
        shortBlurb:
          "Studied medicine in Shiraz and joined al-Tusi at Maragheh, clarifying primary and secondary refraction inside raindrops.",
        longBlurb:
          "Traveled later as Ilkhanid peace envoy to Mamluk Cairo, bridging Iranian, Anatolian, and Egyptian medical circles.",
        coords: [52.53, 29.59],
        facts: [
          ["Optics", "With pupil Kamal al-Din al-Farisi solved the double rainbow"],
          ["Medicine", "Authored massive commentary on Ibn Sina's Canon"],
        ],
        relatedSlugs: ["nasir-al-din-al-tusi", "zij-i-ilkhani-tables"],
      },
      {
        slug: "ilkhanate-iran",
        qid: "Q178084",
        wpTitle: "Ilkhanate",
        kind: "event",
        facet: "rulers",
        name: "Ilkhanate Empire (Iran & Azerbaijan)",
        subtitle: "Mongol-Iranian synthesis hub at Tabriz",
        dateLabel: "1256–1335 CE",
        shortBlurb:
          "Hulagu's and Ghazan's domain linking Tabriz paper mills directly with Genoese, Chinese, and Indian Ocean diplomats.",
        longBlurb:
          "Vizier Rashid al-Din directed the Rab'-e Rashidi Tabriz suburb where scholars produced the first global multi-civilization world history.",
        coords: [46.29, 38.08],
        facts: [
          ["Capital", "Maragheh -> Tabriz -> Soltaniyeh"],
          ["Experiment", "Attempted Chao paper currency in Tabriz (1294 CE)"],
        ],
        relatedSlugs: ["nasir-al-din-al-tusi", "zij-i-ilkhani-tables"],
      },
      {
        slug: "zij-i-ilkhani-tables",
        qid: "Q8071845",
        wpTitle: "Zij-i Ilkhani",
        kind: "work",
        facet: "craft",
        name: "Zij-i Ilkhani Star Catalogue",
        subtitle: "Multi-cultural 1272 planetary ephemeris",
        dateLabel: "completed 1272 CE",
        shortBlurb:
          "Twelve-year empirical star observation handbook computing precessions and coordinating Chinese, Hijri, Yazdegerd, and Seleucid calendars.",
        longBlurb:
          "Directly guided Ulugh Beg's giant Samarkand meridian observatory two centuries later.",
        coords: [46.21, 37.39],
        facts: [
          ["Precession", "Measured stellar precession closely at 51 arcseconds/year"],
          ["Collaborators", "Arab, Persian, Georgian, Syrian & Chinese researchers"],
        ],
        relatedSlugs: ["nasir-al-din-al-tusi", "ilkhanate-iran"],
      },
    ],
  },
];

export const BRAIDED_ANCIENT_B_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "ellora-rashtrakuta-deccan-780": {
    "nalanda-gupta-420":
      "Compare rock-cut Vihara learning in Maharashtra with Pala-era palm-leaf colleges in Bihar.",
    "vijayanagara-1520":
      "Trace southern granite and basalt architectural boldness centuries forward into Vijayanagara Hampi.",
  },
  "borobudur-sailendra-java-800": {
    "srivijaya-chola-1025":
      "Follow Shailendra princes from Java's Kedu plains out onto Srivijaya Sumatran sea ports.",
    "majapahit-trowulan-1365":
      "See how central Javanese rock temples later bloomed into East Java's Majapahit terracotta capital.",
  },
  "volga-bulgar-silver-920": {
    "samanid-bukhara-950":
      "Trace those exact silver dirhams back south to their Bukhara and Samarkand Samanid mints.",
    "karakorum-pax-mongolica-1254":
      "Watch Mongol cavalry sweep down the same Volga steppes three centuries after Ibn Fadlan.",
  },
  "fez-qayrawan-learning-980": {
    "cordoba-al-andalus-965":
      "Cross the Strait of Gibraltar to see Fez's partner scholarship flourishing inside Umayyad Córdoba.",
    "timbuktu-1325":
      "Follow Fez Maliki manuscripts southward along camel paths to Timbuktu's Sankore Mosque.",
  },
  "champa-dai-viet-1050": {
    "kaifeng-song-1080":
      "Watch Champa fast-ripening rice double Southern and Northern Song city food supplies.",
    "angkor-khmer-1190":
      "Compare coastal Vietnamese ceramic bays with neighboring Angkor hydraulic basins.",
  },
  "djenne-jeno-niger-delta-1050": {
    "timbuktu-1325":
      "Float down the Niger river bend from Djenné's elder earth mounds straight to Mansa Musa's Timbuktu.",
    "kongo-atlantic-1526":
      "Compare cooperative Sahelian trade towns with Central Africa's Atlantic Christian monarchy.",
  },
  "kashgar-balasagun-1070": {
    "silk-road-dunhuang-400":
      "Look east across the Taklamakan from Kashgar's Pamir bazaars toward Dunhuang oasis caves.",
    "samarkand-herat-1445":
      "Follow Karakhanid Turkic literature forward into Ali-Shir Nava'i's Timurid Chagatai renaissance.",
  },
  "bali-subak-temples-1071": {
    "angkor-khmer-1190":
      "Contrast Balinese village water-temple democracy with royal Khmer baray engineering.",
    "majapahit-trowulan-1365":
      "See Javanese-Balinese cultural braiding deepen when Majapahit literati migrated into Bali.",
  },
  "merv-khayyam-observatory-1118": {
    "samanid-bukhara-950":
      "Trace Khorasan's literary and scientific flowering south from Bukhara into Seljuk Merv.",
    "isfahan-silk-1615":
      "Visit Isfahan where Omar Khayyam first began his Jalali equinox measurements.",
  },
  "palermo-toledo-translations-1150": {
    "cordoba-al-andalus-965":
      "See the Andalusi Arabic library tradition translated directly to Christian Europe in Toledo.",
    "year-1543":
      "Follow Toledo translations of Ptolemy forward four centuries to Copernicus and Vesalius.",
  },
  "palenque-maya-science-680": {
    "teotihuacan-tikal-378":
      "Step three centuries earlier to see Teotihuacan highland diplomats intervening across Maya lowlands.",
    "monte-alban-zapotec-300bce":
      "Compare Maya base-20 positional bars and dots with earlier Oaxaca Zapotec calendars.",
  },
  "hangzhou-song-printing-1200": {
    "kaifeng-song-1080":
      "Follow the Song capital fleeing Jin armies southward from yellow-river Kaifeng to West Lake Hangzhou.",
    "ryukyu-ming-1453":
      "See sea ceramic trade moving onward from Zhejiang out across Ryukyu island merchants.",
  },
  "lalibela-zagwe-ethiopia-1200": {
    "aksum-red-sea-350":
      "Trace Ethiopia's Christian stone tradition nine centuries south from coastal Aksum to Lasta.",
    "cairo-mamluk-1450":
      "Follow Red Sea Ethiopian delegations negotiating church rights in medieval Cairo.",
  },
  "mapungubwe-limpopo-gold-1220": {
    "kilwa-zimbabwe-1331":
      "Jump one century forward to Great Zimbabwe's high stone walls and Kilwa's Swahili gold mints.",
    "indian-ocean-1607":
      "Follow Southern African alluvial gold outward into the broader Indian Ocean monsoon marketplace.",
  },
  "maragheh-observatory-1261": {
    "baghdad-house-of-wisdom-830":
      "Trace 400,000 rescued Baghdad manuscripts north to Hulagu's Iranian observatory.",
    "samarkand-herat-1445":
      "Watch Ulugh Beg model Samarkand's marble sextant directly after Maragheh's Zidj-i Ilkhani.",
  },
};

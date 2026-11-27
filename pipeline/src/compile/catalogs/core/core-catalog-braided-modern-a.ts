import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

/** 15 late-medieval & early-modern braided crossroads dossiers across all eight regions. */
export const BRAIDED_MODERN_A_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "quanzhou-zaytun-port-1280",
    kind: "place",
    title: "Quanzhou (Zaytun): Mosques, Hindu Pillars & Ocean Junks (1280 CE)",
    subtitle:
      "Fujian's free-port harbor where Tamil merchants raised a Shiva temple beside Yemenite mosques and Song shipyards",
    eraLabel: "Yuan Maritime Cosmopolis · 1250–1368 CE",
    focalYear: 1280,
    yearSpan: [1250, 1368],
    region: "east-asia",
    coords: [118.61, 24.87],
    zoom: 4.8,
    primaryQid: "Q68695",
    wpTitle: "Quanzhou",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["quanzhou-zaytun-port-1280"],
    headline:
      "Inside Marco Polo's and Ibn Battuta's 'Great Harbor of Zaytun,' Chinese builders raised a limestone Shiva shrine and Persian mosques beside shipyards launching four-deck junks.",
    paragraphs: [
      "Reaching the zenith of maritime trade under Song and Mongol Yuan customs superintendents—including naturalized Arab-descended shipping administrator Pu Shougeng—Quanzhou welcomed fleets from Java, Champa, Coromandel India, Hormuz, and Aden. Because merchant communities governed their own foreign quarters inside southern Quanzhou, archaeological stones scattered through the harbor yield bilingual Tamil-Chinese temple inscriptions praising Shiva, Christian Syriac cross gravestones, Manichaean shrine reliefs, and over two hundred carved Arabic mosque epitaphs.",
      "Excavating the 1974 Quanzhou Bay Song wreck right inside the estuary revealed watertight cedar bulkheads still smelling faintly of Sumatran frankincense, black pepper berries, nutmeg, tortoiseshell, and cowrie currency—proving giant Southeast-Asian-style hybrid junks carried thousands of tons between Fujian, Sumatra, and South India without relying on European sails.",
    ],
    watchFor: [
      "Inspect Kaiyuan Temple's carved Vishnu-and-lion pillars confirming a working medieval South Indian Hindu merchant temple inside Fujian.",
      "Compare Quanzhou's cosmopolitan port quarters before and after the 1357–1366 Ispah port rebellion scarred municipal trust.",
    ],
    arcs: [
      {
        id: "arc-quanzhou-madurai-tamil",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: ["Nagapattinam & Pandya Ports", [79.84, 10.76]],
        to: ["Zaytun (Quanzhou Harbor)", [118.61, 24.87]],
        label: "1281 Bilingual Tamil Shiva Temple Charter",
        summary:
          "Tamil Hindu merchants consecrated a limestone temple in Quanzhou praying for imperial prosperity and smooth spice voyages.",
      },
      {
        id: "arc-quanzhou-hormuz-musk",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Siraf & Hormuz (Persian Gulf)", [56.28, 27.18]],
        to: ["Qingjing Mosque (Quanzhou)", [118.59, 24.91]],
        label: "Gulf Arab & Persian Zaytun Quarter",
        summary:
          "Yemeni and Iranian sea families intermarried with local Fujian households, building Qingjing Ashhab Mosque along Tumen Street.",
      },
    ],
    beacons: [
      {
        id: "b-quanzhou-zaytun-port-1280",
        title: "Quanzhou (Zaytun) Multi-Faith Port",
        placeLabel: "Quanzhou, Fujian, China",
        hook: "Chinese harbor uniting Arabic mosques, Tamil Hindu columns, Syriac crosses, and spice-laden compartmentalized junks.",
        lenses: ["routes", "beliefs", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Pu Shougeng",
        role: "Superintendent of Maritime Trade",
        reignLabel: "c. 1250–1284 CE",
        startYear: 1250,
        endYear: 1284,
        qid: "Q5154455",
        highlight: true,
        blurb:
          "Arab-Chinese shipping magnet who switched Quanzhou's fleet allegiance peacefully to Kublai Khan to keep ocean lanes open.",
      },
      {
        name: "Maritime Customs Guilds (Shibosi)",
        role: "Harbor Inspectors & Brokers",
        reignLabel: "1087–1368 CE",
        startYear: 1087,
        endYear: 1368,
        blurb:
          "Operated the 1087 Fujian Maritime Trade Office taxing and certifying inbound nutmeg, ambergris, and Dehua white porcelain.",
      },
    ],
    contemporaries: [
      {
        name: "Kubilai Khan",
        role: "Yuan Emperor",
        place: "Dadu / Khanbaliq",
        region: "east-asia",
        birthYear: 1215,
        deathYear: 1294,
        blurb:
          "Sent Princess Kökechin outward aboard fourteen Quanzhou junks escorted by Marco Polo toward Ilkhanid Iran.",
      },
      {
        name: "Marco Polo & Ibn Battuta",
        role: "Mediterranean & Moroccan Witnesses",
        place: "Venice & Tangier",
        region: "west-asia-north-africa",
        birthYear: 1254,
        deathYear: 1369,
        blurb:
          "Visited Zaytun sixty years apart and independently ranked it among the greatest spice harbors anywhere on Earth.",
      },
    ],
    entities: [
      {
        slug: "qingjing-mosque-zaytun",
        qid: "Q2121628",
        wpTitle: "Qingjing Mosque",
        kind: "artifact",
        facet: "beliefs",
        name: "Qingjing Mosque",
        subtitle: "1009 CE granite mosque on Tumen Street",
        dateLabel: "est. 1009 / rebuilt 1310 CE",
        shortBlurb:
          "China's oldest surviving Arab-style granite mosque gateway displaying vaulted pointed archways carved in local stone.",
        longBlurb:
          "Bears 1310 CE restoration inscription by Iranian merchant Ahmad ibn Muhammad of Shiraz alongside centuries-old burial pillars.",
        coords: [118.59, 24.91],
        facts: [
          ["Architecture", "Local grey granite emulating Syrian arched iwans"],
          ["Inscriptions", "Arabic Quranic verses chiseled beside Minnan masonry"],
        ],
        relatedSlugs: ["kaiyuan-temple-hindu-pillars", "pu-shougeng-merchant", "yuan-ocean-trade"],
      },
      {
        slug: "kaiyuan-temple-hindu-pillars",
        qid: "Q1721819",
        wpTitle: "Kaiyuan Temple (Quanzhou)",
        kind: "event",
        facet: "beliefs",
        name: "Kaiyuan Temple & Hindu Carvings",
        subtitle: "Buddhist twin-pagoda shrine bearing Vishnu pilasters",
        dateLabel: "est. 686 / pillars c. 1281 CE",
        shortBlurb:
          "Twin granite East-and-West pagodas whose back porch incorporates sixteen Chola-style Hindu temple pillars.",
        longBlurb:
          "Carved by local Chinese craftsmen working under Tamil merchants, the green granite columns show Narasimha, Krishna, and dancing Apsaras.",
        coords: [118.58, 24.92],
        facts: [
          ["Evidence", "240+ surviving medieval Tamil-style carved stone blocks"],
          ["Bilingual Stone", "1281 Tamil-Chinese dedication to Siva / Kadavul"],
        ],
        relatedSlugs: ["qingjing-mosque-zaytun", "yuan-ocean-trade"],
      },
      {
        slug: "pu-shougeng-merchant",
        qid: "Q5154455",
        wpTitle: "Pu Shougeng",
        kind: "person",
        facet: "exchange",
        name: "Pu Shougeng",
        subtitle: "Zaytun maritime shipping superintendent",
        dateLabel: "fl. 1250–1296 CE",
        shortBlurb:
          "Multilingual merchant magistrate descended from Gulf and Champa traders who commanded Fujian's ocean fleets.",
        longBlurb:
          "His brother Pu Shoucheng composed celebrated Chinese poetry celebrating simple rustic simplicity amidst urban commerce.",
        coords: [118.61, 24.87],
        facts: [
          ["Office", "Commissioner of Maritime Affairs (Tiju Shibosi)"],
          ["Ancestry", "Arabic-Persian-Southeast Asian Fujianese family"],
        ],
        relatedSlugs: ["qingjing-mosque-zaytun", "yuan-ocean-trade"],
      },
      {
        slug: "yuan-ocean-trade",
        qid: "Q7313",
        wpTitle: "Yuan dynasty",
        kind: "event",
        facet: "exchange",
        name: "Yuan Eurasian-Oceanic Link",
        subtitle: "Pax Mongolica meets monsoon navigation",
        dateLabel: "1271–1368 CE",
        shortBlurb:
          "Joined overland Silk Road courier riders smoothly onto South China Sea shipping routes down to Sri Lanka and Aden.",
        longBlurb:
          "Merchants like Wang Dayuan sailed directly from Quanzhou to East Africa in the 1330s—producing eye-witness Chinese port gazettes.",
        coords: [116.4, 39.9],
        facts: [
          ["Records", "Wang Dayuan's Daoyi Zhilüe (1349) mapped 220 Indian Ocean stops"],
          ["Kilns", "Dehua and Cizao green/white porcelain packed aboard sea wrecks"],
        ],
        relatedSlugs: ["qingjing-mosque-zaytun", "kaiyuan-temple-hindu-pillars"],
      },
    ],
  },

  {
    slug: "sukhothai-si-satchanalai-1292",
    kind: "place",
    title: "Sukhothai & Si Satchanalai: Siamese Script, Celadon & Canal Kilns (1292 CE)",
    subtitle:
      "How Tai lords shaped Mon and Khmer alphabets into Thai script while exporting thousands of bowls from Yom River kilns",
    eraLabel: "Chao Phraya Highland Awakening · 1238–1438 CE",
    focalYear: 1292,
    yearSpan: [1238, 1438],
    region: "southeast-asia-oceania",
    coords: [99.7, 17.02],
    zoom: 4.8,
    primaryQid: "Q863279",
    wpTitle: "Sukhothai Kingdom",
    headline:
      "Leaving monumental Bayon stone walls behind, Sukhothai's king Ramkhamhaeng crafted Thailand's first alphabet atop Khmer roots and planted orchards with free-market tolls.",
    paragraphs: [
      "Perched above the Chao Phraya tributaries where northern hills meet broad rice plains, Sukhothai broke Khmer regional hegemony in 1238 CE and raised gentle lotus-bud stupas mirrored across rainwater lakes ('trapeang'). Rather than sealing trade behind monopolies, Ramkhamhaeng's celebrated 1292 stone pillar boasts that merchants driving cattle or riding horses traded free of highway excise, while any aggrieved villager could ring a palace courtyard bell for direct royal arbitration.",
      "Adapting Mon and cursive Khmer consonants to capture five spoken Thai musical tones, Sukhothai scribes laid out modern Thai orthography in 1283 CE. Upstream along the Yom River at Si Satchanalai, hundreds of subterranean cross-draft brick kilns mass-fired shimmering celadon plates and iron-underglaze fish bowls shipped downriver via Ayutthaya clear across Manila, Mindanao, and Java.",
    ],
    watchFor: [
      "Notice how the Thai script fuses South Indian Pallava root letters passed via Mon and Khmer scribes into tonal Southeast Asian speech.",
      "Follow Si Satchanalai Sangkalok bowls buried intact inside fifteenth-century Indonesian and Philippine maritime wrecks.",
    ],
    arcs: [
      {
        id: "arc-sukhothai-si-satchanalai-kilns",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Si Satchanalai Kiln Ridges", [99.76, 17.43]],
        to: ["Gulf of Thailand & Mindanao", [100.56, 14.35]],
        label: "Sangkalok Celadon River-to-Sea Export",
        summary:
          "Over 200 wood-fired bank kilns along the Yom River exported durable green-glazed bowls throughout island Southeast Asia.",
      },
      {
        id: "arc-sukhothai-lanka-theravada",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: ["Polonnaruwa & Sri Lanka", [81.0, 7.94]],
        to: ["Wat Mahathat (Sukhothai)", [99.7, 17.02]],
        label: "Theravada Pali Monastic Fraternity",
        summary:
          "Thai and Mon forest monks journeyed by sea to Sri Lanka to re-ordain lineages and carve luminous walking Buddha bronzes.",
      },
    ],
    beacons: [
      {
        id: "b-sukhothai-si-satchanalai-1292",
        title: "Sukhothai Script & Sangkalok",
        placeLabel: "Sukhothai & Si Satchanalai, Thailand",
        hook: "Birthplace of tonal Thai writing, free-toll market charters, and celadon pottery exported from Siam to Sulawesi.",
        lenses: ["voices", "craft", "beliefs"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Ramkhamhaeng the Great",
        role: "Script Creator & Free-Trade Monarch",
        reignLabel: "r. 1279–1298 CE",
        startYear: 1279,
        endYear: 1298,
        qid: "Q349249",
        highlight: true,
        blurb:
          "Synthesized Thai vowel-above-line alphabet (1283 CE) and inscribed civil justice pillars along Sukhothai's city gate.",
      },
      {
        name: "Maha Thammaracha I (Lithai)",
        role: "Cosmologist & Temple Scholar-King",
        reignLabel: "r. 1347–1368 CE",
        startYear: 1347,
        endYear: 1368,
        blurb:
          "Authored the Traiphum Phra Ruang ('Three Worlds'), uniting thirty Pali texts into Southeast Asia's earliest Thai prose cosmology.",
      },
    ],
    contemporaries: [
      {
        name: "Hayam Wuruk & Gajah Mada",
        role: "Majapahit Javanese Court",
        place: "Trowulan, East Java",
        region: "southeast-asia-oceania",
        birthYear: 1334,
        deathYear: 1389,
        blurb:
          "Welcomed Sukhothai Sangkalok bowls into East Java ports as recorded in the Nagarakretagama.",
      },
      {
        name: "Dante Alighieri in Florence",
        role: "Vernacular Italian Poet",
        place: "Florence & Ravenna",
        region: "europe",
        birthYear: 1265,
        deathYear: 1321,
        blurb:
          "Broke Latin's monopoly with vernacular Italian Tuscan verse in the exact decades Ramkhamhaeng elevated spoken Thai to stone.",
      },
    ],
    entities: [
      {
        slug: "ramkhamhaeng-monarch",
        qid: "Q349249",
        wpTitle: "Ramkhamhaeng",
        kind: "person",
        facet: "rulers",
        name: "King Ramkhamhaeng",
        subtitle: "Architect of early Siamese script",
        dateLabel: "c. 1237–1298 CE",
        shortBlurb:
          "Third Sukhothai ruler whose diplomacy with Yuan China, Sri Lanka, and Lanna secured peace alongside ceramic trade.",
        longBlurb:
          "Also credited with carving fluid stone Buddhas depicting gentle serene movement known as the Sukhothai Walking Buddha style.",
        facts: [
          ["Alphabet Year", "1283 CE (Chula Sakarat 645)"],
          ["Civic Law", "Palace bell accessible to any citizen wronged by officials"],
        ],
        relatedSlugs: ["ramkhamhaeng-stone-pillar", "si-satchanalai-kilns", "sukhothai-parks"],
      },
      {
        slug: "ramkhamhaeng-stone-pillar",
        qid: "Q4924088",
        wpTitle: "Ram Khamhaeng Inscription",
        kind: "artifact",
        facet: "voices",
        name: "1292 CE Pillar Inscription",
        subtitle: "Four-sided siltstone civic manifesto",
        dateLabel: "1292 CE",
        shortBlurb:
          "Inscribed black stone pillar recording tonal Thai vowels placed inline beside consonants and proud praise of plentiful fish and rice.",
        longBlurb:
          "Contains Southeast Asia's celebrated line: 'In the water there are fish, in the fields there is rice; the ruler does not levy road-tax.'",
        coords: [99.7, 17.02],
        facts: [
          ["Language", "Old Sukhothai Thai (UNESCO Memory of the World)"],
          ["Script Lineage", "Southern Indian Brahmi -> Pallava -> Khmer -> Thai"],
        ],
        relatedSlugs: ["ramkhamhaeng-monarch", "sukhothai-parks"],
      },
      {
        slug: "si-satchanalai-kilns",
        qid: "Q1395364",
        wpTitle: "Si Satchanalai Historical Park",
        kind: "event",
        facet: "craft",
        name: "Si Satchanalai Kiln District",
        subtitle: "Sangkalok ceramic factory town",
        dateLabel: "13th–16th c. CE",
        shortBlurb:
          "River-terrace clay hills containing hundreds of fired underground kilns turning out pale sea-green celadon ware.",
        longBlurb:
          "Blending Northern Sukhothai clay technology and Chinese underglaze iron brushes, Thai wares captured regional markets during Ming bans.",
        coords: [99.76, 17.43],
        facts: [
          ["Ware Name", "Sawankhalok / Sangkalok celadon"],
          ["Export Reach", "Philippines, Sulawesi, Java shipwrecks, and Japan"],
        ],
        relatedSlugs: ["ramkhamhaeng-monarch", "sukhothai-parks"],
      },
      {
        slug: "sukhothai-parks",
        qid: "Q423654",
        wpTitle: "Sukhothai Historical Park",
        kind: "event",
        facet: "earth",
        name: "Sukhothai Sanctuary Reservoirs",
        subtitle: "Moat-and-weir brick garden city",
        dateLabel: "1238–1438 CE",
        shortBlurb:
          "Triple earthen ramparts and hillside Saritphong stone dams capturing monsoon streams to stabilize paddy rice around Wat Mahathat.",
        longBlurb:
          "Its Sri Chum Mondop encloses a fifteen-meter seated stucco Buddha adorned along narrow interior ceilings with carved stone Jataka panels.",
        coords: [99.7, 17.02],
        facts: [
          ["Engineering", "Saritphong mountain-pass dam & bamboo-clay channels"],
          ["Bronzes", "World-famous high-grace Sukhothai walking Buddha castings"],
        ],
        relatedSlugs: ["ramkhamhaeng-stone-pillar", "si-satchanalai-kilns"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Ramkhamhaeng Inscription Opening on Abundance and Trade (1292 CE)",
      author: "Ramkhamhaeng of Sukhothai",
      dateline: "Sukhothai, 1292 CE",
      year: 1292,
      origin: ["Sukhothai, Thailand", [99.7, 17.02]],
      fallbackExcerpt:
        "During the time of King Ramkhamhaeng, this land of Sukhothai is thriving. In the water there is fish, in the fields there is rice. The lord of the realm levies no tax upon his subjects traveling along the road: who wishes to trade in elephants, trades; who wishes to trade in horses, trades; who wishes to trade in silver and gold, trades.",
      editorialContext:
        "Face 1 of the 1292 Sukhothai Inscription (UNESCO Memory of the World) inaugurating literary Thai prose with vivid open-market realism.",
    },
  },

  {
    slug: "ile-ife-oyo-yoruba-1300",
    kind: "place",
    title: "Ile-Ife & Oyo: Yoruba Bronze Naturalism & Forest Urbanism (1300 CE)",
    subtitle:
      "Paper-thin lost-wax copper portrait heads, paved potsherd courtyards, Ifa binary parity systems, and constitutional Oyo cavalry",
    eraLabel: "Yoruba Classical Pavement Era · 1100–1500 CE",
    focalYear: 1300,
    yearSpan: [1100, 1500],
    region: "africa",
    coords: [4.56, 7.49],
    zoom: 4.8,
    primaryQid: "Q180084",
    wpTitle: "Ifẹ",
    headline:
      "Long before Europeans mapped West Africa's coast, Nigerian bronze casters at Ile-Ife achieved sculptural realism rivaling classical Athens and Rome inside walled cities paved in herringbone pottery.",
    paragraphs: [
      "Tucked inside southwestern Nigeria's lush rainforest-savanna fringe, sacred Yoruba metropolis Ile-Ife lined avenues and household courtyards with clean geometric pavements laid neatly edge-on from millions of broken red clay potsherds and quartz pebbles—engineered under female ruler Luwo to keep torrential tropical rain draining safely without mud. Surrounding glass-bead furnaces melted local silica and cobalt blue glass at 1,100 degrees C for shiny indigo segu bead necklaces sought across West Africa.",
      "Around 1300 CE royal Ife ateliers cast life-sized pure copper and brass heads of Ooni kings and queen mothers so lifelike in tranquil expression and facial scarification lines that 1910 German ethnographers initially refused to credit local Yoruba hands. Meanwhile northern savanna sister-state Oyo raised mounted cavalry, balanced royal authority against an independent Oyomesi council of chiefs, and shared the 256-state Ifa binary divination logic anchoring Yoruba philosophy.",
    ],
    watchFor: [
      "Notice female monarch Ooni Luwo's engineering legacy in Ile-Ife's edge-on herringbone potsherd pavements.",
      "Compare Ife's indigenous cobalt glass bead workshops with imported Venetian/Sahara beads centuries later.",
    ],
    arcs: [
      {
        id: "arc-ife-benin-casting",
        kind: "craft",
        lenses: ["craft", "peoples"],
        from: ["Ile-Ife Royal Foundries", [4.56, 7.49]],
        to: ["Edo / Benin City Guilds", [5.62, 6.34]],
        label: "Transmission of Master Brass Casting (Ighe)",
        summary:
          "Benin royal histories recall master caster Iguegha arriving from Ile-Ife around 1300–1400 CE to launch the Igun brass guild.",
        dossierSlug: "benin-west-africa-1515",
      },
      {
        id: "arc-ife-niger-savanna-glass",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Ife Blue Glass Workshops", [4.56, 7.49]],
        to: ["Gao & Gao-Gao Niger Ports", [-0.04, 16.27]],
        label: "High-Alumina Segi Dichroic Glass Beads",
        summary:
          "Locally manufactured Nigerian cobalt glass beads turned up in Gao excavations alongside Saharan copper bars.",
      },
    ],
    beacons: [
      {
        id: "b-ile-ife-oyo-yoruba-1300",
        title: "Ile-Ife Bronzes & Oyo",
        placeLabel: "Ile-Ife & Oyo, Nigeria",
        hook: "Paper-thin naturalism in lost-wax copper portraits, glass bead kilns, and paved tropical streets.",
        lenses: ["craft", "beliefs", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        name: "Oduduwa & Early Ooni Line",
        role: "Unifiers of Ile-Ife",
        reignLabel: "c. 1100–1300 CE",
        startYear: 1100,
        endYear: 1300,
        qid: "Q1750413",
        highlight: true,
        blurb:
          "Consolidated sacred urban quarters around Ile-Ife and fostered Yoruba constitutional kinship across dozens of sister crowns.",
      },
      {
        name: "Ooni Luwo Gbagida",
        role: "Queen Mother & Pavement Builder",
        reignLabel: "c. 14th c. CE",
        startYear: 1320,
        endYear: 1380,
        blurb:
          "Female Ooni credited by Ife oral history with commissioning systematic drainage pavements of fired terracotta shards.",
      },
    ],
    contemporaries: [
      {
        name: "Giotto di Bondone in Florence",
        role: "Proto-Renaissance Painter",
        place: "Florence, Italy",
        region: "europe",
        birthYear: 1267,
        deathYear: 1337,
        blurb:
          "Reintroduced human anatomical emotion to Italian murals in the exact years Ife casters cast serene bronze portraits.",
      },
      {
        name: "Mansa Musa of Mali",
        role: "West Sudan Sovereign",
        place: "Niani & Timbuktu",
        region: "africa",
        birthYear: 1280,
        deathYear: 1337,
        blurb:
          "Financed Sahel mosques along Niger trade lanes supplying copper ores south toward Nigeria.",
      },
    ],
    entities: [
      {
        slug: "bronze-head-of-ife",
        qid: "Q15409979",
        wpTitle: "Bronze Head from Ife",
        kind: "artifact",
        facet: "craft",
        name: "Ife Brass Portrait",
        subtitle: "Lost-wax 14th-century naturalism",
        dateLabel: "c. 1300–1450 CE",
        shortBlurb:
          "Life-sized leaded-zinc-brass and pure copper heads bearing tiny ritual crown holes and delicate parallel facial striations.",
        longBlurb:
          "Unearthed at Wunmonije Compound in 1938, the sculptures display thin 2-millimeter metal casting brilliance.",
        coords: [4.56, 7.49],
        facts: [
          ["Metallurgy", "Thin-walled lost-wax brass & pure copper (Ori Olokun)"],
          ["Detail", "Beaded crown holes along hairline and mouth lines"],
        ],
        relatedSlugs: ["oduduwa-sacred-founder", "oyo-savanna-empire", "ifa-binary-system"],
      },
      {
        slug: "oduduwa-sacred-founder",
        qid: "Q1750413",
        wpTitle: "Oduduwa",
        kind: "person",
        facet: "rulers",
        name: "Oduduwa of Ile-Ife",
        subtitle: "Shared ancestor of Yoruba cities",
        dateLabel: "Classical Pavement Era",
        shortBlurb:
          "Founding cultural sovereign around whom sixteen beaded Yoruba crown kingdoms trace constitutional legitimacy.",
        longBlurb:
          "Honored equally across Ile-Ife, Benin, Oyo, Ijebu, and Ketu as symbol of diplomatic conflict resolution and urban craft.",
        coords: [4.56, 7.49],
        facts: [
          ["Emblem", "Traditional beaded Ade crown with bird motif"],
          ["Reach", "Unites southwestern Nigeria, Benin, and Togo cities"],
        ],
        relatedSlugs: ["bronze-head-of-ife", "oyo-savanna-empire"],
      },
      {
        slug: "oyo-savanna-empire",
        qid: "Q849623",
        wpTitle: "Oyo Empire",
        kind: "event",
        facet: "rulers",
        name: "Oyo Constitutional Empire",
        subtitle: "Checks-and-balances cavalry kingdom",
        dateLabel: "c. 1300–1835 CE",
        shortBlurb:
          "Savanna Yoruba state where the seven-member Oyomesi noble council and Ogboni elders could impeach a tyrannical Alaafin.",
        longBlurb:
          "Imported Saharan cavalry horses via Niger corridors to forge wide savanna trade routes while balancing urban civic assemblies.",
        coords: [4.33, 8.98],
        facts: [
          ["Check & Balance", "Bashorun & Oyomesi council could require royal resignation"],
          ["Exports", "Dyed indigo adire cloth, ironware, kola nuts"],
        ],
        relatedSlugs: ["bronze-head-of-ife", "ifa-binary-system"],
      },
      {
        slug: "ifa-binary-system",
        qid: "Q1426922",
        wpTitle: "Ifá",
        kind: "work",
        facet: "beliefs",
        name: "Ifá Literary & Binary Logic",
        subtitle: "256-chapter oral encyclopedia (Odu Ifá)",
        dateLabel: "Classical–present",
        shortBlurb:
          "Oral philosophical archive organized through 8-bit binary parity pairs totaling 256 Odu chapters of history, ethics, and herb lore.",
        longBlurb:
          "Apprentice Babalawos spend a decade memorizing thousands of medicinal plants and conflict parables indexed by Odu parity keys.",
        coords: [4.55, 7.49],
        facts: [
          ["Structure", "2^8 = 256 combinatoric memory keys (Odu)"],
          ["UNESCO", "Inscribed Intangible Cultural Heritage of Humanity"],
        ],
        relatedSlugs: ["oduduwa-sacred-founder", "oyo-savanna-empire"],
      },
    ],
  },

  {
    slug: "seoul-joseon-hangul-1446",
    kind: "place",
    title: "Seoul & Gyeongbokgung: Hangul Alphabet, Rain Gauges & Science (1446 CE)",
    subtitle:
      "King Sejong and former-serf engineer Jang Yeong-sil democratize literacy in 28 phonetic letters alongside standard rain-gauge networks",
    eraLabel: "Early Joseon Scientific Renaissance · 1418–1450 CE",
    focalYear: 1446,
    yearSpan: [1418, 1460],
    region: "east-asia",
    coords: [126.98, 37.58],
    zoom: 4.8,
    primaryQid: "Q482485",
    wpTitle: "Gyeongbokgung",
    headline:
      "Defying scholar-officials who hoarded classical Chinese characters, King Sejong and Hall of Worthies linguists crafted 28 physiological letters so 'all people may easily learn'—while building national bronze rain gauges.",
    paragraphs: [
      "Founded in 1395 beneath Seoul's granite Bugaksan peak, Gyeongbokgung's Hall of Worthies became one of the fifteenth century's boldest laboratories of social science and engineering. Frustrated that common farmers and women accused in court could not read intricate classical Chinese characters, King Sejong secretly coordinated linguists to map spoken Korean mouth positions—turning tongue, tooth, lip, and throat shapes directly into 28 interlocking phonetic glyphs (Hangul) promulgated in 1446 as Hunminjeongeum ('Proper Sounds for the Instruction of the People').",
      "At the exact same palace courtyard, former lowborn county technician Jang Yeong-sil—promoted directly to senior royal rank by Sejong over fierce noble protests—engineered an automatic water clock chiming bells via rolling bronze spheres, brass armillary globes, refined copper movable metal type (Gabinja), and the standardized cylindrical Cheugugi rain gauge installed at every Korean county hall in 1441, giving Korea history's earliest continuous quantitative national rainfall archive.",
    ],
    watchFor: [
      "Look at Hangul letterforms: each consonant visibly draws the speech organs (lips, tongue tip, glottal throat) articulating that sound.",
      "Compare Jang Yeong-sil's promotion from serf status to royal astronomer with rigid hereditary barriers around him.",
    ],
    arcs: [
      {
        id: "arc-seoul-provincial-rain-gauges",
        kind: "science",
        lenses: ["craft", "peoples"],
        from: ["Gyeongbokgung Weather Office", [126.98, 37.58]],
        to: ["Eight Korean Provincial Counties", [128.6, 35.87]],
        label: "1441 Nationwide Standard Cheugugi Network",
        summary:
          "Identical bronze-lined cylinders and depth rulers let county magistrates send standardized rainfall tallies to Seoul for famine planning.",
      },
      {
        id: "arc-seoul-beijing-astronomy",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Beijing Imperial Observatory", [116.43, 39.91]],
        to: ["Seoul Chiljeongsan Academy", [126.98, 37.58]],
        label: "Chinese–Arabic Calendrics Adapted to Seoul Latitude",
        summary:
          "Joseon astronomers synthesized Guo Shoujing's Yuan methods with Islamic Huihui Lifa lunar tables recalculated accurately for Hanyang's horizon.",
        dossierSlug: "beijing-grand-canal-1449",
      },
    ],
    beacons: [
      {
        id: "b-seoul-joseon-hangul-1446",
        title: "Seoul Hangul & Cheugugi",
        placeLabel: "Gyeongbokgung, Seoul, Korea",
        hook: "How 28 phonetic glyphs reflecting human vocal anatomy and automated water-clock rain gauges remade Korea.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "King Sejong the Great",
        role: "Creator of Hangul & Patron of Science",
        reignLabel: "r. 1418–1450 CE",
        startYear: 1418,
        endYear: 1450,
        qid: "Q37682",
        highlight: true,
        blurb:
          "Sponsored democratic literacy, farm tax fairness, vernacular medical compendiums, and freed artisan inventor Jang Yeong-sil.",
      },
      {
        name: "Jang Yeong-sil",
        role: "Chief Joseon Engineer",
        reignLabel: "c. 1390–1442 CE",
        startYear: 1421,
        endYear: 1442,
        qid: "Q494615",
        blurb:
          "Son of a Dongnae county artisan who crafted automated chiming clepsydras, armillary rings, and Korea's rain gauge.",
      },
    ],
    contemporaries: [
      {
        name: "Ulugh Beg in Samarkand",
        role: "Timurid Astronomer-Prince",
        place: "Samarkand, Central Asia",
        region: "central-asia-steppe",
        birthYear: 1394,
        deathYear: 1449,
        blurb:
          "Measured stars along his marble quadrant in Samarkand in the exact years Sejong built Seoul's celestial globes.",
      },
      {
        name: "Johannes Gutenberg in Mainz",
        role: "Movable-Metal Press Inventor",
        place: "Mainz, Rhineland",
        region: "europe",
        birthYear: 1400,
        deathYear: 1468,
        blurb:
          "Cast European lead movable type fifteen years after Sejong's palace foundry refined Gabinja cast bronze type.",
      },
    ],
    entities: [
      {
        slug: "hangul-alphabet-1446",
        qid: "Q8222",
        wpTitle: "Hangul",
        kind: "work",
        facet: "voices",
        name: "Hangul Alphabet",
        subtitle: "Featural script modeling vocal organs",
        dateLabel: "created 1443 / issued 1446 CE",
        shortBlurb:
          "Twenty-eight letters crafted systematically by tongue, lip, and throat shapes paired in syllabic blocks readable within hours.",
        longBlurb:
          "Dismissed mockingly as 'Eonmun' ('vulgar letters') by elitists, women poets and Buddhist translators kept Hangul vibrant for centuries.",
        coords: [126.98, 37.58],
        facts: [
          ["Consonants", "Visible articulatory diagram of oral speech cavities"],
          ["Vowels", "Heaven dot (•), Earth flat (—), Humanity upright (|)"],
        ],
        relatedSlugs: ["hunminjeongeum-manual", "jang-yeongsil-engineer", "chugugi-rain-gauge"],
      },
      {
        slug: "hunminjeongeum-manual",
        qid: "Q18990",
        wpTitle: "Hunminjeongeum",
        kind: "artifact",
        facet: "voices",
        name: "Hunminjeongeum Haerye",
        subtitle: "1446 explanatory woodblock book",
        dateLabel: "published 1446 CE",
        shortBlurb:
          "Bilingual promulgation handbook explaining Hangul's philosophical phonology, rediscovered in a private Andong clan trunk in 1940.",
        longBlurb:
          "Famed Korean opening declaration explains compassionately that villagers had grievances they could never write to officials.",
        coords: [126.98, 37.58],
        facts: [
          ["Title Meaning", "'The Proper Sounds for the Instruction of the People'"],
          ["Status", "UNESCO Memory of the World Register"],
        ],
        relatedSlugs: ["hangul-alphabet-1446", "jang-yeongsil-engineer"],
      },
      {
        slug: "jang-yeongsil-engineer",
        qid: "Q494615",
        wpTitle: "Chang Yŏngsil",
        kind: "person",
        facet: "craft",
        name: "Jang Yeong-sil",
        subtitle: "Former serf turned royal chief scientist",
        dateLabel: "c. 1390–after 1442 CE",
        shortBlurb:
          "Mechanical prodigy liberated from hereditary gisaeng-clerk bond by King Sejong to build clocks, gauges, and movable metal printing.",
        longBlurb:
          "Built Borugak Jagyeongnu (Self-Striking Water Clock) whose iron balls triggered wooden drummers and trumpeters every two hours automatically.",
        coords: [129.08, 35.2],
        facts: [
          ["Automated Clock", "Self-Striking Water Clock (1434 CE)"],
          ["Printing Reform", " Gabinja high-precision cast copper type (1434)"],
        ],
        relatedSlugs: ["chugugi-rain-gauge", "hangul-alphabet-1446"],
      },
      {
        slug: "chugugi-rain-gauge",
        qid: "Q5094226",
        wpTitle: "Ch'ŭgugi",
        kind: "artifact",
        facet: "earth",
        name: "Cheugugi Gauge",
        subtitle: "Earliest standardized national pluviometer",
        dateLabel: "invented 1441 CE",
        shortBlurb:
          "Cylindrical cast bronze container 32 cm tall allowing Korean magistrates across every province to record identical rainfall depth.",
        longBlurb:
          "Preceded European Castelli rain gauges by nearly two centuries and created unmatched 18th–19th-century monsoon archive series.",
        coords: [126.98, 37.58],
        facts: [
          ["Standard Ruler", "Juchok standardized 1-pun (~2mm) calibration"],
          ["Deployment", "Seoul + all eight provincial magistracies (1442)"],
        ],
        relatedSlugs: ["jang-yeongsil-engineer", "hunminjeongeum-manual"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "King Sejong's Preface to Hunminjeongeum (1446 CE)",
      author: "King Sejong of Joseon",
      dateline: "Seoul (Hanyang), 1446 CE",
      year: 1446,
      origin: ["Gyeongbokgung, Seoul", [126.98, 37.58]],
      fallbackExcerpt:
        "The speech of our country is different from that of China and does not communicate easily with Chinese characters. Therefore, many among the ignorant people have something they wish to put into words, yet ultimately cannot express their feelings. Taking pity on this, I have newly made twenty-eight letters so every person may learn easily and use them comfortably day by day.",
      editorialContext:
        "Preamble to the 1446 Hunminjeongeum promulgating Hangul for common literacy—perhaps history's clearest royal manifesto for linguistic equity.",
    },
  },

  {
    slug: "herat-nishapur-khorasan-1480",
    kind: "place",
    title: "Herat & Nishapur: Behzad's Painting Atelier & Chagatai Verse (1480 CE)",
    subtitle:
      "Timurid gardens where Persian poet Jami, Turkic visionary Ali-Shir Nava'i, and painter Behzad transformed manuscript art",
    eraLabel: "Timurid Herat Cultural Synthesis · 1447–1507 CE",
    focalYear: 1480,
    yearSpan: [1447, 1507],
    region: "central-asia-steppe",
    coords: [62.2, 34.35],
    zoom: 4.7,
    primaryQid: "Q45313",
    wpTitle: "Herat",
    headline:
      "Under Sultan Husayn Bayqara and vizier Ali-Shir Nava'i, Herat's royal kitabkhana book studio taught East Asian dragons and Iranian brushwork onto paper while creating classical Chagatai Turkic literature.",
    paragraphs: [
      "After Shah Rukh and Queen Gawhar Shad shifted the Timurid seat south from Samarkand to Herat in western Afghanistan, the green Hari Rud oasis flowered into Eurasia's supreme center of architecture, illuminated manuscripts, and bilingual verse. Inside Herat's grand Musalla madrasas built by Gawhar Shad, poets Jami and vizier Ali-Shir Nava'i—lifelong friends writing side-by-side in Persian and Eastern Chagatai Turkic—debated whether Turkic could match Persian literary grace, before Nava'i's four poetic divans and Five Epics proved it emphatically.",
      "Across the royal kitabkhana (library atelier), master painter Kamāl ud-Dīn Behzād broke stale court formulas by placing sweat-stained bricklayers, quarrelsome beggars, bathhouse barbers, and black African palace attendants vividly inside palace-building miniatures. Drawn in crushed Afghan lapis, gold leaf, and Chinese vermilion, Behzād's humane portraits migrated directly from Herat west to Safavid Tabriz and southeast into Babur's early Mughal Delhi.",
    ],
    watchFor: [
      "Notice Queen Gawhar Shad's glazed tilework towering over Herat and Mashhad as one of Asia's boldest women architectural patrons.",
      "Look closely inside Behzād's miniatures: everyday mortar haulers and bathers get equal emotional dignity with kings.",
    ],
    arcs: [
      {
        id: "arc-herat-tabriz-agra-miniature",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Herat Royal Kitabkhana", [62.2, 34.35]],
        to: ["Tabriz & Mughal Agra", [51.67, 32.65]],
        label: "Behzadian Painting Lineage to Iran & India",
        summary:
          "After 1507, Herat book artists carried luminous composition habits directly to Safavid Tabriz and Humayun's Delhi atelier.",
      },
      {
        id: "arc-herat-badakhshan-lapis",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Sar-e Sang (Badakhshan Mines)", [70.81, 36.22]],
        to: ["Herat Mosaic & Pigment Guilds", [62.2, 34.35]],
        label: "Badakhshan Ultramarine Lapis Supply",
        summary:
          "Pack mules hauled deep-blue lazurite out of snowy Hindu Kush gorges to paint Herat miniatures and Florence Renaissance skies alike.",
      },
    ],
    beacons: [
      {
        id: "b-herat-nishapur-khorasan-1480",
        title: "Herat Book Ateliers & Verse",
        placeLabel: "Herat, Western Afghanistan",
        hook: "Where painter Behzād humanized miniatures and Ali-Shir Nava'i crowned Chagatai Turkic as a literary classic.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Ali-Shir Nava'i",
        role: "Vizier, Builder & Chagatai Poet",
        reignLabel: "1441–1501 CE",
        startYear: 1441,
        endYear: 1501,
        qid: "Q503340",
        highlight: true,
        blurb:
          "Funded 370 bridges, hospitals, and colleges out of private estates while elevating Chagatai Turkic alongside Persian poetry.",
      },
      {
        name: "Kamāl ud-Dīn Behzād",
        role: "Master Painter of Herat",
        reignLabel: "c. 1450–1535 CE",
        startYear: 1450,
        endYear: 1535,
        qid: "Q334875",
        blurb:
          "Revolutionized Islamic book painting by breaking symmetry with natural gestures, outdoor labor scenes, and keen facial psychology.",
      },
    ],
    contemporaries: [
      {
        name: "Sandro Botticelli & Leonardo",
        role: "Italian Renaissance Painters",
        place: "Florence & Milan",
        region: "europe",
        birthYear: 1445,
        deathYear: 1519,
        blurb:
          "Bought powdered Afghan Badakhshan ultramarine to paint Florentine canvases while Behzād painted with the same rock in Herat.",
      },
      {
        name: "Zahir-ud-din Babur",
        role: "Timurid Prince & Memoirist",
        place: "Kabul & Fergana",
        region: "south-asia",
        birthYear: 1483,
        deathYear: 1530,
        blurb:
          "Visited Herat in 1506 right before its fall, admiring Nava'i's verse and Behzād's portraits vividly inside the Baburnama.",
      },
    ],
    entities: [
      {
        slug: "kamal-ud-din-behzad",
        qid: "Q334875",
        wpTitle: "Kamāl ud-Dīn Behzād",
        kind: "person",
        facet: "craft",
        name: "Kamāl ud-Dīn Behzād",
        subtitle: "Greatest master of Persian-Timurid miniature",
        dateLabel: "c. 1450–1535 CE",
        shortBlurb:
          "Raised orphaned in Herat by court painter Mirak Naqqash, famed for breaking stiff royal formality with real human humor and toil.",
        longBlurb:
          "In his Khosrow & Khavarnaq construction scenes, masons mix lime, gossip up ladders, and wipe sweat beneath lapis skies.",
        coords: [62.2, 34.35],
        facts: [
          ["Patrons", "Ali-Shir Nava'i, Sultan Husayn Bayqara, Shah Ismail I"],
          ["Hallmark", "Subtle expressive eye gestures & realistic daily trades"],
        ],
        relatedSlugs: ["ali-shir-navai-poet", "abdurrahman-jami", "gawhar-shad-musalla"],
      },
      {
        slug: "ali-shir-navai-poet",
        qid: "Q503340",
        wpTitle: "Ali-Shir Nava'i",
        kind: "person",
        facet: "voices",
        name: "Mir Ali-Shir Nava'i",
        subtitle: "Father of classical Chagatai Uzbek literature",
        dateLabel: "1441–1501 CE",
        shortBlurb:
          "Herat statesman and philanthropist whose Muhakamat al-Lughatayn contrasted Turkic expressive nuances favorably with Persian.",
        longBlurb:
          "Revered continuously across Uzbekistan and Central Asia, his poetry blended delicate Sufi irony with populist civic generosity.",
        coords: [62.2, 34.35],
        facts: [
          ["Masterwork", "Khamsa (5 narrative epics in Chagatai Turkic)"],
          ["Philanthropy", "Built free hospitals, baths & schools across Khorasan"],
        ],
        relatedSlugs: ["kamal-ud-din-behzad", "abdurrahman-jami"],
      },
      {
        slug: "abdurrahman-jami",
        qid: "Q312458",
        wpTitle: "Jami",
        kind: "person",
        facet: "beliefs",
        name: "Nur ad-Din Abd ar-Rahman Jami",
        subtitle: "Last classical pan-Persian Sufi master",
        dateLabel: "1414–1492 CE",
        shortBlurb:
          "Herat poet-philosopher invited simultaneously by Ottoman, Turkmen, and Deccan rulers whose Haft Awrang enchanted Asian courts.",
        longBlurb:
          "Reinterpreting Ibn Arabi's unity-of-being mysticism in crisp accessible Persian romances read from Istanbul straight to Bengal.",
        coords: [62.2, 34.35],
        facts: [
          ["Key Texts", "Haft Awrang ('Seven Thrones'), Baharistan"],
          ["Circle", "Mentor & poetic sparring friend of Ali-Shir Nava'i"],
        ],
        relatedSlugs: ["ali-shir-navai-poet", "kamal-ud-din-behzad"],
      },
      {
        slug: "gawhar-shad-musalla",
        qid: "Q134700035",
        wpTitle: "Gawhar Shad Mosque",
        kind: "artifact",
        facet: "craft",
        name: "Gawhar Shad Mosques",
        subtitle: "Timurid glazed-tile architecture in Herat & Mashhad",
        dateLabel: "1417–1438 CE",
        shortBlurb:
          "Soaring double-minaret turquoise-and-cobalt ceramic mosaic complexes planned by Empress Gawhar Shad with architect Qavam al-Din Shirazi.",
        longBlurb:
          "Herat's ribbed melon-dome mausoleum miraculously survived artillery sieges standing beside surviving tile minarets.",
        coords: [59.61, 36.28],
        facts: [
          ["Architect", "Qavam al-Din Shirazi (master of double dome curvature)"],
          ["Tiles", "Moarraq cut-tile cobalt & ochre floral mosaics"],
        ],
        relatedSlugs: ["kamal-ud-din-behzad", "ali-shir-navai-poet"],
      },
    ],
  },

  {
    slug: "florence-venice-anatomy-1510",
    kind: "place",
    title: "Venice, Florence & Padua: Aldine Pocket Books & Botanical Science (1510 CE)",
    subtitle:
      "How Aldus Manutius invented italic pocket classics beside Padua's global medicinal garden and Leonardo's anatomical notebooks",
    eraLabel: "Italian Civic Print & Empiricism · 1490–1550 CE",
    focalYear: 1510,
    yearSpan: [1490, 1550],
    region: "europe",
    coords: [12.32, 45.44],
    zoom: 4.7,
    primaryQid: "Q641",
    wpTitle: "Venice",
    headline:
      "When Byzantine refugees fled east-to-west into Venice, printmaker Aldus Manutius invented compact italic books small enough for travelers' saddlebags alongside Europe's first botanical garden at Padua.",
    paragraphs: [
      "As Constantinople fell, Greek refugee scholars like Marcus Musurus poured onto Venetian lagoons carrying ancient medical, astronomical, and botanical scrolls previously scarce in Latin Europe. Printer Aldus Manutius turned his Venice print house into an international New Academy—cutting crisp italic cursive typefaces to shrink bulky monastic folios into cheap coat-pocket 'octavo' paperbacks legible to students from Kraków to Seville.",
      "Up river inside Florence and Milan workshops, illegitimate self-taught draftsman Leonardo da Vinci dissected thirty human bodies at Santa Maria Nuova hospital alongside river eddies and bird wings—arguing sharply against sterile scholarly dogma in favor of 'sperienza' (direct hands-on observation). Meanwhile Venice's university town Padua planted Orto Botanico in 1545 to study medicinal plants shipped directly from Cairo, Aleppo, India, and the Americas.",
    ],
    watchFor: [
      "Trace every italic font and pocket paperback in modern bookstores directly back to Venice's Aldine workshop around 1501.",
      "Notice Europe's botanical turn starting in Venetian spice pharmacies cataloging Middle Eastern and New World flora.",
    ],
    arcs: [
      {
        id: "arc-venice-constantinople-greek",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Constantinople & Crete", [28.97, 41.01]],
        to: ["Aldine Press (Venice)", [12.32, 45.44]],
        label: "Greek Scholar & Manuscript Flight",
        summary:
          "Crete-born and Byzantine scholars edited Aristotle, Euripides, and Dioscorides in Venice, spawning modern classical publishing.",
        dossierSlug: "year-1453",
      },
      {
        id: "arc-padua-aleppo-medicinal-garden",
        kind: "crop",
        lenses: ["craft", "routes"],
        from: ["Aleppo, Alexandria & Americas", [37.16, 36.2]],
        to: ["Orto Botanico di Padova", [11.88, 45.4]],
        label: "Medicinal Spice, Rhubarb & Nightshade Nursery",
        summary:
          "Venetian consuls mailed exotic seeds to Padua botanists establishing systematic living pharmaceutical gardens in 1545.",
      },
    ],
    beacons: [
      {
        id: "b-florence-venice-anatomy-1510",
        title: "Venice Print & Padua Gardens",
        placeLabel: "Venice & Padua, Northern Italy",
        hook: "Pocket italic books, Greek refugee editors, Leonardo's dissections, and Europe's earliest botanical garden.",
        lenses: ["craft", "voices", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Aldus Manutius",
        role: "Founder of the Aldine Press",
        reignLabel: "c. 1449–1515 CE",
        startYear: 1449,
        endYear: 1515,
        qid: "Q213220",
        highlight: true,
        blurb:
          "Launched pocket-size italic print editions, the modern semicolon punctuation mark, and multi-language Greek editions.",
      },
      {
        name: "Leonardo da Vinci",
        role: "Un-schooled Anatomical & Water Observer",
        reignLabel: "1452–1519 CE",
        startYear: 1452,
        endYear: 1519,
        qid: "Q762",
        blurb:
          "Mapped heart aortic valve eddies, fossil seabeds, and fetus anatomy in mirror-written field notebooks.",
      },
    ],
    contemporaries: [
      {
        name: "Nicolaus Copernicus at Padua",
        role: "Polish Astronomy & Medicine Student",
        place: "Padua & Bologna",
        region: "europe",
        birthYear: 1473,
        deathYear: 1543,
        blurb:
          "Studied medicine and Greek astronomy at Padua during Manutius's busiest Venetian printing years.",
      },
      {
        name: "Bahadur Shah & Nilakantha",
        role: "Gujarat & Kerala Peers",
        place: "Calicut & Gujarat",
        region: "south-asia",
        birthYear: 1444,
        deathYear: 1544,
        blurb:
          "Kerala astronomers worked out trigonometric Tantrasangraha calculus series simultaneously with Venice's pocket classics.",
      },
    ],
    entities: [
      {
        slug: "aldine-press-venice",
        qid: "Q567488",
        wpTitle: "Aldine Press",
        kind: "event",
        facet: "craft",
        name: "Aldine Press Publishing House",
        subtitle: "Birthplace of italics & the octavo paperback",
        dateLabel: "est. 1494 CE",
        shortBlurb:
          "Venetian atelier near Rialto printing crisp portable Greek, Latin, and Petrarchan vernacular literature worldwide.",
        longBlurb:
          "Trademark dolphin-and-anchor ('Festina lente'—make haste slowly) appeared across masterpieces carrying punctuation standards used today.",
        coords: [12.33, 45.44],
        facts: [
          ["Typeface", "First Chancery italic font cut by Francesco Griffo (1500)"],
          ["House Rule", "Notice on door urged visitors not to linger & waste ink"],
        ],
        relatedSlugs: [
          "aldus-manutius-printer",
          "leonardo-da-vinci-notebooks",
          "padua-botanical-garden",
        ],
      },
      {
        slug: "aldus-manutius-printer",
        qid: "Q213220",
        wpTitle: "Aldus Manutius",
        kind: "person",
        facet: "voices",
        name: "Aldus Manutius",
        subtitle: "Humanist printer & Greek Academy convener",
        dateLabel: "1449–1515 CE",
        shortBlurb:
          "Tutor who turned Venice into an editorial magnet hosting Erasmus of Rotterdam and Cretan scribes around shared tables.",
        longBlurb:
          "Shrank desk-chained parchment tomes to palm size so readers could walk meadows holding Virgil or Sophocles.",
        coords: [12.33, 45.44],
        facts: [
          ["Invention", "Pocket octavo format (1501 CE)"],
          ["Typography", "Introduced modern semicolon usage (1494 Bembo De Aetna)"],
        ],
        relatedSlugs: ["aldine-press-venice", "leonardo-da-vinci-notebooks"],
      },
      {
        slug: "leonardo-da-vinci-notebooks",
        qid: "Q762",
        wpTitle: "Leonardo da Vinci",
        kind: "person",
        facet: "craft",
        name: "Leonardo da Vinci",
        subtitle: "Painter, anatomist & fluid-flow observer",
        dateLabel: "1452–1519 CE",
        shortBlurb:
          "Called himself a 'disciple of experience' outside Latin schools, dissecting thirty corpses to sketch arteries, tendons, and skulls.",
        longBlurb:
          "His geological curiosity rejected biblical flood myths for marine fossil shells embedded high inside Italian limestone cliffs.",
        coords: [11.25, 43.77],
        facts: [
          ["Notebooks", "7,000+ mirror-script observational pages surviving"],
          ["Breakthrough", "Accurate double-chamber heart valve eddy mechanics"],
        ],
        relatedSlugs: ["aldine-press-venice", "padua-botanical-garden"],
      },
      {
        slug: "padua-botanical-garden",
        qid: "Q598892",
        wpTitle: "Orto botanico di Padova",
        kind: "event",
        facet: "daily-life",
        name: "Orto Botanico di Padova",
        subtitle: "World's oldest original academic plant garden",
        dateLabel: "est. 1545 CE",
        shortBlurb:
          "Walled circular medicinal herb laboratory protecting precious Middle Eastern and New World plants from nocturnal healers' theft.",
        longBlurb:
          "Pioneered early systematic European cultivation of jasmine, lilacs, sunflowers, and potatoes arriving via maritime ships.",
        coords: [11.88, 45.4],
        facts: [
          ["Founded", "1545 by decree of the Venetian Senate"],
          ["Original Living Spec", "Goethe's 1585 Mediterranean dwarf palm survives today"],
        ],
        relatedSlugs: ["aldine-press-venice", "leonardo-da-vinci-notebooks"],
      },
    ],
  },

  {
    slug: "kerala-mathematics-malabar-1530",
    kind: "place",
    title: "Sangamagrama & Malabar: Infinite Calculus & Pepper Ports (1530 CE)",
    subtitle:
      "How Kerala temple scholars built infinite power series for pi, sine, and arctangent before Europe's calculus",
    eraLabel: "Kerala Mathematical School · 1380–1600 CE",
    focalYear: 1530,
    yearSpan: [1380, 1600],
    region: "south-asia",
    coords: [76.22, 10.3],
    zoom: 4.8,
    primaryQid: "Q1765138",
    wpTitle: "Kerala school of astronomy and mathematics",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["kerala-mathematics-malabar-1530"],
    headline:
      "Along the same palm-fringed Malabar coast exporting black pepper and cardamom worldwide, Nambudiri scholars derived infinite calculus expansions in Sanskrit and Malayalam verse.",
    paragraphs: [
      "Working in quiet temple-side courtyards fed by Nila (Bharathappuzha) river towns near Thrissur and Kozhikode, Sangamagrama's Madhava laid the foundation in 1400 CE for one of mathematics' supreme leaps: representing circle circumference pi, sine, cosine, and arctangent through exact converging infinite geometric series—adding rational error-correction remainders to speed convergence long before Newton, Gregory, or Leibniz were born.",
      "Over the next two centuries, disciples Paramesvara (conducting fifty-five years of naked-eye eclipse checks), Nilakantha Somayaji (formulating a heliocentric-Mercury/Venus model in his 1500 Tantrasangraha), and Jyeshthadeva broke a long Sanskrit elitist taboo by writing complete prose step-by-step proofs in everyday spoken Malayalam ('Yuktibhāṣā', 1530 CE)—right as Portuguese and Arab pepper fleets fought over nearby Kozhikode docks.",
    ],
    watchFor: [
      "Notice Jyeshthadeva's 1530 Malayalam Yuktibhāṣā explicitly rejecting secret guru verses in favor of transparent geometric-inductive proofs.",
      "Watch Malabar spice trade ships carrying Tamil/Malayalam astronomers directly into Jesuit letters reaching Rome and Paris.",
    ],
    arcs: [
      {
        id: "arc-kerala-nilla-transmission",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Irinjalakuda & Tirur Scholars", [76.22, 10.3]],
        to: ["Kozhikode & Cochin Observatory", [75.78, 11.25]],
        label: "Malayalam Vernacular Proof Tradition",
        summary:
          "Sanskrit verse mnemonics unfolded into crisp step-by-step proofs in everyday Malayalam (Yuktibhāṣā) shared across Malabar temples.",
      },
      {
        id: "arc-kerala-calicut-hormuz-pepper",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Kozhikode (Calicut) Anchors", [75.78, 11.25]],
        to: ["Red Sea, Melaka & Lisbon", [56.28, 27.18]],
        label: "Malabar Black Pepper Spice Monopolies",
        summary:
          "Zamorin rulers balanced Mappila Arab merchants, Chinese legacy contacts, and Portuguese caravels seeking Tellicherry pepper.",
        dossierSlug: "cairo-mamluk-1450",
      },
    ],
    beacons: [
      {
        id: "b-kerala-mathematics-malabar-1530",
        title: "Kerala Calculus & Pepper Coasts",
        placeLabel: "Thrissur & Kozhikode, Kerala",
        hook: "Infinite power series, heliocentric inner planets, and spoken-Malayalam mathematical proofs two centuries before Europe.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Madhava of Sangamagrama",
        role: "Founder of Infinite Series Analysis",
        reignLabel: "c. 1340–1425 CE",
        startYear: 1340,
        endYear: 1425,
        qid: "Q115590",
        highlight: true,
        blurb:
          "Discovered the alternating arctan(1) series for pi, sine-cosine power polynomials, and convergence remainder proofs.",
      },
      {
        name: "Nilakantha Somayaji",
        role: "Author of Tantrasangraha",
        reignLabel: "1444–1544 CE",
        startYear: 1444,
        endYear: 1544,
        qid: "Q2548030",
        blurb:
          "Lived to a hundred refining geo-heliocentric planetary equations where Mercury, Venus, Mars, Jupiter, and Saturn orbit the Sun.",
      },
    ],
    contemporaries: [
      {
        name: "Nicolaus Copernicus",
        role: "Heliocentric Astronomer",
        place: "Frombork, Poland",
        region: "europe",
        birthYear: 1473,
        deathYear: 1543,
        blurb:
          "Wrote De revolutionibus inside northern Poland during Nilakantha's century-long Malabar career.",
      },
      {
        name: "Gajah Mada's Mariners & Ming Zheng He",
        role: "Calicut Visitors",
        place: "Kozhikode, Kerala",
        region: "east-asia",
        birthYear: 1371,
        deathYear: 1433,
        blurb:
          "Zheng He's Ming treasure fleets anchored repeatedly at Calicut in 1407–1433 directly during Madhava's lifetime.",
      },
    ],
    entities: [
      {
        slug: "madhava-sangamagrama-scholar",
        qid: "Q115590",
        wpTitle: "Madhava of Sangamagrama",
        kind: "person",
        facet: "craft",
        name: "Madhava of Sangamagrama",
        subtitle: "Pioneer of mathematical analysis & pi series",
        dateLabel: "c. 1340–1425 CE",
        shortBlurb:
          "Calculated pi to 11 decimal places (3.14159265359) using accelerating error-corrected infinite arctangent series.",
        longBlurb:
          "Also calculated a crisp 24-interval sine table in katapayadi alphabetical digits accurate to 8–9 significant digits.",
        coords: [76.22, 10.3],
        facts: [
          ["Discoveries", "Infinite power series of sine, cosine, pi, arctangent"],
          ["Notation", "Katapayadi cipher encoding numbers gracefully into poetic prose"],
        ],
        relatedSlugs: [
          "nilakantha-somayaji-astronomer",
          "yuktibhasa-malayalam-proofs",
          "kozhikode-zamorin-port",
        ],
      },
      {
        slug: "nilakantha-somayaji-astronomer",
        qid: "Q2548030",
        wpTitle: "Nilakantha Somayaji",
        kind: "person",
        facet: "craft",
        name: "Nilakantha Somayaji",
        subtitle: "Tantrasangraha celestial mathematician",
        dateLabel: "1444–1544 CE",
        shortBlurb:
          "Astronomer who reconciled ancient Siddhanta planetary models so five planets orbited a moving sun around Earth.",
        longBlurb:
          "Demonstrated how infinite sums derive rigorously via dividing circles into infinitesimal tiny polygon arcs.",
        coords: [75.92, 10.89],
        facts: [
          ["Treatise", "Tantrasangraha (1500 CE) & Aryabhatiyabhashya"],
          ["Precedence", "Geometrical Tychonic-equivalent model 75 years before Tycho Brahe"],
        ],
        relatedSlugs: ["madhava-sangamagrama-scholar", "yuktibhasa-malayalam-proofs"],
      },
      {
        slug: "yuktibhasa-malayalam-proofs",
        qid: "Q3573180",
        wpTitle: "Yuktibhāṣā",
        kind: "work",
        facet: "voices",
        name: "Yuktibhāṣā (First Calculus Textbook)",
        subtitle: "1530 Malayalam prose proof treatise",
        dateLabel: "composed c. 1530 CE",
        shortBlurb:
          "Jyeshthadeva's explicit deductive book proving power-sum limits, differentiation of sine-ratios, and spherical astronomy.",
        longBlurb:
          "Deliberately composed in vernacular Malayalam instead of elite Sanskrit so working students could recreate proofs visually.",
        coords: [76.22, 10.3],
        facts: [
          ["Author", "Jyeshthadeva (student of Damodara)"],
          ["Language", "Old Malayalam plain prose mathematical derivation"],
        ],
        relatedSlugs: ["madhava-sangamagrama-scholar", "nilakantha-somayaji-astronomer"],
      },
      {
        slug: "kozhikode-zamorin-port",
        qid: "Q28729",
        wpTitle: "Kozhikode",
        kind: "event",
        facet: "exchange",
        name: "Kozhikode (Calicut) Zamorin Port",
        subtitle: "Open-door spice emporium of Kerala",
        dateLabel: "1200–1766 CE",
        shortBlurb:
          "Famous free-competition harbor attracting Chinese treasure junks, Jewish traders, Cairo Karimi brokers, and Vasco da Gama.",
        longBlurb:
          "Famed in Arab travelogues for spotless honesty: stranded cargo washed ashore remained intact for owners rather than confiscated.",
        coords: [75.78, 11.25],
        facts: [
          ["Exports", "Black pepper, ginger, cinnamon, teak ship timber"],
          ["Nickname", "'Calico' woven cotton cloth took its English name here"],
        ],
        relatedSlugs: ["madhava-sangamagrama-scholar", "yuktibhasa-malayalam-proofs"],
      },
    ],
  },

  {
    slug: "istanbul-edirne-sinan-1575",
    kind: "place",
    title: "Istanbul & Edirne: Mimar Sinan's Domes & Coffeehouse Guilds (1575 CE)",
    subtitle:
      "A Christian Anatolian stonecutter's son engineers earthquake-defying domes, ceramic acoustics, and urban tea-and-coffee sociability",
    eraLabel: "Classical Ottoman Civic Age · 1538–1588 CE",
    focalYear: 1575,
    yearSpan: [1538, 1595],
    region: "west-asia-north-africa",
    coords: [28.96, 41.01],
    zoom: 4.8,
    primaryQid: "Q178643",
    wpTitle: "Süleymaniye Mosque",
    headline:
      "Constructing over three hundred bridges, hospitals, and domes between Belgrade and Damascus, imperial architect Mimar Sinan turned Istanbul into an open architectural workshop—right as Syrian merchants opened Europe's earliest coffeehouses.",
    paragraphs: [
      "Drafted via the Ottoman devshirme levy from a Greek-or-Armenian-speaking Orthodox village near Kayseri, Yusuf Sinan spent decades bridging Danube marsh rivers as a military sapper before becoming Chief Imperial Architect in 1539 at age fifty. Blending Byzantine Hagia Sophia dome daring with Islamic courtyard symmetry, Sinan set Süleymaniye above the Golden Horn atop buried hollow clay amphorae for acoustic clarity and earthquake-absorbing lead-damped marble foundations.",
      "Outside temple precincts inside Istanbul's Tahtakale spice bazaar around 1554, Aleppo merchant Hakam and Damascene Shams opened the Mediterranean's earliest public coffeehouses ('kahvehane'). Roasting Yemeni beans carried up from Suez, ordinary scribes, off-duty Janissaries, chess players, and shadow puppeteers created unmonitored civic discussion halls centuries before European café salons emerged.",
    ],
    watchFor: [
      "Notice Sinan humbly burying hollow acoustic jars around domes and collecting soot from thousands of oil lamps to manufacture calligraphy ink.",
      "Track Yemeni coffee moving from Mocha through Cairo spice quarters directly into Istanbul's earliest secular public debate houses.",
    ],
    arcs: [
      {
        id: "arc-sinan-istanbul-edirne-works",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Süleymaniye (Istanbul)", [28.96, 41.01]],
        to: ["Selimiye Mosque (Edirne)", [26.56, 41.68]],
        label: "Sinan's Acoustic Shell-Dome Revolution",
        summary:
          "Sinan called Şehzade his apprentice work, Süleymaniye his journeyman work, and Selimiye's 31-meter octagon his masterwork.",
      },
      {
        id: "arc-mocha-cairo-istanbul-coffee",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Mocha & Cairo Spice Bazaars", [43.25, 13.32]],
        to: ["Tahtakale Coffeehouses, Istanbul", [28.97, 41.01]],
        label: "Yemeni Arabica to Public Kahvehane",
        summary:
          "Roasted Ethiopian-Yemeni beans fueled urban nocturnal chess, poetry, and sharp political satire along the Golden Horn.",
      },
    ],
    beacons: [
      {
        id: "b-istanbul-edirne-sinan-1575",
        title: "Istanbul Sinan & Coffeehouses",
        placeLabel: "Istanbul & Edirne, Turkey",
        hook: "Earthquake-resistant domed architecture alongside Tahtakale's pioneering 1554 coffeehouse debating salons.",
        lenses: ["craft", "peoples", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Mimar Sinan",
        role: "Chief Imperial Ottoman Architect",
        reignLabel: "c. 1489–1588 CE",
        startYear: 1538,
        endYear: 1588,
        qid: "Q5600",
        highlight: true,
        blurb:
          "Oversaw hundreds of stone aquducts, baths, soup kitchens, hospitals, bridges (Višegrad), and mosques across three continents.",
      },
      {
        name: "Nakkaş Osman",
        role: "Head Ottoman Miniature Painter",
        reignLabel: "fl. 1570–1596 CE",
        startYear: 1570,
        endYear: 1596,
        blurb:
          "Illustrated artisan guild parades—glassblowers, puppeteers, surgeons, and sailors—inside Topkapı's 1582 Surname festival book.",
      },
    ],
    contemporaries: [
      {
        name: "Akbar & Fatehpur Builders",
        role: "Mughal Imperial Patrons",
        place: "Fatehpur Sikri, India",
        region: "south-asia",
        birthYear: 1542,
        deathYear: 1605,
        blurb:
          "Built red-sandstone palaces and debate halls in northern India in the same decade Selimiye's dome was capped.",
      },
      {
        name: "Andrea Palladio in Venice",
        role: "Renaissance Dome & Villa Architect",
        place: "Vicenza & Venice, Italy",
        region: "europe",
        birthYear: 1508,
        deathYear: 1580,
        blurb:
          "Built Venetian church domes facing Sinan's across the same sea while Mediterranean masons shared structural vaults.",
      },
    ],
    entities: [
      {
        slug: "mimar-sinan-architect",
        qid: "Q5600",
        wpTitle: "Mimar Sinan",
        kind: "person",
        facet: "craft",
        name: "Mimar Sinan",
        subtitle: "Master engineer of 300+ Ottoman monuments",
        dateLabel: "c. 1489–1588 CE",
        shortBlurb:
          "Christian-born Anatolian carpenter's son turned military bridge builder whose fifty-year architectural studio transformed Istanbul.",
        longBlurb:
          "Maintained lifelong personal affection for relatives in Ağırnas village while dictating structural memoirs to poet friend Sai Mustafa Çelebi.",
        coords: [28.96, 41.01],
        facts: [
          ["Tenure", "49 years as Chief Architect (1539–1588)"],
          ["Inventions", "Seismic wooden-grid rafting & soot ink collector chambers"],
        ],
        relatedSlugs: [
          "selimiye-mosque-edirne",
          "tahtakale-coffeehouses",
          "ottoman-miniature-guilds",
        ],
      },
      {
        slug: "selimiye-mosque-edirne",
        qid: "Q184534",
        wpTitle: "Selimiye Mosque, Edirne",
        kind: "artifact",
        facet: "craft",
        name: "Selimiye Cupola",
        subtitle: "Sinan's crowning eight-pier octagonal dome",
        dateLabel: "built 1568–1575 CE",
        shortBlurb:
          "Light-flooded octagonal masonry canopy surpassing Hagia Sophia's diameter through graceful internal flying stone buttresses.",
        longBlurb:
          "Surrounding arched bazaar arcades generated steady market shop rent paying for Edirne's teachers, doctors, and lamp oil forever.",
        coords: [26.56, 41.68],
        facts: [
          ["Span", "31.25-meter central glazed brick dome"],
          ["Minarets", "Three internal spiral staircases climbing inside one tower"],
        ],
        relatedSlugs: ["mimar-sinan-architect", "tahtakale-coffeehouses"],
      },
      {
        slug: "tahtakale-coffeehouses",
        qid: "Q30022",
        wpTitle: "Coffeehouse",
        kind: "event",
        facet: "daily-life",
        name: "Tahtakale Public Coffeehouses",
        subtitle: "Origin of urban Mediterranean café life",
        dateLabel: "from 1554 CE",
        shortBlurb:
          "Public waterfront and bazaar cafés serving roasted Yemeni kahve where ordinary workers read poems, played backgammon, and mocked elites.",
        longBlurb:
          "Despite repeated sultanic bans fearing seditious satire ('Statecraft chatter'), cafés thrived until becoming staple urban institutions across Europe.",
        coords: [28.97, 41.01],
        facts: [
          ["Founders", "Syrian proprietors Hakam of Aleppo & Shams of Damascus (1554)"],
          ["Export", "Sparked coffeehouses in Venice (1645), Oxford (1650), Paris (1671)"],
        ],
        relatedSlugs: ["mimar-sinan-architect", "ottoman-miniature-guilds"],
      },
      {
        slug: "ottoman-miniature-guilds",
        qid: "Q268639",
        wpTitle: "Ottoman miniature",
        kind: "work",
        facet: "voices",
        name: "Ottoman Civic Guild Miniatures",
        subtitle: "Visual chronicle of artisans & festivals",
        dateLabel: "15th–18th c. CE",
        shortBlurb:
          "Vivid ink-and-gold studio paintings chronicling working street bakers, glass furnaces, mapmaking, and urban life.",
        longBlurb:
          "Topkapı's Surname-i Hümayun documented over two hundred Istanbul trade guilds parading mobile workshops past Hippodrome benches.",
        coords: [28.98, 41.01],
        facts: [
          ["Landmark", "Matrakçı Nasuh's topographic harbor paintings & Nakkaş Osman"],
          ["Focus", "Empirical townscapes and artisanal labor celebrations"],
        ],
        relatedSlugs: ["mimar-sinan-architect", "tahtakale-coffeehouses"],
      },
    ],
  },

  {
    slug: "fatehpur-sikri-ibadat-1578",
    kind: "place",
    title: "Fatehpur Sikri & Ibadat Khana: Interfaith Philosophy Debates (1578 CE)",
    subtitle:
      "Inside Akbar's sandstone courtyard, Muslim jurists, Jain monks, Parsi priests, Sikhs, and Jesuits cross-examined truth",
    eraLabel: "Mughal Sulh-i Kul Synthesis · 1571–1585 CE",
    focalYear: 1578,
    yearSpan: [1571, 1595],
    region: "south-asia",
    coords: [77.66, 27.09],
    zoom: 4.8,
    primaryQid: "Q179046",
    wpTitle: "Fatehpur Sikri",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["fatehpur-sikri-ibadat-1578"],
    headline:
      "While Europe burned heretics in religious wars, Mughal Emperor Akbar constructed an octagonal debate hall in red sandstone for Muslim, Hindu, Jain, Zoroastrian, and Christian scholars to argue all night.",
    paragraphs: [
      "Raised along a sandstone ridge near Agra around Sufi saint Salim Chishti's white marble tomb, Fatehpur Sikri condensed Gujarat temple carving, Timurid brick domes, and Indian chhatri awnings into one unified architectural idiom. Every Thursday night from 1575 onward inside the Ibadat Khana ('House of Worship'), disaffected by narrow sectarian quarrels among court clerics, Akbar widened philosophical debate to Jain Acharya Hiravijaya Suri, Parsi scholar Dastur Meherji Rana, Hindu yogis, and Goa Jesuit Rodolfo Acquaviva.",
      "With historian Abu'l-Fazl framing the court ethos of 'Sulh-i Kul' ('Universal Peace toward All'), translation bureaus rendered the Mahabharata, Ramayana, Lilavati mathematics, and Gospels into illuminated Persian volumes, while master musician Tansen synthesized Persian maqam scales with Dhrupad Indian classical ragas. Water shortages and northwest frontier pressure later shifted the court to Lahore, leaving Sikri's sandstone halls silently intact.",
    ],
    watchFor: [
      "Trace the contrast between 1578 Sulh-i Kul religious debate halls in North India and simultaneous Wars of Religion in Europe.",
      "Follow Sanskrit astronomy, epic tales, and Lilavati algebra entering global Persian book chests via the Maktab Khana.",
    ],
    arcs: [
      {
        id: "arc-sikri-goa-gujarat-debates",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: ["Goa & Navsari Parsis", [73.82, 15.49]],
        to: ["Ibadat Khana (Fatehpur Sikri)", [77.66, 27.09]],
        label: "Interfaith Philosopher Delegations",
        summary:
          "Parsi priests, Jain ascetics, and Jesuit scholars traveled hundreds of miles by caravan to debate theology and calendar reforms.",
      },
      {
        id: "arc-sikri-lahore-translations",
        kind: "script",
        lenses: ["craft", "beliefs"],
        from: ["Maktab Khana (Sikri)", [77.66, 27.09]],
        to: ["Kabul & Isfahan Libraries", [69.17, 34.53]],
        label: "Persian Translations of Mahabharata & Lilavati",
        summary:
          "Illuminated manuscripts translated Indian epics and Bhaskara's mathematics for cross-cultural circulation.",
      },
    ],
    beacons: [
      {
        id: "b-fatehpur-sikri-ibadat-1578",
        title: "Fatehpur Sikri Debate Hall",
        placeLabel: "Fatehpur Sikri, Uttar Pradesh",
        hook: "Akbar's Sulh-i Kul translation bureau and multi-faith philosophical forum blending Jain, Parsi, Hindu, Christian & Sufi minds.",
        lenses: ["beliefs", "craft", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Abu'l-Fazl ibn Mubarak",
        role: "Imperial Chronicler & Sulh-i Kul Philosopher",
        reignLabel: "1551–1602 CE",
        startYear: 1551,
        endYear: 1602,
        qid: "Q334752",
        highlight: true,
        blurb:
          "Authored the statistical Ain-i-Akbari and argued reason ('aql') must referee hereditary blind dogma across all creeds.",
      },
      {
        name: "Miyan Tansen",
        role: "Innovator of Hindustani Classical Ragas",
        reignLabel: "c. 1500–1586 CE",
        startYear: 1562,
        endYear: 1586,
        qid: "Q469894",
        blurb:
          "Gwalior-trained maestro creating Miyan ki Todi, Darbari Kanada, and vocal synthesis blending Perso-Indian music.",
      },
    ],
    contemporaries: [
      {
        name: "Elizabeth I of England",
        role: "Tudor Queen",
        place: "London, England",
        region: "europe",
        birthYear: 1533,
        deathYear: 1603,
        blurb:
          "English merchant traveler Ralph Fitch carried Elizabeth's personal trade letter directly to Akbar's Fatehpur Sikri court in 1585.",
      },
      {
        name: "Wanli Emperor & Matteo Ricci",
        role: "Ming Court & Jesuit Dialogue",
        place: "Beijing & Zhaoqing",
        region: "east-asia",
        birthYear: 1552,
        deathYear: 1610,
        blurb:
          "Carried mechanical clocks and European maps into Ming China right as Acquaviva arrived in Fatehpur Sikri.",
      },
    ],
    entities: [
      {
        slug: "ibadat-khana-debates",
        qid: "Q4021737",
        wpTitle: "Ibadat Khana",
        kind: "event",
        facet: "beliefs",
        name: "Ibadat Khana Inquiry Hall",
        subtitle: "1575–1582 comparative religious forum",
        dateLabel: "est. 1575 CE",
        shortBlurb:
          "Stone-vaulted discussion chamber convened by Akbar to test clerical assertions across world faiths with empirical skepticism.",
        longBlurb:
          "Debates famously yielded Akbar's policy banning forced conversion, ending the pilgrimage tax and jizya, and honoring Sulh-i Kul.",
        coords: [77.66, 27.09],
        facts: [
          ["Participants", "Sunni, Shi'a, Jain, Parsi, Shaiva, Vaishnava, Sikh, Jesuit"],
          ["Policy Outcome", "Abolition of jizya tax & state protection of minority shrines"],
        ],
        relatedSlugs: ["abul-fazl-historian", "sulh-i-kul-creed", "miyan-tansen-music"],
      },
      {
        slug: "abul-fazl-historian",
        qid: "Q334752",
        wpTitle: "Abul Fazl",
        kind: "person",
        facet: "voices",
        name: "Abu'l-Fazl ibn Mubarak",
        subtitle: "Philosopher-historian of the Akbarnama",
        dateLabel: "1551–1602 CE",
        shortBlurb:
          "Polyglot Nagaur scholar who documented Mughal crop prices, metallurgical methods, regional music, and pluralist philosophy.",
        longBlurb:
          "Prefaced the translated Mahabharata (Razmnama) arguing translations bridge deep ignorance between communities.",
        coords: [77.66, 27.09],
        facts: [
          ["Masterwork", "Akbarnama & Ain-i-Akbari census gazetteer"],
          ["Ethic", "Sulh-i Kul ('Peace with All')"],
        ],
        relatedSlugs: ["ibadat-khana-debates", "sulh-i-kul-creed"],
      },
      {
        slug: "sulh-i-kul-creed",
        qid: "Q2347558",
        wpTitle: "Din-i Ilahi",
        kind: "work",
        facet: "beliefs",
        name: "Din-i Ilahi & Sulh-i Kul Ethic",
        subtitle: "Syncretic philosophical brotherhood",
        dateLabel: "1582–1605 CE",
        shortBlurb:
          "Small philosophical circle emphasizing non-violence, solar symbolism, reason, and charitable hospitality rather than mass conversion.",
        longBlurb:
          "Fewer than twenty courtiers—including Hindu poet-strategist Birbal—formally enrolled, treating pluralism as statecraft duty.",
        coords: [77.66, 27.09],
        facts: [
          ["Core Maxims", "Wisdom, restraint from hoarding, compassion across creatures"],
          ["Initiates", "Abu'l-Fazl, Faizi, Birbal, Abdul Rahim Khan-i-Khanan"],
        ],
        relatedSlugs: ["ibadat-khana-debates", "abul-fazl-historian"],
      },
      {
        slug: "miyan-tansen-music",
        qid: "Q469894",
        wpTitle: "Tansen",
        kind: "person",
        facet: "craft",
        name: "Miyan Tansen",
        subtitle: "Hindustani Dhrupad pioneer (Nine Gems)",
        dateLabel: "c. 1500–1586 CE",
        shortBlurb:
          "Gwalior-educated Hindu/Sufi court vocalist who wove Persian-Central Asian modal elements cleanly into classical ragas.",
        longBlurb:
          "Today's Maihar and Senia gharanas still trace instrumental sitar and sarod performance directly to Tansen's Sikri repertoire.",
        coords: [78.18, 26.21],
        facts: [
          ["Inventions", "Ragas Miyan ki Malhar, Darbari Kanada, Miyan ki Todi"],
          ["Instrument", "Popularized four-string plucked rabab/sursringar lore"],
        ],
        relatedSlugs: ["ibadat-khana-debates", "abul-fazl-historian"],
      },
    ],
  },

  {
    slug: "loja-cinchona-botany-1640",
    kind: "place",
    title: "Loja, Bogotá & the Andes: Quinine, Potatoes & Botanical Expeditions (1640 CE)",
    subtitle:
      "How Quechua bark medicine cured malaria worldwide while Andean tubers fed Eurasia from Ireland to Yunnan",
    eraLabel: "Andean Ecological Exchange · 1580–1810 CE",
    focalYear: 1640,
    yearSpan: [1580, 1810],
    region: "americas",
    coords: [-79.2, -4.0],
    zoom: 4.3,
    primaryQid: "Q160090",
    wpTitle: "Cinchona",
    headline:
      "Long before Europeans mapped malaria parasites, Indigenous Andean healers around southern Ecuador stripped bitter cinchona bark to cure lethal tropical fevers—while Andean tubers transformed Old World farming.",
    paragraphs: [
      "Tucked among misty cloud forests between northern Peru and southern Ecuador around Loja, Quechua-speaking communities used powdered 'quina-quina' ('bark of barks') cinchona infusions to break shivering tropical fevers. Carried by Jesuit brothers from Lima to malaria-stricken Rome in the 1630s, 'Jesuit's bark' rescued European monarchs, Cromwellian skeptics, and Qing Emperor Kangxi (whom French Jesuits cured with cinchona bark in Beijing in 1693!).",
      "Alongside cinchona alkaloids (quinine), Andean farmers' millennia-old biodiversity—thousands of frost-tolerant potatoes, iron-rich quinoa, and nitrogen-efficient beans—swept across the globe through Colombian Exchange networks studied on the ground by Bogotá botanist José Celestino Mutis and Peruvian physician Hipólito Unanue. Yet colonial extraction over-harvested wild Loja bark trees, pushing British and Dutch botanists to smuggle cinchona seeds out to Nilgiri and Java plantations in the nineteenth century.",
    ],
    watchFor: [
      "Follow one tree bark harvested near Loja curing Beijing's Emperor Kangxi in 1693 and enabling nineteenth-century tropical survival.",
      "Track over 4,000 Andean potato cultivars feeding farmers across Ireland, Russia, India, and China.",
    ],
    arcs: [
      {
        id: "arc-loja-rome-beijing-quinine",
        kind: "crop",
        lenses: ["routes", "peoples"],
        from: ["Loja Cloud Forests (Ecuador)", [-79.2, -4.0]],
        to: ["Rome & Beijing Courts", [116.4, 39.9]],
        label: "Andean Cinchona Fever-Bark Trail",
        summary:
          "Jesuit pharmacies shipped bitter Loja tree bark via Seville and Goa across Asia—notably healing Qing Kangxi in 1693.",
      },
      {
        id: "arc-bogota-lima-botany",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Lima Medicine Faculty", [-77.04, -12.05]],
        to: ["Bogotá Botanical Expedition", [-74.07, 4.71]],
        label: "Creole & Indigenous Andean Botanical Science",
        summary:
          "Mutis's team of Ecuadorian and Colombian artists painted over 6,000 exquisite botanical folios cataloging rainforest pharmacopoeias.",
      },
    ],
    beacons: [
      {
        id: "b-loja-cinchona-botany-1640",
        title: "Andean Quinine & Crop Roots",
        placeLabel: "Loja, Ecuador & Bogotá, Colombia",
        hook: "How Quechua mountain medicine conquered malaria from Rome to Qing Beijing alongside world-feeding Andean potatoes.",
        lenses: ["peoples", "routes", "craft"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "José Celestino Mutis",
        role: "Director of New Granada Botanical Survey",
        reignLabel: "1732–1808 CE",
        startYear: 1760,
        endYear: 1808,
        qid: "Q731937",
        highlight: true,
        blurb:
          "Led the Royal Botanical Expedition in Bogotá, training American artists and cataloging wild cinchona species with Humboldt.",
      },
      {
        name: "Hipólito Unanue",
        role: "Peruvian Physician & Reformer",
        reignLabel: "1755–1833 CE",
        startYear: 1785,
        endYear: 1833,
        qid: "Q2332382",
        blurb:
          "Founded San Fernando medical school in Lima and defended Indigenous Andean climate-health knowledge against European prejudices.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Kangxi of Qing",
        role: "Chinese Sovereign Cured by Cinchona",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1654,
        deathYear: 1722,
        blurb:
          "Recovered from stubborn tertian malaria in 1693 thanks to powdered Peruvian cinchona bark administered in Beijing.",
      },
      {
        name: "Carl Linnaeus at Uppsala",
        role: "Swedish Botanical Taxonomist",
        place: "Uppsala, Sweden",
        region: "europe",
        birthYear: 1707,
        deathYear: 1778,
        blurb:
          "Coined the Latin botanical genus Cinchona while corresponding warmly with Mutis in South America.",
      },
    ],
    entities: [
      {
        slug: "quinine-alkaloid-medicine",
        qid: "Q189522",
        wpTitle: "Quinine",
        kind: "work",
        facet: "daily-life",
        name: "Quinine Antimalarial Breakthrough",
        subtitle: "First specific infectious cure in medicine",
        dateLabel: "used 17th c. / isolated 1820 CE",
        shortBlurb:
          "Alkaloid purified in 1820 from Loja bark by Pelletier & Caventou that crippled deadly Plasmodium parasites worldwide.",
        longBlurb:
          "Forced European physicians to abandon bloodletting theories when empirical vegetable bark worked consistently without Galenic dogma.",
        facts: [
          ["Isolated", "1820 CE in Paris by Pierre Joseph Pelletier & Joseph Caventou"],
          ["Legacy", "Still inspires tonic water & synthetic antimalarial scaffolds"],
        ],
        relatedSlugs: [
          "columbian-crop-exchange",
          "jose-celestino-mutis-bogota",
          "hipolito-unanue-lima",
        ],
      },
      {
        slug: "columbian-crop-exchange",
        qid: "Q767253",
        wpTitle: "Columbian exchange",
        kind: "event",
        facet: "earth",
        name: "Global Columbian Crop Reweaving",
        subtitle: "Planetary transfer of foods, germs & livestock",
        dateLabel: "1492–1800 CE",
        shortBlurb:
          "Biotic fusion carrying maize, potatoes, tomatoes, cacao, peanuts, and chilies out of Americas while bringing wheat, cattle, and Afro-Asian diseases.",
        longBlurb:
          "Without Andean potatoes and Mesoamerican maize, European, African, and East Asian upland farms could never have scaled post-1700 populations.",
        facts: [
          ["American Exports", "Potato, maize, cassava, chili, tomato, squash, peanut"],
          ["Eurasian Flows", "Sugar, coffee, rice, wheat, horse, cattle"],
        ],
        relatedSlugs: ["quinine-alkaloid-medicine", "jose-celestino-mutis-bogota"],
      },
      {
        slug: "jose-celestino-mutis-bogota",
        qid: "Q731937",
        wpTitle: "José Celestino Mutis",
        kind: "person",
        facet: "craft",
        name: "José Celestino Mutis",
        subtitle: "Botanist of the Royal Flora of Bogotá",
        dateLabel: "1732–1808 CE",
        shortBlurb:
          "Spanish-Colombian scientist who turned Mariquita and Bogotá into Latin America's finest Enlightenment botanical school.",
        longBlurb:
          "Supervised local Criollo, Mestizo, and Indigenous masters—Francisco Javier Matís praised by Humboldt as 'world's foremost botanical painter'.",
        coords: [-74.07, 4.71],
        facts: [
          ["Archive", "Over 6,000 surviving luminous floral watercolors in Madrid"],
          ["Students", "Francisco José de Caldas & liberation generation"],
        ],
        relatedSlugs: ["hipolito-unanue-lima", "quinine-alkaloid-medicine"],
      },
      {
        slug: "hipolito-unanue-lima",
        qid: "Q2332382",
        wpTitle: "Hipólito Unanue",
        kind: "person",
        facet: "voices",
        name: "Hipólito Unanue",
        subtitle: "Founder of Peruvian modern public health",
        dateLabel: "1755–1833 CE",
        shortBlurb:
          "Editor of Mercurio Peruano and Lima anatomy professor demonstrating Indigenous climate adaptation across Andean elevations.",
        longBlurb:
          "Refuted armchair European claims of New World biological inferiority using exact altitude, weather, and hospital records.",
        coords: [-77.04, -12.05],
        facts: [
          ["Role", "Co-minister alongside José de San Martín & Simón Bolívar"],
          ["Work", "Observaciones sobre el clima de Lima (1806)"],
        ],
        relatedSlugs: ["jose-celestino-mutis-bogota", "columbian-crop-exchange"],
      },
    ],
  },

  {
    slug: "hoi-an-johor-trade-1650",
    kind: "place",
    title: "Hội An & Melaka–Johor: Bridges Between Champa, Japan & Vietnam (1650 CE)",
    subtitle:
      "Japanese covered bridges beside Chinese clan halls, Alexandre de Rhodes's Latinized alphabet, and Bugis-Malay straits",
    eraLabel: "Nanyang Free Entrepôts · 1550–1750 CE",
    focalYear: 1650,
    yearSpan: [1550, 1750],
    region: "southeast-asia-oceania",
    coords: [108.33, 15.88],
    zoom: 4.8,
    primaryQid: "Q36160",
    wpTitle: "Hội An (city)",
    headline:
      "Inside central Vietnam's peaceful Thu Bồn estuary at Hội An, Japanese Red Seal captains, Fujian tea guilds, Cham fishers, and Vietnamese potters met across one shared wooden covered bridge.",
    paragraphs: [
      "Turned by Đàng Trong Nguyễn lords into a welcoming international port sheltered behind Cham islands, Hội An (known globally as Faifo) built twin residential quarters divided peacefully by the famous Japanese Covered Bridge (Chùa Cầu) erected in the 1590s. Every winter northeast monsoon brought Nagasaki copper bars and silver coins aboard Tokugawa Red Seal junks to buy Quang Nam raw mulberry silk, eaglewood incense, and cane sugar before Tokugawa exclusion edicts left local Chinese and Vietnamese wives tending Nihonmachi properties.",
      "Along the same multi-faith waterfront walked Portuguese, French Jesuit lexicographer Alexandre de Rhodes, and local bilingual catechists refining Romanized Quốc Ngữ Vietnamese script—printing the landmark trilingual 1651 dictionary in Rome before vernacular Quốc Ngữ evolved centuries later into Vietnam's national literacy tool. Southward across Singapore Strait, exiled Melaka heirs in Johor forged enduring alliances linking Bugis sailors with Dutch Batavia.",
    ],
    watchFor: [
      "Stand symbolically at Hội An's Japanese Covered Bridge: built in the 1590s specifically to join Japanese and Chinese waterfront wards in civic trust.",
      "Trace Quốc Ngữ Vietnamese Roman script springing from collaborative missionary-catechist dictionaries.",
    ],
    arcs: [
      {
        id: "arc-hoian-nagasaki-redseal",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Nagasaki & Hirado Docks", [129.87, 32.74]],
        to: ["Hội An (Faifo) Quarter", [108.33, 15.88]],
        label: "Shuinsen Red-Seal Japanese Silver Circuit",
        summary:
          "Over eighty licensed Japanese sea voyages bought Hội An silk and Cambodian deerskins before 1635 sakoku laws cut maritime travel.",
      },
      {
        id: "arc-hoian-johor-malacca",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Hội An & Quang Nam", [108.33, 15.88]],
        to: ["Johor Lama & Melaka Straits", [102.25, 2.2]],
        label: "Nanyang Malay–Vietnamese Pepper Lanes",
        summary:
          "Malay jongs swapped Straits tin and Indonesian cloves for Vietnamese rice, ceramics, and raw silk.",
      },
    ],
    beacons: [
      {
        id: "b-hoi-an-johor-trade-1650",
        title: "Hội An & Malay Entrepôts",
        placeLabel: "Hội An, Quang Nam, Vietnam",
        hook: "A timber Japanese-Chinese bridge anchoring international silk fairs, Cham echoes, and early Romanized Vietnamese.",
        lenses: ["routes", "craft", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Nguyễn Phúc Nguyên",
        role: "Lord of Đàng Trong (Hội An Patron)",
        reignLabel: "r. 1613–1635 CE",
        startYear: 1613,
        endYear: 1635,
        highlight: true,
        blurb:
          "Exchanged diplomatic correspondence openly with Shogun Tokugawa Ieyasu calling Nagasaki trader Araki Sotaro an adopted kinsman.",
      },
      {
        name: "Alexandre de Rhodes & Bilingual Catechists",
        role: "Codifiers of Quốc Ngữ Dictionary",
        reignLabel: "1591–1660 CE",
        startYear: 1624,
        endYear: 1651,
        qid: "Q336653",
        blurb:
          "Unified diacritic tone marks pioneered by Portuguese Gaspar do Amaral and local interpreters into 1651 Dictionarium Annamiticum.",
      },
    ],
    contemporaries: [
      {
        name: "Sultan Abdul Jalil Shah III",
        role: "Johor Sultanate Sovereign",
        place: "Johor & Pahang",
        region: "southeast-asia-oceania",
        birthYear: 1590,
        deathYear: 1677,
        blurb:
          "Rebuilt Johor-Riau's Malay maritime prestige alongside Dutch partners against Portuguese Melaka (captured 1641).",
      },
      {
        name: "Chayama Shirojiro",
        role: "Kyoto-Hội An Red Seal Merchant",
        place: "Kyoto & Faifo",
        region: "east-asia",
        birthYear: 1570,
        deathYear: 1640,
        blurb:
          "Commissioned painted scrolls depicting exact multi-story wooden merchant fronts inside Hội An's harbor.",
      },
    ],
    entities: [
      {
        slug: "japanese-bridge-hoian",
        qid: "Q1091054",
        wpTitle: "Japanese Bridge",
        kind: "artifact",
        facet: "craft",
        name: "Chùa Cầu Bridge",
        subtitle: "1593 timber bridge joining two sea quarters",
        dateLabel: "built c. 1593 CE",
        shortBlurb:
          "Roofed carved-teak bridge crowned with dragon-and-monkey sculptures guarding Hội An's Japanese and Chinese canal wards.",
        longBlurb:
          "Built originally across a narrow tide creek to facilitate trade and foster civic peace between diaspora communities.",
        coords: [108.32, 15.88],
        facts: [
          ["Guardians", "Statue pairs of dogs & monkeys marking start/finish Zodiac years"],
          ["Shrine", "Small northern altar dedicated to Bac De Tran Vo protecting ships"],
        ],
        relatedSlugs: ["alexandre-de-rhodes-quocngu", "johor-malay-sultanate", "melaka-entrepot"],
      },
      {
        slug: "alexandre-de-rhodes-quocngu",
        qid: "Q336653",
        wpTitle: "Alexandre de Rhodes",
        kind: "person",
        facet: "voices",
        name: "Alexandre de Rhodes",
        subtitle: "1651 Romanized Vietnamese lexicographer",
        dateLabel: "1591–1660 CE",
        shortBlurb:
          "Avignon-born Jesuit polyglot working with Vietnamese scholars across Hanoi and Hội An to publish Asia's tonal Latin dictionary.",
        longBlurb:
          "Though later missionaries spent years away from Vietnam, the collaborative orthography shaped Vietnam's 20th-century print revolution.",
        coords: [108.33, 15.88],
        facts: [
          ["Book", "Dictionarium Annamiticum Lusitanum et Latinum (Rome, 1651)"],
          ["Co-Authors", "Francisco de Pina, Gaspar do Amaral & Vietnamese assistants"],
        ],
        relatedSlugs: ["japanese-bridge-hoian", "johor-malay-sultanate"],
      },
      {
        slug: "johor-malay-sultanate",
        qid: "Q1150344",
        wpTitle: "Johor Sultanate",
        kind: "event",
        facet: "exchange",
        name: "Johor-Riau Sultanate",
        subtitle: "Inheritor of Melaka's Malay-Bugis sea hub",
        dateLabel: "1528–1855 CE",
        shortBlurb:
          "Founded along Johor River estuaries immediately after Portuguese seized Melaka, safeguarding Classical Malay chronicles and Straits ports.",
        longBlurb:
          "Generated classic historical prose Sejarah Melayu (Malay Annals) while partnering closely with Orang Laut sea-nomad pilots.",
        coords: [104.0, 1.56],
        facts: [
          ["Literature", "Sejarah Melayu edited by Tun Sri Lanang (1612 CE)"],
          ["Key Ally", "Orang Laut mariners policing Singapore Strait lanes"],
        ],
        relatedSlugs: ["melaka-entrepot", "japanese-bridge-hoian"],
      },
      {
        slug: "melaka-entrepot",
        qid: "Q185221",
        wpTitle: "Malacca",
        kind: "event",
        facet: "exchange",
        name: "Melaka Crossroads Port",
        subtitle: "Monumental spice switchyard of the Straits",
        dateLabel: "1400–1824 CE",
        shortBlurb:
          "Cosmopolitan Malay emporium where Gujarati, Tamil, Javanese, Fujian, and Lusophone captains spoke Malay as maritime lingua franca.",
        longBlurb:
          "Portuguese scribe Tomé Pires reported 84 distinct languages audible daily along Melaka's river docks.",
        coords: [102.25, 2.19],
        facts: [
          ["Peak Guilds", "Four independent Syahbandars managing foreign merchant quarters"],
          ["Law", "Undang-Undang Laut Melaka maritime navigation statutes"],
        ],
        relatedSlugs: ["johor-malay-sultanate", "japanese-bridge-hoian"],
      },
    ],
  },

  {
    slug: "new-julfa-silk-guild-1650",
    kind: "place",
    title: "New Julfa, Vank & the Global Armenian Silk Network (1650 CE)",
    subtitle:
      "How deported Caspian silk brokers turned an Isfahan riverbank suburb into Eurasia's commenda trade web from Amsterdam to Manila",
    eraLabel: "Armenian Trans-Eurasian Diaspora · 1605–1750 CE",
    focalYear: 1650,
    yearSpan: [1605, 1750],
    region: "west-asia-north-africa",
    coords: [51.65, 32.63],
    zoom: 4.8,
    primaryQid: "Q1711781",
    wpTitle: "New Julfa",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["new-julfa-silk-guild-1650"],
    headline:
      "Resettled across Isfahan's river by Safavid Shah Abbas I, Armenian family firms built one of history's longest-range credit webs—writing commercial letters from Marseille and Venice to Madras and Manila.",
    paragraphs: [
      "When Safavid Shah Abbas I relocated thousands of skilled Armenian silk merchants from Old Julfa on the Aras River to Isfahan in 1604–1605 to protect frontier silk revenues from Ottoman raids, he granted their self-governing riverbank suburb New Julfa unprecedented religious autonomy, private court judges, and tax favors. Inside walled courtyards centered around Vank Cathedral—where Orthodox Byzantine frescoes sit calmly underneath Safavid lapis arabesques—family 'khoja' patriarchs dispatched nimble junior agents across two hemispheres.",
      "Operating through shared-profit commenda trusts ('enkeraktsutyun') backed by tight community arbitration courts instead of violent joint-stock gunships, Julfan brokers bought raw Gilan silk with Spanish New World silver in Livorno and Amsterdam, sold broadcloth in Moscow and Astrakhan, founded Madras's earliest Armenian newspaper and St. Thomas churches in India, and cleared Canton teas onto Manila galleons—pioneering commercial handbooks printed in Amsterdam for multilingual youths.",
    ],
    watchFor: [
      "Contrast New Julfa's unarmed kin-trust commenda partnerships against the armed corporate monopolies of Amsterdam's VOC.",
      "Look at Vank Cathedral's astonishing blend of Safavid Iranian glazed-tile geometry framing Christian Biblical murals.",
    ],
    arcs: [
      {
        id: "arc-newjulfa-amsterdam-venice",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["New Julfa (Isfahan)", [51.65, 32.63]],
        to: ["Venice, Livorno & Amsterdam", [4.9, 52.37]],
        label: "Iranian Raw Silk for European Bullion",
        summary:
          "Julfan agents resided openly inside Amsterdam, Venice, and Cádiz selling raw Gilan silk directly onto Dutch looms.",
        dossierSlug: "amsterdam-finance-1602",
      },
      {
        id: "arc-newjulfa-madras-manila",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["New Julfa (Isfahan)", [51.65, 32.63]],
        to: ["Madras, Calcutta & Manila", [80.27, 13.08]],
        label: "Indian Ocean–Pacific Julfan Shippers",
        summary:
          "Armenian houses built Madras ship fleets and published Azdarar (1794), the world's earliest Armenian periodical, inside India.",
        dossierSlug: "isfahan-silk-1615",
      },
    ],
    beacons: [
      {
        id: "b-new-julfa-silk-guild-1650",
        title: "New Julfa Silk Guild Web",
        placeLabel: "New Julfa, Isfahan, Iran",
        hook: "Armenian credit commendas knitting Iran, Venice, Amsterdam, Russia, India, and Manila without colonial warships.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Kalantars & Julfan Assembly of Elders",
        role: "Self-Governing Guild Magistrates",
        reignLabel: "1605–1747 CE",
        startYear: 1605,
        endYear: 1747,
        highlight: true,
        blurb:
          "Managed municipal taxation, merchant honesty registries, and international courier posts across four continents.",
      },
      {
        name: "Khachatur Kesaratsi",
        role: "Vank Printing Pioneer in Iran",
        reignLabel: "r. 1638–1646 CE",
        startYear: 1630,
        endYear: 1646,
        blurb:
          "Constructed the Middle East's earliest indigenous movable-type printing press inside New Julfa in 1636 without importing European presses.",
      },
    ],
    contemporaries: [
      {
        name: "East India Company Directors",
        role: "1688 Armenian Maritime Treaty Partners",
        place: "London & Madras",
        region: "europe",
        birthYear: 1640,
        deathYear: 1700,
        blurb:
          "Signed a 1688 London charter giving New Julfa's merchants free passage aboard EIC ships and equality inside Indian presidencies.",
      },
      {
        name: "Mughal Grandees of Agra & Dhaka",
        role: "Textile Buyers & Allies",
        place: "Agra & Murshidabad",
        region: "south-asia",
        birthYear: 1610,
        deathYear: 1700,
        blurb:
          "Appointed prominent Armenian bankers like Khoja Fanous Kalantar and Khoja Sarhad as diplomatic envoys at Delhi.",
      },
    ],
    entities: [
      {
        slug: "vank-cathedral-isfahan",
        qid: "Q1398856",
        wpTitle: "Vank Cathedral",
        kind: "artifact",
        facet: "craft",
        name: "Vank Cathedral",
        subtitle: "Safavid dome-tilework Armenian sanctuary",
        dateLabel: "completed 1664 CE",
        shortBlurb:
          "Mudbrick dome cathedral whose interior marries Persian cobalt floral faience tiles harmoniously beneath gilded Gospel scenes.",
        longBlurb:
          "Built with Shah Abbas II's support, Vank houses Iran's earliest 1638–1641 Armenian printed Psalm books and Safavid royal charters.",
        coords: [51.65, 32.63],
        facts: [
          ["Print Milestone", "First printed books produced inside Iran (1638–1642)"],
          ["Hybrid Craft", "Persian Safavid muqarnas vaulting + Christian icons"],
        ],
        relatedSlugs: ["armenians-in-india-trade", "khachatur-new-julfa"],
      },
      {
        slug: "armenians-in-india-trade",
        qid: "Q4069689",
        wpTitle: "Armenians in India",
        kind: "event",
        facet: "exchange",
        name: "Armenian Trading Settlements in India",
        subtitle: "Agra, Surat, Madras & Calcutta networks",
        dateLabel: "1550–1900 CE",
        shortBlurb:
          "Multilingual merchant diaspora settling inside Mughal courts, Surat diamond docks, Chennai churches, and Dhaka textile mills.",
        longBlurb:
          "Published India's early Armenian journal Azdarar (Madras, 1794) and funded Calcutta's Armenian College.",
        coords: [80.27, 13.08],
        facts: [
          ["Landmark Churches", "Holy Nazareth (Calcutta, 1724), St. Mary (Madras, 1712)"],
          ["Legal Pact", "1688 EIC Free Shipping & Residence Treaty"],
        ],
        relatedSlugs: ["vank-cathedral-isfahan", "julfan-commenda-system"],
      },
      {
        slug: "julfan-commenda-system",
        qid: "Q1711781",
        wpTitle: "New Julfa",
        kind: "work",
        facet: "exchange",
        name: "Julfan Trust & Commenda System",
        subtitle: "Reputation-backed contract justice",
        dateLabel: "1605–1747 CE",
        shortBlurb:
          "Self-policing merchant law courts settling embezzlement disputes remotely via letters sent between Marseille, Astrakhan, and Manila.",
        longBlurb:
          "Verified by Sebouh Aslanian through over two thousand recovered High Court maritime courier pouches (Prize Papers).",
        coords: [51.65, 32.63],
        facts: [
          ["Accounting Manual", "Constant Jughayetsi's 1687 Amsterdam trade guide"],
          ["Reach", "Cadiz, Moscow, Hormuz, Basra, Manila, Lhasa"],
        ],
        relatedSlugs: ["vank-cathedral-isfahan", "armenians-in-india-trade"],
      },
      {
        slug: "khachatur-new-julfa",
        qid: "Q171349",
        wpTitle: "Abbas the Great",
        kind: "person",
        facet: "rulers",
        name: "Shah Abbas I's Silk Architecture",
        subtitle: "Safavid patron granting New Julfa charters",
        dateLabel: "r. 1588–1629 CE",
        shortBlurb:
          "Partnered directly with Julfan Christian brokers to bypass Ottoman customs roads via direct Russian and Gulf silk shipping.",
        longBlurb:
          "Backed Armenian merchants with royal silver loans to capture European raw-silk buyers directly inside Amsterdam and Venice.",
        facts: [
          ["Diplomacy", "Dispatched Armenian-Iranian embassies to Prague, Rome & Madrid"],
          ["Charter", "Protected New Julfa civic churches and legal tribunals"],
        ],
        relatedSlugs: ["vank-cathedral-isfahan", "julfan-commenda-system"],
      },
    ],
  },

  {
    slug: "manila-acapulco-galleons-1680",
    kind: "place",
    title: "Manila & Acapulco: Pacific Galleons Binding Asia & the Americas (1680 CE)",
    subtitle:
      "How 250 yearly Pacific crossings brought Ming silk to Lima cathedrals, silver pesos to Canton, and Filipino sailors to Mexico",
    eraLabel: "Trans-Pacific Trade Loop · 1565–1815 CE",
    focalYear: 1680,
    yearSpan: [1565, 1815],
    region: "southeast-asia-oceania",
    coords: [120.98, 14.59],
    zoom: 4.5,
    primaryQid: "Q683846",
    wpTitle: "Manila galleon",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["manila-acapulco-galleons-1680"],
    headline:
      "Launched each June across storm-tossed ocean from Manila's walled Intramuros toward Acapulco, Philippine-built galleons stitched Chinese weavers, South Asian weavers, and Andean silver miners into one single Pacific economy.",
    paragraphs: [
      "Discovered by Basque navigator Andrés de Urdaneta riding North Pacific westerlies past northern Japan in 1565, the round-trip Manila–Acapulco Galleon link bridged Asia and the Americas continuously for 250 years. Built mostly by skilled Filipino shipwrights in Cavite from iron-hard tropical molave and teak hardwoods—often manned heavily by Filipino and Malay mariners jumping ship into Jalisco and Guerrero coastal towns where coconut 'tuba' distilling and Asian mangoes took permanent root—the towering vessels carried packed chests across six months of open blue sea.",
      "Just outside Manila's Spanish Citadel (Intramuros) lay the buzzing Parián market district where Fujian Sangley artisans sold blue-and-white Jingdezhen plates, Bengal muslins, Moluccan cloves, and carved Philippine ivory statues ('baroque ivory' blending Asian and Catholic traits). Unloaded atop Acapulco docks each winter, silk robes dressed Peru and New Spain while Bolivian Potosí silver eight-reales ('pesos') flooded right back to Canton and Fujian—creating early truly global currency circulation.",
    ],
    watchFor: [
      "Track cultural surprises jumping ships: Mexican coconut wine ('tuba') distilling arrived aboard Filipino sailors crossing Acapulco.",
      "Watch Potosí and Zacatecas silver pieces-of-eight become the everyday weight coin across Ming and Qing China.",
    ],
    arcs: [
      {
        id: "arc-manila-acapulco-pacific",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Cavite & Manila Parián", [120.98, 14.59]],
        to: ["Acapulco Bay, Mexico", [-99.9, 16.86]],
        label: "250-Year Manila–Acapulco Tornaviaje",
        summary:
          "Northern Pacific winds carried silk, beeswax, porcelain, and Philippine-carved ivory eastward to America, returning bullion silver west along trade winds.",
        dossierSlug: "potosi-manila-1580",
      },
      {
        id: "arc-manila-fujian-canton",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Zhangzhou & Canton Docks", [117.65, 24.51]],
        to: ["Parián of Manila", [120.98, 14.59]],
        label: "Fujian Junks Carrying Silk & Porcelains",
        summary:
          "Dozens of coastal Chinese merchants swapped silk damask and ceramics annually for Mexican silver dollars inside the Parián.",
        dossierSlug: "potosi-manila-1580",
      },
    ],
    beacons: [
      {
        id: "b-manila-acapulco-galleons-1680",
        title: "Manila–Acapulco Galleons",
        placeLabel: "Intramuros & Acapulco",
        hook: "250-year Pacific highway connecting Bolivian silver, Fujian silk looms, and Filipino sailors across open ocean.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Andrés de Urdaneta",
        role: "Discoverer of Northern Return Route",
        reignLabel: "1498–1568 CE",
        startYear: 1559,
        endYear: 1568,
        qid: "Q316780",
        highlight: true,
        blurb:
          "Augustinian navigator who charted the 38°N Japan Current eastward corridor ('Tornaviaje') enabling permanent round-trip Pacific commerce.",
      },
      {
        name: "Cavite Panday Pira & Shipwright Guilds",
        role: "Philippine Master Vessel Builders",
        reignLabel: "1565–1815 CE",
        startYear: 1565,
        endYear: 1815,
        blurb:
          "Crafted massive two-thousand-ton Manila galleons from rot-proof Philippine tropical hardwoods impervious to European cannonballs.",
      },
    ],
    contemporaries: [
      {
        name: "Sor Juana Inés de la Cruz",
        role: "Mexican Polymath Poet",
        place: "Mexico City, New Spain",
        region: "americas",
        birthYear: 1648,
        deathYear: 1695,
        blurb:
          "Studied in a Viceroyalty Capital dressed in Chinese silks and drinking Asian cinnamon chocolate arriving off Acapulco's winter fairs.",
      },
      {
        name: "Emperor Kangxi",
        role: "Qing Maritime Reopener",
        place: "Beijing & Canton",
        region: "east-asia",
        birthYear: 1654,
        deathYear: 1722,
        blurb:
          "Lifted coastal navigation bans in 1684, swelling Fujian junk sailings straight toward Manila's Parián.",
      },
    ],
    entities: [
      {
        slug: "intramuros-manila-port",
        qid: "Q772211",
        wpTitle: "Intramuros",
        kind: "event",
        facet: "rulers",
        name: "Intramuros Walled Port (Manila)",
        subtitle: "Hispanic-Asian colonial citadel",
        dateLabel: "est. 1571 CE",
        shortBlurb:
          "Coral-limestone citadel beside Manila Bay hosting customs houses, printing presses, and early Asian universities.",
        longBlurb:
          "Wait-listed galleon manifests ('boletas') turned religious charities and citizen widows into silent maritime freight investors.",
        coords: [120.97, 14.59],
        facts: [
          ["Print", "1593 Doctrina Christiana printed in Tagalog Baybayin & Chinese"],
          ["Defense", "Fort Santiago guarding Pasig river mouth"],
        ],
        relatedSlugs: ["parian-manila-bazaar", "acapulco-pacific-fair", "canton-hong-system"],
      },
      {
        slug: "parian-manila-bazaar",
        qid: "Q17084025",
        wpTitle: "Parián (Manila)",
        kind: "event",
        facet: "exchange",
        name: "Parián (Chinatown Market of Manila)",
        subtitle: "Fujian artisans, bakers, printers & doctors",
        dateLabel: "1581–1790 CE",
        shortBlurb:
          "Teeming wooden-and-tile market district supplying bread, shoes, forged ironwork, porcelain, and medical herbs outside Intramuros guns.",
        longBlurb:
          "Repeatedly suffered tragic suspicion and anti-Chinese pogroms by fearful colonial authorities, yet remained indispensable to city survival.",
        coords: [120.98, 14.59],
        facts: [
          ["Craftspeople", "Hokkien Fujian weavers, tailors, goldsmiths & carvers"],
          ["Architecture", "Multi-ethnic cross-cultural Capiz oyster-shell windows"],
        ],
        relatedSlugs: ["intramuros-manila-port", "canton-hong-system"],
      },
      {
        slug: "acapulco-pacific-fair",
        qid: "Q81398",
        wpTitle: "Acapulco",
        kind: "event",
        facet: "exchange",
        name: "Acapulco Galleon Fair",
        subtitle: "American port of Asian textiles & mangoes",
        dateLabel: "1565–1815 CE",
        shortBlurb:
          "Sleepy coastal cove erupting annually into a bustling multi-continent trade bazaar whenever the 'Nao de China' docked.",
        longBlurb:
          "Mule trains packed blue Ming plates up Mexico's Sierra Madre straight onto Veracruz Atlantic fleets—while Filipino crew stayed behind.",
        coords: [-99.9, 16.86],
        facts: [
          ["Cross-Cultural Trace", "Filipino palm-distilling 'tuba' & fighting cocks"],
          ["Goods Bound West", "Mexican cochineal red dye, silver reales, cacao"],
        ],
        relatedSlugs: ["intramuros-manila-port", "canton-hong-system"],
      },
      {
        slug: "canton-hong-system",
        qid: "Q2617767",
        wpTitle: "Canton System",
        kind: "event",
        facet: "exchange",
        name: "Canton Cohong Port Framework",
        subtitle: "Guangzhou's managed Pacific-European tea portal",
        dateLabel: "1757–1842 CE",
        shortBlurb:
          "Qing customs framework funneling all Western tea, silk, and rhubarb purchasers through licensed Thirteen Factories.",
        longBlurb:
          "Backed by merchant-banker Howqua's massive liquidity, Canton brokers converted silver floods into reliable global shipping balances.",
        coords: [113.25, 23.11],
        facts: [
          ["Merchants", "Co-hong guilds led by Howqua (Wu Bingjian)"],
          ["Exports", "Bohea/Hyson tea chests, Nankeen cotton, porcelain"],
        ],
        relatedSlugs: ["acapulco-pacific-fair", "parian-manila-bazaar"],
      },
    ],
  },

  {
    slug: "lamu-mombasa-swahili-1700",
    kind: "place",
    title: "Lamu, Mombasa & Oman: Swahili Coral Towns & Poetic Monsoons (1700 CE)",
    subtitle:
      "How East African stone ports evicted Portuguese forts with Omani help while penning epic Swahili verse in Arabic script",
    eraLabel: "Swahili Monsoon Revival · 1580–1830 CE",
    focalYear: 1700,
    yearSpan: [1580, 1830],
    region: "africa",
    coords: [40.9, -2.27],
    zoom: 4.7,
    primaryQid: "Q272799",
    wpTitle: "Lamu",
    headline:
      "Carved into porous ocean coral rag overlooking Kenya's mangrove channels, Lamu and Mombasa paired mangrove timber fleets with classic Swahili tendi poetry written in rich Arabic-Bantu meter.",
    paragraphs: [
      "After Portuguese fleets raised towering red-coral Fort Jesus above Mombasa's tidal strait to tax Indian Ocean vessels by force, Swahili coastal towns along Kenya and Tanzania forged enduring alliances across the Arabian Sea with Yaruba Imams of Oman. Following a harrowing 33-month siege in 1696–1698 defended jointly by Swahili, Portuguese, and African soldiers inside Fort Jesus, Omani-Swahili armies broke Iberian power north of Mozambique—reopening independent dhow commerce across Aden, Surat, and Zanzibar.",
      "Centered northward at Lamu and Pate islands, limestone townhouses built with mangrove roof poles displayed carved wooden doors, cool interior plaster niches ('zidaka'), and serene reception galleries reserved for visiting captains. In these lively island towns—notably at Pate where Bwana Mwengo crafted Utendi wa Tambuka (1728)—Swahili poets fused Bantu tonal elegance and Arabic prosody into epic poetry, moral songs, and women's initiation manuals ('Utendi wa Mwana Kupona').",
    ],
    watchFor: [
      "Notice Fort Jesus changing hands across Portuguese, Swahili, and Omani garrisons right on Mombasa's coral cliff.",
      "Read classical Swahili poetry written originally in Arabic Ajami script over a century before European colonialism.",
    ],
    arcs: [
      {
        id: "arc-lamu-muscat-fortjesus",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: ["Muscat & Nizwa (Oman)", [58.54, 23.61]],
        to: ["Mombasa Fort Jesus & Lamu", [39.67, -4.06]],
        label: "1696–1698 Swahili–Omani Liberation of Mombasa",
        summary:
          "Joint Omani Yaruba ships and Swahili coastal allies besieged Fort Jesus for 33 months, shifting maritime sovereignty along East Africa.",
      },
      {
        id: "arc-lamu-surat-dhows",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Lamu & Mombasa Mangroves", [40.9, -2.27]],
        to: ["Muscat & Gujarati Surat", [72.83, 21.17]],
        label: "Kaskazi & Kusi Seasonal Dhow Trading",
        summary:
          "Swahili mangrove ceiling beams, ambergris, and ivory sailed northeast in April buying Indian calico cloth and Omani dates.",
        dossierSlug: "gujarat-indigo-dyevats-1630",
      },
    ],
    beacons: [
      {
        id: "b-lamu-mombasa-swahili-1700",
        title: "Lamu, Fort Jesus & Swahili Verse",
        placeLabel: "Lamu & Mombasa, Kenya",
        hook: "How East African stone ports partnered with Oman against colonial forts while crafting epic Swahili Ajami literature.",
        lenses: ["voices", "routes", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Saif bin Sultan (Yaruba Oman)",
        role: "Naval Patron & Omani Imam",
        reignLabel: "r. 1692–1711 CE",
        startYear: 1692,
        endYear: 1711,
        highlight: true,
        blurb:
          "Constructed Oman's ocean-going fleet answering Swahili towns' plea to lift Portuguese sieges across Mombasa and Pemba.",
      },
      {
        name: "Muyaka bin Haji & Mwana Kupona",
        role: "Classical Swahili Mombasa & Lamu Poets",
        reignLabel: "1776–1860 CE",
        startYear: 1776,
        endYear: 1860,
        blurb:
          "Elevated Mombasa political quatrains (shairi) and Lamu's classic 102-stanza poetic testament (Mwana Kupona) into regional literature.",
      },
    ],
    contemporaries: [
      {
        name: "Shah Jahan & Aurangzeb at Surat",
        role: "Gujarati Dhow Trade Partners",
        place: "Surat, India",
        region: "south-asia",
        birthYear: 1618,
        deathYear: 1707,
        blurb:
          "Gujarati Bhatia and Muslim sea captains partnered tightly in Lamu, Muscat, and Zanzibar commerce.",
      },
      {
        name: "Iyasu the Great of Gondar",
        role: "Ethiopian Emperor",
        place: "Gondar, Ethiopia",
        region: "africa",
        birthYear: 1654,
        deathYear: 1706,
        blurb:
          "Ruled Christian Gondar castles to the northwest simultaneously with Fort Jesus's multi-year Swahili siege.",
      },
    ],
    entities: [
      {
        slug: "fort-jesus-mombasa",
        qid: "Q379080",
        wpTitle: "Fort Jesus",
        kind: "artifact",
        facet: "conflict",
        name: "Fort Jesus Coral Citadel",
        subtitle: "1593 star-fort contested along Mombasa harbor",
        dateLabel: "built 1593–1596 CE",
        shortBlurb:
          "Italian Renaissance military plan adapted out of living East African coral blocks, guarding Mombasa's deep channel.",
        longBlurb:
          "Interior walls still preserve sailor graffiti sketches of Arabian dhows, Portuguese caravels, and Swahili inscriptions.",
        coords: [39.68, -4.06],
        facts: [
          ["Architect", "Milanese engineer Giovanni Battista Cairati"],
          ["Turning Point", "1696–1698 33-month siege lost by Lisbon"],
        ],
        relatedSlugs: ["omani-maritime-empire", "mombasa-port-city", "swahili-ajami-literature"],
      },
      {
        slug: "omani-maritime-empire",
        qid: "Q22684779",
        wpTitle: "Omani Empire",
        kind: "event",
        facet: "rulers",
        name: "Omani–Swahili Maritime Realm",
        subtitle: "Monsoon power stretching Muscat to Zanzibar",
        dateLabel: "1650–1856 CE",
        shortBlurb:
          "Replaced Portuguese coastal garrisons across the Persian Gulf and East Africa, turning Zanzibar into clove capital.",
        longBlurb:
          "While commercial prosperity thrived on cloves and ivory, deep tragedies of East African caravan slavery scarred 19th-century interiors.",
        coords: [58.54, 23.61],
        facts: [
          ["Dual Capitals", "Muscat (Arabia) & Zanzibar (East Africa)"],
          ["Fleet", "Engaged Dutch, English, and Maratha ships across Indian Ocean"],
        ],
        relatedSlugs: ["fort-jesus-mombasa", "mombasa-port-city"],
      },
      {
        slug: "mombasa-port-city",
        qid: "Q225641",
        wpTitle: "Mombasa",
        kind: "event",
        facet: "exchange",
        name: "Mombasa Island Crossroads",
        subtitle: "Old Town dhow piers & Mazrui autonomy",
        dateLabel: "900 CE–present",
        shortBlurb:
          "Coral island hub linking Rift Valley Kamba and Mijikenda ivory trails straight onto seasonal monsoon trade winds.",
        longBlurb:
          "Balanced fierce civic neighborhood coalitions ('Twelve Tribes' — Thelatha Taifa & Tisa Taifa) debating politics through public poetry.",
        coords: [39.67, -4.05],
        facts: [
          ["Quarter Politics", "Coalitions of Nine & Twelve Swahili Coastal Clans"],
          ["Poet", "Muyaka bin Haji al-Ghassaniy, satirist of island liberty"],
        ],
        relatedSlugs: ["fort-jesus-mombasa", "swahili-ajami-literature"],
      },
      {
        slug: "swahili-ajami-literature",
        qid: "Q3831140",
        wpTitle: "Swahili literature",
        kind: "work",
        facet: "voices",
        name: "Classical Swahili Ajami Poetry",
        subtitle: "Centuries of written coastal epics & lyrics",
        dateLabel: "1650 CE–present",
        shortBlurb:
          "Rich tradition spanning Pate hero epics (Utendi wa Tambuka, 1728), mystical Hamziya translations, and civic satires.",
        longBlurb:
          "Preserved across Pate and Lamu household chests in decorative Arabic calligraphic Bantu orthography.",
        coords: [40.9, -2.27],
        facts: [
          ["Oldest Dated Manuscript", "Utendi wa Tambuka (1728 CE, Pate Island)"],
          ["Forms", "Utenzi narratives, Shairi political quatrains"],
        ],
        relatedSlugs: ["mombasa-port-city", "omani-maritime-empire"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Mwana Kupona's Maternal Advice Poem in Classical Lamu Swahili",
      author: "Mwana Kupona bint Msham",
      dateline: "Lamu Island, Kenya, 1858 CE",
      year: 1858,
      origin: ["Lamu Island, Kenya", [40.9, -2.27]],
      fallbackExcerpt:
        "Attend to me, my young daughter, while my hand still traces words on paper; keep honor steady among townsfolk, tend your neighbors with gentle speech, and never abandon learning nor gratitude.",
      editorialContext:
        "Utendi wa Mwana Kupona (Lamu coast, 1858)—composed by a Lamu widow in classical Swahili utenzi meter for her seventeen-year-old daughter Hashima.",
    },
  },

  {
    slug: "nagasaki-rangaku-edo-1774",
    kind: "place",
    title: "Dejima & Edo: Rangaku 'Dutch Learning' & Anatomy (1774 CE)",
    subtitle:
      "Inside Japan's artificial harbor island, Samurai physicians checked European anatomy drawings directly against human dissection",
    eraLabel: "Tokugawa Global Curiosity · 1641–1853 CE",
    focalYear: 1774,
    yearSpan: [1641, 1853],
    region: "east-asia",
    coords: [129.87, 32.74],
    zoom: 4.8,
    primaryQid: "Q640267",
    wpTitle: "Dejima",
    headline:
      "Even under Japan's strict maritime exclusions, doctors in Nagasaki and Edo slipped aboard tiny fan-shaped Dejima to translate astronomy, electricity, and human anatomy books into Japanese.",
    paragraphs: [
      "Connected to Nagasaki by one narrow guarded stone bridge, the artificial crescent island of Dejima served for over two centuries as Tokugawa Japan's single open European window beside Chinese-resident quarters nearby. Dutch VOC factors annually trekked overland 1,400 kilometers from Nagasaki to Edo's shogunal court carrying optical microscopes, celestial spheres, static electricity generators, and freshly printed scientific engravings—creating 'Rangaku' ('Dutch Learning') societies among curious Japanese samurai, merchants, and illustrators.",
      "In March 1771, physician Sugita Genpaku and friend Maeno Ryōtaku carried an imported Dutch anatomy book (Ontleedkundige Tafelen, originally German Kulmus) directly to Kozukappara dissection grounds outside Edo. Shocked when actual human lungs, stomach, and liver matched the European copperplates millimetre-for-millimetre where traditional Chinese texts erred, they labored four grueling years—decoding a language virtually without dictionaries—to publish Kaitai Shinsho (1774), sparking modern experimental medicine across Japan.",
    ],
    watchFor: [
      "Notice how 'closed' Edo Japan actually hosted vibrant Dutch and Chinese intellectual translations turning electrical sparks and anatomy diagrams into Japanese science.",
      "Read Sugita Genpaku's exhilarating account realizing his group had broken an unspoken taboo over textbook fidelity.",
    ],
    arcs: [
      {
        id: "arc-dejima-edo-sanpu",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Dejima Factory (Nagasaki)", [129.87, 32.74]],
        to: ["Edo Rangaku Study Circles", [139.75, 35.68]],
        label: "Hofsreise Dutch Court Trek & Book Trade",
        summary:
          "Inn rooms between Nagasaki and Edo turned into evening translation seminars as Japanese physicians questioned visiting Dutch surgeons.",
      },
      {
        id: "arc-dejima-amsterdam-books",
        kind: "craft",
        lenses: ["routes", "craft"],
        from: ["Amsterdam & Batavia Presses", [106.85, -6.21]],
        to: ["Nagasaki Interpreters Guild", [129.87, 32.74]],
        label: "Batavia–Nagasaki Scientific & Electric Cargo",
        summary:
          "Japanese interpreters traded copper bars, camphor, and Arita porcelain for Dutch physics manuals, glass thermometers, and optical lenses.",
      },
    ],
    beacons: [
      {
        id: "b-nagasaki-rangaku-edo-1774",
        title: "Dejima & Edo Rangaku",
        placeLabel: "Nagasaki & Tokyo (Edo), Japan",
        hook: "How secret translation teams turning Dutch medical engravings birthed Japan's scientific and electrical curiosity.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Sugita Genpaku",
        role: "Co-Translator of Kaitai Shinsho",
        reignLabel: "1733–1817 CE",
        startYear: 1733,
        endYear: 1817,
        qid: "Q1385286",
        highlight: true,
        blurb:
          "Verified Dutch anatomical engravings against real autopsy before leading four years of painstaking dictionary-less translation.",
      },
      {
        name: "Hiraga Gennai",
        role: "Edo Polymath, Electrician & Satirist",
        reignLabel: "1728–1780 CE",
        startYear: 1728,
        endYear: 1780,
        qid: "Q968242",
        blurb:
          "Built Japan's first working Elekiter electrostatic generator in 1776 while forging asbestos cloth and Dutch-style oil painting.",
      },
    ],
    contemporaries: [
      {
        name: "Benjamin Franklin",
        role: "Atlantic Electrical Pioneer",
        place: "Philadelphia & Paris",
        region: "americas",
        birthYear: 1706,
        deathYear: 1790,
        blurb:
          "Explained lightning charge in America just two decades before Hiraga Gennai demonstrated electrostatic sparks in Edo.",
      },
      {
        name: "Hanaoka Seishū",
        role: "Japanese Surgical Pioneer",
        place: "Wakayama, Japan",
        region: "east-asia",
        birthYear: 1760,
        deathYear: 1835,
        blurb:
          "Fused Edo Rangaku anatomical precision directly with Chinese herbal formulas to pioneer painless surgical anesthesia in 1804.",
      },
    ],
    entities: [
      {
        slug: "kaitai-shinsho-anatomy",
        qid: "Q1324350",
        wpTitle: "Kaitai Shinsho",
        kind: "artifact",
        facet: "craft",
        name: "Kaitai Shinsho",
        subtitle: "1774 Japanese translation of Western anatomy",
        dateLabel: "published 1774 CE",
        shortBlurb:
          "Five-volume woodblock anatomy atlas illustrated directly by Akita painter Odano Naotake in hybrid Dutch-Japanese perspective.",
        longBlurb:
          "Coined dozens of brand-new Japanese medical nouns—still used today across East Asia—including 'shinkei' (nerve) and 'nankotsu' (cartilage).",
        coords: [139.75, 35.68],
        facts: [
          ["Translators", "Sugita Genpaku, Maeno Ryōtaku, Nakagawa Jun'an"],
          ["Term Coined", "'Shinkei' (nerve), adopted later into modern Chinese"],
        ],
        relatedSlugs: ["sugita-genpaku-physician", "hiraga-gennai-inventor", "rangaku-movement"],
      },
      {
        slug: "sugita-genpaku-physician",
        qid: "Q1385286",
        wpTitle: "Sugita Genpaku",
        kind: "person",
        facet: "voices",
        name: "Sugita Genpaku",
        subtitle: "Physician & Rangaku memoirist",
        dateLabel: "1733–1817 CE",
        shortBlurb:
          "Lord Sakai's Edo clinic doctor who later penned Rangaku Kotohajime recounting his comrades' thrilling struggle to decode Dutch.",
        longBlurb:
          "Rather than hiding setbacks, Genpaku vividly recounted staring hopelessly for days at a single line comparing 'nose' to 'most prominent part of face'.",
        coords: [139.75, 35.68],
        facts: [
          ["Breakthrough Year", "1771 dissection sighting at Kozukappara"],
          ["Memoir", "Dawn of Western Science in Japan (1815)"],
        ],
        relatedSlugs: ["kaitai-shinsho-anatomy", "rangaku-movement"],
      },
      {
        slug: "hiraga-gennai-inventor",
        qid: "Q968242",
        wpTitle: "Hiraga Gennai",
        kind: "person",
        facet: "craft",
        name: "Hiraga Gennai",
        subtitle: "Inventor of Japan's Elekiter generator",
        dateLabel: "1728–1780 CE",
        shortBlurb:
          "Botanist, puppeteer, playwright, miner, and tinker who reconstructed a broken Dutch Leyden-jar frictional electrical box in 1776.",
        longBlurb:
          "Also taught Shiba Kōkan and Odano Naotake copperplate etching and Western oil shadows in Akita.",
        coords: [139.75, 35.68],
        facts: [
          ["Inventions", "Elekiter static spark machine, fireproof asbestos wool cloth"],
          ["Ethos", "Combined sharp comic drama with practical industrial trials"],
        ],
        relatedSlugs: ["kaitai-shinsho-anatomy", "rangaku-movement"],
      },
      {
        slug: "rangaku-movement",
        qid: "Q877637",
        wpTitle: "Rangaku",
        kind: "work",
        facet: "beliefs",
        name: "Rangaku ('Dutch Learning') Academies",
        subtitle: "Private scientific schools across Edo & Osaka",
        dateLabel: "1720–1854 CE",
        shortBlurb:
          "Grassroots private academies—like Ogata Kōan's Tekijuku—training young doctors and future Meiji founders in chemistry and optics.",
        longBlurb:
          "Explains why Japan stood uniquely primed in 1868 to build modern railways, telegraphs, and universities within two generations.",
        coords: [135.5, 34.69],
        facts: [
          ["Catalyst", "Shogun Tokugawa Yoshimune lifted 1720 non-religious book ban"],
          ["Schools", "Shirandō (Edo) & Tekijuku (Osaka)"],
        ],
        relatedSlugs: ["sugita-genpaku-physician", "kaitai-shinsho-anatomy"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Sugita Genpaku Returning From the 1771 Dissection With Friends",
      author: "Sugita Genpaku",
      dateline: "Edo (Tokyo), 1771 CE",
      year: 1771,
      origin: ["Edo (Tokyo), Japan", [139.75, 35.68]],
      fallbackExcerpt:
        "All we saw tallied identically with the Dutch plates; not one organ resembled our traditional Chinese charts. Walking homeward together, my heart surged with shame that for years I had served lords without knowing even the true form of the human body.",
      editorialContext:
        "Rangaku Kotohajime (1815) — Sugita Genpaku remembering March 4, 1771, when empirical sight sparked Edo's medical translation revolution.",
    },
  },
];

export const BRAIDED_MODERN_A_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "quanzhou-zaytun-port-1280": {
    "kaifeng-song-1080":
      "Trace Song commerce eastward from northern capitals onto Fujian's multi-faith spice docks.",
    "ryukyu-ming-1453":
      "Follow Fujian navigators migrating out across Okinawa's Shuri maritime trade network.",
  },
  "sukhothai-si-satchanalai-1292": {
    "hirado-ayutthaya-1615":
      "Move south along the Chao Phraya three centuries forward as Sukhothai merged into cosmopolitan Ayutthaya.",
    "angkor-khmer-1190":
      "See how Siamese scripts and art reimagined neighboring Khmer stone alphabets.",
  },
  "ile-ife-oyo-yoruba-1300": {
    "benin-west-africa-1515":
      "Follow Edo bronze casters' oral origin right back to Ile-Ife royal brass master ateliers.",
    "nok-niger-iron-400bce":
      "Bridge eighteen centuries of Nigerian figurative art from hollow Nok heads to cast Ife portraits.",
  },
  "seoul-joseon-hangul-1446": {
    "goryeo-ganghwa-1234":
      "Connect Goryeo celadon and woodblocks two centuries forward to Sejong's Hangul & cast copper printing.",
    "samarkand-herat-1445":
      "Stand simultaneously in 1446 Seoul and 1445 Samarkand as both kings calibrated stars from brass quadrants.",
  },
  "herat-nishapur-khorasan-1480": {
    "samarkand-herat-1445":
      "Step across the Oxus from Timurid Samarkand south to Herat's painted books and poetry salons.",
    "panipat-mohacs-1526":
      "Follow young Babur fleeing Timurid Herat southward to build Mughal courts in Delhi and Agra.",
  },
  "florence-venice-anatomy-1510": {
    "venice-alexandria-1295":
      "Watch medieval Venetian galley captains turn into publishers of pocket Greek and botany classics.",
    "year-1543":
      "Trace Andreas Vesalius stepping right onto Padua's anatomy halls shaped by Venice's Aldine print culture.",
  },
  "kerala-mathematics-malabar-1530": {
    "indian-ocean-1607":
      "Sail past Calicut's black-pepper ports inside the broader 17th-century Asian spice competition.",
    "cambridge-1692":
      "Compare Madhava's 1400 Kerala power series directly with Newton's 1665–1692 English calculus.",
  },
  "istanbul-edirne-sinan-1575": {
    "constantinople-1425":
      "Witness Byzantine Constantinople reborn one century later under Sinan's civic domes and Tahtakale cafés.",
    "isfahan-silk-1615":
      "Contrast Ottoman Istanbul's acoustic domes with Safavid Shah Abbas's simultaneous Isfahan square.",
  },
  "fatehpur-sikri-ibadat-1578": {
    "amritsar-dara-shikoh-1708":
      "Follow Akbar's Sulh-i Kul translation project forward into great-grandson Dara Shikoh's Upanishads.",
    "deccan-surat-1665":
      "See how Aurangzeb's orthodox turns diverged sharply from his great-grandfather Akbar's Sikri court.",
  },
  "loja-cinchona-botany-1640": {
    "potosi-manila-1580":
      "Compare Bolivian Andean mining wealth with Peruvian-Ecuadorian fever bark and potato ecology.",
    "dna-penicillin-1953":
      "Trace plant alkaloids like quinine directly into twentieth-century targeted antimicrobial breakthroughs.",
  },
  "hoi-an-johor-trade-1650": {
    "hirado-ayutthaya-1615":
      "Follow the exact same Tokugawa Japanese Red Seal mariners landing beside Dutch factors in Thailand and Vietnam.",
    "srivijaya-chola-1025":
      "See Malay maritime customs surviving Lisbon forts in Johor-Riau's thriving Straits fleet.",
  },
  "new-julfa-silk-guild-1650": {
    "isfahan-silk-1615":
      "Cross Isfahan's Allahverdi Khan bridge from the Shah's royal square directly into New Julfa's guild courtyards.",
    "amsterdam-finance-1602":
      "Compare Armenian commenda contracts traded inside Amsterdam against Dutch VOC equity shares.",
  },
  "manila-acapulco-galleons-1680": {
    "potosi-manila-1580":
      "Ride the 250-year Pacific bridge first opened in the 1580s at full seventeenth-century cruise height.",
    "deng-shenzhen-globalization-1980":
      "Compare Manila-Acapulco silver-for-silk exchanges with modern container shipping across the exact same ocean.",
  },
  "lamu-mombasa-swahili-1700": {
    "kilwa-zimbabwe-1331":
      "Follow medieval Swahili coastal stone culture four centuries forward from Kilwa north to Lamu and Mombasa.",
    "kongo-atlantic-1526":
      "Contrast Swahili-Omani liberation of Fort Jesus against Portugal on the Indian Ocean with Kongo's Atlantic struggle.",
  },
  "nagasaki-rangaku-edo-1774": {
    "meiji-tokyo-1871":
      "Trace Rangaku 'Dutch Learning' translators directly into Meiji Japan's scientific and railway transformation.",
    "beijing-jesuit-observatory-1674":
      "Compare Edo translation clubs dissecting Dutch medical texts with Qing Beijing astronomy workshops.",
  },
};

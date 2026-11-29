import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const P8_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  // =========================================================================
  // EAST ASIA (+3): 1..500 (x2) + 1751..1900 (x1)
  // =========================================================================
  {
    slug: "luoyang-zhang-heng-paper-125",
    kind: "place",
    title: "Luoyang: Cai Lun's Paper & Zhang Heng's Seismoscope (125 CE)",
    subtitle:
      "Mulberry-bark rag paper, water-driven armillary spheres, bronze earthquake vessels, and Xu Shen's radical dictionary at the Eastern Han court",
    eraLabel: "Eastern Han Dynasty · 105–139 CE",
    focalYear: 125,
    yearSpan: [105, 139],
    region: "east-asia",
    coords: [112.45, 34.62],
    zoom: 4.3,
    primaryQid: "Q197206",
    wpTitle: "Zhang Heng",
    headline:
      "Inside Eastern Han Luoyang's imperial workshops, Cai Lun standardized plant-fiber papermaking while astronomer Zhang Heng cast a bronze dragon-and-toad seismoscope that registered distant quakes.",
    paragraphs: [
      "During the early second century CE, Eastern Han Luoyang paired dense bureaucratic record-keeping with precision mechanical craft. In 105 CE, court official Cai Lun presented Emperor He with standardized sheets beaten from mulberry bark, hemp waste, old fishnets, and linen rags—lighter than bamboo slips and far cheaper than woven silk. At the Imperial Academy outside the city walls, scholar Xu Shen simultaneously completed the Shuowen Jiezi (121 CE), organizing 9,353 characters under 540 graphic radicals so clerks across provinces could index legal and medical scrolls consistently.",
      "Across the palace astronomical bureau, polymath Zhang Heng combined bronze-casting with mathematical cartography. He rotated a bronze armillary sphere by water-clock power inside a darkened chamber to mirror real-time night skies, estimated pi near the square root of ten, and in 132 CE unveiled his Houfeng Didong Yi—an eight-dragon wine-jar instrument whose internal pendulum dropped a bronze ball into a waiting toad's mouth to signal the compass bearing of a Gansu earthquake days before mounted couriers arrived.",
    ],
    watchFor: [
      "Compare Luoyang's 105–132 CE paper and instrument workshops with Ban Zhao's completion of the Han imperial chronicles in the same capital.",
      "Follow mulberry-bark papermaking from Eastern Han chanceries westward along Tarim garrisons toward Samarkand and Baghdad.",
    ],
    arcs: [
      {
        id: "arc-p8-luoyang-longxi-quake",
        kind: "science",
        lenses: ["craft", "shocks"],
        from: ["Luoyang Observatory", [112.45, 34.62]],
        to: ["Longxi (Gansu)", [104.63, 35.0]],
        label: "134–138 CE Seismic Detection Corridor",
        summary:
          "Zhang Heng's bronze seismoscope indicated a western tremor days before couriers rode in from Longxi reporting collapsed ramparts.",
      },
      {
        id: "arc-p8-luoyang-tarim-paper",
        kind: "craft",
        lenses: ["routes", "voices"],
        from: ["Luoyang Paper Workshops", [112.45, 34.62]],
        to: ["Dunhuang & Niya", [94.66, 40.14]],
        label: "Early Paper Trail Westward",
        summary:
          "Rag-and-bark paper fragments excavated along Han watchtowers in Gansu and Xinjiang show paper replacing heavy wood slips within decades of 105 CE.",
        dossierSlug: "niya-loulan-kharoshthi-280",
      },
    ],
    beacons: [
      {
        id: "b-luoyang-zhang-heng-paper-125",
        title: "Luoyang: Paper & Seismoscope (125 CE)",
        placeLabel: "Luoyang, Henan, China",
        hook: "Standardized rag-and-bark papermaking, Xu Shen's 540-radical dictionary, and Zhang Heng's bronze earthquake detector.",
        lenses: ["craft", "voices", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "han-dynasty",
    rulers: [
      {
        id: "r-luoyang-zhang-heng",
        name: "Zhang Heng",
        role: "Chief Astronomer & Mathematician",
        reignLabel: "78–139 CE",
        startYear: 78,
        endYear: 139,
        qid: "Q197206",
        highlight: true,
        blurb:
          "Built the water-driven armillary sphere and 132 CE seismoscope while composing fu rhapsodies on imperial capitals and rural life.",
      },
      {
        id: "r-luoyang-emperor-an",
        name: "Emperor An of Han",
        role: "Eastern Han Emperor",
        reignLabel: "r. 106–125 CE",
        startYear: 106,
        endYear: 125,
        parentIds: ["r-luoyang-zhang-heng"],
        edgeKind: "predecessor",
        qid: "Q7285",
        blurb:
          "Presided over the Luoyang court as Xu Shen presented the Shuowen Jiezi lexicon and Zhang Heng led the astronomical bureau.",
      },
    ],
    contemporaries: [
      {
        name: "Ban Zhao",
        role: "Imperial Historian & Astronomer",
        place: "Luoyang",
        region: "east-asia",
        birthYear: 45,
        deathYear: 117,
        qid: "Q177081",
        blurb:
          "Completed the Book of Han and taught astronomical tables to empresses at Luoyang while Cai Lun standardized paper.",
      },
      {
        name: "Claudius Ptolemy",
        role: "Astronomer & Geographer",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: 100,
        deathYear: 170,
        qid: "Q34943",
        blurb:
          "Compiled star catalogs and coordinate tables in Roman Alexandria during the decades Zhang Heng charted skies in Luoyang.",
      },
      {
        name: "Kanishka I",
        role: "Kushan Emperor",
        place: "Purushapura & Mathura",
        region: "central-asia-steppe",
        birthYear: 100,
        deathYear: 150,
        qid: "Q312544",
        blurb:
          "Patronized Gandharan monasteries and multi-script coinage linking Central Asia with Eastern Han silk routes.",
      },
    ],
    entities: [
      {
        slug: "zhang-heng",
        qid: "Q197206",
        wpTitle: "Zhang Heng",
        kind: "person",
        facet: "craft",
        name: "Zhang Heng",
        subtitle: "Eastern Han astronomer, geographer, and poet",
        dateLabel: "78–139 CE",
        shortBlurb:
          "Engineered water-powered celestial globes, distance-measuring odometer carts, and the 132 CE earthquake detector.",
        longBlurb:
          "Refusing high court factions, Zhang Heng divided his career between astronomical instrumentation, grid-based cartography, and satirical verse.",
        coords: [112.45, 34.62],
        facts: [
          ["Office", "Grand Astrologer at Luoyang"],
          ["Treatise", "Lingxian (Spiritual Constitution of the Universe)"],
        ],
        relatedSlugs: ["houfeng-didong-yi", "eastern-han-papermaking", "xu-shen-shuowen-jiezi"],
      },
      {
        slug: "houfeng-didong-yi",
        qid: "Q160567",
        wpTitle: "Seismometer",
        kind: "artifact",
        facet: "earth",
        name: "Houfeng Didong Yi",
        subtitle: "Bronze eight-dragon seismoscope of 132 CE",
        dateLabel: "132 CE",
        shortBlurb:
          "Two-meter bronze urn holding an inverted pendulum that tripped one of eight directional dragon jaws during remote tremors.",
        longBlurb:
          "Recorded by Fan Ye in the Book of the Later Han after skeptics saw it pinpoint a northwest earthquake days before messengers arrived.",
        coords: [112.45, 34.62],
        facts: [["Mechanism", "Eight directional levers with bronze spheres"]],
        relatedSlugs: ["zhang-heng", "xu-shen-shuowen-jiezi"],
      },
      {
        slug: "eastern-han-papermaking",
        qid: "Q1811550",
        wpTitle: "History of paper",
        kind: "work",
        facet: "craft",
        name: "Cai Lun Paper Standard",
        subtitle: "105 CE mulberry-bark & hemp-rag sheet craft",
        dateLabel: "105 CE",
        shortBlurb:
          "Pulped tree bark, hemp fibers, rags, and worn fishing nets into thin, durable writing sheets adopted across East Asia.",
        longBlurb:
          "Replacing costly silk bolts and bulky bamboo strips, imperial paper mills made archival ledgers and poetry portable.",
        coords: [112.45, 34.62],
        facts: [["Materials", "Mulberry bast, hemp, old cloth, fishnets"]],
        relatedSlugs: ["zhang-heng", "xu-shen-shuowen-jiezi"],
      },
      {
        slug: "xu-shen-shuowen-jiezi",
        qid: "Q1072348",
        wpTitle: "Shuowen Jiezi",
        kind: "work",
        facet: "voices",
        name: "Shuowen Jiezi",
        subtitle: "Xu Shen's 540-radical character dictionary",
        dateLabel: "Completed 100 CE · Presented 121 CE",
        shortBlurb:
          "Analyzed over nine thousand seal-script and clerical graphs, establishing radical lookup across East Asian lexicography.",
        longBlurb:
          "Xu Shen compiled the lexicon to halt arbitrary script alterations among Han clerks and preserve classical readings.",
        coords: [112.45, 34.62],
        facts: [["Entries", "9,353 characters across 540 radicals"]],
        relatedSlugs: ["zhang-heng", "eastern-han-papermaking"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Zhang Heng — Returning to the Fields (Guitian Fu, c. 136 CE)",
      author: "Zhang Heng",
      dateline: "Luoyang / Nanyang · c. 136 CE",
      year: 136,
      origin: ["Luoyang", [112.45, 34.62]],
      destination: ["Nanyang", [112.53, 32.99]],
      fallbackExcerpt:
        "I have spent long years in the capital city, where nothing has stayed my wandering mind. I look back to the pure waters and wild bamboo of the countryside, where spring birds sing from morning branches and a man may hold his brush in quiet.",
      editorialContext:
        "Representative prose rendering of Zhang Heng's lyrical retreat rhapsody composed late in his Luoyang court service.",
    },
  },
  {
    slug: "jianan-red-cliffs-cai-yan-208",
    kind: "place",
    title: "Red Cliffs & Jian'an Letters: Cai Yan's Songs & Three Kingdoms (208 CE)",
    subtitle:
      "Yangtze river fire-ships, bronze-era frontier captivity ballads, and seven poets writing amidst Han collapse",
    eraLabel: "Late Han & Jian'an Era · 196–220 CE",
    focalYear: 208,
    yearSpan: [196, 220],
    region: "east-asia",
    coords: [113.9, 29.88],
    zoom: 4.3,
    primaryQid: "Q830059",
    wpTitle: "Battle of Red Cliffs",
    headline:
      "In the winter of 208 CE, southern fire-boats broke Cao Cao's northern fleet on the Yangtze—cementing the Three Kingdoms split while poet Cai Yan and the Jian'an circle turned civil war into personal lyric verse.",
    paragraphs: [
      "As the Eastern Han fractured among regional warlords, northern chancellor Cao Cao marched southward down the Han River in late 208 CE, chaining hundreds of river barges together to steady his cavalrymen against Yangtze currents. Allied commanders Zhou Yu and Liu Bei's strategist Zhuge Liang waited for a rare southeast winter wind, launched oil-soaked fire-ships into the moored armada at Chibi (Red Cliffs), and forced Cao Cao's battered columns northward—locking China into Wei, Shu, and Wu for generations.",
      "Yet the same chaotic years launched a breakthrough in Chinese literature. Around Ye and Luoyang, Cao Cao, his sons Cao Pi and Cao Zhi, and the Seven Masters of Jian'an broke stiff court allegory to write direct pentasyllabic poems about starved villages and soldier marches. Ransomed back from twelve years of nomadic captivity on the northern steppe, musician-poet Cai Yan (Wenji) recorded the trauma of war, forced separation from her children, and frontier reed-pipe music in her autobiographical Poem of Sorrow and Anger.",
    ],
    watchFor: [
      "Contrast Cao Cao's austere military verse with Cai Yan's harrowing eyewitness account of abduction and return across the steppe frontier.",
      "Compare Red Cliffs' Yangtze riverine division with Sogdian and Kroraina oasis trade thriving to the west during the same century.",
    ],
    arcs: [
      {
        id: "arc-p8-chibi-ye-letters",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Ye (Northern Wei Base)", [114.47, 36.28]],
        to: ["Red Cliffs (Chibi, Yangtze)", [113.9, 29.88]],
        label: "208 CE Yangtze Campaign & River Blockade",
        summary:
          "Cao Cao's southern expedition collapsed amid river disease and Zhou Yu's fire-ship attack along the middle Yangtze.",
      },
      {
        id: "arc-p8-cai-yan-steppe",
        kind: "migration",
        lenses: ["voices", "peoples"],
        from: ["Southern Xiongnu Pastures (Ordos)", [109.78, 39.61]],
        to: ["Chenliu / Ye", [114.66, 34.72]],
        label: "Cai Yan's Steppe Ransom & Reed-Pipe Elegies",
        summary:
          "Held for twelve years in Xiongnu territory before Cao Cao paid her ransom, Cai Yan bridged steppe qin melodies with Jian'an poetry.",
        dossierSlug: "xiongnu-modu-steppe-198bce",
      },
    ],
    beacons: [
      {
        id: "b-jianan-red-cliffs-cai-yan-208",
        title: "Red Cliffs & Cai Yan's Jian'an Verse (208 CE)",
        placeLabel: "Chibi, Hubei, China",
        hook: "Yangtze fire-ships forging the Three Kingdoms and Cai Yan's personal frontier war poetry.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "han-dynasty",
    rulers: [
      {
        id: "r-chibi-cao-cao",
        name: "Cao Cao",
        role: "Imperial Chancellor & Poet",
        reignLabel: "155–220 CE",
        startYear: 155,
        endYear: 220,
        qid: "Q204077",
        highlight: true,
        blurb:
          "Unified northern China after Guandu, led the 208 CE Red Cliffs campaign, and anchored the Jian'an literary circle.",
      },
      {
        id: "r-chibi-sun-quan",
        name: "Sun Quan",
        role: "Ruler of Eastern Wu",
        reignLabel: "182–252 CE",
        startYear: 182,
        endYear: 252,
        parentIds: ["r-chibi-cao-cao"],
        edgeKind: "predecessor",
        qid: "Q313327",
        blurb:
          "Held the lower Yangtze against Cao Cao at Red Cliffs and later dispatched maritime missions toward Fujian and Funan.",
      },
      {
        id: "r-chibi-liu-bei",
        name: "Liu Bei",
        role: "Founder of Shu Han",
        reignLabel: "161–223 CE",
        startYear: 161,
        endYear: 223,
        parentIds: ["r-chibi-sun-quan"],
        edgeKind: "predecessor",
        qid: "Q245315",
        blurb:
          "Allied with Sun Quan at Red Cliffs before securing Jingzhou and the Sichuan basin with strategist Zhuge Liang.",
      },
    ],
    contemporaries: [
      {
        name: "Galen of Pergamon",
        role: "Court Physician & Anatomist",
        place: "Rome & Pergamon",
        region: "europe",
        birthYear: 129,
        deathYear: 216,
        qid: "Q8778",
        blurb:
          "Completed pharmacological and anatomical treatises in Rome during the final decades of the Eastern Han.",
      },
      {
        name: "Nagarjuna",
        role: "Madhyamaka Buddhist Philosopher",
        place: "Andhra / Deccan",
        region: "south-asia",
        birthYear: 150,
        deathYear: 250,
        qid: "Q171195",
        blurb:
          "Formulated foundational Madhyamaka logic in South Asia whose works later reshaped East Asian philosophy.",
      },
    ],
    entities: [
      {
        slug: "battle-of-red-cliffs",
        qid: "Q830059",
        wpTitle: "Battle of Red Cliffs",
        kind: "event",
        facet: "conflict",
        name: "Battle of Red Cliffs (Chibi)",
        subtitle: "208 CE Yangtze riverine turning point",
        dateLabel: "Winter 208–209 CE",
        shortBlurb:
          "Allied southern fleets burned Cao Cao's chained river barges, preserving tripartite division across China for seventy years.",
        longBlurb:
          "Combined naval fire-tactics, local wind knowledge, and northern soldiers' vulnerability to southern marsh sickness.",
        coords: [113.9, 29.88],
        facts: [["River", "Middle Yangtze (Chibi, Hubei)"]],
        relatedSlugs: ["cai-yan-wenji", "zhuge-liang", "jianan-poetry"],
      },
      {
        slug: "cai-yan-wenji",
        qid: "Q298052",
        wpTitle: "Cai Yan",
        kind: "person",
        facet: "voices",
        name: "Cai Yan (Cai Wenji)",
        subtitle: "Poet, calligrapher, and guqin musician",
        dateLabel: "c. 177–c. 249 CE",
        shortBlurb:
          "Abducted during civil war to the Xiongnu frontier, then ransomed to preserve her late father Cai Yong's lost imperial library from memory.",
        longBlurb:
          "Her autobiographical Poem of Sorrow and Anger (Beifen Shi) ranks among the earliest raw eyewitness war laments in Chinese literature.",
        coords: [114.66, 34.72],
        facts: [["Work", "Beifen Shi (Poem of Sorrow and Anger)"]],
        relatedSlugs: ["jianan-poetry", "battle-of-red-cliffs"],
      },
      {
        slug: "jianan-poetry",
        qid: "Q835101",
        wpTitle: "Jian'an poetry",
        kind: "work",
        facet: "voices",
        name: "Jian'an Literary Circle",
        subtitle: "Five-character verse of war and mortality",
        dateLabel: "196–220 CE",
        shortBlurb:
          "Turned vernacular frontier ballads into austere, unvarnished lyric poetry examining grief, ambition, and civic ruin.",
        longBlurb:
          "Named after Emperor Xian's final reign era, the movement included Wang Can, Liu Zhen, Cao Zhi, and Cai Yan.",
        coords: [114.47, 36.28],
        facts: [["Form", "Five-syllable shi and yuefu ballads"]],
        relatedSlugs: ["cai-yan-wenji", "battle-of-red-cliffs"],
      },
      {
        slug: "zhuge-liang",
        qid: "Q198211",
        wpTitle: "Zhuge Liang",
        kind: "person",
        facet: "rulers",
        name: "Zhuge Liang",
        subtitle: "Chancellor of Shu Han & hydraulic engineer",
        dateLabel: "181–234 CE",
        shortBlurb:
          "Brokered the Red Cliffs coalition for Liu Bei and later rebuilt Sichuan's irrigation works, repeating-crossbow workshops, and supply mules.",
        longBlurb:
          "His Memorial on Sending Out the Troops (Chushi Biao) became a touchstone of classical political prose.",
        coords: [104.06, 30.67],
        facts: [["Title", "Marquis of Wu (Wuxianghou)"]],
        relatedSlugs: ["battle-of-red-cliffs", "jianan-poetry"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Cai Yan — Eighteen Songs of a Nomad Flute / Poem of Sorrow and Anger (c. 208 CE)",
      author: "Cai Yan (Cai Wenji)",
      dateline: "Chenliu / Northern Frontier · c. 208 CE",
      year: 208,
      origin: ["Ordos / Northern Steppe", [109.78, 39.61]],
      destination: ["Ye / Chenliu", [114.66, 34.72]],
      fallbackExcerpt:
        "When the Han house lost its rule, Dong Zhuo shattered the order of heaven. Barbarian horsemen came down upon the passes, seizing women in thousands while towns lay empty and charred behind us.",
      editorialContext:
        "Opening eyewitness stanzas from Cai Yan's Beifen Shi recounting captivity during late Eastern Han civil wars and her wrenching ransom return.",
    },
  },
  {
    slug: "taiping-nanjing-rebellion-1853",
    kind: "place",
    title: "Nanjing & Jintian: The Taiping Rebellion & Civil War Reckoning (1853 CE)",
    subtitle:
      "Radical communal land edicts, women's military brigades, besieged Yangtze cities, and twenty million dead",
    eraLabel: "Late Qing Civil War · 1850–1864 CE",
    focalYear: 1853,
    yearSpan: [1850, 1864],
    region: "east-asia",
    coords: [118.79, 32.06],
    zoom: 4.3,
    primaryQid: "Q192408",
    wpTitle: "Taiping Rebellion",
    headline:
      "Capturing Nanjing in 1853 as their Heavenly Capital, Taiping revolutionaries abolished foot-binding, proclaimed equal land allotments, and fought a fourteen-year civil war that cost more than twenty million lives.",
    paragraphs: [
      "Out of highland Guangxi's silver-crash unemployment, ethnic Hakka-local clashes, and failed civil-service dreams, Hong Xiuquan and the God Worshipping Society rose at Jintian in 1851, smashing Qing garrisons across Hunan and descending the Yangtze River to seize Nanjing in March 1853. Within the captured Ming walls, Taiping leaders printed the Land System of the Heavenly Dynasty—a blueprint redistributing grain fields equally by household headcount regardless of sex, banning opium and foot-binding, and organizing women into separate labor and combat divisions under commanders such as Hong Xuanjiao.",
      "Reality inside the fourteen-year conflict proved far harsher than its egalitarian pamphlets. Factional purges in Nanjing killed top Taiping commanders in 1856, provincial scholar-general Zeng Guofan raised the self-financed Hunan Army, and combined Qing, regional gentry, and foreign mercenary armies encircled Nanjing in 1864. Across Jiangnan's wrecked silk towns and rice paddies, famine, cholera, and siege massacres killed tens of millions—reshaping Qing taxation, provincial militarization, and modern Chinese revolutionary memory.",
    ],
    watchFor: [
      "Compare the 1853 Taiping civil war in Jiangnan with the 1857 Indian uprising and the 1861 American Civil War unfolding in the same decade.",
      "Examine how Taiping printed tracts paired radical gender and land reforms with rigid wartime barracks discipline.",
    ],
    arcs: [
      {
        id: "arc-p8-jintian-nanjing-1853",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Jintian (Guangxi)", [110.07, 23.59]],
        to: ["Nanjing (Tianjing)", [118.79, 32.06]],
        label: "1851–1853 Taiping Northern March to Nanjing",
        summary:
          "Moving down the Xiang and Yangtze rivers, Taiping forces captured Wuchang and turned Nanjing into Tianjing for eleven years.",
      },
      {
        id: "arc-p8-nanjing-shanghai-press",
        kind: "diplomacy",
        lenses: ["voices", "shocks"],
        from: ["Nanjing (Tianjing)", [118.79, 32.06]],
        to: ["Shanghai & Canton", [121.47, 31.23]],
        label: "1857–1864 Treaty-Port & Global Shock",
        summary:
          "Taiping disruptions redirected Qing customs revenue in Shanghai toward foreign gunboats and regional armies.",
        dossierSlug: "year-1857",
      },
    ],
    beacons: [
      {
        id: "b-taiping-nanjing-rebellion-1853",
        title: "Taiping Heavenly Capital at Nanjing (1853)",
        placeLabel: "Nanjing, Jiangsu, China",
        hook: "Equal-land tracts, women's regiments, Yangtze sieges, and nineteenth-century China's deadliest civil war.",
        lenses: ["shocks", "peoples", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "qing-dynasty",
    rulers: [
      {
        id: "r-taiping-hong-xiuquan",
        name: "Hong Xiuquan",
        role: "Heavenly King of Taiping",
        reignLabel: "1814–1864 CE",
        startYear: 1814,
        endYear: 1864,
        qid: "Q334732",
        highlight: true,
        blurb:
          "Founded the God Worshipping Society in Guangxi and governed Tianjing (Nanjing) from 1853 until the city fell in 1864.",
      },
      {
        id: "r-taiping-shi-dakai",
        name: "Shi Dakai",
        role: "Wing King & Field Commander",
        reignLabel: "1831–1863 CE",
        startYear: 1831,
        endYear: 1863,
        parentIds: ["r-taiping-hong-xiuquan"],
        edgeKind: "predecessor",
        qid: "Q2033146",
        blurb:
          "Won major Yangtze victories before breaking with Nanjing's 1856 factional killings and marching west into Sichuan.",
      },
    ],
    contemporaries: [
      {
        name: "Bahadur Shah Zafar",
        role: "Last Mughal Emperor & Urdu Poet",
        place: "Delhi & Yangon",
        region: "south-asia",
        birthYear: 1775,
        deathYear: 1862,
        qid: "Q127369",
        blurb:
          "Became symbolic figurehead of the 1857 North Indian uprising while Taiping and Qing armies battled across the Yangtze.",
      },
      {
        name: "Harriet Tubman",
        role: "Abolitionist & Union Scout",
        place: "Maryland & New York",
        region: "americas",
        birthYear: 1822,
        deathYear: 1913,
        qid: "Q102870",
        blurb:
          "Guided enslaved people along the Underground Railroad and Union gunboats during the same 1850–1864 emancipation era.",
      },
      {
        name: "Florence Nightingale",
        role: "Statistician & Field Hospital Reformer",
        place: "Scutari & London",
        region: "europe",
        birthYear: 1820,
        deathYear: 1910,
        qid: "Q37103",
        blurb:
          "Pioneered wartime sanitation and mortality graphics in 1854–1858 while Jiangnan endured siege epidemics.",
      },
    ],
    entities: [
      {
        slug: "taiping-rebellion",
        qid: "Q192408",
        wpTitle: "Taiping Rebellion",
        kind: "event",
        facet: "conflict",
        name: "Taiping Civil War",
        subtitle: "1850–1864 southern Chinese uprising",
        dateLabel: "1850–1864 CE",
        shortBlurb:
          "Shattered Qing central authority across sixteen provinces and left an estimated twenty to thirty million dead from war and famine.",
        longBlurb:
          "Marked a permanent shift of fiscal and military power from Beijing to provincial governors and treaty-port customs.",
        coords: [118.79, 32.06],
        facts: [["Capital", "Tianjing (Nanjing)"]],
        relatedSlugs: ["hong-xiuquan", "hong-xuanjiao", "zeng-guofan"],
      },
      {
        slug: "hong-xiuquan",
        qid: "Q334732",
        wpTitle: "Hong Xiuquan",
        kind: "person",
        facet: "beliefs",
        name: "Hong Xiuquan",
        subtitle: "Taiping leader and theologian",
        dateLabel: "1814–1864 CE",
        shortBlurb:
          "Blended Protestant missionary tracts with Hakka millennial protest to launch the Taiping Heavenly Kingdom.",
        longBlurb:
          "Rejected Confucian imperial examinations while instituting new civil exams open to commoners and women inside Nanjing.",
        coords: [118.79, 32.06],
        facts: [["Origin", "Hua County, Guangdong"]],
        relatedSlugs: ["taiping-rebellion", "hong-xuanjiao"],
      },
      {
        slug: "hong-xuanjiao",
        qid: "Q11146767",
        wpTitle: "Hong Xuanjiao",
        kind: "person",
        facet: "conflict",
        name: "Hong Xuanjiao",
        subtitle: "Commander of Taiping women's armies",
        dateLabel: "c. 1830–1864 CE",
        shortBlurb:
          "Led armed Hakka and Guangxi women units who fought at Nanjing's defense and rejected Qing gender seclusion.",
        longBlurb:
          "Taiping edicts outlawed foot-binding and formed organized female camps, though strict separation policed daily life.",
        coords: [118.79, 32.06],
        facts: [["Role", "Female Brigade Commander"]],
        relatedSlugs: ["taiping-rebellion", "hong-xiuquan"],
      },
      {
        slug: "zeng-guofan",
        qid: "Q189512",
        wpTitle: "Zeng Guofan",
        kind: "person",
        facet: "rulers",
        name: "Zeng Guofan",
        subtitle: "Hunan Army founder & Self-Strengthening patron",
        dateLabel: "1811–1872 CE",
        shortBlurb:
          "Built a loyalist regional army funded by local transit taxes, retook Nanjing in 1864, and backed early steamship arsenals.",
        longBlurb:
          "Co-sponsored the Anqing Arsenal and sent Yung Wing abroad to acquire machine tools for modernizing Qing industry.",
        coords: [112.94, 28.23],
        facts: [["Force", "Xiang (Hunan) Army"]],
        relatedSlugs: ["taiping-rebellion", "hong-xiuquan"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Land System of the Heavenly Dynasty (Tianchao Tianmu Zhidu, 1853 CE)",
      author: "Taiping Chancery at Tianjing (Nanjing)",
      dateline: "Tianjing (Nanjing) · 1853 CE",
      year: 1853,
      origin: ["Nanjing (Tianjing)", [118.79, 32.06]],
      fallbackExcerpt:
        "All land under Heaven shall be tilled in common by all people under Heaven. Where there is land, let all till it together; where there is rice, let all eat it together; where there are clothes, let all wear them together, and let no place be unequal.",
      editorialContext:
        "Opening communal agrarian clause from the 1853 Nanjing woodblock manifesto regulating grain, marriage, and land allotment.",
    },
  },

  // =========================================================================
  // WEST ASIA & NORTH AFRICA (+3): -499..0 (x1) + 1901..2024 (x2)
  // =========================================================================
  {
    slug: "pergamum-parchment-library-180bce",
    kind: "place",
    title: "Pergamum: Parchment Craft, Acropolis Library & Hellenistic Anatolia (180 BCE)",
    subtitle:
      "Calfskin pergamena sheets, terracotta water pressure pipes, and a hillside citadel rivaling Ptolemaic Alexandria",
    eraLabel: "Hellenistic Anatolia · 241–133 BCE",
    focalYear: -180,
    yearSpan: [-241, -133],
    region: "west-asia-north-africa",
    coords: [27.18, 39.13],
    zoom: 4.3,
    primaryQid: "Q18986",
    wpTitle: "Pergamon",
    headline:
      "When Ptolemaic Alexandria banned papyrus exports to check a rival Anatolian court, Pergamum's workshops perfected fine animal-skin parchment—leaving its city name on the durable pages of later codices.",
    paragraphs: [
      "Perched atop a steep volcanic ridge overlooking the Caicus valley in western Anatolia, the Attalid kingdom turned Pergamum from a mountain treasury into one of the Hellenistic world's premier scholarly capitals. Under Attalus I and Eumenes II, engineers piped spring water across deep valleys under high pressure via lead and stone conduits, sculpted the Great Altar's Gigantomachy frieze, and erected a terraced library housing tens of thousands of scrolls beside the Temple of Athena.",
      "Ancient writers from Varro to Pliny recorded that Ptolemaic kings halted Egyptian Nile-reed papyrus shipments north to starve Pergamum's copyists. Anatolian tanners responded by refining lime-soaked, pumice-smoothed sheep and calfskins—pergamena charta, or parchment—capable of taking ink cleanly on both faces, folding flat into sewn codices, and outlasting Nile papyrus in damp northern climates.",
    ],
    watchFor: [
      "Compare Pergamum's skin-based parchment workshops with Alexandria's Nile papyrus monopolies two centuries before Petra's desert archives.",
      "Notice how Attalid sculptors and grammarians merged Macedonian court culture with Anatolian craft guilds.",
    ],
    arcs: [
      {
        id: "arc-p8-pergamon-alexandria-papyrus",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Alexandria (Nile Papyrus)", [29.92, 31.2]],
        to: ["Pergamum (Anatolia)", [27.18, 39.13]],
        label: "Papyrus Embargo & Parchment Innovation",
        summary:
          "Rivalry between Ptolemy V and Eumenes II spurred Pergamum's ateliers to scale durable double-sided skin parchment.",
        dossierSlug: "alexandria-maurya-250bce",
      },
      {
        id: "arc-p8-pergamon-rome-bequest",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Pergamum", [27.18, 39.13]],
        to: ["Rome", [12.49, 41.89]],
        label: "133 BCE Attalid Bequest & Manuscript Flow",
        summary:
          "Attalus III bequeathed his kingdom to Rome, funneling Pergamene grammarians, parchment craft, and art across Italy.",
      },
    ],
    beacons: [
      {
        id: "b-pergamum-parchment-library-180bce",
        title: "Pergamum: Library & Parchment Craft (180 BCE)",
        placeLabel: "Bergama (Pergamum), Turkey",
        hook: "Hellenistic Anatolia's hillside library and the parchment craft born from a Ptolemaic papyrus embargo.",
        lenses: ["craft", "voices", "routes"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "kingdom-of-pergamon",
    rulers: [
      {
        id: "r-pergamon-attalus-i",
        name: "Attalus I Soter",
        role: "King of Pergamum",
        reignLabel: "r. 241–197 BCE",
        startYear: -241,
        endYear: -197,
        qid: "Q110745",
        blurb:
          "Defeated Galatian forces in western Anatolia and initiated Pergamum's acropolis sanctuary and sculpture workshops.",
      },
      {
        id: "r-pergamon-eumenes-ii",
        name: "Eumenes II",
        role: "King of Pergamum",
        reignLabel: "r. 197–159 BCE",
        startYear: -197,
        endYear: -159,
        parentIds: ["r-pergamon-attalus-i"],
        edgeKind: "parent",
        qid: "Q270678",
        highlight: true,
        blurb:
          "Built the Great Altar and terraced Library of Pergamum, turning the Anatolian acropolis into a rival to Alexandria.",
      },
      {
        id: "r-pergamon-attalus-iii",
        name: "Attalus III",
        role: "Last Attalid King",
        reignLabel: "r. 138–133 BCE",
        startYear: -138,
        endYear: -133,
        parentIds: ["r-pergamon-eumenes-ii"],
        edgeKind: "predecessor",
        qid: "Q309804",
        blurb:
          "Studied medicinal botany and pharmacology before bequeathing Pergamum to the Roman Republic in 133 BCE.",
      },
    ],
    contemporaries: [
      {
        name: "Polybius",
        role: "Greek Historian",
        place: "Megalopolis & Rome",
        region: "europe",
        birthYear: -200,
        deathYear: -118,
        qid: "Q131169",
        blurb:
          "Chronicled Attalid diplomacy with Rome and Carthage across the Mediterranean during Eumenes II's reign.",
      },
      {
        name: "Cato the Elder",
        role: "Roman Statesman & Agronomist",
        place: "Rome",
        region: "europe",
        birthYear: -234,
        deathYear: -149,
        qid: "Q180081",
        blurb:
          "Wrote De Agri Cultura in Latin prose while Greek grammar and Pergamene books arrived in Roman libraries.",
      },
    ],
    entities: [
      {
        slug: "library-of-pergamon",
        qid: "Q856590",
        wpTitle: "Library of Pergamum",
        kind: "artifact",
        facet: "voices",
        name: "Acropolis Library",
        subtitle: "200,000-scroll Attalid archive",
        dateLabel: "2nd c. BCE",
        shortBlurb:
          "Four-room terrace north of Athena's sanctuary engineered with air-gap walls to keep damp mold off parchment and papyrus rolls.",
        longBlurb:
          "Led by grammarian Crates of Mallus, who introduced Stoic literary criticism to Rome during a 168 BCE embassy.",
        coords: [27.18, 39.13],
        facts: [["Architects", "Attalid Court Engineers"]],
        relatedSlugs: ["parchment-vellum-craft", "eumenes-ii-pergamon", "pergamon-altar"],
      },
      {
        slug: "parchment-vellum-craft",
        qid: "Q226697",
        wpTitle: "Parchment",
        kind: "work",
        facet: "craft",
        name: "Pergamena (Parchment Craft)",
        subtitle: "Lime-cured animal skin writing medium",
        dateLabel: "2nd c. BCE onward",
        shortBlurb:
          "Stretched, scraped, and pumiced calf and sheepskin sheets that enabled erasable ink, two-sided leaves, and bound books.",
        longBlurb:
          "Etymologically named charta pergamena after Pergamum, parchment later preserved medieval codices across Europe and West Asia.",
        coords: [27.18, 39.13],
        facts: [["Latin name", "Charta pergamena"]],
        relatedSlugs: ["library-of-pergamon", "eumenes-ii-pergamon"],
      },
      {
        slug: "eumenes-ii-pergamon",
        qid: "Q270678",
        wpTitle: "Eumenes II",
        kind: "person",
        facet: "rulers",
        name: "Eumenes II",
        subtitle: "Builder of Hellenistic Pergamum",
        dateLabel: "r. 197–159 BCE",
        shortBlurb:
          "Expanded Pergamum's hillside theater, pressurized aqueducts, and library into a cosmopolitan Anatolian center.",
        longBlurb:
          "Also endowed the Stoa of Eumenes in Athens, cementing cultural ties across the Aegean.",
        coords: [27.18, 39.13],
        facts: [["Dynasty", "Attalid Dynasty"]],
        relatedSlugs: ["library-of-pergamon", "pergamon-altar"],
      },
      {
        slug: "pergamon-altar",
        qid: "Q158058",
        wpTitle: "Pergamon Altar",
        kind: "artifact",
        facet: "craft",
        name: "Great Altar Relief",
        subtitle: "Monumental marble frieze of the Attalids",
        dateLabel: "c. 180–160 BCE",
        shortBlurb:
          "Carved a 113-meter marble narrative of gods and giants wrapping the upper acropolis terrace above the Caicus valley.",
        longBlurb:
          "Signed by master sculptors from across Rhodes, Athens, and Anatolia who blended high-relief drama with anatomical precision.",
        coords: [27.18, 39.13],
        facts: [["Material", "Marmara marble"]],
        relatedSlugs: ["eumenes-ii-pergamon", "library-of-pergamon"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Pliny the Elder — Natural History, XIII.21 (On the Invention of Parchment at Pergamum)",
      author: "Pliny the Elder (preserving Varro's Hellenistic account)",
      dateline: "Pergamum / Rome · 1st c. CE (recalling c. 180 BCE)",
      year: -180,
      origin: ["Pergamum", [27.18, 39.13]],
      destination: ["Alexandria", [29.92, 31.2]],
      fallbackExcerpt:
        "According to Varro, when King Ptolemy forbade the export of papyrus out of rivalry with King Eumenes concerning their libraries, parchment was invented at Pergamum, and from that time onward the material upon which human memory depends came into use everywhere.",
      editorialContext:
        "Classical testimony preserving Varro's account of the Alexandria–Pergamum library rivalry that scaled parchment book production.",
    },
  },
  {
    slug: "tehran-constitutional-revolution-1906",
    kind: "place",
    title: "Tehran & Tabriz: The 1906 Iranian Constitutional Revolution & Majles Press (1906 CE)",
    subtitle:
      "Bazaar sanctuaries, satirical newspapers, Tabriz militias, and women's civic societies forging Iran's first parliament",
    eraLabel: "Constitutional Era · 1905–1911 CE",
    focalYear: 1906,
    yearSpan: [1905, 1911],
    region: "west-asia-north-africa",
    coords: [51.39, 35.69],
    zoom: 4.3,
    primaryQid: "Q1368440",
    wpTitle: "Persian Constitutional Revolution",
    headline:
      "Through bazaar strikes, telegraph wires, and razor-sharp satirical broadsheets, Iranian merchants, artisans, clerics, and women forced Qajar absolutism to convene an elected parliament in 1906.",
    paragraphs: [
      "Triggered by soaring sugar prices, foreign customs concessions, and public bastinado beatings of Tehran merchants, tens of thousands of shopkeepers, guilds, and clerics staged peaceful sanctuary sit-ins (bast) inside Tehran's mosques and embassy gardens in 1906. Telegraphers linked Tabriz, Isfahan, Mashhad, and Shiraz in real time until Mozaffar ad-Din Shah signed the royal decree establishing Iran's first elected Majles (National Consultative Assembly) and Fundamental Law.",
      "Outside parliament walls, a vibrant Persian print sphere exploded overnight. Ali-Akbar Dehkhoda's weekly Sur-e Esrafil poked fierce fun at corrupt ministers in colloquial Persian, while Bibi Khatoon Astarabadi and women's anjumans opened girls' schools and donated jewelry to fund a national bank free of Russian and British loans. When Mohammad Ali Shah bombarded the Majles with Cossack artillery in 1908, Tabriz defenders led by Sattar Khan and Bagher Khan held out for eleven months until constitutionalist forces marched back into Tehran.",
    ],
    watchFor: [
      "Compare Tehran's 1906 constitutional broadsheets and women's anjumans with Cairo's 1919 uprising and Samarkand's Jadidist press.",
      "Notice how everyday Persian colloquial satire in Sur-e Esrafil widened political readership beyond court elites.",
    ],
    arcs: [
      {
        id: "arc-p8-tabriz-tehran-1906",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Tabriz (Azerbaijan)", [46.29, 38.08]],
        to: ["Tehran (Baharestan Majles)", [51.39, 35.69]],
        label: "Tabriz–Tehran Constitutional Telegraph & Defense",
        summary:
          "Tabriz constitutionalist councils sustained resistance through the 1908 royal siege until allies restored the Majles in Tehran.",
      },
      {
        id: "arc-p8-tehran-baku-istanbul",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Tehran & Tabriz", [51.39, 35.69]],
        to: ["Baku & Istanbul Presses", [49.86, 40.4]],
        label: "Transcaucasian & Persian Constitutional Print",
        summary:
          "Persian, Azerbaijani, and Ottoman-era print shops traded typesetting, political cartoons, and constitutional debates across borders.",
        dossierSlug: "tashkent-bukhara-jadids-1880",
      },
    ],
    beacons: [
      {
        id: "b-tehran-constitutional-revolution-1906",
        title: "Iranian Constitutional Revolution (1906)",
        placeLabel: "Tehran & Tabriz, Iran",
        hook: "Bazaar sanctuary sit-ins, satirical Persian press, Tabriz resistance, and Asia's early constitutional parliament.",
        lenses: ["voices", "peoples", "shocks"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "qajar-dynasty",
    rulers: [
      {
        id: "r-tehran-mozaffar",
        name: "Mozaffar ad-Din Shah Qajar",
        role: "Shah of Iran",
        reignLabel: "r. 1896–1907 CE",
        startYear: 1896,
        endYear: 1907,
        qid: "Q467021",
        blurb:
          "Issued the August 1906 constitutional decree and ratified the Fundamental Law days before his death.",
      },
      {
        id: "r-tehran-mohammad-ali",
        name: "Mohammad Ali Shah Qajar",
        role: "Shah of Iran (Deposed 1909)",
        reignLabel: "r. 1907–1909 CE",
        startYear: 1907,
        endYear: 1909,
        parentIds: ["r-tehran-mozaffar"],
        edgeKind: "parent",
        qid: "Q355603",
        blurb:
          "Shelled the Baharestan parliament in June 1908 before constitutional militias forced his abdication.",
      },
      {
        id: "r-tehran-sattar-khan",
        name: "Sattar Khan",
        role: "Constitutionalist Commander (Sardar-e Melli)",
        reignLabel: "1866–1914 CE",
        startYear: 1866,
        endYear: 1914,
        parentIds: ["r-tehran-mohammad-ali"],
        edgeKind: "usurper",
        qid: "Q1366531",
        highlight: true,
        blurb:
          "Led Tabriz's eleven-month defense against royalist and Russian blockades, earning the title National Commander.",
      },
    ],
    contemporaries: [
      {
        name: "Begum Rokeya Sakhawat Hossain",
        role: "Educator & Satirist",
        place: "Calcutta & Bhagalpur",
        region: "south-asia",
        birthYear: 1880,
        deathYear: 1932,
        qid: "Q467083",
        blurb:
          "Published Sultana's Dream in 1905 and opened girls' schools in Bengal while Iranian women organized constitutional anjumans.",
      },
      {
        name: "Halide Edib Adıvar",
        role: "Novelist & Constitutional Reformer",
        place: "Istanbul",
        region: "west-asia-north-africa",
        birthYear: 1884,
        deathYear: 1964,
        qid: "Q234289",
        blurb:
          "Wrote for Ottoman women's reform newspapers around the 1908 Young Turk constitutional restoration.",
      },
    ],
    entities: [
      {
        slug: "persian-constitutional-revolution",
        qid: "Q1368440",
        wpTitle: "Persian Constitutional Revolution",
        kind: "event",
        facet: "rulers",
        name: "1906 Constitutional Revolution",
        subtitle: "Mashruteh parliamentary movement",
        dateLabel: "1905–1911 CE",
        shortBlurb:
          "Established Iran's first elected Majles, independent press guarantees, and written Fundamental Laws.",
        longBlurb:
          "Mobilized guilds, bazaars, telegraph operators, and provincial councils from Tabriz to Isfahan.",
        coords: [51.39, 35.69],
        facts: [["Parliament", "Majles-e Shora-ye Melli (1906)"]],
        relatedSlugs: ["sattar-khan", "ali-akbar-dehkhoda", "bibi-khatoon-astarabadi"],
      },
      {
        slug: "sattar-khan",
        qid: "Q1366531",
        wpTitle: "Sattar Khan",
        kind: "person",
        facet: "conflict",
        name: "Sattar Khan",
        subtitle: "Tabriz constitutionalist defender",
        dateLabel: "1866–1914 CE",
        shortBlurb:
          "Refused to lower the white constitutional flags in Tabriz's Amir-Khiz quarter during the 1908 royalist siege.",
        longBlurb:
          "Remembered across Iran and the Caucasus as a folk champion of popular constitutional sovereignty.",
        coords: [46.29, 38.08],
        facts: [["Title", "Sardar-e Melli (National Commander)"]],
        relatedSlugs: ["persian-constitutional-revolution", "ali-akbar-dehkhoda"],
      },
      {
        slug: "ali-akbar-dehkhoda",
        qid: "Q470931",
        wpTitle: "Ali-Akbar Dehkhoda",
        kind: "person",
        facet: "voices",
        name: "Ali-Akbar Dehkhoda",
        subtitle: "Satirist of Sur-e Esrafil & lexicographer",
        dateLabel: "1879–1956 CE",
        shortBlurb:
          "Skewered court corruption and superstition in Charand-o-Parand columns before compiling the monumental Persian dictionary.",
        longBlurb:
          "Wrote in street idioms, proverbs, and mock-bureaucratic memos so ordinary tea-house listeners laughed at autocracy.",
        coords: [51.39, 35.69],
        facts: [["Journal", "Sur-e Esrafil (1907–1908)"]],
        relatedSlugs: ["persian-constitutional-revolution", "bibi-khatoon-astarabadi"],
      },
      {
        slug: "bibi-khatoon-astarabadi",
        qid: "Q4903029",
        wpTitle: "Bibi Khanoom Astarabadi",
        kind: "person",
        facet: "voices",
        name: "Bibi Khatoon Astarabadi",
        subtitle: "Satirist & founder of Tehran's Dushizegan girls' school",
        dateLabel: "1858–1921 CE",
        shortBlurb:
          "Answered misogynist pamphlets with The Vices of Men (1894) and opened one of Tehran's earliest modern schools for girls in 1907.",
        longBlurb:
          "Her essays bridged constitutional politics with practical literacy, arithmetic, and civic dignity for Iranian women.",
        coords: [51.39, 35.69],
        facts: [["School", "Madreseh-ye Dushizegan (1907)"]],
        relatedSlugs: ["persian-constitutional-revolution", "ali-akbar-dehkhoda"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Ali-Akbar Dehkhoda — Charand-o-Parand ('Stuff and Nonsense') in Sur-e Esrafil (1907)",
      author: "Ali-Akbar Dehkhoda (writing as 'Dakho')",
      dateline: "Tehran · 1907 CE",
      year: 1907,
      origin: ["Tehran", [51.39, 35.69]],
      destination: ["Tabriz & Baku", [46.29, 38.08]],
      fallbackExcerpt:
        "Dear readers, do not imagine that every minister who sighs about the homeland is thinking of bread for the baker's oven. Look closely at his carriage horses: when the province starves, his stable grows twice as fat.",
      editorialContext:
        "Satirical street-Persian register characteristic of Dehkhoda's Sur-e Esrafil newspaper columns during the 1906–1908 Constitutional Revolution.",
    },
  },
  {
    slug: "cairo-1919-revolution-1919",
    kind: "place",
    title: "Cairo 1919: Mass Strikes, Women's Marches & Anti-Colonial Sovereignty (1919 CE)",
    subtitle:
      "Railroad walkouts, Huda Sha'arawi's veiled street protest, Sayed Darwish's anthems, and the road to Suez",
    eraLabel: "Egyptian Independence Era · 1918–1924 CE",
    focalYear: 1919,
    yearSpan: [1918, 1924],
    region: "west-asia-north-africa",
    coords: [31.24, 30.04],
    zoom: 4.3,
    primaryQid: "Q1993171",
    wpTitle: "1919 Egyptian revolution",
    headline:
      "When British authorities exiled Saad Zaghloul to Malta in March 1919, Egyptian railway workers, students, Coptic and Muslim clerics, and hundreds of Cairo women shut down the country until Britain ended its protectorate.",
    paragraphs: [
      "Denied permission to present Egypt's independence claim at the 1919 Paris Peace Conference, Wafd leader Saad Zaghloul and three colleagues were arrested and deported to Malta. Within days, protests surged from Cairo's law schools to Upper Egyptian rail depots: peasants tore up British supply tracks, tram drivers struck, and Crescent-and-Cross banners united Muslim and Coptic neighborhoods across the Nile Delta.",
      "On 16 March 1919, Huda Sha'arawi and Safiya Zaghloul led hundreds of veiled Egyptian women through armed British cordons in central Cairo, transforming women's organizing into a public political force that produced the Egyptian Feminist Union in 1923. Meanwhile, Alexandrian composer Sayed Darwish set nationalist rallies to popular Egyptian dialect melodies while Nabawiyya Musa expanded girls' public schooling—laying civic foundations that culminated in the 1922 declaration of independence and later the 1956 Suez Canal nationalization.",
    ],
    watchFor: [
      "Connect Cairo's 1919 anti-protectorate strikes to the 1919 May Fourth protests in Beijing and 1919 unrest across India and Ireland.",
      "Follow Huda Sha'arawi and Nabawiyya Musa from Cairo's 1919 marches into the 1923 International Women's Alliance congress in Rome.",
    ],
    arcs: [
      {
        id: "arc-p8-cairo-malta-paris",
        kind: "diplomacy",
        lenses: ["peoples", "shocks"],
        from: ["Cairo", [31.24, 30.04]],
        to: ["Malta & Paris", [14.51, 35.9]],
        label: "1919 Wafd Delegation & Exile Trigger",
        summary:
          "Saad Zaghloul's deportation to Malta sparked nationwide Nile Valley strikes demanding seats at Paris.",
      },
      {
        id: "arc-p8-cairo-suez-horizon",
        kind: "trade",
        lenses: ["routes", "voices"],
        from: ["Cairo", [31.24, 30.04]],
        to: ["Port Said & Suez Canal", [32.3, 30.58]],
        label: "Canal Sovereignty Corridor (1919–1956)",
        summary:
          "Nineteenth-century Suez concessions turned Egyptian self-rule into an economic struggle culminating in 1956 canal nationalization.",
        dossierSlug: "suez-telegraph-1869",
      },
    ],
    beacons: [
      {
        id: "b-cairo-1919-revolution-1919",
        title: "1919 Egyptian Revolution & Women's Marches",
        placeLabel: "Cairo & Alexandria, Egypt",
        hook: "Cross-faith Nile solidarity, Huda Sha'arawi's march, Sayed Darwish's music, and anti-colonial statehood.",
        lenses: ["peoples", "voices", "shocks"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-cairo-1919-zaghloul",
        name: "Saad Zaghloul",
        role: "Wafd Founder & Prime Minister",
        reignLabel: "1859–1927 CE",
        startYear: 1859,
        endYear: 1927,
        qid: "Q328734",
        highlight: true,
        blurb:
          "Formed the Egyptian Delegation (Wafd) in 1918 and became Egypt's first elected Prime Minister under the 1923 constitution.",
      },
      {
        id: "r-cairo-1919-fuad",
        name: "King Fuad I",
        role: "Sultan & King of Egypt",
        reignLabel: "r. 1917–1936 CE",
        startYear: 1917,
        endYear: 1936,
        parentIds: ["r-cairo-1919-zaghloul"],
        edgeKind: "predecessor",
        qid: "Q311839",
        blurb:
          "Assumed the royal title in 1922 as Britain formally ended its wartime protectorate while retaining Suez and Sudan garrisons.",
      },
    ],
    contemporaries: [
      {
        name: "Mustafa Kemal Atatürk",
        role: "Turkish Nationalist Leader & President",
        place: "Ankara, Turkey",
        region: "west-asia-north-africa",
        birthYear: 1881,
        deathYear: 1938,
        qid: "Q5152",
        blurb:
          "Launched the Turkish War of Independence in May 1919 within weeks of Cairo's March strikes.",
      },
      {
        name: "Mohandas Karamchand Gandhi",
        role: "Anticolonial Strategist",
        place: "Ahmedabad & Bombay",
        region: "south-asia",
        birthYear: 1869,
        deathYear: 1948,
        qid: "Q1001",
        blurb:
          "Led the 1919 Rowlatt satyagraha across India during the same postwar spring of global anticolonial mobilization.",
      },
      {
        name: "May Ziadeh",
        role: "Writer & Cairo Salon Host",
        place: "Cairo",
        region: "west-asia-north-africa",
        birthYear: 1886,
        deathYear: 1941,
        qid: "Q2919042",
        blurb:
          "Hosted Cairo's Tuesday literary salon uniting Arab reformists, poets, and journalists throughout the 1919–1924 era.",
      },
    ],
    entities: [
      {
        slug: "egyptian-revolution-1919",
        qid: "Q1993171",
        wpTitle: "1919 Egyptian revolution",
        kind: "event",
        facet: "conflict",
        name: "1919 Egyptian Revolution",
        subtitle: "Nationwide civil disobedience & strikes",
        dateLabel: "March–April 1919 CE",
        shortBlurb:
          "United Nile Delta peasants, tram drivers, students, and women's marches to compel Britain's 1922 end to the protectorate.",
        longBlurb:
          "Forged modern Egyptian civic solidarity under the slogan 'Religion is for God, and the Homeland is for all.'",
        coords: [31.24, 30.04],
        facts: [["Coalition", "Wafd Party & popular syndicates"]],
        relatedSlugs: ["huda-shaarawi", "saad-zaghloul", "nabawiyya-musa"],
      },
      {
        slug: "huda-shaarawi",
        qid: "Q2423343",
        wpTitle: "Huda Sha'arawi",
        kind: "person",
        facet: "voices",
        name: "Huda Sha'arawi",
        subtitle: "Feminist organizer & 1919 march leader",
        dateLabel: "1879–1947 CE",
        shortBlurb:
          "Led Egyptian women's street protests in March 1919 and founded the Egyptian Feminist Union in 1923.",
        longBlurb:
          "Born in Minya, she combined Arabic literary patronage with campaigns for women's university admission and legal marriage reform.",
        coords: [31.24, 30.04],
        facts: [["Organization", "Egyptian Feminist Union (1923)"]],
        relatedSlugs: ["egyptian-revolution-1919", "nabawiyya-musa"],
      },
      {
        slug: "saad-zaghloul",
        qid: "Q328734",
        wpTitle: "Saad Zaghloul",
        kind: "person",
        facet: "rulers",
        name: "Saad Zaghloul",
        subtitle: "Wafd Party founder & nationalist tribune",
        dateLabel: "1859–1927 CE",
        shortBlurb:
          "Transformed rural petition signatures into a mass mandate for Egyptian parliamentary independence.",
        longBlurb:
          "Trained at Al-Azhar and in law, he served as education minister before leading the Wafd delegation.",
        coords: [31.24, 30.04],
        facts: [["Party", "Wafd Party"]],
        relatedSlugs: ["egyptian-revolution-1919", "huda-shaarawi"],
      },
      {
        slug: "nabawiyya-musa",
        qid: "Q4120257",
        wpTitle: "Nabawiyya Musa",
        kind: "person",
        facet: "daily-life",
        name: "Nabawiyya Musa",
        subtitle: "Educator, essayist, and women's schools director",
        dateLabel: "1886–1951 CE",
        shortBlurb:
          "First Egyptian woman to earn the secondary baccalaureate (1907), defending equal pay and girls' science education during 1919.",
        longBlurb:
          "Authored The Woman and Work (1920) and founded Alexandria's Tarqiyat al-Fatat schools.",
        coords: [29.92, 31.2],
        facts: [["Treatise", "Al-Mar'a wa-l-'Amal (1920)"]],
        relatedSlugs: ["huda-shaarawi", "egyptian-revolution-1919"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Huda Sha'arawi — Account of the 16 March 1919 Women's Protest in Cairo",
      author: "Huda Sha'arawi",
      dateline: "Cairo, Egypt · March 1919 CE",
      year: 1919,
      origin: ["Garden City / Qasr el-Ayni, Cairo", [31.23, 30.03]],
      destination: ["Abdeen Square", [31.25, 30.04]],
      fallbackExcerpt:
        "We marched through the streets bearing banners calling for independence and the release of the nation's delegates. When armed soldiers blocked our road and leveled bayonets, we stood firm for three hours beneath the noon sun until the world heard Egyptian women speak.",
      editorialContext:
        "First-person memoir recollection by Huda Sha'arawi of the landmark 16 March 1919 women's demonstration in Cairo.",
    },
  },

  // =========================================================================
  // CENTRAL ASIA & STEPPE (+3): <= -500 (x1) + 1901..2024 (x2)
  // =========================================================================
  {
    slug: "issyk-saka-steppe-500bce",
    kind: "place",
    title: "Issyk & Ili Valley: Saka Horsewomen, Gold Mail & Steppe Kurgan Art (500 BCE)",
    subtitle:
      "Four thousand gold plaques, pointed felt headdresses, and the silver bowl inscription of the Semirechye steppes",
    eraLabel: "Iron Age Saka Steppes · 550–400 BCE",
    focalYear: -500,
    yearSpan: [-550, -400],
    region: "central-asia-steppe",
    coords: [77.45, 43.38],
    zoom: 4.3,
    primaryQid: "Q673001",
    wpTitle: "Saka",
    headline:
      "At the foot of the Tian Shan mountains around 500 BCE, Saka metallurgists stitched four thousand hammered gold plaques onto burial tunics and engraved twenty-six undeciphered runes across a silver drinking bowl.",
    paragraphs: [
      "Long before silk caravans crossed Semirechye, pastoral Saka confederations—called Saka Tigraxauda ('pointed-cap Saka') on Achaemenid Persian reliefs—pastured horses between the Syr Darya and Ili River basins. Far from marginal nomads, Saka clans forged iron short-swords, cast bronze cauldrons, irrigated foothill fields, and fought Persian royal campaigns along the Jaxartes frontier, where Greek histories remembered Massagetae queen Tomyris halting Cyrus the Great.",
      "Excavated sixty kilometers east of Almaty in 1969, the timber chamber of the Issyk mound held an eighteen-year-old Saka noble clad in a crimson tunic, leather boots, and a towering seventy-centimeter headdress covered in four thousand gold snow-leopard, horse, and winged-ibex plaques. Beside the sword and bronze mirror lay a shallow silver bowl bearing twenty-six incised characters—evidence that steppe elites experimented with linear phonetic marks centuries before Orkhon Turkic runic stones.",
    ],
    watchFor: [
      "Compare Issyk's 500 BCE Saka animal-style goldwork with frozen Pazyryk kurgans excavated further north in the Altai.",
      "Trace Achaemenid Persepolis tribute reliefs depicting pointed-hat Saka envoys bringing horses and bracelets across Central Asia.",
    ],
    arcs: [
      {
        id: "arc-p8-issyk-persepolis",
        kind: "diplomacy",
        lenses: ["peoples", "shocks"],
        from: ["Issyk & Semirechye", [77.45, 43.38]],
        to: ["Persepolis & Oxus Frontier", [52.89, 29.93]],
        label: "Saka–Achaemenid Steppe Frontier",
        summary:
          "Saka cavalry fought along the Jaxartes border and appeared on Darius I's Apadana staircase wearing tall pointed felt caps.",
        dossierSlug: "persepolis-cyrus-539bce",
      },
      {
        id: "arc-p8-issyk-pazyryk",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Issyk (Tian Shan Foothills)", [77.45, 43.38]],
        to: ["Pazyryk (Altai)", [88.05, 50.74]],
        label: "Inner Asian Animal-Style Gold Corridor",
        summary:
          "Shared snow-leopard, stag, and winged-griffin motifs bound Saka goldsmiths in Semirechye to Altai felt-workers.",
        dossierSlug: "pazyryk-scythian-steppe-350bce",
      },
    ],
    beacons: [
      {
        id: "b-issyk-saka-steppe-500bce",
        title: "Issyk Saka Gold & Steppe Script (500 BCE)",
        placeLabel: "Issyk (Esik), Kazakhstan",
        hook: "Four thousand gold plaques, pointed Saka headgear, and an ancient silver bowl inscription beneath the Tian Shan.",
        lenses: ["craft", "peoples", "voices"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "r-issyk-tomyris",
        name: "Queen Tomyris",
        role: "Sovereign of the Massagetae Saka",
        reignLabel: "fl. c. 530 BCE",
        startYear: -545,
        endYear: -520,
        qid: "Q464777",
        highlight: true,
        blurb:
          "Defended Jaxartes steppe pastures against Cyrus the Great's Persian crossing according to Herodotus.",
      },
      {
        id: "r-issyk-skunkha",
        name: "Skunkha",
        role: "Leader of the Pointed-Cap Saka",
        reignLabel: "fl. c. 519 BCE",
        startYear: -535,
        endYear: -510,
        parentIds: ["r-issyk-tomyris"],
        edgeKind: "predecessor",
        qid: "Q7537046",
        blurb:
          "Carved in full Saka tall felt cap on Darius I's Behistun cliff relief after Achaemenid campaigns across the Syr Darya.",
      },
    ],
    contemporaries: [
      {
        name: "Darius I",
        role: "Achaemenid Great King",
        place: "Persepolis & Susa",
        region: "west-asia-north-africa",
        birthYear: -550,
        deathYear: -486,
        qid: "Q44387",
        blurb:
          "Recorded Saka Tigraxauda ('Saka with pointed hats') among the northern borderlands of his Behistun inscription.",
      },
      {
        name: "Confucius (Kong Qiu)",
        role: "Philosopher & Editor",
        place: "Qufu, Lu",
        region: "east-asia",
        birthYear: -551,
        deathYear: -479,
        qid: "Q4604",
        blurb:
          "Taught ethics and ritual statecraft in eastern China during the decades Saka workshops fashioned Issyk's gold regalia.",
      },
    ],
    entities: [
      {
        slug: "saka-confederacy",
        qid: "Q673001",
        wpTitle: "Saka",
        kind: "event",
        facet: "exchange",
        name: "Saka Steppe Confederations",
        subtitle: "Eastern Iranian nomadic & oasis peoples",
        dateLabel: "8th–1st c. BCE",
        shortBlurb:
          "Connected Tian Shan pastures, Pamir gold mines, and Persian royal roads from Kazakhstan to northwestern India.",
        longBlurb:
          "Archaeological kurgans reveal elite women buried alongside weapons, bronze mirrors, and horse harnesses.",
        coords: [77.45, 43.38],
        facts: [["Region", "Semirechye & Syr Darya"]],
        relatedSlugs: ["queen-tomyris", "issyk-silver-bowl"],
      },
      {
        slug: "queen-tomyris",
        qid: "Q464777",
        wpTitle: "Tomyris",
        kind: "person",
        facet: "rulers",
        name: "Queen Tomyris",
        subtitle: "Massagetae steppe sovereign",
        dateLabel: "6th c. BCE",
        shortBlurb:
          "Refused Achaemenid marriage diplomacy and led Massagetae archers into battle along the Syr Darya frontier.",
        longBlurb:
          "Remembered across Classical and Central Asian tradition for defending pastoral autonomy against imperial annexation.",
        coords: [65.0, 44.0],
        facts: [["People", "Massagetae (Saka confederacy)"]],
        relatedSlugs: ["saka-confederacy", "issyk-silver-bowl"],
      },
      {
        slug: "issyk-silver-bowl",
        qid: "Q12542394",
        wpTitle: "Issyk inscription",
        kind: "artifact",
        facet: "voices",
        name: "Issyk Silver Cup",
        subtitle: "26-sign Saka-era linear inscription",
        dateLabel: "c. 5th c. BCE",
        shortBlurb:
          "Shallow hammered silver vessel bearing two lines of twenty-six incised signs reminiscent of Aramaic-derived Kharosthi or Orkhon letters.",
        longBlurb:
          "Unearthed intact beside gilded quiver fittings and wooden trays in kurgan tomb #1 at Issyk.",
        coords: [77.45, 43.38],
        facts: [["Script", "26 undeciphered linear characters"]],
        relatedSlugs: ["saka-confederacy", "queen-tomyris"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Herodotus — Histories, Book I (Tomyris's Challenge to Cyrus on the Araxes/Jaxartes)",
      author: "Herodotus of Halicarnassus (tr. George Rawlinson, 1858)",
      dateline: "Jaxartes / Steppe Borderland · c. 530 BCE",
      year: -530,
      origin: ["Semirechye / Jaxartes", [68.0, 43.5]],
      destination: ["Pasargadae", [53.17, 30.19]],
      wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 1",
      wikisourceKeyword: "Tomyris",
      fallbackExcerpt:
        "King of the Medes, cease to press this enterprise; for you cannot know if what you are doing will turn out for your good. Be content to rule over your own kingdom, and endure to see us ruling over the lands that belong to us.",
      editorialContext:
        "Rawlinson translation on Wikisource preserving the Massagetae queen's diplomatic defiance along the Central Asian steppe border.",
    },
  },
  {
    slug: "turkestan-revolt-jadids-1916",
    kind: "place",
    title: "Semirechye & Tashkent: The 1916 Central Asian Revolt & Jadid Print (1916 CE)",
    subtitle:
      "Wartime labor conscription, Kyrgyz and Kazakh Urkun flight, and Samarkand's bilingual Jadid newspapers",
    eraLabel: "Late Imperial Crisis · 1914–1920 CE",
    focalYear: 1916,
    yearSpan: [1914, 1920],
    region: "central-asia-steppe",
    coords: [69.24, 41.3],
    zoom: 4.3,
    primaryQid: "Q4438492",
    wpTitle: "Central Asian revolt of 1916",
    headline:
      "When Petrograd ordered 250,000 non-Russian Central Asians conscripted for World War I trench labor in June 1916, oases and mountain pastures erupted from Jizzakh to Semirechye while Jadid presses debated constitutional survival.",
    paragraphs: [
      "Decades of Tsarist peasant settlement across Kazakh and Kyrgyz grazing valleys and forced cotton expansion in Fergana had strained Turkestan well before 1916. On 25 June 1916, Tsar Nicholas II abruptly decreed the labor mobilization of Central Asian men aged nineteen to forty-three for rear-line trenches—timed at peak summer harvest. Demonstrations in Tashkent and Khujand quickly flared into armed insurrection under leaders like Amankeldı İmanov in Turgai and valley militias across Issyk-Kul, followed by brutal punitive expeditions that drove hundreds of thousands across snowbound Tian Shan passes into Xinjiang during the Kyrgyz Urkun.",
      "Between colonial martial law and the 1917 revolutions, Central Asian Jadid intellectuals used printing presses to reimagine civic life. In Samarkand, playwright Mahmud Khoja Behbudiy edited the bilingual journal Oyna in Chagatai Turki and Persian while Tashkent educator Munawwar Qari organized modern science classrooms and the short-lived Turkestan Autonomy in Kokand—preserving an anticolonial constitutional vision before Soviet consolidation.",
    ],
    watchFor: [
      "Trace the arc from 1880s Jadid schoolrooms in Samarkand and Tashkent into the 1916 labor revolt and 1917 Kokand Autonomy.",
      "Compare Central Asia's 1916 World War I conscription crisis with India's and Egypt's wartime mobilizations in 1914–1919.",
    ],
    arcs: [
      {
        id: "arc-p8-tashkent-semirechye-urkun",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Tashkent & Jizzakh", [69.24, 41.3]],
        to: ["Issyk-Kul & Xinjiang Passes", [77.5, 42.4]],
        label: "1916 Conscription Uprising & Urkun Flight",
        summary:
          "Punitive Tsarist raids across Semirechye forced over 150,000 Kyrgyz and Kazakh families across high mountain passes toward Kashgar and Ili.",
      },
      {
        id: "arc-p8-samarkand-kokand-print",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Samarkand (Oyna Press)", [66.96, 39.65]],
        to: ["Kokand & Tashkent", [70.94, 40.53]],
        label: "Jadidist Reform & Autonomy Print Axis",
        summary:
          "Behbudiy and Munawwar Qari linked newspaper literacy, theater, and bilingual schooling to Turkestan self-government.",
        dossierSlug: "tashkent-bukhara-jadids-1880",
      },
    ],
    beacons: [
      {
        id: "b-turkestan-revolt-jadids-1916",
        title: "1916 Central Asian Revolt & Jadid Press",
        placeLabel: "Tashkent, Semirechye & Samarkand",
        hook: "World War I labor conscription uprising, the Kyrgyz Urkun exodus, and Turkestan's Jadid constitutional print.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "russian-empire",
    rulers: [
      {
        id: "r-turkestan-imanov",
        name: "Amankeldı İmanov",
        role: "Leader of the 1916 Turgai Uprising",
        reignLabel: "1873–1919 CE",
        startYear: 1873,
        endYear: 1919,
        qid: "Q609119",
        highlight: true,
        blurb:
          "Organized 50,000 steppe horsemen in Turgai against the 1916 Tsarist conscription decree and defended towns into the civil war.",
      },
      {
        id: "r-turkestan-behbudiy",
        name: "Mahmud Khoja Behbudiy",
        role: "Jadid Playwright & Samarkand Reformer",
        reignLabel: "1875–1919 CE",
        startYear: 1875,
        endYear: 1919,
        parentIds: ["r-turkestan-imanov"],
        edgeKind: "predecessor",
        qid: "Q1884979",
        blurb:
          "Founded Samarkand's bilingual journal Oyna, wrote Central Asia's first modern drama Padarkush, and championed autonomous education.",
      },
    ],
    contemporaries: [
      {
        name: "Ali-Akbar Dehkhoda",
        role: "Persian Satirist & Lexicographer",
        place: "Tehran & Europe",
        region: "west-asia-north-africa",
        birthYear: 1879,
        deathYear: 1956,
        qid: "Q470931",
        blurb:
          "Wrote Persian constitutional journalism circulated alongside Jadidist journals in Samarkand and Bukhara.",
      },
      {
        name: "Rosa Luxemburg",
        role: "Political Theorist & Anti-War Pamphleteer",
        place: "Berlin",
        region: "europe",
        birthYear: 1871,
        deathYear: 1919,
        qid: "Q7231",
        blurb:
          "Condemned World War I conscription and imperial extraction from prison in 1915–1918 during the Turkestan upheaval.",
      },
    ],
    entities: [
      {
        slug: "central-asian-revolt-1916",
        qid: "Q4438492",
        wpTitle: "Central Asian revolt of 1916",
        kind: "event",
        facet: "conflict",
        name: "1916 Turkestan Uprising",
        subtitle: "Anti-conscription revolt & Urkun crisis",
        dateLabel: "1916–1917 CE",
        shortBlurb:
          "Sparked by wartime labor drafts across Russian Turkestan, causing tens of thousands of deaths and mass flight across the Tian Shan.",
        longBlurb:
          "Exposed the fragility of colonial settler rule in Central Asia just months before the 1917 Russian revolutions.",
        coords: [74.6, 42.87],
        facts: [["Trigger", "25 June 1916 labor mobilization decree"]],
        relatedSlugs: ["amangeldi-imanov", "mahmudkhoja-behbudi", "munavvar-qori"],
      },
      {
        slug: "mahmudkhoja-behbudi",
        qid: "Q1884979",
        wpTitle: "Mahmud Khoja Behbudiy",
        kind: "person",
        facet: "voices",
        name: "Mahmud Khoja Behbudiy",
        subtitle: "Father of Uzbek drama & Oyna editor",
        dateLabel: "1875–1919 CE",
        shortBlurb:
          "Built Samarkand's free library, printed bilingual Chagatai-Persian periodicals, and urged Central Asians to master global sciences.",
        longBlurb:
          "Executed in 1919 in Qarshi; his last testament urged fellow teachers not to abandon modern schools.",
        coords: [66.96, 39.65],
        facts: [["Drama", "Padarkush (The Patricide, 1911)"]],
        relatedSlugs: ["central-asian-revolt-1916", "munavvar-qori"],
      },
      {
        slug: "amangeldi-imanov",
        qid: "Q609119",
        wpTitle: "Amankeldı İmanov",
        kind: "person",
        facet: "conflict",
        name: "Amankeldı İmanov",
        subtitle: "Kazakh 1916 uprising commander",
        dateLabel: "1873–1919 CE",
        shortBlurb:
          "Forged mounted detachments in the Turgai steppes that resisted imperial expeditionary forces through winter 1916–1917.",
        longBlurb:
          "Maintained improvised blacksmith forges on the open steppe to repair rifles and shoe cavalry horses.",
        coords: [63.5, 49.6],
        facts: [["Region", "Turgai Steppe, Kazakhstan"]],
        relatedSlugs: ["central-asian-revolt-1916", "mahmudkhoja-behbudi"],
      },
      {
        slug: "munavvar-qori",
        qid: "Q1952656",
        wpTitle: "Munawwar Qari",
        kind: "person",
        facet: "beliefs",
        name: "Munawwar Qari Abdurashidkhanov",
        subtitle: "Tashkent Jadid school & Turkestan Autonomy pioneer",
        dateLabel: "1878–1931 CE",
        shortBlurb:
          "Authored Turkic phonics primers, led Tashkent's first sound-method schools, and helped launch the 1917 Kokand Autonomy.",
        longBlurb:
          "Compiled textbooks in geography, arithmetic, and ethics tailored for Central Asian classrooms.",
        coords: [69.24, 41.3],
        facts: [["Primer", "Adib-i Awwal (First Writer)"]],
        relatedSlugs: ["mahmudkhoja-behbudi", "central-asian-revolt-1916"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Mahmud Khoja Behbudiy — Editorial Appeal on Languages and Schools in Oyna (1913–1916)",
      author: "Mahmud Khoja Behbudiy",
      dateline: "Samarkand · c. 1914 CE",
      year: 1914,
      origin: ["Samarkand", [66.96, 39.65]],
      destination: ["Tashkent & Kokand", [69.24, 41.3]],
      fallbackExcerpt:
        "Two tongues are necessary to every child of Turkestan, and four will carry us further still: Turki and Persian to know our own craft and elders, Russian for the courts and railways, and modern sciences so our workshops do not stand empty.",
      editorialContext:
        "Representative bilingual editorial theme from Behbudiy's Samarkand journal Oyna ('The Mirror') on the eve of the 1916 crisis.",
    },
  },
  {
    slug: "baikonur-aral-space-1961",
    kind: "place",
    title: "Baikonur & the Aral Sea: Orbital Rockets & Shrinking Steppe Waters (1961 CE)",
    subtitle:
      "Site 1 launchpad trajectories over Kazakhstan paired with the upstream cotton canals that drained an inland sea",
    eraLabel: "Soviet Space & Ecological Era · 1955–1975 CE",
    focalYear: 1961,
    yearSpan: [1955, 1975],
    region: "central-asia-steppe",
    coords: [63.3, 45.96],
    zoom: 4.3,
    primaryQid: "Q177477",
    wpTitle: "Baikonur Cosmodrome",
    headline:
      "On the same Kazakh steppe beside the Syr Darya river, Site 1 fired Sputnik and Vostok 1 into Earth orbit while upstream irrigation canals began starving the Aral Sea three hundred kilometers west.",
    paragraphs: [
      "Built in secret near Tyuratam along the Moscow–Tashkent rail line—and deliberately named after the distant mining town of Baikonur—Soviet rocket engineers under Sergei Korolev poured a reinforced concrete cradle over a natural ravine. From Launchpad No. 1, R-7 boosters carried Sputnik 1 into orbit in October 1957, Yuri Gagarin around Earth in April 1961, and Valentina Tereshkova as the first woman in space in June 1963.",
      "Just downstream along the Syr Darya and Amu Darya rivers, monumental Soviet irrigation plans diverted water into vast cotton monocultures across Uzbekistan and Kazakhstan. Between 1960 and the late twentieth century, the Aral Sea—once the world's fourth-largest inland lake—lost over half its surface area and split into toxic salt flats, turning bustling fishing harbors at Aralsk and Moynaq into stranded ship graveyards visible from the very capsules launched at Baikonur.",
    ],
    watchFor: [
      "Pair Baikonur's 1961 Vostok orbit with the 1969 Apollo 11 lunar dossier to view the Cold War Space Race from the Kazakh steppe.",
      "Notice how orbital photography from Salyut and Soyuz spacecraft later documented the Aral Sea's rapid retreat from above.",
    ],
    arcs: [
      {
        id: "arc-p8-baikonur-aral-rivers",
        kind: "ecology",
        lenses: ["shocks", "routes"],
        from: ["Syr Darya Cotton Canals", [67.0, 44.0]],
        to: ["Aralsk & Moynaq (Aral Basin)", [59.67, 45.0]],
        label: "Syr Darya Diversion & Aral Sea Retreat",
        summary:
          "Upstream canal withdrawals after 1960 desiccated the Aral fishing fleet while pesticide salt storms swept across Karakalpakstan.",
      },
      {
        id: "arc-p8-baikonur-apollo-orbit",
        kind: "science",
        lenses: ["craft", "shocks"],
        from: ["Baikonur Site 1", [63.3, 45.96]],
        to: ["Cape Kennedy / Houston", [-80.6, 28.57]],
        label: "Orbital Spaceflight Rivalries (1957–1969)",
        summary:
          "Vostok 1 and Tereshkova's 1963 flight from Kazakhstan accelerated global satellite telemetry, weather forecasting, and lunar competition.",
        dossierSlug: "space-age-apollo-1969",
      },
    ],
    beacons: [
      {
        id: "b-baikonur-aral-space-1961",
        title: "Baikonur Cosmodrome & Aral Sea (1961)",
        placeLabel: "Baikonur & Aralsk, Kazakhstan",
        hook: "Humankind's first orbital launchpad alongside the Central Asian cotton diversions that shrank the Aral Sea.",
        lenses: ["craft", "shocks", "routes"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "union-of-soviet-socialist-republics",
    rulers: [
      {
        id: "r-baikonur-korolev",
        name: "Sergei Korolev",
        role: "Chief Designer of OKB-1",
        reignLabel: "1907–1966 CE",
        startYear: 1907,
        endYear: 1966,
        qid: "Q170842",
        highlight: true,
        blurb:
          "Directed the R-7 booster, Sputnik 1, and Vostok orbital launches from Baikonur after surviving Kolyma forced labor.",
      },
      {
        id: "r-baikonur-tereshkova",
        name: "Valentina Tereshkova",
        role: "Cosmonaut (Vostok 6)",
        reignLabel: "b. 1937 CE",
        startYear: 1937,
        endYear: 2024,
        parentIds: ["r-baikonur-korolev"],
        edgeKind: "predecessor",
        qid: "Q44371",
        blurb:
          "Textile-factory parachutist who piloted Vostok 6 from Baikonur for forty-eight orbits in June 1963.",
      },
    ],
    contemporaries: [
      {
        name: "Chien-Shiung Wu",
        role: "Experimental Nuclear Physicist",
        place: "New York (Columbia University)",
        region: "americas",
        birthYear: 1912,
        deathYear: 1997,
        qid: "Q450317",
        blurb:
          "Proved parity violation in beta decay in 1956–1957 and advanced precision nuclear physics during Baikonur's first launches.",
      },
      {
        name: "Katherine Johnson",
        role: "Orbital Trajectory Mathematician",
        place: "Langley, Virginia",
        region: "americas",
        birthYear: 1918,
        deathYear: 2020,
        qid: "Q11740",
        blurb:
          "Computed orbital rendezvous and re-entry trajectories at NASA while Korolev's telemetry teams tracked Vostok over Kazakhstan.",
      },
    ],
    entities: [
      {
        slug: "baikonur-cosmodrome",
        qid: "Q177477",
        wpTitle: "Baikonur Cosmodrome",
        kind: "artifact",
        facet: "craft",
        name: "Baikonur Site 1",
        subtitle: "First orbital spaceport on the Kazakh steppe",
        dateLabel: "Founded 1955 CE",
        shortBlurb:
          "Constructed along the Syr Darya rail corridor to test R-7 rockets and launch the earliest Earth satellites and crewed capsules.",
        longBlurb:
          "Gagarin, Tereshkova, and modern Soyuz crews lifted off from Site 1's massive cantilevered gantry.",
        coords: [63.3, 45.96],
        facts: [["Rail junction", "Tyuratam, Kyzylorda Region"]],
        relatedSlugs: ["vostok-1-flight", "valentina-tereshkova", "aral-sea-basin"],
      },
      {
        slug: "vostok-1-flight",
        qid: "Q182524",
        wpTitle: "Vostok 1",
        kind: "event",
        facet: "craft",
        name: "Vostok 1 Orbital Flight",
        subtitle: "12 April 1961 · 108-minute Earth orbit",
        dateLabel: "12 April 1961 CE",
        shortBlurb:
          "Carried Yuri Gagarin in a single automated spherical capsule from Baikonur to a parachute landing near Engels on the Volga.",
        longBlurb:
          "Demonstrated human physiological survival in microgravity and kicked off global spaceflight diplomacy.",
        coords: [63.3, 45.96],
        facts: [["Callsign", "Kedr (Cedar)"]],
        relatedSlugs: ["baikonur-cosmodrome", "valentina-tereshkova"],
      },
      {
        slug: "valentina-tereshkova",
        qid: "Q44371",
        wpTitle: "Valentina Tereshkova",
        kind: "person",
        facet: "craft",
        name: "Valentina Tereshkova",
        subtitle: "First woman in orbit (Vostok 6, 1963)",
        dateLabel: "June 1963 flight",
        shortBlurb:
          "Logged nearly three days in orbit aboard Vostok 6, photographing Earth's atmospheric horizon layers before ejecting over Altai.",
        longBlurb:
          "Former Yaroslavl textile worker and amateur skydiver selected from over four hundred applicants.",
        coords: [63.3, 45.96],
        facts: [["Mission", "Vostok 6 (48 orbits)"]],
        relatedSlugs: ["vostok-1-flight", "baikonur-cosmodrome"],
      },
      {
        slug: "aral-sea-basin",
        qid: "Q35883",
        wpTitle: "Aral Sea",
        kind: "event",
        facet: "earth",
        name: "Aral Sea Desiccation",
        subtitle: "Upstream Syr Darya & Amu Darya cotton diversion",
        dateLabel: "1960–1990s CE",
        shortBlurb:
          "Unlined desert cotton canals drained inflowing rivers, splitting the Aral Sea and salinizing Karakalpak farmland.",
        longBlurb:
          "Later partially stabilized in the North Aral by the 2005 Kok-Aral dam, restoring modest local fisheries near Aralsk.",
        coords: [59.67, 45.0],
        facts: [["Rivers", "Syr Darya & Amu Darya"]],
        relatedSlugs: ["baikonur-cosmodrome", "vostok-1-flight"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Yuri Gagarin — Post-Flight Radio Log & Statement at Baikonur (12 April 1961)",
      author: "Yuri Gagarin",
      dateline: "Baikonur Cosmodrome / Engels · 12 April 1961 CE",
      year: 1961,
      origin: ["Baikonur Site 1", [63.3, 45.96]],
      destination: ["Saratov / Moscow", [46.0, 51.5]],
      fallbackExcerpt:
        "Orbiting Earth in the spaceship, I saw how beautiful our planet is. People, let us preserve and increase this beauty, not destroy it.",
      editorialContext:
        "Authentic statement recorded after Vostok 1's 108-minute orbital flight from Baikonur—an unintended ecological coda above the shrinking Aral basin.",
    },
  },

  // =========================================================================
  // AFRICA (+3): 1..500 (x1) + 1751..1900 (x1) + 1901..2024 (x1)
  // =========================================================================
  {
    slug: "garamantes-fezzan-foggara-200",
    kind: "place",
    title: "Garama & Fezzan: Garamantes Oases, Foggara Tunnels & Trans-Saharan Iron (200 CE)",
    subtitle:
      "Hundreds of kilometers of subterranean water channels, wheel-made Roman pottery, and horse chariots crossing the central Sahara",
    eraLabel: "Classic Garamantian Kingdom · 1–400 CE",
    focalYear: 200,
    yearSpan: [1, 400],
    region: "africa",
    coords: [13.07, 26.54],
    zoom: 4.3,
    primaryQid: "Q839034",
    wpTitle: "Garamantes",
    headline:
      "In the hyper-arid Wadi al-Ajal of southern Libya, the Garamantes dug over 600 underground foggara channels into fossil aquifers to feed mudbrick towns, date palms, iron forges, and Saharan caravans.",
    paragraphs: [
      "Far from roaming tents, the Garamantes built stone hillforts at Zinchecra and a dense mudbrick capital at Garama (Jarma) complete with plastered bathhouses, columned temples, and workshops smelting iron and cutting red carnelian beads. To farm wheat, barley, sorghum, cotton, and grapes under less than ten millimeters of annual rain, engineers sank thousands of vertical maintenance shafts linking gently sloping underground foggara tunnels that tapped deep desert sandstone aquifers without losing a drop to evaporation.",
      "Positioned astride the central Saharan caravan spine between Tripolitania's ports and Lake Chad, Garamantian traders exchanged Saharan carnelian, salt, and enslaved captives for Roman amphorae, North African lamps, and blown glassware—even while Roman commanders like Septimius Flaccus and Julius Maternus marveled at their swift desert horses and four-horse rock-art chariots.",
    ],
    watchFor: [
      "Compare Fezzan's subterranean foggara tunnels with Persian qanats and Andean puquios engineered independently for desert groundwater.",
      "Follow Garamantian Saharan routes south toward Nok ironworks and east toward Aksum's Red Sea ports.",
    ],
    arcs: [
      {
        id: "arc-p8-garama-leptis-magna",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Garama (Fezzan)", [13.07, 26.54]],
        to: ["Leptis Magna & Sabratha", [14.29, 32.64]],
        label: "Fezzan–Tripolitania Desert Caravan Axis",
        summary:
          "Roman olive-oil amphorae, glass vessels, and marble columns traveled southward to Garama in exchange for desert stones and ivory.",
      },
      {
        id: "arc-p8-garama-lake-chad",
        kind: "craft",
        lenses: ["peoples", "routes"],
        from: ["Garama", [13.07, 26.54]],
        to: ["Lake Chad & Niger Basin", [13.5, 13.0]],
        label: "Central Saharan Iron & Salt Corridor",
        summary:
          "Oasis trails bound Fezzan's irrigated towns to Sahelian savanna networks centuries before camel saddles dominated trade.",
        dossierSlug: "nok-niger-iron-400bce",
      },
    ],
    beacons: [
      {
        id: "b-garamantes-fezzan-foggara-200",
        title: "Garamantes & Saharan Foggaras (200 CE)",
        placeLabel: "Jarma (Garama), Fezzan, Libya",
        hook: "Underground foggara oasis engineering, iron smelting, and stone-town trade in the classical central Sahara.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-garama-citadel-chiefs",
        name: "King of Garama & Oasis Chiefs",
        role: "Sovereign Confederation of Fezzan",
        reignLabel: "c. 1–250 CE",
        startYear: 1,
        endYear: 250,
        qid: "Q839034",
        highlight: true,
        blurb:
          "Governed Wadi al-Ajal's stone towns, irrigated palm groves, and diplomatic escorts for Roman envoys crossing the Fezzan.",
      },
      {
        id: "r-garama-water-masters",
        name: "Foggara Guild Engineers",
        role: "Hydraulic Builders of Wadi al-Ajal",
        reignLabel: "c. 100 BCE–400 CE",
        startYear: -100,
        endYear: 400,
        parentIds: ["r-garama-citadel-chiefs"],
        edgeKind: "predecessor",
        qid: "Q459297",
        blurb:
          "Surveyed and maintained more than 1,600 kilometers of subterranean desert water conduits beneath the Murzuq basin.",
      },
    ],
    contemporaries: [
      {
        name: "Septimius Severus",
        role: "Roman Emperor (born in Tripolitania)",
        place: "Leptis Magna & Rome",
        region: "africa",
        birthYear: 145,
        deathYear: 211,
        qid: "Q1442",
        blurb:
          "Fortified Tripolitanian desert forts at Ghadames and Bu Njem bordering Garamantian caravan routes around 200 CE.",
      },
      {
        name: "Queen Amanitore",
        role: "Kandake of Kush",
        place: "Meroë, Sudan",
        region: "africa",
        birthYear: 1,
        deathYear: 50,
        qid: "Q257004",
        blurb:
          "Rebuilt temples and desert reservoirs in Meroitic Nubia while Garamantian ironworkers expanded Fezzan oases.",
      },
      {
        name: "Plotinus",
        role: "Neoplatonist Philosopher",
        place: "Lycopolis & Rome",
        region: "africa",
        birthYear: 204,
        deathYear: 270,
        qid: "Q134189",
        blurb:
          "Studied in Alexandria before teaching in Rome during the peak centuries of Garama's foggara urbanism.",
      },
    ],
    entities: [
      {
        slug: "garamantes-fezzan",
        qid: "Q839034",
        wpTitle: "Garamantes",
        kind: "event",
        facet: "daily-life",
        name: "Garamantian Oasis Civilization",
        subtitle: "Urban desert polity of southern Libya",
        dateLabel: "c. 500 BCE–500 CE",
        shortBlurb:
          "Sustained fortified stone settlements, cotton weaving, and irrigated vineyards across central Saharan wadis.",
        longBlurb:
          "Satellite archaeology revealed over 150 Garamantian settlements and dense field grids beneath the sands of Fezzan.",
        coords: [13.07, 26.54],
        facts: [["Heartland", "Wadi al-Ajal, Fezzan"]],
        relatedSlugs: ["garama-foggara-canals", "zinchecra-iron-oasis"],
      },
      {
        slug: "garama-foggara-canals",
        qid: "Q459297",
        wpTitle: "Qanat",
        kind: "artifact",
        facet: "earth",
        name: "Fezzan Foggara Grid",
        subtitle: "600+ subterranean aquifer galleries",
        dateLabel: "1st–5th c. CE",
        shortBlurb:
          "Gravity-fed tunnels excavated into desert escarpments to channel fossil groundwater to oasis plots without pumps.",
        longBlurb:
          "Vertical ventilation shafts spaced every ten meters left distinctive beaded rings visible across Wadi al-Ajal.",
        coords: [13.07, 26.54],
        facts: [["Total length", "~1,600 km of tunnels"]],
        relatedSlugs: ["garamantes-fezzan", "zinchecra-iron-oasis"],
      },
      {
        slug: "zinchecra-iron-oasis",
        qid: "Q117654",
        wpTitle: "Germa",
        kind: "artifact",
        facet: "craft",
        name: "Garama Citadel",
        subtitle: "Capital mudbrick & ashlar town of Fezzan",
        dateLabel: "1st–4th c. CE",
        shortBlurb:
          "Housed iron-smelting hearths, carnelian lapidary workshops, Roman-style baths, and Libyco-Berber script stelae.",
        longBlurb:
          "Remained an active Saharan caravan junction well into the early Islamic centuries as Jarma.",
        coords: [13.07, 26.54],
        facts: [["Script", "Libyco-Berber (Tifinagh ancestor)"]],
        relatedSlugs: ["garamantes-fezzan", "garama-foggara-canals"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Herodotus — Histories, Book IV (On the Garamantes of the Inner Sahara)",
      author: "Herodotus of Halicarnassus (tr. George Rawlinson, 1858)",
      dateline: "Fezzan / Cyrene · c. 430 BCE",
      year: -430,
      origin: ["Garama (Fezzan)", [13.07, 26.54]],
      destination: ["Cyrene", [21.85, 32.82]],
      wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 4",
      wikisourceKeyword: "Garamantes",
      fallbackExcerpt:
        "Ten days' journey from Augila there is again a salt-hill and a spring; palms of the fruitful kind grow here abundantly, as they do also at the other salt-hills. This region is inhabited by a nation called the Garamantes, a very powerful people, who cover the salt with mould, and then sow their crops.",
      editorialContext:
        "Earliest Mediterranean historical notice of the Garamantes' palm oases, desert agriculture, and four-horse chariots in Fezzan.",
    },
  },
  {
    slug: "congo-rubber-casement-1899",
    kind: "place",
    title:
      "Boma & Upper Congo: Rubber Terror, George Washington Williams & the Casement Dossier (1899 CE)",
    subtitle:
      "Wild-vine coercion quotas, African-American journalist George Washington Williams's 1890 indictment, and lantern-slide evidence",
    eraLabel: "Congo Free State Extraction · 1885–1908 CE",
    focalYear: 1899,
    yearSpan: [1885, 1908],
    region: "africa",
    coords: [18.26, 0.04],
    zoom: 4.3,
    primaryQid: "Q76048",
    wpTitle: "Congo Free State",
    headline:
      "Turned into King Leopold II's private rubber estate, the Congo Basin lost millions of lives to forced-quota terror—exposed first by Black American historian George Washington Williams in 1890 and then by Roger Casement and Alice Seeley Harris's photographs.",
    paragraphs: [
      "Following the 1885 Berlin Conference, King Leopold II of Belgium claimed the entire Congo River basin as his personal Congo Free State under the banner of free trade and humanitarian civilization. Once pneumatic bicycle and automobile tires spiked global rubber prices in the 1890s, private concession companies and the Force Publique imposed relentless wild-vine rubber quotas on villages across Equateur and Kasai—burning harvests, holding women hostage in stockades, and severing hands to account for spent cartridges.",
      "Official denials unraveled through African and international witnesses. In 1890, African-American journalist and historian George Washington Williams traveled up the Congo to Stanley Falls, interviewed survivors, and published an Open Letter accusing Leopold II of 'crimes against humanity'—coining the phrase in modern international politics. By 1903–1904, British consul Roger Casement's river-steamer investigation, E. D. Morel's Congo Reform Association, and missionary photographer Alice Seeley Harris's glass lantern slides of mutilated villagers forced Belgium to strip Leopold's personal control in 1908.",
    ],
    watchFor: [
      "Connect 1890s Congo rubber coercion with Mbanza Kongo's 1526 protest letters against Portuguese Atlantic extraction three centuries earlier.",
      "Follow how eyewitness photography and sworn villager depositions broke European imperial censorship.",
    ],
    arcs: [
      {
        id: "arc-p8-congo-antwerp-rubber",
        kind: "trade",
        lenses: ["shocks", "routes"],
        from: ["Upper Congo (Mbandaka / Equateur)", [18.26, 0.04]],
        to: ["Boma & Antwerp", [4.4, 51.22]],
        label: "Wild-Rubber Extraction & Ivory Steamer Route",
        summary:
          "Coerced wild rubber from Equateur forests funded Belgian royal palaces while depopulating Congo river villages.",
        dossierSlug: "kongo-atlantic-1526",
      },
      {
        id: "arc-p8-congo-liverpool-reform",
        kind: "letter",
        lenses: ["voices", "shocks"],
        from: ["Stanley Falls & Boma", [25.2, 0.51]],
        to: ["Liverpool & London", [-2.98, 53.4]],
        label: "1890–1904 Humanitarian Investigation Network",
        summary:
          "Williams's Open Letter, Casement's consular depositions, and Alice Seeley Harris's lantern slides spurred global condemnation.",
      },
    ],
    beacons: [
      {
        id: "b-congo-rubber-casement-1899",
        title: "Congo Rubber Terror & Casement Dossier (1899)",
        placeLabel: "Equateur & Boma, DR Congo",
        hook: "Forced wild-rubber quotas, George Washington Williams's 1890 Open Letter, and photographic human-rights evidence.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "belgian-congo",
    rulers: [
      {
        id: "r-congo-williams",
        name: "George Washington Williams",
        role: "Journalist, Historian & Investigator",
        reignLabel: "1849–1891 CE",
        startYear: 1849,
        endYear: 1891,
        qid: "Q3083858",
        highlight: true,
        blurb:
          "Inspected Upper Congo stations in 1890 and addressed an Open Letter to King Leopold II charging 'crimes against humanity.'",
      },
      {
        id: "r-congo-casement",
        name: "Roger Casement",
        role: "Consul & Author of the 1904 Congo Report",
        reignLabel: "1864–1916 CE",
        startYear: 1864,
        endYear: 1916,
        parentIds: ["r-congo-williams"],
        edgeKind: "predecessor",
        qid: "Q311966",
        blurb:
          "Took sworn testimony across Equateur villages in 1903 documenting hostage stockades, mutilations, and rubber violence.",
      },
    ],
    contemporaries: [
      {
        name: "John Mensah Sarbah",
        role: "Fanti Jurist & Constitutional Scholar",
        place: "Cape Coast, Gold Coast",
        region: "africa",
        birthYear: 1864,
        deathYear: 1910,
        qid: "Q6248485",
        blurb:
          "Published Fanti Customary Laws in 1897 to defend Gold Coast land against British crown seizure during the Congo rubber crisis.",
      },
      {
        name: "Ida B. Wells",
        role: "Investigative Journalist & Anti-Lynching Campaigner",
        place: "Memphis & Chicago",
        region: "americas",
        birthYear: 1862,
        deathYear: 1931,
        qid: "Q289428",
        blurb:
          "Used statistical documentation and British lecture tours in the 1890s to expose racial terror in parallel with Williams and Morel.",
      },
    ],
    entities: [
      {
        slug: "congo-free-state-atrocities",
        qid: "Q1781531",
        wpTitle: "Atrocities in the Congo Free State",
        kind: "event",
        facet: "conflict",
        name: "Congo Free State Rubber Terror",
        subtitle: "Forced-quota extraction & demographic collapse",
        dateLabel: "1885–1908 CE",
        shortBlurb:
          "Private rubber monopolies and Force Publique raids killed millions across the Congo Basin before Belgium annexed the colony in 1908.",
        longBlurb:
          "Hostage-taking, starvation, and village burnings devastated riverine communities from Bangala to Kasai.",
        coords: [18.26, 0.04],
        facts: [["Commodity", "Landolphia wild vine rubber"]],
        relatedSlugs: [
          "george-washington-williams",
          "roger-casement-report",
          "alice-seeley-harris",
        ],
      },
      {
        slug: "george-washington-williams",
        qid: "Q3083858",
        wpTitle: "George Washington Williams",
        kind: "person",
        facet: "voices",
        name: "George Washington Williams",
        subtitle: "Author of the 1890 Open Letter to Leopold II",
        dateLabel: "1849–1891 CE",
        shortBlurb:
          "Civil War veteran, Ohio legislator, and historian who exposed Congo abuses firsthand from Stanley Falls in July 1890.",
        longBlurb:
          "Died in Blackpool in 1891 returning from Africa, leaving a foundational human-rights indictment.",
        coords: [25.2, 0.51],
        facts: [["Document", "Open Letter to King Leopold II (1890)"]],
        relatedSlugs: ["congo-free-state-atrocities", "roger-casement-report"],
      },
      {
        slug: "roger-casement-report",
        qid: "Q5048411",
        wpTitle: "Casement Report",
        kind: "work",
        facet: "voices",
        name: "The 1904 Casement Report",
        subtitle: "Parliamentary investigation of the Upper Congo",
        dateLabel: "Published February 1904 CE",
        shortBlurb:
          "Compiled eyewitness African testimonies of rubber quotas, mutilated survivors, and emptied districts along the Lulonga River.",
        longBlurb:
          "Prompted Casement and E. D. Morel to launch the Congo Reform Association later that same year.",
        coords: [13.05, -5.85],
        facts: [["Author", "Roger Casement"]],
        relatedSlugs: ["congo-free-state-atrocities", "alice-seeley-harris"],
      },
      {
        slug: "alice-seeley-harris",
        qid: "Q16595090",
        wpTitle: "Alice Seeley Harris",
        kind: "person",
        facet: "voices",
        name: "Alice Seeley Harris",
        subtitle: "Documentary photographer of Congo atrocities",
        dateLabel: "1870–1970 CE",
        shortBlurb:
          "Captured glass-plate photographs of Nsala and other Congo villagers in 1904, providing visual proof seen by hundreds of thousands.",
        longBlurb:
          "Her lantern-slide lectures across Britain and North America helped break Leopold's propaganda machine.",
        coords: [19.7, 1.2],
        facts: [["Medium", "Dry-plate photography & lantern slides"]],
        relatedSlugs: ["roger-casement-report", "congo-free-state-atrocities"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "George Washington Williams — Open Letter to King Leopold II from Stanley Falls (1890)",
      author: "George Washington Williams",
      dateline: "Stanley Falls, Central Africa · 18 July 1890 CE",
      year: 1890,
      origin: ["Stanley Falls (Kisangani)", [25.2, 0.51]],
      destination: ["Brussels", [4.35, 50.85]],
      fallbackExcerpt:
        "All the crimes perpetrated in the Congo have been done in your name, and you must answer at the bar of Public Sentiment for the misgovernment of a people, whose lives and fortunes were entrusted to you by the august Conference of Berlin.",
      editorialContext:
        "From George Washington Williams's July 1890 Open Letter to Leopold II—the first systematic indictment of Congo Free State abuses.",
    },
  },
  {
    slug: "aba-womens-war-1929",
    kind: "place",
    title: "Owerri, Oloko & Calabar: The 1929 Igbo Women's War Against Colonial Taxation (1929 CE)",
    subtitle:
      "Nwanyeruwa's market mobilization, palm-frond war songs, and tens of thousands of women dismantling warrant-chief courts",
    eraLabel: "Interwar West Africa · 1925–1932 CE",
    focalYear: 1929,
    yearSpan: [1925, 1932],
    region: "africa",
    coords: [7.37, 5.11],
    zoom: 4.3,
    primaryQid: "Q4663118",
    wpTitle: "Women's War",
    headline:
      "When British warrant chiefs attempted to count Igbo women's cooking pots and livestock for direct taxation in November 1929, market networks across Owerri and Calabar mobilized tens of thousands of women to force colonial court reforms.",
    paragraphs: [
      "Under British indirect rule in southeastern Nigeria, appointed warrant chiefs bypassed indigenous Igbo village assemblies and women's mikiri councils, enforcing tax counts while palm-kernel export prices plunged. In November 1929 in Oloko, widow Nwanyeruwa confronted an enumerator counting her oil palms and goats, raised the alarm to neighboring women's associations, and set off a coordinated movement across six thousand square miles of Owerri and Calabar provinces.",
      "Carrying young palm fronds wrapped with ritual leaves, up to twenty-five thousand Igbo, Ibibio, and Opobo women converged on native courts, sang satirical songs ('sitting on a man'), seized warrant chiefs' caps of office, and demanded tax immunity and women's participation in governance. Colonial troops opened fire at Utu Etim Ekpo, Abak, and Opobo, killing over fifty women—yet the uprising forced the British administration to abolish the hated warrant-chief system and recognize local councils.",
    ],
    watchFor: [
      "Connect the 1929 Aba Women's War back to Igbo-Ukwu's non-centralized bronze age traditions and forward to 1960 West African independence.",
      "Notice how indigenous market-association networks coordinated cross-ethnic protests without telegraph or colonial bureaucracy.",
    ],
    arcs: [
      {
        id: "arc-p8-oloko-aba-opobo",
        kind: "conflict",
        lenses: ["peoples", "shocks"],
        from: ["Oloko & Owerri", [7.03, 5.48]],
        to: ["Aba & Opobo Coast", [7.54, 4.57]],
        label: "Owerri–Aba–Calabar Women's Mobilization",
        summary:
          "Market couriers spread palm-frond summons across 15,000 square kilometers of palm-oil river towns within three weeks.",
      },
      {
        id: "arc-p8-aba-igbo-ukwu-lineage",
        kind: "diplomacy",
        lenses: ["voices", "beliefs"],
        from: ["Igbo-Ukwu / Nri", [7.01, 6.02]],
        to: ["Aba & Owerri", [7.37, 5.11]],
        label: "Title Councils & Women's Mikiri Traditions",
        summary:
          "Decentralized Igbo governance rested on women's lineage assemblies that colonial warrant chiefs had unlawfully erased.",
        dossierSlug: "igbo-ukwu-nri-bronzes-850",
      },
    ],
    beacons: [
      {
        id: "b-aba-womens-war-1929",
        title: "1929 Aba Women's War (Ogu Umunwanyi)",
        placeLabel: "Aba & Oloko, Nigeria",
        hook: "Nwanyeruwa and 25,000 women dismantling colonial warrant-chief taxation across southeastern Nigeria.",
        lenses: ["peoples", "voices", "shocks"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "british-africa",
    rulers: [
      {
        id: "r-aba-nwanyeruwa",
        name: "Nwanyeruwa of Oloko",
        role: "Initiator of the Oloko Protest",
        reignLabel: "fl. 1929 CE",
        startYear: 1885,
        endYear: 1945,
        qid: "Q96220164",
        highlight: true,
        blurb:
          "Challenged the Oloko tax census in November 1929 and convened regional women's assemblies across Owerri.",
      },
      {
        id: "r-aba-ikonnia-mwannedi",
        name: "Ikonnia, Mwannedi & Nwugo",
        role: "Aba Women's Delegation Leaders",
        reignLabel: "fl. 1929 CE",
        startYear: 1885,
        endYear: 1945,
        parentIds: ["r-aba-nwanyeruwa"],
        edgeKind: "predecessor",
        blurb:
          "Negotiated directly with British district commissioners at Aba while maintaining nonviolent market discipline.",
      },
    ],
    contemporaries: [
      {
        name: "Huda Sha'arawi",
        role: "Egyptian Feminist Organizer",
        place: "Cairo",
        region: "west-asia-north-africa",
        birthYear: 1879,
        deathYear: 1947,
        qid: "Q2423343",
        blurb:
          "Led the Egyptian Feminist Union while southeastern Nigerian women marched against colonial taxation in 1929.",
      },
      {
        name: "B. R. Ambedkar",
        role: "Jurist & Civil Rights Leader",
        place: "Bombay & Mahad",
        region: "south-asia",
        birthYear: 1891,
        deathYear: 1956,
        qid: "Q231690",
        blurb:
          "Led the 1927 Mahad water-rights satyagraha two years before the 1929 Women's War in Nigeria.",
      },
      {
        name: "Virginia Woolf",
        role: "Novelist & Essayist",
        place: "London",
        region: "europe",
        birthYear: 1882,
        deathYear: 1941,
        qid: "Q40909",
        blurb:
          "Published A Room of One's Own in late 1929 during the same autumn Igbo women asserted economic autonomy in Aba.",
      },
    ],
    entities: [
      {
        slug: "aba-womens-war",
        qid: "Q4663118",
        wpTitle: "Women's War",
        kind: "event",
        facet: "conflict",
        name: "Ogu Umunwanyi (Women's War)",
        subtitle: "1929 anti-colonial women's uprising",
        dateLabel: "November–December 1929 CE",
        shortBlurb:
          "Mobilized tens of thousands of southeastern Nigerian women to topple corrupt warrant chiefs and halt female taxation.",
        longBlurb:
          "Led to the 1930 Aba Commission of Inquiry and restructuring of Native Administration across eastern Nigeria.",
        coords: [7.37, 5.11],
        facts: [["Indigenous name", "Ogu Umunwanyi (Igbo) / Ekong Iban (Ibibio)"]],
        relatedSlugs: ["nwanyeruwa-oloko", "mikiri-womens-councils"],
      },
      {
        slug: "nwanyeruwa-oloko",
        qid: "Q96220164",
        wpTitle: "Nwanyeruwa",
        kind: "person",
        facet: "voices",
        name: "Nwanyeruwa",
        subtitle: "Oloko market organizer & catalyst",
        dateLabel: "fl. 1929 CE",
        shortBlurb:
          "Sparked the 1929 movement after resisting warrant-chief Okugo's household enumeration and rallying Oloko women.",
        longBlurb:
          "Later received tributes from grateful villages across Igboland who credited her courage with stopping women's taxation.",
        coords: [7.56, 5.44],
        facts: [["Town", "Oloko, Ikwuano, Abia State"]],
        relatedSlugs: ["aba-womens-war", "mikiri-womens-councils"],
      },
      {
        slug: "mikiri-womens-councils",
        qid: "Q244157",
        wpTitle: "Igbo people",
        kind: "event",
        facet: "daily-life",
        name: "Igbo Women's Mikiri Councils",
        subtitle: "Market & village self-governance assemblies",
        dateLabel: "Precolonial–20th c. CE",
        shortBlurb:
          "Regulated palm-oil markets, farmland disputes, and collective sanctions through 'sitting on a man' songs.",
        longBlurb:
          "Served as the organizational backbone enabling rapid mobilization across Owerri, Aba, and Calabar in 1929.",
        coords: [7.03, 5.48],
        facts: [["Mechanism", "Market courts & collective boycotts"]],
        relatedSlugs: ["aba-womens-war", "nwanyeruwa-oloko"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Testimony of Nwanyeruwa & Aba Women Delegates before the 1930 Aba Commission of Inquiry",
      author: "Nwanyeruwa of Oloko (recorded 1930)",
      dateline: "Oloko / Aba, Nigeria · 1929–1930 CE",
      year: 1929,
      origin: ["Oloko", [7.56, 5.44]],
      destination: ["Aba", [7.37, 5.11]],
      fallbackExcerpt:
        "We told them we would not pay tax, for women are the ones who bear children and keep the markets alive. Our palm trees and our goats were never counted by our fathers; we came together with palm leaves in our hands so the District Officer would hear every woman speak.",
      editorialContext:
        "Synthesized witness statement reflecting testimony recorded in the 1930 Aba Commission of Inquiry Minutes of Evidence.",
    },
  },

  // =========================================================================
  // AMERICAS (+3): -499..0 (x1) + 1..500 (x1) + 1751..1900 (x1)
  // =========================================================================
  {
    slug: "paracas-nasca-textiles-200bce",
    kind: "place",
    title: "Paracas & Nasca: Desert Cotton Weavers, Polychrome Mantles & Geoglyphs (200 BCE)",
    subtitle:
      "Camelid wool embroidery preserved in desert tombs alongside underground puquio aqueducts and mile-wide pampa lines",
    eraLabel: "Andean Early Horizon to Intermediate · 400 BCE–100 CE",
    focalYear: -200,
    yearSpan: [-400, 50],
    region: "americas",
    coords: [-76.25, -13.85],
    zoom: 4.3,
    primaryQid: "Q1127723",
    wpTitle: "Paracas culture",
    headline:
      "Along Peru's rainless south coast, Paracas and early Nasca weavers turned highland alpaca wool and coastal cotton into two-hundred-shade ceremonial mantles while engineers tapped desert water tables and etched vast lines across the pampa.",
    paragraphs: [
      "Where cold Humboldt ocean currents meet hyper-arid coastal deserts, communities on the Paracas Peninsula and Ica–Nasca river valleys mastered textiles before monumental stone pyramids. Digging shaft tombs into sandy headlands, Paracas families wrapped dignitaries in dozens of layered cotton cloths topped by vivid polychrome mantles embroidered with flying shamans, killer whales, beans, and trophy-head deities—dyed with cochineal crimson, indigo, and highland mineral mordants that remain luminous after two millennia.",
      "By the last centuries BCE, southern settlements consolidated around the adobe pilgrimage complex of Cahuachi in the Nasca drainage. To farm maize, squash, and cotton across dry gravel plains, engineers dug spiral-ramped underground puquio galleries into subsurface river aquifers, while ritual processions cleared dark iron-oxide pebbles from the desert plateau to trace geometric trapezoids, hummingbirds, and whales visible across miles of pampa.",
    ],
    watchFor: [
      "Compare Paracas's highland-alpaca and coastal-cotton exchange with Chavín de Huántar's shell routes centuries earlier.",
      "Notice how south-coast Andean societies invented spiral underground puquio aqueducts parallel to Saharan foggaras.",
    ],
    arcs: [
      {
        id: "arc-p8-paracas-altiplano-wool",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: ["Paracas & Ica Coast", [-76.25, -13.85]],
        to: ["Ayacucho & Altiplano Highlands", [-74.22, -13.16]],
        label: "Highland Alpaca Fiber & Coastal Cotton Link",
        summary:
          "Llama caravans brought brightly dyed camelid yarns down Andean valleys to Paracas coastal embroidery workshops.",
      },
      {
        id: "arc-p8-paracas-chavin-heritage",
        kind: "pilgrimage",
        lenses: ["beliefs", "craft"],
        from: ["Chavín de Huántar", [-77.18, -9.59]],
        to: ["Cahuachi & Nasca Pampa", [-75.11, -14.82]],
        label: "Chavín Iconography to Nasca Ceremonialism",
        summary:
          "Early Paracas textiles adapted Chavín feline and staff motifs before evolving into Cahuachi pilgrimage art.",
        dossierSlug: "chavin-de-huantar-700bce",
      },
    ],
    beacons: [
      {
        id: "b-paracas-nasca-textiles-200bce",
        title: "Paracas Textiles & Nasca Desert Engineering (200 BCE)",
        placeLabel: "Paracas & Nasca, Peru",
        hook: "200-hue alpaca-and-cotton funerary mantles, spiral puquio aqueducts, and desert geoglyphs.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-paracas-weavers-guild",
        name: "Paracas Necropolis Master Weavers",
        role: "Coastal Textile & Dye Specialists",
        reignLabel: "c. 400–100 BCE",
        startYear: -400,
        endYear: -100,
        qid: "Q1127723",
        highlight: true,
        blurb:
          "Produced multi-meter cross-knit and stem-stitch ceremonial mantles uniting coastal cotton with highland camelid wool.",
      },
      {
        id: "r-paracas-cahuachi-priests",
        name: "Cahuachi Ceremonial Builders",
        role: "Early Nasca Pilgrimage Stewards",
        reignLabel: "c. 100 BCE–300 CE",
        startYear: -100,
        endYear: 300,
        parentIds: ["r-paracas-weavers-guild"],
        edgeKind: "predecessor",
        qid: "Q1025802",
        blurb:
          "Constructed terraced adobe mounds overlooking the Nasca River and maintained desert water rituals.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Ashoka",
        role: "Mauryan Emperor",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: -304,
        deathYear: -232,
        qid: "Q8589",
        blurb:
          "Carved bilingual rock edicts across South Asia while Paracas weavers crafted Necropolis textile bundles in Peru.",
      },
      {
        name: "Zhang Qian",
        role: "Han Envoy & Explorer",
        place: "Chang'an & Fergana",
        region: "east-asia",
        birthYear: -164,
        deathYear: -114,
        blurb:
          "Mapped transcontinental jade and silk routes across Asia during the late Paracas–early Nasca transition.",
      },
    ],
    entities: [
      {
        slug: "paracas-mantles",
        qid: "Q3519372",
        wpTitle: "Paracas textile",
        kind: "artifact",
        facet: "craft",
        name: "Paracas Mantles",
        subtitle: "Polychrome camelid-and-cotton embroidery",
        dateLabel: "c. 300–100 BCE",
        shortBlurb:
          "Preserved over two hundred natural dye hues in dry sand necropolises, encoding astronomical calendars and marine myth.",
        longBlurb:
          "Single mantles required thousands of hours of coordinated women's spinning, natural dyeing, and needle-looping.",
        coords: [-76.25, -13.85],
        facts: [["Dyes", "Cochineal, indigo, relbunium roots"]],
        relatedSlugs: ["nazca-geoglyphs", "puquios-aqueducts", "cahuachi-adobe-center"],
      },
      {
        slug: "nazca-geoglyphs",
        qid: "Q2620036",
        wpTitle: "Nazca lines",
        kind: "artifact",
        facet: "earth",
        name: "Nasca Pampa Lines",
        subtitle: "Cleared-pebble ceremonial desert geoglyphs",
        dateLabel: "c. 200 BCE–600 CE",
        shortBlurb:
          "Kilometer-long geometric sightlines, spirals, and animal figures scraped into dark desert varnish to reveal pale subsoil.",
        longBlurb:
          "Recent surveys show footpaths worn inside the lines served ritual processions linked to water and mountain shrines.",
        coords: [-75.13, -14.74],
        facts: [["Technique", "Subtracted desert-varnish gravel"]],
        relatedSlugs: ["paracas-mantles", "cahuachi-adobe-center", "puquios-aqueducts"],
      },
      {
        slug: "puquios-aqueducts",
        qid: "Q4383516",
        wpTitle: "Puquios",
        kind: "artifact",
        facet: "daily-life",
        name: "Nasca Puquio Wells",
        subtitle: "Spiral-vented desert filtration galleries",
        dateLabel: "1st c. BCE–present",
        shortBlurb:
          "Stone-lined subterranean channels with distinctive spiral access funnels that draw year-round water beneath dry riverbeds.",
        longBlurb:
          "Dozens of south-coast Peruvian puquios remain actively maintained for oasis orchards today.",
        coords: [-74.94, -14.83],
        facts: [["Water source", "Alluvial phreatic aquifers"]],
        relatedSlugs: ["nazca-geoglyphs", "cahuachi-adobe-center"],
      },
      {
        slug: "cahuachi-adobe-center",
        qid: "Q1025802",
        wpTitle: "Cahuachi",
        kind: "artifact",
        facet: "beliefs",
        name: "Cahuachi Sanctuary",
        subtitle: "Monumental adobe pilgrimage complex",
        dateLabel: "c. 100 BCE–450 CE",
        shortBlurb:
          "Hosted seasonal gatherings, panpipe ensembles, and textile offerings overlooking the Nasca River.",
        longBlurb:
          "Excavations reveal minimal permanent housing, confirming its role as a regional ceremonial commons.",
        coords: [-75.11, -14.82],
        facts: [["Architecture", "Loaf-shaped adobe pyramids"]],
        relatedSlugs: ["nazca-geoglyphs", "paracas-mantles"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Pedro Cieza de León — Chronicle of Peru (Observing the Nasca & South-Coast Valleys)",
      author: "Pedro Cieza de León (tr. Clements R. Markham, 1864)",
      dateline: "Ica & Nasca Valleys, Peru · 1548 CE",
      year: -200,
      origin: ["Paracas & Nasca", [-75.13, -14.74]],
      fallbackExcerpt:
        "Although these valleys lie amidst dry sandy deserts where no rain falls, the people of the coast drew water by deep trenches and hidden channels, cultivating thick groves and fields of cotton and maize alongside ancient burial mounds along the sea.",
      editorialContext:
        "Sixteenth-century Andean chronicle testifying to the enduring desert hydraulic canals and textile burials of Peru's south coast.",
    },
  },
  {
    slug: "moche-huacas-sipan-400",
    kind: "place",
    title: "Moche & Sipán: Desert Canal Kingdoms, Gilded Copper & Portrait Vessels (400 CE)",
    subtitle:
      "Multi-story painted adobe huacas, electrochemical gold plating, and sovereigns buried in royal feather-and-turquoise regalia",
    eraLabel: "Andean Early Intermediate · 100–700 CE",
    focalYear: 400,
    yearSpan: [150, 700],
    region: "americas",
    coords: [-79.0, -8.14],
    zoom: 4.3,
    primaryQid: "Q208188",
    wpTitle: "Moche culture",
    headline:
      "Across northern Peru's irrigated coastal valleys, Moche metallurgists electrochemically gilded copper ornaments to look like solid gold while potters sculpted hyper-realistic portrait jars of individual elders, weavers, and warriors.",
    paragraphs: [
      "Between 100 and 700 CE, northern Peru's river valleys supported urban oasis states centered at Huaca del Sol and Huaca de la Luna near Trujillo and royal citadels at Sipán and El Brujo. Using tens of millions of mold-stamped adobe bricks marked with guild symbols, Moche communities raised stepped temples painted in red, ochre, white, and black reliefs depicting spider deities, sea-reed boats, and ceremonial runners.",
      "Unlooted royal tombs discovered at Sipán in 1987 and Señora de Cao at El Brujo in 2006 transformed Andean archaeology: high-status women and men governed religious-military confederacies, wearing crescent nose-ornaments, turquoise earspools, and gilded copper shields achieved through salt-and-acid depletion gilding. Alongside metallurgy, Moche ceramicists molded thousands of lifelike stirrup-spout portrait vessels capturing exact facial expressions, tattoos, and scars across generations.",
    ],
    watchFor: [
      "Follow North-Coast Peruvian engineering from Moche adobe huacas at 400 CE to Chimor's Chan Chan palace compounds a millennium later.",
      "Contrast Moche depletion-gilded copper craft with contemporaneous Teotihuacan jade workshops in Mesoamerica.",
    ],
    arcs: [
      {
        id: "arc-p8-moche-ecuador-spondylus",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Gulf of Guayaquil (Spondylus)", [-80.0, -2.5]],
        to: ["Sipán & Moche Valley", [-79.0, -8.14]],
        label: "Warm-Current Spondylus & Turquoise Exchange",
        summary:
          "Balsa rafts carried spiky red Spondylus shells south from warm Ecuadorian waters into Moche royal tombs and huaca offerings.",
      },
      {
        id: "arc-p8-moche-chimor-continuity",
        kind: "craft",
        lenses: ["peoples", "craft"],
        from: ["Huaca del Sol (Moche)", [-79.0, -8.14]],
        to: ["Chan Chan (Chimor)", [-79.07, -8.11]],
        label: "North-Coast Hydraulic & Adobe Legacy",
        summary:
          "Moche valley trunk canals and adobe relief workshops directly preceded Chimor's sprawling coastal capital.",
        dossierSlug: "chan-chan-chimor-1400",
      },
    ],
    beacons: [
      {
        id: "b-moche-huacas-sipan-400",
        title: "Moche Huacas & Royal Sipán (400 CE)",
        placeLabel: "Trujillo & Lambayeque, Peru",
        hook: "Painted adobe pyramids, depletion-gilded copper, Lady of Cao's tomb, and lifelike portrait ceramics.",
        lenses: ["craft", "peoples", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "r-moche-lord-sipan",
        name: "Lord of Sipán",
        role: "Sovereign of Lambayeque Moche",
        reignLabel: "c. 250–300 CE",
        startYear: 250,
        endYear: 300,
        qid: "Q2595754",
        highlight: true,
        blurb:
          "Buried at Huaca Rajada with solid gold and gilded-copper peanut necklaces, earspools, and feathered banners.",
      },
      {
        id: "r-moche-lady-cao",
        name: "Lady of Cao (Señora de Cao)",
        role: "Sovereign & Ritual Leader at El Brujo",
        reignLabel: "c. 400–450 CE",
        startYear: 400,
        endYear: 450,
        parentIds: ["r-moche-lord-sipan"],
        edgeKind: "predecessor",
        qid: "Q428969",
        blurb:
          "Tattooed with snakes and spiders and interred at Huaca Cao Viejo beside ceremonial war clubs and twenty-three spear-throwers.",
      },
    ],
    contemporaries: [
      {
        name: "King Ezana of Aksum",
        role: "Aksumite Monarch",
        place: "Aksum, Ethiopia",
        region: "africa",
        birthYear: 320,
        deathYear: 360,
        qid: "Q379898",
        blurb:
          "Minted gold coins and carved trilingual stelae in the Horn of Africa during Moche's Lambayeque and Trujillo florescence.",
      },
      {
        name: "Faxian",
        role: "Buddhist Pilgrim & Chronicler",
        place: "Chang'an, India & Sri Lanka",
        region: "east-asia",
        birthYear: 337,
        deathYear: 422,
        qid: "Q312978",
        blurb:
          "Walked from China to India and sailed home via Java during the same centuries Lady of Cao ruled the Chicama Valley.",
      },
    ],
    entities: [
      {
        slug: "huacas-del-sol-luna",
        qid: "Q1544441",
        wpTitle: "Huaca de la Luna",
        kind: "artifact",
        facet: "craft",
        name: "Moche Adobe Pyramids",
        subtitle: "Polychrome mudbrick temples near Trujillo",
        dateLabel: "c. 100–650 CE",
        shortBlurb:
          "Built from over 140 million maker-marked adobe bricks arranged by regional work gangs along the Moche River.",
        longBlurb:
          "Huaca de la Luna preserves vivid mineral-pigment friezes of Ai Apaec, dancers, and maritime reed craft.",
        coords: [-79.0, -8.14],
        facts: [["Bricks", "140+ million stamped adobes"]],
        relatedSlugs: ["lord-of-sipan", "lady-of-cao", "moche-portrait-ceramics"],
      },
      {
        slug: "lord-of-sipan",
        qid: "Q2595754",
        wpTitle: "Lord of Sipán",
        kind: "person",
        facet: "rulers",
        name: "Lord of Sipán",
        subtitle: "Moche ruler of Huaca Rajada",
        dateLabel: "c. 3rd–4th c. CE",
        shortBlurb:
          "His intact royal tomb revealed the hierarchy of Moche metallurgy, shell inlays, and coastal diplomacy.",
        longBlurb:
          "Excavated in 1987 by Walter Alva and Luis Chero before looters could scatter Lambayeque's royal graves.",
        coords: [-79.6, -6.8],
        facts: [["Site", "Huaca Rajada, Lambayeque"]],
        relatedSlugs: ["lady-of-cao", "huacas-del-sol-luna"],
      },
      {
        slug: "lady-of-cao",
        qid: "Q428969",
        wpTitle: "Lady of Cao",
        kind: "person",
        facet: "rulers",
        name: "Lady of Cao",
        subtitle: "Chicama Valley female sovereign",
        dateLabel: "c. 450 CE",
        shortBlurb:
          "Proved women wielded supreme political and military-ritual regalia in Moche coastal states.",
        longBlurb:
          "Wrapped in twenty-six layers of cotton cloth at Huaca Cao Viejo with gilded crowns and ceremonial mace staves.",
        coords: [-79.31, -7.91],
        facts: [["Site", "El Brujo Archaeological Complex"]],
        relatedSlugs: ["lord-of-sipan", "huacas-del-sol-luna"],
      },
      {
        slug: "moche-portrait-ceramics",
        qid: "Q3010303",
        wpTitle: "Moche portrait vessel",
        kind: "artifact",
        facet: "daily-life",
        name: "Moche Portrait Ware",
        subtitle: "Mold-cast stirrup-spout ceramic portraits",
        dateLabel: "c. 200–600 CE",
        shortBlurb:
          "Individualized clay portraits tracking single historical figures from youth into scarred adulthood.",
        longBlurb:
          "Also depicted reed boats, weavers, blind musicians, and medicinal plants across north-coast daily life.",
        coords: [-79.0, -8.14],
        facts: [["Form", "Stirrup-spout fineware"]],
        relatedSlugs: ["huacas-del-sol-luna", "lord-of-sipan"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Garcilaso de la Vega — Royal Commentaries (On Ancient North-Coast Peruvian Gold & Irrigation)",
      author: "Inca Garcilaso de la Vega (tr. Clements R. Markham, 1869)",
      dateline: "Trujillo / Cusco · 1609 CE",
      year: 400,
      origin: ["Moche Valley (Trujillo)", [-79.0, -8.14]],
      fallbackExcerpt:
        "Those coastal people brought water through deep canals across barren sand plains to irrigate wide fields of maize and cotton, and raised great mounds of sun-dried brick near the sea where their artisans wrought copper and gold with astonishing skill.",
      editorialContext:
        "Early Andean commentary reflecting coastal oral memory of the pre-Inca Trujillo valley hydraulic and metallurgical works.",
    },
  },
  {
    slug: "zong-abolition-reckoning-1783",
    kind: "place",
    title: "Black River & London: The Zong Massacre Trial & Atlantic Abolition Reckoning (1783 CE)",
    subtitle:
      "132 enslaved Africans thrown overboard for marine insurance, Olaudah Equiano's alarm, and Ottobah Cugoano's 1787 indictment",
    eraLabel: "Atlantic Abolitionist Hinge · 1781–1791 CE",
    focalYear: 1783,
    yearSpan: [1781, 1791],
    region: "americas",
    coords: [-77.85, 18.02],
    zoom: 4.3,
    primaryQid: "Q211582",
    wpTitle: "Zong massacre",
    headline:
      "When the Liverpool slave ship Zong arrived in Black River, Jamaica in December 1781 after throwing 132 enslaved Africans alive into the Caribbean to claim marine insurance, Black Londoners Olaudah Equiano and Ottobah Cugoano helped turn a commercial lawsuit into the catalyst of Atlantic abolition.",
    paragraphs: [
      "Sailing from Accra with 442 enslaved captives—more than twice the vessel's safe capacity—the syndicate ship Zong overshot Jamaica in November 1781 under incompetent navigation. Rather than land sick passengers at reduced market value, Captain Luke Collingwood and crew jettisoned 132 enslaved women, children, and men in three batches over open water, claiming 'perils of the sea' so Liverpool owners could collect £30 per head from marine underwriters.",
      "No homicide prosecution was ever brought, yet when the owners sued insurers in London's Guildhall in March 1783, Olaudah Equiano carried newspaper reports straight to abolitionist lawyer Granville Sharp. Sharp flooded judges and bishops with trial transcripts, Lord Mansfield ordered a new trial blocking the payout, and Fante survivor Ottobah Cugoano—writing in 1787 alongside Equiano inside the Sons of Africa—published Thoughts and Sentiments on the Evil of Slavery, converting outrage over the Zong atrocity into the organized campaign that shattered the British slave trade.",
    ],
    watchFor: [
      "Follow how Equiano and Cugoano bridged Caribbean plantation ports like Black River, Jamaica directly into London's 1783–1792 abolitionist pamphlets.",
      "Compare the 1783 Zong insurance trial with the 1791 Saint-Domingue uprising and Frederick Douglass's 1845 Atlantic tours.",
    ],
    arcs: [
      {
        id: "arc-p8-accra-jamaica-zong",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: ["Accra / Cape Coast", [-0.2, 5.55]],
        to: ["Black River, Jamaica", [-77.85, 18.02]],
        label: "1781 Zong Middle Passage Crossing",
        summary:
          "Overcrowded slave-ship navigation from Gold Coast forts culminated in mass maritime murder off southern Jamaica.",
        dossierSlug: "cape-coast-fanti-law-1897",
      },
      {
        id: "arc-p8-jamaica-london-abolition",
        kind: "letter",
        lenses: ["voices", "shocks"],
        from: ["Black River, Jamaica", [-77.85, 18.02]],
        to: ["Guildhall, London", [-0.09, 51.51]],
        label: "1783 Insurance Trial & Sons of Africa Press",
        summary:
          "Equiano, Cugoano, and Granville Sharp turned commercial courtroom transcripts into mass abolitionist petitions.",
        dossierSlug: "london-wollstonecraft-rights-1792",
      },
    ],
    beacons: [
      {
        id: "b-zong-abolition-reckoning-1783",
        title: "Zong Trial & Abolition Reckoning (1783)",
        placeLabel: "Black River, Jamaica & London",
        hook: "Marine insurance litigation over 132 murdered captives turned by Equiano and Cugoano into the spark of Atlantic abolition.",
        lenses: ["shocks", "voices", "peoples"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "kingdom-of-great-britain",
    rulers: [
      {
        id: "r-zong-cugoano",
        name: "Ottobah Cugoano",
        role: "Abolitionist Author & Sons of Africa Founder",
        reignLabel: "c. 1757–post-1791 CE",
        startYear: 1757,
        endYear: 1791,
        qid: "Q726772",
        highlight: true,
        blurb:
          "Kidnapped from Fante coast, enslaved in Grenada, and freed in England, where he published a fierce 1787 moral indictment citing the Zong.",
      },
      {
        id: "r-zong-sharp",
        name: "Granville Sharp",
        role: "Abolitionist Jurist",
        reignLabel: "1735–1813 CE",
        startYear: 1735,
        endYear: 1813,
        parentIds: ["r-zong-cugoano"],
        edgeKind: "predecessor",
        qid: "Q726029",
        blurb:
          "Alerted by Olaudah Equiano in 1783, he hired shorthand reporters for the King's Bench hearing and lobbied Admiralty prosecutors.",
      },
      {
        id: "r-zong-mansfield",
        name: "William Murray, 1st Earl of Mansfield",
        role: "Lord Chief Justice",
        reignLabel: "1705–1793 CE",
        startYear: 1705,
        endYear: 1793,
        parentIds: ["r-zong-sharp"],
        edgeKind: "predecessor",
        qid: "Q869340",
        blurb:
          "Presided over the 1783 King's Bench appeal that denied the Zong owners' marine insurance claim.",
      },
    ],
    contemporaries: [
      {
        name: "Toussaint Louverture",
        role: "Haitian Revolutionary General",
        place: "Bréda, Saint-Domingue",
        region: "americas",
        birthYear: 1743,
        deathYear: 1803,
        qid: "Q205783",
        blurb:
          "Was enslaved and freed in nearby Saint-Domingue during the decade the Zong affair shook Caribbean abolitionist politics.",
      },
      {
        name: "Tipu Sultan",
        role: "Ruler of Mysore",
        place: "Seringapatam, India",
        region: "south-asia",
        birthYear: 1751,
        deathYear: 1799,
        qid: "Q10088",
        blurb:
          "Concluded the 1784 Treaty of Mangalore against British East India forces months after the Zong King's Bench hearings.",
      },
    ],
    entities: [
      {
        slug: "zong-massacre-1781",
        qid: "Q211582",
        wpTitle: "Zong massacre",
        kind: "event",
        facet: "conflict",
        name: "The Zong Massacre (1781)",
        subtitle: "132 captives jettisoned en route to Jamaica",
        dateLabel: "November–December 1781 CE",
        shortBlurb:
          "Exposed the cold actuarial logic of transatlantic slave insurance when owners sought £30 per drowned person in court.",
        longBlurb:
          "Became the focal moral catastrophe driving Britain's 1787 Society for Effecting the Abolition of the Slave Trade.",
        coords: [-77.85, 18.02],
        facts: [["Destination Port", "Black River, Jamaica"]],
        relatedSlugs: ["ottobah-cugoano", "granville-sharp", "sons-of-africa"],
      },
      {
        slug: "ottobah-cugoano",
        qid: "Q726772",
        wpTitle: "Ottobah Cugoano",
        kind: "person",
        facet: "voices",
        name: "Ottobah Cugoano",
        subtitle: "Fante-born abolitionist philosopher",
        dateLabel: "c. 1757–after 1791 CE",
        shortBlurb:
          "Demanded immediate total emancipation—not gradual trade limits—in his 1787 London treatise naming the Zong killings.",
        longBlurb:
          "Collaborated with Olaudah Equiano to turn Black Londoners into organized political petitioners.",
        coords: [-0.13, 51.5],
        facts: [["Work", "Thoughts and Sentiments on the Evil of Slavery (1787)"]],
        relatedSlugs: ["zong-massacre-1781", "sons-of-africa"],
      },
      {
        slug: "granville-sharp",
        qid: "Q726029",
        wpTitle: "Granville Sharp",
        kind: "person",
        facet: "beliefs",
        name: "Granville Sharp",
        subtitle: "English abolitionist & legal strategist",
        dateLabel: "1735–1813 CE",
        shortBlurb:
          "Used Somerset v. Stewart (1772) and the 1783 Zong trial transcript to indict chattel slavery in British law.",
        longBlurb:
          "Preserved the only surviving verbatim court transcript of Gregson v. Gilbert (the Zong appeal).",
        coords: [-0.09, 51.51],
        facts: [["Case", "Gregson v. Gilbert (1783)"]],
        relatedSlugs: ["zong-massacre-1781", "ottobah-cugoano"],
      },
      {
        slug: "sons-of-africa",
        qid: "Q3490710",
        wpTitle: "Sons of Africa",
        kind: "event",
        facet: "voices",
        name: "Sons of Africa Collective",
        subtitle: "Black abolitionist letter-writers in 1780s London",
        dateLabel: "fl. 1787–1789 CE",
        shortBlurb:
          "Co-authored by Equiano, Cugoano, and fellow formerly enslaved writers, lobbying parliament and newspapers against the slave trade.",
        longBlurb:
          "Published open letters in London dailies countering planter pamphlets with direct survivor testimony.",
        coords: [-0.12, 51.51],
        facts: [["Members", "Equiano, Cugoano, William Green & peers"]],
        relatedSlugs: ["ottobah-cugoano", "zong-massacre-1781"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Olaudah Equiano — Interesting Narrative (1789): Middle Passage & Abolitionist Witness",
      author: "Olaudah Equiano",
      dateline: "London / Atlantic · 1789 CE",
      year: 1789,
      origin: ["Black River, Jamaica", [-77.85, 18.02]],
      destination: ["London", [-0.1, 51.51]],
      wikisourceTitle:
        "The Interesting Narrative of the Life of Olaudah Equiano, or Gustavus Vassa, the African/Chapter 1",
      fallbackExcerpt:
        "When I looked round the ship too and saw a large furnace or copper boiling, and a multitude of black people of every description chained together, every one of their countenances expressing dejection and sorrow, I no longer doubted of my fate.",
      editorialContext:
        "Public-domain Wikisource text by Olaudah Equiano, who brought the 1783 Zong trial reports to Granville Sharp and mobilized the Sons of Africa.",
    },
  },

  // =========================================================================
  // EUROPE (+3): -499..0 (x1) + 1..500 (x1) + 1501..1750 (x1)
  // =========================================================================
  {
    slug: "athens-epicurus-garden-306bce",
    kind: "place",
    title: "Athens: Epicurus's Garden, Women Philosophers & Atomist Ethics (306 BCE)",
    subtitle:
      "Swirling swerve-atoms, egalitarian garden classrooms open to women and enslaved thinkers, and carbonized scrolls buried at Herculaneum",
    eraLabel: "Hellenistic Athens · 341–270 BCE",
    focalYear: -306,
    yearSpan: [-341, -270],
    region: "europe",
    coords: [23.71, 37.98],
    zoom: 4.3,
    primaryQid: "Q43216",
    wpTitle: "Epicurus",
    headline:
      "Buying a walled house and kitchen garden outside Athens's Dipylon Gate in 306 BCE, Epicurus admitted women, courtesans, and enslaved learners to study atomist physics and freedom from fear.",
    paragraphs: [
      "While Athens lost political independence under Macedonian successors, Epicurus bought a modest suburban house between the city wall and Plato's Academy. Rejecting aristocrat-only lecture halls and metaphysical hierarchies, the Garden lived on barley cakes, rainwater, cheese, and open conversation—welcoming women philosophers such as Leontion (who wrote a famed refutation of Aristotle's successor Theophrastus), Themista of Lampsacus, and Epicurus's enslaved assistant Mys as equal friends.",
      "Epicurus grounded serenity (ataraxia) in Democritean physics: an infinite universe of uncuttable atoms falling and swerving randomly through void, leaving room for human agency without vengeful gods or terror of death. Though pious censors suppressed most of his three hundred scrolls in late antiquity, charred carbonized rolls excavated from the Villa of the Papyri near Herculaneum—and Lucretius's Latin poem De Rerum Natura—still preserve Epicurean treatises word for word.",
    ],
    watchFor: [
      "Compare Epicurus's egalitarian 306 BCE Garden ethics with the Carvaka and Buddhist rationalist traditions debating in northern India during the same centuries.",
      "Trace how carbonized papyrus scrolls at Herculaneum survived the 79 CE eruption of Vesuvius documented in Pompeii's dossier.",
    ],
    arcs: [
      {
        id: "arc-p8-lampsacus-athens-garden",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Lampsacus (Hellespont)", [26.68, 40.34]],
        to: ["Athens (Dipylon Gate)", [23.71, 37.98]],
        label: "Hellespont–Athens Atomist Correspondence",
        summary:
          "Letters between Epicurus, Metrodorus, and Themista circulated moral counsel between Lampsacus, Mytilene, and Athens.",
      },
      {
        id: "arc-p8-athens-herculaneum-scrolls",
        kind: "script",
        lenses: ["voices", "craft"],
        from: ["Athens", [23.71, 37.98]],
        to: ["Herculaneum (Bay of Naples)", [14.35, 40.81]],
        label: "Greek Epicurean Library to Bay of Naples",
        summary:
          "Philodemus carried Epicurus's own On Nature rolls to Italy, where Vesuvius carbonized the entire library in 79 CE.",
        dossierSlug: "pompeii-graffiti-street-79",
      },
    ],
    beacons: [
      {
        id: "b-athens-epicurus-garden-306bce",
        title: "Epicurus's Garden in Athens (306 BCE)",
        placeLabel: "Athens, Greece",
        hook: "Atomist physics, egalitarian philosophy open to women and enslaved learners, and surviving Herculaneum scrolls.",
        lenses: ["beliefs", "voices", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "r-epicurus-founder",
        name: "Epicurus of Samos",
        role: "Founder of the Garden",
        reignLabel: "341–270 BCE",
        startYear: -341,
        endYear: -270,
        qid: "Q43216",
        highlight: true,
        blurb:
          "Established the Athens Garden school in 306 BCE and authored Letters to Herodotus, Pythocles, and Menoeceus.",
      },
      {
        id: "r-epicurus-metrodorus",
        name: "Metrodorus of Lampsacus",
        role: "Co-Teacher of the Garden",
        reignLabel: "331–278 BCE",
        startYear: -331,
        endYear: -278,
        parentIds: ["r-epicurus-founder"],
        edgeKind: "predecessor",
        qid: "Q780259",
        blurb:
          "Co-directed Epicurus's school alongside his companion Leontion and authored treatises on wealth and public ambition.",
      },
      {
        id: "r-epicurus-hermarchus",
        name: "Hermarchus of Mytilene",
        role: "Second Scholarch of the Garden",
        reignLabel: "c. 325–250 BCE",
        startYear: -325,
        endYear: -250,
        parentIds: ["r-epicurus-metrodorus"],
        edgeKind: "predecessor",
        qid: "Q542808",
        blurb:
          "Succeeded Epicurus in 270 BCE and wrote Against Empedocles arguing justice arose from mutual human compact.",
      },
    ],
    contemporaries: [
      {
        name: "Chandragupta Maurya",
        role: "Founder of the Maurya Empire",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: -340,
        deathYear: -297,
        qid: "Q188541",
        blurb:
          "United northern India and exchanged envoys with Hellenistic Seleucids while Epicurus opened the Athens Garden.",
      },
      {
        name: "Euclid of Alexandria",
        role: "Geometer",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: -325,
        deathYear: -265,
        qid: "Q8747",
        blurb:
          "Systematized plane and solid geometry in the Elements while Epicurus taught physics in Athens.",
      },
      {
        name: "Zhuangzi (Zhuang Zhou)",
        role: "Daoist Philosopher",
        place: "Meng, Song State",
        region: "east-asia",
        birthYear: -369,
        deathYear: -286,
        qid: "Q9390899",
        blurb:
          "Critiqued status anxiety and political ambition in Warring States China parallel to Epicurus's 'live unnoticed' counsel.",
      },
    ],
    entities: [
      {
        slug: "epicurus",
        qid: "Q43216",
        wpTitle: "Epicurus",
        kind: "person",
        facet: "beliefs",
        name: "Epicurus",
        subtitle: "Atomist philosopher & Garden founder",
        dateLabel: "341–270 BCE",
        shortBlurb:
          "Taught that fearless observation of nature, modest pleasure, and loyal friendship suffice for a good life.",
        longBlurb:
          "Left a will endowing monthly philosophical memorials and freeing four enslaved household members including Mys.",
        coords: [23.71, 37.98],
        facts: [["School", "The Garden (Kepos), Athens"]],
        relatedSlugs: ["garden-of-epicurus", "leontion-philosopher", "herculaneum-papyri"],
      },
      {
        slug: "garden-of-epicurus",
        qid: "Q179541",
        wpTitle: "Epicureanism",
        kind: "event",
        facet: "beliefs",
        name: "The Garden of Epicurus",
        subtitle: "Egalitarian Hellenistic philosophy community",
        dateLabel: "Founded 306 BCE",
        shortBlurb:
          "Welcomed women, resident aliens, and enslaved students in defiance of Athenian civic exclusion.",
        longBlurb:
          "Cultivated mutual aid across Mediterranean sister communities from Antioch to the Bay of Naples.",
        coords: [23.71, 37.98],
        facts: [["Ideal", "Ataraxia (untroubled mind)"]],
        relatedSlugs: ["epicurus", "leontion-philosopher"],
      },
      {
        slug: "leontion-philosopher",
        qid: "Q2414934",
        wpTitle: "Leontion",
        kind: "person",
        facet: "voices",
        name: "Leontion of Athens",
        subtitle: "Epicurean philosopher & polemicist",
        dateLabel: "fl. c. 300 BCE",
        shortBlurb:
          "Authored a sharp Attic Greek critique of Theophrastus admired even by Roman critic Cicero for its elegance.",
        longBlurb:
          "Stood at the heart of the Garden's inner circle alongside Epicurus, Metrodorus, and Themista.",
        coords: [23.71, 37.98],
        facts: [["Target", "Theophrastus of the Lyceum"]],
        relatedSlugs: ["epicurus", "garden-of-epicurus"],
      },
      {
        slug: "herculaneum-papyri",
        qid: "Q5736373",
        wpTitle: "Herculaneum papyri",
        kind: "artifact",
        facet: "voices",
        name: "Herculaneum Papyri",
        subtitle: "1,800 carbonized Epicurean library rolls",
        dateLabel: "Buried 79 CE",
        shortBlurb:
          "Pyroclastic ash sealed a private Campanian library holding Epicurus's On Nature and Philodemus's essays.",
        longBlurb:
          "Virtual X-ray unrolling in the twenty-first century is now recovering previously unreadable Greek columns.",
        coords: [14.35, 40.81],
        facts: [["Archive", "Villa of the Papyri"]],
        relatedSlugs: ["epicurus", "garden-of-epicurus"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Epicurus — Letter to Menoeceus (On Death, Prudence & Simple Living, c. 300 BCE)",
      author: "Epicurus of Samos",
      dateline: "Athens (The Garden) · c. 300 BCE",
      year: -300,
      origin: ["Athens", [23.71, 37.98]],
      fallbackExcerpt:
        "Let no one be slow to seek wisdom when he is young nor weary in the search thereof when he has grown old. For no age is too early or too late for the health of the soul. Accustom yourself to the belief that death is nothing to us, since all good and evil consists in sensation, and death is deprivation of sensation.",
      editorialContext:
        "Surviving philosophical epistle preserved verbatim by Diogenes Laertius summarizing Epicurus's Garden ethics.",
    },
  },
  {
    slug: "pompeii-graffiti-street-79",
    kind: "place",
    title: "Pompeii: Street Graffiti, Bakeries, Electoral Dipinti & Vesuvius (79 CE)",
    subtitle:
      "Charcoal tavern jokes, women property patrons like Eumachia and Julia Felix, and Pliny's eyewitness cloud over the Bay of Naples",
    eraLabel: "Early Roman Empire · 62–79 CE",
    focalYear: 79,
    yearSpan: [62, 79],
    region: "europe",
    coords: [14.485, 40.75],
    zoom: 4.3,
    primaryQid: "Q43332",
    wpTitle: "Pompeii",
    headline:
      "Sealing loaves inside Modestus's brick ovens and fresh election slogans along stucco walls in 79 CE, Mount Vesuvius froze an unvarnished Roman town where women leased real estate and passersby scratched jokes onto plaster.",
    paragraphs: [
      "Rebuilding after a severe 62 CE earthquake, Pompeii pulsed as a working Campanian port of fulleries, garum fish-sauce vats, brick bakeries, and shaded street taverns. Women held visible civic and commercial power: priestess Eumachia financed the monumental wool-guild hall on the Forum, while property owner Julia Felix posted painted rental advertisements offering shops, upper apartments, and private baths to respectable tenants.",
      "Unlike polished marble senatorial histories, Pompeii's plaster walls preserve thousands of everyday scratches (graffiti) and red-and-black painted campaign dipinti: tavern keepers squabbling over watered wine, gladiators boasting to admirers, bakers touting 'good bread,' and witty couplets mocking wall-scribblers themselves. When Vesuvius erupted across the Bay of Naples in late 79 CE, teenage eyewitness Pliny the Younger watched the pine-tree ash cloud from Misenum while his naturalist uncle Pliny the Elder sailed straight toward Stabiae in a rescue fleet and perished on the shore.",
    ],
    watchFor: [
      "Read Pompeii's street wall inscriptions alongside Novgorod's medieval birchbark notes to hear everyday city residents in their own handwriting.",
      "Compare Pompeii's 79 CE eruption archive with the 536–541 CE volcanic veil and Tambora's 1815 eruption.",
    ],
    arcs: [
      {
        id: "arc-p8-misenum-pompeii-79",
        kind: "plague",
        lenses: ["shocks", "voices"],
        from: ["Misenum (Roman Fleet Base)", [14.08, 40.78]],
        to: ["Pompeii & Stabiae", [14.485, 40.75]],
        label: "79 CE Vesuvius Rescue Voyage & Witness",
        summary:
          "Pliny the Elder sailed warships across the Bay of Naples to evacuate coastal towns while Pliny the Younger logged the eruption.",
      },
      {
        id: "arc-p8-pompeii-ostia-garum",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Pompeii & Puteoli", [14.485, 40.75]],
        to: ["Ostia & Rome", [12.29, 41.75]],
        label: "Campanian Garum, Wine & Millstone Trade",
        summary:
          "Amphorae stamped by Umbricius Scaurus and Pompeii's volcanic basalt millstones moved up the Tyrrhenian coast.",
        dossierSlug: "rome-kushan-han-150",
      },
    ],
    beacons: [
      {
        id: "b-pompeii-graffiti-street-79",
        title: "Pompeii Graffiti & Bay of Naples Life (79 CE)",
        placeLabel: "Pompeii, Campania, Italy",
        hook: "Election posters, sarcastic wall couplets, women property patrons, and Pliny's eyewitness account of Vesuvius.",
        lenses: ["voices", "shocks", "craft"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "roman-empire",
    rulers: [
      {
        id: "r-pompeii-eumachia",
        name: "Eumachia of Pompeii",
        role: "Public Priestess & Guild Patron",
        reignLabel: "fl. early 1st c. CE",
        startYear: 1,
        endYear: 40,
        qid: "Q273100",
        blurb:
          "Funded Pompeii's largest Forum colonnade in her own name and was honored with a marble statue by the city's fullers.",
      },
      {
        id: "r-pompeii-pliny-elder",
        name: "Pliny the Elder",
        role: "Naturalist & Fleet Commander at Misenum",
        reignLabel: "23–79 CE",
        startYear: 23,
        endYear: 79,
        parentIds: ["r-pompeii-eumachia"],
        edgeKind: "predecessor",
        qid: "Q82778",
        highlight: true,
        blurb:
          "Authored the 37-book Naturalis Historia and died leading rescue galleys across the Bay of Naples during the 79 CE eruption.",
      },
    ],
    contemporaries: [
      {
        name: "Ban Zhao",
        role: "Eastern Han Historian & Scholar",
        place: "Luoyang, China",
        region: "east-asia",
        birthYear: 45,
        deathYear: 117,
        qid: "Q177081",
        blurb:
          "Lived in Luoyang during the decades Pliny compiled the Natural History and Vesuvius buried Pompeii.",
      },
      {
        name: "Flavius Josephus",
        role: "Judean Historian",
        place: "Rome",
        region: "europe",
        birthYear: 37,
        deathYear: 100,
        qid: "Q134461",
        blurb:
          "Finished The Jewish War in Rome right around the 79 CE eruption that covered Pompeii and Herculaneum.",
      },
    ],
    entities: [
      {
        slug: "pompeii-eruption-79",
        qid: "Q2411998",
        wpTitle: "Eruption of Mount Vesuvius in 79 AD",
        kind: "event",
        facet: "earth",
        name: "79 CE Vesuvius Eruption",
        subtitle: "Pumice fall & pyroclastic surges",
        dateLabel: "Autumn 79 CE",
        shortBlurb:
          "Buried Pompeii, Herculaneum, Oplontis, and Stabiae beneath meters of volcanic tephra, preserving civic interiors intact.",
        longBlurb: "Described in detail by Pliny the Younger in two letters to historian Tacitus.",
        coords: [14.43, 40.82],
        facts: [["Eyewitness", "Pliny the Younger (Epistles 6.16 & 6.20)"]],
        relatedSlugs: ["pompeii-wall-graffiti", "eumachia-of-pompeii", "julia-felix-estate"],
      },
      {
        slug: "pompeii-wall-graffiti",
        qid: "Q21592127",
        wpTitle: "Roman graffiti",
        kind: "work",
        facet: "voices",
        name: "Pompeian Wall Graffiti",
        subtitle: "11,000+ street dipinti, love lines & satire",
        dateLabel: "1st c. BCE–79 CE",
        shortBlurb:
          "Preserves vernacular Latin slang, bread prices, election endorsements by women shopkeepers, and wry tavern banter.",
        longBlurb:
          "Includes the famous wall meta-joke: 'I am amazed, O wall, that you have not collapsed under the weight of so many tedious writers.'",
        coords: [14.485, 40.75],
        facts: [["Corpus", "Corpus Inscriptionum Latinarum IV"]],
        relatedSlugs: ["pompeii-eruption-79", "julia-felix-estate"],
      },
      {
        slug: "eumachia-of-pompeii",
        qid: "Q273100",
        wpTitle: "Eumachia",
        kind: "person",
        facet: "daily-life",
        name: "Eumachia",
        subtitle: "Brickworks heiress & Forum builder",
        dateLabel: "fl. 1st c. CE",
        shortBlurb:
          "Used her family's wine and brickworks wealth to erect the grand porticoed Building of Eumachia on Pompeii's Forum.",
        longBlurb:
          "Demonstrates how municipal priestesses leveraged property wealth into public architecture.",
        coords: [14.485, 40.75],
        facts: [["Sponsors", "Fullones (launderers & cloth dyers)"]],
        relatedSlugs: ["julia-felix-estate", "pompeii-wall-graffiti"],
      },
      {
        slug: "julia-felix-estate",
        qid: "Q5915068",
        wpTitle: "House of Julia Felix",
        kind: "artifact",
        facet: "daily-life",
        name: "Estate of Julia Felix",
        subtitle: "Commercial baths, gardens & rental facade",
        dateLabel: "c. 62–79 CE",
        shortBlurb:
          "After the 62 CE quake, businesswoman Julia Felix converted a full city block into public baths, tavern rooms, and leased flats.",
        longBlurb:
          "An exterior painted notice explicitly advertised five-year leases for shops and upper apartments.",
        coords: [14.492, 40.752],
        facts: [["Street", "Via dell'Abbondanza, Regio II"]],
        relatedSlugs: ["pompeii-wall-graffiti", "eumachia-of-pompeii"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Pompeian Wall Graffiti & Pliny's Witness (CIL IV & Epistles VI.16, 79 CE)",
      author: "Pompeian Wall Writers & Pliny the Younger",
      dateline: "Pompeii & Misenum · 79 CE",
      year: 79,
      origin: ["Pompeii", [14.485, 40.75]],
      destination: ["Misenum", [14.08, 40.78]],
      fallbackExcerpt:
        "I wonder, O wall, that you have not fallen down in ruins, when you must bear the tedious nonsense of so many scribblers. — Meanwhile across the bay, a cloud of unusual size and appearance rose like a Mediterranean pine tree, shooting high into the sky before spreading into darkening branches of ash.",
      editorialContext:
        "Paired everyday Pompeian amphitheater-wall graffito (CIL IV 1904) and Pliny the Younger's 79 CE Vesuvius cloud description.",
    },
  },
  {
    slug: "westphalia-munster-peace-1648",
    kind: "place",
    title: "Münster & Osnabrück: Thirty Years' War Devastation & the Peace of Westphalia (1648 CE)",
    subtitle:
      "Confessional famine, Grimmelshausen's Simplicissimus satire, and two-city treaty diplomacy ending Europe's deadliest religious war",
    eraLabel: "Thirty Years' War & Westphalian Settlement · 1618–1650 CE",
    focalYear: 1648,
    yearSpan: [1618, 1650],
    region: "europe",
    coords: [7.62, 51.96],
    zoom: 4.3,
    primaryQid: "Q150995",
    wpTitle: "Peace of Westphalia",
    headline:
      "After three decades of mercenary plunder, famine, and plague killed roughly a third of Central Europe's inhabitants, 109 delegations convened in Münster and Osnabrück to sign the 1648 Peace of Westphalia.",
    paragraphs: [
      "What began with a Prague window-defenestration in 1618 mutated into a thirty-year continental vortex drawing Spanish, Austrian, Danish, Swedish, and French armies across German towns. Mercenary columns lived off forced village contributions; the 1631 sack of Magdeburg incinerated twenty thousand civilians, crop failures and typhus emptied whole districts across Pomerania and the Palatinate, and survivor Grimmelshausen captured the chaos in Simplicius Simplicissimus—narrated by a naive farm boy watching cavalrymen torture peasants and preach theology in the same breath.",
      "Unable to win total military victory, Catholic delegates met in Münster while Protestant envoys negotiated thirty miles away in Osnabrück, shuttling couriers along neutrality roads for five years. Signed in October 1648 under Sweden's Queen Christina, Emperor Ferdinand III, and France's Cardinal Mazarin, the treaties recognized Dutch and Swiss independence, extended legal toleration to Calvinists alongside Catholics and Lutherans, and anchored modern multilateral treaty diplomacy.",
    ],
    watchFor: [
      "Compare Grimmelshausen's bleak wartime picaresque in Germany with Cairo and Istanbul chronicles during the same 1618–1648 Little Ice Age decades.",
      "Examine how Münster and Osnabrück solved intractable religious deadlock by separating warring delegations into paired neutral cities.",
    ],
    arcs: [
      {
        id: "arc-p8-prague-magdeburg-munster",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Prague & Magdeburg", [11.64, 52.13]],
        to: ["Münster & Osnabrück", [7.62, 51.96]],
        label: "1618–1648 Central European War & Courier Corridor",
        summary:
          "Thirty years of siege starvation from Bohemia and Magdeburg forced imperial and Swedish armies to negotiate in Westphalia.",
      },
      {
        id: "arc-p8-stockholm-munster-paris",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Stockholm (Queen Christina)", [18.06, 59.33]],
        to: ["Münster & Paris", [2.35, 48.86]],
        label: "1648 Multilateral Peace Congress",
        summary:
          "Envoys from 109 European delegations signed interlocking peace instruments in Osnabrück and Münster.",
      },
    ],
    beacons: [
      {
        id: "b-westphalia-munster-peace-1648",
        title: "Peace of Westphalia & 1618–1648 Reckoning",
        placeLabel: "Münster & Osnabrück, Germany",
        hook: "Civilian catastrophe of the Thirty Years' War, Simplicissimus satire, and the 1648 two-city peace treaties.",
        lenses: ["shocks", "peoples", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "holy-roman-empire",
    rulers: [
      {
        id: "r-westphalia-christina",
        name: "Christina, Queen of Sweden",
        role: "Queen of Sweden",
        reignLabel: "r. 1632–1654 CE",
        startYear: 1626,
        endYear: 1689,
        qid: "Q52937",
        highlight: true,
        blurb:
          "Pushed Swedish plenipotentiaries Axel Oxenstierna and Johan Adler Salvius to compromise and sign the 1648 Osnabrück Peace.",
      },
      {
        id: "r-westphalia-ferdinand-iii",
        name: "Ferdinand III",
        role: "Holy Roman Emperor",
        reignLabel: "r. 1637–1657 CE",
        startYear: 1608,
        endYear: 1657,
        parentIds: ["r-westphalia-christina"],
        edgeKind: "predecessor",
        qid: "Q150575",
        blurb:
          "Ratified the Westphalian constitutional settlement granting imperial estates territorial sovereignty and religious parity.",
      },
      {
        id: "r-westphalia-mazarin",
        name: "Cardinal Jules Mazarin",
        role: "Chief Minister of France",
        reignLabel: "1602–1661 CE",
        startYear: 1602,
        endYear: 1661,
        parentIds: ["r-westphalia-ferdinand-iii"],
        edgeKind: "predecessor",
        qid: "Q166056",
        blurb:
          "Directed French diplomacy at Münster securing Alsace and weakening Habsburg encirclement.",
      },
    ],
    contemporaries: [
      {
        name: "Shah Jahan",
        role: "Mughal Emperor",
        place: "Agra & Delhi",
        region: "south-asia",
        birthYear: 1592,
        deathYear: 1666,
        qid: "Q83672",
        blurb:
          "Completed the Taj Mahal and Shahjahanabad in 1648 the exact year European delegates signed peace in Münster.",
      },
      {
        name: "René Descartes",
        role: "Philosopher & Mathematician",
        place: "Leiden & Stockholm",
        region: "europe",
        birthYear: 1596,
        deathYear: 1650,
        qid: "Q9191",
        blurb:
          "Traveled from the newly recognized Dutch Republic to Queen Christina's Stockholm court immediately after the 1648 treaty.",
      },
      {
        name: "Zara Yaqob",
        role: "Ethiopian Philosopher",
        place: "Enfraz & Gondar",
        region: "africa",
        birthYear: 1599,
        deathYear: 1692,
        qid: "Q147677",
        blurb:
          "Composed his rationalist Hatata critique of sectarian religious wars in Ethiopia during the generation after Westphalia.",
      },
    ],
    entities: [
      {
        slug: "peace-of-westphalia",
        qid: "Q150995",
        wpTitle: "Peace of Westphalia",
        kind: "event",
        facet: "rulers",
        name: "Peace of Westphalia (1648)",
        subtitle: "Treaties of Münster & Osnabrück",
        dateLabel: "24 October 1648 CE",
        shortBlurb:
          "Ended the Thirty Years' and Eighty Years' Wars through simultaneous multilateral congresses recognizing sovereign state rights.",
        longBlurb:
          "Established legal parity among Catholic, Lutheran, and Reformed churches inside the Holy Roman Empire.",
        coords: [7.62, 51.96],
        facts: [["Cities", "Münster & Osnabrück"]],
        relatedSlugs: [
          "thirty-years-war",
          "grimmelshausen-simplicissimus",
          "christina-queen-of-sweden",
        ],
      },
      {
        slug: "thirty-years-war",
        qid: "Q2487",
        wpTitle: "Thirty Years' War",
        kind: "event",
        facet: "conflict",
        name: "Thirty Years' War",
        subtitle: "1618–1648 Central European catastrophe",
        dateLabel: "1618–1648 CE",
        shortBlurb:
          "Ravaged Central Europe with mercenary requisitions, crop collapse, and epidemic typhus, killing 4.5 to 8 million people.",
        longBlurb: "Disproportionately devastated rural peasants trapped between unpaid armies.",
        coords: [11.64, 52.13],
        facts: [["Toll", "~30% population loss in affected German lands"]],
        relatedSlugs: ["peace-of-westphalia", "grimmelshausen-simplicissimus"],
      },
      {
        slug: "grimmelshausen-simplicissimus",
        qid: "Q705839",
        wpTitle: "Simplicius Simplicissimus",
        kind: "work",
        facet: "voices",
        name: "Simplicius Simplicissimus",
        subtitle: "Grimmelshausen's biting picaresque war novel",
        dateLabel: "Published 1668 CE (set 1618–1648)",
        shortBlurb:
          "Satirized mercenary greed, clerical hypocrisy, and civilian terror through a German orphan swept through the Thirty Years' War.",
        longBlurb:
          "Drawn from author Hans Jakob Christoffel von Grimmelshausen's own wartime childhood in Gelnhausen and Hanau.",
        coords: [9.19, 50.2],
        facts: [["Author", "H. J. C. von Grimmelshausen (Q31220)"]],
        relatedSlugs: ["thirty-years-war", "peace-of-westphalia"],
      },
      {
        slug: "christina-queen-of-sweden",
        qid: "Q52937",
        wpTitle: "Christina, Queen of Sweden",
        kind: "person",
        facet: "rulers",
        name: "Queen Christina of Sweden",
        subtitle: "Westphalia peace broker & scholar-monarch",
        dateLabel: "1626–1689 CE",
        shortBlurb:
          "Overruled hawkish generals to finalize Sweden's 1648 Osnabrück signature and turned Stockholm into an academy.",
        longBlurb:
          "Abdicated in 1654 and moved to Rome, becoming a lifelong patron of music, astronomy, and libraries.",
        coords: [18.06, 59.33],
        facts: [["Reign", "1632–1654 CE"]],
        relatedSlugs: ["peace-of-westphalia", "thirty-years-war"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Treaty of Münster (Instrumentum Pacis Monasteriense, 24 October 1648)",
      author: "Plenipotentiaries of Münster & Osnabrück",
      dateline: "Münster, Westphalia · 24 October 1648 CE",
      year: 1648,
      origin: ["Münster", [7.62, 51.96]],
      destination: ["Vienna, Stockholm & Paris", [16.37, 48.21]],
      fallbackExcerpt:
        "There shall be a Christian and universal peace, and a perpetual, true, and sincere amity between all powers; and there shall be on both sides a perpetual oblivion and amnesty of all that has been done with hostility since the beginning of these troubles.",
      editorialContext:
        "Opening Article I & II formula from the 1648 Peace of Westphalia introducing general amnesty into multilateral European treaty law.",
    },
  },

  // =========================================================================
  // SOUTH ASIA (+3): 501..1000 (x1) + 1901..2024 (x2)
  // =========================================================================
  {
    slug: "mamallapuram-pallava-shankara-720",
    kind: "place",
    title: "Mamallapuram & Kanchipuram: Pallava Shore Temples, Grantha & Adi Shankara (720 CE)",
    subtitle:
      "Granite cliff bas-reliefs, Southeast Asian Grantha script transmission, and Advaita Vedanta debates along the Coromandel coast",
    eraLabel: "Pallava Golden Age · 690–820 CE",
    focalYear: 720,
    yearSpan: [690, 820],
    region: "south-asia",
    coords: [80.19, 12.62],
    zoom: 4.3,
    primaryQid: "Q208000",
    wpTitle: "Mahabalipuram",
    headline:
      "Carving chariot shrines and sea-washed granite pagodas at Mamallapuram while royal ateliers in Kanchipuram hosted Sanskrit-Tamil poetics, the Pallava coast exported Grantha letters across Southeast Asia and set the stage for Adi Shankara's philosophical synthesis.",
    paragraphs: [
      "As the Pallava port of Mamallapuram dispatched merchant fleets across the Bay of Bengal, architects under Narasimhavarman I and Narasimhavarman II (Rajasimha) abandoned perishable brick and timber to sculpt solid coastal granite. Along the seashore, Rajasimha erected the twin-towered Shore Temple facing dawn waves, while inland workshops carved the monolithic Pancha Rathas, cliffside Descent of the Ganges relief, and sandstone Kailasanathar sanctuary at Kanchipuram alongside poet-theoretician Daṇḍin's treatise on Sanskrit rhetoric.",
      "Crucially, Pallava chanceries standardized the angular Pallava Grantha script on copper plates and stone pillars—a letterform carried by Tamil and Sanskrit mariners straight to the Mekong, Java, Bali, and Burma, seeding Khmer, Javanese, and Thai alphabets. Within the same South Indian intellectual ferment, Kerala-born philosopher Adi Shankara debated Mimamsa ritualists and Buddhist logicians from Sringeri to Kanchipuram and Varanasi, formulating non-dual Advaita Vedanta commentaries.",
    ],
    watchFor: [
      "Connect Pallava Mamallapuram's 720 CE Grantha stone inscriptions directly to Southeast Asia's earliest Sanskrit stelae in Funan, Champa, and Java.",
      "Compare Kanchipuram's structural temples with Rashtrakuta rock-cut Ellora sixty years later in the western Deccan.",
    ],
    arcs: [
      {
        id: "arc-p8-mamallapuram-java-grantha",
        kind: "script",
        lenses: ["beliefs", "routes"],
        from: ["Mamallapuram & Kanchipuram", [80.19, 12.62]],
        to: ["Central Java & Mekong", [110.2, -7.6]],
        label: "Pallava Grantha Maritime Script Arc",
        summary:
          "Pallava-derived script shapes sailed across the Bay of Bengal to anchor Khmer, Old Javanese, and Thai alphabets.",
        dossierSlug: "borobudur-sailendra-java-800",
      },
      {
        id: "arc-p8-kanchi-ellora-deccan",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Kanchipuram (Kailasanathar)", [79.69, 12.84]],
        to: ["Ellora (Kailasa)", [75.18, 20.03]],
        label: "Kanchipuram to Ellora Temple Architecture",
        summary:
          "Chalukya and Rashtrakuta builders adapted Kanchipuram's Kailasanathar plan across Pattadakal and Ellora.",
        dossierSlug: "ellora-rashtrakuta-deccan-780",
      },
    ],
    beacons: [
      {
        id: "b-mamallapuram-pallava-shankara-720",
        title: "Pallava Mamallapuram & Shankara (720 CE)",
        placeLabel: "Mamallapuram & Kanchipuram, India",
        hook: "Coromandel sea-temples, Pallava Grantha script carried across Southeast Asia, and Adi Shankara's non-dual philosophy.",
        lenses: ["craft", "beliefs", "routes"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "late-pallava-empire",
    rulers: [
      {
        id: "r-pallava-mamalla",
        name: "Narasimhavarman I (Mamalla)",
        role: "Pallava Sovereign",
        reignLabel: "r. 630–668 CE",
        startYear: 630,
        endYear: 668,
        qid: "Q3537058",
        blurb:
          "Named Mamallapuram and initiated the rock-cut Pancha Rathas and cave sanctuaries along the Coromandel shore.",
      },
      {
        id: "r-pallava-rajasimha",
        name: "Narasimhavarman II (Rajasimha)",
        role: "Pallava Sovereign",
        reignLabel: "r. 700–728 CE",
        startYear: 700,
        endYear: 728,
        parentIds: ["r-pallava-mamalla"],
        edgeKind: "predecessor",
        qid: "Q707745",
        highlight: true,
        blurb:
          "Built the Mamallapuram Shore Temple and Kanchipuram Kailasanathar temple while sending embassies to Tang China.",
      },
    ],
    contemporaries: [
      {
        name: "Wu Zetian",
        role: "Empress Regnant of Zhou China",
        place: "Luoyang & Chang'an",
        region: "east-asia",
        birthYear: 624,
        deathYear: 705,
        qid: "Q9738",
        blurb:
          "Exchanged Buddhist and diplomatic envoys across maritime routes linking Tang-Zhou ports to Pallava South India.",
      },
      {
        name: "Al-Mansur",
        role: "Abbasid Caliph",
        place: "Baghdad",
        region: "west-asia-north-africa",
        birthYear: 714,
        deathYear: 775,
        qid: "Q31066",
        blurb:
          "Founded Baghdad in 762 CE and welcomed Indian mathematical astronomers during Adi Shankara's century.",
      },
    ],
    entities: [
      {
        slug: "shore-temple-mamallapuram",
        qid: "Q1144279",
        wpTitle: "Shore Temple",
        kind: "artifact",
        facet: "craft",
        name: "Shore Temple",
        subtitle: "8th-century granite structural sea shrine",
        dateLabel: "c. 700–728 CE",
        shortBlurb:
          "Earliest surviving structural granite temple on South India's coast, combining Shiva and Vishnu shrines overlooking the Bay of Bengal.",
        longBlurb:
          "Its pyramidal vimana silhouettes guided coastal navigators for centuries as one of the Seven Pagodas.",
        coords: [80.199, 12.616],
        facts: [["Patron", "Narasimhavarman II (Rajasimha)"]],
        relatedSlugs: ["narasimhavarman-ii", "grantha-script", "adi-shankara"],
      },
      {
        slug: "adi-shankara",
        qid: "Q180967",
        wpTitle: "Adi Shankara",
        kind: "person",
        facet: "beliefs",
        name: "Adi Shankara",
        subtitle: "Philosopher & Advaita Vedanta systematizer",
        dateLabel: "c. 8th–early 9th c. CE",
        shortBlurb:
          "Traveled on foot across India authoring crisp commentaries on the Upanishads, Brahmasutras, and Bhagavad Gita.",
        longBlurb:
          "Established four monastic mathas at Sringeri, Dwaraka, Puri, and Joshimath linking distant scholarly circuits.",
        coords: [76.43, 10.17],
        facts: [["Birthplace", "Kalady, Kerala"]],
        relatedSlugs: ["grantha-script", "shore-temple-mamallapuram"],
      },
      {
        slug: "narasimhavarman-ii",
        qid: "Q707745",
        wpTitle: "Narasimhavarman II",
        kind: "person",
        facet: "rulers",
        name: "Narasimhavarman II (Rajasimha)",
        subtitle: "Pallava temple-builder & Tang envoy",
        dateLabel: "r. 700–728 CE",
        shortBlurb:
          "Constructed Mamallapuram's Shore Temple and Kanchipuram's Kailasanathar Temple (Q2728976) while patronizing poet Daṇḍin.",
        longBlurb:
          "Tang court records note Rajasimha dispatching ambassadors who built a temple for Indian sailors in southern China.",
        coords: [79.69, 12.84],
        facts: [["Title", "Rajasimha ('Lion among Kings')"]],
        relatedSlugs: ["shore-temple-mamallapuram", "grantha-script"],
      },
      {
        slug: "grantha-script",
        qid: "Q1119274",
        wpTitle: "Grantha script",
        kind: "work",
        facet: "voices",
        name: "Pallava Grantha Script",
        subtitle: "South Indian Sanskrit & Southeast Asian ancestor script",
        dateLabel: "5th–8th c. CE onward",
        shortBlurb:
          "Equipped South Indian and Southeast Asian scribes to write full Sanskrit consonant clusters on stone and palm leaf.",
        longBlurb:
          "Gave rise directly to Khmer, Old Javanese Kawi, Thai, Lao, and modern Malayalam scripts.",
        coords: [79.69, 12.84],
        facts: [["Meaning", "'Book / knot' (grantha)"]],
        relatedSlugs: ["shore-temple-mamallapuram", "adi-shankara"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Adi Shankara — Vivekachudamani / Upadeshasahasri (On Inquiry & Self-Knowledge, c. 8th c. CE)",
      author: "Adi Shankara",
      dateline: "Kalady / Kanchipuram · c. 8th c. CE",
      year: 780,
      origin: ["Kanchipuram", [79.69, 12.84]],
      destination: ["Sringeri & Varanasi", [75.25, 13.42]],
      fallbackExcerpt:
        "Neither birth, nor ritual lineage, nor wealth frees the mind from error; only discriminating inquiry, like lamp-light clearing darkness in a courtyard, reveals reality as undivided.",
      editorialContext:
        "Philosophical prose summary faithful to Adi Shankara's Sanskrit commentaries on non-dual inquiry.",
    },
  },
  {
    slug: "madras-ramanujan-notebooks-1914",
    kind: "place",
    title:
      "Kumbakonam, Madras & Cambridge: Srinivasa Ramanujan's Notebooks & Infinite Series (1914 CE)",
    subtitle:
      "Slate-chalk proofs from a Tamil temple town, Port Trust ledgers, and mock theta functions carried to Trinity College",
    eraLabel: "Modern Mathematical Breakthrough · 1909–1920 CE",
    focalYear: 1914,
    yearSpan: [1909, 1920],
    region: "south-asia",
    coords: [80.27, 13.08],
    zoom: 4.3,
    primaryQid: "Q83163",
    wpTitle: "Srinivasa Ramanujan",
    headline:
      "Filing freight bills as a thirty-rupee Madras Port Trust clerk while filling bound notebooks with modular identities, Srinivasa Ramanujan mailed nine pages of original theorems to Cambridge in 1913—launching one of mathematics' deepest collaborations.",
    paragraphs: [
      "Growing up in a cramped Kumbakonam lane with little more than George Shoobridge Carr's formula synopsis, Srinivasa Ramanujan worked through partitions, continued fractions, and hypergeometric series on slate before copying final results—without intermediate steps—into thick bound notebooks to save costly paper. Losing college scholarships because he studied pure mathematics instead of required English exams, he survived on tutoring and a clerkship at the Madras Port Trust, backed by Indian Mathematical Society founder V. Ramaswamy Aiyer and chief accountant S. Narayana Iyer.",
      "Encouraged by Madras mentors, Ramanujan sent dense theorem sheets in January 1913 to Cambridge analyst G. H. Hardy, who recognized formulas 'I had never seen anything in the least like before.' Boarding a steamship from Madras in 1914, Ramanujan co-authored breakthroughs in integer partitions, highly composite numbers, and the Ramanujan tau function—and even on his tuberculosis deathbed in 1920 mailed Hardy his 'lost notebook' of mock theta functions still powering string theory and black-hole entropy math.",
    ],
    watchFor: [
      "Trace South Indian mathematics across four centuries from Sangamagrama Madhava's 1530 Kerala series to Ramanujan's 1914 Madras–Cambridge papers.",
      "Pair Ramanujan's 1914 voyage with Calcutta and Dhaka physicists Bose, Saha, and Raman a decade later.",
    ],
    arcs: [
      {
        id: "arc-p8-madras-cambridge-1914",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Madras Port Trust", [80.29, 13.09]],
        to: ["Trinity College, Cambridge", [0.12, 52.21]],
        label: "1913–1914 Theorem Letters & Voyage",
        summary:
          "Nine pages of unproved identities mailed from Madras brought Ramanujan to Trinity College, Cambridge in April 1914.",
        dossierSlug: "calcutta-dhaka-physics-1924",
      },
      {
        id: "arc-p8-kumbakonam-kerala-series",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Sangamagrama (Kerala)", [76.21, 10.35]],
        to: ["Kumbakonam & Madras", [79.38, 10.96]],
        label: "South Indian Infinite Series Tradition",
        summary:
          "From sixteenth-century Kerala trig series to Ramanujan's notebooks, South India pioneered fast-converging pi and partition expansions.",
        dossierSlug: "kerala-mathematics-malabar-1530",
      },
    ],
    beacons: [
      {
        id: "b-madras-ramanujan-notebooks-1914",
        title: "Ramanujan: Madras to Cambridge (1914)",
        placeLabel: "Kumbakonam & Chennai, India",
        hook: "Port Trust clerkship, Indian Mathematical Society journals, and notebooks transforming number theory.",
        lenses: ["craft", "voices", "routes"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "british-raj",
    rulers: [
      {
        id: "r-ramanujan-self",
        name: "Srinivasa Ramanujan",
        role: "Mathematician & Fellow of the Royal Society",
        reignLabel: "1887–1920 CE",
        startYear: 1887,
        endYear: 1920,
        qid: "Q83163",
        highlight: true,
        blurb:
          "Independently rediscovered and extended elliptic integrals, mock theta functions, and asymptotic partition formulas.",
      },
      {
        id: "r-ramanujan-aiyer",
        name: "V. Ramaswamy Aiyer",
        role: "Founder of the Indian Mathematical Society",
        reignLabel: "1871–1936 CE",
        startYear: 1871,
        endYear: 1936,
        parentIds: ["r-ramanujan-self"],
        edgeKind: "predecessor",
        qid: "Q7906208",
        blurb:
          "Inspected Ramanujan's notebooks in 1910, launched his first published problems, and arranged Madras patronage.",
      },
      {
        id: "r-ramanujan-hardy",
        name: "G. H. Hardy",
        role: "Cambridge Analyst & Collaborator",
        reignLabel: "1877–1947 CE",
        startYear: 1877,
        endYear: 1947,
        parentIds: ["r-ramanujan-aiyer"],
        edgeKind: "predecessor",
        qid: "Q184337",
        blurb:
          "Recognized Ramanujan's 1913 Madras letter as genuine mathematical genius and co-developed the Hardy-Ramanujan circle method.",
      },
    ],
    contemporaries: [
      {
        name: "Emmy Noether",
        role: "Algebraist & Symmetry Theorist",
        place: "Erlangen & Göttingen",
        region: "europe",
        birthYear: 1882,
        deathYear: 1935,
        qid: "Q7099",
        blurb:
          "Proved Noether's Theorem in Göttingen in 1918 the same year Ramanujan was elected Fellow of the Royal Society.",
      },
      {
        name: "Rabindranath Tagore",
        role: "Poet & Educator",
        place: "Santiniketan, Bengal",
        region: "south-asia",
        birthYear: 1861,
        deathYear: 1941,
        qid: "Q7241",
        blurb:
          "Awarded the 1913 Nobel Prize in Literature months after Ramanujan mailed his first theorem packet from Madras.",
      },
      {
        name: "Albert Einstein",
        role: "Theoretical Physicist",
        place: "Zurich & Berlin",
        region: "europe",
        birthYear: 1879,
        deathYear: 1955,
        qid: "Q937",
        blurb:
          "Published General Relativity in 1915 while Ramanujan and Hardy worked across wartorn Europe's mathematical isolation.",
      },
    ],
    entities: [
      {
        slug: "srinivasa-ramanujan",
        qid: "Q83163",
        wpTitle: "Srinivasa Ramanujan",
        kind: "person",
        facet: "craft",
        name: "Srinivasa Ramanujan",
        subtitle: "Self-taught mathematical visionary of Kumbakonam & Madras",
        dateLabel: "1887–1920 CE",
        shortBlurb:
          "Compiled nearly four thousand original identities across three early notebooks and his final 1920 mock-theta pages.",
        longBlurb:
          "Supported by his wife Janakiammal and Madras Port Trust colleagues while navigating British wartime rationing and illness.",
        coords: [79.38, 10.96],
        facts: [["Hometown", "Erode & Kumbakonam, Tamil Nadu"]],
        relatedSlugs: ["ramanujan-lost-notebooks", "indian-mathematical-society"],
      },
      {
        slug: "ramanujan-lost-notebooks",
        qid: "Q7288992",
        wpTitle: "Ramanujan's lost notebook",
        kind: "work",
        facet: "craft",
        name: "Ramanujan's Notebooks",
        subtitle: "Four bound manuscripts & 1920 deathbed sheets",
        dateLabel: "c. 1903–1920 CE",
        shortBlurb:
          "Packed with q-series, modular equations, and mock theta functions rediscovered in Trinity College Library in 1976.",
        longBlurb:
          "Mathematicians spent the next century proving the concise identities Ramanujan wrote down without scratch steps.",
        coords: [80.27, 13.08],
        facts: [["Contents", "~650 final-year mock-theta formulas"]],
        relatedSlugs: ["srinivasa-ramanujan", "indian-mathematical-society"],
      },
      {
        slug: "indian-mathematical-society",
        qid: "Q6020928",
        wpTitle: "Indian Mathematical Society",
        kind: "event",
        facet: "beliefs",
        name: "Indian Mathematical Society",
        subtitle: "Founded 1907 · Early Indian research journal",
        dateLabel: "1907 CE onward",
        shortBlurb:
          "Published Ramanujan's first 1911 paper on Bernoulli numbers and fostered Indian university research networks.",
        longBlurb:
          "Connected college teachers in Poona, Madras, and Kumbakonam across colonial presidency borders.",
        coords: [80.27, 13.08],
        facts: [["Founder", "V. Ramaswamy Aiyer"]],
        relatedSlugs: ["srinivasa-ramanujan", "ramanujan-lost-notebooks"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Srinivasa Ramanujan — First Letter to G. H. Hardy from Madras Port Trust (16 January 1913)",
      author: "Srinivasa Ramanujan",
      dateline: "Summer House, Triplicane, Madras · 16 January 1913 CE",
      year: 1913,
      origin: ["Madras (Chennai)", [80.27, 13.08]],
      destination: ["Cambridge, England", [0.12, 52.21]],
      fallbackExcerpt:
        "Dear Sir, I beg to introduce myself to you as a clerk in the Accounts Department of the Port Trust Office at Madras on a salary of only £20 per annum. I am now about 23 years of age. I have had no University education but I have undergone the ordinary school course. After leaving school I have been employing the spare time at my disposal to work at Mathematics.",
      editorialContext:
        "Opening lines of Ramanujan's January 1913 Madras letter enclosing nine pages of theorems that altered twentieth-century number theory.",
    },
  },
  {
    slug: "mahad-ambedkar-satyagraha-1927",
    kind: "place",
    title: "Mahad & Bombay: Ambedkar's Chavdar Tank Satyagraha & Constitutional Equality (1927 CE)",
    subtitle:
      "Drawing water from a public reservoir, burning the Manusmriti, Bahishkrit Bharat journalism, and drafting India's Constitution",
    eraLabel: "Anti-Caste Civil Rights & Constitutionalism · 1924–1950 CE",
    focalYear: 1927,
    yearSpan: [1924, 1950],
    region: "south-asia",
    coords: [73.42, 18.08],
    zoom: 4.3,
    primaryQid: "Q17009209",
    wpTitle: "Mahad Satyagraha",
    headline:
      "Marching three thousand delegates to Mahad's public Chavdar Tank in March 1927 to drink water barred by caste custom, B. R. Ambedkar anchored modern Indian constitutionalism in equal human dignity.",
    paragraphs: [
      "Although Bombay's legislative council had passed the 1923 Bole Resolution opening public wells and reservoirs to all citizens regardless of caste, local elites across Maharashtra continued barring Dalit families from municipal water. On 20 March 1927, jurist and economist Bhimrao Ramji Ambedkar led thousands of men and women—backed through years of austerity by his wife Ramabai Ambedkar—to the stone steps of Mahad's Chavdar Tank, where he cupped water in his palms to assert civic equality before returning in December 1927 for a second conference that publicly burned the Manusmriti's graded inequality clauses.",
      "Defending the movement in his fortnightly Marathi newspaper Bahishkrit Bharat and later in Annihilation of Caste (1936), Ambedkar insisted that political freedom without dismantling social hierarchy would merely replace colonial rulers with domestic privilege. Two decades later, as Chair of India's Drafting Committee alongside Hansa Mehta and Constituent Assembly peers, he embedded enforceable fundamental rights, universal adult suffrage, and the constitutional abolition of untouchability into the 1950 Constitution of India.",
    ],
    watchFor: [
      "Read Ambedkar's 1927–1936 civil-rights writing alongside Frederick Douglass's 1845 abolitionist press and the 1929 Aba Women's War.",
      "Follow the line from Mahad's municipal water steps to the Fundamental Rights articles of the 1950 Indian Constitution.",
    ],
    arcs: [
      {
        id: "arc-p8-mahad-bombay-delhi",
        kind: "diplomacy",
        lenses: ["voices", "peoples"],
        from: ["Mahad & Bombay", [73.42, 18.08]],
        to: ["New Delhi (Constituent Assembly)", [77.21, 28.61]],
        label: "Mahad Satyagraha to 1950 Constitution",
        summary:
          "Civil-rights struggles over public water and temple roads directly shaped Article 15 and Article 17 of India's Constitution.",
        dossierSlug: "india-partition-1947",
      },
      {
        id: "arc-p8-mahad-calcutta-press",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Bombay (Bahishkrit Bharat)", [72.88, 19.08]],
        to: ["Calcutta & London", [88.36, 22.57]],
        label: "Indian Reform & Print Constitutionalism",
        summary:
          "Vernacular newspapers turned legal petitions and human-rights critiques into mass civic education.",
        dossierSlug: "calcutta-rammohun-press-1823",
      },
    ],
    beacons: [
      {
        id: "b-mahad-ambedkar-satyagraha-1927",
        title: "Mahad Satyagraha & Constitutionalism (1927)",
        placeLabel: "Mahad & Mumbai, India",
        hook: "Chavdar Tank civil-rights march, Annihilation of Caste, Ramabai Ambedkar, and India's constitutional foundation.",
        lenses: ["voices", "peoples", "beliefs"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "british-raj",
    rulers: [
      {
        id: "r-mahad-ambedkar",
        name: "B. R. Ambedkar",
        role: "Jurist, Economist & Constitutional Architect",
        reignLabel: "1891–1956 CE",
        startYear: 1891,
        endYear: 1956,
        qid: "Q231690",
        highlight: true,
        blurb:
          "Led the 1927 Mahad Satyagraha, founded Bahishkrit Hitakarini Sabha, and chaired the Constituent Assembly Drafting Committee.",
      },
      {
        id: "r-mahad-ramabai",
        name: "Ramabai Ambedkar",
        role: "Organizer & Partner in Struggle",
        reignLabel: "1898–1935 CE",
        startYear: 1898,
        endYear: 1935,
        parentIds: ["r-mahad-ambedkar"],
        edgeKind: "consort",
        qid: "Q19812241",
        blurb:
          "Sustained the Ambedkar household and Bombay community hostels while B. R. Ambedkar completed degrees in New York and London.",
      },
      {
        id: "r-mahad-hansa-mehta",
        name: "Hansa Jivraj Mehta",
        role: "Constituent Assembly Reformer & UN Delegate",
        reignLabel: "1897–1995 CE",
        startYear: 1897,
        endYear: 1995,
        parentIds: ["r-mahad-ambedkar"],
        edgeKind: "predecessor",
        qid: "Q5650929",
        blurb:
          "Served in the Constituent Assembly alongside Ambedkar and secured 'all human beings' in the 1948 Universal Declaration.",
      },
    ],
    contemporaries: [
      {
        name: "Nwanyeruwa of Oloko",
        role: "Igbo Women's War Organizer",
        place: "Oloko, Nigeria",
        region: "africa",
        birthYear: 1885,
        deathYear: 1945,
        qid: "Q96220164",
        blurb:
          "Mobilized southeastern Nigerian women in 1929 two years after Ambedkar's Mahad Satyagraha.",
      },
      {
        name: "Hannah Arendt",
        role: "Political Philosopher",
        place: "Marburg & New York",
        region: "europe",
        birthYear: 1906,
        deathYear: 1975,
        qid: "Q60025",
        blurb:
          "Examined statelessness and 'the right to have rights' in the same mid-century moment Ambedkar drafted India's Constitution.",
      },
      {
        name: "Lu Xun",
        role: "Satirist & Essayist",
        place: "Shanghai & Beijing",
        region: "east-asia",
        birthYear: 1881,
        deathYear: 1936,
        qid: "Q23114",
        blurb:
          "Dissected inherited social hierarchies in vernacular Chinese fiction during the exact decades of Mahad and Annihilation of Caste.",
      },
    ],
    entities: [
      {
        slug: "mahad-satyagraha",
        qid: "Q17009209",
        wpTitle: "Mahad Satyagraha",
        kind: "event",
        facet: "conflict",
        name: "Mahad Chavdar Tank March",
        subtitle: "20 March 1927 civil-rights watershed",
        dateLabel: "1927 CE",
        shortBlurb:
          "Affirmed equal public access to municipal water in Konkan Maharashtra and established 20 March as Social Empowerment Day.",
        longBlurb:
          "Culminated in ten years of successful litigation affirming public tank access in Bombay courts.",
        coords: [73.42, 18.08],
        facts: [["Site", "Chavdar Tank, Mahad, Raigad"]],
        relatedSlugs: ["annihilation-of-caste", "ramabai-ambedkar", "constitution-of-india"],
      },
      {
        slug: "annihilation-of-caste",
        qid: "Q16134186",
        wpTitle: "Annihilation of Caste",
        kind: "work",
        facet: "voices",
        name: "Annihilation of Caste",
        subtitle: "1936 sociological & moral critique",
        dateLabel: "1936 CE",
        shortBlurb:
          "Undelivered presidential address arguing democracy requires 'liberty, equality, and fraternity'—an endogamy-breaking social revolution.",
        longBlurb:
          "Self-published by Ambedkar in Bombay after organizers balked at his refusal to soften its critique of scriptural caste.",
        coords: [72.88, 19.08],
        facts: [["Author", "B. R. Ambedkar"]],
        relatedSlugs: ["mahad-satyagraha", "constitution-of-india"],
      },
      {
        slug: "ramabai-ambedkar",
        qid: "Q19812241",
        wpTitle: "Ramabai Ambedkar",
        kind: "person",
        facet: "daily-life",
        name: "Ramabai Ambedkar",
        subtitle: "Working-class organizer & steady mainstay",
        dateLabel: "1898–1935 CE",
        shortBlurb:
          "Rolled dung cakes and carried firewood in Bombay chawls to keep the family afloat through four children's deaths and Ambedkar's legal studies.",
        longBlurb:
          "Remembered across Maharashtra as 'Ramai' for quiet resolve enabling the anti-caste movement.",
        coords: [72.84, 19.01],
        facts: [["Neighborhood", "BDD Chawls & Parel, Bombay"]],
        relatedSlugs: ["mahad-satyagraha", "annihilation-of-caste"],
      },
      {
        slug: "constitution-of-india",
        qid: "Q477108",
        wpTitle: "Constitution of India",
        kind: "work",
        facet: "rulers",
        name: "Constitution of India",
        subtitle: "Adopted 26 November 1949 · In force 1950",
        dateLabel: "1946–1950 CE",
        shortBlurb:
          "Enacted universal adult suffrage for every adult citizen overnight, outlawing untouchability and safeguarding minority and gender rights.",
        longBlurb:
          "Ambedkar warned on 25 November 1949 that constitutional democracy would fail if social and economic inequality endured.",
        coords: [77.21, 28.61],
        facts: [["Drafting Chair", "B. R. Ambedkar"]],
        relatedSlugs: ["mahad-satyagraha", "annihilation-of-caste"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "B. R. Ambedkar — Closing Warning to the Constituent Assembly (25 November 1949)",
      author: "B. R. Ambedkar",
      dateline: "New Delhi · 25 November 1949 CE",
      year: 1949,
      origin: ["Mahad & Bombay", [73.42, 18.08]],
      destination: ["New Delhi", [77.21, 28.61]],
      fallbackExcerpt:
        "On the 26th of January 1950, we are going to enter into a life of contradictions. In politics we will have equality and in social and economic life we will have inequality. How long shall we continue to deny equality in our social and economic life? If we continue to deny it for long, we will do so only by putting our political democracy in peril.",
      editorialContext:
        "Verbatim passage from Ambedkar's historic 25 November 1949 address to the Constituent Assembly of India.",
    },
  },

  // =========================================================================
  // SOUTHEAST ASIA & OCEANIA (+3): <= -500 (x1) + -499..0 (x1) + 1..500 (x1)
  // =========================================================================
  {
    slug: "lapita-oceanic-voyaging-1000bce",
    kind: "place",
    title: "Bismarck Archipelago to Tonga: Lapita Outriggers & Dentate-Stamped Pottery (1000 BCE)",
    subtitle:
      "Talasea volcanic obsidian blades, double-hulled canoes crossing open Melanesian waters, and the ancestral pulse of Polynesia",
    eraLabel: "Oceanic Neolithic Expansion · 1500–500 BCE",
    focalYear: -1000,
    yearSpan: [-1500, -500],
    region: "southeast-asia-oceania",
    coords: [166.28, -10.27],
    zoom: 4.1,
    primaryQid: "Q1021436",
    wpTitle: "Lapita culture",
    headline:
      "Within just three centuries around 1000 BCE, Lapita navigators sailed outrigger canoes across four thousand kilometers of open Pacific from New Britain to Tonga and Samoa, carrying taro, pigs, obsidian tools, and intricately stamped red pottery.",
    paragraphs: [
      "Emerging in the Bismarck Archipelago off New Guinea around 1500 BCE, Austronesian-speaking seafarers fused maritime canoe engineering with Island Southeast Asian horticulture. Launching beyond the sight of land across the Solomon Islands, Vanuatu, New Caledonia, Fiji, and Tonga, Lapita voyages marked humanity's earliest deliberate settlement of Remote Oceania—tracking sea-bird flights, seasonal wind reversals, and ocean swell patterns.",
      "Every coastal Lapita hamlet left behind unmistakable signatures: obsidian flakes traded up to three thousand kilometers from Talasea volcanoes in New Britain, shell fishhooks and arm-rings, and sand-tempered earthenware vessels stamped with comb-toothed geometric faces. At Teouma on Efate in Vanuatu, burials reveal ancestral ritual respect for voyagers whose descendants later carried star-compass wayfinding east to Tahiti, Rapa Nui, Hawaii, and Aotearoa.",
    ],
    watchFor: [
      "Follow the Oceanic navigation arc forward two millennia from Lapita's 1000 BCE Reef Islands landings to 900 CE Polynesian double-hulled wayfinding and 1976 Hōkūleʻa.",
      "Notice how Talasea obsidian moved thousands of kilometers eastward across island chains without metal or written contracts.",
    ],
    arcs: [
      {
        id: "arc-p8-talasea-reef-tonga",
        kind: "migration",
        lenses: ["routes", "peoples"],
        from: ["Talasea (New Britain)", [150.06, -5.29]],
        to: ["Reef Islands & Tonga", [166.28, -10.27]],
        label: "Lapita Remote Oceania Horizon",
        summary:
          "Outrigger voyages carried Talasea obsidian, taro shoots, and stamped pottery 4,500 km eastward into Fiji, Tonga, and Samoa.",
        dossierSlug: "polynesia-wayfinding-900",
      },
      {
        id: "arc-p8-lapita-budj-bim-parallel",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Reef / Santa Cruz Islands", [166.28, -10.27]],
        to: ["Budj Bim (Victoria)", [141.92, -38.06]],
        label: "Ancient Pacific & Australian Engineering",
        summary:
          "While Gunditjmara builders tended stone eel traps in southern Australia, Lapita sailors settled Remote Oceania.",
        dossierSlug: "budj-bim-eel-aquaculture-1500bce",
      },
    ],
    beacons: [
      {
        id: "b-lapita-oceanic-voyaging-1000bce",
        title: "Lapita Outrigger Voyagers (1000 BCE)",
        placeLabel: "Bismarck Archipelago to Vanuatu & Tonga",
        hook: "Comb-stamped pottery, long-range volcanic obsidian trade, and the first settlement of Remote Oceania.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-lapita-bismarck-navigators",
        name: "Bismarck Archipelago Wayfinders",
        role: "Early Oceanic Canoe Builders",
        reignLabel: "c. 1500–1100 BCE",
        startYear: -1500,
        endYear: -1100,
        qid: "Q1021436",
        highlight: true,
        blurb:
          "Pioneered blue-water crossings beyond the Solomon Islands using double-outrigger vessels and seasonal wind timing.",
      },
      {
        id: "r-lapita-teouma-potters",
        name: "Reef–Santa Cruz & Teouma Pottery Clans",
        role: "Oceanic Exchange Communities",
        reignLabel: "c. 1100–800 BCE",
        startYear: -1100,
        endYear: -800,
        parentIds: ["r-lapita-bismarck-navigators"],
        edgeKind: "predecessor",
        qid: "Q7701210",
        blurb:
          "Maintained two-way canoe exchange links hauling Talasea obsidian and red-slipped ceremonial bowls across the Coral Sea.",
      },
    ],
    contemporaries: [
      {
        name: "Lady Fu Hao",
        role: "Shang General & High Priestess",
        place: "Anyang, China",
        region: "east-asia",
        birthYear: -1250,
        deathYear: -1190,
        qid: "Q270018",
        blurb:
          "Led military campaigns and cowrie-shell ritual burials in Late Shang China as Lapita pottery spread east of New Guinea.",
      },
      {
        name: "Queen Hatshepsut",
        role: "18th Dynasty Pharaoh",
        place: "Thebes, Egypt",
        region: "africa",
        birthYear: -1507,
        deathYear: -1458,
        qid: "Q129234",
        blurb:
          "Dispatched Red Sea fleets to Punt during the formative centuries of Lapita outrigger settlement in the Bismarck islands.",
      },
    ],
    entities: [
      {
        slug: "lapita-pottery-horizon",
        qid: "Q1021436",
        wpTitle: "Lapita culture",
        kind: "artifact",
        facet: "craft",
        name: "Lapita Stamped Ware",
        subtitle: "Dentate-stamped red-slip Oceanic ceramics",
        dateLabel: "c. 1500–500 BCE",
        shortBlurb:
          "Distinctive comb-impressed faces and interlocking geometric bands tracing ancestral Austronesian settlement across 4,500 km.",
        longBlurb: "Named after the coastal site of Lapita on Grande Terre, New Caledonia.",
        coords: [164.86, -21.08],
        facts: [["Range", "New Britain to Samoa"]],
        relatedSlugs: ["talasea-obsidian-trade", "teouma-lapita-cemetery"],
      },
      {
        slug: "talasea-obsidian-trade",
        qid: "Q7678925",
        wpTitle: "Talasea",
        kind: "event",
        facet: "exchange",
        name: "Talasea Obsidian Network",
        subtitle: "3,000-km maritime volcanic glass exchange",
        dateLabel: "c. 1350–800 BCE",
        shortBlurb:
          "Sharp black volcanic glass flaked on New Britain's Willaumez Peninsula turned up in Reef Islands, Vanuatu, and Fiji sites.",
        longBlurb:
          "Chemical sourcing proves repeated multi-generation return voyages across open Pacific channels.",
        coords: [150.06, -5.29],
        facts: [["Material", "New Britain volcanic obsidian"]],
        relatedSlugs: ["lapita-pottery-horizon", "teouma-lapita-cemetery"],
      },
      {
        slug: "teouma-lapita-cemetery",
        qid: "Q7701210",
        wpTitle: "Teouma",
        kind: "artifact",
        facet: "beliefs",
        name: "Teouma Cemetery",
        subtitle: "Oldest Remote Oceania burial ground (Efate)",
        dateLabel: "c. 1050–900 BCE",
        shortBlurb:
          "Held sixty-eight ancestral Lapita graves arranged alongside shell rings and large ceremonial cylinder pots.",
        longBlurb:
          "Ancient DNA from Teouma confirmed early Remote Oceanian colonists descended directly from Austronesian voyagers.",
        coords: [168.38, -17.78],
        facts: [["Island", "Efate, Vanuatu"]],
        relatedSlugs: ["lapita-pottery-horizon", "talasea-obsidian-trade"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Teouma & Reef Islands Archaeological Record (Oral & Material Wayfinding Witness, c. 1000 BCE)",
      author: "Lapita Maritime Tradition (reconstructed ethnographic commentary)",
      dateline: "Reef Islands & Efate · c. 1000 BCE",
      year: -1000,
      origin: ["Talasea (New Britain)", [150.06, -5.29]],
      destination: ["Teouma (Efate, Vanuatu)", [168.38, -17.78]],
      fallbackExcerpt:
        "Sailing eastward into seasonal westerlies rather than waiting for chance drift, outrigger crews carried seed-taro, breadfruit shoots, and New Britain obsidian blades to establish paired island gardens with return paths kept open behind them.",
      editorialContext:
        "Empirical synthesis of Lapita upwind-voyaging strategy corroborated by Reef Islands and Teouma obsidian sourcing.",
    },
  },
  {
    slug: "sa-huynh-maritime-beads-200bce",
    kind: "place",
    title:
      "Sa Huỳnh & Khao Sam Kaeo: Nephrite Ear-Pendants, Iron & South China Sea Beads (200 BCE)",
    subtitle:
      "Double-headed animal jade ornaments, coastal jar burials, and Indo-Pacific glass workshops spanning Vietnam, Taiwan, and Thailand",
    eraLabel: "Iron Age Maritime Southeast Asia · 500 BCE–100 CE",
    focalYear: -200,
    yearSpan: [-500, 50],
    region: "southeast-asia-oceania",
    coords: [109.04, 14.66],
    zoom: 4.3,
    primaryQid: "Q2000186",
    wpTitle: "Sa Huỳnh culture",
    headline:
      "Centuries before European ships entered Asian seas, Sa Huỳnh communities along central Vietnam's dunes forged iron tools, buried elders in tall clay jars, and traded Taiwanese nephrite ear-pendants and Indian carnelian across the South China Sea.",
    paragraphs: [
      "Occupying sandy coastal lagoons from Quảng Bình to the Mekong fringe, Sa Huỳnh settlements mastered ironworking and terracotta jar burials—laying funerary goods of iron sickles, socketed axes, bronze bells, and fine pottery beside sea-facing dunes. Far from insular hamlets, Sa Huỳnh artisans plugged into a busy circum-South China Sea circuit connecting Luzon in the Philippines, Sarawak in Borneo, eastern Taiwan, and Khao Sam Kaeo on Thailand's Kra Isthmus.",
      "Chemical fingerprinting of translucent green Fengtian nephrite recovered from Sa Huỳnh graves proves raw jade traveled over two thousand kilometers by boat from eastern Taiwan to Vietnamese and Philippine lapidaries, who carved unmistakable three-pointed lingling-o and twin-headed beast ear pendants. Simultaneously, glass and carnelian workshops at Khao Sam Kaeo and Sa Huỳnh fused Indian bead-drilling know-how with Southeast Asian raw minerals—building the maritime trade spine out of which Champa later grew.",
    ],
    watchFor: [
      "Compare central Vietnam's Sa Huỳnh coastal bead and iron workshops with northern Vietnam's Đông Sơn bronze drums in the same centuries.",
      "Track how Taiwanese nephrite lingling-o pendants mapped an integrated South China Sea Austronesian-Austroasiatic exchange sphere.",
    ],
    arcs: [
      {
        id: "arc-p8-taiwan-sa-huynh-jade",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: ["Hualien (Taiwan Nephrite)", [121.6, 23.97]],
        to: ["Sa Huỳnh & Palawan", [109.04, 14.66]],
        label: "Fengtian Nephrite Lingling-o Circuit",
        summary:
          "Raw green nephrite from eastern Taiwan traveled across open South China Sea channels to Philippine and Vietnamese workshops.",
      },
      {
        id: "arc-p8-khao-sam-kaeo-sa-huynh",
        kind: "craft",
        lenses: ["routes", "craft"],
        from: ["Khao Sam Kaeo (Kra Isthmus)", [99.18, 10.52]],
        to: ["Sa Huỳnh (Quảng Ngãi)", [109.04, 14.66]],
        label: "Kra Isthmus–Vietnam Glass & Carnelian Link",
        summary:
          "Early Indo-Pacific glass beads, etched carnelian, and iron blades linked the Thai-Malay peninsula directly to central Vietnam.",
        dossierSlug: "ban-chiang-dong-son-300bce",
      },
    ],
    beacons: [
      {
        id: "b-sa-huynh-maritime-beads-200bce",
        title: "Sa Huỳnh Beads & Jade Circuits (200 BCE)",
        placeLabel: "Sa Huỳnh, Quảng Ngãi, Vietnam",
        hook: "Coastal jar burials, Taiwanese nephrite ear-pendants, iron craft, and early South China Sea bead networks.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-sa-huynh-jar-guilds",
        name: "Sa Huỳnh Coastal Iron & Jar Guilds",
        role: "Central Vietnamese Maritime Communities",
        reignLabel: "c. 500 BCE–100 CE",
        startYear: -500,
        endYear: 100,
        qid: "Q2000186",
        highlight: true,
        blurb:
          "Operated iron bloomeries, lagoon fisheries, and sand-dune jar cemeteries linking Taiwan, Borneo, and central Vietnam.",
      },
      {
        id: "r-sa-huynh-kra-artisans",
        name: "Khao Sam Kaeo Port Lapidaries",
        role: "Kra Isthmus Stone & Glass Specialists",
        reignLabel: "c. 400–100 BCE",
        startYear: -400,
        endYear: -100,
        parentIds: ["r-sa-huynh-jar-guilds"],
        edgeKind: "predecessor",
        qid: "Q28762986",
        blurb:
          "Hosted resident Indian and Southeast Asian bead-cutters working hard-stone carnelian, agate, and potash glass.",
      },
    ],
    contemporaries: [
      {
        name: "Sima Qian",
        role: "Han Grand Historian",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: -145,
        deathYear: -86,
        qid: "Q9372",
        blurb:
          "Completed the Shiji in Chang'an as Han ships began eyeing coastal trade along the Gulf of Tonkin south toward Sa Huỳnh.",
      },
      {
        name: "Emperor Wu of Han",
        role: "Han Emperor",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: -156,
        deathYear: -87,
        qid: "Q7225",
        blurb:
          "Extended Han commanderies southward into northern Vietnam in 111 BCE while Sa Huỳnh ports held central coastal autonomy.",
      },
    ],
    entities: [
      {
        slug: "sa-huynh-culture",
        qid: "Q2000186",
        wpTitle: "Sa Huỳnh culture",
        kind: "event",
        facet: "exchange",
        name: "Sa Huỳnh Maritime Horizon",
        subtitle: "Iron-age coastal jar-burial & trade network",
        dateLabel: "c. 500 BCE–100 CE",
        shortBlurb:
          "Sustained multi-island trade in jade, bronze drums, iron tools, and glass beads before the rise of Champa.",
        longBlurb: "First excavated at Sa Huỳnh coastal dunes in Quảng Ngãi in 1909.",
        coords: [109.04, 14.66],
        facts: [["Burials", "Tall lidded cylindrical terracotta jars"]],
        relatedSlugs: ["lingling-o-nephrite", "khao-sam-kaeo-port"],
      },
      {
        slug: "lingling-o-nephrite",
        qid: "Q16655963",
        wpTitle: "Lingling-o",
        kind: "artifact",
        facet: "craft",
        name: "Lingling-o Jade Pendants",
        subtitle: "Three-pronged & bicephalous nephrite earrings",
        dateLabel: "c. 500 BCE–100 CE",
        shortBlurb:
          "Carved across Taiwan, the Philippines, and central Vietnam from eastern Taiwanese green nephrite.",
        longBlurb:
          "Electron-microprobe mineral analysis pinpoints Fengtian mine signatures in ornaments buried 2,000 km away.",
        coords: [108.33, 15.88],
        facts: [["Mineral", "Fengtian green nephrite (Q138979)"]],
        relatedSlugs: ["sa-huynh-culture", "khao-sam-kaeo-port"],
      },
      {
        slug: "khao-sam-kaeo-port",
        qid: "Q28762986",
        wpTitle: "Khao Sam Kaeo",
        kind: "artifact",
        facet: "exchange",
        name: "Khao Sam Kaeo Emporium",
        subtitle: "4th–1st c. BCE Kra Isthmus workshop city",
        dateLabel: "c. 400–100 BCE",
        shortBlurb:
          "Early walled port bridging the Bay of Bengal and South China Sea with specialized carnelian, glass, and bronze quarters.",
        longBlurb:
          "Reveals the earliest sustained Indian-Southeast Asian artisan cohabitation well before later Pallava temples.",
        coords: [99.18, 10.52],
        facts: [["Province", "Chumphon, southern Thailand"]],
        relatedSlugs: ["sa-huynh-culture", "lingling-o-nephrite"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Book of Han (Han Shu, Geography Treatise): Early Sea Voyages Past Coastal Vietnam",
      author: "Ban Gu & Ban Zhao (recording 1st c. BCE–1st c. CE maritime itineraries)",
      dateline: "Luoyang / Gulf of Tonkin · 1st c. CE",
      year: -100,
      origin: ["Hepu / Gulf of Tonkin", [109.2, 21.66]],
      destination: ["Khao Sam Kaeo / Kra Isthmus", [99.18, 10.52]],
      fallbackExcerpt:
        "From the barriers of Rinan, Xuwen, and Hepu, merchant vessels sail five months southward to Duyuan, four months onward to Yilumo, and twenty days more across the sea to Shenli, bearing bright pearls, colored glass, and rare stones in exchange for gold and mixed silks.",
      editorialContext:
        "Earliest surviving Chinese maritime itinerary (Han Shu 28b) describing coastal Southeast Asian sea trade connecting Hepu, central Vietnam, and the Kra Isthmus.",
    },
  },
  {
    slug: "funan-oc-eo-mekong-250",
    kind: "place",
    title:
      "Óc Eo & Angkor Borei: Funan's Mekong Canals, Roman Medallions & Sanskrit Stelae (250 CE)",
    subtitle:
      "Ninety-kilometer dug waterways linking the Gulf of Thailand to Cambodia, gold Antoninus Pius medallions, and the Võ Cạnh rock edict",
    eraLabel: "Funan Kingdom · 100–500 CE",
    focalYear: 250,
    yearSpan: [150, 500],
    region: "southeast-asia-oceania",
    coords: [105.15, 10.25],
    zoom: 4.3,
    primaryQid: "Q2344822",
    wpTitle: "Óc Eo",
    headline:
      "Aerial photography across the flooded Mekong Delta uncovered a vast lattice of hand-dug Funan canals linking port city Óc Eo to inland Angkor Borei—where tin-lead amulets, Antoninus Pius gold medallions, and the earliest Sanskrit inscription in Southeast Asia converged.",
    paragraphs: [
      "Remembered in third-century Chinese diplomatic dispatches as Funan—whose founding story paired local princess Soma (Liuye) with Indian brahmin mariner Kaundinya—the lower Mekong basin hosted Southeast Asia's earliest state-scale hydraulic cities. Workers excavated straight ninety-kilometer canals across marshlands between inland brick capital Angkor Borei in southern Cambodia and the rectangular moated port of Óc Eo near the Gulf of Thailand, draining floodplains for floating rice while moving ocean cargoes inland on flat barges.",
      "Archaeological trenches at Óc Eo read like a cross-section of Afro-Eurasian maritime trade around 250 CE: Roman gold medallions struck under Antoninus Pius (152 CE) and Marcus Aurelius, Sasanian Persian glass, Gandharan intaglio seals, Han Chinese bronze mirrors, and local tin-alloy coins stamped with sunrise and conch motifs. Near Nha Trang to the northeast, the third-century Võ Cạnh stone stele inscribed Southeast Asia's oldest surviving Sanskrit verse in South Indian script—recording royal generosity across a cosmopolitan sea.",
    ],
    watchFor: [
      "Compare Óc Eo's 250 CE Roman medallions and canal workshops with Muziris on India's Malabar coast and Pyu Sri Ksetra in Myanmar.",
      "Notice how Funan's delta canals prefigured Angkor's monumental baray reservoirs seven centuries later.",
    ],
    arcs: [
      {
        id: "arc-p8-oceo-muziris-rome",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Muziris & Coromandel Coast", [76.2, 10.17]],
        to: ["Óc Eo (Mekong Delta)", [105.15, 10.25]],
        label: "Indian Ocean–Mekong Gold Medallion Relay",
        summary:
          "Roman gold coins, Carnelian intaglios, and South Indian scripts sailed across the Bay of Bengal and Kra Isthmus into Óc Eo.",
        dossierSlug: "muziris-red-sea-60",
      },
      {
        id: "arc-p8-oceo-angkor-borei",
        kind: "trade",
        lenses: ["peoples", "routes"],
        from: ["Óc Eo Port", [105.15, 10.25]],
        to: ["Angkor Borei & Võ Cạnh", [104.97, 10.99]],
        label: "Mekong Delta Canal & Stele Network",
        summary:
          "Engineered ninety-kilometer canals tied coastal Óc Eo warehouses to inland Angkor Borei brick sanctuaries.",
        dossierSlug: "angkor-khmer-1190",
      },
    ],
    beacons: [
      {
        id: "b-funan-oc-eo-mekong-250",
        title: "Funan & Óc Eo Mekong Canals (250 CE)",
        placeLabel: "Óc Eo, Vietnam & Angkor Borei, Cambodia",
        hook: "90-km delta canals, Antoninus Pius gold medallions, tin-amulet mints, and Southeast Asia's oldest Sanskrit stele.",
        lenses: ["routes", "craft", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "funan",
    rulers: [
      {
        id: "r-funan-kaundinya",
        name: "Queen Soma & Kaundinya I",
        role: "Traditional Founders of Funan",
        reignLabel: "c. 1st c. CE",
        startYear: 50,
        endYear: 100,
        qid: "Q79921365",
        blurb:
          "Remembered in Funan foundation inscriptions and Chinese envoys' notes as uniting indigenous Mekong rule with Indian maritime law.",
      },
      {
        id: "r-funan-rudravarman",
        name: "Rudravarman of Funan",
        role: "Last Great King at Angkor Borei",
        reignLabel: "r. c. 514–550 CE",
        startYear: 490,
        endYear: 550,
        parentIds: ["r-funan-kaundinya"],
        edgeKind: "predecessor",
        qid: "Q4399749",
        highlight: true,
        blurb:
          "Ruled from Angkor Borei's brick sanctuaries and sent six diplomatic and Buddhist relic missions to southern China.",
      },
    ],
    contemporaries: [
      {
        name: "Nagarjuna",
        role: "Madhyamaka Philosopher",
        place: "Andhra / Deccan, India",
        region: "south-asia",
        birthYear: 150,
        deathYear: 250,
        qid: "Q171195",
        blurb:
          "Taught Madhyamaka philosophy in coastal Andhra as South Indian scripts and ideas sailed across the Bay of Bengal to Funan.",
      },
      {
        name: "King Ezana of Aksum",
        role: "Aksumite Emperor",
        place: "Aksum, Ethiopia",
        region: "africa",
        birthYear: 320,
        deathYear: 360,
        qid: "Q379898",
        blurb: "Struck gold Red Sea coinage at Aksum during Funan's height as a delta crossroads.",
      },
      {
        name: "Faxian",
        role: "Buddhist Traveler",
        place: "Chang'an, India & Java",
        region: "east-asia",
        birthYear: 337,
        deathYear: 422,
        qid: "Q312978",
        blurb:
          "Sailed Southeast Asian merchant vessels through the South China Sea past Funan's sea lanes around 413 CE.",
      },
    ],
    entities: [
      {
        slug: "angkor-borei-canals",
        qid: "Q986338",
        wpTitle: "Angkor Borei and Phnom Da",
        kind: "artifact",
        facet: "daily-life",
        name: "Angkor Borei",
        subtitle: "Inland Mekong capital & 90-km canal hub",
        dateLabel: "c. 1st–6th c. CE",
        shortBlurb:
          "Connected by straight hand-dug waterways across the floodplains to coastal Óc Eo and sacred Phnom Da hill shrines.",
        longBlurb:
          "Excavations uncovered massive fired-brick walls, early Buddhist stone sculptures, and rice-husk-tempered pottery.",
        coords: [104.97, 10.99],
        facts: [["Country", "Takéo Province, Cambodia"]],
        relatedSlugs: ["vo-canh-sanskrit-stele", "funan-mediterranean-medallions"],
      },
      {
        slug: "vo-canh-sanskrit-stele",
        qid: "Q42548080",
        wpTitle: "Võ Cạnh inscription",
        kind: "artifact",
        facet: "voices",
        name: "Võ Cạnh Stele",
        subtitle: "Oldest Sanskrit inscription in Southeast Asia",
        dateLabel: "c. 3rd c. CE",
        shortBlurb:
          "Granite pillar carved in South Indian Brahmi-derived script celebrating royal compassion and charitable gifts of King Sri Mara.",
        longBlurb:
          "Demonstrates fluent classical Sanskrit kavya meter on the Vietnamese coast by the third century CE.",
        coords: [109.17, 12.26],
        facts: [["Script", "Southern Brahmi / Proto-Grantha"]],
        relatedSlugs: ["angkor-borei-canals", "funan-mediterranean-medallions"],
      },
      {
        slug: "funan-mediterranean-medallions",
        qid: "Q2344822",
        wpTitle: "Óc Eo",
        kind: "artifact",
        facet: "exchange",
        name: "Óc Eo Gold Medallions",
        subtitle: "Roman Antonine medallions & tin amulets",
        dateLabel: "2nd–4th c. CE",
        shortBlurb:
          "Stray Antoninus Pius and Marcus Aurelius gold medallions unearthed alongside local tin-casting molds and Hindu-Buddhist seals.",
        longBlurb:
          "Confirms Chinese envoy Kang Tai's 245 CE report of Indian, Central Asian, and western merchants trading in Funan.",
        coords: [105.15, 10.25],
        facts: [["Dating", "Antoninus Pius medallion struck 152 CE"]],
        relatedSlugs: ["angkor-borei-canals", "vo-canh-sanskrit-stele"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Kang Tai & Zhu Ying — Liang Shu Embassy Account of Funan's Walled Cities & Books (c. 245 CE)",
      author: "Kang Tai (Eastern Wu Envoy to Funan, preserved in Liang Shu)",
      dateline: "Funan (Mekong Delta) · c. 245 CE",
      year: 245,
      origin: ["Nanjing (Eastern Wu)", [118.79, 32.06]],
      destination: ["Óc Eo & Angkor Borei (Funan)", [105.15, 10.25]],
      fallbackExcerpt:
        "They have walled cities, palaces, and houses. They are fond of engraving ornaments and chasing gold, silver, and pearl vessels. They have books and archives, and their writing resembles that of the Hu (Central Asians and Indians).",
      editorialContext:
        "Eyewitness Eastern Wu diplomatic testimony recorded by Chinese envoys Kang Tai and Zhu Ying who visited Funan in the mid-third century CE.",
    },
  },
];

export const P8_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "luoyang-zhang-heng-paper-125": {
    "sima-qian-ban-zhao-han-91bce":
      "Return to Western Han Chang'an to read Ban Zhao's imperial annals written alongside Luoyang's paper mills.",
    "niya-loulan-kharoshthi-280":
      "Follow Eastern Han paper and frontier scripts outward to Tarim oasis wooden archives.",
  },
  "jianan-red-cliffs-cai-yan-208": {
    "an-lushan-du-fu-tang-755":
      "Compare Cai Yan's Jian'an frontier war elegies with Du Fu's Tang civil-war witness five centuries later.",
    "xiongnu-modu-steppe-198bce":
      "Trace the steppe frontier north of the Ordos where Cai Yan spent twelve years before her ransom.",
  },
  "taiping-nanjing-rebellion-1853": {
    "year-1857":
      "Compare China's 1853–1864 Taiping civil war with the 1857 Delhi uprising and Canton treaty-port crises.",
    "meiji-tokyo-1871":
      "See how East Asian reformers responded to mid-century upheaval through Meiji Tokyo's 1871 industrial leap.",
  },
  "pergamum-parchment-library-180bce": {
    "alexandria-maurya-250bce":
      "Visit Ptolemaic Alexandria, whose papyrus embargo drove Pergamum to scale skin parchment.",
    "cordoba-al-andalus-965":
      "Follow how Pergamum's folded parchment codices evolved alongside paper mills in medieval Cordoba.",
  },
  "tehran-constitutional-revolution-1906": {
    "tashkent-bukhara-jadids-1880":
      "Trace printing presses and satirical reform journals bridging Tehran, Tabriz, Baku, and Samarkand.",
    "cairo-1919-revolution-1919":
      "Compare Tehran's 1906 bazaar-and-women's constitutional coalition with Cairo's 1919 anti-colonial strikes.",
  },
  "cairo-1919-revolution-1919": {
    "suez-telegraph-1869":
      "See the 1869 Suez Canal concession that fueled Egyptian struggles from 1919 through 1956.",
    "cairo-beirut-nahda-1885":
      "Read the earlier Nahda women's magazines that prepared Huda Sha'arawi and Nabawiyya Musa's generation.",
  },
  "issyk-saka-steppe-500bce": {
    "pazyryk-scythian-steppe-350bce":
      "Follow Saka goldsmith motifs northward into the frozen Altai kurgans of Pazyryk.",
    "persepolis-cyrus-539bce":
      "Inspect Achaemenid Persepolis reliefs depicting pointed-cap Saka horsemen along the Jaxartes border.",
  },
  "turkestan-revolt-jadids-1916": {
    "tashkent-bukhara-jadids-1880":
      "See the 1880s Jadid schools in Samarkand and Tashkent whose teachers led Turkestan's 1916–1917 press.",
    "semey-bishkek-steppe-1895":
      "Connect Kyrgyz and Kazakh steppe oral epics to the 1916 Urkun passes across the Tian Shan.",
  },
  "baikonur-aral-space-1961": {
    "space-age-apollo-1969":
      "Cross from Baikonur's 1961 Vostok orbit to Apollo 11's lunar landing eight years later.",
    "samarkand-herat-1445":
      "Contrast twentieth-century Baikonur orbital tracking with Ulugh Beg's fifteenth-century Samarkand observatory.",
  },
  "garamantes-fezzan-foggara-200": {
    "nok-niger-iron-400bce":
      "Follow trans-Saharan iron networks linking Fezzan oases southward toward the Niger basin.",
    "aksum-red-sea-350":
      "Compare Garamantian Saharan desert trade with Aksum's simultaneous Red Sea maritime empire.",
  },
  "congo-rubber-casement-1899": {
    "kongo-atlantic-1526":
      "Compare 1890s Congo rubber coercion with King Afonso I's 1526 letters protesting Atlantic extraction.",
    "cape-coast-fanti-law-1897":
      "Read Gold Coast jurist John Mensah Sarbah's 1897 land defense alongside Casement's 1904 Congo dossier.",
  },
  "aba-womens-war-1929": {
    "igbo-ukwu-nri-bronzes-850":
      "Trace southeastern Nigeria's non-centralized council traditions back a millennium to Igbo-Ukwu.",
    "accra-dakar-independence-1960":
      "Follow West African women's market organizing from Aba 1929 into 1960 independence movements.",
  },
  "paracas-nasca-textiles-200bce": {
    "chavin-de-huantar-700bce":
      "See the earlier highland Chavín iconography reworked into Paracas polychrome coastal textiles.",
    "tiwanaku-wari-750":
      "Follow southern Peruvian hydraulic engineering onward into Wari and Lake Titicaca raised fields.",
  },
  "moche-huacas-sipan-400": {
    "chan-chan-chimor-1400":
      "Stay in Trujillo's coastal valley a millennium later to see Chimor scale Moche irrigation and adobe.",
    "teotihuacan-tikal-378":
      "Compare Moche Sipán's 400 CE urban temples with contemporary Teotihuacan and Maya Tikal.",
  },
  "zong-abolition-reckoning-1783": {
    "london-wollstonecraft-rights-1792":
      "Visit London's radical bookshops where Equiano, Cugoano, and Wollstonecraft debated human rights.",
    "haiti-atlantic-1791":
      "Cross from Jamaica's 1781–1783 reckoning directly to Saint-Domingue's 1791 emancipation revolution.",
  },
  "athens-epicurus-garden-306bce": {
    "athens-persia-480bce":
      "Contrast fifth-century BCE Athenian naval democracy with Epicurus's cosmopolitan Garden a century later.",
    "pompeii-graffiti-street-79":
      "Follow Epicurus's surviving scrolls to the Bay of Naples library buried by Vesuvius in 79 CE.",
  },
  "pompeii-graffiti-street-79": {
    "novgorod-birchbark-onfim-1250":
      "Compare everyday Latin wall graffiti in Pompeii with medieval birchbark notes from Novgorod.",
    "rome-kushan-han-150":
      "Jump seventy years forward to see the wider Roman Empire linked with Kushan India and Eastern Han.",
  },
  "westphalia-munster-peace-1648": {
    "year-1543":
      "Trace Europe's century from 1543 scientific print into the 1648 Münster and Osnabrück peace congress.",
    "gondar-zara-yaqob-hatata-1667":
      "Contrast Westphalia's treaty compromise with Ethiopian philosopher Zara Yaqob's critique of religious war.",
  },
  "mamallapuram-pallava-shankara-720": {
    "ellora-rashtrakuta-deccan-780":
      "Compare Mamallapuram and Kanchipuram granite temples with Rashtrakuta Kailasa Temple at Ellora.",
    "borobudur-sailendra-java-800":
      "Follow Pallava Grantha letters across the Bay of Bengal to Central Java's stone monuments.",
  },
  "madras-ramanujan-notebooks-1914": {
    "kerala-mathematics-malabar-1530":
      "Trace South Indian infinite-series mastery back to Sangamagrama Madhava's sixteenth-century school.",
    "calcutta-dhaka-physics-1924":
      "Pair Ramanujan's 1914 Madras–Cambridge papers with Bose and Saha's 1924 quantum physics breakthroughs.",
  },
  "mahad-ambedkar-satyagraha-1927": {
    "india-partition-1947":
      "Follow Ambedkar from Mahad's 1927 water march into chairing India's 1947–1950 Constitutional Drafting Committee.",
    "rochester-frederick-douglass-1845":
      "Compare Ambedkar's Bahishkrit Bharat anti-caste journalism with Frederick Douglass's North Star press.",
  },
  "lapita-oceanic-voyaging-1000bce": {
    "polynesia-wayfinding-900":
      "Jump forward two millennia from Lapita Reef Islands canoes to East Polynesian star wayfinding.",
    "budj-bim-eel-aquaculture-1500bce":
      "Contrast Lapita pelagic migrations with Gunditjmara basalt aquaculture on Australia's southern coast.",
  },
  "sa-huynh-maritime-beads-200bce": {
    "ban-chiang-dong-son-300bce":
      "Compare central Vietnam's Sa Huỳnh jade-and-iron ports with northern Vietnam's Đông Sơn bronze drums.",
    "champa-dai-viet-1050":
      "Stay on Vietnam's central coast a millennium later as Champa and Đại Việt traded along the same shores.",
  },
  "funan-oc-eo-mekong-250": {
    "muziris-red-sea-60":
      "Follow Roman gold and Indian beads from Kerala's Malabar coast eastward to Óc Eo in the Mekong Delta.",
    "angkor-khmer-1190":
      "See how Funan's delta canals anticipated Angkor Thom's hydraulic reservoirs centuries later.",
  },
};

import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const M5_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "beijing-grand-canal-1449",
    kind: "place",
    title: "Beijing, Grand Canal & the Tumu Frontier Crisis (1449)",
    subtitle:
      "Ming grain barges, Yellow River dike breaks, Yu Qian's city defense, and steppe cavalry diplomacy",
    eraLabel: "Ming Dynasty · 1420–1470 CE",
    focalYear: 1449,
    yearSpan: [1420, 1470],
    region: "east-asia",
    coords: [116.407, 39.904],
    zoom: 4.1,
    primaryQid: "Q1196236",
    wpTitle: "Tumu Crisis",
    headline:
      "When Oirat cavalry captured the Ming emperor at Tumu in 1449, Beijing survived because minister Yu Qian refused to abandon the northern capital and kept Grand Canal grain barges moving.",
    paragraphs: [
      "After the Yongle Emperor shifted the Ming court north to Beijing, the empire's survival hinged on two fragile arteries: stone-lock hydraulic channels hauling millions of dan of southern rice up the Grand Canal, and frontier garrisons watching Mongol confederations across Hebei and Shanxi. In August 1449, young Emperor Yingzong marched poorly supplied troops past the passes into Tumu Fortress, where Oirat leader Esen Taishi shattered the imperial camp and took the emperor hostage.",
      "Panic-stricken nobles in Beijing urged fleeing back south to Nanjing. Instead, Minister of War Yu Qian rallied soldiers, enthroned Yingzong's half-brother as the Jingtai Emperor, turned Esen's imperial hostage into a spent bargaining chip, and organized emergency grain barges and canal sluice repairs when 1453 Yellow River floods tore across Shandong—remaking Ming border walls from earthen forts into masonry ramparts.",
    ],
    watchFor: [
      "Follow how Yellow River dike breaches in Shandong immediately threatened Beijing's food supply unless lock gates and canal dikes held.",
      "Compare Yu Qian's 1449 urban defense against Joseon Seoul's simultaneous 1440s astronomical and Hangul court reforms.",
    ],
    arcs: [
      {
        id: "arc-m5-beijing-seoul-1449",
        kind: "diplomacy",
        lenses: ["routes", "voices"],
        from: ["Ming Beijing", [116.407, 39.904]],
        to: ["Hanyang (Seoul)", [126.98, 37.58]],
        label: "Ming–Joseon Frontier Envoys & Calendrical Exchange",
        summary:
          "Envoys along the Liaodong road carried Ming dynasty bulletins, paper books, and astronomical tables between Beijing and Seoul.",
        dossierSlug: "seoul-joseon-hangul-1446",
      },
      {
        id: "arc-m5-beijing-herat-1449",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Samarkand & Herat", [66.96, 39.65]],
        to: ["Ming Beijing", [116.407, 39.904]],
        label: "Timurid–Ming Overland Caravans & Horse Markets",
        summary:
          "Central Asian embassies traded jade, thoroughbred horses, and lions through frontier post stations for Ming silk and porcelain.",
        dossierSlug: "samarkand-herat-1445",
      },
    ],
    beacons: [
      {
        id: "b-beijing-grand-canal-1449",
        title: "Beijing & Tumu Crisis (1449)",
        placeLabel: "Beijing & Tumu, China",
        hook: "How Grand Canal rice barges and Yu Qian's defiance saved Ming Beijing after Emperor Yingzong's capture.",
        lenses: ["shocks", "routes", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "ming-dynasty",
    rulers: [
      {
        id: "r-beijing-yingzong",
        name: "Emperor Yingzong of Ming",
        role: "Ming Emperor (Zhengtong / Tianshun)",
        reignLabel: "r. 1435–1449 & 1457–1464",
        startYear: 1435,
        endYear: 1464,
        qid: "Q9983",
        highlight: true,
        blurb:
          "Captured by Oirat forces at Tumu in 1449, held a year on the steppe, placed under palace house arrest, and restored in a 1457 coup.",
      },
      {
        id: "r-beijing-yu-qian",
        name: "Yu Qian",
        role: "Ming Minister of War",
        reignLabel: "1398–1457 CE",
        startYear: 1398,
        endYear: 1457,
        qid: "Q706876",
        edgeKind: "predecessor",
        blurb:
          "Refused court evacuation to Nanjing in 1449, fortified Beijing's gates, and paid with his life after Yingzong's 1457 restoration.",
      },
    ],
    contemporaries: [
      {
        name: "Esen Taishi",
        role: "Oirat Taishi & Northern Yuan Khan",
        place: "Mongolian Steppe",
        region: "central-asia-steppe",
        birthYear: 1407,
        deathYear: 1455,
        qid: "Q9263",
        blurb:
          "Unified Oirat clans and captured Emperor Yingzong at Tumu before returning him when Beijing held firm.",
      },
      {
        name: "Sejong the Great",
        role: "King of Joseon Korea",
        place: "Hanyang (Seoul)",
        region: "east-asia",
        birthYear: 1397,
        deathYear: 1450,
        qid: "Q37682",
        blurb:
          "Commissioned Hangul phonetic script and standardized Cheugugi rain gauges while Ming northern garrisons reorganized.",
      },
    ],
    entities: [
      {
        slug: "emperor-yingzong-of-ming",
        qid: "Q9983",
        wpTitle: "Emperor Yingzong of Ming",
        kind: "person",
        facet: "rulers",
        name: "Emperor Yingzong of Ming",
        subtitle: "Sovereign captured at Tumu (1449) and restored (1457)",
        dateLabel: "1427–1464 CE",
        shortBlurb:
          "Ruled twice under two reign names after surviving steppe captivity and seven years of palace detention.",
        longBlurb:
          "Yingzong's catastrophic 1449 campaign ended with his capture by Esen Taishi's Oirat vanguard, forcing Beijing to build an alternative court while he lived as a hostage on the frontier.",
        coords: [116.407, 39.904],
        facts: [
          ["Reigns", "Zhengtong (1435–1449) & Tianshun (1457–1464)"],
          ["Crisis", "Captured at Tumu Fortress, September 1449"],
        ],
        relatedSlugs: ["yu-qian", "esen-taishi", "grand-canal-china"],
      },
      {
        slug: "ming-great-wall",
        qid: "Q11088230",
        wpTitle: "Ming Great Wall",
        kind: "artifact",
        facet: "conflict",
        name: "Ming Great Wall Ramparts",
        subtitle: "Masonry border fortifications from Liaodong to Jiayu Pass",
        dateLabel: "1449–1644 CE",
        shortBlurb:
          "Stone-and-brick watchtower chains built across northern passes after the 1449 Tumu collapse.",
        longBlurb:
          "Before 1449, Ming armies relied on mobile steppe expeditions; afterward, engineers built beacon towers, lime-mortared ramparts, and garrison farms across Ordos and Hebei.",
        coords: [116.01, 40.35],
        facts: [
          ["Turning Point", "Post-1449 shift from offensive expeditions to fixed masonry walls"],
          ["Materials", "Kiln-fired brick, glutinous rice-lime mortar, and beacon towers"],
        ],
        relatedSlugs: ["emperor-yingzong-of-ming", "grand-canal-china"],
      },
    ],
  },
  {
    slug: "salerno-trotula-medicine-1120",
    kind: "place",
    title: "Salerno, Trota's Clinics & Arabic–Latin Medicine (1120)",
    subtitle:
      "Port-city medical guild where women healers, Arab clinical manuals, and Greek pharmacy converged",
    eraLabel: "Schola Medica Salernitana · 1080–1180 CE",
    focalYear: 1120,
    yearSpan: [1080, 1180],
    region: "europe",
    coords: [14.768, 40.682],
    zoom: 4.5,
    primaryQid: "Q258620",
    wpTitle: "Trotula",
    headline:
      "In Norman southern Italy, Salernitan women physicians led by Trota combined bedside obstetrics with Arabic pharmacology translated from Kairouan.",
    paragraphs: [
      "Perched on the Gulf of Salerno between Byzantine seaports, Sicilian emirates, and Monte Cassino's monastery library, Salerno hosted western Europe's earliest organized medical faculty. Around the late eleventh century, Tunisian scholar-monk Constantine the African translated Arabic clinical handbooks by Ibn al-Jazzar and al-Majusi into Latin nearby—introducing Greek-Arabic diagnostic theory and compound syrups to southern Italian physicians.",
      "Out of those same clinics stepped Trota of Salerno, a practicing woman healer whose Practical Medicine According to Trota documented childbirth repair, menstrual pain, skincare, and household herbal remedies drawn from women's lived testimony. Later editors folded her work alongside two companion tracts into the Trotula compendium, which circulated for centuries even as male scribes tried to reimagine 'Trota' as a male author named Trotulus.",
    ],
    watchFor: [
      "Notice how Constantine the African's translations linked Tunisian Kairouan bimaristans straight to Salerno's Latin medical curriculum.",
      "Look at how Trota's empirical treatments prioritized patient comfort, local herbs, and surgical sutures during difficult births.",
    ],
    arcs: [
      {
        id: "arc-m5-salerno-palermo-1120",
        kind: "script",
        lenses: ["craft", "voices"],
        from: ["Salerno Medical School", [14.768, 40.682]],
        to: ["Palermo & Toledo Studios", [13.36, 38.11]],
        label: "Mediterranean Arabic–Greek–Latin Medical Exchange",
        summary:
          "Translators and royal courts between Salerno, Palermo, and Toledo turned Arabic and Greek clinical manuscripts into working handbooks.",
        dossierSlug: "palermo-toledo-translations-1150",
      },
      {
        id: "arc-m5-salerno-fez-1120",
        kind: "science",
        lenses: ["routes", "craft"],
        from: ["Kairouan & Fez Clinics", [10.1, 35.68]],
        to: ["Salerno Gulf Port", [14.768, 40.682]],
        label: "Ibn al-Jazzar's Maghrebi Manuals Cross to Italy",
        summary:
          "Constantine the African carried Ifriqiyan medical encyclopedias across the central Mediterranean to Monte Cassino and Salerno.",
        dossierSlug: "fez-qayrawan-learning-980",
      },
    ],
    beacons: [
      {
        id: "b-salerno-trotula-medicine-1120",
        title: "Salerno & Trota's Medical School",
        placeLabel: "Salerno, Italy",
        hook: "Where Trota of Salerno and the mulieres Salernitanae practiced clinical women's medicine beside Arabic translations.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "norman-italy",
    rulers: [
      {
        id: "r-salerno-trota",
        name: "Trota of Salerno",
        role: "Salernitan Physician & Medical Author",
        reignLabel: "fl. late 11th–early 12th c.",
        startYear: 1080,
        endYear: 1130,
        qid: "Q16206163",
        highlight: true,
        blurb:
          "Authored Practical Medicine According to Trota and Treatments for Women, anchoring Salernitan obstetric and clinical pedagogy.",
      },
      {
        id: "r-salerno-constantine",
        name: "Constantine the African",
        role: "Translator of Arabic Medicine",
        reignLabel: "c. 1020–1087 CE",
        startYear: 1020,
        endYear: 1087,
        qid: "Q468641",
        edgeKind: "predecessor",
        blurb:
          "Carried Arabic medical treatises from Ifriqiya to Monte Cassino and translated works by Ibn al-Jazzar, Hunayn ibn Ishaq, and al-Majusi.",
      },
    ],
    contemporaries: [
      {
        name: "Roger II of Sicily",
        role: "King of Sicily & Patron of Palermo",
        place: "Palermo",
        region: "europe",
        birthYear: 1095,
        deathYear: 1154,
        qid: "Q193901",
        blurb:
          "Issued medical licensing edicts in southern Italy and patronized al-Idrisi's Arabic world geography in Palermo.",
      },
      {
        name: "Hildegard of Bingen",
        role: "Abbess, Naturalist & Medical Writer",
        place: "Rhineland",
        region: "europe",
        birthYear: 1098,
        deathYear: 1179,
        qid: "Q70991",
        blurb:
          "Compiled Causae et Curae in Germany during the same century Salernitan women manuals spread across monastic infirmaries.",
      },
    ],
    entities: [
      {
        slug: "trota-of-salerno",
        qid: "Q16206163",
        wpTitle: "Trotula",
        kind: "person",
        facet: "voices",
        name: "Trota of Salerno",
        subtitle: "Twelfth-century Salernitan physician and clinical author",
        dateLabel: "fl. c. 1100–1125 CE",
        shortBlurb:
          "Renowned woman practitioner in Salerno whose bedside gynecology and general remedies shaped European medical teaching.",
        longBlurb:
          "Called a magistra by medieval chroniclers, Trota treated childbirth injuries, abdominal pain, and skin ailments with empirical bedside remedies preserved across over 120 surviving Latin and vernacular manuscripts.",
        coords: [14.768, 40.682],
        facts: [
          ["School", "Schola Medica Salernitana (mulieres Salernitanae)"],
          ["Key Work", "Practica secundum Trotam & De curis mulierum"],
        ],
        relatedSlugs: ["schola-medica-salernitana", "constantine-the-african", "trotula-treatises"],
      },
      {
        slug: "schola-medica-salernitana",
        qid: "Q1145271",
        wpTitle: "Schola Medica Salernitana",
        kind: "work",
        facet: "craft",
        name: "Schola Medica Salernitana",
        subtitle: "Early medieval medical academy on the Gulf of Salerno",
        dateLabel: "10th–13th century CE",
        shortBlurb:
          "Coastal clinical school blending Greek, Arabic, Hebrew, and Latin pharmacology while licensing women physicians.",
        longBlurb:
          "Before northern European universities barred women from medical degrees, Salerno trained women healers in gynecology, ophthalmology, and botanical compounding.",
        coords: [14.768, 40.682],
        facts: [
          ["Tradition", "Greek, Arabic, Jewish & Latin clinical synthesis"],
          ["Status", "Oldest organized medieval medical school in Western Europe"],
        ],
        relatedSlugs: ["trota-of-salerno", "constantine-the-african"],
      },
      {
        slug: "constantine-the-african",
        qid: "Q468641",
        wpTitle: "Constantine the African",
        kind: "person",
        facet: "voices",
        name: "Constantine the African",
        subtitle: "Ifriqiyan physician-translator at Monte Cassino",
        dateLabel: "c. 1020–1087 CE",
        shortBlurb:
          "Tunisian scholar whose Latin translations of Arabic textbooks seeded Salerno's medical curriculum.",
        longBlurb:
          "Born in Kairouan or Carthage, Constantine traveled to Salerno with chests of Arabic medical books and rendered Ibn al-Jazzar's Viaticum and al-Majusi's Pantegni into Latin.",
        coords: [13.814, 41.49],
        facts: [
          ["Origin", "Ifriqiya (Tunisia)"],
          ["Major Translation", "Pantegni (after al-Majusi) & Viaticum (after Ibn al-Jazzar)"],
        ],
        relatedSlugs: ["trota-of-salerno", "schola-medica-salernitana"],
      },
      {
        slug: "trotula-treatises",
        qid: "Q258620",
        wpTitle: "Trotula",
        kind: "work",
        facet: "daily-life",
        name: "The Trotula Compendium",
        subtitle: "Three Salernitan treatises on women's health & pharmacy",
        dateLabel: "12th century CE",
        shortBlurb:
          "Medieval Europe's most widely copied handbook of obstetrics, women's care, and herbal compounding.",
        longBlurb:
          "Combining three Salernitan texts—Liber de sinthomatibus mulierum, De curis mulierum, and De ornatu mulierum—the compendium traveled in Latin, French, English, Irish, Dutch, and Italian manuscripts.",
        coords: [14.768, 40.682],
        facts: [
          ["Survival", "Over 126 Latin & 60 vernacular manuscripts"],
          ["Scope", "Obstetrics, fertility, post-partum care & cosmetics"],
        ],
        relatedSlugs: ["trota-of-salerno", "schola-medica-salernitana"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Women Healers of Salerno: Trota, Abella & Costanza Calenda",
      author: "Popular Science Monthly (after Salernitan medical registers)",
      dateline: "Salerno, Italy · 12th century",
      year: 1120,
      origin: ["Salerno, Italy", [14.768, 40.682]],
      wikisourceTitle:
        "Popular Science Monthly/Volume 18/December 1880/Early Practice of Medicine by Women",
      wikisourceKeyword: "Trotula",
      fallbackExcerpt:
        "At Salerno, women physicians such as Trota, Abella, and Costanza Calenda practiced openly, lecturing on clinical remedies and authoring treatises on women's health and fevers.",
      editorialContext:
        "Historical survey drawn from medieval Salernitan records preserving the names and clinical treatises of the mulieres Salernitanae.",
    },
  },
  {
    slug: "ghazna-nandana-al-biruni-1030",
    kind: "place",
    title: "Ghazna & Nandana: Al-Biruni's Earth Radius & Kitab al-Hind (1030)",
    subtitle:
      "Mountain geodesy, Sanskrit–Arabic astronomical translation, and comparative science between Khorasan and Punjab",
    eraLabel: "Ghaznavid Era · 995–1048 CE",
    focalYear: 1030,
    yearSpan: [995, 1048],
    region: "central-asia-steppe",
    coords: [73.237, 32.728],
    zoom: 4.3,
    primaryQid: "Q11826",
    wpTitle: "Al-Biruni",
    headline:
      "Held in Ghaznavid service between Afghanistan and Punjab, polymath Abu Rayhan al-Biruni measured Earth's radius from a Salt Range ridge at Nandana and learned Sanskrit to write Kitab al-Hind.",
    paragraphs: [
      "Born in Khwarazm and brought to Ghazna by Sultan Mahmud after the 1017 conquest of Gurganj, Abu Rayhan al-Biruni turned forced political relocation into an extraordinary decade of empirical fieldwork across the Punjab plain. Standing atop the Salt Range fortress of Nandana in modern Pakistan, he triangulated the mountain's vertical height and sighted the dip angle of the flat desert horizon with an astrolabe—calculating Earth's radius to within two percent of modern satellite figures.",
      "While Mahmud's cavalry raided North Indian temples for bullion and captives, al-Biruni sought out Brahmin astronomers, merchants, and scholars in Multan, Peshawar, and Lahore. Mastering Sanskrit texts from Aryabhata and Brahmagupta alongside Varahamihira's astrology, he completed Kitab al-Hind in 1030 CE: an unsentimental, remarkably respectful comparative ethnography of Indian mathematics, calendars, caste law, and philosophy.",
    ],
    watchFor: [
      "Trace how al-Biruni measured Earth's curvature from a single mountain peak using trigonometry rather than walking camel distances.",
      "Compare Kitab al-Hind's candid critique of Ghaznavid raids—which al-Biruni noted drove Hindu scholars away from northern plains—against Mahmud's court chronicles.",
    ],
    arcs: [
      {
        id: "arc-m5-ghazna-bukhara-1030",
        kind: "script",
        lenses: ["voices", "craft"],
        from: ["Khwarazm & Bukhara", [64.42, 39.77]],
        to: ["Ghazna & Nandana", [73.237, 32.728]],
        label: "Al-Biruni & Ibn Sina's Epistolary Debate on Physics",
        summary:
          "Before Ghaznavid conquests scattered Khwarazm's academy, al-Biruni and Ibn Sina debated vacuum physics, light speed, and planetary orbits.",
        dossierSlug: "samanid-bukhara-950",
      },
      {
        id: "arc-m5-ghazna-kashgar-1030",
        kind: "science",
        lenses: ["routes", "craft"],
        from: ["Ghazna & Punjab", [73.237, 32.728]],
        to: ["Kashgar & Balasagun", [75.99, 39.47]],
        label: "Trans-Pamir Astronomical & Lexicographical Scholarship",
        summary:
          "Persian, Arabic, Sanskrit, and Karakhanid Turkic scholars mapped shared meridian tables and calendar conversions across the Pamir passes.",
        dossierSlug: "kashgar-balasagun-1070",
      },
      {
        id: "arc-m5-ghazna-chola-1030",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: ["Punjab & Ghazna", [73.237, 32.728]],
        to: ["Thanjavur & Srivijaya", [79.13, 10.78]],
        label: "Eleventh-Century South Asian Science & Maritime Networks",
        summary:
          "While al-Biruni studied Indian astronomical eras in Punjab, Chola fleets and merchant guilds linked Tamil ports across the Bay of Bengal.",
        dossierSlug: "srivijaya-chola-1025",
      },
    ],
    beacons: [
      {
        id: "b-ghazna-nandana-al-biruni-1030",
        title: "Ghazna & Nandana: Al-Biruni (1030)",
        placeLabel: "Nandana, Punjab & Ghazna",
        hook: "How al-Biruni calculated Earth's radius from a Punjab ridge and learned Sanskrit to author Kitab al-Hind.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "ghaznavid-empire",
    rulers: [
      {
        id: "r-ghazna-mahmud",
        name: "Mahmud of Ghazni",
        role: "Sultan of the Ghaznavid Empire",
        reignLabel: "r. 998–1030 CE",
        startYear: 998,
        endYear: 1030,
        qid: "Q189271",
        highlight: true,
        blurb:
          "Turned Ghazna into a Persian-literary and military capital funded by northern Indian campaigns, patronizing Firdausi and keeping al-Biruni at court.",
      },
      {
        id: "r-ghazna-masud",
        name: "Mas'ud I of Ghazni",
        role: "Sultan of the Ghaznavid Empire",
        reignLabel: "r. 1030–1040 CE",
        startYear: 1030,
        endYear: 1040,
        blurb:
          "Succeeded his father Mahmud and sponsored al-Biruni's astronomical magnum opus, the Mas'udic Canon (al-Qanun al-Mas'udi).",
      },
    ],
    contemporaries: [
      {
        name: "Al-Biruni",
        role: "Khwarazmian Astronomer & Indologist",
        place: "Khwarazm → Ghazna → Nandana",
        region: "central-asia-steppe",
        birthYear: 973,
        deathYear: 1048,
        qid: "Q11826",
        blurb:
          "Measured Earth's radius at Nandana and authored Kitab al-Hind, Mas'udic Canon, and treatises on hydrostatics and mineralogy.",
      },
      {
        name: "Ibn Sina (Avicenna)",
        role: "Physician & Philosopher",
        place: "Bukhara → Isfahan",
        region: "central-asia-steppe",
        birthYear: 980,
        deathYear: 1037,
        qid: "Q8011",
        blurb:
          "Exchanged sharp surviving letters with young al-Biruni challenging Aristotelian claims on motion, heat, and infinity.",
      },
    ],
    entities: [
      {
        slug: "al-biruni",
        qid: "Q11826",
        wpTitle: "Al-Biruni",
        kind: "person",
        facet: "craft",
        name: "Abu Rayhan al-Biruni",
        subtitle: "Polymath of geodesy, Sanskrit philology & hydrostatics",
        dateLabel: "973–1048 CE",
        shortBlurb:
          "Calculated Earth's radius from a Punjab mountain and wrote Kitab al-Hind in 1030 after learning Sanskrit.",
        longBlurb:
          "Writing in Arabic while native to Khwarazmian Persian, al-Biruni composed over 140 works spanning stereographic map projections, specific-gravity balances, pharmacy, and Indian science.",
        coords: [68.42, 33.55],
        facts: [
          ["Geodesy", "Calculated Earth's radius (~6,339.6 km) from Nandana Fort"],
          ["Languages", "Khwarazmian, Persian, Arabic, Sanskrit, Greek, Syriac"],
        ],
        relatedSlugs: ["nandana-observatory", "kitab-al-hind", "mahmud-of-ghazni"],
      },
      {
        slug: "nandana-observatory",
        qid: "Q6963180",
        wpTitle: "Nandana",
        kind: "artifact",
        facet: "earth",
        name: "Nandana Hill Pass & Survey Ridge",
        subtitle: "Salt Range fortress where al-Biruni measured Earth's radius",
        dateLabel: "c. 1020–1030 CE",
        region: "south-asia",
        shortBlurb:
          "Mountain pass overlooking the Jhelum plains where al-Biruni sighted the horizon dip with an astrolabe.",
        longBlurb:
          "Perched above a broad flat plain in Punjab's Salt Range, Nandana gave al-Biruni the ideal geometry to compute peak elevation by two ground sightings and derive Earth's radius.",
        coords: [73.237, 32.728],
        facts: [
          ["Location", "Salt Range, Jhelum District, Punjab"],
          ["Measurement", "Horizon dip angle 34 arcminutes; radius within ~1-2% of modern value"],
        ],
        relatedSlugs: ["al-biruni", "kitab-al-hind"],
      },
      {
        slug: "kitab-al-hind",
        qid: "Q16127829",
        wpTitle: "India (Al-Biruni)",
        kind: "work",
        facet: "voices",
        name: "Kitab al-Hind (Al-Biruni's India)",
        subtitle: "80-chapter comparative study of Indian sciences & society (1030)",
        dateLabel: "1030 CE",
        shortBlurb:
          "Landmark Arabic treatise examining Sanskrit astronomy, mathematics, law, and customs on their own terms.",
        longBlurb:
          "Explicitly rejecting polemic hearsay, al-Biruni translated Patanjali and Sanskrit astronomical siddhantas to compare Greek, Islamic, and Indian traditions side by side.",
        coords: [68.42, 33.55],
        facts: [
          ["Completed", "1030 CE in Ghazna"],
          ["Scope", "80 chapters covering religion, weights, astronomy, numerals & law"],
        ],
        relatedSlugs: ["al-biruni", "nandana-observatory"],
      },
      {
        slug: "mahmud-of-ghazni",
        qid: "Q189271",
        wpTitle: "Mahmud of Ghazni",
        kind: "person",
        facet: "rulers",
        name: "Mahmud of Ghazni",
        subtitle: "Ghaznavid Sultan & patron of Persian letters",
        dateLabel: "971–1030 CE",
        shortBlurb:
          "Led seventeen campaigns into northern India while gathering poets and scientists at Ghazna.",
        longBlurb:
          "Son of Turkic commander Sebuktigin, Mahmud built Ghazna's treasury from Khorasan trade and Indian raids, bringing al-Biruni from Khwarazm in 1017.",
        coords: [68.42, 33.55],
        facts: [
          ["Reign", "998–1030 CE"],
          ["Capital", "Ghazna, eastern Afghanistan"],
        ],
        relatedSlugs: ["al-biruni", "kitab-al-hind"],
      },
    ],
  },
  {
    slug: "gujarat-indigo-dyevats-1630",
    kind: "place",
    title: "Sarkhej, Surat & the Gujarat Indigo Dye Vats (1630)",
    subtitle:
      "Brick fermentation basins, Broach weavers' boycotts, royal monopolies, and the 1630–1632 drought",
    eraLabel: "Mughal Gujarat · 1580–1670 CE",
    focalYear: 1630,
    yearSpan: [1580, 1670],
    region: "south-asia",
    coords: [72.571, 23.022],
    zoom: 4.4,
    primaryQid: "Q422662",
    wpTitle: "Indigo dye",
    headline:
      "Across brick fermentation vats at Sarkhej and customs wharves at Surat and Khambhat, Gujarat growers and dyers powered Eurasian textile color until drought and state monopolies upended trade in 1630.",
    paragraphs: [
      "Long before colonial planters forced indigo onto Bengal peasants, Ahmedabad's suburb of Sarkhej and Bayana near Agra supplied Eurasia's prized deep-blue dye cakes. Peasants harvested green Indigofera tinctoria leaves twice a year into stepped lime-plastered vats, where workers beat fermented liquor waist-deep in cold blue froth to precipitate indigotin paste dried into stamped loaves for pack bullocks heading down to Surat and Khambhat.",
      "Between 1630 and 1632, monsoon failure triggered a devastating famine across Gujarat and the Deccan. English East India Company President Thomas Rastell wrote from Surat in December 1630 that weavers, washers, and indigo dyers had perished or fled in multitudes, driving grain sevenfold higher while Broach cotton weavers organized boycotts against foreign yarn buyers and Emperor Shah Jahan briefly granted a three-year royal indigo monopoly to merchant Manohar Das.",
    ],
    watchFor: [
      "Read Thomas Rastell's December 1630 Surat dispatch recording how drought wiped out Gujarat's artisans and forced ships to substitute calicoes for scarce Sarkhej indigo.",
      "Inspect the Imperial Gazetteer agricultural ledger tracking later indigo acreage across British Indian provinces.",
    ],
    arcs: [
      {
        id: "arc-m5-gujarat-amsterdam-1630",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Surat & Sarkhej Vats", [72.571, 23.022]],
        to: ["Amsterdam Dye Exchanges", [4.9, 52.37]],
        label: "Sarkhej Indigo Cakes for Dutch Wool & Silver",
        summary:
          "VOC and English ships competed fiercely at Surat and Swally Marine for Sarkhej indigo bales prized by European cloth finishers.",
        dossierSlug: "amsterdam-finance-1602",
      },
      {
        id: "arc-m5-gujarat-isfahan-1630",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Surat & Khambhat", [72.571, 23.022]],
        to: ["Hormuz & Isfahan", [51.67, 32.65]],
        label: "Gujarati Cotton & Indigo Across the Persian Gulf",
        summary:
          "Joint Dutch-English boycotts at Surat in 1633 banned native merchants from shipping Mughal monopoly indigo to Iran on European hulls.",
        dossierSlug: "isfahan-silk-1615",
      },
    ],
    beacons: [
      {
        id: "b-gujarat-indigo-dyevats-1630",
        title: "Sarkhej & Surat Indigo Vats",
        placeLabel: "Ahmedabad & Surat, Gujarat",
        hook: "Brick fermentation vats, famine dispatches of 1630, and Broach weavers' boycotts.",
        lenses: ["craft", "shocks", "voices"],
      },
    ],
    lineageKind: "institutional",
    hostPolitySlug: "mughal-empire",
    archivalTableSpec: {
      bookId: "imperial-gazetteer-of-india-vol-03-economic",
      tableId: "tbl-009",
      title: "Provincial Areas Under Principal Crops Including Indigo & Cotton (1903–1904)",
      subtitle:
        "Imperial Gazetteer Vol. III (1907), folio 100 — in thousands of acres across Indian provinces",
      citationId: "akImpGaz03",
      fallback: {
        title: "Provincial Areas Under Principal Crops Including Indigo & Cotton (1903–1904)",
        subtitle:
          "Imperial Gazetteer Vol. III (1907), folio 100 — in thousands of acres across Indian provinces",
        columns: [
          "Provinces",
          "Rice",
          "Wheat",
          "Millets and pulses",
          "Sugar-cane",
          "Fodder crops",
          "Tea",
          "Poppy",
          "Tobacco",
          "Indigo",
          "Cotton",
        ],
        rows: [
          ["Madras", "12,935", "39", "25,034", "86", "373", "19", "", "226", "409", "2,765"],
          ["Bombay", "3,825", "3,287", "26,582", "93", "25", "—", "—", "126", "9", "5,905"],
          [
            "Bengal",
            "54,535",
            "2,357",
            "12,413",
            "1,008",
            "106",
            "212",
            "335",
            "840",
            "390",
            "125",
          ],
          [
            "United Provinces .",
            "9,435",
            "12,210",
            "26,895",
            "1,703",
            "1,544",
            "13",
            "689",
            "81",
            "220",
            "1,306",
          ],
          ["Punjab", "1,075", "12,215", "13,355", "517", "3,330", "16", "14", "84", "84", "1,637"],
          [
            "Total .",
            "109,600",
            "36,861",
            "124,786",
            "3,563",
            "5,985",
            "791",
            "1,038",
            "1,524",
            "1,113",
            "18,536",
          ],
        ],
        sourceBookId: "imperial-gazetteer-of-india-vol-03-economic",
        printedFolio: "100",
        arithmeticVerified: true,
        totalBookTables: 96,
        citationId: "akImpGaz03",
      },
    },
    rulers: [
      {
        id: "r-gujarat-jahangir",
        name: "Jahangir",
        role: "Mughal Emperor",
        reignLabel: "r. 1605–1627 CE",
        startYear: 1605,
        endYear: 1627,
        blurb:
          "Issued trade farmans at Surat as Dutch and English factors entered Gujarat's Sarkhej and Bayana indigo markets.",
      },
      {
        id: "r-gujarat-shah-jahan",
        name: "Shah Jahan",
        role: "Mughal Emperor",
        reignLabel: "r. 1628–1658 CE",
        startYear: 1628,
        endYear: 1658,
        qid: "Q83672",
        highlight: true,
        blurb:
          "Authorized a three-year royal indigo monopoly in 1633 under Manohar Das and Mir Jumla while famine struck Gujarat.",
      },
    ],
    contemporaries: [
      {
        name: "Thomas Rastell",
        role: "EIC President at Surat",
        place: "Surat, Gujarat",
        region: "south-asia",
        birthYear: 1585,
        deathYear: 1631,
        blurb:
          "Authored the December 1630 Surat dispatch documenting the Gujarat drought, weavers' flight, and indigo scarcity before dying in 1631.",
      },
    ],
    entities: [
      {
        slug: "indigo-dye",
        qid: "Q422662",
        wpTitle: "Indigo dye",
        kind: "artifact",
        facet: "craft",
        name: "Indigo Dye Cakes",
        subtitle: "Fermented botanical indigotin pigment prized across Eurasia",
        dateLabel: "Antiquity–19th century CE",
        shortBlurb:
          "Deep blue vat dye extracted from tropical Indigofera leaves that withstood sunlight and washing.",
        longBlurb:
          "Because indigotin is insoluble in water until chemically reduced in alkaline vats, South Asian dyers mastered anaerobic fermentation with lime, ash, and jaggery centuries before synthetic aniline dyes.",
        coords: [72.571, 23.022],
        facts: [
          ["Chemistry", "Indican hydrolyzed to indoxyl, oxidized by beating into blue indigotin"],
          ["Major Mughal Grades", "Bayana (highest purity) & Sarkhej (lime-weighted cake)"],
        ],
        relatedSlugs: ["sarkhej-indigo-vats", "indigofera-tinctoria", "surat-customs-port"],
      },
      {
        slug: "sarkhej-indigo-vats",
        qid: "Q3107283",
        wpTitle: "Sarkhej",
        kind: "artifact",
        facet: "daily-life",
        name: "Sarkhej Dye Works & Stepped Tanks",
        subtitle: "Ahmedabad suburb anchoring Gujarat's flat-cake indigo export",
        dateLabel: "16th–17th century CE",
        shortBlurb:
          "Brick steeping and beating vats beside Sarkhej's mausoleum tank supplied Surat and Lisbon.",
        longBlurb:
          "Sarkhej growers pressed washed indigo precipitate into flat cakes dried on coastal sand, giving European merchants a standardized export grade measured in mahmudis.",
        coords: [72.502, 22.99],
        facts: [
          ["Region", "Ahmedabad, Gujarat"],
          ["Shock", "Devastated by the 1630–1632 Gujarat drought"],
        ],
        relatedSlugs: ["indigo-dye", "surat-customs-port", "khambhat-maritime-port"],
      },
      {
        slug: "surat-customs-port",
        qid: "Q4629",
        wpTitle: "Surat",
        kind: "artifact",
        facet: "exchange",
        name: "Surat Customs Wharf & Swally Marine",
        subtitle: "Mughal Empire's premier western ocean port",
        dateLabel: "16th–18th century CE",
        shortBlurb:
          "Gateway where bullock caravans of indigo and calico met Red Sea pilgrim fleets and European companies.",
        longBlurb:
          "Governed by imperial mutasaddis and shahbandars, Surat linked Agra, Burhanpur, and Sarkhej to Mocha, Bandar Abbas, Bantam, and Amsterdam.",
        coords: [72.831, 21.17],
        facts: [
          ["Anchorage", "Swally Hole (Suvali) roadstead outside the Tapi bar"],
          ["Exports", "Sarkhej indigo, Broach baftas, yarn & saltpetre"],
        ],
        relatedSlugs: ["sarkhej-indigo-vats", "khambhat-maritime-port"],
      },
      {
        slug: "indigofera-tinctoria",
        qid: "Q165213",
        wpTitle: "Indigofera tinctoria",
        kind: "artifact",
        facet: "earth",
        name: "Indigofera tinctoria (True Indigo)",
        subtitle: "Nitrogen-fixing legume yielding concentrated leaf dye",
        dateLabel: "Domesticated South Asia",
        shortBlurb:
          "Tropical shrub whose green leaves ferment into blue dye while enriching depleted cotton soils.",
        longBlurb:
          "Cut two to three times before flowering, Indigofera thrived across Gujarat's sandy loams and was rotated by peasant farmers with millet and cotton until coerced colonial monocropping.",
        coords: [72.571, 23.022],
        facts: [
          ["Botany", "Fabaceae legume fixing soil nitrogen"],
          ["Active Precursor", "Indican glycoside in fresh green foliage"],
        ],
        relatedSlugs: ["indigo-dye", "sarkhej-indigo-vats"],
      },
      {
        slug: "khambhat-maritime-port",
        qid: "Q1740527",
        wpTitle: "Khambhāt",
        kind: "artifact",
        facet: "exchange",
        name: "Khambhat (Cambay) Gulf Entrepot",
        subtitle: "Medieval agate, dyed calico & indigo harbor of Gujarat",
        dateLabel: "10th–17th century CE",
        shortBlurb:
          "Tidal Gulf port whose Banias and Bohra shipowners linked Gujarat dye works to East Africa and Malacca.",
        longBlurb:
          "Though gradual silting shifted deep-draft ocean ships down the coast to Surat, Cambay merchants remained vital financiers of Gujarat's textile and dye supply chains.",
        coords: [72.619, 22.313],
        facts: [
          ["Specialty", "Carnelian/agate lapidary, resist-dyed patola & indigo cloth"],
          ["Connections", "Malacca, Aden, Hormuz & Swahili ports"],
        ],
        relatedSlugs: ["surat-customs-port", "sarkhej-indigo-vats"],
      },
    ],
    voice: {
      archive: "akshara",
      title: "Surat Council to the East India Company on the 1630 Drought & Indigo Dyers",
      author: "President Thomas Rastell, Hopkinson, Bickford & Suffield",
      dateline: "Surat, December 31, 1630",
      year: 1630,
      origin: ["Surat, Gujarat", [72.831, 21.17]],
      destination: ["London", [-0.09, 51.51]],
      citationId: "akFoster1910",
      fallbackExcerpt:
        "By reason of an universall dearth over all this continent, of whose like in these parts noe former age hath record; the country being wholy dismanteled by drougth, and to those that were not formerly provided noe graine for either man or beast to be purchast for money, though at seavenfould the price of former tymes acustomed; the poore mechaniques, weavers, washers, dyers, etc., abandoning their habitacions in multitudes, and instead of releife elcewhere have perished in the feilds for want of food to sustaine them... As regards the provision of goods for England, they have ordered 20,000 or 30,000 additional pieces of white calico, as the scarcity of Sarkhej indigo necessitates a reduction under that head.",
      editorialContext:
        "Preserved in Project Akshara's diplomatic edition of William Foster's English Factories in India, 1630–1633 (Vol. IV, O.C. 1335), documenting how the 1630 Gujarat famine devastated weavers and indigo dyers.",
    },
  },
  {
    slug: "golconda-wootz-steel-1620",
    kind: "place",
    title: "Golconda, Wootz Crucible Steel & Kollur Diamonds (1620)",
    subtitle:
      "Telangana clay crucibles, Konasamudram iron-carbon cakes, Deccan painting, and Kollur river mines",
    eraLabel: "Qutb Shahi Sultanate · 1560–1680 CE",
    focalYear: 1620,
    yearSpan: [1560, 1680],
    region: "south-asia",
    coords: [78.401, 17.383],
    zoom: 4.4,
    primaryQid: "Q2144683",
    wpTitle: "Wootz steel",
    headline:
      "Inside Telangana village furnaces near Golconda, metallurgists sealed wrought iron and plant carbon inside clay crucibles to smelt the high-carbon wootz cakes shipped west to Damascus and Isfahan.",
    paragraphs: [
      "Europeans who marveled at watered 'Damascus' sword blades rarely knew their steel began in small rural workshops across Telangana and Karnataka—chiefly Konasamudram near Nizamabad and neighboring Deccan hills. Smiths packed wrought iron bars alongside dry wood chips and Calotropis or Cassia leaves inside pear-shaped refractory clay crucibles, firing twenty or thirty at once over charcoal bellows for over a day until the metal liquefied and cooled slowly into crystalline carbide cakes.",
      "Controlled by the cosmopolitan Qutb Shahi sultans of Golconda, those wootz ingots traveled down to Masulipatam port alongside printed Kalamkari cottons and alluvial diamonds dug by tens of thousands of laborers along the Krishna River at Kollur. French gem merchant Jean-Baptiste Tavernier rode repeatedly into Golconda and Kollur, leaving vivid eyewitness tallies of mines, customs roads, and Qutb Shahi workshops before Aurangzeb's 1687 siege.",
    ],
    watchFor: [
      "Follow how rural Telangana metallurgy fed Persian, Ottoman, and Syrian armories through Masulipatam and Hormuz.",
      "Read Tavernier's eyewitness Persian and Golconda travel chapters alongside the Imperial Gazetteer metal-import ledger.",
    ],
    arcs: [
      {
        id: "arc-m5-golconda-isfahan-1620",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Golconda & Masulipatam", [78.401, 17.383]],
        to: ["Isfahan Armories", [51.67, 32.65]],
        label: "Deccan Wootz Cakes Exported to Safavid Bladesmiths",
        summary:
          "Persian merchants bought Telangana crucible cakes at Masulipatam to forge watered shamshir blades across Isfahan and Damascus.",
        dossierSlug: "isfahan-silk-1615",
      },
      {
        id: "arc-m5-golconda-fatehpur-1620",
        kind: "diplomacy",
        lenses: ["peoples", "craft"],
        from: ["Golconda Citadel", [78.401, 17.383]],
        to: ["Mughal Agra & Fatehpur Sikri", [77.66, 27.09]],
        label: "Deccan–Mughal Artillery, Gems & Tribute Corridors",
        summary:
          "Golconda navigated Mughal diplomacy through gem tributes, Persian literary exchanges, and Deccan frontier treaties.",
        dossierSlug: "fatehpur-sikri-ibadat-1578",
      },
    ],
    beacons: [
      {
        id: "b-golconda-wootz-steel-1620",
        title: "Golconda: Wootz Steel & Diamonds",
        placeLabel: "Golconda & Konasamudram, India",
        hook: "Sealed clay crucibles smelting ultra-high-carbon steel cakes alongside Kollur diamond mines.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "golconda-sultanate",
    archivalTableSpec: {
      bookId: "imperial-gazetteer-of-india-vol-03-economic",
      tableId: "tbl-011",
      title: "South Asian Metal, Steel, Copper & Mineral Import Register (1901–1903)",
      subtitle:
        "Imperial Gazetteer Vol. III (1907), folio 129 — showing industrial imports replacing older domestic steel smelting",
      citationId: "akImpGaz03",
      fallback: {
        title: "South Asian Metal, Steel, Copper & Mineral Import Register (1901–1903)",
        subtitle:
          "Imperial Gazetteer Vol. III (1907), folio 129 — showing industrial imports replacing older domestic steel smelting",
        columns: ["Imported Articles", "1901 (£)", "1902 (£)", "1903 (£)", "Average (£)"],
        rows: [
          ["Mineral oils and paraffin", "2,835,815", "2,231,946", "2,302,865", "2,456,875"],
          ["Iron", "2,249,740", "2,088,777", "2,396,208", "2,244,908"],
          ["Steel", "1,417,297", "1,396,634", "1,739,976", "1,517,969"],
          ["Copper", "692,836", "1,258,548", "1,321,144", "1,090,843"],
          ["Precious stones and pearls, unset", "674,818", "843,520", "987,618", "835,319"],
          ["Salt", "488,107", "458,251", "408,941", "451,766"],
          ["Tin", "159,157", "177,138", "226,925", "187,740"],
        ],
        sourceBookId: "imperial-gazetteer-of-india-vol-03-economic",
        printedFolio: "129",
        arithmeticVerified: true,
        totalBookTables: 96,
        citationId: "akImpGaz03",
      },
    },
    rulers: [
      {
        id: "r-golconda-muhammad-quli",
        name: "Muhammad Quli Qutb Shah",
        role: "Fifth Sultan of Golconda & Founder of Hyderabad",
        reignLabel: "r. 1580–1612 CE",
        startYear: 1580,
        endYear: 1612,
        highlight: true,
        blurb:
          "Founded Charminar and Hyderabad outside Golconda's crowded fort while composing pioneering Dakhni, Telugu, and Persian poetry.",
      },
      {
        id: "r-golconda-abdullah",
        name: "Abdullah Qutb Shah",
        role: "Seventh Sultan of Golconda",
        reignLabel: "r. 1626–1672 CE",
        startYear: 1626,
        endYear: 1672,
        blurb:
          "Presided over Golconda's peak diamond and maritime trade while negotiating Mughal suzerainty in 1636.",
      },
    ],
    contemporaries: [
      {
        name: "Jean-Baptiste Tavernier",
        role: "French Gem Merchant & Traveler",
        place: "Paris → Isfahan → Golconda",
        region: "europe",
        birthYear: 1605,
        deathYear: 1689,
        qid: "Q145030",
        blurb:
          "Visited Kollur and Golconda across six Asian journeys, documenting diamond miners' wages and steel trade.",
      },
    ],
    entities: [
      {
        slug: "wootz-crucible-steel",
        qid: "Q2144683",
        wpTitle: "Wootz steel",
        kind: "artifact",
        facet: "craft",
        name: "Wootz Crucible Steel (Urukku)",
        subtitle: "Ultra-high-carbon liquid crucible ingots from South India",
        dateLabel: "300 BCE–19th century CE",
        shortBlurb:
          "Slow-cooled Deccan and Tamil crucible ingots forged into famed watered Damascus blades.",
        longBlurb:
          "Named from Kannada-Telugu ukku and Tamil urukku ('melted steel'), wootz combined ~1.5% carbon in sealed rice-husk clay crucibles to form microscopic cementite bands.",
        coords: [78.401, 17.383],
        facts: [
          ["Key Deccan Hub", "Konasamudram, Telangana (near Golconda)"],
          ["Microstructure", "Banded cementite & carbon nanotubes in forged blades"],
        ],
        relatedSlugs: ["golconda-fortress-forge", "damascus-steel", "golconda-sultanate"],
      },
      {
        slug: "golconda-fortress-forge",
        qid: "Q4141623",
        wpTitle: "Golconda",
        kind: "artifact",
        facet: "daily-life",
        name: "Golconda Fortress & Gem Markets",
        subtitle: "Granite citadel and Qutb Shahi commercial hub",
        dateLabel: "1518–1687 CE",
        shortBlurb:
          "Acoustic-gated Deccan citadel coordinating diamond sorting, wootz exports, and Masulipatam port caravans.",
        longBlurb:
          "Originally a Kakatiya mud fort rebuilt in granite by the Qutb Shahis, Golconda piped hill-slope water through clay conduits and housed cosmopolitan guilds from Persia, Karnataka, and Gujarat.",
        coords: [78.401, 17.383],
        facts: [
          ["Dynasty", "Qutb Shahi Sultanate (1518–1687)"],
          ["Engineering", "Persian wheel aqueducts & acoustic gateway vaulting"],
        ],
        relatedSlugs: ["wootz-crucible-steel", "kollur-diamond-mine", "golconda-sultanate"],
      },
      {
        slug: "kollur-diamond-mine",
        qid: "Q6427412",
        wpTitle: "Kollur Mine",
        kind: "artifact",
        facet: "earth",
        name: "Kollur Alluvial Diamond Mines",
        subtitle: "Krishna River gravel pits employing tens of thousands of diggers",
        dateLabel: "16th–18th century CE",
        shortBlurb:
          "World's premier diamond field prior to Brazil's discoveries, source of the Koh-i-Noor and Hope diamonds.",
        longBlurb:
          "Tavernier watched nearly 60,000 men, women, and children excavating, washing, and sorting Krishna river gravel under leaseholders paying daily royalties to Golconda.",
        coords: [80.02, 16.71],
        facts: [
          ["Geology", "Alluvial gravel beds along the lower Krishna River"],
          ["Workforce", "~30,000–60,000 miners recorded by 17th-century visitors"],
        ],
        relatedSlugs: ["golconda-fortress-forge", "jean-baptiste-tavernier"],
      },
      {
        slug: "jean-baptiste-tavernier",
        qid: "Q145030",
        wpTitle: "Jean-Baptiste Tavernier",
        kind: "person",
        facet: "voices",
        name: "Jean-Baptiste Tavernier",
        subtitle: "Seventeenth-century French jewel trader & chronicler",
        dateLabel: "1605–1689 CE",
        region: "europe",
        shortBlurb:
          "Traveled sixty thousand leagues across Ottoman, Safavid, and Mughal-Deccan roads buying Golconda gems.",
        longBlurb:
          "Tavernier's Six Voyages detailed caravan tolls, pearl divers, rupee weights, and Kollur diamond sorting camps with rare mercantile precision.",
        coords: [2.35, 48.85],
        facts: [
          ["Journeys", "Six overland and sea voyages to Asia (1630–1668)"],
          ["Record", "Les Six Voyages (1676)"],
        ],
        relatedSlugs: ["kollur-diamond-mine", "golconda-fortress-forge"],
      },
      {
        slug: "damascus-steel",
        qid: "Q475736",
        wpTitle: "Damascus steel",
        kind: "artifact",
        facet: "craft",
        name: "Watered Damascus Steel Blades",
        subtitle: "Forged in Syria and Iran from imported South Asian wootz cakes",
        dateLabel: "9th–18th century CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Legendary wavy-patterned blades forged at strict low temperatures from imported Indian crucible steel.",
        longBlurb:
          "Levantine and Persian armorers valued Indian crucible cakes above local iron, hammering them below 850 °C to preserve swirling carbide bands without making the edge brittle.",
        coords: [36.29, 33.51],
        facts: [
          ["Raw Ingot", "Imported Telangana & Tamil wootz steel cakes"],
          ["Forging", "Low-temperature thermo-mechanical cycling & acid etching"],
        ],
        relatedSlugs: ["wootz-crucible-steel", "golconda-fortress-forge"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Jean-Baptiste Tavernier on the Mines & Trade of Golconda",
      author: "Jean-Baptiste Tavernier (tr. John Phillips, 1678)",
      dateline: "Golconda & Masulipatam, c. 1645–1665",
      year: 1665,
      origin: ["Golconda, Deccan", [78.401, 17.383]],
      wikisourceTitle:
        "The Six Voyages of John Baptista Tavernier/Persian Travels/Book 5/Chapter 12",
      wikisourceKeyword: "Golconda",
      fallbackExcerpt:
        "From Masulipatam and Golconda merchants dispatched calicoes, steel ingots, and cut gems across the Indian Ocean and overland through Persia, paying customs at every royal toll house along the road.",
      editorialContext:
        "Eyewitness mercantile account from Tavernier's Six Voyages describing trade roads and royal revenues linking Golconda to Persia and the Bay of Bengal.",
    },
  },
  {
    slug: "caffa-black-sea-1345",
    kind: "place",
    title: "Caffa: Genoese Gazaria, Golden Horde & the 1346 Plague Gate",
    subtitle:
      "Crimean grain and slave port, Jani Beg's siege catapults, and the maritime jump of Yersinia pestis",
    eraLabel: "Golden Horde & Genoese Gazaria · 1290–1365 CE",
    focalYear: 1345,
    yearSpan: [1290, 1365],
    region: "central-asia-steppe",
    coords: [35.383, 45.017],
    zoom: 4.4,
    primaryQid: "Q96506039",
    wpTitle: "Siege of Caffa",
    headline:
      "At Caffa on the Crimean coast, Genoese galleys loading steppe grain and furs broke through a plague-ravaged Golden Horde siege in 1346—carrying Yersinia pestis across the Mediterranean.",
    paragraphs: [
      "Founded by Genoese merchants under treaty with the Golden Horde around 1266, Caffa (modern Feodosia) connected Volga-Don steppe caravans to Italian shipyards. Circassian and Slavic captives, Crimean wheat, astrakhan furs, and Caspian spices moved through its double-ringed stone sea walls while Golden Horde governors collected commercial customs outside the gate.",
      "When conflict broke out over Genoese jurisdiction and Tana trading rights, Khan Jani Beg besieged Caffa from 1343 to 1346. Plague erupted inside the besieging steppe camps—carried westward from Central Asia along rodent-flea corridors—forcing Jani Beg's withdrawal, reportedly after catapulting corpses over Caffa's ramparts. Escaping Genoese ships carried infected rats and sailors directly to Constantinople, Messina, Alexandria, and Genoa in 1347.",
    ],
    watchFor: [
      "Trace how steppe-to-sea supply chains carried Yersinia pestis from Issyk-Kul and the lower Volga directly into Caffa's grain warehouses.",
      "Notice Gabriel de Mussis's 1348 Piacenza chronicle recording survivors fleeing Caffa by ship into Sicilian and Genoese harbors.",
    ],
    arcs: [
      {
        id: "arc-m5-caffa-venice-1345",
        kind: "plague",
        lenses: ["shocks", "routes"],
        from: ["Caffa (Crimea)", [35.383, 45.017]],
        to: ["Alexandria & Mediterranean Ports", [29.91, 31.2]],
        label: "1347 Grain & Plague Galleys Cross the Bosporus",
        summary:
          "Merchant ships escaping Crimean sieges brought Second Pandemic plague first to Constantinople and then into Egyptian and Italian ports.",
        dossierSlug: "black-death-1348",
      },
      {
        id: "arc-m5-caffa-venice-trade-1345",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Caffa & Tana", [35.383, 45.017]],
        to: ["Venice & Alexandria", [12.33, 45.44]],
        label: "Black Sea Wheat, Wax & Silk Shipping Lanes",
        summary:
          "Genoese and Venetian convoys exchanged Mediterranean woolens and silver for steppe grain, fish, and overland Asian silk.",
        dossierSlug: "venice-alexandria-1295",
      },
    ],
    beacons: [
      {
        id: "b-caffa-black-sea-1345",
        title: "Caffa & the 1346 Black Sea Siege",
        placeLabel: "Feodosia (Caffa), Crimea",
        hook: "Where Golden Horde siege camps and Genoese grain galleys met at the threshold of the Black Death.",
        lenses: ["shocks", "routes", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "golden-horde",
    rulers: [
      {
        id: "r-caffa-uzbeg",
        name: "Uzbeg Khan",
        role: "Khan of the Golden Horde",
        reignLabel: "r. 1313–1341 CE",
        startYear: 1313,
        endYear: 1341,
        blurb:
          "Granted Genoese merchants permission to rebuild Caffa and trade across the Black Sea steppe after earlier clashes.",
      },
      {
        id: "r-caffa-janibeg",
        name: "Jani Beg",
        role: "Khan of the Golden Horde",
        reignLabel: "r. 1342–1357 CE",
        startYear: 1342,
        endYear: 1357,
        qid: "Q735288",
        highlight: true,
        blurb:
          "Besieged Genoese Caffa in 1343–1346 after disputes at Tana and later briefly conquered Tabriz before his 1357 assassination.",
      },
    ],
    contemporaries: [
      {
        name: "Gabriel de Mussis",
        role: "Piacenza Notary & Chronicler",
        place: "Piacenza, northern Italy",
        region: "europe",
        birthYear: 1280,
        deathYear: 1356,
        qid: "Q5515920",
        blurb:
          "Compiled the famous eyewitness-compiled account of Jani Beg's plague siege at Caffa and the galley exodus to Italy.",
      },
      {
        name: "Ibn al-Khatib",
        role: "Granada Physician & Statesman",
        place: "Granada, Al-Andalus",
        region: "europe",
        birthYear: 1313,
        deathYear: 1374,
        qid: "Q2737184",
        blurb:
          "Wrote empirical treatises demonstrating garment and human-to-human contagion as the Caffa pandemic swept the Mediterranean.",
      },
    ],
    entities: [
      {
        slug: "siege-of-caffa-1346",
        qid: "Q96506039",
        wpTitle: "Siege of Caffa",
        kind: "event",
        facet: "conflict",
        name: "Siege of Caffa (1343–1346)",
        subtitle: "Golden Horde blockade and pandemic outbreak in Crimea",
        dateLabel: "1343–1346 CE",
        shortBlurb:
          "Crimean port siege cut short by bubonic plague inside Jani Beg's army before escaping ships seeded Mediterranean ports.",
        longBlurb:
          "Though medieval biological-warfare legends focus on catapulted corpses, modern epidemiologists emphasize infected grain-ship rats fleeing across Caffa's docks alongside besieged survivors.",
        coords: [35.383, 45.017],
        facts: [
          ["Belligerents", "Golden Horde (Jani Beg) vs. Republic of Genoa"],
          ["Pathogen", "Yersinia pestis (Second Plague Pandemic)"],
        ],
        relatedSlugs: ["caffa-port", "black-death", "jani-beg-khan", "gabriel-de-mussis"],
      },
      {
        slug: "gabriel-de-mussis",
        qid: "Q5515920",
        wpTitle: "Gabriel de Mussis",
        kind: "person",
        facet: "voices",
        name: "Gabriel de Mussis",
        subtitle: "Piacenza notary who chronicled the 1346 Caffa outbreak",
        dateLabel: "c. 1280–1356 CE",
        region: "europe",
        shortBlurb:
          "Italian legal notary whose Istoria de Morbo preserved the sole detailed narrative of plague breaking out at Caffa.",
        longBlurb:
          "Interviewing Ligurian sailors and merchants who returned from the Black Sea, de Mussis traced the deadly trail from Crimean walls to Piacenza's own streets.",
        coords: [9.69, 45.05],
        facts: [
          ["Manuscript", "Istoria de Morbo sive Mortalitate (c. 1348)"],
          ["Profession", "Notary of Piacenza"],
        ],
        relatedSlugs: ["siege-of-caffa-1346", "black-death"],
      },
      {
        slug: "jani-beg-khan",
        qid: "Q735288",
        wpTitle: "Jani Beg",
        kind: "person",
        facet: "rulers",
        name: "Khan Jani Beg",
        subtitle: "Golden Horde ruler during Caffa's siege",
        dateLabel: "d. 1357 CE",
        shortBlurb:
          "Expanded Golden Horde authority across the Pontic steppe while negotiating and clashing with Venetian and Genoese colonies.",
        longBlurb:
          "Son of Özbeg Khan, Jani Beg halted his Caffa blockade in 1346–1347 under catastrophic plague losses and later signed renewed commercial charters with Italian merchants.",
        coords: [47.0, 47.0],
        facts: [
          ["Realm", "Ulus of Jochi (Golden Horde), Sarai"],
          ["Reign", "1342–1357 CE"],
        ],
        relatedSlugs: ["siege-of-caffa-1346", "genoese-gazaria"],
      },
      {
        slug: "genoese-gazaria",
        qid: "Q1146562",
        wpTitle: "Genoese Gazaria",
        kind: "artifact",
        facet: "exchange",
        name: "Genoese Gazaria Colonies",
        subtitle: "Black Sea fortified ports from Caffa to Cembalo and Tana",
        dateLabel: "1266–1475 CE",
        shortBlurb:
          "Multilingual Crimean trading republic staffed by Genoese, Armenian, Greek, Tatar, and Circassian residents.",
        longBlurb:
          "Ruled by a Genoese consul in Caffa under Golden Horde agreements, Gazaria managed Pontic grain exports, sturgeon fisheries, and caravan duties until Ottoman conquest in 1475.",
        coords: [35.383, 45.017],
        facts: [
          ["Capital", "Caffa (Feodosia)"],
          ["Populations", "Ligurian, Armenian, Greek, Tatar & Jewish quarters"],
        ],
        relatedSlugs: ["caffa-port", "siege-of-caffa-1346"],
      },
    ],
  },
  {
    slug: "calicut-muscat-kamal-1495",
    kind: "place",
    title: "Calicut & Muscat: Ahmad ibn Majid's Kamal Star Navigation (1495)",
    subtitle:
      "Wooden latitude boards, knotted silk strings, monsoon sailing almanacs, and Malabar pepper politics",
    eraLabel: "Indian Ocean Wayfinding · 1460–1545 CE",
    focalYear: 1495,
    yearSpan: [1460, 1545],
    region: "south-asia",
    coords: [75.78, 11.258],
    zoom: 4.2,
    primaryQid: "Q1919866",
    wpTitle: "Ahmad ibn Majid",
    headline:
      "Decades before Portuguese carracks rounded the Cape, Omani master mu'allim Ahmad ibn Majid codified Pole Star heights and monsoon seasons in verse for sailors crossing between Muscat, Aden, and Calicut.",
    paragraphs: [
      "Long before Vasco da Gama anchored off Kappad in May 1498, Arab, Gujarati, Tamil, and Malay pilots crossed the open Arabian Sea using a tiny horn or hardwood rectangle tied to a knotted string called the kamal. Holding a knot between their teeth to keep an exact arm's-length distance, navigators lined the bottom edge against the dark sea horizon and read Polaris's altitude in finger-widths (isba), turning latitude sailing across monsoon winds into reliable mathematical routine.",
      "From Ras al-Khaimah and Muscat, veteran pilot Ahmad ibn Majid synthesized generations of Indian Ocean mu'allims into forty prose and verse sailing manuals—headed by his 1490 Kitab al-Fawa'id—mapping shoals, star bearings, Red Sea reefs, and Calicut's pepper seasons. Across the harbor at Kozhikode, the Zamorin's Gujarati, Mappila, and foreign merchant guilds enforced neutral port customs until Portuguese naval blockades shattered open-sea free trade.",
    ],
    watchFor: [
      "Compare how the knotted kamal achieved sub-degree latitude sailing at night without heavy brass astrolabes.",
      "Notice how Duarte Barbosa's firsthand Malabar ledger corroborates Zamorin port law and Mappila maritime guilds.",
    ],
    arcs: [
      {
        id: "arc-m5-calicut-kerala-1495",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Calicut Port", [75.78, 11.258]],
        to: ["Nila Valley & Cochin", [76.26, 10.78]],
        label: "Malabar Astronomy, Trig & Monsoon Pilotage",
        summary:
          "Kerala mathematical astronomers computed sine-series tables alongside Malabar navigators timing open-ocean monsoon crossings.",
        dossierSlug: "kerala-mathematics-malabar-1530",
      },
      {
        id: "arc-m5-calicut-hampi-1495",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Calicut & Muscat", [75.78, 11.258]],
        to: ["Vijayanagara & Bhatkal", [76.46, 15.33]],
        label: "Arabian Warhorses for Malabar Pepper & Rice",
        summary:
          "Omani and Hormuzi horse dhows unloaded cavalry mounts along the Kanara and Malabar coasts in exchange for pepper and timber.",
        dossierSlug: "vijayanagara-1520",
      },
    ],
    beacons: [
      {
        id: "b-calicut-muscat-kamal-1495",
        title: "Calicut & Muscat: Kamal Navigation",
        placeLabel: "Kozhikode (Calicut) & Muscat",
        hook: "Ahmad ibn Majid's knotted kamal boards, star-bearing manuals, and Malabar's pepper customs.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "r-calicut-zamorin",
        name: "Zamorin (Samoothiri) of Calicut",
        role: "Sovereign of Kozhikode",
        reignLabel: "fl. 1495–1525 CE",
        startYear: 1495,
        endYear: 1525,
        qid: "Q2122988",
        highlight: true,
        blurb:
          "Defended Kozhikode's multi-faith free-port status and Mappila naval captains like Kunjali Marakkar against Portuguese monopoly demands.",
      },
      {
        id: "r-calicut-kunjali",
        name: "Kunjali Marakkar I (Kutti Ali)",
        role: "Admiral of the Calicut Fleet",
        reignLabel: "fl. 1520–1539 CE",
        startYear: 1520,
        endYear: 1539,
        blurb:
          "Commanded swift oared paravu galleys under the Zamorin's commission, escorting Malabar pepper ships past Portuguese cartaz patrols.",
      },
    ],
    contemporaries: [
      {
        name: "Ahmad ibn Majid",
        role: "Arab Navigator & Poet-Cartographer",
        place: "Julfar / Muscat / Arabian Sea",
        region: "west-asia-north-africa",
        birthYear: 1432,
        deathYear: 1500,
        qid: "Q1919866",
        blurb:
          "Codified Indian Ocean star rhumb lines, kamal finger-width latitudes, and monsoon calendars in forty surviving treatises.",
      },
      {
        name: "Duarte Barbosa",
        role: "Portuguese Factor & Malayalam Interpreter",
        place: "Cochin & Cannanore",
        region: "south-asia",
        birthYear: 1480,
        deathYear: 1521,
        qid: "Q1150753",
        blurb:
          "Recorded detailed accounts of Malabar spice weights, Nayar law, and Arab-Gujarati shipping before dying on Magellan's voyage.",
      },
    ],
    entities: [
      {
        slug: "ahmad-ibn-majid",
        qid: "Q1919866",
        wpTitle: "Ahmad ibn Majid",
        kind: "person",
        facet: "craft",
        name: "Ahmad ibn Majid",
        subtitle: "Master Arab navigator of the Arabian Sea and Bay of Bengal",
        dateLabel: "c. 1432–1500 CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Authored forty navigational manuals codifying star bearings, currents, and kamal latitude sailing.",
        longBlurb:
          "Known as the 'Lion of the Sea', Ibn Majid inherited pilotage craft from his father and grandfather in Oman and Julfar, assembling decades of monsoon logs into Kitab al-Fawa'id (1490).",
        coords: [55.94, 25.79],
        facts: [
          ["Masterwork", "Kitab al-Fawa'id fi Usul 'Ilm al-Bahr (1490)"],
          ["Instrument", "Kamal wooden plate & knotted cord"],
        ],
        relatedSlugs: ["kamal-celestial-board", "muscat-harbor", "kozhikode-zamorin-port"],
      },
      {
        slug: "kamal-celestial-board",
        qid: "Q674415",
        wpTitle: "Kamal (navigation)",
        kind: "artifact",
        facet: "craft",
        name: "Kamal Celestial Latitude Board",
        subtitle: "Knotted silk string & horn plate measuring Polaris altitude",
        dateLabel: "9th–19th century CE",
        shortBlurb:
          "Pocket-sized wooden sighting card whose nine knots matched the Pole Star height of major ports.",
        longBlurb:
          "Simple, salt-proof, and readable on rolling decks at night, the kamal let Indian Ocean captains hold straight east-west latitude lines straight toward Calicut or Malacca.",
        coords: [75.78, 11.258],
        facts: [
          ["Unit", "Isba (finger-width ~1°37′) & zam (watch)"],
          ["Material", "Horn or hardwood plate (~5×2.5 cm) with knotted cord"],
        ],
        relatedSlugs: ["ahmad-ibn-majid", "muscat-harbor"],
      },
      {
        slug: "duarte-barbosa",
        qid: "Q1150753",
        wpTitle: "Duarte Barbosa",
        kind: "person",
        facet: "voices",
        name: "Duarte Barbosa",
        subtitle: "Malayalam-speaking chronicler of early-1500s Indian Ocean ports",
        dateLabel: "c. 1480–1521 CE",
        region: "europe",
        shortBlurb:
          "Left one of the richest surviving eyewitness portraits of Calicut, Hormuz, and Kilwa.",
        longBlurb:
          "Serving from 1500 to 1516 in Cannanore and Cochin, Barbosa learned Malayalam well enough to act as interpreter before joining Ferdinand Magellan's fleet in 1519.",
        coords: [75.37, 11.87],
        facts: [
          ["Work", "Livro de Duarte Barbosa (c. 1516)"],
          ["Languages", "Portuguese & Malayalam"],
        ],
        relatedSlugs: ["kozhikode-zamorin-port", "zamorin-of-calicut"],
      },
      {
        slug: "muscat-harbor",
        qid: "Q3826",
        wpTitle: "Muscat",
        kind: "artifact",
        facet: "exchange",
        name: "Muscat & Omani Sea Harbors",
        subtitle: "Volcanic cove fueling Arabian Sea date, horse & frankincense convoys",
        dateLabel: "1450–1700 CE",
        region: "west-asia-north-africa",
        shortBlurb:
          "Sheltered Omani anchorage linking Gulf ports directly to Malabar and East African monsoons.",
        longBlurb:
          "Protected by steep basalt headlands, Muscat watered dhows bound for Calicut and later served as the Yaruba capital driving Portuguese garrisons from the Swahili coast.",
        coords: [58.59, 23.61],
        facts: [
          ["Exports", "Dates, Arabian horses, dried fish & frankincense"],
          ["Sea Lane", "Gateway between the Strait of Hormuz and Malabar"],
        ],
        relatedSlugs: ["ahmad-ibn-majid", "kamal-celestial-board"],
      },
      {
        slug: "zamorin-of-calicut",
        qid: "Q2122988",
        wpTitle: "Zamorin",
        kind: "person",
        facet: "rulers",
        name: "Zamorin (Samoothiri) Court of Calicut",
        subtitle: "Malabar rulers who protected cosmopolitan free-port trade",
        dateLabel: "14th–18th century CE",
        shortBlurb:
          "Guaranteed honest weight customs and merchant autonomy to Arab, Jewish, Chinese, and Gujarati ships.",
        longBlurb:
          "Unlike armed monopoly empires, the Zamorins built Calicut's prosperity by safeguarding cargoes from shipwrecks and taxing trade lightly through local Mappila and Chetti brokers.",
        coords: [75.78, 11.258],
        facts: [
          ["Capital", "Kozhikode (Calicut), Kerala"],
          ["Fleet Allies", "Kunjali Marakkar admirals of Kottakkal"],
        ],
        relatedSlugs: ["kozhikode-zamorin-port", "duarte-barbosa"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Indian Ocean Pilotage & the 1498 Crossing to Calicut",
      author: "Joseph Jacobs (The Story of Geographical Discovery, 1899)",
      dateline: "Malindi & Calicut, 1498",
      year: 1498,
      origin: ["Calicut, Malabar", [75.78, 11.258]],
      wikisourceTitle: "The story of Geographical Discovery/chapter 6",
      wikisourceKeyword: "Calicut",
      fallbackExcerpt:
        "Guided across the Indian Ocean by an experienced pilot engaged on the East African coast, the fleet caught the southwest monsoon and sighted the high mountain ridge behind Calicut in May 1498.",
      editorialContext:
        "Historical narrative recording how European entry into the Arabian Sea relied directly on existing Indian Ocean pilotage and seasonal monsoon tables.",
    },
  },
  {
    slug: "puebla-sor-juana-1690",
    kind: "place",
    title: "Puebla & Mexico City: Sor Juana Inés de la Cruz (1690)",
    subtitle:
      "Convent library of 4,000 volumes, Nahuatl villancicos, Sigüenza's comets, and La Respuesta",
    eraLabel: "Viceroyalty of New Spain · 1665–1705 CE",
    focalYear: 1690,
    yearSpan: [1665, 1705],
    region: "americas",
    coords: [-98.206, 19.041],
    zoom: 4.3,
    primaryQid: "Q183074",
    wpTitle: "Juana Inés de la Cruz",
    headline:
      "Inside her two-story Jeronymite cell and across Puebla's printing presses, Sor Juana Inés de la Cruz assembled scientific instruments, wrote Nahuatl and Latin verse, and defended women's intellectual freedom in La Respuesta.",
    paragraphs: [
      "Denied entry to the Royal and Pontifical University of Mexico because she was a woman, Juana Ramírez de Asbaje entered the Jeronymite convent in 1669 to gain quiet rooms for study. Over two decades she turned her cell into a salon of astronomy, music theory, and theology—collecting astrolabes, musical treatises, and over four thousand books while composing plays, baroque philosophical verse (Primero Sueño), and multilingual villancicos sung in Spanish, Latin, Nahuatl, and Afro-Hispanic rhythms.",
      "In 1690, Bishop Manuel Fernández de Santa Cruz of Puebla printed Sor Juana's private theological critique without her permission—then scolded her under a female pseudonym ('Sor Filotea') for neglecting devotion in favor of secular learning. Her 1691 reply, La Respuesta a Sor Filotea de la Cruz, became a landmark manifesto asserting that women observe physics even in kitchen pots and eggs, and claiming an equal right to study nature, philosophy, and scripture.",
    ],
    watchFor: [
      "Notice Sor Juana's kitchen argument in La Respuesta: observing sugar, oil, and spinning tops proved women were natural philosophers every day.",
      "Compare her colleague Carlos de Sigüenza y Góngora's 1681 comet treatise fighting superstition with contemporary Jesuit-Qing astronomical debates in Beijing.",
    ],
    arcs: [
      {
        id: "arc-m5-puebla-manila-1690",
        kind: "trade",
        lenses: ["routes", "voices"],
        from: ["Puebla & Mexico City", [-98.206, 19.041]],
        to: ["Acapulco & Manila Galleons", [120.98, 14.6]],
        label: "New Spain Talavera, Cochineal & Pacific Book Circuits",
        summary:
          "Puebla's tin-glazed ceramics, chocolate, and baroque prints intersected Pacific silver routes linking Mexico City, Acapulco, and Manila.",
        dossierSlug: "manila-acapulco-galleons-1680",
      },
      {
        id: "arc-m5-puebla-beijing-1690",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Mexico City & Puebla", [-98.206, 19.041]],
        to: ["Beijing Observatory", [116.43, 39.91]],
        label: "Global Seventeenth-Century Comet & Telescope Science",
        summary:
          "While Verbiest cast bronze star spheres in Beijing, Sigüenza y Góngora and Sor Juana argued for empirical comet observation in New Spain.",
        dossierSlug: "beijing-jesuit-observatory-1674",
      },
    ],
    beacons: [
      {
        id: "b-puebla-sor-juana-1690",
        title: "Puebla & Sor Juana's Respuesta (1690)",
        placeLabel: "Puebla & Mexico City, Mexico",
        hook: "4,000-book convent study, Nahuatl carols, and the 1691 defense of women's right to inquiry.",
        lenses: ["voices", "beliefs", "craft"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "spanish-empire",
    rulers: [],
    contemporaries: [
      {
        name: "Sor Juana Inés de la Cruz",
        role: "Jeronymite Nun, Poet & Natural Philosopher",
        place: "Mexico City & Puebla, New Spain",
        region: "americas",
        birthYear: 1648,
        deathYear: 1695,
        qid: "Q183074",
        blurb:
          "Authored Primero Sueño, Nahuatl villancicos, and La Respuesta a Sor Filotea before dying nursing sisters during the 1695 plague.",
      },
      {
        name: "Carlos de Sigüenza y Góngora",
        role: "Creole Astronomer, Cartographer & Historian",
        place: "Mexico City",
        region: "americas",
        birthYear: 1645,
        deathYear: 1700,
        qid: "Q2734753",
        blurb:
          "Debunked comet astrology in Libra astronómica (1690) and salvaged Nahua codices during the 1692 Mexico City grain riot.",
      },
    ],
    entities: [
      {
        slug: "sor-juana-ines-de-la-cruz",
        qid: "Q183074",
        wpTitle: "Juana Inés de la Cruz",
        kind: "person",
        facet: "voices",
        name: "Sor Juana Inés de la Cruz",
        subtitle: "Baroque poet, philosopher & polymath of New Spain",
        dateLabel: "1648–1695 CE",
        shortBlurb:
          "Self-taught Nahua-speaking scholar who defended women's education and experimental curiosity from a Mexico City convent.",
        longBlurb:
          "Known across Madrid and Mexico as the 'Tenth Muse', Sor Juana mastered Latin, Nahuatl, geometry, and acoustics before episcopal pressure forced her to sell her library in 1693.",
        coords: [-99.133, 19.432],
        facts: [
          ["Library", "~4,000 volumes plus globes, astrolabes & musical instruments"],
          ["Languages", "Spanish, Latin, Nahuatl & Portuguese"],
        ],
        relatedSlugs: [
          "la-respuesta-sor-filotea",
          "carlos-de-siguenza-y-gongora",
          "biblioteca-palafoxiana",
        ],
      },
      {
        slug: "la-respuesta-sor-filotea",
        qid: "Q6106514",
        wpTitle: "La Respuesta a Sor Filotea de la Cruz",
        kind: "work",
        facet: "voices",
        name: "La Respuesta a Sor Filotea (1691)",
        subtitle: "Autobiographical manifesto for women's right to secular & scientific study",
        dateLabel: "March 1691 CE",
        shortBlurb:
          "Witty, ferocious letter arguing that curiosity is innate to human minds and kitchen observation equals laboratory science.",
        longBlurb:
          "Written in response to Puebla Bishop Fernández de Santa Cruz's veiled reprimand, La Respuesta cited Hypatia, Paula, and everyday domestic physics to defend women's education.",
        coords: [-98.206, 19.041],
        facts: [
          ["Recipient", "Bishop Manuel Fernández de Santa Cruz ('Sor Filotea')"],
          ["First Published", "1700 in Fama y obras póstumas, Madrid"],
        ],
        relatedSlugs: ["sor-juana-ines-de-la-cruz", "biblioteca-palafoxiana"],
      },
      {
        slug: "biblioteca-palafoxiana",
        qid: "Q4903485",
        wpTitle: "Biblioteca Palafoxiana",
        kind: "artifact",
        facet: "beliefs",
        name: "Biblioteca Palafoxiana of Puebla",
        subtitle: "First public library in the Americas, founded 1646",
        dateLabel: "Founded 1646 CE",
        shortBlurb:
          "Puebla cedar-shelved public reading room opened to any literate citizen long before national libraries.",
        longBlurb:
          "Endowed by Bishop Juan de Palafox y Mendoza with 5,000 volumes under an explicit rule admitting lay scholars alongside clergy, the library still preserves its baroque shelves.",
        coords: [-98.206, 19.041],
        facts: [
          ["Founded", "1646 in Puebla de los Ángeles"],
          ["Holdings", "Over 45,000 historic volumes & incunabula"],
        ],
        relatedSlugs: ["puebla-viceregal-city", "la-respuesta-sor-filotea"],
      },
      {
        slug: "carlos-de-siguenza-y-gongora",
        qid: "Q2734753",
        wpTitle: "Carlos de Sigüenza y Góngora",
        kind: "person",
        facet: "craft",
        name: "Carlos de Sigüenza y Góngora",
        subtitle: "Mathematician, comet astronomer & Nahua manuscript collector",
        dateLabel: "1645–1700 CE",
        shortBlurb:
          "Challenged European astronomers over the 1680 comet and risked his life rescuing Mexico City's archives in 1692.",
        longBlurb:
          "Friend and intellectual ally of Sor Juana, Sigüenza taught mathematics in Mexico City, mapped the Gulf Coast, and inherited Ixtlilxochitl's priceless pre-Hispanic historical archive.",
        coords: [-99.133, 19.432],
        facts: [
          ["Treatise", "Libra astronómica y filosófica (1690)"],
          ["Rescue", "Saved colonial & Nahua municipal records during the 1692 fire"],
        ],
        relatedSlugs: ["sor-juana-ines-de-la-cruz", "puebla-viceregal-city"],
      },
      {
        slug: "puebla-viceregal-city",
        qid: "Q79923",
        wpTitle: "Puebla",
        kind: "artifact",
        facet: "daily-life",
        name: "Puebla de los Ángeles Craft & Press Center",
        subtitle: "Viceroyal printing, Talavera pottery & textile crossroads",
        dateLabel: "16th–18th century CE",
        shortBlurb:
          "City midway between Veracruz and Mexico City fusing Asian blue porcelain glazes with Indigenous claycraft.",
        longBlurb:
          "Puebla workshops absorbed Manila galleon cobalt glazes into Talavera maiolica while its printers issued both Sor Juana's Carta Atenagórica and bilingual Nahuatl-Spanish grammars.",
        coords: [-98.206, 19.041],
        facts: [
          ["Craft", "Talavera poblana pottery & wool-cotton weaving"],
          ["Corridor", "Veracruz–Puebla–Mexico City–Acapulco trunk road"],
        ],
        relatedSlugs: ["biblioteca-palafoxiana", "la-respuesta-sor-filotea"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Hubert Howe Bancroft on Sor Juana Inés de la Cruz & Sigüenza in New Spain",
      author: "Hubert Howe Bancroft (History of Mexico, Vol. III, 1883)",
      dateline: "Mexico City & Puebla, 1690–1695",
      year: 1690,
      origin: ["Puebla & Mexico City", [-98.206, 19.041]],
      wikisourceTitle: "History of Mexico (Bancroft)/Volume 3/Chapter 13",
      wikisourceKeyword: "Juana",
      fallbackExcerpt:
        "In colonial Mexico, Sor Juana Inés de la Cruz astonished scholars with her command of philosophy, poetry, and natural science, aided in public correspondence by the mathematician Carlos de Sigüenza y Góngora.",
      editorialContext:
        "Nineteenth-century archival synthesis documenting Sor Juana's scholarship, library, and intellectual circle with Sigüenza y Góngora in Puebla and Mexico City.",
    },
  },
  {
    slug: "suriname-merian-agroecology-1700",
    kind: "place",
    title: "Paramaribo: Maria Sibylla Merian & Maroon Plant Science (1700)",
    subtitle:
      "Self-funded rainforest fieldwork, enslaved & Indigenous botanical guides, and metamorphosis plates",
    eraLabel: "Paramaribo & Suriname River · 1675–1730 CE",
    focalYear: 1700,
    yearSpan: [1675, 1730],
    region: "americas",
    coords: [-55.166, 5.866],
    zoom: 4.5,
    primaryQid: "Q62530",
    wpTitle: "Maria Sibylla Merian",
    headline:
      "Sailing at age fifty-two to Paramaribo with her daughter Dorothea, Maria Sibylla Merian painted live insect-plant webs in the Suriname rainforest—recording Indigenous and enslaved African women's use of peacock-flower seeds for bodily autonomy.",
    paragraphs: [
      "While male European naturalists pinned dead tropical beetles inside curiosity cabinets, Frankfurt-born painter Maria Sibylla Merian had already spent decades raising caterpillars on kitchen tables to prove insects undergo metamorphosis alongside specific host plants. In 1699, she sold paintings in Amsterdam to finance an independent expedition with her younger daughter Dorothea Maria Graff to Dutch Suriname.",
      "For nearly two years along the Suriname River, Merian hired enslaved African and Indigenous guides to slash jungle trails and collect caterpillars, reptiles, and fruit-bearing twigs before malaria forced her return in 1701. Her 1705 Metamorphosis insectorum Surinamensium transformed ecology by depicting predators, host leaves, and life cycles together—and openly recorded how enslaved women used Caesalpinia pulcherrima seeds to end pregnancies rather than bear children into plantation slavery.",
    ],
    watchFor: [
      "Notice Merian's scientific honesty: unlike peers who erased informants, she credited the Indigenous and African helpers who knew rainforest host plants and medicinal seeds.",
      "Compare her field ecology with Aphra Behn's earlier 1688 Surinam eyewitness narrative and Amsterdam's botanical curiosity cabinets.",
    ],
    arcs: [
      {
        id: "arc-m5-suriname-amsterdam-1700",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Paramaribo, Suriname", [-55.166, 5.866]],
        to: ["Amsterdam Print Studios", [4.9, 52.37]],
        label: "Rainforest Vellum Plates Engraved in Amsterdam",
        summary:
          "Merian financed her expedition through Amsterdam's art market and returned with specimen jars and watercolor studies for Metamorphosis (1705).",
        dossierSlug: "amsterdam-finance-1602",
      },
      {
        id: "arc-m5-suriname-cambridge-1700",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Amsterdam & Suriname", [-55.166, 5.866]],
        to: ["London & Cambridge Naturalists", [0.12, 52.21]],
        label: "Empirical Natural Philosophy Across Atlantic Networks",
        summary:
          "As Newton corresponded on planetary gravity in England, Merian's live insect-plant fieldwork challenged spontaneous-generation dogma across Europe.",
        dossierSlug: "cambridge-1692",
      },
    ],
    beacons: [
      {
        id: "b-suriname-merian-agroecology-1700",
        title: "Paramaribo: Merian's Field Ecology",
        placeLabel: "Paramaribo, Suriname",
        hook: "Live insect-host metamorphosis and enslaved and Indigenous plant knowledge documented in 1699–1705.",
        lenses: ["craft", "voices", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    hostPolitySlug: "dutch-republic",
    rulers: [],
    contemporaries: [
      {
        name: "Maria Sibylla Merian",
        role: "Naturalist, Entomologist & Botanical Artist",
        place: "Frankfurt → Amsterdam → Paramaribo",
        region: "americas",
        birthYear: 1647,
        deathYear: 1717,
        qid: "Q62530",
        blurb:
          "Pioneered ecological food-web illustration by painting living insects directly upon their Suriname host plants.",
      },
      {
        name: "Dorothea Maria Graff",
        role: "Scientific Illustrator & St. Petersburg Academy Artist",
        place: "Amsterdam → Suriname → St. Petersburg",
        region: "europe",
        birthYear: 1678,
        deathYear: 1743,
        blurb:
          "Co-collected Suriname specimens with her mother Merian and later became one of the first women hired by the Russian Academy of Sciences.",
      },
    ],
    entities: [
      {
        slug: "maria-sibylla-merian",
        qid: "Q62530",
        wpTitle: "Maria Sibylla Merian",
        kind: "person",
        facet: "craft",
        name: "Maria Sibylla Merian",
        subtitle: "Pioneering field ecologist & scientific illustrator",
        dateLabel: "1647–1717 CE",
        shortBlurb:
          "Demonstrated insect metamorphosis on living host plants from Nuremberg kitchens to the Suriname rainforest.",
        longBlurb:
          "Trained in flower painting in Frankfurt, Merian spent fifty years breeding larvae and published Metamorphosis insectorum Surinamensium (1705), crediting enslaved and Indigenous informants by practice.",
        coords: [-55.166, 5.866],
        facts: [
          ["Expedition", "Suriname fieldwork (1699–1701) at age 52"],
          ["Masterwork", "Metamorphosis insectorum Surinamensium (1705)"],
        ],
        relatedSlugs: ["surinamese-maroons", "paramaribo-botany-port", "suriname-colony"],
      },
      {
        slug: "surinamese-maroons",
        qid: "Q1903204",
        wpTitle: "Surinamese Maroons",
        kind: "event",
        facet: "voices",
        name: "Surinamese Maroon Forest Communities",
        subtitle: "Self-liberated African peoples forging autonomous rainforest polities",
        dateLabel: "17th–18th century CE",
        shortBlurb:
          "Escaped enslaved Africans built fortified upriver settlements and defended sovereignty by treaty in Suriname.",
        longBlurb:
          "Groups including the Saramaka and Ndyuka adapted West and Central African farming, healing plants, and canoe navigation to Suriname's interior rivers, compelling Dutch peace treaties in the 1760s.",
        coords: [-55.3, 4.7],
        facts: [
          ["Communities", "Saramaka, Ndyuka, Matawai, Aluku, Paramaka, Kwinti"],
          ["Knowledge", "Tropical agroforestry, medicinal botany & rivercraft"],
        ],
        relatedSlugs: ["maria-sibylla-merian", "suriname-colony"],
      },
      {
        slug: "paramaribo-botany-port",
        qid: "Q3001",
        wpTitle: "Paramaribo",
        kind: "artifact",
        facet: "exchange",
        name: "Paramaribo River Port",
        subtitle: "Colonial timber, sugar & botanical gateway on the Suriname River",
        dateLabel: "1667–1730 CE",
        shortBlurb:
          "Mud-dyked river capital where sugar ships, Maroons' river scouts, and visiting naturalists crossed paths.",
        longBlurb:
          "Built around Fort Zeelandia, Paramaribo concentrated Dutch plantation shipping while serving as Merian's base for canoe trips upstream toward Providence.",
        coords: [-55.166, 5.866],
        facts: [
          ["River", "Suriname River estuary"],
          ["Base", "Merian's 1699–1701 studio and specimen garden"],
        ],
        relatedSlugs: ["maria-sibylla-merian", "suriname-colony"],
      },
      {
        slug: "suriname-colony",
        qid: "Q730",
        wpTitle: "Suriname",
        kind: "artifact",
        facet: "earth",
        name: "Suriname Guiana Rainforest & Coast",
        subtitle: "Biodiverse tropical watershed of Guiana Shield forests",
        dateLabel: "17th–18th century CE",
        shortBlurb:
          "Coastal mudflats and dense interior jungle whose flora sustained Indigenous, Maroon, and scientific traditions.",
        longBlurb:
          "Beyond coastal polder sugar estates, Suriname's interior rivers sustained Arawak, Kalina, and Maroon agroecology that astonished European collectors.",
        coords: [-55.8, 4.1],
        facts: [
          ["Biome", "Guiana Shield lowland rainforest & coastal mangrove polders"],
          ["Flora Recorded", "Cassava, cacao, pineapple, peacock flower (flos pavonis)"],
        ],
        relatedSlugs: ["maria-sibylla-merian", "surinamese-maroons"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Aphra Behn's Eyewitness Account of Suriname's Rivers, Flora & Slavery",
      author: "Aphra Behn (Oroonoko, 1688)",
      dateline: "Surinam River, c. 1663 / London 1688",
      year: 1688,
      origin: ["Surinam River, Suriname", [-55.166, 5.866]],
      wikisourceTitle: "Oroonoko (Behn)/The Royal Slave",
      wikisourceKeyword: "Surinam",
      fallbackExcerpt:
        "Upon the banks of the Surinam River, the forest yielded strange fruits, insects, and medicinal roots known intimately to Indigenous hunters and enslaved Africans long before European naturalists painted them.",
      editorialContext:
        "Written by pioneering English woman author Aphra Behn from her 1660s stay in Suriname, offering contemporary testimony of the colony Merian visited thirty-five years later.",
    },
  },
  {
    slug: "banda-ternate-spices-1610",
    kind: "place",
    title: "Banda & Ternate: Nutmeg, Cloves & the 1621 Spice Wars (1610)",
    subtitle:
      "Maluku volcanic islands, Babullah's diplomacy, Bandanese councils, and the VOC nutmeg conquest",
    eraLabel: "Maluku & Banda Sea · 1580–1645 CE",
    focalYear: 1610,
    yearSpan: [1580, 1645],
    region: "southeast-asia-oceania",
    coords: [129.917, -4.583],
    zoom: 4.5,
    primaryQid: "Q43954977",
    wpTitle: "Dutch conquest of the Banda Islands",
    headline:
      "For centuries, nutmeg grew nowhere on Earth except the tiny volcanic Banda Islands and cloves grew only in northern Maluku—until VOC commander Jan Pieterszoon Coen shattered Banda's republican councils in 1621.",
    paragraphs: [
      "Before imperial acclimatization gardens transplanted spice seedlings worldwide, two tiny Indonesian archipelagos held a botanical monopoly. On Ternate and Tidore in northern Maluku, sultans like Babullah played Javanese, Malay, Chinese, Portuguese, and English buyers against each other while shipping cloves west via Makassar and Bantam; farther south, the ten Banda Islands governed nutmeg and mace harvests through village councils of elders (orang kaya) trading freely across Asia.",
      "Gabriel Towerson's 1607 East India Company dispatch from Bantam tracked English and Dutch hulls racing between Banda and Ternate for mace, nutmeg, and raw Chinese silk. Determined to lock down total price control, VOC Governor-General Jan Pieterszoon Coen invaded Banda in 1621 with mercenaries—executing forty-four orang kaya, killing or starving nearly ninety percent of Banda's fifteen thousand inhabitants, and carving the islands into slave-worked perkenier nutmeg estates.",
    ],
    watchFor: [
      "Read Gabriel Towerson's 1607 Bantam letter tracking the Black Lion loading cloves at Ternate and 1,500 succoles of mace at Banda.",
      "Compare Banda's republican orang kaya councils and Ternate's sultanate diplomacy before the 1621 VOC monopoly massacre.",
    ],
    arcs: [
      {
        id: "arc-m5-banda-hirado-1610",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: ["Banda & Ternate", [129.917, -4.583]],
        to: ["Hirado & Nagasaki", [129.55, 33.37]],
        label: "Maluku Spice Ships & East Asian Silver Trade",
        summary:
          "English and Dutch ships carried Maluku cloves and nutmeg north via Bantam and Patani toward Hirado and Manila markets.",
        dossierSlug: "hirado-ayutthaya-1615",
      },
      {
        id: "arc-m5-banda-hoian-1610",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Maluku & Banda Sea", [129.917, -4.583]],
        to: ["Hội An & Johor", [108.33, 15.88]],
        label: "Archipelago Junks Linking Maluku, Makassar & Johor",
        summary:
          "Malay, Bugis, and Javanese mariners carried Banda nutmeg and Ternate cloves westward to Johor, Aceh, and Hội An outside European monopolies.",
        dossierSlug: "hoi-an-johor-trade-1650",
      },
      {
        id: "arc-m5-banda-manila-1610",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: ["Ternate & Tidore", [127.367, 0.783]],
        to: ["Manila Harbor", [120.98, 14.6]],
        label: "Spanish–Tidore vs. Dutch–Ternate Spice Rivalry",
        summary:
          "Manila galleon silver funded Spanish forts on Tidore and Ternate as Iberian and Dutch fleets battled for northern Maluku cloves.",
        dossierSlug: "manila-acapulco-galleons-1680",
      },
    ],
    beacons: [
      {
        id: "b-banda-ternate-spices-1610",
        title: "Banda & Ternate Spice Islands",
        placeLabel: "Banda Neira & Ternate, Maluku",
        hook: "Earth's sole nutmeg and clove homeland, Sultan Babullah's diplomacy, and the 1621 VOC conquest.",
        lenses: ["shocks", "routes", "peoples"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "sultanate-of-ternate",
    rulers: [
      {
        id: "r-ternate-babullah",
        name: "Sultan Babullah of Ternate",
        role: "Sultan of Ternate ('Lord of 72 Islands')",
        reignLabel: "r. 1570–1583 CE",
        startYear: 1570,
        endYear: 1583,
        qid: "Q48981459",
        highlight: true,
        blurb:
          "Expelled the Portuguese from Fort Kastela after his father Hairun's murder, signed a 1579 trade pact with Francis Drake, and expanded Ternaten influence across eastern Indonesia.",
      },
      {
        id: "r-ternate-said",
        name: "Sultan Saidi Berkat of Ternate",
        role: "Sultan of Ternate",
        reignLabel: "r. 1583–1606 CE",
        startYear: 1583,
        endYear: 1606,
        qid: "Q2029522",
        blurb:
          "Allied briefly with Dutch fleets against Iberian forts before Spanish forces captured Ternate in 1606 and exiled him to Manila.",
      },
    ],
    contemporaries: [
      {
        name: "Jan Pieterszoon Coen",
        role: "Governor-General of the Dutch East India Company",
        place: "Batavia & Banda",
        region: "southeast-asia-oceania",
        birthYear: 1587,
        deathYear: 1629,
        qid: "Q470856",
        blurb:
          "Ordered the 1621 conquest and depopulation of Banda to enforce a total VOC nutmeg and mace monopoly.",
      },
    ],
    entities: [
      {
        slug: "dutch-conquest-banda-1621",
        qid: "Q43954977",
        wpTitle: "Dutch conquest of the Banda Islands",
        kind: "event",
        facet: "conflict",
        name: "1621 Conquest & Depopulation of Banda",
        subtitle: "VOC military seizure of the world's only nutmeg groves",
        dateLabel: "1621 CE",
        shortBlurb:
          "Killed, enslaved, or starved nearly ninety percent of Banda's population to monopolize nutmeg.",
        longBlurb:
          "Assisted by Japanese ronin mercenaries, Coen's troops executed Bandanese elders (orang kaya), deported survivors to Batavia, and partitioned orchards among Dutch perkeniers using enslaved Asian labor.",
        coords: [129.917, -4.583],
        facts: [
          ["Deaths & Expulsions", "From ~15,000 Bandanese down to ~1,000 survivors on the islands"],
          [
            "Aftermath",
            "Run Island exchanged with England in 1667 (Treaty of Breda) for Manhattan",
          ],
        ],
        relatedSlugs: ["banda-nutmeg-islands", "jan-pieterszoon-coen", "nutmeg-myristica"],
      },
      {
        slug: "banda-nutmeg-islands",
        qid: "Q739411",
        wpTitle: "Banda Islands",
        kind: "artifact",
        facet: "daily-life",
        name: "Banda Archipelago (Banda Neira & Lonthor)",
        subtitle: "Volcanic spice cluster governed by autonomous village councils",
        dateLabel: "15th–17th century CE",
        shortBlurb:
          "Ten small volcanic islands whose orang kaya councils traded nutmeg freely with Asian merchants before 1621.",
        longBlurb:
          "Dependent on imported sago and rice from Kei, Seram, and Java, Bandanese traders prized Gujarati cottons, Javanese rice, and Chinese porcelain above European coins.",
        coords: [129.917, -4.583],
        facts: [
          ["Governance", "Federated elders (orang kaya) prior to 1621"],
          ["Botany", "Native home of Myristica fragrans (nutmeg & mace)"],
        ],
        relatedSlugs: ["dutch-conquest-banda-1621", "nutmeg-myristica"],
      },
      {
        slug: "sultan-babullah-ternate",
        qid: "Q48981459",
        wpTitle: "Babullah of Ternate",
        kind: "person",
        facet: "rulers",
        name: "Sultan Babullah of Ternate",
        subtitle: "Architect of Ternate's sixteenth-century maritime confederation",
        dateLabel: "1528–1583 CE",
        shortBlurb:
          "Drove Portuguese garrisons from Ternate in 1575 and forged trade diplomacy from Mindanao to Sulawesi.",
        longBlurb:
          "After Portuguese captains murdered his father Sultan Hairun during truce talks, Babullah besieged Fort Kastela for five years and greeted Francis Drake's Golden Hind in 1579.",
        coords: [127.367, 0.783],
        facts: [
          ["Reign", "1570–1583 CE"],
          ["Reach", "Tribute and alliance web spanning seventy-two islands"],
        ],
        relatedSlugs: ["sultanate-of-ternate", "sultanate-of-tidore"],
      },
      {
        slug: "sultanate-of-ternate",
        qid: "Q2029522",
        wpTitle: "Sultanate of Ternate",
        kind: "event",
        facet: "rulers",
        name: "Sultanate of Ternate",
        subtitle: "Northern Maluku clove sultanate & eastern Indonesian sea power",
        dateLabel: "1257–1946 CE",
        shortBlurb:
          "Volcanic island kingdom whose clove groves drew merchants from Java, China, Arabia, Iberia, and Holland.",
        longBlurb:
          "Paired in ritual dualism (uli-lima vs. uli-siwa) with rival neighbor Tidore, Ternate built an Islamic maritime realm stretching from Sulawesi to western Papua.",
        coords: [127.367, 0.783],
        facts: [
          ["Commodity", "Syzygium aromaticum (clove) buds"],
          ["Rival Partner", "Sultanate of Tidore"],
        ],
        relatedSlugs: ["sultan-babullah-ternate", "sultanate-of-tidore"],
      },
      {
        slug: "sultanate-of-tidore",
        qid: "Q4118614",
        wpTitle: "Sultanate of Tidore",
        kind: "event",
        facet: "exchange",
        name: "Sultanate of Tidore",
        subtitle: "Sister Maluku clove sultanate & Papuan trade broker",
        dateLabel: "1081–1967 CE",
        shortBlurb:
          "Welcomed Magellan's surviving ships in 1521 and balanced Iberian, Dutch, and Papuan alliances.",
        longBlurb:
          "Through centuries of competitive reciprocity with Ternate, Tidore controlled spice shipments alongside Raja Ampat and New Guinea bird-of-paradise and tortoise-shell routes.",
        coords: [127.4, 0.68],
        facts: [
          [
            "1521 Milestone",
            "Supplied Magellan's Victoria with cloves for the first circumnavigation",
          ],
          ["Dualism", "Uli-siwa confederation paired against Ternate's uli-lima"],
        ],
        relatedSlugs: ["sultanate-of-ternate", "sultan-babullah-ternate"],
      },
      {
        slug: "jan-pieterszoon-coen",
        qid: "Q470856",
        wpTitle: "Jan Pieterszoon Coen",
        kind: "person",
        facet: "conflict",
        name: "Jan Pieterszoon Coen",
        subtitle: "VOC Governor-General who founded Batavia & seized Banda",
        dateLabel: "1587–1629 CE",
        region: "europe",
        shortBlurb:
          "Used systematic coercion and monopoly fleets to build Dutch East India Company hegemony across Java and Maluku.",
        longBlurb:
          "Trained in double-entry bookkeeping in Rome, Coen argued in 1614 that trade in Asia could not survive without war, personally leading the 1621 Banda massacres.",
        coords: [106.82, -6.17],
        facts: [
          ["Office", "Governor-General of the VOC (1619–1623, 1627–1629)"],
          ["Capital", "Founded Batavia atop conquered Jayakarta (1619)"],
        ],
        relatedSlugs: ["dutch-conquest-banda-1621", "banda-nutmeg-islands"],
      },
      {
        slug: "nutmeg-myristica",
        qid: "Q83165",
        wpTitle: "Nutmeg",
        kind: "artifact",
        facet: "earth",
        name: "Nutmeg & Mace (Myristica fragrans)",
        subtitle: "Evergreen Banda tree yielding two distinct global spices",
        dateLabel: "Endemic to Banda",
        shortBlurb:
          "A single fruit yielding inner nutmeg seed and scarlet lacy mace aril prized across medieval pharmacies and kitchens.",
        longBlurb:
          "In 1600, a handful of Bandanese nutmeg could buy a house in London or Amsterdam—driving centuries of naval warfare until Pierre Poivre smuggled seedlings to Mauritius in 1770.",
        coords: [129.917, -4.583],
        facts: [
          ["Dual Spice", "Seed = nutmeg; crimson outer aril = mace"],
          ["Monopoly Broken", "1770 French botanical smuggling by Pierre Poivre"],
        ],
        relatedSlugs: ["banda-nutmeg-islands", "dutch-conquest-banda-1621"],
      },
    ],
    voice: {
      archive: "paper-lanterns",
      title: "Gabriel Towerson at Bantam on Banda Nutmeg & Ternate Clove Ships (1607)",
      author: "Gabriel Towerson",
      recipient: "East India Company Directors, London",
      dateline: "Bantam, West Java · October 1607",
      year: 1607,
      origin: ["Bantam, Java", [106.15, -6.04]],
      destination: ["London", [-0.09, 51.51]],
      citationId: "plEic1",
      fallbackExcerpt:
        "My last unto your Worships of the 4th October 1607 per the Provinces of Holland a ship of the burden 170 last which did lade at Bandan (Banda) 1500 succoles of mace, the rest nutmegs, which departed in company of another ship called the Black Lion laden at Ternata with cloves and mace, and a few nutmegs, besides 400 bales of raw silk which she took in here at Bantam.",
      editorialContext:
        "Preserved in Paper Lanterns' East India Company Vol. I letters, capturing English and Dutch spice shipments out of Banda and Ternate fourteen years before Coen's 1621 conquest.",
    },
  },
  {
    slug: "bornu-kanem-sahara-1575",
    kind: "place",
    title: "Ngazargamu: Idris Alooma & the Bornu Saharan State (1575)",
    subtitle:
      "Lake Chad adobe capital, Bilma salt caravans, Ottoman-trained musketeers, and Ibn Furtu's chronicles",
    eraLabel: "Kanem–Bornu Empire · 1540–1620 CE",
    focalYear: 1575,
    yearSpan: [1540, 1620],
    region: "africa",
    coords: [13.45, 13.0],
    zoom: 4.2,
    primaryQid: "Q2030595",
    wpTitle: "Idris Alooma",
    headline:
      "From his baked-brick capital at Ngazargamu west of Lake Chad, Mai Idris Alooma imported Ottoman muskets and Barbary cavalry across the Sahara while imam Ahmad ibn Furtu chronicled Bornu diplomacy in Arabic.",
    paragraphs: [
      "Stretching across the Chad Basin and the central Saharan caravan corridor to Fezzan and Tripoli, the Kanem–Bornu Empire was already five centuries old when Mai Idris Alooma took the throne around 1564–1571. Governing from the walled baked-brick city of Ngazargamu on the Komadugu Yobe River, Bornu controlled Bilma's desert salt oases, farmed fertile seasonal floodplains, and kept an open diplomatic road north to Ottoman Tripoli and Istanbul.",
      "Using firearms and Turkish military instructors brought down across the Sahara alongside armored heavy cavalry and dugout war canoes on Lake Chad, Idris Alooma secured caravan trails, built brick mosques, and shifted judicial power toward Maliki qadi courts. His chief imam and companion Ahmad ibn Furtu wrote two detailed Arabic histories—recording diplomacy, river sieges, harvests, and Bornu's central Saharan trade.",
    ],
    watchFor: [
      "Trace how Ottoman Tripoli, Fezzan, Bilma salt pans, and Lake Chad formed a continuous trans-Saharan corridor.",
      "Compare Bornu's sixteenth-century firearm diplomacy with Benin's coastal brass-casting statecraft.",
    ],
    arcs: [
      {
        id: "arc-m5-bornu-istanbul-1575",
        kind: "diplomacy",
        lenses: ["routes", "shocks"],
        from: ["Ngazargamu (Bornu)", [13.45, 13.0]],
        to: ["Tripoli & Ottoman Istanbul", [28.98, 41.01]],
        label: "Trans-Saharan Musketeers & Ottoman–Bornu Embassies",
        summary:
          "Idris Alooma sent embassies via Fezzan and Tripoli to Sultan Murad III, importing matchlocks, Turkish instructors, and Arab horses.",
        dossierSlug: "istanbul-edirne-sinan-1575",
      },
      {
        id: "arc-m5-bornu-benin-1575",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Lake Chad Basin", [13.45, 13.0]],
        to: ["Benin & Niger Confluence", [5.62, 6.34]],
        label: "Chad Basin Natron, Copper & West African Forest Goods",
        summary:
          "Central Sudanic natron, horses, and dyed cotton moved south toward Hausa cities and Niger-Benin river markets.",
        dossierSlug: "benin-west-africa-1515",
      },
    ],
    beacons: [
      {
        id: "b-bornu-kanem-sahara-1575",
        title: "Ngazargamu & Bornu (1575)",
        placeLabel: "Ngazargamu, Borno, Nigeria",
        hook: "Idris Alooma's Lake Chad brick capital, Saharan salt trails, and Ottoman firearm embassies.",
        lenses: ["routes", "shocks", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "bornu-empire",
    rulers: [
      {
        id: "r-bornu-aligaji",
        name: "Ali I Gaji",
        role: "Mai of Bornu (Sayfawa Dynasty)",
        reignLabel: "r. c. 1473–1507 CE",
        startYear: 1473,
        endYear: 1507,
        blurb:
          "Founded the walled brick capital of Ngazargamu beside the Komadugu Yobe, stabilizing Sayfawa rule across the Lake Chad basin.",
      },
      {
        id: "r-bornu-idris",
        name: "Idris Alooma",
        role: "Mai of Bornu (Sayfawa Dynasty)",
        reignLabel: "r. c. 1564–1596 CE",
        startYear: 1564,
        endYear: 1596,
        qid: "Q2030595",
        highlight: true,
        blurb:
          "Modernized Bornu's army with Saharan-imported firearms and Turkish trainers, built brick mosques, and safeguarded Bilma salt routes.",
      },
    ],
    contemporaries: [
      {
        name: "Ahmad ibn Furtu",
        role: "Grand Imam & Royal Chronicler",
        place: "Ngazargamu, Bornu",
        region: "africa",
        birthYear: 1530,
        deathYear: 1600,
        qid: "Q1479874",
        blurb:
          "Eyewitness historian of Idris Alooma's Bornu and Kanem campaigns in crisp Classical Arabic prose.",
      },
      {
        name: "Queen Amina of Zazzau",
        role: "Hausa Warrior-Queen of Zaria",
        place: "Zazzau, northern Nigeria",
        region: "africa",
        birthYear: 1533,
        deathYear: 1610,
        blurb:
          "Expanded Hausa walled fortifications (ganuwar Amina) and kola-trade roads west of Bornu during the late sixteenth century.",
      },
    ],
    entities: [
      {
        slug: "idris-alooma",
        qid: "Q2030595",
        wpTitle: "Idris Alooma",
        kind: "person",
        facet: "rulers",
        name: "Mai Idris Alooma",
        subtitle: "Sixteenth-century reformer and military architect of Bornu",
        dateLabel: "c. 1545–1596 CE",
        shortBlurb:
          "Rebuilt Bornu into a firearms-equipped central Saharan power linking Lake Chad to Tripoli.",
        longBlurb:
          "Raised during regency strife under Queen Mother Aissa Kili Ngirmaramma, Idris Alooma secured Fezzan caravan treaties, established Islamic qadi courts, and revolutionized Sahelian warfare.",
        coords: [13.45, 13.0],
        facts: [
          ["Dynasty", "Sayfawa Dynasty of Kanem–Bornu"],
          [
            "Innovations",
            "Standing musketeer corps, brick fortifications & Saharan camel logistics",
          ],
        ],
        relatedSlugs: ["ahmad-ibn-furtu", "ngazargamu-capital", "kanem-bornu-empire"],
      },
      {
        slug: "ahmad-ibn-furtu",
        qid: "Q1479874",
        wpTitle: "Ibn Furtu",
        kind: "person",
        facet: "voices",
        name: "Imam Ahmad ibn Furtu",
        subtitle: "Chief imam and eyewitness historian of Idris Alooma",
        dateLabel: "fl. 1570–1585 CE",
        shortBlurb:
          "Authored two Arabic chronicles preserving firsthand accounts of Bornu governance, law, and campaigns.",
        longBlurb:
          "Accompanying Mai Idris across Bornu and Lake Chad, Ibn Furtu wrote Kitab Ghazawat Barnu and Kitab Ghazawat Kanem, invaluable indigenous sources for central African history.",
        coords: [13.45, 13.0],
        facts: [
          ["Chronicles", "Tarikh Mai Idris (Bornu & Kanem campaigns)"],
          ["Office", "Imam al-Kabir of Ngazargamu"],
        ],
        relatedSlugs: ["idris-alooma", "ngazargamu-capital"],
      },
      {
        slug: "kanem-bornu-empire",
        qid: "Q1139762",
        wpTitle: "Kanem–Bornu Empire",
        kind: "event",
        facet: "rulers",
        name: "Kanem–Bornu Empire",
        subtitle: "Thousand-year Sahelian & Saharan empire around Lake Chad",
        dateLabel: "c. 700–1900 CE",
        shortBlurb:
          "Longest-lived Saharan-Sahelian state, bridging Kanuri cities, Bilma salt mines, and Fezzan caravans.",
        longBlurb:
          "First rooted east of Lake Chad in Kanem before shifting its hub west to Bornu, the Sayfawa state sustained Islamic scholarship (Kanembu Ajami Qur'anic schools) and desert commerce for over a millennium.",
        coords: [13.45, 13.0],
        facts: [
          ["Capitals", "Njimi (Kanem) -> Ngazargamu (Bornu) -> Kukawa"],
          ["Languages", "Kanuri, Arabic & Teda"],
        ],
        relatedSlugs: ["idris-alooma", "ngazargamu-capital", "bilma-salt-oasis"],
      },
      {
        slug: "ngazargamu-capital",
        qid: "Q1496614",
        wpTitle: "Ngazargamu",
        kind: "artifact",
        facet: "daily-life",
        name: "Ngazargamu Fired-Brick Capital",
        subtitle: "Walled Sayfawa metropolis along the Komadugu Yobe River",
        dateLabel: "c. 1472–1808 CE",
        shortBlurb:
          "Two-kilometer circular earth-and-brick city housing royal palaces, Friday mosques, and scholarly quarters.",
        longBlurb:
          "Built by Mai Ali Gaji around 1472, Ngazargamu used fired red bricks in its palace and mosque walls—standing as Bornu's commercial and educational center for three centuries.",
        coords: [12.31, 13.0],
        facts: [
          ["Founded", "c. 1472 by Mai Ali Gaji"],
          ["Architecture", "Kiln-fired red brick palace & earthen ramparts"],
        ],
        relatedSlugs: ["idris-alooma", "kanem-bornu-empire"],
      },
      {
        slug: "bilma-salt-oasis",
        qid: "Q863321",
        wpTitle: "Bilma",
        kind: "artifact",
        facet: "exchange",
        name: "Bilma & Kaouar Desert Salt Pans",
        subtitle: "Saharan oasis supplying salt cones to Hausaland and Bornu",
        dateLabel: "Medieval–Modern CE",
        shortBlurb:
          "Isolated Tuareg and Kanuri desert salt evaporation pits anchored at the heart of trans-Saharan caravans.",
        longBlurb:
          "Every autumn, thousands of camels in the Taghlamt caravan carried millet south-to-north to Bilma and hauled heavy salt pillars back to Bornu and Kano markets.",
        coords: [12.917, 18.685],
        facts: [
          ["Region", "Kaouar escarpment, Ténéré Desert, Niger"],
          ["Trade", "Salt & dates exchanged for millet, cloth & leather"],
        ],
        relatedSlugs: ["kanem-bornu-empire", "idris-alooma"],
      },
    ],
  },
  {
    slug: "kumasi-asante-gold-1815",
    kind: "place",
    title: "Kumasi: Asante Goldweights, Golden Stool & Yaa Asantewaa (1815)",
    subtitle:
      "Lost-wax brass abrammuo weights, Great Road bureaucracy, diplomatic courts, and the 1900 defense",
    eraLabel: "Asante Empire · 1780–1901 CE",
    focalYear: 1815,
    yearSpan: [1780, 1901],
    region: "africa",
    coords: [-1.624, 6.688],
    zoom: 4.3,
    primaryQid: "Q722071",
    wpTitle: "Asante Empire",
    headline:
      "Inside forest-cleared Kumasi, the Asante confederation governed goldfields and eight paved Great Roads through brass abrammuo weights, Arabic chancery scribes, and the sacred Sika Dwa Kofi—culminating in Queen Mother Yaa Asantewaa's 1900 resistance.",
    paragraphs: [
      "Carved out of dense West African rainforest through radiating cleared highways (nkwantempon) guarded by customs gates, Kumasi astonished 1817 British envoy Thomas Edward Bowdich with broad tree-lined avenues, two-story courtyard houses, and a disciplined civil bureaucracy under Asantehene Osei Bonsu. Gold dust rather than stamped coin powered domestic exchange—weighed to milligram precision using hundreds of miniature lost-wax brass abrammuo weights shaped as proverbs, birds, stools, and geometric bars.",
      "Sovereignty rested not in a crown but in the Golden Stool (Sika Dwa Kofi), believed to hold the collective soul of the Asante nation. When British governor Frederick Hodgson demanded to sit upon the Golden Stool in March 1900 after exiling Prempeh I, Edweso Queen Mother Yaa Asantewaa shamed wavering chiefs into action and commanded a months-long siege of Kumasi's British fort—cementing her place in anti-colonial memory across Africa.",
    ],
    watchFor: [
      "Notice how Asante's Kumasi chancery employed Muslim scholars from Dagbon and Kong to keep Arabic trade and treaty registers.",
      "Inspect the Cleveland Museum's cast gold Akrafokonmu soul-bearer disk and brass Abrammuo goldweight linked directly to Kumasi's guilds.",
    ],
    arcs: [
      {
        id: "arc-m5-kumasi-haiti-1815",
        kind: "conflict",
        lenses: ["shocks", "voices"],
        from: ["Kumasi & Gold Coast", [-1.624, 6.688]],
        to: ["Saint-Domingue / Haiti", [-72.33, 18.54]],
        label: "Akan-Gold Coast Soldiers & Atlantic Freedom Struggles",
        summary:
          "Enslaved Akan fighters deported from West African wars carried tactical knowledge and memory directly into Caribbean resistance and Haiti.",
        dossierSlug: "haiti-atlantic-1791",
      },
      {
        id: "arc-m5-kumasi-cairo-1815",
        kind: "conflict",
        lenses: ["voices", "shocks"],
        from: ["Kumasi, Gold Coast", [-1.624, 6.688]],
        to: ["Cairo & Alexandria", [31.23, 30.04]],
        label: "Late-Nineteenth-Century Anti-Colonial Press & Defense",
        summary:
          "From Asante's 1900 siege to Cairo's anti-imperial print salons, African intellectuals and leaders confronted British colonial occupation.",
        dossierSlug: "cairo-beirut-nahda-1885",
      },
    ],
    beacons: [
      {
        id: "b-kumasi-asante-gold-1815",
        title: "Kumasi: Asante Gold & Yaa Asantewaa",
        placeLabel: "Kumasi, Ghana",
        hook: "Lost-wax brass abrammuo goldweights, Osei Bonsu's Great Roads, and Yaa Asantewaa's 1900 defense of the Golden Stool.",
        lenses: ["craft", "voices", "shocks"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "ashanti-empire",
    rulers: [
      {
        id: "r-asante-osei-bonsu",
        name: "Osei Bonsu",
        role: "Asantehene of the Asante Empire",
        reignLabel: "r. 1804–1824 CE",
        startYear: 1804,
        endYear: 1824,
        qid: "Q363183",
        highlight: true,
        blurb:
          "Reorganized Kumasi's treasury, maintained Arabic chancery scribes, and received Bowdich's 1817 diplomatic mission.",
      },
      {
        id: "r-asante-yaa-asantewaa",
        name: "Yaa Asantewaa",
        role: "Queen Mother (Ohemaa) of Ejisu & Commander",
        reignLabel: "c. 1840–1921 CE",
        startYear: 1840,
        endYear: 1921,
        qid: "Q467803",
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Rallied Asante armies in 1900 to defend the Golden Stool from British seizure before being exiled to the Seychelles.",
      },
    ],
    contemporaries: [
      {
        name: "Thomas Edward Bowdich",
        role: "British Envoy & Naturalist",
        place: "Cape Coast → Kumasi",
        region: "africa",
        birthYear: 1791,
        deathYear: 1824,
        qid: "Q490961",
        blurb:
          "Published Mission from Cape Coast Castle to Ashantee (1819), preserving detailed observations of Kumasi's architecture, music, and court.",
      },
    ],
    entities: [
      {
        slug: "yaa-asantewaa",
        qid: "Q467803",
        wpTitle: "Yaa Asantewaa",
        kind: "person",
        facet: "voices",
        name: "Yaa Asantewaa",
        subtitle: "Queen Mother of Ejisu & leader of the 1900 War of the Golden Stool",
        dateLabel: "c. 1840–1921 CE",
        shortBlurb:
          "Asante Queen Mother who stepped forward to command armed resistance when British officials demanded the Golden Stool.",
        longBlurb:
          "Holding the sacred title of Ejisuhemaa, Yaa Asantewaa delivered a blistering speech to hesitant chiefs in March 1900 and organized stockades and supply lines around Kumasi until her capture and exile to the Seychelles.",
        coords: [-1.47, 6.72],
        facts: [
          ["Title", "Ejisuhemaa (Queen Mother of Ejisu)"],
          ["1900 Conflict", "War of the Golden Stool (March–September 1900)"],
        ],
        relatedSlugs: ["golden-stool-asante", "asante-empire", "kumasi-capital"],
      },
      {
        slug: "asante-empire",
        qid: "Q722071",
        wpTitle: "Asante Empire",
        kind: "event",
        facet: "rulers",
        name: "Asante Empire",
        subtitle: "Akan forest confederation wired by gold, kola & diplomacy",
        dateLabel: "1670–1901 CE",
        shortBlurb:
          "West African federation balancing royal courts, provincial chiefs, and Muslim trade towns from Kumasi.",
        longBlurb:
          "United under Osei Tutu and priest Okomfo Anokye around 1701, the Asante state administered goldfields, kola nut caravans northward to Hausaland, and Atlantic diplomatic treaties.",
        coords: [-1.624, 6.688],
        facts: [
          ["Capital", "Kumasi"],
          ["Key Institutions", "Asantemanhyiamu Council, Great Roads & Golden Stool"],
        ],
        relatedSlugs: ["yaa-asantewaa", "osei-bonsu", "akan-goldweights"],
      },
      {
        slug: "osei-bonsu",
        qid: "Q363183",
        wpTitle: "Osei Bonsu",
        kind: "person",
        facet: "rulers",
        name: "Asantehene Osei Bonsu",
        subtitle: "Statesman-king of Asante's early-nineteenth-century apogee",
        dateLabel: "c. 1779–1824 CE",
        shortBlurb:
          "Expanded Kumasi's coastal diplomacy and administrative courts while navigating post-1807 Atlantic trade shifts.",
        longBlurb:
          "Earning the honorific Bonsu ('whale') after reaching the Atlantic shore in 1807, Osei Bonsu strengthened civil administration and defeated British forces at Nsamankow in 1824.",
        coords: [-1.624, 6.688],
        facts: [
          ["Reign", "1804–1824 CE"],
          ["Diplomacy", "Signed 1817 & 1820 treaties with British envoys"],
        ],
        relatedSlugs: ["asante-empire", "thomas-edward-bowdich", "kumasi-capital"],
      },
      {
        slug: "akan-goldweights",
        qid: "Q4291228",
        wpTitle: "Akan goldweights",
        kind: "artifact",
        facet: "craft",
        name: "Akan Brass Goldweights (Abrammuo)",
        subtitle: "Lost-wax cast counterweights encoding proverbs and precision trade",
        dateLabel: "15th–19th century CE",
        shortBlurb:
          "Miniature brass weights calibrated to Islamic mithqal and European ounce standards for weighing gold dust.",
        longBlurb:
          "Cast in lost wax by Kumasi and Bono smiths, abrammuo combined geometric Islamic weight series with tiny human figures, drums, scorpions, and knotted proverbs.",
        coords: [-1.624, 6.688],
        facts: [
          ["Alloy", "Lost-wax cast brass (copper-zinc)"],
          ["Calibration", "Linked to trans-Saharan mithqal & coastal troy standards"],
        ],
        relatedSlugs: ["asante-empire", "kumasi-capital"],
      },
      {
        slug: "golden-stool-asante",
        qid: "Q1471870",
        wpTitle: "Golden Stool",
        kind: "artifact",
        facet: "beliefs",
        name: "Sika Dwa Kofi (The Golden Stool)",
        subtitle: "Sacred gold-clad seat embodying the soul of the Asante nation",
        dateLabel: "c. 1701–present",
        shortBlurb:
          "Never sat upon even by the king, the Golden Stool was hidden in forests to survive British capture in 1900.",
        longBlurb:
          "Carved from wood and sheathed in solid gold, Sika Dwa Kofi rests on its own throne chair; British demands to sit on it ignited Yaa Asantewaa's 1900 war, and it remained safely concealed until 1921.",
        coords: [-1.624, 6.688],
        facts: [
          ["Status", "Sacred embodiment of Asante sunsum (collective spirit)"],
          ["Protection", "Hidden throughout the 1900 war and colonial exile"],
        ],
        relatedSlugs: ["yaa-asantewaa", "asante-empire"],
      },
      {
        slug: "kumasi-capital",
        qid: "Q182059",
        wpTitle: "Kumasi",
        kind: "artifact",
        facet: "daily-life",
        name: "Kumasi Forest Metropolis",
        subtitle: "Garden-lined imperial capital at the hub of eight Great Roads",
        dateLabel: "c. 1680–1900 CE",
        shortBlurb:
          "Planned forest city famous for scrubbed clay courtyards, paved drains, and royal brass-casting guilds.",
        longBlurb:
          "Set at the crossroads of coastal gold routes and northern savanna kola trails, Kumasi maintained public sanitation boards and sheltered artisan quarters across Ashanti.",
        coords: [-1.624, 6.688],
        facts: [
          ["Roads", "Hub of eight radiating state highways (nkwantempon)"],
          ["Districts", "Goldsmiths, weavers (Bonwire kente), and Arabic scribes"],
        ],
        relatedSlugs: ["asante-empire", "yaa-asantewaa", "akan-goldweights"],
      },
      {
        slug: "thomas-edward-bowdich",
        qid: "Q490961",
        wpTitle: "Thomas Edward Bowdich",
        kind: "person",
        facet: "voices",
        name: "Thomas Edward Bowdich",
        subtitle: "Author of the 1819 diplomatic account of Kumasi",
        dateLabel: "1791–1824 CE",
        region: "europe",
        shortBlurb:
          "Recorded Kumasi's architecture, court music, and Arabic literacy in colorful firsthand detail in 1817.",
        longBlurb:
          "Dispatched by the African Company of Merchants, Bowdich spent four months in Kumasi and published panoramic plates and Ashanti musical transcriptions upon returning to London.",
        coords: [-1.624, 6.688],
        facts: [
          ["Publication", "Mission from Cape Coast Castle to Ashantee (1819)"],
          ["Witnessed", "Osei Bonsu's court & Kumasi's Odwira festival"],
        ],
        relatedSlugs: ["osei-bonsu", "kumasi-capital"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Kumasi, Asante Goldweights & the 1900 Defense of the Golden Stool",
      author: "Encyclopædia Britannica (11th ed., 1911)",
      dateline: "Kumasi, Gold Coast · 1817–1900",
      year: 1896,
      origin: ["Kumasi, Ghana", [-1.624, 6.688]],
      wikisourceTitle: "1911 Encyclopædia Britannica/Ashanti",
      wikisourceKeyword: "Kumasi",
      fallbackExcerpt:
        "Centered at Kumasi amid dense forest highways, the Ashanti confederation sustained disciplined gold-dust weighing, court guilds, and fierce resistance to foreign annexation through the 1900 siege of Kumasi.",
      editorialContext:
        "Early twentieth-century historical entry summarizing Kumasi's urban layout, confederate governance, and the 1900 siege led by Asante commanders.",
    },
  },
  {
    slug: "chan-chan-chimor-1400",
    kind: "place",
    title: "Chan Chan: Chimor's Adobe Compounds & Andean Hydraulics (1400)",
    subtitle:
      "Twenty square kilometers of earthen citadels, sunken walk-in wells, Spondylus shells, and the Inca conquest",
    eraLabel: "Kingdom of Chimor · 1250–1475 CE",
    focalYear: 1400,
    yearSpan: [1250, 1475],
    region: "americas",
    coords: [-79.074, -8.106],
    zoom: 4.5,
    primaryQid: "Q277540",
    wpTitle: "Chan Chan",
    headline:
      "Across twenty square kilometers of rainless Peruvian desert, Chimor architects raised Chan Chan's towering adobe ciudadelas—carved with pelicans and ocean waves, fed by canalized river aquifers, and conquered by Pachacuti's Inca armies around 1470.",
    paragraphs: [
      "Before the Inca expanded northward out of Cusco, South America's largest pre-Columbian city stood beside the Pacific surf in the Moche Valley. Chan Chan housed up to sixty thousand weavers, metallurgists, fishers, and royal retainers around ten vast walled adobe enclosures (ciudadelas) decorated with geometric friezes of fishing nets, sea otters, moon crescents, and diving pelicans.",
      "Because almost no rain falls on Peru's North Coast, Chimor engineers built multi-valley canal networks, sunken agricultural gardens (wachaques) dug down to the coastal water table, and walk-in reservoirs inside each royal compound. When Topa Inca Yupanqui besieged Chimor around 1470, Inca generals targeted those lifeblood irrigation canals—forcing King Minchancaman to surrender and sending Chan Chan's master goldsmiths and weavers to Cusco.",
    ],
    watchFor: [
      "Read Clements Markham's chapter on the Chimu and observe how Chan Chan's friezes celebrate ocean currents and warm-water Spondylus shell diving.",
      "Notice how Inca conquest relocated Chimor's finest metalworkers to Cusco rather than destroying their guilds.",
    ],
    arcs: [
      {
        id: "arc-m5-chanchan-cusco-1400",
        kind: "conflict",
        lenses: ["shocks", "craft"],
        from: ["Chan Chan (Chimor)", [-79.074, -8.106]],
        to: ["Cusco (Inca Capital)", [-71.97, -13.52]],
        label: "1470 Chimor–Inca Canal Siege & Goldsmith Transfer",
        summary:
          "After cutting Chan Chan's highland irrigation intakes, Inca commanders absorbed Chimor into Tawantinsuyu and moved Chimor metalworkers to Cusco.",
        dossierSlug: "cusco-andes-1532",
      },
      {
        id: "arc-m5-chanchan-tenochtitlan-1400",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Moche Coast & Guayaquil", [-79.074, -8.106]],
        to: ["Mesoamerican Pacific Littoral", [-99.13, 19.43]],
        label: "Balsa-Raft Spondylus & Bronze Metallurgy Contacts",
        summary:
          "North Coast Andean balsa rafts hauled red Spondylus shells and arsenic-bronze technology along the Pacific littoral toward Mexico.",
        dossierSlug: "tenochtitlan-1519",
      },
    ],
    beacons: [
      {
        id: "b-chan-chan-chimor-1400",
        title: "Chan Chan & Kingdom of Chimor",
        placeLabel: "Chan Chan, Trujillo, Peru",
        hook: "World's largest adobe metropolis, sunken desert gardens, and Spondylus-shell guilds before Inca conquest.",
        lenses: ["craft", "routes", "shocks"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "chimu-empire",
    rulers: [
      {
        id: "r-chimor-nancenpinco",
        name: "Ñançenpinco",
        role: "Early Expansionist Ruler of Chimor",
        reignLabel: "fl. 1370–1400 CE",
        startYear: 1370,
        endYear: 1400,
        blurb:
          "Extended Chimor's irrigated coastal realm across northern Peruvian valleys as Chan Chan's monumental compounds rose.",
      },
      {
        id: "r-chimor-minchancaman",
        name: "Minchancaman",
        role: "Last Independent Ruler (Ciquic) of Chimor",
        reignLabel: "fl. 1450–1470 CE",
        startYear: 1450,
        endYear: 1475,
        highlight: true,
        blurb:
          "Expanded Chimor from Tumbes to Lima before Topa Inca cut coastal irrigation canals and carried him to honorable captivity in Cusco.",
      },
    ],
    contemporaries: [
      {
        name: "Pachacuti Inca Yupanqui",
        role: "Sapa Inca of Cusco",
        place: "Cusco, Andes",
        region: "americas",
        birthYear: 1418,
        deathYear: 1471,
        qid: "Q213758",
        blurb:
          "Dispatched his son Topa Inca to subdue Chimor after reshaping Cusco and Sacsayhuamán.",
      },
    ],
    entities: [
      {
        slug: "chan-chan-adobe-citadel",
        qid: "Q277540",
        wpTitle: "Chan Chan",
        kind: "artifact",
        facet: "craft",
        name: "Chan Chan Adobe Metropolis",
        subtitle: "Walled earthen capital of Chimor on Peru's Pacific coast",
        dateLabel: "c. 850–1470 CE",
        shortBlurb:
          "Twenty-square-kilometer adobe city of ten royal compounds, carved marine friezes, and artisan barrios.",
        longBlurb:
          "Each Chimor monarch built a fresh adobe ciudadela housing audience courts (audiencias), burial platforms, and walk-in wells—while surrounding barrios smelted copper-arsenic bronze and wove cotton featherwork.",
        coords: [-79.074, -8.106],
        facts: [
          ["Architecture", "10 monumental adobe ciudadelas & sunken wachaque gardens"],
          ["Decoration", "Bas-relief adobe friezes of waves, pelicans, fish & moon phases"],
        ],
        relatedSlugs: ["chimor", "spondylus-mullu-shell", "chimor-inca-war"],
      },
      {
        slug: "chimor-inca-war",
        qid: "Q65119540",
        wpTitle: "Chimor–Inca War",
        kind: "event",
        facet: "conflict",
        name: "Chimor–Inca War (c. 1462–1470)",
        subtitle: "Hydraulic siege folding Peru's coastal kingdom into Tawantinsuyu",
        dateLabel: "c. 1462–1470 CE",
        shortBlurb:
          "Inca forces flanked desert citadels from the highlands and threatened coastal irrigation canals to force Chimor's surrender.",
        longBlurb:
          "Rather than smashing Moche Valley infrastructure, Topa Inca seized strategic water intakes from Cajamarca and turned Chimor's master metalworkers into imperial specialists in Cusco.",
        coords: [-79.074, -8.106],
        facts: [
          ["Commanders", "Topa Inca Yupanqui vs. Minchancaman"],
          ["Strategy", "Highland flank march & canal blockade"],
        ],
        relatedSlugs: ["chan-chan-adobe-citadel", "chimor", "trujillo-moche-valley"],
      },
      {
        slug: "trujillo-moche-valley",
        qid: "Q214173",
        wpTitle: "Trujillo, Peru",
        kind: "artifact",
        facet: "earth",
        name: "Moche Valley Hydraulic Oasis",
        subtitle: "Canalized coastal valley feeding Huacas del Sol and Chan Chan",
        dateLabel: "1st–16th century CE",
        shortBlurb:
          "Hyper-arid river fan turned into multi-crop farmland by 80-kilometer inter-valley Moche and Chimor canals.",
        longBlurb:
          "Linking the Chicama and Moche basins via the La Cumbre intervalley canal, coastal engineers overcame desert droughts and El Niño floods across fifteen hundred years.",
        coords: [-79.028, -8.111],
        facts: [
          ["Engineering", "La Cumbre inter-valley aqueduct & sunken wachaques"],
          ["Crops", "Maize, cotton, beans, squash & lucuma"],
        ],
        relatedSlugs: ["chan-chan-adobe-citadel", "chimor"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Clements Markham on the Grand Chimu & Chan Chan's Coastal Engineering",
      author: "Sir Clements R. Markham (The Incas of Peru, 1910)",
      dateline: "Moche Valley & Cusco, 1470 / 1910",
      year: 1470,
      origin: ["Chan Chan, Moche Valley", [-79.074, -8.106]],
      wikisourceTitle: "The Incas of Peru/Chapter 14",
      wikisourceKeyword: "Chimu",
      fallbackExcerpt:
        "Along the arid coast valleys, the Grand Chimu built vast adobe palaces and long irrigation canals, defending their coastal realms stoutly until the Inca forces severed the highland water channels.",
      editorialContext:
        "Early twentieth-century archival chapter synthesizing colonial chronicles on the Kingdom of Chimor, Chan Chan's ruins, and the Inca hydraulic campaign.",
    },
  },
  {
    slug: "baku-caspian-naphtha-1585",
    kind: "place",
    title: "Baku & Shamakhi: Caspian Naphtha Wells & Silk Caravans (1585)",
    subtitle:
      "Hand-dug crude oil pits, Muscovy Company traders, Ateshgah gas fires, and Shirvan silk roads",
    eraLabel: "Safavid Shirvan · 1550–1640 CE",
    focalYear: 1585,
    yearSpan: [1550, 1640],
    region: "central-asia-steppe",
    coords: [49.867, 40.409],
    zoom: 4.4,
    primaryQid: "Q9248",
    wpTitle: "Baku",
    headline:
      "Centuries before industrial drilling, hand-dug Baku pits yielded lamp oil and waterproof bitumen carried by camel across the Caucasus—while English, Indian, and Safavid merchants traded Caspian raw silk at Shamakhi.",
    paragraphs: [
      "Along the Absheron Peninsula jutting into the Caspian Sea, natural gas vents burned continuously from limestone fissures while stone-lined wells yielded thick black and pale 'white' naphtha oil. Skimmed in leather buckets by specialist guild workers, Baku oil lit Safavid mosques, sealed wooden ships, cured skin diseases, and fueled Greek-fire incendiary pots across Eurasia.",
      "Just inland stood Shamakhi, silk market of Shirvan, where English Muscovy Company pioneer Anthony Jenkinson arrived via Moscow and Astrakhan in 1562 seeking direct Caspian access to Safavid trade—finding Indian Multani merchants, Russian furriers, and Ottoman-Safavid border armies contending for the road. Under Shah Abbas I, Safavid forces reclaimed Shirvan and Baku in 1607, routing Caspian raw silk through Armenian merchants of New Julfa.",
    ],
    watchFor: [
      "Read John Baptista Tavernier's Persian travelogue on Caspian trade and the stone oil-and-silk caravans bridging Astrakhan, Baku, and Isfahan.",
      "Notice Multani and Gujarati merchants establishing temples at Baku's natural-gas Ateshgah fire shrine along Caspian-Indian routes.",
    ],
    arcs: [
      {
        id: "arc-m5-baku-isfahan-1585",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Baku & Shamakhi", [49.867, 40.409]],
        to: ["Qazvin & Isfahan", [51.67, 32.65]],
        label: "Shirvan Silk & Caspian Naphtha Caravans South",
        summary:
          "Raw Gilan-Shirvan silk and skins of Baku lamp oil marched south over Iranian mountain passes to Safavid royal weaving houses.",
        dossierSlug: "isfahan-silk-1615",
      },
      {
        id: "arc-m5-baku-newjulfa-1585",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Caucasus & Caspian Coast", [49.867, 40.409]],
        to: ["New Julfa (Isfahan)", [51.65, 32.63]],
        label: "Armenian & Indian Merchants on the Caspian–Volga Arc",
        summary:
          "Armenian factors from Julfa and Multani traders bridged Baku, Astrakhan, Isfahan, and European silk markets.",
        dossierSlug: "new-julfa-silk-guild-1650",
      },
    ],
    beacons: [
      {
        id: "b-baku-caspian-naphtha-1585",
        title: "Baku & Caspian Naphtha Wells",
        placeLabel: "Baku & Shamakhi, Azerbaijan",
        hook: "Hand-dug pre-industrial petroleum pits, Eternal Fire shrines, and Muscovy–Safavid silk diplomacy.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "dynasty",
    hostPolitySlug: "safavid-dynasty",
    rulers: [
      {
        id: "r-baku-tahmasp",
        name: "Shah Tahmasp I",
        role: "Safavid Shah of Iran",
        reignLabel: "r. 1524–1576 CE",
        startYear: 1524,
        endYear: 1576,
        blurb:
          "Annexed Shirvan and Baku into the Safavid realm in 1538 and received English envoy Anthony Jenkinson at Qazvin in 1562.",
      },
      {
        id: "r-baku-abbas",
        name: "Shah Abbas I (the Great)",
        role: "Safavid Shah of Iran",
        reignLabel: "r. 1588–1629 CE",
        startYear: 1588,
        endYear: 1629,
        qid: "Q171349",
        highlight: true,
        blurb:
          "Recaptured Baku and Shamakhi from Ottoman forces in 1607 and organized Caspian raw silk into a crown export engine.",
      },
    ],
    contemporaries: [
      {
        name: "Anthony Jenkinson",
        role: "English Explorer & Muscovy Company Envoy",
        place: "London → Moscow → Shamakhi → Qazvin",
        region: "europe",
        birthYear: 1529,
        deathYear: 1611,
        qid: "Q608093",
        blurb:
          "Sailed down the Volga and across the Caspian in 1562, negotiating silk trade in Shamakhi and mapping Central Asia.",
      },
    ],
    entities: [
      {
        slug: "baku-naphtha-wells",
        qid: "Q9248",
        wpTitle: "Baku",
        kind: "artifact",
        facet: "earth",
        name: "Baku Hand-Dug Naphtha Pits",
        subtitle: "Pre-industrial Caspian petroleum wells & walled port",
        dateLabel: "Medieval–18th century CE",
        shortBlurb:
          "Stone-lined oil pits on the Absheron Peninsula supplying lamp fuel and sealant across Eurasia.",
        longBlurb:
          "Already described by Marco Polo and Safavid tax books, Baku's Balakhani and Bibi-Heybat pits produced hundreds of camel-loads of dark and refined white naphtha weekly centuries before modern derricks.",
        coords: [49.867, 40.409],
        facts: [
          ["Products", "Black naphtha (lamp/pitch) & distilled white naphtha"],
          ["Port", "Walled Maiden Tower bay on the Caspian Sea"],
        ],
        relatedSlugs: ["ateshgah-of-baku", "shamakhi-silk-entrepot", "abbas-the-great"],
      },
      {
        slug: "anthony-jenkinson",
        qid: "Q608093",
        wpTitle: "Anthony Jenkinson",
        kind: "person",
        facet: "voices",
        name: "Anthony Jenkinson",
        subtitle: "First English envoy to sail the Caspian Sea into Safavid Shirvan",
        dateLabel: "1529–1611 CE",
        region: "europe",
        shortBlurb:
          "Carried Queen Elizabeth I's letters down the Volga to Bukhara and Qazvin in search of silk roads bypassing Portugal.",
        longBlurb:
          "Arriving at Shirvan in 1562, Jenkinson secured customs privileges from Governor Abdullah Khan Ustajlu before reaching Shah Tahmasp's court at Qazvin.",
        coords: [48.64, 40.63],
        facts: [
          ["Voyages", "1557–1560 Bukhara; 1561–1564 Shamakhi & Qazvin"],
          ["Sponsor", "Muscovy Company (London)"],
        ],
        relatedSlugs: ["shamakhi-silk-entrepot", "baku-naphtha-wells"],
      },
      {
        slug: "shirvanshahs",
        qid: "Q17526620",
        wpTitle: "Shirvanshahs",
        kind: "event",
        facet: "rulers",
        name: "Dynasty of the Shirvanshahs",
        subtitle: "Seven-century Caucasus rulers of Shamakhi & Baku",
        dateLabel: "861–1538 CE",
        shortBlurb:
          "Patronized Baku's stone palace complex and Persian poet Nizami Ganjavi before Safavid incorporation.",
        longBlurb:
          "Spanning Arab, Persian, Mongol, and Timurid eras, the Shirvanshahs fortified Baku's Inner City (Icherisheher) and regulated Caspian shipping prior to 1538.",
        coords: [49.835, 40.366],
        facts: [
          ["Capitals", "Shamakhi & Baku"],
          ["Monument", "Palace of the Shirvanshahs (15th century)"],
        ],
        relatedSlugs: ["baku-naphtha-wells", "shamakhi-silk-entrepot"],
      },
      {
        slug: "shamakhi-silk-entrepot",
        qid: "Q388224",
        wpTitle: "Shamakhi",
        kind: "artifact",
        facet: "exchange",
        name: "Shamakhi Caravanserais & Silk Market",
        subtitle: "Caucasus crossroads of Shirvan silk, Astrakhan furs & Indian traders",
        dateLabel: "15th–17th century CE",
        shortBlurb: "Mountain caravan hub linking Caspian ports to Tbilisi, Tabriz, and Moscow.",
        longBlurb:
          "Surrounded by mulberry orchards feeding local silk reelers, Shamakhi hosted Russian, Venetian, English, Armenian, and North Indian merchant colonies.",
        coords: [48.641, 40.63],
        facts: [
          ["Staple", "Raw Shirvan silk & woven brocades"],
          ["Corridor", "Derbent–Baku–Shamakhi–Tabriz trail"],
        ],
        relatedSlugs: ["baku-naphtha-wells", "anthony-jenkinson", "shirvanshahs"],
      },
      {
        slug: "ateshgah-of-baku",
        qid: "Q754560",
        wpTitle: "Ateshgah of Baku",
        kind: "artifact",
        facet: "beliefs",
        name: "Ateshgah Eternal-Fire Shrine",
        subtitle: "Stone courtyard built over natural gas seeps by Indian & Zoroastrian pilgrims",
        dateLabel: "17th–18th century CE",
        shortBlurb:
          "Caravanserai temple where Multani Hindu, Sikh, and Parsi traders tended flames fed by subterranean Caspian gas.",
        longBlurb:
          "Inscribed in Sanskrit, Gurmukhi, and Persian above monastic cells, the Surakhani fire temple testifies to North Indian merchants' deep overland presence on the Caspian coast.",
        coords: [50.009, 40.415],
        facts: [
          ["Site", "Surakhani gas vents, Absheron Peninsula"],
          ["Inscriptions", "Devanagari, Gurmukhi & Persian pilgrim tablets"],
        ],
        relatedSlugs: ["baku-naphtha-wells", "shamakhi-silk-entrepot"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Tavernier on the Caspian Sea & Silk Caravans of Northern Persia",
      author: "Jean-Baptiste Tavernier (tr. John Phillips, 1678)",
      dateline: "Caspian Littoral & Northern Iran · c. 1660",
      year: 1660,
      origin: ["Baku & Shamakhi", [49.867, 40.409]],
      wikisourceTitle:
        "The Six Voyages of John Baptista Tavernier/Persian Travels/Book 4/Chapter 1",
      wikisourceKeyword: "Caspian",
      fallbackExcerpt:
        "Along the shores of the Caspian Sea, caravans carried raw silk, oil, and dry fruits between Shirvan, Gilan, and the royal markets of Isfahan under Persian customs guards.",
      editorialContext:
        "Seventeenth-century French merchant travelogue recording the maritime traffic, silk provinces, and mountain passes along the southern and western Caspian shores.",
    },
  },
];

export const M5_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "beijing-grand-canal-1449": {
    "ryukyu-ming-1453":
      "Follow Ryukyuan and Ming grain-canal ships navigating the exact 1449–1453 crisis from Naha to Beijing.",
    "seoul-joseon-hangul-1446":
      "Compare Beijing's Tumu frontier emergency with King Sejong's contemporary scientific and Hangul court in Seoul.",
  },
  "salerno-trotula-medicine-1120": {
    "fez-qayrawan-learning-980":
      "Trace Arabic clinical manuals flowing north from Kairouan and Fez into Salerno's medical school.",
    "palermo-toledo-translations-1150":
      "Connect Salerno's women healers with Norman Palermo and Toledo's twelfth-century translation studios.",
  },
  "ghazna-nandana-al-biruni-1030": {
    "samanid-bukhara-950":
      "Rejoin al-Biruni's youth and correspondence with Ibn Sina across Transoxiana before Ghaznavid conquest.",
    "kashgar-balasagun-1070":
      "Compare al-Biruni's comparative ethnography in Kitab al-Hind with Mahmud al-Kashgari's Turkic-Arabic lexicon.",
  },
  "gujarat-indigo-dyevats-1630": {
    "deccan-surat-1665":
      "Walk the same Surat docks thirty years later as Maratha cavalry raids met Mughal customs governors.",
    "amsterdam-finance-1602":
      "Follow bales of Sarkhej indigo from Gujarat's fermentation vats straight onto VOC auction floors in Amsterdam.",
  },
  "golconda-wootz-steel-1620": {
    "mysore-malabar-1792":
      "Follow South Indian crucible-steel furnaces from Telangana south to Mysore's 1800 surveys.",
    "isfahan-silk-1615":
      "Trace Telangana wootz cakes crossing the Arabian Sea into Isfahan and Damascus swordsmiths' forges.",
  },
  "caffa-black-sea-1345": {
    "black-death-1348":
      "Follow Genoese galleys fleeing Caffa's 1346 siege directly into Alexandria, Messina, and Florence.",
    "venice-alexandria-1295":
      "Contrast booming Italian–Egyptian spice convoys with the Crimean grain-and-plague corridor.",
  },
  "calicut-muscat-kamal-1495": {
    "kerala-mathematics-malabar-1530":
      "Pair Ahmad ibn Majid's kamal star-altitude boards with Madhava and Nilakantha's Malabar trigonometry.",
    "muziris-red-sea-60":
      "Bridge fourteen centuries of Arabian Sea monsoon navigation between Muziris and Kozhikode.",
  },
  "puebla-sor-juana-1690": {
    "tenochtitlan-1519":
      "Notice Sor Juana weaving living Nahuatl carols two centuries after the Spanish conquest of Mexico.",
    "beijing-jesuit-observatory-1674":
      "Compare Sigüenza y Góngora and Sor Juana's New Spain astronomy with Verbiest's Beijing observatory.",
  },
  "suriname-merian-agroecology-1700": {
    "amsterdam-finance-1602":
      "Watch Amsterdam's art market fund Maria Sibylla Merian's self-directed 1699 Suriname voyage.",
    "cambridge-1692":
      "Pair Newton's 1692 Cambridge gravity letters with Merian's 1699 field ecology across the Atlantic.",
  },
  "banda-ternate-spices-1610": {
    "indian-ocean-1607":
      "Compare Aceh and Bantam's cosmopolitan pepper diplomacy with the 1621 Dutch seizure of Banda.",
    "hirado-ayutthaya-1615":
      "Follow English and Dutch ships racing between Maluku cloves, Hirado silver, and Ayutthaya.",
  },
  "bornu-kanem-sahara-1575": {
    "timbuktu-1325":
      "Compare Lake Chad's millennium-old Sayfawa empire with Mali and Songhai along the Sahel.",
    "istanbul-edirne-sinan-1575":
      "Follow trans-Saharan diplomacy linking Ngazargamu directly to Ottoman Tripoli and Istanbul.",
  },
  "kumasi-asante-gold-1815": {
    "ile-ife-oyo-yoruba-1300":
      "Compare West African forest brassworks from Ile-Ife and Benin to Kumasi's lost-wax goldweights.",
    "accra-dakar-independence-1960":
      "Trace Ghana's independence movement back to Yaa Asantewaa's 1900 defense of the Golden Stool.",
  },
  "chan-chan-chimor-1400": {
    "cusco-andes-1532":
      "See how Topa Inca absorbed Chan Chan's canals and goldsmiths into Tawantinsuyu around 1470.",
    "chavin-de-huantar-700bce":
      "Bridge two millennia of northern Peruvian coastal canals and adobe sanctuaries.",
  },
  "baku-caspian-naphtha-1585": {
    "isfahan-silk-1615":
      "Follow Shirvan raw silk and Baku naphtha caravans descending into Safavid Qazvin and Isfahan.",
    "new-julfa-silk-guild-1650":
      "Connect Caspian-Volga routes with New Julfa Armenian merchants operating from Astrakhan to Amsterdam.",
  },
};

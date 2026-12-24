import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const EXPANSION_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "caral-supe-2600bce",
    kind: "place",
    title: "Caral-Supe & the Pacific Cotton Coast (2600 BCE)",
    subtitle:
      "Monumental pyramids, sunken circular plazas, and fishing-for-cotton exchange on the arid Peruvian coast",
    eraLabel: "Late Archaic Andes · 3000–1800 BCE",
    focalYear: -2600,
    yearSpan: [-3000, -1800],
    region: "americas",
    coords: [-77.52, -10.89],
    zoom: 4.4,
    primaryQid: "Q219279",
    wpTitle: "Caral",
    headline:
      "Five thousand years ago, inland cotton farmers and Pacific anchovy fishers built pyramid cities without pottery or metal.",
    paragraphs: [
      "Along the Supe, Pativilca, Fortaleza, and Huaura valleys north of Lima, Late Archaic communities raised stone-faced platform mounds, amphitheaters, and sunken circular plazas centuries before ceramics appeared in the Andes. Excavations at Caral revealed reed-mesh shicra bags packed with quarry stones that stabilized terraced pyramids against coastal earthquakes.",
      "Rather than relying on cereal surpluses alone, the Caral-Supe economy paired inland irrigation of cotton, squash, and beans with coastal anchovy and sardine fisheries. Cotton nets, bone flutes carved from pelican and condor wings, and knotted-cord records tied inland ritual centers directly to Pacific ports such as Áspero.",
    ],
    watchFor: [
      "Caral thrived alongside Old Kingdom Giza and Early Dynastic Ur while lacking both fired pottery and bronze tools.",
      "Excavated shicra stone bags, sunken hearths with subfloor air ducts, and thirty-two bone flutes show coordinated civic labor without clear signs of fortified warfare.",
    ],
    arcs: [
      {
        id: "arc-caral-aspero-cotton",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Caral (Supe Valley)", [-77.52, -10.89]],
        to: ["Áspero (Pacific Coast)", [-77.74, -10.81]],
        label: "Inland Cotton for Anchovy Protein",
        summary:
          "Valley farms traded cotton for fishing nets and gourds in exchange for dried Pacific anchovies and shellfish.",
      },
      {
        id: "arc-caral-highland-spondylus",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: ["Ecuadorian Coast (Spondylus)", [-80.7, -1.9]],
        to: ["Caral-Supe Plazas", [-77.52, -10.89]],
        label: "Warm-Water Shell & Highland Exchange",
        summary:
          "Spondylus shells from northern warm currents and highland pigments reached Supe Valley ritual precincts.",
      },
    ],
    beacons: [
      {
        id: "b-caral-supe-2600bce",
        title: "Caral-Supe Pyramid Cities",
        placeLabel: "Supe Valley, Peru",
        hook: "Pre-ceramic pyramids, cotton fishing nets, and pelican-bone flutes built alongside Giza.",
        lenses: ["peoples", "routes", "craft"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Khufu",
        role: "Fourth Dynasty Pharaoh",
        place: "Giza, Egypt",
        region: "africa",
        birthYear: -2609,
        deathYear: -2566,
        blurb:
          "Oversaw the Great Pyramid at Giza during the same centuries Caral raised its stone-faced mounds.",
      },
      {
        name: "Imhotep",
        role: "Chancellor & Architect",
        place: "Saqqara, Egypt",
        region: "africa",
        birthYear: -2667,
        deathYear: -2600,
        blurb:
          "Designed Djoser's Step Pyramid in limestone while Andean builders stacked stone-filled shicra bags.",
      },
      {
        name: "Mesannepada",
        role: "King of Ur",
        place: "Ur, Mesopotamia",
        region: "west-asia-north-africa",
        birthYear: -2610,
        deathYear: -2560,
        blurb:
          "Founded the First Dynasty of Ur in southern Mesopotamia while coastal Peruvian valleys urbanized.",
      },
    ],
    entities: [
      {
        slug: "caral-sacred-city",
        qid: "Q219279",
        wpTitle: "Caral",
        kind: "work",
        facet: "craft",
        name: "Sacred City of Caral",
        subtitle: "66-hectare Late Archaic pyramid complex",
        dateLabel: "c. 3000–1800 BCE",
        shortBlurb:
          "Six terraced pyramids, sunken plazas, and residential quarters built in the arid Supe River valley.",
        longBlurb:
          "Caral combined monumental architecture, seismic shicra masonry, residential status distinctions, and musical assemblages without fired ceramics.",
        coords: [-77.52, -10.89],
        facts: [
          ["Valley", "Supe River, Peru"],
          ["Key technique", "Shicra reed-bag masonry"],
        ],
        relatedSlugs: ["caral-supe-civilization"],
      },
      {
        slug: "caral-supe-civilization",
        qid: "Q153836",
        wpTitle: "Caral–Supe civilization",
        kind: "event",
        facet: "exchange",
        name: "Caral–Supe Civilization",
        subtitle: "Earliest known complex society in the Americas",
        dateLabel: "c. 3500–1800 BCE",
        shortBlurb:
          "Network of roughly thirty monumental sites spanning four Peruvian coastal valleys.",
        longBlurb:
          "Known archaeologically as Norte Chico or Caral–Supe, this network pioneered Andean sunken circular courts, cotton-net fishing trade, and early knotted-cord recording.",
        coords: [-77.6, -10.8],
        facts: [
          ["Sites", "~30 major valley centers"],
          ["Economy", "Irrigated cotton & marine fisheries"],
        ],
        relatedSlugs: ["caral-sacred-city"],
      },
    ],
  },
  {
    slug: "meroe-kush-25bce",
    kind: "place",
    title: "Meroë, Queen Amanirenas & Iron-Age Kush (25 BCE)",
    subtitle:
      "Nubian iron furnaces, royal pyramids, Meroitic script, and the frontier war against Roman Egypt",
    eraLabel: "Meroitic Kingdom of Kush · 300 BCE–100 CE",
    focalYear: -25,
    yearSpan: [-300, 100],
    region: "africa",
    coords: [33.75, 16.94],
    zoom: 4.4,
    primaryQid: "Q5780",
    wpTitle: "Meroë",
    headline:
      "At Meroë on the middle Nile, Kandake Amanirenas fought Augustus's legions to a negotiated frontier peace.",
    paragraphs: [
      "Positioned between the Fifth and Sixth Cataracts in the savannah belt of modern Sudan, Meroë anchored the later Kingdom of Kush with rain-fed agriculture, herds, gold routes, and massive slag heaps left by iron-smelting furnaces. Steep-sided stone pyramids clustered on desert ridges east of the Nile housed kings and ruling queens bearing the title Kandake.",
      "Around 25 BCE, after Rome annexed Ptolemaic Egypt and imposed border taxes in Lower Nubia, Kushite forces led by Queen Amanirenas raided Syene, Elephantine, and Philae, carrying off a bronze head of Augustus later buried beneath a temple threshold at Meroë. A Roman counter-march reached Napata before envoys met Augustus on Samos and secured a durable, tribute-free border.",
    ],
    watchFor: [
      "The bronze head of Augustus found beneath a Meroë temple entrance was placed where worshippers walked over the Roman emperor's face.",
      "Meroitic hieroglyphs and cursive script can be read phonetically today, yet the underlying language remains only partially deciphered.",
    ],
    arcs: [
      {
        id: "arc-meroe-syene-war",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Meroë", [33.75, 16.94]],
        to: ["Syene (Aswan)", [32.9, 24.09]],
        label: "Kushite–Roman Frontier War (25–21 BCE)",
        summary:
          "Amanirenas raided Roman Upper Egypt before diplomacy at Samos fixed a tribute-free Lower Nubian frontier.",
      },
      {
        id: "arc-meroe-red-sea-iron",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Meroë Iron Furnaces", [33.75, 16.94]],
        to: ["Red Sea & Ptolemaic Ports", [37.21, 19.62]],
        label: "Nile Ivory, Gold & Iron Exchange",
        summary:
          "Kushite workshops traded ironwork, ivory, gold, and war elephants across desert tracks to Nile and Red Sea merchants.",
      },
    ],
    beacons: [
      {
        id: "b-meroe-kush-25bce",
        title: "Meroë & Queen Amanirenas",
        placeLabel: "Meroë, Sudan",
        hook: "Iron-smelting royal capital whose one-eyed Kandake fought Augustus's legions to a treaty.",
        lenses: ["peoples", "shocks", "craft", "beliefs"],
      },
    ],
    rulers: [
      {
        name: "Arkamani",
        role: "King of Kush",
        reignLabel: "r. c. 295–275 BCE",
        startYear: -295,
        endYear: -275,
        blurb:
          "First Kushite monarch buried at Meroë's royal cemetery, shifting political gravity southward from Napata.",
      },
      {
        name: "Amanirenas",
        role: "Kandake (Queen Regnant) of Kush",
        reignLabel: "r. c. 40–10 BCE",
        startYear: -40,
        endYear: -10,
        qid: "Q175784",
        highlight: true,
        blurb:
          "Led Kushite resistance against Roman Egypt and negotiated a favorable peace treaty with Emperor Augustus.",
      },
      {
        name: "Natakamani",
        role: "King of Kush",
        reignLabel: "r. c. 1–20 CE",
        startYear: 1,
        endYear: 20,
        blurb:
          "Co-ruled alongside Kandake Amanitore in a major rebuilding wave of temples at Naqa, Amara, and Meroë.",
      },
    ],
    contemporaries: [
      {
        name: "Augustus",
        role: "First Roman Emperor",
        place: "Rome / Samos",
        region: "europe",
        birthYear: -63,
        deathYear: 14,
        blurb:
          "Annexed Egypt in 30 BCE and later granted Kushite envoys a tribute-free border on the island of Samos.",
      },
      {
        name: "Strabo",
        role: "Greek Geographer & Historian",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: -64,
        deathYear: 24,
        blurb:
          "Traveled up the Nile with Roman prefect Aelius Gallus and recorded Queen Amanirenas's war in his Geography.",
      },
      {
        name: "Emperor Cheng of Han",
        role: "Western Han Emperor",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: -51,
        deathYear: -7,
        blurb:
          "Ruled Han China during the same decades Rome and Kush negotiated the Nile frontier.",
      },
    ],
    entities: [
      {
        slug: "meroe-royal-city",
        qid: "Q5780",
        wpTitle: "Meroë",
        kind: "work",
        facet: "craft",
        name: "Royal City of Meroë",
        subtitle: "Pyramids, Amun temple, and iron-smelting capital",
        dateLabel: "c. 800 BCE–350 CE",
        shortBlurb:
          "Southern Kushite metropolis famed for steep stone pyramids and vast iron-working mounds.",
        longBlurb:
          "Set on the east bank of the Nile, Meroë housed royal palaces, baths fed by seasonal channels, temples to Amun and Apedemak, and cemeteries holding over two hundred pyramids.",
        coords: [33.75, 16.94],
        facts: [
          ["River", "Middle Nile, Sudan"],
          ["Script", "Meroitic hieroglyphic & cursive"],
        ],
        relatedSlugs: ["queen-amanirenas", "kushite-iron-state"],
      },
      {
        slug: "queen-amanirenas",
        qid: "Q175784",
        wpTitle: "Amanirenas",
        kind: "person",
        facet: "rulers",
        name: "Queen Amanirenas",
        subtitle: "Kandake of Kush who fought Roman Egypt",
        dateLabel: "r. c. 40–10 BCE",
        shortBlurb:
          "Described by Strabo as a fierce queen who had lost one eye and led Kush against Roman troops.",
        longBlurb:
          "Amanirenas seized Roman border towns in 25 BCE, withdrew after Petronius's counter-raid, and secured an enduring diplomatic settlement from Augustus.",
        coords: [33.75, 16.94],
        facts: [
          ["Title", "Kandake & Qore"],
          ["Treaty", "Negotiated at Samos, c. 21/20 BCE"],
        ],
        relatedSlugs: ["meroe-royal-city", "kushite-iron-state"],
      },
      {
        slug: "kushite-iron-state",
        qid: "Q241790",
        wpTitle: "Kingdom of Kush",
        kind: "event",
        facet: "exchange",
        name: "Kingdom of Kush (Meroitic Period)",
        subtitle: "Nubian Nile kingdom linking Egypt to inner Africa",
        dateLabel: "c. 785 BCE–350 CE",
        shortBlurb:
          "Long-lived Nubian state bridging Egyptian temple traditions, native lion-god worship, and African trade.",
        longBlurb:
          "After ruling Egypt as the Twenty-fifth Dynasty, Kushite kings and queens sustained an independent Nubian civilization for a millennium.",
        coords: [33.75, 16.94],
        facts: [
          ["Capitals", "Napata & Meroë"],
          ["Deities", "Apedemak & Amun"],
        ],
        relatedSlugs: ["meroe-royal-city", "queen-amanirenas"],
      },
    ],
  },
  {
    slug: "samanid-bukhara-950",
    kind: "place",
    title: "Samanid Bukhara & the New Persian Revival (950 CE)",
    subtitle:
      "Samarkand paper mills, silver dirhams on the Volga, Rudaki's Persian verse, and the young Ibn Sina",
    eraLabel: "Samanid Transoxiana · 875–999 CE",
    focalYear: 950,
    yearSpan: [875, 999],
    region: "central-asia-steppe",
    coords: [64.42, 39.77],
    zoom: 4.3,
    primaryQid: "Q5764",
    wpTitle: "Bukhara",
    headline:
      "In tenth-century Bukhara, silver mines, paper mills, and court libraries launched New Persian literature and shaped Ibn Sina.",
    paragraphs: [
      "Ruling Transoxiana and Khorasan from Bukhara, the Samanid emirs turned Central Asia into one of the tenth century's richest fiscal and literary centers. Silver extracted from Panjshir and Ilak mines was struck into high-purity dirhams that flowed north along the Volga to Kievan Rus' and Scandinavia, where tens of thousands turn up in Viking-age hoards.",
      "Inside Bukhara's court, viziers and scholars patronized both Arabic science and the new courtly Persian written in Arabic script. The blind poet Rudaki set the benchmark for Persian lyric verse, Ferdowsi began the Shahnameh under Samanid horizons, and the teenage physician Ibn Sina read through the royal library before writing his Canon of Medicine.",
    ],
    watchFor: [
      "More Samanid silver dirhams have been excavated in Sweden and Russia than in many parts of Central Asia itself.",
      "Bukhara's bilingual Arabic-Persian court culture shaped literature and statecraft from Delhi to Istanbul for eight centuries.",
    ],
    arcs: [
      {
        id: "arc-bukhara-volga-silver",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Bukhara & Samarkand", [64.42, 39.77]],
        to: ["Volga Bulghar & Gotland", [49.05, 54.97]],
        label: "Samanid Silver Dirham Corridor",
        summary:
          "Central Asian silver coins flowed north in exchange for furs, amber, wax, and captives via Volga trading hubs.",
      },
      {
        id: "arc-bukhara-baghdad-books",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Bukhara Royal Library", [64.42, 39.77]],
        to: ["Baghdad & Nishapur", [44.36, 33.31]],
        label: "Samarkand Paper & Bilingual Scholarship",
        summary:
          "Rag-paper workshops in Samarkand fed book markets carrying Arabic philosophy and New Persian poetry across the Islamic world.",
      },
    ],
    beacons: [
      {
        id: "b-samanid-bukhara-950",
        title: "Samanid Bukhara & Ibn Sina",
        placeLabel: "Bukhara, Uzbekistan",
        hook: "Silver dirhams in Viking hoards, Rudaki's Persian verse, and the royal library that educated Avicenna.",
        lenses: ["peoples", "routes", "beliefs", "craft"],
      },
    ],
    rulers: [
      {
        name: "Ismail Samani",
        role: "Emir of the Samanid Empire",
        reignLabel: "r. 892–907 CE",
        startYear: 892,
        endYear: 907,
        blurb:
          "Consolidated Bukhara as the Samanid capital and defended Transoxiana against both Saffarid and steppe campaigns.",
      },
      {
        name: "Nasr II",
        role: "Emir of the Samanid Empire",
        reignLabel: "r. 914–943 CE",
        startYear: 914,
        endYear: 943,
        highlight: true,
        blurb:
          "Presided over Bukhara's cultural peak, sponsoring vizier al-Bal'ami and the poet Rudaki.",
      },
      {
        name: "Nuh II",
        role: "Emir of the Samanid Empire",
        reignLabel: "r. 976–997 CE",
        startYear: 976,
        endYear: 997,
        blurb:
          "Granted the young physician Ibn Sina access to the royal library in gratitude for treating his illness.",
      },
    ],
    contemporaries: [
      {
        name: "Abd al-Rahman III",
        role: "Caliph of Córdoba",
        place: "Córdoba, Al-Andalus",
        region: "europe",
        birthYear: 891,
        deathYear: 961,
        blurb:
          "Built Córdoba's court libraries at the western edge of the Islamic world while Bukhara thrived in the east.",
      },
      {
        name: "Al-Mas'udi",
        role: "Historian & Geographer",
        place: "Baghdad / Fustat",
        region: "west-asia-north-africa",
        birthYear: 896,
        deathYear: 956,
        blurb:
          "Compiled global geographies tracking Caspian, Volga, and Central Asian commerce during Samanid rule.",
      },
      {
        name: "Emperor Taizu of Song",
        role: "Founder of the Song Dynasty",
        place: "Kaifeng, China",
        region: "east-asia",
        birthYear: 927,
        deathYear: 976,
        blurb:
          "Unified China's core provinces as Samanid caravans moved jade, silk, and paper across Transoxiana.",
      },
    ],
    entities: [
      {
        slug: "samanid-court-bukhara",
        qid: "Q12150341",
        wpTitle: "Samanid Empire",
        kind: "event",
        facet: "exchange",
        name: "Samanid Empire",
        subtitle: "Persianate dynasty of Transoxiana and Khorasan",
        dateLabel: "819–999 CE",
        shortBlurb:
          "Sunni Persian dynasty that revived New Persian court literature and minted silver for Eurasian trade.",
        longBlurb:
          "From Bukhara and Samarkand, Samanid administrators paired Persianate literary patronage with Islamic jurisprudence and trans-Eurasian silver commerce.",
        coords: [64.42, 39.77],
        facts: [
          ["Capital", "Bukhara"],
          ["Exports", "Silver dirhams & Samarkand paper"],
        ],
        relatedSlugs: ["ibn-sina", "rudaki-poet"],
      },
      {
        slug: "ibn-sina",
        qid: "Q8011",
        wpTitle: "Avicenna",
        kind: "person",
        facet: "craft",
        name: "Ibn Sina (Avicenna)",
        subtitle: "Polymath, physician, and philosopher",
        dateLabel: "c. 980–1037 CE",
        shortBlurb: "Born near Bukhara, he wrote The Canon of Medicine and The Book of Healing.",
        longBlurb:
          "Educated in Samanid Bukhara's royal library before the dynasty fell, Ibn Sina's medical encyclopedia remained a standard textbook in both Islamic and European universities for centuries.",
        coords: [64.42, 39.77],
        facts: [
          ["Birthplace", "Afshana, near Bukhara"],
          ["Major work", "The Canon of Medicine"],
        ],
        relatedSlugs: ["samanid-court-bukhara", "rudaki-poet"],
      },
      {
        slug: "rudaki-poet",
        qid: "Q312954",
        wpTitle: "Rudaki",
        kind: "person",
        facet: "voices",
        name: "Rudaki",
        subtitle: "Pioneer of classical New Persian poetry",
        dateLabel: "c. 858–941 CE",
        shortBlurb: "Court poet and musician at Bukhara remembered as the father of Persian verse.",
        longBlurb:
          "Serving Emir Nasr II, Rudaki adapted Arabic meters to New Persian and versified Kalila wa-Dimna, though only a fraction of his vast output survives.",
        coords: [64.42, 39.77],
        facts: [
          ["Court", "Bukhara under Nasr II"],
          ["Language", "New Persian"],
        ],
        relatedSlugs: ["samanid-court-bukhara", "ibn-sina"],
      },
    ],
  },
  {
    slug: "heian-kyoto-1008",
    kind: "place",
    title: "Heian-kyō, Murasaki Shikibu & Kana Literature (1008 CE)",
    subtitle:
      "Empress Shōshi's salon, phonetic kana writing, Fujiwara regency politics, and The Tale of Genji",
    eraLabel: "Mid-Heian Japan · 980–1028 CE",
    focalYear: 1008,
    yearSpan: [980, 1028],
    region: "east-asia",
    coords: [135.76, 35.01],
    zoom: 4.6,
    primaryQid: "Q751907",
    wpTitle: "Heian-kyō",
    headline:
      "Inside the imperial salons of Heian-kyō, aristocratic women turned phonetic Japanese kana into a world literary tradition.",
    paragraphs: [
      "Laid out in 794 on a Tang-inspired grid of avenues and canals, Heian-kyō (modern Kyoto) reached its courtly height around 1008 under the Fujiwara regent Michinaga. While male officials drafted administrative statutes and chronicles in Classical Chinese, noblewomen serving rival empresses wrote diaries, essays, and serialized fiction in cursive hiragana.",
      "At Empress Shōshi's court, Murasaki Shikibu circulated chapters of The Tale of Genji on hand-copied paper scrolls, while her rival Sei Shōnagon had earlier written The Pillow Book for Empress Teishi. Their manuscripts captured courtly aesthetics, seasonal rituals, and the precarious economic lives of provincial governors' daughters inside a fiercely status-conscious aristocracy.",
    ],
    watchFor: [
      "Murasaki Shikibu's diary records that Emperor Ichijō had The Tale of Genji read aloud to him and remarked on its author's mastery of the official chronicles.",
      "Fujiwara no Michinaga's power rested less on battlefield command than on marrying four daughters to emperors and controlling private tax-free estates (shōen).",
    ],
    arcs: [
      {
        id: "arc-heian-song-books",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Mingzhou / Ningbo (Song)", [121.55, 29.87]],
        to: ["Hakata & Heian-kyō", [135.76, 35.01]],
        label: "Song Printed Books & Buddhist Monks",
        summary:
          "Japanese monks and Chinese merchant junks carried printed sutras, Tang poetry collections, and ceramics to Kyushu and Kyoto.",
      },
      {
        id: "arc-heian-shoen-rice",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Inland Sea & Provincial Shōen", [133.9, 34.4]],
        to: ["Heian-kyō Palaces", [135.76, 35.01]],
        label: "Provincial Estate Tax & Paper Flows",
        summary:
          "Rice, silk, dyes, and mulberry paper flowed from private provincial estates to sustain Kyoto's court nobles and monasteries.",
      },
    ],
    beacons: [
      {
        id: "b-heian-kyoto-1008",
        title: "Heian-kyō & Murasaki Shikibu",
        placeLabel: "Kyoto, Japan",
        hook: "Empress Shōshi's literary court where Murasaki Shikibu and Sei Shōnagon transformed kana prose.",
        lenses: ["voices", "beliefs", "craft", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Emperor Ichijō",
        role: "66th Emperor of Japan",
        reignLabel: "r. 986–1011 CE",
        startYear: 986,
        endYear: 1011,
        blurb:
          "His double-empress court fostered the rival literary salons of Empress Teishi and Empress Shōshi.",
      },
      {
        name: "Fujiwara no Michinaga",
        role: "Court Regent & Patriarch",
        reignLabel: "fl. 995–1028 CE",
        startYear: 995,
        endYear: 1028,
        highlight: true,
        blurb:
          "Dominated Heian politics through imperial marriages and patronized Murasaki Shikibu's service to his daughter Shōshi.",
      },
      {
        name: "Empress Shōshi",
        role: "Imperial Consort & Dowager",
        reignLabel: "fl. 1000–1026 CE",
        startYear: 1000,
        endYear: 1026,
        edgeKind: "parent",
        blurb:
          "Assembled the premier literary salon in Kyoto, employing Murasaki Shikibu, Izumi Shikibu, and Akazome Emon.",
      },
    ],
    contemporaries: [
      {
        name: "Rajaraja Chola I",
        role: "Chola Emperor",
        place: "Thanjavur, South India",
        region: "south-asia",
        birthYear: 947,
        deathYear: 1014,
        blurb:
          "Completed the Brihadisvara granite temple in 1010 while Murasaki Shikibu drafted Genji in Kyoto.",
      },
      {
        name: "Ibn Sina (Avicenna)",
        role: "Physician & Philosopher",
        place: "Bukhara / Rayy",
        region: "central-asia-steppe",
        birthYear: 980,
        deathYear: 1037,
        blurb:
          "Drafted medical and philosophical treatises across Iran and Central Asia during the same decades.",
      },
      {
        name: "Basil II",
        role: "Byzantine Emperor",
        place: "Constantinople",
        region: "europe",
        birthYear: 958,
        deathYear: 1025,
        blurb:
          "Expanded Byzantine frontiers in the Balkans and Caucasus at the height of Heian court peace.",
      },
    ],
    entities: [
      {
        slug: "murasaki-shikibu",
        qid: "Q81731",
        wpTitle: "Murasaki Shikibu",
        kind: "person",
        facet: "voices",
        name: "Murasaki Shikibu",
        subtitle: "Heian novelist, poet, and lady-in-waiting",
        dateLabel: "c. 973–1014 CE",
        shortBlurb:
          "Author of The Tale of Genji and a candid court diary written in Empress Shōshi's household.",
        longBlurb:
          "Daughter of a provincial governor and Chinese scholar, Murasaki Shikibu learned Classical Chinese alongside kana poetry before entering court around 1005.",
        coords: [135.76, 35.01],
        facts: [
          ["Court", "Empress Shōshi's salon"],
          ["Works", "The Tale of Genji & Diary"],
        ],
        relatedSlugs: ["tale-of-genji", "sei-shonagon"],
      },
      {
        slug: "tale-of-genji",
        qid: "Q8269",
        wpTitle: "The Tale of Genji",
        kind: "work",
        facet: "craft",
        name: "The Tale of Genji",
        subtitle: "54-chapter psychological court narrative",
        dateLabel: "c. 1008 CE",
        shortBlurb:
          "Long-form kana narrative following courtly ambition, grief, and impermanence across three generations.",
        longBlurb:
          "Circulated chapter by chapter in manuscript bundles, Genji wove nearly eight hundred waka poems into subtle portraits of aristocratic women and men.",
        coords: [135.76, 35.01],
        facts: [
          ["Length", "54 chapters"],
          ["Script", "Japanese kana & kanji"],
        ],
        relatedSlugs: ["murasaki-shikibu", "sei-shonagon"],
      },
      {
        slug: "sei-shonagon",
        qid: "Q231603",
        wpTitle: "Sei Shōnagon",
        kind: "person",
        facet: "voices",
        name: "Sei Shōnagon",
        subtitle: "Court essayist and author of The Pillow Book",
        dateLabel: "c. 966–1017 CE",
        shortBlurb:
          "Lady-in-waiting to Empress Teishi whose sharp lists and sketches defined Japanese zuihitsu prose.",
        longBlurb:
          "Her Pillow Book recorded seasonal details, palace gossip, and caustic observations about courtiers, monks, and lovers.",
        coords: [135.76, 35.01],
        facts: [
          ["Work", "The Pillow Book (Makura no Sōshi)"],
          ["Patron", "Empress Teishi"],
        ],
        relatedSlugs: ["murasaki-shikibu", "tale-of-genji"],
      },
    ],
  },
  {
    slug: "kaifeng-song-1080",
    kind: "place",
    title: "Northern Song Kaifeng, Printing & Paper Money (1080 CE)",
    subtitle:
      "A million-person canal metropolis, ceramic movable type, magnetic compasses, and coal-fired ironworks",
    eraLabel: "Northern Song Dynasty · 1040–1127 CE",
    focalYear: 1080,
    yearSpan: [1040, 1127],
    region: "east-asia",
    coords: [114.31, 34.8],
    zoom: 4.3,
    primaryQid: "Q208471",
    wpTitle: "Kaifeng",
    headline:
      "In eleventh-century Kaifeng, night markets, coal-smelted iron, paper currency, and movable type reshaped urban life.",
    paragraphs: [
      "Fed by grain barges climbing the Bian Canal from the fertile Yangtze delta, Northern Song Kaifeng (Bianjing) broke the Tang walled-ward curfew system and grew into an open commercial city of roughly one million residents. Teahouses, restaurants, theaters, and bookshops operated past midnight while state monopolies issued printed jiaozi paper notes and minted billions of bronze cash coins.",
      "Song workshops and scholar-officials pushed technology on multiple fronts at once. The artisan Bi Sheng devised ceramic movable type in the 1040s, polymath Shen Kuo described the magnetic needle compass, true north, and fossilized bamboo in his Dream Pool Essays, and coal-fueled blast furnaces in Hebei and Henan produced tens of thousands of tons of iron annually.",
    ],
    watchFor: [
      "Unlike Tang Chang'an's locked market wards, Kaifeng's shops lined bridges and streets open all night, later immortalized in Zhang Zeduan's scroll.",
      "Northern Song prosperity coexisted with acute military vulnerability to Liao and Jin cavalry on the treeless northern plain, ending in Kaifeng's 1127 capture.",
    ],
    arcs: [
      {
        id: "arc-kaifeng-bian-canal",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Hangzhou & Yangtze Delta", [120.15, 30.28]],
        to: ["Kaifeng (Bian Canal)", [114.31, 34.8]],
        label: "Grand Canal Rice, Silk & Paper Artery",
        summary:
          "Thousands of state and private barges carried southern rice, tea, and printed books north to feed Kaifeng.",
      },
      {
        id: "arc-kaifeng-quanzhou-maritime",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Quanzhou & Guangzhou", [118.67, 24.87]],
        to: ["Southeast Asia & Indian Ocean", [103.85, 1.29]],
        label: "Compass-Guided Song Junk Trade",
        summary:
          "Magnetic compasses, watertight bulkheads, and celadon kilns turned Song maritime trade into a major fiscal pillar.",
      },
    ],
    beacons: [
      {
        id: "b-kaifeng-song-1080",
        title: "Northern Song Kaifeng",
        placeLabel: "Kaifeng, China",
        hook: "Night markets, paper money, coal-smelted iron, Shen Kuo's compass, and Bi Sheng's movable type.",
        lenses: ["routes", "craft", "peoples", "shocks"],
      },
    ],
    rulers: [
      {
        name: "Emperor Renzong of Song",
        role: "Fourth Song Emperor",
        reignLabel: "r. 1022–1063 CE",
        startYear: 1022,
        endYear: 1063,
        blurb:
          "Reigned during the state takeover of jiaozi paper currency, Bi Sheng's movable type, and gunpowder formula printing.",
      },
      {
        name: "Emperor Shenzong of Song",
        role: "Sixth Song Emperor",
        reignLabel: "r. 1067–1085 CE",
        startYear: 1067,
        endYear: 1085,
        highlight: true,
        blurb:
          "Backed Wang Anshi's ambitious fiscal New Policies and employed Shen Kuo in finance, surveying, and diplomacy.",
      },
      {
        name: "Emperor Huizong of Song",
        role: "Eighth Song Emperor",
        reignLabel: "r. 1100–1126 CE",
        startYear: 1100,
        endYear: 1126,
        blurb:
          "Painter, calligrapher, and patron whose reign ended when Jurchen Jin armies besieged and took Kaifeng in 1127.",
      },
    ],
    contemporaries: [
      {
        name: "Omar Khayyam",
        role: "Mathematician & Astronomer",
        place: "Isfahan / Nishapur",
        region: "west-asia-north-africa",
        birthYear: 1048,
        deathYear: 1131,
        blurb:
          "Reformed the Seljuk solar calendar and solved cubic equations while Shen Kuo calibrated Song astronomy.",
      },
      {
        name: "William the Conqueror",
        role: "King of England",
        place: "London / Rouen",
        region: "europe",
        birthYear: 1028,
        deathYear: 1087,
        blurb:
          "Ordered the Domesday survey in 1086 for an England smaller in population than a few Song prefectures.",
      },
      {
        name: "Kyansittha",
        role: "King of Bagan",
        place: "Bagan, Myanmar",
        region: "southeast-asia-oceania",
        birthYear: 1030,
        deathYear: 1112,
        blurb:
          "Sent diplomatic missions toward Song China while building brick monasteries along the Irrawaddy.",
      },
    ],
    entities: [
      {
        slug: "song-kaifeng-metropolis",
        qid: "Q7462",
        wpTitle: "Song dynasty",
        kind: "event",
        facet: "exchange",
        name: "Song Dynasty Commercial Revolution",
        subtitle: "Paper money, coal ironworks, and examination governance",
        dateLabel: "960–1279 CE",
        shortBlurb:
          "Era of unprecedented urbanization, woodblock printing, maritime trade, and civil-service recruitment.",
        longBlurb:
          "Northern and Southern Song administrations relied on indirect commercial taxes, printed classics, and maritime customs rather than landed aristocratic quotas alone.",
        coords: [114.31, 34.8],
        facts: [
          ["Capital (Northern)", "Bianjing (Kaifeng)"],
          ["Innovations", "Paper currency, compass, gunpowder"],
        ],
        relatedSlugs: ["shen-kuo", "bi-sheng"],
      },
      {
        slug: "shen-kuo",
        qid: "Q270085",
        wpTitle: "Shen Kuo",
        kind: "person",
        facet: "craft",
        name: "Shen Kuo",
        subtitle: "Song statesman, astronomer, and encyclopedist",
        dateLabel: "1031–1095 CE",
        shortBlurb:
          "Wrote Dream Pool Essays, documenting magnetic declination, geomorphology, and Bi Sheng's movable type.",
        longBlurb:
          "Serving as finance commissioner, hydraulic inspector, and envoy to the Liao court, Shen Kuo recorded empirical observations spanning optics, fossils, and cartography.",
        coords: [119.45, 32.2],
        facts: [
          ["Masterwork", "Dream Pool Essays (1088)"],
          ["Key discovery", "Magnetic declination & true north"],
        ],
        relatedSlugs: ["bi-sheng", "song-kaifeng-metropolis"],
      },
      {
        slug: "bi-sheng",
        qid: "Q200662",
        wpTitle: "Bi Sheng",
        kind: "person",
        facet: "craft",
        name: "Bi Sheng",
        subtitle: "Inventor of ceramic movable type",
        dateLabel: "c. 990–1051 CE",
        shortBlurb:
          "Commoner artisan who fired individual clay characters and locked them onto iron printing plates with pine resin.",
        longBlurb:
          "Known solely through Shen Kuo's detailed eyewitness account, Bi Sheng's movable-type method anticipated later wooden and metal typesetting across East Asia.",
        coords: [114.31, 34.8],
        facts: [
          ["Invention", "Baked-clay movable type (c. 1041–1048)"],
          ["Source", "Recorded by Shen Kuo"],
        ],
        relatedSlugs: ["shen-kuo", "song-kaifeng-metropolis"],
      },
    ],
  },
  {
    slug: "bagan-irrawaddy-1100",
    kind: "place",
    title: "Bagan, Brick Stupas & the Four-Script Pillar (1100 CE)",
    subtitle:
      "Over two thousand brick temples, dry-zone irrigation canals, and the multilingual Myazedi stone pillar",
    eraLabel: "Pagan Kingdom · 1044–1287 CE",
    focalYear: 1100,
    yearSpan: [1044, 1287],
    region: "southeast-asia-oceania",
    coords: [94.86, 21.17],
    zoom: 4.5,
    primaryQid: "Q29317",
    wpTitle: "Bagan",
    headline:
      "On Upper Burma's arid plain, kings and donors raised thousands of brick temples backed by irrigated rice granaries.",
    paragraphs: [
      "Standing at a broad bend of the Irrawaddy River, Bagan (Pagan) unified Upper Burma's dry-zone chiefdoms and Lower Burma's Mon ports into the first kingdom spanning the Irrawaddy basin. Royal and monastic patronage drew on irrigated rice districts such as Kyaukse and Minbu, channeling land grants and labor donations into more than two thousand surviving brick stupas and vaulted temples.",
      "Under King Kyansittha, Bagan sat at a crossroads of Theravada Buddhist exchange linking Sri Lanka, Bengal, and mainland Southeast Asia. In 1113, his son Prince Yazakumar erected the four-sided Myazedi stone inscription recording the same dedication in Pali, Mon, Pyu, and Old Burmese—preserving the earliest dated Burmese script alongside the key that later unlocked the lost Pyu language.",
    ],
    watchFor: [
      "Unlike Angkor's sandstone monuments, Bagan's architects mastered true brick arches and vaults that let wide interior corridors frame colossal Buddha images.",
      "Tax-exempt monastic land endowments grew so vast over two centuries that they gradually eroded the crown's revenue base even before Mongol invasions struck.",
    ],
    arcs: [
      {
        id: "arc-bagan-lanka-sangha",
        kind: "pilgrimage",
        lenses: ["beliefs", "routes"],
        from: ["Bagan (Irrawaddy)", [94.86, 21.17]],
        to: ["Polonnaruwa, Sri Lanka", [81.0, 7.94]],
        label: "Theravada Pali & Relics Exchange",
        summary:
          "Monks, Pali Tipitaka manuscripts, and sacred relics crossed the Bay of Bengal between Bagan and Polonnaruwa.",
      },
      {
        id: "arc-bagan-bodhgaya-repair",
        kind: "pilgrimage",
        lenses: ["beliefs", "craft"],
        from: ["Bagan", [94.86, 21.17]],
        to: ["Bodh Gaya, Bihar", [84.99, 24.69]],
        label: "Kyansittha's Bodh Gaya Mission",
        summary:
          "Kyansittha dispatched envoys and funds overland to repair the Mahabodhi Temple in eastern India.",
      },
    ],
    beacons: [
      {
        id: "b-bagan-irrawaddy-1100",
        title: "Bagan & the Myazedi Pillar",
        placeLabel: "Bagan, Myanmar",
        hook: "Thousands of vaulted brick temples and a four-language pillar in Pali, Mon, Pyu, and Burmese.",
        lenses: ["beliefs", "craft", "peoples", "routes"],
      },
    ],
    rulers: [
      {
        name: "Anawrahta",
        role: "Founder of the Pagan Empire",
        reignLabel: "r. 1044–1077 CE",
        startYear: 1044,
        endYear: 1077,
        blurb:
          "Unified Upper and Lower Burma, expanded Kyaukse canal irrigation, and championed Theravada Buddhism.",
      },
      {
        name: "Kyansittha",
        role: "King of Bagan",
        reignLabel: "r. 1084–1112 CE",
        startYear: 1084,
        endYear: 1112,
        qid: "Q887132",
        highlight: true,
        blurb:
          "Built the Ananda Temple, patronized Mon and Burmese culture, and funded repairs at Bodh Gaya.",
      },
      {
        name: "Alaungsithu",
        role: "King of Bagan",
        reignLabel: "r. 1112–1167 CE",
        startYear: 1112,
        endYear: 1167,
        blurb:
          "Standardized weights and measures across the Irrawaddy realm and constructed Thatbyinnyu Temple.",
      },
    ],
    contemporaries: [
      {
        name: "Suryavarman II",
        role: "Khmer King",
        place: "Angkor, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1090,
        deathYear: 1150,
        blurb:
          "Began building Angkor Wat in sandstone shortly after Kyansittha completed Bagan's brick Ananda Temple.",
      },
      {
        name: "Vijayabahu I",
        role: "King of Polonnaruwa",
        place: "Polonnaruwa, Sri Lanka",
        region: "south-asia",
        birthYear: 1039,
        deathYear: 1110,
        blurb:
          "Restored Sri Lankan Buddhist ordination lineages with direct monastic assistance from Bagan.",
      },
      {
        name: "Anna Komnene",
        role: "Byzantine Princess & Historian",
        place: "Constantinople",
        region: "europe",
        birthYear: 1083,
        deathYear: 1153,
        blurb:
          "Chronicled Mediterranean crusades and imperial court politics during Bagan's temple-building peak.",
      },
    ],
    entities: [
      {
        slug: "pagan-irrawaddy-kingdom",
        qid: "Q888574",
        wpTitle: "Pagan Kingdom",
        kind: "event",
        facet: "beliefs",
        name: "Pagan Kingdom",
        subtitle: "First Burmese state spanning the Irrawaddy basin",
        dateLabel: "849–1297 CE",
        shortBlurb:
          "Consolidated Upper Burma's irrigated core with coastal Mon ports and Theravada monasticism.",
        longBlurb:
          "Over two and a half centuries, Bagan's kings and lay donors endowed thousands of brick monuments whose stone inscriptions still anchor Burmese economic history.",
        coords: [94.86, 21.17],
        facts: [
          ["Capital", "Bagan (Pagan)"],
          ["Granary", "Kyaukse & Minbu canals"],
        ],
        relatedSlugs: ["kyansittha", "myazedi-inscription"],
      },
      {
        slug: "kyansittha",
        qid: "Q887132",
        wpTitle: "Kyansittha",
        kind: "person",
        facet: "rulers",
        name: "King Kyansittha",
        subtitle: "Builder of the Ananda Temple",
        dateLabel: "r. 1084–1112 CE",
        shortBlurb:
          "General turned monarch who reconciled Pyu, Mon, and Burmese elites and forged ties with India and China.",
        longBlurb:
          "Kyansittha's Mon-language inscriptions and cross-shaped Ananda Temple express a cosmopolitan royal ideology rooted in Theravada ethics.",
        coords: [94.86, 21.17],
        facts: [
          ["Monument", "Ananda Temple (c. 1105)"],
          ["Diplomacy", "Envoys to Song China & Bodh Gaya"],
        ],
        relatedSlugs: ["pagan-irrawaddy-kingdom", "myazedi-inscription"],
      },
      {
        slug: "myazedi-inscription",
        qid: "Q494132",
        wpTitle: "Myazedi inscription",
        kind: "work",
        facet: "voices",
        name: "Myazedi Quadrilingual Inscription",
        subtitle: "1113 CE stone pillar in Pali, Mon, Pyu, and Burmese",
        dateLabel: "1113 CE",
        shortBlurb:
          "Four-faced stone pillar carved by Prince Yazakumar that served as Burma's Rosetta Stone for Pyu.",
        longBlurb:
          "Recording a filial gift of villages and a golden Buddha image for the dying Kyansittha, the pillar preserves the earliest securely dated Old Burmese prose.",
        coords: [94.86, 21.17],
        facts: [
          ["Scripts", "Burmese, Mon, Pyu, Pali"],
          ["Sponsor", "Prince Yazakumar"],
        ],
        relatedSlugs: ["kyansittha", "pagan-irrawaddy-kingdom"],
      },
    ],
  },
  {
    slug: "goryeo-ganghwa-1234",
    kind: "place",
    title: "Goryeo, Metal Movable Type & the Tripitaka (1234 CE)",
    subtitle:
      "Island resistance against Mongol armies, 81,258 carved birch printing blocks, and bronze cast type",
    eraLabel: "Goryeo Dynasty · 1231–1270 CE",
    focalYear: 1234,
    yearSpan: [1231, 1270],
    region: "east-asia",
    coords: [126.49, 37.75],
    zoom: 4.7,
    primaryQid: "Q28208",
    wpTitle: "Goryeo",
    headline:
      "Besieged on Ganghwa Island during Mongol invasions, Goryeo printers cast metal movable type and carved 81,258 scripture woodblocks.",
    paragraphs: [
      "When Mongol armies invaded the Korean peninsula in 1231 and burned the original imperial printing blocks at Buinsa temple, the Goryeo military regime moved King Gojong and the court across a narrow tidal strait to Ganghwa Island. Behind coastal mudflats that cavalry could not cross, the state waged nearly three decades of asymmetric defense while mobilizing craftsmen on an astonishing scale.",
      "In 1234, minister Yi Gyubo recorded that the court printed twenty-eight copies of the fifty-volume Prescribed Ritual Texts of the Past and Present using cast metal movable type—more than two centuries before Gutenberg's press in Mainz. Simultaneously, state workshops carved the 81,258 salt-boiled birch blocks of the Tripitaka Koreana, an error-free Buddhist canon that survives intact at Haeinsa temple.",
    ],
    watchFor: [
      "While the 1234 Ganghwa metal-type edition itself is lost, the 1377 Goryeo Buddhist anthology Jikji survives in Paris as the world's oldest extant book printed with metal movable type.",
      "Every single one of the 81,258 Tripitaka Koreana woodblocks was soaked in seawater, boiled in salt water, and seasoned for years to prevent warping.",
    ],
    arcs: [
      {
        id: "arc-goryeo-mongol-invasions",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Karakorum & Liaodong", [123.43, 41.8]],
        to: ["Kaesong & Ganghwa Island", [126.49, 37.75]],
        label: "Mongol Campaigns & Island Standoff",
        summary:
          "Six Mongol campaigns devastated mainland Korea while Goryeo's court held out on Ganghwa Island until 1270.",
      },
      {
        id: "arc-goryeo-haeinsa-canon",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Ganghwa & Namhae Carvers", [126.49, 37.75]],
        to: ["Haeinsa Temple, Gayasan", [128.1, 35.8]],
        label: "Tripitaka Koreana & Metal-Type Printing",
        summary:
          "Over 52 million carved characters and bronze cast type preserved Goryeo statecraft and Buddhist scholarship.",
      },
    ],
    beacons: [
      {
        id: "b-goryeo-ganghwa-1234",
        title: "Goryeo Metal Type & Tripitaka",
        placeLabel: "Ganghwa Island, Korea",
        hook: "World's earliest recorded metal movable type and 81,258 carved Tripitaka woodblocks forged during siege.",
        lenses: ["craft", "beliefs", "shocks", "peoples"],
      },
    ],
    rulers: [
      {
        name: "King Gojong of Goryeo",
        role: "23rd Monarch of Goryeo",
        reignLabel: "r. 1213–1259 CE",
        startYear: 1213,
        endYear: 1259,
        highlight: true,
        blurb:
          "Reigned from exile on Ganghwa Island during the Mongol wars while overseeing the Tripitaka Koreana project.",
      },
      {
        name: "Choe U",
        role: "Military Dictator of Goryeo",
        reignLabel: "r. 1219–1249 CE",
        startYear: 1219,
        endYear: 1249,
        edgeKind: "predecessor",
        blurb:
          "Ordered the relocation to Ganghwa Island and sponsored both metal movable-type printing and the Tripitaka.",
      },
      {
        name: "King Wonjong of Goryeo",
        role: "24th Monarch of Goryeo",
        reignLabel: "r. 1260–1274 CE",
        startYear: 1260,
        endYear: 1274,
        blurb:
          "Negotiated peace with Kublai Khan and returned the Goryeo capital from Ganghwa Island back to Kaesong.",
      },
    ],
    contemporaries: [
      {
        name: "Ögedei Khan",
        role: "Second Great Khan of the Mongol Empire",
        place: "Karakorum, Mongolia",
        region: "central-asia-steppe",
        birthYear: 1186,
        deathYear: 1241,
        blurb:
          "Authorized the Mongol campaigns against both Jin China and Goryeo Korea in the 1230s.",
      },
      {
        name: "Sundiata Keita",
        role: "Founder of the Mali Empire",
        place: "Niani, West Africa",
        region: "africa",
        birthYear: 1217,
        deathYear: 1255,
        blurb:
          "Unified Mandinka polities around 1235 in the exact years Goryeo printers cast bronze type.",
      },
      {
        name: "Frederick II",
        role: "Holy Roman Emperor",
        place: "Palermo, Sicily",
        region: "europe",
        birthYear: 1194,
        deathYear: 1250,
        blurb:
          "Patronized Arabic-to-Latin translations in Sicily while Korean workshops carved the Tripitaka.",
      },
    ],
    entities: [
      {
        slug: "tripitaka-koreana",
        qid: "Q138733",
        wpTitle: "Tripitaka Koreana",
        kind: "work",
        facet: "beliefs",
        name: "Tripitaka Koreana",
        subtitle: "81,258 carved woodblocks of the Buddhist canon",
        dateLabel: "1236–1251 CE",
        shortBlurb:
          "Complete Chinese-script Buddhist canon carved into salt-treated birch blocks, still preserved at Haeinsa.",
        longBlurb:
          "Produced over sixteen years as a spiritual plea against invasion, the blocks show remarkable uniformity and virtually zero carving errors across fifty-two million characters.",
        coords: [128.1, 35.8],
        facts: [
          ["Blocks", "81,258 double-sided woodblocks"],
          ["Repository", "Haeinsa Temple, South Korea"],
        ],
        relatedSlugs: ["jikji-metal-type"],
      },
      {
        slug: "jikji-metal-type",
        qid: "Q494611",
        wpTitle: "Jikji",
        kind: "work",
        facet: "craft",
        name: "Jikji (Metal Movable-Type Edition)",
        subtitle: "Oldest surviving book printed with movable metal type",
        dateLabel: "1377 CE",
        shortBlurb:
          "Zen Buddhist anthology printed at Heungdeok Temple in Cheongju seventy-eight years before Gutenberg's Bible.",
        longBlurb:
          "Continuing the bronze-casting print tradition documented on Ganghwa Island in 1234, Jikji's surviving second volume confirms Goryeo's pioneering foundry-type technology.",
        coords: [127.47, 36.64],
        facts: [
          ["Printed at", "Heungdeok Temple, Cheongju"],
          ["Technology", "Cast bronze movable type"],
        ],
        relatedSlugs: ["tripitaka-koreana"],
      },
    ],
  },
  {
    slug: "majapahit-trowulan-1365",
    kind: "place",
    title: "Majapahit Trowulan & the Archipelago Spice Web (1365 CE)",
    subtitle:
      "Red-brick canal capital, Moluccan clove routes, Gajah Mada's oath, and the Nagarakretagama palm-leaf chronicle",
    eraLabel: "Majapahit Empire · 1293–1400 CE",
    focalYear: 1365,
    yearSpan: [1293, 1400],
    region: "southeast-asia-oceania",
    coords: [112.38, -7.56],
    zoom: 4.3,
    primaryQid: "Q49326",
    wpTitle: "Majapahit",
    headline:
      "From the brick-walled canal city of Trowulan, Majapahit traded Javanese rice for Maluku cloves across a sprawling maritime mandala.",
    paragraphs: [
      "Founded in 1293 after Raden Wijaya outmaneuvered a Kublai Khan Mongol expeditionary fleet in East Java, Majapahit grew into maritime Southeast Asia's widest thalassocracy. Its capital at Trowulan spanned roughly one hundred square kilometers of brick gateways, stepped bathing pools, reservoirs, terracotta workshops, and merchant quarters fed by the Brantas River.",
      "Under Queen Tribhuwana and her son King Hayam Wuruk, prime minister Gajah Mada swore the Palapa oath to bind archipelago ports from Sumatra to the Maluku spice islands into a tributary web. In 1365, the court poet Mpu Prapanca finished the Old Javanese Nagarakretagama on palm leaves, listing nearly a hundred vassal polities alongside merchant delegations from India, Champa, China, and Siam.",
    ],
    watchFor: [
      "Majapahit's commercial currency was not gold alone but imported Chinese copper cash (kepeng), which villagers used for everyday market tolls and taxes.",
      "The 1365 Nagarakretagama survived to modern times via a single palm-leaf manuscript rescued from a Balinese palace library in 1894.",
    ],
    arcs: [
      {
        id: "arc-majapahit-maluku-cloves",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Trowulan & Tuban (Java)", [112.38, -7.56]],
        to: ["Ternate & Banda (Maluku)", [127.38, 0.79]],
        label: "Java Rice for Maluku Cloves & Nutmeg",
        summary:
          "Javanese jong ships carried surplus rice and Indian textiles eastward to exchange for cloves and nutmeg.",
      },
      {
        id: "arc-majapahit-melaka-china",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Majapahit Ports", [112.75, -7.25]],
        to: ["Palembang & Quanzhou", [118.67, 24.87]],
        label: "Copper Cash & Maritime Mandala",
        summary:
          "Chinese copper coins, ceramics, and diplomatic missions tied East Java to Sumatra, the Malay Peninsula, and Fujian.",
      },
    ],
    beacons: [
      {
        id: "b-majapahit-trowulan-1365",
        title: "Majapahit Trowulan",
        placeLabel: "Trowulan, East Java, Indonesia",
        hook: "Brick canal metropolis linking Brantas rice terraces, Chinese copper coins, and Maluku cloves.",
        lenses: ["routes", "peoples", "beliefs", "craft"],
      },
    ],
    rulers: [
      {
        name: "Raden Wijaya",
        role: "Founder of Majapahit",
        reignLabel: "r. 1293–1309 CE",
        startYear: 1293,
        endYear: 1309,
        blurb:
          "Allied briefly with invading Mongol troops to defeat Kediri, then drove the Mongol fleet back to sea.",
      },
      {
        name: "Tribhuwana Wijayatunggadewi",
        role: "Queen Regnant of Majapahit",
        reignLabel: "r. 1328–1350 CE",
        startYear: 1328,
        endYear: 1350,
        blurb:
          "Appointed Gajah Mada as prime minister and initiated Majapahit's major archipelago expansion.",
      },
      {
        name: "Hayam Wuruk",
        role: "Maharaja of Majapahit",
        reignLabel: "r. 1350–1389 CE",
        startYear: 1350,
        endYear: 1389,
        highlight: true,
        blurb:
          "Presided over Majapahit's golden age recorded in Mpu Prapanca's 1365 Nagarakretagama.",
      },
    ],
    contemporaries: [
      {
        name: "Ibn Battuta",
        role: "Moroccan Jurist & Traveler",
        place: "Fez / Pasai",
        region: "west-asia-north-africa",
        birthYear: 1304,
        deathYear: 1369,
        blurb:
          "Sailed through Sumatran and Javanese waters in the 1340s and described gigantic Southeast Asian junks.",
      },
      {
        name: "Zhu Yuanzhang (Hongwu)",
        role: "Founder of the Ming Dynasty",
        place: "Nanjing, China",
        region: "east-asia",
        birthYear: 1328,
        deathYear: 1398,
        blurb: "Exchanged embassies with Majapahit immediately after founding Ming China in 1368.",
      },
      {
        name: "Bukka Raya I",
        role: "Emperor of Vijayanagara",
        place: "Hampi, South India",
        region: "south-asia",
        birthYear: 1300,
        deathYear: 1377,
        blurb:
          "Consolidated South India's Vijayanagara realm while Majapahit's coastal ports traded with Coromandel merchants.",
      },
    ],
    entities: [
      {
        slug: "trowulan-capital",
        qid: "Q962410",
        wpTitle: "Trowulan",
        kind: "work",
        facet: "craft",
        name: "Trowulan Brick Metropolis",
        subtitle: "Canal-gridded capital of Majapahit",
        dateLabel: "1293–c. 1500 CE",
        shortBlurb:
          "Vast archaeological landscape of red-brick gateways, reservoirs, canals, and terracotta artisan quarters.",
        longBlurb:
          "Unlike isolated stone temple complexes, Trowulan preserves an entire urban hydraulic layout with artificial lakes like Segaran and dense residential wards.",
        coords: [112.38, -7.56],
        facts: [
          ["Region", "Mojokerto, East Java"],
          ["Architecture", "Carved red brick & terracotta"],
        ],
        relatedSlugs: ["gajah-mada", "nagarakretagama"],
      },
      {
        slug: "gajah-mada",
        qid: "Q49329",
        wpTitle: "Gajah Mada",
        kind: "person",
        facet: "rulers",
        name: "Gajah Mada",
        subtitle: "Mahapatih (Prime Minister) of Majapahit",
        dateLabel: "c. 1290–1364 CE",
        shortBlurb:
          "Royal bodyguard who rose to prime minister and swore the Palapa oath to unite Nusantara.",
        longBlurb:
          "Serving under Queen Tribhuwana and King Hayam Wuruk, Gajah Mada codified court law and directed campaigns across Bali and maritime trade corridors.",
        coords: [112.38, -7.56],
        facts: [
          ["Office", "Mahapatih (1334–1364)"],
          ["Famous vow", "Sumpah Palapa"],
        ],
        relatedSlugs: ["trowulan-capital", "nagarakretagama"],
      },
      {
        slug: "nagarakretagama",
        qid: "Q49335",
        wpTitle: "Nagarakretagama",
        kind: "work",
        facet: "voices",
        name: "Nagarakretagama (Desawarnana)",
        subtitle: "1365 Old Javanese palm-leaf court chronicle",
        dateLabel: "1365 CE",
        shortBlurb:
          "Poetic eulogy by Mpu Prapanca mapping Trowulan's layout, royal tours, and nearly a hundred maritime tributaries.",
        longBlurb:
          "Written in kakawin verse, the text documents Shiva-Buddha court syncretism, tax officials, and foreign traders visiting Hayam Wuruk's court.",
        coords: [112.38, -7.56],
        facts: [
          ["Author", "Mpu Prapanca"],
          ["Medium", "Lontar palm-leaf manuscript"],
        ],
        relatedSlugs: ["trowulan-capital", "gajah-mada"],
      },
    ],
  },
  {
    slug: "potosi-manila-1580",
    kind: "place",
    title: "Potosí, Manila Galleons & Global Silver (1580 CE)",
    subtitle:
      "Cerro Rico's mita mines, mercury amalgamation, trans-Pacific galleons, and Ming China's Single Whip silver tax",
    eraLabel: "First Global Monetary Circuit · 1545–1620 CE",
    focalYear: 1580,
    yearSpan: [1545, 1620],
    region: "americas",
    coords: [-65.75, -19.58],
    zoom: 3.4,
    primaryQid: "Q35045",
    wpTitle: "Potosí",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["potosi-manila-1580"],
    headline:
      "Silver torn from Bolivia's Cerro Rico crossed the Pacific to Manila and rewrote tax systems in Ming China and Europe.",
    paragraphs: [
      "Perched more than four thousand meters above sea level in the Andes, Potosí exploded into a boomtown of over a hundred thousand people after silver veins were tapped in Cerro Rico in 1545. When rich surface ores thinned, Viceroy Francisco de Toledo combined mercury hauled from Huancavelica with a coerced Indigenous labor draft—the mita—adapted from Inca rotational service, extracting silver at brutal human and ecological cost.",
      "Meanwhile, Ming China's Single Whip tax reforms consolidated land and labor levies into silver payments, turning East Asia into the world's ultimate silver sink. Starting with Manila's founding in 1571, Spanish galleons sailed annually from Acapulco carrying Andean and Mexican pesos to Manila, where Fujianese merchants exchanged raw silk, porcelain, and lacquers—closing the first truly planetary trade loop.",
    ],
    watchFor: [
      "Spanish pieces of eight minted at Potosí circulated so widely in East Asia and the Atlantic that they became the direct ancestor of the US dollar.",
      "Mercury amalgamation multiplied Potosí's output after 1572, while poisoning miners and Andean watersheds from Huancavelica to Pilcomayo.",
    ],
    arcs: [
      {
        id: "arc-potosi-acapulco-manila",
        kind: "finance",
        lenses: ["routes", "shocks"],
        from: ["Potosí & Acapulco", [-99.89, 16.86]],
        to: ["Manila & Zhangzhou", [120.98, 14.6]],
        yearSpan: [1565, 1620],
        label: "Manila Galleon Silver-for-Silk Axis",
        summary:
          "Annual trans-Pacific galleons exchanged Andean and Mexican silver pesos for Chinese silk and Jingdezhen porcelain.",
      },
      {
        id: "arc-potosi-seville-flota",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["Potosí & Callao", [-65.75, -19.58]],
        to: ["Seville & Antwerp", [-5.98, 37.39]],
        label: "Atlantic Treasure Fleet & Price Revolution",
        summary:
          "Silver fleets financed Habsburg wars and fueled monetary inflation across Europe and the Ottoman Mediterranean.",
      },
      {
        id: "arc-huancavelica-potosi-mercury",
        kind: "craft",
        lenses: ["shocks", "craft"],
        from: ["Huancavelica Mercury Mines", [-74.97, -12.79]],
        to: ["Potosí Silver Mills", [-65.75, -19.58]],
        label: "Andean Mercury & Coerced Mita Circuit",
        summary:
          "Llama trains carried liquid mercury over 1,200 kilometers of mountain roads to refine Potosí silver ore.",
      },
    ],
    beacons: [
      {
        id: "b-potosi-manila-1580",
        title: "Potosí & the Manila Silver Circuit",
        placeLabel: "Potosí, Bolivia",
        hook: "Andean silver, coerced mita labor, Pacific galleons, and Ming China's Single Whip tax.",
        lenses: ["routes", "shocks", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Francisco de Toledo",
        role: "Viceroy of Peru",
        reignLabel: "r. 1569–1581 CE",
        startYear: 1569,
        endYear: 1581,
        highlight: true,
        blurb:
          "Instituted the colonial mita draft and mercury amalgamation mills that quadrupled Potosí's silver output.",
      },
      {
        name: "Zhang Juzheng",
        role: "Grand Secretary of Ming China",
        reignLabel: "r. 1572–1582 CE",
        startYear: 1572,
        endYear: 1582,
        edgeKind: "predecessor",
        blurb:
          "Rolled out the Single Whip tax reform empire-wide, anchoring Ming public finance to imported silver.",
      },
      {
        name: "Philip II of Spain",
        role: "King of Spain & Portugal",
        reignLabel: "r. 1556–1598 CE",
        startYear: 1556,
        endYear: 1598,
        blurb:
          "Presided over the Habsburg empire linking Potosí mines, Acapulco ports, and Manila's galleon trade.",
      },
    ],
    contemporaries: [
      {
        name: "Akbar",
        role: "Mughal Emperor",
        place: "Fatehpur Sikri, India",
        region: "south-asia",
        birthYear: 1542,
        deathYear: 1605,
        blurb:
          "Monetized Mughal land taxes in silver rupees fed partly by New World bullion flowing through the Indian Ocean.",
      },
      {
        name: "Oda Nobunaga",
        role: "Japanese Warlord",
        place: "Azuchi, Japan",
        region: "east-asia",
        birthYear: 1534,
        deathYear: 1582,
        blurb:
          "Drew on Iwami Ginzan silver mines—the other major supplier of Ming China's silver economy.",
      },
      {
        name: "Elizabeth I",
        role: "Queen of England",
        place: "London, England",
        region: "europe",
        birthYear: 1533,
        deathYear: 1603,
        blurb:
          "Authorized privateers like Francis Drake to raid Spanish Pacific silver shipments bound for Panama.",
      },
    ],
    entities: [
      {
        slug: "cerro-rico-potosi",
        qid: "Q1055970",
        wpTitle: "Cerro Rico",
        kind: "artifact",
        facet: "earth",
        name: "Cerro Rico (Rich Mountain)",
        subtitle: "Andean silver mountain overlooking Potosí",
        dateLabel: "Mined from 1545 CE",
        shortBlurb:
          "Volcanic dome riddled with thousands of colonial shafts that supplied much of the world's early modern silver.",
        longBlurb:
          "Rising to 4,824 meters, Cerro Rico enriched Seville and Ming workshops while exhausting generations of Quechua and Aymara mita laborers.",
        coords: [-65.75, -19.62],
        facts: [
          ["Elevation", "4,824 meters"],
          ["Labor system", "Colonial mita & minga miners"],
        ],
        relatedSlugs: ["manila-galleon-route", "single-whip-reform"],
      },
      {
        slug: "manila-galleon-route",
        qid: "Q683846",
        wpTitle: "Manila galleon",
        kind: "event",
        facet: "exchange",
        name: "Manila–Acapulco Galleon Trade",
        subtitle: "250-year trans-Pacific silver and silk bridge",
        dateLabel: "1565–1815 CE",
        shortBlurb:
          "Annual Spanish treasure ships connecting the Americas directly to East Asian markets via Manila.",
        longBlurb:
          "Pioneered by Andrés de Urdaneta's 1565 north-Pacific return route (tornaviaje), the galleons bound Mexico, Peru, the Philippines, and Fujian into a single market.",
        coords: [120.98, 14.6],
        facts: [
          ["Termini", "Manila & Acapulco"],
          ["Core swap", "American silver for Chinese silk"],
        ],
        relatedSlugs: ["cerro-rico-potosi", "single-whip-reform"],
      },
      {
        slug: "single-whip-reform",
        qid: "Q139932",
        wpTitle: "Single whip law",
        kind: "work",
        facet: "rulers",
        name: "Ming Single Whip Law",
        subtitle: "Fiscal reform commuting labor and grain taxes into silver",
        dateLabel: "1530s–1581 CE",
        shortBlurb:
          "Ming Dynasty tax consolidation that turned China into the primary engine of global silver demand.",
        longBlurb:
          "Simplified dozens of local corvée and in-kind levies into a single silver assessment, pulling bullion from both Japan and Potosí across the oceans.",
        coords: [116.4, 39.9],
        facts: [
          ["Architect", "Zhang Juzheng (1581 expansion)"],
          ["Currency", "Unminted silver ingots (sycee) & pesos"],
        ],
        relatedSlugs: ["cerro-rico-potosi", "manila-galleon-route"],
      },
    ],
  },
  {
    slug: "tambora-1815",
    kind: "year",
    hostPolitySlug: "dutch-east-indies",
    title: "Mount Tambora & the Year Without a Summer (1815–1816)",
    subtitle:
      "The largest volcanic eruption in recorded history, stratospheric sulfates, global famine, and Frankenstein",
    eraLabel: "Global Volcanic Climate Shock · 1815–1817 CE",
    focalYear: 1815,
    yearSpan: [1815, 1817],
    region: "southeast-asia-oceania",
    coords: [118.0, -8.25],
    zoom: 3.3,
    primaryQid: "Q3591483",
    wpTitle: "1815 eruption of Mount Tambora",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["tambora-1815"],
    headline:
      "When Mount Tambora blew its summit off in April 1815, stratospheric sulfate aerosols chilled the entire Northern Hemisphere.",
    paragraphs: [
      "On April 10, 1815, Mount Tambora on the Indonesian island of Sumbawa erupted in a VEI-7 paroxysm heard more than two thousand kilometers away in Sumatra. Pyroclastic flows and ash wiped out the local Tambora kingdom and language overnight, collapsing a four-thousand-meter volcano into a deep caldera and killing tens of thousands across Sumbawa, Lombok, and Bali through blast, tsunami, and crop destruction.",
      "Over the next year, tens of millions of tons of sulfur dioxide veiled the stratosphere, dimming sunlight and disrupting the Asian monsoon and North Atlantic weather systems. In 1816—the 'Year Without a Summer'—June snow fell in New England, Yunnan suffered multi-year rice failure, Europe faced its worst nineteenth-century subsistence crisis, and rain-trapped writers beside Lake Geneva began composing Frankenstein and The Vampyre.",
    ],
    watchFor: [
      "Nobody in 1816 Europe or North America knew that an Indonesian volcano had caused their June frosts; climate scientists only connected the dots a century later.",
      "Crop failures and famine migration after Tambora accelerated westward settlement in the United States, sparked oat-shortage experiments like Karl Drais's early bicycle, and coincided with Bengal's 1817 cholera pandemic.",
    ],
    arcs: [
      {
        id: "arc-tambora-stratosphere-europe",
        kind: "ecology",
        lenses: ["shocks", "voices"],
        from: ["Mount Tambora, Sumbawa", [118.0, -8.25]],
        to: ["Lake Geneva & Western Europe", [6.14, 46.2]],
        label: "Stratospheric Aerosol Veil (1815–1816)",
        summary:
          "Volcanic sulfates circled the globe, triggering torrential European rains, failed grain harvests, and Mary Shelley's Geneva summer.",
      },
      {
        id: "arc-tambora-yunnan-famine",
        kind: "ecology",
        lenses: ["shocks", "routes"],
        from: ["Mount Tambora", [118.0, -8.25]],
        to: ["Yunnan & New England", [102.71, 25.04]],
        label: "Monsoon Disruption & Yunnan Rice Collapse",
        summary:
          "Three cold summers devastated Yunnan rice harvests and drove farmers toward cash-crop opium cultivation.",
      },
    ],
    beacons: [
      {
        id: "b-tambora-1815",
        title: "Mount Tambora & 1816 Climate Shock",
        placeLabel: "Sumbawa, Indonesia",
        hook: "A VEI-7 Indonesian eruption erased a kingdom and plunged 1816 into global famine and June snow.",
        lenses: ["shocks", "voices", "routes"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Stamford Raffles",
        role: "Lieutenant-Governor of Java",
        place: "Batavia, Java",
        region: "southeast-asia-oceania",
        birthYear: 1781,
        deathYear: 1826,
        blurb:
          "Heard Tambora's booms 1,260 kilometers away in Java and dispatched investigators who recorded the disaster.",
      },
      {
        name: "Jiaqing Emperor",
        role: "Qing Emperor of China",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1760,
        deathYear: 1820,
        blurb:
          "Confronted severe famines across Yunnan and southern China as post-Tambora cold anomalies ruined grain yields.",
      },
      {
        name: "Simón Bolívar",
        role: "South American Independence Leader",
        place: "Kingston / Haiti",
        region: "americas",
        birthYear: 1783,
        deathYear: 1830,
        blurb:
          "Wrote the Jamaica Letter in 1815 and regrouped in Haiti during the same global crisis years.",
      },
    ],
    entities: [
      {
        slug: "mount-tambora-volcano",
        qid: "Q168714",
        wpTitle: "Mount Tambora",
        kind: "artifact",
        facet: "earth",
        name: "Mount Tambora Caldera",
        subtitle: "Active stratovolcano on Sumbawa Island",
        dateLabel: "Erupted April 1815",
        shortBlurb:
          "Lost more than a kilometer of summit height in 1815, burying the local Tambora settlement beneath pumice.",
        longBlurb:
          "Archaeological excavations since 2004 have uncovered carbonized timber houses, bronzeware, and ceramics preserved under meters of volcanic ash.",
        coords: [118.0, -8.25],
        facts: [
          ["Magnitude", "VEI 7 (largest in recorded history)"],
          ["Island", "Sumbawa, Indonesia"],
        ],
        relatedSlugs: ["year-without-summer-1816", "mary-shelley"],
      },
      {
        slug: "year-without-summer-1816",
        qid: "Q209625",
        wpTitle: "Year Without a Summer",
        kind: "event",
        facet: "earth",
        name: "The Year Without a Summer (1816)",
        subtitle: "Global volcanic winter and harvest crisis",
        dateLabel: "1816 CE",
        shortBlurb:
          "Severe Northern Hemisphere cooling caused June snow in New England, European food riots, and Asian famine.",
        longBlurb:
          "Combined with the Dalton solar minimum, Tambora's aerosols dropped average global temperatures and triggered the worst subsistence crisis of nineteenth-century Europe.",
        coords: [6.14, 46.2],
        facts: [
          ["Trigger", "Mount Tambora sulfate veil"],
          ["Impacts", "Famine across Europe, Yunnan & North America"],
        ],
        relatedSlugs: ["mount-tambora-volcano", "mary-shelley"],
      },
      {
        slug: "mary-shelley",
        qid: "Q47152",
        wpTitle: "Mary Shelley",
        kind: "person",
        facet: "voices",
        name: "Mary Shelley",
        subtitle: "Novelist who drafted Frankenstein during 1816's dark summer",
        dateLabel: "1797–1851 CE",
        shortBlurb:
          "Trapped indoors by incessant rain at Villa Diodati near Geneva, she invented modern science fiction.",
        longBlurb:
          "At eighteen, Mary Wollstonecraft Godwin joined Percy Shelley and Lord Byron in a ghost-story contest sparked by the bleak, storm-ridden summer of 1816.",
        coords: [6.18, 46.22],
        facts: [
          ["Novel", "Frankenstein (1818)"],
          ["Setting of genesis", "Villa Diodati, Lake Geneva (1816)"],
        ],
        relatedSlugs: ["year-without-summer-1816", "mount-tambora-volcano"],
      },
    ],
  },
  {
    slug: "suez-telegraph-1869",
    kind: "place",
    title: "The Suez Canal & Submarine Telegraph Web (1869 CE)",
    subtitle:
      "Egyptian corvée labor, steamship shortcuts from London to Bombay, undersea cables, and imperial debt",
    eraLabel: "Age of Steam & Telegraph · 1859–1875 CE",
    focalYear: 1869,
    yearSpan: [1859, 1875],
    region: "west-asia-north-africa",
    coords: [32.34, 30.58],
    zoom: 4.1,
    primaryQid: "Q899",
    wpTitle: "Suez Canal",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["suez-telegraph-1869"],
    headline:
      "Opening the Suez Canal and laying Red Sea telegraph cables compressed the voyage between Europe and Asia from months to weeks—and messages to minutes.",
    paragraphs: [
      "Cut across 164 kilometers of desert, lagoons, and Bitter Lakes between Port Said and Suez, the Suez Canal opened in November 1869 under Khedive Isma'il Pasha and French promoter Ferdinand de Lesseps. In its earliest years tens of thousands of conscripted Egyptian peasants dug by hand before mechanized steam dredgers replaced corvée labor under British and Ottoman diplomatic pressure.",
      "Paired with gutta-percha-insulated submarine telegraph cables completed from Britain to Bombay in 1870, the canal rewired global commerce around coal-burning steamships that could no longer be outrun by Cape-route sailing clippers. Yet the lavish loans raised to build the canal and modernize Egypt bankrupted Cairo's treasury, enabling Britain to buy the Khedive's canal shares in 1875 and occupy Egypt in 1882.",
    ],
    watchFor: [
      "Sailing ships struggled with the Red Sea's narrow, opposing winds, so the Suez Canal handed a decisive advantage to steamships over sail.",
      "Submarine telegraph cables depended on gutta-percha sap harvested from Southeast Asian rainforests—an ecological bottleneck hidden inside Victorian communications.",
    ],
    arcs: [
      {
        id: "arc-suez-bombay-steam",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Port Said & Suez", [32.34, 30.58]],
        to: ["Aden & Bombay", [72.87, 19.07]],
        label: "Suez–Bombay Steam & Cable Spine",
        summary:
          "Cut the London–Bombay maritime distance by over 7,000 kilometers while Red Sea cables linked commodity prices in real time.",
      },
      {
        id: "arc-suez-london-debt",
        kind: "finance",
        lenses: ["peoples", "shocks"],
        from: ["Cairo & Alexandria", [31.23, 30.04]],
        to: ["Paris & London Bond Markets", [-0.12, 51.5]],
        label: "Sovereign Debt & Canal Shareholding",
        summary:
          "European bondholders and Britain's 1875 share purchase turned Egypt's infrastructure boom into foreign financial control.",
      },
    ],
    beacons: [
      {
        id: "b-suez-telegraph-1869",
        title: "Suez Canal & Red Sea Cables",
        placeLabel: "Suez & Ismailia, Egypt",
        hook: "Steamships, Egyptian labor, gutta-percha undersea cables, and the debt trap that reshaped imperial geopolitics.",
        lenses: ["routes", "craft", "shocks", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Sa'id of Egypt",
        role: "Wali of Egypt and Sudan",
        reignLabel: "r. 1854–1863 CE",
        startYear: 1854,
        endYear: 1863,
        blurb:
          "Granted Ferdinand de Lesseps the original Suez Canal concessions and committed Egyptian labor and capital.",
      },
      {
        name: "Isma'il Pasha",
        role: "Khedive of Egypt",
        reignLabel: "r. 1863–1879 CE",
        startYear: 1863,
        endYear: 1879,
        highlight: true,
        blurb:
          "Hosted the glittering 1869 canal inauguration before mounting sovereign debt forced the sale of Egypt's canal shares.",
      },
    ],
    contemporaries: [
      {
        name: "Emperor Meiji",
        role: "Emperor of Japan",
        place: "Tokyo, Japan",
        region: "east-asia",
        birthYear: 1852,
        deathYear: 1912,
        blurb:
          "Launched Japan's railway and telegraph modernization just as the Suez Canal brought European steamships closer to East Asia.",
      },
      {
        name: "Dadabhai Naoroji",
        role: "Indian Economist & Politician",
        place: "Bombay / London",
        region: "south-asia",
        birthYear: 1825,
        deathYear: 1917,
        blurb:
          "Analyzed Britain's fiscal drain of wealth from India precisely as Suez and cables tightened imperial integration.",
      },
      {
        name: "Frederick Douglass",
        role: "Abolitionist & Statesman",
        place: "Rochester / Washington",
        region: "americas",
        birthYear: 1818,
        deathYear: 1895,
        blurb:
          "Campaigned for Reconstruction civil rights in the year the Suez Canal and US Transcontinental Railroad both opened.",
      },
    ],
    entities: [
      {
        slug: "suez-canal-waterway",
        qid: "Q899",
        wpTitle: "Suez Canal",
        kind: "work",
        facet: "exchange",
        name: "Suez Canal",
        subtitle: "Sea-level shipping channel linking Mediterranean and Red Sea",
        dateLabel: "Opened 17 November 1869",
        shortBlurb:
          "164-kilometer artificial waterway built across the Isthmus of Suez without locks.",
        longBlurb:
          "Constructed by the Suez Canal Company using Egyptian peasant conscripts and later steam dredgers, the canal reshaped global shipping lanes and Middle Eastern politics.",
        coords: [32.34, 30.58],
        facts: [
          ["Length (1869)", "164 kilometers"],
          ["Opening", "17 November 1869"],
        ],
        relatedSlugs: ["submarine-telegraph-cable", "ferdinand-de-lesseps"],
      },
      {
        slug: "submarine-telegraph-cable",
        qid: "Q506572",
        wpTitle: "Submarine communications cable",
        kind: "artifact",
        facet: "craft",
        name: "Submarine Telegraph Cable Network",
        subtitle: "Gutta-percha insulated copper lines across ocean floors",
        dateLabel: "1850s–1870s CE",
        shortBlurb:
          "Undersea cables through the Red Sea and Atlantic cut intercontinental communication from weeks to minutes.",
        longBlurb:
          "Completed to Bombay in 1870 and Australia in 1871, the British-centered cable web synchronized global commodity markets, naval orders, and wire-service news.",
        coords: [45.03, 12.78],
        facts: [
          ["Insulation", "Malayan gutta-percha latex"],
          ["Bombay link", "Completed June 1870"],
        ],
        relatedSlugs: ["suez-canal-waterway", "ferdinand-de-lesseps"],
      },
      {
        slug: "ferdinand-de-lesseps",
        qid: "Q209169",
        wpTitle: "Ferdinand de Lesseps",
        kind: "person",
        facet: "rulers",
        name: "Ferdinand de Lesseps",
        subtitle: "French diplomat and Suez Canal Company promoter",
        dateLabel: "1805–1894 CE",
        shortBlurb:
          "Organized international financing and diplomatic backing for the Suez Canal before failing in Panama.",
        longBlurb:
          "Leveraging his personal ties to Sa'id Pasha, de Lesseps overcame British objections to build Suez, though his later attempt at a sea-level Panama canal collapsed in scandal.",
        coords: [32.27, 30.59],
        facts: [
          ["Company", "Compagnie universelle du canal maritime de Suez"],
          ["Later venture", "Failed French Panama Canal (1880s)"],
        ],
        relatedSlugs: ["suez-canal-waterway", "submarine-telegraph-cable"],
      },
    ],
  },
  {
    slug: "bretton-woods-1945",
    kind: "year",
    hostPolitySlug: "united-states-of-america",
    title: "Bretton Woods & the Dollar Monetary Order (1944–1945)",
    subtitle:
      "Forty-four Allied delegations, Keynes vs. Harry Dexter White, the IMF and World Bank, and gold-pegged currencies",
    eraLabel: "Postwar Economic Architecture · 1944–1947 CE",
    focalYear: 1945,
    yearSpan: [1944, 1947],
    region: "americas",
    coords: [-71.44, 44.26],
    zoom: 3.4,
    primaryQid: "Q1194052",
    wpTitle: "Bretton Woods Conference",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["bretton-woods-1945"],
    headline:
      "At a New Hampshire mountain hotel in July 1944, forty-four delegations built the IMF, the World Bank, and a dollar-centered financial order.",
    paragraphs: [
      "As Allied armies advanced in July 1944, 730 delegates from forty-four nations gathered at the Mount Washington Hotel in Bretton Woods, New Hampshire, determined never to repeat the competitive devaluations, tariff walls, and bank failures of the 1930s Great Depression. Two contrasting blueprints dominated the committee rooms: British economist John Maynard Keynes proposed an impartial international clearing union and a neutral reserve unit called the bancor, while US Treasury official Harry Dexter White pushed a fund anchored directly to the US dollar convertible to gold at thirty-five dollars an ounce.",
      "Holding the bulk of the world's gold reserves and intact industrial capacity, the United States prevailed. The accords created the International Monetary Fund and the International Bank for Reconstruction and Development, though delegates from Latin America, China, and still-colonized India pressed hard for development lending and sterling-balance recognition—setting the stage for decades of North–South monetary debate.",
    ],
    watchFor: [
      "Keynes argued that creditor nations running chronic surpluses should face adjustment pressure alongside debtors—a safeguard White stripped out.",
      "The Bretton Woods dollar-gold peg anchored postwar trade for twenty-seven years until the United States ended gold convertibility in August 1971.",
    ],
    arcs: [
      {
        id: "arc-bretton-london-dollar",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["Bretton Woods & Washington", [-71.44, 44.26]],
        to: ["London & Western Europe", [-0.12, 51.5]],
        label: "Dollar-Gold Peg & Postwar Reconstruction",
        summary:
          "Replaced sterling's fractured empire with a gold-convertible US dollar and IMF balance-of-payments lending.",
      },
      {
        id: "arc-bretton-south-development",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Bretton Woods, New Hampshire", [-71.44, 44.26]],
        to: ["New Delhi & Mexico City", [77.21, 28.61]],
        label: "Development Mandates & Global South Pushback",
        summary:
          "Indian, Chinese, and Latin American delegates fought to place economic development alongside European reconstruction in the World Bank charter.",
      },
    ],
    beacons: [
      {
        id: "b-bretton-woods-1945",
        title: "Bretton Woods Monetary Accords",
        placeLabel: "Bretton Woods, New Hampshire",
        hook: "Keynes's bancor vs. White's dollar-gold system, and the birth of the IMF and World Bank.",
        lenses: ["routes", "peoples", "voices", "shocks"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "John Maynard Keynes",
        role: "Head of the British Delegation",
        reignLabel: "fl. 1944–1946 CE",
        startYear: 1944,
        endYear: 1946,
        qid: "Q9317",
        highlight: true,
        blurb:
          "Proposed the International Clearing Union and bancor before chairing the World Bank drafting commission.",
      },
      {
        name: "Harry Dexter White",
        role: "Chief US Treasury Negotiator",
        reignLabel: "fl. 1944–1946 CE",
        startYear: 1944,
        endYear: 1946,
        qid: "Q918520",
        edgeKind: "predecessor",
        blurb:
          "Drafted the stabilization fund blueprint that anchored the IMF to the US dollar and gold convertibility.",
      },
      {
        name: "Chintaman Dwarkanath Deshmukh",
        role: "Governor of the Reserve Bank of India",
        reignLabel: "fl. 1944 CE",
        startYear: 1944,
        endYear: 1944,
        edgeKind: "predecessor",
        blurb:
          "Pressed Britain and the United States at Bretton Woods over India's wartime sterling balances and voting quotas.",
      },
    ],
    contemporaries: [
      {
        name: "Jawaharlal Nehru",
        role: "Indian Nationalist Leader",
        place: "Ahmadnagar Fort / Delhi",
        region: "south-asia",
        birthYear: 1889,
        deathYear: 1964,
        blurb:
          "Wrote The Discovery of India in prison in 1944 as Indian officials negotiated postwar monetary rules in New Hampshire.",
      },
      {
        name: "Kwame Nkrumah",
        role: "Pan-Africanist Organizer",
        place: "London / Manchester",
        region: "africa",
        birthYear: 1909,
        deathYear: 1972,
        blurb:
          "Helped organize the 1945 Fifth Pan-African Congress demanding independence for colonies largely absent from Bretton Woods.",
      },
      {
        name: "Ho Chi Minh",
        role: "Vietnamese Revolutionary Leader",
        place: "Hanoi, Vietnam",
        region: "southeast-asia-oceania",
        birthYear: 1890,
        deathYear: 1969,
        blurb:
          "Proclaimed Vietnamese independence in September 1945 just months before the Bretton Woods institutions opened.",
      },
    ],
    entities: [
      {
        slug: "john-maynard-keynes",
        qid: "Q9317",
        wpTitle: "John Maynard Keynes",
        kind: "person",
        facet: "voices",
        name: "John Maynard Keynes",
        subtitle: "British economist and architect of macroeconomic policy",
        dateLabel: "1883–1946 CE",
        shortBlurb:
          "Led Britain's Bretton Woods team and championed a balanced global clearing union to prevent deflationary slumps.",
        longBlurb:
          "Author of The General Theory, Keynes worked under failing health at Bretton Woods to reconcile Britain's wartime debts with an open postwar trading order.",
        coords: [-0.12, 51.5],
        facts: [
          ["Proposal", "International Clearing Union & bancor"],
          ["Role", "Chair of World Bank Commission"],
        ],
        relatedSlugs: ["harry-dexter-white"],
      },
      {
        slug: "harry-dexter-white",
        qid: "Q918520",
        wpTitle: "Harry Dexter White",
        kind: "person",
        facet: "rulers",
        name: "Harry Dexter White",
        subtitle: "US Treasury economist and co-architect of the IMF",
        dateLabel: "1892–1948 CE",
        shortBlurb:
          "Shaped the IMF's quota structure and dollar-gold anchor, later becoming the first US Executive Director.",
        longBlurb:
          "A senior aide to Treasury Secretary Henry Morgenthau, White steered Bretton Woods toward dollar supremacy before facing Cold War espionage allegations in 1948.",
        coords: [-77.03, 38.89],
        facts: [
          ["Office", "Assistant Secretary of the US Treasury"],
          ["Legacy", "IMF Stabilization Fund architecture"],
        ],
        relatedSlugs: ["john-maynard-keynes"],
      },
    ],
  },
];

export const EXPANSION_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "caral-supe-2600bce": {
    "uruk-indus-2100bce":
      "Compare Caral's pre-ceramic Andean pyramids with contemporary Bronze Age urbanization in Sumer and the Indus.",
    "tiwanaku-wari-750":
      "Follow Andean sunken plazas and knotted-cord accounting three millennia forward into the high altiplano.",
  },
  "meroe-kush-25bce": {
    "hatshepsut-punt-1470bce":
      "Trace Nile and Red Sea corridors linking Egypt, Nubia, and Punt fifteen centuries earlier.",
    "aksum-red-sea-350":
      "See how highland Aksum eclipsed Meroë as Northeast Africa's dominant Red Sea power four centuries later.",
  },
  "samanid-bukhara-950": {
    "baghdad-house-of-wisdom-830":
      "Follow Abbasid Arabic science eastward into Samanid Bukhara's bilingual Persian-Arabic libraries.",
    "samarkand-herat-1445":
      "Revisit Transoxiana five centuries later when Timurid Samarkand and Herat renewed Persianate scholarship.",
  },
  "heian-kyoto-1008": {
    "kaifeng-song-1080":
      "Cross the East China Sea to Northern Song Kaifeng, whose printed books and ceramics reached Heian Kyoto.",
    "meiji-tokyo-1871":
      "Jump forward to the 1871 Meiji transformation that moved Japan's capital away from ancient Kyoto.",
  },
  "kaifeng-song-1080": {
    "heian-kyoto-1008":
      "Compare Song urban print culture with aristocratic kana manuscript salons in Heian Kyoto.",
    "goryeo-ganghwa-1234":
      "See how Goryeo printers extended Bi Sheng's clay movable type into cast bronze type under Mongol siege.",
  },
  "bagan-irrawaddy-1100": {
    "angkor-khmer-1190":
      "Compare Bagan's brick Theravada stupas on the Irrawaddy with Angkor's sandstone hydraulic empire.",
    "nalanda-gupta-420":
      "Trace the eastern Indian Buddhist monasteries that inspired Bagan's repairs at Bodh Gaya.",
  },
  "goryeo-ganghwa-1234": {
    "karakorum-pax-mongolica-1254":
      "Visit the Mongol steppe capital that waged six campaigns against Goryeo before incorporating Korea.",
    "kaifeng-song-1080":
      "Compare Goryeo cast-metal movable type with Bi Sheng's eleventh-century clay type in Northern Song China.",
  },
  "majapahit-trowulan-1365": {
    "srivijaya-chola-1025":
      "See how Majapahit inherited and widened the maritime spice network once centered on Srivijaya in Sumatra.",
    "angkor-khmer-1190":
      "Compare Java's archipelago rice-and-clove mandala with mainland Southeast Asia's hydraulic capital at Angkor.",
  },
  "potosi-manila-1580": {
    "cusco-andes-1532":
      "See how Spanish viceroys repurposed the Inca mita labor draft to mine Cerro Rico's silver veins.",
    "indian-ocean-1607":
      "Follow American silver onward as it reshaped Asian maritime trade and European company rivalries.",
  },
  "tambora-1815": {
    "majapahit-trowulan-1365":
      "Return to the Indonesian archipelago four centuries earlier before Tambora erased Sumbawa's local kingdom.",
    "world-1918-influenza":
      "Compare 1815–1816's global volcanic famine with another planetary shock a century later.",
  },
  "suez-telegraph-1869": {
    "meiji-tokyo-1871":
      "See how the Suez steamship and telegraph network accelerated Japan's 1871 Iwakura Mission to the West.",
    "cairo-mamluk-1450":
      "Compare nineteenth-century Suez shipping and debt with Egypt's medieval Mamluk Red Sea spice monopoly.",
  },
  "bretton-woods-1945": {
    "bandung-decolonization-1955":
      "See how newly independent Asian and African states responded a decade after Bretton Woods.",
    "world-1918-influenza":
      "Trace the interwar monetary collapse between 1918 and 1944 that Bretton Woods delegates sought to prevent.",
  },
};

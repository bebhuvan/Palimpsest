import type { Dossier, MuseumArtifact } from "@palimpsest/schema";
import { collectSources, type makeMediaHelper, optMedia } from "../../seed-sources.ts";
import { attachMuseumArtifact } from "./s3-dossiers.ts";

type MediaFn = ReturnType<typeof makeMediaHelper>;

async function buildUrukIndusDossier(m: MediaFn): Promise<Dossier> {
  const [imgUr, imgMohenjo, imgDancingGirl, imgUrNammu, imgMap] = await Promise.all([
    m("File:Ur-Nassiriyah.jpg", "Great Ziggurat of Ur in southern Mesopotamia"),
    m("File:Mohenjodaro Sindh.jpeg", "Brick ruins of Mohenjo-daro in Sindh"),
    m("File:Dancing Girl of Mohenjo-daro.jpg", "Bronze Dancing Girl statuette from Mohenjo-daro"),
    m("File:Ur-Nammu (name).jpg", "Cuneiform inscription naming King Ur-Nammu"),
    m("File:Moyen Orient 3mil aC.svg", "Bronze Age Near East and Gulf trade corridor map"),
  ]);

  return {
    schemaVersion: 1,
    slug: "uruk-indus-2100bce",
    kind: "place",
    title: "Ur, Dilmun & Mohenjo-daro: The Bronze Age Sea Lane (2100 BCE)",
    subtitle:
      "Sumerian cuneiform shipping ledgers, Dilmun island brokers, and Indus carnelian across the Persian Gulf and Arabian Sea",
    eraLabel: "Bronze Age · 2150–2000 BCE",
    focalYear: -2100,
    yearSpan: [-2150, -2000],
    region: "west-asia-north-africa",
    coords: [46.103, 30.963],
    zoom: 3.6,
    historianIntro: {
      headline:
        "Two thousand years before Rome, ships loaded with Indus carnelian, ivory, and Omani copper cleared customs at Ur under Ur-Nammu's dynasty.",
      paragraphs: [
        "Walk the Euphrates harbor quays of Ur around 2100 BCE and the myth of isolated river-valley civilizations vanishes immediately. Sumerian temple tablets excavated from Ur III archives record captains returning from Dilmun (modern Bahrain), Magan (Oman), and Meluhha (the Indus Valley) carrying copper ingots, black diorite, teakwood, lapis lazuli, and etched carnelian beads paid for in Mesopotamian textiles and barley.",
        "Across the Arabian Sea in Sindh, Mohenjo-daro and Harappa engineered standardized chert weights, covered brick street drainage, and steatite stamp seals whose motifs even appear in Persian Gulf entrepôts—proving Bronze Age West and South Asia shared an interlocking maritime economy.",
      ],
      watchFor: [
        "Dilmun merchants in Bahrain acted as neutral middlemen, stamping shipments with circular seals distinct from both Sumerian cylinders and square Indus seals.",
        "Ur-Nammu's ziggurat construction and cuneiform law code relied on imported timber and copper arriving up the Persian Gulf.",
      ],
      citations: ["wpUrIndus", "cliopatria", "modelski"],
    },
    connections: [
      {
        id: "arc-ur-dilmun-meluhha-2100bce",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Ur Harbor (Euphrates)", coords: [46.103, 30.963] },
        to: { name: "Mohenjo-daro & Lothal (Meluhha)", coords: [68.139, 27.329] },
        yearSpan: [-2150, -2000],
        label: "Ur–Dilmun–Meluhha Bronze Age Maritime Lane",
        summary:
          "Merchant boats coasted past Dilmun and Magan carrying Indus carnelian, tin, ivory, and timber westward to Sumerian temples.",
        dossierSlug: "dilmun-magan-gulf-2100bce",
        citations: ["wpUrIndus"],
      },
      {
        id: "arc-magan-ur-copper",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Magan Copper Mines (Oman)", coords: [56.7, 24.3] },
        to: { name: "Ur III State Foundries", coords: [46.103, 30.963] },
        yearSpan: [-2150, -2000],
        label: "Magan Copper & Diorite Supply",
        summary:
          "Cuneiform receipts itemize tons of Omani copper smelted for bronze tools and statues across Lagash and Ur.",
        dossierSlug: "dilmun-magan-gulf-2100bce",
        citations: ["wpUrIndus"],
      },
      {
        id: "arc-dilmun-weights-script",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: { name: "Mohenjo-daro", coords: [68.139, 27.329] },
        to: { name: "Dilmun (Bahrain)", coords: [50.55, 26.22] },
        yearSpan: [-2150, -2000],
        label: "Standardized Chert Weights & Stamp Seals",
        summary:
          "Indus cubical weights and script-bearing steatite seals traveled into Gulf clearinghouses alongside bilingual translators.",
        citations: ["wpUrIndus", "wdSpine"],
      },
    ],
    dynastyTree: [
      {
        id: "ur3-urnammu",
        name: "Ur-Nammu",
        role: "Founder of the Third Dynasty of Ur",
        reignLabel: "r. c. 2112–2095 BCE",
        startYear: -2112,
        endYear: -2095,
        parentIds: [],
        edgeKind: "parent",
        highlight: true,
        entitySlug: "ur-nammu",
        qid: "Q297417",
        ...optMedia("portrait", imgUrNammu),
        blurb:
          "Restored southern Mesopotamian canal networks, raised the Ziggurat of Ur, and issued the earliest known legal code.",
        citations: ["wpUrIndus", "wdSpine"],
      },
      {
        id: "ur3-shulgi",
        name: "Shulgi of Ur",
        role: "King of Sumer and Akkad",
        reignLabel: "r. c. 2094–2047 BCE",
        startYear: -2094,
        endYear: -2047,
        parentIds: ["ur3-urnammu"],
        edgeKind: "parent",
        blurb:
          "Expanded cuneiform scribal academies, standardized royal weights and calendar months, and fortified trade corridors.",
        citations: ["wpUrIndus", "wdSpine"],
      },
      {
        id: "ur3-ibbishin",
        name: "Ibbi-Sin",
        role: "Last King of Ur III",
        reignLabel: "r. c. 2028–2004 BCE",
        startYear: -2028,
        endYear: -2004,
        parentIds: ["ur3-shulgi"],
        edgeKind: "parent",
        blurb:
          "Faced grain shortages and Elamite-Amorite pressures that fragmented Ur's state-backed Dilmun expeditions.",
        citations: ["wpUrIndus"],
      },
    ],
    contemporaries: [
      {
        id: "c-urnammu-2100bce",
        name: "Ur-Nammu",
        role: "Sumerian Sovereign & Lawgiver",
        place: "Ur, Mesopotamia",
        region: "west-asia-north-africa",
        birthYear: -2140,
        deathYear: -2095,
        entitySlug: "ur-nammu",
        qid: "Q297417",
        ...optMedia("portrait", imgUrNammu),
        blurb:
          "Rebuilt Ur's port temples and revived Gulf sailing toward Magan and Meluhha after Gutian disruption.",
        citations: ["wpUrIndus", "wdSpine"],
      },
      {
        id: "c-gudea-2100bce",
        name: "Gudea of Lagash",
        role: "Ensi Ruler & Temple Builder",
        place: "Girsu / Lagash",
        region: "west-asia-north-africa",
        birthYear: -2144,
        deathYear: -2124,
        blurb:
          "Imported Magan diorite, Lebanese cedar, and Meluhhan wood recorded in his famous Sumerian cylinder hymns.",
        citations: ["wpUrIndus"],
      },
      {
        id: "c-shulgi-2100bce",
        name: "Shulgi",
        role: "Ur III Sovereign",
        place: "Ur & Nippur",
        region: "west-asia-north-africa",
        birthYear: -2120,
        deathYear: -2047,
        blurb:
          "Reorganized Sumerian state archives and courier stations while maritime trade pulsed through Dilmun.",
        citations: ["wpUrIndus"],
      },
      {
        id: "c-mentuhotep2-2100bce",
        name: "Mentuhotep II",
        role: "Pharaoh of Middle Kingdom Egypt",
        place: "Thebes, Nile Valley",
        region: "west-asia-north-africa",
        birthYear: -2080,
        deathYear: -2010,
        blurb:
          "Reunified Upper and Lower Egypt around 2055 BCE as Indus brick cities and Ur III scribes flourished further east.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-ur-ziggurat",
        kind: "artifact",
        facet: "beliefs",
        name: "Great Ziggurat of Ur & Temple Archives",
        subtitle: "Mudbrick stepped sanctuary of Nanna",
        dateLabel: "c. 2100 BCE",
        region: "west-asia-north-africa",
        coords: [46.103, 30.963],
        shortBlurb:
          "Baked-brick stepped monument anchoring Ur's administrative precinct and merchant tablet archives.",
        longBlurb:
          "Thousands of surviving cuneiform tablets from Ur III temple workshops document wool rations, Dilmun copper shipments, and harbor taxes.",
        ...optMedia("media", imgUr),
        citations: ["wpUrIndus"],
      },
      {
        id: "e-mohenjo-daro-grid",
        kind: "artifact",
        facet: "craft",
        name: "Mohenjo-daro Planned Streets & Great Bath",
        subtitle: "Baked-brick urban hydraulics in Sindh",
        dateLabel: "c. 2500–1900 BCE",
        region: "south-asia",
        coords: [68.139, 27.329],
        shortBlurb:
          "Grid avenues, private wells, and corbelled brick drains built for tens of thousands of Indus residents.",
        longBlurb:
          "Mohenjo-daro reveals sophisticated municipal craft rather than royal palaces, matching standardized weights across dozens of Indus towns.",
        ...optMedia("media", imgMohenjo),
        entitySlug: "mohenjo-daro",
        qid: "Q5725",
        citations: ["wpUrIndus", "modelski"],
      },
      {
        id: "e-dancing-girl-indus",
        kind: "artifact",
        facet: "craft",
        name: "Bronze Dancing Girl & Lost-Wax Casting",
        subtitle: "Indus copper-alloy metallurgy",
        dateLabel: "c. 2300–1750 BCE",
        region: "south-asia",
        coords: [68.139, 27.329],
        shortBlurb:
          "Ten-centimeter lost-wax bronze figure proving early South Asian mastery of fine alloy sculpture.",
        longBlurb:
          "Excavated at Mohenjo-daro, the poised bangle-wearing bronze figure exemplifies the artisanal guilds supplying Indus and Gulf networks.",
        ...optMedia("media", imgDancingGirl),
        citations: ["wpUrIndus"],
      },
      {
        id: "e-dilmun-crossroads",
        kind: "artifact",
        facet: "exchange",
        name: "Dilmun & Lower Sea Maritime Crossroads",
        subtitle: "Persian Gulf clearinghouse for Magan and Meluhha",
        dateLabel: "c. 2150–2000 BCE",
        region: "west-asia-north-africa",
        coords: [50.55, 26.22],
        shortBlurb:
          "Bahrain entrepôt connecting Mesopotamian wool textiles to Indus carnelian and Omani copper.",
        longBlurb:
          "Archaeology at Qal'at al-Bahrain uncovered Indus-weight systems alongside Mesopotamian pottery inside fortified warehouse streets.",
        ...optMedia("media", imgMap),
        entitySlug: "dilmun",
        qid: "Q748846",
        citations: ["wpUrIndus", "cliopatria"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpUrIndus", "wdSpine", "cliopatria", "modelski"]),
  };
}

async function buildAlexandriaMauryaDossier(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgLibrary, imgEratosthenes, imgPtolemyII, imgAshoka] = await Promise.all([
    m("File:Ancientlibraryalex.jpg", "Historical depiction of the Library of Alexandria"),
    m("File:Eratosthenes.jpg", "Portrait of Eratosthenes of Cyrene"),
    m("File:Ptolemy II MAN Napoli Inv5600.jpg", "Bronze bust of Ptolemy II Philadelphus"),
    m(
      "File:Ashoka's visit to the Ramagrama stupa Sanchi Stupa 1 Southern gateway.jpg",
      "Emperor Ashoka relief on the southern gateway at Sanchi",
    ),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "alexandria-maurya-250bce",
    kind: "place",
    title: "Alexandria & Pataliputra: Hellenistic Egypt Meets Mauryan India (250 BCE)",
    subtitle:
      "Ashoka's Greek-inscribed Rock Edicts, Ptolemy II's elephant-port fleets, and Eratosthenes measuring the circumference of Earth",
    eraLabel: "Hellenistic & Mauryan Era · 275–220 BCE",
    focalYear: -250,
    yearSpan: [-275, -220],
    region: "west-asia-north-africa",
    coords: [29.918, 31.2],
    zoom: 3.1,
    historianIntro: {
      headline:
        "In 250 BCE, Mauryan stone carvers inscribed diplomatic proclamations in Greek while Alexandrian librarians computed the size of the Earth.",
      paragraphs: [
        "Set Alexandria and Pataliputra side by side around 250 BCE and classical antiquity expands from the Mediterranean to the Ganges. King Ptolemy II Philadelphus dispatched ambassador Dionysios eastward to the Mauryan court and founded Red Sea stations like Berenike, while Emperor Ashoka carved Major Rock Edicts naming five contemporary Greek kings—Antiochos II, Ptolemy II, Antigonos Gonatas, Magas, and Alexander—as recipients of his Dhamma envoys.",
        "Inside Alexandria's Mouseion and Library, Cyrene-born polymath Eratosthenes compared noon solstice shadows between Syene and Alexandria to estimate Earth's circumference while drafting a mathematical map spanning Europe, Egypt, and the Indian peninsula.",
      ],
      watchFor: [
        "Ashoka's Kandahar bilingual rock inscription was literally carved in Greek and Aramaic so frontier subjects could read imperial ethics directly.",
        "Ptolemaic silver tetradrachms from Alexandria and Mauryan punch-marked coins from Taxila circulated along overlapping Red Sea and Gandharan highways.",
      ],
      citations: ["wpAlexandriaMaurya", "wsAshoka", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-pataliputra-alexandria-250bce",
        kind: "diplomacy",
        lenses: ["beliefs", "routes"],
        from: { name: "Pataliputra (Maurya Capital)", coords: [85.141, 25.61] },
        to: { name: "Alexandria (Ptolemaic Court)", coords: [29.918, 31.2] },
        yearSpan: [-260, -232],
        label: "Ashoka's Dhamma Envoys & Dionysios Embassy",
        summary:
          "Rock Edict XIII explicitly records Mauryan missions sent to Ptolemy II Philadelphus alongside Antiochos II.",
        citations: ["wsAshoka", "wpAlexandriaMaurya"],
      },
      {
        id: "arc-alexandria-syene-meridian",
        kind: "craft",
        lenses: ["craft"],
        from: { name: "Alexandria Library", coords: [29.918, 31.2] },
        to: { name: "Syene (Aswan)", coords: [32.9, 24.09] },
        yearSpan: [-255, -220],
        label: "Eratosthenes' Solstice Meridian Arc",
        summary:
          "Comparing shadow angles at Alexandria with a vertical noon well at Syene allowed Eratosthenes to measure Earth's circumference.",
        citations: ["wpAlexandriaMaurya", "wdSpine"],
      },
      {
        id: "arc-taxila-kandahar-edicts",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: { name: "Taxila Crossroads", coords: [72.815, 33.746] },
        to: { name: "Kandahar Bilingual Rock Edict", coords: [65.71, 31.62] },
        yearSpan: [-268, -232],
        label: "Prakrit, Greek & Aramaic Imperial Inscriptions",
        summary:
          "Ashokan stone edicts translated Buddhist moral governance and medical gardens into fluent Hellenistic Greek.",
        citations: ["wsAshoka", "wpAlexandriaMaurya"],
      },
    ],
    dynastyTree: [
      {
        id: "ma-chandragupta",
        name: "Chandragupta Maurya",
        role: "Founder of the Maurya Empire",
        reignLabel: "r. c. 321–297 BCE",
        startYear: -321,
        endYear: -297,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Unified northern India and negotiated the 303 BCE peace and marriage alliance with Seleucus I Nicator.",
        citations: ["wpAlexandriaMaurya"],
      },
      {
        id: "ma-bindusara",
        name: "Bindusara",
        role: "Second Mauryan Emperor",
        reignLabel: "r. c. 297–273 BCE",
        startYear: -297,
        endYear: -273,
        parentIds: ["ma-chandragupta"],
        edgeKind: "parent",
        blurb:
          "Maintained warm Greek correspondence with Seleucid Antiochus I while extending Mauryan authority southward.",
        citations: ["wpAlexandriaMaurya"],
      },
      {
        id: "ma-ashoka",
        name: "Ashoka",
        role: "Third Mauryan Emperor",
        reignLabel: "r. c. 268–232 BCE",
        startYear: -268,
        endYear: -232,
        parentIds: ["ma-bindusara"],
        edgeKind: "parent",
        highlight: true,
        entitySlug: "ashoka",
        qid: "Q8589",
        ...optMedia("portrait", imgAshoka),
        blurb:
          "Renounced conquest after Kalinga, endowed medicinal herb roads, and dispatched envoys across India and the Hellenistic West.",
        citations: ["wpAlexandriaMaurya", "wsAshoka"],
      },
    ],
    contemporaries: [
      {
        id: "c-ashoka-250bce",
        name: "Ashoka Maurya",
        role: "Mauryan Emperor",
        place: "Pataliputra",
        region: "south-asia",
        birthYear: -304,
        deathYear: -232,
        entitySlug: "ashoka",
        qid: "Q8589",
        ...optMedia("portrait", imgAshoka),
        blurb:
          "Proclaimed Dhamma welfare hospitals and named Ptolemy II and Antiochos II in Stone Edict XIII.",
        citations: ["wpAlexandriaMaurya", "wsAshoka"],
      },
      {
        id: "c-ptolemy2-250bce",
        name: "Ptolemy II Philadelphus",
        role: "Ptolemaic King of Egypt",
        place: "Alexandria",
        region: "west-asia-north-africa",
        birthYear: -309,
        deathYear: -246,
        ...optMedia("portrait", imgPtolemyII),
        blurb:
          "Expanded the Library of Alexandria, built Red Sea harbors, and dispatched envoys eastward toward India.",
        citations: ["wpAlexandriaMaurya", "wdSpine"],
      },
      {
        id: "c-eratosthenes-250bce",
        name: "Eratosthenes of Cyrene",
        role: "Chief Librarian & Geographer",
        place: "Alexandria",
        region: "west-asia-north-africa",
        birthYear: -276,
        deathYear: -194,
        entitySlug: "eratosthenes",
        qid: "Q43182",
        ...optMedia("portrait", imgEratosthenes),
        blurb:
          "Measured Earth's circumference and synthesized Mediterranean-to-India maritime measurements inside Geographika.",
        citations: ["wpAlexandriaMaurya", "wdSpine"],
      },
      {
        id: "c-archimedes-250bce",
        name: "Archimedes of Syracuse",
        role: "Mathematician & Engineer",
        place: "Syracuse, Sicily",
        region: "europe",
        birthYear: -287,
        deathYear: -212,
        blurb:
          "Dedicated his Method of Mechanical Theorems directly to his Alexandrian friend and correspondent Eratosthenes.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-ashoka-edict13",
        archive: "wikisource",
        title: "Pillar Edict I · Intense Love of the Law of Piety (Dhamma)",
        author: "Emperor Ashoka (tr. Vincent A. Smith, 1909)",
        dateline: "c. 243 BCE · Mauryan Empire (Delhi-Topra & Lauriya Pillars)",
        year: -243,
        origin: { name: "Pataliputra", coords: [85.141, 25.61] },
        destination: { name: "Alexandria & Antioch", coords: [29.918, 31.2] },
        arcId: "arc-pataliputra-alexandria-250bce",
        excerpt:
          "Both this World and the next are difficult to secure save by intense love of the Law of Piety, intense self-examination, intense obedience, intense dread, intense effort. However, owing to my instructions, this yearning for the Law of Piety, this love of the Law from day to day, have grown and will grow.",
        editorialContext:
          "Verbatim text of Pillar Edict I from Vincent A. Smith's 1909 public-domain translation (Asoka — the Buddhist Emperor of India, Chapter 5, Wikisource), capturing Ashoka's Dhamma governance across South Asia and his Hellenistic frontier.",
        citationId: "wsAshoka",
      },
    ],
    entities: [
      {
        id: "e-alexandria-library",
        kind: "artifact",
        facet: "beliefs",
        name: "Great Library & Mouseion of Alexandria",
        subtitle: "Hellenistic center of manuscripts and astronomy",
        dateLabel: "c. 295–220 BCE",
        region: "west-asia-north-africa",
        coords: [29.909, 31.209],
        shortBlurb:
          "Assembled scrolls from Greek, Egyptian, Babylonian, and Jewish traditions while funding meridian astronomy.",
        longBlurb:
          "Callimachus's Pinakes cataloged authors across shelves while scholars like Aristarchus and Eratosthenes laid foundations for mathematical cartography.",
        ...optMedia("media", imgLibrary),
        entitySlug: "library-of-alexandria",
        qid: "Q435",
        citations: ["wpAlexandriaMaurya", "wdSpine"],
      },
      {
        id: "e-eratosthenes-earth",
        kind: "work",
        facet: "craft",
        name: "Eratosthenes' Meridian & Geographika",
        subtitle: "Measuring Earth's circumference from shadow geometry",
        dateLabel: "c. 240 BCE",
        region: "west-asia-north-africa",
        coords: [29.918, 31.2],
        shortBlurb:
          "Calculated Earth's circumference within a small margin using solstice gnomon shadows between Alexandria and Syene.",
        longBlurb:
          "Alongside planetary measurement, Eratosthenes mapped parallels across the Mediterranean, Persia, and the Indus-Ganges plains.",
        ...optMedia("media", imgEratosthenes),
        entitySlug: "eratosthenes",
        qid: "Q43182",
        citations: ["wpAlexandriaMaurya", "wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpAlexandriaMaurya", "wsAshoka", "wdSpine", "cliopatria"]),
  };

  attachMuseumArtifact(
    dossier,
    museumById,
    "nomisma-alexandreia_egypt",
    "exchange",
    "Nomisma mint record for Ptolemaic and Roman Alexandria anchoring Nile-to-Red Sea bullion.",
    "Struck under the Ptolemies to pay port customs, elephant expeditions, and eastern Mediterranean fleets.",
    ["wpAlexandriaMaurya"],
  );
  attachMuseumArtifact(
    dossier,
    museumById,
    "nomisma-taxila",
    "exchange",
    "Nomisma mint record for Taxila where Mauryan punch-marked silver met Indo-Greek drachms.",
    "Located along the Grand Trunk highway linking Pataliputra and Kandahar, Taxila anchored Ashoka's northwestern bilingual frontier.",
    ["wpAlexandriaMaurya"],
  );
  return dossier;
}

async function buildChanganSogdianaDossier(m: MediaFn): Promise<Dossier> {
  const [imgTangMap, imgXuanzang, imgChangan, imgCaiLun] = await Promise.all([
    m("File:Tang Dynasty circa 700 CE.png", "Map of Tang Dynasty Eurasia around 700 CE"),
    m("File:Xuanzang w.jpg", "Portrait of Tang scholar-monk Xuanzang"),
    m("File:ChinaTrip2005-110.jpg", "Giant Wild Goose Pagoda in Xi'an (ancient Chang'an)"),
    m("File:Cai-lun.jpg", "Portrait of Han papermaking pioneer Cai Lun"),
  ]);

  return {
    schemaVersion: 1,
    slug: "changan-sogdiana-750",
    kind: "place",
    title: "Tang Chang'an, Dunhuang & Talas: Silk Road Cities & Paper Westward (750 CE)",
    subtitle:
      "Sogdian caravan wards, Mogao manuscript vaults, Xuanzang's Sanskrit sutra library, and the 751 CE Talas frontier",
    eraLabel: "High Tang Era · 712–763 CE",
    focalYear: 750,
    yearSpan: [712, 763],
    region: "east-asia",
    coords: [108.94, 34.26],
    zoom: 3.4,
    historianIntro: {
      headline:
        "In 750 CE, Tang Chang'an was the largest city on Earth—where Persian polo players, Sogdian brokers, and Japanese monks walked the same avenues.",
      paragraphs: [
        "Walk the bustling West Market of Chang'an under Emperor Xuanzong around 750 CE and East Asia appears thoroughly globalized. Over one million inhabitants lived inside 108 walled wards where Nestorian churches, Zoroastrian fire temples, and Buddhist pagodas housing Xuanzang's Sanskrit scrolls stood alongside taverns pouring Central Asian grape wine and poets like Li Bai and Du Fu.",
        "Along the Hexi Corridor through Dunhuang toward Sogdiana and Fergana, Tang armies clashed with Abbasid-allied forces on the Talas River in July 751—the historic hinge remembered in Arabic chronicles for spreading hemp-and-mulberry papermaking craft from Chinese artisans into Samarkand and Baghdad.",
      ],
      watchFor: [
        "Sogdian merchants from Samarkand and Bukhara served simultaneously as Silk Road financiers, interpreters, and Tang cavalry officers.",
        "Chinese prisoner Du Huan survived the 751 Talas battle and spent eleven years traveling through Iraq and the Red Sea before writing his eyewitness travelogue.",
      ],
      citations: ["wpChangan", "wpPaper", "wdSpine", "cliopatria", "chandler"],
    },
    connections: [
      {
        id: "arc-changan-dunhuang-sogdiana-750",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Chang'an West Market", coords: [108.94, 34.26] },
        to: { name: "Samarkand (Sogdiana)", coords: [66.96, 39.65] },
        yearSpan: [712, 763],
        label: "Chang'an–Dunhuang–Sogdiana Silk & Horse Corridor",
        summary:
          "Sogdian caravans linked Chang'an's 220 merchant guilds through Dunhuang oases to Transoxiana's silver markets.",
        dossierSlug: "panjikent-sogdian-merchants-680",
        citations: ["wpChangan", "wdSpine"],
      },
      {
        id: "arc-changan-talas-751",
        kind: "conflict",
        lenses: ["shocks", "craft"],
        from: { name: "Chang'an / Anxi Protectorate", coords: [108.94, 34.26] },
        to: { name: "Talas River Valley", coords: [72.233, 42.525] },
        yearSpan: [751, 755],
        label: "751 Battle of Talas & Papermaking Transmission",
        summary:
          "Tang and Abbasid armies met on the Talas frontier in 751, catalyzing Samarkand's rise as the Islamic world's first paper hub.",
        citations: ["wpChangan", "wpPaper"],
      },
      {
        id: "arc-changan-dunhuang-sutras",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: { name: "Chang'an Pagoda Scriptorium", coords: [108.94, 34.26] },
        to: { name: "Dunhuang Mogao Caves", coords: [94.664, 40.141] },
        yearSpan: [712, 763],
        label: "Multilingual Buddhist & Tang Scroll Network",
        summary:
          "Translation halls copied Sanskrit, Chinese, Tibetan, and Sogdian sutras preserved for over a millennium in Dunhuang Cave 17.",
        citations: ["wpChangan", "wdSpine"],
      },
    ],
    dynastyTree: [
      {
        id: "tang-taizong",
        name: "Emperor Taizong",
        role: "Tang Emperor",
        reignLabel: "r. 626–649 CE",
        startYear: 626,
        endYear: 649,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Welcomed Xuanzang home from India in 645 and opened Tang protectorates across the Tarim Basin.",
        citations: ["wpChangan"],
      },
      {
        id: "tang-wuzetian",
        name: "Empress Wu Zetian",
        role: "Sovereign of Zhou & Tang",
        reignLabel: "r. 690–705 CE",
        startYear: 690,
        endYear: 705,
        parentIds: ["tang-taizong"],
        edgeKind: "consort",
        blurb:
          "Expanded imperial civil exams and patronized Buddhist printing and cave sanctuaries from Luoyang to Dunhuang.",
        citations: ["wpChangan"],
      },
      {
        id: "tang-xuanzong",
        name: "Emperor Xuanzong",
        role: "Kaiyuan-Era Tang Emperor",
        reignLabel: "r. 712–756 CE",
        startYear: 712,
        endYear: 756,
        parentIds: ["tang-wuzetian"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Presided over Chang'an's cosmopolitan literary apex before the 755 An Lushan Rebellion shook Tang rule.",
        citations: ["wpChangan", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-libai-750",
        name: "Li Bai",
        role: "Tang Poet",
        place: "Chang'an / Yangtze",
        region: "east-asia",
        birthYear: 701,
        deathYear: 762,
        blurb:
          "Born in Central Asia's Suyab near the Silk Road, celebrated Chang'an's cosmopolitan taverns and frontier journeys.",
        citations: ["wpChangan"],
      },
      {
        id: "c-dufu-750",
        name: "Du Fu",
        role: "Tang Poet & Chronicler",
        place: "Chang'an / Chengdu",
        region: "east-asia",
        birthYear: 712,
        deathYear: 770,
        blurb:
          "Recorded High Tang splendor and the tragic civilian toll of the 755–763 An Lushan upheaval.",
        citations: ["wpChangan"],
      },
      {
        id: "c-xuanzong-750",
        name: "Emperor Xuanzong of Tang",
        role: "Tang Emperor",
        place: "Chang'an",
        region: "east-asia",
        birthYear: 685,
        deathYear: 762,
        blurb:
          "Patron of the Hanlin Academy and Pearl Garden musicians during the zenith of 8th-century Chang'an.",
        citations: ["wpChangan"],
      },
      {
        id: "c-almansur-750",
        name: "Caliph al-Mansur",
        role: "Second Abbasid Caliph",
        place: "Kufa → Baghdad",
        region: "west-asia-north-africa",
        birthYear: 714,
        deathYear: 775,
        blurb:
          "Consolidated Abbasid rule after Talas (751) and founded the round city of Baghdad on the Tigris in 762.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-changan-pagoda",
        kind: "artifact",
        facet: "beliefs",
        name: "Xuanzang's Giant Wild Goose Pagoda Library",
        subtitle: "Sanskrit-to-Chinese manuscript repository in Chang'an",
        dateLabel: "645–750 CE",
        region: "east-asia",
        coords: [108.96, 34.22],
        shortBlurb:
          "Housed hundreds of Sanskrit palm-leaf manuscripts brought overland from Nalanda and Kapilavastu.",
        longBlurb:
          "By 750 CE, Xuanzang's Chang'an translation bureau had shaped Buddhist philosophy across China, Korea, and Japan.",
        ...optMedia("media", imgXuanzang),
        citations: ["wpChangan"],
      },
      {
        id: "e-changan-city-ward",
        kind: "artifact",
        facet: "exchange",
        name: "Chang'an Grid Wards & West Market",
        subtitle: "Planned imperial metropolis of 1,000,000+ residents",
        dateLabel: "c. 712–755 CE",
        region: "east-asia",
        coords: [108.858, 34.308],
        shortBlurb:
          "Walled commercial quarters regulating Silk Road textiles, silver coinage, and cosmopolitan cuisine.",
        longBlurb:
          "Archaeological excavations reveal Chang'an's avenue geometry inspired Heijō-kyō (Nara) and Heian-kyō (Kyoto) across the Sea of Japan.",
        ...optMedia("media", imgChangan),
        entitySlug: "changan",
        qid: "Q6501000",
        citations: ["wpChangan", "chandler"],
      },
      {
        id: "e-tang-talas-map",
        kind: "event",
        facet: "conflict",
        name: "Tang Western Protectorates & 751 Talas",
        subtitle: "Where Tang and Abbasid frontiers intersected in Central Asia",
        dateLabel: "700–751 CE",
        region: "central-asia-steppe",
        coords: [72.233, 42.525],
        shortBlurb:
          "Caravan empires competed for Fergana Valley passes before peaceful diplomatic embassies resumed.",
        longBlurb:
          "Despite the 751 clash on the Talas River, Tang and Abbasid courts exchanged dozens of embassies within the very next decade.",
        ...optMedia("media", imgTangMap),
        entitySlug: "battle-of-talas",
        qid: "Q492415",
        citations: ["wpChangan", "cliopatria"],
      },
      {
        id: "e-cailun-paper-lineage",
        kind: "work",
        facet: "craft",
        name: "Mulberry & Rag Papermaking Diffusion",
        subtitle: "From Han Cai Lun (105 CE) to Tang Samarkand mills",
        dateLabel: "105–751 CE",
        region: "east-asia",
        coords: [108.94, 34.26],
        shortBlurb:
          "Light, foldable plant-fiber paper replaced heavy bamboo slips and reached Central Asia by the 8th century.",
        longBlurb:
          "Adapted by Samarkand and Baghdad craftsmen using linen and hemp rags, paper lowered book costs across the entire Islamic world and medieval Europe.",
        ...optMedia("media", imgCaiLun),
        citations: ["wpPaper"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpChangan", "wpPaper", "wdSpine", "cliopatria", "chandler"]),
  };
}

async function buildBaghdadDossier(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgMaqamat, imgMamun, imgHunayn] = await Promise.all([
    m("File:Maqamat hariri.jpg", "Abbasid manuscript illumination of scholars in Baghdad"),
    m(
      "File:Khalili Collection Islamic Art av 107.jpg",
      "Abbasid gold dinar struck under Caliph al-Ma'mun",
    ),
    m(
      "File:Hunayn ibn-Ishaq al-'Ibadi Isagoge.jpg",
      "Medical manuscript of Hunayn ibn Ishaq's Isagoge",
    ),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "baghdad-house-of-wisdom-830",
    kind: "place",
    title: "Abbasid Baghdad & the House of Wisdom (830 CE)",
    subtitle:
      "Al-Khwarizmi's Hindu-Arabic numerals, Hunayn ibn Ishaq's medical translations, and Samarkand rag paper transforming Eurasian science",
    eraLabel: "Abbasid Golden Age · 786–860 CE",
    focalYear: 830,
    yearSpan: [786, 860],
    region: "west-asia-north-africa",
    coords: [44.366, 33.315],
    zoom: 3.5,
    historianIntro: {
      headline:
        "No single culture owns modern mathematics or medicine: in 830 Baghdad, Persian, Arab, Syriac Christian, Sabian, and Indian ideas fused on rag paper.",
      paragraphs: [
        "Walk the booksellers' street (Suq al-Warraqin) beside the Tigris around 830 CE under Caliph al-Ma'mun and paper mills fed by Central Asian craft have already turned manuscript making into an urban industry. Inside the imperial library and research circle known as Bayt al-Hikma (House of Wisdom), Khwarazm-born polymath Muhammad ibn Musa al-Khwarizmi taught Baghdad readers Indian decimal calculation with zero (sifr) and authored the foundational treatise on al-jabr (algebra).",
        "At the very same moment, Assyrian Christian physician Hunayn ibn Ishaq led teams translating Galen and Hippocrates from Greek into Syriac and Arabic with rigorous manuscript collation—creating a shared scientific vocabulary that traveled onward to Cairo, Córdoba, Toledo, and Renaissance Europe.",
      ],
      watchFor: [
        "Al-Khwarizmi's treatise on Hindu numerals survived primarily through its 12th-century Latin translation ('Algoritmi de numero Indorum'), giving software the word 'algorithm'.",
        "Baghdad's translation project wasn't passive copying: astronomers built Baghdad and Damascus observatories to re-measure Earth's axial tilt and meridian length.",
      ],
      citations: ["wpBaghdad", "wpZero", "wpPaper", "wdSpine", "cliopatria", "chandler"],
    },
    connections: [
      {
        id: "arc-ujjain-baghdad-zero",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: { name: "Ujjain & Sindh", coords: [75.78, 23.18] },
        to: { name: "Baghdad (Bayt al-Hikma)", coords: [44.366, 33.315] },
        yearSpan: [770, 845],
        label: "Sanskrit Siddhantas & Decimal Zero Arrive in Baghdad",
        summary:
          "Indian astronomical tables and nine positional digits plus zero entered Abbasid court science and al-Khwarizmi's manual.",
        citations: ["wpZero", "wpBaghdad"],
      },
      {
        id: "arc-samarkand-baghdad-paper",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: { name: "Samarkand Paper Mills", coords: [66.96, 39.65] },
        to: { name: "Baghdad Suq al-Warraqin", coords: [44.366, 33.315] },
        yearSpan: [786, 860],
        label: "Rag Paper Fuels Baghdad's Bookshops",
        summary:
          "State-backed paper mills in Khorasan and Baghdad lowered book costs compared to parchment and Egyptian papyrus.",
        dossierSlug: "changan-sogdiana-750",
        citations: ["wpPaper", "wpBaghdad"],
      },
      {
        id: "arc-alexandria-baghdad-translations",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: { name: "Alexandria & Antioch", coords: [29.92, 31.2] },
        to: { name: "Baghdad Medical Academies", coords: [44.366, 33.315] },
        yearSpan: [800, 860],
        label: "Greek & Syriac Corpus Translated in Baghdad",
        summary:
          "Hunayn ibn Ishaq's circle sought rare Greek manuscripts across Syria and Anatolia to build accurate Arabic editions.",
        citations: ["wpBaghdad", "wdSpine"],
      },
    ],
    dynastyTree: [
      {
        id: "ab-mansur",
        name: "Al-Mansur",
        role: "Second Abbasid Caliph",
        reignLabel: "r. 754–775 CE",
        startYear: 754,
        endYear: 775,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Founded the Round City of Madinat al-Salam (Baghdad) in 762 and sponsored the first Sanskrit and Greek translations.",
        citations: ["wpBaghdad"],
      },
      {
        id: "ab-harun",
        name: "Harun al-Rashid",
        role: "Fifth Abbasid Caliph",
        reignLabel: "r. 786–809 CE",
        startYear: 786,
        endYear: 809,
        parentIds: ["ab-mansur"],
        edgeKind: "parent",
        blurb:
          "Built Baghdad's royal library nucleus (Khizanat al-Hikma) and exchanged embassies with Charlemagne in Aachen.",
        citations: ["wpBaghdad"],
      },
      {
        id: "ab-mamun",
        name: "Al-Ma'mun",
        role: "Seventh Abbasid Caliph",
        reignLabel: "r. 813–833 CE",
        startYear: 813,
        endYear: 833,
        parentIds: ["ab-harun"],
        edgeKind: "parent",
        highlight: true,
        ...optMedia("portrait", imgMamun),
        blurb:
          "Patronized Bayt al-Hikma, al-Khwarizmi, and Mount Qasiyun observatories, turning Baghdad into Eurasia's premier scientific clearinghouse.",
        citations: ["wpBaghdad", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-khwarizmi-830",
        name: "Al-Khwarizmi",
        role: "Mathematician & Astronomer",
        place: "Baghdad (from Khwarazm)",
        region: "central-asia-steppe",
        birthYear: 780,
        deathYear: 850,
        entitySlug: "al-khwarizmi",
        qid: "Q9038",
        blurb:
          "Wrote Al-Jabr and On Calculation with Hindu Numerals, anchoring algebra and decimal zero across Afro-Eurasia.",
        citations: ["wpBaghdad", "wpZero"],
      },
      {
        id: "c-hunayn-830",
        name: "Hunayn ibn Ishaq",
        role: "Physician & Chief Translator",
        place: "Baghdad",
        region: "west-asia-north-africa",
        birthYear: 808,
        deathYear: 873,
        entitySlug: "hunayn-ibn-ishaq",
        qid: "Q503130",
        ...optMedia("portrait", imgHunayn),
        blurb:
          "Mastered Greek, Syriac, Arabic, and Persian to produce clinical ophthalmology and Galenic reference translations.",
        citations: ["wpBaghdad", "wdSpine"],
      },
      {
        id: "c-kindi-830",
        name: "Al-Kindi",
        role: "Philosopher, Cryptanalyst & Musician",
        place: "Baghdad",
        region: "west-asia-north-africa",
        birthYear: 801,
        deathYear: 873,
        blurb:
          "Authored works on frequency-analysis cryptology, optics, and harmonizing Greek philosophy with Arabic letters.",
        citations: ["wpBaghdad"],
      },
      {
        id: "c-charlemagne-baghdad",
        name: "Charlemagne",
        role: "Carolingian Emperor",
        place: "Aachen, Rhineland",
        region: "europe",
        birthYear: 748,
        deathYear: 814,
        blurb:
          "Received diplomatic gifts from Harun al-Rashid in 802, including an Asian elephant named Abul-Abbas.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-bayt-al-hikma",
        kind: "artifact",
        facet: "beliefs",
        name: "Bayt al-Hikma & Baghdad Book Guilds",
        subtitle: "Abbasid library, scriptorium, and astronomical circle",
        dateLabel: "c. 786–860 CE",
        region: "west-asia-north-africa",
        coords: [44.384, 33.342],
        shortBlurb:
          "Paper-fueled manuscript culture employing hundreds of copyists, translators, and astronomers.",
        longBlurb:
          "Working alongside Baghdad's public Suq al-Warraqin booksellers, scholars debated Sanskrit astronomy, Greek logic, and Persian court wisdom.",
        ...optMedia("media", imgMaqamat),
        entitySlug: "house-of-wisdom",
        qid: "Q33018",
        citations: ["wpBaghdad", "wpPaper"],
      },
      {
        id: "e-hunayn-isagoge",
        kind: "work",
        facet: "craft",
        name: "Hunayn ibn Ishaq's Medical Corpus",
        subtitle: "Syriac-to-Arabic translation methodology",
        dateLabel: "c. 830–873 CE",
        region: "west-asia-north-africa",
        coords: [44.366, 33.315],
        shortBlurb:
          "Collation of multiple Greek codices turned clinical medicine into a rigorous multilingual discipline.",
        longBlurb:
          "Hunayn's introductory Questions on Medicine (Isagoge) became a standard medical textbook in Arabic and Latin universities alike.",
        ...optMedia("media", imgHunayn),
        entitySlug: "hunayn-ibn-ishaq",
        qid: "Q503130",
        citations: ["wpBaghdad", "wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources([
      "wpBaghdad",
      "wpZero",
      "wpPaper",
      "wdSpine",
      "cliopatria",
      "chandler",
    ]),
  };

  attachMuseumArtifact(
    dossier,
    museumById,
    "nomisma-baghdad",
    "exchange",
    "Nomisma mint record for Baghdad's imperial dinars and silver dirhams.",
    "Abbasid minting at Madinat al-Salam circulated across Central Asia, the Indian Ocean, and Viking-age Baltic hoards.",
    ["wpBaghdad"],
  );
  attachMuseumArtifact(
    dossier,
    museumById,
    "cma-1996.298",
    "craft",
    "Samanid slip-painted calligraphic earthenware from Samarkand linking Khorasan workshops to Abbasid learning.",
    "Inscribed with an Arabic aphorism celebrating knowledge and courtesy, reflecting the shared Transoxiana-to-Baghdad intellectual world.",
    ["wpBaghdad"],
  );
  return dossier;
}

async function buildCordobaDossier(m: MediaFn): Promise<Dossier> {
  const [imgMezquita, imgHakam] = await Promise.all([
    m(
      "File:Mezquita de Córdoba desde el aire (Córdoba, España).jpg",
      "Aerial view of the Mosque-Cathedral of Córdoba",
    ),
    m("File:MonAlhakenII01.jpg", "Monument to Caliph al-Hakam II in Córdoba"),
  ]);

  return {
    schemaVersion: 1,
    slug: "cordoba-al-andalus-965",
    kind: "place",
    title: "Córdoba & Madinat al-Zahra: Libraries & Paper in Al-Andalus (965 CE)",
    subtitle:
      "Lubna of Córdoba's palace scriptorium, Hasdai ibn Shaprut's multilingual botany, and paper spreading into Western Europe",
    eraLabel: "Caliphate of Córdoba · 929–985 CE",
    focalYear: 965,
    yearSpan: [929, 985],
    region: "europe",
    coords: [-4.779, 37.888],
    zoom: 3.8,
    historianIntro: {
      headline:
        "In 965 CE, Córdoba boasted Europe's largest library, paved street lighting, and multilingual teams translating Greek botany alongside Arabic algebra.",
      paragraphs: [
        "Walk the courtyard of Córdoba's Great Mosque or the terraced gardens of Madinat al-Zahra under Caliph al-Hakam II and medieval Europe looks completely connected to Mediterranean and Asian circuits. Royal secretary and mathematician Lubna of Córdoba directed palace copyists acquiring books from Baghdad, Damascus, and Cairo, while Jewish physician-diplomat Hasdai ibn Shaprut worked alongside Byzantine monk Nicholas to produce a new Arabic edition of Dioscorides' Materia Medica.",
        "Through Iberian paper mills emerging in Al-Andalus (soon centered at Xàtiva), rag papermaking entered Western Europe—carrying decimal numerals, medicine, and astronomy from Iraq and Egypt directly toward Toledo and Christian Europe.",
      ],
      watchFor: [
        "Emperor Constantine VII and later Nikephoros II Phokas sent illuminated Greek codices and gold mosaic tesserae from Constantinople directly to Córdoba.",
        "Al-Hakam II's library catalog alone allegedly filled dozens of volumes while female copyists worked across Córdoba's suburbs.",
      ],
      citations: ["wpCordoba", "wpPaper", "wdSpine", "cliopatria", "chandler"],
    },
    connections: [
      {
        id: "arc-constantinople-cordoba-950",
        kind: "diplomacy",
        lenses: ["beliefs", "craft"],
        from: { name: "Constantinople Imperial Court", coords: [28.98, 41.01] },
        to: { name: "Madinat al-Zahra (Córdoba)", coords: [-4.779, 37.888] },
        yearSpan: [948, 965],
        label: "Byzantine Dioscorides Manuscript & Mosaicists",
        summary:
          "Greek diplomatic gifts brought illustrated pharmacology and gilded mihrab mosaic craft across the Mediterranean to Córdoba.",
        citations: ["wpCordoba", "wdSpine"],
      },
      {
        id: "arc-baghdad-cordoba-books",
        kind: "script",
        lenses: ["routes", "beliefs"],
        from: { name: "Baghdad & Cairo Book Markets", coords: [44.37, 33.32] },
        to: { name: "Córdoba Royal Library", coords: [-4.779, 37.888] },
        yearSpan: [929, 985],
        label: "Trans-Mediterranean Book & Manuscript Scouts",
        summary:
          "Caliphal agents purchased first editions in Syria, Iraq, and Egypt before books even circulated publicly in eastern markets.",
        citations: ["wpCordoba"],
      },
      {
        id: "arc-cordoba-xativa-paper",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: { name: "Córdoba", coords: [-4.779, 37.888] },
        to: { name: "Xàtiva & Toledo Paper Mills", coords: [-0.52, 38.99] },
        yearSpan: [950, 985],
        label: "Andalusi Paper Enters Western Europe",
        summary:
          "Water-powered linen-and-hemp mills in Al-Andalus seeded Europe's first permanent paper industry.",
        citations: ["wpPaper", "wpCordoba"],
      },
    ],
    dynastyTree: [
      {
        id: "cor-rahman3",
        name: "Abd al-Rahman III",
        role: "First Caliph of Córdoba",
        reignLabel: "r. 912–961 CE",
        startYear: 912,
        endYear: 961,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Proclaimed the Umayyad Caliphate of Córdoba in 929 and founded the palatine city of Madinat al-Zahra.",
        citations: ["wpCordoba"],
      },
      {
        id: "cor-hakam2",
        name: "Al-Hakam II",
        role: "Second Caliph of Córdoba",
        reignLabel: "r. 961–976 CE",
        startYear: 961,
        endYear: 976,
        parentIds: ["cor-rahman3"],
        edgeKind: "parent",
        highlight: true,
        ...optMedia("portrait", imgHakam),
        blurb:
          "Assembled one of the medieval world's grandest libraries and patronized Córdoba's Great Mosque extension.",
        citations: ["wpCordoba", "wdSpine"],
      },
      {
        id: "cor-hisham2",
        name: "Hisham II",
        role: "Third Caliph of Córdoba",
        reignLabel: "r. 976–1009 CE",
        startYear: 976,
        endYear: 1009,
        parentIds: ["cor-hakam2"],
        edgeKind: "parent",
        blurb:
          "Reigned under chamberlain al-Mansur's regency before fragmentation into the Taifa kingdoms.",
        citations: ["wpCordoba"],
      },
    ],
    contemporaries: [
      {
        id: "c-lubna-965",
        name: "Lubna of Córdoba",
        role: "Palace Secretary, Mathematician & Librarian",
        place: "Madinat al-Zahra, Córdoba",
        region: "europe",
        birthYear: 930,
        deathYear: 984,
        entitySlug: "lubna-of-cordoba",
        qid: "Q3264654",
        blurb:
          "Directed royal book acquisition, translated manuscripts, and taught mathematics along Córdoba's streets.",
        citations: ["wpCordoba", "wdSpine"],
      },
      {
        id: "c-hasdai-965",
        name: "Hasdai ibn Shaprut",
        role: "Physician, Customs Chief & Diplomat",
        place: "Córdoba",
        region: "europe",
        birthYear: 915,
        deathYear: 970,
        entitySlug: "hasdai-ibn-shaprut",
        qid: "Q182498",
        blurb:
          "Co-translated Dioscorides from Greek and negotiated diplomacy with León, Constantinople, and Khazaria.",
        citations: ["wpCordoba", "wdSpine"],
      },
      {
        id: "c-zahrawi-965",
        name: "Al-Zahrawi (Abulcasis)",
        role: "Court Surgeon & Medical Author",
        place: "Madinat al-Zahra",
        region: "europe",
        birthYear: 936,
        deathYear: 1013,
        blurb:
          "Designed over 200 surgical instruments and catgut sutures in his thirty-volume encyclopedia Kitab al-Tasrif.",
        citations: ["wpCordoba"],
      },
      {
        id: "c-otto1-965",
        name: "Emperor Otto I",
        role: "Holy Roman Emperor",
        place: "Magdeburg / Saxony",
        region: "europe",
        birthYear: 912,
        deathYear: 973,
        blurb:
          "Dispatched John of Gorze's embassy to Abd al-Rahman III's Córdoba court in the 950s.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-mezquita-cordoba",
        kind: "artifact",
        facet: "beliefs",
        name: "Great Mosque & Scholars' Precinct of Córdoba",
        subtitle: "Ribbed domes & Byzantine-mosaic mihrab",
        dateLabel: "961–966 CE expansion",
        region: "europe",
        coords: [-4.779, 37.879],
        shortBlurb:
          "Al-Hakam II's extension joined Visigothic-Roman columns, Cordoban arches, and Constantinopolitan gold glass mosaics.",
        longBlurb:
          "Adjacent teaching porticoes made Córdoba a magnet for Andalusi, Maghrebi, and Latin students seeking astronomy and law.",
        ...optMedia("media", imgMezquita),
        entitySlug: "mosque-cathedral-of-cordoba",
        qid: "Q33200",
        citations: ["wpCordoba"],
      },
      {
        id: "e-lubna-scriptorium",
        kind: "person",
        facet: "craft",
        name: "Lubna of Córdoba & Al-Hakam II's Library",
        subtitle: "Palatine copying workshops & mathematical learning",
        dateLabel: "961–984 CE",
        region: "europe",
        coords: [-4.779, 37.888],
        shortBlurb:
          "Scholars and female scribes preserved thousands of scientific and literary volumes across Córdoba.",
        longBlurb:
          "Andalusi biographers praised Lubna for eloquence in poetry, arithmetic precision, and direct royal library leadership.",
        ...optMedia("media", imgHakam),
        entitySlug: "lubna-of-cordoba",
        qid: "Q3264654",
        citations: ["wpCordoba", "wdSpine"],
      },
      {
        id: "e-hasdai-dioscorides",
        kind: "work",
        facet: "exchange",
        name: "Bilingual Dioscorides & Xàtiva Paper Diffusion",
        subtitle: "Botanical translation & early European paper mills",
        dateLabel: "c. 950–985 CE",
        region: "europe",
        coords: [-4.779, 37.888],
        shortBlurb:
          "Hasdai ibn Shaprut's multilingual team matched Greek plant names to Andalusi and Berber medicinal herbs.",
        longBlurb:
          "Combined with rag paper arriving via Maghreb and Iberian workshops, Córdoba's botanical and astronomical corpus reshaped medieval medicine.",
        entitySlug: "hasdai-ibn-shaprut",
        qid: "Q182498",
        citations: ["wpCordoba", "wpPaper"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpCordoba", "wpPaper", "wdSpine", "cliopatria", "chandler"]),
  };
}

async function buildSrivijayaCholaDossier(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgRajendra, imgCholaTemple] = await Promise.all([
    m("File:Rajendra Chola.JPG", "Bronze statue of Emperor Rajendra Chola I"),
    m(
      "File:Darasuram, Airavatesvara Temple, Entrance, India.jpg",
      "Chola carved stone temple architecture in Tamil Nadu",
    ),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "srivijaya-chola-1025",
    kind: "place",
    title: "Palembang & Nagapattinam: Srivijaya & the Chola Seas (1025 CE)",
    subtitle:
      "Tamil merchant guilds, Buddhist port monasteries, Song Chinese trade missions, and Rajendra Chola's 1025 maritime expedition",
    eraLabel: "Maritime Medieval Asia · 985–1055 CE",
    focalYear: 1025,
    yearSpan: [985, 1055],
    region: "southeast-asia-oceania",
    coords: [104.745, -2.976],
    zoom: 3.3,
    historianIntro: {
      headline:
        "Twenty years before Chola fleets raided Palembang in 1025, the king of Srivijaya endowed a Buddhist monastery right inside Tamil Nadu's main Chola port.",
      paragraphs: [
        "Trace the Bay of Bengal and Malacca Strait between 985 and 1055 CE and Indian Ocean history resists crude civilizational stereotypes. Both the Sailendra monarchs of Sumatran Srivijaya and the Tamil Chola emperors of Thanjavur built prosperity on the same monsoon shipping lanes linking South Indian weavers, Malacca camphor forests, and Song Chinese porcelain markets at Guangzhou.",
        "Recorded in copperplate charters at Leiden (Smaller and Larger Leiden Grants), Srivijaya's king Mara Vijayottungavarman endowed the Chudamani Vihara at Nagapattinam with Rajaraja I's royal blessing. Yet maritime toll disputes and China-bound diplomacy turned partners into rivals in 1025, when Rajendra I dispatched ships across the Bay of Bengal to strike fourteen Srivijayan ports from Palembang to Kadaram (Kedah).",
      ],
      watchFor: [
        "Transnational merchant guilds like the Ayyavole 500 and Manigramam erected Tamil inscriptions in Sumatra, Thailand, and Quanzhou.",
        "Notice the Cleveland Museum's 11th-century Chola Nataraja bronze—cast from the exact temple-guild foundry culture active during Rajendra I's reign.",
      ],
      citations: ["wpSrivijayaChola", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-nagapattinam-palembang-1025",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: { name: "Nagapattinam (Chola Coast)", coords: [79.84, 10.77] },
        to: { name: "Palembang & Kedah (Srivijaya)", coords: [104.745, -2.976] },
        yearSpan: [1025, 1025],
        label: "Rajendra I's 1025 Bay of Bengal Expedition",
        summary:
          "Chola warships crossed open ocean to raid fourteen Srivijayan harbor polities across Sumatra and the Malay Peninsula.",
        citations: ["wpSrivijayaChola", "wdSpine"],
      },
      {
        id: "arc-srivijaya-song-guangzhou",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Palembang (Srivijaya)", coords: [104.745, -2.976] },
        to: { name: "Guangzhou & Quanzhou (Song)", coords: [113.26, 23.13] },
        yearSpan: [985, 1055],
        label: "Sumatra–Song Porcelain & Spice Corridor",
        summary:
          "Both Srivijaya and Chola courts dispatched multiple tribute-trade embassies to Song China seeking direct silk and porcelain access.",
        citations: ["wpSrivijayaChola"],
      },
      {
        id: "arc-srivijaya-nagapattinam-vihara",
        kind: "pilgrimage",
        lenses: ["beliefs", "peoples"],
        from: { name: "Palembang (Sailendra Court)", coords: [104.745, -2.976] },
        to: { name: "Chudamani Vihara, Nagapattinam", coords: [79.84, 10.77] },
        yearSpan: [1005, 1020],
        label: "Chudamani Vihara Royal Endowment",
        summary:
          "Before the 1025 rupture, Srivijaya and Chola monarchs co-sponsored a coastal Buddhist temple for traveling Southeast Asian sailors.",
        citations: ["wpSrivijayaChola"],
      },
    ],
    dynastyTree: [
      {
        id: "chola-rajaraja",
        name: "Rajaraja Chola I",
        role: "Chola Emperor",
        reignLabel: "r. 985–1014 CE",
        startYear: 985,
        endYear: 1014,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Built Thanjavur's Brihadisvara temple, welcomed Srivijaya's Nagapattinam endowment, and integrated Kerala and northern Sri Lanka.",
        citations: ["wpSrivijayaChola"],
      },
      {
        id: "chola-rajendra",
        name: "Rajendra Chola I",
        role: "Chola Emperor",
        reignLabel: "r. 1014–1044 CE",
        startYear: 1014,
        endYear: 1044,
        parentIds: ["chola-rajaraja"],
        edgeKind: "parent",
        highlight: true,
        entitySlug: "rajendra-chola",
        qid: "Q211483",
        ...optMedia("portrait", imgRajendra),
        blurb:
          "Projected Chola armies to the Ganges and fleets across the Malacca Strait in 1025 while sending embassies to Song China.",
        citations: ["wpSrivijayaChola", "wdSpine"],
      },
      {
        id: "chola-rajadhiraja",
        name: "Rajadhiraja Chola I",
        role: "Chola Emperor",
        reignLabel: "r. 1044–1054 CE",
        startYear: 1044,
        endYear: 1054,
        parentIds: ["chola-rajendra"],
        edgeKind: "parent",
        blurb:
          "Preserved Chola dominance across South India and maintained maritime links with Kedah.",
        citations: ["wpSrivijayaChola"],
      },
    ],
    contemporaries: [
      {
        id: "c-rajendra-1025",
        name: "Rajendra Chola I",
        role: "Chola Emperor",
        place: "Gangaikonda Cholapuram",
        region: "south-asia",
        birthYear: 971,
        deathYear: 1044,
        entitySlug: "rajendra-chola",
        qid: "Q211483",
        ...optMedia("portrait", imgRajendra),
        blurb:
          "Commanded South India's most ambitious trans-oceanic fleet across Sumatra and the Malay Peninsula in 1025.",
        citations: ["wpSrivijayaChola", "wdSpine"],
      },
      {
        id: "c-atisa-1025",
        name: "Atiśa Dīpaṃkara Śrījñāna",
        role: "Buddhist Philosopher & Traveler",
        place: "Vikramashila → Palembang → Tibet",
        region: "south-asia",
        birthYear: 982,
        deathYear: 1054,
        blurb:
          "Sailed from Bengal to Srivijaya around 1012–1025 to study bodhicitta with master Dharmakīrtiśrī before reforming Tibetan Buddhism.",
        citations: ["wdSpine"],
      },
      {
        id: "c-albiruni-1025",
        name: "Al-Biruni",
        role: "Khwarazmian Polymath & Indologist",
        place: "Ghazni / Nandana",
        region: "central-asia-steppe",
        birthYear: 973,
        deathYear: 1048,
        blurb:
          "Calculated Earth's radius in Punjab and compiled Sanskrit astronomy into Arabic Kitab al-Hind during the 1020s.",
        citations: ["wdSpine"],
      },
      {
        id: "c-renzong-1025",
        name: "Emperor Renzong of Song",
        role: "Northern Song Emperor",
        place: "Kaifeng",
        region: "east-asia",
        birthYear: 1010,
        deathYear: 1063,
        blurb:
          "Presided over Song China's maritime trade boom as Chola and Srivijayan missions competed for Guangzhou privileges.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-chola-temple-guilds",
        kind: "artifact",
        facet: "rulers",
        name: "Chola Temple Guilds & Maritime Charters",
        subtitle: "Kaveri architecture, Leiden grants & Ayyavole traders",
        dateLabel: "985–1055 CE",
        region: "south-asia",
        coords: [79.13, 10.79],
        shortBlurb:
          "Stone inscriptions and bronze workshops linking village assemblies, kingship, and overseas merchant guilds.",
        longBlurb:
          "Chola ports like Nagapattinam handled royal elephants, Chinese celadon, camphor, and South Indian cottons across the eastern seas.",
        ...optMedia("media", imgCholaTemple),
        entitySlug: "chola-dynasty",
        qid: "Q151148",
        citations: ["wpSrivijayaChola", "wdSpine"],
      },
      {
        id: "e-srivijaya-palembang",
        kind: "event",
        facet: "exchange",
        name: "Srivijaya's Sumatran Strait Entrepôts",
        subtitle: "Palembang, Jambi & Kedah maritime federation",
        dateLabel: "c. 650–1275 CE",
        region: "southeast-asia-oceania",
        coords: [104.745, -2.976],
        shortBlurb:
          "Malay harbor network mediating spice, resin, and gold traffic between the Indian Ocean and South China Sea.",
        longBlurb:
          "As attested by both Sanskrit steles and Chinese Song Shi records, Srivijaya acted simultaneously as a shipping clearinghouse and international center of Buddhist study.",
        entitySlug: "srivijaya",
        qid: "Q234197",
        citations: ["wpSrivijayaChola", "cliopatria"],
      },
      {
        id: "e-chola-naval-raid-1025",
        kind: "event",
        facet: "conflict",
        name: "1025 Chola Naval Expedition Across Srivijaya",
        subtitle: "Trans-oceanic fleet raid on Kadaram and Palembang",
        dateLabel: "1025 CE",
        region: "southeast-asia-oceania",
        coords: [104.745, -2.976],
        shortBlurb:
          "Rajendra Chola I dispatched a blue-water fleet across the Bay of Bengal, raiding Srivijayan ports from Palembang to Kedah.",
        longBlurb:
          "Recorded on the Thanjavur stone inscription, the 1025 campaign briefly shattered Srivijaya's strait toll monopoly and reshaped Indian Ocean maritime alliances.",
        ...optMedia("media", imgRajendra),
        entitySlug: "rajendra-chola",
        qid: "Q211483",
        citations: ["wpSrivijayaChola", "wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpSrivijayaChola", "wdSpine", "cliopatria"]),
  };

  attachMuseumArtifact(
    dossier,
    museumById,
    "cma-1930.331",
    "craft",
    "11th-century Tamil Nadu Chola bronze Shiva Nataraja cast by temple metalworkers.",
    "Exemplifies the high-tin lost-wax bronze metallurgy flourishing under Rajaraja I and Rajendra I as Chola guilds sailed east across Sumatra.",
    ["wpSrivijayaChola"],
  );
  return dossier;
}

export async function buildS4DossiersAncient(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier[]> {
  return Promise.all([
    buildUrukIndusDossier(m),
    buildAlexandriaMauryaDossier(m, museumById),
    buildChanganSogdianaDossier(m),
    buildBaghdadDossier(m, museumById),
    buildCordobaDossier(m),
    buildSrivijayaCholaDossier(m, museumById),
  ]);
}

import type { Qid } from "@palimpsest/schema";
import {
  BRAIDED_ANCIENT_A_BRIDGE_WHY,
  BRAIDED_ANCIENT_A_SPECS,
} from "./core-catalog-braided-ancient-a.ts";
import {
  BRAIDED_ANCIENT_B_BRIDGE_WHY,
  BRAIDED_ANCIENT_B_SPECS,
} from "./core-catalog-braided-ancient-b.ts";
import {
  BRAIDED_MODERN_A_BRIDGE_WHY,
  BRAIDED_MODERN_A_SPECS,
} from "./core-catalog-braided-modern-a.ts";
import {
  BRAIDED_MODERN_B_BRIDGE_WHY,
  BRAIDED_MODERN_B_SPECS,
} from "./core-catalog-braided-modern-b.ts";
import { EXPANSION_BRIDGE_WHY, EXPANSION_DOSSIER_SPECS } from "./core-catalog-expansion.ts";
import { M4_BRIDGE_WHY, M4_DOSSIER_SPECS } from "./core-catalog-m4.ts";
import { M5_BRIDGE_WHY, M5_DOSSIER_SPECS } from "./core-catalog-m5.ts";
import {
  MODERN_SCIENCE_BRIDGE_WHY,
  MODERN_SCIENCE_DOSSIER_SPECS,
} from "./core-catalog-modern-science.ts";
import { P6_BRIDGE_WHY, P6_DOSSIER_SPECS } from "./core-catalog-p6.ts";
import { P7_BRIDGE_WHY, P7_DOSSIER_SPECS } from "./core-catalog-p7.ts";
import { P8_BRIDGE_WHY, P8_DOSSIER_SPECS } from "./core-catalog-p8.ts";
import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

export type { CoreDossierSpec, CoreEntitySpec, CoreVoiceSpec } from "./core-catalog-types.ts";

export const CORE_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "babylon-hammurabi-1750bce",
    kind: "place",
    title: "Babylon, Mari & Code of Hammurabi (1750 BCE)",
    subtitle:
      "Akkadian diplomacy, tin caravans from Elam, and Old Babylonian stele law on the Euphrates",
    eraLabel: "Middle Bronze Age · 1792–1750 BCE",
    focalYear: -1750,
    yearSpan: [-1792, -1750],
    region: "west-asia-north-africa",
    coords: [44.42, 32.54],
    zoom: 4.1,
    primaryQid: "Q5684",
    wpTitle: "Babylon",
    headline:
      "Before Babylon unified southern Mesopotamia, tin caravans and cuneiform letters wired palaces from Mari to Hazor.",
    paragraphs: [
      "Eighteenth-century BCE Mesopotamia functioned as a multipolar diplomatic network written in Akkadian on baked clay. Royal archives unearthed at Mari on the middle Euphrates track Amorite kings negotiating water rights, grain shipments, and tin imports flowing westward from Iranian plateaus via Susa toward Syria and Canaan.",
      "Hammurabi's basalt stele codified commercial contracts, irrigation liability, tavern regulation, and social penalties alongside temples to Marduk and Shamash, turning Babylon into a literate river-junction capital.",
    ],
    watchFor: [
      "Bronze metallurgy forced urban workshops in Syria and Babylon to import tin across hundreds of kilometers from Central Asia and Elam.",
      "Mari letters preserve women scribes, diplomat queens like Shibtu, and treaty oaths swapped across rival Amorite courts.",
    ],
    arcs: [
      {
        id: "arc-babylon-mari-tin",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Susa / Elam", [48.25, 32.19]],
        to: ["Mari (Euphrates)", [40.89, 34.55]],
        label: "Elam–Mari Bronze & Tin Relay",
        summary:
          "Overland donkey caravans carried Iranian tin and lapis lazuli into Syrian bronze foundries.",
      },
      {
        id: "arc-babylon-larsa-shock",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Babylon", [44.42, 32.54]],
        to: ["Mari & Larsa", [45.85, 31.29]],
        label: "Hammurabi's River Consolidation",
        summary:
          "Dynastic campaigns absorbed Larsa, Eshnunna, and Mari into one Euphrates tax state.",
      },
      {
        id: "arc-babylon-shamash-law",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Sippar (Shamash)", [44.26, 33.06]],
        to: ["Babylon", [44.42, 32.54]],
        label: "Akkadian Cuneiform Law & Temple Courts",
        summary:
          "Inscribed basalt stelae bound oath-taking, temple judges, and river merchants across Babylonia.",
      },
    ],
    beacons: [
      {
        id: "b-babylon-1750bce",
        title: "Babylon & the Code of Hammurabi",
        placeLabel: "Babylon, Iraq",
        hook: "Basalt stele laws, Amorite statecraft, and tin caravans linking Elam to Syria.",
        lenses: ["peoples", "beliefs", "voices", "shocks"],
      },
    ],
    rulers: [
      {
        name: "Sin-Muballit",
        role: "King of Babylon",
        reignLabel: "r. c. 1812–1793 BCE",
        startYear: -1812,
        endYear: -1793,
        blurb:
          "Fortified Babylonia's canal towns along the central Euphrates prior to Hammurabi's expansion.",
      },
      {
        name: "Hammurabi",
        role: "King of Babylonia",
        reignLabel: "r. c. 1792–1750 BCE",
        startYear: -1792,
        endYear: -1750,
        qid: "Q36359",
        highlight: true,
        blurb: "United southern Mesopotamia and issued the famous 282-clause Akkadian legal stele.",
      },
      {
        name: "Samsu-iluna",
        role: "King of Babylonia",
        reignLabel: "r. c. 1749–1712 BCE",
        startYear: -1749,
        endYear: -1712,
        blurb:
          "Defended Babylonian river towns amid Kassite migrations and southern Sealand revolts.",
      },
    ],
    contemporaries: [
      {
        name: "Zimri-Lim",
        role: "King of Mari",
        place: "Mari, Syria",
        region: "west-asia-north-africa",
        birthYear: -1810,
        deathYear: -1761,
        blurb:
          "Built Mari's archive-filled palace and traded tin and wine with Minoan Crete and Canaan.",
      },
      {
        name: "Rim-Sin I",
        role: "King of Larsa",
        place: "Larsa, Sumer",
        region: "west-asia-north-africa",
        birthYear: -1822,
        deathYear: -1763,
        blurb: "Ruled Sumer's southern cities for sixty years before Hammurabi's conquest.",
      },
      {
        name: "Neferhotep I",
        role: "13th Dynasty Pharaoh",
        place: "Thebes, Egypt",
        region: "africa",
        birthYear: -1780,
        deathYear: -1720,
        blurb: "Maintained Egyptian trade contacts with Byblos along the Levantine cedar coast.",
      },
    ],
    entities: [
      {
        slug: "hammurabi",
        qid: "Q36359",
        wpTitle: "Hammurabi",
        kind: "person",
        facet: "rulers",
        name: "Hammurabi of Babylon",
        subtitle: "Sixth Amorite King of Babylon",
        dateLabel: "r. 1792–1750 BCE",
        shortBlurb:
          "Forged Old Babylonia through canal diplomacy and engraved royal law on black basalt.",
        longBlurb:
          "Hammurabi combined coalition warfare with meticulous correspondence, dictating waterworks, judge oversight, and standardized contracts across Mesopotamia.",
        coords: [44.42, 32.54],
        facts: [
          ["Capital", "Babylon"],
          ["Script", "Akkadian cuneiform"],
        ],
        relatedSlugs: ["code-of-hammurabi", "ur-nammu"],
      },
      {
        slug: "code-of-hammurabi",
        qid: "Q93304",
        wpTitle: "Code of Hammurabi",
        kind: "work",
        facet: "beliefs",
        name: "Code of Hammurabi",
        subtitle: "282-clause Old Babylonian diorite stele",
        dateLabel: "c. 1755 BCE",
        shortBlurb:
          "Inscribed legal treatise regulating contracts, irrigation canals, fees, and court witnesses.",
        longBlurb:
          "Set upright in temple precincts, the stele opens with Shamash handing justice symbols to Hammurabi before enumerating wages, marriage dowries, and merchant liability.",
        coords: [48.25, 32.19],
        facts: [
          ["Language", "Old Babylonian Akkadian"],
          ["Medium", "2.25 m carved basalt stele"],
        ],
        relatedSlugs: ["hammurabi"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Prologue to the Code of Hammurabi (King translation)",
      author: "Hammurabi of Babylon (tr. L. W. King, 1903)",
      dateline: "Babylon · c. 1755 BCE",
      year: -1750,
      origin: ["Babylon", [44.42, 32.54]],
      wikisourceTitle: "Codex Hammurabi (King translation)",
      wikisourceKeyword: "Babylon",
      wikisourceMaxChars: 800,
      fallbackExcerpt:
        "When Anu the Sublime and Bel assigned to Marduk the rule over all mankind, they named Babylon by its illustrious name and established in its midst an everlasting kingdom to cause justice to prevail in the land.",
      editorialContext:
        "Public-domain 1903 English translation of the Old Babylonian stele excavated at Susa, preserved on Wikisource.",
    },
  },
  {
    slug: "hatshepsut-punt-1470bce",
    kind: "place",
    title: "Thebes, Deir el-Bahari & Punt Expedition (1470 BCE)",
    subtitle:
      "Female pharaoh Hatshepsut dispatches Red Sea ships for live myrrh trees, ebony, and gold",
    eraLabel: "New Kingdom Egypt · 1479–1458 BCE",
    focalYear: -1470,
    yearSpan: [-1479, -1458],
    region: "africa",
    coords: [32.61, 25.74],
    zoom: 4.0,
    primaryQid: "Q129234",
    wpTitle: "Hatshepsut",
    headline:
      "Carved into limestone reliefs at Deir el-Bahari, Hatshepsut's fleet sailed the Red Sea to transplant living incense trees.",
    paragraphs: [
      "Five Nile vessels built for Queen-Pharaoh Hatshepsut crossed desert portage to the Red Sea and sailed south to the Land of Punt—along the Eritrean and Somali coast—returning with live frankincense and myrrh saplings planted in Theban temple terraces, plus baboons, leopard skins, and electrum.",
      "Diplomatically, New Kingdom Egypt balanced Mitanni and Canaanite city-states while Nubian gold mines and temple workshops funded monumental architecture across Karnak and Luxor.",
    ],
    watchFor: [
      "Deir el-Bahari reliefs record both Egyptian sailors and Puntite rulers Queen Ati and Chief Parahu trading peacefully on shore.",
      "Incense imports linked temple rituals along the Nile directly to Horn of Africa botanical ecology.",
    ],
    arcs: [
      {
        id: "arc-thebes-punt-1470bce",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Thebes / Mersa Gawasis", [33.94, 26.55]],
        to: ["Land of Punt (Horn of Africa)", [40.5, 13.5]],
        label: "Hatshepsut's Red Sea Voyage to Punt",
        summary:
          "Seagoing Egyptian fleets fetched live myrrh trees, cinnamon, ivory, and gold from the southern Red Sea.",
      },
      {
        id: "arc-thebes-byblos-cedar",
        kind: "diplomacy",
        lenses: ["peoples", "routes"],
        from: ["Thebes", [32.61, 25.74]],
        to: ["Byblos (Levant)", [35.65, 34.12]],
        label: "Nile–Byblos Cedar & Diplomacy Axis",
        summary:
          "Levantine ports supplied Lebanese cedar timbers for Egypt's sacred river barges and Red Sea hulls.",
      },
    ],
    beacons: [
      {
        id: "b-hatshepsut-1470bce",
        title: "Hatshepsut's Fleet to the Land of Punt",
        placeLabel: "Thebes, Egypt",
        hook: "Red Sea ships carried live myrrh saplings and gold back to Deir el-Bahari.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    rulers: [
      {
        name: "Thutmose II",
        role: "18th Dynasty Pharaoh",
        reignLabel: "r. c. 1493–1479 BCE",
        startYear: -1493,
        endYear: -1479,
        blurb: "Secured Upper Nubia while Hatshepsut served as Great Royal Wife.",
      },
      {
        name: "Hatshepsut",
        role: "Pharaoh of Egypt",
        reignLabel: "r. c. 1479–1458 BCE",
        startYear: -1479,
        endYear: -1458,
        qid: "Q129234",
        highlight: true,
        blurb:
          "Reigned over two decades of prosperity, launching the Punt Red Sea voyage and Karnak obelisks.",
      },
      {
        name: "Thutmose III",
        role: "Pharaoh of Egypt",
        reignLabel: "r. c. 1479–1425 BCE",
        startYear: -1479,
        endYear: -1425,
        blurb: "Co-ruled with Hatshepsut before leading seventeen Levantine campaigns.",
      },
    ],
    contemporaries: [
      {
        name: "Senenmut",
        role: "Royal Architect & Steward",
        place: "Thebes, Egypt",
        region: "africa",
        birthYear: -1515,
        deathYear: -1462,
        blurb: "Designed Hatshepsut's terraced mortuary temple at Deir el-Bahari.",
      },
      {
        name: "Idrimi of Alalakh",
        role: "Syrian Vassal King",
        place: "Alalakh, Syria",
        region: "west-asia-north-africa",
        birthYear: -1505,
        deathYear: -1455,
        blurb:
          "Carved his autobiographical refugee-to-throne memoir on a basalt statue under Mitanni overlordship.",
      },
    ],
    entities: [
      {
        slug: "hatshepsut",
        qid: "Q129234",
        wpTitle: "Hatshepsut",
        kind: "person",
        facet: "rulers",
        name: "Hatshepsut",
        subtitle: "Female Pharaoh of Egypt's 18th Dynasty",
        dateLabel: "r. 1479–1458 BCE",
        shortBlurb:
          "Pioneered Red Sea voyages to Punt and monumental stone architecture at Deir el-Bahari.",
        longBlurb:
          "Assuming full pharaonic regalia as co-regent, Hatshepsut emphasized maritime trade, temple endowments, and peaceful diplomacy over constant warfare.",
        coords: [32.61, 25.74],
        facts: [
          ["Dynasty", "Eighteenth Dynasty of Egypt"],
          ["Temple", "Deir el-Bahari"],
        ],
        relatedSlugs: ["land-of-punt"],
      },
      {
        slug: "land-of-punt",
        qid: "Q282350",
        wpTitle: "Land of Punt",
        kind: "event",
        facet: "exchange",
        name: "Punt Maritime Expedition",
        subtitle: "Nile-to-Red Sea frankincense voyage",
        dateLabel: "c. 1470 BCE",
        shortBlurb: "Five ships returned from the Horn of Africa with living myrrh trees and gold.",
        longBlurb:
          "Archaeological ship timbers and rope coils at Mersa Gawasis on Egypt's Red Sea coast corroborate Deir el-Bahari's vivid ship reliefs.",
        coords: [40.5, 13.5],
        facts: [["Cargo", "Myrrh trees, incense resin, ebony, ivory"]],
        relatedSlugs: ["hatshepsut"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Herodotus — Histories, Book II (Egyptian Fleets Along the Erythraean Sea)",
      author: "Herodotus of Halicarnassus (tr. George Rawlinson, 1858)",
      dateline: "Memphis / Nile Valley (preserving New Kingdom maritime memory) · c. 430 BCE",
      year: -430,
      origin: ["Thebes / Memphis", [32.61, 25.74]],
      destination: ["Red Sea / Punt", [40.5, 13.5]],
      wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 2",
      wikisourceKeyword: "Sesostris",
      fallbackExcerpt:
        "Passing over these monarchs, therefore, I shall speak of the king who reigned next, whose name was Sesostris. He, the priests said, first of all proceeded in a fleet of ships of war from the Arabian gulf along the shores of the Erythraean sea, subduing the nations as he went, until he finally reached a sea which could not be navigated by reason of the shoals.",
      editorialContext:
        "Public-domain Rawlinson translation on Wikisource recording Egyptian temple priests' enduring memory of royal Red Sea fleets sailing southward along the Horn of Africa.",
    },
  },
  {
    slug: "bronze-age-collapse-1177bce",
    kind: "year",
    hostPolitySlug: "hittites",
    title: "1177 BCE: Late Bronze Age Collapse & Alphabet Shores",
    subtitle:
      "Ugarit's last oven letters, Hattusa's ash layers, and Ramesses III's Nile delta battle",
    eraLabel: "Late Bronze Transition · 1200–1150 BCE",
    focalYear: -1177,
    yearSpan: [-1200, -1150],
    region: "west-asia-north-africa",
    coords: [35.78, 35.6],
    zoom: 3.6,
    primaryQid: "Q1059758",
    wpTitle: "Late Bronze Age collapse",
    headline:
      "Within fifty years, Mycenae, Hattusa, and Ugarit fell in a systems crisis of drought, severed tin routes, and maritime raids.",
    paragraphs: [
      "Around 1185–1177 BCE, interconnected Bronze Age palaces across the eastern Mediterranean collapsed together. Unfired clay tablets found inside a kiln at Ugarit preserve frantic diplomatic dispatches pleading for grain and warning of enemy ships along the Syrian coast moments before the city burned.",
      "While Hittite Anatolia and Mycenaean palatial Linear B vanished, ironworking scaled rapidly across Cyprus and the Levant and alphabetic consonantal writing survived among coastal Phoenician towns.",
    ],
    watchFor: [
      "Bronze required both Cypriot copper and distant Afghan/Iranian tin—when maritime trade frayed, iron tools replaced bronze.",
      "Medinet Habu temple walls in Egypt depict the 1177 BCE Nile Delta sea battle against confederated Sea Peoples.",
    ],
    arcs: [
      {
        id: "arc-hattusa-ugarit-nile-1177",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Hattusa (Anatolia)", [34.61, 40.02]],
        to: ["Medinet Habu (Egypt)", [32.6, 25.72]],
        label: "1177 BCE Eastern Mediterranean Crisis Corridor",
        summary:
          "Palace destructions, grain shortages, and maritime migrations rippled from Anatolia through Ugarit to the Nile Delta.",
      },
      {
        id: "arc-ugarit-alphabet-shores",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Ugarit (Syria)", [35.78, 35.6]],
        to: ["Byblos & Cyprus", [35.65, 34.12]],
        label: "Surviving Alphabetic & Iron Transitions",
        summary:
          "As complex palace syllabaries collapsed, compact Phoenician-Canaanite alphabets and iron bloomeries spread.",
      },
    ],
    beacons: [
      {
        id: "b-collapse-1177bce",
        title: "1177 BCE: Late Bronze Age Collapse",
        placeLabel: "Ugarit & Eastern Med",
        hook: "Famine letters, ruined palaces, and the leap from tin-bronze networks to Iron Age alphabets.",
        lenses: ["shocks", "peoples", "craft", "beliefs"],
      },
    ],
    rulers: [
      {
        name: "Ramesses III",
        role: "20th Dynasty Pharaoh",
        reignLabel: "r. 1186–1155 BCE",
        startYear: -1186,
        endYear: -1155,
        qid: "Q1528",
        highlight: true,
        blurb: "Halted sea and land invasions at Egypt's delta borders during year 8 of his reign.",
      },
      {
        name: "Suppiluliuma II",
        role: "Last Great King of Hatti",
        reignLabel: "r. c. 1207–1178 BCE",
        startYear: -1207,
        endYear: -1178,
        blurb:
          "Fought naval engagements off Cyprus before the Hittite capital Hattusa was abandoned.",
      },
    ],
    contemporaries: [
      {
        name: "Ammurapi of Ugarit",
        role: "Last King of Ugarit",
        place: "Ugarit, Syria",
        region: "west-asia-north-africa",
        birthYear: -1225,
        deathYear: -1180,
        blurb: "Sent urgent cuneiform appeals to Alashiya (Cyprus) just before Ugarit burned.",
      },
      {
        name: "Shutruk-Nakhunte",
        role: "King of Elam",
        place: "Susa, Iran",
        region: "west-asia-north-africa",
        birthYear: -1205,
        deathYear: -1155,
        blurb: "Carried Hammurabi's basalt stele from Babylonia to Susa as royal tribute.",
      },
    ],
    entities: [
      {
        slug: "ramesses-iii",
        qid: "Q1528",
        wpTitle: "Ramesses III",
        kind: "person",
        facet: "conflict",
        name: "Ramesses III",
        subtitle: "Defender of the Nile Delta in 1177 BCE",
        dateLabel: "r. 1186–1155 BCE",
        shortBlurb:
          "Inscribed the Medinet Habu battle reliefs recording the clash with Sea Peoples.",
        longBlurb:
          "Ramesses III weathered both external maritime confederations and the earliest recorded workers' strike by Deir el-Medina tomb artisans.",
        coords: [32.6, 25.72],
        facts: [["Monument", "Medinet Habu mortuary temple"]],
        relatedSlugs: ["ugarit-archive", "hattusa-citadel"],
      },
      {
        slug: "ugarit-archive",
        qid: "Q191369",
        wpTitle: "Ugarit",
        kind: "event",
        facet: "voices",
        name: "Ugarit's Final Clay Dispatches",
        subtitle: "Late Bronze Mediterranean port archive",
        dateLabel: "c. 1185 BCE",
        shortBlurb:
          "Kiln tablets preserve messages begging for food while undefended coastal towns fell.",
        longBlurb:
          "Ugarit's scribes wrote in at least eight languages and invented a thirty-sign cuneiform alphabet alongside Hurrian musical notation.",
        coords: [35.78, 35.6],
        facts: [["Scripts", "Akkadian & Ugaritic alphabet"]],
        relatedSlugs: ["ramesses-iii", "hattusa-citadel"],
      },
      {
        slug: "hattusa-citadel",
        qid: "Q181007",
        wpTitle: "Hattusa",
        kind: "event",
        facet: "conflict",
        name: "Fall of Hittite Hattusa",
        subtitle: "Anatolian imperial capital abandonment",
        dateLabel: "c. 1180 BCE",
        shortBlurb:
          "Granaries emptied and royal archives ceased as central Anatolian palace networks collapsed.",
        longBlurb:
          "Tree-ring and paleoclimate pollen evidence from Anatolia points to multi-year droughts compounding civil wars across the Hittite plateau.",
        coords: [34.61, 40.02],
        facts: [["Region", "Central Anatolia (Boğazkale)"]],
        relatedSlugs: ["ugarit-archive"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Homer — The Odyssey, Book I (Memory of the Post-Trojan Mediterranean Upheaval)",
      author: "Homer (tr. Samuel Butler, 1900)",
      dateline: "Aegean & Eastern Mediterranean · c. 8th c. BCE",
      year: -750,
      origin: ["Aegean / Troy", [26.24, 39.96]],
      destination: ["Eastern Mediterranean", [35.78, 35.6]],
      wikisourceTitle: "The Odyssey (Butler)/Book I",
      fallbackExcerpt:
        "Tell me, oh Muse, of that ingenious hero who travelled far and wide after he had sacked the famous town of Troy. Many cities did he visit, and many were the nations with whose manners and customs he was acquainted.",
      editorialContext:
        "Public-domain 1900 Samuel Butler translation on Wikisource preserving Aegean epic memory of maritime wandering and palace collapse following the Late Bronze Age crisis.",
    },
  },
  {
    slug: "carthage-phoenicia-800bce",
    kind: "place",
    title: "Tyre to Carthage: Phoenician Ships & the Alphabet (800 BCE)",
    subtitle: "Purple dye workshops, Mediterranean tin ports, and how 22 letters rewired literacy",
    eraLabel: "Iron Age Mediterranean · 820–750 BCE",
    focalYear: -800,
    yearSpan: [-820, -750],
    region: "africa",
    coords: [10.32, 36.85],
    zoom: 3.4,
    primaryQid: "Q6343",
    wpTitle: "Carthage",
    headline:
      "Phoenician sailors carried silver, Murex purple cloth, and a twenty-two-letter alphabet from Tyre across Tunisia to Atlantic Spain.",
    paragraphs: [
      "Leaving Levantine harbors at Tyre and Sidon, Phoenician mariners founded Qart-Hadasht (Carthage) in Tunisia alongside trading stations in Sardinia, Sicily, and Gadir (Cádiz) past Gibraltar—linking Iberian silver mines directly to Near Eastern tribute economies.",
      "With every merchant manifest came the Phoenician abjad: twenty-two phonetic signs that Greek, Etruscan, Iberian, and later Latin scribes adapted with vowel markers, democratizing writing far beyond priestly guilds.",
    ],
    watchFor: [
      "Greek letter names—alpha, beta, gamma, delta—preserve their Semitic origins (aleph, beth, gimel, daleth).",
      "Carthage quickly outgrew its Tyrian colony roots to anchor North African agriculture and maritime trade.",
    ],
    arcs: [
      {
        id: "arc-tyre-carthage-gadir",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Tyre (Lebanon)", [35.2, 33.27]],
        to: ["Carthage & Gadir (Cádiz)", [-6.29, 36.53]],
        label: "Tyre–Carthage–Gadir Silver Corridor",
        summary:
          "Phoenician galleys bridged Levantine purple-dye ports with Tunisian farms and Atlantic Iberian silver.",
      },
      {
        id: "arc-phoenician-alphabet-spread",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Byblos / Tyre", [35.2, 33.27]],
        to: ["Euboea & Etruria", [23.6, 38.45]],
        label: "Phoenician Alphabet Transmission",
        summary:
          "Twenty-two phonetic consonants crossed Aegean trading posts into Greek, Etruscan, and Italic alphabets.",
      },
    ],
    beacons: [
      {
        id: "b-carthage-800bce",
        title: "Carthage & the Phoenician Alphabet",
        placeLabel: "Carthage, Tunisia",
        hook: "Maritime silver corridors and the twenty-two-letter script that reshaped Mediterranean literacy.",
        lenses: ["beliefs", "routes", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Pygmalion of Tyre",
        role: "King of Tyre",
        reignLabel: "r. c. 831–785 BCE",
        startYear: -831,
        endYear: -785,
        blurb: "Reigned over Tyre's western colonizing boom extending to Cyprus and North Africa.",
      },
      {
        name: "Dido (Elissa)",
        role: "Traditional Founder of Carthage",
        reignLabel: "trad. c. 814 BCE",
        startYear: -814,
        endYear: -785,
        blurb:
          "Remembered in Tyrian and Roman memory as leader of the Punic migration to Tunis Bay.",
      },
    ],
    contemporaries: [
      {
        name: "Adad-nirari III",
        role: "King of Assyria",
        place: "Nimrud, Iraq",
        region: "west-asia-north-africa",
        birthYear: -825,
        deathYear: -783,
        blurb:
          "Exact tribute demands from Assyria pushed Levantine coastal cities to seek western silver.",
      },
      {
        name: "King Xuan of Zhou",
        role: "Zhou King",
        place: "Haojing, China",
        region: "east-asia",
        birthYear: -862,
        deathYear: -782,
        blurb: "Presided over late Western Zhou bronze inscriptions and frontier campaigns.",
      },
    ],
    entities: [
      {
        slug: "carthage-founding",
        qid: "Q6343",
        wpTitle: "Carthage",
        kind: "event",
        facet: "exchange",
        name: "Carthage (Qart-Hadasht)",
        subtitle: "Punic Mediterranean metropolis",
        dateLabel: "c. 814 BCE onward",
        shortBlurb:
          "Founded on Tunis Bay, Carthage commanded Mediterranean sea lanes for six centuries.",
        longBlurb:
          "Positioned along the narrow Sicilian Strait, Carthage linked North African grain and olive estates to Sardinian copper and Iberian mines.",
        coords: [10.32, 36.85],
        facts: [
          ["Founding Metropolis", "Tyre"],
          ["Region", "Gulf of Tunis"],
        ],
        relatedSlugs: ["phoenician-alphabet"],
      },
      {
        slug: "phoenician-alphabet",
        qid: "Q26752",
        wpTitle: "Phoenician alphabet",
        kind: "work",
        facet: "beliefs",
        name: "Phoenician Alphabet (22 Letters)",
        subtitle: "Linear consonantal abjad script",
        dateLabel: "c. 1050–750 BCE",
        shortBlurb:
          "Ancestor of Greek, Latin, Arabic, Hebrew, and Aramaic alphabetic writing systems.",
        longBlurb:
          "Compact enough for shipboard captains and potters to scratch onto amphorae, the Phoenician script bypassed thousands of cuneiform or hieroglyphic signs.",
        coords: [35.65, 34.12],
        facts: [["Sign Count", "22 consonantal letters"]],
        relatedSlugs: ["carthage-founding"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "The Periplus of Hanno · Carthaginian Fleet Sailing Beyond the Pillars of Hercules",
      author: "Hanno the Navigator (tr. Wilfrid H. Schoff, 1913)",
      dateline: "Carthage (Temple of Baal Inscription) · c. 5th c. BCE",
      year: -480,
      origin: ["Carthage", [10.32, 36.85]],
      destination: ["Atlantic West Africa", [-6.29, 36.53]],
      wikisourceTitle: "The Periplus of Hanno/Chapter 1",
      wikisourceKeyword: "sixty",
      fallbackExcerpt:
        "It pleased the Carthaginians that Hanno should voyage outside the Pillars of Hercules, and found cities of the Libyphoenicians. And he set forth with sixty ships of fifty oars, and a multitude of men and women, to the number of thirty thousand, and with wheat and other provisions.",
      editorialContext:
        "Public-domain 1913 Schoff translation on Wikisource of the Carthaginian expedition account preserved from the Temple of Baal in Carthage.",
    },
  },
  {
    slug: "zhou-iron-chariots-650bce",
    kind: "place",
    title: "Luoyang & Qi: Spring-Autumn Iron & Salt Monopolies (650 BCE)",
    subtitle:
      "Cast-iron blast furnaces, Guan Zhong's state economics, and competing Chinese states",
    eraLabel: "Spring & Autumn Period · 685–620 BCE",
    focalYear: -650,
    yearSpan: [-685, -620],
    region: "east-asia",
    coords: [112.45, 34.62],
    zoom: 4.1,
    primaryQid: "Q307066",
    wpTitle: "Eastern Zhou",
    headline:
      "Before Europe cast molten iron in bulk, Spring-Autumn foundries in North China forged salt-and-iron state economies.",
    paragraphs: [
      "After the Zhou court shifted east to Luoyang, regional duchies competed fiercely in metallurgy, agriculture, and diplomacy. In Shandong's coastal state of Qi, minister Guan Zhong organized standardized iron-mining and sea-salt monopolies under Duke Huan—using fiscal revenue instead of aristocratic levies to project hegemonic order.",
      "Across Yellow and Yangtze river valleys, early liquid cast-iron metallurgy, multi-story bronze bell chimes, and codified interstate treaties transformed East Asian craft and political philosophy.",
    ],
    watchFor: [
      "Chinese bellows-driven furnaces reached liquid cast-iron temperatures nearly two millennia before European blast furnaces.",
      "Guan Zhong's salt-and-iron policies became the blueprint for centuries of East Asian fiscal statecraft.",
    ],
    arcs: [
      {
        id: "arc-luoyang-linzi-iron",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Linzi (Qi Iron & Salt)", [118.3, 36.82]],
        to: ["Luoyang (Zhou Capital)", [112.45, 34.62]],
        label: "Qi–Luoyang Salt, Bronze & Cast Iron",
        summary:
          "Coastal salt pans and cast-iron tools funded Qi's diplomacy toward the Eastern Zhou court at Luoyang.",
      },
      {
        id: "arc-zhou-chu-jiangnan",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Luoyang", [112.45, 34.62]],
        to: ["Ying (Chu, Hubei)", [112.19, 30.35]],
        label: "Spring-Autumn Chariot & Chu Frontier",
        summary:
          "Rival Qi, Jin, Qin, and southern Chu coalitions contested Yellow and Han river trade corridors.",
      },
    ],
    beacons: [
      {
        id: "b-zhou-650bce",
        title: "Eastern Zhou Cast Iron & Qi Statecraft",
        placeLabel: "Luoyang / Linzi, China",
        hook: "Liquid cast iron, salt economics, and multi-state leagues during the Spring and Autumn era.",
        lenses: ["craft", "peoples", "shocks"],
      },
    ],
    rulers: [
      {
        name: "Duke Huan of Qi",
        role: "First Spring-Autumn Hegemon",
        reignLabel: "r. 685–643 BCE",
        startYear: -685,
        endYear: -643,
        qid: "Q470108",
        highlight: true,
        blurb:
          "Elevated Qi to leadership among Zhou states alongside his chief minister Guan Zhong.",
      },
      {
        name: "Duke Wen of Jin",
        role: "Hegemon of Jin",
        reignLabel: "r. 636–628 BCE",
        startYear: -636,
        endYear: -628,
        blurb: "Defeated southern Chu armies at Chengpu to secure central Yellow River states.",
      },
    ],
    contemporaries: [
      {
        name: "Guan Zhong",
        role: "Statesman & Economist",
        place: "Linzi, Qi",
        region: "east-asia",
        birthYear: -720,
        deathYear: -645,
        qid: "Q457972",
        blurb: "Pioneered state salt-and-iron administration and price stabilization granaries.",
      },
      {
        name: "Ashurbanipal",
        role: "King of Assyria",
        place: "Nineveh, Iraq",
        region: "west-asia-north-africa",
        birthYear: -685,
        deathYear: -631,
        blurb: "Collected tens of thousands of Mesopotamian clay tablets inside Nineveh's library.",
      },
    ],
    entities: [
      {
        slug: "guan-zhong",
        qid: "Q457972",
        wpTitle: "Guan Zhong",
        kind: "person",
        facet: "craft",
        name: "Guan Zhong",
        subtitle: "Chancellor of Qi & fiscal innovator",
        dateLabel: "c. 720–645 BCE",
        shortBlurb:
          "Organized coastal salt and iron administration and diplomatic leagues in Spring-Autumn China.",
        longBlurb:
          "Credited in the Guanzi anthology with separating military command from merchant taxation while maintaining stable grain reserves.",
        coords: [118.3, 36.82],
        facts: [
          ["State", "Qi (Shandong)"],
          ["Legacy", "Guanzi fiscal doctrine"],
        ],
        relatedSlugs: ["duke-huan-of-qi"],
      },
      {
        slug: "duke-huan-of-qi",
        qid: "Q470108",
        wpTitle: "Duke Huan of Qi",
        kind: "person",
        facet: "rulers",
        name: "Duke Huan of Qi",
        subtitle: "First Ba (Hegemon) of Eastern Zhou",
        dateLabel: "r. 685–643 BCE",
        shortBlurb: "Brokered interstate pacts preserving nominal Zhou ceremonial unity.",
        longBlurb:
          "Convened multi-state conferences at Kuiqiu to check Chu expansion while patronizing Linzi's artisans and scholars.",
        coords: [118.3, 36.82],
        facts: [["Capital", "Linzi"]],
        relatedSlugs: ["guan-zhong"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Sun Tzu — The Art of War, Chapter I: Laying Plans (Spring & Autumn Statecraft)",
      author: "Sun Tzu (tr. Lionel Giles, 1910)",
      dateline: "Eastern Zhou States (Wu & Qi) · c. 5th c. BCE",
      year: -500,
      origin: ["Linzi / Eastern Zhou", [118.3, 36.82]],
      destination: ["Luoyang", [112.45, 34.62]],
      wikisourceTitle: "The Art of War (Giles)/Laying Plans",
      wikisourceKeyword: "war",
      fallbackExcerpt:
        "Sun Tzu said: The art of war is of vital importance to the State. It is a matter of life and death, a road either to safety or to ruin.",
      editorialContext:
        "Public-domain 1910 Lionel Giles translation on Wikisource emerging directly from the multi-state strategic competition of the Spring and Autumn era.",
    },
  },
  {
    slug: "persepolis-cyrus-539bce",
    kind: "place",
    title: "Pasargadae, Babylon & the Cyrus Cylinder (539 BCE)",
    subtitle:
      "Royal Road post horses, Imperial Aramaic chanceries, and tolerant empire across 3 continents",
    eraLabel: "Achaemenid Rise · 550–515 BCE",
    focalYear: -539,
    yearSpan: [-550, -515],
    region: "west-asia-north-africa",
    coords: [52.89, 29.93],
    zoom: 3.5,
    primaryQid: "Q389688",
    wpTitle: "Achaemenid Empire",
    headline:
      "From Sardis on the Aegean to Gandhara on the Indus, Persian satrapies coordinated tax, temples, and Aramaic post riders.",
    paragraphs: [
      "When Cyrus II entered Babylon in October 539 BCE without burning the city, the clay Cyrus Cylinder proclaimed restored sanctuaries and the repatriation of displaced peoples and sacred statues across Mesopotamia.",
      "Under Cyrus and Darius I, the 2,700-kilometer Royal Road, standardized silver sigloi and gold darics, and multilingual Aramaic–Elamite–Old Persian chanceries joined the Nile, Anatolia, Iran, and Punjab into one administrative grid.",
    ],
    watchFor: [
      "Elamite clay tablets from Persepolis itemize wages paid to male and female stonecutters—Elamite, Egyptian, Babylonian, Ionian, and Indian.",
      "Imperial Aramaic functioned as the single working chancery tongue from Upper Egypt to Bactria.",
    ],
    arcs: [
      {
        id: "arc-susa-sardis-royal-road",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Susa / Persepolis", [48.25, 32.19]],
        to: ["Sardis (Anatolia)", [28.04, 38.49]],
        label: "Achaemenid Royal Road Courier System",
        summary:
          "Relay post stations carried sealed Aramaic dispatches from Iran to the Aegean in under nine days.",
      },
      {
        id: "arc-babylon-aramaic-indus",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Babylon", [44.42, 32.54]],
        to: ["Taxila / Gandhara", [72.83, 33.75]],
        label: "Imperial Aramaic Chancery Belt",
        summary:
          "Persian satrapies spread Aramaic script into northern India, shaping early Kharoshthi alphabets.",
      },
    ],
    beacons: [
      {
        id: "b-persepolis-539bce",
        title: "Cyrus Cylinder & Persian Royal Road",
        placeLabel: "Persepolis & Babylon",
        hook: "Multilingual chanceries, temple restorations, and post couriers spanning Egypt to the Indus.",
        lenses: ["voices", "beliefs", "routes", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Cyrus the Great",
        role: "Founder of the Achaemenid Empire",
        reignLabel: "r. 559–530 BCE",
        startYear: -559,
        endYear: -530,
        qid: "Q8423",
        highlight: true,
        blurb: "United Media, Lydia, and Babylonia while championing local temple autonomy.",
      },
      {
        name: "Cambyses II",
        role: "King of Kings",
        reignLabel: "r. 530–522 BCE",
        startYear: -530,
        endYear: -522,
        blurb: "Extended Achaemenid administration into Egypt and Libya.",
      },
      {
        name: "Darius the Great",
        role: "King of Kings",
        reignLabel: "r. 522–486 BCE",
        startYear: -522,
        endYear: -486,
        blurb: "Constructed Persepolis, the Red Sea–Nile canal, and standardized coinage.",
      },
    ],
    contemporaries: [
      {
        name: "Nabonidus",
        role: "Last King of Neo-Babylonia",
        place: "Babylon & Tayma",
        region: "west-asia-north-africa",
        birthYear: -610,
        deathYear: -538,
        blurb:
          "Scholar-monarch who spent a decade in Arabian oasis Tayma before Cyrus took Babylon.",
      },
      {
        name: "Croesus of Lydia",
        role: "Lydian Coinage Pioneer",
        place: "Sardis, Anatolia",
        region: "west-asia-north-africa",
        birthYear: -595,
        deathYear: -546,
        blurb: "Standardized pure gold and silver coinage in western Anatolia.",
      },
      {
        name: "Gautama Buddha",
        role: "Founder of Buddhism",
        place: "Gangetic Plain",
        region: "south-asia",
        birthYear: -563,
        deathYear: -483,
        qid: "Q9441",
        blurb: "Taught across Magadha and Kosala during the Achaemenid rise.",
      },
    ],
    entities: [
      {
        slug: "cyrus-the-great",
        qid: "Q8423",
        wpTitle: "Cyrus the Great",
        kind: "person",
        facet: "rulers",
        name: "Cyrus the Great",
        subtitle: "Founder of the Achaemenid Persian Empire",
        dateLabel: "r. 559–530 BCE",
        shortBlurb:
          "Created a multilingual confederation from Lydia to Central Asia governed via regional satraps.",
        longBlurb:
          "Buried in a stepped limestone tomb at Pasargadae, Cyrus modeled imperial rule on religious restoration and local legal continuity.",
        coords: [53.17, 30.2],
        facts: [["Capital", "Pasargadae"]],
        relatedSlugs: ["cyrus-cylinder", "persepolis-complex"],
      },
      {
        slug: "cyrus-cylinder",
        qid: "Q405008",
        wpTitle: "Cyrus cylinder",
        kind: "artifact",
        facet: "voices",
        name: "The Cyrus Cylinder",
        subtitle: "539 BCE Akkadian foundation cylinder",
        dateLabel: "539 BCE",
        shortBlurb:
          "Proclaims the restoration of Mesopotamian temples and return of displaced communities.",
        longBlurb:
          "Recovered from Babylon's Marduk sanctuary by Hormuzd Rassam in 1879, the barrel-shaped clay cylinder blends Babylonian coronation rhetoric with Cyrus's civic settlement.",
        coords: [44.42, 32.54],
        facts: [
          ["Script", "Babylonian cuneiform"],
          ["Repository", "British Museum"],
        ],
        relatedSlugs: ["cyrus-the-great"],
      },
      {
        slug: "persepolis-complex",
        qid: "Q129072",
        wpTitle: "Persepolis",
        kind: "work",
        facet: "craft",
        name: "Persepolis Apadana & Fortification",
        subtitle: "Ceremonial Achaemenid capital",
        dateLabel: "518 BCE onward",
        shortBlurb:
          "Apadana staircases depict twenty-three subject delegations bearing regional gifts.",
        longBlurb:
          "Built by artisans summoned from across Egypt, Babylonia, Ionia, and Bactria, Persepolis preserves thousands of administrative wage receipts.",
        coords: [52.89, 29.93],
        facts: [["Archive", "Persepolis Fortification Tablets"]],
        relatedSlugs: ["cyrus-the-great"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Babylonian Proclamation of the Cyrus Cylinder (539 BCE)",
      author: "Cyrus II of Persia (tr. Robert W. Rogers, 1912)",
      dateline: "Babylon · 539 BCE",
      year: -539,
      origin: ["Babylon", [44.42, 32.54]],
      wikisourceTitle: "Cyrus cylinder",
      wikisourceKeyword: "sovereign residence",
      fallbackExcerpt:
        "I returned to those sacred cities on the other side of the Tigris, the sanctuaries of which have been ruins for a long time, the images which used to live therein and established for them permanent sanctuaries. I also gathered all their former inhabitants and returned to them their habitations.",
      editorialContext:
        "Public-domain English translation of the 539 BCE Akkadian cylinder inscription on Wikisource.",
    },
  },
  {
    slug: "magadha-axial-500bce",
    kind: "place",
    title: "Rajagriha & Pataliputra: Axial Revolution in Magadha (500 BCE)",
    subtitle:
      "Buddha, Mahavira, early Upanishads, punch-marked silver, and second urbanization on the Ganga",
    eraLabel: "Axial Gangetic Age · 540–470 BCE",
    focalYear: -500,
    yearSpan: [-540, -470],
    region: "south-asia",
    coords: [85.14, 25.61],
    zoom: 4.3,
    primaryQid: "Q234009",
    wpTitle: "Magadha",
    headline:
      "As iron plows cleared Bihar's alluvial forests and silver coinage entered bazaars, wandering philosophers challenged ritual hierarchy.",
    paragraphs: [
      "Around 500 BCE, the Gangetic valley witnessed India's second wave of cities—Rajagriha, Shravasti, Kaushambi, and Pataliputra—powered by iron tools, wet-rice surpluses, and standard silver karshapana punch-marked coins stamped by merchant guilds.",
      "Along those bustling caravan roads walked Siddhartha Gautama (the Buddha) and Vardhamana Mahavira (the 24th Jain Tirthankara), debating ethics, non-violence (ahimsa), and karma in vernacular Prakrit dialects rather than esoteric priestly Sanskrit.",
    ],
    watchFor: [
      "Magadha sat atop Bihar's iron ore deposits and river navigation, propelling it past Kosala and Vajji.",
      "Both Buddhist and Jain sanghas preserved early prose dialogues accessible to merchants, artisans, and women.",
    ],
    arcs: [
      {
        id: "arc-rajagriha-sravasti-sangha",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: ["Rajagriha / Bodh Gaya", [85.42, 25.02]],
        to: ["Sarnath & Sravasti", [82.05, 27.51]],
        label: "Buddhist & Jain Sangha Footpaths",
        summary:
          "Monastic debating trails linked eastern Magadha towns with Kosala's guild cities.",
      },
      {
        id: "arc-magadha-uijain-coins",
        kind: "trade",
        lenses: ["craft", "routes", "peoples"],
        from: ["Pataliputra (Magadha)", [85.14, 25.61]],
        to: ["Ujjain & Taxila", [75.78, 23.18]],
        label: "Uttarapatha Iron & Silver Coin Corridor",
        summary:
          "Northern trunk caravans carried punch-marked silver bullion and NBPW black-polished pottery west to Gandhara.",
        dossierSlug: "taxila-gandhara-300bce",
      },
    ],
    beacons: [
      {
        id: "b-magadha-500bce",
        title: "Magadha, Buddha & Mahavira",
        placeLabel: "Rajagriha / Patna, India",
        hook: "Iron agriculture, punch-marked silver coins, and the birth of Buddhist and Jain ethical movements.",
        lenses: ["beliefs", "craft", "peoples", "voices"],
      },
    ],
    rulers: [
      {
        name: "Bimbisara",
        role: "King of Magadha (Haryanka)",
        reignLabel: "r. c. 544–492 BCE",
        startYear: -544,
        endYear: -492,
        highlight: true,
        blurb:
          "Expanded Magadha from Rajagriha and patronized both the Buddha and royal physician Jivaka.",
      },
      {
        name: "Ajatashatru",
        role: "King of Magadha",
        reignLabel: "r. c. 492–460 BCE",
        startYear: -492,
        endYear: -460,
        blurb:
          "Fortified Pataliputra at the Ganga–Son confluence and convened the First Buddhist Council.",
      },
    ],
    contemporaries: [
      {
        name: "Gautama Buddha",
        role: "Philosopher & Founder of Buddhism",
        place: "Magadha & Kosala",
        region: "south-asia",
        birthYear: -563,
        deathYear: -483,
        qid: "Q9441",
        blurb: "Taught the Middle Way, mindfulness, and monastic equality across Gangetic cities.",
      },
      {
        name: "Mahavira",
        role: "24th Jain Tirthankara",
        place: "Vaishali & Pawapuri",
        region: "south-asia",
        birthYear: -599,
        deathYear: -527,
        qid: "Q9422",
        blurb:
          "Systematized strict ahimsa (non-harming), anekantavada pluralism, and ascetic vows.",
      },
      {
        name: "Confucius (Kongzi)",
        role: "Philosopher",
        place: "Lu State, China",
        region: "east-asia",
        birthYear: -551,
        deathYear: -479,
        blurb: "Taught ritual ethics and meritocratic governance in Shandong simultaneously.",
      },
    ],
    entities: [
      {
        slug: "gautama-buddha",
        qid: "Q9441",
        wpTitle: "Gautama Buddha",
        kind: "person",
        facet: "beliefs",
        name: "Siddhartha Gautama (Buddha)",
        subtitle: "Sage of the Shakyas",
        dateLabel: "c. 563–483 BCE",
        shortBlurb:
          "Taught ethical liberation from suffering across northern India's urban republics and kingdoms.",
        longBlurb:
          "Born in Lumbini in the Himalayan foothills, Gautama renounced aristocratic life and taught for forty-five years along the Ganga river system.",
        coords: [85.42, 25.02],
        facts: [
          ["Tradition", "Buddhism"],
          ["Core Text", "Pali Tipitaka & Dhammapada"],
        ],
        relatedSlugs: ["mahavira", "pataliputra-city"],
      },
      {
        slug: "mahavira",
        qid: "Q9422",
        wpTitle: "Mahavira",
        kind: "person",
        facet: "beliefs",
        name: "Vardhamana Mahavira",
        subtitle: "24th Tirthankara of Jainism",
        dateLabel: "c. 599–527 BCE",
        shortBlurb:
          "Advocated radical non-violence toward all living beings and multi-sided philosophical truth.",
        longBlurb:
          "Born near Vaishali's Licchavi republic, Mahavira revitalized ancient Shramana asceticism and shaped vegetarian and ethical commerce across India.",
        coords: [85.13, 25.99],
        facts: [["Tradition", "Jainism"]],
        relatedSlugs: ["gautama-buddha"],
      },
      {
        slug: "pataliputra-city",
        qid: "Q389755",
        wpTitle: "Pataliputra",
        kind: "event",
        facet: "craft",
        name: "Rise of Pataliputra",
        subtitle: "Ganga–Son river fortress & imperial hub",
        dateLabel: "c. 490 BCE onward",
        shortBlurb:
          "Timber-palisaded metropolis growing into South Asia's largest ancient capital.",
        longBlurb:
          "Situated where the Son and Gandak meet the Ganga, Pataliputra anchored Maurya and Gupta governance for a millennium.",
        coords: [85.14, 25.61],
        facts: [["Modern Site", "Patna, Bihar"]],
        relatedSlugs: ["gautama-buddha"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "The Dhammapada — Twin Verses (F. Max Müller translation)",
      author: "Early Buddhist Sangha (tr. F. Max Müller, 1881)",
      dateline: "Magadha · 5th c. BCE (tr. 1881)",
      year: -500,
      origin: ["Rajagriha / Sarnath", [85.42, 25.02]],
      wikisourceTitle: "Dhammapada (Muller)",
      wikisourceKeyword: "thought",
      fallbackExcerpt:
        "All that we are is the result of what we have thought: it is founded on our thoughts, it is made up of our thoughts. Hatred does not cease by hatred at any time; hatred ceases by love—this is an old rule.",
      editorialContext:
        "Max Müller's 1881 English translation of the Pali Dhammapada anthology preserving early Gangetic ethical verse.",
    },
  },
  {
    slug: "athens-persia-480bce",
    kind: "place",
    title: "Salamis & Athens: Triremes, Laurion Silver & Herodotus (480 BCE)",
    subtitle:
      "Silver strikes paying for two hundred warships and the first comparative world histories",
    eraLabel: "Classical Mediterranean · 490–445 BCE",
    focalYear: -480,
    yearSpan: [-490, -445],
    region: "europe",
    coords: [23.73, 37.98],
    zoom: 4.3,
    primaryQid: "Q1524",
    wpTitle: "Athens",
    headline:
      "A silver vein at Laurion financed the Athenian trireme rowers who turned the Aegean into a naval democracy.",
    paragraphs: [
      "When miners hit a rich silver seam at Laurion in 483 BCE, Themistocles persuaded the Athenian assembly to invest the windfall in two hundred bronze-rammed triremes instead of cash payouts. Rowing those ships gave propertyless citizens decisive political leverage.",
      "After Salamis (480 BCE), Halicarnassus-born historian Herodotus interviewed informants from Egypt, Scythia, Babylon, and Athens to explain why Greeks and Persians clashed without erasing Persian sophistication.",
    ],
    watchFor: [
      "Queen Artemisia I of Halicarnassus commanded Caria's squadron in Xerxes's fleet at Salamis.",
      "Laurion silver owl tetradrachms became the benchmark bullion coin across Mediterranean ports.",
    ],
    arcs: [
      {
        id: "arc-xerxes-salamis-480",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Sardis / Hellespont", [26.4, 40.15]],
        to: ["Salamis & Athens", [23.5, 37.96]],
        label: "480 BCE Persian–Hellenic Naval War",
        summary:
          "Xerxes bridged the Hellespont before Greek triremes trapped the imperial fleet in the Salamis narrows.",
      },
      {
        id: "arc-herodotus-egypt-scythia",
        kind: "migration",
        lenses: ["voices", "craft"],
        from: ["Halicarnassus / Athens", [23.73, 37.98]],
        to: ["Memphis & Olbia", [31.25, 29.85]],
        label: "Herodotus's Mediterranean & Nile Fieldwork",
        summary:
          "Oral inquiries stretching from Egypt's priests to Black Sea ports founded comparative historiography.",
      },
    ],
    beacons: [
      {
        id: "b-athens-480bce",
        title: "Salamis, Laurion Silver & Herodotus",
        placeLabel: "Athens, Greece",
        hook: "Silver mines built the trireme fleet that reshaped democracy and inspired Herodotus's Histories.",
        lenses: ["shocks", "voices", "craft", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Themistocles",
        role: "Athenian Strategos & Statesman",
        reignLabel: "fl. 493–471 BCE",
        startYear: -493,
        endYear: -471,
        qid: "Q179552",
        highlight: true,
        blurb: "Built Athens's Laurion-funded navy and engineered the Salamis strait victory.",
      },
      {
        name: "Pericles",
        role: "Leading Statesman of Athens",
        reignLabel: "fl. 461–429 BCE",
        startYear: -461,
        endYear: -429,
        blurb: "Channelled Delian League tribute into the Parthenon and dramatic festivals.",
      },
    ],
    contemporaries: [
      {
        name: "Xerxes I",
        role: "Achaemenid King of Kings",
        place: "Persepolis / Susa",
        region: "west-asia-north-africa",
        birthYear: -518,
        deathYear: -465,
        blurb:
          "Led the vast multi-ethnic expedition across Thrace and later expanded Persepolis's stone halls.",
      },
      {
        name: "Herodotus of Halicarnassus",
        role: "Historian",
        place: "Halicarnassus / Thurii",
        region: "europe",
        birthYear: -484,
        deathYear: -425,
        qid: "Q26825",
        blurb:
          "Compiled comparative customs and memory of Persian, Egyptian, Indian, and Greek worlds.",
      },
      {
        name: "Artemisia I of Caria",
        role: "Naval Commander & Queen",
        place: "Halicarnassus",
        region: "west-asia-north-africa",
        birthYear: -520,
        deathYear: -460,
        blurb:
          "Advised Xerxes strategically and commanded five warships at Artemisium and Salamis.",
      },
    ],
    entities: [
      {
        slug: "battle-of-salamis",
        qid: "Q178850",
        wpTitle: "Battle of Salamis",
        kind: "event",
        facet: "conflict",
        name: "Battle of Salamis (480 BCE)",
        subtitle: "Decisive Aegean trireme clash",
        dateLabel: "September 480 BCE",
        shortBlurb:
          "Narrow straits neutralized Persian numerical advantage as bronze prows rammed crowded hulls.",
        longBlurb:
          "After Athens evacuated its civilians to Troezen and Salamis, allied Greek triremes broke Xerxes's naval supply lines and sparked Athenian maritime hegemony.",
        coords: [23.5, 37.96],
        facts: [["Commanders", "Themistocles & Eurybiades vs. Xerxes I"]],
        relatedSlugs: ["themistocles", "herodotus-historian"],
      },
      {
        slug: "themistocles",
        qid: "Q179552",
        wpTitle: "Themistocles",
        kind: "person",
        facet: "rulers",
        name: "Themistocles",
        subtitle: "Architect of Athenian sea power",
        dateLabel: "c. 524–459 BCE",
        shortBlurb:
          "Converted Laurion silver into warships and later ended his life as an honored Achaemenid governor.",
        longBlurb:
          "Ostracized in the 470s BCE despite saving Athens, Themistocles learned Persian and governed Magnesia on the Maeander under Artaxerxes I.",
        coords: [23.73, 37.98],
        facts: [["Fleet Vote", "483 BCE Laurion silver bill"]],
        relatedSlugs: ["battle-of-salamis"],
      },
      {
        slug: "herodotus-historian",
        qid: "Q26825",
        wpTitle: "Herodotus",
        kind: "person",
        facet: "voices",
        name: "Herodotus",
        subtitle: "Author of The Histories",
        dateLabel: "c. 484–425 BCE",
        shortBlurb:
          "Treated Egyptian, Babylonian, Scythian, and Persian customs with ethnographic curiosity.",
        longBlurb:
          "Writing in Ionic Greek, Herodotus recorded conflicting eyewitness claims explicitly so readers could weigh differing regional perspectives.",
        coords: [27.43, 37.04],
        facts: [["Work", "Histories (9 Books)"]],
        relatedSlugs: ["battle-of-salamis"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Herodotus on Xerxes's Multilingual Host at Thermopylae & Salamis",
      author: "Herodotus of Halicarnassus (tr. George Rawlinson)",
      dateline: "c. 440 BCE · Book VII (Polymnia)",
      year: -480,
      origin: ["Athens / Salamis", [23.73, 37.98]],
      destination: ["Persepolis", [52.89, 29.93]],
      wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 7",
      wikisourceKeyword: "Xerxes",
      fallbackExcerpt:
        "Xerxes was about to lead forth his levies against Egypt and Athens, marshaling contingents from Persia, Media, Egypt, Phoenicia, India, and Ionia along the Hellespont bridges.",
      editorialContext:
        "George Rawlinson's public-domain translation of Herodotus Book VII preserved on Wikisource.",
    },
  },
  {
    slug: "monte-alban-zapotec-300bce",
    kind: "place",
    title: "Monte Albán: Zapotec Terraces, Calendars & Script (300 BCE)",
    subtitle:
      "Flattened mountaintop plaza, 260-day Mesoamerican calendar stone, and Oaxaca obsidian trade",
    eraLabel: "Mesoamerican Formative · 350–200 BCE",
    focalYear: -300,
    yearSpan: [-350, -200],
    region: "americas",
    coords: [-96.77, 17.04],
    zoom: 4.4,
    primaryQid: "Q464899",
    wpTitle: "Monte Albán",
    headline:
      "Centuries before Teotihuacan rose, Zapotec builders leveled a ridge above Oaxaca and carved Mesoamerica's earliest writing.",
    paragraphs: [
      "Founded around 500 BCE on an artificially leveled mountain ridge overlooking three valleys of Oaxaca, Monte Albán unified Zapotec towns by 300 BCE with stone reservoirs, terraced neighborhoods, and carved danzantes monuments bearing early Mesoamerican calendar glyphs.",
      "Carved jade, ceramic incense urns, shell from Pacific estuaries, and green Pachuca obsidian passed up Oaxaca's valley stairs, binding Mesoamerican highland agriculture to Pacific coastal trade.",
    ],
    watchFor: [
      "Monte Albán's Building J features astronomical sightlines aligned with Capella and carved conquest slabs.",
      "Zapotec glyphic monuments preserve some of the oldest dated inscriptions in the Americas.",
    ],
    arcs: [
      {
        id: "arc-monte-alban-pacific",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Oaxaca / Monte Albán", [-96.77, 17.04]],
        to: ["Basin of Mexico & Pacific Coast", [-99.13, 19.43]],
        label: "Zapotec Obsidian, Jade & Pacific Shell",
        summary:
          "Highland traders exchanged basalt metates, cochineal, and pottery for central Mexican obsidian and coastal shells.",
      },
      {
        id: "arc-oaxaca-zapotec-script",
        kind: "script",
        lenses: ["beliefs", "peoples"],
        from: ["San José Mogote", [-96.8, 17.16]],
        to: ["Monte Albán", [-96.77, 17.04]],
        label: "260-Day Ritual Calendar & Zapotec Glyphs",
        summary:
          "Early Mesoamerican calendar signs recorded ruler names, tributary towns, and ritual cycles in stone.",
      },
    ],
    beacons: [
      {
        id: "b-monte-alban-300bce",
        title: "Monte Albán & Early Zapotec Writing",
        placeLabel: "Oaxaca, Mexico",
        hook: "Mountaintop urban planning, early Mesoamerican script, and valley-wide water engineering.",
        lenses: ["beliefs", "routes", "peoples", "craft"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Chandragupta Maurya",
        role: "Founder of the Maurya Empire",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: -350,
        deathYear: -295,
        blurb: "Unified northern India from Bengal to Afghanistan.",
      },
      {
        name: "Euclid of Alexandria",
        role: "Mathematician",
        place: "Alexandria, Egypt",
        region: "africa",
        birthYear: -325,
        deathYear: -265,
        blurb: "Compiled the Elements of geometry inside Ptolemaic Alexandria.",
      },
      {
        name: "Zhuangzi",
        role: "Daoist Philosopher",
        place: "Meng, China",
        region: "east-asia",
        birthYear: -369,
        deathYear: -286,
        blurb: "Composed parables questioning rigid state orthodoxy during the Warring States.",
      },
    ],
    entities: [
      {
        slug: "monte-alban-site",
        qid: "Q464899",
        wpTitle: "Monte Albán",
        kind: "event",
        facet: "rulers",
        name: "Monte Albán Urban Plaza",
        subtitle: "Zapotec mountaintop capital",
        dateLabel: "c. 500 BCE–800 CE",
        shortBlurb:
          "Leveled mountain ridge hosting thirty thousand residents and Mesoamerica's early glyphic monuments.",
        longBlurb:
          "Supported by hillside agricultural terraces across the Valley of Oaxaca, Monte Albán flourished for over twelve centuries.",
        coords: [-96.77, 17.04],
        facts: [["Culture", "Zapotec civilization"]],
        relatedSlugs: ["zapotec-script"],
      },
      {
        slug: "zapotec-script",
        qid: "Q11681575",
        wpTitle: "Zapotec script",
        kind: "work",
        facet: "beliefs",
        name: "Zapotec Hieroglyphic Script",
        subtitle: "Early Mesoamerican logosyllabic writing",
        dateLabel: "c. 500 BCE–700 CE",
        shortBlurb:
          "Carved stone stelae pairing day-sign dates with ruler portraits and tributary place glyphs.",
        longBlurb:
          "Deciphered partially through the 260-day piye calendar, Zapotec writing records Oaxaca's earliest attested political history.",
        coords: [-96.77, 17.04],
        facts: [["Calendar", "260-day ritual cycle"]],
        relatedSlugs: ["monte-alban-site"],
      },
    ],
  },
  {
    slug: "changan-silk-road-126bce",
    kind: "place",
    title: "Chang'an to Fergana: Zhang Qian & the Silk Road Opening (126 BCE)",
    subtitle:
      "Han envoy survives Xiongnu captivity to link China, Bactria, Fergana horses, and Indian bamboo",
    eraLabel: "Western Han Dynasty · 141–87 BCE",
    focalYear: -126,
    yearSpan: [-141, -87],
    region: "east-asia",
    coords: [108.94, 34.27],
    zoom: 3.4,
    primaryQid: "Q197276",
    wpTitle: "Zhang Qian",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["changan-silk-road-126bce"],
    headline:
      "Sent west to forge an alliance against the Xiongnu, Zhang Qian found Sichuan bamboo and cloth already trading inside Bactria.",
    paragraphs: [
      "Returning to Emperor Wu's court in Chang'an around 126 BCE after thirteen years across Central Asia, imperial envoy Zhang Qian stunned Han officials: even in Afghan Bactria (Daxia), he saw Sichuan bamboo staves and hemp cloth sold by merchants who had carried them overland through northern India.",
      "His report opened imperial trade across the Hexi Corridor—swapping Han silk, lacquerware, and iron tools for Fergana's prized steppe horses, alfalfa, walnuts, grapevine cultivation, and Parthian silver.",
    ],
    watchFor: [
      "Silk functioned as both bolt currency and imperial diplomacy along the Tarim Basin oases.",
      "Han garrison scrolls on wooden bamboo slips record frontier customs checks at Dunhuang's Jade Gate.",
    ],
    arcs: [
      {
        id: "arc-changan-fergana-126bce",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Chang'an (Han Capital)", [108.94, 34.27]],
        to: ["Dayuan / Fergana Valley", [71.78, 40.38]],
        label: "Zhang Qian's Hexi-to-Fergana Envoy Trail",
        summary:
          "Formal diplomatic missions knit Chang'an directly to the oases of the Tarim Basin and Fergana.",
      },
      {
        id: "arc-sichuan-india-bactria",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Chengdu (Sichuan)", [104.06, 30.67]],
        to: ["Bactria (Balkh)", [66.89, 36.75]],
        label: "Southern Sichuan–Assam–Bactria Cloth Link",
        summary:
          "Pre-existing Yunnan–India trade carried Sichuan bamboo and cloth into Afghan bazaars before Han annexation.",
        dossierSlug: "taxila-gandhara-300bce",
      },
      {
        id: "arc-han-xiongnu-hexi",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Chang'an", [108.94, 34.27]],
        to: ["Orkhon Steppe", [102.84, 47.2]],
        label: "Han–Xiongnu Steppe Frontier",
        summary:
          "Long frontier campaigns forced the creation of walled Dunhuang garrisons and pastoral alliances.",
      },
    ],
    beacons: [
      {
        id: "b-changan-126bce",
        title: "Zhang Qian Opens the Silk Road",
        placeLabel: "Chang'an & Fergana",
        hook: "Han missions traded silk for Fergana horses and revealed Sichuan goods already reaching Bactria.",
        lenses: ["routes", "peoples", "shocks", "craft"],
      },
    ],
    rulers: [
      {
        name: "Emperor Wu of Han",
        role: "Emperor of Han China",
        reignLabel: "r. 141–87 BCE",
        startYear: -141,
        endYear: -87,
        qid: "Q7225",
        highlight: true,
        blurb: "Secured the Hexi Corridor, sponsored Zhang Qian, and codified imperial academies.",
      },
      {
        name: "Emperor Zhao of Han",
        role: "Emperor of Han China",
        reignLabel: "r. 87–74 BCE",
        startYear: -87,
        endYear: -74,
        blurb: "Convened the 81 BCE Salt and Iron Debates evaluating state trade monopolies.",
      },
    ],
    contemporaries: [
      {
        name: "Zhang Qian",
        role: "Imperial Envoy & Explorer",
        place: "Chang'an & Central Asia",
        region: "east-asia",
        birthYear: -164,
        deathYear: -114,
        qid: "Q197276",
        blurb:
          "First documented Chinese diplomat to survey Fergana, Sogdiana, Bactria, and Parthia.",
      },
      {
        name: "Sima Qian",
        role: "Grand Historian",
        place: "Chang'an, China",
        region: "east-asia",
        birthYear: -145,
        deathYear: -86,
        blurb: "Recorded Zhang Qian's western journeys inside the monumental Shiji.",
      },
      {
        name: "Mithridates II",
        role: "King of Parthia",
        place: "Nisa / Ctesiphon",
        region: "west-asia-north-africa",
        birthYear: -150,
        deathYear: -91,
        blurb: "Exchanged embassies with Han China across Mesopotamia and Margiana.",
      },
    ],
    entities: [
      {
        slug: "zhang-qian",
        qid: "Q197276",
        wpTitle: "Zhang Qian",
        kind: "person",
        facet: "exchange",
        name: "Zhang Qian",
        subtitle: "Han pioneer of the Silk Road",
        dateLabel: "c. 164–114 BCE",
        shortBlurb:
          "Mapped Central Asian kingdoms and introduced grapevines, alfalfa, and Fergana steeds to Han China.",
        longBlurb:
          "Twice held captive by the Xiongnu for over a decade, Zhang Qian returned with detailed intelligence that reshaped Eurasian commerce.",
        coords: [108.94, 34.27],
        facts: [
          ["Sponsor", "Emperor Wu of Han"],
          ["Chronicle", "Shiji Chapter 123"],
        ],
        relatedSlugs: ["emperor-wu-han", "dayuan-fergana"],
      },
      {
        slug: "emperor-wu-han",
        qid: "Q7225",
        wpTitle: "Emperor Wu of Han",
        kind: "person",
        facet: "rulers",
        name: "Emperor Wu of Han (Han Wudi)",
        subtitle: "Seventh Han Emperor",
        dateLabel: "r. 141–87 BCE",
        shortBlurb: "Expanded Han frontiers from Fergana to northern Vietnam and Korea.",
        longBlurb:
          "Balancing Confucian academy patronage with Legalist salt-and-iron monopolies, Emperor Wu made the Silk Road an imperial priority.",
        coords: [108.94, 34.27],
        facts: [["Reign Length", "54 years"]],
        relatedSlugs: ["zhang-qian"],
      },
      {
        slug: "dayuan-fergana",
        qid: "Q1179260",
        wpTitle: "Dayuan",
        kind: "event",
        facet: "craft",
        name: "Dayuan (Fergana Valley)",
        subtitle: "Greco-Bactrian & Sogdian irrigated oasis",
        dateLabel: "c. 2nd–1st c. BCE",
        shortBlurb:
          "Irrigated Central Asian valley famed for 'heavenly horses', winemaking, and walled towns.",
        longBlurb:
          "Occupying modern Uzbekistan, Tajikistan, and Kyrgyzstan, Dayuan linked Chinese caravans with Parthian and Indian passes.",
        coords: [71.78, 40.38],
        facts: [["Modern Region", "Fergana Valley"]],
        relatedSlugs: ["zhang-qian"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Periplus of the Erythraean Sea (§64) · Overland Silk from Thinae (China) via Bactria",
      author: "Anonymous Alexandrian Mariner (tr. Wilfrid H. Schoff, 1912)",
      dateline: "Indian Ocean / Bactria Silk Corridor · c. 1st c. CE",
      year: 60,
      origin: ["Chang'an (Thinae)", [108.94, 34.27]],
      destination: ["Bactria & Barygaza", [71.78, 40.38]],
      wikisourceTitle: "Periplus of the Erythraean Sea",
      wikisourceKeyword: "Thinae",
      fallbackExcerpt:
        "After this region under the very north, the sea outside ending in a land called This, there is a very great inland city called Thinae, from which raw silk and silk yarn and silk cloth are brought on foot through Bactria to Barygaza.",
      editorialContext:
        "Public-domain 1912 Schoff translation on Wikisource confirming the very Han–Bactria–India overland corridor Zhang Qian first documented in 126 BCE.",
    },
  },
  {
    slug: "rome-kushan-han-150",
    kind: "year",
    hostPolitySlug: "roman-empire",
    title: "150 CE: Rome, Kushan Gandhara & Eastern Han",
    subtitle:
      "Silk roads, Greco-Buddhist stone carvers, Ptolemy's Alexandria atlas, and the Antonine Plague",
    eraLabel: "Classical Afro-Eurasia · 127–180 CE",
    focalYear: 150,
    yearSpan: [127, 180],
    region: "europe",
    coords: [12.5, 41.9],
    zoom: 2.5,
    primaryQid: "Q1430",
    wpTitle: "Marcus Aurelius",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["rome-kushan-han-150"],
    headline:
      "In 150 CE four contiguous empires spanned Afro-Eurasia—only to reel together when Antonine smallpox traveled Roman legions.",
    paragraphs: [
      "Mid-second century Eurasia formed one continuous belt of urban markets: Antonine Rome across the Mediterranean, Arsacid Parthia on the Iranian plateau, Kushan rulers uniting Bactria and northern India, and Eastern Han China at Luoyang—connected by sea from Egypt to Malabar and overland through Tarim garrisons.",
      "Across Kushan Gandhara and Mathura, workshops sculpted the first anthropomorphic statues of the Buddha blending Indian iconography with Hellenistic drapery, even as the 165–180 CE Antonine Plague revealed the biological risks of long-distance integration.",
    ],
    watchFor: [
      "Chinese dynastic annals (Hou Hanshu) record envoys claiming to represent 'Andun' (Marcus Aurelius) arriving by sea in 166 CE via Vietnam.",
      "Kushan gold coins invoke Greek, Iranian, and Indian deities on the same die.",
    ],
    arcs: [
      {
        id: "arc-rome-kushan-han-150",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Rome & Alexandria", [29.92, 31.2]],
        to: ["Gandhara & Luoyang", [112.45, 34.62]],
        label: "Four-Empire Afro-Eurasian Belt (150 CE)",
        summary:
          "Roman silver, Kushan gold, Parthian silk brokers, and Han lacquerware moved continuously between oceans.",
      },
      {
        id: "arc-gandhara-buddhist-art",
        kind: "craft",
        lenses: ["beliefs", "craft"],
        from: ["Gandhara (Peshawar/Taxila)", [71.58, 34.01]],
        to: ["Dunhuang & Luoyang", [94.66, 40.14]],
        label: "Kushan Gandharan Sculpture & Mahayana Texts",
        summary:
          "Monk-translators such as Lokaksema carried Mahayana Buddhist manuscripts from Kushan domains to Luoyang.",
      },
      {
        id: "arc-antonine-plague-165",
        kind: "plague",
        lenses: ["shocks", "voices"],
        from: ["Seleucia / Mesopotamia", [44.52, 33.1]],
        to: ["Rome (Via Legions)", [12.5, 41.9]],
        label: "Antonine Plague Pandemic Track (165 CE)",
        summary:
          "Returning Parthian campaign troops carried virulent fever from Mesopotamia across Italy, tracked firsthand by Galen.",
      },
    ],
    beacons: [
      {
        id: "b-rome-kushan-150",
        title: "150 CE: Rome, Kushan & Han Convergence",
        placeLabel: "Rome / Gandhara / Luoyang",
        hook: "Four contiguous Afro-Eurasian empires trading silk, gold, Mahayana texts, and unwittingly, plague.",
        lenses: ["routes", "shocks", "beliefs", "craft", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Kanishka I",
        role: "Kushan Emperor",
        reignLabel: "r. c. 127–155 CE",
        startYear: 127,
        endYear: 155,
        qid: "Q312544",
        highlight: true,
        blurb:
          "Ruled from Kapisa and Peshawar to Mathura, patronizing Buddhist councils and Bactrian inscriptions.",
      },
      {
        name: "Marcus Aurelius",
        role: "Roman Emperor",
        reignLabel: "r. 161–180 CE",
        startYear: 161,
        endYear: 180,
        qid: "Q1430",
        blurb:
          "Composed Stoic Meditations in military tents on the Danube frontier during the Antonine Plague.",
      },
      {
        name: "Emperor Huan of Han",
        role: "Eastern Han Emperor",
        reignLabel: "r. 146–168 CE",
        startYear: 146,
        endYear: 168,
        qid: "Q7297",
        blurb: "Received Roman maritime emissaries in 166 CE amid court scholar-eunuch rivalries.",
      },
    ],
    contemporaries: [
      {
        name: "Claudius Ptolemy",
        role: "Astronomer & Geographer",
        place: "Alexandria, Egypt",
        region: "africa",
        birthYear: 100,
        deathYear: 170,
        blurb: "Mapped Eurasia from Spain to the Malay Peninsula in his Geography.",
      },
      {
        name: "Galen of Pergamon",
        role: "Imperial Physician",
        place: "Rome & Pergamon",
        region: "europe",
        birthYear: 129,
        deathYear: 216,
        blurb: "Recorded detailed clinical observations of the Antonine Plague.",
      },
    ],
    entities: [
      {
        slug: "kanishka",
        qid: "Q312544",
        wpTitle: "Kanishka",
        kind: "person",
        facet: "beliefs",
        region: "south-asia",
        name: "Emperor Kanishka I",
        subtitle: "Great Kushan patron of Gandhara & Bactria",
        dateLabel: "r. c. 127–155 CE",
        shortBlurb:
          "Issued gold coins honoring Greek, Iranian, Hindu, and Buddhist deities along the Silk Road.",
        longBlurb:
          "Under Kanishka, monastic scholars carried Buddhist sutras through Bactria and Xinjiang directly into China.",
        coords: [71.58, 34.01],
        facts: [["Capitals", "Peshawar (Purushapura) & Kapisa"]],
        relatedSlugs: ["marcus-aurelius", "antonine-plague"],
      },
      {
        slug: "marcus-aurelius",
        qid: "Q1430",
        wpTitle: "Marcus Aurelius",
        kind: "person",
        facet: "rulers",
        name: "Marcus Aurelius",
        subtitle: "Philosopher-Emperor of Rome",
        dateLabel: "121–180 CE",
        shortBlurb:
          "Balanced frontier wars and the Antonine Plague while drafting personal Stoic notebooks.",
        longBlurb:
          "Chinese chronicles trace diplomatic travelers from 'Da Qin' arriving in Tonkin during his reign.",
        coords: [12.5, 41.9],
        facts: [["Work", "Meditations"]],
        relatedSlugs: ["kanishka", "antonine-plague"],
      },
      {
        slug: "antonine-plague",
        qid: "Q599141",
        wpTitle: "Antonine Plague",
        kind: "event",
        facet: "earth",
        name: "Antonine Plague (165–180 CE)",
        subtitle: "Roman imperial epidemic crisis",
        dateLabel: "165–180 CE",
        shortBlurb:
          "Galen's eyewitness reports document fever and rash killing millions across Mediterranean towns.",
        longBlurb:
          "Likely smallpox, the outbreak depleted Roman tax rolls, disrupted frontier harvests, and reshaped Mediterranean society.",
        coords: [12.5, 41.9],
        facts: [["Primary Witness", "Galen of Pergamon"]],
        relatedSlugs: ["marcus-aurelius"],
      },
    ],
    voice: {
      archive: "wikisource",
      title:
        "Res Gestae Divi Augusti (§31) · Embassies from Indian Kings & Steppe Scythians to Rome",
      author: "Emperor Augustus (Monumentum Ancyranum; tr. Thomas Bushnell)",
      dateline: "Rome & Ancyra · 14 CE",
      year: 14,
      origin: ["Rome", [12.5, 41.9]],
      destination: ["Gandhara & India", [71.58, 34.01]],
      wikisourceTitle: "The Deeds of the Divine Augustus",
      wikisourceKeyword: "India",
      fallbackExcerpt:
        "Emissaries from the Indian kings were often sent to me, which had not been seen before that time by any Roman leader. The Bastarnae, the Scythians, and the Sarmatians, who are on this side of the river Don and the kings further away, sought our friendship through emissaries.",
      editorialContext:
        "Public-domain English translation on Wikisource of Rome's foundational diplomatic inscription documenting direct embassies between Roman, Steppe, and South Asian courts.",
    },
  },
  {
    slug: "aksum-red-sea-350",
    kind: "place",
    title: "Aksum & Adulis: Horn of Africa Maritime Empire (350 CE)",
    subtitle:
      "King Ezana's trilingual Ge'ez-Sabaean-Greek stelae, gold coinage, and Red Sea ivory ports",
    eraLabel: "Late Antiquity Africa · 320–365 CE",
    focalYear: 350,
    yearSpan: [320, 365],
    region: "africa",
    coords: [38.72, 14.13],
    zoom: 4.1,
    primaryQid: "Q139377",
    wpTitle: "Kingdom of Aksum",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["aksum-red-sea-350"],
    headline:
      "Recognized alongside Rome, Persia, and China by Mani, Aksum minted its own gold coins and carved inscriptions in three scripts.",
    paragraphs: [
      "Standing high on the Ethiopian plateau while governing the bustling Red Sea port of Adulis, the Kingdom of Aksum bridged Nilotic Africa, South Arabia, and Indian Ocean shipping lanes—exporting highland ivory, emeralds, and frankincense for Mediterranean glass and Indian iron.",
      "Under King Ezana around 330–350 CE, Aksum adopted Christianity independently of Rome, replaced Greek pagan emblems on gold coins with the cross, and erected towering monolithic stelae and trilingual Ge'ez, Sabaean, and Greek victory tablets.",
    ],
    watchFor: [
      "Ezana's coins switch mid-reign from crescent-and-disc symbols to Christian crosses while maintaining gold purity.",
      "Ge'ez syllabic abugida vowel notation emerged right in Aksumite royal inscriptions.",
    ],
    arcs: [
      {
        id: "arc-aksum-adulis-alexandria",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Aksum & Adulis", [39.66, 15.26]],
        to: ["Alexandria & Malabar", [76.21, 10.16]],
        label: "Adulis Red Sea–Indian Ocean Artery",
        summary:
          "Aksumite ships swapped Ethiopian ivory and gold for Indian cotton, steel, and Mediterranean silver.",
      },
      {
        id: "arc-aksum-trilingual-script",
        kind: "script",
        lenses: ["beliefs", "voices"],
        from: ["Aksum", [38.72, 14.13]],
        to: ["Meroë & South Arabia", [33.75, 16.94]],
        label: "Ge'ez Vocalized Script & Trilingual Stelae",
        summary:
          "King Ezana's inscriptions blended Ge'ez, South Arabian Sabaean, and Greek across the Horn of Africa.",
      },
    ],
    beacons: [
      {
        id: "b-aksum-350",
        title: "Aksum, King Ezana & Adulis Port",
        placeLabel: "Aksum, Ethiopia",
        hook: "Trilingual stelae, indigenous gold coinage, and Red Sea commerce linking Rome to India.",
        lenses: ["routes", "beliefs", "peoples", "voices"],
      },
    ],
    rulers: [
      {
        name: "Ousanas",
        role: "King of Aksum",
        reignLabel: "r. c. 310–325 CE",
        startYear: 310,
        endYear: 325,
        blurb: "Fathered Ezana and hosted Tyrian-Syrian scholars Frumentius and Aedesius.",
      },
      {
        name: "Ezana of Axum",
        role: "King of Kings of Aksum",
        reignLabel: "r. c. 325–360 CE",
        startYear: 325,
        endYear: 360,
        qid: "Q379898",
        highlight: true,
        blurb:
          "Minted Africa's first Christian gold coins and erected monumental trilingual stelae.",
      },
    ],
    contemporaries: [
      {
        name: "Samudragupta",
        role: "Gupta Emperor",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: 315,
        deathYear: 375,
        blurb: "Issued gold dinars and recorded the Allahabad pillar inscription.",
      },
      {
        name: "Shapur II",
        role: "Sasanian King",
        place: "Ctesiphon, Iraq",
        region: "west-asia-north-africa",
        birthYear: 309,
        deathYear: 379,
        blurb: "Expanded Sasanian control across Mesopotamia and Persian Gulf shipping.",
      },
    ],
    entities: [
      {
        slug: "ezana-of-axum",
        qid: "Q379898",
        wpTitle: "Ezana of Axum",
        kind: "person",
        facet: "rulers",
        name: "King Ezana of Aksum",
        subtitle: "Sovereign of Aksum, Himyar & Kush",
        dateLabel: "r. c. 325–360 CE",
        shortBlurb:
          "Standardized vocalized Ge'ez inscriptions and allied Aksumite trade from Nubia to Yemen.",
        longBlurb:
          "Ezana's stone stelae recount royal campaigns down the Nile alongside diplomatic ties with Constantius II and Red Sea ports.",
        coords: [38.72, 14.13],
        facts: [["Languages", "Ge'ez, Sabaean, Greek"]],
        relatedSlugs: ["adulis-port"],
      },
      {
        slug: "adulis-port",
        qid: "Q378940",
        wpTitle: "Adulis",
        kind: "event",
        facet: "exchange",
        name: "Port of Adulis",
        subtitle: "Aksum's Red Sea gateway",
        dateLabel: "1st–7th c. CE",
        shortBlurb:
          "Excavations reveal Byzantine amphorae, Indian beads, and Aksumite coral-stone churches.",
        longBlurb:
          "Described in both the Periplus and Cosmas Indicopleustes's Christian Topography, Adulis connected highland caravans to monsoon shipping.",
        coords: [39.66, 15.26],
        facts: [["Coast", "Gulf of Zula (Eritrea)"]],
        relatedSlugs: ["ezana-of-axum"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Periplus of the Erythraean Sea (§3) · Red Sea Ivory & the Port of Adulis",
      author: "Anonymous Alexandrian Mariner (tr. Wilfrid H. Schoff, 1912)",
      dateline: "Red Sea Coast (Berenike to Adulis) · c. 1st c. CE",
      year: 60,
      origin: ["Adulis (Eritrea)", [39.66, 15.26]],
      destination: ["Alexandria", [29.92, 31.2]],
      wikisourceTitle: "Periplus of the Erythraean Sea",
      wikisourceKeyword: "Adulis",
      fallbackExcerpt:
        "Below the Calf-Eaters there is a little market-town on the shore after sailing about four thousand stadia from Berenice, called Ptolemais of the Hunts. And here also is found a little ivory, like that of Adulis.",
      editorialContext:
        "Public-domain 1912 Schoff translation on Wikisource charting the Red Sea ivory corridor anchored by Aksum's maritime gateway at Adulis.",
    },
  },
  {
    slug: "teotihuacan-tikal-378",
    kind: "place",
    title: "Teotihuacan & Tikal: The 378 CE Mesoamerican Entrada",
    subtitle: "Teotihuacan warlords enter Petén Maya capitals along obsidian and cacao corridors",
    eraLabel: "Classic Mesoamerica · 365–420 CE",
    focalYear: 378,
    yearSpan: [365, 420],
    region: "americas",
    coords: [-98.84, 19.69],
    zoom: 3.9,
    primaryQid: "Q172613",
    wpTitle: "Teotihuacan",
    headline:
      "Maya stelae in Tikal record a dramatic January 378 CE arrival of envoys from central Mexico's hundred-thousand-strong metropolis.",
    paragraphs: [
      "At its Classic peak, Teotihuacan housed over one hundred thousand residents in multi-family stuccoed apartment compounds—complete with cosmopolitan Zapotec, Gulf Coast, and Maya neighborhoods sharing green Pachuca obsidian blades.",
      "Carved Maya glyphs on Stela 31 at Tikal and Uaxactun chronicle how general Siyaj K'ak' ('Fire Is Born') entered Petén on January 16, 378 CE, installing Spearthrower Owl's son Yax Nuun Ahiin I and fusing central Mexican talud-tablero architecture with Classic Maya dynasties.",
    ],
    watchFor: [
      "Maya epigraphy independently confirms diplomatic and military links across 1,000+ kilometers between highlands and rainforest.",
      "Green volcanic obsidian from Pachuca (near Teotihuacan) turns up in royal Maya tombs across Guatemala and Honduras.",
    ],
    arcs: [
      {
        id: "arc-teotihuacan-tikal-378",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Teotihuacan", [-98.84, 19.69]],
        to: ["Tikal (Petén, Guatemala)", [-89.62, 17.22]],
        label: "378 CE Entrada to Tikal",
        summary:
          "Siyaj K'ak' led Teotihuacan-aligned forces across lowland Guatemala, founding a new Maya royal line.",
      },
      {
        id: "arc-pachuca-obsidian-maya",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Pachuca / Teotihuacan", [-98.84, 19.69]],
        to: ["Kaminaljuyu & Copán", [-89.14, 14.84]],
        label: "Highland Green Obsidian & Cacao Trade",
        summary:
          "Prismatic green obsidian blades moved south in exchange for quetzal feathers, cacao, and jade.",
      },
    ],
    beacons: [
      {
        id: "b-teotihuacan-378",
        title: "Teotihuacan & Tikal (378 CE Entrada)",
        placeLabel: "Teotihuacan / Tikal",
        hook: "One thousand kilometers separated highland Mexico from Maya Petén—yet carved glyphs date their alliance to the exact day.",
        lenses: ["shocks", "routes", "craft", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Spearthrower Owl",
        role: "Ruler Linked to Teotihuacan",
        reignLabel: "r. 374–439 CE",
        startYear: 374,
        endYear: 439,
        qid: "Q1291562",
        highlight: true,
        blurb: "Western sovereign named in Tikal inscriptions as father of King Yax Nuun Ahiin I.",
      },
      {
        name: "Yax Nuun Ahiin I",
        role: "Ajaw of Tikal",
        reignLabel: "r. 379–404 CE",
        startYear: 379,
        endYear: 404,
        blurb: "Reigned over Tikal in Teotihuacan war headdress after the 378 CE Entrada.",
      },
    ],
    contemporaries: [
      {
        name: "Siyaj K'ak'",
        role: "Warlord & Envoy",
        place: "Waka' & Tikal, Guatemala",
        region: "americas",
        birthYear: 345,
        deathYear: 405,
        qid: "Q7533327",
        blurb: "Arrived at Tikal on 11 Eb (January 378 CE) and reshaped Petén geopolitics.",
      },
      {
        name: "Chandragupta II",
        role: "Gupta Emperor",
        place: "Ujjain & Pataliputra",
        region: "south-asia",
        birthYear: 345,
        deathYear: 415,
        blurb: "Presided over Gupta Sanskrit literature and iron metallurgy.",
      },
    ],
    entities: [
      {
        slug: "siyaj-kak",
        qid: "Q7533327",
        wpTitle: "Siyaj K'ak'",
        kind: "person",
        facet: "conflict",
        name: "Siyaj K'ak' ('Fire Is Born')",
        subtitle: "378 CE Teotihuacan–Maya strategist",
        dateLabel: "fl. 378–402 CE",
        shortBlurb: "Central figure of the 378 CE Entrada chronicled on Tikal Stela 31.",
        longBlurb:
          "Honored across El Perú-Waka', Tikal, and Uaxactun monuments, Siyaj K'ak' transformed highland–lowland Mesoamerican politics.",
        coords: [-89.62, 17.22],
        facts: [["Entry Date", "16 January 378 CE (8.17.1.4.12)"]],
        relatedSlugs: ["tikal-stela", "teotihuacan-apartments"],
      },
      {
        slug: "tikal-stela",
        qid: "Q181172",
        wpTitle: "Tikal",
        kind: "event",
        facet: "craft",
        name: "Tikal Stela 31 & Maya Epigraphy",
        subtitle: "Classic Maya temple city",
        dateLabel: "378–456 CE",
        shortBlurb:
          "Carved limestone slab depicting Teotihuacan shields alongside Maya royal glyphs.",
        longBlurb:
          "Rising from the Petén rainforest, Tikal sustained monumental plazas, engineered reservoirs, and detailed dynastic histories.",
        coords: [-89.62, 17.22],
        facts: [["Region", "Petén Basin, Guatemala"]],
        relatedSlugs: ["siyaj-kak"],
      },
      {
        slug: "teotihuacan-apartments",
        qid: "Q172613",
        wpTitle: "Teotihuacan",
        kind: "work",
        facet: "daily-life",
        name: "Teotihuacan Grid & Barrios",
        subtitle: "Multi-ethnic Mesoamerican city",
        dateLabel: "c. 100–550 CE",
        shortBlurb:
          "Planned urban compounds housing artisans from Oaxaca, Veracruz, and the Maya lowlands.",
        longBlurb:
          "Teotihuacan's Avenue of the Dead and Moon Pyramid anchored a cosmopolitan commercial hub of over 100,000 inhabitants.",
        coords: [-98.84, 19.69],
        facts: [["Peak Pop", "c. 125,000"]],
        relatedSlugs: ["siyaj-kak"],
      },
    ],
  },
  {
    slug: "nalanda-gupta-420",
    kind: "place",
    title: "Nalanda & Gupta India: Faxian's Journey & Zero Math (420 CE)",
    subtitle:
      "Residential monastic campus in Bihar, Chinese pilgrim travelogues, and rust-resistant iron",
    eraLabel: "Gupta Classical Era · 399–455 CE",
    focalYear: 420,
    yearSpan: [399, 455],
    region: "south-asia",
    coords: [85.44, 25.14],
    zoom: 4.1,
    primaryQid: "Q216243",
    wpTitle: "Nalanda",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["nalanda-gupta-420"],
    headline:
      "Before medieval European universities existed, Nalanda welcomed monks from China, Korea, Tibet, and Java to study logic, astronomy, and medicine.",
    paragraphs: [
      "Founded under Gupta emperor Kumaragupta I in the early fifth century, the Nalanda Mahavihara grew into an international residential monastery housing thousands of students, brick lecture halls, copper-plate land grants, and a nine-story manuscript library.",
      "Chinese pilgrim Faxian, who walked over the Taklamakan and Hindu Kush between 399 and 414 CE, spent years copying Sanskrit vinaya manuscripts at Pataliputra and Tamralipti before sailing home via Sri Lanka and Java.",
    ],
    watchFor: [
      "Faxian noticed free public hospitals and rest houses along Magadha roads in his fifth-century Record of Buddhistic Kingdoms.",
      "Gupta scholars standardized positional decimal arithmetic and built Delhi's nearly corrosion-free Iron Pillar.",
    ],
    arcs: [
      {
        id: "arc-changan-nalanda-tamralipti",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: ["Chang'an (China)", [108.94, 34.27]],
        to: ["Nalanda & Tamralipti", [87.92, 22.3]],
        label: "Faxian's Overland-to-Sea Manuscript Circuit",
        summary:
          "Walked west across Dunhuang and Kashgar into Gupta India, returning via Ceylon and Java with Sanskrit texts.",
      },
      {
        id: "arc-nalanda-srivijaya-scholars",
        kind: "script",
        lenses: ["craft", "peoples"],
        from: ["Nalanda (Bihar)", [85.44, 25.14]],
        to: ["Palembang / Sri Lanka", [80.4, 8.35]],
        label: "Pan-Asian Buddhist Logic & Medicine Network",
        summary:
          "Students exchanged Sanskrit grammar, Ayurvedic treatises, and architectural bronzes across Bay of Bengal ports.",
      },
    ],
    beacons: [
      {
        id: "b-nalanda-420",
        title: "Nalanda Mahavihara & Faxian",
        placeLabel: "Nalanda, Bihar",
        hook: "International residential scholarship connecting Gupta India, Dunhuang, Sri Lanka, and Java.",
        lenses: ["beliefs", "craft", "voices", "peoples"],
      },
    ],
    rulers: [
      {
        name: "Chandragupta II",
        role: "Gupta Emperor",
        reignLabel: "r. c. 380–415 CE",
        startYear: 380,
        endYear: 415,
        blurb: "Secured western Indian ports in Gujarat and patronized Kalidasa and iron artisans.",
      },
      {
        name: "Kumaragupta I",
        role: "Gupta Emperor",
        reignLabel: "r. c. 415–455 CE",
        startYear: 415,
        endYear: 455,
        qid: "Q470715",
        highlight: true,
        blurb: "Endowed the early monastic foundation at Nalanda in Magadha.",
      },
    ],
    contemporaries: [
      {
        name: "Faxian",
        role: "Buddhist Pilgrim & Translator",
        place: "Pataliputra & Chang'an",
        region: "east-asia",
        birthYear: 337,
        deathYear: 422,
        qid: "Q312978",
        blurb:
          "Completed an overland-and-ocean pilgrimage across Central, South, and Southeast Asia.",
      },
      {
        name: "Kalidasa",
        role: "Sanskrit Poet & Dramatist",
        place: "Ujjain, India",
        region: "south-asia",
        birthYear: 370,
        deathYear: 440,
        blurb: "Composed Shakuntala and Meghaduta during the Gupta fluorescence.",
      },
    ],
    entities: [
      {
        slug: "faxian-pilgrim",
        qid: "Q312978",
        wpTitle: "Faxian",
        kind: "person",
        facet: "voices",
        name: "Faxian (Fa-Hsien)",
        subtitle: "Chinese pilgrim & eyewitness in Gupta India",
        dateLabel: "337–422 CE",
        shortBlurb:
          "Walked across deserts and Pamir passes to copy Indian manuscripts and sailed home via Java.",
        longBlurb:
          "Faxian's travelogue provides rare contemporary fifth-century evidence on Gupta cities, maritime storms, and hospital endowments.",
        coords: [85.14, 25.61],
        facts: [["Journey", "399–414 CE"]],
        relatedSlugs: ["kumaragupta-i", "nalanda-mahavihara"],
      },
      {
        slug: "kumaragupta-i",
        qid: "Q470715",
        wpTitle: "Kumaragupta I",
        kind: "person",
        facet: "rulers",
        name: "Kumaragupta I",
        subtitle: "Patron of Nalanda Mahavihara",
        dateLabel: "r. c. 415–455 CE",
        shortBlurb:
          "Maintained forty years of Gupta stability and endowed Bihar's flagship academy.",
        longBlurb:
          "Excavated clay seals and copper plates tie Kumaragupta's reign to the transformation of Nalanda into a global scholarly center.",
        coords: [85.44, 25.14],
        facts: [["Dynasty", "Gupta Empire"]],
        relatedSlugs: ["nalanda-mahavihara"],
      },
      {
        slug: "nalanda-mahavihara",
        qid: "Q216243",
        wpTitle: "Nalanda",
        kind: "work",
        facet: "craft",
        name: "Nalanda Mahavihara",
        subtitle: "International residential monastery-university",
        dateLabel: "5th–12th c. CE",
        shortBlurb:
          "Trained scholars from Tibet, China, Korea, and Sumatra in logic, astronomy, and grammar.",
        longBlurb:
          "Brick viharas, stupas, and bronze casting workshops at Nalanda operated continuously for seven centuries.",
        coords: [85.44, 25.14],
        facts: [["Location", "Rajgir / Bihar"]],
        relatedSlugs: ["faxian-pilgrim", "kumaragupta-i"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Kautilya — Arthashastra, Book II (State Commerce, Roads & Settlements in Magadha)",
      author: "Kautilya (tr. R. Shamasastry, 1915)",
      dateline: "Magadha / Pataliputra Tradition · Classical India",
      year: -250,
      origin: ["Pataliputra / Nalanda", [85.44, 25.14]],
      wikisourceTitle: "Arthashastra/Book II",
      wikisourceKeyword: "commerce",
      fallbackExcerpt:
        "He shall carry on mining operations and manufactures, exploit timber and elephant forests, offer facilities for cattlebreeding and commerce, construct roads for traffic both by land and water, and set up market towns.",
      editorialContext:
        "Public-domain 1915 Shamasastry translation on Wikisource illustrating the classical Indian institutional and commercial infrastructure that sustained Magadha and Gupta Nalanda.",
    },
  },
  {
    slug: "justinian-plague-541",
    kind: "year",
    hostPolitySlug: "eastern-roman-empire",
    title: "541 CE: Justinian's Plague & the 536 Volcanic Dust Veil",
    subtitle:
      "Pelusium grain ships carry Yersinia pestis to Constantinople amid global crop cooling",
    eraLabel: "Late Antiquity Crisis · 536–549 CE",
    focalYear: 541,
    yearSpan: [536, 549],
    region: "west-asia-north-africa",
    coords: [28.98, 41.01],
    zoom: 3.5,
    primaryQid: "Q821711",
    wpTitle: "Plague of Justinian",
    headline:
      "Out of Pelusium grain barges in 541 CE came Yersinia pestis—striking a Mediterranean world already chilled by volcanic ash.",
    paragraphs: [
      "Reconstructing climate ice cores and ancient chronicles reveals why the early 540s rocked hemispheres simultaneously: volcanic eruptions starting in 536 CE dimmed sunlight across Europe, Anatolia, and China before flea-borne plague broke out at Pelusium in Egypt in 541 CE.",
      "Eyewitness historian Procopius in Constantinople described ships carrying Alexandria wheat unloading death across the city's neighborhoods while Justinian himself fell ill and survived.",
    ],
    watchFor: [
      "Procopius of Caesarea recorded detailed clinical symptoms of bubonic plague alongside diplomatic crises with Khosrow I's Persia.",
      "Genetic sequencing confirms the 541 CE bacterium was Yersinia pestis, moving along Roman grain fleets.",
    ],
    arcs: [
      {
        id: "arc-pelusium-constantinople-541",
        kind: "plague",
        lenses: ["shocks", "routes"],
        from: ["Pelusium (Nile Delta)", [32.55, 31.04]],
        to: ["Constantinople", [28.98, 41.01]],
        label: "541–542 CE Plague Grain-Ship Vector",
        summary:
          "Egyptian grain convoys carried plague fleas from Pelusium straight into Constantinople and Antioch.",
      },
      {
        id: "arc-constantinople-ctesiphon-541",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Constantinople", [28.98, 41.01]],
        to: ["Ctesiphon (Sasanian Persia)", [44.58, 33.09]],
        label: "Roman–Sasanian Quarantine & War Frontier",
        summary:
          "Procopius chronicles how pestilence struck both Byzantine and Sasanian armies along the Euphrates.",
      },
    ],
    beacons: [
      {
        id: "b-justinian-541",
        title: "541 CE: Plague of Justinian",
        placeLabel: "Constantinople & Pelusium",
        hook: "Read Procopius's 542 CE eyewitness account as grain ships carried Yersinia pestis across the sea.",
        lenses: ["shocks", "voices", "peoples", "routes"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "jp-justin1",
        name: "Justin I",
        role: "Founder of the Justinianic Dynasty",
        reignLabel: "r. 518–527 CE",
        startYear: 518,
        endYear: 527,
        parentIds: [],
        edgeKind: "parent",
        blurb: "Adopted his nephew Justinian and stabilized imperial finances and eastern borders.",
      },
      {
        id: "jp-justinian1",
        name: "Justinian I",
        role: "Byzantine Emperor",
        reignLabel: "r. 527–565 CE",
        startYear: 527,
        endYear: 565,
        parentIds: ["jp-justin1"],
        edgeKind: "parent",
        qid: "Q41866",
        highlight: true,
        blurb: "Codified Roman law (Corpus Juris Civilis) and survived the 542 CE plague outbreak.",
      },
      {
        id: "jp-theodora",
        name: "Empress Theodora",
        role: "Co-Ruling Byzantine Empress",
        reignLabel: "527–548 CE",
        startYear: 527,
        endYear: 548,
        parentIds: ["jp-justinian1"],
        edgeKind: "consort",
        blurb:
          "Held imperial government steady while Justinian lay incapacitated during the 542 CE plague.",
      },
      {
        id: "jp-belisarius",
        name: "General Belisarius",
        role: "Magister Militum of the East & West",
        reignLabel: "fl. 527–559 CE",
        startYear: 527,
        endYear: 559,
        parentIds: ["jp-justinian1"],
        edgeKind: "predecessor",
        blurb:
          "Led imperial campaigns across Carthage, Italy, and the Persian frontier recorded by Procopius.",
      },
    ],
    contemporaries: [
      {
        name: "Empress Theodora",
        role: "Byzantine Empress",
        place: "Constantinople",
        region: "west-asia-north-africa",
        birthYear: 497,
        deathYear: 548,
        blurb: "Co-steered imperial policy during the plague crisis and Nika reconstruction.",
      },
      {
        name: "Procopius of Caesarea",
        role: "Byzantine Historian",
        place: "Constantinople",
        region: "west-asia-north-africa",
        birthYear: 500,
        deathYear: 565,
        qid: "Q186153",
        blurb: "Wrote the vivid eyewitness chronicle of the 542 CE Constantinople plague.",
      },
      {
        name: "Khosrow I (Anushirvan)",
        role: "Sasanian Emperor",
        place: "Ctesiphon, Iraq",
        region: "west-asia-north-africa",
        birthYear: 501,
        deathYear: 579,
        blurb:
          "Reformed Persian taxation and hosted Greek philosophers when Athens's Academy closed.",
      },
    ],
    entities: [
      {
        slug: "justinian-i",
        qid: "Q41866",
        wpTitle: "Justinian I",
        kind: "person",
        facet: "rulers",
        name: "Emperor Justinian I",
        subtitle: "Byzantine reformer & builder of Hagia Sophia",
        dateLabel: "r. 527–565 CE",
        shortBlurb:
          "Recodified Roman civil law before facing volcanic crop failure and the 541 CE pandemic.",
        longBlurb:
          "Justinian's reign linked imperial Mediterranean reconquests with monumental architecture and deep fiscal strain after 542 CE.",
        coords: [28.98, 41.01],
        facts: [["Legal Code", "Corpus Juris Civilis"]],
        relatedSlugs: ["procopius-historian", "plague-of-justinian-event"],
      },
      {
        slug: "procopius-historian",
        qid: "Q186153",
        wpTitle: "Procopius",
        kind: "person",
        facet: "voices",
        name: "Procopius of Caesarea",
        subtitle: "Eyewitness historian of Justinian's reign",
        dateLabel: "c. 500–565 CE",
        shortBlurb:
          "Chronicled Mediterranean wars, Silk Road silk-egg smuggling, and the 542 CE plague.",
        longBlurb:
          "Born in Palestine and trained in law, Procopius stood inside Constantinople during the peak mortality of 542 CE.",
        coords: [28.98, 41.01],
        facts: [["Work", "History of the Wars"]],
        relatedSlugs: ["justinian-i", "plague-of-justinian-event"],
      },
      {
        slug: "plague-of-justinian-event",
        qid: "Q821711",
        wpTitle: "Plague of Justinian",
        kind: "event",
        facet: "earth",
        name: "First Plague Pandemic (541–549 CE)",
        subtitle: "Yersinia pestis Mediterranean outbreak",
        dateLabel: "541–549 CE",
        shortBlurb:
          "Moved from Red Sea/Egyptian grain corridors into Constantinople and Persian Mesopotamia.",
        longBlurb:
          "Recurrent waves over two centuries reshaped labor, urban populations, and late antique taxation across Eurasia.",
        coords: [32.55, 31.04],
        facts: [["Pathogen", "Yersinia pestis"]],
        relatedSlugs: ["procopius-historian"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Procopius — The Great Pestilence at Constantinople (542 CE)",
      author: "Procopius of Caesarea (tr. H. B. Dewing)",
      dateline: "Constantinople · 542 CE",
      year: 542,
      origin: ["Constantinople", [28.98, 41.01]],
      destination: ["Pelusium", [32.55, 31.04]],
      wikisourceTitle: "History of the Wars/Book II",
      wikisourceKeyword: "pestilence",
      fallbackExcerpt:
        "During these times there was a pestilence, by which the whole human race came near to being annihilated. It started from the Egyptians who dwell in Pelusium, then divided and moved in one direction toward Alexandria and in the other toward Palestine, and from there spread over the whole world.",
      editorialContext:
        "H. B. Dewing's public-domain translation of Procopius's History of the Wars Book II on Wikisource.",
    },
  },
  {
    slug: "tiwanaku-wari-750",
    kind: "place",
    title: "Tiwanaku & Wari: Andean Raised Fields & Llama Caravans (750 CE)",
    subtitle:
      "Lake Titicaca frost-buffered sukakollu terraces and stepped highland-to-coast empires",
    eraLabel: "Andean Middle Horizon · 680–820 CE",
    focalYear: 750,
    yearSpan: [680, 820],
    region: "americas",
    coords: [-68.67, -16.55],
    zoom: 3.9,
    primaryQid: "Q61750",
    wpTitle: "Tiwanaku",
    headline:
      "At 3,850 meters beside Lake Titicaca, Tiwanaku engineers turned freezing altiplano frost into thermal raised-field farms.",
    paragraphs: [
      "High above the clouds around Lake Titicaca, Tiwanaku sustained dense urban neighborhoods using sukakollu—elevated crop beds flanked by water canals that absorbed daytime sun and released warmth through freezing Andean nights, tripling potato and quinoa harvests.",
      "To the north in Peru, the contemporary Wari Empire standardized administrative hill-cities, knotted khipu accounting cords, and mountain roads linking highland alpaca wool to Pacific oasis towns long before the Inca.",
    ],
    watchFor: [
      "Llama pack trains carried dried chuño potatoes, copper cramps, and ritual snuff kits across Bolivia, Chile, and Peru.",
      "Both Wari and Tiwanaku shared the Staff Deity motif while maintaining distinct state institutions.",
    ],
    arcs: [
      {
        id: "arc-tiwanaku-wari-andes",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Tiwanaku (Lake Titicaca)", [-68.67, -16.55]],
        to: ["Wari (Ayacucho, Peru)", [-74.2, -13.05]],
        label: "Andean Altiplano–Ayacucho Caravan Spine",
        summary:
          "Llama herds moved freeze-dried potatoes, maize, obsidian, and polychrome textiles across ecological elevation zones.",
      },
      {
        id: "arc-tiwanaku-atacama-copper",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Tiwanaku", [-68.67, -16.55]],
        to: ["San Pedro de Atacama", [-68.2, -22.91]],
        label: "Lake Titicaca–Atacama Stone & Bronze Circuit",
        summary:
          "Andesite ashlar blocks locked with poured bronze cramps inspired desert oasis ceremonial centers.",
      },
    ],
    beacons: [
      {
        id: "b-tiwanaku-750",
        title: "Tiwanaku & Wari Andean Horizons",
        placeLabel: "Lake Titicaca, Bolivia",
        hook: "Thermal raised-field agriculture at 3,850 meters and early knotted-cord administration.",
        lenses: ["peoples", "routes", "craft", "beliefs"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Charlemagne",
        role: "King of the Franks",
        place: "Aachen, Germany",
        region: "europe",
        birthYear: 748,
        deathYear: 814,
        blurb:
          "Standardized Carolingian silver coinage and monastic scriptoria across Western Europe.",
      },
      {
        name: "Harun al-Rashid",
        role: "Abbasid Caliph",
        place: "Baghdad, Iraq",
        region: "west-asia-north-africa",
        birthYear: 763,
        deathYear: 809,
        blurb: "Sponsored early Baghdad translation workshops and Mediterranean embassies.",
      },
      {
        name: "Jayavarman II",
        role: "Founder of the Khmer Empire",
        place: "Mahendraparvata, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 770,
        deathYear: 835,
        blurb: "Unified Cambodian kingdoms around Tonle Sap.",
      },
    ],
    entities: [
      {
        slug: "tiwanaku-metropolis",
        qid: "Q61750",
        wpTitle: "Tiwanaku",
        kind: "work",
        facet: "earth",
        name: "Tiwanaku & Sukakollu Fields",
        subtitle: "High-altitude agrarian metropolis",
        dateLabel: "c. 400–1000 CE",
        shortBlurb:
          "Canal-heated raised beds enabled dense highland farming nearly four kilometers above sea level.",
        longBlurb:
          "Fed by spring and lake runoff, Tiwanaku's sukakollu platforms shielded quinoa and potatoes from night frosts.",
        coords: [-68.67, -16.55],
        facts: [["Elevation", "3,850 m above sea level"]],
        relatedSlugs: ["wari-highway"],
      },
      {
        slug: "wari-highway",
        qid: "Q923516",
        wpTitle: "Wari Empire",
        kind: "event",
        facet: "craft",
        name: "Wari Administrative Roads & Khipus",
        subtitle: "Pre-Inca Peruvian state grid",
        dateLabel: "c. 600–1000 CE",
        shortBlurb:
          "Standardized stepped storehouses, terraced maize agriculture, and knotted textile cords.",
        longBlurb:
          "Wari provincial centers like Pikillaqta set architectural and road-building precedents inherited centuries later by Cusco.",
        coords: [-74.2, -13.05],
        facts: [["Capital", "Huari (near Ayacucho)"]],
        relatedSlugs: ["tiwanaku-metropolis"],
      },
    ],
  },
  {
    slug: "polynesia-wayfinding-900",
    kind: "place",
    title: "Polynesia: Double-Hulled Canoes & Star Wayfinding (900 CE)",
    subtitle:
      "Non-instrument Pacific navigation across Samoa, Tahiti, Marquesas, Hawai'i, and Rapa Nui",
    eraLabel: "Oceanic Voyaging Surge · 800–1050 CE",
    focalYear: 900,
    yearSpan: [800, 1050],
    region: "southeast-asia-oceania",
    coords: [-149.57, -17.53],
    zoom: 2.6,
    primaryQid: "Q826781",
    wpTitle: "Polynesian navigation",
    headline:
      "Before European compasses crossed open Atlantic seas, Polynesian master navigators read star paths and ocean swells across ten million square miles.",
    paragraphs: [
      "After pausing across Tonga and Samoa, East Polynesian wayfinders aboard lashed double-hulled canoes (va'a / wa'a) pushed eastward between 850 and 1200 CE—settling Tahiti, the Marquesas, Hawai'i, Rapa Nui, and finally Aotearoa (New Zealand).",
      "Without magnetic compasses or sextants, navigators memorized horizon star compasses, felt reflected wave-refraction patterns off distant atolls against the hull, and carried breadfruit, taro, sweet potato, paper mulberry, and chicken stock across open ocean.",
    ],
    watchFor: [
      "Waitukubuli-style oral star chants encoded bearings between volcanic archipelagos across generations.",
      "Pre-Columbian sweet potato (kumara) spread across Polynesia points to astonishing trans-Pacific botanical contact.",
    ],
    arcs: [
      {
        id: "arc-tahiti-marquesas-hawaii",
        kind: "migration",
        lenses: ["routes", "peoples"],
        from: ["Society Islands (Tahiti)", [-149.57, -17.53]],
        to: ["Hawai'i", [-155.5, 19.6]],
        label: "Tahiti–Marquesas–Hawai'i Star Path",
        summary:
          "Double-hulled voyaging canoes crossed four thousand kilometers of equatorial current to settle Hawai'i.",
      },
      {
        id: "arc-polynesia-rapanui-wayfinding",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Marquesas / Mangareva", [-134.97, -23.11]],
        to: ["Rapa Nui & Aotearoa", [-109.35, -27.11]],
        label: "Swell-Map & Star-Compass Knowledge",
        summary:
          "Master wayfinders read cloud reflections, seabird flight corridors, and rising star azimuths across the Pacific.",
      },
    ],
    beacons: [
      {
        id: "b-polynesia-900",
        title: "Polynesian Wayfinding & Star Compasses",
        placeLabel: "Tahiti & Central Polynesia",
        hook: "Non-instrument navigation and double-hulled canoes settling the vast Pacific triangle.",
        lenses: ["routes", "craft", "peoples", "beliefs"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Rajaraja Chola I",
        role: "Chola Emperor",
        place: "Thanjavur, India",
        region: "south-asia",
        birthYear: 947,
        deathYear: 1014,
        blurb:
          "Built deep-water fleets across the Bay of Bengal contemporaneously with Oceanic voyaging.",
      },
      {
        name: "Murasaki Shikibu",
        role: "Author of Tale of Genji",
        place: "Heian-kyō (Kyoto)",
        region: "east-asia",
        birthYear: 973,
        deathYear: 1014,
        blurb: "Wrote the world's earliest full psychological court novel in Kyoto.",
      },
      {
        name: "Al-Biruni",
        role: "Polymath & Geodesist",
        place: "Ghazna & Khwarazm",
        region: "central-asia-steppe",
        birthYear: 973,
        deathYear: 1048,
        blurb: "Calculated Earth's radius trigonometrically and studied Sanskrit astronomy.",
      },
    ],
    entities: [
      {
        slug: "polynesian-wayfinding",
        qid: "Q826781",
        wpTitle: "Polynesian navigation",
        kind: "work",
        facet: "craft",
        name: "Polynesian Star & Swell Navigation",
        subtitle: "Open-ocean non-instrument wayfinding",
        dateLabel: "c. 800–1300 CE",
        shortBlurb:
          "Mapped thousands of oceanic miles via rising stars, wind-driven swell refraction, and bird ranges.",
        longBlurb:
          "Modern experimental voyages aboard Hokule'a verified that traditional star compasses accurately navigate the Tahiti–Hawai'i route without instruments.",
        coords: [-149.57, -17.53],
        facts: [["Vessel", "Double-hulled voyaging canoe"]],
        relatedSlugs: ["polynesia-triangle"],
      },
      {
        slug: "polynesia-triangle",
        qid: "Q35942",
        wpTitle: "Polynesia",
        kind: "event",
        facet: "daily-life",
        name: "Polynesian Botanical Dispersal",
        subtitle: "Taro, breadfruit, paper mulberry & kumara",
        dateLabel: "c. 800–1250 CE",
        shortBlurb:
          "Canoe gardens carried curated root crops, barkcloth mulberry, and pigs across remote islands.",
        longBlurb:
          "Every island settlement relied on deliberate ecological preparation aboard double-hulled vessels rather than accidental drift.",
        coords: [-140.1, -8.9],
        facts: [["Span", "Hawai'i – Rapa Nui – Aotearoa"]],
        relatedSlugs: ["polynesian-wayfinding"],
      },
    ],
  },
  {
    slug: "venice-alexandria-1295",
    kind: "place",
    title: "Venice & Alexandria: Murano Glass, Marco Polo & Ducats (1295 CE)",
    subtitle:
      "Venetian spice treaties with Mamluk Egypt, Levantine soda ash, and Asian travelogues",
    eraLabel: "High Medieval Maritime · 1271–1305 CE",
    focalYear: 1295,
    yearSpan: [1271, 1305],
    region: "europe",
    coords: [12.33, 45.44],
    zoom: 3.6,
    primaryQid: "Q4948",
    wpTitle: "Republic of Venice",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["venice-alexandria-1295"],
    headline:
      "Murano's clear cristallo glass depended on Syrian plant ash, while Venice's 1284 gold ducat cleared Cairo's pepper customs.",
    paragraphs: [
      "As Marco Polo returned to Venice in 1295 after twenty-four years across Ilkhanate Iran, Yuan China, and South India, the Venetian lagoon sat at the Mediterranean end of a Mamluk-monopolized Indian Ocean spice corridor running through Aden, Cairo, and Alexandria.",
      "To safeguard secrecy and fire safety, the Venetian Senate moved all glass furnaces onto Murano island in 1291—importing sodium-rich desert plant ash from the Levant to smelt the transparent glass and spectacles transforming European craft and reading.",
    ],
    watchFor: [
      "Venice's 1284 pure gold ducat competed directly with Cairo's dinar across Mediterranean trading counters.",
      "Marco Polo's cellmate Rustichello da Pisa transcribed his Asian observations while both were imprisoned in Genoa.",
    ],
    arcs: [
      {
        id: "arc-venice-alexandria-1295",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Venice (Rialto & Murano)", [12.33, 45.44]],
        to: ["Alexandria (Mamluk Customs)", [29.92, 31.2]],
        label: "Venice–Alexandria Muda Convoy & Soda Ash",
        summary:
          "State-scheduled Venetian galleys carried woolens, silver, and timber south for Kerala pepper and Syrian glass ash.",
      },
      {
        id: "arc-venice-khanbaliq-polo",
        kind: "migration",
        lenses: ["peoples", "voices"],
        from: ["Venice", [12.33, 45.44]],
        to: ["Khanbaliq (Beijing)", [116.4, 39.9]],
        label: "Polo Overland & Maritime Return (1271–1295)",
        summary:
          "Across Yuan post relays and South China Sea shipping, Venetian merchants documented paper money and coal.",
        dossierSlug: "quanzhou-zaytun-port-1280",
      },
    ],
    beacons: [
      {
        id: "b-venice-1295",
        title: "Venice, Murano Glass & Marco Polo",
        placeLabel: "Venice, Italy",
        hook: "Syrian soda ash fueled Murano glassmakers while Venetian galleys cleared Mamluk spice customs.",
        lenses: ["routes", "craft", "peoples", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "va-dandolo",
        name: "Giovanni Dandolo",
        role: "Doge of Venice",
        reignLabel: "r. 1280–1289 CE",
        startYear: 1280,
        endYear: 1289,
        parentIds: [],
        edgeKind: "predecessor",
        blurb:
          "Authorized the 1284 Venetian gold ducat that competed directly with Cairo's dinar across Mediterranean ports.",
      },
      {
        id: "va-gradenigo",
        name: "Pietro Gradenigo",
        role: "Doge of Venice",
        reignLabel: "r. 1289–1311 CE",
        startYear: 1289,
        endYear: 1311,
        parentIds: ["va-dandolo"],
        edgeKind: "predecessor",
        highlight: true,
        blurb: "Presided over Venice's 1291 Murano glass transfer and Great Council reform.",
      },
      {
        id: "va-marcopolo",
        name: "Marco Polo",
        role: "Venetian Merchant & Eurasian Envoy",
        reignLabel: "Travelogue 1271–1298 CE",
        startYear: 1271,
        endYear: 1298,
        parentIds: ["va-gradenigo"],
        edgeKind: "predecessor",
        qid: "Q6101",
        blurb:
          "Returned to Venice in 1295 after twenty-four years documenting Yuan China, Sumatra, and Malabar ports.",
      },
    ],
    contemporaries: [
      {
        name: "Marco Polo",
        role: "Merchant & Chronicler",
        place: "Venice & Yuan China",
        region: "europe",
        birthYear: 1254,
        deathYear: 1324,
        qid: "Q6101",
        blurb: "Returned in 1295 after serving Kublai Khan and sailing past Sumatra and Malabar.",
      },
      {
        name: "Sultan Qalawun",
        role: "Mamluk Sultan of Egypt",
        place: "Cairo, Egypt",
        region: "west-asia-north-africa",
        birthYear: 1222,
        deathYear: 1290,
        qid: "Q249121",
        blurb:
          "Signed commercial treaties with Genoa, Venice, and Byzantium securing Alexandria trade.",
      },
      {
        name: "Kublai Khan",
        role: "Emperor of Yuan China",
        place: "Khanbaliq (Beijing)",
        region: "east-asia",
        birthYear: 1215,
        deathYear: 1294,
        blurb: "Patronized overland and Indian Ocean envoys including the Polo family.",
      },
    ],
    entities: [
      {
        slug: "marco-polo",
        qid: "Q6101",
        wpTitle: "Marco Polo",
        kind: "person",
        facet: "exchange",
        name: "Marco Polo",
        subtitle: "Venetian traveler at Kublai Khan's court",
        dateLabel: "1254–1324 CE",
        shortBlurb:
          "Described Yuan paper currency, postal relays, and Malabar spice fleets across Eurasia.",
        longBlurb:
          "Even where exaggerated, Polo's Divisament dou monde spurred Mediterranean cartographers to place Asian ports and islands onto world maps.",
        coords: [12.33, 45.44],
        facts: [["Work", "Il Milione (Travels)"]],
        relatedSlugs: ["republic-of-venice", "kublai-khan-qalawun"],
      },
      {
        slug: "republic-of-venice",
        qid: "Q4948",
        wpTitle: "Republic of Venice",
        kind: "event",
        facet: "craft",
        name: "Murano Guild & Venetian Ducat",
        subtitle: "Lagoon maritime republic",
        dateLabel: "1284–1295 CE",
        shortBlurb:
          "Regulated pure gold coinage and concentrated Europe's finest glassmakers on Murano.",
        longBlurb:
          "Venice's Arsenal and merchant muda convoys blended Byzantine legal traditions with Mamluk Levantine tariffs.",
        coords: [12.33, 45.44],
        facts: [["Glass Guild", "Murano (1291)"]],
        relatedSlugs: ["marco-polo"],
      },
      {
        slug: "kublai-khan-qalawun",
        qid: "Q249121",
        wpTitle: "Qalawun",
        kind: "person",
        facet: "rulers",
        name: "Sultan al-Mansur Qalawun",
        subtitle: "Mamluk architect of Alexandria treaties",
        dateLabel: "r. 1279–1290 CE",
        shortBlurb:
          "Balanced Mongol wars with commercial charters encouraging Karimi and Venetian traders.",
        longBlurb:
          "Founded Cairo's great hospital complex (Bimaristan) and preserved Egypt's customs monopoly over Red Sea spices.",
        coords: [31.26, 30.05],
        facts: [["Dynasty", "Bahri Mamluks"]],
        relatedSlugs: ["republic-of-venice"],
      },
    ],
  },
  {
    slug: "black-death-1348",
    kind: "year",
    title: "1348 CE: The Black Death Across Caffa, Cairo & Florence",
    subtitle:
      "Ibn al-Khatib's contagion treatise, Boccaccio's Florence, and Mediterranean plague ships",
    eraLabel: "Eurasian Pandemic · 1346–1353 CE",
    focalYear: 1348,
    yearSpan: [1346, 1353],
    region: "west-asia-north-africa",
    coords: [35.39, 45.03],
    zoom: 2.9,
    primaryQid: "Q42005",
    wpTitle: "Black Death",
    headline:
      "From Issyk-Kul and the Crimean port of Caffa, Genoese grain ships carried plague into Alexandria, Cairo, Genoa, and Florence.",
    paragraphs: [
      "Reaching Crimea by 1346 and sailing aboard Mediterranean galleys in 1347–1348, the Second Plague Pandemic killed roughly a third to half the inhabitants of Cairo, Damascus, Constantinople, Florence, and London—halving labor supplies and shattering feudal wages across Europe and Egypt.",
      "While fear triggered scapegoating in some Rhineland towns, Granada physician-vizier Ibn al-Khatib argued explicitly from empirical observation that contagion passed between sick and healthy people through garments and contact, while Giovanni Boccaccio opened the Decameron with Florence's civic breakdown.",
    ],
    watchFor: [
      "Ibn Battuta reached Damascus in 1348 and witnessed Christians, Muslims, and Jews praying side by side during peak plague mortality.",
      "Granada's Ibn al-Khatib defended human-to-human contagion doctrine centuries before modern germ theory.",
    ],
    arcs: [
      {
        id: "arc-caffa-alexandria-florence",
        kind: "plague",
        lenses: ["shocks", "routes"],
        from: ["Caffa (Crimea)", [35.39, 45.03]],
        to: ["Alexandria & Florence", [11.25, 43.77]],
        label: "1347–1348 Black Death Maritime Vector",
        summary:
          "Genoese merchant ships carried infected rats and fleas from the Black Sea to Messina, Alexandria, Marseille, and Florence.",
        dossierSlug: "caffa-black-sea-1345",
      },
      {
        id: "arc-cairo-granada-scholarship",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Cairo / Damascus", [31.26, 30.05]],
        to: ["Granada (Al-Andalus)", [-3.6, 37.18]],
        label: "Ibn al-Khatib & al-Maqrizi Plague Treatises",
        summary:
          "Andalusi and Mamluk physicians debated quarantine, garment transmission, and urban mortality counts.",
      },
    ],
    beacons: [
      {
        id: "b-black-death-1348",
        title: "1348 CE: Black Death Across Seas",
        placeLabel: "Caffa / Cairo / Florence",
        hook: "Plague ships, Boccaccio's Florence, and Ibn al-Khatib's empirical contagion treatise in Granada.",
        lenses: ["shocks", "voices", "routes", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "bd-hasan",
        name: "Al-Nasir Hasan",
        role: "Mamluk Sultan of Egypt",
        reignLabel: "r. 1347–1351; 1354–1361",
        startYear: 1347,
        endYear: 1361,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb: "Governed Cairo during the catastrophic 1348–1349 plague depopulation.",
      },
      {
        id: "bd-khatib",
        name: "Ibn al-Khatib",
        role: "Granada Physician & Vizier",
        reignLabel: "Treatise 1348–1374 CE",
        startYear: 1348,
        endYear: 1374,
        parentIds: ["bd-hasan"],
        edgeKind: "predecessor",
        qid: "Q2737184",
        blurb:
          "Authored Muqni'at al-sa'il in Granada defending empirical observation of human-to-human contagion.",
      },
      {
        id: "bd-boccaccio",
        name: "Giovanni Boccaccio",
        role: "Florentine Author & Chronicler",
        reignLabel: "Decameron 1348–1353 CE",
        startYear: 1348,
        endYear: 1353,
        parentIds: ["bd-hasan"],
        edgeKind: "predecessor",
        qid: "Q1402",
        blurb:
          "Recorded Florence's 1348 civic collapse and rural quarantine in the opening Day of The Decameron.",
      },
    ],
    contemporaries: [
      {
        name: "Ibn al-Khatib",
        role: "Granada Physician & Vizier",
        place: "Granada, Al-Andalus",
        region: "europe",
        birthYear: 1313,
        deathYear: 1374,
        qid: "Q2737184",
        blurb:
          "Wrote Muqni'at al-sa'il defending clinical observation of contagion during the 1348 pandemic.",
      },
      {
        name: "Giovanni Boccaccio",
        role: "Author of the Decameron",
        place: "Florence, Italy",
        region: "europe",
        birthYear: 1313,
        deathYear: 1375,
        qid: "Q1402",
        blurb: "Captured Florence's social collapse and improvised quarantine during 1348.",
      },
      {
        name: "Muhammad bin Tughluq",
        role: "Sultan of Delhi",
        place: "Delhi, India",
        region: "south-asia",
        birthYear: 1290,
        deathYear: 1351,
        blurb: "Ruled Delhi when Ibn Battuta served as qadi before sailing toward China.",
      },
    ],
    entities: [
      {
        slug: "ibn-al-khatib",
        qid: "Q2737184",
        wpTitle: "Ibn al-Khatib",
        kind: "person",
        facet: "earth",
        region: "europe",
        name: "Ibn al-Khatib",
        subtitle: "Granada polymath & contagion theorist",
        dateLabel: "1313–1374 CE",
        shortBlurb:
          "Cited garment, household, and port contact evidence to prove plague spread contagiously.",
        longBlurb:
          "Serving as Nasrid vizier in Granada, Ibn al-Khatib prioritized empirical clinical observation over fatalistic dogma.",
        coords: [-3.6, 37.18],
        facts: [["City", "Nasrid Emirate of Granada"]],
        relatedSlugs: ["giovanni-boccaccio", "caffa-port"],
      },
      {
        slug: "giovanni-boccaccio",
        qid: "Q1402",
        wpTitle: "Giovanni Boccaccio",
        kind: "person",
        facet: "voices",
        region: "europe",
        name: "Giovanni Boccaccio",
        subtitle: "Chronicler of the 1348 Florentine plague",
        dateLabel: "1313–1375 CE",
        shortBlurb:
          "Opened the Decameron with one of Europe's sharpest eyewitness urban plague accounts.",
        longBlurb:
          "Frame-tale storytellers fleeing Florence in 1348 forged a benchmark work of vernacular Italian prose.",
        coords: [11.25, 43.77],
        facts: [["Work", "The Decameron"]],
        relatedSlugs: ["ibn-al-khatib"],
      },
      {
        slug: "caffa-port",
        qid: "Q158491",
        wpTitle: "Caffa",
        kind: "event",
        facet: "conflict",
        name: "Siege & Port of Caffa (1346)",
        subtitle: "Crimean Genoese Black Sea entrepôt",
        dateLabel: "1346–1347 CE",
        shortBlurb:
          "Golden Horde siege & departing merchant vessels catalyzed plague dispersal across the Mediterranean.",
        longBlurb:
          "Connected by steppes to Central Asia and by sea to Constantinople, Caffa became history's fatal epidemiological junction.",
        coords: [35.39, 45.03],
        facts: [["Modern Site", "Feodosia, Crimea"]],
        relatedSlugs: ["ibn-al-khatib"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Giovanni Boccaccio — The Decameron, First Day (The 1348 Plague in Florence)",
      author: "Giovanni Boccaccio (tr. J. M. Rigg, 1903)",
      dateline: "Florence · 1348 CE",
      year: 1348,
      origin: ["Florence", [11.25, 43.77]],
      destination: ["Caffa", [35.39, 45.03]],
      wikisourceTitle: "The Decameron (Rigg)/Day 1",
      wikisourceKeyword: "Florence",
      wikisourceMaxChars: 700,
      fallbackExcerpt:
        "I say, then, that the years of the beatific incarnation of the Son of God had reached the tale of one thousand three hundred and forty-eight, when in the illustrious city of Florence, the fairest of all the cities of Italy, there made its appearance that deadly pestilence, which had had its origin some years before in the East.",
      editorialContext:
        "J. M. Rigg's public-domain 1903 translation of Boccaccio's opening First Day plague narrative on Wikisource.",
    },
  },
  {
    slug: "beijing-jesuit-observatory-1674",
    kind: "place",
    title: "Beijing Ancient Observatory: Kangxi, Verbiest & Rites Debate (1674 CE)",
    subtitle:
      "Flemish Jesuit astronomy, Qing celestial globes, and Confucian-Catholic translation disputes",
    eraLabel: "High Qing Encounter · 1668–1688 CE",
    focalYear: 1674,
    yearSpan: [1668, 1688],
    region: "east-asia",
    coords: [116.43, 39.91],
    zoom: 4.1,
    primaryQid: "Q17790",
    wpTitle: "Kangxi Emperor",
    headline:
      "On Beijing's city wall, Qing bronze dragons held brass sextants designed by Flemish Jesuits while Paris and Rome debated Chinese rites.",
    paragraphs: [
      "After proving European eclipse calculations more accurate in an imperial palace contest, Belgian Jesuit Ferdinand Verbiest was appointed head of the Qing Bureau of Astronomy by the young Kangxi Emperor, casting six monumental bronze astronomical instruments atop the Beijing Observatory in 1673–1674.",
      "The exchange cut both ways: Latin translations of Confucius published by Beijing Jesuits dazzled Enlightenment thinkers in Europe, even as papal decrees banning Chinese ancestor rites eventually fractured Catholic missions under Kangxi.",
    ],
    watchFor: [
      "Verbiest also built a working steam-driven model carriage in Beijing and wrote astronomical treatises in Manchu, Latin, and Chinese.",
      "The Chinese Rites Controversy shaped Enlightenment debates across Leibniz, Voltaire, and Rome.",
    ],
    arcs: [
      {
        id: "arc-beijing-rome-rites-1674",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Beijing Observatory", [116.43, 39.91]],
        to: ["Rome & Leuven", [12.5, 41.9]],
        label: "Beijing–Rome Astronomy & Chinese Rites",
        summary:
          "Jesuit letters carried Confucian philosophy west while Tychonic bronze sextants arrived in Qing Beijing.",
      },
      {
        id: "arc-beijing-nerchinsk-diplomacy",
        kind: "diplomacy",
        lenses: ["peoples", "routes"],
        from: ["Beijing", [116.43, 39.91]],
        to: ["Nerchinsk (Siberia)", [116.58, 51.98]],
        label: "Multilingual Manchu–Latin Border Diplomacy",
        summary:
          "Kangxi deployed Jesuit translators speaking Latin to negotiate China's first border treaty with Muscovy.",
      },
    ],
    beacons: [
      {
        id: "b-beijing-1674",
        title: "Kangxi & the Beijing Ancient Observatory",
        placeLabel: "Beijing, China",
        hook: "Dragon-mounted bronze sextants, steam toys, and the intellectual bridge between Qing Beijing and Rome.",
        lenses: ["beliefs", "craft", "routes"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "bjo-xu",
        name: "Xu Guangqi",
        role: "Ming Astronomer, Agronomist & Translator",
        reignLabel: "1562–1633 CE",
        startYear: 1562,
        endYear: 1633,
        parentIds: [],
        edgeKind: "predecessor",
        blurb:
          "Co-translated Euclid's Elements into Chinese with Matteo Ricci and launched the Chongzhen calendar reform.",
      },
      {
        id: "bjo-schall",
        name: "Johann Adam Schall von Bell",
        role: "Director, Imperial Bureau of Astronomy",
        reignLabel: "Director 1644–1664 CE",
        startYear: 1644,
        endYear: 1664,
        parentIds: ["bjo-xu"],
        edgeKind: "predecessor",
        blurb:
          "Brought Xu Guangqi's calendar work into the early Qing court as head of Beijing's Astronomical Bureau.",
      },
      {
        id: "bjo-verbiest",
        name: "Ferdinand Verbiest",
        role: "Qing Imperial Astronomer",
        reignLabel: "Director 1669–1688 CE",
        startYear: 1669,
        endYear: 1688,
        parentIds: ["bjo-schall"],
        edgeKind: "predecessor",
        qid: "Q378277",
        blurb:
          "Won the 1669 eclipse contest and cast six bronze dragon-mounted celestial instruments in 1673–1674.",
      },
      {
        id: "bjo-kangxi",
        name: "Kangxi Emperor",
        role: "Fourth Qing Emperor & Patron of Astronomy",
        reignLabel: "r. 1661–1722 CE",
        startYear: 1661,
        endYear: 1722,
        parentIds: ["bjo-verbiest"],
        edgeKind: "predecessor",
        qid: "Q17790",
        highlight: true,
        blurb:
          "Mastered European geometry, commissioned empire-wide cartographic surveys, and compiled dictionaries.",
      },
    ],
    contemporaries: [
      {
        name: "Ferdinand Verbiest",
        role: "Flemish Astronomer & Jesuit",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1623,
        deathYear: 1688,
        qid: "Q378277",
        blurb:
          "Directed the Qing Imperial Observatory and cast six great bronze instruments in 1674.",
      },
      {
        name: "Isaac Newton",
        role: "Natural Philosopher",
        place: "Cambridge, England",
        region: "europe",
        birthYear: 1643,
        deathYear: 1727,
        blurb: "Formulated universal gravitation during Kangxi's Beijing astronomy projects.",
      },
      {
        name: "Aurangzeb",
        role: "Mughal Emperor",
        place: "Delhi & Deccan",
        region: "south-asia",
        birthYear: 1618,
        deathYear: 1707,
        blurb:
          "Expanded Mughal territories south across the Deccan while writing Persian dispatches.",
      },
    ],
    entities: [
      {
        slug: "ferdinand-verbiest",
        qid: "Q378277",
        wpTitle: "Ferdinand Verbiest",
        kind: "person",
        facet: "beliefs",
        name: "Ferdinand Verbiest",
        subtitle: "Director of the Qing Observatory",
        dateLabel: "1623–1688 CE",
        shortBlurb:
          "Taught European geometry to Emperor Kangxi and fused Chinese bronze casting with Tychonic instruments.",
        longBlurb:
          "Born in Flanders, Verbiest mastered Literary Chinese and Manchu, writing the Star Atlas of 1674 and advising Qing diplomatic embassies.",
        coords: [116.43, 39.91],
        facts: [["Title", "Imperial Astronomer (Qintianjian)"]],
        relatedSlugs: ["beijing-observatory", "kangxi-emperor"],
      },
      {
        slug: "beijing-observatory",
        qid: "Q439299",
        wpTitle: "Beijing Ancient Observatory",
        kind: "artifact",
        facet: "craft",
        name: "Beijing Ancient Observatory",
        subtitle: "Qing bronze celestial instruments",
        dateLabel: "Cast 1673–1674 CE",
        shortBlurb:
          "Armillary sphere, sextant, and celestial globe forged with traditional Chinese dragon motifs.",
        longBlurb:
          "Still standing beside Jianguomen in Beijing, the six instruments symbolize seventeenth-century East–West scientific synthesis.",
        coords: [116.43, 39.91],
        facts: [["Instruments", "6 cast-bronze instruments (1673–74)"]],
        relatedSlugs: ["ferdinand-verbiest"],
      },
      {
        slug: "kangxi-emperor",
        qid: "Q17790",
        wpTitle: "Kangxi Emperor",
        kind: "person",
        facet: "rulers",
        name: "Emperor Kangxi",
        subtitle: "Longest-reigning Qing sovereign",
        dateLabel: "r. 1661–1722 CE",
        shortBlurb:
          "Studied Western astronomy and music personally while sponsoring Confucian scholarship.",
        longBlurb:
          "Kangxi reconciled Han scholars with Manchu rule and turned Beijing into an astronomical and cartographic hub.",
        coords: [116.4, 39.9],
        facts: [["Tenure", "61 years"]],
        relatedSlugs: ["ferdinand-verbiest"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Confucius — The Analects, Book I (Translated by Beijing Jesuits into Latin, 1687)",
      author: "Confucius (tr. James Legge, 1861)",
      dateline: "Beijing–Paris Translation Circuit · Classical Text (Latin ed. 1687)",
      year: -479,
      origin: ["Beijing / Qufu", [116.43, 39.91]],
      destination: ["Paris & Rome", [2.35, 48.86]],
      wikisourceTitle: "The Chinese Classics/Volume 1/Confucian Analects/Book 1",
      wikisourceKeyword: "Master",
      fallbackExcerpt:
        "Chapter I. 1. The Master said, 'Is it not pleasant to learn with a constant perseverance and application?'",
      editorialContext:
        "Public-domain James Legge translation on Wikisource of the opening lines of the Confucian Analects—the very classic Beijing Jesuit scholars translated into Latin (Confucius Sinarum Philosophus, 1687) for Enlightenment Europe.",
    },
  },
  {
    slug: "amritsar-dara-shikoh-1708",
    kind: "place",
    title: "Amritsar & Sirr-i-Akbar: Sikh Khalsa & Persian Upanishads (1708 CE)",
    subtitle:
      "Guru Gobind Singh codifies the Guru Granth Sahib while Dara Shikoh's Upanishad translations cross West Asia",
    eraLabel: "Late Mughal & Punjab · 1656–1715 CE",
    focalYear: 1708,
    yearSpan: [1656, 1715],
    region: "south-asia",
    coords: [74.87, 31.63],
    zoom: 4.1,
    primaryQid: "Q312967",
    wpTitle: "Guru Gobind Singh",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["amritsar-dara-shikoh-1708"],
    headline:
      "Between Benares Pandits, Persian Sufis, and Punjabi gurdwaras, South Asia forged syncretic scriptural traditions that echoed to Europe.",
    paragraphs: [
      "Two towering spiritual currents crossed northern India in this era. In 1657, Mughal prince Dara Shikoh worked with Benares scholars to render fifty Upanishads into Persian as Sirr-i-Akbar ('The Greatest Secret')—whose Latin translation later electrified Schopenhauer and European Romantics.",
      "Meanwhile in Punjab and Nanded (1708), Guru Gobind Singh ended human succession and vested eternal Sikh spiritual authority in the Guru Granth Sahib—an anthology uniting Sikh Gurus with Hindu Bhagats and Muslim Sufi Kabir and Farid.",
    ],
    watchFor: [
      "The Guru Granth Sahib preserves verses by Guru Nanak alongside Baba Farid, Kabir, Ravidas, and Namdev in Gurmukhi script.",
      "Dara Shikoh's Majma-ul-Bahrain compared Sufi and Vedantic philosophy directly in Persian.",
    ],
    arcs: [
      {
        id: "arc-amritsar-nanded-khalsa",
        kind: "pilgrimage",
        lenses: ["beliefs", "peoples"],
        from: ["Amritsar / Anandpur Sahib", [74.87, 31.63]],
        to: ["Nanded (Maharashtra)", [77.32, 19.16]],
        label: "Sikh Khalsa & Guru Granth Heritage Trail",
        summary:
          "Sikh caravans linked Punjab's Harmandir Sahib with Deccan Nanded where the scripture became Eternal Guru in 1708.",
      },
      {
        id: "arc-benares-delhi-sirr-i-akbar",
        kind: "script",
        lenses: ["beliefs", "voices", "craft"],
        from: ["Varanasi & Delhi", [83.01, 25.32]],
        to: ["Shiraz & Paris (Translation)", [2.35, 48.86]],
        label: "Sanskrit–Persian–Latin Upanishad Route",
        summary:
          "Dara Shikoh's 1657 Persian Upanishads traveled from Delhi across Iran to eighteenth-century European libraries.",
      },
    ],
    beacons: [
      {
        id: "b-amritsar-1708",
        title: "Amritsar, Guru Gobind Singh & Dara Shikoh",
        placeLabel: "Amritsar & Delhi",
        hook: "Multifaith Punjabi scripture and Persian translations of the Upanishads shaping global philosophy.",
        lenses: ["beliefs", "peoples", "voices"],
      },
    ],
    rulers: [
      {
        name: "Guru Gobind Singh",
        role: "Tenth Sikh Guru",
        reignLabel: "Guruship 1675–1708 CE",
        startYear: 1675,
        endYear: 1708,
        qid: "Q312967",
        highlight: true,
        blurb:
          "Founded the Khalsa order in 1699 and proclaimed the Guru Granth Sahib eternal Guru.",
      },
      {
        name: "Bahadur Shah I",
        role: "Mughal Emperor",
        reignLabel: "r. 1707–1712 CE",
        startYear: 1707,
        endYear: 1712,
        blurb:
          "Held talks with Guru Gobind Singh in Agra and the Deccan following Aurangzeb's death.",
      },
    ],
    contemporaries: [
      {
        name: "Dara Shikoh",
        role: "Mughal Prince & Philosopher",
        place: "Delhi & Varanasi",
        region: "south-asia",
        birthYear: 1615,
        deathYear: 1659,
        qid: "Q604647",
        blurb:
          "Translated fifty-two Upanishads into Persian and authored Majma-ul-Bahrain ('Mingling of Two Oceans').",
      },
      {
        name: "Gottfried Wilhelm Leibniz",
        role: "Philosopher & Mathematician",
        place: "Hanover, Germany",
        region: "europe",
        birthYear: 1646,
        deathYear: 1716,
        blurb: "Studied Chinese binary hexagrams and Indian philosophy across European academies.",
      },
    ],
    entities: [
      {
        slug: "guru-gobind-singh",
        qid: "Q312967",
        wpTitle: "Guru Gobind Singh",
        kind: "person",
        facet: "beliefs",
        name: "Guru Gobind Singh",
        subtitle: "Tenth Sikh Guru & poet-philosopher",
        dateLabel: "1666–1708 CE",
        shortBlurb:
          "Composed Dasam Granth poetry in Braj, Punjabi, and Persian (Zafarnama) and sealed the Adi Granth.",
        longBlurb:
          "Born in Patna and centered at Anandpur Sahib, Guru Gobind Singh abolished caste hierarchy inside the Khalsa.",
        coords: [76.5, 31.23],
        facts: [["Language", "Punjabi, Braj Bhasha, Persian"]],
        relatedSlugs: ["harmandir-sahib", "dara-shikoh"],
      },
      {
        slug: "dara-shikoh",
        qid: "Q604647",
        wpTitle: "Dara Shikoh",
        kind: "person",
        facet: "beliefs",
        name: "Dara Shikoh",
        subtitle: "Prince & translator of the Upanishads",
        dateLabel: "1615–1659 CE",
        shortBlurb:
          "Co-translated the Upanishads with Benares scholars, launching Europe's first access to Vedanta.",
        longBlurb:
          "Patron of Qadiri Sufis and Sanskrit pandits alike, Dara's Sirr-i-Akbar manuscript traveled to Surat and France in 1775.",
        coords: [77.21, 28.65],
        facts: [["Work", "Sirr-i-Akbar (1657)"]],
        relatedSlugs: ["guru-gobind-singh"],
      },
      {
        slug: "harmandir-sahib",
        qid: "Q180422",
        wpTitle: "Harmandir Sahib",
        kind: "work",
        facet: "craft",
        name: "Harmandir Sahib (Golden Temple)",
        subtitle: "Four-doored Sikh sanctuary in Amritsar",
        dateLabel: "Est. 1588 / Rebuilt 18th c.",
        shortBlurb:
          "Designed with four entrances welcoming visitors from all directions and social backgrounds.",
        longBlurb:
          "Center of Amritsar's Sarovar tank and langar community kitchen serving thousands regardless of faith.",
        coords: [74.88, 31.62],
        facts: [["Location", "Amritsar, Punjab"]],
        relatedSlugs: ["guru-gobind-singh"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Guru Granth Sahib — Opening Hymn of Japji Sahib (Guru Nanak)",
      author: "Guru Nanak (tr. Max Arthur Macauliffe, 1909)",
      dateline: "Punjab / Amritsar Scriptural Canon · Sealed 1708 CE",
      year: 1708,
      origin: ["Amritsar, Punjab", [74.87, 31.63]],
      destination: ["Nanded, Maharashtra", [77.32, 19.16]],
      wikisourceTitle: "The Sikh Religion/Volume 1/Japji",
      fallbackExcerpt:
        "By thinking I cannot obtain a conception of Him, even though I think hundreds of thousands of times. Even though I be silent and keep my attention firmly fixed on Him, I cannot preserve silence. How shall man become true before God? How shall the veil of falsehood be rent?",
      editorialContext:
        "Public-domain 1909 Macauliffe translation on Wikisource of the opening meditation of the Guru Granth Sahib, vested as Eternal Guru by Guru Gobind Singh in 1708.",
    },
  },
  {
    slug: "haiti-atlantic-1791",
    kind: "place",
    title: "Saint-Domingue & Haiti: Sugar, Abolition & Freedom (1791 CE)",
    subtitle:
      "The only victorious enslaved-led revolution creates an abolitionist Atlantic republic",
    eraLabel: "Age of Atlantic Revolutions · 1791–1804 CE",
    focalYear: 1791,
    yearSpan: [1791, 1804],
    region: "americas",
    coords: [-72.2, 19.76],
    zoom: 4.1,
    primaryQid: "Q689128",
    wpTitle: "Haitian Revolution",
    headline:
      "Saint-Domingue supplied Europe's sugar and coffee—until enslaved rebels forced France to abolish slavery and founded independent Haiti.",
    paragraphs: [
      "Accounting for roughly forty percent of Europe's sugar and sixty percent of its coffee in 1789, French Saint-Domingue sustained Atlantic wealth through brutal plantation labor. Beginning at Bois Caïman in August 1791, organized enslaved armies led by Toussaint Louverture defeated local planters, Spanish troops, and British expeditionary forces.",
      "Haiti's 1804 independence under Jean-Jacques Dessalines shattered colonial racial hierarchies across the Americas—halting Napoleon's New World plans, triggering the Louisiana Purchase, and inspiring enslaved communities from Virginia to Brazil.",
    ],
    watchFor: [
      "Rebels welded French revolutionary rights declarations with Kongolese military discipline and Vodou solidarity.",
      "Haiti's victory forced France's 1794 universal abolition decree before Napoleon attempted re-enslavement in 1802.",
    ],
    arcs: [
      {
        id: "arc-haiti-paris-atlantic",
        kind: "conflict",
        lenses: ["shocks", "peoples"],
        from: ["Cap-Français (Haiti)", [-72.2, 19.76]],
        to: ["Bordeaux & Paris", [2.35, 48.86]],
        label: "1791–1804 Haitian Abolition Shockwave",
        summary:
          "Rebellion in France's richest Caribbean colony forced universal emancipation in 1794 and reshaped Atlantic geopolitics.",
      },
      {
        id: "arc-kongo-saint-domingue",
        kind: "migration",
        lenses: ["routes", "voices"],
        from: ["West-Central Africa (Kongo)", [14.24, -6.27]],
        to: ["Saint-Domingue", [-72.34, 18.54]],
        label: "Kongolese Veterans in Haiti's Armies",
        summary:
          "Nearly half of Saint-Domingue's 1791 fighters came from Central Africa, carrying Kongolese military tactics across the Atlantic.",
      },
    ],
    beacons: [
      {
        id: "b-haiti-1791",
        title: "Haitian Revolution & Atlantic Abolition",
        placeLabel: "Cap-Haïtien / Port-au-Prince",
        hook: "Enslaved plantation fighters forced universal abolition and founded the world's first free Black republic.",
        lenses: ["shocks", "peoples", "routes"],
      },
    ],
    rulers: [
      {
        name: "Toussaint Louverture",
        role: "Governor-General of Saint-Domingue",
        reignLabel: "fl. 1791–1802 CE",
        startYear: 1791,
        endYear: 1802,
        qid: "Q205783",
        highlight: true,
        blurb:
          "Turned insurgent bands into a disciplined army and promulgated the abolitionist 1801 Constitution.",
      },
      {
        name: "Jean-Jacques Dessalines",
        role: "Founder of Independent Haiti",
        reignLabel: "r. 1804–1806 CE",
        startYear: 1804,
        endYear: 1806,
        blurb:
          "Defeated Napoleon's expedition at Vertières and proclaimed Haitian independence in January 1804.",
      },
    ],
    contemporaries: [
      {
        name: "Olaudah Equiano",
        role: "Abolitionist & Author",
        place: "London, Britain",
        region: "europe",
        birthYear: 1745,
        deathYear: 1797,
        blurb:
          "Campaigned across Britain against the Atlantic slave trade via his 1789 autobiography.",
      },
      {
        name: "Tipu Sultan",
        role: "Ruler of Mysore",
        place: "Seringapatam, India",
        region: "south-asia",
        birthYear: 1751,
        deathYear: 1799,
        blurb: "Planted a French-style liberty tree in Seringapatam while resisting British rule.",
      },
      {
        name: "Olympe de Gouges",
        role: "Playwright & Abolitionist",
        place: "Paris, France",
        region: "europe",
        birthYear: 1748,
        deathYear: 1793,
        blurb: "Authored antislavery dramas alongside the Declaration of the Rights of Woman.",
      },
    ],
    entities: [
      {
        slug: "toussaint-louverture",
        qid: "Q205783",
        wpTitle: "Toussaint Louverture",
        kind: "person",
        facet: "rulers",
        name: "Toussaint Louverture",
        subtitle: "Architect of Saint-Domingue emancipation",
        dateLabel: "1743–1803 CE",
        shortBlurb:
          "Outmaneuvered three European empires to preserve general emancipation across Hispaniola.",
        longBlurb:
          "Captured by French forces in 1802 and imprisoned in the Jura Alps, Louverture famously warned that the tree of Black liberty had roots too deep to uproot.",
        coords: [-72.2, 19.76],
        facts: [["Constitution", "1801 Abolitionist Charter"]],
        relatedSlugs: ["haitian-revolution"],
      },
      {
        slug: "haitian-revolution",
        qid: "Q689128",
        wpTitle: "Haitian Revolution",
        kind: "event",
        facet: "conflict",
        name: "The Haitian Revolution (1791–1804)",
        subtitle: "Anticolonial & abolitionist revolution",
        dateLabel: "1791–1804 CE",
        shortBlurb:
          "Reshaped global abolitionism, North American expansion, and Latin American independence.",
        longBlurb:
          "Haiti directly sheltered Simón Bolívar with arms and printing presses in 1815 on the condition he free enslaved people in South America.",
        coords: [-72.34, 18.54],
        facts: [["Independence", "1 January 1804"]],
        relatedSlugs: ["toussaint-louverture"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Jacques Nicolas Léger — Haiti: Her History and Her Detractors (Dessalines's Vision)",
      author: "Jacques Nicolas Léger (Haitian Envoy, 1907)",
      dateline: "Port-au-Prince / Washington · 1907 (recalling 1804–1822)",
      year: 1804,
      origin: ["Port-au-Prince, Haiti", [-72.34, 18.54]],
      destination: ["Paris & Atlantic World", [2.35, 48.86]],
      wikisourceTitle: "Haiti: Her History and Her Detractors/Part I: Chapter XII",
      wikisourceKeyword: "Dessalines",
      fallbackExcerpt:
        "The union of all the Haitians was complete. Boyer was thus enabled to undertake the realization of the plan of Dessalines, who thought that Haiti should have no other limits than 'those laid out for her by nature and the sea.'",
      editorialContext:
        "Public-domain 1907 English edition on Wikisource by Haitian diplomat-historian Jacques Nicolas Léger quoting Jean-Jacques Dessalines's founding vision of island sovereignty.",
    },
  },
  {
    slug: "meiji-tokyo-1871",
    kind: "place",
    title: "Tokyo & the Iwakura Mission: Meiji Industrial Leap (1871 CE)",
    subtitle:
      "Japanese diplomats, five young women students, railways, and telegraph cables cross the globe",
    eraLabel: "Meiji Transformation · 1868–1877 CE",
    focalYear: 1871,
    yearSpan: [1868, 1877],
    region: "east-asia",
    coords: [139.75, 35.68],
    zoom: 4.1,
    primaryQid: "Q696860",
    wpTitle: "Iwakura Mission",
    headline:
      "In December 1871 half of Japan's new government boarded a Pacific steamship for San Francisco, London, and Berlin to study factories and schools firsthand.",
    paragraphs: [
      "Three years after the 1868 Meiji Restoration dismantled feudal domains, statesman Iwakura Tomomi sailed with forty-eight senior officials and nearly sixty students—including eight-year-old Tsuda Umeko—spending twenty-two months inspecting shipyards, parliaments, telegraph offices, and textile mills across twelve countries.",
      "Returning to Tokyo—already connected to Yokohama by Japan's first steam railway (1872)—the mission selectively blended Prussian legal codes, British naval engineering, French civil schooling, and domestic Japanese silk guilds into rapid industrialization.",
    ],
    watchFor: [
      "Tsuda Umeko later founded Tsuda University in Tokyo to pioneer women's higher education in Japan.",
      "Raw silk exports from Gunma and Nagano funded Japan's early railway and machinery imports without falling into foreign debt traps.",
    ],
    arcs: [
      {
        id: "arc-yokohama-sf-london-iwakura",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["Yokohama / Tokyo", [139.75, 35.68]],
        to: ["San Francisco & London", [-0.13, 51.51]],
        label: "1871–1873 Iwakura Global Study Tour",
        summary:
          "Meiji ministers and women students sailed eastward across the Pacific, North America, Britain, and Europe.",
      },
      {
        id: "arc-tokyo-yokohama-rail",
        kind: "craft",
        lenses: ["craft", "voices"],
        from: ["Shimbashi (Tokyo)", [139.76, 35.67]],
        to: ["Yokohama Harbor", [139.64, 35.44]],
        label: "1872 Tokyo–Yokohama Rail & Silk Export",
        summary:
          "Japan's inaugural rail line tied automated silk filatures in Tomioka to trans-Pacific steamers.",
      },
    ],
    beacons: [
      {
        id: "b-meiji-1871",
        title: "Tokyo & the Iwakura Global Mission",
        placeLabel: "Tokyo, Japan",
        hook: "Ministers and girl students toured twelve nations to weave global science into Meiji Japan.",
        lenses: ["peoples", "routes", "craft"],
      },
    ],
    lineageKind: "dynasty",
    rulers: [
      {
        id: "mj-komei",
        name: "Emperor Kōmei",
        role: "121st Emperor of Japan",
        reignLabel: "r. 1846–1867 CE",
        startYear: 1846,
        endYear: 1867,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Reigned in Kyoto during the crisis of unequal treaties that ended two centuries of Tokugawa seclusion.",
      },
      {
        id: "mj-meiji",
        name: "Emperor Meiji",
        role: "122nd Emperor of Japan",
        reignLabel: "r. 1867–1912 CE",
        startYear: 1867,
        endYear: 1912,
        parentIds: ["mj-komei"],
        edgeKind: "parent",
        highlight: true,
        blurb: "Moved the imperial capital to Tokyo and promulgated the 1868 Charter Oath.",
      },
      {
        id: "mj-iwakura",
        name: "Iwakura Tomomi",
        role: "Chief Ambassador & Minister of the Right",
        reignLabel: "Mission 1871–1873 CE",
        startYear: 1868,
        endYear: 1883,
        parentIds: ["mj-meiji"],
        edgeKind: "predecessor",
        qid: "Q428200",
        blurb:
          "Led the 1871–1873 diplomatic tour across twelve nations to study factories, railways, and legal systems.",
      },
      {
        id: "mj-ito",
        name: "Itō Hirobumi",
        role: "Vice-Ambassador & First Prime Minister",
        reignLabel: "PM 1885–1901 CE",
        startYear: 1871,
        endYear: 1901,
        parentIds: ["mj-iwakura"],
        edgeKind: "predecessor",
        blurb:
          "Served as Iwakura's deputy ambassador before drafting the 1889 Meiji Constitution and cabinet system.",
      },
    ],
    contemporaries: [
      {
        name: "Iwakura Tomomi",
        role: "Chief Ambassador & Statesman",
        place: "Tokyo & Kyoto",
        region: "east-asia",
        birthYear: 1825,
        deathYear: 1883,
        qid: "Q428200",
        blurb:
          "Led the 1871–1873 diplomatic mission studying Western industry and treaty revision.",
      },
      {
        name: "Tsuda Umeko",
        role: "Student & Educator",
        place: "Tokyo & Washington",
        region: "east-asia",
        birthYear: 1864,
        deathYear: 1929,
        blurb: "Sailed at age six with the Iwakura Mission and founded Tokyo's Tsuda College.",
      },
      {
        name: "Swami Vivekananda",
        role: "Philosopher",
        place: "Calcutta, India",
        region: "south-asia",
        birthYear: 1863,
        deathYear: 1902,
        blurb: "Admired Meiji Japan's educational reforms during his 1893 Yokohama stop.",
      },
    ],
    entities: [
      {
        slug: "iwakura-mission",
        qid: "Q696860",
        wpTitle: "Iwakura Mission",
        kind: "event",
        facet: "exchange",
        name: "The Iwakura Mission (1871–1873)",
        subtitle: "Two-year Japanese global survey",
        dateLabel: "1871–1873 CE",
        shortBlurb:
          "Ministers and students inspected factories, banks, and schools across twelve countries.",
        longBlurb:
          "Detailed five-volume chronicles published by Kume Kunitake documented European industrialization with sharp comparative skepticism.",
        coords: [139.75, 35.68],
        facts: [["Route", "USA – UK – Continental Europe – Suez – Japan"]],
        relatedSlugs: ["iwakura-tomomi", "meiji-restoration"],
      },
      {
        slug: "iwakura-tomomi",
        qid: "Q428200",
        wpTitle: "Iwakura Tomomi",
        kind: "person",
        facet: "rulers",
        name: "Iwakura Tomomi",
        subtitle: "Meiji architect & chief envoy",
        dateLabel: "1825–1883 CE",
        shortBlurb:
          "Brokered the 1868 Restoration and championed gradual domestic modernization over foreign war.",
        longBlurb:
          "Returning in 1873, Iwakura prioritized domestic industry, legal reform, and rail infrastructure before treaty renegotiation.",
        coords: [139.75, 35.68],
        facts: [["Role", "Minister of the Right"]],
        relatedSlugs: ["iwakura-mission"],
      },
      {
        slug: "meiji-restoration",
        qid: "Q8707",
        wpTitle: "Meiji Restoration",
        kind: "event",
        facet: "craft",
        name: "Meiji Industrialization & Rail",
        subtitle: "Tokyo transformation after 1868",
        dateLabel: "1868–1889 CE",
        shortBlurb:
          "Replaced hereditary stipends with universal schooling, telegraph lines, and silk export mills.",
        longBlurb:
          "Blending Meiji agricultural land taxes with modern metallurgy reshaped East Asian geopolitics within a generation.",
        coords: [139.75, 35.68],
        facts: [["Charter Oath", "1868"]],
        relatedSlugs: ["iwakura-mission"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Emperor Meiji — Imperial Rescript on Education (Tokyo, 1890)",
      author: "Emperor Meiji (Official English Translation, 1907)",
      dateline: "Tokyo · 30 October 1890",
      year: 1890,
      origin: ["Tokyo, Japan", [139.75, 35.68]],
      wikisourceTitle: "Imperial Rescript on Education",
      fallbackExcerpt:
        "Our Imperial Ancestors have founded Our Empire on a basis broad and everlasting and have deeply and firmly implanted virtue; Our subjects ever united in loyalty and filial piety have from generation to generation illustrated the beauty thereof.",
      editorialContext:
        "Public-domain official English translation on Wikisource reflecting the Meiji state's fusion of universal modern schooling with Confucian-imperial civic ethics.",
    },
  },
  {
    slug: "world-1918-influenza",
    kind: "year",
    hostPolitySlug: "kingdom-of-great-britain",
    title: "1918 CE: The Great Influenza Pandemic & Wartime Ship Lanes",
    subtitle: "Wartime troopships spread H1N1 from Kansas and Brest to Bombay, Freetown, and Samoa",
    eraLabel: "Wired Wartime Globe · 1917–1920 CE",
    focalYear: 1918,
    yearSpan: [1917, 1920],
    region: "europe",
    coords: [-1.26, 51.75],
    zoom: 2.3,
    primaryQid: "Q178275",
    wpTitle: "Spanish flu",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["world-1918-influenza"],
    headline:
      "More deadly than four years of industrial trenches, the 1918 influenza traveled wartime railway and troopship corridors in months.",
    paragraphs: [
      "As millions of soldiers and colonial laborers demobilized across Atlantic, Indian Ocean, and Pacific transport hubs in 1918, a mutated H1N1 influenza virus surged globally—claiming an estimated 50 million lives, with over 12–18 million deaths in British India alone where monsoon crop failure worsened famine.",
      "Press censorship among combatant European powers suppressed early coverage except in neutral Madrid ('Spanish flu'), while grassroots volunteer brigades in Bombay, Philadelphia, and Cape Town organized masks, relief kitchens, and nurse shifts.",
    ],
    watchFor: [
      "Unlike typical flu strains, 1918 H1N1 struck young healthy adults aged 20–40 with lethal severity.",
      "Public health ministries and global epidemiological reporting grew directly out of 1918's devastation.",
    ],
    arcs: [
      {
        id: "arc-1918-troopships-bombay",
        kind: "plague",
        lenses: ["shocks", "routes"],
        from: ["Brest / Atlantic Ports", [-4.49, 48.39]],
        to: ["Bombay & Freetown", [72.88, 19.08]],
        label: "1918 Troopship H1N1 Pandemic Surge",
        summary:
          "Crowded wartime steamships carried second-wave influenza simultaneously to Freetown, Bombay, Boston, and Brest.",
      },
      {
        id: "arc-1918-indian-relief-voices",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Bombay (Seva Sadan)", [72.88, 19.08]],
        to: ["Geneva / London", [6.14, 46.2]],
        label: "1918 Relief Brigades & Public Health Reform",
        summary:
          "Indian civic groups organized famine-and-flu relief as wartime mortality spurred anticolonial critiques.",
      },
    ],
    beacons: [
      {
        id: "b-world-1918",
        title: "1918 CE: Great Influenza & Postwar World",
        placeLabel: "Bombay / Brest / Freetown",
        hook: "Wartime steamships carried H1N1 to every inhabited continent as empires fractured.",
        lenses: ["shocks", "peoples", "routes", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "w18-wilson",
        name: "Woodrow Wilson",
        role: "President of the United States",
        reignLabel: "Term 1913–1921 CE",
        startYear: 1913,
        endYear: 1921,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Delivered the January 1918 Fourteen Points and fell severely ill with influenza during the 1919 Paris negotiations.",
      },
      {
        id: "w18-lloydgeorge",
        name: "David Lloyd George",
        role: "Prime Minister of the United Kingdom",
        reignLabel: "Term 1916–1922 CE",
        startYear: 1916,
        endYear: 1922,
        parentIds: ["w18-wilson"],
        edgeKind: "predecessor",
        blurb:
          "Steered British wartime mobilization across Atlantic and Indian Ocean troopships and postwar peace talks.",
      },
      {
        id: "w18-clemenceau",
        name: "Georges Clemenceau",
        role: "Prime Minister of France",
        reignLabel: "Term 1917–1920 CE",
        startYear: 1917,
        endYear: 1920,
        parentIds: ["w18-wilson"],
        edgeKind: "predecessor",
        blurb:
          "Chaired the 1919 Paris Peace Conference as Brest and Marseille demobilized millions of Allied troops.",
      },
    ],
    contemporaries: [
      {
        name: "Mahatma Gandhi",
        role: "Independence Leader",
        place: "Sabarmati, India",
        region: "south-asia",
        birthYear: 1869,
        deathYear: 1948,
        blurb: "Survived the 1918 flu in Ahmedabad before leading the 1919 Rowlatt satyagraha.",
      },
      {
        name: "Sarojini Naidu",
        role: "Poet & Civic Organizer",
        place: "Hyderabad & Bombay",
        region: "south-asia",
        birthYear: 1879,
        deathYear: 1949,
        blurb: "Mobilized women volunteers during wartime relief and post-1918 politics.",
      },
      {
        name: "W. E. B. Du Bois",
        role: "Sociologist & Pan-Africanist",
        place: "New York & Paris",
        region: "americas",
        birthYear: 1868,
        deathYear: 1963,
        blurb:
          "Convened the 1919 Pan-African Congress in Paris demanding colonial self-determination.",
      },
    ],
    entities: [
      {
        slug: "spanish-flu-1918",
        qid: "Q178275",
        wpTitle: "Spanish flu",
        kind: "event",
        facet: "earth",
        region: "south-asia",
        name: "The 1918–1919 Influenza Pandemic",
        subtitle: "Deadliest modern respiratory pandemic",
        dateLabel: "1918–1920 CE",
        shortBlurb:
          "Killed 50+ million worldwide—disproportionately striking India, West Africa, and Pacific islands.",
        longBlurb:
          "Modern viral paleogenomics reconstructed the 1918 H1N1 RNA sequence from Alaskan permafrost and archived hospital tissues.",
        coords: [72.88, 19.08],
        facts: [["Strain", "H1N1 Influenza A"]],
        relatedSlugs: ["year-1918-timeline"],
      },
      {
        slug: "year-1918-timeline",
        qid: "Q2094",
        wpTitle: "1918",
        kind: "event",
        facet: "conflict",
        name: "1918 Armistice & Imperial Dissolution",
        subtitle: "Global political watershed",
        dateLabel: "November 1918 CE",
        shortBlurb:
          "Four empires—German, Austro-Hungarian, Russian, and Ottoman—collapsed inside two years.",
        longBlurb:
          "Wartime mobilization, disease, and dashed promises of self-determination ignited anticolonial movements from Egypt and India to China.",
        coords: [-1.26, 51.75],
        facts: [["Armistice", "11 November 1918"]],
        relatedSlugs: ["spanish-flu-1918"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Woodrow Wilson — Fourteen Points Address to Congress (8 January 1918)",
      author: "Woodrow Wilson",
      dateline: "Washington, D.C. · 8 January 1918",
      year: 1918,
      origin: ["Washington, D.C.", [-77.04, 38.9]],
      destination: ["Paris & Geneva", [2.35, 48.86]],
      wikisourceTitle: "Fourteen Points Speech",
      wikisourceKeyword: "covenants",
      fallbackExcerpt:
        "It will be our wish and purpose that the processes of peace, when they are begun, shall be absolutely open and that they shall involve and permit henceforth no secret understandings of any kind.",
      editorialContext:
        "Public-domain 1918 address on Wikisource whose self-determination rhetoric reverberated from Cairo and Delhi to Seoul during the pandemic year.",
    },
  },
  {
    slug: "bandung-decolonization-1955",
    kind: "place",
    title: "Bandung 1955: Asian-African Solidarity & Decolonization",
    subtitle: "Twenty-nine newly independent nations meet in Java to chart non-aligned sovereignty",
    eraLabel: "Postcolonial World · 1947–1961 CE",
    focalYear: 1955,
    yearSpan: [1947, 1961],
    region: "southeast-asia-oceania",
    coords: [107.61, -6.92],
    zoom: 3.1,
    primaryQid: "Q208191",
    wpTitle: "Bandung Conference",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["bandung-decolonization-1955"],
    headline:
      "In April 1955 delegations representing half of humanity gathered in Bandung—not Washington or Moscow—to denounce colonialism and demand equal sovereignty.",
    paragraphs: [
      "Hosted by Indonesia's President Sukarno in Bandung's Gedung Merdeka alongside India's Jawaharlal Nehru, China's Zhou Enlai, Egypt's Gamal Abdel Nasser, and Ghana's Kwame Nkrumah, twenty-nine Asian and African states articulated the Ten Principles of peaceful coexistence.",
      "Framed against the 1947 Partition of India, 1948 Universal Declaration of Human Rights, and African independence movements, Bandung forged South–South cultural, educational, and economic solidarity across the Cold War divide.",
    ],
    watchFor: [
      "African-American novelist Richard Wright attended Bandung as an observer and published The Color Curtain capturing the summit's optimism and tension.",
      "Bandung laid the direct institutional groundwork for the 1961 Belgrade Non-Aligned Movement summit.",
    ],
    arcs: [
      {
        id: "arc-bandung-delhi-cairo-accra",
        kind: "diplomacy",
        lenses: ["peoples", "beliefs"],
        from: ["Bandung (Indonesia)", [107.61, -6.92]],
        to: ["Cairo & Accra", [31.26, 30.05]],
        label: "1955 Bandung Asian-African Axis",
        summary:
          "Twenty-nine Asian and African nations drafted the Ten Principles of Decolonization and Non-Alignment.",
      },
      {
        id: "arc-bandung-partition-decolonize",
        kind: "conflict",
        lenses: ["shocks", "voices", "routes"],
        from: ["Delhi & Karachi", [77.21, 28.61]],
        to: ["Bandung", [107.61, -6.92]],
        label: "Postcolonial Border Shocks & Human Rights",
        summary:
          "Fresh from 1947 Partition and Indochina wars, delegations appealed directly to UN human rights principles.",
      },
    ],
    beacons: [
      {
        id: "b-bandung-1955",
        title: "Bandung 1955: Twenty-Nine Nations",
        placeLabel: "Bandung, Indonesia",
        hook: "Asia and Africa's freshly independent states met in Java to reject Cold War blocs and colonialism.",
        lenses: ["peoples", "shocks", "beliefs", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "bdg-sukarno",
        name: "Sukarno",
        role: "President of Indonesia & Bandung Host",
        reignLabel: "r. 1945–1967 CE",
        startYear: 1945,
        endYear: 1967,
        parentIds: [],
        edgeKind: "predecessor",
        qid: "Q76127",
        highlight: true,
        blurb: "Opened the 1955 Bandung Conference welcoming delegates from Asia and Africa.",
      },
      {
        id: "bdg-nehru",
        name: "Jawaharlal Nehru",
        role: "Prime Minister of India",
        reignLabel: "r. 1947–1964 CE",
        startYear: 1947,
        endYear: 1964,
        parentIds: ["bdg-sukarno"],
        edgeKind: "predecessor",
        qid: "Q1047",
        blurb:
          "Co-sponsored the Bandung summit and championed Panchsheel non-aligned diplomacy across Asia and Africa.",
      },
      {
        id: "bdg-zhou",
        name: "Zhou Enlai",
        role: "Premier of the People's Republic of China",
        reignLabel: "r. 1949–1976 CE",
        startYear: 1949,
        endYear: 1976,
        parentIds: ["bdg-sukarno"],
        edgeKind: "predecessor",
        qid: "Q17410",
        blurb:
          "Urged delegates in Bandung to seek common ground while reserving ideological differences.",
      },
      {
        id: "bdg-nasser",
        name: "Gamal Abdel Nasser",
        role: "President of Egypt",
        reignLabel: "r. 1954–1970 CE",
        startYear: 1954,
        endYear: 1970,
        parentIds: ["bdg-sukarno"],
        edgeKind: "predecessor",
        blurb:
          "Bridged Arab and African anticolonial coalitions at Bandung before co-founding the Non-Aligned Movement.",
      },
    ],
    contemporaries: [
      {
        name: "Jawaharlal Nehru",
        role: "Prime Minister of India",
        place: "New Delhi, India",
        region: "south-asia",
        birthYear: 1889,
        deathYear: 1964,
        qid: "Q1047",
        blurb: "Advocated non-alignment and Panchsheel coexistence at Bandung.",
      },
      {
        name: "Zhou Enlai",
        role: "Premier of China",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1898,
        deathYear: 1976,
        qid: "Q17410",
        blurb: "Negotiated diplomatic openings across Asian and African delegations in Java.",
      },
      {
        name: "Kwame Nkrumah",
        role: "Leader of Ghana",
        place: "Accra, Ghana",
        region: "africa",
        birthYear: 1909,
        deathYear: 1972,
        blurb: "Led Gold Coast / Ghana to sub-Saharan Africa's 1957 independence breakthrough.",
      },
    ],
    entities: [
      {
        slug: "bandung-conference",
        qid: "Q208191",
        wpTitle: "Bandung Conference",
        kind: "event",
        facet: "rulers",
        name: "The 1955 Bandung Conference",
        subtitle: "First large-scale Asian-African summit",
        dateLabel: "18–24 April 1955",
        shortBlurb:
          "29 countries condemned colonialism and articulated principles of peaceful coexistence.",
        longBlurb:
          "Convened by Indonesia, India, Burma, Ceylon, and Pakistan, Bandung directly inspired the Non-Aligned Movement.",
        coords: [107.61, -6.92],
        facts: [["Participants", "29 Asian & African states"]],
        relatedSlugs: ["sukarno", "jawaharlal-nehru"],
      },
      {
        slug: "sukarno",
        qid: "Q76127",
        wpTitle: "Sukarno",
        kind: "person",
        facet: "rulers",
        name: "President Sukarno",
        subtitle: "Indonesian independence leader & Bandung host",
        dateLabel: "1901–1970 CE",
        shortBlurb:
          "Framed Bandung as 'the first intercontinental conference of coloured peoples in the history of mankind'.",
        longBlurb:
          "An engineer by training, Sukarno sought a neutral third path linking Southeast Asia with African liberation movements.",
        coords: [107.61, -6.92],
        facts: [["Venue", "Gedung Merdeka, Bandung"]],
        relatedSlugs: ["bandung-conference"],
      },
      {
        slug: "jawaharlal-nehru",
        qid: "Q1047",
        wpTitle: "Jawaharlal Nehru",
        kind: "person",
        facet: "voices",
        region: "south-asia",
        name: "Jawaharlal Nehru",
        subtitle: "Architect of Indian Non-Alignment",
        dateLabel: "1889–1964 CE",
        shortBlurb: "Used Bandung to argue against military pacts and nuclear escalation.",
        longBlurb:
          "Author of Glimpses of World History, Nehru viewed decolonization as a cooperative internationalist project.",
        coords: [77.21, 28.61],
        facts: [["Work", "Glimpses of World History"]],
        relatedSlugs: ["bandung-conference", "zhou-enlai"],
      },
      {
        slug: "zhou-enlai",
        qid: "Q17410",
        wpTitle: "Zhou Enlai",
        kind: "person",
        facet: "rulers",
        region: "east-asia",
        name: "Zhou Enlai",
        subtitle: "Premier & Foreign Minister at Bandung",
        dateLabel: "1898–1976 CE",
        shortBlurb: "Emphasized seeking common ground across ideological differences at Bandung.",
        longBlurb:
          "Survived an assassination attempt on the Kashmir Princess charter flight en route to Jakarta before participating fully at Bandung.",
        coords: [116.4, 39.9],
        facts: [["Principle", "Seeking common ground while reserving differences"]],
        relatedSlugs: ["bandung-conference"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Jawaharlal Nehru — A Tryst With Destiny (New Delhi, 14 August 1947)",
      author: "Jawaharlal Nehru",
      dateline: "Constituent Assembly, New Delhi · 14 August 1947",
      year: 1947,
      origin: ["New Delhi", [77.21, 28.61]],
      destination: ["Bandung", [107.61, -6.92]],
      wikisourceTitle: "A Tryst With Destiny",
      fallbackExcerpt:
        "At the stroke of the midnight hour, when the world sleeps, India will awake to life and freedom. A moment comes, which comes but rarely in history, when we step out from the old to the new, when an age ends, and when the soul of a nation, long suppressed, finds utterance.",
      editorialContext:
        "Jawaharlal Nehru's verbatim midnight independence address preserved on Wikisource — inaugurating the Asian-African decolonization wave that culminated at Bandung in 1955.",
    },
  },
  {
    slug: "silicon-internet-1991",
    kind: "place",
    title: "CERN, Silicon Valley & Hsinchu: The Web & Wafer Belt (1991 CE)",
    subtitle:
      "Hypertext opens at CERN while Taiwanese foundries, Bengaluru code, and subsea fiber unite Earth",
    eraLabel: "Digital Globalization · 1987–1998 CE",
    focalYear: 1991,
    yearSpan: [1987, 1998],
    region: "americas",
    coords: [-122.14, 37.44],
    zoom: 2.4,
    primaryQid: "Q466",
    wpTitle: "World Wide Web",
    headline:
      "The World Wide Web began not in one country's garage, but where CERN hypertext met Taiwanese silicon wafers and transoceanic glass fiber.",
    paragraphs: [
      "In August 1991, British physicist Tim Berners-Lee published the first World Wide Web site from CERN on the Franco-Swiss border—giving away HTTP, HTML, and URLs royalty-free so scientists worldwide could link documents across incompatible computers.",
      "Just four years earlier in 1987, Morris Chang launched TSMC in Hsinchu, Taiwan, pioneering the pure-play semiconductor foundry model: California designers emailed chip layouts across Pacific fiber optics to Taiwanese cleanrooms fed by Japanese photolithography and European optics.",
    ],
    watchFor: [
      "CERN formally placed World Wide Web code into the public domain in April 1993, enabling the open web.",
      "Submarine optical cables carried 98%+ of global internet packets along routes echoing nineteenth-century telegraph lines.",
    ],
    arcs: [
      {
        id: "arc-cern-paloalto-www",
        kind: "script",
        lenses: ["craft", "beliefs", "voices"],
        from: ["CERN (Geneva)", [6.05, 46.23]],
        to: ["Palo Alto / MIT", [-122.14, 37.44]],
        label: "1991 Open Hypertext Web Protocol",
        summary:
          "CERN's royalty-free HTML and HTTP standards crossed the Atlantic to Stanford's SLAC and browser labs.",
      },
      {
        id: "arc-silicon-hsinchu-bengaluru",
        kind: "trade",
        lenses: ["routes", "craft", "peoples"],
        from: ["Silicon Valley", [-122.14, 37.44]],
        to: ["Hsinchu & Bengaluru", [120.97, 24.8]],
        label: "Trans-Pacific Fabless–Foundry Semiconductor Grid",
        summary:
          "Fabless designs in California flowed across subsea glass cables to TSMC cleanrooms in Hsinchu and software teams in India.",
      },
    ],
    beacons: [
      {
        id: "b-silicon-1991",
        title: "CERN Web, Hsinchu Fabs & Fiber Globe",
        placeLabel: "Geneva / Silicon Valley / Hsinchu",
        hook: "Open hypertext protocols and trans-Pacific semiconductor foundries braided global computing.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        id: "si-bush",
        name: "Vannevar Bush",
        role: "Engineer & Memex Hypertext Visionary",
        reignLabel: "1945 As We May Think",
        startYear: 1945,
        endYear: 1974,
        parentIds: [],
        edgeKind: "predecessor",
        blurb:
          "Proposed the Memex associative trail machine in 1945, inspiring hypertext and networked knowledge systems.",
      },
      {
        id: "si-baran",
        name: "Paul Baran",
        role: "Co-Inventor of Packet Switching",
        reignLabel: "1964 Distributed Networks",
        startYear: 1960,
        endYear: 1970,
        parentIds: ["si-bush"],
        edgeKind: "predecessor",
        blurb:
          "Designed survivable decentralized packet-switched communications networks foundational to the internet.",
      },
      {
        id: "si-tbl",
        name: "Tim Berners-Lee",
        role: "Inventor of the World Wide Web",
        reignLabel: "CERN 1989–1994 CE",
        startYear: 1989,
        endYear: 2024,
        parentIds: ["si-baran"],
        edgeKind: "predecessor",
        qid: "Q80",
        highlight: true,
        blurb:
          "Created HTTP, HTML, URLs, and the first browser at CERN and championed open, royalty-free web standards.",
      },
      {
        id: "si-chang",
        name: "Morris Chang",
        role: "Founder of TSMC (Pure-Play Foundry)",
        reignLabel: "Hsinchu 1987–2018 CE",
        startYear: 1987,
        endYear: 2018,
        parentIds: ["si-baran"],
        edgeKind: "predecessor",
        blurb:
          "Launched Taiwan's dedicated semiconductor foundry model, enabling fabless global chip design.",
      },
    ],
    contemporaries: [
      {
        name: "Tim Berners-Lee",
        role: "Inventor of the World Wide Web",
        place: "CERN, Geneva",
        region: "europe",
        birthYear: 1955,
        deathYear: 2024,
        qid: "Q80",
        blurb: "Created HTTP, HTML, the first browser, and gave the Web away royalty-free.",
      },
      {
        name: "Morris Chang",
        role: "Founder of TSMC",
        place: "Hsinchu, Taiwan",
        region: "east-asia",
        birthYear: 1931,
        deathYear: 2024,
        blurb: "Created the dedicated semiconductor foundry industry in 1987.",
      },
      {
        name: "A. P. J. Abdul Kalam",
        role: "Aerospace Scientist & President",
        place: "Hyderabad & Bengaluru",
        region: "south-asia",
        birthYear: 1931,
        deathYear: 2015,
        blurb: "Guided Indian aerospace systems and championed technical education.",
      },
    ],
    entities: [
      {
        slug: "tim-berners-lee",
        qid: "Q80",
        wpTitle: "Tim Berners-Lee",
        kind: "person",
        facet: "craft",
        region: "europe",
        name: "Tim Berners-Lee",
        subtitle: "Creator of the World Wide Web",
        dateLabel: "b. 1955 CE",
        shortBlurb:
          "Designed HTTP, URLs, and HTML at CERN and ensured the web remained an open public commons.",
        longBlurb:
          "Built to solve information loss across rotating CERN physicists, the Web's 1993 public-domain release transformed human publishing.",
        coords: [6.05, 46.23],
        facts: [
          ["Lab", "CERN, Geneva"],
          ["Release", "Public domain April 1993"],
        ],
        relatedSlugs: ["world-wide-web", "tsmc-foundry"],
      },
      {
        slug: "world-wide-web",
        qid: "Q466",
        wpTitle: "World Wide Web",
        kind: "work",
        facet: "beliefs",
        region: "europe",
        name: "World Wide Web (1991)",
        subtitle: "Open hypertext information system",
        dateLabel: "6 August 1991",
        shortBlurb:
          "Connected scientific labs across Europe, North America, and Asia under open URLs.",
        longBlurb:
          "Combining TCP/IP packet networking with universal hypertext addressing, the Web made cross-border archives instantly readable.",
        coords: [6.05, 46.23],
        facts: [["Protocol", "HTTP / HTML / URI"]],
        relatedSlugs: ["tim-berners-lee", "cern-lab"],
      },
      {
        slug: "cern-lab",
        qid: "Q42944",
        wpTitle: "CERN",
        kind: "work",
        facet: "craft",
        region: "europe",
        name: "CERN International Laboratory",
        subtitle: "23-member-state physics consortium",
        dateLabel: "Est. 1954 CE",
        shortBlurb:
          "Born from postwar European scientific cooperation, CERN hosted the Web's first server.",
        longBlurb:
          "Physicists from dozens of countries sharing accelerators on the Swiss-French border spurred decentralized hypertext sharing.",
        coords: [6.05, 46.23],
        facts: [["Location", "Meyrin, Geneva"]],
        relatedSlugs: ["tim-berners-lee", "world-wide-web"],
      },
      {
        slug: "tsmc-foundry",
        qid: "Q713418",
        wpTitle: "TSMC",
        kind: "artifact",
        facet: "exchange",
        region: "east-asia",
        name: "TSMC Hsinchu Silicon Foundry",
        subtitle: "Pure-play semiconductor manufacturing",
        dateLabel: "Est. 1987 CE",
        shortBlurb:
          "Enabled global fabless chip startups to manufacture sub-micron processors in Taiwan.",
        longBlurb:
          "Hsinchu Science Park connected Dutch lithography optics, Japanese silicon wafers, and American EDA tools into one interdependent supply chain.",
        coords: [120.97, 24.8],
        facts: [["Founder", "Morris Chang"]],
        relatedSlugs: ["tim-berners-lee"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "John Perry Barlow — A Declaration of the Independence of Cyberspace (Davos, 1996)",
      author: "John Perry Barlow",
      dateline: "Davos, Switzerland · 8 February 1996",
      year: 1996,
      origin: ["Davos / Geneva", [9.84, 46.8]],
      destination: ["Silicon Valley & Global Web", [-122.14, 37.44]],
      wikisourceTitle: "A Declaration of the Independence of Cyberspace",
      fallbackExcerpt:
        "Governments of the Industrial World, you weary giants of flesh and steel, I come from Cyberspace, the new home of Mind. On behalf of the future, I ask you of the past to leave us alone. You are not welcome among us. You have no sovereignty where we gather.",
      editorialContext:
        "Iconic 1996 open-internet manifesto preserved on Wikisource capturing the borderless idealism of the early World Wide Web era.",
    },
  },
  ...EXPANSION_DOSSIER_SPECS,
  ...MODERN_SCIENCE_DOSSIER_SPECS,
  ...BRAIDED_ANCIENT_A_SPECS,
  ...BRAIDED_ANCIENT_B_SPECS,
  ...BRAIDED_MODERN_A_SPECS,
  ...BRAIDED_MODERN_B_SPECS,
  ...M5_DOSSIER_SPECS,
  ...M4_DOSSIER_SPECS,
  ...P6_DOSSIER_SPECS,
  ...P7_DOSSIER_SPECS,
  ...P8_DOSSIER_SPECS,
];

export const CORE_HARVEST_QIDS: readonly Qid[] = [
  ...new Set(
    CORE_DOSSIER_SPECS.flatMap((spec) => [
      spec.primaryQid,
      ...spec.entities.map((e) => e.qid),
      ...spec.rulers.flatMap((r) => (r.qid ? [r.qid] : [])),
      ...spec.contemporaries.flatMap((c) => (c.qid ? [c.qid] : [])),
    ]),
  ),
];

const EXTRA_WIKISOURCE_TITLES: readonly string[] = [
  "Asoka - the Buddhist Emperor of India/Chapter 5",
  "The Compendious Book on Calculation by Completion and Balancing/The author’s preface",
  "The Guide for the Perplexed (Friedlander)/Part I",
  "The Alexiad/Book I",
  "The Prince (Marriott)/Chapter 1",
  "The Interesting Narrative of the Life of Olaudah Equiano, or Gustavus Vassa, the African/Chapter 1",
  "A Short Account of the Destruction of the Indies/Chapter 1",
  "The Sidereal Messenger of Galileo Galilei/The Sidereal Messenger",
  "A Letter Concerning Toleration",
  "Sultana's Dream",
  "Hawaii's Story by Hawaii's Queen/Chapter 1",
  "A Vindication of the Rights of Woman/Chapter I",
  "Notes on Nursing: What It Is, and What It Is Not/Chapter I",
  "The Bengali Book of English Verse/The Gift of India (Sarojini Naidu)",
  "Scientific Memoirs/3/Sketch of the Analytical Engine invented by Charles Babbage, Esq./Notes by the Translator",
  "Incidents in the Life of a Slave Girl/Chapter I",
  "Ain't I a Woman?",
  "Poems on Various Subjects, Religious and Moral/An Hymn to Humanity",
  "A Daughter of the Samurai/Chapter 1",
  "Ancient Ballads and Legends of Hindustan/Savitri",
  "The Acts and Monuments of John Foxe/Volume 3/Hildegard's Prophecy respecting Friars and Monks",
  "The History of Herodotus (Rawlinson)/Book 2",
  "The History of Herodotus (Rawlinson)/Book 4",
  "Declaration on the Granting of Independence to Colonial Countries and Peoples",
  "Worcester v. Georgia/Opinion of the Court",
  "The Economic Consequences of the Peace/Chapter 1",
  "We choose to go to the moon",
  "The History of Herodotus (Rawlinson)/Book 1",
  "Gems of Chinese Literature/Wên Ti-To the Captain of the Huns",
  "Record of the Buddhistic Kingdoms",
  "Gems of Chinese Literature/Fa Hsien-Gayâ",
  "Persian Literature/Volume 1/The Sháh Námeh/Afrásiyáb",
  "The Rubaiyat of Omar Khayyam/Fifth Edition",
  "Masnavi I Ma'navi/Book I",
  "Diaries of Court Ladies of Old Japan/2",
  "Diaries of Court Ladies of Old Japan/3",
  "Gems of Chinese Literature/Shên Kua-Essentials",
  "Gems of Chinese Literature/Su Tung-P‘o-The Red Wall: Autumn",
  "More Translations from the Chinese/Good-Bye to the People of Hangchow",
  "Gems of Chinese Literature/Han Wên-Kung-Crocodile of Ch‘ao-chou",
  "Gems of Chinese Literature/Fang Hsiao-ju-It is always the Unexpected",
  "Secretary Kissinger's Talks in China, November 1974/Teng-Ch'iao-HAK Memcon Nov 25",
  "The Poems of Sappho/Chapter 3",
  "The Book of the Duke of True Lovers/The Duke of True Lovers",
  "The Notebooks of Leonardo Da Vinci/XIV",
  "Dialogues Concerning Two New Sciences/Third Day",
  "The Description of a New World, Called the Blazing-World",
  "The Wealth of Nations/Book I/Chapter 1",
  "Letters Written during a Short Residence in Sweden, Norway, and Denmark/Letter II",
  "On the Origin of Species (1859)/Chapter I",
  "Philosophical Transactions/Volume 116/On the Magnetizing Power of the More Refrangible Solar Rays",
  "Poems by Wilfred Owen/Dulce et Decorum est",
  "The Crisis in the German Social-Democracy/Chapter 1",
  "Pierre Curie/Chapter 5",
  "The Discovery of Radium",
  "Universal Declaration of Human Rights",
  "Plutarch's Lives (Clough)/Life of Alexander",
  "The Bhagavad Gita (Arnold translation)/Chapter 2",
  "Hind Swaraj (1938 edition)",
  'Java, the Garden of the East/In "Java Major"',
  "Letters of a Javanese princess/Chapter 1",
  "Gems of Chinese Literature/Fa Hsien-A storm at Sea",
  "Frankenstein, or the Modern Prometheus (First Edition, 1818)/Volume 1/Letter 1",
  "Radio-activity/Chapter 1",
  "The Alchemy of Happiness (Field)/Chapter I",
  "Around the World in Seventy-Two Days/Chapter I",
  "Constantinople Convention of the Suez Canal",
  "A Glimpse at Guatemala/Chapter 23",
  "Popular Science Monthly/Volume 17/August 1880/The Cinchona-Forests of South America",
  "The Present State of Peru/3d",
];

export const CORE_WIKISOURCE_TITLES: readonly string[] = [
  ...new Set([
    ...CORE_DOSSIER_SPECS.flatMap((spec) =>
      spec.voice?.wikisourceTitle ? [spec.voice.wikisourceTitle] : [],
    ),
    ...EXTRA_WIKISOURCE_TITLES,
  ]),
];

export const CORE_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "babylon-hammurabi-1750bce": {
    "uruk-indus-2100bce":
      "Before Hammurabi unified Babylon, Ur III temple tablets tracked Gulf tin and Indus carnelian.",
    "persepolis-cyrus-539bce":
      "Twelve centuries later Cyrus conquered Hammurabi's city and issued the Babylonian Cyrus Cylinder.",
  },
  "hatshepsut-punt-1470bce": {
    "bronze-age-collapse-1177bce":
      "Explore how New Kingdom Egypt weathered the 1177 BCE regional crisis three centuries after Hatshepsut.",
    "aksum-red-sea-350":
      "Follow the same Red Sea incense corridor fifteen centuries later at Aksumite Adulis.",
  },
  "bronze-age-collapse-1177bce": {
    "hatshepsut-punt-1470bce":
      "Compare New Kingdom maritime prosperity at its peak under Hatshepsut.",
    "carthage-phoenicia-800bce":
      "Out of the Bronze Age wreckage, Levantine ports rebuilt western trade and spread the 22-letter alphabet.",
  },
  "carthage-phoenicia-800bce": {
    "bronze-age-collapse-1177bce":
      "See the Late Bronze collapse that cleared the way for Iron Age Phoenician ports.",
    "athens-persia-480bce":
      "Follow how the Phoenician alphabet transformed Greek civic literacy and history writing.",
  },
  "zhou-iron-chariots-650bce": {
    "changan-silk-road-126bce":
      "Watch Spring-Autumn ironworking scale into Han imperial garrisons along the Silk Road.",
    "magadha-axial-500bce":
      "Compare East Asia's statecraft philosophies with northern India's contemporary Axial ferment.",
  },
  "persepolis-cyrus-539bce": {
    "babylon-hammurabi-1750bce":
      "Read Hammurabi's Old Babylonian law stele from the same Euphrates capital.",
    "athens-persia-480bce":
      "Cross from Achaemenid Persian chanceries to Herodotus's Aegean viewpoint at Salamis.",
  },
  "magadha-axial-500bce": {
    "alexandria-maurya-250bce":
      "Trace how Magadha grew into Ashoka's Maurya Empire linking Pataliputra to Alexandria.",
    "nalanda-gupta-420":
      "Revisit Bihar nine centuries later when Gupta patronage built Nalanda Mahavihara.",
  },
  "athens-persia-480bce": {
    "persepolis-cyrus-539bce":
      "Inspect the Achaemenid imperial perspective from Persepolis and the Cyrus Cylinder.",
    "alexandria-maurya-250bce":
      "Follow Greek historical writing and Hellenistic trade outward to Ptolemaic Alexandria.",
  },
  "monte-alban-zapotec-300bce": {
    "teotihuacan-tikal-378":
      "Visit the cosmopolitan Zapotec barrio inside Classic Teotihuacan centuries later.",
    "tenochtitlan-1519":
      "Follow central Mexican urbanism from Monte Albán's mountaintop to Lake Texcoco.",
  },
  "changan-silk-road-126bce": {
    "rome-kushan-han-150":
      "See Zhang Qian's western corridors uniting Han China, Kushan Gandhara, and Rome.",
    "changan-sogdiana-750":
      "Jump forward to Tang Chang'an when Sogdian caravans filled the western market.",
  },
  "rome-kushan-han-150": {
    "muziris-red-sea-60":
      "Follow Roman Egypt ships riding July monsoons to Kerala for pepper and silk.",
    "justinian-plague-541":
      "Compare the 165 CE Antonine Plague with the 541 CE Plague of Justinian.",
  },
  "aksum-red-sea-350": {
    "hatshepsut-punt-1470bce":
      "Trace Red Sea incense and ivory routes fifteen hundred years earlier.",
    "year-1543":
      "Return to Christian highland Ethiopia during Empress Seble Wongel's 1543 struggle near Lake Tana.",
  },
  "teotihuacan-tikal-378": {
    "monte-alban-zapotec-300bce":
      "See Oaxaca's earlier hilltop script traditions integrated into Teotihuacan.",
    "tenochtitlan-1519":
      "Visit Lake Texcoco after the Mexica venerated Teotihuacan's ruins as 'City of the Gods'.",
  },
  "nalanda-gupta-420": {
    "magadha-axial-500bce": "Explore early Magadha where Buddhism and Jainism first took root.",
    "srivijaya-chola-1025": "Follow Nalanda's copper-plate links onward to Srivijaya in Sumatra.",
  },
  "justinian-plague-541": {
    "rome-kushan-han-150":
      "Compare Procopius's 542 CE plague account with Galen's Antonine outbreak.",
    "black-death-1348": "Jump eight centuries forward to Caffa, Cairo, and Florence in 1348.",
  },
  "tiwanaku-wari-750": {
    "cusco-andes-1532":
      "See how the Inca scaled Wari highways, khipus, and Lake Titicaca engineering into Tawantinsuyu.",
  },
  "polynesia-wayfinding-900": {
    "srivijaya-chola-1025":
      "Compare Oceanic double-hulled navigation with Southeast Asian monsoon fleets.",
  },
  "venice-alexandria-1295": {
    "cairo-mamluk-1450":
      "Stay along the Alexandria–Cairo spice corridor into fifteenth-century Mamluk customs.",
    "karakorum-pax-mongolica-1254":
      "Read William of Rubruck's Mongol steppe journey decades before Marco Polo.",
  },
  "black-death-1348": {
    "justinian-plague-541":
      "Compare the 1348 maritime plague with Justinian's 541 CE Constantinople pandemic.",
    "timbuktu-1325":
      "Follow Ibn Battuta's contemporary travels from Mali to plague-stricken Damascus in 1348.",
  },
  "beijing-jesuit-observatory-1674": {
    "samarkand-herat-1445":
      "Compare Ulugh Beg's Timurid star tables with Verbiest's Qing bronze instruments.",
    "cambridge-1692":
      "See what Isaac Newton was writing in Cambridge during Kangxi's Beijing astronomy years.",
  },
  "amritsar-dara-shikoh-1708": {
    "deccan-surat-1665":
      "Contrast Dara Shikoh's Upanishadic Persian translations with Aurangzeb's imperial chancery.",
    "bengal-cosmopolis-1913":
      "See how Upanishadic translations echoed forward into Rabindranath Tagore's twentieth-century circle.",
  },
  "haiti-atlantic-1791": {
    "kongo-atlantic-1526":
      "Trace the Central African Kongolese origins of fighters who led Saint-Domingue's revolution.",
    "mysore-malabar-1792":
      "Compare Atlantic abolitionist upheaval with Tipu Sultan's simultaneous war against British expansion.",
  },
  "meiji-tokyo-1871": {
    "year-1857":
      "Contrast Tokugawa Japan's opening and rapid 1871 reform with mid-nineteenth-century imperial crisis.",
    "bengal-cosmopolis-1913":
      "Follow Tagore and Vivekananda's admiring encounters with Meiji Japan's modern schools.",
  },
  "world-1918-influenza": {
    "black-death-1348": "Compare 1918's wartime steamship pandemic with the medieval Black Death.",
    "bandung-decolonization-1955":
      "Watch postwar Asian and African nations assert sovereignty in the wake of two world wars.",
  },
  "bandung-decolonization-1955": {
    "bengal-cosmopolis-1913":
      "See how early twentieth-century internationalism anticipated Bandung's Asian-African solidarity.",
    "world-1918-influenza":
      "Connect interwar anticolonial mobilization to the 1955 Bandung summit.",
  },
  "silicon-internet-1991": {
    "bandung-decolonization-1955":
      "Follow the rise of global software and foundry hubs from post-1955 Asia to 1991.",
    "baghdad-house-of-wisdom-830":
      "Remember that every URL and algorithm rests on al-Khwarizmi's decimal zero and algebra.",
  },
  ...EXPANSION_BRIDGE_WHY,
  ...MODERN_SCIENCE_BRIDGE_WHY,
  ...BRAIDED_ANCIENT_A_BRIDGE_WHY,
  ...BRAIDED_ANCIENT_B_BRIDGE_WHY,
  ...BRAIDED_MODERN_A_BRIDGE_WHY,
  ...BRAIDED_MODERN_B_BRIDGE_WHY,
  ...M5_BRIDGE_WHY,
  ...M4_BRIDGE_WHY,
  ...P6_BRIDGE_WHY,
  ...P7_BRIDGE_WHY,
  ...P8_BRIDGE_WHY,
};

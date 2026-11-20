import type { Dossier, MuseumArtifact } from "@atlas/schema";
import { attachMuseumArtifact } from "./s3-dossiers.ts";
import { collectSources, type makeMediaHelper, optMedia } from "./seed-sources.ts";

type MediaFn = ReturnType<typeof makeMediaHelper>;

async function buildCahokiaDossier(m: MediaFn): Promise<Dossier> {
  const [imgMonksMound, imgChaco] = await Promise.all([
    m("File:Monks Mound in July.JPG", "Monks Mound earthen pyramid at Cahokia, Illinois"),
    m(
      "File:Chaco Canyon Chetro Ketl great kiva plaza NPS.jpg",
      "Chetro Ketl great kiva plaza at Chaco Canyon, New Mexico",
    ),
  ]);

  return {
    schemaVersion: 1,
    slug: "cahokia-mississippi-1150",
    kind: "place",
    title: "Cahokia & Chaco Canyon: Urban Networks of North America (1150 CE)",
    subtitle:
      "Monks Mound's engineered earthen terraces, Woodhenge solar alignments, Great Lakes copper, and Gulf Coast shell routes",
    eraLabel: "Mississippian & Ancestral Puebloan · 1050–1220 CE",
    focalYear: 1150,
    yearSpan: [1050, 1220],
    region: "americas",
    coords: [-90.062, 38.655],
    zoom: 3.6,
    historianIntro: {
      headline:
        "Across 1150 North America, tens of thousands built a planned riverine city at Cahokia while Southwestern builders linked Chaco Canyon by engineered roads.",
      paragraphs: [
        "Stand atop Monks Mound overlooking the American Bottom floodplain in 1150 CE—directly across the Mississippi River from modern St. Louis—and Cahokia matches contemporary European cities in scale and civic engineering. Over twenty million cubic feet of earth were compacted in alternating clay and sand layers to stabilize the 30-meter four-terraced summit beside a 20-hectare Grand Plaza and cedar-post Woodhenge solar calendars.",
        "Excavated workshops prove Cahokia was an economic magnet: artisan quarters transformed Lake Superior native copper, Appalachian mica, Mill Creek chert hoes, and Gulf of Mexico lightning whelk shells into ritual regalia, while further west Chaco Canyon's sandstone Great Houses imported scarlet macaws and cacao across continental roads.",
      ],
      watchFor: [
        "Monks Mound required deliberate internal clay drainage buttresses so floodplain moisture would not collapse the earthen pyramid.",
        "Chaco Canyon's timber roof beams were felled fifty miles away and carried overland by teams without draft animals or wheeled carts.",
      ],
      citations: ["wpCahokia", "wdSpine", "cliopatria", "modelski"],
    },
    connections: [
      {
        id: "arc-cahokia-gulf-shells",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Cahokia Workshops", coords: [-90.062, 38.655] },
        to: { name: "Gulf Coast Whelk Fisheries", coords: [-84.5, 29.9] },
        yearSpan: [1050, 1220],
        label: "Mississippi River Whelk Shell & Marine Corridor",
        summary:
          "Thousands of marine Busycon whelk shells and shark teeth traveled upriver to Cahokia bead-carving quarters.",
        citations: ["wpCahokia"],
      },
      {
        id: "arc-superior-cahokia-copper",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: { name: "Lake Superior Copper Mines", coords: [-88.4, 47.2] },
        to: { name: "Cahokia American Bottom", coords: [-90.062, 38.655] },
        yearSpan: [1050, 1220],
        label: "Keweenaw Copper & Flint-Clay Exchange",
        summary:
          "Cold-hammered native copper plates and Missouri flint-clay figurines circulated across Mississippian chiefdoms.",
        citations: ["wpCahokia"],
      },
      {
        id: "arc-cahokia-chaco-solar",
        kind: "pilgrimage",
        lenses: ["beliefs", "craft"],
        from: { name: "Cahokia Woodhenge", coords: [-90.062, 38.655] },
        to: { name: "Chaco Canyon Great Houses", coords: [-107.97, 36.06] },
        yearSpan: [1050, 1180],
        label: "12th-Century Continental Solstice Observatories",
        summary:
          "Independent solar-aligned ceremonial cities anchored eastern Mississippi and western Colorado Plateau urban worlds.",
        citations: ["wpCahokia", "wdSpine"],
      },
    ],
    dynastyTree: [],
    contemporaries: [
      {
        id: "c-eleanor-cahokia-1150",
        name: "Eleanor of Aquitaine",
        role: "Queen of France & England",
        place: "Poitiers / London",
        region: "europe",
        birthYear: 1122,
        deathYear: 1204,
        blurb:
          "Patronized Angevin courts across Western Europe during the exact century Cahokia's Grand Plaza reached peak scale.",
        citations: ["wdSpine"],
      },
      {
        id: "c-maimonides-1150",
        name: "Maimonides (Moses ben Maimon)",
        role: "Philosopher & Physician",
        place: "Córdoba → Fustat (Cairo)",
        region: "west-asia-north-africa",
        birthYear: 1138,
        deathYear: 1204,
        blurb:
          "Wrote The Guide for the Perplexed in Cairo while Cahokia and Chaco flourished across North America.",
        citations: ["wdSpine"],
      },
      {
        id: "c-yoritomo-1150",
        name: "Minamoto no Yoritomo",
        role: "Founder of the Kamakura Shogunate",
        place: "Kamakura, Japan",
        region: "east-asia",
        birthYear: 1147,
        deathYear: 1199,
        blurb:
          "Established Japan's first military shogunate during Cahokia's late Stirling-to-Moorehead ceremonial phase.",
        citations: ["wdSpine"],
      },
      {
        id: "c-jayavarman-cahokia-1150",
        name: "Jayavarman VII",
        role: "Khmer Emperor",
        place: "Angkor Thom, Cambodia",
        region: "southeast-asia-oceania",
        birthYear: 1122,
        deathYear: 1218,
        entitySlug: "jayavarman-vii",
        qid: "Q335273",
        blurb:
          "Mobilized hydraulic and temple stonecraft at Angkor simultaneously with Mississippian mound architecture.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-monks-mound-1150",
        kind: "artifact",
        facet: "craft",
        name: "Monks Mound & Grand Plaza",
        subtitle: "Four-terraced earthen pyramid at Cahokia",
        dateLabel: "c. 900–1200 CE",
        region: "americas",
        coords: [-90.062, 38.661],
        shortBlurb:
          "Rising thirty meters above the Mississippi floodplain, engineered from layered clays without stone masonry.",
        longBlurb:
          "Standing at the heart of a palisaded city, Monks Mound overlooked solstice timber circles, chunkey ballcourts, and riverine trade docks.",
        ...optMedia("media", imgMonksMound),
        entitySlug: "monks-mound",
        qid: "Q280444",
        citations: ["wpCahokia", "modelski"],
      },
      {
        id: "e-chaco-kivas-1150",
        kind: "artifact",
        facet: "exchange",
        name: "Chaco Canyon Great Houses & Roads",
        subtitle: "Ancestral Puebloan astronomical & trade center",
        dateLabel: "c. 850–1150 CE",
        region: "americas",
        coords: [-107.97, 36.06],
        shortBlurb:
          "Multi-story sandstone houses connected to outliers across the San Juan Basin by wide straight roads.",
        longBlurb:
          "Residue analysis in Pueblo Bonito cylinder jars confirmed cacao drinks traded northward from Mesoamerica alongside macaw feathers.",
        ...optMedia("media", imgChaco),
        entitySlug: "chaco-canyon",
        qid: "Q732463",
        citations: ["wpCahokia", "wdSpine"],
      },
      {
        id: "e-cahokia-woodhenge",
        kind: "event",
        facet: "daily-life",
        name: "Cahokia Woodhenge & Maize Urbanism",
        subtitle: "Solar cedar-post calendars and floodplain harvests",
        dateLabel: "c. 1050–1220 CE",
        region: "americas",
        coords: [-90.064, 38.654],
        shortBlurb:
          "Red cedar post circles marked equinox and solstice sunrises governing planting and ceremonial feasts.",
        longBlurb:
          "Maize, squash, sunflower, and chenopod fields nourished Cahokia's artisan neighborhoods until river flooding and drought shifted settlement.",
        ...optMedia("media", imgMonksMound),
        entitySlug: "cahokia",
        qid: "Q333661",
        citations: ["wpCahokia", "cliopatria"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpCahokia", "wdSpine", "cliopatria", "modelski"]),
  };
}

async function buildAngkorDossier(m: MediaFn): Promise<Dossier> {
  const [imgBayon, imgJayavarman] = await Promise.all([
    m("File:Bayon-temple.JPG", "Carved stone towers of the Bayon inside Angkor Thom"),
    m("File:JayavarmanVII.jpg", "Sandstone portrait statue of Khmer King Jayavarman VII"),
  ]);

  return {
    schemaVersion: 1,
    slug: "angkor-khmer-1190",
    kind: "place",
    title: "Angkor Thom: Baray Hydraulics, Hospitals & Jayavarman VII (1190 CE)",
    subtitle:
      "Low-density hydraulic metropolis, 102 state hospitals, sandstone Bayon carvings, and Zhou Daguan's 1297 embassy portrait",
    eraLabel: "Angkorian Zenith · 1150–1225 CE",
    focalYear: 1190,
    yearSpan: [1150, 1225],
    region: "southeast-asia-oceania",
    coords: [103.867, 13.412],
    zoom: 4.1,
    historianIntro: {
      headline:
        "Before London crossed 100,000 people, Angkor spread across 1,000 square kilometers of canals, reservoirs, and 102 royal public hospitals.",
      paragraphs: [
        "Fly over Siem Reap's Kulen watershed around 1190 CE and Jayavarman VII's Khmer capital reveals one of history's greatest hydraulic cities. Vast rectilinear barays stored monsoon rainfall for multi-crop rice harvests, while stone highways dotted with fire-shrine rest houses linked walled Angkor Thom and the multi-faced Bayon across mainland Southeast Asia.",
        "Sanskrit foundation steles at Ta Prohm and Say Fong record Jayavarman VII establishing 102 public arogyaśālā hospitals open to all social classes—paired a century later with Yuan diplomat Zhou Daguan's 1296–1297 eyewitness memoir depicting women-run daily markets and shimmering temple towers.",
      ],
      watchFor: [
        "Queen Indradevi—Buddhist scholar and royal teacher—composed Sanskrit verse inscriptions praising female learning and temple endowments.",
        "LiDAR mapping confirms Angkor's outer suburbs formed an immense low-density garden metropolis extending well beyond the stone temple enclosures.",
      ],
      citations: ["wpAngkor", "wsZhouDaguan", "wdSpine", "cliopatria", "chandler"],
    },
    connections: [
      {
        id: "arc-angkor-hospitals-1190",
        kind: "diplomacy",
        lenses: ["beliefs", "peoples"],
        from: { name: "Angkor Thom Royal Court", coords: [103.867, 13.412] },
        to: { name: "Say Fong Hospital Stele (Mekong)", coords: [102.6, 17.97] },
        yearSpan: [1181, 1218],
        label: "102 Arogyaśālā Public Hospitals Highway",
        summary:
          "Inscribed stone steles detail medical rations, physicians, nurses, and royal grain allotments across Khmer provinces.",
        citations: ["wpAngkor"],
      },
      {
        id: "arc-baray-tonlesap-rice",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: { name: "West & East Baray Reservoirs", coords: [103.8, 13.43] },
        to: { name: "Tonlé Sap Fisheries & Mekong", coords: [104.2, 12.9] },
        yearSpan: [1150, 1225],
        label: "Monsoon Reservoir & Rice Surplus Network",
        summary:
          "Linked dikes and spillway channels buffered drought and monsoon floods to feed hundreds of thousands of residents.",
        citations: ["wpAngkor", "chandler"],
      },
      {
        id: "arc-angkor-dadu-1297",
        kind: "letter",
        lenses: ["voices", "peoples"],
        from: { name: "Angkor Thom (Cambodia)", coords: [103.867, 13.412] },
        to: { name: "Wenzhou & Dadu (Yuan China)", coords: [116.4, 39.9] },
        yearSpan: [1190, 1297],
        label: "Zhou Daguan's 1296–1297 Angkor Embassy",
        summary:
          "Yuan envoy Zhou Daguan sailed from Ningbo to record Angkor's markets, towers, and hydraulic agriculture firsthand.",
        citations: ["wsZhouDaguan"],
      },
    ],
    dynastyTree: [
      {
        id: "kh-surya2",
        name: "Suryavarman II",
        role: "Builder of Angkor Wat",
        reignLabel: "r. 1113–1150 CE",
        startYear: 1113,
        endYear: 1150,
        parentIds: [],
        edgeKind: "parent",
        blurb: "Commissioned Angkor Wat and expanded Khmer diplomacy across Champa and Song China.",
        citations: ["wpAngkor"],
      },
      {
        id: "kh-jaya7",
        name: "Jayavarman VII",
        role: "Khmer Mahayana Buddhist Sovereign",
        reignLabel: "r. 1181–1218 CE",
        startYear: 1181,
        endYear: 1218,
        parentIds: ["kh-surya2"],
        edgeKind: "predecessor",
        highlight: true,
        entitySlug: "jayavarman-vii",
        qid: "Q335273",
        ...optMedia("portrait", imgJayavarman),
        blurb:
          "Repelled Cham armies, constructed Angkor Thom and the Bayon, and built 102 royal public hospitals.",
        citations: ["wpAngkor", "wdSpine"],
      },
      {
        id: "kh-indra2",
        name: "Indravarman II",
        role: "Khmer Sovereign",
        reignLabel: "r. c. 1218–1243 CE",
        startYear: 1218,
        endYear: 1243,
        parentIds: ["kh-jaya7"],
        edgeKind: "parent",
        blurb:
          "Inherited Angkor Thom's monumental temple-city network as Theravada Buddhism expanded across mainland Southeast Asia.",
        citations: ["wpAngkor"],
      },
    ],
    contemporaries: [
      {
        id: "c-jayavarman7-1190",
        name: "Jayavarman VII",
        role: "Khmer Emperor",
        place: "Angkor Thom",
        region: "southeast-asia-oceania",
        birthYear: 1122,
        deathYear: 1218,
        entitySlug: "jayavarman-vii",
        qid: "Q335273",
        ...optMedia("portrait", imgJayavarman),
        blurb:
          "Built Angkor Thom's moated gates, the Bayon temple, and public medical halls across the Khmer realm.",
        citations: ["wpAngkor", "wdSpine"],
      },
      {
        id: "c-indradevi-1190",
        name: "Queen Indradevi",
        role: "Sanskrit Poet & Royal Teacher",
        place: "Angkor Thom",
        region: "southeast-asia-oceania",
        birthYear: 1140,
        deathYear: 1215,
        blurb:
          "Educated royal women and authored the eloquent Sanskrit Phimeanakas stele inscription celebrating Jayavarman VII.",
        citations: ["wpAngkor"],
      },
      {
        id: "c-saladin-1190",
        name: "Saladin (Salah al-Din)",
        role: "Ayyubid Sultan",
        place: "Cairo & Damascus",
        region: "west-asia-north-africa",
        birthYear: 1137,
        deathYear: 1193,
        blurb:
          "Founded the Ayyubid dynasty and captured Jerusalem in 1187 as Jayavarman VII built Angkor Thom.",
        citations: ["wdSpine"],
      },
      {
        id: "c-zhuxi-1190",
        name: "Zhu Xi",
        role: "Neo-Confucian Philosopher",
        place: "Fujian, Southern Song",
        region: "east-asia",
        birthYear: 1130,
        deathYear: 1200,
        blurb:
          "Codified the Four Books curriculum in Southern Song China while Angkor dominated mainland Southeast Asia.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-zhou-daguan-1297",
        archive: "wikisource",
        title: "The Customs of Cambodia (Zhenla Fengtu Ji) · Angkor's Towers & Daily Markets",
        author: "Zhou Daguan (tr. Paul Pelliot, 1902)",
        dateline: "1296–1297 CE · Angkor Thom (Yasodharapura)",
        year: 1297,
        origin: { name: "Angkor Thom", coords: [103.867, 13.412] },
        destination: { name: "Wenzhou / Ningbo, China", coords: [120.69, 28.0] },
        arcId: "arc-angkor-dadu-1297",
        excerpt:
          "In his 1296–1297 embassy memoir, Yuan envoy Zhou Daguan describes Angkor's moated stone bridges, the central Golden Tower of the Bayon, and daily morning markets laid out on woven mats where Khmer women conducted almost all trade.",
        editorialContext:
          "Summary of Zhou Daguan's Zhenla Fengtu Ji (tr. Paul Pelliot 1902, Internet Archive), the only surviving extended eyewitness narrative of medieval Angkor.",
        citationId: "wsZhouDaguan",
      },
    ],
    entities: [
      {
        id: "e-bayon-angkor-thom",
        kind: "artifact",
        facet: "rulers",
        name: "Bayon Temple & Angkor Thom Citadel",
        subtitle: "Carved bas-reliefs of markets, ships, and hospitals",
        dateLabel: "c. 1181–1218 CE",
        region: "southeast-asia-oceania",
        coords: [103.86, 13.443],
        shortBlurb:
          "Towering carved stone faces overlook galleries depicting Khmer kitchens, river battles, and Chinese merchants.",
        longBlurb:
          "Bayon's outer reliefs preserve everyday 12th-century Cambodian life—cockfights, midwives, markets, and fishermen—alongside state ceremonies.",
        ...optMedia("media", imgBayon),
        entitySlug: "jayavarman-vii",
        qid: "Q335273",
        citations: ["wpAngkor"],
      },
      {
        id: "e-angkor-wat-barays",
        kind: "artifact",
        facet: "craft",
        name: "Angkor Wat & Hydraulic Baray System",
        subtitle: "1,000 sq km engineered rice-and-water plain",
        dateLabel: "12th–13th centuries CE",
        region: "southeast-asia-oceania",
        coords: [103.867, 13.413],
        shortBlurb:
          "Earth dikes and spillways channeled Kulen hill waters into monumental moats and irrigated rice fields.",
        longBlurb:
          "Combined storage reservoirs enabled multi-season rice surpluses sustaining Angkor's temple builders, weavers, and urban neighborhoods.",
        ...optMedia("media", imgBayon),
        entitySlug: "angkor-wat",
        qid: "Q43473",
        citations: ["wpAngkor", "chandler"],
      },
      {
        id: "e-zhou-daguan-memoir",
        kind: "work",
        facet: "voices",
        name: "Zhou Daguan's 1297 Customs of Cambodia",
        subtitle: "Yuan diplomatic eyewitness inside Angkor",
        dateLabel: "1296–1297 CE",
        region: "east-asia",
        coords: [103.86, 13.443],
        shortBlurb:
          "Documented women merchants, palm-leaf books, barays, and daily Angkorian customs in crisp Chinese prose.",
        longBlurb:
          "Translated into French by Paul Pelliot in 1902, Zhou Daguan's short book unlocked archaeological understanding of Angkor Thom.",
        entitySlug: "zhou-daguan",
        qid: "Q197958",
        citations: ["wsZhouDaguan", "wpAngkor"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpAngkor", "wsZhouDaguan", "wdSpine", "cliopatria", "chandler"]),
  };
}

async function buildKarakorumDossier(m: MediaFn): Promise<Dossier> {
  const [imgSilverTree, imgMongke, imgRubruck] = await Promise.all([
    m(
      "File:Karakorum Silver Tree.jpg",
      "18th-century engraving of Guillaume Boucher's Silver Tree",
    ),
    m("File:Möngke Khan.jpg", "Imperial portrait of Great Khan Möngke"),
    m(
      "File:Guillaume de Rubrouck detail.jpg",
      "Illustration of Franciscan envoy William of Rubruck",
    ),
  ]);

  return {
    schemaVersion: 1,
    slug: "karakorum-pax-mongolica-1254",
    kind: "place",
    title: "Karakorum: Silver Tree, Yam Relays & the 1254 Colloquy",
    subtitle:
      "Möngke Khan's steppe capital, Parisian goldsmith Guillaume Boucher, interfaith debate, and William of Rubruck's journey",
    eraLabel: "Pax Mongolica · 1220–1265 CE",
    focalYear: 1254,
    yearSpan: [1220, 1265],
    region: "central-asia-steppe",
    coords: [102.842, 47.197],
    zoom: 3.2,
    historianIntro: {
      headline:
        "In spring 1254 on the Mongolian steppe, a Flemish Franciscan friar met a Parisian goldsmith building a pneumatic Silver Tree beside Muslim bazaars and Chinese guilds.",
      paragraphs: [
        "Arrive at Karakorum in Mongolia's Orkhon Valley in 1254 CE and Eurasian borders dissolve. Under Great Khan Möngke—son of the influential Keraite Christian diplomat Sorghaghtani Beki—the steppe capital hosted two distinct artisan districts: one for Saracen (Central Asian and Persian) merchants, another for Chinese metalworkers and scribes, plus Christian churches, mosques, and Buddhist temples along the Yam horse-relay highways.",
        "Captured in Hungary and brought eastward, Parisian goldsmith Guillaume Boucher engineered a towering mechanical Silver Tree inside Möngke's palace discharging mare's milk, wine, mead, and rice drink, while Möngke convened a formal May 1254 theological debate among Buddhist, Muslim, and Christian scholars witnessed verbatim by envoy William of Rubruck.",
      ],
      watchFor: [
        "William of Rubruck carefully noted Chinese paper money, Tibetan lamas, Korean envoy delegations, and Hungarian artisans working together in Karakorum.",
        "Möngke Khan ruled a Eurasian courier web where silver paiza tablets gave travelers fresh horses every 25–30 miles.",
      ],
      citations: ["wpKarakorum", "wsRubruck", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-karakorum-constantinople-yam",
        kind: "diplomacy",
        lenses: ["routes", "voices"],
        from: { name: "Karakorum (Orkhon Valley)", coords: [102.842, 47.197] },
        to: { name: "Sarai & Constantinople", coords: [28.98, 41.01] },
        yearSpan: [1253, 1255],
        label: "Yam Relay & William of Rubruck's Route",
        summary:
          "Carrying royal credentials, Rubruck rode Mongol Yam horse relays across Crimea, the Volga, and Kazakhstan to Karakorum.",
        citations: ["wsRubruck", "wpKarakorum"],
      },
      {
        id: "arc-paris-karakorum-boucher",
        kind: "craft",
        lenses: ["craft", "peoples"],
        from: { name: "Paris / Buda Artisan Trail", coords: [2.35, 48.85] },
        to: { name: "Möngke's Karakorum Palace", coords: [102.842, 47.197] },
        yearSpan: [1240, 1260],
        label: "Guillaume Boucher & Trans-Eurasian Artisans",
        summary:
          "Captured Hungarian, French, Russian, Alan, and Chinese craftspeople built palaces, weapons, and automata in Mongolia.",
        citations: ["wsRubruck"],
      },
      {
        id: "arc-karakorum-dadu-highway",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: { name: "Karakorum", coords: [102.842, 47.197] },
        to: { name: "Zhongdu / Dadu (Beijing)", coords: [116.4, 39.9] },
        yearSpan: [1220, 1265],
        label: "Orkhon–North China Grain & Silk Artery",
        summary:
          "Five hundred wagonloads of provisions daily fed Karakorum along roads linking the steppe to North China.",
        citations: ["wpKarakorum", "wsRubruck"],
      },
    ],
    dynastyTree: [
      {
        id: "mg-genghis",
        name: "Genghis Khan (Temüjin)",
        role: "Founder of the Mongol Empire",
        reignLabel: "r. 1206–1227 CE",
        startYear: 1206,
        endYear: 1227,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "United Mongol and Turkic steppe confederations, promulgated the Yassa law, and chose the Orkhon Valley as imperial seat.",
        citations: ["wpKarakorum"],
      },
      {
        id: "mg-ogedei",
        name: "Ögedei Khan",
        role: "Second Great Khan",
        reignLabel: "r. 1229–1241 CE",
        startYear: 1229,
        endYear: 1241,
        parentIds: ["mg-genghis"],
        edgeKind: "parent",
        blurb:
          "Constructed Karakorum's walled palace Tumen Amgalant and systematized the Eurasian Yam courier relay.",
        citations: ["wpKarakorum"],
      },
      {
        id: "mg-mongke",
        name: "Möngke Khan",
        role: "Fourth Great Khan",
        reignLabel: "r. 1251–1259 CE",
        startYear: 1251,
        endYear: 1259,
        parentIds: ["mg-ogedei"],
        edgeKind: "predecessor",
        highlight: true,
        entitySlug: "mongke-khan",
        qid: "Q7521",
        ...optMedia("portrait", imgMongke),
        blurb:
          "Centralized Mongol fiscal censuses, hosted the 1254 interfaith colloquy, and commissioned Kublai and Hulagu's expansions.",
        citations: ["wpKarakorum", "wsRubruck"],
      },
      {
        id: "mg-kublai",
        name: "Kublai Khan",
        role: "Fifth Great Khan & Yuan Founder",
        reignLabel: "r. 1260–1294 CE",
        startYear: 1260,
        endYear: 1294,
        parentIds: ["mg-mongke"],
        edgeKind: "sibling",
        blurb:
          "Shifted the primary imperial seat from Karakorum to Dadu (Beijing) and launched the Yuan Dynasty.",
        citations: ["wpKarakorum"],
      },
    ],
    contemporaries: [
      {
        id: "c-mongke-1254",
        name: "Möngke Khan",
        role: "Great Khan of the Mongol Empire",
        place: "Karakorum",
        region: "central-asia-steppe",
        birthYear: 1209,
        deathYear: 1259,
        entitySlug: "mongke-khan",
        qid: "Q7521",
        ...optMedia("portrait", imgMongke),
        blurb:
          "Held imperial court at Karakorum, welcoming ambassadors from France, Armenia, Rus', Persia, Korea, and Tibet.",
        citations: ["wpKarakorum", "wsRubruck"],
      },
      {
        id: "c-rubruck-1254",
        name: "William of Rubruck",
        role: "Flemish Franciscan Traveler",
        place: "Acre → Karakorum",
        region: "europe",
        birthYear: 1220,
        deathYear: 1293,
        entitySlug: "william-of-rubruck",
        qid: "Q316083",
        ...optMedia("portrait", imgRubruck),
        blurb:
          "Authored a landmark Latin ethnographic account describing Karakorum's multilingual neighborhoods and 1254 debate.",
        citations: ["wsRubruck", "wdSpine"],
      },
      {
        id: "c-sorghaghtani-1254",
        name: "Sorghaghtani Beki",
        role: "Keraite Princess & Imperial Matriarch",
        place: "Mongolian Steppe",
        region: "central-asia-steppe",
        birthYear: 1190,
        deathYear: 1252,
        blurb:
          "Mother of Möngke, Kublai, and Hulagu who built Islamic madrasas in Bukhara alongside Christian churches.",
        citations: ["wpKarakorum"],
      },
      {
        id: "c-tusi-1254",
        name: "Nasir al-Din al-Tusi",
        role: "Astronomer & Mathematician",
        place: "Alamut → Maragheh",
        region: "central-asia-steppe",
        birthYear: 1201,
        deathYear: 1274,
        blurb:
          "Built the international Maragheh observatory under Möngke's brother Hulagu using Persian and Chinese astronomers.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-rubruck-1254",
        archive: "wikisource",
        title: "Journey to the Eastern Parts of the World · Master William's Silver Tree",
        author: "William of Rubruck (tr. W. W. Rockhill, 1900)",
        dateline: "1254 CE · Palace of Möngke Khan, Karakorum",
        year: 1254,
        origin: { name: "Karakorum", coords: [102.842, 47.197] },
        destination: { name: "Paris / Acre", coords: [2.35, 48.85] },
        arcId: "arc-karakorum-constantinople-yam",
        excerpt:
          "At the entrance of Möngke Khan's palace in Karakorum, Master Guillaume Boucher of Paris constructed a great silver tree whose four base lions poured white mare's milk while gilded serpents at the crown dispensed grape wine, rice drink, and honey mead.",
        editorialContext:
          "Summary of William of Rubruck's 1254 Itinerarium (tr. W. W. Rockhill, 1900, Wikisource), witnessing European, Persian, and East Asian craft side by side in Mongolia.",
        citationId: "wsRubruck",
      },
    ],
    entities: [
      {
        id: "e-silver-tree-karakorum",
        kind: "artifact",
        facet: "craft",
        name: "Guillaume Boucher's Silver Tree Automaton",
        subtitle: "Pneumatic palace beverage fountain in Karakorum",
        dateLabel: "c. 1254 CE",
        region: "central-asia-steppe",
        coords: [102.824, 47.198],
        shortBlurb:
          "Parisian goldsmith's mechanical masterpiece piping mare's milk, rice wine, and mead inside Möngke's palace.",
        longBlurb:
          "Operated by a servant concealed in a subterranean chamber below the fountain, a silver trumpeting angel signaled cupbearers to serve guests.",
        ...optMedia("media", imgSilverTree),
        entitySlug: "karakorum",
        qid: "Q62677",
        citations: ["wsRubruck", "wpKarakorum"],
      },
      {
        id: "e-1254-colloquy",
        kind: "event",
        facet: "beliefs",
        name: "1254 Karakorum Interfaith Colloquy",
        subtitle: "Public debate ordered by Great Khan Möngke",
        dateLabel: "30 May 1254 CE",
        region: "central-asia-steppe",
        coords: [102.842, 47.197],
        shortBlurb:
          "Buddhist, Muslim, and Christian debaters argued philosophy before Möngke's judges under strict peace rules.",
        longBlurb:
          "According to Rubruck, Möngke forbade insults under penalty of death and compared world faiths to five fingers on a single palm.",
        ...optMedia("media", imgRubruck),
        entitySlug: "william-of-rubruck",
        qid: "Q316083",
        citations: ["wsRubruck"],
      },
      {
        id: "e-yam-paiza-relays",
        kind: "artifact",
        facet: "exchange",
        name: "Yam Postal Relays & Paiza Safe-Conducts",
        subtitle: "Trans-continental communication infrastructure",
        dateLabel: "1229–1265 CE",
        region: "central-asia-steppe",
        coords: [102.842, 47.197],
        shortBlurb:
          "Fresh relay horses, fodder stores, and inscribed metal tablets moved messengers 200+ miles a day.",
        longBlurb:
          "Protecting merchants, astronomers, and friars alike across Pax Mongolica roads, the Yam grid slashed travel friction between East Asia and Europe.",
        ...optMedia("media", imgMongke),
        entitySlug: "mongke-khan",
        qid: "Q7521",
        citations: ["wpKarakorum", "cliopatria"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpKarakorum", "wsRubruck", "wdSpine", "cliopatria"]),
  };
}

async function buildKilwaZimbabweDossier(m: MediaFn): Promise<Dossier> {
  const [imgGreatMosque, imgZimbabwe] = await Promise.all([
    m("File:GreatMosque.jpg", "Arched coral-stone ruins of the Great Mosque of Kilwa Kisiwani"),
    m("File:Great-Zimbabwe-6.jpg", "Granite dry-stone Great Enclosure walls of Great Zimbabwe"),
  ]);

  return {
    schemaVersion: 1,
    slug: "kilwa-zimbabwe-1331",
    kind: "place",
    title: "Kilwa Kisiwani & Great Zimbabwe: Swahili Stone Ports & Inland Gold (1331 CE)",
    subtitle:
      "Husuni Kubwa's coral-stone domes, Shona dry-stone masonry, Sofala gold dust, Cambay glass beads, and Chinese celadon",
    eraLabel: "Swahili & Zimbabwe Zenith · 1300–1360 CE",
    focalYear: 1331,
    yearSpan: [1300, 1360],
    region: "africa",
    coords: [39.512, -8.961],
    zoom: 3.5,
    historianIntro: {
      headline:
        "When Ibn Battuta docked at Kilwa in 1331, East African coral palaces were minting local coin and exchanging Zimbabwean gold for Indian beads and Chinese porcelain.",
      paragraphs: [
        "Walk the tidal steps of Husuni Kubwa on Kilwa Kisiwani island off southern Tanzania in 1331 CE and the Indian Ocean world centers squarely on East Africa. Built from reef-quarried Porites coral stone and lime mortar under Mahdali Sultan al-Hasan ibn Sulaiman, Kilwa's domed Great Mosque and clifftop warehouse palace stood at the maritime outlet for alluvial gold mined on the Zimbabwe Plateau and carried downriver to Sofala.",
        "Inland near Masvingo, ancestral Shona masons raised the mortarless granite walls of Great Zimbabwe—where excavations uncovered Song and Yuan dynasty celadon plates, Persian glazed wares, Kilwa copper coins, and thousands of Indian glass beads alongside carved soapstone Zimbabwe Birds.",
      ],
      watchFor: [
        "Kilwa minted its own inscribed copper and silver coinage bearing Sultan al-Hasan ibn Sulaiman's name, matched in archaeological layers at Great Zimbabwe.",
        "Swahili maritime architecture crafted monolithic fluted vaults directly from wet marine coral that hardened in coastal air.",
      ],
      citations: ["wpKilwaZimbabwe", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-zimbabwe-sofala-kilwa",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Great Zimbabwe Goldfields", coords: [30.933, -20.27] },
        to: { name: "Kilwa Kisiwani (via Sofala)", coords: [39.512, -8.961] },
        yearSpan: [1300, 1360],
        label: "Zimbabwe–Sofala–Kilwa Gold & Ivory Corridor",
        summary:
          "Shona caravans carried alluvial gold and ivory to Sofala coastal dhows bound north for Kilwa customs houses.",
        citations: ["wpKilwaZimbabwe"],
      },
      {
        id: "arc-cambay-kilwa-beads",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Cambay & Gujarat Looms", coords: [72.62, 22.31] },
        to: { name: "Kilwa & Swahili Coast", coords: [39.512, -8.961] },
        yearSpan: [1300, 1360],
        label: "Cambay Glass Beads & Gujarati Cloth Monsoon Run",
        summary:
          "Northeast winter monsoons carried Gujarati cottons and Indo-Pacific beads straight down the Swahili archipelago.",
        citations: ["wpKilwaZimbabwe", "wdSpine"],
      },
      {
        id: "arc-quanzhou-kilwa-celadon",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Quanzhou & Longquan Kilns", coords: [118.67, 24.87] },
        to: { name: "Kilwa Kisiwani", coords: [39.512, -8.961] },
        yearSpan: [1300, 1360],
        label: "Chinese Celadon in Swahili & Zimbabwe Courts",
        summary:
          "Porcelain bowls set directly into Kilwa mosque ceilings and Great Zimbabwe elite compounds trace trans-oceanic luxury demand.",
        citations: ["wpKilwaZimbabwe"],
      },
    ],
    dynastyTree: [
      {
        id: "kw-talut",
        name: "Al-Hasan ibn Talut",
        role: "Founder, Mahdali Dynasty of Kilwa",
        reignLabel: "r. c. 1277–1294 CE",
        startYear: 1277,
        endYear: 1294,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Established the Mahdali dynasty at Kilwa Kisiwani and consolidated control over southern Sofala gold duties.",
        citations: ["wpKilwaZimbabwe"],
      },
      {
        id: "kw-sulaiman",
        name: "Sulaiman ibn al-Hasan",
        role: "Sultan of Kilwa",
        reignLabel: "r. 1294–1308 CE",
        startYear: 1294,
        endYear: 1308,
        parentIds: ["kw-talut"],
        edgeKind: "parent",
        blurb:
          "Expanded Kilwa's maritime wealth across Pemba, Mafia, and Mozambique coastal channels.",
        citations: ["wpKilwaZimbabwe"],
      },
      {
        id: "kw-mahdali-hasan",
        name: "Al-Hasan ibn Sulaiman (Abu al-Mawahib)",
        role: "Sultan of Kilwa",
        reignLabel: "r. c. 1310–1333 CE",
        startYear: 1310,
        endYear: 1333,
        parentIds: ["kw-sulaiman"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Built Husuni Kubwa's domed palace, enlarged the Great Mosque, minted dated copper coins, and welcomed Ibn Battuta in 1331.",
        citations: ["wpKilwaZimbabwe", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-battuta-kilwa-1331",
        name: "Ibn Battuta",
        role: "Moroccan Jurist & Traveler",
        place: "Mogadishu → Mombasa → Kilwa",
        region: "west-asia-north-africa",
        birthYear: 1304,
        deathYear: 1369,
        entitySlug: "ibn-battuta",
        qid: "Q7331",
        blurb:
          "Sailed down the Swahili coast in 1331, praising Kilwa Kisiwani as one of the world's finest coastal towns.",
        citations: ["wpKilwaZimbabwe", "wdSpine"],
      },
      {
        id: "c-musa-kilwa-1331",
        name: "Mansa Musa",
        role: "Mansa of the Mali Empire",
        place: "Niani / Timbuktu",
        region: "africa",
        birthYear: 1280,
        deathYear: 1337,
        entitySlug: "mansa-musa",
        qid: "Q309333",
        blurb:
          "Directed West Africa's trans-Saharan gold networks at the exact time Kilwa exported East African gold.",
        citations: ["wdSpine"],
      },
      {
        id: "c-hasan-kilwa-1331",
        name: "Sultan al-Hasan ibn Sulaiman",
        role: "Mahdali Sultan of Kilwa",
        place: "Kilwa Kisiwani",
        region: "africa",
        birthYear: 1285,
        deathYear: 1333,
        blurb: "Patronized coral-stone architecture and Indian Ocean trade diplomacy before 1333.",
        citations: ["wpKilwaZimbabwe"],
      },
      {
        id: "c-godaigo-1331",
        name: "Emperor Go-Daigo",
        role: "Emperor of Japan",
        place: "Kyoto / Yoshino",
        region: "east-asia",
        birthYear: 1288,
        deathYear: 1339,
        blurb:
          "Led the 1333 Kenmu Restoration in Japan just two years after Ibn Battuta anchored at Kilwa.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-great-mosque-kilwa",
        kind: "artifact",
        facet: "beliefs",
        name: "Great Mosque of Kilwa & Husuni Kubwa",
        subtitle: "Domed reef-coral Swahili architecture",
        dateLabel: "11th–14th centuries CE",
        region: "africa",
        coords: [39.517, -8.982],
        shortBlurb:
          "Sixteen-domed prayer hall and cliffside merchant palace built from carved Porites reef coral.",
        longBlurb:
          "Kilwa's domed southern extension constructed under al-Hasan ibn Sulaiman set architectural benchmarks across coastal East Africa.",
        ...optMedia("media", imgGreatMosque),
        entitySlug: "kilwa-kisiwani",
        qid: "Q1741475",
        citations: ["wpKilwaZimbabwe"],
      },
      {
        id: "e-great-zimbabwe-walls",
        kind: "artifact",
        facet: "craft",
        name: "Great Zimbabwe Granite Enclosures",
        subtitle: "Dry-stone Shona masonry without mortar",
        dateLabel: "c. 1100–1450 CE",
        region: "africa",
        coords: [30.933, -20.27],
        shortBlurb:
          "Eleven-meter granite walls and conical tower built atop the Zimbabwe Plateau's cattle and gold heartland.",
        longBlurb:
          "Steatite bird pillars, iron-working furnaces, and imported Asian wares inside Great Zimbabwe reveal deep inland-to-ocean integration.",
        ...optMedia("media", imgZimbabwe),
        entitySlug: "great-zimbabwe",
        qid: "Q209217",
        citations: ["wpKilwaZimbabwe", "cliopatria"],
      },
      {
        id: "e-kilwa-coinage-trade",
        kind: "artifact",
        facet: "exchange",
        name: "Mahdali Coinage & Indian Ocean Monsoon Web",
        subtitle: "Copper and silver minting on the Tanzanian coast",
        dateLabel: "c. 1300–1360 CE",
        region: "africa",
        coords: [39.523, -8.958],
        shortBlurb:
          "Kilwa's sovereign minted copper coins linking Swahili harbors from Mogadishu to Sofala.",
        longBlurb:
          "Recovered in Zanzibar, Mafia, and Great Zimbabwe, Kilwa coins testify to deep monetary sophistication along East Africa's coast.",
        entitySlug: "kilwa-sultanate",
        qid: "Q3107156",
        citations: ["wpKilwaZimbabwe", "wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpKilwaZimbabwe", "wdSpine", "cliopatria"]),
  };
}

async function buildBeninDossier(m: MediaFn): Promise<Dossier> {
  const [imgIdia, imgBeninPlaque, imgHornblower] = await Promise.all([
    m(
      "File:Afrikaabteilung in Ethnological Museum Berlin 29.JPG",
      "Cast brass commemorative head of Queen Mother Idia of Benin",
    ),
    m(
      "File:Benin kingdom Louvre A97-4-1.jpg",
      "Cast brass ceremonial plaque from the Kingdom of Benin",
    ),
    m(
      "File:Brooklyn Museum 55.87 Figure of a Hornblower (4).jpg",
      "Lost-wax cast bronze hornblower figure from the Kingdom of Benin",
    ),
  ]);

  return {
    schemaVersion: 1,
    slug: "benin-west-africa-1515",
    kind: "place",
    title: "Benin City: Queen Idia, Oba Esigie & Lost-Wax Brass Guilds (1515 CE)",
    subtitle:
      "Monumental earthwork moats, Igun Eronmwon brass archives, Trans-Saharan & Atlantic manillas, and Benin–Lisbon embassies",
    eraLabel: "Edo Golden Age · 1485–1550 CE",
    focalYear: 1515,
    yearSpan: [1485, 1550],
    region: "africa",
    coords: [5.626, 6.335],
    zoom: 3.8,
    historianIntro: {
      headline:
        "Around 1515 CE, Benin City's royal brass casters turned imported copper manillas into gleaming narrative plaques across Europe-linked Atlantic West Africa.",
      paragraphs: [
        "Walk the broad, palm-oil-lit avenues of Benin City under Oba Esigie and his formidable mother Iyoba Idia around 1515 CE and West Africa appears unmistakably urban, organized, and sovereign. Protected by thousands of kilometers of interconnected earthwork moats and ramparts, forty specialized street guilds produced ivory carvings, iron tools, fine cottons, and lost-wax brass sculptures.",
        "Through both ancient Trans-Saharan copper routes and newly opened coastal exchanges at Ughoton (Gwato)—where Benin sent ambassadors directly to Lisbon in 1514 and strictly regulated pepper and captive sales—copper-alloy manillas poured into the royal Igun Eronmwon foundry to cast historical plaques and commemorative heads celebrating Iyoba Idia's leadership.",
      ],
      watchFor: [
        "Unlike kingdoms overwhelmed by early slave raiding, Oba Esigie restricted male captive exports for generations while selling pepper, ivory, and woven cloth.",
        "Queen Mother Idia's ivory waist-pendants paired traditional Edo coral crowns with stylized Portuguese faces symbolizing command over oceanic trade.",
      ],
      citations: ["wpBenin", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-benin-lisbon-1515",
        kind: "diplomacy",
        lenses: ["voices", "peoples"],
        from: { name: "Benin City & Ughoton Port", coords: [5.626, 6.335] },
        to: { name: "Lisbon Royal Court", coords: [-9.14, 38.72] },
        yearSpan: [1486, 1540],
        label: "Benin–Portugal Embassies & Pepper Trade",
        summary:
          "Edo diplomats such as the chief of Ughoton sailed to Lisbon to negotiate firearms restrictions, missionaries, and cloth-for-pepper exchange.",
        citations: ["wpBenin", "wdSpine"],
      },
      {
        id: "arc-sahara-benin-brass",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Saharan Copper & Niger Markets", coords: [-3.01, 16.77] },
        to: { name: "Igun Eronmwon Foundry, Benin", coords: [5.626, 6.335] },
        yearSpan: [1485, 1550],
        label: "Trans-Saharan & Coastal Manilla Brass Flow",
        summary:
          "Metallurgical lead-isotope tests show Benin casters blending northern caravan copper with coastal European brass rings.",
        citations: ["wpBenin"],
      },
      {
        id: "arc-benin-saotome-cloth",
        kind: "trade",
        lenses: ["craft", "routes"],
        from: { name: "Benin City Textile Guilds", coords: [5.626, 6.335] },
        to: { name: "São Tomé & Gold Coast", coords: [6.73, 0.34] },
        yearSpan: [1485, 1550],
        label: "Edo Cotton Cloth & Beads Across West Africa",
        summary:
          "Edo weavers exported prized striped cloth and akori stone beads along coastal West African circuits.",
        citations: ["wpBenin"],
      },
    ],
    dynastyTree: [
      {
        id: "bn-ewuare",
        name: "Oba Ewuare the Great",
        role: "Edo Monarch & City Planner",
        reignLabel: "r. c. 1440–1473 CE",
        startYear: 1440,
        endYear: 1473,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Constructed Benin City's inner ramparts and moats, reorganized palace guilds, and launched Igue traditions.",
        citations: ["wpBenin"],
      },
      {
        id: "bn-ozolua",
        name: "Oba Ozolua the Conqueror",
        role: "Oba of Benin",
        reignLabel: "r. c. 1481–1504 CE",
        startYear: 1481,
        endYear: 1504,
        parentIds: ["bn-ewuare"],
        edgeKind: "parent",
        blurb:
          "Received early Portuguese envoys at Ughoton and expanded Edo authority across neighboring forest polities.",
        citations: ["wpBenin"],
      },
      {
        id: "bn-esigie",
        name: "Oba Esigie",
        role: "Oba of Benin",
        reignLabel: "r. 1504–1550 CE",
        startYear: 1504,
        endYear: 1550,
        parentIds: ["bn-ozolua"],
        edgeKind: "parent",
        highlight: true,
        ...optMedia("portrait", imgHornblower),
        blurb:
          "Sent diplomatic missions to Lisbon in 1514, triumphed in the Idah War with Queen Idia, and elevated brass plaque casting.",
        citations: ["wpBenin", "wdSpine"],
      },
      {
        id: "bn-idia",
        name: "Iyoba Idia",
        role: "First Queen Mother of Benin",
        reignLabel: "fl. 1504–1550 CE",
        startYear: 1504,
        endYear: 1550,
        parentIds: ["bn-ozolua"],
        edgeKind: "consort",
        entitySlug: "iyoba-idia",
        qid: "Q16846394",
        ...optMedia("portrait", imgIdia),
        blurb:
          "Awarded the inaugural title of Iyoba and court of Uselu by her son Esigie in gratitude for statecraft and victory.",
        citations: ["wpBenin", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-esigie-1515",
        name: "Oba Esigie",
        role: "Oba of Benin",
        place: "Benin City",
        region: "africa",
        birthYear: 1475,
        deathYear: 1550,
        ...optMedia("portrait", imgHornblower),
        blurb:
          "Spoke Portuguese alongside Edo and governed Benin's early 16th-century diplomatic and artistic flourishing.",
        citations: ["wpBenin"],
      },
      {
        id: "c-idia-1515",
        name: "Queen Mother Idia (Iyoba)",
        role: "Royal Strategist & Patron",
        place: "Uselu, Benin City",
        region: "africa",
        birthYear: 1460,
        deathYear: 1530,
        entitySlug: "iyoba-idia",
        qid: "Q16846394",
        ...optMedia("portrait", imgIdia),
        blurb:
          "First Iyoba of Benin whose brass head and ivory masks remain emblems of African royal art.",
        citations: ["wpBenin", "wdSpine"],
      },
      {
        id: "c-afonso-benin-1515",
        name: "King Afonso I (Mvemba a Nzinga)",
        role: "Manikongo of Kongo",
        place: "Mbanza Kongo",
        region: "africa",
        birthYear: 1456,
        deathYear: 1543,
        entitySlug: "afonso-kongo",
        qid: "Q383455",
        blurb:
          "Simultaneously navigating Iberian Atlantic diplomacy 1,800 kilometers south from Mbanza Kongo.",
        citations: ["wdSpine"],
      },
      {
        id: "c-askia-1515",
        name: "Askia Mohammad I",
        role: "Emperor of Songhai",
        place: "Gao & Timbuktu",
        region: "africa",
        birthYear: 1443,
        deathYear: 1538,
        blurb:
          "Patronized Timbuktu scholars across the West African savanna north of Benin's forest borders.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-iyoba-idia-head",
        kind: "artifact",
        facet: "rulers",
        name: "Queen Mother Idia Brass & Ivory Archive",
        subtitle: "Uselu court regalia & Edo statecraft",
        dateLabel: "c. 1515–1550 CE",
        region: "africa",
        coords: [5.626, 6.335],
        shortBlurb:
          "Tall coral-beaded crown sculptures commemorating the woman who helped secure Oba Esigie's reign.",
        longBlurb:
          "Commissioned after Idia's passing to grace her ancestral altar, the cast brass heads reflect extraordinary technical precision.",
        ...optMedia("media", imgIdia),
        entitySlug: "iyoba-idia",
        qid: "Q16846394",
        citations: ["wpBenin", "wdSpine"],
      },
      {
        id: "e-benin-brass-plaques",
        kind: "artifact",
        facet: "craft",
        name: "Igun Eronmwon Lost-Wax Brass Castings",
        subtitle: "Palace historical archive cast in copper alloy",
        dateLabel: "16th–17th centuries CE",
        region: "africa",
        coords: [5.626, 6.335],
        shortBlurb:
          "Hundreds of narrative brass reliefs hung across wooden palace pillars as visual court history.",
        longBlurb:
          "Depicting musicians, hornblowers, chiefs, and Portuguese visitors, the Benin Bronzes rank among world metallurgy's triumphs.",
        ...optMedia("media", imgHornblower),
        entitySlug: "benin-bronzes",
        qid: "Q248101",
        citations: ["wpBenin"],
      },
      {
        id: "e-benin-earthworks",
        kind: "artifact",
        facet: "daily-life",
        name: "Benin City Ramparts & Guild Wards",
        subtitle: "Urban moats, guilds & regulated coastal trade",
        dateLabel: "1485–1550 CE",
        region: "africa",
        coords: [5.6, 6.317],
        shortBlurb:
          "Mapped Earth's largest pre-industrial earthen enclosures bounding Edo's specialized urban quarters.",
        longBlurb:
          "Dutch and Portuguese visitors later marveled at Benin's straight streets, public order, and disciplined court reception.",
        ...optMedia("media", imgBeninPlaque),
        entitySlug: "kingdom-of-benin",
        qid: "Q171203",
        citations: ["wpBenin", "cliopatria"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpBenin", "wdSpine", "cliopatria"]),
  };
}

async function buildIsfahanDossier(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgSquare, imgAbbas, imgVank] = await Promise.all([
    m("File:Naghshe jahan 01.jpg", "Naqsh-e Jahan Square in Safavid Isfahan"),
    m(
      "File:Sultan Abbas I, Chehel Sotoun, 1647 painting.jpg",
      "Painting of Shah Abbas I in Chehel Sotoun palace, Isfahan",
    ),
    m("File:Vank Cathedral courtyard.jpg", "Courtyard of Vank Cathedral in New Julfa, Isfahan"),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "isfahan-silk-1615",
    kind: "place",
    title: "Safavid Isfahan & New Julfa: Silk, Bridges & Global Brokers (1615 CE)",
    subtitle:
      "Naqsh-e Jahan Square, Shah Abbas I, Armenian commenda credit from Venice to Manila, and Mughal–Safavid embassies",
    eraLabel: "Safavid Imperial Zenith · 1598–1635 CE",
    focalYear: 1615,
    yearSpan: [1598, 1635],
    region: "central-asia-steppe",
    coords: [51.677, 32.657],
    zoom: 3.6,
    historianIntro: {
      headline:
        "In 1615 CE, visitors called Isfahan 'Half the World'—linking Caspian raw silk directly to Amsterdam, Venice, Mughal Agra, and Manila via New Julfa brokers.",
      paragraphs: [
        "Walk beneath the arched bazaar galleries of Naqsh-e Jahan Square or cross the thirty-three arches of the Si-o-se-pol bridge over the Zayandeh Rud in 1615 CE and Safavid Iran emerges as a central hinge of early modern trade. After transferring his capital to Isfahan in 1598, Shah Abbas I rebuilt the city around monumental mosques, palaces, gardens, and royal caravanserais.",
        "South of the river in New Julfa, Armenian merchant families resettled from the Ottoman frontier ran a self-governing trading commune funded by shah-backed raw silk monopolies—operating family commenda partnerships simultaneously in Aleppo, Livorno, Moscow, Surat, Agra, and Manila while Mughal and Safavid envoys exchanged court portraits and letters.",
      ],
      watchFor: [
        "New Julfa's Vank Cathedral fused Armenian Christian architecture directly with Safavid glazed tilework and Persian miniature painting.",
        "Look at the Met Museum painting 'Mughal Prince & Persian Ambassador'—Safavid and Mughal courts shared artistic idioms even when disputing Kandahar.",
      ],
      citations: ["wpIsfahan", "wdSpine", "cliopatria", "chandler"],
    },
    connections: [
      {
        id: "arc-isfahan-aleppo-venice-silk",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Isfahan & Gilan Silk Farms", coords: [51.677, 32.657] },
        to: { name: "Aleppo & Venice Silk Houses", coords: [12.33, 45.44] },
        yearSpan: [1598, 1635],
        label: "New Julfa–Aleppo–Venice Raw Silk Corridor",
        summary:
          "Armenian commenda agents carried Caspian raw silk overland past Tabriz and Aleppo to European velvet looms.",
        citations: ["wpIsfahan", "wdSpine"],
      },
      {
        id: "arc-isfahan-surat-agra-embassy",
        kind: "diplomacy",
        lenses: ["peoples", "routes"],
        from: { name: "Isfahan Court", coords: [51.677, 32.657] },
        to: { name: "Surat & Mughal Agra", coords: [78.02, 27.18] },
        yearSpan: [1598, 1635],
        label: "Safavid–Mughal Embassies & Gulf Silver",
        summary:
          "Royal envoys traveled between Shah Abbas I and Emperor Jahangir while Indian spices and cloth entered Persian markets.",
        citations: ["wpIsfahan", "wdSpine"],
      },
      {
        id: "arc-newjulfa-manila-commenda",
        kind: "trade",
        lenses: ["routes", "voices"],
        from: { name: "New Julfa (Isfahan)", coords: [51.656, 32.636] },
        to: { name: "Surat, Bengal & Manila", coords: [120.98, 14.6] },
        yearSpan: [1605, 1635],
        label: "Armenian Global Commenda Ledger Network",
        summary:
          "Notarized New Julfa dialect contracts bound roving junior factors across South Asia, Southeast Asia, and the Philippines.",
        citations: ["wpIsfahan"],
      },
    ],
    dynastyTree: [
      {
        id: "sf-ismail1",
        name: "Shah Ismail I",
        role: "Founder of the Safavid Dynasty",
        reignLabel: "r. 1501–1524 CE",
        startYear: 1501,
        endYear: 1524,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Established Safavid rule across Iran in 1501, forging Persianate and Twelver Shi'i state institutions.",
        citations: ["wpIsfahan"],
      },
      {
        id: "sf-tahmasp1",
        name: "Shah Tahmasp I",
        role: "Second Safavid Shah",
        reignLabel: "r. 1524–1576 CE",
        startYear: 1524,
        endYear: 1576,
        parentIds: ["sf-ismail1"],
        edgeKind: "parent",
        blurb:
          "Patronized monumental Shahnameh manuscripts and sheltered Mughal Emperor Humayun in 1544.",
        citations: ["wpIsfahan"],
      },
      {
        id: "sf-abbas1",
        name: "Shah Abbas I (the Great)",
        role: "Fifth Safavid Shah",
        reignLabel: "r. 1588–1629 CE",
        startYear: 1588,
        endYear: 1629,
        parentIds: ["sf-tahmasp1"],
        edgeKind: "parent",
        highlight: true,
        entitySlug: "abbas-the-great",
        qid: "Q171349",
        ...optMedia("portrait", imgAbbas),
        blurb:
          "Made Isfahan his imperial seat, chartered New Julfa's Armenian merchants, and forged anti-Ottoman Asian-European alliances.",
        citations: ["wpIsfahan", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-abbas1-1615",
        name: "Shah Abbas I",
        role: "Safavid Shah",
        place: "Isfahan",
        region: "central-asia-steppe",
        birthYear: 1571,
        deathYear: 1629,
        entitySlug: "abbas-the-great",
        qid: "Q171349",
        ...optMedia("portrait", imgAbbas),
        blurb:
          "Transformed Isfahan into a planned garden capital and directed royal Gilan silk sales worldwide.",
        citations: ["wpIsfahan", "wdSpine"],
      },
      {
        id: "c-jahangir-isfahan-1615",
        name: "Emperor Jahangir",
        role: "Mughal Emperor",
        place: "Agra / Ajmer",
        region: "south-asia",
        birthYear: 1569,
        deathYear: 1627,
        blurb:
          "Exchanged painted portraits, rare jewels, and frequent diplomatic missions with Shah Abbas I.",
        citations: ["wdSpine"],
      },
      {
        id: "c-riza-abbasi-1615",
        name: "Riza Abbasi",
        role: "Safavid Master Painter",
        place: "Isfahan",
        region: "central-asia-steppe",
        birthYear: 1565,
        deathYear: 1635,
        blurb:
          "Captured everyday Isfahan coffeehouse figures, calligraphers, and courtiers in luminous Safavid ink drawings.",
        citations: ["wpIsfahan"],
      },
      {
        id: "c-hidetada-isfahan-1615",
        name: "Tokugawa Hidetada",
        role: "Second Tokugawa Shogun",
        place: "Edo, Japan",
        region: "east-asia",
        birthYear: 1579,
        deathYear: 1632,
        blurb:
          "Ruled Japan in the exact year 1615 as Asian silk flowed between Persian ports, China, and Kyushu.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-naqsh-e-jahan",
        kind: "artifact",
        facet: "rulers",
        name: "Naqsh-e Jahan Square & Royal Bazaars",
        subtitle: "Monumental urban ensemble of Safavid Isfahan",
        dateLabel: "1598–1629 CE",
        region: "central-asia-steppe",
        coords: [51.675, 32.653],
        shortBlurb:
          "Imperial square joining the Shah Mosque, Sheikh Lotfollah Mosque, Ali Qapu palace, and Qeysarie bazaar.",
        longBlurb:
          "Hosting polo matches, craft guilds, and coffeehouses, the plaza embodied Shah Abbas's vision of commercial-imperial synthesis.",
        ...optMedia("media", imgSquare),
        entitySlug: "isfahan",
        qid: "Q42053",
        citations: ["wpIsfahan", "chandler"],
      },
      {
        id: "e-new-julfa-vank",
        kind: "artifact",
        facet: "beliefs",
        name: "New Julfa Armenian Guilds & Vank Cathedral",
        subtitle: "Self-governing merchant suburb south of Zayandeh Rud",
        dateLabel: "Founded 1605 CE",
        region: "central-asia-steppe",
        coords: [51.656, 32.636],
        shortBlurb:
          "Armenian commercial district printing books, painting hybrid frescoes, and financing silk caravans across Eurasia.",
        longBlurb:
          "New Julfa's merchant courts enforced binding arbitration across thousands of kilometers from Amsterdam to Madras and Manila.",
        ...optMedia("media", imgVank),
        entitySlug: "new-julfa",
        qid: "Q1711781",
        citations: ["wpIsfahan", "wdSpine"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpIsfahan", "wdSpine", "cliopatria", "chandler"]),
  };

  attachMuseumArtifact(
    dossier,
    museumById,
    "met-452680",
    "exchange",
    "Early 17th-century Mughal miniature depicting a Safavid Persian embassy welcomed at the imperial Agra court.",
    "Captures the exact early 1600s diplomatic exchanges binding Shah Abbas I's Isfahan to Mughal India and Hormuz–Surat maritime corridors.",
    ["wpIsfahan"],
  );
  return dossier;
}

export async function buildS4DossiersMedieval(
  m: MediaFn,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier[]> {
  return Promise.all([
    buildCahokiaDossier(m),
    buildAngkorDossier(m),
    buildKarakorumDossier(m),
    buildKilwaZimbabweDossier(m),
    buildBeninDossier(m),
    buildIsfahanDossier(m, museumById),
  ]);
}

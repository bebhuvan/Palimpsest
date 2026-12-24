import type {
  AtlasIndex,
  ConnectionArc,
  Dossier,
  EntityRecord,
  EntitySummary,
  MapLens,
  OriginTrail,
  SourceCitation,
  StoryBeacon,
} from "@palimpsest/schema";
import {
  type ArchiveExcerptBundle,
  extractSitelinksFast,
  resolvePinnedMuseumArtifacts,
} from "../../../sources/index.ts";
import type { Vault } from "../../../vault/index.ts";
import { buildCoreCatalogDossiers } from "../../auto-dossiers.ts";
import { corrected } from "../../corrections.ts";
import { COMMON_SOURCES, collectSources, makeMediaHelper, optMedia } from "../../seed-sources.ts";
import { enrichSerendipityBridges, wireArcDossierDoors } from "../../serendipity-graph.ts";
import { applyVaultSyntheses } from "../../synthesis.ts";
import { buildOriginTrails } from "../trails/seed-trails.ts";
import { buildHarvestDossiersEarly } from "./harvest-dossiers-early.ts";
import { buildHarvestDossiersLater } from "./harvest-dossiers-later.ts";
import { harvestGraphIntoDossiers } from "./harvest-graph.ts";
import { HARVEST_BEACONS } from "./harvest-specs.ts";
import { buildS3Dossiers } from "./s3-dossiers.ts";
import { applyS3Enrichments } from "./s3-enrichments.ts";
import { buildS4DossiersAncient } from "./s4-dossiers-ancient.ts";
import { buildS4DossiersMedieval } from "./s4-dossiers-medieval.ts";
import { S4_BEACONS } from "./s4-specs.ts";
import {
  attachBridgeCards,
  buildMuzirisDossier,
  buildSeedBeacons,
  buildTenochtitlanDossier,
  tagGlobalArcsWithSlug,
} from "./seed-dossiers-extra.ts";

function collectAllSources(
  dossiers: readonly Dossier[],
  entities: readonly EntityRecord[],
): SourceCitation[] {
  const byId = new Map<string, SourceCitation>(Object.values(COMMON_SOURCES).map((s) => [s.id, s]));
  for (const d of dossiers) {
    for (const s of d.sources) byId.set(s.id, s);
  }
  for (const e of entities) {
    for (const s of e.sources) byId.set(s.id, s);
  }
  return [...byId.values()];
}

export async function buildSeedContent(
  vault: Vault | null,
  archives: ArchiveExcerptBundle,
  options: { applySynthesis?: boolean } = {},
): Promise<{
  dossiers: Dossier[];
  beacons: StoryBeacon[];
  globalArcs: ConnectionArc[];
  trails: OriginTrail[];
  sources: AtlasIndex["sources"];
  entities: EntityRecord[];
  entitySummaries: EntitySummary[];
  museumArtifacts: Awaited<ReturnType<typeof resolvePinnedMuseumArtifacts>>["artifacts"];
  museumSources: SourceCitation[];
}> {
  if (vault) await vault.ensureSitelinkIndex(extractSitelinksFast);
  const m = makeMediaHelper(vault);
  const {
    artifacts: museumArtifacts,
    byId: museumById,
    sources: museumSources,
  } = await resolvePinnedMuseumArtifacts(vault);

  const [
    imgPanipat,
    imgBabur,
    imgHampi,
    imgAmukta,
    imgChinnadevi,
    imgRamaRaya,
    imgVesalius,
    imgFabrica,
    imgCopernicus,
    imgTanegashima,
    imgGelawdewos,
    imgCatherineParr,
    imgManuel,
    imgConstantine,
    imgTimur,
    imgBayezid,
    imgChrysoloras,
    imgMusa,
    imgSankore,
    imgBattuta,
    imgGalileo,
    imgElizabeth,
    imgSuleiman,
    imgPapyrus,
    imgCortes,
    imgValleMexico,
    imgIximche,
    imgGoldDinar,
  ] = await Promise.all([
    m(
      "File:Battle of Panipat (20 April 1526). Baburnama of 1598.jpg",
      "Battle of Panipat, Baburnama 1598",
    ),
    m("File:Humayun and Babur (Late Shah Jahan Album) Babur detail.jpg", "Emperor Babur miniature"),
    m("File:Hampi, Tungabhadra River, India.jpg", "Hampi ruins beside the Tungabhadra River"),
    m("File:Amuktamalyada by Krishnadevaraya.jpg", "Amuktamalyada manuscript and relief"),
    m(
      "File:Chinnadevi, Krishnadevaraya, Tirumaladevi statues at Chandragiri Museum.jpg",
      "Chinnadevi, Krishnadevaraya, and Tirumaladevi bronze statues",
    ),
    m("File:Rama Raya of Vijayanagara.jpg", "Rama Raya portrait"),
    m("File:Vesalius Fabrica portrait.jpg", "Andreas Vesalius woodcut portrait, 1543"),
    m("File:Vesalius Fabrica fronticepiece.jpg", "De Humani Corporis Fabrica frontispiece, 1543"),
    m(
      "File:De Revolvtionibvs Orbium coelestium 1543 (121406887) (cropped).jpg",
      "De revolutionibus orbium coelestium, 1543",
    ),
    m("File:Hokusai 1817 First Guns in Japan.jpg", "First firearms in Japan, Hokusai woodcut"),
    m("File:GelawdewosEthiopia.jpg", "Emperor Gelawdewos of Ethiopia"),
    m("File:Catherine Parr from NPG.jpg", "Queen Catherine Parr portrait"),
    m("File:Manuel II Paleologus.jpg", "Emperor Manuel II Palaiologos"),
    m(
      "File:Konstantinos XI Palaiologos fresco (less edited).jpg",
      "Constantine XI Palaiologos fresco",
    ),
    m(
      "File:Timur seated (earliest known portrait), Timurid genealogy, 1405-1409, Samarkand (TSMK, H2152).jpg",
      "Timur seated portrait, 1405–1409",
    ),
    m(
      "File:The accession of Sultan Bayezid I (enthroned). Ahmedî, Iskendername, VBNM, circa 1460., Cod. Or. XC (57), y. 240b.jpg",
      "Sultan Bayezid I enthroned",
    ),
    m("File:Manuel Chrysoloras - Imagines philologorum.jpg", "Manuel Chrysoloras portrait"),
    m("File:Kanga Moussa Atlas Catalan.jpg", "Mansa Musa on the 1375 Catalan Atlas"),
    m("File:Sankore Moske Timboektoe.JPG", "Sankore Madrasah, Timbuktu"),
    m("File:Bust of Ibn Battuta at Ibn Battuta museum.jpg", "Ibn Battuta bust"),
    m("File:Bertini fresco of Galileo Galilei and Doge of Venice.jpg", "Galileo Galilei fresco"),
    m("File:Elizabeth1England.jpg", "Queen Elizabeth I portrait"),
    m(
      "File:Suleiman I. Semailname (Millet Library, Ali Emîrî Collection, History, MS no. 1216).jpg",
      "Sultan Suleiman I portrait",
    ),
    m(
      "File:Ann Arbor, University of Michigan Ms P.Mich.inv. 1570 (Papyrus 37) recto Matt 26, 19-37.jpg",
      "Ancient Greek papyrus manuscript fragment",
    ),
    m("File:Retrato de Hernán Cortés.jpg", "Hernán Cortés portrait"),
    m("File:Valle de México José Maria Velazco 3.jpg", "Valley of Mexico landscape painting"),
    m("File:Iximché.JPG", "Mesoamerican stone temple ruins at Iximché"),
    m("File:Gold dinar of Jaqmaq.jpg", "Historical gold trade coin"),
  ]);

  const indianOceanDossier: Dossier = {
    schemaVersion: 1,
    slug: "indian-ocean-1607",
    kind: "place",
    title: "The Monsoon Web: Aceh, Bantam & Mughal Ports",
    subtitle: "Spices, silver rials, royal charters, and entangled empires across the Indian Ocean",
    eraLabel: "Early Modern · 1600–1620 CE",
    focalYear: 1607,
    yearSpan: [1600, 1620],
    region: "southeast-asia-oceania",
    coords: [106.15, -6.04],
    zoom: 3.4,
    historianIntro: {
      headline:
        "Before Europeans ruled the land, they begged at Asian anchorages for spice, silk, and permission.",
      paragraphs: [
        "Walk the quays of Bantam in Java or Kutaraja in Aceh in December 1607 and Europe looks tiny, late, and desperate. Chinese junks out of Zhangzhou, Gujarati ships from Surat, Javanese prahus, Siamese envoys bound for Amsterdam, and rival English and Dutch factors all jostled in the same monsoon harbor.",
        "This world shatters the myth of isolated civilizational boxes. Within one 1607 dispatch preserved in Paper Lanterns, an English factor in Bantam tracks Spanish silvers from Manila, Banda nutmegs, Chinese raw silk, Gujarati textiles, and Dutch raiding off Calicut — while Empress Nur Jahan's Gujarati port ships traded Red Sea pilgrims and indigo at the Mughal coast.",
        "Meanwhile on the South Asian mainland, Jadunath Sarkar's Mughal Administration in Project Akshara shows how imperial rule itself was a cosmopolitan hybrid: Abbasid and Fatimid administrative precedents imported from Persia and Egypt governing village panchayats and Rajput revenue customs.",
      ],
      watchFor: [
        "Notice power asymmetry in 1603: Aceh's Sultan Alauddin Ri'ayat Shah grants English merchants trade privileges explicitly as an equal sovereign treaty with Queen Elizabeth.",
        "Silver from Spanish America (via Manila and Seville) financed almost all European buying in the Indian Ocean because woolens barely sold in tropical markets.",
        "Local alliances decided European survival — Gujarati cloth bought Banda mace; European factors were helpless without Indian textile credit.",
      ],
      citations: ["plEic1", "akMughal", "cliopatria"],
    },
    connections: [
      {
        id: "arc-bantam-london-1607",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: { name: "Bantam (West Java)", coords: [106.15, -6.04] },
        to: { name: "London (East India House)", coords: [-0.09, 51.51] },
        yearSpan: [1607, 1608],
        label: "Gabriel Towerson Dispatch (9 months at sea)",
        summary:
          "Written Dec 16, 1607 in Bantam; received Sept 14, 1608 in London reporting Banda mace, Chinese silk, and Siam envoys.",
        citations: ["plEic1"],
      },
      {
        id: "arc-aceh-london-1603",
        kind: "diplomacy",
        lenses: ["voices", "peoples"],
        from: { name: "Aceh (Sumatra)", coords: [95.32, 5.55] },
        to: { name: "London", coords: [-0.09, 51.51] },
        yearSpan: [1602, 1604],
        label: "King of Aceh's Charter to Elizabeth I",
        summary:
          "Sovereign royal charter granting customs-free trade and legal protection to Sir James Lancaster's expedition.",
        citations: ["plEic1"],
      },
      {
        id: "arc-banda-bantam",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Banda Islands (Maluku)", coords: [129.9, -4.52] },
        to: { name: "Bantam", coords: [106.15, -6.04] },
        yearSpan: [1600, 1620],
        label: "Nutmeg & Mace Monopoly Run",
        summary:
          "The world's sole source of nutmeg and mace, exchanged for Indian cotton cloth and Spanish silver rials.",
        dossierSlug: "amsterdam-finance-1602",
        citations: ["plEic1"],
      },
      {
        id: "arc-surat-bantam",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Surat / Cambay (Gujarat)", coords: [72.83, 21.17] },
        to: { name: "Bantam", coords: [106.15, -6.04] },
        yearSpan: [1600, 1620],
        label: "Gujarati Textiles for Spice",
        summary:
          "Painted Indian calicoes from Gujarat served as indispensable trade currency across the Malay Archipelago.",
        dossierSlug: "gujarat-indigo-dyevats-1630",
        citations: ["plEic1", "akMughal"],
      },
      {
        id: "arc-siam-amsterdam",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: { name: "Ayutthaya (Siam)", coords: [100.57, 14.35] },
        to: { name: "Amsterdam", coords: [4.9, 52.37] },
        yearSpan: [1607, 1609],
        label: "1607 Siamese Embassy to the Dutch Republic",
        summary:
          "Sixteen Siamese delegates traveled to Holland carrying rubies to recruit shipwrights and craftsmen.",
        dossierSlug: "amsterdam-finance-1602",
        citations: ["plEic1"],
      },
      {
        id: "arc-mocha-calicut",
        kind: "conflict",
        lenses: ["shocks"],
        from: { name: "Mocha (Red Sea)", coords: [43.25, 13.32] },
        to: { name: "Calicut (Malabar)", coords: [75.78, 11.25] },
        yearSpan: [1607, 1615],
        label: "Dutch–Portuguese Privateering Corridor",
        summary:
          "Dutch ships seized Mocha rice vessels and clashed with Portuguese carracks off Calicut and Cape Comorin.",
        dossierSlug: "calicut-muscat-kamal-1495",
        citations: ["plEic1"],
      },
    ],
    dynastyTree: [
      {
        id: "d-babur",
        name: "Babur",
        role: "Founder, Mughal Empire",
        reignLabel: "1526–1530 CE",
        startYear: 1526,
        endYear: 1530,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Descendant of Timur and Genghis Khan who introduced matchlocks and field cannon at Panipat (1526).",
        ...optMedia("portrait", imgBabur),
        citations: ["akMughal"],
      },
      {
        id: "d-humayun",
        name: "Humayun",
        role: "Mughal Emperor",
        reignLabel: "1530–1540; 1555–1556",
        startYear: 1530,
        endYear: 1556,
        parentIds: ["d-babur"],
        edgeKind: "parent",
        blurb:
          "Driven into Safavid Persia by Sher Shah Suri; returned with Persian court scholars and painters.",
        citations: ["akMughal"],
      },
      {
        id: "d-akbar",
        name: "Akbar",
        role: "Mughal Emperor",
        reignLabel: "1556–1605 CE",
        startYear: 1556,
        endYear: 1605,
        parentIds: ["d-humayun"],
        edgeKind: "parent",
        blurb:
          "Consolidated imperial tax revenue (Todar Mal's zabt) and brought Surat's monsoon port into Mughal hands.",
        citations: ["akMughal"],
      },
      {
        id: "d-jahangir",
        name: "Jahangir",
        role: "Mughal Emperor",
        reignLabel: "1605–1627 CE",
        startYear: 1605,
        endYear: 1627,
        parentIds: ["d-akbar"],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Reigning when English embassies petitioned his court at Agra while Dutch and Portuguese competed off Gujarat.",
        citations: ["akMughal"],
      },
      {
        id: "d-nurjahan",
        name: "Nur Jahan (Mihr un-Nissa)",
        role: "Mughal Empress & Maritime Patron",
        reignLabel: "1611–1627 CE",
        startYear: 1611,
        endYear: 1627,
        parentIds: ["d-jahangir"],
        edgeKind: "consort",
        blurb:
          "Co-ruled alongside Jahangir, minted imperial coinage in her name, and owned oceanic trading vessels out of Surat.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-nurjahan-07",
        name: "Nur Jahan",
        role: "Mughal Noble & Empress",
        place: "Agra / Lahore",
        region: "south-asia",
        birthYear: 1577,
        deathYear: 1645,
        blurb:
          "Controlled Mughal port licenses at Surat and negotiated indigo/spice charters directly with East India Company agents.",
        citations: ["wdSpine"],
      },
      {
        id: "c-ambar",
        name: "Malik Ambar",
        role: "Peshwa of Ahmadnagar",
        place: "Deccan Plateau",
        region: "south-asia",
        birthYear: 1548,
        deathYear: 1626,
        blurb:
          "Born in Ethiopia, enslaved across the Red Sea and Baghdad, rose to rule Ahmadnagar and outfight Mughal armies.",
        citations: ["wdSpine"],
      },
      {
        id: "c-ieyasu",
        name: "Tokugawa Ieyasu",
        role: "Shogun of Japan",
        place: "Edo",
        region: "east-asia",
        birthYear: 1543,
        deathYear: 1616,
        blurb:
          "Unified Japan after Sekigahara while regulating Dutch, Portuguese, and English monsoon factors.",
        citations: ["wdSpine"],
      },
      {
        id: "c-galileo",
        name: "Galileo Galilei",
        role: "Astronomer & Mathematician",
        place: "Padua / Florence",
        region: "europe",
        birthYear: 1564,
        deathYear: 1642,
        blurb:
          "Turned an improved spyglass toward Jupiter's moons in 1610 while EIC factors tracked spices at Bantam.",
        ...optMedia("portrait", imgGalileo),
        citations: ["wdSpine"],
      },
      {
        id: "c-shakespeare",
        name: "William Shakespeare",
        role: "Playwright",
        place: "London",
        region: "europe",
        birthYear: 1564,
        deathYear: 1616,
        blurb:
          "Staged plays in London's Globe the same decade EIC ships docked at Deptford carrying Banda mace.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-towerson-1607",
        archive: "paper-lanterns",
        title: "Letter 2 · Gabriel Towerson at Bantam to the East India Company",
        author: "Gabriel Towerson",
        recipient: "The East India Company, London",
        dateline: "Laus Deo this 16th of December, 1607. Bantam. (Rec'd 14 Sept 1608)",
        year: 1607,
        origin: { name: "Bantam, Java", coords: [106.15, -6.04] },
        destination: { name: "London", coords: [-0.09, 51.51] },
        arcId: "arc-bantam-london-1607",
        excerpt: archives.towersonBantam1607,
        editorialContext:
          "Digitized verbatim in Paper Lanterns from EIC Letters Received Vol. I. Notice how Bantam links Banda mace, Ternate cloves, Chinese raw silk, and Siamese ambassadors in one living harbor.",
        citationId: "plEic1",
      },
      {
        id: "v-aceh-1603",
        archive: "paper-lanterns",
        title: "Letter 1 · Royal Charter of the King of Dachem (Aceh) to Sir James Lancaster",
        author: "Sultan Alauddin Ri'ayat Shah",
        recipient: "Sir James Lancaster & Subjects of Queen Elizabeth",
        dateline: "A.D. 1603 · Kutaraja (Aceh), Sumatra",
        year: 1603,
        origin: { name: "Aceh, Sumatra", coords: [95.32, 5.55] },
        destination: { name: "London", coords: [-0.09, 51.51] },
        arcId: "arc-aceh-london-1603",
        excerpt: archives.acehCharter1603,
        editorialContext:
          "A diplomatic treaty granting English merchants religious tolerance and customs freedom on equal sovereign terms — overturning later colonial myths of effortless conquest.",
        citationId: "plEic1",
      },
      {
        id: "v-sarkar-1920",
        archive: "akshara",
        title: "Lecture I · Perso-Arabic & Indian Hybridity in Mughal Rule",
        author: "Jadunath Sarkar",
        dateline: "Patna University Readership Lectures, 1920 (describing 16th–17th c. India)",
        year: 1607,
        origin: { name: "Agra / Patna", coords: [78.02, 27.18] },
        excerpt: archives.sarkarMughal1920,
        editorialContext:
          "Digitized in Project Akshara's Indian Heritage Library. Sarkar demonstrates that Mughal statecraft itself fused Persian, Egyptian, Abbasid, and Indian village institutions.",
        citationId: "akMughal",
      },
    ],
    entities: [
      {
        id: "e-panipat-context",
        kind: "event",
        facet: "conflict",
        name: "Mughal Gunpowder & Coastal Expansion",
        subtitle: "From Panipat (1526) to the conquest of Gujarat's ports (1573)",
        dateLabel: "1526–1607 CE",
        region: "south-asia",
        coords: [72.83, 21.17],
        shortBlurb:
          "Central Asian steppe cavalry paired with Ottoman-style matchlocks forged an empire linking inland Agra to the Arabian Sea.",
        longBlurb:
          "By controlling Cambay and Surat, the Mughal Treasury drew silver bullion directly from Red Sea and Indian Ocean spice traffic while regulating foreign maritime factories by imperial farman.",
        ...optMedia("media", imgPanipat),
        linkedDossierSlug: "year-1543",
        citations: ["akMughal", "cliopatria"],
      },
      {
        id: "e-siam-embassy",
        kind: "event",
        facet: "exchange",
        name: "The 1607 Siamese Embassy to Holland",
        subtitle: "Southeast Asian diplomacy seeking Dutch shipwrights",
        dateLabel: "9 December 1607",
        region: "southeast-asia-oceania",
        coords: [100.57, 14.35],
        shortBlurb:
          "Envoys from King Ekathotsarot of Ayutthaya boarded ship at Bantam carrying rubies to recruit European shipwrights.",
        longBlurb:
          "Recorded firsthand by Towerson, the ambassadors pushed back angrily against rumors that Siam needed Dutch goods — insisting their king sought technical artisans on equal footing.",
        citations: ["plEic1"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["plEic1", "akMughal", "cliopatria", "wdSpine"]),
  };

  const vijayanagaraDossier: Dossier = {
    schemaVersion: 1,
    slug: "vijayanagara-1520",
    kind: "place",
    title: "Vijayanagara at Its Zenith",
    subtitle:
      "Hampi, the Tungabhadra metropolis where Hormuz horses met Deccan diamonds and Telugu poetry",
    eraLabel: "Early Modern · 1500–1550 CE",
    focalYear: 1520,
    yearSpan: [1500, 1550],
    region: "south-asia",
    coords: [76.46, 15.335],
    zoom: 4.3,
    historianIntro: {
      headline:
        "One of the largest cities on Earth in 1520 thrived because an inland empire plugged itself into two oceans.",
      paragraphs: [
        "Set among granite boulders beside the Tungabhadra River, Vijayanagara under Krishnadevaraya struck foreign travelers as astonishingly prosperous and cosmopolitan. Portuguese chronicler Domingo Paes compared it in size to Rome, marveling at stone aqueducts, tank irrigation, and broad markets overflowing with precious stones and silk.",
        "Yet its military strength rested on an ocean-spanning dependency: South India lacked prime cavalry horse-breeding pastures, so Vijayanagara allied with Portuguese Goa to secure Arab and Persian warhorses shipped through Hormuz ahead of its northern Deccan Sultanate rivals.",
      ],
      watchFor: [
        "Notice cultural cross-pollination: Krishnadevaraya honored Tirumaladevi and Chinnadevi at Tirupati and patronized Kannada, Tamil, Sanskrit, and Telugu — authoring the Telugu classic Amuktamalyada himself.",
        "After 1542, factional succession pushed real power to regent Rama Raya, whose shifting alliances culminated in the 1565 cataclysm at Talikota.",
      ],
      citations: ["wpVijayanagara", "wsPaes", "cliopatria"],
    },
    connections: [
      {
        id: "arc-hormuz-goa-hampi",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Hormuz (Persian Gulf)", coords: [56.45, 27.06] },
        to: { name: "Goa → Vijayanagara", coords: [76.46, 15.335] },
        yearSpan: [1510, 1550],
        label: "Arabian & Persian Warhorse Trade",
        summary:
          "Vijayanagara purchased thousands of imported warhorses annually via Portuguese-held Goa.",
        citations: ["wpVijayanagara", "wsPaes"],
      },
      {
        id: "arc-raichur-conflict",
        kind: "conflict",
        lenses: ["shocks"],
        from: { name: "Vijayanagara", coords: [76.46, 15.335] },
        to: { name: "Raichur Doab (Bijapur frontier)", coords: [77.35, 16.2] },
        yearSpan: [1520, 1521],
        label: "Battle of Raichur (1520)",
        summary:
          "Krishnadevaraya decisively recaptured the Raichur fortress from Ismail Adil Shah using matchlocks and cavalry.",
        citations: ["wpVijayanagara", "wsPaes"],
      },
      {
        id: "arc-hampi-lisbon",
        kind: "diplomacy",
        lenses: ["voices", "beliefs"],
        from: { name: "Vijayanagara", coords: [76.46, 15.335] },
        to: { name: "Lisbon", coords: [-9.14, 38.72] },
        yearSpan: [1520, 1537],
        label: "Chronicles of Domingo Paes & Fernão Nunes",
        summary:
          "Detailed Portuguese eyewitness memoirs preserving street-level details of Vijayanagara's Mahanavami festival and bazaars.",
        citations: ["wsPaes"],
      },
    ],
    dynastyTree: [
      {
        id: "v-harihara",
        name: "Harihara I & Bukka Raya I",
        role: "Sangama Founders",
        reignLabel: "1336–1377 CE",
        startYear: 1336,
        endYear: 1377,
        parentIds: [],
        edgeKind: "parent",
        blurb: "Founded the kingdom on the Tungabhadra frontier in 1336.",
        citations: ["wpVijayanagara"],
      },
      {
        id: "v-narasimha",
        name: "Saluva Narasimha",
        role: "Saluva Dynasty Founder",
        reignLabel: "1485–1491 CE",
        startYear: 1485,
        endYear: 1491,
        parentIds: ["v-harihara"],
        edgeKind: "usurper",
        blurb:
          "Replaced Sangama kings and began systematically monopolizing coastal horse imports.",
        citations: ["wpVijayanagara"],
      },
      {
        id: "v-krishna",
        name: "Krishnadevaraya (Tuluva)",
        role: "Emperor & Poet-King",
        reignLabel: "1509–1529 CE",
        startYear: 1509,
        endYear: 1529,
        parentIds: ["v-narasimha"],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Empire's apogee: defeated Bijapur at Raichur (1520), campaigned to Odisha, and authored Amuktamalyada.",
        ...optMedia("portrait", imgChinnadevi),
        citations: ["wpVijayanagara"],
      },
      {
        id: "v-tirumaladevi",
        name: "Tirumaladevi & Chinnadevi",
        role: "Chief Queens & Temple Patrons",
        reignLabel: "1509–1529 CE",
        startYear: 1509,
        endYear: 1529,
        parentIds: ["v-krishna"],
        edgeKind: "consort",
        blurb:
          "Prominent Vijayanagara queens commemorated in bronze beside Krishnadevaraya at Tirumala; major patrons of South Indian temples and irrigation tanks.",
        ...optMedia("portrait", imgChinnadevi),
        citations: ["wpVijayanagara"],
      },
      {
        id: "v-achyuta",
        name: "Achyuta Deva Raya",
        role: "Emperor (Tuluva)",
        reignLabel: "1529–1542 CE",
        startYear: 1529,
        endYear: 1542,
        parentIds: ["v-krishna"],
        edgeKind: "sibling",
        blurb:
          "Half-brother of Krishnadevaraya who navigated rising court factions and Gajapati pressures.",
        citations: ["wpVijayanagara"],
      },
      {
        id: "v-ramaraya",
        name: "Aliya Rama Raya (Aravidu)",
        role: "De Facto Regent",
        reignLabel: "1542–1565 CE",
        startYear: 1542,
        endYear: 1565,
        parentIds: ["v-krishna"],
        edgeKind: "predecessor",
        blurb:
          "Son-in-law of Krishnadevaraya who wielded real power while Sadasiva Raya sat on the throne.",
        ...optMedia("portrait", imgRamaRaya),
        citations: ["wpVijayanagara"],
      },
    ],
    contemporaries: [
      {
        id: "c-mirabai-1520",
        name: "Mirabai",
        role: "Rajput Bhakti Poet & Mystic",
        place: "Mewar → Dwarka",
        region: "south-asia",
        birthYear: 1498,
        deathYear: 1547,
        blurb:
          "Composed devotional padas sung across North & West India while Purandara Dasa shaped Carnatic music in Vijayanagara.",
        citations: ["wdSpine"],
      },
      {
        id: "c-babur-1520",
        name: "Babur",
        role: "King of Kabul / Mughal Founder",
        place: "Kabul → Delhi",
        region: "central-asia-steppe",
        birthYear: 1483,
        deathYear: 1530,
        blurb:
          "Praised Krishnadevaraya in the Baburnama as the wealthiest and most powerful king in Hindustan.",
        ...optMedia("portrait", imgBabur),
        citations: ["wpVijayanagara", "wdSpine"],
      },
      {
        id: "c-suleiman-1520",
        name: "Suleiman the Magnificent",
        role: "Ottoman Sultan",
        place: "Constantinople",
        region: "west-asia-north-africa",
        birthYear: 1494,
        deathYear: 1566,
        blurb:
          "Ascended the Ottoman throne in 1520, the exact year Krishnadevaraya crushed Bijapur at Raichur.",
        ...optMedia("portrait", imgSuleiman),
        citations: ["wdSpine"],
      },
      {
        id: "c-copernicus-1520",
        name: "Nicolaus Copernicus",
        role: "Astronomer & Canon",
        place: "Frombork",
        region: "europe",
        birthYear: 1473,
        deathYear: 1543,
        blurb:
          "Quietly refining heliocentric planetary calculations while stone masons carved Vittala's musical pillars.",
        ...optMedia("portrait", imgCopernicus),
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-paes-1520",
        archive: "wikisource",
        title: "Domingo Paes — Entering the Bazaar of Vijayanagara",
        author: "Domingo Paes",
        dateline: "c. 1520 · Vijayanagara (tr. Robert Sewell)",
        year: 1520,
        origin: { name: "Vijayanagara (Hampi)", coords: [76.46, 15.335] },
        destination: { name: "Lisbon", coords: [-9.14, 38.72] },
        arcId: "arc-hampi-lisbon",
        excerpt:
          "The size of this city I do not write here, because it cannot all be seen from any one spot... What I saw seemed to me as large as Rome, and very beautiful to the sight; there are many groves of trees within it, and many conduits of water which flow into the midst of it.",
        editorialContext:
          "Written by a Portuguese horse-trader guest who witnessed the royal court at first hand during Krishnadevaraya's reign.",
        citationId: "wsPaes",
      },
    ],
    entities: [
      {
        id: "e-hampi-city",
        kind: "artifact",
        facet: "daily-life",
        name: "The Imperial Capital at Hampi",
        subtitle: "Aqueducts, bazaars, and granite temple complexes",
        dateLabel: "1500–1550 CE",
        region: "south-asia",
        coords: [76.46, 15.335],
        shortBlurb:
          "Granite-walled urban core sustaining ~500,000 inhabitants via monumental Tungabhadra canals.",
        longBlurb:
          "Today a UNESCO World Heritage ruin, in 1520 Vijayanagara ranked alongside Beijing, Cairo, and Istanbul among Earth's most populous cities.",
        ...optMedia("media", imgHampi),
        citations: ["wpVijayanagara", "wsPaes"],
      },
      {
        id: "e-amuktamalyada",
        kind: "work",
        facet: "craft",
        name: "Āmuktamālyada",
        subtitle: "Krishnadevaraya's Telugu epic on statecraft and devotion",
        dateLabel: "c. 1517–1525 CE",
        region: "south-asia",
        shortBlurb:
          "A poetic treatise advising kings to protect maritime traders arriving from distant seas.",
        longBlurb:
          "Notably, the monarch urges kings to secure foreign harbors and treat merchants bearing elephants and horses with honor — linking court literature directly to monsoon economics.",
        qid: "Q15689863",
        ...optMedia("media", imgAmukta),
        citations: ["wpVijayanagara"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpVijayanagara", "wsPaes", "cliopatria", "wdSpine"]),
  };

  const year1543Dossier: Dossier = {
    schemaVersion: 1,
    slug: "year-1543",
    kind: "year",
    title: "1543 CE: Revolutions in Sky, Body & Gunpowder",
    subtitle:
      "The year humanity moved the Earth, mapped the human corpse, and carried matchlocks to Japan",
    eraLabel: "Global Year · 1543 CE",
    focalYear: 1543,
    yearSpan: [1543, 1543],
    region: "europe",
    coords: [25, 25],
    zoom: 1.9,
    historianIntro: {
      headline:
        "Few single years altered human perception from the stars down to human arteries and gunpowder.",
      paragraphs: [
        "Within months of each other in 1543, two printed books shattered thousand-year-old consensus: in Nuremberg, Nicolaus Copernicus held the newly printed pages of De revolutionibus displacing Earth from the center of the cosmos; in Basel, 28-year-old Andreas Vesalius published De humani corporis fabrica, overturning Galenic anatomy through direct dissection.",
        "Yet 1543 was equally transformative far beyond European print shops. Off southern Kyushu, a Chinese junk carrying shipwrecked Portuguese traders landed at Tanegashima — introducing matchlock firearms that Japanese smiths rapidly mastered and adapted into tanegashima teppō, reshaping East Asian warfare within a decade.",
        "In East Africa, Empress Seble Wongel and Emperor Gelawdewos joined surviving Portuguese musketeers near Lake Tana to defeat Adal armies at Wayna Daga, while in North India Sher Shah Suri reformed highways, postal relays, and the standardized silver rupiya.",
      ],
      watchFor: [
        "Global simultaneity: matchlocks reached Japan aboard Chinese captain Wang Zhi's junk, proving East Asian maritime smuggling linked empires.",
        "Notice Queen Catherine Parr in England (married 1543) becoming the first woman to publish prose under her own name in English, alongside Solomonic strategist Empress Seble Wongel in Ethiopia.",
      ],
      citations: ["wp1543", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-tanegashima-1543",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: { name: "Malacca / Macao Trade Lane", coords: [113.54, 22.19] },
        to: { name: "Tanegashima, Japan", coords: [130.98, 30.6] },
        yearSpan: [1543, 1543],
        label: "Arrival of Matchlock Firearms in Japan",
        summary:
          "Chinese junk driven ashore at Tanegashima delivered Portuguese matchlocks to Lord Tanegashima Tokitaka.",
        citations: ["wp1543"],
      },
      {
        id: "arc-wayna-daga-1543",
        kind: "conflict",
        lenses: ["shocks"],
        from: { name: "Portuguese Goa", coords: [73.83, 15.49] },
        to: { name: "Lake Tana, Ethiopia", coords: [37.5, 11.8] },
        yearSpan: [1541, 1543],
        label: "Battle of Wayna Daga (Feb 21, 1543)",
        summary:
          "Ethiopian–Portuguese coalition defeated Adal Sultanate forces, ending the Ethiopian–Adal War.",
        citations: ["wp1543"],
      },
      {
        id: "arc-copernicus-vesalius",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: { name: "Nuremberg / Frombork", coords: [11.08, 49.45] },
        to: { name: "Basel / Padua", coords: [7.59, 47.56] },
        yearSpan: [1543, 1543],
        label: "Twin Print Revolutions of 1543",
        summary:
          "Heliocentric astronomy and empirical human anatomy rolled off printing presses in the same year.",
        dossierSlug: "florence-venice-anatomy-1510",
        citations: ["wp1543"],
      },
    ],
    dynastyTree: [
      {
        id: "y-gelawdewos",
        name: "Gelawdewos & Empress Seble Wongel",
        role: "Solomonic Ethiopia",
        reignLabel: "1540–1559 CE",
        startYear: 1540,
        endYear: 1559,
        parentIds: [],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Saved the Ethiopian highlands at Wayna Daga (1543) through joint diplomatic coalitions.",
        ...optMedia("portrait", imgGelawdewos),
        citations: ["wp1543"],
      },
      {
        id: "y-shershah",
        name: "Sher Shah Suri",
        role: "Sultan of Delhi (Sur Empire)",
        reignLabel: "1540–1545 CE",
        startYear: 1540,
        endYear: 1545,
        parentIds: [],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Standardized the 178-grain silver rupiya and rebuilt the Grand Trunk Road from Bengal to Punjab.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-copernicus-43",
        name: "Nicolaus Copernicus",
        role: "Astronomer",
        place: "Frombork",
        region: "europe",
        birthYear: 1473,
        deathYear: 1543,
        blurb:
          "Died May 24, 1543, reportedly touching the first printed copy of De revolutionibus on his deathbed.",
        ...optMedia("portrait", imgCopernicus),
        citations: ["wp1543"],
      },
      {
        id: "c-vesalius-43",
        name: "Andreas Vesalius",
        role: "Anatomist",
        place: "Padua / Basel",
        region: "europe",
        birthYear: 1514,
        deathYear: 1564,
        blurb:
          "Only 28 when he published the Fabrica in Basel, transforming medicine into observational science.",
        ...optMedia("portrait", imgVesalius),
        citations: ["wp1543"],
      },
      {
        id: "c-parr-43",
        name: "Queen Catherine Parr",
        role: "English Author & Queen Consort",
        place: "London",
        region: "europe",
        birthYear: 1512,
        deathYear: 1548,
        blurb:
          "Married Henry VIII in July 1543 and soon published Prayers or Meditations under her own name in London.",
        ...optMedia("portrait", imgCatherineParr),
        citations: ["wdSpine"],
      },
      {
        id: "c-akbar-infant",
        name: "Akbar (1 year old)",
        role: "Future Mughal Emperor",
        place: "Umarkot / Kandahar",
        region: "south-asia",
        birthYear: 1542,
        deathYear: 1605,
        blurb:
          "Born in exile in Sindh in 1542 while Humayun retreated before Sher Shah Suri toward Safavid Iran.",
        citations: ["wdSpine"],
      },
      {
        id: "c-tokugawa-infant",
        name: "Tokugawa Ieyasu (born 1543)",
        role: "Future Shogun",
        place: "Okazaki, Japan",
        region: "east-asia",
        birthYear: 1543,
        deathYear: 1616,
        blurb: "Born in January 1543 — the very year firearms landed on Tanegashima.",
        citations: ["wp1543"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-de-rev",
        kind: "work",
        facet: "craft",
        name: "De revolutionibus orbium coelestium",
        subtitle: "Nicolaus Copernicus · Nuremberg, 1543",
        dateLabel: "Spring 1543",
        region: "europe",
        coords: [11.08, 49.45],
        shortBlurb:
          "Mathematical model placing the Sun rather than Earth at the center of planetary orbits.",
        longBlurb:
          "Printed by Johannes Petreius in Nuremberg with an anonymous preface by Andreas Osiander, igniting a century-long shift in physics.",
        ...optMedia("media", imgCopernicus),
        citations: ["wp1543"],
      },
      {
        id: "e-fabrica",
        kind: "work",
        facet: "craft",
        name: "De humani corporis fabrica",
        subtitle: "Andreas Vesalius · Basel, 1543",
        dateLabel: "June 1543",
        region: "europe",
        coords: [7.59, 47.56],
        shortBlurb:
          "Seven lavishly illustrated volumes grounded in direct human dissection rather than ancient dogma.",
        longBlurb:
          "Containing over 200 anatomical woodcuts prepared in Venice, Fabrica exposed over two hundred errors in Galen's animal-derived anatomy.",
        qid: "Q1233009",
        ...optMedia("media", imgFabrica),
        citations: ["wp1543"],
      },
      {
        id: "e-tanegashima",
        kind: "event",
        facet: "exchange",
        name: "Matchlocks Land on Tanegashima",
        subtitle: "First European firearms reach Japan via Chinese maritime trade",
        dateLabel: "September 1543",
        region: "east-asia",
        coords: [130.98, 30.6],
        shortBlurb:
          "Japanese swordsmiths reverse-engineered two Portuguese arquebuses within months.",
        longBlurb:
          "Within two generations, Japan was producing more firearms per year than many European kingdoms — illustrating rapid technological diffusion.",
        qid: "Q358057",
        ...optMedia("media", imgTanegashima),
        citations: ["wp1543"],
      },
      {
        id: "e-wayna-daga",
        kind: "event",
        facet: "conflict",
        name: "Battle of Wayna Daga",
        subtitle: "Empress Seble Wongel's Ethiopia & Portuguese survivors vs. Adal",
        dateLabel: "21 February 1543",
        region: "africa",
        coords: [37.5, 11.8],
        shortBlurb:
          "Joint Ethiopian–Portuguese force turned the tide of the Ethiopian–Adal War near Lake Tana.",
        longBlurb:
          "Empress Mother Seble Wongel personally sheltered surviving musketeers and coordinated Gelawdewos's counteroffensive.",
        ...optMedia("media", imgGelawdewos),
        citations: ["wp1543"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wp1543", "wdSpine", "cliopatria"]),
  };

  const constantinopleDossier: Dossier = {
    schemaVersion: 1,
    slug: "constantinople-1425",
    kind: "place",
    title: "Constantinople: Fifty Years at the Gate",
    subtitle: "Sieges, scholar refugees, and Mediterranean trade before the final wall fell",
    eraLabel: "Late Medieval · 1401–1450 CE",
    focalYear: 1425,
    yearSpan: [1401, 1450],
    region: "west-asia-north-africa",
    coords: [28.98, 41.01],
    zoom: 4.1,
    historianIntro: {
      headline:
        "The fall of Constantinople in 1453 was not sudden; it was a fifty-year siege, reprieve, and cultural exodus.",
      paragraphs: [
        "In 1402, Constantinople survived only because Timur's Central Asian army smashed Ottoman Sultan Bayezid I at Ankara — triggering an eleven-year Ottoman civil war that bought Byzantium half a century.",
        "Yet even inside a hollowed-out imperial city, Constantinople pulsed as a crossroads: Genoese merchants held Galata across the Golden Horn, Ottoman cannon first battered the Theodosian Walls in 1422, and Greek humanists like Manuel Chrysoloras carried ancient manuscripts across the Adriatic to ignite the Italian Renaissance.",
      ],
      watchFor: [
        "The Battle of Ankara (1402) shows how events on the Central Asian steppe directly altered Eastern Europe and Renaissance Italy.",
        "Italian Greek chairs in Florence were staffed by Byzantine diplomats seeking Western aid against the Ottomans.",
      ],
      citations: ["wpConstantinople", "cliopatria", "wdSpine"],
    },
    connections: [
      {
        id: "arc-ankara-const",
        kind: "conflict",
        lenses: ["shocks"],
        from: { name: "Samarkand (Timurid Empire)", coords: [66.96, 39.65] },
        to: { name: "Ankara / Anatolia", coords: [32.86, 39.93] },
        yearSpan: [1402, 1402],
        label: "Timur's Campaign Breaks Ottoman Blockade",
        summary:
          "Timur marched west to defeat Bayezid I in July 1402, lifting Bayezid's eight-year blockade of Constantinople.",
        citations: ["wpConstantinople"],
      },
      {
        id: "arc-const-florence",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: { name: "Constantinople", coords: [28.98, 41.01] },
        to: { name: "Florence & Venice", coords: [11.25, 43.77] },
        yearSpan: [1400, 1450],
        label: "Greek Manuscripts & Scholars Migrate West",
        summary:
          "Byzantine scholar-diplomats brought Plato, Ptolemy's Geography, and Greek philology to Italian humanists.",
        citations: ["wpConstantinople"],
      },
    ],
    dynastyTree: [
      {
        id: "p-manuel2",
        name: "Manuel II Palaiologos",
        role: "Byzantine Emperor",
        reignLabel: "1391–1425 CE",
        startYear: 1391,
        endYear: 1425,
        parentIds: [],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Traveled to Paris and London seeking aid; leveraged Timur's 1402 victory via the Treaty of Gallipoli.",
        ...optMedia("portrait", imgManuel),
        citations: ["wpConstantinople"],
      },
      {
        id: "p-john8",
        name: "John VIII Palaiologos",
        role: "Byzantine Emperor",
        reignLabel: "1425–1448 CE",
        startYear: 1425,
        endYear: 1448,
        parentIds: ["p-manuel2"],
        edgeKind: "parent",
        blurb:
          "Endured Murad II's 1422 cannon siege and sailed to Italy for the Council of Florence (1439).",
        citations: ["wpConstantinople"],
      },
      {
        id: "p-const11",
        name: "Constantine XI Palaiologos",
        role: "Last Byzantine Emperor",
        reignLabel: "1449–1453 CE",
        startYear: 1449,
        endYear: 1453,
        parentIds: ["p-manuel2"],
        edgeKind: "parent",
        blurb: "Brother of John VIII who fell defending the St. Romanus Gate on 29 May 1453.",
        ...optMedia("portrait", imgConstantine),
        citations: ["wpConstantinople"],
      },
    ],
    contemporaries: [
      {
        id: "c-pizan-const",
        name: "Christine de Pizan",
        role: "Author & Poet",
        place: "Venice → Paris",
        region: "europe",
        birthYear: 1364,
        deathYear: 1430,
        blurb:
          "Venetian-born French writer who earned her living by her pen and wrote Book of the City of Ladies (1405).",
        citations: ["wdSpine"],
      },
      {
        id: "c-timur-const",
        name: "Timur (Tamerlane)",
        role: "Timurid Amir",
        place: "Samarkand",
        region: "central-asia-steppe",
        birthYear: 1336,
        deathYear: 1405,
        blurb:
          "Sacked Delhi (1398), Damascus, and defeated Bayezid at Ankara (1402) before dying marching toward Ming China.",
        ...optMedia("portrait", imgTimur),
        citations: ["wpConstantinople"],
      },
      {
        id: "c-gutenberg-const",
        name: "Johannes Gutenberg",
        role: "Printer & Goldsmith",
        place: "Mainz / Strasbourg",
        region: "europe",
        birthYear: 1400,
        deathYear: 1468,
        blurb:
          "Developed movable metal type in the 1440s — ensuring refugee Greek manuscripts printed across Europe.",
        citations: ["wdSpine"],
      },
      {
        id: "c-sejong-const",
        name: "Sejong the Great",
        role: "King of Joseon",
        place: "Hanseong (Seoul)",
        region: "east-asia",
        birthYear: 1397,
        deathYear: 1450,
        blurb:
          "Promulgated the Hangul alphabet in 1443–1446 so ordinary Koreans could read without Classical Chinese.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-ankara-1402",
        kind: "event",
        facet: "conflict",
        name: "Battle of Ankara",
        subtitle: "Timurid Empire vs. Ottoman Sultanate",
        dateLabel: "28 July 1402",
        region: "west-asia-north-africa",
        coords: [32.86, 39.93],
        shortBlurb:
          "Bayezid I captured on the Çubuk plain after Timur diverted the army's water supply.",
        longBlurb:
          "One of medieval Eurasia's largest field clashes, pitting Anatolian/Balkan levies and Serbian knights against Timurid horse archers.",
        ...optMedia("media", imgBayezid),
        citations: ["wpConstantinople"],
      },
      {
        id: "e-chrysoloras",
        kind: "person",
        facet: "beliefs",
        name: "Manuel Chrysoloras",
        subtitle: "Byzantine Envoy & First Greek Professor in Florence",
        dateLabel: "c. 1350–1415 CE",
        region: "europe",
        coords: [11.25, 43.77],
        shortBlurb:
          "Authored the Erotemata grammar and sparked Greek humanist learning across Renaissance Italy.",
        longBlurb:
          "Dispatched by Manuel II to rally European support, Chrysoloras reshaped European scholarship far more lastingly than any crusade.",
        ...optMedia("media", imgChrysoloras),
        citations: ["wpConstantinople"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpConstantinople", "cliopatria", "wdSpine"]),
  };

  const timbuktuDossier: Dossier = {
    schemaVersion: 1,
    slug: "timbuktu-1325",
    kind: "place",
    title: "Timbuktu & the Mali Golden Age",
    subtitle: "Saharan gold routes, Sankore manuscripts, and Mansa Musa's Afro-Eurasian shockwave",
    eraLabel: "High Medieval · 1300–1350 CE",
    focalYear: 1325,
    yearSpan: [1300, 1350],
    region: "africa",
    coords: [-3.01, 16.77],
    zoom: 3.6,
    historianIntro: {
      headline:
        "Fourteenth-century Europe put an African king on its premier world map because West African gold fueled Mediterranean mints.",
      paragraphs: [
        "When Mansa Musa rode across the Sahara toward Cairo and Mecca in 1324 with thousands of retainers and tons of alluvial gold, he spent so lavishly in Cairo that gold bullion fell in value across Egypt and the Mediterranean for over a decade.",
        "Upon his return, Timbuktu bloomed at the bend of the Niger River where camel caravans from Taghaza salt mines met river canoes laden with Bambuk and Bure gold. Scholars, jurists, and architects — including Andalusian poet-architect Abu Ishaq al-Sahili — built mosques and madrasas whose manuscript collections still number in the hundreds of thousands.",
      ],
      watchFor: [
        "The Catalan Atlas (1375): European cartographers in Mallorca placed Mansa Musa at the center of world wealth because trans-Saharan gold underwrote European and Mamluk coinage.",
        "Ibn Battuta's 1352–1353 visit leaves one of the sharpest pre-colonial eyewitness portraits of justice, safety on trade roads, and literacy in West Africa.",
      ],
      citations: ["wpTimbuktu", "cliopatria"],
    },
    connections: [
      {
        id: "arc-mali-cairo-mecca",
        kind: "trade",
        lenses: ["routes", "beliefs"],
        from: { name: "Niani / Timbuktu (Mali)", coords: [-3.01, 16.77] },
        to: { name: "Cairo & Mecca", coords: [31.24, 30.04] },
        yearSpan: [1324, 1325],
        label: "Mansa Musa's 1324 Hajj & Gold Route",
        summary:
          "Connected West Africa directly with Mamluk Egypt, the Hejaz, and Mediterranean gold markets.",
        citations: ["wpTimbuktu"],
      },
      {
        id: "arc-fez-timbuktu",
        kind: "pilgrimage",
        lenses: ["voices", "beliefs"],
        from: { name: "Fez / Tangier (Morocco)", coords: [-5.81, 35.76] },
        to: { name: "Timbuktu", coords: [-3.01, 16.77] },
        yearSpan: [1352, 1353],
        label: "Ibn Battuta's Trans-Saharan Journey",
        summary:
          "The Moroccan jurist crossed the Sahara from Sijilmasa to Taghaza salt pans and the Mali court.",
        citations: ["wpTimbuktu"],
      },
    ],
    dynastyTree: [
      {
        id: "m-sundiata",
        name: "Sundiata Keita",
        role: "Founder of the Mali Empire",
        reignLabel: "c. 1235–1255 CE",
        startYear: 1235,
        endYear: 1255,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "United Mandinka clans after the Battle of Kirina and forged the Kouroukan Fouga charter.",
        citations: ["wpTimbuktu"],
      },
      {
        id: "m-abubakr2",
        name: "Mansa Muhammad ibn Qu (Abu Bakr II)",
        role: "Mansa of Mali",
        reignLabel: "c. 1307–1312 CE",
        startYear: 1307,
        endYear: 1312,
        parentIds: ["m-sundiata"],
        edgeKind: "predecessor",
        blurb:
          "Said by Mansa Musa in Cairo to have abdicated to personally lead an Atlantic ocean expedition.",
        citations: ["wpTimbuktu"],
      },
      {
        id: "m-musa",
        name: "Mansa Musa I",
        role: "Mansa of Mali",
        reignLabel: "1312–1337 CE",
        startYear: 1312,
        endYear: 1337,
        parentIds: ["m-abubakr2"],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Expanded Mali to Gao and Timbuktu; built the Djinguereber Mosque and anchored Timbuktu's scholarship.",
        ...optMedia("portrait", imgMusa),
        citations: ["wpTimbuktu"],
      },
      {
        id: "m-suleyman",
        name: "Mansa Suleyman",
        role: "Mansa of Mali",
        reignLabel: "1341–1360 CE",
        startYear: 1341,
        endYear: 1360,
        parentIds: ["m-musa"],
        edgeKind: "sibling",
        blurb: "Brother of Mansa Musa whose orderly administration impressed Ibn Battuta in 1352.",
        citations: ["wpTimbuktu"],
      },
    ],
    contemporaries: [
      {
        id: "c-battuta",
        name: "Ibn Battuta",
        role: "Moroccan Jurist & Traveler",
        place: "Tangier → Mali → Delhi → China",
        region: "west-asia-north-africa",
        birthYear: 1304,
        deathYear: 1369,
        blurb:
          "Served in Delhi's court under Muhammad bin Tughluq before crossing the Sahara to Timbuktu in 1352.",
        ...optMedia("portrait", imgBattuta),
        citations: ["wpTimbuktu"],
      },
      {
        id: "c-tirin-tughluq",
        name: "Muhammad bin Tughluq",
        role: "Sultan of Delhi",
        place: "Delhi / Daulatabad",
        region: "south-asia",
        birthYear: 1290,
        deathYear: 1351,
        blurb:
          "Ruled most of the Indian subcontinent while Timbuktu flourished — employing Ibn Battuta as Qazi of Delhi.",
        citations: ["wdSpine"],
      },
      {
        id: "c-lalded-1325",
        name: "Lal Ded (Lalleshwari)",
        role: "Kashmiri Mystic Poet",
        place: "Pampore, Kashmir",
        region: "south-asia",
        birthYear: 1320,
        deathYear: 1392,
        blurb:
          "Revolutionized Kashmiri poetry with her mystical vakhs blending Shaiva and Sufi insight.",
        citations: ["wdSpine"],
      },
    ],
    voices: [],
    entities: [
      {
        id: "e-sankore",
        kind: "artifact",
        facet: "beliefs",
        name: "Sankore Madrasah & Timbuktu Manuscripts",
        subtitle: "Centers of astronomy, jurisprudence, poetry, and history",
        dateLabel: "1325–1500 CE",
        region: "africa",
        coords: [-3.01, 16.77],
        shortBlurb: "Scholars traded books across the Sahara as eagerly as gold and salt.",
        longBlurb:
          "Leo Africanus later remarked that manuscripts sold in Timbuktu fetched higher profit than almost any other merchandise brought from North Africa.",
        ...optMedia("media", imgSankore),
        citations: ["wpTimbuktu"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["wpTimbuktu", "cliopatria", "wdSpine"]),
  };

  const cambridgeNewtonDossier: Dossier = {
    schemaVersion: 1,
    slug: "cambridge-1692",
    kind: "place",
    title: "Cambridge → Westminster: Newton's Correspondence",
    subtitle:
      "Four letters probing gravity, infinite space, and comets across 17th-century England",
    eraLabel: "Early Modern · 1692–1693 CE",
    focalYear: 1692,
    yearSpan: [1687, 1693],
    region: "europe",
    coords: [0.12, 52.21],
    zoom: 5.0,
    historianIntro: {
      headline:
        "Five years after publishing the Principia, Isaac Newton worked out the physics of infinite universes in four private letters.",
      paragraphs: [
        "Reverend Richard Bentley had been invited to deliver the inaugural Boyle Lectures in London defending order in the cosmos — and wrote to Trinity College asking how Newtonian gravity actually behaved if matter filled infinite space.",
        "Digitized in Paper Lanterns verbatim with its historic long-s typography, Newton's December 10, 1692 reply reveals a mind wrestling in real time with gravitational collapse, planetary orbital velocity, and Flamsteed's comet sightings.",
      ],
      watchFor: [
        "Note the Old Style (Julian) English calendar on the dateline: Britain did not switch to Gregorian until 1752.",
        "Toggle 'Modern Spelling' on Newton's letter to compare authentic 1692 long-s typography (Treatiſe, Syſtem) with modern reading.",
      ],
      citations: ["plNewton", "wdSpine"],
    },
    connections: [
      {
        id: "arc-cambridge-london-1692",
        kind: "letter",
        lenses: ["voices", "craft"],
        from: { name: "Trinity College, Cambridge", coords: [0.117, 52.207] },
        to: { name: "Park Street, Westminster", coords: [-0.13, 51.5] },
        yearSpan: [1692, 1693],
        label: "Newton → Richard Bentley Correspondence",
        summary:
          "Four landmark letters debating whether gravity in infinite space could form stars without divine tuning.",
        citations: ["plNewton"],
      },
    ],
    dynastyTree: [],
    contemporaries: [
      {
        id: "c-aurangzeb-1692",
        name: "Aurangzeb (Alamgir)",
        role: "Mughal Emperor",
        place: "Deccan Campaign",
        region: "south-asia",
        birthYear: 1618,
        deathYear: 1707,
        blurb:
          "Authoring Persian Ruqaat-i-Alamgiri letters (also preserved in Paper Lanterns) while Newton wrote Bentley.",
        citations: ["wdSpine"],
      },
      {
        id: "c-merian-1692",
        name: "Maria Sibylla Merian",
        role: "Naturalist & Scientific Illustrator",
        place: "Amsterdam → Suriname",
        region: "europe",
        birthYear: 1647,
        deathYear: 1717,
        blurb:
          "Pioneering metamorphic insect observation in Amsterdam before sailing at 52 to document tropical entomology in Suriname.",
        citations: ["wdSpine"],
      },
      {
        id: "c-basho-1692",
        name: "Matsuo Bashō",
        role: "Japanese Haikai Poet",
        place: "Edo, Japan",
        region: "east-asia",
        birthYear: 1644,
        deathYear: 1694,
        blurb:
          "Revising The Narrow Road to the Deep North in Edo while Newton wrote about stars in Cambridge.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-newton-1692",
        archive: "paper-lanterns",
        title: "Letter I · Sir Isaac Newton to the Reverend Dr. Richard Bentley",
        author: "Is. Newton",
        recipient: "Rev. Dr. Richard Bentley, Bishop of Worcester's House, Westminster",
        dateline: "Cambridge, Decemb. 10, 1692. (Julian Old Style)",
        year: 1692,
        origin: { name: "Cambridge", coords: [0.117, 52.207] },
        destination: { name: "Westminster, London", coords: [-0.13, 51.5] },
        arcId: "arc-cambridge-london-1692",
        excerpt: archives.newtonBentley1692,
        modernizedExcerpt: archives.newtonBentley1692Modern,
        editorialContext:
          "Preserved verbatim with historic long-s orthography from Paper Lanterns' Scientific & Philosophical Letters collection.",
        citationId: "plNewton",
      },
    ],
    entities: [
      {
        id: "e-elizabeth-precedent",
        kind: "person",
        facet: "craft",
        name: "Elizabethan-to-Newtonian Royal Society Lineage",
        subtitle: "From maritime chartering to natural philosophy",
        dateLabel: "1600–1692 CE",
        region: "europe",
        shortBlurb:
          "Royal navigation and oceanic trade helped spur England's astronomical and mathematical academies.",
        longBlurb:
          "From Elizabeth I's 1600 East India Charter to Greenwich Observatory measurements cited in Newton's 1692 letter, oceanic navigation and astronomy grew side by side.",
        ...optMedia("media", imgElizabeth),
        linkedDossierSlug: "indian-ocean-1607",
        citations: ["plNewton", "plEic1"],
      },
    ],
    relatedCards: [],
    sources: collectSources(["plNewton", "plEic1", "wdSpine"]),
  };

  const muzirisDossier = buildMuzirisDossier(archives, {
    papyrus: imgPapyrus,
    goldDinar: imgGoldDinar,
  });
  const tenochtitlanDossier = buildTenochtitlanDossier(archives, {
    cortes: imgCortes,
    valleMexico: imgValleMexico,
    iximche: imgIximche,
  });

  const [earlyDossiers, laterDossiers, s3Dossiers, s4Ancient, s4Medieval, coreCompiled] =
    await Promise.all([
      buildHarvestDossiersEarly(m),
      buildHarvestDossiersLater(m),
      buildS3Dossiers(m, archives, museumById),
      buildS4DossiersAncient(m, museumById),
      buildS4DossiersMedieval(m, museumById),
      buildCoreCatalogDossiers(vault, m),
    ]);

  const dossiers: Dossier[] = [
    indianOceanDossier,
    vijayanagaraDossier,
    year1543Dossier,
    constantinopleDossier,
    timbuktuDossier,
    cambridgeNewtonDossier,
    muzirisDossier,
    tenochtitlanDossier,
    ...earlyDossiers,
    ...laterDossiers,
    ...s3Dossiers,
    ...s4Ancient,
    ...s4Medieval,
    ...coreCompiled.dossiers,
  ];
  await applyS3Enrichments(dossiers, archives, museumById, vault);
  const { entities: harvested, entitySummaries } = await harvestGraphIntoDossiers(vault, dossiers, {
    entitySeeds: coreCompiled.entitySeeds,
    multilingualKeys: coreCompiled.multilingualKeys,
  });
  attachBridgeCards(dossiers);
  wireArcDossierDoors(dossiers);
  await enrichSerendipityBridges(dossiers, vault);
  if (options.applySynthesis !== false) {
    await applyVaultSyntheses(vault, dossiers);
  }
  for (const [i, dossier] of dossiers.entries()) dossiers[i] = corrected("dossier", dossier);
  const entities = harvested.map((entity) => corrected("entity", entity));

  return {
    dossiers,
    beacons: [...buildSeedBeacons(), ...HARVEST_BEACONS, ...S4_BEACONS, ...coreCompiled.beacons],
    globalArcs: tagGlobalArcsWithSlug(dossiers),
    trails: buildOriginTrails(),
    sources: collectAllSources(dossiers, entities),
    entities,
    entitySummaries,
    museumArtifacts,
    museumSources,
  };
}

const FACET_TO_LENS: Record<Dossier["entities"][number]["facet"], MapLens> = {
  rulers: "peoples",
  "daily-life": "routes",
  exchange: "routes",
  beliefs: "beliefs",
  conflict: "shocks",
  earth: "shocks",
  craft: "craft",
  voices: "voices",
};

export function summarizeDossier(dossier: Dossier): AtlasIndex["dossiers"][number] {
  const lensSet = new Set<MapLens>();
  if (dossier.dynastyTree.length > 0 || dossier.kind === "place") lensSet.add("peoples");
  for (const conn of dossier.connections) {
    for (const l of conn.lenses) lensSet.add(l);
  }
  if (dossier.voices.length > 0) lensSet.add("voices");
  for (const entity of dossier.entities) lensSet.add(FACET_TO_LENS[entity.facet]);
  return {
    slug: dossier.slug,
    kind: dossier.kind,
    title: dossier.title,
    subtitle: dossier.subtitle,
    eraLabel: dossier.eraLabel,
    focalYear: dossier.focalYear,
    yearSpan: dossier.yearSpan,
    region: dossier.region,
    coords: dossier.coords,
    zoom: dossier.zoom,
    lenses: [...lensSet],
    counts: {
      connections: dossier.connections.length,
      dynastyNodes: dossier.dynastyTree.length,
      voices: dossier.voices.length,
      entities: dossier.entities.length,
    },
  };
}

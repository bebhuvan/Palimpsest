import type {
  ArchivalTable,
  Dossier,
  DossierFacet,
  EntityCard,
  MuseumArtifact,
  SourceCitation,
} from "@palimpsest/schema";
import {
  COMMON_SOURCES,
  collectSources,
  type makeMediaHelper,
  optMedia,
} from "../../seed-sources.ts";

type MediaFn = ReturnType<typeof makeMediaHelper>;

export interface S3ArchivesBundle {
  readonly plinyVesuvius79: string;
  readonly eatonOsaka1616: string;
  readonly cocksHirado1617: string;
  readonly aurangzebPrince1680: string;
  readonly fosterSurat1664: string;
  readonly tipuSeringapatam1785: string;
  readonly buchananMysore1800: string;
  readonly millEastIndia1857: string;
  readonly faradayBasel1857: string;
  readonly humboldtBerlin1857: string;
  readonly tagoreLondon1913: string;
  readonly gandhiMira1924: string;
  readonly jackFaridpur1916: string;
  readonly michelangelo1507: string;
  readonly pascalChristina1650: string;
  readonly jacquelinePascal1648: string;
  readonly sandcroftEic1615: string;
  readonly antheunisSiam1616: string;
  readonly connockJask1617: string;
  readonly connockIsfahan1617: string;
  readonly edgeworth1794: string;
  readonly lambCanton1815: string;
  readonly huxleyDarwin1859: string;
  readonly zenobia272: string;
  readonly faradayOzone1858: string;
  readonly faradayTelegraph1854: string;
  readonly millSuez1859: string;
  readonly tagoreRamgarh1914: string;
  readonly gandhiJinnah1944: string;
  readonly nehruIndira1928: string;
  readonly ramabaiJoshee1888: string;
  readonly josheeCalcutta1881: string;
  readonly montaguVariolation1717: string;
  readonly herzogenberg1876: string;
  readonly sevigneVersailles1676: string;
  readonly abigailAdams1784: string;
  readonly dostoevsky1839: string;
  readonly sarojiniPatna1917: string;
  readonly fitchFatehpur1585: string;
  readonly fitchCochin1589: string;
  readonly periplusGandhara60: string;
  readonly rauschenbuschMadigas1899: string;
  readonly tables: {
    readonly moreland1607: ArchivalTable;
    readonly moreland1644Bales: ArchivalTable;
    readonly eicFirstBook1600: ArchivalTable;
    readonly mysoreCrops1800: ArchivalTable;
    readonly faridpurProduce1916: ArchivalTable;
    readonly duttIndiaTrade1850s: ArchivalTable;
    readonly alexandriaMaurya250bce: ArchivalTable;
    readonly changanSogdiana750: ArchivalTable;
    readonly srivijayaChola1025: ArchivalTable;
    readonly cairoMamluk1450: ArchivalTable;
    readonly vijayanagara1520: ArchivalTable;
    readonly isfahanSilk1615: ArchivalTable;
  };
}

const SOURCE_BY_ID: Readonly<Record<string, SourceCitation>> = COMMON_SOURCES;

export function addUniqueSources(dossier: Dossier, ids: readonly string[]): void {
  const seen = new Set(dossier.sources.map((s) => s.id));
  for (const id of ids) {
    if (seen.has(id)) continue;
    const src = SOURCE_BY_ID[id];
    if (!src) continue;
    dossier.sources.push(src);
    seen.add(id);
  }
}

function museumCard(
  artifact: MuseumArtifact,
  facet: DossierFacet,
  shortBlurb: string,
  longBlurb: string,
  extraCitations: readonly string[] = [],
): EntityCard {
  return {
    id: `e-${artifact.id}`,
    kind: "artifact",
    facet,
    name: artifact.title,
    subtitle: `${artifact.creatorOrCulture} · ${artifact.repository}`,
    dateLabel: artifact.dateLabel,
    region: artifact.region,
    shortBlurb,
    longBlurb,
    coords: artifact.origin.coords,
    ...(artifact.media ? { media: artifact.media } : {}),
    ...(artifact.entitySlug ? { entitySlug: artifact.entitySlug } : {}),
    ...(artifact.qid ? { qid: artifact.qid } : {}),
    museumMeta: {
      provider: artifact.provider,
      accessionOrId: artifact.objectId,
      repository: artifact.repository,
      objectUrl: artifact.museumUrl,
      medium: artifact.medium,
    },
    citations: [...new Set([artifact.citationId, ...extraCitations])],
  };
}

export function attachMuseumArtifact(
  dossier: Dossier,
  museumById: ReadonlyMap<string, MuseumArtifact>,
  id: string,
  facet: DossierFacet,
  shortBlurb: string,
  longBlurb: string,
  extraCitations: readonly string[] = [],
): MuseumArtifact | undefined {
  const artifact = museumById.get(id);
  if (!artifact) return undefined;
  const cardId = `e-${artifact.id}`;
  if (dossier.entities.some((e) => e.id === cardId)) return artifact;
  addUniqueSources(dossier, [artifact.citationId, ...extraCitations]);
  dossier.entities.push(museumCard(artifact, facet, shortBlurb, longBlurb, extraCitations));
  return artifact;
}

async function buildHiradoDossier(
  m: MediaFn,
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgGalileo, imgAdams] = await Promise.all([
    m("File:Bertini fresco of Galileo Galilei and Doge of Venice.jpg", "Galileo Galilei fresco"),
    m(
      "File:William-Adams-before-Shogun-Tokugawa-Ieyasu.png",
      "William Adams before Tokugawa Ieyasu",
    ),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "hirado-ayutthaya-1615",
    kind: "place",
    title: "Hirado, Osaka & Ayutthaya: Red-Seal Ships & Monsoon Factors (1615)",
    subtitle:
      "Tokugawa Red-Seal licenses, Sakai merchants, Siamese ports, and English-Dutch factors across East and Southeast Asia",
    eraLabel: "Early Tokugawa & Monsoon Trade · 1613–1618 CE",
    focalYear: 1615,
    yearSpan: [1613, 1618],
    region: "east-asia",
    coords: [129.55, 33.37],
    zoom: 4.0,
    historianIntro: {
      headline:
        "Before Japan's maritime edicts restricted Hirado in 1641, Japanese Red-Seal junks sailed alongside Siamese, Chinese, and European vessels across Southeast Asia.",
      paragraphs: [
        "Walk the harbor of Hirado (Firando) or the merchant streets of Sakai near Osaka between 1613 and 1618 and Tokugawa Japan appears deeply entangled with oceanic Asia. Licensed by the Shogunate's crimson seal (shuinsen), Japanese, Chinese, and naturalized English navigators like William Adams (Miura Anjin) carried Japanese silver and copper to Ayutthaya, Cochinchina, Manila, and Patani — returning with raw Chinese silk, deerskins, and red sappanwood.",
        "Verbatim correspondence digitized in Paper Lanterns (EIC Letters Received Vols. IV–V) catches this maritime web mid-motion: William Eaton writes from Sakai in January 1616 amid Osaka's post-siege rebuilding, while Richard Cocks in Hirado tracks ships losing their monsoon out of Bantam and beating up through Siam, paired with Project Akshara's EIC First Letter Book (1600–1619) and a c. 1600 Momoyama Namban screen.",
      ],
      watchFor: [
        "William Eaton's January 1616 dispatch from Sakai to Richard Wickham at Osaka links Japanese domestic commerce directly to Tokugawa Hidetada's post-1615 consolidation.",
        "Richard Cocks's January 1617 letter from Hirado shows English ships dependent on Bantam, Siam, and Patani monsoons as Chinese and Japanese junks set regional silver prices.",
      ],
      citations: ["plEic4", "plEic5", "akEicFirstBook", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-hirado-ayutthaya-1615",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: { name: "Hirado & Nagasaki", coords: [129.55, 33.37] },
        to: { name: "Ayutthaya (Siam)", coords: [100.57, 14.35] },
        yearSpan: [1613, 1618],
        label: "Red-Seal Ship (Shuinsen) Corridor",
        summary:
          "Tokugawa-licensed fleets linked Kyushu ports directly with Ayutthaya's cosmopolitan Nihonmachi Japanese quarter under King Songtham.",
        citations: ["plEic5", "wdSpine"],
      },
      {
        id: "arc-hirado-bantam-1616",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: { name: "Hirado (Firando)", coords: [129.55, 33.37] },
        to: { name: "Bantam (West Java)", coords: [106.15, -6.04] },
        yearSpan: [1615, 1617],
        label: "Hirado–Bantam Monsoon Link",
        summary:
          "Factors tracked spice voyages like the Thomas from Maluku and the Advice forced back to Bantam via Siam and Patani.",
        dossierSlug: "indian-ocean-1607",
        citations: ["plEic5"],
      },
      {
        id: "arc-hirado-london-1617",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: { name: "Hirado Factory, Japan", coords: [129.55, 33.37] },
        to: { name: "East India House, London", coords: [-0.09, 51.51] },
        yearSpan: [1616, 1618],
        label: "Richard Cocks Hirado → London Postmark",
        summary:
          "January 1617 accounting of Pacific-rim shipping losses, silver rates, and Southeast Asian port calls.",
        citations: ["plEic5"],
      },
      {
        id: "arc-sakai-osaka-1616",
        kind: "conflict",
        lenses: ["shocks", "voices"],
        from: { name: "Sakai (Sackea)", coords: [135.48, 34.57] },
        to: { name: "Osaka (Osekay)", coords: [135.5, 34.69] },
        yearSpan: [1614, 1616],
        label: "Sakai–Osaka Siege & Reconstruction Corridor",
        summary:
          "William Eaton dispatched letters across the Sakai–Osaka road months after the summer 1615 fall of Osaka Castle.",
        citations: ["plEic4"],
      },
    ],
    dynastyTree: [
      {
        id: "tok-ieyasu",
        name: "Tokugawa Ieyasu",
        role: "Founder of the Tokugawa Shogunate",
        reignLabel: "Shogun 1603–1605; Ōgosho to 1616",
        startYear: 1603,
        endYear: 1616,
        parentIds: [],
        edgeKind: "parent",
        highlight: true,
        blurb:
          "Authorized Red-Seal oceanic passports (shuinsen) and granted William Adams an estate at Miura.",
        citations: ["wdSpine"],
      },
      {
        id: "tok-hidetada",
        name: "Tokugawa Hidetada",
        role: "Second Tokugawa Shogun",
        reignLabel: "r. 1605–1623 CE",
        startYear: 1605,
        endYear: 1623,
        parentIds: ["tok-ieyasu"],
        edgeKind: "parent",
        blurb:
          "Consolidated Edo authority after 1615 while restricting English and Dutch ships to Hirado and Nagasaki.",
        citations: ["wdSpine"],
      },
      {
        id: "tok-iemitsu",
        name: "Tokugawa Iemitsu",
        role: "Third Tokugawa Shogun",
        reignLabel: "r. 1623–1651 CE",
        startYear: 1623,
        endYear: 1651,
        parentIds: ["tok-hidetada"],
        edgeKind: "parent",
        blurb:
          "Later issued the 1630s maritime decrees confining European trade exclusively to Dejima in Nagasaki.",
        citations: ["wdSpine"],
      },
      {
        id: "toy-hideyori",
        name: "Toyotomi Hideyori",
        role: "Rival Heir at Osaka Castle",
        reignLabel: "1598–1615 CE",
        startYear: 1598,
        endYear: 1615,
        parentIds: ["tok-ieyasu"],
        edgeKind: "sibling",
        blurb:
          "Son of Toyotomi Hideyoshi whose 1614–1615 Osaka Castle defeat ended Japan's Warring States era.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-adams-1615",
        name: "William Adams (Miura Anjin)",
        role: "Pilot, Shipwright & Red-Seal Navigator",
        place: "Uraga / Hirado / Ayutthaya",
        region: "east-asia",
        birthYear: 1564,
        deathYear: 1620,
        qid: "Q313866",
        entitySlug: "william-adams",
        ...optMedia("portrait", imgAdams),
        blurb:
          "English navigator turned Tokugawa diplomatic retainer who piloted Red-Seal voyages from Hirado toward Siam and Okinawa.",
        citations: ["plEic4", "plEic5", "wdSpine"],
      },
      {
        id: "c-songtham-1615",
        name: "King Songtham of Ayutthaya",
        role: "Monarch of Siam",
        place: "Ayutthaya",
        region: "southeast-asia-oceania",
        birthYear: 1592,
        deathYear: 1628,
        blurb:
          "Patronized cosmopolitan port quarters in Ayutthaya housing Japanese samurai guards, Persian envoys, and Chinese traders.",
        citations: ["wdSpine"],
      },
      {
        id: "c-jahangir-1615",
        name: "Emperor Jahangir",
        role: "Mughal Emperor",
        place: "Agra / Ajmer",
        region: "south-asia",
        birthYear: 1569,
        deathYear: 1627,
        blurb:
          "Hosted Thomas Roe's Mughal embassy in 1615–1618 as Gujarat calicoes fed the same Bantam–Hirado sea trade.",
        citations: ["wdSpine"],
      },
      {
        id: "c-galileo-1615",
        name: "Galileo Galilei",
        role: "Astronomer & Natural Philosopher",
        place: "Florence / Rome",
        region: "europe",
        birthYear: 1564,
        deathYear: 1642,
        ...optMedia("portrait", imgGalileo),
        blurb:
          "Defended Copernican astronomy in Rome in 1615–1616 during the exact winter William Eaton wrote from Sakai.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-eaton-1616",
        archive: "paper-lanterns",
        title: "Letter 332 · William Eaton at Sakai to Richard Wickham at Osaka",
        author: "William Eaton",
        recipient: "Richard Wickham, Merchant at Osaka",
        dateline: "Sackea in Japon, the 2nd of January, 1615 [1616]",
        year: 1616,
        origin: { name: "Sakai, Japan", coords: [135.48, 34.57] },
        destination: { name: "Osaka, Japan", coords: [135.5, 34.69] },
        arcId: "arc-sakai-osaka-1616",
        excerpt: archives.eatonOsaka1616,
        editorialContext:
          "Digitized verbatim in Paper Lanterns (EIC Letters Received Vol. IV). Tracks couriers, silver settlements, and Richard Cocks's dispatches between Sakai, Osaka, and Hirado.",
        citationId: "plEic4",
      },
      {
        id: "v-cocks-1617",
        archive: "paper-lanterns",
        title: "Letters 342 & 424 · Richard Cocks at Hirado to the East India Company",
        author: "Richard Cocks",
        recipient: "The East India Company, London",
        dateline: "Firando in Japan, the 1st and 14th January, 1616 [1617]",
        year: 1617,
        origin: { name: "Hirado, Japan", coords: [129.55, 33.37] },
        destination: { name: "London", coords: [-0.09, 51.51] },
        arcId: "arc-hirado-london-1617",
        excerpt: archives.cocksHirado1617,
        editorialContext:
          "Digitized verbatim in Paper Lanterns (EIC Letters Received Vol. V). Records ships arriving via Maluku and Siam after losing the southwest monsoon from Bantam.",
        citationId: "plEic5",
      },
    ],
    entities: [
      {
        id: "e-william-adams-hirado",
        kind: "person",
        facet: "exchange",
        name: "William Adams (Miura Anjin) & Red-Seal Voyages",
        subtitle: "Bridge between Tokugawa Edo, Hirado & Ayutthaya",
        dateLabel: "1600–1620 CE",
        region: "east-asia",
        coords: [129.55, 33.37],
        shortBlurb:
          "Built Western-style ocean vessels for Tokugawa Ieyasu and sailed Red-Seal ventures toward Siam and Okinawa.",
        longBlurb:
          "Working alongside Japanese navigators and merchants in Hirado, Adams linked Kyushu shipping brokers to Ayutthaya's royal warehouses and Ryukyu anchorages.",
        ...optMedia("media", imgAdams),
        entitySlug: "william-adams",
        qid: "Q313866",
        citations: ["plEic4", "plEic5", "wdSpine"],
      },
    ],
    archivalTable: archives.tables.eicFirstBook1600,
    relatedCards: [],
    sources: collectSources(["plEic4", "plEic5", "akEicFirstBook", "wdSpine", "cliopatria"]),
  };

  addUniqueSources(dossier, [archives.tables.eicFirstBook1600.citationId]);
  attachMuseumArtifact(
    dossier,
    museumById,
    "cma-1960.193",
    "craft",
    "Momoyama six-panel folding screens depicting foreign Namban ships arriving at Japanese harbors for silk and silver.",
    "Painted on gold-leafed paper around 1600, this Cleveland Museum of Art pair captures the cosmopolitan harbor world linking Nagasaki, Hirado, Manila, and Macao just before Tokugawa consolidation.",
    ["wdSpine"],
  );
  return dossier;
}

async function buildDeccanSuratDossier(
  m: MediaFn,
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const [imgAurangzeb, imgShivaji] = await Promise.all([
    m("File:Aurangzeb (r. 1658-1707).jpg (Cropped).jpg", "Mughal Emperor Aurangzeb portrait"),
    m("File:Shivaji British Museum.jpg", "Chhatrapati Shivaji portrait miniature"),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "deccan-surat-1665",
    kind: "place",
    title: "Aurangzeb, Shivaji & the Port of Surat: Letters from the Deccan Frontier (1665)",
    subtitle:
      "Mughal court correspondence, Maratha mountain campaigns, Bijapur ateliers, and Gujarati monsoon trade",
    eraLabel: "Mughal & Maratha Deccan · 1658–1707 CE",
    focalYear: 1665,
    yearSpan: [1658, 1707],
    region: "south-asia",
    coords: [72.83, 21.17],
    zoom: 4.0,
    historianIntro: {
      headline:
        "Across western India in 1665, Mughal armies, Maratha hill forts, Deccani sultans, and Surat's bullion brokers contested the richest oceanic gateway on the Arabian Sea.",
      paragraphs: [
        "In January 1664, Chhatrapati Shivaji rode from his Sahyadri stronghold at Rajgad into Surat — the Mughal Empire's premier oceanic port handling pilgrimage fleets to Mecca and silver bullion from Mocha — seizing customs wealth while sparring with Surat's governor and European factory guards before signing the June 1665 Treaty of Purandar with Jai Singh I.",
        "Reading primary sources together breaks apart flattened textbook binaries: Paper Lanterns preserves Aurangzeb's own Persian state letters (Ruka'at-i-Alamgiri) lecturing his son Shah Alam on imperial history, Project Akshara's English Factories in India (1661–1664) records Surat merchants bracing behind warehouse walls, while Met miniature The House of Bijapur (met-453183) and Moreland's bale tables show the rich Deccani world beyond Delhi.",
      ],
      watchFor: [
        "Compare Aurangzeb's private imperial counsels in Ruka'at-i-Alamgiri with Surat merchants' accounts of Shivaji's 1664 expedition and Red Sea ship arrivals.",
        "Follow both lineages together: Mughal succession alongside the rise of the Maratha Bhonsle dynasty from Rajgad to Raigad.",
      ],
      citations: ["plAurangzeb", "akFoster1661", "akMoreland1623", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-rajgad-surat-1664",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: { name: "Rajgad / Pune", coords: [73.68, 18.25] },
        to: { name: "Surat Port (Gujarat)", coords: [72.83, 21.17] },
        yearSpan: [1664, 1665],
        label: "Shivaji's 1664 Surat Expedition & Purandar Frontier",
        summary:
          "Maratha light cavalry struck Surat's unfortified merchant suburbs in January 1664, reshaping Mughal Deccan strategy.",
        dossierSlug: "gujarat-indigo-dyevats-1630",
        citations: ["akFoster1661", "wdSpine"],
      },
      {
        id: "arc-delhi-aurangabad-1680",
        kind: "letter",
        lenses: ["voices", "peoples"],
        from: { name: "Delhi / Agra", coords: [77.21, 28.65] },
        to: { name: "Aurangabad Imperial Camp", coords: [75.34, 19.88] },
        yearSpan: [1658, 1707],
        label: "Ruka'at-i-Alamgiri Imperial Dispatches",
        summary:
          "Aurangzeb's Persian letters between the northern capitals and Deccan encampments advising sons and commanders.",
        citations: ["plAurangzeb"],
      },
      {
        id: "arc-surat-mocha-1665",
        kind: "trade",
        lenses: ["routes"],
        from: { name: "Surat (Gujarat)", coords: [72.83, 21.17] },
        to: { name: "Mocha (Red Sea)", coords: [43.25, 13.32] },
        yearSpan: [1658, 1707],
        label: "Surat–Mocha Red Sea Bullion & Pilgrim Run",
        summary:
          "Gujarati cottons and indigo sailed west every spring in exchange for Spanish-American silver minted through Mocha and Jeddah.",
        citations: ["akFoster1661", "akMoreland1623"],
      },
      {
        id: "arc-bijapur-golconda-1665",
        kind: "diplomacy",
        lenses: ["peoples", "craft"],
        from: { name: "Bijapur (Adil Shahi)", coords: [75.71, 16.83] },
        to: { name: "Golconda (Qutb Shahi)", coords: [78.4, 17.38] },
        yearSpan: [1658, 1687],
        label: "Bijapur–Golconda Deccan Court Alliance",
        summary:
          "Southern sultanates cultivated Perso-Deccani painting, diamond exchange, and diplomatic coalitions until 1686–1687.",
        dossierSlug: "golconda-wootz-steel-1620",
        citations: ["wdSpine", "cliopatria"],
      },
    ],
    dynastyTree: [
      {
        id: "m-shahjahan",
        name: "Shah Jahan",
        role: "Mughal Emperor",
        reignLabel: "r. 1628–1658 CE",
        startYear: 1628,
        endYear: 1658,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Commissioned the Taj Mahal and Shahjahanabad before the 1657–1658 war of succession.",
        citations: ["wdSpine"],
      },
      {
        id: "m-dara",
        name: "Dara Shikoh",
        role: "Mughal Crown Prince & Philosopher",
        reignLabel: "1615–1659 CE",
        startYear: 1642,
        endYear: 1659,
        parentIds: ["m-shahjahan"],
        edgeKind: "parent",
        blurb:
          "Translated fifty Upanishads into Persian (Sirr-i-Akbar) alongside Hindu and Sufi scholars before 1659.",
        citations: ["wdSpine"],
      },
      {
        id: "m-aurangzeb",
        name: "Aurangzeb (Alamgir)",
        role: "Sixth Mughal Emperor",
        reignLabel: "r. 1658–1707 CE",
        startYear: 1658,
        endYear: 1707,
        parentIds: ["m-shahjahan"],
        edgeKind: "sibling",
        highlight: true,
        qid: "Q485547",
        entitySlug: "aurangzeb",
        ...optMedia("portrait", imgAurangzeb),
        blurb:
          "Spent his final decades campaigning across the Deccan while dictating terse Persian letters collected in Ruka'at-i-Alamgiri.",
        citations: ["plAurangzeb", "wdSpine"],
      },
      {
        id: "mr-shahaji",
        name: "Shahaji Bhonsle",
        role: "Maratha Commander in Ahmadnagar & Bijapur",
        reignLabel: "1594–1664 CE",
        startYear: 1624,
        endYear: 1664,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Served both Malik Ambar and Bijapur while establishing Pune jagir foundations in the Sahyadris.",
        citations: ["wdSpine"],
      },
      {
        id: "mr-shivaji",
        name: "Chhatrapati Shivaji Bhonsle",
        role: "Founder of the Maratha Swarajya",
        reignLabel: "1630–1680 CE (crowned 1674)",
        startYear: 1646,
        endYear: 1680,
        parentIds: ["mr-shahaji"],
        edgeKind: "parent",
        highlight: true,
        qid: "Q239505",
        entitySlug: "shivaji",
        ...optMedia("portrait", imgShivaji),
        blurb:
          "Turned mountain forts, naval coastal strongholds, and mobile cavalry into an enduring Deccan sovereignty.",
        citations: ["akFoster1661", "wdSpine"],
      },
      {
        id: "mr-sambhaji",
        name: "Chhatrapati Sambhaji",
        role: "Second Maratha Chhatrapati",
        reignLabel: "r. 1681–1689 CE",
        startYear: 1680,
        endYear: 1689,
        parentIds: ["mr-shivaji"],
        edgeKind: "parent",
        blurb:
          "Sustained Maratha resistance across Konkan and Deccan corridors against Aurangzeb's imperial army.",
        citations: ["wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-shivaji-1665",
        name: "Shivaji",
        role: "Founder, Maratha State",
        place: "Rajgad / Raigad",
        region: "south-asia",
        birthYear: 1630,
        deathYear: 1680,
        qid: "Q239505",
        entitySlug: "shivaji",
        ...optMedia("portrait", imgShivaji),
        blurb:
          "Led the 1664 Surat expedition and negotiated Purandar before escaping Agra in 1666.",
        citations: ["akFoster1661", "wdSpine"],
      },
      {
        id: "c-aurangzeb-1665",
        name: "Aurangzeb",
        role: "Mughal Emperor",
        place: "Delhi / Aurangabad",
        region: "south-asia",
        birthYear: 1618,
        deathYear: 1707,
        qid: "Q485547",
        entitySlug: "aurangzeb",
        ...optMedia("portrait", imgAurangzeb),
        blurb: "Directed imperial strategy from Agra and the Deccan camp across half a century.",
        citations: ["plAurangzeb", "wdSpine"],
      },
      {
        id: "c-jahanara-1665",
        name: "Princess Jahanara Begum",
        role: "Padshah Begum & Surat Customs Patron",
        place: "Agra / Delhi",
        region: "south-asia",
        birthYear: 1614,
        deathYear: 1681,
        blurb:
          "Eldest daughter of Shah Jahan whose own treasury drew customs revenues directly from the port of Surat.",
        citations: ["wdSpine"],
      },
      {
        id: "c-bernier-1665",
        name: "François Bernier",
        role: "French Physician & Mughal Chronicler",
        place: "Delhi / Surat",
        region: "europe",
        birthYear: 1620,
        deathYear: 1688,
        blurb:
          "Served at Mughal courts from 1658 to 1668, sailing home through Surat with sharp eyewitness portraits.",
        citations: ["wdSpine"],
      },
      {
        id: "c-newton-1665",
        name: "Isaac Newton",
        role: "Mathematician & Physicist",
        place: "Cambridge / Woolsthorpe",
        region: "europe",
        birthYear: 1643,
        deathYear: 1727,
        blurb:
          "Developed calculus and optics during 1665–1666 while Surat ships sailed between Gujarat and Mocha.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-aurangzeb-1680",
        archive: "paper-lanterns",
        title: "Ruka'at-i-Alamgiri · Letter I to Prince Muhammad Mu'azzam",
        author: "Aurangzeb (tr. Jamshedji Hormasji Bilimoriya, 1908)",
        recipient: "Prince Muhammad Mu'azzam (Shah Alam Bahadur)",
        dateline: "c. 1680 · Imperial Deccan Camp",
        year: 1680,
        origin: { name: "Aurangabad", coords: [75.34, 19.88] },
        destination: { name: "Delhi", coords: [77.21, 28.65] },
        arcId: "arc-delhi-aurangabad-1680",
        excerpt: archives.aurangzebPrince1680,
        editorialContext:
          "Digitized verbatim in Paper Lanterns. Aurangzeb cautions his eldest son over Timurid heritage, imperial discipline, and campaign endurance from Balkh to the Deccan.",
        citationId: "plAurangzeb",
      },
      {
        id: "v-foster-surat-1664",
        archive: "akshara",
        title: "The English Factories in India (1661–1664) · Surat During Shivaji's 1664 Raid",
        author: "Surat Presidency Factors (ed. William Foster, 1923)",
        recipient: "East India Company, London",
        dateline: "1664 · Surat Factory",
        year: 1664,
        origin: { name: "Surat", coords: [72.83, 21.17] },
        destination: { name: "London", coords: [-0.09, 51.51] },
        excerpt: archives.fosterSurat1664,
        editorialContext:
          "Digitized in Project Akshara. Eyewitness mercantile records from inside Surat's customs ward during Shivaji's January 1664 march.",
        citationId: "akFoster1661",
      },
    ],
    entities: [
      {
        id: "e-shivaji-surat-1664",
        kind: "person",
        facet: "conflict",
        name: "Chhatrapati Shivaji & Swarajya Coastal Ports",
        subtitle: "Fortifications, naval squadrons & the Surat frontier",
        dateLabel: "1630–1680 CE",
        region: "south-asia",
        coords: [73.68, 18.25],
        shortBlurb:
          "Built hill-fort logistics and sea forts from Sindhudurg to Vijaydurg while challenging Mughal customs dominance.",
        longBlurb:
          "From his 1664 Surat expedition to his 1674 Raigad coronation, Shivaji forged an indigenous administrative and maritime polity across western India.",
        ...optMedia("media", imgShivaji),
        entitySlug: "shivaji",
        qid: "Q239505",
        citations: ["akFoster1661", "wdSpine"],
      },
      {
        id: "e-aurangzeb-ruqaat",
        kind: "person",
        facet: "voices",
        name: "Aurangzeb's Ruka'at-i-Alamgiri Letters",
        subtitle: "Firsthand Persian statecraft & dynastic counsel",
        dateLabel: "1658–1707 CE",
        region: "south-asia",
        coords: [75.34, 19.88],
        shortBlurb:
          "More than 180 short Persian dispatches blending Qur'anic citations, poetic verses, and frontier logistics.",
        longBlurb:
          "Preserved across 18th-century manuscripts and translated by Bilimoriya in 1908, Aurangzeb's letters reveal constant tension between imperial treasury, sons, and Deccan fronts.",
        ...optMedia("media", imgAurangzeb),
        entitySlug: "aurangzeb",
        qid: "Q485547",
        citations: ["plAurangzeb", "wdSpine"],
      },
    ],
    archivalTable: archives.tables.moreland1644Bales,
    relatedCards: [],
    sources: collectSources([
      "plAurangzeb",
      "akFoster1661",
      "akMoreland1623",
      "wdSpine",
      "cliopatria",
    ]),
  };

  addUniqueSources(dossier, [archives.tables.moreland1644Bales.citationId]);
  attachMuseumArtifact(
    dossier,
    museumById,
    "met-453183",
    "rulers",
    "Kamal Muhammad's royal Deccan group portrait painted around 1680 depicting the Adil Shahi rulers of Bijapur.",
    "Painted in Bijapur around 1680 as Mughal armies closed in on the Deccan sultanates, this Metropolitan Museum miniature preserves the courtly iconography and synthesis of Persianate and South Indian painting.",
    ["wdSpine"],
  );
  return dossier;
}

async function buildMysoreDossier(
  m: MediaFn,
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier> {
  const imgTipu = await m("File:TipuSultan1790.jpg", "Tipu Sultan of Mysore portrait, c. 1790");

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "mysore-malabar-1792",
    kind: "place",
    title: "Seringapatam: Tipu Sultan's Chanceries, Mysorean Rockets & District Looms (1792)",
    subtitle:
      "Persian administrative dispatches, steel flintlocks, Malabar pepper diplomacy, and Buchanan's 1800 agrarian survey",
    eraLabel: "Late 18th-Century Mysore · 1782–1807 CE",
    focalYear: 1792,
    yearSpan: [1782, 1807],
    region: "south-asia",
    coords: [76.68, 12.42],
    zoom: 4.2,
    historianIntro: {
      headline:
        "From an island fortress in the Kaveri River, Tipu Sultan sent missions to Istanbul and Versailles while turning iron-cased rockets and state pepper factories into anti-Company deterrence.",
      paragraphs: [
        "Between the 1780s and 1799, Mysore functioned as an industrializing Eurasian power: Seringapatam's workshops forged precision steel flintlocks and iron-cased Mysorean war rockets (which inspired British Congreve rockets), ran commercial stations in Muscat, and sent embassies to Ottoman Constantinople (1786) and Louis XVI's Versailles (1788).",
        "Two primary archives in this dossier show Mysore from both chancery and countryside: Paper Lanterns' 1811 edition of Tipu Sultan's Persian letters (dated in his custom Mauludi calendar) orders Bednore clerks to cease wasting days on administrative excuses, while Francis Buchanan's 1807 Journey from Madras in Project Akshara records Kaveri tanks, crops, and artisan looms across Mysore and Malabar in 1800.",
      ],
      watchFor: [
        "Compare the Mauludi era calendar date in Tipu Sultan's 1785 letter ('Year Uzl') with the exact Mauludi-era inscriptions inlaid on both Seringapatam flintlocks at The Met.",
        "Read Buchanan's 1800 Mysore crop and tax survey alongside Tipu's Red Sea and French diplomatic outreach.",
      ],
      citations: ["plTipu", "akBuchanan1", "wdSpine", "cliopatria"],
    },
    connections: [
      {
        id: "arc-seringapatam-constantinople-1786",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: { name: "Seringapatam (Putn)", coords: [76.68, 12.42] },
        to: { name: "Constantinople (Sublime Porte)", coords: [28.98, 41.01] },
        yearSpan: [1785, 1787],
        label: "1786 Mysore Embassy to Constantinople",
        summary:
          "Four Mysorean ships sailed via Muscat and Basra seeking Ottoman recognition, trade depots, and technical alliances.",
        citations: ["plTipu", "wdSpine"],
      },
      {
        id: "arc-seringapatam-paris-1788",
        kind: "diplomacy",
        lenses: ["routes", "craft"],
        from: { name: "Seringapatam (via Pondicherry)", coords: [76.68, 12.42] },
        to: { name: "Paris / Versailles", coords: [2.12, 48.8] },
        yearSpan: [1787, 1789],
        label: "1788 Mysore Embassy to Versailles",
        summary:
          "Envoys Muhammad Darvesh Khan and Akbar Ali Khan presented Mysore textiles at Louis XVI's court and sought glassmakers and gunsmiths.",
        citations: ["wdSpine"],
      },
      {
        id: "arc-seringapatam-muscat-1785",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: { name: "Seringapatam Chancery", coords: [76.68, 12.42] },
        to: { name: "Muscat Commercial Factory", coords: [58.59, 23.61] },
        yearSpan: [1782, 1799],
        label: "Tipu Sultan's Arabian Sea Dispatches",
        summary:
          "Persian orders governing Bednore (Nugr) logistics, Gulf horse imports, and state-run sandalwood and pepper factories.",
        citations: ["plTipu"],
      },
      {
        id: "arc-malabar-tellicherry-1792",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: { name: "Seringapatam", coords: [76.68, 12.42] },
        to: { name: "Tellicherry & Malabar Coast", coords: [75.49, 11.75] },
        yearSpan: [1782, 1800],
        label: "Malabar Pepper & Cardamom Outlet",
        summary:
          "Highland Ghats spice estates linked Mysore directly to Arabian Sea shipping before the 1792 Treaty of Seringapatam.",
        citations: ["akBuchanan1", "plTipu"],
      },
    ],
    dynastyTree: [
      {
        id: "my-hyder",
        name: "Hyder Ali",
        role: "Sarvadhikari & Commander of Mysore",
        reignLabel: "r. 1761–1782 CE",
        startYear: 1761,
        endYear: 1782,
        parentIds: [],
        edgeKind: "parent",
        blurb:
          "Rebuilt Mysore's standing army with French-trained artillery and early iron rocket brigades.",
        citations: ["wdSpine"],
      },
      {
        id: "my-tipu",
        name: "Tipu Sultan",
        role: "Sultan of Mysore",
        reignLabel: "r. 1782–1799 CE",
        startYear: 1782,
        endYear: 1799,
        parentIds: ["my-hyder"],
        edgeKind: "parent",
        highlight: true,
        qid: "Q10088",
        entitySlug: "tipu-sultan",
        ...optMedia("portrait", imgTipu),
        blurb:
          "Fell defending Seringapatam in May 1799 after twenty years of military, calendar, and state-commercial innovation.",
        citations: ["plTipu", "wdSpine"],
      },
      {
        id: "my-krishnaraja",
        name: "Krishnaraja Wadiyar III",
        role: "Maharaja of Mysore",
        reignLabel: "r. 1799–1868 CE",
        startYear: 1799,
        endYear: 1868,
        parentIds: ["my-tipu"],
        edgeKind: "predecessor",
        blurb:
          "Restored to the partitioned Mysore throne as a boy in 1799 under British Subsidiary Alliance oversight.",
        citations: ["akBuchanan1", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-tipu-1792",
        name: "Tipu Sultan",
        role: "Sultan of Mysore",
        place: "Seringapatam",
        region: "south-asia",
        birthYear: 1751,
        deathYear: 1799,
        qid: "Q10088",
        entitySlug: "tipu-sultan",
        ...optMedia("portrait", imgTipu),
        blurb:
          "Issued daily Persian orders to provincial officers while commissioning gilded Seringapatam firearms.",
        citations: ["plTipu", "wdSpine"],
      },
      {
        id: "c-nanaphadnavis-1792",
        name: "Nana Phadnavis",
        role: "Maratha Statesman",
        place: "Pune",
        region: "south-asia",
        birthYear: 1742,
        deathYear: 1800,
        blurb:
          "Veteran diplomat at Pune navigating shifting alliances among the Maratha Confederacy, Nizam, Mysore, and Calcutta.",
        citations: ["wdSpine"],
      },
      {
        id: "c-toussaint-1792",
        name: "Toussaint Louverture",
        role: "Haitian Revolutionary Leader",
        place: "Saint-Domingue",
        region: "americas",
        birthYear: 1743,
        deathYear: 1803,
        blurb:
          "Led the 1791–1803 Haitian Revolution against European colonial armies during Mysore's Third and Fourth Wars.",
        citations: ["wdSpine"],
      },
      {
        id: "c-napoleon-1792",
        name: "Napoleon Bonaparte",
        role: "French General & First Consul",
        place: "Paris / Cairo",
        region: "europe",
        birthYear: 1769,
        deathYear: 1821,
        blurb:
          "Wrote to Tipu Sultan from Cairo in January 1799 months before Seringapatam fell to Company-Nizam forces.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-tipu-1785",
        archive: "paper-lanterns",
        title: "Letter I · Tipu Sultan at Seringapatam to Mirza Mahommed Ali at Nugr",
        author: "Tipu Sultan (tr. William Kirkpatrick, 1811)",
        recipient: "Mirza Mahommed Ali, Superintendent of Elephant Stables at Nugr",
        dateline: "Putn (Seringapatam), 2d of Byázy, Year Uzl (17 February 1785)",
        year: 1785,
        origin: { name: "Seringapatam", coords: [76.68, 12.42] },
        destination: { name: "Nugr (Bednore)", coords: [75.03, 13.82] },
        arcId: "arc-seringapatam-muscat-1785",
        excerpt: archives.tipuSeringapatam1785,
        editorialContext:
          "Digitized verbatim in Paper Lanterns. Shows Tipu's granular oversight of provincial accountants (mutasaddis) and his custom Mauludi solar-lunar dating.",
        citationId: "plTipu",
      },
      {
        id: "v-buchanan-1800",
        archive: "akshara",
        title: "A Journey from Madras (1807) · Survey of Seringapatam & Mysore Districts",
        author: "Francis Buchanan",
        dateline: "1800 · Seringapatam, Mysore",
        year: 1800,
        origin: { name: "Seringapatam", coords: [76.68, 12.42] },
        excerpt: archives.buchananMysore1800,
        editorialContext:
          "Digitized in Project Akshara. Commissioned in 1800 right after Tipu's defeat, Buchanan documented agricultural tanks, weavers, and town reconstruction.",
        citationId: "akBuchanan1",
      },
    ],
    entities: [
      {
        id: "e-mysorean-rockets",
        kind: "artifact",
        facet: "conflict",
        name: "Iron-Cased Mysorean Rockets & Kaveri Armory",
        subtitle: "Metallurgical innovation at Seringapatam",
        dateLabel: "1780–1799 CE",
        region: "south-asia",
        coords: [76.68, 12.42],
        shortBlurb:
          "Hammered soft-iron combustion tubes multiplied rocket range to nearly two kilometers against cavalry.",
        longBlurb:
          "Captured specimens from Seringapatam were shipped directly to Woolwich Arsenal, where William Congreve adapted Mysore's iron-tube design for British service.",
        ...optMedia("media", imgTipu),
        entitySlug: "tipu-sultan",
        qid: "Q10088",
        citations: ["plTipu", "wdSpine"],
      },
    ],
    archivalTable: archives.tables.mysoreCrops1800,
    relatedCards: [],
    sources: collectSources(["plTipu", "akBuchanan1", "wdSpine", "cliopatria"]),
  };

  addUniqueSources(dossier, [archives.tables.mysoreCrops1800.citationId]);
  attachMuseumArtifact(
    dossier,
    museumById,
    "met-24490",
    "craft",
    "Gold- and silver-inlaid Seringapatam flintlock blunderbuss dated Mauludi era 1222 (1793–94 CE).",
    "Forged in Tipu Sultan's royal workshops at Seringapatam in 1793–94, this tiger-stripe-decorated firearm fuses Mysore steel metallurgy with European lock mechanics.",
    ["plTipu"],
  );
  attachMuseumArtifact(
    dossier,
    museumById,
    "met-29616",
    "craft",
    "Mysore flintlock blunderbuss from Srirangapatna dated Mauludi era 1225 (1796–97 CE).",
    "Inlaid in silver, gold, and copper alloy three years before the final 1799 siege, demonstrating continuous royal arms craft inside Tipu Sultan's capital.",
    ["plTipu"],
  );
  return dossier;
}

async function buildBengalDossier(m: MediaFn, archives: S3ArchivesBundle): Promise<Dossier> {
  const [imgTagore, imgCalcutta, imgVivekananda, imgNaoroji] = await Promise.all([
    m("File:Rabindranath Tagore in 1909.jpg", "Rabindranath Tagore portrait, 1909"),
    m("File:University of Calcutta 7383.JPG", "University of Calcutta historic building"),
    m("File:Swami Vivekananda-1893-09-signed.jpg", "Swami Vivekananda in Chicago, 1893"),
    m("File:Dadabhai Naoroji, 1892.jpg", "Dadabhai Naoroji portrait, 1892"),
  ]);

  const dossier: Dossier = {
    schemaVersion: 1,
    slug: "bengal-cosmopolis-1913",
    kind: "place",
    title: "Faridpur, Santiniketan & the Anticolonial Republic of Letters (1913)",
    subtitle:
      "Nobel-season correspondence, peasant jute budgets, Drain Theory economics, and global solidarity across Bengal and London",
    eraLabel: "Swadeshi & Anticolonial Modernity · 1888–1928 CE",
    focalYear: 1913,
    yearSpan: [1888, 1928],
    region: "south-asia",
    coords: [88.36, 22.57],
    zoom: 4.0,
    historianIntro: {
      headline:
        "Between East Bengal's river deltas and London's literary circles, Indian poets, economists, and reformers built an anticolonial republic of letters.",
      paragraphs: [
        "In August 1913 — three months before Gitanjali earned Asia's first Nobel Prize in Literature — Rabindranath Tagore wrote from London to C. F. Andrews yearning to return to the open-air ashram classrooms of Santiniketan. Across the same era, Toru Dutt's transnational letters, Swami Vivekananda's 1893 Chicago speeches, Begum Rokeya Sakhawat Hossain's feminist utopia Sultana's Dream (1905), and Dadabhai Naoroji's statistical Drain Theory turned Bengal and Bombay into centers of global intellectual critique.",
        "Combining Paper Lanterns and Project Akshara pairs these literary and political voices with rural delta reality: M. K. Gandhi's December 1924 postcard written on a moving train to Madeleine Slade (Mirabehn) in London thanks her for £20 supporting hand-spun khadi wheels, while J. C. Jack's 1916 survey of Faridpur district measures the exact rice, jute, and weaving livelihoods sustaining Bengal's villages.",
      ],
      watchFor: [
        "Compare Tagore's 1913 London letter seeking 'that obscurity where all living seeds find their true soil' with Gandhi's 1924 train postcard organizing charkha funds.",
        "Inspect J. C. Jack's Faridpur agricultural table alongside Dadabhai Naoroji's Drain Theory to trace how peasant output sustained imperial balances.",
      ],
      citations: [
        "plTagoreFriend",
        "plBapuMira",
        "plVivekananda",
        "plToruDutt",
        "akJackFaridpur",
        "akNaoroji",
        "wdSpine",
        "cliopatria",
      ],
    },
    connections: [
      {
        id: "arc-santiniketan-london-1913",
        kind: "letter",
        lenses: ["voices", "beliefs"],
        from: { name: "London", coords: [-0.13, 51.51] },
        to: { name: "Santiniketan, Bengal", coords: [87.68, 23.68] },
        yearSpan: [1912, 1914],
        label: "Tagore's August 1913 London → Santiniketan Dispatch",
        summary:
          "Tagore reflects on Western literary fame and prepares to return to Santiniketan's experimental school.",
        citations: ["plTagoreFriend"],
      },
      {
        id: "arc-calcutta-chicago-1893",
        kind: "pilgrimage",
        lenses: ["beliefs", "voices"],
        from: { name: "Calcutta", coords: [88.36, 22.57] },
        to: { name: "Chicago (via Yokohama)", coords: [-87.63, 41.88] },
        yearSpan: [1893, 1902],
        label: "Vivekananda's 1893 Calcutta → Chicago Voyage",
        summary:
          "Letters from Yokohama and Chicago carried Vedanta philosophy and Indian youth reform across the Pacific and Atlantic.",
        citations: ["plVivekananda", "wdSpine"],
      },
      {
        id: "arc-india-london-gandhi-1924",
        kind: "letter",
        lenses: ["voices", "craft"],
        from: { name: "Sabarmati / Indian Railways", coords: [72.58, 23.06] },
        to: { name: "Campden Hill, London", coords: [-0.19, 51.51] },
        yearSpan: [1909, 1928],
        label: "Gandhi–Mirabehn Charkha Postcard & Tolstoy Correspondence",
        summary:
          "From Yasnaya Polyana letters in 1909–1910 to a 1924 train postcard thanking Madeleine Slade for spinning-wheel funds.",
        citations: ["plBapuMira"],
      },
      {
        id: "arc-faridpur-calcutta-1916",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: { name: "Faridpur Delta", coords: [89.84, 23.6] },
        to: { name: "Calcutta Jute & Grain Quays", coords: [88.36, 22.57] },
        yearSpan: [1888, 1928],
        label: "Faridpur → Calcutta Riverine Jute & Rice Corridor",
        summary:
          "Padma and Madhumati river steamers carried smallholder rice and golden jute fiber straight to Calcutta's mills and ports.",
        citations: ["akJackFaridpur"],
      },
    ],
    dynastyTree: [
      {
        id: "bn-naoroji",
        name: "Dadabhai Naoroji",
        role: "Economist, Drain Theorist & MP",
        reignLabel: "1825–1917 CE",
        startYear: 1867,
        endYear: 1917,
        parentIds: [],
        edgeKind: "parent",
        qid: "Q10240",
        entitySlug: "dadabhai-naoroji",
        ...optMedia("portrait", imgNaoroji),
        blurb:
          "Quantified imperial wealth transfers in Poverty and Un-British Rule in India (1901).",
        citations: ["akNaoroji", "wdSpine"],
      },
      {
        id: "bn-toru",
        name: "Toru Dutt",
        role: "Bilingual Poet & Correspondent",
        reignLabel: "1856–1877 CE",
        startYear: 1872,
        endYear: 1877,
        parentIds: ["bn-naoroji"],
        edgeKind: "predecessor",
        qid: "Q7827414",
        entitySlug: "toru-dutt",
        blurb:
          "Pioneered Indian English and French literary translation between Calcutta and Cambridge before dying at 21.",
        citations: ["plToruDutt", "wdSpine"],
      },
      {
        id: "bn-vivekananda",
        name: "Swami Vivekananda",
        role: "Philosopher & Global Correspondent",
        reignLabel: "1863–1902 CE",
        startYear: 1893,
        endYear: 1902,
        parentIds: ["bn-naoroji"],
        edgeKind: "predecessor",
        qid: "Q47478",
        entitySlug: "swami-vivekananda",
        ...optMedia("portrait", imgVivekananda),
        blurb:
          "Inspired cosmopolitan civic service across India, Japan, Europe, and North America.",
        citations: ["plVivekananda", "wdSpine"],
      },
      {
        id: "bn-tagore",
        name: "Rabindranath Tagore",
        role: "Poet, Educator & Nobel Laureate",
        reignLabel: "1861–1941 CE (Nobel 1913)",
        startYear: 1888,
        endYear: 1928,
        parentIds: ["bn-vivekananda"],
        edgeKind: "predecessor",
        highlight: true,
        qid: "Q7241",
        entitySlug: "rabindranath-tagore",
        ...optMedia("portrait", imgTagore),
        blurb:
          "Founded Visva-Bharati at Santiniketan as an international university uniting rural craft and world literatures.",
        citations: ["plTagoreFriend", "wdSpine"],
      },
      {
        id: "bn-gandhi",
        name: "M. K. Gandhi",
        role: "Swadeshi Organizer & Correspondent",
        reignLabel: "1869–1948 CE",
        startYear: 1909,
        endYear: 1928,
        parentIds: ["bn-tagore"],
        edgeKind: "predecessor",
        blurb:
          "Debated Tagore respectfully on nationalism while mobilizing khadi spinning wheels across rural India.",
        citations: ["plBapuMira", "wdSpine"],
      },
    ],
    contemporaries: [
      {
        id: "c-tagore-1913",
        name: "Rabindranath Tagore",
        role: "Poet & Santiniketan Founder",
        place: "Santiniketan / London",
        region: "south-asia",
        birthYear: 1861,
        deathYear: 1941,
        qid: "Q7241",
        entitySlug: "rabindranath-tagore",
        ...optMedia("portrait", imgTagore),
        blurb:
          "Awarded the 1913 Nobel Prize in Literature months after writing to C. F. Andrews from London.",
        citations: ["plTagoreFriend", "wdSpine"],
      },
      {
        id: "c-gandhi-1913",
        name: "Mahatma Gandhi",
        role: "Anticolonial Leader & Writer",
        place: "Sabarmati / Champaran",
        region: "south-asia",
        birthYear: 1869,
        deathYear: 1948,
        blurb:
          "Bridged South Africa, rural Bihar, and London supporters through thousands of surviving postcards and letters.",
        citations: ["plBapuMira", "wdSpine"],
      },
      {
        id: "c-rokeya-1913",
        name: "Begum Rokeya Sakhawat Hossain",
        role: "Feminist Author & Educator",
        place: "Bhagalpur / Calcutta",
        region: "south-asia",
        birthYear: 1880,
        deathYear: 1932,
        blurb:
          "Opened Calcutta's Sakhawat Memorial Girls' School in 1911 and imagined solar-powered women's science in Sultana's Dream.",
        citations: ["wdSpine"],
      },
      {
        id: "c-naoroji-1913",
        name: "Dadabhai Naoroji",
        role: "Economist & Statesman",
        place: "Bombay / London",
        region: "south-asia",
        birthYear: 1825,
        deathYear: 1917,
        qid: "Q10240",
        entitySlug: "dadabhai-naoroji",
        ...optMedia("portrait", imgNaoroji),
        blurb:
          "Pioneered economic nationalism by proving how unrequited export surpluses impoverished South Asian villages.",
        citations: ["akNaoroji", "wdSpine"],
      },
      {
        id: "c-dubois-1913",
        name: "W. E. B. Du Bois",
        role: "Sociologist & Pan-Africanist Editor",
        place: "New York / Atlanta",
        region: "americas",
        birthYear: 1868,
        deathYear: 1963,
        blurb:
          "Edited The Crisis in 1913 and corresponded with Indian anticolonial intellectuals including Tagore and Lajpat Rai.",
        citations: ["wdSpine"],
      },
    ],
    voices: [
      {
        id: "v-tagore-1913",
        archive: "paper-lanterns",
        title: "Letters to a Friend · Rabindranath Tagore in London to C. F. Andrews",
        author: "Rabindranath Tagore",
        recipient: "Charles Freer Andrews (at Santiniketan)",
        dateline: "London, August 16th, 1913",
        year: 1913,
        origin: { name: "London", coords: [-0.13, 51.51] },
        destination: { name: "Santiniketan, Bengal", coords: [87.68, 23.68] },
        arcId: "arc-santiniketan-london-1913",
        excerpt: archives.tagoreLondon1913,
        editorialContext:
          "Digitized verbatim in Paper Lanterns. Written weeks before the Nobel announcement, Tagore longs to leave metropolitan acclaim for Santiniketan's quiet classrooms.",
        citationId: "plTagoreFriend",
      },
      {
        id: "v-gandhi-mira-1924",
        archive: "paper-lanterns",
        title: "Bapu's Letters to Mira · Post Card 1 (On the Train, Dec 1924)",
        author: "M. K. Gandhi",
        recipient: "Madeleine Slade (Mirabehn), London",
        dateline: "On the train, 31-12-’24",
        year: 1924,
        origin: { name: "Indian Railways (Gujarat–Bengal)", coords: [72.58, 23.06] },
        destination: { name: "Campden Hill, London", coords: [-0.19, 51.51] },
        arcId: "arc-india-london-gandhi-1924",
        excerpt: archives.gandhiMira1924,
        editorialContext:
          "Digitized verbatim in Paper Lanterns. Gandhi thanks Mirabehn for £20 earmarked for popularizing the spinning wheel (charkha) and urges a disciplined year of preparation.",
        citationId: "plBapuMira",
      },
      {
        id: "v-jack-faridpur-1916",
        archive: "akshara",
        title: "The Economic Life of a Bengal District (1916) · Faridpur Homesteads & Jute",
        author: "J. C. Jack",
        dateline: "1916 · Faridpur District, Bengal",
        year: 1916,
        origin: { name: "Faridpur, Bengal", coords: [89.84, 23.6] },
        arcId: "arc-faridpur-calcutta-1916",
        excerpt: archives.jackFaridpur1916,
        editorialContext:
          "Digitized in Project Akshara. A door-to-door economic census of nearly two million East Bengal residents measuring bamboo huts, rice yields, debt, and jute cultivation.",
        citationId: "akJackFaridpur",
      },
    ],
    entities: [
      {
        id: "e-toru-dutt-letters",
        kind: "person",
        facet: "voices",
        name: "Toru Dutt: Calcutta–Cambridge–Paris Letters",
        subtitle: "Early voice of multilingual Indian modernism",
        dateLabel: "1856–1877 CE",
        region: "south-asia",
        coords: [88.36, 22.57],
        shortBlurb:
          "Wrote vibrant French- and English-language correspondence bridging Bengal's Bagbazar garden and European salons.",
        longBlurb:
          "Compiled posthumously in Harihar Das's 1921 Life and Letters (Paper Lanterns), Toru Dutt translated Sanskrit ballads and French Romantic verse before age 21.",
        entitySlug: "toru-dutt",
        qid: "Q7827414",
        citations: ["plToruDutt", "wdSpine"],
      },
      {
        id: "e-vivekananda-letters",
        kind: "person",
        facet: "beliefs",
        name: "Swami Vivekananda's Global Correspondence",
        subtitle: "From Calcutta and Madras to Yokohama & Chicago (1893)",
        dateLabel: "1888–1902 CE",
        region: "south-asia",
        coords: [88.36, 22.57],
        shortBlurb:
          "Over 300 preserved letters charting his 1893 Parliament of Religions journey and cosmopolitan civic ideals.",
        longBlurb:
          "Digitized in Paper Lanterns, Vivekananda's letters link Indian social reform directly to Japanese industrial observers and American lecture halls.",
        ...optMedia("media", imgVivekananda),
        entitySlug: "swami-vivekananda",
        qid: "Q47478",
        citations: ["plVivekananda", "wdSpine"],
      },
      {
        id: "e-naoroji-drain",
        kind: "work",
        facet: "exchange",
        name: "Dadabhai Naoroji's Drain Theory",
        subtitle: "Poverty and Un-British Rule in India (1901)",
        dateLabel: "1867–1901 CE",
        region: "south-asia",
        coords: [72.83, 18.96],
        shortBlurb:
          "Demonstrated with official customs ledgers how Home Charges drained Indian agrarian surpluses to London.",
        longBlurb:
          "Preserved in Project Akshara, Naoroji's statistical critique laid the intellectual foundation for Swadeshi self-reliance and economic history.",
        ...optMedia("media", imgNaoroji),
        entitySlug: "dadabhai-naoroji",
        qid: "Q10240",
        citations: ["akNaoroji", "wdSpine"],
      },
      {
        id: "e-calcutta-university",
        kind: "artifact",
        facet: "craft",
        name: "Calcutta Presses, Periodicals & Universities",
        subtitle: "Printing vernacular debates across Bengal",
        dateLabel: "1888–1928 CE",
        region: "south-asia",
        coords: [88.36, 22.57],
        shortBlurb:
          "Bengali and English presses linked rural districts like Faridpur and Santiniketan to Tokyo, Paris, and London.",
        longBlurb:
          "Journals such as Prabasi, Modern Review, and Sabuj Patra circulated anti-colonial essays, poetry, and economic statistics across Asia.",
        ...optMedia("media", imgCalcutta),
        citations: ["plTagoreFriend", "wdSpine"],
      },
    ],
    archivalTable: archives.tables.faridpurProduce1916,
    relatedCards: [],
    sources: collectSources([
      "plTagoreFriend",
      "plBapuMira",
      "plVivekananda",
      "plToruDutt",
      "akJackFaridpur",
      "akNaoroji",
      "wdSpine",
      "cliopatria",
    ]),
  };

  addUniqueSources(dossier, [archives.tables.faridpurProduce1916.citationId]);
  return dossier;
}

export async function buildS3Dossiers(
  m: MediaFn,
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): Promise<Dossier[]> {
  return Promise.all([
    buildHiradoDossier(m, archives, museumById),
    buildDeccanSuratDossier(m, archives, museumById),
    buildMysoreDossier(m, archives, museumById),
    buildBengalDossier(m, archives),
  ]);
}

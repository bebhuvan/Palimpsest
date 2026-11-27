import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const MODERN_SCIENCE_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "silk-road-dunhuang-400",
    kind: "place",
    title: "Dunhuang, Gandhara & the Silk Road of Faiths (400 CE)",
    subtitle:
      "Caravan oases, Sogdian translators, cave libraries, and how trade carried Buddhism and art across Asia",
    eraLabel: "Silk Road Transmission · 350–650 CE",
    focalYear: 400,
    yearSpan: [350, 650],
    region: "central-asia-steppe",
    coords: [94.66, 40.14],
    zoom: 4.1,
    primaryQid: "Q43286",
    wpTitle: "Mogao Caves",
    headline:
      "Along the Hexi Corridor oasis of Dunhuang, caravan profits paid for painted Buddhist caves and multilingual translation workshops.",
    paragraphs: [
      "Where the northern and southern routes around the Taklamakan Desert converged at Dunhuang, merchants traded silk, jade, horses, and lapis lazuli while funding rock-cut sanctuaries at the Mogao Caves. Caravans did not move goods alone: monks from Kushan Gandhara, Kucha, and Sogdia traveled alongside traders, turning oasis monasteries into guesthouses, banking centers, and translation bureaus.",
      "Scholars like the Kuchean translator Kumārajīva in Chang'an and pilgrims such as Faxian and Xuanzang rendered thousands of Sanskrit and Prakrit sutras, medical handbooks, and astronomical treatises into Chinese. Cave 17 at Mogao eventually sealed tens of thousands of manuscripts in Chinese, Tibetan, Sanskrit, Khotanese, Sogdian, and Hebrew, preserving an unequaled cross-section of Afro-Eurasian cultural exchange.",
    ],
    watchFor: [
      "Notice how Buddhist art at Dunhuang blends Indian iconography, Hellenistic Gandharan drapery, Persian textiles, and Chinese brushwork.",
      "Follow how Sogdian merchant letters and Dunhuang tax contracts show ordinary commerce sustaining long-distance religious networks.",
    ],
    arcs: [
      {
        id: "arc-dunhuang-gandhara-faith",
        kind: "pilgrimage",
        lenses: ["beliefs", "routes"],
        from: ["Taxila & Gandhara", [71.58, 34.01]],
        to: ["Dunhuang (Mogao Caves)", [94.66, 40.14]],
        label: "Pamir & Tarim Buddhist Caravan Route",
        summary:
          "Monks and Sogdian merchants carried birch-bark manuscripts, relics, and Gandharan sculpture across Central Asian oasis kingdoms.",
      },
      {
        id: "arc-dunhuang-changan-sutras",
        kind: "script",
        lenses: ["beliefs", "craft"],
        from: ["Dunhuang & Kucha", [94.66, 40.14]],
        to: ["Chang'an Translation Bureaus", [108.94, 34.26]],
        label: "Kuchean & Sanskrit-to-Chinese Translation",
        summary:
          "Kumārajīva's state-sponsored Chang'an bureau produced lucid Chinese editions of Mahayana texts that shaped all of East Asia.",
      },
    ],
    beacons: [
      {
        id: "b-silk-road-dunhuang-400",
        title: "Dunhuang & the Silk Road of Faiths",
        placeLabel: "Dunhuang, Gansu",
        hook: "Oasis cave temples where silk caravans funded multilingual translation and Greco-Indian-Chinese art.",
        lenses: ["beliefs", "routes", "craft", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Kumārajīva",
        role: "Kuchean Buddhist Translator",
        reignLabel: "344–413 CE",
        startYear: 344,
        endYear: 413,
        qid: "Q335293",
        highlight: true,
        blurb:
          "Led Chang'an's imperial translation academy, turning complex Sanskrit sutras into fluent Chinese prose.",
      },
      {
        name: "Xuanzang",
        role: "Tang Pilgrim & Translator",
        reignLabel: "602–664 CE",
        startYear: 602,
        endYear: 664,
        qid: "Q42063",
        blurb:
          "Walked from Chang'an through Dunhuang to Nalanda in India, returning with 657 Sanskrit texts.",
      },
    ],
    contemporaries: [
      {
        name: "Chandragupta II",
        role: "Gupta Emperor",
        place: "Pataliputra, India",
        region: "south-asia",
        birthYear: 350,
        deathYear: 415,
        blurb: "Ruled northern India while the Chinese pilgrim Faxian toured Buddhist monasteries.",
      },
      {
        name: "Augustine of Hippo",
        role: "Bishop & Philosopher",
        place: "Hippo Regius, North Africa",
        region: "west-asia-north-africa",
        birthYear: 354,
        deathYear: 430,
        blurb:
          "Wrote Confessions in Roman Africa in the same decade Kumārajīva arrived in Chang'an.",
      },
      {
        name: "Hypatia of Alexandria",
        role: "Mathematician & Astronomer",
        place: "Alexandria, Egypt",
        region: "west-asia-north-africa",
        birthYear: 355,
        deathYear: 415,
        blurb:
          "Taught mathematics and astronomy in Alexandria while Dunhuang's first caves were painted.",
      },
    ],
    entities: [
      {
        slug: "mogao-caves-dunhuang",
        qid: "Q43286",
        wpTitle: "Mogao Caves",
        kind: "artifact",
        facet: "beliefs",
        name: "Mogao Caves (Dunhuang)",
        subtitle: "Oasis cliff sanctuaries & Library Cave",
        dateLabel: "366–14th c. CE",
        shortBlurb:
          "Nearly five hundred painted cliff shrines and a sealed cave vault preserving tens of thousands of medieval Silk Road manuscripts.",
        longBlurb:
          "Carved into sandstone cliffs outside Dunhuang, the Mogao Caves record a millennium of Buddhist murals, merchant donor portraits, and multilingual documents including the 868 CE Diamond Sutra.",
        coords: [94.8, 40.04],
        facts: [
          ["Location", "Dunhuang, Gansu, Hexi Corridor"],
          ["Key Discovery", "Cave 17 manuscript cache (sealed c. 1000 CE)"],
        ],
        relatedSlugs: ["kumarajiva", "sogdia-merchants", "xuanzang-pilgrim"],
      },
      {
        slug: "kumarajiva",
        qid: "Q335293",
        wpTitle: "Kumārajīva",
        kind: "person",
        facet: "beliefs",
        name: "Kumārajīva",
        subtitle: "Master translator of Kucha & Chang'an",
        dateLabel: "344–413 CE",
        shortBlurb:
          "Kuchean scholar of Indian and Central Asian parentage whose Chang'an translation bureau gave East Asian Buddhism its classical vocabulary.",
        longBlurb:
          "Captured during a frontier campaign and later honored by Later Qin rulers in Chang'an, Kumārajīva directed hundreds of monks to translate the Lotus, Diamond, and Vimalakirti sutras into clear literary Chinese.",
        facts: [
          ["Origin", "Kucha (Tarim Basin)"],
          ["Work", "Lotus Sutra & Diamond Sutra Chinese translations"],
        ],
        relatedSlugs: ["mogao-caves-dunhuang", "xuanzang-pilgrim"],
      },
      {
        slug: "sogdia-merchants",
        qid: "Q486244",
        wpTitle: "Sogdia",
        kind: "event",
        facet: "exchange",
        name: "Sogdian Silk Road Network",
        subtitle: "Trans-Eurasian Iranian merchant diaspora",
        dateLabel: "300–800 CE",
        shortBlurb:
          "Merchants from Samarkand and Panjikent whose letters, colonies, and lingua franca knit together Persia, India, the steppe, and China.",
        longBlurb:
          "Surviving 4th-century Sogdian Ancient Letters found near Dunhuang document family finances, wool and musk prices, and political collapse across China—showing how diaspora trust ran the overland silk trade.",
        coords: [66.96, 39.65],
        facts: [
          ["Heartland", "Samarkand & Panjikent (Transoxiana)"],
          ["Legacy", "Old Uyghur and Mongolian scripts descend from Sogdian writing"],
        ],
        relatedSlugs: ["mogao-caves-dunhuang", "kumarajiva"],
      },
      {
        slug: "xuanzang-pilgrim",
        qid: "Q42063",
        wpTitle: "Xuanzang",
        kind: "person",
        facet: "voices",
        name: "Xuanzang",
        subtitle: "Tang traveler, scholar & eyewitness to India",
        dateLabel: "602–664 CE",
        shortBlurb:
          "Chinese monk who slipped past border guards to journey 16 years through Central Asia and India, studying at Nalanda.",
        longBlurb:
          "Xuanzang's Great Tang Records on the Western Regions remains a priceless firsthand geographical and social survey of 7th-century Central Asia and India.",
        facts: [
          ["Journey", "629–645 CE (Chang'an to Nalanda and back)"],
          ["Texts Returned", "657 Sanskrit manuscripts"],
        ],
        relatedSlugs: ["mogao-caves-dunhuang", "kumarajiva"],
      },
    ],
  },

  {
    slug: "amsterdam-finance-1602",
    kind: "place",
    title: "Amsterdam, the VOC & Joint-Stock Finance (1602 CE)",
    subtitle:
      "Tradable company shares, central bank clearing, armed spice monopolies, and the law of the sea",
    eraLabel: "Commercial Capitalism · 1602–1672 CE",
    focalYear: 1602,
    yearSpan: [1602, 1672],
    region: "europe",
    coords: [4.9, 52.37],
    zoom: 4.5,
    primaryQid: "Q159766",
    wpTitle: "Dutch East India Company",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["amsterdam-finance-1602"],
    headline:
      "To finance multi-year Asian spice voyages, Amsterdam pooled permanent share capital, built a stock exchange, and chartered an armed corporate empire.",
    paragraphs: [
      "In 1602 the Dutch Republic merged rival Asian trading syndicates into the Vereenigde Oostindische Compagnie (VOC), granting it a twenty-one-year Asian trade monopoly plus sovereign powers to wage war, mint coins, build forts, and sign treaties. Because investors could not withdraw their original capital for a decade, Amsterdam's bourse immediately developed a secondary market where shares changed hands daily—creating the world's first permanently capitalized joint-stock exchange.",
      "Seven years later the Bank of Amsterdam (Wisselbank) standardized chaotic European coinage into trusted ledger bank-florins, lowering interest rates and making Holland Europe's clearinghouse. Yet that financial sophistication rested directly on violence in the Maluku Islands, where VOC fleets enforced nutmeg and clove monopolies through forced labor, plantation massacres in Banda, and maritime blockades justified by Hugo Grotius's treatise Mare Liberum.",
    ],
    watchFor: [
      "Trace how permanent locked-in equity created liquid stock trading, options, and short-selling on the Amsterdam Beurs.",
      "Compare Dutch maritime financial innovation at home with monopoly coercion in Batavia, Banda, and Cape Town.",
    ],
    arcs: [
      {
        id: "arc-amsterdam-batavia-voc",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["Amsterdam Exchange", [4.9, 52.37]],
        to: ["Batavia & Banda Islands", [106.85, -6.21]],
        label: "VOC Joint-Stock Spice & Silver Circuit",
        summary:
          "Permanent share capital funded armed fleets carrying American and Japanese silver to control Asian spice ports.",
        dossierSlug: "indian-ocean-1607",
      },
      {
        id: "arc-amsterdam-nagasaki-deshima",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Batavia (Java)", [106.85, -6.21]],
        to: ["Deshima (Nagasaki)", [129.87, 32.74]],
        label: "Intra-Asian Silver, Copper & Silk Trade",
        summary:
          "VOC factors profited as much from carrying silk, copper, and silver between Japan, Taiwan, India, and Persia as from shipping spices to Europe.",
        dossierSlug: "nagasaki-rangaku-edo-1774",
      },
    ],
    beacons: [
      {
        id: "b-amsterdam-finance-1602",
        title: "Amsterdam & the First Stock Market",
        placeLabel: "Amsterdam, Dutch Republic",
        hook: "How the VOC, Bank of Amsterdam, and tradable shares invented modern finance alongside armed monopolies.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Johan van Oldenbarnevelt",
        role: "Land's Advocate of Holland",
        reignLabel: "1586–1619 CE",
        startYear: 1586,
        endYear: 1619,
        highlight: true,
        blurb:
          "Architect of the 1602 VOC charter uniting provincial merchant chambers into a national company.",
      },
      {
        name: "Hugo Grotius",
        role: "Jurist & Legal Theorist",
        reignLabel: "1583–1645 CE",
        startYear: 1583,
        endYear: 1645,
        qid: "Q154959",
        blurb:
          "Wrote Mare Liberum (1609) defending Dutch VOC seizures of Portuguese ships and founding international maritime law.",
      },
    ],
    contemporaries: [
      {
        name: "Tokugawa Ieyasu",
        role: "Shogun of Japan",
        place: "Edo, Japan",
        region: "east-asia",
        birthYear: 1543,
        deathYear: 1616,
        blurb:
          "Granted Dutch VOC ships trading passes in Hirado after uniting Japan at Sekigahara.",
      },
      {
        name: "Jahangir",
        role: "Mughal Emperor",
        place: "Agra, India",
        region: "south-asia",
        birthYear: 1569,
        deathYear: 1627,
        blurb:
          "Negotiated Surat factory privileges with competing Dutch and English company factors.",
      },
      {
        name: "Shah Abbas I",
        role: "Safavid Shah",
        place: "Isfahan, Iran",
        region: "west-asia-north-africa",
        birthYear: 1571,
        deathYear: 1629,
        blurb: "Sold Iranian raw silk to VOC and Armenian merchants through Bandar Abbas.",
      },
    ],
    entities: [
      {
        slug: "dutch-east-india-company",
        qid: "Q159766",
        wpTitle: "Dutch East India Company",
        kind: "event",
        facet: "exchange",
        name: "Dutch East India Company (VOC)",
        subtitle: "First permanent joint-stock multinational",
        dateLabel: "1602–1799 CE",
        shortBlurb:
          "Chartered Dutch mega-corporation combining tradable public equity with warships, colonial forts, and Asian spice monopolies.",
        longBlurb:
          "Sending nearly a million Europeans to Asia over two centuries, the VOC pioneered modern corporate finance while enforcing violent nutmeg and clove monopolies across the Indonesian archipelago.",
        coords: [4.9, 52.37],
        facts: [
          ["Founded", "20 March 1602 (6.4 million guilders initial capital)"],
          ["Asian Headquarters", "Batavia (Jakarta), founded 1619"],
        ],
        relatedSlugs: ["amsterdam-stock-exchange", "bank-of-amsterdam", "hugo-grotius"],
      },
      {
        slug: "amsterdam-stock-exchange",
        qid: "Q478720",
        wpTitle: "Euronext Amsterdam",
        kind: "event",
        facet: "exchange",
        name: "Amsterdam Stock Exchange",
        subtitle: "World's oldest continuous equity bourse",
        dateLabel: "est. 1602 CE",
        shortBlurb:
          "Secondary market where ordinary citizens, merchants, and speculators traded VOC shares, futures, and options daily.",
        longBlurb:
          "Built around Hendrick de Keyser's Beurs courtyard, Amsterdam's exchange turned illiquid long-distance shipping ventures into continuously priced financial assets.",
        coords: [4.89, 52.37],
        facts: [
          ["First Listed Equity", "VOC shares (1602)"],
          ["Innovations", "Continuous trading, forwards, short-selling"],
        ],
        relatedSlugs: ["dutch-east-india-company", "bank-of-amsterdam"],
      },
      {
        slug: "bank-of-amsterdam",
        qid: "Q478744",
        wpTitle: "Bank of Amsterdam",
        kind: "event",
        facet: "exchange",
        name: "Bank of Amsterdam (Wisselbank)",
        subtitle: "Forerunner of modern central banking",
        dateLabel: "1609–1820 CE",
        shortBlurb:
          "Municipal exchange bank that replaced clipped, mixed coins with reliable book-entry transfers across European trade.",
        longBlurb:
          "By accepting hundreds of European and colonial coins by assay weight and settling large bills via ledger entries, the Wisselbank gave Amsterdam a stable international unit of account.",
        coords: [4.89, 52.37],
        facts: [
          ["Founded", "1609 CE inside Amsterdam's Town Hall"],
          ["Role", "Bullion clearinghouse and precursor to central banks"],
        ],
        relatedSlugs: ["dutch-east-india-company", "amsterdam-stock-exchange"],
      },
      {
        slug: "hugo-grotius",
        qid: "Q154959",
        wpTitle: "Hugo Grotius",
        kind: "person",
        facet: "rulers",
        name: "Hugo Grotius",
        subtitle: "Architect of international & maritime law",
        dateLabel: "1583–1645 CE",
        shortBlurb:
          "Dutch jurist who formulated the freedom of the seas (Mare Liberum) and foundational laws of war and peace.",
        longBlurb:
          "Hired by the VOC to justify seizing the Portuguese carrack Santa Catarina in Singapore Strait, Grotius argued that oceans belonged to no crown—shaping international law for centuries.",
        facts: [
          ["Key Works", "Mare Liberum (1609), De jure belli ac pacis (1625)"],
          ["Role", "Legal counsel to the VOC and Swedish ambassador"],
        ],
        relatedSlugs: ["dutch-east-india-company", "bank-of-amsterdam"],
      },
    ],
  },

  {
    slug: "galileo-scientific-revolution-1610",
    kind: "place",
    title: "Padua, Prague & the Telescope: The Scientific Revolution (1610 CE)",
    subtitle:
      "Glass lenses, elliptical orbits, blood circulation, and the rise of experimental science",
    eraLabel: "Scientific Revolution · 1600–1650 CE",
    focalYear: 1610,
    yearSpan: [1600, 1650],
    region: "europe",
    coords: [11.88, 45.41],
    zoom: 4.5,
    primaryQid: "Q307",
    wpTitle: "Galileo Galilei",
    headline:
      "In the winter of 1609–1610, Galileo aimed an improved Dutch spyglass at the night sky and shattered two thousand years of Aristotelian cosmology.",
    paragraphs: [
      "Working in the Venetian Republic's university town of Padua, Galileo Galilei ground his own lenses to build a twenty-power telescope and sketched a cratered Moon, uncountable stars in the Milky Way, and four moons orbiting Jupiter. Published rapidly in Venice as Sidereus Nuncius (1610), his observations gave visible proof that not every heavenly body circled the Earth.",
      "Across Europe, a wider shift in how humans tested truth was already underway. In Prague, Johannes Kepler used Tycho Brahe's naked-eye star catalog to prove planets move in ellipses rather than perfect circles; in London, William Harvey demonstrated through quantitative experiments that the heart pumps blood in a closed loop; and Francis Bacon championed organized empirical inquiry over appeals to ancient authority.",
    ],
    watchFor: [
      "Notice how Venetian spectacle-makers, Dutch lens-grinders, and print shops enabled Galileo's astronomical breakthrough.",
      "Follow how the telescope, mathematical laws, and controlled dissection converged into modern scientific method.",
    ],
    arcs: [
      {
        id: "arc-padua-prague-astronomy",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Padua & Venice (Galileo)", [11.88, 45.41]],
        to: ["Prague (Kepler)", [14.44, 50.08]],
        label: "Sidereus Nuncius & Elliptical Orbits",
        summary:
          "Kepler publicly backed Galileo's telescopic discoveries and explained lens optics in his Dioptrice (1611).",
      },
      {
        id: "arc-padua-london-harvey",
        kind: "science",
        lenses: ["craft"],
        from: ["University of Padua", [11.88, 45.41]],
        to: ["London (William Harvey)", [-0.13, 51.51]],
        label: "Paduan Anatomy to Circulation of Blood",
        summary:
          "Trained under Fabricius in Padua, William Harvey returned to London to prove the heart drives continuous blood circulation.",
      },
    ],
    beacons: [
      {
        id: "b-galileo-1610",
        title: "Galileo, Kepler & the Scientific Revolution",
        placeLabel: "Padua, Prague & London",
        hook: "How ground glass lenses, planetary math, and experimental anatomy overturned ancient authority.",
        lenses: ["craft", "beliefs", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Galileo Galilei",
        role: "Astronomer & Physicist",
        reignLabel: "1564–1642 CE",
        startYear: 1564,
        endYear: 1642,
        qid: "Q307",
        highlight: true,
        blurb:
          "Turned the telescope on Jupiter and Venus and formulated mathematical laws of falling bodies.",
      },
      {
        name: "Johannes Kepler",
        role: "Imperial Mathematician",
        reignLabel: "1571–1630 CE",
        startYear: 1571,
        endYear: 1630,
        qid: "Q8963",
        blurb:
          "Discovered the three mathematical laws of planetary motion from Tycho Brahe's observations.",
      },
    ],
    contemporaries: [
      {
        name: "Xu Guangqi",
        role: "Ming Astronomer & Agronomist",
        place: "Beijing & Shanghai, China",
        region: "east-asia",
        birthYear: 1562,
        deathYear: 1633,
        blurb:
          "Collaborated with Matteo Ricci to translate Euclid's Elements into Chinese and reform the Ming calendar.",
      },
      {
        name: "Mulla Sadra",
        role: "Philosopher",
        place: "Shiraz & Isfahan, Iran",
        region: "west-asia-north-africa",
        birthYear: 1571,
        deathYear: 1640,
        blurb:
          "Led the School of Isfahan's metaphysical revival during the exact decades of Galileo's telescopic debates.",
      },
      {
        name: "William Shakespeare",
        role: "Playwright",
        place: "London, England",
        region: "europe",
        birthYear: 1564,
        deathYear: 1616,
        blurb: "Born the same year as Galileo and wrote The Tempest as Sidereus Nuncius spread.",
      },
    ],
    entities: [
      {
        slug: "galileo-galilei",
        qid: "Q307",
        wpTitle: "Galileo Galilei",
        kind: "person",
        facet: "craft",
        name: "Galileo Galilei",
        subtitle: "Observational astronomer & experimental physicist",
        dateLabel: "1564–1642 CE",
        shortBlurb:
          "Italian physicist who mapped Jupiter's moons, Venus's phases, and inclined-plane motion before his 1633 Inquisition trial.",
        longBlurb:
          "By uniting handcrafted instruments with mathematical measurement, Galileo laid the foundations of modern kinematics and observational astronomy.",
        coords: [11.88, 45.41],
        facts: [
          ["Key Works", "Sidereus Nuncius (1610), Two New Sciences (1638)"],
          ["Trial", "Placed under house arrest by the Roman Inquisition (1633)"],
        ],
        relatedSlugs: ["johannes-kepler", "william-harvey", "francis-bacon"],
      },
      {
        slug: "johannes-kepler",
        qid: "Q8963",
        wpTitle: "Johannes Kepler",
        kind: "person",
        facet: "craft",
        name: "Johannes Kepler",
        subtitle: "Discoverer of planetary laws & optical theory",
        dateLabel: "1571–1630 CE",
        shortBlurb:
          "German mathematician who discarded circular orbits to uncover the three elliptical laws governing planetary motion.",
        longBlurb:
          "Kepler's Astronomia Nova (1609) and Harmonices Mundi (1619) supplied the mathematical bedrock that Isaac Newton later explained with universal gravitation.",
        coords: [14.44, 50.08],
        facts: [
          ["Breakthrough", "Three Laws of Planetary Motion (1609–1619)"],
          ["Optics", "Explained how the human eye focuses inverted images on the retina"],
        ],
        relatedSlugs: ["galileo-galilei", "francis-bacon"],
      },
      {
        slug: "william-harvey",
        qid: "Q93128",
        wpTitle: "William Harvey",
        kind: "person",
        facet: "craft",
        name: "William Harvey",
        subtitle: "Discoverer of blood circulation",
        dateLabel: "1578–1657 CE",
        shortBlurb:
          "English physician who proved through flow calculations and vein-valve experiments that the heart pumps blood in a continuous circuit.",
        longBlurb:
          "Published in De Motu Cordis (1628), Harvey's quantitative physiology overturned Galenic medicine that had stood for fourteen centuries.",
        coords: [-0.13, 51.51],
        facts: [
          ["Key Work", "De Motu Cordis (1628)"],
          ["Training", "University of Padua (MD 1602)"],
        ],
        relatedSlugs: ["galileo-galilei", "francis-bacon"],
      },
      {
        slug: "francis-bacon",
        qid: "Q37388",
        wpTitle: "Francis Bacon",
        kind: "person",
        facet: "beliefs",
        name: "Francis Bacon",
        subtitle: "Philosopher of empirical scientific method",
        dateLabel: "1561–1626 CE",
        shortBlurb:
          "English statesman and philosopher who argued in Novum Organum that systematic observation and experiment should replace scholastic dogma.",
        longBlurb:
          "Bacon's vision of collaborative, cumulative empirical research directly inspired the founding of the Royal Society of London.",
        facts: [
          ["Key Work", "Novum Organum (1620)"],
          ["Influence", "Blueprint for inductive experimental science"],
        ],
        relatedSlugs: ["galileo-galilei", "william-harvey"],
      },
    ],
  },

  {
    slug: "manchester-steam-1785",
    kind: "place",
    title: "Manchester, Steam & Coal: The Industrial Revolution (1785 CE)",
    subtitle:
      "Rotary steam engines, mechanized cotton mills, fossil energy, and the birth of modern economics",
    eraLabel: "Industrial Revolution · 1765–1840 CE",
    focalYear: 1785,
    yearSpan: [1765, 1840],
    region: "europe",
    coords: [-2.24, 53.48],
    zoom: 4.6,
    primaryQid: "Q2269",
    wpTitle: "Industrial Revolution",
    headline:
      "Coupling coal-fired steam engines to spinning machines broke humanity's ancient dependence on muscle, wind, and water—remaking work, cities, and global trade.",
    paragraphs: [
      "For millennia, every civilization's output hit a biological ceiling set by sunlight, firewood, draft animals, and flowing streams. In late eighteenth-century Britain, accessible coal seams, James Watt's separate-condenser rotary steam engine, and Richard Arkwright's mechanized spinning frames snapped that ceiling, turning Lancashire and Manchester into the first fossil-fueled factory belt.",
      "Mechanization lowered yarn prices so steeply that British cotton cloth reversed centuries of Indian textile dominance, while feeding insatiable mill demand for raw cotton grown by enslaved workers across the American South. Writing in Glasgow and Kirkcaldy as these workshops expanded, Adam Smith analyzed specialization and markets in The Wealth of Nations (1776), even as factory towns confronted child labor, soot, and fierce labor strikes.",
    ],
    watchFor: [
      "Trace the triangle connecting Lancashire steam mills, enslaved cotton plantations in the Americas, and displaced weavers in Bengal and Gujarat.",
      "Watch how coal, iron smelting, and later steam railways compressed space and reorganized daily life around factory clock time.",
    ],
    arcs: [
      {
        id: "arc-manchester-cotton-atlantic",
        kind: "trade",
        lenses: ["routes", "shocks"],
        from: ["U.S. South & Caribbean Plantations", [-80.0, 32.8]],
        to: ["Liverpool & Manchester Mills", [-2.24, 53.48]],
        label: "Enslaved Raw Cotton to Lancashire Spindles",
        summary:
          "Mechanized British mills relied on rapidly expanding enslaved cotton harvests across the Atlantic.",
      },
      {
        id: "arc-manchester-bengal-textiles",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Manchester Textile Mills", [-2.24, 53.48]],
        to: ["Calcutta & Dhaka Weavers", [88.36, 22.57]],
        label: "Machine Yarn Reverses Global Cloth Flow",
        summary:
          "Steam-spun British textiles and colonial tariffs undercut handloom exports across South Asia.",
      },
    ],
    beacons: [
      {
        id: "b-manchester-steam-1785",
        title: "Steam, Coal & the Industrial Revolution",
        placeLabel: "Manchester & Birmingham, Britain",
        hook: "How James Watt's steam engine, cotton mills, and coal broke the ancient biological energy ceiling.",
        lenses: ["craft", "routes", "peoples", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "James Watt",
        role: "Engineer & Inventor",
        reignLabel: "1736–1819 CE",
        startYear: 1736,
        endYear: 1819,
        qid: "Q9041",
        highlight: true,
        blurb:
          "Added a separate condenser and rotary gearing to steam engines, multiplying fuel efficiency.",
      },
      {
        name: "Adam Smith",
        role: "Political Economist",
        reignLabel: "1723–1790 CE",
        startYear: 1723,
        endYear: 1790,
        qid: "Q9381",
        blurb:
          "Analyzed division of labor, markets, and mercantilist monopolies in The Wealth of Nations (1776).",
      },
    ],
    contemporaries: [
      {
        name: "Qianlong Emperor",
        role: "Qing Emperor",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1711,
        deathYear: 1799,
        blurb:
          "Received Britain's 1793 Macartney Embassy while Qing craft workshops still led world output.",
      },
      {
        name: "Tipu Sultan",
        role: "Ruler of Mysore",
        place: "Seringapatam, India",
        region: "south-asia",
        birthYear: 1751,
        deathYear: 1799,
        blurb:
          "Built state iron-rocket workshops and silk farms in Mysore while British mills mechanized.",
      },
      {
        name: "Toussaint Louverture",
        role: "Revolutionary Leader",
        place: "Saint-Domingue (Haiti)",
        region: "americas",
        birthYear: 1743,
        deathYear: 1803,
        blurb:
          "Led the Haitian Revolution shattering France's richest plantation colony as industrialization accelerated.",
      },
    ],
    entities: [
      {
        slug: "industrial-revolution",
        qid: "Q2269",
        wpTitle: "Industrial Revolution",
        kind: "event",
        facet: "craft",
        name: "The Industrial Revolution",
        subtitle: "Shift to coal, machines & factory production",
        dateLabel: "1760–1840 CE",
        shortBlurb:
          "Structural transformation replacing artisan handwork and organic energy with coal-fired steam power, mechanized factories, and railways.",
        longBlurb:
          "Beginning in Britain before spreading across Europe, North America, and Japan, industrialization created sustained per-capita income growth alongside fierce urban inequality and carbon emissions.",
        coords: [-2.24, 53.48],
        facts: [
          ["Core Energy", "Coal-fired steam & coke-smelted iron"],
          ["Leading Sector", "Mechanized cotton spinning & weaving"],
        ],
        relatedSlugs: ["james-watt", "adam-smith", "richard-arkwright"],
      },
      {
        slug: "james-watt",
        qid: "Q9041",
        wpTitle: "James Watt",
        kind: "person",
        facet: "craft",
        name: "James Watt",
        subtitle: "Scottish instrument maker & steam pioneer",
        dateLabel: "1736–1819 CE",
        shortBlurb:
          "Glasgow instrument maker whose separate condenser cut steam-engine coal use by roughly two-thirds and enabled rotary factory power.",
        longBlurb:
          "Partnering with Matthew Boulton in Birmingham, Watt turned mine-pumping engines into versatile prime movers driving mills, ironworks, and breweries.",
        coords: [-1.89, 52.49],
        facts: [
          ["Key Patent", "Separate steam condenser (1769)"],
          ["Legacy", "SI unit of power (watt) named in his honor"],
        ],
        relatedSlugs: ["industrial-revolution", "richard-arkwright", "adam-smith"],
      },
      {
        slug: "adam-smith",
        qid: "Q9381",
        wpTitle: "Adam Smith",
        kind: "person",
        facet: "exchange",
        name: "Adam Smith",
        subtitle: "Moral philosopher & founder of modern economics",
        dateLabel: "1723–1790 CE",
        shortBlurb:
          "Scottish thinker who explained how specialization, trade, and legal institutions generate wealth—and warned against merchant cartels.",
        longBlurb:
          "Author of The Theory of Moral Sentiments (1759) and The Wealth of Nations (1776), Smith critiqued colonial monopolies like the East India Company while mapping market dynamics.",
        coords: [-4.25, 55.86],
        facts: [
          ["Key Work", "The Wealth of Nations (1776)"],
          ["Focus", "Division of labor, pricing, critique of mercantilism"],
        ],
        relatedSlugs: ["industrial-revolution", "james-watt"],
      },
      {
        slug: "richard-arkwright",
        qid: "Q294153",
        wpTitle: "Richard Arkwright",
        kind: "person",
        facet: "craft",
        name: "Richard Arkwright",
        subtitle: "Creator of the mechanized cotton factory system",
        dateLabel: "1732–1792 CE",
        shortBlurb:
          "Inventor of the water frame who organized Cromford Mill into the template for continuous shift-based factory labor.",
        longBlurb:
          "By combining powered spinning rollers with synchronized worker shifts, Arkwright transformed cotton spinning from cottage piecework into centralized industrial production.",
        coords: [-1.55, 53.11],
        facts: [
          ["Key Site", "Cromford Mill, Derbyshire (1771)"],
          ["Innovation", "Water-powered continuous cotton spinning frame"],
        ],
        relatedSlugs: ["industrial-revolution", "james-watt"],
      },
    ],
  },

  {
    slug: "darwin-pasteur-science-1859",
    kind: "place",
    title: "Evolution, Germs & Electricity: 19th-Century Science (1859 CE)",
    subtitle:
      "Natural selection, genetics, germ theory, computing algorithms, and electromagnetic power",
    eraLabel: "Age of Modern Science · 1831–1885 CE",
    focalYear: 1859,
    yearSpan: [1831, 1885],
    region: "europe",
    coords: [-0.13, 51.51],
    zoom: 4.4,
    primaryQid: "Q1035",
    wpTitle: "Charles Darwin",
    headline:
      "In a single generation, biology, medicine, computing, and physics were rebuilt from first principles—linking all living species, invisible microbes, and electrical fields.",
    paragraphs: [
      "When Charles Darwin published On the Origin of Species in November 1859—prompted by Alfred Russel Wallace's independent letter from the Maluku Islands—biology gained a unifying mechanism: descent with modification through natural selection. Half a continent away in Brno, Augustinian friar Gregor Mendel was simultaneously cross-breeding nearly thirty thousand pea plants to uncover the discrete mathematical laws of heredity.",
      "Across the Channel in Paris, Louis Pasteur dismantled spontaneous generation and proved that microscopic organisms cause fermentation and disease, launching pasteurization and laboratory vaccines for anthrax and rabies. Alongside Michael Faraday's electromagnetic induction and Ada Lovelace's published algorithm for Charles Babbage's Analytical Engine, nineteenth-century science laid the direct blueprint for twentieth-century medicine, electric grids, and computing.",
    ],
    watchFor: [
      "Notice how Alfred Russel Wallace formulated natural selection from field notes in Southeast Asia's Malay Archipelago.",
      "Follow how Mendel's forgotten pea-plant ratios later merged with Darwin's evolution and Pasteur's microbiology.",
    ],
    arcs: [
      {
        id: "arc-wallace-ternate-london",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Ternate (Maluku Islands)", [127.38, 0.79]],
        to: ["Down House, England (Darwin)", [0.05, 51.33]],
        label: "Wallace's 1858 Letter on Natural Selection",
        summary:
          "Alfred Russel Wallace mailed his independent evolutionary essay from the Spice Islands, prompting joint presentation at London's Linnean Society.",
      },
      {
        id: "arc-paris-brno-biology",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Paris (Pasteur Lab)", [2.35, 48.86]],
        to: ["Brno Abbey (Mendel)", [16.61, 49.19]],
        label: "Germ Theory & Laws of Heredity",
        summary:
          "Simultaneous experiments in Paris and Moravia revealed microbial pathogens and discrete genetic inheritance.",
      },
    ],
    beacons: [
      {
        id: "b-darwin-pasteur-1859",
        title: "Darwin, Wallace, Pasteur & Mendel",
        placeLabel: "London, Paris, Brno & Ternate",
        hook: "How natural selection, pea-plant genetics, germ theory, and early computing rebuilt modern science.",
        lenses: ["craft", "beliefs", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Charles Darwin",
        role: "Naturalist",
        reignLabel: "1809–1882 CE",
        startYear: 1809,
        endYear: 1882,
        qid: "Q1035",
        highlight: true,
        blurb:
          "Synthesized voyage observations and breeding data into On the Origin of Species (1859).",
      },
      {
        name: "Louis Pasteur",
        role: "Chemist & Microbiologist",
        reignLabel: "1822–1895 CE",
        startYear: 1822,
        endYear: 1895,
        qid: "Q529",
        blurb: "Proved germ theory of fermentation and disease and developed attenuated vaccines.",
      },
    ],
    contemporaries: [
      {
        name: "Florence Nightingale",
        role: "Statistician & Nursing Pioneer",
        place: "London, England",
        region: "europe",
        birthYear: 1820,
        deathYear: 1910,
        blurb:
          "Used coxcomb mortality charts to reform hospital sanitation as germ theory emerged.",
      },
      {
        name: "Fukuzawa Yukichi",
        role: "Educator & Writer",
        place: "Tokyo, Japan",
        region: "east-asia",
        birthYear: 1835,
        deathYear: 1901,
        blurb:
          "Introduced modern physics, medicine, and evolutionary thought into Meiji Japan's universities.",
      },
      {
        name: "Ishwar Chandra Vidyasagar",
        role: "Scholar & Social Reformer",
        place: "Calcutta, India",
        region: "south-asia",
        birthYear: 1820,
        deathYear: 1891,
        blurb: "Modernized Bengali education and championed women's schooling during the 1850s.",
      },
    ],
    entities: [
      {
        slug: "charles-darwin",
        qid: "Q1035",
        wpTitle: "Charles Darwin",
        kind: "person",
        facet: "craft",
        name: "Charles Darwin",
        subtitle: "Naturalist & author of On the Origin of Species",
        dateLabel: "1809–1882 CE",
        shortBlurb:
          "English naturalist whose five-year Beagle voyage and twenty years of experiments established evolution by natural selection.",
        longBlurb:
          "From Galápagos finches and Andean fossil shells to barnacles and earthworms, Darwin amassed overwhelming evidence that all life shares common ancestry.",
        coords: [0.05, 51.33],
        facts: [
          ["Key Work", "On the Origin of Species (1859)"],
          ["Voyage", "HMS Beagle (1831–1836)"],
        ],
        relatedSlugs: ["alfred-russel-wallace", "gregor-mendel", "louis-pasteur"],
      },
      {
        slug: "alfred-russel-wallace",
        qid: "Q160627",
        wpTitle: "Alfred Russel Wallace",
        kind: "person",
        facet: "craft",
        name: "Alfred Russel Wallace",
        subtitle: "Co-discoverer of natural selection & biogeographer",
        dateLabel: "1823–1913 CE",
        shortBlurb:
          "Self-funded field collector in the Amazon and Malay Archipelago who independently discovered natural selection and mapped the Wallace Line.",
        longBlurb:
          "Working through malaria in Ternate in 1858, Wallace drafted his theory of species divergence and mailed it to Darwin, triggering their joint Linnean Society publication.",
        coords: [127.38, 0.79],
        facts: [
          ["Fieldwork", "Amazon (1848–1852) & Malay Archipelago (1854–1862)"],
          ["Discovery", "Biogeographical Wallace Line separating Asian and Australasian fauna"],
        ],
        relatedSlugs: ["charles-darwin", "gregor-mendel"],
      },
      {
        slug: "louis-pasteur",
        qid: "Q529",
        wpTitle: "Louis Pasteur",
        kind: "person",
        facet: "craft",
        name: "Louis Pasteur",
        subtitle: "Microbiologist & pioneer of vaccination",
        dateLabel: "1822–1895 CE",
        shortBlurb:
          "French chemist who established microbial germ theory, invented pasteurization, and created the first laboratory rabies and anthrax vaccines.",
        longBlurb:
          "Pasteur's swan-neck flask experiments refuted spontaneous generation and transformed surgery, dairy safety, silk farming, and immunology worldwide.",
        coords: [2.35, 48.86],
        facts: [
          ["Breakthroughs", "Germ theory, pasteurization, anthrax & rabies vaccines"],
          ["Institution", "Pasteur Institute, Paris (founded 1887)"],
        ],
        relatedSlugs: ["charles-darwin", "gregor-mendel"],
      },
      {
        slug: "gregor-mendel",
        qid: "Q37970",
        wpTitle: "Gregor Mendel",
        kind: "person",
        facet: "craft",
        name: "Gregor Mendel",
        subtitle: "Founder of modern genetics",
        dateLabel: "1822–1884 CE",
        shortBlurb:
          "Moravian friar and experimentalist whose pea-plant hybridization proved heredity travels in discrete dominant and recessive units.",
        longBlurb:
          "Published in 1866 and rediscovered in 1900, Mendel's statistical laws bridged Darwinian evolution with modern molecular genetics.",
        coords: [16.61, 49.19],
        facts: [
          ["Experiments", "~28,000 Pisum sativum pea plants (1856–1863)"],
          ["Key Paper", "Experiments on Plant Hybridization (1866)"],
        ],
        relatedSlugs: ["charles-darwin", "alfred-russel-wallace"],
      },
      {
        slug: "ada-lovelace",
        qid: "Q7259",
        wpTitle: "Ada Lovelace",
        kind: "person",
        facet: "craft",
        name: "Ada Lovelace",
        subtitle: "Mathematician & visionary of general computing",
        dateLabel: "1815–1852 CE",
        shortBlurb:
          "English mathematician who published the first algorithm for Charles Babbage's Analytical Engine and foresaw machines manipulating symbols beyond numbers.",
        longBlurb:
          "In her 1843 Notes on Luigi Menabrea's sketch of the Analytical Engine, Lovelace traced a stepwise Bernoulli-number program and imagined computers composing music and graphics.",
        coords: [-0.13, 51.51],
        facts: [
          ["Key Work", "Notes on the Analytical Engine (1843)"],
          ["Insight", "Distinguished general symbolic computing from mere arithmetic calculation"],
        ],
        relatedSlugs: ["charles-darwin", "louis-pasteur"],
      },
    ],
  },

  {
    slug: "world-war-one-1914",
    kind: "year",
    hostPolitySlug: "french-third-republic",
    title: "The Great War: Trenches, Empires & Global Mobilization (1914–1918)",
    subtitle:
      "Industrial slaughter, colonial troops across four continents, the Russian Revolution, and the fall of four empires",
    eraLabel: "First World War · 1914–1919 CE",
    focalYear: 1914,
    yearSpan: [1914, 1919],
    region: "europe",
    coords: [2.7, 50.01],
    zoom: 3.6,
    primaryQid: "Q361",
    wpTitle: "World War I",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["world-war-one-1914"],
    headline:
      "What began as a Balkan assassination mobilized seventy million combatants from Europe, India, Africa, and the Pacific—shattering four empires in four years.",
    paragraphs: [
      "Triggered by the June 1914 assassination of Archduke Franz Ferdinand in Sarajevo and locked into motion by rigid mobilization timetables, World War I paired nineteenth-century imperial rivalries with twentieth-century machine guns, barbed wire, poison gas, tanks, and heavy artillery. On the Western Front at Verdun and the Somme, millions endured muddy trench attrition while naval blockades starved Central European civilians.",
      "The war was unmistakably global: over a million Indian soldiers fought in France, Mesopotamia, and East Africa; hundreds of thousands of African troops and porters sustained colonial campaigns; and wartime exhaustion toppled the Russian, Ottoman, Austro-Hungarian, and German empires. Out of the wreckage emerged the Bolshevik Soviet state under Vladimir Lenin, the disputed Sykes–Picot Middle East borders, and the unresolved resentments that fed World War II.",
    ],
    watchFor: [
      "Track the global footprint beyond Flanders: Gallipoli, Mesopotamia, East Africa, Tsingtao, and the 1917 Russian Revolution.",
      "Read Wilfred Owen's frontline poetry alongside the diplomats drawing new Middle Eastern and European borders.",
    ],
    arcs: [
      {
        id: "arc-ww1-india-western-front",
        kind: "conflict",
        lenses: ["shocks", "peoples", "voices"],
        from: ["Bombay & Karachi (Indian Corps)", [72.88, 19.08]],
        to: ["Marseille & Flanders Trenches", [2.7, 50.01]],
        label: "1.3 Million Indian Troops Mobilized Overseas",
        summary:
          "Indian divisions held sectors at Ypres and Neuve Chapelle and formed the backbone of Mesopotamian and East African campaigns.",
      },
      {
        id: "arc-ww1-sykes-picot-levant",
        kind: "diplomacy",
        lenses: ["shocks", "peoples"],
        from: ["London & Paris", [-0.13, 51.51]],
        to: ["Damascus & Baghdad", [44.37, 33.31]],
        label: "Ottoman Collapse & Sykes–Picot Partition",
        summary:
          "Secret wartime Anglo-French spheres redrew the Ottoman Arab provinces into League of Nations mandates.",
      },
    ],
    beacons: [
      {
        id: "b-world-war-one-1914",
        title: "World War I & Imperial Collapse",
        placeLabel: "Somme, Gallipoli, Petrograd & East Africa",
        hook: "How industrial total war mobilized colonial empires, sparked the Russian Revolution, and remade the modern map.",
        lenses: ["shocks", "peoples", "voices", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Vladimir Lenin",
        role: "Leader of Bolshevik Revolution",
        reignLabel: "1917–1924 CE",
        startYear: 1917,
        endYear: 1924,
        qid: "Q1394",
        highlight: true,
        blurb:
          "Led the October 1917 seizure of power, pulled Russia out of WWI at Brest-Litovsk, and founded the Soviet state.",
      },
      {
        name: "Georges Clemenceau",
        role: "Prime Minister of France",
        reignLabel: "1917–1920 CE",
        startYear: 1917,
        endYear: 1920,
        blurb:
          "Led France through the decisive 1918 offensives and chaired the Paris Peace Conference drafting the Treaty of Versailles.",
      },
      {
        name: "David Lloyd George",
        role: "British Prime Minister",
        reignLabel: "1916–1922 CE",
        startYear: 1916,
        endYear: 1922,
        blurb:
          "Directed British imperial war mobilization and negotiated the post-war Middle East and European settlement.",
      },
    ],
    contemporaries: [
      {
        name: "Mustafa Kemal Atatürk",
        role: "Ottoman Commander & Republic Founder",
        place: "Gallipoli & Ankara, Turkey",
        region: "west-asia-north-africa",
        birthYear: 1881,
        deathYear: 1938,
        blurb:
          "Commanded Ottoman defenses at Gallipoli before leading the war that established the Turkish Republic.",
      },
      {
        name: "Woodrow Wilson",
        role: "U.S. President",
        place: "Washington, D.C.",
        region: "americas",
        birthYear: 1856,
        deathYear: 1924,
        blurb: "Entered the war in 1917 and promoted the Fourteen Points and League of Nations.",
      },
      {
        name: "Sarojini Naidu",
        role: "Poet & Independence Leader",
        place: "Hyderabad & Bombay, India",
        region: "south-asia",
        birthYear: 1879,
        deathYear: 1949,
        blurb:
          "Campaigned for Indian self-rule as returning war veterans met the repressive 1919 Rowlatt Act.",
      },
    ],
    entities: [
      {
        slug: "world-war-i",
        qid: "Q361",
        wpTitle: "World War I",
        kind: "event",
        facet: "conflict",
        name: "World War I",
        subtitle: "First industrial global total war",
        dateLabel: "1914–1918 CE",
        shortBlurb:
          "Global conflict pitting the Allied and Central Powers across Europe, Africa, Asia, and the seas, leaving roughly 15–22 million dead.",
        longBlurb:
          "Fought with industrial artillery, poison gas, submarines, and mass conscription, the war destroyed four dynastic empires and accelerated decolonization and revolutionary politics worldwide.",
        coords: [2.7, 50.01],
        facts: [
          ["Mobilized Personnel", "~70 million combatants worldwide"],
          ["Empires Dissolved", "Russian, Ottoman, Austro-Hungarian, German"],
        ],
        relatedSlugs: ["vladimir-lenin", "wilfred-owen", "sykes-picot-agreement"],
      },
      {
        slug: "vladimir-lenin",
        qid: "Q1394",
        wpTitle: "Vladimir Lenin",
        kind: "person",
        facet: "rulers",
        name: "Vladimir Lenin",
        subtitle: "Revolutionary & founder of Soviet Russia",
        dateLabel: "1870–1924 CE",
        shortBlurb:
          "Marxist theorist who returned from exile in 1917 to lead the Bolshevik Revolution and create the world's first communist state.",
        longBlurb:
          "Promising 'Peace, Land, and Bread' amid Russia's wartime collapse, Lenin signed the Treaty of Brest-Litovsk and presided over a brutal civil war establishing the USSR.",
        coords: [30.31, 59.93],
        facts: [
          ["Turning Point", "October Revolution (November 1917)"],
          ["State Founded", "RSFSR (1917) and USSR (1922)"],
        ],
        relatedSlugs: ["world-war-i", "sykes-picot-agreement"],
      },
      {
        slug: "wilfred-owen",
        qid: "Q212719",
        wpTitle: "Wilfred Owen",
        kind: "person",
        facet: "voices",
        name: "Wilfred Owen",
        subtitle: "Frontline officer & war poet",
        dateLabel: "1893–1918 CE",
        shortBlurb:
          "British infantry officer whose stark poems ('Dulce et Decorum Est', 'Anthem for Doomed Youth') stripped away heroic war propaganda.",
        longBlurb:
          "Treated for shell shock in Edinburgh before returning to France, Owen was killed in action one week before the November 1918 Armistice.",
        facts: [
          ["Key Poems", "Dulce et Decorum Est; Strange Meeting"],
          ["Death", "4 November 1918, seven days before the Armistice"],
        ],
        relatedSlugs: ["world-war-i"],
      },
      {
        slug: "sykes-picot-agreement",
        qid: "Q211674",
        wpTitle: "Sykes–Picot Agreement",
        kind: "event",
        facet: "rulers",
        name: "Sykes–Picot Agreement",
        subtitle: "Secret Anglo-French partition of Ottoman West Asia",
        dateLabel: "1916 CE",
        shortBlurb:
          "Wartime treaty dividing Ottoman Arab provinces into British and French spheres of influence, exposed by the Bolsheviks in 1917.",
        longBlurb:
          "Negotiated by Mark Sykes and François Georges-Picot while Britain simultaneously courted Arab rebels, the pact shaped the post-war mandate borders of Iraq, Syria, Lebanon, Jordan, and Palestine.",
        coords: [36.3, 33.51],
        facts: [
          ["Signed", "May 1916 (published by Izvestia in November 1917)"],
          ["Impact", "Blueprint for post-WWI League of Nations mandates"],
        ],
        relatedSlugs: ["world-war-i", "vladimir-lenin"],
      },
    ],
  },

  {
    slug: "einstein-quantum-1927",
    kind: "place",
    title: "Relativity, Radioactivity & Quantum Physics (1905–1927)",
    subtitle:
      "Curved spacetime, atomic nuclei, symmetry theorems, and the 1927 Solvay debates that built modern technology",
    eraLabel: "Physics Revolution · 1905–1935 CE",
    focalYear: 1927,
    yearSpan: [1905, 1935],
    region: "europe",
    coords: [4.35, 50.85],
    zoom: 4.5,
    primaryQid: "Q937",
    wpTitle: "Albert Einstein",
    headline:
      "In twenty-two astonishing years, physicists overturned absolute space, absolute time, and deterministic matter—unleashing lasers, microchips, GPS, and nuclear energy.",
    paragraphs: [
      "Working as a patent clerk in Bern in 1905, Albert Einstein published four papers that proved atoms exist, explained light quanta, unified space and time, and linked mass to energy ($E=mc^2$). A decade later his General Relativity showed gravity as the curvature of spacetime—confirmed during the 1919 solar eclipse expeditions to Brazil and Príncipe.",
      "Meanwhile, Marie Curie's painstaking isolation of polonium and radium in Paris had proved the atom was not indivisible, Emmy Noether in Göttingen proved that every conservation law in physics springs from mathematical symmetry, and Niels Bohr's Copenhagen school confronted quantum probability. When twenty-nine physicists gathered at the 1927 Solvay Conference in Brussels, their fierce debates over quantum mechanics laid the theoretical foundations of semiconductors, MRI scanners, nuclear reactors, and modern cosmology.",
    ],
    watchFor: [
      "Notice the 1919 eclipse expeditions to Sobral (Brazil) and Príncipe (West Africa) that tested Einstein's curved spacetime.",
      "Connect Marie Curie's radioactivity work and Emmy Noether's symmetry theorem directly to the 1927 Solvay quantum debates.",
    ],
    arcs: [
      {
        id: "arc-einstein-principe-eclipse",
        kind: "science",
        lenses: ["craft"],
        from: ["Berlin & Cambridge", [13.4, 52.52]],
        to: ["Príncipe Island & Sobral", [7.42, 1.61]],
        label: "1919 Solar Eclipse Confirms General Relativity",
        summary:
          "Eddington and Crommelin photographed starlight bent around the eclipsed Sun, turning Einstein into a global household name overnight.",
      },
      {
        id: "arc-paris-copenhagen-solvay",
        kind: "science",
        lenses: ["craft", "beliefs"],
        from: ["Paris (Curie Lab)", [2.35, 48.86]],
        to: ["Copenhagen & Brussels (Solvay)", [12.57, 55.68]],
        label: "Radioactivity to Quantum Mechanics",
        summary:
          "Marie Curie, Niels Bohr, and Albert Einstein debated atomic structure and probability at Brussels's Solvay Conferences.",
      },
    ],
    beacons: [
      {
        id: "b-einstein-quantum-1927",
        title: "Einstein, Curie, Bohr & Quantum Physics",
        placeLabel: "Brussels, Paris, Göttingen & Copenhagen",
        hook: "How relativity, radioactivity, and the 1927 Solvay debates rewrote the laws of nature.",
        lenses: ["craft", "beliefs", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Albert Einstein",
        role: "Theoretical Physicist",
        reignLabel: "1879–1955 CE",
        startYear: 1879,
        endYear: 1955,
        qid: "Q937",
        highlight: true,
        blurb:
          "Created special and general relativity and explained the photoelectric effect that launched quantum physics.",
      },
      {
        name: "Marie Curie",
        role: "Physicist & Chemist",
        reignLabel: "1867–1934 CE",
        startYear: 1867,
        endYear: 1934,
        qid: "Q7186",
        blurb:
          "Coined 'radioactivity', isolated radium and polonium, and became the first person to win two Nobel Prizes in two sciences.",
      },
    ],
    contemporaries: [
      {
        name: "Satyendra Nath Bose",
        role: "Theoretical Physicist",
        place: "Dhaka & Calcutta, India",
        region: "south-asia",
        birthYear: 1894,
        deathYear: 1974,
        blurb:
          "Sent Einstein the 1924 paper that created Bose–Einstein statistics and gave bosons their name.",
      },
      {
        name: "C. V. Raman",
        role: "Experimental Physicist",
        place: "Calcutta, India",
        region: "south-asia",
        birthYear: 1888,
        deathYear: 1970,
        blurb:
          "Discovered inelastic light scattering (the Raman effect) in 1928, winning Asia's first science Nobel.",
      },
      {
        name: "Hideki Yukawa",
        role: "Theoretical Physicist",
        place: "Kyoto, Japan",
        region: "east-asia",
        birthYear: 1907,
        deathYear: 1981,
        blurb: "Predicted the meson carrying the strong nuclear force in 1935.",
      },
    ],
    entities: [
      {
        slug: "albert-einstein",
        qid: "Q937",
        wpTitle: "Albert Einstein",
        kind: "person",
        facet: "craft",
        name: "Albert Einstein",
        subtitle: "Architect of relativity & quantum light",
        dateLabel: "1879–1955 CE",
        shortBlurb:
          "German-born physicist whose 1905 miracle year and 1915 General Relativity redefined space, time, gravity, and light.",
        longBlurb:
          "Fleeing Nazi Germany for Princeton in 1933, Einstein remained both the symbol of theoretical physics and an outspoken voice on pacifism, civil rights, and nuclear disarmament.",
        coords: [7.45, 46.95],
        facts: [
          ["Breakthroughs", "Special & General Relativity; Photoelectric Effect"],
          ["Nobel Prize", "Physics (1921)"],
        ],
        relatedSlugs: ["marie-curie", "niels-bohr", "emmy-noether", "solvay-conference"],
      },
      {
        slug: "marie-curie",
        qid: "Q7186",
        wpTitle: "Marie Curie",
        kind: "person",
        facet: "craft",
        name: "Marie Curie",
        subtitle: "Pioneer of radioactivity & double Nobel laureate",
        dateLabel: "1867–1934 CE",
        shortBlurb:
          "Polish-French physicist and chemist who discovered polonium and radium, proved radioactivity is an atomic property, and fielded WWI mobile X-ray units.",
        longBlurb:
          "Working in a leaking Paris shed, Marie and Pierre Curie processed tons of pitchblende ore to isolate radium, opening nuclear physics and radiation medicine.",
        coords: [2.35, 48.86],
        facts: [
          ["Nobel Prizes", "Physics (1903) & Chemistry (1911)"],
          ["Elements Discovered", "Polonium & Radium (1898)"],
        ],
        relatedSlugs: ["albert-einstein", "niels-bohr", "solvay-conference"],
      },
      {
        slug: "niels-bohr",
        qid: "Q7085",
        wpTitle: "Niels Bohr",
        kind: "person",
        facet: "craft",
        name: "Niels Bohr",
        subtitle: "Architect of atomic structure & quantum interpretation",
        dateLabel: "1885–1962 CE",
        shortBlurb:
          "Danish physicist who quantized electron orbits, built Copenhagen into quantum physics's hub, and helped rescue Denmark's Jews in 1943.",
        longBlurb:
          "Bohr's friendly but relentless debates with Einstein at the 1927 Solvay Conference crystallized the Copenhagen interpretation of quantum mechanics.",
        coords: [12.57, 55.68],
        facts: [
          ["Breakthrough", "Bohr atomic model (1913) & complementarity"],
          ["Nobel Prize", "Physics (1922)"],
        ],
        relatedSlugs: ["albert-einstein", "marie-curie", "solvay-conference"],
      },
      {
        slug: "emmy-noether",
        qid: "Q7099",
        wpTitle: "Emmy Noether",
        kind: "person",
        facet: "craft",
        name: "Emmy Noether",
        subtitle: "Mathematician of symmetry & abstract algebra",
        dateLabel: "1882–1935 CE",
        shortBlurb:
          "German mathematician whose 1918 theorem proved every physical conservation law (energy, momentum, charge) comes from a symmetry of nature.",
        longBlurb:
          "Barred from paid faculty status for years because of her gender and later dismissed by the Nazis, Noether revolutionized both abstract algebra and modern theoretical physics.",
        coords: [9.93, 51.54],
        facts: [
          ["Key Theorem", "Noether's Theorem (1918)"],
          ["Field", "Abstract algebra & mathematical physics"],
        ],
        relatedSlugs: ["albert-einstein", "solvay-conference"],
      },
      {
        slug: "solvay-conference",
        qid: "Q847588",
        wpTitle: "Solvay Conference",
        kind: "event",
        facet: "craft",
        name: "1927 Solvay Conference",
        subtitle: "Brussels summit on electrons and photons",
        dateLabel: "October 1927 CE",
        shortBlurb:
          "Legendary Brussels gathering where 17 future or sitting Nobel laureates—including Einstein, Curie, Bohr, Heisenberg, and Schrödinger—debated quantum reality.",
        longBlurb:
          "Funded by Belgian industrialist Ernest Solvay, the fifth conference produced physics's most famous group photograph and cemented quantum theory as a working science.",
        coords: [4.35, 50.85],
        facts: [
          ["Venue", "Hotel Metropole, Brussels"],
          ["Attendees", "29 physicists, 17 Nobel laureates"],
        ],
        relatedSlugs: ["albert-einstein", "marie-curie", "niels-bohr", "emmy-noether"],
      },
    ],
  },

  {
    slug: "world-war-two-1942",
    kind: "year",
    hostPolitySlug: "union-of-soviet-socialist-republics",
    title: "World War II: Total War, Codebreaking & the Atomic Threshold (1939–1945)",
    subtitle:
      "The deadliest war in history, the Holocaust, Bletchley Park computing, global mobilization, and the birth of the United Nations",
    eraLabel: "Second World War · 1939–1945 CE",
    focalYear: 1942,
    yearSpan: [1939, 1945],
    region: "europe",
    coords: [44.51, 48.7],
    zoom: 3.3,
    primaryQid: "Q362",
    wpTitle: "World War II",
    headline:
      "Fought across Europe, East Asia, the Pacific, and North Africa, World War II killed over seventy million people and forged both the digital computer and the nuclear age.",
    paragraphs: [
      "Expanding from Japan's 1937 invasion of China and Nazi Germany's 1939 attack on Poland into a planetary struggle between Axis and Allied coalitions, World War II engulfed civilians as directly as soldiers. On the Eastern Front from Stalingrad to Leningrad, Soviet forces absorbed catastrophic losses to break the Wehrmacht, while Nazi Germany systematically murdered six million European Jews and millions of Roma, Soviet POWs, and others in the Holocaust.",
      "Victory depended on industrial production, global colonial manpower, and unprecedented scientific mobilization: radar, penicillin, jet propulsion, Alan Turing's codebreaking machines at Bletchley Park, and the Manhattan Project. Ending with the atomic bombings of Hiroshima and Nagasaki in August 1945, the war left Europe divided by the Cold War, accelerated Asian and African decolonization, and prompted the founding of the United Nations.",
    ],
    watchFor: [
      "See how wartime decryption at Bletchley Park and wartime physics at Los Alamos launched both modern computing and nuclear deterrence.",
      "Follow how the war stretched simultaneously from Stalingrad and Normandy to Nanjing, Imphal, Midway, and El Alamein.",
    ],
    arcs: [
      {
        id: "arc-ww2-atlantic-lend-lease",
        kind: "conflict",
        lenses: ["shocks", "routes"],
        from: ["United States Arsenals", [-74.0, 40.71]],
        to: ["Britain & Murmansk (USSR)", [33.08, 68.97]],
        label: "Lend-Lease Convoys & Allied Logistics",
        summary:
          "North Atlantic, Arctic, and Persian Corridor convoys delivered trucks, steel, aircraft, and food across oceans.",
      },
      {
        id: "arc-ww2-pacific-hiroshima",
        kind: "conflict",
        lenses: ["shocks", "craft"],
        from: ["Los Alamos & Tinian", [-106.3, 35.88]],
        to: ["Hiroshima & Nagasaki", [132.45, 34.39]],
        label: "Manhattan Project to the Atomic Threshold",
        summary:
          "Secret wartime physics culminated in August 1945 nuclear strikes, ending WWII and opening the atomic era.",
      },
    ],
    beacons: [
      {
        id: "b-world-war-two-1942",
        title: "World War II, Codebreaking & the UN",
        placeLabel: "Stalingrad, Bletchley Park, Pacific & San Francisco",
        hook: "Total war, the Holocaust, Alan Turing's machines, Hiroshima, and the post-1945 global order.",
        lenses: ["shocks", "peoples", "voices", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Franklin D. Roosevelt",
        role: "U.S. President",
        reignLabel: "1933–1945 CE",
        startYear: 1933,
        endYear: 1945,
        qid: "Q8007",
        highlight: true,
        blurb:
          "Led the New Deal, Allied Lend-Lease mobilization, and planning for the United Nations.",
      },
      {
        name: "Eleanor Roosevelt",
        role: "Chair, UN Human Rights Commission",
        reignLabel: "1946–1952 CE",
        startYear: 1946,
        endYear: 1952,
        blurb:
          "Steered drafting of the 1948 Universal Declaration of Human Rights alongside delegates from China, Lebanon, India, and Chile.",
      },
      {
        name: "Harry S. Truman",
        role: "U.S. President",
        reignLabel: "1945–1953 CE",
        startYear: 1945,
        endYear: 1953,
        blurb:
          "Authorized the atomic bombings of Hiroshima and Nagasaki and oversaw the Marshall Plan and early Cold War architecture.",
      },
    ],
    contemporaries: [
      {
        name: "Winston Churchill",
        role: "British Prime Minister",
        place: "London, UK",
        region: "europe",
        birthYear: 1874,
        deathYear: 1965,
        blurb:
          "Rallied Britain through the 1940 Blitz while presiding over harsh wartime policies across the empire.",
      },
      {
        name: "Georgy Zhukov",
        role: "Soviet Marshal",
        place: "Moscow & Berlin",
        region: "central-asia-steppe",
        birthYear: 1896,
        deathYear: 1974,
        blurb: "Directed the defenses of Moscow and Stalingrad and the final assault on Berlin.",
      },
      {
        name: "Anne Frank",
        role: "Diarist",
        place: "Amsterdam, Netherlands",
        region: "europe",
        birthYear: 1929,
        deathYear: 1945,
        blurb: "Kept her wartime diary in hiding for two years before dying at Bergen-Belsen.",
      },
    ],
    entities: [
      {
        slug: "world-war-ii",
        qid: "Q362",
        wpTitle: "World War II",
        kind: "event",
        facet: "conflict",
        name: "World War II",
        subtitle: "Deadliest global conflict in human history",
        dateLabel: "1939–1945 CE",
        shortBlurb:
          "Planetary war between Allied and Axis powers causing 70–85 million deaths, ending European colonial primacy and opening the nuclear Cold War.",
        longBlurb:
          "Spanning the Eastern and Western European fronts, China, Burma, the Pacific islands, and North Africa, WWII reshaped every continent's borders, science, and politics.",
        coords: [44.51, 48.7],
        facts: [
          ["Casualties", "Estimated 70–85 million dead (majority civilians)"],
          ["Aftermath", "United Nations, Cold War, rapid Asian & African decolonization"],
        ],
        relatedSlugs: ["alan-turing", "the-holocaust", "franklin-d-roosevelt", "united-nations"],
      },
      {
        slug: "alan-turing",
        qid: "Q7251",
        wpTitle: "Alan Turing",
        kind: "person",
        facet: "craft",
        name: "Alan Turing",
        subtitle: "Mathematician, codebreaker & computer science founder",
        dateLabel: "1912–1954 CE",
        shortBlurb:
          "British mathematician who formalized universal computation, helped crack German Enigma ciphers at Bletchley Park, and posed the Turing Test.",
        longBlurb:
          "Turing's Bombe electromechanical machines accelerated Allied decryption of Atlantic U-boat traffic; after the war he designed early stored-program computers before suffering criminal prosecution for being gay.",
        coords: [-0.74, 52.0],
        facts: [
          ["Wartime Role", "Hut 8 (Naval Enigma), Bletchley Park"],
          ["Legacy", "Foundations of theoretical computer science & AI"],
        ],
        relatedSlugs: ["world-war-ii", "united-nations"],
      },
      {
        slug: "the-holocaust",
        qid: "Q2763",
        wpTitle: "The Holocaust",
        kind: "event",
        facet: "conflict",
        name: "The Holocaust",
        subtitle: "Nazi state genocide of European Jews",
        dateLabel: "1941–1945 CE",
        shortBlurb:
          "Systematic industrial murder of roughly six million European Jews—two-thirds of Europe's Jewish population—by Nazi Germany and collaborators.",
        longBlurb:
          "Carried out through mass shootings, ghettos, railway deportations, and extermination camps such as Auschwitz-Birkenau and Treblinka, the Holocaust led directly to the 1948 UN Genocide Convention.",
        coords: [19.2, 50.03],
        facts: [
          [
            "Victims",
            "~6 million Jews alongside millions of Roma, Poles, Soviet POWs, and disabled people",
          ],
          ["Legal Aftermath", "Nuremberg Trials & 1948 Genocide Convention"],
        ],
        relatedSlugs: ["world-war-ii", "united-nations"],
      },
      {
        slug: "franklin-d-roosevelt",
        qid: "Q8007",
        wpTitle: "Franklin D. Roosevelt",
        kind: "person",
        facet: "rulers",
        name: "Franklin D. Roosevelt",
        subtitle: "Four-term U.S. President of Depression & WWII",
        dateLabel: "1882–1945 CE",
        shortBlurb:
          "American president who built the New Deal social safety net, coordinated the Allied 'Arsenal of Democracy', and championed the Four Freedoms.",
        longBlurb:
          "Elected four times while managing paralysis from polio, Roosevelt shaped the Atlantic Charter, Bretton Woods, and the founding architecture of the United Nations.",
        coords: [-77.04, 38.9],
        facts: [
          ["Presidency", "1933–1945 (only four-term U.S. President)"],
          ["Legacy", "Social Security, Lend-Lease, UN blueprint"],
        ],
        relatedSlugs: ["world-war-ii", "united-nations"],
      },
      {
        slug: "united-nations",
        qid: "Q1065",
        wpTitle: "United Nations",
        kind: "event",
        facet: "rulers",
        name: "Founding of the United Nations",
        subtitle: "Post-war international charter & human rights framework",
        dateLabel: "est. 1945 CE",
        shortBlurb:
          "Intergovernmental body founded in San Francisco by 51 states in 1945 to prevent another world war and codify universal human rights.",
        longBlurb:
          "Anchored by the 1948 Universal Declaration of Human Rights and agencies like WHO and UNESCO, the UN grew to 193 member states as colonial empires dissolved.",
        coords: [-73.97, 40.75],
        facts: [
          ["Charter Signed", "26 June 1945, San Francisco"],
          ["Key Milestone", "Universal Declaration of Human Rights (1948)"],
        ],
        relatedSlugs: ["world-war-ii", "franklin-d-roosevelt", "the-holocaust"],
      },
    ],
  },

  {
    slug: "india-partition-1947",
    kind: "place",
    title: "Independence, Constitution & Partition of India (1947 CE)",
    subtitle:
      "Mass nonviolent politics, the end of British rule, Partition's human tragedy, and the world's largest constitutional democracy",
    eraLabel: "South Asian Decolonization · 1930–1950 CE",
    focalYear: 1947,
    yearSpan: [1930, 1950],
    region: "south-asia",
    coords: [77.21, 28.61],
    zoom: 4.3,
    primaryQid: "Q129053",
    wpTitle: "Partition of India",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["india-partition-1947"],
    headline:
      "At midnight on 15 August 1947, two centuries of British imperial rule ended in jubilant independence—and a hurried border partition that uprooted fourteen million people.",
    paragraphs: [
      "Decades of mass civil disobedience led by Mahatma Gandhi—from the 1930 Salt March to the 1942 Quit India movement—combined with Britain's World War II exhaustion made colonial rule in South Asia untenable. Yet sharp constitutional deadlocks between the Indian National Congress and Muhammad Ali Jinnah's All-India Muslim League ended in the rapid Radcliffe Line partition splitting Punjab and Bengal along religious lines.",
      "Within months, between ten and fourteen million Hindus, Muslims, and Sikhs fled across the new borders amid catastrophic communal massacres. Out of that crisis, independent India drafted a republican constitution chaired by B. R. Ambedkar that abolished untouchability and granted universal adult suffrage—including every woman and landless laborer—on day one, inspiring decolonization movements from Ghana to Indonesia.",
    ],
    watchFor: [
      "Compare Gandhi's nonviolent mass mobilization, Jinnah's constitutional demand for Pakistan, and Ambedkar's social-justice constitution.",
      "Notice how India's 1947 independence triggered the dismantling of European empires across Asia and Africa.",
    ],
    arcs: [
      {
        id: "arc-partition-punjab-bengal",
        kind: "migration",
        lenses: ["shocks", "peoples", "voices"],
        from: ["Lahore & West Punjab", [74.35, 31.52]],
        to: ["Delhi & East Punjab", [77.21, 28.61]],
        label: "Partition Refugee Corridors (1947)",
        summary:
          "Trains, foot columns, and river boats carried over ten million displaced people across newly drawn borders in Punjab and Bengal.",
      },
      {
        id: "arc-india-decolonization-wave",
        kind: "diplomacy",
        lenses: ["peoples", "beliefs"],
        from: ["New Delhi (1947)", [77.21, 28.61]],
        to: ["Bandung & Accra", [107.61, -6.91]],
        label: "Nonviolence & Decolonization Model",
        summary:
          "Indian independence and Gandhian satyagraha directly influenced anti-colonial and civil rights leaders across Asia, Africa, and the United States.",
      },
    ],
    beacons: [
      {
        id: "b-india-partition-1947",
        title: "India's Independence, Constitution & Partition",
        placeLabel: "Delhi, Lahore, Bombay & Calcutta",
        hook: "Gandhi, Ambedkar, Jinnah, and Nehru at the end of British India and the birth of mass democracy.",
        lenses: ["shocks", "peoples", "beliefs", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Mahatma Gandhi",
        role: "Leader of Indian Independence Movement",
        reignLabel: "1869–1948 CE",
        startYear: 1869,
        endYear: 1948,
        qid: "Q1001",
        highlight: true,
        blurb:
          "Transformed anticolonial protest into mass nonviolent satyagraha; assassinated in January 1948 while fasting for communal peace.",
      },
      {
        name: "B. R. Ambedkar",
        role: "Chair of Constitution Drafting Committee",
        reignLabel: "1891–1956 CE",
        startYear: 1891,
        endYear: 1956,
        qid: "Q231690",
        blurb:
          "Jurist, economist, and anti-caste reformer who authored India's 1950 republican constitution.",
      },
    ],
    contemporaries: [
      {
        name: "Sukarno",
        role: "President of Indonesia",
        place: "Jakarta, Indonesia",
        region: "southeast-asia-oceania",
        birthYear: 1901,
        deathYear: 1970,
        blurb: "Led Indonesia's parallel war of independence against Dutch colonial return.",
      },
      {
        name: "Kwame Nkrumah",
        role: "Pan-African Leader",
        place: "Accra, Gold Coast (Ghana)",
        region: "africa",
        birthYear: 1909,
        deathYear: 1972,
        blurb:
          "Adapted Gandhian nonviolent Positive Action to win Ghana's independence a decade later.",
      },
      {
        name: "Martin Luther King Jr.",
        role: "Civil Rights Leader",
        place: "Montgomery & Atlanta, USA",
        region: "americas",
        birthYear: 1929,
        deathYear: 1968,
        blurb:
          "Studied Gandhi's satyagraha directly in India in 1959 while leading the U.S. civil rights movement.",
      },
    ],
    entities: [
      {
        slug: "partition-of-india",
        qid: "Q129053",
        wpTitle: "Partition of India",
        kind: "event",
        facet: "conflict",
        name: "Partition of India",
        subtitle: "Division of British India into India & Pakistan",
        dateLabel: "August 1947 CE",
        shortBlurb:
          "Rapid territorial partition accompanying independence that displaced 10–14 million people and claimed hundreds of thousands of lives.",
        longBlurb:
          "Drawn in five weeks by Sir Cyril Radcliffe's boundary commissions, the new borders sliced through Punjab's irrigation canals and Bengal's jute economy, leaving enduring geopolitical fault lines.",
        coords: [74.35, 31.52],
        facts: [
          ["Displaced", "Estimated 10–14 million refugees"],
          ["States Created", "Dominions of India & Pakistan (later Bangladesh in 1971)"],
        ],
        relatedSlugs: ["mahatma-gandhi", "br-ambedkar", "muhammad-ali-jinnah"],
      },
      {
        slug: "mahatma-gandhi",
        qid: "Q1001",
        wpTitle: "Mahatma Gandhi",
        kind: "person",
        facet: "voices",
        name: "Mahatma Gandhi",
        subtitle: "Architect of nonviolent mass civil resistance",
        dateLabel: "1869–1948 CE",
        shortBlurb:
          "Indian lawyer and mass organizer who pioneered satyagraha in South Africa and led the Salt March and Indian independence struggle.",
        longBlurb:
          "Refusing to celebrate in Delhi on 15 August 1947, Gandhi walked through riot-torn Bengal and Bihar trying to halt Partition violence until his assassination in January 1948.",
        coords: [72.58, 23.06],
        facts: [
          ["Key Campaigns", "Champaran (1917), Salt March (1930), Quit India (1942)"],
          ["Global Influence", "Inspired civil rights and anti-apartheid movements worldwide"],
        ],
        relatedSlugs: ["partition-of-india", "br-ambedkar", "muhammad-ali-jinnah"],
      },
      {
        slug: "br-ambedkar",
        qid: "Q231690",
        wpTitle: "B. R. Ambedkar",
        kind: "person",
        facet: "rulers",
        name: "B. R. Ambedkar",
        subtitle: "Jurist, economist & chief architect of India's Constitution",
        dateLabel: "1891–1956 CE",
        shortBlurb:
          "Dalit scholar trained at Columbia and LSE who challenged hereditary caste hierarchy and chaired the drafting of the Indian Constitution.",
        longBlurb:
          "Ambedkar embedded fundamental civil rights, affirmative protections, gender equality, and constitutional remedies into India's 1950 founding charter before leading a mass conversion to Buddhism in 1956.",
        coords: [72.88, 19.08],
        facts: [
          ["Role", "India's first Law Minister & Chair of Constitutional Drafting Committee"],
          ["Key Works", "Annihilation of Caste (1936); The Problem of the Rupee (1923)"],
        ],
        relatedSlugs: ["partition-of-india", "mahatma-gandhi"],
      },
      {
        slug: "muhammad-ali-jinnah",
        qid: "Q160554",
        wpTitle: "Muhammad Ali Jinnah",
        kind: "person",
        facet: "rulers",
        name: "Muhammad Ali Jinnah",
        subtitle: "Barrister & founder of Pakistan",
        dateLabel: "1876–1948 CE",
        shortBlurb:
          "Constitutional lawyer who shifted from advocating Hindu-Muslim unity to leading the All-India Muslim League's campaign for Pakistan.",
        longBlurb:
          "Serving as Pakistan's first Governor-General from August 1947 until his death a year later, Jinnah shaped the political map of modern South Asia.",
        coords: [67.01, 24.86],
        facts: [
          ["Role", "Founder & first Governor-General of Pakistan (1947–1948)"],
          ["Milestone", "Lahore Resolution (1940)"],
        ],
        relatedSlugs: ["partition-of-india", "mahatma-gandhi"],
      },
    ],
  },

  {
    slug: "dna-penicillin-1953",
    kind: "place",
    title: "Penicillin, DNA & the Longevity Revolution (1944–1953)",
    subtitle:
      "Antibiotics, X-ray crystallography of the double helix, polio vaccines, and high-yield wheat that doubled human life expectancy",
    eraLabel: "Biomedical Revolution · 1928–1970 CE",
    focalYear: 1953,
    yearSpan: [1928, 1970],
    region: "europe",
    coords: [0.12, 52.2],
    zoom: 4.1,
    primaryQid: "Q12190",
    wpTitle: "Penicillin",
    headline:
      "Between wartime penicillin factories and Rosalind Franklin's Photo 51 of DNA, twentieth-century biology conquered ancient killers and decoded life's own instruction manual.",
    paragraphs: [
      "For almost all of human history, a scratched finger, childbirth infection, or childhood fever could be fatal. After Alexander Fleming noticed mold killing bacteria on a 1928 London petri dish, Howard Florey, Ernst Chain, and American fermentation engineers scaled penicillin into mass production by D-Day 1944—slashing battlefield and hospital mortality overnight.",
      "Nine years later, in spring 1953, Rosalind Franklin's razor-sharp X-ray diffraction images at King's College London and Francis Crick and James Watson's structural model in Cambridge revealed DNA's double-helix code. Paired with Jonas Salk's patent-free 1955 polio vaccine and Norman Borlaug's rust-resistant dwarf wheat bred in Mexico and planted across India and Pakistan, mid-century biology triggered the steepest rise in global life expectancy and food security in human history.",
    ],
    watchFor: [
      "See how wartime collaboration scaled penicillin from a laboratory curiosity into billions of doses.",
      "Trace how Mexican agricultural research under Norman Borlaug averted predicted Asian famines in the 1960s.",
    ],
    arcs: [
      {
        id: "arc-penicillin-oxford-peoria",
        kind: "science",
        lenses: ["craft", "shocks"],
        from: ["Oxford & London Labs", [-1.26, 51.75]],
        to: ["Peoria, Illinois (Fermentation)", [-89.59, 40.69]],
        label: "Wartime Mass Fermentation of Penicillin",
        summary:
          "Oxford scientists brought Penicillium molds to Illinois agricultural labs, unlocking deep-tank fermentation before D-Day.",
        dossierSlug: "anz-florey-blackburn-1940",
      },
      {
        id: "arc-borlaug-mexico-india-wheat",
        kind: "crop",
        lenses: ["routes", "craft", "shocks"],
        from: ["Sonora & Chapingo, Mexico", [-99.13, 19.43]],
        to: ["Punjab, India & Pakistan", [75.85, 30.9]],
        label: "Green Revolution Dwarf Wheat",
        summary:
          "High-yielding semi-dwarf wheat bred in Mexico doubled South Asian grain harvests within a decade.",
      },
    ],
    beacons: [
      {
        id: "b-dna-penicillin-1953",
        title: "Penicillin, DNA & Vaccines",
        placeLabel: "London, Cambridge, Pittsburgh & Mexico",
        hook: "How antibiotics, Rosalind Franklin's Photo 51, polio vaccines, and dwarf wheat doubled human lifespans.",
        lenses: ["craft", "shocks", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Rosalind Franklin",
        role: "Chemist & X-Ray Crystallographer",
        reignLabel: "1920–1958 CE",
        startYear: 1920,
        endYear: 1958,
        qid: "Q7474",
        highlight: true,
        blurb:
          "Captured Photo 51 and measured the helical geometry of DNA before mapping RNA virus structures.",
      },
      {
        name: "Alexander Fleming",
        role: "Bacteriologist",
        reignLabel: "1881–1955 CE",
        startYear: 1881,
        endYear: 1955,
        qid: "Q37064",
        blurb: "Discovered lysozyme and the antibacterial mold Penicillium notatum in 1928.",
      },
    ],
    contemporaries: [
      {
        name: "Gertrude B. Elion",
        role: "Biochemist & Pharmacologist",
        place: "New York & North Carolina, USA",
        region: "americas",
        birthYear: 1918,
        deathYear: 1999,
        blurb:
          "Pioneered rational drug design for leukemia, malaria, and organ-transplant survival.",
      },
      {
        name: "M. S. Swaminathan",
        role: "Agronomist & Geneticist",
        place: "New Delhi, India",
        region: "south-asia",
        birthYear: 1925,
        deathYear: 2023,
        blurb: "Partnered with Norman Borlaug to adapt high-yield wheat varieties to Indian soils.",
      },
      {
        name: "Barbara McClintock",
        role: "Cytogeneticist",
        place: "Cold Spring Harbor, USA",
        region: "americas",
        birthYear: 1902,
        deathYear: 1992,
        blurb: "Discovered mobile 'jumping genes' (transposons) in maize during the late 1940s.",
      },
    ],
    entities: [
      {
        slug: "penicillin-antibiotic",
        qid: "Q12190",
        wpTitle: "Penicillin",
        kind: "artifact",
        facet: "craft",
        name: "Penicillin",
        subtitle: "First mass-produced antibiotic",
        dateLabel: "1928 / 1944 CE",
        shortBlurb:
          "Mold-derived antibiotic that turned fatal bacterial infections—pneumonia, sepsis, wound gangrene—into routinely curable illnesses.",
        longBlurb:
          "Discovered by Fleming and purified by Florey, Chain, and Norman Heatley, penicillin saved hundreds of millions of lives while ushering in modern clinical trials and antibiotic stewardship.",
        coords: [-0.17, 51.52],
        facts: [
          ["Breakthrough", "First systemic antibiotic in clinical use (1941–1944)"],
          ["Nobel Prize", "Fleming, Florey & Chain (Physiology or Medicine, 1945)"],
        ],
        relatedSlugs: ["alexander-fleming", "rosalind-franklin", "jonas-salk"],
      },
      {
        slug: "alexander-fleming",
        qid: "Q37064",
        wpTitle: "Alexander Fleming",
        kind: "person",
        facet: "craft",
        name: "Alexander Fleming",
        subtitle: "Discoverer of penicillin",
        dateLabel: "1881–1955 CE",
        shortBlurb:
          "Scottish physician at St Mary's Hospital, London, who noticed Penicillium mold lysing staphylococcus colonies and warned early of antibiotic resistance.",
        longBlurb:
          "In his 1945 Nobel lecture, Fleming explicitly predicted that under-dosing penicillin would breed resistant microbes—a warning still urgent today.",
        coords: [-0.17, 51.52],
        facts: [
          ["Discovery", "Penicillin (September 1928)"],
          ["Foresight", "Warned of antimicrobial resistance in 1945"],
        ],
        relatedSlugs: ["penicillin-antibiotic", "jonas-salk"],
      },
      {
        slug: "rosalind-franklin",
        qid: "Q7474",
        wpTitle: "Rosalind Franklin",
        kind: "person",
        facet: "craft",
        name: "Rosalind Franklin",
        subtitle: "Crystallographer of DNA, coal & viruses",
        dateLabel: "1920–1958 CE",
        shortBlurb:
          "British physical chemist whose X-ray diffraction data (including Photo 51) revealed DNA's hydrated helical structure and backbone chemistry.",
        longBlurb:
          "After King's College London, Franklin led pioneering structural biology work on tobacco mosaic and polio viruses at Birkbeck before dying of ovarian cancer at age 37.",
        coords: [-0.12, 51.51],
        facts: [
          ["Key Image", "Photo 51 B-DNA X-ray diffraction (May 1952)"],
          ["Later Work", "Molecular structure of RNA viruses"],
        ],
        relatedSlugs: ["penicillin-antibiotic", "jonas-salk"],
      },
      {
        slug: "jonas-salk",
        qid: "Q200101",
        wpTitle: "Jonas Salk",
        kind: "person",
        facet: "craft",
        name: "Jonas Salk",
        subtitle: "Developer of the first effective polio vaccine",
        dateLabel: "1914–1995 CE",
        shortBlurb:
          "American virologist who developed the inactivated polio vaccine in 1955 and declined to patent it, asking 'Could you patent the sun?'",
        longBlurb:
          "Tested on 1.8 million schoolchildren in the largest clinical trial of its era, Salk's vaccine—followed by Albert Sabin's oral drops—brought poliomyelitis to the brink of global eradication.",
        coords: [-79.96, 40.44],
        facts: [
          ["Announcement", "12 April 1955 (University of Michigan)"],
          ["Impact", "Near-elimination of paralytic polio worldwide"],
        ],
        relatedSlugs: ["penicillin-antibiotic", "norman-borlaug"],
      },
      {
        slug: "norman-borlaug",
        qid: "Q154824",
        wpTitle: "Norman Borlaug",
        kind: "person",
        facet: "earth",
        name: "Norman Borlaug",
        subtitle: "Agronomist of the Green Revolution",
        dateLabel: "1914–2009 CE",
        shortBlurb:
          "Plant pathologist whose disease-resistant, semi-dwarf wheat varieties doubled grain harvests in Mexico, India, and Pakistan.",
        longBlurb:
          "Awarded the 1970 Nobel Peace Prize, Borlaug's shuttle-breeding techniques averted predicted mid-century famines while raising new debates over irrigation water and fertilizer runoff.",
        coords: [-99.13, 19.43],
        facts: [
          ["Nobel Prize", "Peace Prize (1970)"],
          ["Breakthrough", "High-yield dwarf wheat cultivars"],
        ],
        relatedSlugs: ["jonas-salk", "penicillin-antibiotic"],
      },
    ],
  },

  {
    slug: "space-age-apollo-1969",
    kind: "place",
    title: "Sputnik to Apollo 11: Rockets, Satellites & the Space Age (1957–1969)",
    subtitle:
      "Orbital physics, Cold War engineering rivalry, human spaceflight, and the first photograph of Earth rising over the Moon",
    eraLabel: "Space Age · 1957–1972 CE",
    focalYear: 1969,
    yearSpan: [1957, 1972],
    region: "americas",
    coords: [-80.6, 28.57],
    zoom: 3.4,
    primaryQid: "Q43653",
    wpTitle: "Apollo 11",
    headline:
      "Twelve years after Sputnik's radio beep circled the globe, four hundred thousand engineers, programmers, and mathematicians landed humans on the Moon.",
    paragraphs: [
      "On 4 October 1957, Soviet Chief Designer Sergei Korolev launched Sputnik 1 from Baikonur on the Kazakh steppe—proving humanity could escape Earth's atmosphere and sparking a high-stakes Cold War technology race. Less than four years later, Yuri Gagarin completed the first human orbit of Earth, while weather, reconnaissance, and communications satellites quietly began wiring the planet from above.",
      "To meet John F. Kennedy's lunar pledge, NASA mobilized universities, factories, and computing teams—including African American mathematician Katherine Johnson's orbital trajectory calculations and Margaret Hamilton's real-time onboard software. When Apollo 11's Eagle touched down on the Sea of Tranquility on 20 July 1969, an estimated 650 million people watched live by satellite television, seeing Earth itself as a fragile blue marble.",
    ],
    watchFor: [
      "Notice the steppe-to-coast geography of the Space Race: Baikonur Cosmodrome in Kazakhstan and Kennedy Space Center in Florida.",
      "Follow how Apollo's guidance computer accelerated integrated-circuit silicon manufacturing.",
    ],
    arcs: [
      {
        id: "arc-baikonur-cape-space-race",
        kind: "science",
        lenses: ["craft", "shocks"],
        from: ["Baikonur Cosmodrome, Kazakhstan", [63.3, 45.96]],
        to: ["Cape Canaveral & Houston, USA", [-80.6, 28.57]],
        label: "Sputnik to Apollo Orbital Rivalry",
        summary:
          "Cold War missile competition drove rapid breakthroughs in rocketry, orbital mechanics, telemetry, and microelectronics.",
      },
      {
        id: "arc-apollo-global-tracking",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Houston Mission Control", [-95.09, 29.55]],
        to: ["Parkes & Honeysuckle Creek, Australia", [148.26, -33.0]],
        label: "Global Deep-Space Television Relay",
        summary:
          "Australian radio dishes received Neil Armstrong's first lunar steps and beamed them live to 650 million viewers.",
      },
    ],
    beacons: [
      {
        id: "b-space-age-apollo-1969",
        title: "Sputnik, Gagarin & Apollo 11",
        placeLabel: "Baikonur, Langley, Houston & Cape Canaveral",
        hook: "How Cold War rocketry, orbital math, and onboard silicon put humans on the Moon and satellites around Earth.",
        lenses: ["craft", "peoples", "shocks", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Sergei Korolev",
        role: "Soviet Chief Designer",
        reignLabel: "1907–1966 CE",
        startYear: 1907,
        endYear: 1966,
        qid: "Q170842",
        highlight: true,
        blurb:
          "Gulag survivor who engineered Sputnik 1, Vostok 1, and the R-7 Soyuz rocket family still flying today.",
      },
      {
        name: "Katherine Johnson",
        role: "NASA Orbital Mathematician",
        reignLabel: "1918–2020 CE",
        startYear: 1918,
        endYear: 2020,
        qid: "Q11740",
        blurb:
          "Calculated critical launch windows and rendezvous trajectories for Mercury and Apollo 11.",
      },
    ],
    contemporaries: [
      {
        name: "Vikram Sarabhai",
        role: "Physicist & Founder of ISRO",
        place: "Ahmedabad & Thumba, India",
        region: "south-asia",
        birthYear: 1919,
        deathYear: 1971,
        blurb:
          "Launched India's civilian space program in 1963 focused on weather and rural educational satellites.",
      },
      {
        name: "Qian Xuesen",
        role: "Aerospace Engineer",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1911,
        deathYear: 2009,
        blurb:
          "Co-founded JPL in California before directing China's rocket and Dong Fang Hong 1 satellite program.",
      },
      {
        name: "Alexei Leonov",
        role: "Cosmonaut",
        place: "Baikonur & Star City, USSR",
        region: "central-asia-steppe",
        birthYear: 1934,
        deathYear: 2019,
        blurb: "Performed history's first human spacewalk outside Voskhod 2 in March 1965.",
      },
    ],
    entities: [
      {
        slug: "apollo-11",
        qid: "Q43653",
        wpTitle: "Apollo 11",
        kind: "event",
        facet: "craft",
        name: "Apollo 11 Lunar Landing",
        subtitle: "First crewed landing on another world",
        dateLabel: "July 1969 CE",
        shortBlurb:
          "NASA mission carrying Neil Armstrong, Buzz Aldrin, and Michael Collins to the Moon, returning 21.5 kg of lunar rock and soil.",
        longBlurb:
          "Launched on a Saturn V rocket, Apollo 11 tested real-time digital guidance software and global satellite broadcasting while transforming planetary geology.",
        coords: [-80.6, 28.57],
        facts: [
          ["Landing Date", "20 July 1969 (Mare Tranquillitatis)"],
          ["Lunar Samples", "21.55 kg returned for global scientific study"],
        ],
        relatedSlugs: ["sergei-korolev", "yuri-gagarin", "katherine-johnson"],
      },
      {
        slug: "sergei-korolev",
        qid: "Q170842",
        wpTitle: "Sergei Korolev",
        kind: "person",
        facet: "craft",
        name: "Sergei Korolev",
        subtitle: "Secret chief designer of the Soviet space program",
        dateLabel: "1907–1966 CE",
        shortBlurb:
          "Ukrainian-born rocket engineer whose identity was kept a state secret until his death while he launched Sputnik, Laika, and Yuri Gagarin.",
        longBlurb:
          "Imprisoned in Kolyma during Stalin's Great Purge, Korolev led the design bureau that achieved almost every early milestone of spaceflight.",
        coords: [63.3, 45.96],
        facts: [
          ["Milestones", "Sputnik 1 (1957), Luna probes, Vostok 1 (1961)"],
          ["Legacy", "R-7 rocket architecture still launches crews to orbit"],
        ],
        relatedSlugs: ["yuri-gagarin", "apollo-11"],
      },
      {
        slug: "yuri-gagarin",
        qid: "Q7327",
        wpTitle: "Yuri Gagarin",
        kind: "person",
        facet: "voices",
        name: "Yuri Gagarin",
        subtitle: "First human in outer space",
        dateLabel: "1934–1968 CE",
        shortBlurb:
          "Soviet pilot who completed a 108-minute orbit of Earth aboard Vostok 1 on 12 April 1961, opening the era of human spaceflight.",
        longBlurb:
          "Born to a collective-farm family who survived Nazi occupation, Gagarin became an international ambassador of the Space Age before dying in a 1968 training jet crash.",
        coords: [63.3, 45.96],
        facts: [
          ["Flight", "Vostok 1 (12 April 1961, 108 minutes)"],
          ["Call Sign", "Kedr (Siberian Pine)"],
        ],
        relatedSlugs: ["sergei-korolev", "apollo-11"],
      },
      {
        slug: "katherine-johnson",
        qid: "Q11740",
        wpTitle: "Katherine Johnson",
        kind: "person",
        facet: "craft",
        name: "Katherine Johnson",
        subtitle: "NASA orbital mechanics mathematician",
        dateLabel: "1918–2020 CE",
        shortBlurb:
          "African American mathematician at NASA Langley who verified John Glenn's orbital computer equations and helped plot Apollo 11's lunar rendezvous.",
        longBlurb:
          "Starting in Langley's segregated West Area Computing unit, Johnson co-authored foundational aerospace reports and broke both racial and gender barriers in U.S. spaceflight.",
        coords: [-76.38, 37.09],
        facts: [
          ["Missions", "Project Mercury, Apollo 11, Space Shuttle"],
          ["Honor", "Presidential Medal of Freedom (2015)"],
        ],
        relatedSlugs: ["apollo-11", "yuri-gagarin"],
      },
    ],
  },

  {
    slug: "deng-shenzhen-globalization-1980",
    kind: "place",
    title: "Shenzhen, Container Ships & Modern Global Supply Chains (1980 CE)",
    subtitle:
      "Special Economic Zones, standardized steel shipping boxes, East Asian manufacturing, and the modern world economy",
    eraLabel: "Modern Globalization · 1978–2008 CE",
    focalYear: 1980,
    yearSpan: [1978, 2008],
    region: "east-asia",
    coords: [114.06, 22.54],
    zoom: 4.3,
    primaryQid: "Q1205521",
    wpTitle: "Reform and opening up",
    headline:
      "Pairing China's 1978 economic opening with standardized steel shipping containers turned a Pearl River fishing town into an electronics metropolis and rewired global trade.",
    paragraphs: [
      "After the turmoil of the Cultural Revolution, Deng Xiaoping launched China's Reform and Opening Up in December 1978—first allowing rural households to sell surplus grain above state quotas, then designating four coastal Special Economic Zones led by Shenzhen across the border from Hong Kong. Within a single lifetime, Shenzhen grew from roughly thirty thousand residents into a megacity of over twelve million, while hundreds of millions across China exited extreme poverty.",
      "That manufacturing surge rode on a deceptively simple logistics invention pioneered by American trucker Malcom McLean in 1956: the standardized intermodal steel shipping container. Stacked onto cranes, trains, and megaships linking Shenzhen, Busan, Kaohsiung, Singapore, Rotterdam, and Los Angeles, containerization slashed freight costs by over ninety percent and fused national economies into tightly synchronized global supply chains.",
    ],
    watchFor: [
      "Follow how rural household farming reforms came first, before coastal export factories scaled up in Shenzhen.",
      "Trace how standardized steel boxes and cranes turned distant factories into parts of one continuous assembly line.",
    ],
    arcs: [
      {
        id: "arc-shenzhen-los-angeles-containers",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Shenzhen & Hong Kong Ports", [114.06, 22.54]],
        to: ["Los Angeles & Rotterdam", [-118.24, 33.74]],
        label: "Trans-Pacific & Eurasian Container Arteries",
        summary:
          "Intermodal steel containers slashed loading times from weeks to hours, turning East Asia into the workshop of the global economy.",
      },
      {
        id: "arc-shenzhen-taipei-seoul-supply",
        kind: "finance",
        lenses: ["routes", "peoples"],
        from: ["Hong Kong, Taipei & Seoul", [121.56, 25.03]],
        to: ["Shenzhen SEZ", [114.06, 22.54]],
        label: "East Asian Capital & Electronics Ecosystem",
        summary:
          "Overseas Chinese, Hong Kong, Taiwanese, and Japanese firms supplied early capital and tooling to Pearl River Delta factories.",
      },
    ],
    beacons: [
      {
        id: "b-deng-shenzhen-1980",
        title: "Shenzhen & Containerized Globalization",
        placeLabel: "Shenzhen & Pearl River Delta",
        hook: "How economic reform and the humble steel shipping container transformed global manufacturing and lifted hundreds of millions out of poverty.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Deng Xiaoping",
        role: "Paramount Leader of China",
        reignLabel: "1978–1992 CE",
        startYear: 1978,
        endYear: 1992,
        qid: "Q16977",
        highlight: true,
        blurb:
          "Championed pragmatic market reforms, Special Economic Zones, and China's integration into world trade.",
      },
      {
        name: "Zhao Ziyang",
        role: "Premier of China",
        reignLabel: "1980–1987 CE",
        startYear: 1980,
        endYear: 1987,
        blurb:
          "Pioneered Sichuan rural contracting experiments and scaled coastal export zones across southern China.",
      },
      {
        name: "Zhu Rongji",
        role: "Premier of China",
        reignLabel: "1998–2003 CE",
        startYear: 1998,
        endYear: 2003,
        blurb:
          "Restructured state enterprises and negotiated China's 2001 accession to the World Trade Organization.",
      },
    ],
    contemporaries: [
      {
        name: "Lee Kuan Yew",
        role: "Prime Minister of Singapore",
        place: "Singapore",
        region: "southeast-asia-oceania",
        birthYear: 1923,
        deathYear: 2015,
        blurb:
          "Turned Singapore into a premier container transshipment and financial hub studied directly by Deng Xiaoping.",
      },
      {
        name: "Mikhail Gorbachev",
        role: "Soviet General Secretary",
        place: "Moscow, USSR",
        region: "central-asia-steppe",
        birthYear: 1931,
        deathYear: 2022,
        blurb:
          "Pursued glasnost and perestroika in the late 1980s along a starkly different path from Beijing's reforms.",
      },
      {
        name: "Nelson Mandela",
        role: "Anti-Apartheid Leader & President",
        place: "Robben Island & Johannesburg",
        region: "africa",
        birthYear: 1918,
        deathYear: 2013,
        blurb:
          "Led South Africa's peaceful transition from apartheid to multiracial democracy in 1994.",
      },
    ],
    entities: [
      {
        slug: "reform-and-opening-up",
        qid: "Q1205521",
        wpTitle: "Reform and opening up",
        kind: "event",
        facet: "exchange",
        name: "China's Reform and Opening Up",
        subtitle: "Transition to market reforms & global trade",
        dateLabel: "1978–present",
        shortBlurb:
          "Economic overhaul introducing rural household farming, private enterprise, Special Economic Zones, and foreign investment across China.",
        longBlurb:
          "Beginning at the December 1978 Third Plenum, the reforms powered four decades of rapid industrialization, lifting roughly 800 million people out of extreme poverty.",
        coords: [114.06, 22.54],
        facts: [
          ["Launched", "December 1978 (Third Plenum)"],
          ["Key Milestone", "China's WTO accession (2001)"],
        ],
        relatedSlugs: ["deng-xiaoping", "shenzhen-sez", "containerization"],
      },
      {
        slug: "deng-xiaoping",
        qid: "Q16977",
        wpTitle: "Deng Xiaoping",
        kind: "person",
        facet: "rulers",
        name: "Deng Xiaoping",
        subtitle: "Architect of modern Chinese economic reform",
        dateLabel: "1904–1997 CE",
        shortBlurb:
          "Veteran revolutionary purged twice during the Cultural Revolution who redirected China toward pragmatic market reforms and global trade.",
        longBlurb:
          "Famous for urging officials to 'cross the river by feeling the stones', Deng oversaw rapid economic growth alongside strict one-party political control.",
        coords: [116.4, 39.9],
        facts: [
          ["Tenure", "De facto leader (1978–1992)"],
          ["Key Policy", "Special Economic Zones & 1992 Southern Tour"],
        ],
        relatedSlugs: ["reform-and-opening-up", "shenzhen-sez"],
      },
      {
        slug: "shenzhen-sez",
        qid: "Q15174",
        wpTitle: "Shenzhen",
        kind: "event",
        facet: "exchange",
        name: "Shenzhen Special Economic Zone",
        subtitle: "From border fishing town to hardware capital",
        dateLabel: "est. 1980 CE",
        shortBlurb:
          "China's flagship testbed for foreign investment, land leases, stock trading, and electronics manufacturing across from Hong Kong.",
        longBlurb:
          "Growing from a small Bao'an County border market in 1979 into one of the world's busiest container ports and hardware innovation hubs, Shenzhen epitomized late-20th-century urbanization.",
        coords: [114.06, 22.54],
        facts: [
          ["Designated", "August 1980"],
          ["Scale", "Population rose from ~30,000 (1979) to >12 million"],
        ],
        relatedSlugs: ["deng-xiaoping", "reform-and-opening-up", "containerization"],
      },
      {
        slug: "containerization",
        qid: "Q428072",
        wpTitle: "Containerization",
        kind: "artifact",
        facet: "exchange",
        name: "Intermodal Shipping Container",
        subtitle: "Standardized steel box that rewired world trade",
        dateLabel: "1956–present",
        shortBlurb:
          "Uniform 20- and 40-foot steel boxes transferable straight between ship, train, and truck without unpacking cargo.",
        longBlurb:
          "Pioneered by Malcom McLean's 1956 Ideal X voyage and standardized by ISO in the 1960s, containerization cut dockside labor costs and enabled globalized just-in-time manufacturing.",
        coords: [-74.15, 40.68],
        facts: [
          ["First Voyage", "SS Ideal X, Newark to Houston (April 1956)"],
          ["Impact", "Slashed ocean freight handling costs by >90%"],
        ],
        relatedSlugs: ["shenzhen-sez", "reform-and-opening-up"],
      },
    ],
  },
];

export const MODERN_SCIENCE_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "silk-road-dunhuang-400": {
    "nalanda-gupta-420":
      "Follow pilgrims like Faxian and Xuanzang from Dunhuang's oasis caves straight to Nalanda's monastic lecture halls.",
    "changan-sogdiana-750":
      "See how Sogdian caravan networks and Kuchean translators fed Tang Chang'an's cosmopolitan peak.",
  },
  "amsterdam-finance-1602": {
    "venice-alexandria-1295":
      "Compare Venetian commenda voyages with Amsterdam's permanent locked-in VOC share capital.",
    "potosi-manila-1580":
      "Trace how American silver pesos flowed through Amsterdam banks and VOC ships into Asian spice ports.",
  },
  "galileo-scientific-revolution-1610": {
    "year-1543":
      "Follow Copernicus's 1543 heliocentric book forward to Galileo's 1610 telescope and Kepler's ellipses.",
    "cambridge-1692":
      "Watch how Newton unified Galileo's falling bodies and Kepler's orbits into universal gravitation.",
  },
  "manchester-steam-1785": {
    "deccan-surat-1665":
      "See how Lancashire's coal-powered cotton mills reversed two centuries of Indian handloom textile exports.",
    "suez-telegraph-1869":
      "Trace steam power from Lancashire factories onto global steamships, canals, and telegraph lines.",
  },
  "darwin-pasteur-science-1859": {
    "year-1857":
      "Place Darwin, Wallace, and Pasteur in the same mid-century moment of global empire and telegraph wires.",
    "dna-penicillin-1953":
      "Follow Mendel's peas and Pasteur's microbes straight to antibiotics and the 1953 DNA double helix.",
  },
  "world-war-one-1914": {
    "world-1918-influenza":
      "See how wartime troopships and trenches turned the 1918 influenza virus into a planetary pandemic.",
    "world-war-two-1942":
      "Trace the unresolved imperial collapses and economic shocks linking 1914–1918 to 1939–1945.",
  },
  "einstein-quantum-1927": {
    "cambridge-1692":
      "Compare Newton's absolute space and time with Einstein's curved spacetime and quantum probability.",
    "silicon-internet-1991":
      "Remember that every semiconductor transistor and laser on the internet runs on 1920s quantum mechanics.",
  },
  "world-war-two-1942": {
    "bretton-woods-1945":
      "Follow wartime mobilization directly into the 1944–1945 monetary and institutional settlement.",
    "india-partition-1947":
      "Watch how Britain's WWII exhaustion triggered South Asian independence and global decolonization.",
  },
  "india-partition-1947": {
    "bengal-cosmopolis-1913":
      "Connect early twentieth-century Bengal's cultural awakening to the independence and Partition of 1947.",
    "bandung-decolonization-1955":
      "Follow Nehru's independent India into the 1955 Bandung Asian-African summit.",
  },
  "dna-penicillin-1953": {
    "world-1918-influenza":
      "Contrast 1918's helpless pre-antibiotic wards with mid-century penicillin, vaccines, and molecular genetics.",
    "silicon-internet-1991":
      "See how information theory and molecular biology converged in late twentieth-century genomics.",
  },
  "space-age-apollo-1969": {
    "world-war-two-1942":
      "Trace wartime rocketry and radar directly into Korolev's Sputnik and NASA's Apollo 11.",
    "silicon-internet-1991":
      "Follow Apollo's integrated-circuit guidance computers straight into Silicon Valley's microprocessor boom.",
  },
  "deng-shenzhen-globalization-1980": {
    "bretton-woods-1945":
      "See how post-war dollar trade institutions met China's 1978 Reform and Opening Up.",
    "silicon-internet-1991":
      "Connect Shenzhen's electronics factories and container ships to the hardware powering the global web.",
  },
};

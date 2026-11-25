import type {
  ArchivalTable,
  ArchiveVoice,
  ConnectionArc,
  Coords,
  Dossier,
  DossierFacet,
  MuseumArtifact,
  MuseumArtifactKind,
  SourceCitation,
  Year,
} from "@palimpsest/schema";
import { parseWikisourceBundle } from "../../../sources/index.ts";
import type { Vault } from "../../../vault/index.ts";
import { addUniqueSources, attachMuseumArtifact, type S3ArchivesBundle } from "./s3-dossiers.ts";

type MuseumEnrichmentRow = readonly [
  slug: string,
  museumId: string,
  facet: DossierFacet,
  shortBlurb: string,
  longBlurb: string,
  extraCitations?: readonly string[],
];

interface VaultVoiceEnrichment {
  readonly slug: string;
  readonly voiceId: string;
  readonly title: string;
  readonly author: string;
  readonly dateline: string;
  readonly year: Year;
  readonly origin: readonly [string, Coords];
  readonly destination?: readonly [string, Coords];
  readonly wikisourceTitle: string;
  readonly wikisourceKeyword?: string;
  readonly fallbackExcerpt: string;
  readonly editorialContext: string;
}

const MUSEUM_KIND_FACET: Record<MuseumArtifactKind, DossierFacet> = {
  mint: "exchange",
  hoard: "exchange",
  arms: "conflict",
  manuscript: "beliefs",
  textile: "daily-life",
  ceramics: "craft",
  sculpture: "craft",
  artwork: "craft",
};

const MUSEUM_ENRICHMENTS: readonly MuseumEnrichmentRow[] = [
  [
    "muziris-red-sea-60",
    "met-248132",
    "craft",
    "Julio-Claudian Pentelic marble sculpture (14–68 CE), contemporary with the Alexandrian ships docking at Muziris.",
    "Carved during the exact decades described in the Periplus of the Erythraean Sea, this Metropolitan Museum Roman work anchors Mediterranean urban demand for Indian pepper and aromatics.",
    ["wpMuziris"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-rome",
    "exchange",
    "Imperial Mint of Rome striking silver denarii and gold aurei excavated in South Indian pepper hoards.",
    "Nomisma mint record for Rome: coinage of Augustus, Tiberius, and Nero minted here traveled via Alexandria and Berenike to Muziris in exchange for Cottonara black pepper.",
    ["akPeriplus"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-alexandreia_egypt",
    "exchange",
    "Alexandrian Mint anchoring Mediterranean–Red Sea capital markets for monsoon spice voyages.",
    "Nomisma mint record for Alexandria: provincial tetradrachms and customs loans financed the Nile-to-Berenike freight caravans bound for Kerala.",
    ["akPeriplus"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-taxila",
    "exchange",
    "Taxila / Gandhara crossroads mint linking Indo-Greek and early Kushan Silk Road silver toward western Indian ports.",
    "Nomisma mint record for Taxila: northern caravan coinage connected Central Asian silk routes with Arabian Sea coastal markets cataloged in the Periplus.",
    ["akPeriplus"],
  ],
  [
    "indian-ocean-1607",
    "cma-2013.325",
    "rulers",
    "Mughal portrait (c. 1627) depicting Empress Nur Jahan holding a likeness of Emperor Jahangir.",
    "Empress Nur Jahan issued imperial decrees, struck silver coins in her own name, and operated ocean-going ships out of Surat trading indigo and textiles along the Red Sea.",
    ["wdSpine"],
  ],
  [
    "indian-ocean-1607",
    "cma-1944.496",
    "rulers",
    "Early 17th-century Mughal miniature of Emperor Jahangir framed as a royal jewel portrait.",
    "Painted at Jahangir's court as English and Dutch envoys vied for farmans at Agra and Surat, showcasing miniature portraiture fused with Mediterranean-style framing.",
    ["wdSpine"],
  ],
  [
    "indian-ocean-1607",
    "met-452680",
    "exchange",
    "Early 17th-century Mughal painting showing a Safavid Persian embassy welcomed at court.",
    "Captures the diplomatic choreography linking Isfahan, Agra, and Hormuz-to-Surat sea lanes during the exact years Gabriel Towerson wrote from Bantam.",
    ["akMughal"],
  ],
  [
    "timbuktu-1325",
    "cma-1985.199",
    "craft",
    "Inland Niger Delta terracotta sculpture from the Djenné-Djenno region of Mali.",
    "Reflecting West African urban artistry along the same Niger River bend that carried gold dust, kola nuts, and manuscripts between Djenné, Gao, and Timbuktu.",
    ["wpTimbuktu"],
  ],
  [
    "constantinople-1425",
    "nomisma-constantinople",
    "exchange",
    "Imperial Mint of Constantinople striking late Palaiologan silver stavrata and gold hyperpyra.",
    "Nomisma mint record for Constantinople: reduced coin weights during Manuel II's reign trace the fiscal squeeze between Timur's 1402 Ankara campaign and 1453.",
    ["wpConstantinople"],
  ],
  [
    "samarkand-herat-1445",
    "met-451287",
    "craft",
    "Calligraphy folio attributed to Herat master Mir 'Ali Haravi, later mounted in the Mughal Shah Jahan Album.",
    "Illustrates how Timurid Persianate calligraphy traveled directly from Herat and Samarkand into Mughal Delhi and Agra.",
    ["wdSpine"],
  ],
  [
    "samarkand-herat-1445",
    "nomisma-baghdad",
    "exchange",
    "Mint of Baghdad linking Abbasid, Ilkhanid, and Timurid silver circulation across West and Central Asia.",
    "Nomisma mint record for Baghdad: overland caravan coinage connected Iranian and Mesopotamian markets with Samarkand and Herat.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "met-444718",
    "beliefs",
    "14th-century Mamluk enameled and gilded glass mosque lamp from Cairo.",
    "Blown in Damascus or Cairo for Mamluk charitable complexes funded by Karimi spice-customs endowments.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "nomisma-venice",
    "exchange",
    "Mint of Venice striking gold ducats that circulated alongside Mamluk Ashrafi dinars in Alexandria.",
    "Nomisma mint record for Venice: silver-poor Europe paid for Malabar pepper in Alexandria using uniform gold ducats struck at the Zecca.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "nomisma-damascus",
    "exchange",
    "Mamluk Mint of Damascus connecting Levant caravan silver to Cairo's Red Sea spice tariffs.",
    "Nomisma mint record for Damascus: provincial Syrian mints sustained trade across Mamluk Egypt, Anatolia, and northern Mesopotamia.",
    ["wdSpine"],
  ],
  [
    "ryukyu-ming-1453",
    "met-39739",
    "craft",
    "Silk and gold-thread lampas textile woven across 13th–14th-century Central and East Asian workshops.",
    "Highlights the high-value silk-and-metal-thread textiles traded across Ming, Ryukyu, and Southeast Asian ports before European arrival.",
    ["wdSpine"],
  ],
  [
    "tenochtitlan-1519",
    "cma-1949.555",
    "daily-life",
    "Mexica carved volcanic stone figure carrying harvested maize ears.",
    "Honors the agricultural foundation of Tenochtitlan's chinampa gardens, which fed over two hundred thousand urban residents alongside cacao and chilies.",
    ["wpTenochtitlan"],
  ],
  [
    "tenochtitlan-1519",
    "cma-1984.37",
    "craft",
    "Post-Classic Central Mexican lost-wax cast gold-silver-copper warrior figure (possibly Texcoco).",
    "Exemplifies the fine Nahua metallurgy traded daily inside Tlatelolco's sixty-thousand-person bazaar described by Cortés in 1520.",
    ["plCortes", "wpTenochtitlan"],
  ],
  [
    "vijayanagara-1520",
    "met-31521",
    "conflict",
    "Forged steel South Indian push dagger (katar) rooted in Vijayanagara court armory traditions.",
    "Demonstrates the crisp Indian crucible-steel forging prized by Vijayanagara warriors and Persian horse merchants at Hampi.",
    ["wpVijayanagara"],
  ],
  [
    "kongo-atlantic-1526",
    "met-318324",
    "beliefs",
    "16th–17th-century cast brass and copper-alloy Kongo crucifix (nkangi kiditu).",
    "Synthesizes Central African copper metallurgy and Christian royal iconography during the century Afonso I built Mbanza Kongo's Christian chancery.",
    ["wdSpine"],
  ],
  [
    "panipat-mohacs-1526",
    "met-449534",
    "rulers",
    "Illuminated imperial tughra monogram of Ottoman Sultan Suleiman the Magnificent (r. 1520–1566).",
    "Chancery insignia authenticating Ottoman firmans across Anatolia, Hungary after Mohács, and the Red Sea.",
    ["wdSpine"],
  ],
  [
    "panipat-mohacs-1526",
    "cma-1995.17",
    "craft",
    "Ottoman Iznik underglaze fritware charger (c. 1535–1540) blending Chinese porcelain forms with Anatolian floral craft.",
    "Produced in Iznik workshops a decade after Mohács, showcasing cross-Eurasian ceramic taste from Ming kilns to Istanbul.",
    ["wdSpine"],
  ],
  [
    "cusco-andes-1532",
    "cma-1957.136",
    "craft",
    "Inca tapestry tunic (unku) woven from highland camelid fiber and coastal Peruvian cotton.",
    "In Tawantinsuyu, standardized geometric tocapu textiles functioned as imperial insignia, diplomatic gifts, and state treasury wealth.",
    ["wdSpine"],
  ],
  [
    "cusco-andes-1532",
    "cma-1951.182",
    "exchange",
    "Andean pottery vessel shaped as a pack-laden llama carrying cargo.",
    "Pack llamas sustained high-altitude supply lines along forty thousand kilometers of Qhapaq Ñan mountain highways.",
    ["wdSpine"],
  ],
  [
    "cambridge-1692",
    "nomisma-london",
    "exchange",
    "Mint of London inside the Tower, where Isaac Newton himself became Warden in 1696 just four years after the Bentley letters.",
    "Nomisma mint record for London: ties Newton's 1692 Cambridge natural philosophy directly to his subsequent Great Recoinage reforms at the Royal Mint.",
    ["plNewton"],
  ],
];

const VAULT_VOICE_ENRICHMENTS: readonly VaultVoiceEnrichment[] = [
  {
    slug: "baghdad-house-of-wisdom-830",
    voiceId: "v-alkhwarizmi-820",
    title: "Al-Khwarizmi — Author's Preface to the Compendious Book on Algebra (c. 820 CE)",
    author: "Muhammad ibn Musa al-Khwarizmi (tr. Frederic Rosen, 1831)",
    dateline: "Baghdad · c. 820 CE",
    year: 820,
    origin: ["Baghdad", [44.366, 33.315]],
    wikisourceTitle:
      "The Compendious Book on Calculation by Completion and Balancing/The author’s preface",
    wikisourceKeyword: "Mamun",
    fallbackExcerpt:
      "That fondness for science, by which God has distinguished the Imam al Mamun, the Commander of the Faithful, that affability and condescension which he shows to the learned, has encouraged me to compose a short work on calculating by completion and balancing.",
    editorialContext:
      "Public-domain 1831 translation of al-Khwarizmi's dedication to Caliph al-Ma'mun in Abbasid Baghdad, preserved on Wikisource.",
  },
  {
    slug: "cordoba-al-andalus-965",
    voiceId: "v-maimonides-cordoba",
    title:
      "Moses Maimonides — The Guide for the Perplexed, Part I (Andalusi Philosophical Lineage)",
    author: "Moses Maimonides (tr. Michael Friedländer, 1904)",
    dateline: "Córdoba–Cairo Intellectual Tradition · c. 1190 CE",
    year: 1190,
    origin: ["Córdoba", [-4.779, 37.888]],
    destination: ["Cairo (Fustat)", [31.26, 30.03]],
    wikisourceTitle: "The Guide for the Perplexed (Friedlander)/Part I",
    fallbackExcerpt:
      "Some have been of opinion that by the Hebrew zelem, the shape and figure of a thing is to be understood, and this explanation led men to believe in the corporeality of the Divine Being.",
    editorialContext:
      "Public-domain 1904 translation of Córdoba-born polymath Maimonides on Wikisource, extending Al-Andalus's Judeo-Arabic rationalist library tradition.",
  },
  {
    slug: "kilwa-zimbabwe-1331",
    voiceId: "v-periplus-rhapta",
    title: "Periplus of the Erythraean Sea (§16) · Sewn Boats & the East African Coast of Azania",
    author: "Anonymous Alexandrian Mariner (tr. Wilfrid H. Schoff, 1912)",
    dateline: "East African Coast (Azania / Rhapta) · c. 1st c. CE",
    year: 60,
    origin: ["Azania / Swahili Coast", [39.512, -8.961]],
    destination: ["Red Sea & Arabia", [43.25, 13.32]],
    wikisourceTitle: "Periplus of the Erythraean Sea",
    wikisourceKeyword: "Rhapta",
    fallbackExcerpt:
      "Two days' sail beyond, there lies the very last market-town of the continent of Azania, which is called Rhapta; which has its name from the sewed boats already mentioned.",
    editorialContext:
      "Public-domain 1912 Schoff translation on Wikisource documenting East Africa's ancient sewn-plank coastal vessels long before Kilwa's 14th-century stone zenith.",
  },
  {
    slug: "constantinople-1425",
    voiceId: "v-alexiad-byzantium",
    title: "Anna Komnene — The Alexiad, Book I (Imperial Byzantine Chronicle)",
    author: "Anna Komnene (tr. Elizabeth A. S. Dawes, 1928)",
    dateline: "Constantinople · c. 1148 CE",
    year: 1148,
    origin: ["Constantinople", [28.98, 41.01]],
    wikisourceTitle: "The Alexiad/Book I",
    wikisourceKeyword: "Alexius",
    fallbackExcerpt:
      "The Emperor Alexius, who was also my father, had been of great service to the Roman Empire even before he reached the throne, for he started campaigning as early as during the reign of Romanus Diogenes.",
    editorialContext:
      "Public-domain translation of Byzantine princess-historian Anna Komnene on Wikisource, anchoring Constantinople's literary and imperial memory preserved into the Palaiologan era.",
  },
  {
    slug: "year-1453",
    voiceId: "v-machiavelli-sforza",
    title: "Niccolò Machiavelli — The Prince, Chapter I (On New Principalities & Francesco Sforza)",
    author: "Niccolò Machiavelli (tr. W. K. Marriott, 1908)",
    dateline: "Florence (reflecting Milan's 1450–1453 era) · 1513 CE",
    year: 1513,
    origin: ["Florence / Milan", [11.25, 43.77]],
    wikisourceTitle: "The Prince (Marriott)/Chapter 1",
    fallbackExcerpt:
      "The new are either entirely new, as was Milan to Francesco Sforza, or they are, as it were, members annexed to the hereditary state of the prince who has acquired them, as was the kingdom of Naples to that of the King of Spain.",
    editorialContext:
      "Public-domain 1908 translation on Wikisource referencing Francesco Sforza's 1450–1454 rise in Milan amid the same mid-15th-century geopolitical realignment as 1453.",
  },
  {
    slug: "benin-west-africa-1515",
    voiceId: "v-equiano-benin",
    title: "Olaudah Equiano — Interesting Narrative, Chapter 1 (On the Kingdom of Benin)",
    author: "Olaudah Equiano",
    dateline: "London (recollecting West Africa) · 1789 CE",
    year: 1789,
    origin: ["Benin / Guinea Coast", [5.626, 6.335]],
    destination: ["London", [-0.13, 51.51]],
    wikisourceTitle:
      "The Interesting Narrative of the Life of Olaudah Equiano, or Gustavus Vassa, the African/Chapter 1",
    wikisourceKeyword: "Benin",
    fallbackExcerpt:
      "That part of Africa known by the name of Guinea, to which the trade for slaves is carried on, extends along the coast above 3400 miles, from Senegal to Angola, and includes a variety of kingdoms. Of these the most considerable is the kingdom of Benin.",
    editorialContext:
      "Public-domain 1789 autobiography preserved on Wikisource attesting to the enduring fame, wealth, and sovereignty of the Kingdom of Benin across West Africa.",
  },
  {
    slug: "cusco-andes-1532",
    voiceId: "v-lascasas-indies",
    title: "Bartolomé de las Casas — A Short Account of the Destruction of the Indies, Chapter 1",
    author: "Bartolomé de las Casas (tr. 1656)",
    dateline: "Seville (testifying on 1492–1541 Americas) · 1542 CE",
    year: 1542,
    origin: ["Seville / Americas", [-5.98, 37.39]],
    destination: ["Cusco & Andes", [-71.97, -13.52]],
    wikisourceTitle: "A Short Account of the Destruction of the Indies/Chapter 1",
    fallbackExcerpt:
      "America was discovered and found out Ann. Dom. 1492, and the Year insuing inhabited by the Spaniards, and afterward a multitude of them travelled thither from Spain for the space of Nine and Forty Years.",
    editorialContext:
      "Public-domain English translation on Wikisource of Dominican eyewitness Bartolomé de las Casas's 1542 indictment of the Spanish conquests across Mesoamerica and the Andes.",
  },
  {
    slug: "year-1543",
    voiceId: "v-galileo-sidereal",
    title:
      "Galileo Galilei — The Sidereal Messenger (Telescopic Proof of Copernicus's 1543 Cosmos)",
    author: "Galileo Galilei (tr. Edward Stafford Carlos, 1880)",
    dateline: "Padua / Venice · 1610 CE",
    year: 1610,
    origin: ["Padua / Venice", [11.88, 45.41]],
    wikisourceTitle: "The Sidereal Messenger of Galileo Galilei/The Sidereal Messenger",
    wikisourceKeyword: "telescope",
    fallbackExcerpt:
      "Then to have got rid of disputes about the Galaxy or Milky Way, and to have made its nature clear to the very senses, not to say to the understanding, seems by no means a matter which ought to be considered of slight importance.",
    editorialContext:
      "Public-domain 1880 translation on Wikisource showing how Galileo's telescope vindicated the heliocentric revolution Copernicus printed in 1543.",
  },
  {
    slug: "cambridge-1692",
    voiceId: "v-locke-toleration-1689",
    title: "John Locke — A Letter Concerning Toleration (1689)",
    author: "John Locke (tr. William Popple, 1689)",
    dateline: "London / Amsterdam · 1689 CE",
    year: 1689,
    origin: ["London", [-0.13, 51.51]],
    destination: ["Cambridge", [0.12, 52.21]],
    wikisourceTitle: "A Letter Concerning Toleration",
    fallbackExcerpt:
      "Since you are pleased to inquire what are my thoughts about the mutual toleration of Christians in their different professions of religion, I must needs answer you freely that I esteem that toleration to be the chief characteristic mark of the true Church.",
    editorialContext:
      "Public-domain 1689 translation on Wikisource from Newton's own intellectual correspondent John Locke, illuminating the philosophical climate of late-17th-century England.",
  },
  {
    slug: "venice-alexandria-1295",
    voiceId: "v-hildegard-visions",
    title: "Hildegard of Bingen — Medieval Visionary Critique of Clerical Wealth",
    author: "Hildegard of Bingen (tr. John Foxe, 1563)",
    dateline: "Rupertsberg (Bingen) · c. 1146 CE",
    year: 1146,
    origin: ["Bingen (Rhineland)", [7.9, 49.97]],
    destination: ["Venice & Italy", [12.33, 45.44]],
    wikisourceTitle:
      "The Acts and Monuments of John Foxe/Volume 3/Hildegard's Prophecy respecting Friars and Monks",
    wikisourceKeyword: "church",
    fallbackExcerpt:
      "Also, they shall instantly preach without devotion or example of the martyrs, and shall traduce the secular princes, taking away the sacraments of the church from the true pastors, receiving alms of the poor, diseased, and miserable, and also associating themselves with the common people, having familiarity with women, instructing them how they shall deceive their husbands and friends by their flattery and deceitful words, and rob their husbands to give it unto them: for they will take all these stolen and…",
    editorialContext:
      "Public-domain translation preserved on Wikisource of abbess, naturalist, and composer Hildegard of Bingen, illustrating critical female theological authority in medieval Europe.",
  },
  {
    slug: "haiti-atlantic-1791",
    voiceId: "v-wollstonecraft-1792",
    title: "Mary Wollstonecraft — A Vindication of the Rights of Woman, Chapter I (1792)",
    author: "Mary Wollstonecraft",
    dateline: "London · 1792 CE",
    year: 1792,
    origin: ["London", [-0.13, 51.51]],
    destination: ["Paris & Port-au-Prince", [-72.34, 18.54]],
    wikisourceTitle: "A Vindication of the Rights of Woman/Chapter I",
    wikisourceKeyword: "reason",
    fallbackExcerpt:
      "In the present state of society it appears necessary to go back to first principles in search of the most simple truths, and to dispute with some prevailing prejudice every inch of ground. To clear my way, I must be allowed to ask some plain questions, and the answers will probably appear as unequivocal as the axioms on which reasoning is built; though, when entangled with various motives of action, they are formally contradicted, either by the words or conduct of men.",
    editorialContext:
      "Published in 1792 as Haitian insurgents overturned slavery in Saint-Domingue, Wollstonecraft challenged revolutionary Paris and London to apply universal reason to women's rights.",
  },
  {
    slug: "haiti-atlantic-1791",
    voiceId: "v-wheatley-1773",
    title: "Phillis Wheatley — An Hymn to Humanity (1773)",
    author: "Phillis Wheatley",
    dateline: "Boston / London · 1773 CE",
    year: 1773,
    origin: ["West Africa → Boston", [-71.06, 42.36]],
    destination: ["Saint-Domingue / Atlantic", [-72.34, 18.54]],
    wikisourceTitle: "Poems on Various Subjects, Religious and Moral/An Hymn to Humanity",
    fallbackExcerpt:
      "Forsakes his azure-paved hall A prince of heav'nly birth! Divine Humanity behold.",
    editorialContext:
      "Kidnapped from West Africa as a child and enslaved in Boston, Phillis Wheatley became the first African American woman to publish a book of poetry (1773) across the Atlantic world.",
  },
  {
    slug: "year-1857",
    voiceId: "v-sojourner-truth-1851",
    title: "Sojourner Truth — 'Ain't I a Woman?' (Akron Women's Rights Convention, 1851)",
    author: "Sojourner Truth (recorded 1851/1863)",
    dateline: "Akron, Ohio · 1851 CE",
    year: 1851,
    origin: ["Akron, Ohio", [-81.52, 41.08]],
    wikisourceTitle: "Ain't I a Woman?",
    wikisourceKeyword: "ploughed",
    fallbackExcerpt:
      "That man over there says that women need to be helped into carriages, and lifted over ditches, and to have the best place everywhere. Nobody ever helps me into carriages, or over mud-puddles, or gives me any best place! And ain't I a woman? Look at me! Look at my arm! I have ploughed and planted, and gathered into barns, and no man could head me! And ain't I a woman? I could work as much and eat as much as a man—when I could get it—and bear the lash as well! And ain't I a woman?",
    editorialContext:
      "Public-domain Wikisource text of formerly enslaved abolitionist Sojourner Truth dismantling Victorian racial and gender stereotypes in the decade leading up to 1857.",
  },
  {
    slug: "year-1857",
    voiceId: "v-harriet-jacobs-1861",
    title: "Harriet Jacobs — Incidents in the Life of a Slave Girl, Chapter I",
    author: "Harriet Jacobs (Linda Brent)",
    dateline: "Edenton, North Carolina / New York · 1861 CE",
    year: 1861,
    origin: ["Edenton, North Carolina", [-76.61, 36.06]],
    wikisourceTitle: "Incidents in the Life of a Slave Girl/Chapter I",
    wikisourceKeyword: "father",
    fallbackExcerpt:
      "I was born a slave; but I never knew it till six years of happy childhood had passed away. My father was a carpenter, and considered so intelligent and skilful in his trade, that, when buildings out of the common line were to be erected, he was sent for from long distances, to be head workman. On condition of paying his mistress two hundred dollars a year, and supporting himself, he was allowed to work at his trade, and manage his own affairs.",
    editorialContext:
      "Firsthand testimony of enslaved artisan labor, family resilience, and resistance in the antebellum Atlantic South, contemporary with the 1857 Dred Scott crisis and global upheavals.",
  },
  {
    slug: "meiji-tokyo-1871",
    voiceId: "v-sugimoto-samurai-household",
    title: "Etsu Inagaki Sugimoto — A Daughter of the Samurai, Chapter 1",
    author: "Etsu Inagaki Sugimoto",
    dateline: "Nagaoka (Echigo) / Tokyo · reflecting 1870s–1880s Meiji transition",
    year: 1875,
    origin: ["Nagaoka, Japan", [138.85, 37.45]],
    destination: ["Tokyo", [139.77, 35.68]],
    wikisourceTitle: "A Daughter of the Samurai/Chapter 1",
    wikisourceKeyword: "Samurai",
    fallbackExcerpt:
      "My home was in the old castle town of Nagaoka. Our household consisted of my father and mother, my honored grandmother, my brother, my sister, and myself. Then there was Jiya, my father’s head servant, and my nurse, Ishi, besides Kin and Toshi. Several other old servants came and went on occasions. I had married sisters, all in distant homes except the eldest, who lived about half a day’s jinrikisha ride from Nagaoka.",
    editorialContext:
      "Memoir of growing up inside a former Nagaoka samurai household just as the 1871 Meiji abolition of domains and the Iwakura Mission remade Japanese family and economic life.",
  },
  {
    slug: "polynesia-wayfinding-900",
    voiceId: "v-liliuokalani-hawaii",
    title: "Queen Liliʻuokalani — Hawaii's Story by Hawaii's Queen, Chapter 1 (1898)",
    author: "Queen Liliʻuokalani",
    dateline: "Honolulu, Hawaiʻi · 1898 CE",
    year: 1898,
    origin: ["Honolulu, Oʻahu", [-157.86, 21.31]],
    destination: ["Society Islands", [-149.57, -17.53]],
    wikisourceTitle: "Hawaii's Story by Hawaii's Queen/Chapter 1",
    fallbackExcerpt:
      "The extinct crater or mountain which forms the background to the city of Honolulu is known as the Punch-Bowl; at its base is situated the Queen’s Hospital, so named because of the great interest taken in its erection by Emma, the queen of Kamehameha IV. Funds for the cause were solicited by the reigning sovereigns in person, and the hospital building was completed in 1860. Very near to its site, on Sept. 2, 1838, I was born.",
    editorialContext:
      "Written by Hawaiʻi's last reigning sovereign in 1898, anchoring modern Polynesian political memory in the same Oceanic archipelago settled by double-hulled star voyagers centuries earlier.",
  },
  {
    slug: "bengal-cosmopolis-1913",
    voiceId: "v-rokeya-sultanas-dream",
    title: "Rokeya Sakhawat Hossain — Sultana's Dream (1905)",
    author: "Rokeya Sakhawat Hossain",
    dateline: "Bhagalpur / Calcutta · 1905 CE",
    year: 1905,
    origin: ["Calcutta / Bengal", [88.36, 22.57]],
    destination: ["Santiniketan", [87.68, 23.68]],
    wikisourceTitle: "Sultana's Dream",
    fallbackExcerpt:
      "One evening I was lounging in an easy chair in my bedroom and thinking lazily of the condition of Indian womanhood. I am not sure whether I dozed off or not. But, as far as I remember, I was wide awake. I saw the moonlit sky sparkling with thousands of diamond-like stars, very distinctly.",
    editorialContext:
      "Published in Madras in 1905 by Bengali Muslim feminist pioneer Begum Rokeya, envisioning solar-powered, women-led science and peaceful urban gardens in the era of Santiniketan.",
  },
  {
    slug: "bengal-cosmopolis-1913",
    voiceId: "v-toru-dutt-savitri",
    title: "Toru Dutt — Ancient Ballads and Legends of Hindustan: Savitri (1882)",
    author: "Toru Dutt",
    dateline: "Calcutta / Cambridge · 1877–1882 CE",
    year: 1882,
    origin: ["Calcutta", [88.36, 22.57]],
    wikisourceTitle: "Ancient Ballads and Legends of Hindustan/Savitri",
    wikisourceKeyword: "Savitri",
    fallbackExcerpt:
      "Savitri was the only child Of Madra's wise and mighty king; Stern warriors, when they saw her, smiled, As mountains smile to see the spring. Fair as a lotus when the moon Kisses its opening petals red, After sweet showers in sultry June! With happier heart, and lighter tread, Chance strangers, having met her, past, And often would they turn the head A lingering second look to cast, And bless the vision ere it fled. What was her own peculiar charm?",
    editorialContext:
      "Transcribed from Sanskrit into English verse by bilingual Bengali poet Toru Dutt (whose Paper Lanterns letters also illuminate Cambridge and Calcutta intellectual ties).",
  },
  {
    slug: "world-1918-influenza",
    voiceId: "v-nightingale-ventilation",
    title: "Florence Nightingale — Notes on Nursing: Ventilation & Warming (1859)",
    author: "Florence Nightingale",
    dateline: "London · 1859 CE (clinical foundation for 1918 open-air wards)",
    year: 1859,
    origin: ["London", [-0.13, 51.51]],
    wikisourceTitle: "Notes on Nursing: What It Is, and What It Is Not/Chapter I",
    wikisourceKeyword: "ventilation",
    fallbackExcerpt:
      "The extraordinary confusion between cold and ventilation, even in the minds of well educated people, illustrates this. To make a room cold is by no means necessarily to ventilate it. Nor is it at all necessary, in order to ventilate a room, to chill it. Yet, if a nurse finds a room close, she will let out the fire, thereby making it closer, or she will open the door into a cold room, without a fire, or an open window in it, by way of improving the ventilation.",
    editorialContext:
      "Nightingale's empirical sanitation statistics and fresh-air hospital protocols directly shaped the open-air tent wards deployed during the 1918 influenza pandemic.",
  },
  {
    slug: "world-1918-influenza",
    voiceId: "v-sarojini-naidu-1915",
    title: "Sarojini Naidu — The Gift of India (1915)",
    author: "Sarojini Naidu",
    dateline: "Hyderabad / Bombay · 1915 CE",
    year: 1915,
    origin: ["Bombay / Hyderabad", [78.49, 17.39]],
    destination: ["Flanders & Egypt", [31.24, 30.04]],
    wikisourceTitle: "The Bengali Book of English Verse/The Gift of India (Sarojini Naidu)",
    wikisourceKeyword: "womb",
    fallbackExcerpt:
      "Is there aught you need that my hands withhold, Rich gifts of raiment or grain or gold? Lo! I have flung to the East and West, Priceless treasures torn from my breast, And yielded the sons of my stricken womb To the drum-beats of duty, the sabres of doom.",
    editorialContext:
      "Captures the global mobilization of over a million Indian soldiers across Europe, Mesopotamia, and East Africa — the exact wartime troopship networks that spread the 1918 pandemic.",
  },
  {
    slug: "silicon-internet-1991",
    voiceId: "v-ada-lovelace-1843",
    title: "Ada Lovelace — Notes on the Analytical Engine (Note A, 1843)",
    author: "Ada Lovelace",
    dateline: "London · 1843 CE",
    year: 1843,
    origin: ["London", [-0.13, 51.51]],
    destination: ["Geneva / CERN", [6.05, 46.23]],
    wikisourceTitle:
      "Scientific Memoirs/3/Sketch of the Analytical Engine invented by Charles Babbage, Esq./Notes by the Translator",
    wikisourceKeyword: "Analytical Engine",
    fallbackExcerpt:
      "In studying the action of the Analytical Engine, we find that the peculiar and independent nature of the considerations which in all mathematical analysis belong to operations, as distinguished from the objects operated upon and from the results of the operations performed upon those objects, is very strikingly defined and separated.",
    editorialContext:
      "Ada Lovelace's 1843 algorithmic treatise separated general symbolic software operations from physical hardware — the conceptual root behind 1991 web and silicon systems.",
  },
];

function pushArcIfMissing(dossier: Dossier, arc: ConnectionArc): void {
  if (dossier.connections.some((c) => c.id === arc.id)) return;
  addUniqueSources(dossier, arc.citations);
  dossier.connections.push(arc);
}

function pushVoiceIfMissing(dossier: Dossier, voice: ArchiveVoice): void {
  if (dossier.voices.some((v) => v.id === voice.id)) return;
  addUniqueSources(dossier, [voice.citationId]);
  dossier.voices.push(voice);
}

function setTableIfMissing(dossier: Dossier, table: ArchivalTable): void {
  if (dossier.archivalTable) return;
  addUniqueSources(dossier, [table.citationId]);
  dossier.archivalTable = table;
}

function attachNurJahanPortrait(dossier: Dossier, artifact: MuseumArtifact | undefined): void {
  if (!artifact?.media) return;
  for (const node of dossier.dynastyTree) {
    if (node.id === "d-nurjahan" && !node.portrait) node.portrait = artifact.media;
  }
  for (const person of dossier.contemporaries) {
    if (person.id === "c-nurjahan-07" && !person.portrait) person.portrait = artifact.media;
  }
}

function attachAllMuseums(
  bySlug: ReadonlyMap<string, Dossier>,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): void {
  const overrides = new Map(
    MUSEUM_ENRICHMENTS.map((row) => [`${row[0]}::${row[1]}`, row] as const),
  );

  for (const [slug, museumId, facet, shortBlurb, longBlurb, extraCitations] of MUSEUM_ENRICHMENTS) {
    const dossier = bySlug.get(slug);
    if (!dossier) continue;
    const artifact = attachMuseumArtifact(
      dossier,
      museumById,
      museumId,
      facet,
      shortBlurb,
      longBlurb,
      extraCitations,
    );
    if (slug === "indian-ocean-1607" && museumId === "cma-2013.325") {
      attachNurJahanPortrait(dossier, artifact);
    }
  }

  for (const artifact of museumById.values()) {
    if (!artifact.dossierSlug) continue;
    if (overrides.has(`${artifact.dossierSlug}::${artifact.id}`)) continue;
    const dossier = bySlug.get(artifact.dossierSlug);
    if (!dossier) continue;
    const facet = MUSEUM_KIND_FACET[artifact.kind];
    const longBlurb = `${artifact.description} Cataloged by ${artifact.repository} (${artifact.creatorOrCulture}, ${artifact.dateLabel}; ${artifact.medium}).`;
    attachMuseumArtifact(dossier, museumById, artifact.id, facet, artifact.description, longBlurb);
  }
}

async function attachVaultVoice(
  dossier: Dossier,
  spec: VaultVoiceEnrichment,
  vault: Vault | null,
): Promise<void> {
  if (dossier.voices.some((v) => v.id === spec.voiceId)) return;
  const citId = `ws-${spec.voiceId}`;
  let excerpt = spec.fallbackExcerpt;
  let url = `https://en.wikisource.org/wiki/${encodeURIComponent(spec.wikisourceTitle.replace(/ /g, "_"))}`;
  let titleSuffix = spec.wikisourceTitle;

  if (vault) {
    const hit = await vault.get("wikisource", spec.wikisourceTitle);
    if (hit.status === "hit") {
      const parsed = parseWikisourceBundle(hit.bytes, spec.wikisourceKeyword);
      if (parsed.excerpt.length >= 20) excerpt = parsed.excerpt;
      url = parsed.url;
      titleSuffix = `${parsed.title} (rev ${parsed.revision})`;
    }
  }

  const citation: SourceCitation = {
    id: citId,
    source: "wikisource",
    title: `Wikisource — ${titleSuffix}`,
    url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
  if (!dossier.sources.some((s) => s.id === citId)) dossier.sources.push(citation);

  dossier.voices.push({
    id: spec.voiceId,
    archive: "wikisource",
    title: spec.title,
    author: spec.author,
    dateline: spec.dateline,
    year: spec.year,
    origin: { name: spec.origin[0], coords: spec.origin[1] },
    ...(spec.destination !== undefined
      ? { destination: { name: spec.destination[0], coords: spec.destination[1] } }
      : {}),
    excerpt,
    editorialContext: spec.editorialContext,
    citationId: citId,
  });
}

function enrichMuziris(dossier: Dossier, archives: S3ArchivesBundle): void {
  pushArcIfMissing(dossier, {
    id: "arc-misenum-rome-79",
    kind: "letter",
    lenses: ["voices", "shocks"],
    from: { name: "Misenum / Bay of Naples", coords: [14.08, 40.79] },
    to: { name: "Rome (Tacitus)", coords: [12.48, 41.89] },
    yearSpan: [79, 79],
    label: "Pliny the Younger on Vesuvius (79 CE)",
    summary:
      "Firsthand eyewitness account sent to historian Tacitus describing the eruption that killed Pliny the Elder — two years after he cataloged Muziris pepper fleets.",
    citations: ["plFiftyFamous"],
  });
  pushVoiceIfMissing(dossier, {
    id: "v-pliny-79",
    archive: "paper-lanterns",
    title: "Letter 10 · Pliny the Younger to Tacitus on the Eruption of Vesuvius",
    author: "Pliny the Younger",
    recipient: "Cornelius Tacitus",
    dateline: "Misenum / Campania (describing August 24, 79 CE)",
    year: 79,
    origin: { name: "Misenum, Campania", coords: [14.08, 40.79] },
    destination: { name: "Rome", coords: [12.48, 41.89] },
    arcId: "arc-misenum-rome-79",
    excerpt: archives.plinyVesuvius79,
    editorialContext:
      "Digitized in Paper Lanterns (Fifty Famous Letters). Pliny the Elder commanded the Misenum fleet — and died in this very 79 CE eruption — right after recording Roman gold sailing to Muziris.",
    citationId: "plFiftyFamous",
  });
}

function enrichYear1857(dossier: Dossier, archives: S3ArchivesBundle): void {
  setTableIfMissing(dossier, archives.tables.duttIndiaTrade1850s);
  pushArcIfMissing(dossier, {
    id: "arc-london-florence-1857",
    kind: "letter",
    lenses: ["voices", "shocks"],
    from: { name: "East India House, London", coords: [-0.08, 51.51] },
    to: { name: "Florence (Pasquale Villari)", coords: [11.25, 43.77] },
    yearSpan: [1857, 1857],
    label: "John Stuart Mill · East India House to Florence (June 1857)",
    summary:
      "Writing in French from East India Company headquarters at the height of summer 1857, Mill corresponded with Italian historian Pasquale Villari.",
    citations: ["plMill"],
  });
  pushArcIfMissing(dossier, {
    id: "arc-london-basel-1857",
    kind: "letter",
    lenses: ["voices", "craft"],
    from: { name: "Royal Institution, London", coords: [-0.14, 51.51] },
    to: { name: "Basel (Christian Schoenbein)", coords: [7.59, 47.56] },
    yearSpan: [1857, 1857],
    label: "Michael Faraday · Royal Institution to Basel (Jan 1857)",
    summary:
      "Scientific and family exchange between London's Royal Institution and Basel's ozone discoverer C. F. Schoenbein.",
    citations: ["plFaraday"],
  });
  pushVoiceIfMissing(dossier, {
    id: "v-mill-1857",
    archive: "paper-lanterns",
    title: "John Stuart Mill at East India House to Pasquale Villari",
    author: "John Stuart Mill",
    recipient: "Pasquale Villari, Florence",
    dateline: "East India House, 30th June 1857",
    year: 1857,
    origin: { name: "East India House, London", coords: [-0.08, 51.51] },
    destination: { name: "Florence", coords: [11.25, 43.77] },
    arcId: "arc-london-florence-1857",
    excerpt: archives.millEastIndia1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. Mill served inside the East India Company's Examiner's Office in London as the 1857 rebellion erupted across northern India.",
    citationId: "plMill",
  });
  pushVoiceIfMissing(dossier, {
    id: "v-faraday-1857",
    archive: "paper-lanterns",
    title: "Michael Faraday to Christian Friedrich Schoenbein",
    author: "Michael Faraday",
    recipient: "Christian Friedrich Schoenbein, Basel",
    dateline: "Royal Institution, 23 January 1857",
    year: 1857,
    origin: { name: "Royal Institution, London", coords: [-0.14, 51.51] },
    destination: { name: "Basel", coords: [7.59, 47.56] },
    arcId: "arc-london-basel-1857",
    excerpt: archives.faradayBasel1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. Pairs scientific journal news in Philosophical Magazine with warm family hospitality across London and Basel in early 1857.",
    citationId: "plFaraday",
  });
  pushVoiceIfMissing(dossier, {
    id: "v-humboldt-1857",
    archive: "paper-lanterns",
    title: "Letter 195 · Alexander von Humboldt to Varnhagen von Ense",
    author: "Alexander von Humboldt",
    recipient: "Karl August Varnhagen von Ense",
    dateline: "Berlin, Feb. 7th, 1857",
    year: 1857,
    origin: { name: "Berlin", coords: [13.4, 52.52] },
    excerpt: archives.humboldtBerlin1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. At age 87 in Berlin, Humboldt debates European historiography and philology with fellow critic Varnhagen von Ense.",
    citationId: "plHumboldt",
  });
}

export async function applyS3Enrichments(
  dossiers: Dossier[],
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
  vault: Vault | null = null,
): Promise<void> {
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));

  attachAllMuseums(bySlug, museumById);

  const muziris = bySlug.get("muziris-red-sea-60");
  if (muziris) enrichMuziris(muziris, archives);

  const indianOcean = bySlug.get("indian-ocean-1607");
  if (indianOcean) setTableIfMissing(indianOcean, archives.tables.moreland1607);

  const year1857 = bySlug.get("year-1857");
  if (year1857) enrichYear1857(year1857, archives);

  for (const voiceSpec of VAULT_VOICE_ENRICHMENTS) {
    const dossier = bySlug.get(voiceSpec.slug);
    if (dossier) await attachVaultVoice(dossier, voiceSpec, vault);
  }
}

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
  readonly wikisourceMaxChars?: number;
  readonly wikisourceMinChars?: number;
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
    "conflict",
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
    wikisourceKeyword: "several departments of science",
    wikisourceMaxChars: 700,
    fallbackExcerpt:
      "The learned in times which have passed away, and among nations which have ceased to exist, were constantly employed in writing books on the several departments of science and on the various branches of knowledge, bearing in mind those that were to come after them, and hoping for a reward proportionate to their ability, and trusting that their endeavours would meet with acknowledgment, attention, and remembrance—content as they were even with a small degree of praise; small, if compared with the pains which they had undergone, and the difficulties which they had encountered in revealing the secrets and obscurities of science.",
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
    wikisourceKeyword: "wax more wicked",
    wikisourceMaxChars: 800,
    fallbackExcerpt:
      'All these things shall manifestly appear in them unto all people, and they, day by day, shall wax more wicked and hard-hearted; and when their wickedness and deceits shall be found out, then shall their gifts cease, and then shall they go about their houses hungry, and as mad dogs looking down upon the earth, and drawing in their necks as doves, that they might be satisfied with bread. Then shall the people cry out upon them, "Woe be unto you, ye miserable children of sorrow. The world hath seduced you, the devil hath bridled your mouths; your flesh is frail, and your hearts without savour; your minds have been unsteadfast, and your eyes delighted in much vanity and folly; your dainty bellies desire delicate meats; your feet are swift to run unto mischief."',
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
    wikisourceKeyword: "Afric's muse",
    fallbackExcerpt:
      "Can Afric's muse forgetful prove? Or can such friendship fail to move A tender human heart? Immortal Friendship laurel-crown'd The smiling Graces all surround With ev'ry heav'nly Art.",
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
  // M2.1 Expansion — Africa
  {
    slug: "meroe-kush-25bce",
    voiceId: "v-herodotus-meroe",
    title: "Herodotus — The Histories, Book II (On the Nile Above Elephantine & Meroë)",
    author: "Herodotus of Halicarnassus (tr. George Rawlinson)",
    dateline: "Halicarnassus / Nile Cataracts · c. 440 BCE",
    year: -440,
    origin: ["Meroë (Kush)", [33.749, 16.938]],
    destination: ["Elephantine (Aswan)", [32.889, 24.088]],
    wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 2",
    wikisourceKeyword: "Mero",
    fallbackExcerpt:
      "As one advances beyond Elephantine, the land rises. Hence it is necessary in this part of the river to attach a rope to the boat on each side, as men harness an ox, and so proceed on the journey.",
    editorialContext:
      "Ancient Greek inquiry preserved on Wikisource recording the Nile cataracts and upriver Kushite royal capital at Meroë.",
  },
  {
    slug: "djenne-jeno-niger-delta-1050",
    voiceId: "v-herodotus-west-africa",
    title: "Herodotus — The Histories, Book IV (Carthaginian Voyages Along West Africa)",
    author: "Herodotus of Halicarnassus (tr. George Rawlinson)",
    dateline: "Mediterranean / West African Coast · c. 440 BCE",
    year: -440,
    origin: ["Carthage", [10.323, 36.853]],
    destination: ["West African Coast", [-4.554, 13.906]],
    wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 4",
    wikisourceKeyword: "Carthaginians",
    fallbackExcerpt:
      "Next to these Phoenicians the Carthaginians, according to their own accounts, made the voyage. For Sataspes, son of Teaspes the Achaemenian, did not circumnavigate Libya, though he was sent to do so; but, fearing the length and desolateness of the journey, he turned back and left unaccomplished the task which had been set him by his mother.",
    editorialContext:
      "Early testimony on Phoenician and Carthaginian Atlantic voyages south toward West Africa, long before trans-Saharan gold routes fed Djenné-Jeno.",
  },
  {
    slug: "accra-dakar-independence-1960",
    voiceId: "v-un-decolonization-1960",
    title: "United Nations General Assembly Resolution 1514 — Declaration on Decolonization (1960)",
    author: "United Nations General Assembly (1960 Year of Africa)",
    dateline: "United Nations · 14 December 1960 CE",
    year: 1960,
    origin: ["Accra / Dakar", [-0.187, 5.604]],
    destination: ["New York", [-73.968, 40.749]],
    wikisourceTitle:
      "Declaration on the Granting of Independence to Colonial Countries and Peoples",
    wikisourceKeyword: "Immediate steps",
    fallbackExcerpt:
      "Immediate steps shall be taken, in Trust and Non-Self-Governing Territories or all other territories which have not yet attained independence, to transfer all powers to the peoples of those Territories, without any conditions or reservations, in accordance with their freely expressed will and desire, without any distinction as to race, creed or colour, in order to enable them to enjoy complete independence and freedom.",
    editorialContext:
      "Adopted in December 1960 as seventeen African nations gained independence, declaring unconditional self-determination across colonized territories.",
  },
  // M2.1 Expansion — Americas
  {
    slug: "tahlequah-cherokee-press-1828",
    voiceId: "v-worcester-georgia-1832",
    title: "Chief Justice John Marshall — Worcester v. Georgia on Cherokee Sovereignty (1832)",
    author: "John Marshall (U.S. Supreme Court, 1832)",
    dateline: "Washington, D.C. / New Echota · 1832 CE",
    year: 1832,
    origin: ["New Echota (Georgia)", [-84.909, 34.54]],
    destination: ["Tahlequah", [-94.971, 35.915]],
    wikisourceTitle: "Worcester v. Georgia/Opinion of the Court",
    wikisourceKeyword: "is a distinct community",
    fallbackExcerpt:
      "The Cherokee nation, then, is a distinct community occupying its own territory, with boundaries accurately described, in which the laws of Georgia can have no force, and which the citizens of Georgia have no right to enter, but with the assent of the Cherokees themselves, or in conformity with treaties, and with the acts of congress.",
    editorialContext:
      "Public-domain 1832 Supreme Court opinion affirming Cherokee territorial sovereignty during the New Echota press and bilingual constitutional era.",
  },
  {
    slug: "bretton-woods-1945",
    voiceId: "v-keynes-peace-1919",
    title: "John Maynard Keynes — The Economic Consequences of the Peace, Chapter I (1919)",
    author: "John Maynard Keynes",
    dateline: "Cambridge / Paris · 1919 CE",
    year: 1919,
    origin: ["Cambridge", [0.122, 52.205]],
    destination: ["Bretton Woods, New Hampshire", [-71.441, 44.258]],
    wikisourceTitle: "The Economic Consequences of the Peace/Chapter 1",
    fallbackExcerpt:
      "The power to become indifferent to the fate of others, when one's own sphere is secure, was broken by the economic integration of the modern world.",
    editorialContext:
      "Keynes's 1919 warning on interwar monetary collapse directly animated his 1944 Bretton Woods architecture for multilateral currency stability.",
  },
  {
    slug: "space-age-apollo-1969",
    voiceId: "v-jfk-moon-1962",
    title: "John F. Kennedy — Address at Rice University on the Nation's Space Effort (1962)",
    author: "John F. Kennedy",
    dateline: "Houston, Texas · 12 September 1962 CE",
    year: 1962,
    origin: ["Houston, Texas", [-95.402, 29.717]],
    destination: ["Kennedy Space Center, Florida", [-80.604, 28.573]],
    wikisourceTitle: "We choose to go to the moon",
    wikisourceKeyword: "We choose to go to the moon",
    fallbackExcerpt:
      "We choose to go to the moon. We choose to go to the moon in this decade and do the other things, not because they are easy, but because they are hard, because that goal will serve to organize and measure the best of our energies and skills, because that challenge is one that we are willing to accept, one we are unwilling to postpone, and one which we intend to win.",
    editorialContext:
      "Public-domain 1962 U.S. federal address launching the lunar mobilization that culminated in Apollo 11 seven years later.",
  },
  // M2.1 Expansion — Central Asia & Steppe
  {
    slug: "pazyryk-scythian-steppe-350bce",
    voiceId: "v-tomyris-herodotus",
    title: "Herodotus — The Histories, Book I (Queen Tomyris of the Massagetae)",
    author: "Herodotus of Halicarnassus (tr. George Rawlinson)",
    dateline: "Steppe Frontier (Jaxartes / Oxus) · c. 530 BCE",
    year: -530,
    origin: ["Massagetae Steppe", [63.5, 43.0]],
    wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 1",
    wikisourceKeyword: "Tomyris sent a herald",
    wikisourceMaxChars: 850,
    fallbackExcerpt:
      '206. While the Persian leader was occupied in these labours, Tomyris sent a herald to him, who said, "King of the Medes, cease to press this enterprise, for thou canst not know if what thou art doing will be of real advantage to thee. Be content to rule in peace thy own kingdom, and bear to see us reign over the countries that are ours to govern. As, however, I know thou wilt not choose to hearken to this counsel, since there is nothing thou less desirest than peace and quietness, come now, if thou art so mightily desirous of meeting the Massagetae in arms, leave thy useless toil of bridge-making; let us retire three days\' march from the river bank, and do thou come across with thy soldiers; or, if thou likest better to give us battle on thy side the stream, retire thyself an equal distance."',
    editorialContext:
      "Classical testimony on Saka-Massagetae sovereign Queen Tomyris defending nomadic steppe autonomy against Achaemenid expansion.",
  },
  {
    slug: "khotan-turfan-oasis-400",
    voiceId: "v-han-wenti-xiongnu",
    title: "Emperor Wen of Han — Imperial Letter to the Xiongnu Chanyu (162 BCE)",
    author: "Emperor Wen of Han (tr. Herbert A. Giles, 1922)",
    dateline: "Chang'an / Steppe Frontier · 162 BCE",
    year: -162,
    origin: ["Chang'an", [108.94, 34.34]],
    destination: ["Khotan & Steppe Oasis", [79.92, 37.11]],
    wikisourceTitle: "Gems of Chinese Literature/Wên Ti-To the Captain of the Huns",
    fallbackExcerpt:
      "The first Emperor of this dynasty adopted the following policy: All to the north of the Long Wall, comprising the nations of the bow and arrow, to be subject to the Shen-yü; all within the Long Wall, namely, the families of the hat and girdle, to be subject to the House of Han.",
    editorialContext:
      "Public-domain 1922 translation on Wikisource of Han Emperor Wen's diplomatic letter establishing steppe-oasis peace alongside nomadic Xiongnu power.",
  },
  {
    slug: "khotan-turfan-oasis-400",
    voiceId: "v-faxian-khotan",
    title: "Faxian — A Record of Buddhistic Kingdoms (Departure Across the Taklamakan, 399 CE)",
    author: "Faxian (tr. Herbert A. Giles, 1877)",
    dateline: "Chang'an toward Khotan · 399 CE",
    year: 399,
    origin: ["Chang'an", [108.94, 34.34]],
    destination: ["Khotan", [79.92, 37.11]],
    wikisourceTitle: "Record of the Buddhistic Kingdoms",
    wikisourceKeyword: "Formerly, when Fa Hsien",
    fallbackExcerpt:
      "Formerly, when Fa Hsien was at Ch'ang-an, he was distressed at the imperfect state of the Disciplines; and, subsequently, in the second year of the Hung Shih period, he started with Hui Ching, Tao Chêng, Hui Ying, Hui Wei, and others, to go to India in search of the Rules.",
    editorialContext:
      "Eyewitness Chinese pilgrim narrative preserved on Wikisource tracing Faxian's 399 CE crossing of the Tarim Basin oases toward Khotan and India.",
  },
  {
    slug: "silk-road-dunhuang-400",
    voiceId: "v-faxian-gaya",
    title: "Faxian — Journey to Gayâ & Buddhist Manuscript Towns (tr. Herbert A. Giles)",
    author: "Faxian (tr. Herbert A. Giles, 1884)",
    dateline: "Dunhuang–Magadha Corridor · c. 405 CE",
    year: 405,
    origin: ["Dunhuang", [94.66, 40.14]],
    destination: ["Bodh Gaya", [84.99, 24.7]],
    wikisourceTitle: "Gems of Chinese Literature/Fa Hsien-Gayâ",
    fallbackExcerpt:
      "From this point going west four yôjanas, the pilgrims arrived at the city of Gayâ, also a complete waste within its walls.",
    editorialContext:
      "Translated fragment of Faxian's overland pilgrimage linking Dunhuang's manuscript caves with Indian monastic centers.",
  },
  {
    slug: "samanid-bukhara-950",
    voiceId: "v-firdausi-shahnameh",
    title: "Firdausi — The Sháh Námeh (Conflicts of Iran and Turan, tr. James Atkinson)",
    author: "Abul-Qasim Firdausi (tr. James Atkinson, 1832)",
    dateline: "Khorasan & Transoxiana (Samanid Literary Revival) · c. 995 CE",
    year: 995,
    origin: ["Bukhara / Tus", [64.42, 39.77]],
    wikisourceTitle: "Persian Literature/Volume 1/The Sháh Námeh/Afrásiyáb",
    fallbackExcerpt:
      "It has already been said that Shimasás and Khazerván were sent by Afrásiyáb with thirty thousand men against Kábul and Zábul, and when Zál heard of this movement he forthwith united with Mihráb the chief of Kábul, and having first collected a large army in Sístán, had a conflict with the two Tartar generals.",
    editorialContext:
      "Classical New Persian epic begun under Samanid patronage in Bukhara and Khorasan, weaving Central Asian Turan and Iranian memory.",
  },
  {
    slug: "merv-khayyam-observatory-1118",
    voiceId: "v-omar-khayyam-rubaiyat",
    title: "Omar Khayyam — The Rubaiyat (Quatrains I–III, tr. Edward FitzGerald)",
    author: "Omar Khayyam (tr. Edward FitzGerald, 1889)",
    dateline: "Nishapur / Merv · c. 1100 CE",
    year: 1100,
    origin: ["Merv", [62.19, 37.66]],
    wikisourceTitle: "The Rubaiyat of Omar Khayyam/Fifth Edition",
    fallbackExcerpt:
      "Wake! For the Sun, who scatter'd into flight The Stars before him from the Field of Night, Drives Night along with them from Heav'n, and strikes The Sultan's Turret with a Shaft of Light.",
    editorialContext:
      "Astronomer-mathematician Omar Khayyam directed Seljuk calendar and cubic-equation work at Isfahan and Merv while composing Persian quatrains.",
  },
  {
    slug: "herat-nishapur-khorasan-1480",
    voiceId: "v-rumi-masnavi",
    title: "Jalal al-Din Rumi — Masnavi-i Ma'navi, Book I (tr. E. H. Whinfield, 1887)",
    author: "Jalal al-Din Rumi (tr. E. H. Whinfield, 1887)",
    dateline: "Balkh–Khorasan Literary Tradition · c. 1265 CE",
    year: 1265,
    origin: ["Herat / Balkh", [62.2, 34.35]],
    wikisourceTitle: "Masnavi I Ma'navi/Book I",
    wikisourceKeyword: "Chinese and the Greeks",
    fallbackExcerpt:
      "The Chinese and the Greeks disputed before the Sultan which of them were the better painters; and, in order to settle the dispute, the Sultan allotted to each a house to be painted by them. The Chinese procured all kinds of paints, and coloured their house in the most elaborate way. The Greeks, on the other hand, used no colours at all, but contented themselves with cleansing the walls of their house from all filth, and burnishing them till they were as clear and bright as the heavens.",
    editorialContext:
      "Khorasan-born Sufi verse tradition venerated and glossed by Jami and Nava'i in 15th-century Timurid Herat.",
  },
  // M2.1 Expansion — East Asia
  {
    slug: "heian-kyoto-1008",
    voiceId: "v-murasaki-shikibu-diary",
    title: "Murasaki Shikibu — Diary of Murasaki Shikibu at the Heian Court (c. 1008 CE)",
    author: "Murasaki Shikibu (tr. Annie Shepley Omori & Kochi Doi, 1920)",
    dateline: "Heian-kyō (Kyoto) · c. 1008 CE",
    year: 1008,
    origin: ["Heian-kyō (Kyoto)", [135.768, 35.012]],
    wikisourceTitle: "Diaries of Court Ladies of Old Japan/2",
    fallbackExcerpt:
      "As the autumn season approaches the Tsuchimikado becomes inexpressibly smile-giving. The tree-tops near the pond, the bushes near the stream, are dyed in varied tints which grow deeper in the mellow light of evening.",
    editorialContext:
      "Public-domain 1920 translation on Wikisource of Heian court novelist Murasaki Shikibu observing seasonal aesthetics and court ceremony in Kyoto.",
  },
  {
    slug: "heian-kyoto-1008",
    voiceId: "v-izumi-shikibu-diary",
    title: "Izumi Shikibu — Diary of Izumi Shikibu (c. 1004 CE)",
    author: "Izumi Shikibu (tr. Annie Shepley Omori & Kochi Doi, 1920)",
    dateline: "Heian-kyō (Kyoto) · c. 1004 CE",
    year: 1004,
    origin: ["Heian-kyō (Kyoto)", [135.768, 35.012]],
    wikisourceTitle: "Diaries of Court Ladies of Old Japan/3",
    fallbackExcerpt:
      "Many months had passed in lamenting the World, more shadowy than a dream. Already the tenth day of the Deutzia month was over.",
    editorialContext:
      "Classical Heian waka diary by poet Izumi Shikibu, highlighting women's vernacular kana prose and poetry in 11th-century Kyoto.",
  },
  {
    slug: "kaifeng-song-1080",
    voiceId: "v-shen-kuo-essentials",
    title: "Shen Kuo — Dream Pool Essays on Spirit and Form (tr. Herbert A. Giles)",
    author: "Shen Kuo (tr. Herbert A. Giles, 1922)",
    dateline: "Northern Song Kaifeng / Zhenjiang · c. 1088 CE",
    year: 1088,
    origin: ["Kaifeng", [114.307, 34.797]],
    wikisourceTitle: "Gems of Chinese Literature/Shên Kua-Essentials",
    fallbackExcerpt:
      "In calligraphy and painting, soul is more important than form. Most of the good people who look at pictures can point out some slight defect in the shape or colour, but few can discern the inner spirit.",
    editorialContext:
      "Northern Song polymath Shen Kuo wrote on magnetism, movable type, topography, and painting aesthetics while serving the Kaifeng court.",
  },
  {
    slug: "hangzhou-song-printing-1200",
    voiceId: "v-su-shi-red-wall",
    title: "Su Shi (Su Dongpo) — The Red Wall: Autumn (1082 CE, tr. Herbert A. Giles)",
    author: "Su Shi (Su Dongpo) (tr. Herbert A. Giles, 1922)",
    dateline: "Yangtze / Hangzhou Literary Circle · 1082 CE",
    year: 1082,
    origin: ["Hangzhou", [120.155, 30.274]],
    wikisourceTitle: "Gems of Chinese Literature/Su Tung-P‘o-The Red Wall: Autumn",
    fallbackExcerpt:
      "In the same year, when the tenth moon was full, I went again to the Red Wall. Two friends accompanied me; and as we crossed the hill, the landscape shimmered under the frost.",
    editorialContext:
      "Su Shi served twice as prefect of Hangzhou, engineering West Lake's causeway while shaping Song literati prose and print culture.",
  },
  {
    slug: "hangzhou-song-printing-1200",
    voiceId: "v-bai-juyi-hangchow",
    title: "Bai Juyi — Good-Bye to the People of Hangchow (824 CE, tr. Arthur Waley)",
    author: "Bai Juyi (tr. Arthur Waley, 1919)",
    dateline: "Hangzhou · 824 CE",
    year: 824,
    origin: ["Hangzhou", [120.155, 30.274]],
    wikisourceTitle: "More Translations from the Chinese/Good-Bye to the People of Hangchow",
    fallbackExcerpt:
      "Elders and officers line the returning road; Wine and soup load the parting table. I have not ruled you with the wisdom of Shao Kung; What is the reason your tears should fall so fast?",
    editorialContext:
      "Translated by Arthur Waley in 1919; Bai Juyi's Hangzhou waterworks and embankment poem remained foundational civic memory into the Southern Song.",
  },
  {
    slug: "changan-sogdiana-750",
    voiceId: "v-han-yu-crocodile",
    title: "Han Yu — Proclamation to the Crocodile of Chaozhou (819 CE, tr. Herbert A. Giles)",
    author: "Han Yu (tr. Herbert A. Giles, 1922)",
    dateline: "Chang'an / Chaozhou · 819 CE",
    year: 819,
    origin: ["Chang'an", [108.94, 34.34]],
    wikisourceTitle: "Gems of Chinese Literature/Han Wên-Kung-Crocodile of Ch‘ao-chou",
    fallbackExcerpt:
      "On a certain date, I, Han Yü, Governor of Ch‘ao-chou, gave orders that a goat and a pig should be thrown into the river as prey for the crocodile, together with the following notification.",
    editorialContext:
      "Tang classical prose monument by Chang'an scholar-official Han Yu, illustrating Tang administrative rhetoric and literary revival.",
  },
  {
    slug: "ryukyu-ming-1453",
    voiceId: "v-fang-xiaoru-ming",
    title: "Fang Xiaoru — On Statecraft and the Unexpected (Early Ming, tr. H. A. Giles)",
    author: "Fang Xiaoru (tr. Herbert A. Giles, 1922)",
    dateline: "Nanjing / Ming Court · c. 1398 CE",
    year: 1398,
    origin: ["Nanjing", [118.797, 32.06]],
    destination: ["Shuri (Ryukyu)", [127.719, 26.217]],
    wikisourceTitle: "Gems of Chinese Literature/Fang Hsiao-ju-It is always the Unexpected",
    fallbackExcerpt:
      "Statesmen who forecast the destinies of an empire oft-times concentrate their genius upon the difficult, and neglect the easy. They provide against obvious dangers, and overlook the unexpected.",
    editorialContext:
      "Early Ming political prose illuminating the Nanjing-Beijing tributary world within which Ryukyu built its 15th-century maritime network.",
  },
  {
    slug: "deng-shenzhen-globalization-1980",
    voiceId: "v-deng-xiaoping-1974",
    title: "Deng Xiaoping — Memorandum of Conversation in Beijing (November 25, 1974)",
    author: "Deng Xiaoping (U.S. Department of State Declassified Record)",
    dateline: "Beijing · 25 November 1974 CE",
    year: 1974,
    origin: ["Beijing", [116.407, 39.904]],
    destination: ["Shenzhen", [114.058, 22.543]],
    wikisourceTitle:
      "Secretary Kissinger's Talks in China, November 1974/Teng-Ch'iao-HAK Memcon Nov 25",
    wikisourceKeyword: "relations between our two nations",
    wikisourceMinChars: 120,
    fallbackExcerpt:
      "Teng: People are saying in the world that now relations between our two nations are chilling a bit. This is the seventh visit of the Doctor and this can be taken as the third exchange of views between our nations this year. So this opinion circulating in some places cannot be taken as accurate.",
    editorialContext:
      "Public-domain U.S. diplomatic record capturing Deng Xiaoping's 1974 strategic diplomacy shortly before launching the 1978–1980 Shenzhen reforms.",
  },
  // M2.1 Expansion — Europe
  {
    slug: "athens-persia-480bce",
    voiceId: "v-sappho-aphrodite",
    title: "Sappho of Lesbos — Hymn to Aphrodite (c. 600 BCE, tr. Henry Thornton Wharton)",
    author: "Sappho of Lesbos (tr. H. T. Wharton, 1885)",
    dateline: "Mytilene, Lesbos · c. 600 BCE",
    year: -600,
    origin: ["Lesbos", [26.555, 39.11]],
    destination: ["Athens", [23.727, 37.984]],
    wikisourceTitle: "The Poems of Sappho/Chapter 3",
    fallbackExcerpt:
      "Immortal Aphrodite of the shimmering throne, daughter of Zeus, weaver of wiles, I pray thee crush not my spirit with anguish and distress, O Queen, but come hither if ever before thou didst hear my voice afar.",
    editorialContext:
      "Archaic Aegean lyric verse by Sappho of Lesbos, preserved in classical Greek literary memory across Athens and the eastern Mediterranean.",
  },
  {
    slug: "palermo-toledo-translations-1150",
    voiceId: "v-christine-de-pizan",
    title: "Christine de Pizan — The Book of the Duke of True Lovers (c. 1400 CE)",
    author: "Christine de Pizan (tr. Alice Kemp-Welch, 1908)",
    dateline: "Paris (Venetian-born French Scholar) · c. 1400 CE",
    year: 1400,
    origin: ["Venice / Paris", [2.352, 48.857]],
    destination: ["Toledo", [-4.027, 39.863]],
    wikisourceTitle: "The Book of the Duke of True Lovers/The Duke of True Lovers",
    fallbackExcerpt:
      "Although I had no wish to undertake this work, yet the command of one whom I could not refuse moved me to compose in rhyme and prose the story of a noble youth.",
    editorialContext:
      "Public-domain 1908 translation on Wikisource of Christine de Pizan, heir to the medieval Romance vernacular and philosophical translations.",
  },
  {
    slug: "carthage-etruria-iberians-500bce",
    voiceId: "v-herodotus-tyrrhenia",
    title: "Herodotus — The Histories, Book I (On Tyrrhenia and Pelasgian Speech)",
    author: "Herodotus of Halicarnassus (tr. George Rawlinson)",
    dateline: "Halicarnassus / Tyrrhenian Sea · c. 440 BCE",
    year: -440,
    origin: ["Etruria (Tyrrhenia)", [11.9, 42.3]],
    wikisourceTitle: "The History of Herodotus (Rawlinson)/Book 1",
    wikisourceKeyword: "Tyrrhen",
    wikisourceMaxChars: 700,
    fallbackExcerpt:
      "57. What the language of the Pelasgi was I cannot say with any certainty. If, however, we may form a conjecture from the tongue spoken by the Pelasgi of the present day—those, for instance, who live at Creston above the Tyrrhenians, who formerly dwelt in the district named Thessaliotis, and were neighbours of the people now called the Dorians—or those again who founded Placia and Scylace upon the Hellespont, who had previously dwelt for some time with the Athenians—or those, in short, of any other of the cities which have dropped the name but are in fact Pelasgian; if, I say, we are to form a conjecture from any of these, we must pronounce that the Pelasgi spoke a barbarous language.",
    editorialContext:
      "Classical Greek account of Tyrrhenian (Etruscan) linguistic and maritime networks across the western Mediterranean.",
  },
  {
    slug: "florence-venice-anatomy-1510",
    voiceId: "v-leonardo-notebooks",
    title: "Leonardo da Vinci — Notebooks on Anatomy, Optics & Proportion (c. 1500 CE)",
    author: "Leonardo da Vinci (tr. Jean Paul Richter, 1883)",
    dateline: "Florence / Milan · c. 1500 CE",
    year: 1500,
    origin: ["Florence", [11.255, 43.77]],
    wikisourceTitle: "The Notebooks of Leonardo Da Vinci/XIV",
    wikisourceKeyword: "cosmography of this lesser world",
    fallbackExcerpt:
      "Thus, in twelve entire figures, you will have set before you the cosmography of this lesser world on the same plan as, before me, was adopted by Ptolemy in his cosmography; and so I will afterwards divide them into limbs as he divided the whole world into provinces; then I will speak of the function of each part in every direction, putting before your eyes a description of the whole form and substance of man, as regards his movements from place to place, by means of his different parts.",
    editorialContext:
      "Leonardo's firsthand anatomical and optical notebook observations from Florence and Milan, contemporary with Aldine print and Paduan botany.",
  },
  {
    slug: "galileo-scientific-revolution-1610",
    voiceId: "v-galileo-two-sciences",
    title: "Galileo Galilei — Dialogues Concerning Two New Sciences, Third Day (1638 CE)",
    author: "Galileo Galilei (tr. Henry Crew & Alfonso de Salvio, 1914)",
    dateline: "Arcetri / Florence · 1638 CE",
    year: 1638,
    origin: ["Padua / Florence", [11.877, 45.406]],
    wikisourceTitle: "Dialogues Concerning Two New Sciences/Third Day",
    fallbackExcerpt:
      "My purpose is to set forth a very new science dealing with a very ancient subject. There is, in nature, perhaps nothing older than motion, concerning which the books written by philosophers are neither few nor small.",
    editorialContext:
      "Galileo's foundational kinematics treatise establishing mathematical laws of falling bodies and uniform acceleration.",
  },
  {
    slug: "galileo-scientific-revolution-1610",
    voiceId: "v-cavendish-blazing-world",
    title: "Margaret Cavendish — The Description of a New World, Called the Blazing-World (1666)",
    author: "Margaret Cavendish",
    dateline: "Welbeck / London · 1666 CE",
    year: 1666,
    origin: ["London", [-0.128, 51.507]],
    wikisourceTitle: "The Description of a New World, Called the Blazing-World",
    wikisourceKeyword: "Microscope appear",
    fallbackExcerpt:
      "Lastly, They shewed the Empress a Flea, and a Lowse; which Creatures through the Microscope appear’d so terrible to her sight, that they had almost put her into a swoon; the description of all their parts would be very tedious to relate, and therefore I’le forbear it at this present.",
    editorialContext:
      "Natural philosopher Margaret Cavendish published this 1666 philosophical fiction alongside her experimental critiques of Royal Society microscopy.",
  },
  {
    slug: "manchester-steam-1785",
    voiceId: "v-adam-smith-1776",
    title: "Adam Smith — The Wealth of Nations, Book I, Chapter I (Division of Labour, 1776)",
    author: "Adam Smith",
    dateline: "Kirkcaldy / London · 1776 CE",
    year: 1776,
    origin: ["Glasgow / London", [-4.252, 55.864]],
    destination: ["Manchester", [-2.243, 53.481]],
    wikisourceTitle: "The Wealth of Nations/Book I/Chapter 1",
    fallbackExcerpt:
      "The greatest improvement in the productive powers of labour, and the greater part of the skill, dexterity, and judgment with which it is any where directed, or applied, seem to have been the effects of the division of labour.",
    editorialContext:
      "Written beside James Watt's Glasgow workshop, analyzing mechanized pin-making and specialized factory labor at the dawn of British industrialization.",
  },
  {
    slug: "manchester-steam-1785",
    voiceId: "v-wollstonecraft-nordic-1795",
    title: "Mary Wollstonecraft — Letters Written in Sweden, Norway, and Denmark (1795)",
    author: "Mary Wollstonecraft",
    dateline: "Gothenburg / London · 1795 CE",
    year: 1795,
    origin: ["Gothenburg", [11.975, 57.709]],
    destination: ["London", [-0.128, 51.507]],
    wikisourceTitle:
      "Letters Written during a Short Residence in Sweden, Norway, and Denmark/Letter II",
    wikisourceKeyword: "rich commercial houses",
    fallbackExcerpt:
      "There are several rich commercial houses--Scotch, French, and Swedish; but the Scotch, I believe, have been the most successful. The commerce and commission business with France since the war has been very lucrative, and enriched the merchants I am afraid at the expense of the other inhabitants, by raising the price of the necessaries of life.",
    editorialContext:
      "Mary Wollstonecraft's 1795–1796 travel letters examine maritime trade, timber extraction, and working communities across northern Europe.",
  },
  {
    slug: "darwin-pasteur-science-1859",
    voiceId: "v-darwin-origin-1859",
    title: "Charles Darwin — On the Origin of Species, Chapter I (Variation Under Domestication)",
    author: "Charles Darwin",
    dateline: "Down House, Kent · 1859 CE",
    year: 1859,
    origin: ["Down House, Kent", [0.052, 51.331]],
    wikisourceTitle: "On the Origin of Species (1859)/Chapter I",
    fallbackExcerpt:
      "When we look to the individuals of the same variety or sub-variety of our older cultivated plants and animals, one of the first points which strikes us, is, that they generally differ much more from each other, than do the individuals of any one species or variety in a state of nature.",
    editorialContext:
      "Opening chapter of Darwin's 1859 evolutionary synthesis, drawing directly on breeders, orchardists, and global natural-history correspondence.",
  },
  {
    slug: "darwin-pasteur-science-1859",
    voiceId: "v-somerville-solar-1826",
    title: "Mary Somerville — On the Magnetizing Power of the More Refrangible Solar Rays (1826)",
    author: "Mary Somerville",
    dateline: "London (Philosophical Transactions of the Royal Society) · 1826 CE",
    year: 1826,
    origin: ["London", [-0.128, 51.507]],
    wikisourceTitle:
      "Philosophical Transactions/Volume 116/On the Magnetizing Power of the More Refrangible Solar Rays",
    fallbackExcerpt:
      "In the year 1813, Professor Morichini of Rome discovered that steel, exposed to the violet rays of the solar spectrum, becomes magnetic. His experiments were repeated by several philosophers, with varying success.",
    editorialContext:
      "Experimental paper by mathematician Mary Somerville published in the 1826 Philosophical Transactions, bridging optics, electromagnetism, and 19th-century physics.",
  },
  {
    slug: "world-war-one-1914",
    voiceId: "v-wilfred-owen-1917",
    title: "Wilfred Owen — Dulce et Decorum est (1917)",
    author: "Wilfred Owen",
    dateline: "Western Front / Craiglockhart · 1917 CE",
    year: 1917,
    origin: ["Western Front, Flanders", [2.885, 50.851]],
    wikisourceTitle: "Poems by Wilfred Owen/Dulce et Decorum est",
    fallbackExcerpt:
      "Bent double, like old beggars under sacks, Knock-kneed, coughing like hags, we cursed through sludge, Till on the haunting flares we turned our backs And towards our distant rest began to trudge.",
    editorialContext:
      "Written from the trenches and war hospital in 1917, dismantling romanticized imperial propaganda with chemical-warfare testimony.",
  },
  {
    slug: "world-war-one-1914",
    voiceId: "v-rosa-luxemburg-1915",
    title: "Rosa Luxemburg — The Junius Pamphlet: The Crisis in the German Social-Democracy (1915)",
    author: "Rosa Luxemburg",
    dateline: "Berlin (Barnimstrasse Prison) · 1915 CE",
    year: 1915,
    origin: ["Berlin", [13.405, 52.52]],
    wikisourceTitle: "The Crisis in the German Social-Democracy/Chapter 1",
    fallbackExcerpt:
      "The scene has thoroughly changed. The six weeks' march to Paris has become a world drama. Mass murder has become a monotonous task, and yet the final solution has not come one step nearer.",
    editorialContext:
      "Written inside a Berlin prison in 1915 by political economist Rosa Luxemburg, indicting European war mobilization and imperial slaughter.",
  },
  {
    slug: "gottingen-paris-symmetry-1918",
    voiceId: "v-marie-curie-1923",
    title: "Marie Skłodowska-Curie — Pierre Curie, Chapter V (Discovery of Polonium & Radium)",
    author: "Marie Skłodowska-Curie (tr. Charlotte & Vernon Kellogg, 1923)",
    dateline: "Paris (Rue Lhomond Laboratory) · 1898 / 1923 CE",
    year: 1923,
    origin: ["Paris", [2.345, 48.842]],
    destination: ["Göttingen", [9.935, 51.533]],
    wikisourceTitle: "Pierre Curie/Chapter 5",
    fallbackExcerpt:
      "I have already said that in 1897 Pierre Curie was occupied with an investigation on the growth of crystals. I myself had finished, by the beginning of that year, a study on the magnetization of tempered steels.",
    editorialContext:
      "Marie Skłodowska-Curie's firsthand memoir of isolating radioactive elements in Paris while theoretical symmetry reshaped Göttingen and modern physics.",
  },
  {
    slug: "einstein-quantum-1927",
    voiceId: "v-marie-curie-radium-1921",
    title: "Marie Skłodowska-Curie — The Discovery of Radium (Vassar College Address, 1921)",
    author: "Marie Skłodowska-Curie",
    dateline: "Poughkeepsie / Paris · 14 May 1921 CE",
    year: 1921,
    origin: ["Paris", [2.345, 48.842]],
    wikisourceTitle: "The Discovery of Radium",
    wikisourceKeyword: "early work about radium",
    fallbackExcerpt:
      "I could tell you many things about radium and radioactivity and it would take a long time. But as we can not do that, I shall only give you a short account of my early work about radium. Radium is no more a baby, it is more than twenty years old, but the conditions of the discovery were somewhat peculiar, and so it is always of interest to remember them and to explain them.",
    editorialContext:
      "Marie Curie's 1921 lecture explaining how the discovery of spontaneous atomic radiation launched early 20th-century quantum and nuclear science.",
  },
  {
    slug: "world-war-two-1942",
    voiceId: "v-udhr-roosevelt-1948",
    title: "Eleanor Roosevelt & UN Commission — Universal Declaration of Human Rights (1948)",
    author: "Eleanor Roosevelt (Chair, UN Human Rights Drafting Committee)",
    dateline: "Palais de Chaillot, Paris · 10 December 1948 CE",
    year: 1948,
    origin: ["Paris", [2.288, 48.862]],
    destination: ["New York", [-73.968, 40.749]],
    wikisourceTitle: "Universal Declaration of Human Rights",
    wikisourceKeyword: "All human beings",
    fallbackExcerpt:
      "All human beings are born free and equal in dignity and rights. They are endowed with reason and conscience and should act towards one another in a spirit of brotherhood.",
    editorialContext:
      "Drafted after World War II and the Holocaust by the UN Commission chaired by Eleanor Roosevelt, codifying universal post-war rights.",
  },
  // M2.1 Expansion — South Asia
  {
    slug: "taxila-gandhara-300bce",
    voiceId: "v-plutarch-taxiles",
    title: "Plutarch — Life of Alexander (On King Taxiles & Gandhara, tr. John Dryden / Clough)",
    author: "Plutarch (tr. Arthur Hugh Clough, 1859)",
    dateline: "Chaeronea (recounting 326 BCE Taxila) · c. 100 CE",
    year: 100,
    origin: ["Taxila (Gandhara)", [72.839, 33.746]],
    wikisourceTitle: "Plutarch's Lives (Clough)/Life of Alexander",
    wikisourceKeyword: "Taxiles",
    fallbackExcerpt:
      "The extent of king Taxiles's dominions in India was thought to be as large as Egypt, abounding in good pastures, and producing beautiful fruits.",
    editorialContext:
      "Public-domain translation on Wikisource preserving the 326 BCE diplomatic encounter between Ambhi (Taxiles) of Taxila and Alexander of Macedon.",
  },
  {
    slug: "ellora-rashtrakuta-deccan-780",
    voiceId: "v-gita-arnold-ch2",
    title: "Bhagavad Gita — Chapter II (The Song Celestial, tr. Edwin Arnold, 1885)",
    author: "Vyasa (tr. Edwin Arnold, 1885)",
    dateline: "Classical Sanskrit Tradition · tr. 1885 CE",
    year: 1885,
    origin: ["Ellora / Deccan", [75.179, 20.026]],
    wikisourceTitle: "The Bhagavad Gita (Arnold translation)/Chapter 2",
    fallbackExcerpt:
      "Never the spirit was born; the spirit shall cease to be never; Never was time it was not; End and Beginning are dreams!",
    editorialContext:
      "Classical Sanskrit philosophical verse central to Brahmanical rock-cut iconography carved alongside Buddhist and Jain sanctuaries at Ellora.",
  },
  {
    slug: "india-partition-1947",
    voiceId: "v-gandhi-hind-swaraj",
    title: "M. K. Gandhi — Hind Swaraj, or Indian Home Rule (1909 / 1938 ed.)",
    author: "Mahatma Gandhi",
    dateline: "SS Kildonan Castle / Sabarmati · 1909 CE",
    year: 1909,
    origin: ["Ahmedabad / Delhi", [72.571, 23.023]],
    wikisourceTitle: "Hind Swaraj (1938 edition)",
    wikisourceKeyword: "Passive resistance is a method of securing rights",
    wikisourceMaxChars: 550,
    fallbackExcerpt:
      "Editor: Passive resistance is a method of securing rights by personal suffering; it is the reverse of resistance by arms. When I refuse to do a thing that is repugnant to my conscience, I use soul-force. For instance, the Government of the day has passed a law which is applicable to me. I do not like it. If by using violence I force the Government to repeal the law. I am employing what may be termed body-force. If I do not obey the law and accept the penalty for its breach, I use soul-force. It involves sacrifice of self.",
    editorialContext:
      "Gandhi's 1909 manifesto articulating nonviolent swaraj and pluralist Indian nationhood prior to the 1947 independence crisis.",
  },
  // M2.1 Expansion — Southeast Asia & Oceania
  {
    slug: "borobudur-sailendra-java-800",
    voiceId: "v-scidmore-java-1897",
    title: "Eliza Ruhamah Scidmore — Java, the Garden of the East: In 'Java Major' (1897)",
    author: "Eliza Ruhamah Scidmore",
    dateline: "Batavia / Central Java · 1897 CE",
    year: 1897,
    origin: ["Borobudur, Central Java", [110.204, -7.608]],
    wikisourceTitle: 'Java, the Garden of the East/In "Java Major"',
    fallbackExcerpt:
      "In the earliest morning a clean white lighthouse on an islet was seen ahead, and as the sun rose, bluish mountains came up from the sea, grew in height and distinctness, and became green and purple.",
    editorialContext:
      "19th-century geographer Eliza Scidmore's maritime arrival account leading to her architectural survey of Central Java's Borobudur and Prambanan.",
  },
  {
    slug: "bandung-decolonization-1955",
    voiceId: "v-kartini-1899",
    title: "Raden Adjeng Kartini — Letters of a Javanese Princess, Chapter I (1899 CE)",
    author: "Raden Adjeng Kartini (tr. Agnes Louise Symmers, 1920)",
    dateline: "Jepara, Java · 25 May 1899 CE",
    year: 1899,
    origin: ["Jepara / Java", [110.678, -6.588]],
    destination: ["Bandung", [107.619, -6.917]],
    wikisourceTitle: "Letters of a Javanese princess/Chapter 1",
    fallbackExcerpt:
      "I have longed to make the acquaintance of a 'modern girl,' that proud, independent girl who has all my sympathy! She who, happy and self-reliant, is stepping lightly through life, full of enthusiasm and warm feeling.",
    editorialContext:
      "Javanese education pioneer Raden Adjeng Kartini's 1899 letter challenging colonial and feudal constraints decades before Indonesia's 1945–1955 independence era.",
  },
  {
    slug: "srivijaya-chola-1025",
    voiceId: "v-faxian-srivijaya-sea",
    title: "Faxian — A Storm at Sea Between Sri Lanka and Java (414 CE, tr. H. A. Giles)",
    author: "Faxian (tr. Herbert A. Giles, 1922)",
    dateline: "Sri Lanka → Sumatra / Java Sea · 414 CE",
    year: 414,
    origin: ["Palembang (Sumatra Strait)", [104.775, -2.976]],
    destination: ["Nagapattinam", [79.845, 10.766]],
    wikisourceTitle: "Gems of Chinese Literature/Fa Hsien-A storm at Sea",
    fallbackExcerpt:
      "I remained in Ceylon for two years, and after a prolonged search I obtained copies of several important sacred books, not to be found in China. Having secured these in the original Sanskrit, I took passage on board a large merchantman, on which there were over two hundred souls.",
    editorialContext:
      "Eyewitness account of the monsoon sea lanes through Sumatra and the Malacca Strait linking Sri Lanka, South India, and China.",
  },
  {
    slug: "tambora-1815",
    voiceId: "v-mary-shelley-1818",
    title: "Mary Shelley — Frankenstein (1818 First Edition), Volume I, Letter I",
    author: "Mary Shelley",
    dateline: "Lake Geneva / London · 1816–1818 CE",
    year: 1818,
    origin: ["Lake Geneva", [6.143, 46.204]],
    destination: ["Mount Tambora (Sumbawa)", [117.991, -8.248]],
    wikisourceTitle:
      "Frankenstein, or the Modern Prometheus (First Edition, 1818)/Volume 1/Letter 1",
    fallbackExcerpt:
      "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.",
    editorialContext:
      "Conceived indoors during the volcanic storms of 1816's Year Without a Summer triggered by Mount Tambora's 1815 eruption in Indonesia.",
  },
  {
    slug: "anz-florey-blackburn-1940",
    voiceId: "v-rutherford-radioactivity-1904",
    title:
      "Ernest Rutherford — Radio-activity, Chapter 1: The Connection Between Electricity and Matter (1904)",
    author: "Ernest Rutherford",
    dateline: "Nelson (New Zealand) / Montreal · 1904 CE",
    year: 1904,
    origin: ["Nelson, New Zealand", [173.284, -41.271]],
    wikisourceTitle: "Radio-activity/Chapter 1",
    fallbackExcerpt:
      "The close of the old and the beginning of the new century have been marked by a very rapid increase of our knowledge of that most important but comparatively little known subject—the connection between electricity and matter.",
    editorialContext:
      "New Zealand-born physicist Ernest Rutherford's foundational 1904 treatise that paved the way to discovering the atomic nucleus.",
  },
  // M2.1 Expansion — West Asia & North Africa
  {
    slug: "fez-qayrawan-learning-980",
    voiceId: "v-alghazali-alchemy",
    title: "Al-Ghazali — The Alchemy of Happiness, Chapter I (tr. Claud Field, 1910)",
    author: "Abu Hamid al-Ghazali (tr. Claud Field, 1910)",
    dateline: "Nishapur / Mediterranean Islamic Scholarship · c. 1105 CE",
    year: 1105,
    origin: ["Fez / Kairouan", [-4.978, 34.065]],
    wikisourceTitle: "The Alchemy of Happiness (Field)/Chapter I",
    fallbackExcerpt:
      "Knowledge of self is the key to the knowledge of God, according to the saying: He who knows himself knows God, and, as it is written in the Koran, We will show them Our signs in the world and in themselves.",
    editorialContext:
      "Classical Islamic philosophical synthesis studied across madrasa libraries from Fez and Kairouan to Baghdad and Khorasan.",
  },
  {
    slug: "maragheh-observatory-1261",
    voiceId: "v-rumi-maragheh",
    title:
      "Jalal al-Din Rumi — Masnavi-i Ma'navi, Book I (Contemporary Persian Metaphysics, 1265 CE)",
    author: "Jalal al-Din Rumi (tr. E. H. Whinfield, 1887)",
    dateline: "Konya / Ilkhanate Anatolia–Iran · c. 1265 CE",
    year: 1265,
    origin: ["Maragheh / Konya", [46.239, 37.392]],
    wikisourceTitle: "Masnavi I Ma'navi/Book I",
    fallbackExcerpt:
      "Hearken to this Reed forlorn, breathing, ever since 'twas torn from its rushy bed, a strain of impassioned love and pain.",
    editorialContext:
      "Composed during the exact 1258–1273 decades when Nasir al-Din al-Tusi directed planetary geometry at Ilkhanid Maragheh.",
  },
  {
    slug: "suez-telegraph-1869",
    voiceId: "v-nellie-bly-1889",
    title: "Nellie Bly — Around the World in Seventy-Two Days, Chapter I (1889)",
    author: "Nellie Bly (Elizabeth Cochrane)",
    dateline: "New York → Suez → Aden · 1889 CE",
    year: 1889,
    origin: ["Port Said / Suez", [32.302, 31.265]],
    destination: ["New York", [-74.006, 40.713]],
    wikisourceTitle: "Around the World in Seventy-Two Days/Chapter I",
    fallbackExcerpt:
      "Four days later I stood in the office of the World, telegraphing my dispatches across the ocean while planning a race around the globe via the Suez Canal.",
    editorialContext:
      "Investigative journalist Nellie Bly raced through the newly opened Suez Canal and wired dispatches over submarine telegraph cables in 1889.",
  },
  {
    slug: "suez-telegraph-1869",
    voiceId: "v-suez-convention-1888",
    title: "Convention of Constantinople — Neutrality of the Suez Maritime Canal (1888)",
    author: "Signatory Powers at Constantinople (1888)",
    dateline: "Constantinople / Suez · 29 October 1888 CE",
    year: 1888,
    origin: ["Suez Canal", [32.313, 30.585]],
    wikisourceTitle: "Constantinople Convention of the Suez Canal",
    wikisourceKeyword: "free and open",
    fallbackExcerpt:
      "The Suez Maritime Canal shall always be free and open, in time of war as in time of peace, to every vessel of commerce or of war, without distinction of flag.",
    editorialContext:
      "Multilateral 1888 maritime treaty establishing uninterrupted international transit through the Suez waterway.",
  },
  // M4.2 Americas Primary Voices (T1.1b)
  {
    slug: "palenque-maya-science-680",
    voiceId: "v-maudslay-palenque-1899",
    title: "Anne Cary Maudslay & Alfred Percival Maudslay — Making Paper Moulds at Palenque (1899)",
    author: "Anne Cary Maudslay & Alfred Percival Maudslay",
    dateline: "Palenque, Chiapas · 1899 CE",
    year: 1899,
    origin: ["Palenque (Chiapas)", [-92.046, 17.484]],
    wikisourceTitle: "A Glimpse at Guatemala/Chapter 23",
    wikisourceKeyword: "making paper moulds",
    fallbackExcerpt:
      "On the 20th February, Gorgonio, José Domingo, and Caralampio Lopez arrived at Palenque, having ridden overland from Guatemala, and we at once set to work making paper moulds of the inscriptions; by the end of three weeks a large number of moulds had been dried and stored in one of the temples, and others in process of making were still adhering to the sculptured slabs, when, late one evening, a heavy rain-storm unexpectedly burst upon us.",
    editorialContext:
      "Fieldwork memoir by traveler Anne Cary Maudslay and archaeologist Alfred Maudslay recording local craftsmen molding Palenque's Classic Maya glyphs.",
  },
  {
    slug: "loja-cinchona-botany-1640",
    voiceId: "v-wellcome-loja-cinchona-1880",
    title: "Henry S. Wellcome — The Cinchona-Forests of South America (Bosque de Loja, 1880)",
    author: "Henry Solomon Wellcome",
    dateline: "Loja / Guaranda, Ecuador · 1879–1880 CE",
    year: 1880,
    origin: ["Loja, Ecuador", [-79.204, -3.993]],
    wikisourceTitle:
      "Popular Science Monthly/Volume 17/August 1880/The Cinchona-Forests of South America",
    wikisourceKeyword: "elder cinchona district",
    fallbackExcerpt:
      "The elder cinchona district, Bosque de Loja, was the source of the first barks taken to Europe. It extends from 2° to 5° south, to the boundary-line of Peru, and covers the western slope of the Cordilleras below the timber-line. This district has been worked constantly for over two hundred years, and the quantity of bark it furnishes to the Guayaquil market has fallen off in recent years.",
    editorialContext:
      "1880 Popular Science Monthly botanical field report based on interviews with Ecuadorian cascarillero bark-gatherers in Loja and Guaranda.",
  },
  {
    slug: "potosi-manila-1580",
    voiceId: "v-mercurio-peruano-miners-1805",
    title: "Egerio Chrysoforo — Condition of the Miners of Peru (Mercurio Peruano, tr. 1805)",
    author: "Egerio Chrysoforo (tr. Joseph Skinner, 1805)",
    dateline: "Lima / Andean Silver Mines · c. 1791 CE (tr. 1805)",
    year: 1805,
    origin: ["Potosí / Andean Mines", [-65.755, -19.584]],
    destination: ["Lima", [-77.043, -12.046]],
    wikisourceTitle: "The Present State of Peru/3d",
    wikisourceKeyword: "Mexico has constantly flourished",
    fallbackExcerpt:
      "Mexico has constantly flourished by her mines; while Peru can scarcely maintain herself by hers, notwithstanding they are richer and more numerous. This diversity of successes, in the same order of causes, proceeds solely from the different estimation in which the pursuit is held in each of these kingdoms.",
    editorialContext:
      "Translated from Lima's Mercurio Peruano in 1805, exposing how habilitador creditors and forced baize advances squeezed Andean silver miners and Indigenous workers.",
  },
];

interface LocalArchiveVoiceSpec {
  readonly slug: string;
  readonly voice: (archives: S3ArchivesBundle) => ArchiveVoice;
}

const LOCAL_ARCHIVE_VOICES: readonly LocalArchiveVoiceSpec[] = [
  {
    slug: "florence-venice-anatomy-1510",
    voice: (archives) => ({
      id: "v-michelangelo-1507",
      archive: "paper-lanterns",
      title: "Michelangelo Buonarroti to His Brother Buonarroto in Florence (1507)",
      author: "Michelangelo Buonarroti (ed. Robert W. Carden, 1913)",
      dateline: "Bologna · October 1507 CE",
      year: 1507,
      origin: { name: "Bologna", coords: [11.343, 44.495] },
      destination: { name: "Florence", coords: [11.255, 43.77] },
      excerpt: archives.michelangelo1507,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written while casting the bronze statue in Bologna before returning to Florence's anatomical and artistic workshops.",
      citationId: "plMichelangelo",
    }),
  },
  {
    slug: "galileo-scientific-revolution-1610",
    voice: (archives) => ({
      id: "v-pascal-christina-1650",
      archive: "paper-lanterns",
      title: "Blaise Pascal to Christina of Sweden Presenting the Pascaline Calculator (1650)",
      author: "Blaise Pascal (tr. George Pearce, 1849)",
      dateline: "Paris · 1650 CE",
      year: 1650,
      origin: { name: "Paris", coords: [2.352, 48.857] },
      destination: { name: "Stockholm", coords: [18.069, 59.329] },
      excerpt: archives.pascalChristina1650,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Blaise Pascal presents his mechanical calculating machine to Christina of Sweden across mid-17th-century Europe.",
      citationId: "plPascalMisc",
    }),
  },
  {
    slug: "galileo-scientific-revolution-1610",
    voice: (archives) => ({
      id: "v-jacqueline-pascal-1648",
      archive: "paper-lanterns",
      title: "Jacqueline Pascal & Blaise Pascal to Gilberte Périer on Port-Royal Texts (1648)",
      author: "Jacqueline Pascal (tr. George Pearce, 1849)",
      dateline: "Paris · 26 January 1648 CE",
      year: 1648,
      origin: { name: "Paris", coords: [2.352, 48.857] },
      destination: { name: "Clermont", coords: [3.087, 45.777] },
      excerpt: archives.jacquelinePascal1648,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Port-Royal scholar Jacqueline Pascal debates circulating clandestine theological and scientific pamphlets in 1648 France.",
      citationId: "plPascalMisc",
    }),
  },
  {
    slug: "amsterdam-finance-1602",
    voice: (archives) => ({
      id: "v-sandcroft-eic-1615",
      archive: "paper-lanterns",
      title: "John Sandcroft to the East India Company on Joint-Stock Salary Investment (1615)",
      author: "John Sandcroft (ed. William Foster, 1899)",
      dateline: "Bantam / London · 1615 CE",
      year: 1615,
      origin: { name: "London", coords: [-0.128, 51.507] },
      destination: { name: "Amsterdam", coords: [4.904, 52.368] },
      excerpt: archives.sandcroftEic1615,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Shows an overseas company factor investing two-thirds of his wages directly into early joint-stock shares alongside Dutch VOC finance.",
      citationId: "plEic3",
    }),
  },
  {
    slug: "hoi-an-johor-trade-1650",
    voice: (archives) => ({
      id: "v-antheunis-siam-1616",
      archive: "paper-lanterns",
      title: "Lucas Antheunis on Voyages Linking Siam, Patani & Coromandel (1616)",
      author: "Lucas Antheunis (ed. William Foster, 1900)",
      dateline: "Masulipatam / Ayutthaya · 1616 CE",
      year: 1616,
      origin: { name: "Ayutthaya (Siam)", coords: [100.569, 14.353] },
      destination: { name: "Patani / Hội An", coords: [101.25, 6.869] },
      excerpt: archives.antheunisSiam1616,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Traces Southeast Asian cloth and spice shipping between Bantam, Patani, Siam, and Coromandel.",
      citationId: "plEic4",
    }),
  },
  {
    slug: "isfahan-silk-1615",
    voice: (archives) => ({
      id: "v-connock-jask-1617",
      archive: "paper-lanterns",
      title: "Edward Connock & Thomas Barker at Jask on Opening Safavid Silk Trade (1617)",
      author: "Edward Connock & Thomas Barker (ed. William Foster, 1901)",
      dateline: "Jask, Persia · 1617 CE",
      year: 1617,
      origin: { name: "Jask, Persia", coords: [57.774, 25.643] },
      destination: { name: "Isfahan", coords: [51.668, 32.655] },
      excerpt: archives.connockJask1617,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Records the first English merchant factor mission negotiating silk-port terms with Shah Abbas I's Persia.",
      citationId: "plEic5",
    }),
  },
  {
    slug: "new-julfa-silk-guild-1650",
    voice: (archives) => ({
      id: "v-connock-isfahan-1617",
      archive: "paper-lanterns",
      title: "Edward Connock from Isfahan on Packing Safavid Raw Silk in Sheet Lead (1617)",
      author: "Edward Connock (ed. William Foster, 1902)",
      dateline: "Isfahan, Persia · 1617 CE",
      year: 1617,
      origin: { name: "Isfahan / New Julfa", coords: [51.668, 32.655] },
      destination: { name: "Surat", coords: [72.831, 21.17] },
      excerpt: archives.connockIsfahan1617,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Reveals the material logistics of preserving high-value Iranian raw silk exported through Isfahan and New Julfa brokers.",
      citationId: "plEic6",
    }),
  },
  {
    slug: "manchester-steam-1785",
    voice: (archives) => ({
      id: "v-edgeworth-1794",
      archive: "paper-lanterns",
      title: "Maria Edgeworth on Experimental Chemistry, Balloons & Measurements (1794)",
      author: "Maria Edgeworth (ed. Byron Johnson Rees, 1919)",
      dateline: "Edgeworthstown · 2 July 1794 CE",
      year: 1794,
      origin: { name: "Edgeworthstown / British Isles", coords: [-7.61, 53.695] },
      destination: { name: "Manchester", coords: [-2.243, 53.481] },
      excerpt: archives.edgeworth1794,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Novelist and science educator Maria Edgeworth chronicles Lunar-Society-era chemistry and industrial curiosity.",
      citationId: "plNineteenthCentury",
    }),
  },
  {
    slug: "tambora-1815",
    voice: (archives) => ({
      id: "v-lamb-canton-1815",
      archive: "paper-lanterns",
      title: "Charles Lamb to Thomas Manning in Canton (December 26, 1815)",
      author: "Charles Lamb (ed. Byron Johnson Rees, 1919)",
      dateline: "London → Canton / St. Helena · 26 December 1815 CE",
      year: 1815,
      origin: { name: "London", coords: [-0.128, 51.507] },
      destination: { name: "Canton", coords: [113.264, 23.129] },
      excerpt: archives.lambCanton1815,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written in December 1815—months after Tambora's eruption—reflecting on long-distance maritime letters to Canton.",
      citationId: "plNineteenthCentury",
    }),
  },
  {
    slug: "darwin-pasteur-science-1859",
    voice: (archives) => ({
      id: "v-huxley-darwin-1859",
      archive: "paper-lanterns",
      title: "Thomas Henry Huxley to Charles Darwin on 'On the Origin of Species' (1859)",
      author: "Thomas Henry Huxley (ed. Curtis Gentry, 1930)",
      dateline: "London · 23 November 1859 CE",
      year: 1859,
      origin: { name: "London", coords: [-0.128, 51.507] },
      destination: { name: "Down House, Kent", coords: [0.052, 51.331] },
      excerpt: archives.huxleyDarwin1859,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written the day before On the Origin of Species went on sale, pledging public defense of natural selection.",
      citationId: "plFiftyFamous",
    }),
  },
  {
    slug: "darwin-pasteur-science-1859",
    voice: (archives) => ({
      id: "v-faraday-ozone-1858",
      archive: "paper-lanterns",
      title: "Michael Faraday to Christian Friedrich Schoenbein on Ozone Research (1858)",
      author: "Michael Faraday (ed. Kahlbaum & Darbishire, 1899)",
      dateline: "Royal Institution, London · 25 November 1858 CE",
      year: 1858,
      origin: { name: "Royal Institution, London", coords: [-0.14, 51.51] },
      destination: { name: "Basel", coords: [7.59, 47.56] },
      excerpt: archives.faradayOzone1858,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Captures mid-19th-century European chemical collaboration across London and Basel.",
      citationId: "plFaraday",
    }),
  },
  {
    slug: "bern-greenwich-standard-time-1884",
    voice: (archives) => ({
      id: "v-herzogenberg-1876",
      archive: "paper-lanterns",
      title: "Elisabet von Herzogenberg to Johannes Brahms on Musical Exchange (1876)",
      author: "Elisabet von Herzogenberg (tr. Hannah Bryant, 1909)",
      dateline: "Aussee / Vienna · 1876 CE",
      year: 1876,
      origin: { name: "Vienna", coords: [16.374, 48.208] },
      destination: { name: "Bern", coords: [7.447, 46.948] },
      excerpt: archives.herzogenberg1876,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Pianist and critic Elisabet von Herzogenberg's letter illustrates dense Central European postal and artistic networks.",
      citationId: "plBrahmsHerzogenberg",
    }),
  },
  {
    slug: "bern-greenwich-standard-time-1884",
    voice: (archives) => ({
      id: "v-dostoevsky-1839",
      archive: "paper-lanterns",
      title: "Fyodor Dostoevsky to His Father on Independence & Literary Vocation (1839)",
      author: "Fyodor Dostoevsky (tr. Ethel Colburn Mayne, 1914)",
      dateline: "St. Petersburg · 1839 CE",
      year: 1839,
      origin: { name: "St. Petersburg", coords: [30.335, 59.934] },
      excerpt: archives.dostoevsky1839,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Documents 19th-century European postal ties binding St. Petersburg writers and print publics.",
      citationId: "plDostoevsky",
    }),
  },
  {
    slug: "suez-telegraph-1869",
    voice: (archives) => ({
      id: "v-mill-suez-1859",
      archive: "paper-lanterns",
      title: "John Stuart Mill on British Opposition to the Suez Canal (1859)",
      author: "John Stuart Mill (ed. Hugh S. R. Elliot, 1910)",
      dateline: "London · 14 November 1859 CE",
      year: 1859,
      origin: { name: "London", coords: [-0.128, 51.507] },
      destination: { name: "Suez Canal", coords: [32.313, 30.585] },
      excerpt: archives.millSuez1859,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written the year Suez excavation began, criticizing Lord Palmerston's diplomatic obstruction of the canal.",
      citationId: "plMill",
    }),
  },
  {
    slug: "suez-telegraph-1869",
    voice: (archives) => ({
      id: "v-faraday-telegraph-1854",
      archive: "paper-lanterns",
      title: "Michael Faraday on Submarine Telegraph Wire & Gutta-Percha Insulation (1854)",
      author: "Michael Faraday (ed. Kahlbaum & Darbishire, 1899)",
      dateline: "Royal Institution, London · 27 January 1854 CE",
      year: 1854,
      origin: { name: "London", coords: [-0.14, 51.51] },
      destination: { name: "Suez / Red Sea Cable", coords: [32.313, 30.585] },
      excerpt: archives.faradayTelegraph1854,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Explains how Southeast Asian gutta-percha latex enabled the 100-mile underwater telegraph coils behind global cables.",
      citationId: "plFaraday",
    }),
  },
  {
    slug: "world-war-one-1914",
    voice: (archives) => ({
      id: "v-tagore-ramgarh-1914",
      archive: "paper-lanterns",
      title: "Rabindranath Tagore from Ramgarh on Strife, Harmony & Truth (May 25, 1914)",
      author: "Rabindranath Tagore (ed. C. F. Andrews, 1928)",
      dateline: "Ramgarh, Himalayas · 25 May 1914 CE",
      year: 1914,
      origin: { name: "Ramgarh, Himalayas", coords: [79.56, 29.43] },
      excerpt: archives.tagoreRamgarh1914,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written on the eve of the July Crisis, contrasting luminous solidarity against coming global conflict.",
      citationId: "plTagoreFriend",
    }),
  },
  {
    slug: "india-partition-1947",
    voice: (archives) => ({
      id: "v-sarojini-patna-1917",
      archive: "akshara",
      title: "Sarojini Naidu — Patna Address on Shared Soil & Hindu-Muslim Unity (October 1917)",
      author: "Sarojini Naidu",
      dateline: "Patna · October 1917 CE",
      year: 1917,
      origin: { name: "Patna", coords: [85.137, 25.594] },
      destination: { name: "Delhi", coords: [77.209, 28.614] },
      excerpt: archives.sarojiniPatna1917,
      editorialContext:
        "Digitized in Project Akshara. Poet and nationalist leader Sarojini Naidu argued three decades before 1947 that India's communities belonged inseparably to one shared soil.",
      citationId: "akSarojiniNaidu",
    }),
  },
  {
    slug: "india-partition-1947",
    voice: (archives) => ({
      id: "v-gandhi-jinnah-1944",
      archive: "paper-lanterns",
      title: "M. K. Gandhi to M. A. Jinnah During Wartime Negotiations (1944)",
      author: "M. K. Gandhi (ed. R. L. Khipple, 1947)",
      dateline: "Sevagram / Bombay · 1944 CE",
      year: 1944,
      origin: { name: "Bombay", coords: [72.878, 19.076] },
      destination: { name: "Delhi", coords: [77.209, 28.614] },
      excerpt: archives.gandhiJinnah1944,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Direct correspondence between Gandhi and Jinnah amid the constitutional deadlock preceding 1947.",
      citationId: "plGandhiFamous",
    }),
  },
  {
    slug: "india-partition-1947",
    voice: (archives) => ({
      id: "v-nehru-indira-1928",
      archive: "paper-lanterns",
      title:
        "Jawaharlal Nehru to Indira Priyadarshini — Letters from a Father to His Daughter (1928)",
      author: "Jawaharlal Nehru",
      dateline: "Allahabad → Mussoorie · Summer 1928 CE",
      year: 1928,
      origin: { name: "Allahabad", coords: [81.846, 25.436] },
      destination: { name: "Mussoorie", coords: [78.064, 30.459] },
      excerpt: archives.nehruIndira1928,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Nehru's 1928 world-history letters framed India's independence struggle within planetary history.",
      citationId: "plNehruDaughter",
    }),
  },
  {
    slug: "fatehpur-sikri-ibadat-1578",
    voice: (archives) => ({
      id: "v-fitch-fatehpur-1585",
      archive: "akshara",
      title: "Ralph Fitch — Eyewitness Account of Agra and Fatehpur Sikri (1585)",
      author: "Ralph Fitch (ed. William Foster, 1921)",
      dateline: "Fatehpur Sikri / Agra · 1585 CE",
      year: 1585,
      origin: { name: "Fatehpur Sikri", coords: [77.661, 27.094] },
      excerpt: archives.fitchFatehpur1585,
      editorialContext:
        "Digitized in Project Akshara. Firsthand 1585 travelogue witnessing the twelve-mile continuous bazaar linking Akbar's Agra and Fatehpur Sikri.",
      citationId: "akEarlyTravels",
    }),
  },
  {
    slug: "kerala-mathematics-malabar-1530",
    voice: (archives) => ({
      id: "v-fitch-cochin-1589",
      archive: "akshara",
      title: "Ralph Fitch — Eyewitness Account of Cochin Pepper Fleets (1589)",
      author: "Ralph Fitch (ed. William Foster, 1921)",
      dateline: "Cochin, Malabar Coast · 1589 CE",
      year: 1589,
      origin: { name: "Cochin (Malabar)", coords: [76.267, 9.931] },
      excerpt: archives.fitchCochin1589,
      editorialContext:
        "Digitized in Project Akshara. Documents 16th-century Malabar pepper shipments out of Cochin during the era of Kerala's astronomical-mathematical schools.",
      citationId: "akEarlyTravels",
    }),
  },
  {
    slug: "taxila-gandhara-300bce",
    voice: (archives) => ({
      id: "v-periplus-gandhara-60",
      archive: "akshara",
      title: "Periplus of the Erythraean Sea (§47) — Gandhara, Poclais & Indo-Greek Coins",
      author: "Anonymous Alexandrian Mariner (tr. Wilfrid H. Schoff, 1912)",
      dateline: "Barygaza / Gandhara Corridor · c. 60 CE",
      year: 60,
      origin: { name: "Gandhara / Taxila", coords: [72.839, 33.746] },
      excerpt: archives.periplusGandhara60,
      editorialContext:
        "Digitized in Project Akshara. Ancient maritime log tracing overland routes from Gandhara and Bucephalus Alexandria down to Arabian Sea ports.",
      citationId: "akPeriplus",
    }),
  },
  {
    slug: "smallpox-eradication-1977",
    voice: (archives) => ({
      id: "v-montagu-variolation-1717",
      archive: "paper-lanterns",
      title: "Lady Mary Wortley Montagu on Ottoman Smallpox Variolation in Adrianople (1717)",
      author: "Lady Mary Wortley Montagu (ed. Claude M. Fuess, 1914)",
      dateline: "Adrianople (Edirne) · 1 April 1717 CE",
      year: 1717,
      origin: { name: "Adrianople (Edirne)", coords: [26.556, 41.677] },
      destination: { name: "London", coords: [-0.128, 51.507] },
      excerpt: archives.montaguVariolation1717,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Eyewitness account of Ottoman women inoculators whose variolation practice launched global immunization long before 1977 eradication.",
      citationId: "plSelectedEnglish",
    }),
  },
  {
    slug: "bengal-cosmopolis-1913",
    voice: (archives) => ({
      id: "v-ramabai-joshee-1888",
      archive: "paper-lanterns",
      title: "Pandita Ramabai — Letter on Dr. Anandabai Joshee & Reform in Serampore (1888)",
      author: "Pandita Ramabai (ed. Caroline Healy Dall, 1888)",
      dateline: "Serampore / Philadelphia · 16 January 1888 CE",
      year: 1888,
      origin: { name: "Serampore / Calcutta", coords: [88.342, 22.753] },
      excerpt: archives.ramabaiJoshee1888,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Pandita Ramabai reflects on caste reform and solidarity with India's pioneering woman physician Dr. Anandabai Joshee.",
      citationId: "plRamabaiJoshee",
    }),
  },
  {
    slug: "bengal-cosmopolis-1913",
    voice: (archives) => ({
      id: "v-joshee-calcutta-1881",
      archive: "paper-lanterns",
      title: "Anandabai Joshee — Letter from Calcutta Before Studying Medicine Abroad (1881)",
      author: "Anandabai Joshee (ed. Caroline Healy Dall, 1888)",
      dateline: "Calcutta · 1881 CE",
      year: 1881,
      origin: { name: "Calcutta", coords: [88.364, 22.573] },
      excerpt: archives.josheeCalcutta1881,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Written by India's first Western-trained woman physician while still in Calcutta before sailing to Philadelphia.",
      citationId: "plRamabaiJoshee",
    }),
  },
  {
    slug: "mysore-malabar-1792",
    voice: (archives) => ({
      id: "v-rauschenbusch-madigas-1899",
      archive: "akshara",
      title: "Emma Rauschenbusch-Clough — While Sewing Sandals: Madiga Artisan Traditions (1899)",
      author: "Emma Rauschenbusch-Clough",
      dateline: "Ongole, South India · 1899 CE",
      year: 1899,
      origin: { name: "Ongole / South India", coords: [80.049, 15.506] },
      excerpt: archives.rauschenbuschMadigas1899,
      editorialContext:
        "Digitized in Project Akshara. Ethnographer Emma Rauschenbusch-Clough recorded oral histories of South Indian Madiga leather-workers crafting sandals and irrigation buckets.",
      citationId: "akSandals",
    }),
  },
  {
    slug: "rome-kushan-han-150",
    voice: (archives) => ({
      id: "v-zenobia-272",
      archive: "paper-lanterns",
      title: "Queen Zenobia of Palmyra — Reply to Roman Emperor Aurelian (272 CE)",
      author: "Queen Zenobia (ed. Curtis Gentry, 1930)",
      dateline: "Palmyra, Syria · 272 CE",
      year: 272,
      origin: { name: "Palmyra", coords: [38.267, 34.55] },
      destination: { name: "Rome", coords: [12.496, 41.903] },
      excerpt: archives.zenobia272,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Classical diplomatic defiance by Palmyrene Queen Zenobia defending Syria's caravan metropolis against Roman siege.",
      citationId: "plFiftyFamous",
    }),
  },
  {
    slug: "cambridge-1692",
    voice: (archives) => ({
      id: "v-sevigne-versailles-1676",
      archive: "paper-lanterns",
      title: "Madame de Sévigné — Letter from Versailles Court Society (1676)",
      author: "Madame de Sévigné (ed. James P. Holcombe, 1870)",
      dateline: "Paris / Versailles · 1676 CE",
      year: 1676,
      origin: { name: "Versailles", coords: [2.12, 48.805] },
      excerpt: archives.sevigneVersailles1676,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Sharp observational letter from late-17th-century European salon and court epistolary culture.",
      citationId: "plLiteratureInLetters",
    }),
  },
  {
    slug: "haiti-atlantic-1791",
    voice: (archives) => ({
      id: "v-abigail-adams-1784",
      archive: "paper-lanterns",
      title: "Abigail Adams — Diplomatic Travel Letter Across England & Europe (1784)",
      author: "Abigail Adams (ed. James P. Holcombe, 1870)",
      dateline: "Dover / Paris · 1784 CE",
      year: 1784,
      origin: { name: "London / Dover", coords: [1.313, 51.128] },
      destination: { name: "Paris", coords: [2.352, 48.857] },
      excerpt: archives.abigailAdams1784,
      editorialContext:
        "Digitized verbatim in Paper Lanterns. Atlantic political observer Abigail Adams documenting revolutionary-era European diplomacy and transit.",
      citationId: "plLiteratureInLetters",
    }),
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
      const parsed = parseWikisourceBundle(hit.bytes, {
        keyword: spec.wikisourceKeyword,
        maxChars: spec.wikisourceMaxChars,
        minKeywordChars: spec.wikisourceMinChars,
      });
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
    title: "Letter 199 · Alexander von Humboldt to Varnhagen von Ense",
    author: "Alexander von Humboldt",
    recipient: "Karl August Varnhagen von Ense",
    dateline: "Berlin, March 19th, 1857",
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

  const s3TableAssignments: readonly [string, ArchivalTable][] = [
    ["alexandria-maurya-250bce", archives.tables.alexandriaMaurya250bce],
    ["changan-sogdiana-750", archives.tables.changanSogdiana750],
    ["srivijaya-chola-1025", archives.tables.srivijayaChola1025],
    ["cairo-mamluk-1450", archives.tables.cairoMamluk1450],
    ["vijayanagara-1520", archives.tables.vijayanagara1520],
    ["isfahan-silk-1615", archives.tables.isfahanSilk1615],
  ];
  for (const [slug, table] of s3TableAssignments) {
    const dossier = bySlug.get(slug);
    if (dossier) setTableIfMissing(dossier, table);
  }

  const year1857 = bySlug.get("year-1857");
  if (year1857) enrichYear1857(year1857, archives);

  for (const spec of LOCAL_ARCHIVE_VOICES) {
    const dossier = bySlug.get(spec.slug);
    if (dossier) pushVoiceIfMissing(dossier, spec.voice(archives));
  }

  for (const voiceSpec of VAULT_VOICE_ENRICHMENTS) {
    const dossier = bySlug.get(voiceSpec.slug);
    if (dossier) await attachVaultVoice(dossier, voiceSpec, vault);
  }
}

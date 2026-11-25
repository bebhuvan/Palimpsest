import { join } from "node:path";
import type {
  AksharaBookSummary,
  ArchivalTable,
  PaperLanternsVolumeSummary,
  PostmarkDispatch,
  SourceCitation,
} from "@palimpsest/schema";
import {
  type IndexedAksharaTable,
  loadAksharaCorpus,
  readAksharaCsvTable,
  readAksharaTextExcerpt,
} from "./akshara.ts";
import { verifyArchiveClearance } from "./clearance.ts";
import {
  type IndexedLetter,
  loadPaperLanternsCorpus,
  parseEpistolaryYear,
  readPaperLanternsLetter,
  readPaperLanternsLetterBody,
} from "./paper-lanterns.ts";

export { verifyArchiveClearance } from "./clearance.ts";

const DEFAULT_ARCHIVES_DIR = "/home/bebhuvan/Documents/Akshara wokspace";

export interface ArchiveExcerptBundle {
  acehCharter1603: string;
  towersonBantam1607: string;
  newtonBentley1692: string;
  newtonBentley1692Modern: string;
  sarkarMughal1920: string;
  periplusMuziris60: string;
  cortesTenochtitlan1520: string;
  plinyVesuvius79: string;
  eatonOsaka1616: string;
  cocksHirado1617: string;
  aurangzebPrince1680: string;
  fosterSurat1664: string;
  tipuSeringapatam1785: string;
  buchananMysore1800: string;
  millEastIndia1857: string;
  faradayBasel1857: string;
  humboldtBerlin1857: string;
  tagoreLondon1913: string;
  gandhiMira1924: string;
  jackFaridpur1916: string;
  tables: {
    moreland1607: ArchivalTable;
    moreland1644Bales: ArchivalTable;
    eicFirstBook1600: ArchivalTable;
    mysoreCrops1800: ArchivalTable;
    faridpurProduce1916: ArchivalTable;
    duttIndiaTrade1850s: ArchivalTable;
  };
  sourceMode: "live-local-archives" | "pinned-fallback";
}

interface LocalArchivesCorpus {
  excerpts: ArchiveExcerptBundle;
  paperLanternsVolumes: PaperLanternsVolumeSummary[];
  postmarkDispatches: PostmarkDispatch[];
  allLetters: IndexedLetter[];
  aksharaBooks: AksharaBookSummary[];
  allTables: IndexedAksharaTable[];
  paperLanternsTotalLetters: number;
  aksharaTotalTables: number;
  sources: SourceCitation[];
  sourceMode: "live-local-archives" | "pinned-fallback";
}

const FALLBACK_TEXTS = {
  acehCharter1603:
    "I MOST mighty King of Dachem (Achin) and Sumatra to all persons that shall read this present writing, Greeting. In token of our especial friendship and upon many good considerations us moving and chiefly upon the contemplating of the gracious letters received from the most famous Queen of England: we of our especial mere motion do signify and declare to all people, that we have entertained into our friendship and holy league our well beloved the Sirinissima Reina de Englaterra to hold and keep true and faithful league with her according to the commendable course and law of all nations, unto whose subjects we wish much felicity, and…",
  towersonBantam1607:
    "My last unto your Worships of the 4th October 1607 per the Provinces of Holland a ship of the burden 170 last which did lade at Bandan (Banda) 1500 succoles of mace, the rest nutmegs, which departed in company of another ship called the Black Lion laden at Ternata with cloves and mace, and a few nutmegs, besides 400 bales of raw silk which she took in here at Bantam, per this ship I gave your Worships to understand the state of our business, by a note there inclosed, of all cloth sold and debts owing besides what pepper was in house.",
  newtonBentley1692:
    "WHEN I wrote my Treatiſe about our Syſtem, I had an Eye upon ſuch Principles as might work with conſidering Men, for the Belief of a Deity, and nothing can rejoice me more than to find it uſeful for that Purpoſe. But if I have done the Public any Service this way, it is due to nothing but Induſtry and patient Thought. As to your firſt Query, it ſeems to me that if the Matter of our Sun and Planets, and all the Matter of the Univerſe, were evenly ſcattered throughout all the Heavens, and every Particle had an innate Gravity towards all the reſt, and the whole Space, throughout which this Matter was ſcattered, was but finite; the Matter on the outſide of this Space would by its Gravity tend towards all the Matter on the inſide, and by conſequence fall down into the middle of the whole Space, and there compoſe one great ſpherical Maſs.",
  sarkarMughal1920:
    "The Mughal administration presented a combination of Indian and extra-Indian elements ; or, more correctly, it was the Perso-Arabic system in Indian setting. The principles of their government, their church policy, their rules of taxation, their departmental arrangements, and the very titles of their officials, were imported ready-made from outside India. But a compromise was effected with the older native system already in possession of the field and familiar to the people governed. The details of the imported system were modified to suit local needs.",
  periplusMuziris60:
    "54. Tyndis is of the Kingdom of Cerobothra; it is a village in plain sight by the sea. Muziris, of the same Kingdom, abounds in ships sent there with cargoes from Arabia, and by the Greeks; it is located on a river, distant from Tyndis by river and sea five hundred stadia, and up the river from the shore twenty stadia. Nelcynda is distant from Muziris by river and sea about five hundred stadia, and is of another Kingdom, the Pandian. This place also is situated on a river, about one hundred and twenty stadia from the sea.",
  cortesTenochtitlan1520:
    "The city has many squares where markets are held, and trading is carried on. There is one square, twice as large as that of Salamanca, all surrounded by arcades, where there are daily more than sixty thousand souls, buying and selling, and where are found all the kinds of merchandise produced in these countries, including food products, jewels of gold and silver, lead, brass, copper, zinc, stone, bones, shells, and feathers. Stones are sold, hewn and unhewn, adobe bricks, wood, both in the rough and manufactured in various ways.",
  plinyVesuvius79:
    "THERE had been noticed for many days before a trembling of the earth, which had caused, however, but little fear, because it is not unusual in Campania. But that night it was so violent that one thought that everything was being not merely moved but absolutely overturned. . . . It was now seven o'clock in the morning, but the daylight was still faint and doubtful. The surrounding buildings were now shattered, that in the place where we were, which though open was small, the danger that they might fall on us was imminent and unmistakable. A panic-stricken crowd followed us.",
  eatonOsaka1616:
    "MOST loving friend Mr. Wickham, I commend me unto you. You shall understand that at my coming to Sackea I received several letters from Captain Cocks and withal one for yourself, the which hereinclosed I have sent you. He makes account that you are come away from hence before this time and looks for your coming to Firando every day. He writes of another letter that he sent you enclosed in a letter to me the first of December and sent by a Chena, which letter is not as yet come to my hands.",
  cocksHirado1617:
    "RIGHT Worshipful, The ship Thomas arrived here in Firando the 22nd of June, and came by way of Molucos, Mr. John Baylie being cape merchant and Mr. Richard Rowe master; and the Advice arrived at Firando the 13th of July following, wherein Mr. John Totton came master, Mr. Yaward the merchant being dead out of her the last year, she losing her monson in departing from Bantam so late, and so was put back again for Bantam, yet touched both at Syam and Pattania, not without much difficulty, as I make account your Worships are more largely informed from Bantam, etc.",
  aurangzebPrince1680:
    "Eldest son of sovereignty, happy son, Mahammad Mūazzam, may God protect and save you. His Majesty, having his abode in paradise (Sháh Jehán, Aurungzebe’s father), had a great desire to conquer the provinces of Balkh, Badakhshán, Khorásán, and Hirát which were the ancient possessions of our ancestors. He often sent there the royal forces under the command of Mūrád Bakhsha. Most of the provinces were conquered; but owing to impatience, that unfortunate man (Mŭrád) returned (to the capital) without having been recalled by His Majesty and thereby lost the favour of the people and the grandees of those provinces.",
  fosterSurat1664:
    "The 5th of this month comes an hot alarme of that grand rebell Sevage's approach to Gundave, and expected hourly to fall upon the towne. The President thereupon called his councell, and with as much composedness as the distracted time would permit, made these propositions. In the first place, the broadcloth sold to Khwāja Minaz was, at his request, to be taken into the factory for safe custody. Secondly, it was resolved to instruct the ships at Swally to send up men and arms. Thirdly, directions were given to receive any goods brought in by the dyers and 'beaters' to whom advances of money had been paid. 4. It was unanimously resolved without delay to fortifie our howse, and to hazard the last life in defence of our honourable masters estate.",
  tipuSeringapatam1785:
    "PROPOSE to the merchants of Muscat, (and get the Imaum to issue orders to the same effect,) to bring hither, on the empty Dingies, such horses as they may have for sale; which being sold to us, the owners can carry back the produce in rice.",
  buchananMysore1800:
    "Throughout India there are three modes of sowing the seed of rice, from whence arise three kinds of cultivation. In the first mode, the seed is sown dry on the fields that are to rear it to maturity: this I call the dry seed cultivation; at Seringapatam it is called the Bara butta, or Puneji. In the second mode, the seed is made to vegetate before it is sown; and the field, when fitted to receive it, is reduced to a puddle: this I call the sprouted cultivation; at Seringapatam it is called the Mola butta.",
  millEastIndia1857:
    "J'ai tardé trop longtemps, mon cher M. Villari, à répondre à votre lettre du 15 avril. Aujourd'hui j'ai encore des remerciements à vous faire de l'aimable accueil que vous avez donné à mon beau-fils Algernon Taylor et du service que vous lui avez rendu en lui donnant une lettre de recommandation à Monsieur votre père. Si, comme je le désire, votre projet de visite en Angleterre se réalise, ma femme et moi pourrons vous témoigner personnellement notre reconnaissance, et nous serions charmés d'avoir avec vous des causeries pareilles à celle qui a rempli si agréablement pour moi cette longue soirée à Florence.",
  faradayBasel1857:
    "On receipt of your last I spoke to Miss Hornblower who said she had written fully either to you or Miss Schœnbein and had indeed been expecting an answer, as she was obliged to keep her own arrangements open until she heard from you; she seemed glad to learn how the decision went, but you must judge from her letter whether it requires a direct answer. — I think she said that in it she had spoken of time etc.",
  humboldtBerlin1857:
    "How should I deny myself the pleasure to thank you, the dearest, ablest, and most attached of my friends. Not indulgence—no, praising expressions on my address to Boeckh—a praise of form, of the vesture of thought—has been my lot from the lips of the master of language, and of the delicate turns of good-will. You caused me great joy, more than you anticipated. What my nervous affection was, which produced a paralysis of such short duration, with the functions of the brain remaining entirely free, with pulse unchanged, with preservation of sight, and of all motion of the extremities subject to will, I cannot divine.",
  tagoreLondon1913:
    "I am so glad to know that you are now in Santiniketan. It is impossible to describe to you my longing to join you there. The time has come at last when I must leave England; for I find that my work here in the West is getting the better of me. It is taking up too much of my attention and assuming more importance than it actually possesses. Therefore I must, without delay, go back to that obscurity where all living seeds find their true soil for germination.",
  gandhiMira1924:
    "I must apologize to you for not writing to you earlier. I have been continuously travelling. I thank you for £ 20 sent by you. The amount will be used for popularizing the spinning wheel. I am glad indeed that instead of obeying your first impulse you decided to fit yourself for the life here and to take time. If a year’s test still impels you to come, you will probably be right in coming to India.",
  jackFaridpur1916:
    "Weavers—a numerous class— work at home on the hand-loom and not in factories, but they work long hours, beginning early and continuing into the night. The casual labourer in Faridpur, as elsewhere, has idle days in the week. Generally speaking, labourers, weavers and others of the working-classes take their meals and their daily bath, rise in the morning and go to bed at night at the same time as the cultivators.",
} as const;

const FALLBACK_TABLES: ArchiveExcerptBundle["tables"] = {
  moreland1607: {
    title: "Conspectus of the Indian Export Trade (c. 1607)",
    subtitle: "W. H. Moreland, From Akbar to Aurangzeb (1923)",
    columns: ["Coastal Regions and Chief Seaports", "Principal Exports", "Destination"],
    rows: [
      ["Sind— Lahari Bandar.", "Calico.", "Persian Gulf; coastwise to Goa."],
      [
        "Gujarat— Cambay, Gogha, Diu, Surat.",
        "Cotton goods, yarn, indigo. (Also pilgrim traffic.)",
        "Red Sea; Persian Gulf; Achin; coastwise to Goa.",
      ],
      [
        "Konkan— Chaul, Dabhol, Rajapur.",
        "Chiefly calico and fancy goods; some pepper. (Also pilgrim traffic.)",
        "Red Sea; Persian Gulf; coastwise to Goa.",
      ],
      [
        "Goa— Goa (Bhatkal, decayed).",
        "Transhipment; few local exports.",
        "Persian Gulf; East Africa; Lisbon; Malacca and beyond; Ceylon.",
      ],
      [
        "Malabar— Calicut, Cochin; several minor ports.",
        "Pepper.",
        "Cochin to Lisbon, and to Ceylon and Malacca. Calicut and minor ports to Red Sea.",
      ],
      [
        "South Coast— Quilon, Tuticorin, Negapatam.",
        "Calico, pepper.",
        "Mainly coastwise; Negapatam to Malacca and beyond.",
      ],
      [
        "Coromandel Coast— South— S. Thomé, Pulicat.",
        "Fancy goods, calico and muslin, yarn.",
        "Malacca and beyond; Achin; Pegu and Tenasserim; coastwise to Goa and Malabar.",
      ],
      [
        "North— Masulipatam.",
        "Calico and muslin, fancy goods, yarn.",
        "Malacca and beyond; Achin; Pegu and Tenasserim; Persian Gulf; coastwise, north and south.",
      ],
      [
        "Gingelly Coast— Vizagapatam, Bimlipatam.",
        "Provisions (rice and oil-seeds).",
        "Chiefly coastwise.",
      ],
      [
        "Bengal— Hooghly, Pipli, Balasore, Chittagong.",
        "Provisions (rice and sugar), muslin.",
        "Pegu and Tenasserim; Malacca and beyond; Achin; extensive coastwise trade.",
      ],
    ],
    sourceBookId: "from-akbar-to-aurangzeb",
    printedFolio: "57",
    arithmeticVerified: false,
    totalBookTables: 27,
    citationId: "akMoreland1623",
  },
  moreland1644Bales: {
    title: "Bales Exported Annually by Region (1625–1661)",
    subtitle: "Coromandel, Gujarat & Bengal cloth exports",
    columns: ["Period", "Coromandel", "Gujarat", "Bengal", "Total"],
    rows: [
      ["1625", "1700", "800", "—", "2500"],
      ["1641–44", "2500", "1000", "Samples only", "3500"],
      ["1657–61", "4000", "1200", "500", "5700"],
    ],
    sourceBookId: "from-akbar-to-aurangzeb",
    printedFolio: "72",
    arithmeticVerified: false,
    totalBookTables: 27,
    citationId: "akMoreland1623",
  },
  eicFirstBook1600: {
    title: "East India Company Outfitting & Spice Lading Estimate (c. 1606)",
    subtitle: "Dragon, Hector & Pinnace voyages to Bantam and the Moluccas",
    columns: ["Item", "Value / Detail"],
    rows: [
      [
        "FOR THE Hector to be laden att the Molloccos w pepp Nutte. Cloues & mace will coste",
        "40000",
      ],
      ["THE LADINGE of the Pinnace att the Molluccos w pepp, Nutte: Cloues & mace", "12000"],
      [
        "THE ladeinge of theis 3 shipps ouer & aboue the goode in the Countrie will cost in Royalls of 8, rated att 4½s p Royall",
        "76000 w is starlinge 17100",
      ],
      ["The totall some of the chardge outwarde", "28915 12 08d"],
      ["And of the ladeinge homewarde", "[17100 00 00]"],
      ["Soma totalis outwarde & homewarde", "46015 12 08d"],
      ["Beside mens wage att the retourne of theis ships", "10000 00 00"],
      ["THE w Computac̃on being reueiwed is reduced from 46015 12 08 to aboute", "40000 00 00"],
    ],
    sourceBookId: "eic-first-letter-book-1600-1619",
    printedFolio: "99",
    arithmeticVerified: true,
    totalBookTables: 21,
    citationId: "akEicFirstBook",
  },
  mysoreCrops1800: {
    title: "Mysore Dry-Land Grains & Pulses: Seed to Harvest Ratios (1800)",
    subtitle: "Francis Buchanan, Seringapatam field survey",
    columns: [
      "NAMES",
      "Seed per Acre (Gallons. Decimal parts)",
      "Produce per Acre (Bushels. Decimal parts)",
      "Increase on one seed",
    ],
    rows: [
      ["Ragy", "3.568", "23.35", "52 1/2"],
      ["Avaray", "0.892", "0.889", "8"],
      ["Tovary", "0.892", "0.889", "8"],
      ["Harica", "3.568", "15.56", "30"],
      ["Navonay", "3.568", "15.56", "30"],
      ["Shamay", "3.568", "15.56", "30"],
      ["Chica Cambu", "—", "—", "—"],
      ["Jola", "0.892", "15.56", "120"],
      ["Huruli", "3.568", "15.56", "30"],
      ["Carlay", "—", "—", "—"],
      ["Harulu", "—", "—", "—"],
      ["Huts' Ellu", "0.892", "1.12", "10"],
      ["Wull' Ellu", "1.784", "1.334", "12"],
    ],
    sourceBookId: "journey-from-madras-vol-i",
    printedFolio: "99",
    arithmeticVerified: false,
    totalBookTables: 43,
    citationId: "akBuchanan1",
  },
  faridpurProduce1916: {
    title: "Valuation of Produce in Faridpur District (1906–1910)",
    subtitle: "J. C. Jack, The Economic Life of a Bengal District (1916)",
    columns: [
      "Crop",
      "Acreage",
      "Net value per acre of crop after deduction of cost of cultivation (Rs)",
      "Total net value (Rs)",
    ],
    rows: [
      ["Rice", "1,074,000", "37½", "40,275,000"],
      ["Other food crops", "176,000", "25/", "4,400,000"],
      ["Oil seeds", "44,000", "20/", "880,000"],
      ["Jute", "160,000", "75/", "12,000,000"],
      ["Betel and sugar-cane", "13,000", "60/", "780,000"],
      ["Miscellaneous", "35,000", "10/", "350,000"],
      ["Grasses", "40,000", "20/", "800,000"],
      ["Fruit and garden produce", "69,000", "8/", "552,000"],
      ["Total in round figures", "", "", "Rs. 60,000,000"],
    ],
    sourceBookId: "economic-life-bengal-district-faridpur-1916",
    printedFolio: "88",
    arithmeticVerified: true,
    totalBookTables: 20,
    citationId: "akJackFaridpur",
  },
  duttIndiaTrade1850s: {
    title: "Trade of India with All Countries (1851–1858)",
    subtitle: "Merchandise & treasure imports vs. exports across 1857",
    columns: [
      "Year",
      "Import of Merchandise",
      "Import of Treasure",
      "Total Imports",
      "Total Exports",
      "Excess of Exports",
    ],
    rows: [
      ["1851", "£ 11,558,789", "£ 3,811,809", "£ 15,370,598", "£ 18,705,439", "£ 3,334,839"],
      ["1852", "12,240,490", "5,052,059", "17,292,549", "20,798,342", "3,505,793"],
      ["1853", "10,070,863", "6,831,377", "16,902,240", "21,519,863", "4,617,623"],
      ["1854", "11,122,659", "4,871,954", "15,994,613", "20,778,435", "4,783,822"],
      ["1855", "12,742,671", "2,028,256", "14,770,927", "20,194,255", "5,423,328"],
      ["", "", "", "", "", "Excess of Imports."],
      ["1856", "13,943,494", "11,301,288", "25,244,782", "23,639,435", "1,605,347"],
      ["1857", "14,194,587", "14,413,697", "28,608,284", "26,591,877", "2,016,407"],
      ["1858", "15,277,629", "15,815,436", "31,093,065", "28,278,474", "2,814,591"],
    ],
    sourceBookId: "economic-history-india-victorian-age-dutt",
    printedFolio: "160",
    arithmeticVerified: false,
    totalBookTables: 74,
    citationId: "akDuttEarly",
  },
};

const FALLBACK_VOLUMES: readonly PaperLanternsVolumeSummary[] = [
  {
    bookId: "eic-letters-received-vol-1-1602-1613",
    collection: "indian-epistolary-heritage",
    title:
      "Letters Received by the East India Company from Its Servants in the East, Vol. I: 1602–1613",
    authorOrEditor: "East India Company, Frederick Charles Danvers (ed.)",
    publicationYear: 1896,
    letterCount: 129,
    datedLetterCount: 110,
    geolocatedLetterCount: 59,
    yearSpan: [1603, 1614],
    region: "southeast-asia-oceania",
    rubricScore: 100,
    pdBasis: "pd-worldwide",
    archiveUrl: "https://archive.org/details/lettersreceivedb01east",
    sampleSenders: ["Gabriel Towerson", "William Hawkins"],
    linkedDossierSlug: "indian-ocean-1607",
  },
  {
    bookId: "newton-bentley-1756",
    collection: "scientific-and-philosophical-letters",
    title: "Four Letters from Sir Isaac Newton to Doctor Bentley",
    authorOrEditor: "Sir Isaac Newton",
    publicationYear: 1756,
    letterCount: 4,
    datedLetterCount: 4,
    geolocatedLetterCount: 4,
    yearSpan: [1692, 1693],
    region: "europe",
    rubricScore: 100,
    pdBasis: "pd-worldwide",
    archiveUrl: "https://archive.org/details/fourlettersfroms00newt",
    sampleSenders: ["Isaac Newton"],
    linkedDossierSlug: "cambridge-1692",
  },
];

const FALLBACK_DISPATCHES: readonly PostmarkDispatch[] = [
  {
    id: "eic-letters-received-vol-1-1602-1613-letter-0002",
    bookId: "eic-letters-received-vol-1-1602-1613",
    volumeTitle:
      "Letters Received by the East India Company from Its Servants in the East, Vol. I: 1602–1613",
    sender: "Gabriel Towerson",
    recipient: "the East India Company",
    dateline: "Laus Deo this 16th of December, 1607. Bantam.",
    year: 1607,
    origin: { name: "Bantam", coords: [106.154, -6.036] },
    destination: { name: "London", coords: [-0.128, 51.507] },
    incipit: "My last unto your Worships of the 4th October 1607 per the Provinces of Holland...",
    dossierSlug: "indian-ocean-1607",
    citationId: "pl-vol-eic-letters-received-vol-1-1602-1613",
  },
  {
    id: "newton-bentley-1756-letter-0001",
    bookId: "newton-bentley-1756",
    volumeTitle: "Four Letters from Sir Isaac Newton to Doctor Bentley",
    sender: "Isaac Newton",
    recipient: "Dr. Richard Bentley, Westminster",
    dateline: "Cambridge, Decemb. 10, 1692.",
    year: 1692,
    origin: { name: "Cambridge", coords: [0.122, 52.205] },
    destination: { name: "London", coords: [-0.128, 51.507] },
    incipit: "WHEN I wrote my Treatise about our System, I had an Eye upon such Principles...",
    dossierSlug: "cambridge-1692",
    citationId: "pl-vol-newton-bentley-1756",
  },
];

const FALLBACK_AKSHARA_BOOKS: readonly AksharaBookSummary[] = [
  {
    bookId: "from-akbar-to-aurangzeb",
    collection: "indian-economic-history",
    title: "From Akbar to Aurangzeb",
    subtitle: "A Study in Indian Economic History",
    authors: ["W. H. Moreland"],
    publicationYear: 1923,
    pages: 394,
    tablesCount: 27,
    verifiedTablesCount: 11,
    rubricScore: 96,
    focalYear: 1623,
    region: "south-asia",
    coords: [78.008, 27.177],
    pdBasis: "cc0",
    archiveUrl: "https://archive.org/details/bwb_KV-449-199",
    sampleTableCaptions: [
      "Conspectus of the Indian Export Trade at the Opening of the Seventeenth Century",
    ],
    linkedDossierSlug: "deccan-surat-1665",
  },
  {
    bookId: "economic-life-bengal-district-faridpur-1916",
    collection: "indian-economic-history",
    title: "The Economic Life of a Bengal District",
    subtitle: "A Study",
    authors: ["J. C. Jack"],
    publicationYear: 1916,
    pages: 168,
    tablesCount: 20,
    verifiedTablesCount: 11,
    rubricScore: 100,
    focalYear: 1916,
    region: "south-asia",
    coords: [89.84, 23.607],
    pdBasis: "cc0",
    archiveUrl: "https://archive.org/details/economiclifeofbe00jackuoft",
    sampleTableCaptions: [
      "Valuation of Produce in Faridpur at Prices Ruling in the Years 1906–10.",
    ],
    linkedDossierSlug: "bengal-cosmopolis-1913",
  },
];

const FALLBACK_SOURCES: readonly SourceCitation[] = [
  {
    id: "pl-vol-eic-letters-received-vol-1-1602-1613",
    source: "paper-lanterns",
    title: "Paper Lanterns — Letters Received by the East India Company, Vol. I (1896)",
    url: "https://archive.org/details/lettersreceivedb01east",
    license: "Public domain worldwide (diplomatic Paper Lanterns edition)",
    pdBasis: "pd-worldwide",
  },
  {
    id: "pl-vol-newton-bentley-1756",
    source: "paper-lanterns",
    title: "Paper Lanterns — Four Letters from Sir Isaac Newton to Doctor Bentley (1756)",
    url: "https://archive.org/details/fourlettersfroms00newt",
    license: "Public domain worldwide (diplomatic Paper Lanterns edition)",
    pdBasis: "pd-worldwide",
  },
  {
    id: "ak-book-from-akbar-to-aurangzeb",
    source: "akshara",
    title: "Project Akshara — W. H. Moreland, From Akbar to Aurangzeb (1923)",
    url: "https://archive.org/details/bwb_KV-449-199",
    license: "CC0 1.0 Universal (Public Domain Dedication; Project Akshara)",
    pdBasis: "cc0",
  },
  {
    id: "ak-book-economic-life-bengal-district-faridpur-1916",
    source: "akshara",
    title: "Project Akshara — J. C. Jack, The Economic Life of a Bengal District (1916)",
    url: "https://archive.org/details/economiclifeofbe00jackuoft",
    license: "CC0 1.0 Universal (Public Domain Dedication; Project Akshara)",
    pdBasis: "cc0",
  },
];

const CORE_CLEARANCES = [
  { id: "plEic1", pubYear: 1896, pdBasis: "pd-us" as const },
  { id: "plNewton", pubYear: 1756, authorDeathYear: 1727, pdBasis: "pd-worldwide" as const },
  { id: "plCortes", pubYear: 1908, pdBasis: "pd-us" as const },
  { id: "akMughal", pubYear: 1920, authorDeathYear: 1958, pdBasis: "pd-india" as const },
  { id: "akPeriplus", pubYear: 1912, authorDeathYear: 1932, pdBasis: "pd-worldwide" as const },
];

function extractCortesMarket(paperLib: string): string | undefined {
  const body = readPaperLanternsLetterBody(paperLib, "cortes-letters-vol1-1908", "letter-0003");
  if (!body) return undefined;
  const idx = body.indexOf("The city has many squares");
  if (idx < 0) return undefined;
  const slice = body.slice(idx, idx + 620);
  const sentence = /^([\s\S]{150,}[.!?])(?:\s|$)/.exec(slice);
  return sentence?.[1] ? sentence[1].trim() : slice;
}

type TextKey = keyof typeof FALLBACK_TEXTS;
type TableKey = keyof ArchiveExcerptBundle["tables"];

const TABLE_SPECS: Readonly<Record<TableKey, { bookId: string; tableId: string }>> = {
  moreland1607: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-001" },
  moreland1644Bales: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-002" },
  eicFirstBook1600: { bookId: "eic-first-letter-book-1600-1619", tableId: "tbl-012" },
  mysoreCrops1800: { bookId: "journey-from-madras-vol-i", tableId: "tbl-005" },
  faridpurProduce1916: {
    bookId: "economic-life-bengal-district-faridpur-1916",
    tableId: "tbl-003",
  },
  duttIndiaTrade1850s: { bookId: "economic-history-india-victorian-age-dutt", tableId: "tbl-020" },
};

function readLiveTables(aksharaLib: string): Partial<Record<TableKey, ArchivalTable>> {
  const result: Partial<Record<TableKey, ArchivalTable>> = {};
  for (const key of Object.keys(TABLE_SPECS) as TableKey[]) {
    const spec = TABLE_SPECS[key];
    const fb = FALLBACK_TABLES[key];
    const table = readAksharaCsvTable(aksharaLib, spec.bookId, spec.tableId, {
      title: fb.title,
      ...(fb.subtitle !== undefined ? { subtitle: fb.subtitle } : {}),
      citationId: fb.citationId,
    });
    if (table) result[key] = table;
  }
  return result;
}

function readLiveFields(paperLib: string, aksharaLib: string) {
  const letter = (book: string, prefix: string, maxChars = 640) =>
    readPaperLanternsLetter(paperLib, book, prefix, maxChars);
  const newton = letter("newton-bentley-1756", "letter-0001", 860);
  const texts: Record<TextKey, string | undefined> = {
    acehCharter1603: letter("eic-letters-received-vol-1-1602-1613", "letter-0001")?.excerpt,
    towersonBantam1607: letter("eic-letters-received-vol-1-1602-1613", "letter-0002")?.excerpt,
    newtonBentley1692: newton?.excerpt,
    cortesTenochtitlan1520: extractCortesMarket(paperLib),
    plinyVesuvius79: letter("fifty-famous-letters-1930", "letter-0011")?.excerpt,
    eatonOsaka1616: letter("eic-letters-received-vol-4-1616", "letter-0001")?.excerpt,
    cocksHirado1617: letter("eic-letters-received-vol-5-1617a", "letter-0001")?.excerpt,
    aurangzebPrince1680: letter("rukaat-i-alamgiri-aurangzeb-1908", "letter-0001")?.excerpt,
    tipuSeringapatam1785: letter("tipu-sultan-select-letters-1811", "letter-0002")?.excerpt,
    millEastIndia1857: letter("mill-letters-vol1-1910", "letter-0088")?.excerpt,
    faradayBasel1857: letter("faraday-schoenbein-1899", "letter-0124")?.excerpt,
    humboldtBerlin1857: letter("humboldt-varnhagen-letters-1860", "letter-0202")?.excerpt,
    tagoreLondon1913: letter("tagore-letters-to-a-friend-1928", "letter-0001")?.excerpt,
    gandhiMira1924: letter("bapu-mira-letters", "letter-0001")?.excerpt,
    sarkarMughal1920: readAksharaTextExcerpt(
      aksharaLib,
      "collections/general-heritage/mughal-administration/markdown/mughal-administration.md",
      "The Mughal administration presented a combination of Indian",
      600,
    ),
    periplusMuziris60: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/periplus-erythraean-sea/markdown/periplus-erythraean-sea.md",
      "Tyndis is of the Kingdom of Cerobothra",
      560,
    ),
    fosterSurat1664: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/english-factories-india-1661-1664-vol-11/markdown/english-factories-india-1661-1664-vol-11.md",
      "The 5th of this month comes an hot alarme",
      900,
    ),
    buchananMysore1800: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/journey-from-madras-vol-i/markdown/journey-from-madras-vol-i.md",
      "Throughout India there are three modes of sowing the seed of rice",
      640,
    ),
    jackFaridpur1916: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/economic-life-bengal-district-faridpur-1916/markdown/economic-life-bengal-district-faridpur-1916.md",
      "Weavers—a numerous class—",
      640,
    ),
  };
  return { texts, newtonModern: newton?.modernizedExcerpt, tables: readLiveTables(aksharaLib) };
}

function resolveWithFallback<K extends string, V>(
  live: Partial<Record<K, V | undefined>>,
  fallback: Record<K, V>,
): { merged: Record<K, V>; complete: boolean } {
  const keys = Object.keys(fallback) as K[];
  const merged = {} as Record<K, V>;
  let complete = true;
  for (const k of keys) {
    const val = live[k];
    if (val === undefined) complete = false;
    merged[k] = val ?? fallback[k];
  }
  return { merged, complete };
}

/**
 * Load verbatim primary texts & Akshara CSV tables when local archives exist (or `PALIMPSEST_ARCHIVES_DIR`),
 * falling back cleanly to pinned verbatim extracts for portable/CI builds.
 */
function loadPrimaryArchiveExcerpts(): ArchiveExcerptBundle {
  for (const meta of CORE_CLEARANCES) verifyArchiveClearance(meta);

  const root = process.env.PALIMPSEST_ARCHIVES_DIR ?? DEFAULT_ARCHIVES_DIR;
  const { texts, newtonModern, tables } = readLiveFields(
    join(root, "Paper Lanterns New/library"),
    join(root, "akshara_new_portable/akshara_library"),
  );
  const resolvedTexts = resolveWithFallback(texts, { ...FALLBACK_TEXTS });
  const resolvedTables = resolveWithFallback(tables, FALLBACK_TABLES);
  const live = resolvedTexts.complete && resolvedTables.complete && newtonModern !== undefined;

  return {
    ...resolvedTexts.merged,
    newtonBentley1692Modern:
      newtonModern ?? resolvedTexts.merged.newtonBentley1692.replace(/\u017f/g, "s"),
    tables: resolvedTables.merged,
    sourceMode: live ? "live-local-archives" : "pinned-fallback",
  };
}

/**
 * Load the complete verified archival corpus: verbatim excerpts, Akshara CSV tables, all 39 Paper
 * Lanterns volume summaries + stratified postmark dispatches, and all 43 Akshara book summaries.
 */
export function loadLocalArchivesCorpus(): LocalArchivesCorpus {
  const root = process.env.PALIMPSEST_ARCHIVES_DIR ?? DEFAULT_ARCHIVES_DIR;
  const excerpts = loadPrimaryArchiveExcerpts();
  const pl = loadPaperLanternsCorpus(root);
  const ak = loadAksharaCorpus(root);
  const liveCorpus = Boolean(pl && ak && excerpts.sourceMode === "live-local-archives");

  if (pl && ak && liveCorpus) {
    return {
      excerpts,
      paperLanternsVolumes: pl.volumes,
      postmarkDispatches: pl.dispatches,
      allLetters: pl.allLetters,
      aksharaBooks: ak.books,
      allTables: ak.allTables,
      paperLanternsTotalLetters: pl.totalLetters,
      aksharaTotalTables: ak.totalTables,
      sources: [...pl.sources, ...ak.sources],
      sourceMode: "live-local-archives",
    };
  }

  const fallbackDispatches = FALLBACK_DISPATCHES.map((d) => ({
    ...d,
    year: parseEpistolaryYear(d.dateline) ?? d.year,
  }));
  const regionByBook = new Map(FALLBACK_VOLUMES.map((v) => [v.bookId, v.region]));
  const allLetters: IndexedLetter[] = fallbackDispatches.map((d) => ({
    id: d.id,
    bookId: d.bookId,
    volumeTitle: d.volumeTitle,
    sender: d.sender,
    ...(d.recipient ? { recipient: d.recipient } : {}),
    dateline: d.dateline,
    year: d.year,
    origin: d.origin,
    incipit: d.incipit,
    region: regionByBook.get(d.bookId) ?? "europe",
    ...(d.dossierSlug ? { dossierSlug: d.dossierSlug } : {}),
  }));
  const allTables: IndexedAksharaTable[] = FALLBACK_AKSHARA_BOOKS.flatMap((b) =>
    b.sampleTableCaptions.map((caption, idx) => ({
      id: `${b.bookId}:tbl-${String(idx + 1).padStart(3, "0")}`,
      bookId: b.bookId,
      bookTitle: b.title,
      caption,
      arithmeticVerified: b.verifiedTablesCount > 0,
      focalYear: b.focalYear,
      region: b.region,
      coords: b.coords,
      ...(b.linkedDossierSlug ? { dossierSlug: b.linkedDossierSlug } : {}),
    })),
  );

  return {
    excerpts,
    paperLanternsVolumes: [...FALLBACK_VOLUMES],
    postmarkDispatches: fallbackDispatches,
    allLetters,
    aksharaBooks: [...FALLBACK_AKSHARA_BOOKS],
    allTables,
    paperLanternsTotalLetters: FALLBACK_VOLUMES.reduce((sum, v) => sum + v.letterCount, 0),
    aksharaTotalTables: FALLBACK_AKSHARA_BOOKS.reduce((sum, b) => sum + b.tablesCount, 0),
    sources: [...FALLBACK_SOURCES],
    sourceMode: "pinned-fallback",
  };
}

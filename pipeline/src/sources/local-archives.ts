import { existsSync } from "node:fs";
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
  michelangelo1507: string;
  pascalChristina1650: string;
  jacquelinePascal1648: string;
  sandcroftEic1615: string;
  antheunisSiam1616: string;
  connockJask1617: string;
  connockIsfahan1617: string;
  edgeworth1794: string;
  lambCanton1815: string;
  huxleyDarwin1859: string;
  zenobia272: string;
  faradayOzone1858: string;
  faradayTelegraph1854: string;
  millSuez1859: string;
  tagoreRamgarh1914: string;
  gandhiJinnah1944: string;
  nehruIndira1928: string;
  ramabaiJoshee1888: string;
  josheeCalcutta1881: string;
  montaguVariolation1717: string;
  herzogenberg1876: string;
  sevigneVersailles1676: string;
  abigailAdams1784: string;
  dostoevsky1839: string;
  sarojiniPatna1917: string;
  fitchFatehpur1585: string;
  fitchCochin1589: string;
  periplusGandhara60: string;
  rauschenbuschMadigas1899: string;
  tables: {
    moreland1607: ArchivalTable;
    moreland1644Bales: ArchivalTable;
    eicFirstBook1600: ArchivalTable;
    mysoreCrops1800: ArchivalTable;
    faridpurProduce1916: ArchivalTable;
    duttIndiaTrade1850s: ArchivalTable;
    alexandriaMaurya250bce: ArchivalTable;
    changanSogdiana750: ArchivalTable;
    srivijayaChola1025: ArchivalTable;
    cairoMamluk1450: ArchivalTable;
    vijayanagara1520: ArchivalTable;
    isfahanSilk1615: ArchivalTable;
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
    "I MOST mighty King of Dachem (Achin) and Sumatra to all persons that shall read this present writing, Greeting. In token of our especial friendship and upon many good considerations us moving and chiefly upon the contemplating of the gracious letters received from the most famous Queen of England: we of our especial mere motion do signify and declare to all people, that we have entertained into our friendship and holy league our well beloved the Sirinissima Reina de Englaterra to hold and keep true and faithful league with her according to the commendable course and law of all nations, unto whose subjects we wish much felicity, and therefore doth give and grant by these presents for us our heirs and successors as much as in us lieth to the said subjects of the most noble queen of England our confederate and every of them these Articles, grants, and privileges hereafter expressed and declared.",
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
  michelangelo1507:
    "Buonarroto,—I have no time to reply to thy last letter as it deserves, but thou mayst learn that I am well and shall soon have finished, and expect to win very great honour; all of which proceedeth from the grace of God. Directly I have completed my work I shall come to Florence, and then I will deal in such a way with all the matters of which thou writest that ye shall be satisfied, and Lodovico and Giovansimone as well.",
  pascalChristina1650:
    "If my health were equal to my wishes, I should desire personally to present to Your Majesty a work, the fruit of many years' labour, which I now beg leave, from this remote distance, to offer for Your Majesty's acceptance; and would not suffer any other hands than my own, to lay it at the feet of the greatest Princess in the world. This work, Madam, is a machine for making arithmetical calculations, without pen or counters.",
  jacquelinePascal1648:
    "We cannot tell whether this letter is to be interminable like our others; but we know that if we were to follow our inclinations, our letters to you would have no end. We have just received M. Saint Cyran's letter, “De la Vocation,” which has been lately published without “sanction or privilege,” and has given great offence to many. We are now reading it, and will send it afterwards to you. We shall be glad to have your opinion upon it, and that of my respected Father. It is a fine production.",
  sandcroftEic1615:
    "May it please you I have received here sixteen pounds, thirteen shillings and fourpence for the one-third part of my salary ; the other two-thirds I humbly entreat may go in joint stock. Likewise I would humbly entreat your Worships, when it shall please God you make division to other adventurers, that I may have leave to take out by my assignee Mr. John Ball such moneys as shall be due unto me by reason of two hundred and sixty five pounds adventured in joint stock, and this shall be your Worships' discharge.",
  antheunisSiam1616:
    "WORSHIPFUL, After salutations. These are to certify your Worship that the ship the Solomon, appointed by General Downton from Bantam to Patania and from thence to the Coast, is arrived in safety here in Musulpatam per month January. Her departure from Bantam to Patania was in July, the 24th, the master Hugh Bennett, for merchants George Chancey, Ralph Preston, Humphry Elkington, Timothy Mallery, etc. ; and had order to take Mr. John Gurney in at Patania for cape merchant and agent of the Coast, to whom their letters were directed, we being resident in Siam.",
  connockJask1617:
    "OUR duties humbly remembered. By this year's letters from your factors of Suratt your Honours will receive relation of our despatches thence for this port of Jasques and country of Persia, here with this prince and people to settle amity and trade to your Honours' behoof; and by effect of a letter, an old blank of His Majesty's, and in his royal name to be delivered this Sophey, treating to that effect, the copy whereof we here enclosed send you. Your capital hither brought to the purpose of this plantation amounteth to 6333l. 15s. 11d.",
  connockIsfahan1617:
    "RIGHT Honourable, In my other letters I had forgotten to put you in mind that by these your ships, and accordingly by every fleet thenafter, you send a fitting quantity of sheet lead, canvas and solder, whereby to preserve your silk from decay and rotting. Your cloth packed in lead doth well preserve, and without it I believe it would quite decay. This your Honours may not omit, lest the damage prove infinite in your goods rotting; your silks, I mean.",
  edgeworth1794:
    "There is a balloon hanging up, and another going to be put on the stocks; there is soap made, and making from a receipt in Nicholson's “Chemistry”; there is excellent ink made, and to be made by the same book; there is a cake of roses just squeezed in a vise, by my father, according to the advice of Madame De Lagaraye, the woman in the black cloak and ruffles, who weighs with unwearied scales, in the frontispiece of a book, which perhaps my aunt remembers, entitled “Chemie de Goût et de l'Odorat.” There are a set of accurate weights, just completed by the ingenious Messrs. Lovell and Henry Edgeworth, partners: for Henry is now a junior partner, and grown an inch and a half upon the strength of it in two months.",
  lambCanton1815:
    "Following your brother's example, I have just ventured one letter to Canton, and am now hazarding another (not exactly a duplicate) to St. Helena. The first was full of unprobable romantic fictions, fitting the remoteness of the mission it goes upon; in the present I mean to confine myself nearer to truth as you come nearer home. A correspondence with the uttermost parts of the earth necessarily involves in it some heat of fancy, it sets the brain agoing, but I can think on the half-way house tranquilly.",
  huxleyDarwin1859:
    "Since I read Von Bar’s essays, nine years ago, no work on Natural History Science I have met with has made so great an impression on me, and I do most heartily thank you for the great store of new views you have given me. Nothing, I think, can be better than the tone of the book, it impresses those who know nothing about the subject. As for your doctrine, I am prepared to go to the stake, if requisite, in support of Chapter IX, and most parts of Chapters X, XI and XII. . . .",
  zenobia272:
    "NO man ever yet presumed to command what thou hast done. Bravery, Aurelian, is the only means to bring about our ends in war. Thou requirest me to surrender this, my city of Palmyra, as if thou couldst be ignorant that my ancestor, Cleopatra, chose rather to die with the character of a queen than live a slave, of how great quality soever, to thy predecessor, Augustus. We wait for the succors of the Persians.",
  faradayOzone1858:
    "Warmest thanks, my dear friend, for your last kind letter: it has given me courage, and yet when I look into the journals about ozone and see how many things there are, which have been said by different men, and how thoroughly I have forgotten most of them: it makes me very doubtful of myself, for I cannot hold many points in hand at once, as I used to do, but I shall trust in your strength and kindness. I have repeated, as I said, some of your results.",
  faradayTelegraph1854:
    "By the bye I have lately been examining some very curious facts obtained with telegraph lines of which you will see a report in our proceedings in due time for I gave an account of them last Friday to our Members. They cover copper wire with Gutta Percha here (for insulation in submarine and other cases) so perfectly, that it remains beautifully insulated.",
  millSuez1859:
    "I have just sent to Parker for next month's Fraser a paper on Non-Intervention, in which there are some severe things said of Lord Palmerston's conduct in opposing the Suez Canal. That affair is damaging the character of England on the Continent more than most people are aware of; it is so direct a confirmation of the old and false ideas respecting the selfish foreign policy of England.",
  tagoreRamgarh1914:
    "Morning is simple, though infinitely more varied than night; for it is open and luminous. Night tries to hide and suppress all problems of reality, making the tyranny of dreams absolute. Light bares the heart of truth; and whatever is unformed or struggling, dying or dead is revealed, not merely at the side but at the root of all that is growing in strength and grace. We see all the contradictions, yet we feel the inner harmony; strife and struggle are everywhere, yet beauty is supreme.",
  gandhiJinnah1944:
    "Pandit Nehru told me yesterday that you were complaining to Maulana Sahib about the absence of any reply from me to your letter of the 5th November in reply to mine of the 19th October. The letter was received by me when I was pronounced by the Doctors to be seriously ill at Calcutta. The letter was shown to me three days after its receipt. Had I thought it necessarily called for a reply even though I was ill I would have sent one. I re-read the letter and I still think there was nothing useful that I could have said in reply.",
  nehruIndira1928:
    "WHEN you and I are together you often ask me questions about many things and I try to answer them. Now that you are at Mussoorie and I am in Allahabad we cannot have these talks. I am therefore going to write to you from time to time short accounts of the story of our earth and the many countries, great and small, in which it is divided. You have read a little about English history and Indian history. But England is only a little island and India, though a big country, is only a small part of the earth’s surface.",
  ramabaiJoshee1888:
    "My dear Mrs. Dall, — Dear Doctor Joshee was staying in Serampore when she invited me to come to her after my husband's sudden death. I did not know her personally at that time, but had some correspondence with her. My husband being of low caste, my marrying him was altogether against the country's custom, and we were despised and shunned by our most intimate friends and relatives.",
  josheeCalcutta1881:
    "My dear Aunt, — In my last I acknowledged your letter of July 3d. I beg to answer it now. I have no more of your letters to answer, and hope not to be in arrears in future. Your letter, that I am about to reply to, is so consoling and heart-soothing that it is most welcome. We are not yet free from troubles. During the last five months anxieties have arisen without and within. We were about to forget them, when another serious mishap occurred.",
  montaguVariolation1717:
    "The small-pox, so fatal and so general amongst us, is here entirely harmless by the invention of ingrafting, which is the term they give it. There is a set of old women who make it their business to perform the operation every autumn, in the month of September, when the great heat is abated.",
  herzogenberg1876:
    "Dear Herr Brahms,—Our friend Bertha assures me that you sent us kind messages, and expressed, at the same time, a wish to see Heinrich’s Variations on a Theme by Brahms. I am only too delighted to believe both her assertions. Heinrich did not want to bother you with the variations, thinking you must be so glad to hear nothing but the roar of the ocean and the lapping of the waves, that even printed, silent music must be unwelcome in your chosen solitary retreat.",
  sevigneVersailles1676:
    "We have a change of the scene here which will gratify you as much as all the world. I was at Versailles last Saturday with the Villarses. You know the Queen's toilet, the mass, and the dinner? Well, there is no need any longer of suffocating ourselves in the crowd to get a glimpse of their majesties at table.",
  abigailAdams1784:
    "My dear Lucy: I promised to write to you from the Hague, but your uncle's unexpected arrival at London prevented me. Your uncle purchased an excellent travelling coach in London, and hired a post chaise for our servants. In this manner we travelled from London to Dover, accommodated through England with the best of horses, postilions, and good carriages, clean, neat apartments, genteel entertainment, and prompt attendance.",
  dostoevsky1839:
    "Can you really think that your son is asking too much when he applies to you for an allowance ? God be my witness that not for self-interest, nor even in actual extremest need, could I ever wish to despoil you in any way. How bitter it is to have to ask my flesh and blood a favour which so heavily oppresses them ! I have my own head, my own hands. Were I but free and independent, I should never have asked you for so much as a kopeck—I should have inured myself to the bitterest poverty.",
  sarojiniPatna1917:
    "In this great country the Muslims came to make their home, not to carry spoils and to go back to their own home, but to build permanently here their home and create a new generation for the enrichment of the Motherland. How can they live separate from the people of the soil? Does history say that in the past they have so lived separate? Or rather it says that once having chosen to take up their abode in this land they became the children of the soil, the very flesh of our flesh and blood of our blood.",
  fitchFatehpur1585:
    "Agra and Fatepore are two very great cities, either of them much greater then London and very populous. Betweene Agra and Fatepore are 12 miles, and all the way is a market of victuals and other things, as full as though a man were still in a towne, and so many people as if a man were in a market.",
  fitchCochin1589:
    "And the fleete which commeth every yeere from Portugal, which be foure, five, or sixe great shippes, commeth first hither. And they come for the most part in September, and remaine there fortie or fiftie dayes ; and then goe to Cochin, where they lade their pepper for Portugall. Oftentimes they lade one in Goa ; the rest goe to Cochin, which is from Goa an hundred leagues southward. Goa standeth in the countrey of Hidalcan, who lieth in the countrey sixe or seven dayes journey. His chiefe citie is called Bisapor.",
  periplusGandhara60:
    "The country inland from Barygaza is inhabited by numerous tribes, such as the Arattii, the Arachosii, the Gandaræi and the people of Poclais, in which is Bucephalus Alexandria. Above these is the very warlike nation of the Bactrians, who are under their own king.",
  rauschenbuschMadigas1899:
    "Many a day I passed with a group of Madigas before me, listening to their legends, hearing about their cults. I received glimpses of life in the Indian village community, and I felt the heart-beat of the religious life of the common people of India. The Madigas are among the humblest and most despised of the Pariahs of Southern India. They are the leather workers in the Telugu country. For centuries they have tanned hides, sewed sandals, prepared leather buckets for the wells of the Sudras, and made trappings for their bullocks.",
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
  alexandriaMaurya250bce: {
    title: "Hellenistic, Parthian & Mauryan Synchronistic Table (c. 280 BCE–48 CE)",
    subtitle: "Vincent A. Smith, Early History of India (1924), Appendix L",
    columns: [
      "BCE / CE",
      "Syria",
      "Bactria",
      "Parthia (Persia)",
      "N.W. Frontier & Kābul",
      "Interior India",
      "Remarks",
    ],
    rows: [
      ["280", "Antiochos Soter acc.", "", "", "", "", "Death of Asoka."],
      ["262 or 261", "Antiochos Theos acc.", "", "", "", "", ""],
      ["c. 250", "", "Diodotos I acc.", "", "", "", ""],
      ["c. 248", "", "", "Arsakes I acc.", "", "", ""],
      [
        "c. 246",
        "Seleukos Kallinikos acc. (Antiochos Hierax, rival)",
        "",
        "",
        "} Maurya dynasty",
        "} Maurya dynasty",
        "Recognition of Bactrian independence.",
      ],
      ["c. 245", "", "Diodotos II acc.", "", "", "", ""],
      ["c. 232-1", "", "", "", "", "", ""],
      ["c. 230", "", "Euthydêmos acc.", "", "", "", ""],
      ["223", "", "", "", "", "", ""],
      [
        "c. 208",
        "Antiochos III (the Great)",
        "",
        "",
        "",
        "",
        "Invasion of Kābul by Antiochos the Great.",
      ],
      ["c. 206", "", "", "", "", "", ""],
      [
        "c. 200–190",
        "",
        "",
        "",
        "Demetrios | Euthydêmos II",
        "Antimachos",
        "Indian conquests of Demetrios.",
      ],
      ["c.190–180", "Seleukos Philopator acc.", "", "", "", "Pantaleon Agathokles", ""],
      ["187", "", "", "", "", "Pushyamitra Śunga acc.", ""],
      ["185", "", "", "", "", "", ""],
      ["c. 175", "", "Eukratides acc.", "", "", "", ""],
    ],
    sourceBookId: "early-history-of-india-1924",
    printedFolio: "259",
    arithmeticVerified: false,
    totalBookTables: 15,
    citationId: "akSmith1924",
  },
  changanSogdiana750: {
    title: "Seventh-Century Chronology: Xuanzang, Harsha & Tang Relations",
    subtitle: "Vincent A. Smith, Early History of India (1924), 600–699 CE register",
    columns: ["Year (CE)", "Historical Event"],
    rows: [
      ["600", "Hiuen Tsang, Chinese pilgrim, born."],
      ["c. 600", "Persecution of Buddhism by Śaśāṅka."],
      ["605", "Rājya-vardhana, Rāja of Thānēsar, acc."],
      ["606", "Harsha-vardhana, Rāja of Thānēsar, acc."],
      ["606–12", "Conquest of Northern India by Harsha."],
      ["608", "Pulakeśin II Chalukya, acc."],
      ["609", "Pulakeśin II Chalukya, crowned."],
      ["Oct. 612", "Harsha crowned; his era established, as from 606."],
      ["615", "Kubja Vishṇu-vardhana (Vishamasiddhi), viceroy of Vengī."],
      ["618", "Kao-tsu, first T‘ang emperor of China, acc."],
      ["619–20", "Ganjām inscription of Śaśāṅka."],
      ["c. 620", "Defeat of Harsha by Pulakeśin II Chalukya."],
      ["622", "Muhammadan era of the Hijra or ‘flight’."],
      ["627", "T‘ai Tsung, emperor of China, acc."],
      ["628–9", "Banskhera inscription of Harsha."],
      ["629", "Hiuen Tsang began his travels."],
    ],
    sourceBookId: "early-history-of-india-1924",
    printedFolio: "373",
    arithmeticVerified: false,
    totalBookTables: 15,
    citationId: "akSmith1924",
  },
  srivijayaChola1025: {
    title: "Bay of Bengal Vessel Classes: Yuktikalpataru Proportions",
    subtitle: "Radhakumud Mookerji, Indian Shipping (1912), ordinary hulls in cubits",
    columns: ["Vessel Class", "Length (cubits)", "Breadth (cubits)", "Height (cubits)"],
    rows: [
      ["(1) Kshudrā", "16", "4", "4"],
      ["(2) Madhyamā", "24", "12", "8"],
      ["(3) Bhīmā", "40", "20", "20"],
      ["(4) Chapalā", "48", "24", "24"],
      ["(5) Patalā", "64", "32", "32"],
      ["(6) Bhayā", "72", "36", "36"],
      ["(7) Dīrghā", "88", "44", "44"],
      ["(8) Patraputā", "96", "48", "48"],
      ["(9) Garbharā", "112", "56", "56"],
      ["(10) Mantharā", "120", "60", "60"],
    ],
    sourceBookId: "indian-shipping",
    printedFolio: "22",
    arithmeticVerified: false,
    totalBookTables: 7,
    citationId: "akMookerji1912",
  },
  cairoMamluk1450: {
    title: "Indian Ocean Pepper, Saltpetre & Diamond Return Cargoes (1620s)",
    subtitle:
      "W. H. Moreland (1923); comparative Dutch factory cargo along the Red Sea–Surat spice corridor",
    columns: ["Goods", "Quantities", "Value in Guilders"],
    rows: [
      ["Pepper", "About 156,000 lb. avoird.", "36,457"],
      ["Saltpetre", "About 47,500 „ „", "2,964"],
      ["Saltpetre refined .", "About 8,700 „ „", "1,170"],
      ["Diamonds", "", "1,326"],
      ["Borax", "„ 650 lb. avoird.", "175"],
      ["Yarn", "„ 5,400 „ „", "2,390"],
      ["Guinea cloth", "65,000 yards", "11,918"],
      ["Moorees", "900 pieces (length not given)", "3,154"],
      ["Betilles", "100 „ =1200 yards", "1,200"],
      ["", "", "60,754"],
      ["", "Miscell. charges, and some small errors", "2,000"],
      ["", "Value of cargo", "62,754"],
    ],
    sourceBookId: "from-akbar-to-aurangzeb",
    printedFolio: "320",
    arithmeticVerified: true,
    totalBookTables: 27,
    citationId: "akMoreland1623",
  },
  vijayanagara1520: {
    title: "Tuluva & Sangama Royal Succession of Vijayanagara",
    subtitle: "Francis Buchanan, Journey from Madras Vol. III (1807), chronicle register",
    columns: ["Vijayanagara Sovereign", "Status", "Reign Length"],
    rows: [
      ["Buca Ráyar", "reigned", "14 years."],
      ["Vijia Buca Ráya", "", "13"],
      ["Hari-hara R.", "", "14"],
      ["Casi Deva R.", "", "8"],
      ["Rama Deva R.", "", "7"],
      ["Virupacshi R.", "", "5"],
      ["Malica Argina R.", "", "7"],
      ["Rama Chandra Ráyar", "", "9"],
      ["Shalava Conda Deva Maha Rájá", "", "14"],
      ["Deva Ráya Maha Rájá", "", "15"],
      ["Cambudia Deva M. R.", "", "5"],
      ["Comara Cambudia M. R.", "", "4"],
      ["Sholava Canterua Deva M. R.", "", "6"],
      ["Sholava Narasingha Deva M. R.", "", "40"],
      ["Imudia Dharma Ráyar", "", "11"],
      ["Piravida Deva Maha Ráya", "", "30"],
    ],
    sourceBookId: "journey-from-madras-vol-iii",
    printedFolio: "476",
    arithmeticVerified: false,
    totalBookTables: 70,
    citationId: "akBuchanan1807v3",
  },
  isfahanSilk1615: {
    title: "Asian Indigo Prices in the London Market by Source (1609–1646)",
    subtitle:
      "W. H. Moreland (1923); comparative Biana, Sarkhej, Sind & Coromandel pricing in Safavid–Mughal trade",
    columns: ["Period", "Biana (s. d)", "Sarkhej (s. d)", "Sind (s. d)", "Coromandel (s. d)"],
    rows: [
      ["c. 1609", "8 0", "5 0", "Not on the market.", ""],
      ["1620–30", "5 6 to 6 0", "4 0 to 4 6", "Not on the market.", "„"],
      ["c. 1646", "4 0", "3 4", "3 4", "1 3"],
      ["c. 1655", "6 0", "4 0", "", "1 5½"],
    ],
    sourceBookId: "from-akbar-to-aurangzeb",
    printedFolio: "111",
    arithmeticVerified: false,
    totalBookTables: 27,
    citationId: "akMoreland1623",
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

type TextKey = keyof typeof FALLBACK_TEXTS;
type TableKey = keyof ArchiveExcerptBundle["tables"];

const TABLE_SPECS: Readonly<
  Record<
    TableKey,
    { bookId: string; tableId: string; columns?: readonly string[]; skipRows?: number }
  >
> = {
  moreland1607: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-001" },
  moreland1644Bales: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-002" },
  eicFirstBook1600: { bookId: "eic-first-letter-book-1600-1619", tableId: "tbl-012" },
  mysoreCrops1800: { bookId: "journey-from-madras-vol-i", tableId: "tbl-005" },
  faridpurProduce1916: {
    bookId: "economic-life-bengal-district-faridpur-1916",
    tableId: "tbl-003",
  },
  duttIndiaTrade1850s: { bookId: "economic-history-india-victorian-age-dutt", tableId: "tbl-020" },
  alexandriaMaurya250bce: {
    bookId: "early-history-of-india-1924",
    tableId: "tbl-008",
    columns: [
      "BCE / CE",
      "Syria",
      "Bactria",
      "Parthia (Persia)",
      "N.W. Frontier & Kābul",
      "Interior India",
      "Remarks",
    ],
  },
  changanSogdiana750: {
    bookId: "early-history-of-india-1924",
    tableId: "tbl-012",
    columns: ["Year (CE)", "Historical Event"],
  },
  srivijayaChola1025: {
    bookId: "indian-shipping",
    tableId: "tbl-001",
    columns: ["Vessel Class", "Length (cubits)", "Breadth (cubits)", "Height (cubits)"],
  },
  cairoMamluk1450: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-021" },
  vijayanagara1520: {
    bookId: "journey-from-madras-vol-iii",
    tableId: "tbl-051",
    columns: ["Vijayanagara Sovereign", "Status", "Reign Length"],
  },
  isfahanSilk1615: { bookId: "from-akbar-to-aurangzeb", tableId: "tbl-008" },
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
      ...(spec.columns !== undefined ? { columns: spec.columns } : {}),
      ...(spec.skipRows !== undefined ? { skipRows: spec.skipRows } : {}),
    });
    if (table) result[key] = table;
  }
  return result;
}

/**
 * Resolve any verified table across all 66 Akshara books by `(bookId, tableId)`, falling back
 * to the pinned `ArchivalTable` when local archives are absent (CI/portable mode).
 */
export function resolveArchivalTable(
  spec: {
    bookId: string;
    tableId: string;
    title: string;
    subtitle?: string;
    citationId: string;
    columns?: readonly string[];
    skipRows?: number;
    fallback: ArchivalTable;
  },
  archivesRoot = process.env.PALIMPSEST_ARCHIVES_DIR ?? DEFAULT_ARCHIVES_DIR,
): ArchivalTable {
  const aksharaLib = join(archivesRoot, "akshara_new_portable/akshara_library");
  const live = readAksharaCsvTable(aksharaLib, spec.bookId, spec.tableId, {
    title: spec.title,
    ...(spec.subtitle !== undefined ? { subtitle: spec.subtitle } : {}),
    citationId: spec.citationId,
    ...(spec.columns !== undefined ? { columns: spec.columns } : {}),
    ...(spec.skipRows !== undefined ? { skipRows: spec.skipRows } : {}),
  });
  return live ?? spec.fallback;
}

function readLiveFields(paperLib: string, aksharaLib: string) {
  const letter = (book: string, prefix: string, maxChars = 640, marker?: string) =>
    readPaperLanternsLetter(paperLib, book, prefix, maxChars, marker);
  const newton = letter("newton-bentley-1756", "letter-0001", 860);
  const texts: Record<TextKey, string | undefined> = {
    acehCharter1603: readAksharaTextExcerpt(
      paperLib,
      "indian-epistolary-heritage/eic-letters-received-vol-1-1602-1613/markdown/eic-letters-received-vol-1-1602-1613.md",
      "I MOST mighty King of Dachem",
      940,
    ),
    towersonBantam1607: letter(
      "eic-letters-received-vol-1-1602-1613",
      "letter-0001",
      640,
      "My last unto your Worships of the 4th October 1607",
    )?.excerpt,
    newtonBentley1692: newton?.excerpt,
    cortesTenochtitlan1520: letter(
      "cortes-letters-vol1-1908",
      "letter-0003",
      620,
      "The city has many squares",
    )?.excerpt,
    plinyVesuvius79: letter("fifty-famous-letters-1930", "letter-0011")?.excerpt,
    eatonOsaka1616: letter("eic-letters-received-vol-4-1616", "letter-0001")?.excerpt,
    cocksHirado1617: letter("eic-letters-received-vol-5-1617a", "letter-0001")?.excerpt,
    aurangzebPrince1680: letter("rukaat-i-alamgiri-aurangzeb-1908", "letter-0001")?.excerpt,
    tipuSeringapatam1785: letter(
      "tipu-sultan-select-letters-1811",
      "letter-0003",
      640,
      "PROPOSE to the merchants of Muscat",
    )?.excerpt,
    millEastIndia1857: letter(
      "mill-letters-vol1-1910",
      "letter-0087",
      640,
      "J'ai tardé trop longtemps, mon cher M. Villari",
    )?.excerpt,
    faradayBasel1857: letter("faraday-schoenbein-1899", "letter-0124")?.excerpt,
    humboldtBerlin1857: letter(
      "humboldt-varnhagen-letters-1860",
      "letter-0200",
      640,
      "How should I deny myself the pleasure",
    )?.excerpt,
    tagoreLondon1913: letter("tagore-letters-to-a-friend-1928", "letter-0001")?.excerpt,
    gandhiMira1924: letter("bapu-mira-letters", "letter-0001")?.excerpt,
    michelangelo1507: letter("michelangelo-letters-1913", "letter-0020", 520)?.excerpt,
    pascalChristina1650: letter("pascal-miscellaneous-writings-1849", "letter-0015", 580)?.excerpt,
    jacquelinePascal1648: letter("pascal-miscellaneous-writings-1849", "letter-0002", 540)?.excerpt,
    sandcroftEic1615: letter(
      "eic-letters-received-vol-3-1615",
      "letter-0006",
      560,
      "May it please you I have received here sixteen pounds",
    )?.excerpt,
    antheunisSiam1616: letter("eic-letters-received-vol-4-1616", "letter-0007", 650)?.excerpt,
    connockJask1617: letter("eic-letters-received-vol-5-1617a", "letter-0010", 560)?.excerpt,
    connockIsfahan1617: letter("eic-letters-received-vol-6-1617b", "letter-0010", 560)?.excerpt,
    edgeworth1794: letter(
      "nineteenth-century-letters-1919",
      "letter-0003",
      720,
      "There is a balloon hanging up",
    )?.excerpt,
    lambCanton1815: letter("nineteenth-century-letters-1919", "letter-0067", 560)?.excerpt,
    huxleyDarwin1859: letter("fifty-famous-letters-1930", "letter-0047", 560)?.excerpt,
    zenobia272: letter("fifty-famous-letters-1930", "letter-0014", 480)?.excerpt,
    faradayOzone1858: letter("faraday-schoenbein-1899", "letter-0136", 540)?.excerpt,
    faradayTelegraph1854: letter(
      "faraday-schoenbein-1899",
      "letter-0101",
      460,
      "By the bye I have lately been examining",
    )?.excerpt,
    millSuez1859: letter(
      "mill-letters-vol1-1910",
      "letter-0112",
      520,
      "I have just sent to Parker for next month",
    )?.excerpt,
    tagoreRamgarh1914: letter("tagore-letters-to-a-friend-1928", "letter-0014", 540)?.excerpt,
    gandhiJinnah1944: letter("gandhi-famous-letters-1947", "letter-0020", 560)?.excerpt,
    nehruIndira1928: letter("nehru-father-daughter-letters-1929", "letter-0001", 560)?.excerpt,
    ramabaiJoshee1888: letter("anandabai-joshee-life-letters-1888", "letter-0001", 480)?.excerpt,
    josheeCalcutta1881: letter("anandabai-joshee-life-letters-1888", "letter-0002", 480)?.excerpt,
    montaguVariolation1717: letter(
      "selected-english-letters-1914",
      "letter-0009",
      580,
      "The small-pox, so fatal",
    )?.excerpt,
    herzogenberg1876: letter("brahms-herzogenberg-1909", "letter-0002", 500)?.excerpt,
    sevigneVersailles1676: letter("literature-in-letters-1870", "letter-0001", 520)?.excerpt,
    abigailAdams1784: letter("literature-in-letters-1870", "letter-0035", 500)?.excerpt,
    dostoevsky1839: letter("dostoevsky-family-friends-1914", "letter-0001", 520)?.excerpt,
    sarkarMughal1920: readAksharaTextExcerpt(
      aksharaLib,
      "collections/general-heritage/mughal-administration/markdown/mughal-administration.md",
      "The Mughal administration presented a combination of Indian",
      600,
    ),
    periplusMuziris60: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/periplus-erythraean-sea/markdown/periplus-erythraean-sea.md",
      "54\\. Tyndis is of the Kingdom of Cerobothra",
      526,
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
    sarojiniPatna1917: readAksharaTextExcerpt(
      aksharaLib,
      "collections/general-heritage/speeches-writings-sarojini-naidu/markdown/speeches-writings-sarojini-naidu.md",
      "In this great country the Muslims came to make their home",
      515,
    ),
    fitchFatehpur1585: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/early-travels-in-india-1583-1619/markdown/early-travels-in-india-1583-1619.md",
      "Agra and Fatepore are two very great cities",
      560,
    ),
    fitchCochin1589: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/early-travels-in-india-1583-1619/markdown/early-travels-in-india-1583-1619.md",
      "And the fleete which commeth every yeere from Portugal",
      560,
    ),
    periplusGandhara60: readAksharaTextExcerpt(
      aksharaLib,
      "collections/indian-economic-history/periplus-erythraean-sea/markdown/periplus-erythraean-sea.md",
      "The country inland from Barygaza is inhabited by numerous tribes",
      540,
    ),
    rauschenbuschMadigas1899: readAksharaTextExcerpt(
      aksharaLib,
      "collections/general-heritage/while-sewing-sandals/markdown/while-sewing-sandals.md",
      '<span class="sc">Many</span> a day I passed with a group of Madigas',
      540,
    ),
  };
  return { texts, newtonModern: newton?.modernizedExcerpt, tables: readLiveTables(aksharaLib) };
}

/**
 * Live values where present, pinned ones elsewhere, and the keys that had no live value.
 * @internal exported for tests
 */
export function resolveWithFallback<K extends string, V>(
  live: Partial<Record<K, V | undefined>>,
  fallback: Record<K, V>,
): { merged: Record<K, V>; missing: K[] } {
  const merged = {} as Record<K, V>;
  const missing: K[] = [];
  for (const k of Object.keys(fallback) as K[]) {
    const val = live[k];
    if (val === undefined) missing.push(k);
    merged[k] = val ?? fallback[k];
  }
  return { merged, missing };
}

/**
 * Load verbatim primary texts & Akshara CSV tables when local archives exist (or `PALIMPSEST_ARCHIVES_DIR`),
 * falling back cleanly to pinned verbatim extracts for portable/CI builds.
 */
function loadPrimaryArchiveExcerpts(): ArchiveExcerptBundle {
  for (const meta of CORE_CLEARANCES) verifyArchiveClearance(meta);

  const root = process.env.PALIMPSEST_ARCHIVES_DIR ?? DEFAULT_ARCHIVES_DIR;
  const paperLib = join(root, "Paper Lanterns New/library");
  const aksharaLib = join(root, "akshara_new_portable/akshara_library");
  const { texts, newtonModern, tables } = readLiveFields(paperLib, aksharaLib);
  const resolvedTexts = resolveWithFallback(texts, { ...FALLBACK_TEXTS });
  const resolvedTables = resolveWithFallback(tables, FALLBACK_TABLES);
  const missing: string[] = [...resolvedTexts.missing, ...resolvedTables.missing];
  if (newtonModern === undefined) missing.push("newtonBentley1692Modern");
  // With the archives present, one moved passage would silently drop every letter and table from
  // the build (2026-12-05: a renumbered letter halved search). Stop and name what moved instead.
  if (missing.length > 0 && (existsSync(paperLib) || existsSync(aksharaLib))) {
    throw new Error(
      `Local archives found at ${root}, but these quoted passages are missing or moved: ${missing.join(", ")}. Update their paths in pipeline/src/sources/local-archives.ts, or point PALIMPSEST_ARCHIVES_DIR at an empty folder for a pinned-only build.`,
    );
  }
  const live = missing.length === 0;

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

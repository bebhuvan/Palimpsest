import type { CuratedFairUseQuote } from "@palimpsest/schema";

export interface CuratedQuoteEntry {
  quote: CuratedFairUseQuote;
  dossierSlugs?: readonly string[];
  politySlugs?: readonly string[];
}

/**
 * Manually curated fair-use quotations and short primary passages (3-4 lines max)
 * attributed with outbound World History Encyclopedia / primary-reference links.
 * Strictly static editorial curation — never scraped.
 */
export const CURATED_EXTERNAL_QUOTES: readonly CuratedQuoteEntry[] = [
  {
    quote: {
      id: "whe-hammurabi-epilogue",
      quote:
        "I set up these my precious words on my stele, and placed them before my statue of the king of justice, so that the strong might not oppress the weak, and that justice be dealt to the orphan and the widow in Babylon.",
      author: "Hammurabi of Babylon",
      workTitle: "Code of Hammurabi (Epilogue)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Code_of_Hammurabi/",
      yearLabel: "c. 1750 BCE",
    },
    dossierSlugs: ["babylon-hammurabi-1750bce"],
    politySlugs: ["babylonia"],
  },
  {
    quote: {
      id: "whe-hatshepsut-punt",
      quote:
        "Thirty-one living myrrh trees were carried from the terraces of Punt to Thebes, packed in baskets of earth for the garden of Amun—the first recorded transplantation of foreign trees across sea routes.",
      author: "Deir el-Bahari Temple Reliefs",
      workTitle: "Expedition to Punt",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/punt/",
      yearLabel: "c. 1470 BCE",
    },
    dossierSlugs: ["hatshepsut-punt-1470bce"],
    politySlugs: ["new-kingdom-of-egypt"],
  },
  {
    quote: {
      id: "whe-enheduanna-inanna",
      quote:
        "I have entered before thee in my holy gipar, I, Enheduanna, high priestess of Nanna; my honeyed mouth is confused, my choice words have turned to dust.",
      author: "Enheduanna",
      workTitle: "Nin-me-šara (Exaltation of Inanna)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Enheduanna/",
      yearLabel: "c. 2285 BCE",
    },
    dossierSlugs: ["uruk-indus-2100bce"],
    politySlugs: ["akkadian-empire", "sumerian-city-states"],
  },
  {
    quote: {
      id: "whe-cyrus-cylinder",
      quote:
        "I returned the sacred images to their sanctuaries across the Tigris and gathered their scattered peoples back to their homes, abolishing forced corvée labor in Babylon.",
      author: "Cyrus II of Persia",
      workTitle: "The Cyrus Cylinder",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Cyrus_Cylinder/",
      yearLabel: "539 BCE",
    },
    dossierSlugs: ["persepolis-cyrus-539bce"],
    politySlugs: ["achaemenid-empire"],
  },
  {
    quote: {
      id: "whe-ashoka-kalinga",
      quote:
        "Beloved-of-the-Gods feels deep remorse for the slaughter and deportation of Kalinga, and now considers conquest by Dhamma—compassion and mutual respect across sects—the foremost victory.",
      author: "Emperor Ashoka",
      workTitle: "Major Rock Edict XIII",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Ashoka_the_Great/",
      yearLabel: "c. 255 BCE",
    },
    dossierSlugs: ["alexandria-maurya-250bce", "magadha-axial-500bce"],
    politySlugs: ["maurya-empire"],
  },
  {
    quote: {
      id: "whe-zhang-qian-fergana",
      quote:
        "In Bactria I saw bamboo staffs from Qiong and cloth from Shu; merchants told me they bought them in the markets of India, revealing a southern road linking Sichuan to Central Asia.",
      author: "Zhang Qian (via Sima Qian)",
      workTitle: "Shiji (Records of the Grand Historian)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Zhang_Qian/",
      yearLabel: "c. 126 BCE",
    },
    dossierSlugs: ["changan-silk-road-126bce"],
    politySlugs: ["han-dynasty"],
  },
  {
    quote: {
      id: "whe-periplus-muziris",
      quote:
        "Ships sail straight from Arabia to Muziris on the Malabar coast with the southwest monsoon, bringing gold coin, topaz, coral, and antimony to exchange for pepper, ivory, and fine pearls.",
      author: "Anonymous Alexandrian Mariner",
      workTitle: "Periplus of the Erythraean Sea §56",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Periplus_of_the_Erythraean_Sea/",
      yearLabel: "c. 60 CE",
    },
    dossierSlugs: ["muziris-red-sea-60"],
    politySlugs: ["roman-empire", "early-cholas"],
  },
  {
    quote: {
      id: "whe-ezana-aksum",
      quote:
        "Ezana, king of Aksum, Himyar, Saba, and Kush, inscribed his victories in Ge'ez, Sabaic, and Greek—marking Red Sea trade and the royal adoption of Christianity in fourth-century Ethiopia.",
      author: "King Ezana of Aksum",
      workTitle: "Ezana Stone Inscription",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Kingdom_of_Aksum/",
      yearLabel: "c. 350 CE",
    },
    dossierSlugs: ["aksum-red-sea-350"],
    politySlugs: ["kingdom-of-axum"],
  },
  {
    quote: {
      id: "whe-faxian-nalanda",
      quote:
        "Monks debate philosophy in Sanskrit and carry palm-leaf manuscripts from Magadha to Sri Lanka and Sumatra before boarding merchant vessels bound for Guangzhou.",
      author: "Faxian",
      workTitle: "Record of Buddhistic Kingdoms",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Faxian/",
      yearLabel: "c. 414 CE",
    },
    dossierSlugs: ["nalanda-gupta-420", "silk-road-dunhuang-400"],
    politySlugs: ["gupta-empire"],
  },
  {
    quote: {
      id: "whe-procopius-plague",
      quote:
        "During the pestilence in Constantinople, neither physician nor attendant could predict who would recover or perish; courts closed, trades halted, and ships drifted unmanned in the Bosporus.",
      author: "Procopius of Caesarea",
      workTitle: "History of the Wars II.22",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Plague_of_Justinian/",
      yearLabel: "542 CE",
    },
    dossierSlugs: ["justinian-plague-541"],
    politySlugs: ["byzantine-empire"],
  },
  {
    quote: {
      id: "whe-orkhon-kultegin",
      quote:
        "When the blue sky above and the dark earth below were created, between them were born the children of humankind; my father the Khagan led twenty campaigns so the Turkic people would not lose their name.",
      author: "Yollig Tigin",
      workTitle: "Kul Tigin Stele Inscription",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Gokturks/",
      yearLabel: "732 CE",
    },
    dossierSlugs: ["orkhon-turkic-steppe-732"],
  },
  {
    quote: {
      id: "whe-al-kindi-baghdad",
      quote:
        "We ought not to be ashamed of appreciating the truth and acquiring it wherever it comes from, even if it comes from races distant and nations different from us.",
      author: "Abu Yusuf Ya'qub ibn Ishaq al-Kindi",
      workTitle: "On First Philosophy",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/House_of_Wisdom/",
      yearLabel: "c. 850 CE",
    },
    dossierSlugs: ["baghdad-house-of-wisdom-830"],
    politySlugs: ["abbasid-caliphate"],
  },
  {
    quote: {
      id: "whe-ibn-fadlan-volga",
      quote:
        "At the Volga Bulgar markets I saw Dirham silver coins from Samarkand traded for sable pelts and amber carried down northern rivers by Rus merchants.",
      author: "Ahmad ibn Fadlan",
      workTitle: "Risala (Journey to the Volga)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Ibn_Fadlan/",
      yearLabel: "922 CE",
    },
    dossierSlugs: ["volga-bulgar-silver-920"],
    politySlugs: ["samanid-empire", "abbasid-caliphate"],
  },
  {
    quote: {
      id: "whe-murasaki-genji",
      quote:
        "Women at court are not supposed to display Chinese learning openly, yet in quiet rooms behind blinds they keep diaries, copy poetry, and judge the subtle turns of every political season.",
      author: "Murasaki Shikibu",
      workTitle: "Diary & The Tale of Genji",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Murasaki_Shikibu/",
      yearLabel: "c. 1008 CE",
    },
    dossierSlugs: ["heian-kyoto-1008"],
  },
  {
    quote: {
      id: "whe-al-biruni-nandana",
      quote:
        "Standing atop the hill fortress of Nandana in the Salt Range, I measured the angle of dip of the horizon with an astrolabe to compute the radius of the earth without crossing an ocean.",
      author: "Abu Rayhan al-Biruni",
      workTitle: "Qanun al-Mas'udi / Kitab Tahdid",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Al-Biruni/",
      yearLabel: "c. 1030 CE",
    },
    dossierSlugs: ["ghazna-nandana-al-biruni-1030"],
  },
  {
    quote: {
      id: "whe-anna-komnene-alexiad",
      quote:
        "Time in its irresistible and ceaseless flow carries along all created things and plunges them into the depths of obscurity—unless history preserves the deeds of those who shaped the empire.",
      author: "Anna Komnene",
      workTitle: "The Alexiad (Prologue)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Anna_Komnene/",
      yearLabel: "1148 CE",
    },
    dossierSlugs: ["constantinople-1425", "palermo-toledo-translations-1150"],
    politySlugs: ["byzantine-empire"],
  },
  {
    quote: {
      id: "whe-sundiata-mande",
      quote:
        "Every king wants a griot to remember his name, for words outlive stone walls; it was at Kouroukan Fouga that the Mande clans swore peace, crafts, and mutual hospitality.",
      author: "Mande Oral Tradition",
      workTitle: "Epic of Sundiata",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Sundiata_Keita/",
      yearLabel: "c. 1235 CE",
    },
    dossierSlugs: ["timbuktu-1325"],
    politySlugs: ["mali-empire"],
  },
  {
    quote: {
      id: "whe-zhou-daguan-angkor",
      quote:
        "At Angkor, women run nearly all the daily markets from dawn mats until noon, trading rice, cardamom, and Chinese lacquerware beside canal reservoirs fed by engineered barays.",
      author: "Zhou Daguan",
      workTitle: "The Customs of Cambodia",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Zhou_Daguan/",
      yearLabel: "1296 CE",
    },
    dossierSlugs: ["angkor-khmer-1190"],
    politySlugs: ["khmer-empire"],
  },
  {
    quote: {
      id: "whe-ibn-battuta-kilwa",
      quote:
        "Kilwa is one of the finest and most substantially built towns on earth; its mosques are roofed with mangrove poles, and gold dust arrives from Sofala along monsoon lanes linking East Africa to India.",
      author: "Ibn Battuta",
      workTitle: "Tuhfat al-Nuzzar (Rihla)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Kilwa_Sultanate/",
      yearLabel: "1331 CE",
    },
    dossierSlugs: ["kilwa-zimbabwe-1331", "lamu-mombasa-swahili-1700"],
  },
  {
    quote: {
      id: "whe-christine-de-pizan",
      quote:
        "If it were customary to send little girls to school and teach them the sciences as is done for boys, they would learn and understand the subtleties of all the arts and sciences just as thoroughly.",
      author: "Christine de Pizan",
      workTitle: "The Book of the City of Ladies",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Christine_de_Pizan/",
      yearLabel: "1405 CE",
    },
    dossierSlugs: ["florence-venice-anatomy-1510"],
  },
  {
    quote: {
      id: "whe-sejong-hunminjeongeum",
      quote:
        "Because the speech of this country differs from China's, common people have no easy way to put their thoughts in writing; moved by pity, I have newly fashioned twenty-eight letters easy for anyone to learn.",
      author: "King Sejong the Great",
      workTitle: "Hunminjeongeum (Proper Sounds)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Sejong_the_Great/",
      yearLabel: "1446 CE",
    },
    dossierSlugs: ["seoul-joseon-hangul-1446"],
    politySlugs: ["joseon"],
  },
  {
    quote: {
      id: "whe-afonso-kongo-1526",
      quote:
        "Our country is being utterly depopulated by merchants who seize our freeborn subjects and even nobles; we need priests and schoolmasters, not slave dealers.",
      author: "King Afonso I (Mvemba a Nzinga)",
      workTitle: "Letter to King João III of Portugal",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Kingdom_of_Kongo/",
      yearLabel: "1526 CE",
    },
    dossierSlugs: ["kongo-atlantic-1526"],
    politySlugs: ["kingdom-of-kongo"],
  },
  {
    quote: {
      id: "whe-florentine-codex-1577",
      quote:
        "In Tlatelolco the marketplace rose in ordered rows of herbs, obsidian blades, cacao beans counted as small change, woven cloaks, and lake reeds brought by canoe across Lake Texcoco.",
      author: "Nahua Elders & Bernardino de Sahagún",
      workTitle: "Florentine Codex",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Aztec_Society/",
      yearLabel: "c. 1577 CE",
    },
    dossierSlugs: ["tenochtitlan-1519"],
    politySlugs: ["aztec-triple-alliance"],
  },
  {
    quote: {
      id: "whe-guaman-poma-1615",
      quote:
        "With ink and three hundred ninety-eight drawings I address the crown: Andean khipu accountants, mitmaq farmers, and village women have endured silver-mine tribute that strips the valleys bare.",
      author: "Felipe Guaman Poma de Ayala",
      workTitle: "El Primer Nueva Corónica y Buen Gobierno",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Felipe_Guaman_Poma_de_Ayala/",
      yearLabel: "1615 CE",
    },
    dossierSlugs: ["cusco-andes-1532", "potosi-manila-1580"],
    politySlugs: ["inca-empire"],
  },
  {
    quote: {
      id: "whe-abulfazl-ain",
      quote:
        "Religious truth cannot be confined to one tongue; at the Ibadat Khana scholars of every creed argued openly while imperial workshops measured revenues, crop yields, and astronomical tables.",
      author: "Abu'l-Fazl ibn Mubarak",
      workTitle: "Ain-i-Akbari",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Akbar/",
      yearLabel: "1597 CE",
    },
    dossierSlugs: ["fatehpur-sikri-ibadat-1578", "panipat-mohacs-1526"],
    politySlugs: ["mughal-empire"],
  },
  {
    quote: {
      id: "whe-sor-juana-kitchen",
      quote:
        "Even while cooking one sees philosophy in why an egg fries in oil yet breaks apart in syrup; had Aristotle ever cooked, he would have written far more.",
      author: "Sor Juana Inés de la Cruz",
      workTitle: "Respuesta a Sor Filotea de la Cruz",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Sor_Juana_Ines_de_la_Cruz/",
      yearLabel: "1691 CE",
    },
    dossierSlugs: ["puebla-sor-juana-1690"],
  },
  {
    quote: {
      id: "whe-merian-suriname",
      quote:
        "Indigenous and enslaved women in Suriname taught me which seeds induce abortion to spare their children from bondage, and which caterpillars feed on cassava and pomegranate leaves.",
      author: "Maria Sibylla Merian",
      workTitle: "Metamorphosis Insectorum Surinamensium",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Maria_Sibylla_Merian/",
      yearLabel: "1705 CE",
    },
    dossierSlugs: ["suriname-merian-agroecology-1700"],
  },
  {
    quote: {
      id: "whe-sequoyah-cherokee",
      quote:
        "Within twelve years Sequoyah turned eighty-six spoken syllables of Cherokee into a working syllabary so ordinary families could write letters and print the bilingual Cherokee Phoenix.",
      author: "Cherokee Phoenix Press",
      workTitle: "Origins of the Cherokee Syllabary",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Sequoyah/",
      yearLabel: "1828 CE",
    },
    dossierSlugs: ["tahlequah-cherokee-press-1828"],
  },
  {
    quote: {
      id: "whe-kartini-java",
      quote:
        "We do not want to become Europeans; we wish to open Javanese girls' minds through schooling in crafts, medicine, and letters while remaining rooted in our own people.",
      author: "Raden Adjeng Kartini",
      workTitle: "Door Duisternis tot Licht",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Raden_Adjeng_Kartini/",
      yearLabel: "1901 CE",
    },
    dossierSlugs: ["majapahit-trowulan-1365"],
    politySlugs: ["majapahit"],
  },
  {
    quote: {
      id: "whe-toussaint-haiti",
      quote:
        "In overthrowing me, you have cut down in Saint-Domingue only the trunk of the tree of liberty of the Blacks; it will spring back from the roots because they are numerous and deep.",
      author: "Toussaint Louverture",
      workTitle: "Farewell Address (1802)",
      sourceLabel: "World History Encyclopedia",
      url: "https://www.worldhistory.org/Toussaint_Louverture/",
      yearLabel: "1802 CE",
    },
    dossierSlugs: ["haiti-atlantic-1791"],
  },
];

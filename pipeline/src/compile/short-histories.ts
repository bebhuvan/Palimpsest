import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  checkProse,
  type Dossier,
  type MapLens,
  type MediaAsset,
  type ShortHistoriesIndex,
  ShortHistoriesIndexSchema,
  type ShortHistory,
  ShortHistorySchema,
  type ShortHistorySummary,
  type SourceCitation,
  type StoryDimension,
  type WorldRegion,
} from "@palimpsest/schema";
import { completeJsonObject } from "../sources/index.ts";
import { corrected } from "./corrections.ts";
import { writeJsonDual } from "./ground-and-d1.ts";

interface ShortHistorySeed {
  slug: string;
  title: string;
  dimension: StoryDimension;
  kicker: string;
  dossierSlug?: string;
  wikiTitle?: string;
  extraWikiTitles?: readonly string[];
  year?: number;
  yearSpan?: [number, number];
  coords?: [number, number];
  placeLabel?: string;
  region: WorldRegion;
  lens: MapLens;
  angle: string;
}

const SHORT_HISTORY_SEEDS: readonly ShortHistorySeed[] = [
  {
    slug: "tyrian-purple-and-twenty-two-letters",
    title: "Crushed Snails and Twenty-Two Letters",
    dimension: "everyday-things",
    kicker: "Chemistry & Trade",
    dossierSlug: "carthage-phoenicia-800bce",
    region: "africa",
    lens: "routes",
    angle:
      "Murex purple dye workshops, Atlantic tin, and how Phoenician ship captains carried a 22-letter alphabet across the Mediterranean.",
  },
  {
    slug: "earth-radius-from-a-punjab-hilltop",
    title: "Measuring Earth from a Punjab Hilltop",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Math",
    dossierSlug: "ghazna-nandana-al-biruni-1030",
    region: "south-asia",
    lens: "craft",
    angle:
      "How al-Biruni used an astrolabe, trigonometry, and a single hilltop at Nandana to calculate Earth's radius while studying Sanskrit science.",
  },
  {
    slug: "nutmeg-cloves-and-banda-1621",
    title: "The Nutmeg Islands and the 1621 Monopoly War",
    dimension: "shocks-and-survival",
    kicker: "Botany & Empire",
    dossierSlug: "banda-ternate-spices-1610",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "How nutmeg and cloves growing on tiny Maluku islands drew Portuguese, Dutch, and English fleets — and led to the VOC massacre on Banda.",
  },
  {
    slug: "the-forbidden-script-of-heian-kyoto",
    title: "The Court Women Who Invented Literary Prose",
    dimension: "poetry-and-art",
    kicker: "Literature & Script",
    dossierSlug: "heian-kyoto-1008",
    region: "east-asia",
    lens: "craft",
    angle:
      "How women at the Heian court turned phonetic kana script into diary, satire, and long-form fiction.",
  },
  {
    slug: "ulugh-begs-underground-sextant",
    title: "The Forty-Meter Underground Sextant of Samarkand",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Architecture",
    dossierSlug: "samarkand-herat-1445",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Ulugh Beg's buried marble meridian arc, his star catalog, and how Timurid palace politics destroyed the observatory.",
  },
  {
    slug: "star-paths-and-swell-maps-of-polynesia",
    title: "Reading Ocean Swells Across the Open Pacific",
    dimension: "science-and-nature",
    kicker: "Navigation & Nature",
    dossierSlug: "polynesia-wayfinding-900",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "How Polynesian wayfinders crossed thousands of miles of open sea using star compasses, wave refraction, and seabirds.",
  },
  {
    slug: "the-baqt-seven-centuries-of-border-diplomacy",
    title: "The Baqt: Seven Centuries of Border Treaty",
    dimension: "law-and-dissent",
    kicker: "Diplomacy & Tribute",
    dossierSlug: "makuria-dongola-baqt-750",
    region: "africa",
    lens: "peoples",
    angle:
      "The treaty between Christian Makuria and Muslim Egypt: grain, textiles, peace, and an annual tribute of enslaved people.",
  },
  {
    slug: "chinampas-the-floating-farms-of-tenochtitlan",
    title: "The Engineered Lake Gardens of Tenochtitlan",
    dimension: "everyday-things",
    kicker: "Botany & Engineering",
    dossierSlug: "tenochtitlan-1519",
    region: "americas",
    lens: "routes",
    angle:
      "How Mexica engineers built raised chinampa islands, aqueducts, and dikes across Lake Texcoco to feed an island metropolis.",
  },
  {
    slug: "paper-mills-and-translation-houses-of-baghdad",
    title: "Paper Mills and the Translators of Baghdad",
    dimension: "philosophy-and-faith",
    kicker: "Knowledge & Craft",
    dossierSlug: "baghdad-house-of-wisdom-830",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "How rag paper from Samarkand and multilingual translation workshops in Baghdad reshaped mathematics, medicine, and philosophy.",
  },
  {
    slug: "stone-reservoirs-and-dockyards-of-dholavira",
    title: "Step-Cut Water Tanks in the Bronze Age Desert",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Water",
    dossierSlug: "dholavira-lothal-indus-2200bce",
    region: "south-asia",
    lens: "craft",
    angle:
      "Stone reservoirs, standardized chert weights, carnelian bead drills, and coastal trade in the Indus world.",
  },
  {
    slug: "manuscripts-salt-and-gold-in-timbuktu",
    title: "Salt Slabs, Gold Dust, and Private Libraries",
    dimension: "archaeology-and-archives",
    kicker: "Books & Caravans",
    dossierSlug: "timbuktu-1325",
    region: "africa",
    lens: "beliefs",
    angle:
      "How Saharan trade routes funded family libraries of law, astronomy, and poetry in Timbuktu.",
  },
  {
    slug: "rubber-vines-and-the-casement-report",
    title: "Wild Rubber Vines and the Eyewitnesses Who Exposed Congo",
    dimension: "law-and-dissent",
    kicker: "Commodity & Atrocity",
    dossierSlug: "congo-rubber-casement-1899",
    region: "africa",
    lens: "shocks",
    angle:
      "How industrial demand for wild rubber drove forced labor and mutilation in the Congo Free State, and how witnesses documented it.",
  },
  {
    slug: "woodcuts-cadavers-and-venetian-presses",
    title: "When Artists and Printers Looked Inside the Body",
    dimension: "science-and-nature",
    kicker: "Medicine & Print",
    dossierSlug: "florence-venice-anatomy-1510",
    region: "europe",
    lens: "craft",
    angle:
      "How dissections, woodcut workshops, and Venetian presses overturned centuries of inherited medical dogma.",
  },
  {
    slug: "knotted-cords-and-mountain-roads-of-cusco",
    title: "Knotted Cords and Forty Thousand Kilometers of Road",
    dimension: "everyday-things",
    kicker: "Infrastructure & Data",
    dossierSlug: "cusco-andes-1532",
    region: "americas",
    lens: "peoples",
    angle:
      "How the Inca state tracked tribute, harvests, and storehouses across the Andes using khipu cords and mountain highways.",
  },
  {
    slug: "the-revolution-that-broke-atlantic-slavery",
    title: "The Sugar Colony That Defeated Three Empires",
    dimension: "law-and-dissent",
    kicker: "Rebellion & Rights",
    dossierSlug: "haiti-atlantic-1791",
    region: "americas",
    lens: "shocks",
    angle:
      "How enslaved people in Saint-Domingue organized a revolution that abolished slavery and shook the entire Atlantic world.",
  },
  {
    slug: "water-barays-and-stone-temples-of-angkor",
    title: "The Hydraulic Megacity of Angkor",
    dimension: "shocks-and-survival",
    kicker: "Climate & Engineering",
    dossierSlug: "angkor-khmer-1190",
    region: "southeast-asia-oceania",
    lens: "shocks",
    angle:
      "Massive stone reservoirs, monsoon canals, and what prolonged climate shifts did to Southeast Asia's largest pre-industrial city.",
  },
  {
    slug: "igbo-women-who-shut-down-tax-courts",
    title: "The Igbo Women Who Shut Down Colonial Tax Courts",
    dimension: "law-and-dissent",
    kicker: "Women & Resistance",
    dossierSlug: "aba-womens-war-1929",
    region: "africa",
    lens: "shocks",
    angle:
      "How market women across southeastern Nigeria organized the 1929 Women's War against warrant chiefs and colonial taxation.",
  },
  {
    slug: "black-earth-of-amazonia",
    title: "Black Earth: How Amazonians Engineered Fertile Soil",
    dimension: "science-and-nature",
    kicker: "Ecology & Soil",
    dossierSlug: "amazonia-terra-preta-moxos-1000",
    region: "americas",
    lens: "craft",
    angle:
      "How pre-Columbian communities created charcoal-rich terra preta soils and raised earthworks across the Amazon basin.",
  },
  {
    slug: "first-stock-exchange-and-spice-share",
    title: "The First Stock Exchange and the Spice Share",
    dimension: "everyday-things",
    kicker: "Money & Trade",
    dossierSlug: "amsterdam-finance-1602",
    region: "europe",
    lens: "routes",
    angle:
      "How the Dutch East India Company invented tradable shares in Amsterdam to finance armed monsoon voyages.",
  },
  {
    slug: "poet-trapped-in-a-rebel-capital",
    title: "A Poet Trapped Inside a Rebel Capital",
    dimension: "poetry-and-art",
    kicker: "Poetry & War",
    dossierSlug: "an-lushan-du-fu-tang-755",
    region: "east-asia",
    lens: "voices",
    angle:
      "How the An Lushan rebellion shattered Tang China and turned Du Fu into history's sharpest witness in verse.",
  },
  {
    slug: "oracle-bones-and-general-fu-hao",
    title: "Oracle Bones and the General Queen Fu Hao",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Divination",
    dossierSlug: "anyang-yinxu-fu-hao-1200bce",
    region: "east-asia",
    lens: "peoples",
    angle:
      "Ox scapulae cracked over fire, early Chinese writing, and the intact bronze-filled tomb of a Shang military commander.",
  },
  {
    slug: "garden-of-epicurus-athens",
    title: "The Garden That Admitted Women and Enslaved People",
    dimension: "philosophy-and-faith",
    kicker: "Philosophy & Daily Life",
    dossierSlug: "athens-epicurus-garden-306bce",
    region: "europe",
    lens: "beliefs",
    angle:
      "How Epicurus built a quiet school outside Athens's walls arguing for atoms, friendship, and freedom from fear.",
  },
  {
    slug: "stone-laws-and-barley-debts-babylon",
    title: "Stone Laws, Barley Debts, and Mesopotamian Courts",
    dimension: "law-and-dissent",
    kicker: "Law & Society",
    dossierSlug: "babylon-hammurabi-1750bce",
    region: "west-asia-north-africa",
    lens: "peoples",
    angle:
      "What Hammurabi's diorite stele and clay court tablets reveal about wages, slavery, marriage, and class in Babylon.",
  },
  {
    slug: "burning-springs-and-naphtha-of-baku",
    title: "Burning Springs and the Black Oil of Baku",
    dimension: "everyday-things",
    kicker: "Chemistry & Energy",
    dossierSlug: "baku-caspian-naphtha-1585",
    region: "central-asia-steppe",
    lens: "routes",
    angle:
      "Hand-dug oil pits, fire-temples, and caravan shipments of naphtha across the Caspian centuries before modern drilling.",
  },
  {
    slug: "water-temples-and-rice-grid-of-bali",
    title: "Water Temples and the Cooperative Rice Grid of Bali",
    dimension: "everyday-things",
    kicker: "Water & Farming",
    dossierSlug: "bali-subak-temples-1071",
    region: "southeast-asia-oceania",
    lens: "beliefs",
    angle:
      "How Balinese subak temple networks coordinated irrigation schedules and pest control across mountain terraces.",
  },
  {
    slug: "ancient-herb-recipe-that-cured-malaria",
    title: "How a 1,600-Year-Old Herb Recipe Cured Malaria",
    dimension: "science-and-nature",
    kicker: "Chemistry & Medicine",
    dossierSlug: "beijing-artemisinin-science-1972",
    region: "east-asia",
    lens: "craft",
    angle:
      "How Tu Youyou turned to fourth-century cold-extraction recipes for sweet wormwood to isolate artemisinin.",
  },
  {
    slug: "bronze-dragons-and-imperial-calendar",
    title: "Bronze Dragons and the Battle Over the Imperial Calendar",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Court",
    dossierSlug: "beijing-jesuit-observatory-1674",
    region: "east-asia",
    lens: "craft",
    angle:
      "Eclipse predictions, bronze star globes, and the high-stakes astronomical rivalry at the Qing court.",
  },
  {
    slug: "brass-plaques-and-guilds-of-benin",
    title: "Brass Plaques and the Lost-Wax Guilds of Benin",
    dimension: "poetry-and-art",
    kicker: "Metallurgy & Art",
    dossierSlug: "benin-west-africa-1515",
    region: "africa",
    lens: "craft",
    angle:
      "How royal casters in Benin City turned imported brass manillas into historical palace plaques.",
  },
  {
    slug: "railways-telegraphs-and-time-zones",
    title: "How Railways and Telegraphs Invented Time Zones",
    dimension: "sky-and-calendars",
    kicker: "Clocks & Meridians",
    dossierSlug: "bern-greenwich-standard-time-1884",
    region: "europe",
    lens: "craft",
    angle:
      "Why local noon broke down under train schedules and how the 1884 meridian conference standardized world time.",
  },
  {
    slug: "volcanic-stone-channels-of-budj-bim",
    title: "Volcanic Stone Channels and Six Thousand Years of Eel Farming",
    dimension: "everyday-things",
    kicker: "Engineering & Food",
    dossierSlug: "budj-bim-eel-aquaculture-1500bce",
    region: "southeast-asia-oceania",
    lens: "peoples",
    angle:
      "How Gunditjmara engineers carved basalt weirs and ponds in Australia to trap, raise, and smoke short-finned eels.",
  },
  {
    slug: "siege-fleas-and-ships-of-caffa",
    title: "Siege, Fleas, and the Ships That Carried the Black Death",
    dimension: "shocks-and-survival",
    kicker: "Plague & Trade",
    dossierSlug: "caffa-black-sea-1345",
    region: "central-asia-steppe",
    lens: "shocks",
    angle:
      "How a Crimean trading port became a hinge between steppe epidemics and Genoese ships bound for the Mediterranean.",
  },
  {
    slug: "dhaka-letter-that-rewrote-quantum-physics",
    title: "The Dhaka Letter That Rewrote Quantum Statistics",
    dimension: "science-and-nature",
    kicker: "Physics & Letters",
    dossierSlug: "calcutta-dhaka-physics-1924",
    region: "south-asia",
    lens: "craft",
    angle:
      "How Satyendra Nath Bose sent a short paper from Dhaka to Albert Einstein and gave half the particles in physics their name.",
  },
  {
    slug: "wooden-card-and-monsoon-crossing",
    title: "A Wooden Card, a String, and the Monsoon Crossing",
    dimension: "sky-and-calendars",
    kicker: "Navigation & Stars",
    dossierSlug: "calicut-muscat-kamal-1495",
    region: "south-asia",
    lens: "routes",
    angle:
      "How Indian Ocean pilots measured star altitudes with a knotted string and kamal to sail between Arabia and Malabar.",
  },
  {
    slug: "sixteen-years-on-foot-for-sanskrit-scrolls",
    title: "Sixteen Years on Foot for Six Hundred Sanskrit Scrolls",
    dimension: "philosophy-and-faith",
    kicker: "Pilgrimage & Translation",
    dossierSlug: "changan-xuanzang-pilgrimage-645",
    region: "east-asia",
    lens: "beliefs",
    angle:
      "How the monk Xuanzang slipped past Tang border guards, crossed deserts to Nalanda, and built a translation studio in Chang'an.",
  },
  {
    slug: "mystery-fever-of-sixteenth-century-mexico",
    title: "The Mystery Fever That Emptied Sixteenth-Century Mexico",
    dimension: "shocks-and-survival",
    kicker: "Disease & Demography",
    dossierSlug: "cocoliztli-epidemics-mexico-1545",
    region: "americas",
    lens: "shocks",
    angle:
      "What Nahuatl annals, Spanish physicians, and ancient DNA reveal about the catastrophic cocoliztli outbreaks of 1545.",
  },
  {
    slug: "copyist-of-cordoba-and-four-hundred-thousand-books",
    title: "The Copyist of Cordoba and the Palace Library",
    dimension: "archaeology-and-archives",
    kicker: "Books & Women",
    dossierSlug: "cordoba-al-andalus-965",
    region: "europe",
    lens: "beliefs",
    angle:
      "Lubna of Cordoba, royal manuscript workshops, and how tenth-century al-Andalus became a bridge of Arabic, Hebrew, and Latin learning.",
  },
  {
    slug: "finches-flasks-and-1859-biology",
    title: "Finches, Fermenting Flasks, and the Year Biology Changed",
    dimension: "science-and-nature",
    kicker: "Biology & Germ Theory",
    dossierSlug: "darwin-pasteur-science-1859",
    region: "europe",
    lens: "craft",
    angle:
      "How natural selection and microbiology overturned both static species and spontaneous generation in the same decade.",
  },
  {
    slug: "hall-where-faiths-argued-all-night",
    title: "The Hall Where Faiths Argued All Night",
    dimension: "philosophy-and-faith",
    kicker: "Debate & Empire",
    dossierSlug: "fatehpur-sikri-ibadat-1578",
    region: "south-asia",
    lens: "beliefs",
    angle:
      "Inside Akbar's Ibadat Khana at Fatehpur Sikri, where Muslim jurists, Brahmins, Jains, Parsis, and Jesuits debated religion.",
  },
  {
    slug: "cairo-storeroom-of-medieval-daily-life",
    title: "The Cairo Storeroom That Saved Medieval Daily Life",
    dimension: "archaeology-and-archives",
    kicker: "Archives & Daily Life",
    dossierSlug: "fustat-maimonides-geniza-1190",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "Marriage contracts, spice invoices, and Maimonides's letters preserved for centuries inside the Ben Ezra Synagogue Geniza.",
  },
  {
    slug: "four-moons-around-jupiter-1610",
    title: "Four Moons Around Jupiter and a Shattered Sky",
    dimension: "sky-and-calendars",
    kicker: "Optics & Astronomy",
    dossierSlug: "galileo-scientific-revolution-1610",
    region: "europe",
    lens: "craft",
    angle:
      "How a Dutch spyglass turned skyward in Padua revealed cratered moons and broke the old geocentric cosmos.",
  },
  {
    slug: "underground-rivers-beneath-the-sahara",
    title: "Underground Rivers Beneath the Sahara",
    dimension: "everyday-things",
    kicker: "Desert Engineering",
    dossierSlug: "garamantes-fezzan-foggara-200",
    region: "africa",
    lens: "routes",
    angle:
      "How the Garamantes tapped fossil aquifers with hundreds of kilometers of foggara tunnels to farm the Libyan desert.",
  },
  {
    slug: "crucible-furnaces-and-wootz-steel",
    title: "Crucible Furnaces and the Secret of Wootz Steel",
    dimension: "science-and-nature",
    kicker: "Metallurgy & Trade",
    dossierSlug: "golconda-wootz-steel-1620",
    region: "south-asia",
    lens: "craft",
    angle:
      "How Deccan smelters produced high-carbon crucible steel ingots traded from Golconda to Persian and Levantine blade workshops.",
  },
  {
    slug: "ethiopian-philosopher-in-a-cave",
    title: "The Ethiopian Philosopher Who Questioned Everything in a Cave",
    dimension: "philosophy-and-faith",
    kicker: "Reason & Dissent",
    dossierSlug: "gondar-zara-yaqob-hatata-1667",
    region: "africa",
    lens: "beliefs",
    angle:
      "Fleeing sectarian persecution in seventeenth-century Ethiopia, Zara Yaqob wrote a treatise grounding ethics in human reason.",
  },
  {
    slug: "indian-animal-fables-through-persia",
    title: "How Indian Animal Fables Traveled Through Persia to the World",
    dimension: "poetry-and-art",
    kicker: "Stories & Translation",
    dossierSlug: "gondishapur-sasanians-panchatantra-550",
    region: "west-asia-north-africa",
    lens: "routes",
    angle:
      "From Sanskrit Panchatantra to Sasanian Middle Persian, Arabic Kalila wa-Dimna, and medieval Europe.",
  },
  {
    slug: "metal-movable-type-in-goryeo",
    title: "Metal Movable Type Two Centuries Before Gutenberg",
    dimension: "everyday-things",
    kicker: "Print & Craft",
    dossierSlug: "goryeo-ganghwa-1234",
    region: "east-asia",
    lens: "craft",
    angle:
      "How Goryeo court artisans cast bronze movable type while resisting Mongol invasions from Ganghwa Island.",
  },
  {
    slug: "unpaid-mathematician-and-symmetry",
    title: "The Unpaid Mathematician Who Linked Symmetry to Conservation",
    dimension: "science-and-nature",
    kicker: "Math & Physics",
    dossierSlug: "gottingen-paris-symmetry-1918",
    region: "europe",
    lens: "craft",
    angle:
      "How Emmy Noether overcame university bans on women lecturers in Gottingen to prove one of modern physics's foundational theorems.",
  },
  {
    slug: "blue-vats-and-indigo-towns-of-gujarat",
    title: "Blue Vats and the Indigo Towns of Gujarat",
    dimension: "everyday-things",
    kicker: "Botany & Dye",
    dossierSlug: "gujarat-indigo-dyevats-1630",
    region: "south-asia",
    lens: "routes",
    angle:
      "How Sarkhej and Surat turned fermented indigo leaves into a global blue commodity linking Indian peasants to European looms.",
  },
  {
    slug: "wampum-belts-and-great-law-of-peace",
    title: "Wampum Belts and the Great Law of Peace",
    dimension: "law-and-dissent",
    kicker: "Diplomacy & Governance",
    dossierSlug: "haudenosaunee-great-law-1450",
    region: "americas",
    lens: "peoples",
    angle:
      "How the Haudenosaunee confederacy used shell wampum, clan mothers, and consensus councils to bind five nations together.",
  },
  // --- Fresh-topic Short Histories (brand-new breadth harvested directly from Wikipedia) ---
  {
    slug: "the-antikythera-bronze-computer",
    title: "The Shipwrecked Bronze Computer of Antikythera",
    dimension: "sky-and-calendars",
    kicker: "Gears & Eclipses",
    wikiTitle: "Antikythera_mechanism",
    year: -100,
    yearSpan: [-150, -60],
    coords: [23.31, 35.88],
    placeLabel: "Antikythera, Aegean Sea",
    region: "europe",
    lens: "craft",
    angle:
      "How sponge divers pulled a corroded lump of thirty bronze gears from a Roman shipwreck — an ancient hand-cranked eclipse and planet predictor.",
  },
  {
    slug: "hypatia-of-alexandria",
    title: "Hypatia of Alexandria: Astrolabes, Geometry, and Mob Politics",
    dimension: "philosophy-and-faith",
    kicker: "Math & Philosophy",
    wikiTitle: "Hypatia",
    year: 415,
    yearSpan: [370, 415],
    coords: [29.92, 31.2],
    placeLabel: "Alexandria, Egypt",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "The celebrated mathematician and astronomer of late-antique Alexandria caught in a violent power struggle between civic and church factions.",
  },
  {
    slug: "jabir-ibn-hayyan-and-the-alembic",
    title: "The Alembic, Acids, and the Birth of Laboratory Chemistry",
    dimension: "science-and-nature",
    kicker: "Alchemy & Chemistry",
    wikiTitle: "Jabir_ibn_Hayyan",
    year: 800,
    yearSpan: [721, 815],
    coords: [44.4, 32.03],
    placeLabel: "Kufa & Baghdad",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "How early Arabic alchemical texts attributed to Jabir ibn Hayyan systematized distillation, crystallization, and mineral acids.",
  },
  {
    slug: "al-jazaris-elephant-water-clock",
    title: "Al-Jazari's Elephant Clock and Medieval Automata",
    dimension: "science-and-nature",
    kicker: "Mechanics & Time",
    wikiTitle: "Elephant_clock",
    year: 1206,
    yearSpan: [1180, 1206],
    coords: [40.23, 37.91],
    placeLabel: "Diyarbakir, Upper Mesopotamia",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "A mechanical water clock combining an Indian elephant, Chinese dragons, a Greek water-regulator, an Egyptian phoenix, and Arabic figures.",
  },
  {
    slug: "the-voynich-botanical-cipher",
    title: "The Fifteenth-Century Book Nobody Can Read",
    dimension: "archaeology-and-archives",
    kicker: "Cryptography & Botany",
    wikiTitle: "Voynich_manuscript",
    year: 1420,
    yearSpan: [1404, 1438],
    coords: [14.43, 50.08],
    placeLabel: "Central Europe / Prague",
    region: "europe",
    lens: "craft",
    angle:
      "Radiocarbon-dated to the early 1400s, a vellum codex of strange plants, star charts, and an unknown script that has defeated every codebreaker.",
  },
  {
    slug: "first-coffeehouses-of-mecca-and-istanbul",
    title: "How Coffeehouses Sparked Satire, Chess, and Imperial Bans",
    dimension: "everyday-things",
    kicker: "Coffee & Dissent",
    wikiTitle: "Coffeehouse",
    year: 1555,
    yearSpan: [1511, 1650],
    coords: [28.98, 41.01],
    placeLabel: "Mecca, Cairo & Istanbul",
    region: "west-asia-north-africa",
    lens: "routes",
    angle:
      "How a Yemeni Sufi beverage turned into public gathering rooms across the Ottoman world — and why rulers repeatedly tried to shut them down.",
  },
  {
    slug: "tulip-bulbs-from-ottoman-gardens-to-haarlem",
    title: "How Ottoman Tulips Sparked a Dutch Speculative Frenzy",
    dimension: "everyday-things",
    kicker: "Botany & Finance",
    wikiTitle: "Tulip_mania",
    year: 1637,
    yearSpan: [1593, 1637],
    coords: [4.64, 52.38],
    placeLabel: "Istanbul & Haarlem",
    region: "europe",
    lens: "routes",
    angle:
      "Striped petals caused by a plant virus, tavern futures contracts, and what actually happened when tulip prices crashed in 1637.",
  },
  {
    slug: "cinchona-bark-and-the-andean-fever-tree",
    title: "The Andean Bark That Changed Tropical Medicine and Empire",
    dimension: "science-and-nature",
    kicker: "Botany & Medicine",
    wikiTitle: "Cinchona",
    year: 1638,
    yearSpan: [1630, 1860],
    coords: [-79.2, -4.0],
    placeLabel: "Loja, Andes",
    region: "americas",
    lens: "routes",
    angle:
      "How Quechua knowledge of cinchona tree bark traveled from the Andes to Rome, and why European powers raced to smuggle its seeds.",
  },
  {
    slug: "maria-sibylla-merian-in-suriname",
    title: "Maria Sibylla Merian and the Insects of Suriname",
    dimension: "science-and-nature",
    kicker: "Entomology & Art",
    wikiTitle: "Maria_Sibylla_Merian",
    year: 1699,
    yearSpan: [1647, 1717],
    coords: [-55.17, 5.85],
    placeLabel: "Paramaribo, Suriname",
    region: "americas",
    lens: "craft",
    angle:
      "At age 52, an artist-naturalist sailed to Dutch Suriname, drew metamorphosis live on host plants, and documented the knowledge of enslaved and Indigenous guides.",
  },
  {
    slug: "wang-zhenyis-lamp-and-mirror-eclipse",
    title: "Wang Zhenyi: Explaining Eclipses with a Table, Lamp, and Mirror",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Women",
    wikiTitle: "Wang_Zhenyi_(astronomer)",
    year: 1790,
    yearSpan: [1768, 1797],
    coords: [118.8, 32.06],
    placeLabel: "Nanjing, Qing China",
    region: "east-asia",
    lens: "craft",
    angle:
      "How a self-taught Qing astronomer and poet built a living-room model to prove eclipses were geometry, not omens, before dying at 29.",
  },
  {
    slug: "rosetta-stone-and-the-race-to-read-hieroglyphs",
    title: "The Rosetta Stone and the Race to Read Ancient Egypt",
    dimension: "archaeology-and-archives",
    kicker: "Scripts & Decipherment",
    wikiTitle: "Rosetta_Stone",
    year: 1822,
    yearSpan: [1799, 1822],
    coords: [30.42, 31.4],
    placeLabel: "Rashid (Rosetta) & Paris",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "How a Ptolemaic tax decree in three scripts let Champollion crack Egyptian hieroglyphs by realizing they were both sounds and signs.",
  },
  {
    slug: "the-great-stink-and-londons-sewers",
    title: "The Great Stink of 1858 and the Sewers That Saved London",
    dimension: "shocks-and-survival",
    kicker: "Sanitation & Cities",
    wikiTitle: "Great_Stink",
    year: 1858,
    yearSpan: [1854, 1875],
    coords: [-0.12, 51.5],
    placeLabel: "London, Britain",
    region: "europe",
    lens: "shocks",
    angle:
      "When raw sewage in a hot Thames drove Parliament to soak its curtains in chloride of lime — and finally fund Joseph Bazalgette's brick intercepting sewers.",
  },
  {
    slug: "library-of-ashurbanipal-at-nineveh",
    title: "The Clay Library That Survived Because Its Palace Burned",
    dimension: "archaeology-and-archives",
    kicker: "Libraries & Clay",
    wikiTitle: "Library_of_Ashurbanipal",
    year: -650,
    yearSpan: [-668, -612],
    coords: [43.15, 36.36],
    placeLabel: "Nineveh, Assyria",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "How the 612 BCE fire that destroyed Nineveh baked 30,000 cuneiform tablets into ceramic — preserving the Epic of Gilgamesh for 2,500 years.",
  },
  {
    slug: "the-porcelain-pagoda-of-nanjing",
    title: "The White Porcelain Pagoda That Lit Up Ming Nanjing",
    dimension: "poetry-and-art",
    kicker: "Architecture & Craft",
    wikiTitle: "Porcelain_Tower_of_Nanjing",
    year: 1431,
    yearSpan: [1412, 1856],
    coords: [118.78, 32.01],
    placeLabel: "Nanjing, Ming China",
    region: "east-asia",
    lens: "craft",
    angle:
      "An octagonal glazed-brick tower hung with 140 oil lamps that amazed global travelers for four centuries before the Taiping Rebellion destroyed it.",
  },
  {
    slug: "lise-meitners-snow-walk-and-fission",
    title: "A Walk in the Swedish Snow That Explained Nuclear Fission",
    dimension: "science-and-nature",
    kicker: "Physics & Exile",
    wikiTitle: "Lise_Meitner",
    year: 1938,
    yearSpan: [1938, 1945],
    coords: [11.98, 57.87],
    placeLabel: "Kungalv, Sweden & Berlin",
    region: "europe",
    lens: "craft",
    angle:
      "Fleeing Nazi Germany, physicist Lise Meitner sat on a tree trunk with Otto Frisch and calculated how a uranium nucleus splits — only to be left off the Nobel Prize.",
  },
  {
    slug: "the-baghdad-battery-and-archaeological-myths",
    title: "The Clay Jar of Ctesiphon and the Myth of the Ancient Battery",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Myth",
    wikiTitle: "Baghdad_Battery",
    year: 200,
    yearSpan: [-150, 250],
    coords: [44.58, 33.09],
    placeLabel: "Khujut Rabu, Mesopotamia",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "A Parthian-era ceramic jar with a copper cylinder and iron rod — why it became a famous pop-science legend and what archaeologists think it actually held.",
  },
  {
    slug: "sogdian-ancient-letters-of-dunhuang",
    title: "The Walled-Up Library Cave of Dunhuang",
    dimension: "archaeology-and-archives",
    kicker: "Silk Road & Archives",
    wikiTitle: "Dunhuang_manuscripts",
    year: 1000,
    yearSpan: [400, 1900],
    coords: [94.8, 40.04],
    placeLabel: "Mogao Caves, Dunhuang",
    region: "central-asia-steppe",
    lens: "voices",
    angle:
      "Tens of thousands of scrolls in Chinese, Tibetan, Sogdian, Sanskrit, and Hebrew — including the world's oldest dated printed book — sealed inside a desert cave for nine centuries.",
  },
  {
    slug: "ulugh-begs-samarkand-observatory",
    title: "Ulugh Beg's Marble Sextant in Samarkand",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Empire",
    wikiTitle: "Ulugh_Beg_Observatory",
    year: 1428,
    yearSpan: [1420, 1449],
    coords: [67.01, 39.67],
    placeLabel: "Samarkand, Timurid Transoxiana",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "How a Timurid ruler-astronomer dug a giant subterranean marble arc to catalog nearly a thousand stars before palace politics ended his life.",
  },
  {
    slug: "pazyryk-frozen-tombs-and-oldest-carpet",
    title: "The Frozen Horseman's Carpet of Pazyryk",
    dimension: "poetry-and-art",
    kicker: "Textiles & Permafrost",
    wikiTitle: "Pazyryk_carpet",
    year: -400,
    yearSpan: [-500, -300],
    coords: [88.05, 50.74],
    placeLabel: "Altai Mountains, Siberia",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "How waterlogged Ice Age permafrost in the Altai preserved tattooed steppe riders, felt swans, Chinese silk, and the oldest knotted carpet on Earth.",
  },
  {
    slug: "al-khwarizmis-book-of-algebra",
    title: "The Baghdad Book That Gave Us Algebra and Algorithm",
    dimension: "science-and-nature",
    kicker: "Mathematics & Law",
    wikiTitle: "Al-Khwarizmi",
    year: 820,
    yearSpan: [780, 850],
    coords: [44.36, 33.31],
    placeLabel: "Khwarazm & Baghdad",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "How a Central Asian scholar in Baghdad turned inheritance disputes, land surveying, and Hindu numerals into the universal language of equations.",
  },
  {
    slug: "marshall-islands-stick-charts",
    title: "Reading Ocean Swells with Palm Ribs and Cowrie Shells",
    dimension: "sky-and-calendars",
    kicker: "Navigation & Ocean",
    wikiTitle: "Marshall_Islands_stick_chart",
    year: 1850,
    yearSpan: [1700, 1900],
    coords: [171.38, 7.11],
    placeLabel: "Marshall Islands, Micronesia",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "How Marshallese navigators mapped refracted wave patterns around low coral atolls using coconut fronds — and memorized them before sailing blind.",
  },
  {
    slug: "mount-tambora-and-the-year-without-summer",
    title: "Mount Tambora and the Year Without a Summer",
    dimension: "shocks-and-survival",
    kicker: "Volcano & Climate",
    wikiTitle: "1815_eruption_of_Mount_Tambora",
    year: 1815,
    yearSpan: [1815, 1817],
    coords: [118.0, -8.25],
    placeLabel: "Sumbawa, Indonesia",
    region: "southeast-asia-oceania",
    lens: "shocks",
    angle:
      "How an Indonesian volcanic explosion cooled the entire Northern Hemisphere, ruined harvests from Yunnan to New England, and reshaped culture.",
  },
  {
    slug: "borobudur-stone-mandala-of-java",
    title: "Two Million Volcanic Blocks: How Java Built Borobudur",
    dimension: "philosophy-and-faith",
    kicker: "Architecture & Faith",
    wikiTitle: "Borobudur",
    year: 800,
    yearSpan: [760, 830],
    coords: [110.2, -7.61],
    placeLabel: "Central Java, Indonesia",
    region: "southeast-asia-oceania",
    lens: "beliefs",
    angle:
      "A mortarless mountain of volcanic andesite carved with sailing ships, musicians, and Buddhist stories that lay hidden under ash and jungle for centuries.",
  },
  {
    slug: "laguna-copperplate-debt-receipt",
    title: "The 900 CE Copperplate Debt Receipt Found in a River",
    dimension: "law-and-dissent",
    kicker: "Law & Scripts",
    wikiTitle: "Laguna_Copperplate_Inscription",
    year: 900,
    yearSpan: [890, 910],
    coords: [121.46, 14.3],
    placeLabel: "Laguna, Luzon",
    region: "southeast-asia-oceania",
    lens: "voices",
    angle:
      "How a hammered copper sheet pulled from a Philippine river sandbar cleared a gold debt and revealed a literate archipelago linked to Java and Sanskrit.",
  },
  {
    slug: "sangam-poets-of-ancient-tamilakam",
    title: "Love, War, and Landscapes: The Sangam Poets of Tamilakam",
    dimension: "poetry-and-art",
    kicker: "Poetry & Ecology",
    wikiTitle: "Sangam_literature",
    year: 200,
    yearSpan: [-200, 300],
    coords: [78.12, 9.93],
    placeLabel: "Madurai, South India",
    region: "south-asia",
    lens: "voices",
    angle:
      "Hundreds of Tamil poets — including dozens of women — who mapped grief, longing, and battle onto five distinct ecological landscapes.",
  },
  {
    slug: "charvaka-ancient-indian-materialists",
    title: "The Ancient Indian Skeptics Who Rejected Heaven and Soul",
    dimension: "philosophy-and-faith",
    kicker: "Philosophy & Doubt",
    wikiTitle: "Charvaka",
    year: -500,
    yearSpan: [-600, 500],
    coords: [85.13, 25.61],
    placeLabel: "Gangetic Plains, India",
    region: "south-asia",
    lens: "beliefs",
    angle:
      "How Lokayata materialists argued that only direct perception counts as proof — surviving mostly through the furious quotations of their opponents.",
  },
  {
    slug: "savitribai-phule-and-punes-first-girls-school",
    title: "Savitribai Phule and the Stones Thrown at a Schoolhouse",
    dimension: "law-and-dissent",
    kicker: "Education & Dissent",
    wikiTitle: "Savitribai_Phule",
    year: 1848,
    yearSpan: [1848, 1897],
    coords: [73.85, 18.52],
    placeLabel: "Pune, Maharashtra",
    region: "south-asia",
    lens: "voices",
    angle:
      "Walking to class with a spare sari as conservative mobs threw mud and dung, Savitribai Phule opened India's first modern girls' school and wrote fierce Marathi poetry.",
  },
  {
    slug: "nzinga-of-ndongo-and-matamba",
    title: "Queen Nzinga and the Forty-Year War Against Empire",
    dimension: "law-and-dissent",
    kicker: "Diplomacy & Resistance",
    wikiTitle: "Nzinga_of_Ndongo_and_Matamba",
    year: 1624,
    yearSpan: [1622, 1663],
    coords: [15.5, -9.0],
    placeLabel: "Ndongo & Matamba, Angola",
    region: "africa",
    lens: "peoples",
    angle:
      "How Queen Nzinga outmaneuvered Portuguese governors at the negotiating table and forged decades of military alliances across Central Africa.",
  },
  {
    slug: "great-zimbabwe-dry-stone-walls",
    title: "The Mortarless Granite Walls of Great Zimbabwe",
    dimension: "archaeology-and-archives",
    kicker: "Architecture & Trade",
    wikiTitle: "Great_Zimbabwe",
    year: 1300,
    yearSpan: [1100, 1450],
    coords: [30.93, -20.27],
    placeLabel: "Masvingo, Zimbabwe",
    region: "africa",
    lens: "routes",
    angle:
      "Curving eleven-meter granite walls, carved soapstone birds, Chinese porcelain shards, and why colonial myths tried to erase its African builders.",
  },
  {
    slug: "sor-juana-ines-de-la-cruz-and-her-library",
    title: "The Mexican Nun Who Defended a Woman's Right to Think",
    dimension: "poetry-and-art",
    kicker: "Poetry & Philosophy",
    wikiTitle: "Juana_Inés_de_la_Cruz",
    year: 1691,
    yearSpan: [1648, 1695],
    coords: [-99.13, 19.43],
    placeLabel: "Mexico City, New Spain",
    region: "americas",
    lens: "voices",
    angle:
      "Surrounded by thousands of books, globes, and instruments inside her convent cell, Sor Juana answered an archbishop's rebuke with a manifesto for women's intellect.",
  },
  {
    slug: "inca-quipu-knotted-cords",
    title: "The Knotted Cords That Governed the Andes Without Ink",
    dimension: "everyday-things",
    kicker: "Information & Empire",
    wikiTitle: "Quipu",
    year: 1450,
    yearSpan: [1400, 1550],
    coords: [-71.97, -13.52],
    placeLabel: "Cusco, Andes",
    region: "americas",
    lens: "craft",
    angle:
      "How Inca record-keepers tied base-ten numbers, tax ledgers, and census rolls into dyed cotton and camelid-hair cords carried by relay runners.",
  },
  {
    slug: "murasaki-shikibu-and-the-tale-of-genji",
    title: "Murasaki Shikibu and the Court Diary That Invented the Novel",
    dimension: "poetry-and-art",
    kicker: "Literature & Court",
    wikiTitle: "Murasaki_Shikibu",
    year: 1008,
    yearSpan: [1000, 1014],
    coords: [135.76, 35.01],
    placeLabel: "Heian-kyo (Kyoto), Japan",
    region: "east-asia",
    lens: "voices",
    angle:
      "Writing in vernacular Japanese kana while court men stuck to classical Chinese, a lady-in-waiting invented psychological fiction inside imperial Kyoto.",
  },
  // --- Wave 5: 40 additional global fresh-topic Short Histories (80 -> 120) ---
  {
    slug: "edmond-albius-and-hand-pollinated-vanilla",
    title: "Edmond Albius: The Enslaved Boy Who Unlocked Vanilla",
    dimension: "science-and-nature",
    kicker: "Botany & Slavery",
    wikiTitle: "Edmond_Albius",
    year: 1841,
    yearSpan: [1829, 1880],
    coords: [55.53, -21.11],
    placeLabel: "Reunion Island, Indian Ocean",
    region: "africa",
    lens: "craft",
    angle:
      "At age twelve on a French plantation, Edmond Albius invented the quick thumb-and-splinter pollination trick that created the global vanilla industry — and died poor.",
  },
  {
    slug: "hatshepsuts-fleet-to-the-land-of-punt",
    title: "Hatshepsut's Red Sea Fleet to the Land of Punt",
    dimension: "everyday-things",
    kicker: "Trade & Botany",
    wikiTitle: "Hatshepsut",
    year: -1470,
    yearSpan: [-1479, -1458],
    coords: [32.6, 25.74],
    placeLabel: "Deir el-Bahari, Egypt & Horn of Africa",
    region: "africa",
    lens: "routes",
    angle:
      "How a female pharaoh dispatched five Red Sea ships to return with live myrrh trees, ebony, ivory, and baboons — carved in limestone at Deir el-Bahari.",
  },
  {
    slug: "terracotta-heads-and-iron-furnaces-of-nok",
    title: "Terracotta Heads and Iron Furnaces of the Nok",
    dimension: "archaeology-and-archives",
    kicker: "Sculpture & Iron",
    wikiTitle: "Nok_culture",
    year: -500,
    yearSpan: [-1000, 300],
    coords: [8.02, 9.5],
    placeLabel: "Jos Plateau, Nigeria",
    region: "africa",
    lens: "craft",
    angle:
      "Hollow-fired life-size clay figures and early iron-smelting furnaces uncovered by tin miners across central Nigeria.",
  },
  {
    slug: "cowrie-shells-from-maldives-to-west-africa",
    title: "How Maldivian Cowrie Shells Became West African Currency",
    dimension: "everyday-things",
    kicker: "Money & Oceans",
    wikiTitle: "Shell_money",
    year: 1500,
    yearSpan: [1000, 1900],
    coords: [2.43, 6.37],
    placeLabel: "Maldives, Sahara & West Africa",
    region: "africa",
    lens: "routes",
    angle:
      "How small glossy Indian Ocean shells sailed across deserts and oceans to pay market debts, bridewealth, and taxes from Timbuktu to Dahomey.",
  },
  {
    slug: "rock-hewn-churches-of-lalibela",
    title: "Eleven Churches Carved Downward into Living Rock at Lalibela",
    dimension: "philosophy-and-faith",
    kicker: "Architecture & Faith",
    wikiTitle: "Lalibela",
    year: 1200,
    yearSpan: [1180, 1230],
    coords: [39.04, 12.03],
    placeLabel: "Lalibela, Ethiopian Highlands",
    region: "africa",
    lens: "beliefs",
    angle:
      "Chiseled straight down out of red volcanic tuff into a subterranean network of trenches, courtyards, and active pilgrimage sanctuaries.",
  },
  {
    slug: "enheduanna-first-named-author",
    title: "Enheduanna: The First Named Author in Human History",
    dimension: "poetry-and-art",
    kicker: "Poetry & Cuneiform",
    wikiTitle: "Enheduanna",
    year: -2285,
    yearSpan: [-2285, -2250],
    coords: [46.1, 30.96],
    placeLabel: "Ur, Mesopotamia",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "High priestess of Ur and daughter of Sargon of Akkad, who signed her own name to Sumerian temple hymns and a fierce poem about exile.",
  },
  {
    slug: "rumi-and-shams-of-tabriz-in-konya",
    title: "Rumi, Shams of Tabriz, and the Poems That Crossed Every Border",
    dimension: "poetry-and-art",
    kicker: "Poetry & Mysticism",
    wikiTitle: "Rumi",
    year: 1244,
    yearSpan: [1207, 1273],
    coords: [32.48, 37.87],
    placeLabel: "Balkh & Konya",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "How a jurist fleeing Mongol invasions met a wandering dervish in Seljuk Konya and poured his grief into Persian verse read across faiths.",
  },
  {
    slug: "ibn-al-haythams-dark-room-and-optics",
    title: "Ibn al-Haytham's Dark Room and Experimental Optics",
    dimension: "science-and-nature",
    kicker: "Optics & Method",
    wikiTitle: "Ibn_al-Haytham",
    year: 1021,
    yearSpan: [965, 1040],
    coords: [31.23, 30.04],
    placeLabel: "Basra & Cairo",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "Using pinhole light beams, mirrors, and controlled experiments in Fatimid Cairo, Ibn al-Haytham proved vision enters the eye rather than shooting out of it.",
  },
  {
    slug: "dead-sea-scrolls-and-jars-of-qumran",
    title: "Shepherds, Clay Jars, and the Scrolls of Qumran",
    dimension: "archaeology-and-archives",
    kicker: "Manuscripts & Caves",
    wikiTitle: "Dead_Sea_Scrolls",
    year: 1947,
    yearSpan: [-250, 1956],
    coords: [35.46, 31.74],
    placeLabel: "Qumran, Judean Desert",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "How Bedouin shepherds hunting a stray goat found linen-wrapped parchment jars containing biblical and sectarian texts a thousand years older than known copies.",
  },
  {
    slug: "olive-oil-laurel-and-aleppo-soap-kettles",
    title: "Olive Oil, Laurel Berry, and the Soap Kettles of Aleppo",
    dimension: "everyday-things",
    kicker: "Chemistry & Craft",
    wikiTitle: "Aleppo_soap",
    year: 1100,
    yearSpan: [900, 1900],
    coords: [37.16, 36.2],
    placeLabel: "Aleppo, Syria",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "Cauldrons of olive oil, desert-plant alkali, and fragrant bay-laurel oil cured in stone towers for months — and carried across the Mediterranean to Marseille.",
  },
  {
    slug: "jai-singhs-giant-stone-sundials-of-jaipur",
    title: "Jai Singh's Giant Stone Sundials of Jaipur",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Masonry",
    wikiTitle: "Jantar_Mantar,_Jaipur",
    year: 1734,
    yearSpan: [1724, 1738],
    coords: [75.82, 26.92],
    placeLabel: "Jaipur, Rajasthan",
    region: "south-asia",
    lens: "craft",
    angle:
      "Why Maharaja Sawai Jai Singh abandoned wobbly brass astrolabes to build a 27-meter stone equinoctial sundial accurate to two seconds.",
  },
  {
    slug: "mirabai-and-the-rebel-songs-of-bhakti",
    title: "Mirabai: The Rajput Princess Who Walked Out Singing",
    dimension: "poetry-and-art",
    kicker: "Poetry & Dissent",
    wikiTitle: "Mirabai",
    year: 1530,
    yearSpan: [1498, 1547],
    coords: [74.63, 24.88],
    placeLabel: "Merta, Chittor & Dwarka",
    region: "south-asia",
    lens: "voices",
    angle:
      "Defying royal seclusion, widowhood rules, and caste boundaries, Mirabai sang devotional poems in everyday vernaculars still sung across North India.",
  },
  {
    slug: "bakhshali-birch-bark-and-zero",
    title: "Birch Bark and the Oldest Carbon-Dated Zero",
    dimension: "science-and-nature",
    kicker: "Mathematics & Ink",
    wikiTitle: "Bakhshali_manuscript",
    year: 300,
    yearSpan: [224, 993],
    coords: [72.16, 34.28],
    placeLabel: "Bakhshali, Gandhara",
    region: "south-asia",
    lens: "craft",
    angle:
      "Seventy fragile birch-bark leaves unearthed by a farmer in 1881, filled with merchant math problems and solid ink dots marking zero as a placeholder.",
  },
  {
    slug: "ambedkar-and-the-mahad-water-tank-1927",
    title: "B. R. Ambedkar and the Fight for a Single Tank of Water",
    dimension: "law-and-dissent",
    kicker: "Civil Rights & Law",
    wikiTitle: "Mahad_Satyagraha",
    year: 1927,
    yearSpan: [1927, 1928],
    coords: [73.41, 18.08],
    placeLabel: "Mahad, Maharashtra",
    region: "south-asia",
    lens: "voices",
    angle:
      "How thousands of Dalit marchers drank from the public Chavdar Tank in 1927, turning access to drinking water into a landmark struggle for human equality.",
  },
  {
    slug: "inverted-palaces-indian-stepwells",
    title: "Inverted Palaces: How India Built Underground Stepwells",
    dimension: "everyday-things",
    kicker: "Water & Architecture",
    wikiTitle: "Stepwell",
    year: 1050,
    yearSpan: [600, 1700],
    coords: [72.1, 23.86],
    placeLabel: "Gujarat & Rajasthan",
    region: "south-asia",
    lens: "craft",
    angle:
      "Multi-story subterranean stone pavilions — many commissioned by women patrons — that harvested monsoon aquifers and cooled travelers by ten degrees.",
  },
  {
    slug: "dunhuang-star-chart-of-tang-china",
    title: "The Tang Dynasty Star Map Painted on Paper",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Maps",
    wikiTitle: "Dunhuang_Star_Chart",
    year: 700,
    yearSpan: [649, 710],
    coords: [94.8, 40.04],
    placeLabel: "Dunhuang, Tang China",
    region: "east-asia",
    lens: "craft",
    angle:
      "More than 1,300 stars plotted in black, red, and white ink across a silk-paper scroll — the oldest surviving complete star atlas from any civilization.",
  },
  {
    slug: "prussian-blue-and-hokusais-great-wave",
    title: "Prussian Blue and the Woodblock Wave That Crossed Oceans",
    dimension: "poetry-and-art",
    kicker: "Chemistry & Art",
    wikiTitle: "The_Great_Wave_off_Kanagawa",
    year: 1831,
    yearSpan: [1706, 1833],
    coords: [139.69, 35.68],
    placeLabel: "Edo (Tokyo) & Nagasaki",
    region: "east-asia",
    lens: "routes",
    angle:
      "How a synthetic blue pigment accidentally discovered in Berlin reached Edo through Dutch ships and let seventy-year-old Hokusai print his iconic wave.",
  },
  {
    slug: "terracotta-army-of-qin-shi-huang",
    title: "Eight Thousand Clay Soldiers Buried for an Emperor",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Workshops",
    wikiTitle: "Terracotta_Army",
    year: -210,
    yearSpan: [-246, -208],
    coords: [109.27, 34.38],
    placeLabel: "Xi'an, Shaanxi",
    region: "east-asia",
    lens: "peoples",
    angle:
      "Mass-produced assembly lines of individually modeled faces, chrome-plated bronze crossbows, and the farmers digging a well in 1974 who struck clay.",
  },
  {
    slug: "zheng-yi-sao-cantonese-pirate-commander",
    title: "Zheng Yi Sao: The Pirate Commander Who Won Her Own Pardon",
    dimension: "law-and-dissent",
    kicker: "Maritime Law & Power",
    wikiTitle: "Zheng_Yi_Sao",
    year: 1810,
    yearSpan: [1801, 1844],
    coords: [113.26, 23.13],
    placeLabel: "Pearl River Delta, Qing China",
    region: "east-asia",
    lens: "routes",
    angle:
      "Commanding hundreds of junks under a strict written code of discipline, a former Cantonese boatwoman negotiated amnesty and kept her fleet's loot.",
  },
  {
    slug: "li-shizhen-and-the-compendium-of-materia-medica",
    title: "Twenty-Seven Years of Herbs: Li Shizhen's Great Pharmacopoeia",
    dimension: "science-and-nature",
    kicker: "Botany & Medicine",
    wikiTitle: "Li_Shizhen",
    year: 1578,
    yearSpan: [1518, 1593],
    coords: [115.44, 30.23],
    placeLabel: "Qizhou, Ming China",
    region: "east-asia",
    lens: "craft",
    angle:
      "Interviewing fishermen, miners, and herb gatherers across Ming China to classify nearly 1,900 plants, minerals, and remedies — and debunk toxic immortality elixirs.",
  },
  {
    slug: "vavilov-and-the-botanists-of-leningrad",
    title: "The Botanists Who Starved to Protect the World's Seed Bank",
    dimension: "shocks-and-survival",
    kicker: "Botany & Siege",
    wikiTitle: "Nikolai_Vavilov",
    year: 1942,
    yearSpan: [1920, 1944],
    coords: [30.31, 59.93],
    placeLabel: "Leningrad & Central Asia",
    region: "central-asia-steppe",
    lens: "shocks",
    angle:
      "How Nikolai Vavilov collected crop biodiversity across five continents — and how his staff died of hunger surrounded by sacks of edible seeds during the siege.",
  },
  {
    slug: "ibn-sinas-canon-of-medicine",
    title: "Ibn Sina's Canon of Medicine Written on the Run",
    dimension: "science-and-nature",
    kicker: "Medicine & Philosophy",
    wikiTitle: "Avicenna",
    year: 1025,
    yearSpan: [980, 1037],
    coords: [64.42, 39.77],
    placeLabel: "Bukhara, Hamadan & Isfahan",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Born near Bukhara, Ibn Sina drafted clinical trial rules, quarantine ideas, and five volumes of medicine while dodging rival princes across Persia.",
  },
  {
    slug: "scythian-gold-and-warrior-women-of-the-steppe",
    title: "Gold Stags and Warrior Women of the Eurasian Steppe",
    dimension: "archaeology-and-archives",
    kicker: "Steppe & Archaeology",
    wikiTitle: "Scythians",
    year: -500,
    yearSpan: [-700, -200],
    coords: [35.0, 47.5],
    placeLabel: "Pontic-Caspian Steppe",
    region: "central-asia-steppe",
    lens: "peoples",
    angle:
      "Kurgan burial mounds revealing horse-riding archers, intricate animal-style gold, and armed women buried with bows who inspired Greek myths of the Amazons.",
  },
  {
    slug: "sputnik-beeping-above-the-kazakh-steppe",
    title: "A Polished Metal Sphere Beeping Above the Kazakh Steppe",
    dimension: "sky-and-calendars",
    kicker: "Space & Radio",
    wikiTitle: "Sputnik_1",
    year: 1957,
    yearSpan: [1957, 1958],
    coords: [63.34, 45.92],
    placeLabel: "Baikonur, Kazakh SSR",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Fifty-eight centimeters wide with four whip antennas, launched from the Kazakh steppe to broadcast radio pulses amateur operators could hear in every country.",
  },
  {
    slug: "yassa-and-mongol-steppe-law",
    title: "Relay Horses, Religious Tolerance, and Mongol Steppe Law",
    dimension: "law-and-dissent",
    kicker: "Law & Empire",
    wikiTitle: "Yassa",
    year: 1206,
    yearSpan: [1206, 1300],
    coords: [102.84, 47.2],
    placeLabel: "Onon River & Karakorum",
    region: "central-asia-steppe",
    lens: "peoples",
    angle:
      "How the Mongol Empire combined ruthless conquest with strict protection for envoys, postal stations, merchants, and tax-exempt clergy of every faith.",
  },
  {
    slug: "krakatoa-1883-heard-by-telegraph",
    title: "Krakatoa 1883: The Explosion Heard Around the World",
    dimension: "shocks-and-survival",
    kicker: "Volcano & Telegraphs",
    wikiTitle: "1883_eruption_of_Krakatoa",
    year: 1883,
    yearSpan: [1883, 1884],
    coords: [105.42, -6.1],
    placeLabel: "Sunda Strait, Indonesia",
    region: "southeast-asia-oceania",
    lens: "shocks",
    angle:
      "Pressure waves circled Earth four times, tsunamis swept Java and Sumatra, and undersea telegraph cables turned a local cataclysm into the first real-time global news event.",
  },
  {
    slug: "javanese-gamelan-at-the-1889-paris-exposition",
    title: "Bronze Gongs of Java and the Sound That Astonished Paris",
    dimension: "poetry-and-art",
    kicker: "Music & Metallurgy",
    wikiTitle: "Gamelan",
    year: 1889,
    yearSpan: [800, 1890],
    coords: [110.36, -7.8],
    placeLabel: "Java & Paris",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "Tuned bronze ensembles built for Javanese courts and shadow theater whose shimmering interlocking scales transformed Claude Debussy and modern European music.",
  },
  {
    slug: "breadfruit-empire-and-the-bounty-mutiny",
    title: "Breadfruit Trees, Empire, and the Mutiny on HMS Bounty",
    dimension: "everyday-things",
    kicker: "Botany & Empire",
    wikiTitle: "Mutiny_on_the_Bounty",
    year: 1789,
    yearSpan: [1787, 1790],
    coords: [-149.55, -17.65],
    placeLabel: "Tahiti & South Pacific",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "Why the Royal Navy turned a warship into a floating greenhouse to haul Tahitian breadfruit to Caribbean plantations — and why the crew threw the saplings overboard.",
  },
  {
    slug: "rongorongo-unread-tablets-of-rapa-nui",
    title: "The Unread Wooden Tablets of Rapa Nui",
    dimension: "archaeology-and-archives",
    kicker: "Scripts & Loss",
    wikiTitle: "Rongorongo",
    year: 1864,
    yearSpan: [1800, 1870],
    coords: [-109.35, -27.11],
    placeLabel: "Rapa Nui (Easter Island)",
    region: "southeast-asia-oceania",
    lens: "voices",
    angle:
      "Two dozen driftwood boards incised with birds, fish, and geometric glyphs in alternating upside-down lines — left undeciphered after slave raids decimated the island's elders.",
  },
  {
    slug: "srivijaya-the-forgotten-maritime-empire",
    title: "The Vanished Maritime Empire of Sumatra Rediscovered in 1918",
    dimension: "archaeology-and-archives",
    kicker: "Trade & Rediscovery",
    wikiTitle: "Srivijaya",
    year: 700,
    yearSpan: [670, 1025],
    coords: [104.75, -2.99],
    placeLabel: "Palembang, Sumatra",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "For centuries a Buddhist sea power controlling the Strait of Malacca faded from local memory — until epigrapher George Coedes pieced it back together from stone inscriptions and Chinese travelogues.",
  },
  {
    slug: "maya-blue-indigo-and-clay-chemistry",
    title: "The Indestructible Maya Blue Pigment of Indigo and Clay",
    dimension: "science-and-nature",
    kicker: "Chemistry & Color",
    wikiTitle: "Maya_blue",
    year: 600,
    yearSpan: [300, 1500],
    coords: [-88.57, 20.68],
    placeLabel: "Yucatan & Chiapas, Mesoamerica",
    region: "americas",
    lens: "craft",
    angle:
      "How Maya chemists cooked organic indigo inside microscopic channels of palygorskite clay to create a turquoise paint that resists acids, rain, and centuries of jungle heat.",
  },
  {
    slug: "quilombo-dos-palmares-and-zumbi",
    title: "Palmares: The Century-Long Republic of Escaped Slaves",
    dimension: "law-and-dissent",
    kicker: "Freedom & Resistance",
    wikiTitle: "Palmares_(quilombo)",
    year: 1650,
    yearSpan: [1605, 1694],
    coords: [-36.03, -9.16],
    placeLabel: "Serra da Barriga, Brazil",
    region: "americas",
    lens: "peoples",
    angle:
      "In the palm-forested hills of northeastern Brazil, thousands of self-liberated Africans built fortified towns, farms, and iron forges that outlasted Dutch and Portuguese armies for nearly a century.",
  },
  {
    slug: "phillis-wheatley-and-the-eighteen-men-of-boston",
    title: "Phillis Wheatley: Examined by Eighteen Men to Prove Her Poems",
    dimension: "poetry-and-art",
    kicker: "Poetry & Slavery",
    wikiTitle: "Phillis_Wheatley",
    year: 1773,
    yearSpan: [1761, 1784],
    coords: [-71.06, 42.36],
    placeLabel: "Boston & London",
    region: "americas",
    lens: "voices",
    angle:
      "Kidnapped from West Africa as a child, Phillis Wheatley mastered Latin and English verse — and had to face an attestation panel of Boston notables before London would print her book.",
  },
  {
    slug: "cacao-beans-as-money-in-mesoamerica",
    title: "When Cacao Beans Bought Tamales, Turkeys, and Taxes",
    dimension: "everyday-things",
    kicker: "Botany & Currency",
    wikiTitle: "Theobroma_cacao",
    year: 1450,
    yearSpan: [-1500, 1550],
    coords: [-99.13, 19.43],
    placeLabel: "Soconusco & Tenochtitlan",
    region: "americas",
    lens: "routes",
    angle:
      "Before chocolate became a sweet bar, frothy bitter cacao was both a sacred drink and literal small change — complete with counterfeiters stuffing empty husks with clay.",
  },
  {
    slug: "annie-jump-cannon-and-the-harvard-computers",
    title: "Annie Jump Cannon and the Women Who Classified 350,000 Stars",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Women",
    wikiTitle: "Annie_Jump_Cannon",
    year: 1918,
    yearSpan: [1896, 1941],
    coords: [-71.13, 42.38],
    placeLabel: "Cambridge, Massachusetts",
    region: "americas",
    lens: "craft",
    angle:
      "Paid a fraction of male astronomers' wages, Annie Jump Cannon inspected glass photographic plates at three stars a minute and created the O-B-A-F-G-K-M stellar classification still used today.",
  },
  {
    slug: "lisbon-earthquake-1755-and-enlightenment-doubt",
    title: "All Saints' Day 1755: The Earthquake That Shook Faith",
    dimension: "shocks-and-survival",
    kicker: "Disaster & Philosophy",
    wikiTitle: "1755_Lisbon_earthquake",
    year: 1755,
    yearSpan: [1755, 1759],
    coords: [-9.14, 38.72],
    placeLabel: "Lisbon, Portugal",
    region: "europe",
    lens: "shocks",
    angle:
      "When a quake, tsunami, and fire struck packed churches on a holy morning, Pombal sent out the first seismological survey while Voltaire and Rousseau argued over whether the world was just.",
  },
  {
    slug: "olympe-de-gouges-and-the-rights-of-woman",
    title: "Olympe de Gouges and the Declaration of the Rights of Woman",
    dimension: "law-and-dissent",
    kicker: "Rights & Revolution",
    wikiTitle: "Olympe_de_Gouges",
    year: 1791,
    yearSpan: [1789, 1793],
    coords: [2.35, 48.86],
    placeLabel: "Paris, France",
    region: "europe",
    lens: "voices",
    angle:
      "A playwright and abolitionist who rewrote the French Revolution's manifesto article by article for women — and argued that if women had the right to mount the scaffold, they had the right to the podium.",
  },
  {
    slug: "herculaneum-carbonized-scrolls-and-x-rays",
    title: "The Carbonized Scrolls of Herculaneum",
    dimension: "archaeology-and-archives",
    kicker: "Papyri & Physics",
    wikiTitle: "Herculaneum_papyri",
    year: 79,
    yearSpan: [79, 2024],
    coords: [14.35, 40.81],
    placeLabel: "Herculaneum, Bay of Naples",
    region: "europe",
    lens: "craft",
    angle:
      "Hundreds of Epicurean philosophy scrolls baked into lumps of charcoal by Vesuvius — surviving for two millennia until particle accelerators and machine learning began reading them unopened.",
  },
  {
    slug: "marie-anne-lavoisier-and-the-naming-of-oxygen",
    title: "The Chemistry Salon That Named Oxygen Before the Guillotine",
    dimension: "science-and-nature",
    kicker: "Chemistry & Revolution",
    wikiTitle: "Marie-Anne_Paulze_Lavoisier",
    year: 1789,
    yearSpan: [1771, 1794],
    coords: [2.36, 48.85],
    placeLabel: "Paris Arsenal, France",
    region: "europe",
    lens: "craft",
    angle:
      "Engraving precision laboratory instruments, translating rival English papers, and recording every weight measurement alongside Antoine Lavoisier as they overthrew phlogiston.",
  },
  {
    slug: "volcanic-winter-of-536-ce",
    title: "536 CE: The Eighteen Months the Sun Went Dim",
    dimension: "shocks-and-survival",
    kicker: "Climate & Ice Cores",
    wikiTitle: "Volcanic_winter_of_536",
    year: 536,
    yearSpan: [536, 545],
    coords: [28.98, 41.01],
    placeLabel: "Mediterranean, China & Ice Cores",
    region: "europe",
    lens: "shocks",
    angle:
      "Chroniclers from Constantinople to Ireland and China recorded a mysterious dry fog, summer snow, and failed harvests — later matched to volcanic sulfate spikes trapped in Greenland and Antarctic ice.",
  },
  // --- Wave 6: 40 additional global fresh-topic Short Histories (120 -> 160) ---
  {
    slug: "kebra-nagast-and-ethiopias-book-of-kings",
    title: "The Kebra Nagast and Ethiopia's Book of Royal Lineage",
    dimension: "philosophy-and-faith",
    kicker: "Manuscripts & Faith",
    wikiTitle: "Kebra_Nagast",
    year: 1320,
    yearSpan: [1314, 1344],
    coords: [38.72, 14.12],
    placeLabel: "Aksum, Ethiopian Highlands",
    region: "africa",
    lens: "beliefs",
    angle:
      "Compiled in Ge'ez in fourteenth-century Ethiopia, the Kebra Nagast braided the Queen of Sheba, King Solomon, and the Ark of the Covenant into a national charter.",
  },
  {
    slug: "coral-stone-palaces-of-kilwa-kisiwani",
    title: "Coral-Stone Palaces and Gold Coins of Kilwa Kisiwani",
    dimension: "everyday-things",
    kicker: "Swahili Coast & Trade",
    wikiTitle: "Kilwa_Sultanate",
    year: 1331,
    yearSpan: [1000, 1505],
    coords: [39.51, -8.96],
    placeLabel: "Kilwa Kisiwani, Tanzania",
    region: "africa",
    lens: "routes",
    angle:
      "Built from quarried reef coral and funded by Sofala gold and Indian Ocean monsoon trade, Kilwa minted its own copper coins and dazzled Ibn Battuta.",
  },
  {
    slug: "mansa-musas-gold-caravan-to-cairo",
    title: "When Mansa Musa's Caravan Flooded Cairo with Gold",
    dimension: "everyday-things",
    kicker: "Gold & Inflation",
    wikiTitle: "Mansa_Musa",
    year: 1324,
    yearSpan: [1312, 1337],
    coords: [-8.0, 12.65],
    placeLabel: "Niani, Timbuktu & Cairo",
    region: "africa",
    lens: "routes",
    angle:
      "How the ruler of Mali crossed the Sahara with tens of thousands of attendants and so much West African gold that Cairo's metal market stayed depressed for a decade.",
  },
  {
    slug: "yaa-asantewaa-and-the-war-of-the-golden-stool",
    title: "Yaa Asantewaa and the War of the Golden Stool",
    dimension: "law-and-dissent",
    kicker: "Sovereignty & Resistance",
    wikiTitle: "Yaa_Asantewaa",
    year: 1900,
    yearSpan: [1896, 1901],
    coords: [-1.62, 6.69],
    placeLabel: "Kumasi, Asante (Ghana)",
    region: "africa",
    lens: "peoples",
    angle:
      "When a British governor demanded to sit on the sacred Golden Stool of the Asante, Queen Mother Yaa Asantewaa rallied the chiefs and led a months-long siege of Kumasi.",
  },
  {
    slug: "rock-paintings-of-a-green-sahara-at-tassili",
    title: "Hippos and Cattle Painted Across a Once-Green Sahara",
    dimension: "archaeology-and-archives",
    kicker: "Climate & Rock Art",
    wikiTitle: "Tassili_n'Ajjer",
    year: -3000,
    yearSpan: [-3400, -1000],
    coords: [9.5, 25.5],
    placeLabel: "Tassili n'Ajjer, Algeria",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "Thousands of sandstone shelter paintings in today's hyper-arid Sahara depicting swimmers, crocodiles, and vast cattle herds from the African Humid Period.",
  },
  {
    slug: "flood-tablet-of-gilgamesh-in-victorian-london",
    title: "The Flood Tablet That Electrified Victorian London",
    dimension: "poetry-and-art",
    kicker: "Cuneiform & Epics",
    wikiTitle: "Epic_of_Gilgamesh",
    year: 1872,
    yearSpan: [-2100, 1872],
    coords: [43.15, 36.36],
    placeLabel: "Nineveh & British Museum",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "How a self-taught bank-note engraver named George Smith deciphered a dusty Nineveh clay fragment and read a Mesopotamian flood story older than Genesis.",
  },
  {
    slug: "cyrus-cylinder-of-babylon",
    title: "What the Baked-Clay Cyrus Cylinder Actually Says",
    dimension: "law-and-dissent",
    kicker: "Empire & Propaganda",
    wikiTitle: "Cyrus_Cylinder",
    year: -539,
    yearSpan: [-539, -530],
    coords: [44.42, 32.54],
    placeLabel: "Babylon, Mesopotamia",
    region: "west-asia-north-africa",
    lens: "peoples",
    angle:
      "Buried in the foundation walls of Babylon, a barrel-shaped Akkadian inscription restoring local gods and displaced peoples — and why modern readers keep reinterpreting it.",
  },
  {
    slug: "al-khansa-and-the-elegies-of-arabia",
    title: "Al-Khansa: The Poet Whose Elegies Defined Arabic Verse",
    dimension: "poetry-and-art",
    kicker: "Poetry & Grief",
    wikiTitle: "Al-Khansa",
    year: 620,
    yearSpan: [575, 645],
    coords: [41.5, 24.5],
    placeLabel: "Najd & Medina, Arabia",
    region: "west-asia-north-africa",
    lens: "voices",
    angle:
      "Refusing to stop mourning her slain brothers at the poetry markets of Ukaz, Al-Khansa turned personal bereavement into the benchmark of classical Arabic elegy.",
  },
  {
    slug: "flash-flood-dams-beneath-petra",
    title: "Flash-Flood Dams and Ceramic Pipes Beneath Petra",
    dimension: "everyday-things",
    kicker: "Water & Desert Cities",
    wikiTitle: "Petra",
    year: 50,
    yearSpan: [-300, 363],
    coords: [35.44, 30.33],
    placeLabel: "Petra, Jordan",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "Behind its famous rock-cut facades, Nabataean engineers hid cisterns, diversion tunnels, and pressurized terracotta pipelines that sustained gardens and pools in a canyon desert.",
  },
  {
    slug: "zanj-rebellion-in-abbasid-marshes",
    title: "The Zanj Rebellion: Fourteen Years of Marshland Warfare",
    dimension: "law-and-dissent",
    kicker: "Labor & Uprising",
    wikiTitle: "Zanj_Rebellion",
    year: 869,
    yearSpan: [869, 883],
    coords: [47.82, 30.51],
    placeLabel: "Basra & Southern Iraq",
    region: "west-asia-north-africa",
    lens: "shocks",
    angle:
      "Enslaved East African workers scraping salt crusts off southern Iraqi marshes rose up, built a fortified rebel capital, and shook the Abbasid Caliphate for fourteen years.",
  },
  {
    slug: "sushruta-samhita-and-ancient-indian-surgery",
    title: "Reconstructing Noses and Cataract Needles in Varanasi",
    dimension: "science-and-nature",
    kicker: "Surgery & Medicine",
    wikiTitle: "Sushruta_Samhita",
    year: -500,
    yearSpan: [-600, 300],
    coords: [82.97, 25.32],
    placeLabel: "Varanasi, North India",
    region: "south-asia",
    lens: "craft",
    angle:
      "A foundational Sanskrit surgical treatise detailing more than a hundred steel instruments, practice incisions on gourds, cataract couching, and forehead-flap rhinoplasty.",
  },
  {
    slug: "ajanta-painted-caves-in-the-gorge",
    title: "Thirty Painted Buddhist Caves Hidden in a Jungle Gorge",
    dimension: "poetry-and-art",
    kicker: "Murals & Architecture",
    wikiTitle: "Ajanta_Caves",
    year: 480,
    yearSpan: [-200, 500],
    coords: [75.7, 20.55],
    placeLabel: "Ajanta, Maharashtra",
    region: "south-asia",
    lens: "beliefs",
    angle:
      "Carved into a basalt cliff along the Waghora River, monasteries covered in luminous tempera murals of court life, ships, and Jataka tales lay untouched for over a millennium.",
  },
  {
    slug: "aryabhatas-spinning-earth-499",
    title: "Aryabhata's Spinning Earth and Trigonometric Tables of 499 CE",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Math",
    wikiTitle: "Aryabhata",
    year: 499,
    yearSpan: [476, 550],
    coords: [85.13, 25.61],
    placeLabel: "Kusumapura (Patna), Gupta India",
    region: "south-asia",
    lens: "craft",
    angle:
      "At twenty-three, Aryabhata compressed sine tables, pi approximations, eclipse shadows, and Earth's daily axial rotation into 121 concise Sanskrit verses.",
  },
  {
    slug: "kallanai-two-thousand-year-stone-dam",
    title: "The Two-Thousand-Year-Old Stone Dam Across the Kaveri",
    dimension: "everyday-things",
    kicker: "Water & Engineering",
    wikiTitle: "Kallanai",
    year: 150,
    yearSpan: [100, 1900],
    coords: [78.82, 10.83],
    placeLabel: "Tiruchirappalli, Tamil Nadu",
    region: "south-asia",
    lens: "craft",
    angle:
      "Built by Chola engineers from unhewn boulders sunk into shifting river sand, the Grand Anicut still diverts Kaveri floodwaters into delta rice fields two millennia later.",
  },
  {
    slug: "begum-rokeya-and-sultanas-dream-1905",
    title: "Sultana's Dream: The 1905 Bengali Solar-Powered Utopia",
    dimension: "poetry-and-art",
    kicker: "Science Fiction & Women",
    wikiTitle: "Begum_Rokeya",
    year: 1905,
    yearSpan: [1880, 1932],
    coords: [88.36, 22.57],
    placeLabel: "Calcutta & Bhagalpur, Bengal",
    region: "south-asia",
    lens: "voices",
    angle:
      "To pass an afternoon in 1905, educator Begum Rokeya wrote a biting feminist science-fiction satire where women scientists run a peaceful world on solar heat and cloud-harvested water.",
  },
  {
    slug: "zhang-hengs-bronze-earthquake-detector",
    title: "Zhang Heng's Bronze Toads and the First Seismoscope",
    dimension: "science-and-nature",
    kicker: "Instruments & Earth",
    wikiTitle: "Zhang_Heng",
    year: 132,
    yearSpan: [78, 139],
    coords: [112.45, 34.62],
    placeLabel: "Luoyang, Han China",
    region: "east-asia",
    lens: "craft",
    angle:
      "When a bronze dragon dropped a ball into a toad's mouth in Han Luoyang while nobody felt a tremor, court skeptics mocked Zhang Heng — until a messenger arrived days later from a distant quake.",
  },
  {
    slug: "du-fu-refugee-poet-of-tang-china",
    title: "Du Fu: War Refugees, Cracked Roofs, and Tang Poetry",
    dimension: "poetry-and-art",
    kicker: "Poetry & War",
    wikiTitle: "Du_Fu",
    year: 759,
    yearSpan: [712, 770],
    coords: [104.06, 30.67],
    placeLabel: "Chang'an & Chengdu, Tang China",
    region: "east-asia",
    lens: "voices",
    angle:
      "Caught in the An Lushan Rebellion, Du Fu traded court ambition for spare, devastating poems about conscripted villagers, starving officials, and autumn wind tearing off his thatched roof.",
  },
  {
    slug: "king-sejongs-hangul-alphabet-1446",
    title: "King Sejong's Alphabet Built from the Shape of the Mouth",
    dimension: "law-and-dissent",
    kicker: "Scripts & Literacy",
    wikiTitle: "Hangul",
    year: 1446,
    yearSpan: [1443, 1446],
    coords: [126.98, 37.57],
    placeLabel: "Hanseong (Seoul), Joseon Korea",
    region: "east-asia",
    lens: "voices",
    angle:
      "Over the protests of aristocratic scholars guarding classical Chinese, King Sejong unveiled a phonetic alphabet whose consonant letters literally diagram the tongue and throat.",
  },
  {
    slug: "kintsugi-gold-seams-in-broken-pottery",
    title: "Gold-Lacquer Seams: How Japan Turned Cracks into Craft",
    dimension: "poetry-and-art",
    kicker: "Ceramics & Aesthetics",
    wikiTitle: "Kintsugi",
    year: 1500,
    yearSpan: [1450, 1700],
    coords: [135.76, 35.01],
    placeLabel: "Kyoto, Muromachi Japan",
    region: "east-asia",
    lens: "craft",
    angle:
      "Using toxic tree-sap urushi lacquer dusted with powdered gold, Japanese artisans mended treasured tea bowls so visibly that breaks became part of the vessel's biography.",
  },
  {
    slug: "wu-lien-teh-and-the-manchurian-plague-mask",
    title: "Wu Lien-teh and the Gauze Mask That Stopped a Plague",
    dimension: "shocks-and-survival",
    kicker: "Medicine & Epidemics",
    wikiTitle: "Wu_Lien-teh",
    year: 1910,
    yearSpan: [1910, 1911],
    coords: [126.64, 45.75],
    placeLabel: "Harbin, Manchuria",
    region: "east-asia",
    lens: "shocks",
    angle:
      "Sent to Harbin during a 100-percent-fatal outbreak, Penang-born doctor Wu Lien-teh proved the plague was airborne and designed the layered cloth respirator that inspired modern medical masks.",
  },
  {
    slug: "book-of-dede-korkut-steppe-epics",
    title: "The Book of Dede Korkut: Oghuz Epics of the Steppe",
    dimension: "poetry-and-art",
    kicker: "Oral Epics & Steppe",
    wikiTitle: "Book_of_Dede_Korkut",
    year: 1400,
    yearSpan: [1100, 1550],
    coords: [43.0, 40.5],
    placeLabel: "Anatolia, Caucasus & Central Asia",
    region: "central-asia-steppe",
    lens: "voices",
    angle:
      "Twelve prose-and-verse tales sung to the kopuz lute — featuring wrestling warrior-brides, a one-eyed giant, and horse-herding clans caught between nomadic custom and Islam.",
  },
  {
    slug: "battle-of-talas-and-paper-on-the-silk-road",
    title: "The Battle of Talas and How Paper Crossed Central Asia",
    dimension: "everyday-things",
    kicker: "Paper & Silk Road",
    wikiTitle: "Battle_of_Talas",
    year: 751,
    yearSpan: [751, 800],
    coords: [71.37, 42.9],
    placeLabel: "Talas River, Kyrgyzstan & Samarkand",
    region: "central-asia-steppe",
    lens: "routes",
    angle:
      "When Tang and Abbasid armies clashed on the Talas River in 751, Samarkand soon became a hub of rag-paper mills — though archaeology shows paper was already moving west before the battle.",
  },
  {
    slug: "tarim-basin-mummies-and-tartan-wool",
    title: "Felt Hats and Tartan Wool: The Mummies of the Tarim Basin",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & DNA",
    wikiTitle: "Tarim_mummies",
    year: -1800,
    yearSpan: [-2000, -500],
    coords: [86.0, 40.5],
    placeLabel: "Taklamakan Desert, Xinjiang",
    region: "central-asia-steppe",
    lens: "peoples",
    angle:
      "Salty desert sand preserved boat-shaped coffins, cheese necklaces, and brightly dyed wool twill — while ancient genomics overturned decades of assumptions about who these oasis people were.",
  },
  {
    slug: "vanishing-of-the-aral-sea",
    title: "How Cotton Canals Turned an Inland Sea into Desert",
    dimension: "shocks-and-survival",
    kicker: "Ecology & Irrigation",
    wikiTitle: "Aral_Sea",
    year: 1960,
    yearSpan: [1960, 2015],
    coords: [59.5, 45.0],
    placeLabel: "Kazakhstan & Uzbekistan",
    region: "central-asia-steppe",
    lens: "shocks",
    angle:
      "Diverting the Amu Darya and Syr Darya to irrigate desert cotton shrank Earth's fourth-largest lake into salty dust, stranding rusting fishing trawlers kilometers from water.",
  },
  {
    slug: "omar-khayyam-cubic-equations-and-the-jalali-calendar",
    title: "Omar Khayyam: Cubic Equations, Stars, and Quatrains",
    dimension: "sky-and-calendars",
    kicker: "Math & Poetry",
    wikiTitle: "Omar_Khayyam",
    year: 1079,
    yearSpan: [1048, 1131],
    coords: [58.79, 36.21],
    placeLabel: "Nishapur & Isfahan, Seljuk Persia",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Long before Victorian translators made him a wine-drinking poet, Omar Khayyam solved cubic equations geometrically and helped build a solar calendar more accurate than the Gregorian.",
  },
  {
    slug: "nan-madol-basalt-city-on-the-reef",
    title: "Basalt Logs Stacked into a Lagoon City at Nan Madol",
    dimension: "archaeology-and-archives",
    kicker: "Architecture & Pacific",
    wikiTitle: "Nan_Madol",
    year: 1200,
    yearSpan: [1100, 1628],
    coords: [158.33, 6.84],
    placeLabel: "Pohnpei, Micronesia",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "Nearly a hundred artificial coral-reef islets linked by tidal canals and walled with multi-ton columnar basalt logs hauled across the lagoon for the Saudeleur dynasty.",
  },
  {
    slug: "lapita-pottery-and-the-first-pacific-voyagers",
    title: "Stamped Clay Pots and the First Voyagers of the Open Pacific",
    dimension: "archaeology-and-archives",
    kicker: "Navigation & Ceramics",
    wikiTitle: "Lapita_culture",
    year: -1200,
    yearSpan: [-1600, -500],
    coords: [167.0, -15.5],
    placeLabel: "Bismarck Archipelago to Tonga",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "How outrigger-canoe sailors carrying obsidian, pigs, and dentate-stamped pottery crossed hundreds of kilometers of open ocean to settle Melanesia and western Polynesia.",
  },
  {
    slug: "kartinis-letters-from-java-1899",
    title: "Raden Ajeng Kartini's Letters from Behind Seclusion Walls",
    dimension: "law-and-dissent",
    kicker: "Letters & Education",
    wikiTitle: "Kartini",
    year: 1899,
    yearSpan: [1879, 1904],
    coords: [110.67, -6.59],
    placeLabel: "Jepara, Central Java",
    region: "southeast-asia-oceania",
    lens: "voices",
    angle:
      "Confined to her noble family compound from age twelve, Kartini wrote electrifying Dutch-language letters critiquing colonial racism, polygamy, and the denial of girls' schooling.",
  },
  {
    slug: "ifugao-cloud-line-rice-terraces",
    title: "Carving Cloud-Line Rice Terraces into the Cordillera",
    dimension: "everyday-things",
    kicker: "Agriculture & Mountains",
    wikiTitle: "Banaue_Rice_Terraces",
    year: 1600,
    yearSpan: [1500, 1900],
    coords: [121.06, 16.92],
    placeLabel: "Ifugao, Luzon, Philippines",
    region: "southeast-asia-oceania",
    lens: "peoples",
    angle:
      "Mud-and-stone amphitheaters fed by protected mountaintop rainforests, sustained by cooperative water sharing and heirloom rice varieties in northern Luzon.",
  },
  {
    slug: "treaty-of-waitangi-two-languages-1840",
    title: "Two Languages, Two Meanings: The 1840 Treaty of Waitangi",
    dimension: "law-and-dissent",
    kicker: "Law & Translation",
    wikiTitle: "Treaty_of_Waitangi",
    year: 1840,
    yearSpan: [1840, 1975],
    coords: [174.08, -35.27],
    placeLabel: "Waitangi, Aotearoa New Zealand",
    region: "southeast-asia-oceania",
    lens: "voices",
    angle:
      "How a hurried overnight translation between English and te reo Maori split 'sovereignty' from 'governorship' — triggering land wars and a legal reckoning that continues today.",
  },
  {
    slug: "cahokia-and-monks-mound-on-the-mississippi",
    title: "Monks Mound and the Metropolis on the Mississippi",
    dimension: "archaeology-and-archives",
    kicker: "Cities & Earthworks",
    wikiTitle: "Cahokia",
    year: 1100,
    yearSpan: [1050, 1350],
    coords: [-90.06, 38.66],
    placeLabel: "Cahokia, Illinois",
    region: "americas",
    lens: "peoples",
    angle:
      "Bigger than contemporary London, a planned Mississippian city of grand plazas, timber sun-calendars, shell-bead workshops, and a ten-story earthen pyramid.",
  },
  {
    slug: "nazca-geoglyphs-of-the-peruvian-desert",
    title: "Kilometer-Wide Geoglyphs Scraped into the Peruvian Desert",
    dimension: "sky-and-calendars",
    kicker: "Landscape & Ritual",
    wikiTitle: "Nazca_Lines",
    year: 200,
    yearSpan: [-200, 600],
    coords: [-75.13, -14.74],
    placeLabel: "Nazca Pampa, Peru",
    region: "americas",
    lens: "beliefs",
    angle:
      "By brushing aside iron-oxide pebbles to expose pale clay underneath, Nazca communities drew hummingbirds, spiders, and straight ceremonial walkways preserved by one of Earth's driest climates.",
  },
  {
    slug: "sequoyah-and-the-cherokee-syllabary",
    title: "Sequoyah's Twelve-Year Quest to Invent a Writing System",
    dimension: "law-and-dissent",
    kicker: "Scripts & Literacy",
    wikiTitle: "Sequoyah",
    year: 1821,
    yearSpan: [1809, 1828],
    coords: [-85.2, 34.5],
    placeLabel: "Cherokee Nation, North America",
    region: "americas",
    lens: "voices",
    angle:
      "Unable to read English himself, silversmith Sequoyah listened to Cherokee syllables, crafted 85 characters, and sparked near-universal literacy and a bilingual newspaper within years.",
  },
  {
    slug: "tupac-amaru-ii-and-the-andean-rebellion-1780",
    title: "Tupac Amaru II and the 1780 Andean Uprising",
    dimension: "law-and-dissent",
    kicker: "Rebellion & Silver",
    wikiTitle: "Túpac_Amaru_II",
    year: 1780,
    yearSpan: [1780, 1783],
    coords: [-71.54, -14.1],
    placeLabel: "Tinta & Cusco, Viceroyalty of Peru",
    region: "americas",
    lens: "shocks",
    angle:
      "A muleteer and Indigenous noble who rallied tens of thousands against forced Potosi silver labor and colonial taxes — triggering the largest anticolonial revolt in Spanish America.",
  },
  {
    slug: "maroons-of-the-great-dismal-swamp",
    title: "The Secret Maroon Communities of the Great Dismal Swamp",
    dimension: "shocks-and-survival",
    kicker: "Freedom & Wetlands",
    wikiTitle: "Great_Dismal_Swamp_maroons",
    year: 1750,
    yearSpan: [1680, 1865],
    coords: [-76.45, 36.6],
    placeLabel: "Virginia & North Carolina",
    region: "americas",
    lens: "peoples",
    angle:
      "For nearly two centuries, self-emancipated people built hidden island settlements deep inside an impenetrable peat bog — trading hand-split shingles while evading slave patrols.",
  },
  {
    slug: "sutton-hoo-ship-burial-and-garnet-helmet",
    title: "The Buried Longship and Garnet Helmet of Sutton Hoo",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Craft",
    wikiTitle: "Sutton_Hoo",
    year: 625,
    yearSpan: [600, 1939],
    coords: [1.34, 52.09],
    placeLabel: "Suffolk, England",
    region: "europe",
    lens: "routes",
    angle:
      "Excavated on the eve of World War II, a 27-meter Anglo-Saxon ship grave packed with Byzantine silver bowls, Merovingian coins, and Sri Lankan garnets overturned the 'Dark Ages' cliché.",
  },
  {
    slug: "john-snow-and-the-broad-street-pump-1854",
    title: "The Broad Street Pump Handle and the Birth of Epidemiology",
    dimension: "science-and-nature",
    kicker: "Maps & Medicine",
    wikiTitle: "John_Snow",
    year: 1854,
    yearSpan: [1849, 1858],
    coords: [-0.14, 51.51],
    placeLabel: "Soho, London",
    region: "europe",
    lens: "shocks",
    angle:
      "When doctors blamed cholera on foul air, anesthetist John Snow mapped deaths door-by-door around a single Soho water pump — and noticed why brewery workers drinking beer stayed alive.",
  },
  {
    slug: "ada-lovelace-and-the-engine-that-could-compose-music",
    title: "Ada Lovelace's Notes on a Machine Beyond Numbers",
    dimension: "science-and-nature",
    kicker: "Computing & Vision",
    wikiTitle: "Ada_Lovelace",
    year: 1843,
    yearSpan: [1815, 1852],
    coords: [-0.13, 51.51],
    placeLabel: "London, Britain",
    region: "europe",
    lens: "craft",
    angle:
      "Translating an Italian paper on Babbage's unbuilt Analytical Engine, Ada Lovelace tripled its length with notes publishing a Bernoulli-number algorithm and predicting symbolic computing.",
  },
  {
    slug: "dancing-plague-of-strasbourg-1518",
    title: "Strasbourg 1518: When Hundreds Danced Until They Collapsed",
    dimension: "shocks-and-survival",
    kicker: "Famine & Crowd",
    wikiTitle: "Dancing_plague_of_1518",
    year: 1518,
    yearSpan: [1518, 1518],
    coords: [7.75, 48.58],
    placeLabel: "Strasbourg, Holy Roman Empire",
    region: "europe",
    lens: "shocks",
    angle:
      "During a summer of famine and fever, Frau Troffea began dancing in a Strasbourg street and was joined by hundreds — while city magistrates tried hiring musicians to cure them.",
  },
  {
    slug: "murano-glassmakers-and-venices-mirror-monopoly",
    title: "Why Venice Locked Its Glassmakers on the Island of Murano",
    dimension: "everyday-things",
    kicker: "Chemistry & Craft",
    wikiTitle: "Venetian_glass",
    year: 1291,
    yearSpan: [1291, 1665],
    coords: [12.35, 45.46],
    placeLabel: "Murano, Venice",
    region: "europe",
    lens: "craft",
    angle:
      "Exiled to a lagoon island to curb kiln fires and guard trade secrets, Murano artisans perfected crystal-clear cristallo and tin-mercury mirrors — under pain of assassination if they defected.",
  },
  {
    slug: "nag-hammadi-jar-of-gnostic-gospels",
    title: "The Clay Jar That Returned Lost Gnostic Gospels",
    dimension: "philosophy-and-faith",
    kicker: "Gnosticism & Archives",
    wikiTitle: "Nag_Hammadi_library",
    year: 367,
    yearSpan: [150, 400],
    coords: [32.3, 26.05],
    placeLabel: "Nag Hammadi, Upper Egypt",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "Thirteen leather-bound Coptic papyrus codices buried near Jabal al-Tarif preserved rival Gnostic cosmologies, the Gospel of Thomas, and fierce early Christian debates over creation and knowledge.",
  },
  {
    slug: "gadaa-eight-year-assemblies-of-oromia",
    title: "Gadaa: Generational Term Limits Without Kings",
    dimension: "law-and-dissent",
    kicker: "Cultural Anthropology",
    wikiTitle: "Gadaa",
    year: 1580,
    yearSpan: [1450, 1880],
    coords: [39.1, 7.5],
    placeLabel: "Madda Walabu, Horn of Africa",
    region: "africa",
    lens: "peoples",
    angle:
      "How Oromo communities governed pastoral and highland territories through rotating eight-year age-grade assemblies, oral legal review, and peaceful power transfers.",
  },
  {
    slug: "caoan-the-manichaean-buddha-of-quanzhou",
    title: "How a Mesopotamian Dualist Prophet Became a Stone Buddha in Fujian",
    dimension: "philosophy-and-faith",
    kicker: "Manichaeism & Syncretism",
    wikiTitle: "Cao'an",
    year: 1339,
    yearSpan: [900, 1450],
    coords: [118.52, 24.77],
    placeLabel: "Jinjiang, Quanzhou",
    region: "east-asia",
    lens: "beliefs",
    angle:
      "Surviving persecutions from Rome to Baghdad, Mani's Religion of Light traveled the Maritime Silk Road to Quanzhou, where followers carved Mani in lotus posture inside Cao'an temple.",
  },
  {
    slug: "jiaozi-iron-coins-and-the-birth-of-paper-money",
    title: "When Sichuan's Iron Coins Grew Too Heavy to Carry",
    dimension: "everyday-things",
    kicker: "Finance & Paper Money",
    wikiTitle: "Jiaozi_(currency)",
    year: 1024,
    yearSpan: [990, 1107],
    coords: [104.07, 30.67],
    placeLabel: "Chengdu, Sichuan",
    region: "east-asia",
    lens: "routes",
    angle:
      "Merchant deposit receipts in Song-era Chengdu evolved into the world's first state-issued banknotes — and taught officials the hard mathematics of reserve ratios and inflation.",
  },
  {
    slug: "sabians-of-harran-star-temples-and-greek-astronomy",
    title: "The Star-Worshippers of Harran Who Translated Euclid",
    dimension: "philosophy-and-faith",
    kicker: "Paganism & Astronomy",
    wikiTitle: "Sabians_of_Harran",
    year: 830,
    yearSpan: [750, 1032],
    coords: [39.03, 36.86],
    placeLabel: "Harran, Upper Mesopotamia",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "How a late-antique pagan community venerating the seven planets survived inside the Abbasid Caliphate and produced polymaths like Thabit ibn Qurra.",
  },
  {
    slug: "zosimos-mary-the-jewess-and-the-first-stills",
    title: "Water Baths, Furnaces, and the Alchemists of Panopolis",
    dimension: "science-and-nature",
    kicker: "Alchemy & Chemistry",
    wikiTitle: "Zosimos_of_Panopolis",
    year: 300,
    yearSpan: [250, 350],
    coords: [31.75, 26.57],
    placeLabel: "Panopolis & Alexandria",
    region: "west-asia-north-africa",
    lens: "craft",
    angle:
      "Blending Egyptian temple metallurgy, Greek philosophy, and Gnostic visions, Zosimos preserved the distillation kerotakis and bain-marie apparatus attributed to Mary the Jewess.",
  },
  {
    slug: "kabir-the-weaver-poet-of-varanasi",
    title: "At the Loom in Varanasi: Kabir's Songs Against Orthodoxy",
    dimension: "philosophy-and-faith",
    kicker: "Mysticism & Dissent",
    wikiTitle: "Kabir",
    year: 1460,
    yearSpan: [1398, 1518],
    coords: [83.01, 25.32],
    placeLabel: "Varanasi, Ganga Plain",
    region: "south-asia",
    lens: "voices",
    angle:
      "Raised among Muslim Julaha weavers in a Hindu pilgrimage city, Kabir composed razor-sharp vernacular couplets skewering caste pride, ritualism, and sectarian dogma on both sides.",
  },
  {
    slug: "hundi-bills-of-credit-across-monsoon-seas",
    title: "Hundi: Moving Fortunes Across the Indian Ocean Without Bullion",
    dimension: "everyday-things",
    kicker: "Credit & Finance",
    wikiTitle: "Hundi",
    year: 1650,
    yearSpan: [1500, 1850],
    coords: [72.83, 21.17],
    placeLabel: "Surat, Gujarat",
    region: "south-asia",
    lens: "routes",
    angle:
      "How South Asian sarrafs and merchant houses cleared long-distance credit, remittance, and maritime insurance bills from Surat to Mocha, Basra, and Agra.",
  },
  {
    slug: "burmese-amber-insects-locked-in-cretaceous-resin",
    title: "Ninety-Nine-Million-Year-Old Insects in Hukawng Amber",
    dimension: "science-and-nature",
    kicker: "Paleoentomology & Ethics",
    wikiTitle: "Burmese_amber",
    year: 1895,
    yearSpan: [1850, 2020],
    coords: [96.65, 26.35],
    placeLabel: "Hukawng Valley, Kachin",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "Trapped ants, feathered dinosaur tails, and parasitoid wasps in Kachin tree resin transformed paleoentomology — while exposing conflict-zone mining debates in modern paleontology.",
  },
  {
    slug: "kula-ring-shell-voyages-of-the-trobriand-sea",
    title: "Why Red Shell Necklaces Always Traveled Clockwise",
    dimension: "everyday-things",
    kicker: "Cultural Anthropology",
    wikiTitle: "Kula_ring",
    year: 1915,
    yearSpan: [1850, 1930],
    coords: [151.08, -8.63],
    placeLabel: "Trobriand Islands, Massim",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "Across hundreds of miles of Massim sea, canoe expeditions exchanged non-commercial soulava necklaces and mwali armbands to weave alliances, status, and peace.",
  },
  {
    slug: "paleoentomology-giant-dragonflies-and-fossil-wings",
    title: "Hawk-Sized Dragonflies and Three Hundred Million Years of Insect Wings",
    dimension: "science-and-nature",
    kicker: "Paleoentomology & Deep Time",
    wikiTitle: "Paleoentomology",
    extraWikiTitles: ["Meganeura", "Baltic_amber"],
    year: 1885,
    yearSpan: [1780, 2015],
    coords: [2.87, 46.3],
    placeLabel: "Commentry Coal Seams, France",
    region: "europe",
    lens: "craft",
    angle:
      "From Carboniferous coal seams yielding 70-centimeter Meganeura wings to microscopic amber inclusions, paleoentomologists trace how insects conquered flight, pollination, and every mass extinction.",
  },
  {
    slug: "amber-road-fossil-resin-from-baltic-shores-to-mycenae",
    title: "Fossilized Pine Tears Along the Prehistoric Amber Road",
    dimension: "everyday-things",
    kicker: "Deep Time & Trade",
    wikiTitle: "Amber_Road",
    year: -1300,
    yearSpan: [-1600, 300],
    coords: [18.65, 54.35],
    placeLabel: "Baltic Coast to Adriatic",
    region: "europe",
    lens: "routes",
    angle:
      "Eocene conifer resin washed onto Baltic beaches traveled river portages to Alpine passes, Mycenaean shaft graves, and Mediterranean apothecaries.",
  },
  {
    slug: "chavin-de-huantar-stone-horns-and-acoustic-labyrinths",
    title: "Roaring Water and Shell Trumpets Inside Chavín's Stone Galleries",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Ritual",
    wikiTitle: "Chavín_de_Huántar",
    year: -800,
    yearSpan: [-1200, -400],
    coords: [-77.18, -9.59],
    placeLabel: "Chavín de Huántar, Andes",
    region: "americas",
    lens: "beliefs",
    angle:
      "Highland Andean builders engineered underground drainage ducts and Strombus conch chambers whose acoustics disoriented pilgrims before the carved Lanzón monolith.",
  },
  {
    slug: "curare-amazonian-arrow-chemistry-and-modern-surgery",
    title: "From Amazonian Blowgun Vines to Modern Operating Rooms",
    dimension: "science-and-nature",
    kicker: "Chemistry & Biology",
    wikiTitle: "Curare",
    year: 1745,
    yearSpan: [1595, 1945],
    coords: [-60.02, -3.12],
    placeLabel: "Amazon & Orinoco Basins",
    region: "americas",
    lens: "craft",
    angle:
      "Indigenous botanists boiled Chondrodendron and Strychnos bark into an alkaloid poison harmless when eaten — later unlocking neuromuscular physiology and safe surgical anesthesia.",
  },
  {
    slug: "karakorum-debate-four-faiths-before-mongke-khan",
    title: "Four Faiths Debating Under One Felt Dome in Karakorum",
    dimension: "philosophy-and-faith",
    kicker: "Pluralism & Steppe Court",
    wikiTitle: "William_of_Rubruck",
    year: 1254,
    yearSpan: [1253, 1255],
    coords: [102.85, 47.2],
    placeLabel: "Karakorum, Mongol Empire",
    region: "central-asia-steppe",
    lens: "voices",
    angle:
      "In May 1254, Möngke Khan staged an umpired theological debate among Nestorian Christians, Muslims, and Buddhists — prohibiting death threats and ending in a shared drinking bout.",
  },
  {
    slug: "sogdian-ancient-letters-an-abandoned-wife-in-dunhuang",
    title: "I Would Rather Be a Dog's Wife: The Lost Mailbag of 313 CE",
    dimension: "archaeology-and-archives",
    kicker: "Intimate Voices & Trade",
    wikiTitle: "Miwnay",
    extraWikiTitles: ["Sogdia", "Aurel_Stein"],
    year: 313,
    yearSpan: [311, 314],
    coords: [94.66, 40.14],
    placeLabel: "Dunhuang Watchtower, Gansu",
    region: "central-asia-steppe",
    lens: "voices",
    angle:
      "Left behind in a frontier watchtower near Dunhuang, Sogdian letters preserve Miwnay's searing plea to the husband Nanai-dhat who stranded her and her daughter Shayn.",
  },
  {
    slug: "tengrism-eternal-blue-sky-and-steppe-pluralism",
    title: "Under Eternal Blue Sky: Tengrism Across the Eurasian Steppe",
    dimension: "philosophy-and-faith",
    kicker: "Spirituality & Steppe",
    wikiTitle: "Tengriism",
    year: 735,
    yearSpan: [550, 1300],
    coords: [102.84, 47.56],
    placeLabel: "Orkhon Valley, Mongolia",
    region: "central-asia-steppe",
    lens: "beliefs",
    angle:
      "How Turkic and Mongolic confederations revered Kök Tengri, Earth-Water spirits, and ancestor stones while hosting Buddhists, Christians, Manichaeans, and Muslims inside imperial camps.",
  },
  {
    slug: "oxus-civilization-forgotten-oasis-cities-of-margiana",
    title: "Gonur Tepe and the Forgotten Bronze Age Oases of the Oxus",
    dimension: "archaeology-and-archives",
    kicker: "Bronze Age Archaeology",
    wikiTitle: "Bactria–Margiana_Archaeological_Complex",
    year: -2000,
    yearSpan: [-2400, -1600],
    coords: [62.04, 38.21],
    placeLabel: "Gonur Tepe, Karakum Desert",
    region: "central-asia-steppe",
    lens: "routes",
    angle:
      "Fortified mudbrick citadels, comparted bronze seals, and trade links tying Harappa, Elam, and the Eurasian steppe across the Murghab delta.",
  },
  {
    slug: "turpan-karez-meltwater-tunnels-under-a-flaming-desert",
    title: "Karez: Hand-Dug Snowmelt Tunnels Beneath the Turpan Basin",
    dimension: "shocks-and-survival",
    kicker: "Hydrology & Survival",
    wikiTitle: "Turpan_water_system",
    extraWikiTitles: ["Qanat"],
    year: 1780,
    yearSpan: [-100, 1900],
    coords: [89.19, 42.95],
    placeLabel: "Turpan Depression, Tarim",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Thousands of vertical shafts and gravity-fed underground galleries carried Tian Shan glacier meltwater into one of Earth's hottest, lowest basins without losing water to evaporation.",
  },
  {
    slug: "pazyryk-permafrost-tattoos-and-oldest-pile-carpet",
    title: "Tattooed Riders and Ice-Locked Carpets of the Altai",
    dimension: "archaeology-and-archives",
    kicker: "Permafrost & Anthropology",
    wikiTitle: "Pazyryk_burials",
    year: -350,
    yearSpan: [-500, -250],
    coords: [88.07, 50.74],
    placeLabel: "Pazyryk Valley, Altai Mountains",
    region: "central-asia-steppe",
    lens: "peoples",
    angle:
      "Water seeping into looted Scythian-era kurgans froze solid, preserving tattooed human skin, cannabis braziers, Chinese silk, and the world's oldest knotted-pile carpet.",
  },
  {
    slug: "sintashta-spoked-chariots-and-copper-furnaces",
    title: "Spoked Wheels and Draft Furnaces on the Ural Steppe",
    dimension: "everyday-things",
    kicker: "Metallurgy & Mobility",
    wikiTitle: "Sintashta_culture",
    year: -1950,
    yearSpan: [-2050, -1750],
    coords: [60.09, 52.49],
    placeLabel: "Sintashta & Arkaim, Southern Urals",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Circular fortified settlements where every house ran an arsenic-bronze smelting hearth and graves preserved the earliest known light spoked-wheel chariots.",
  },
  {
    slug: "botai-mares-milk-and-the-contested-first-tamed-horses",
    title: "Mare's Milk on Potsherds and the Riddle of the First Tamed Horses",
    dimension: "science-and-nature",
    kicker: "Biology & Ancient DNA",
    wikiTitle: "Botai_culture",
    year: -3300,
    yearSpan: [-3400, -3000],
    coords: [67.65, 53.3],
    placeLabel: "Botai, Northern Kazakhstan",
    region: "central-asia-steppe",
    lens: "peoples",
    angle:
      "Bit-worn horse teeth and fermented mare's-milk fats pointed to horse domestication at Botai — until ancient DNA revealed these herds were ancestors of Przewalski's horses, sparking fierce scientific debate.",
  },
  {
    slug: "bali-subak-water-temples-and-pest-calendars",
    title: "How Balinese Water Temples Solved Irrigation and Pest Wars Together",
    dimension: "sky-and-calendars",
    kicker: "Ecology & Calendars",
    wikiTitle: "Subak_(irrigation)",
    year: 1072,
    yearSpan: [880, 1985],
    coords: [115.31, -8.37],
    placeLabel: "Mount Batur & Gianyar, Bali",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "Cooperative farmer subaks synchronized volcano-fed canal shares and fallow flooding through ritual temple calendars — a balance disrupted when 1970s technocrats forced continuous planting.",
  },
  {
    slug: "dong-son-bronze-drums-across-monsoon-rivers",
    title: "Lost-Wax Bronze Drums That Echoed From the Red River to Maluku",
    dimension: "poetry-and-art",
    kicker: "Metallurgy & Exchange",
    wikiTitle: "Dong_Son_drum",
    year: -300,
    yearSpan: [-600, 200],
    coords: [105.77, 19.83],
    placeLabel: "Ma & Red River Deltas, Vietnam",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "Cast in massive multi-piece clay molds and chased with feathered boatmen and cranes, Dong Son drums traveled maritime networks across mainland and island Southeast Asia.",
  },
  {
    slug: "kuk-swamp-highland-gardens-of-new-guinea",
    title: "Taro, Banana Channels, and Highland Farming at Kuk Swamp",
    dimension: "science-and-nature",
    kicker: "Botany & Archaeology",
    wikiTitle: "Kuk_Swamp",
    year: 1972,
    yearSpan: [-2000, 2008],
    coords: [144.33, -5.78],
    placeLabel: "Wahgi Valley, Papua New Guinea",
    region: "southeast-asia-oceania",
    lens: "peoples",
    angle:
      "Excavated from 1972 onward after modern tea-plantation drainage trenches exposed ancient wooden digging sticks, ditch grids, and banana phytoliths, Kuk Swamp proved New Guinea communities invented agriculture independently of Eurasia.",
  },
  {
    slug: "tapu-and-rahui-sacred-prohibitions-governing-reefs",
    title: "Tapu and Rāhui: Sacred Boundaries That Let Reefs Recover",
    dimension: "philosophy-and-faith",
    kicker: "Anthropology & Ecology",
    wikiTitle: "Tapu_(Polynesian_culture)",
    extraWikiTitles: ["Rāhui"],
    year: 1650,
    yearSpan: [1200, 1900],
    coords: [-149.57, -17.53],
    placeLabel: "Society Islands & Aotearoa",
    region: "southeast-asia-oceania",
    lens: "beliefs",
    angle:
      "Far richer than the borrowed English word 'taboo', Polynesian tapu and temporary rāhui bans wove spiritual mana directly into lagoon conservation, social rank, and resource recovery.",
  },
  {
    slug: "mohism-artisan-logicians-who-defended-besieged-cities",
    title: "Mozi's Carpenter-Philosophers of Universal Care and Siege Defense",
    dimension: "philosophy-and-faith",
    kicker: "Philosophy & Optics",
    wikiTitle: "Mohism",
    year: -410,
    yearSpan: [-470, -221],
    coords: [117.12, 35.08],
    placeLabel: "Lu & Song, Warring States China",
    region: "east-asia",
    lens: "beliefs",
    angle:
      "Organized like a disciplined craft guild, Mohists condemned aristocratic luxury and aggressive war, rushing siege engineers to threatened towns while writing early canons on pinhole optics and logic.",
  },
  {
    slug: "salt-and-iron-debates-81bce-state-monopolies-on-trial",
    title: "81 BCE: The Court Showdown Over State Monopolies and Peasant Ploughs",
    dimension: "law-and-dissent",
    kicker: "Political Economy",
    wikiTitle: "Discourses_on_Salt_and_Iron",
    year: -81,
    yearSpan: [-119, -49],
    coords: [108.9, 34.3],
    placeLabel: "Chang'an, Western Han",
    region: "east-asia",
    lens: "voices",
    angle:
      "Summoned to Chang'an, sixty provincial Confucian scholars clashed with Sang Hongyang's treasury technocrats over war taxes, brittle state-cast iron tools, merchant wealth, and frontier policy.",
  },
  {
    slug: "mawangdui-silk-comet-charts-and-lady-dais-sealed-tomb",
    title: "Twenty-Nine Comets on Silk Inside Lady Dai's Sealed Tomb",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Medicine",
    wikiTitle: "Mawangdui",
    extraWikiTitles: ["Xin_Zhui"],
    year: -168,
    yearSpan: [-193, -163],
    coords: [113.02, 28.21],
    placeLabel: "Changsha, Hunan",
    region: "east-asia",
    lens: "craft",
    angle:
      "Sealed in white clay and charcoal, three Han tombs yielded the flexible body of Xin Zhui alongside silk manuscripts charting planetary orbits, twenty-nine comet forms, exercise diagrams, and lost Daoist texts.",
  },
  {
    slug: "ajivikas-the-lost-fatalist-ascetics-of-magadha",
    title: "Ājīvikas: The Fatalist Ascetics Who Rivaled the Buddha",
    dimension: "philosophy-and-faith",
    kicker: "Heterodox Philosophy",
    wikiTitle: "Ajivika",
    year: -255,
    yearSpan: [-500, 1300],
    coords: [85.05, 25.02],
    placeLabel: "Barabar Hills, Magadha",
    region: "south-asia",
    lens: "beliefs",
    angle:
      "Teaching strict cosmic determinism (niyati) and atomic theory without karma's free-will escape, Makkhali Gosala's movement won Mauryan polished-granite caves yet survives only through rivals' polemics.",
  },
  {
    slug: "nyaya-smoke-on-the-hill-and-rules-for-honest-debate",
    title: "Smoke on the Hill: How Nyāya Thinkers Codified Fallacies and Proof",
    dimension: "philosophy-and-faith",
    kicker: "Logic & Epistemology",
    wikiTitle: "Nyaya",
    year: 150,
    yearSpan: [-200, 1350],
    coords: [85.9, 26.15],
    placeLabel: "Mithila & Nadia, South Asia",
    region: "south-asia",
    lens: "voices",
    angle:
      "Across public debates with Buddhists, Jains, and materialists, Nyāya logicians mapped perception, five-step inference, and twenty-two debate tricks that disqualify dishonest arguers.",
  },
  {
    slug: "rani-ki-vav-seven-stories-down-to-monsoon-groundwater",
    title: "Seven Stories Underground: Queen Udayamati's Inverted Temple",
    dimension: "shocks-and-survival",
    kicker: "Hydrology & Architecture",
    wikiTitle: "Rani_ki_Vav",
    year: 1063,
    yearSpan: [1050, 1890],
    coords: [72.1, 23.86],
    placeLabel: "Patan, Gujarat",
    region: "south-asia",
    lens: "craft",
    angle:
      "Commissioned by a widowed queen beside the Saraswati River, a subterranean stepped corridor combined semi-arid groundwater harvesting and silt traps with over 800 stone sculptures.",
  },
  {
    slug: "zera-yacob-rationalist-philosophy-in-an-ethiopian-cave",
    title: "1630: Two Years in an Ethiopian Cave Testing Every Faith by Reason",
    dimension: "philosophy-and-faith",
    kicker: "Rationalist Philosophy",
    wikiTitle: "Zera_Yacob_(philosopher)",
    year: 1667,
    yearSpan: [1599, 1692],
    coords: [38.72, 14.12],
    placeLabel: "Axum & Infraz, Ethiopia",
    region: "africa",
    lens: "voices",
    angle:
      "Fleeing sectarian persecution during Jesuit-Orthodox strife, Zera Yacob meditated alone in a Tekezé cave and wrote the Hatata — arguing for natural reason, equal dignity of women and men, and opposition to slavery.",
  },
  {
    slug: "nsibidi-ideograms-of-cross-river-courts-and-cloth",
    title: "Nsibidi: Ideograms Woven Into Cross River Courts and Cloth",
    dimension: "law-and-dissent",
    kicker: "Scripts & Anthropology",
    wikiTitle: "Nsibidi",
    year: 1750,
    yearSpan: [1100, 1910],
    coords: [8.34, 4.98],
    placeLabel: "Cross River & Calabar",
    region: "africa",
    lens: "voices",
    angle:
      "Used across Ejagham, Efik, and Igbo communities without tying signs to a single spoken tongue, Nsibidi recorded Ekpe legal verdicts, marriage disputes, and sacred knowledge on ukara indigo cloth.",
  },
  {
    slug: "kilwa-kisiwani-coral-palaces-and-monsoon-gold-trade",
    title: "Coral Palaces, Copper Mints, and Zimbabwe Gold at Kilwa Kisiwani",
    dimension: "everyday-things",
    kicker: "Maritime Finance & Trade",
    wikiTitle: "Kilwa_Kisiwani",
    year: 1331,
    yearSpan: [960, 1505],
    coords: [39.51, -8.96],
    placeLabel: "Kilwa Kisiwani, Swahili Coast",
    region: "africa",
    lens: "routes",
    angle:
      "Controlling Sofala's gold corridor and minting its own copper and silver coins, this island sultanate built Husuni Kubwa's cliffside trading court before Portuguese cannon arrived in 1505.",
  },
  {
    slug: "chinchorro-fishing-families-who-mummified-everybody",
    title: "Before the Pharaohs: Coastal Fishers Who Mummified Rich and Poor Alike",
    dimension: "shocks-and-survival",
    kicker: "Archaeology & Grief",
    wikiTitle: "Chinchorro_mummies",
    year: -2500,
    yearSpan: [-3400, -1500],
    coords: [-70.32, -18.48],
    placeLabel: "Camarones & Arica, Atacama Coast",
    region: "americas",
    lens: "peoples",
    angle:
      "Along the hyper-arid Atacama coast, marine hunter-gatherers crafted reed-and-clay mummies for infants, elders, and ordinary fishers alike — perhaps spurred by natural arsenic poisoning in desert rivers.",
  },
  {
    slug: "potlatch-gift-feasts-and-the-ban-that-drove-them-underground",
    title: "Why Colonial Courts Outlawed Giving Wealth Away at the Potlatch",
    dimension: "law-and-dissent",
    kicker: "Anthropology & Law",
    wikiTitle: "Potlatch",
    year: 1885,
    yearSpan: [1750, 1951],
    coords: [-126.95, 50.59],
    placeLabel: "Alert Bay & Pacific Northwest Coast",
    region: "americas",
    lens: "peoples",
    angle:
      "Pacific Northwest Nations validated titles, law, and kinship by redistributing blankets, copper shields, and feast goods — until Canada's 1884 Indian Act criminalized the ceremony for sixty-seven years.",
  },
  {
    slug: "caral-sunken-plazas-cotton-nets-and-the-debate-over-peaceful-cities",
    title: "Cotton Nets, Anchovies, and Bone Flutes in Ancient Caral",
    dimension: "archaeology-and-archives",
    kicker: "Urban Origins & Debate",
    wikiTitle: "Caral",
    year: -2600,
    yearSpan: [-3000, -1800],
    coords: [-77.52, -10.89],
    placeLabel: "Supe Valley, Peru",
    region: "americas",
    lens: "routes",
    angle:
      "Trading inland cotton fishing nets for Pacific anchovies without ceramics, Caral raised monumental pyramids and pelican-bone flutes — leaving archaeologists debating whether early cities arose through commerce rather than war.",
  },
  {
    slug: "mandaeans-gnostic-baptists-of-the-tigris-marshes",
    title: "Living Waters: How Mandaean Gnostics Endured Along Iraqi Rivers",
    dimension: "philosophy-and-faith",
    kicker: "Living Gnosticism",
    wikiTitle: "Mandaeans",
    year: 750,
    yearSpan: [200, 2005],
    coords: [47.43, 31.83],
    placeLabel: "Maysan & Khuzestan Marshes",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "Revering John the Baptist, flowing yardna river immersions, and the Ginza Rabba in Mandaic Aramaic, the last surviving antique Gnostic community preserved pacifist cosmology and silverwork through empires and modern displacement.",
  },
  {
    slug: "cairo-geniza-shopping-lists-and-shipwrecks-in-a-synagogue-attic",
    title: "Four Hundred Thousand Scraps in a Cairo Synagogue Attic",
    dimension: "archaeology-and-archives",
    kicker: "Everyday Archives & Trade",
    wikiTitle: "Cairo_Geniza",
    year: 1140,
    yearSpan: [870, 1897],
    coords: [31.23, 30.01],
    placeLabel: "Fustat (Old Cairo), Egypt",
    region: "west-asia-north-africa",
    lens: "routes",
    angle:
      "Because scribes refused to discard pages bearing God's name, Ben Ezra Synagogue's sealed storeroom preserved marriage deeds, grocery debts, Maimonides' drafts, and Aden-to-Malabar pepper letters.",
  },
];

const SHORT_HISTORY_SYSTEM = `You write vivid, unforgettable "Short Histories" (< 850 words) for Palimpsest, a world-history atlas built to spark curiosity and send readers down rabbit holes.

VOICE & CRAFT:
- Write crisp, vivid, read-aloud storytelling — NEVER turgid, academic, formulaic, or textbook-stiff.
- Open with a concrete physical scene, object, or human moment from the EVIDENCE.
- Show how history braids together: chemistry, botany, trade, craft, astronomy, poetry, law, and human cost — without sanitizing cruelty, slavery, famine, or violence, and without lecturing.
- STRICT HONESTY: every date, name, number, and event MUST come from the EVIDENCE below. Never invent facts from outside memory.
- ZERO AI clichés: never write "testament to", "rich tapestry", "vibrant hub", "complex web", "worth noting", "pivotal role", "complex interplay", "delve into", "beacon of", "stood as a", "enduring legacy", "in conclusion", "double-edged sword", "not merely X; it was Y", "the packet", "evidence packet". Where sources disagree or doubt remains, present competing interpretations plainly as they stand.

Return JSON ONLY:
{
  "title": "<sharp, concrete 4-10 word title>",
  "dek": "<1 compelling standfirst sentence, 40-180 chars>",
  "lead": "<1 vivid concrete opening paragraph, 140-480 chars>",
  "sections": [
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>", "<140-620 chars>"]},
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>", "<140-620 chars>"]},
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>"]}
  ],
  "timeline": [
    {"year": 1526, "label": "<concise 1-line moment (2 to 5 entries total; EVERY integer year MUST be >= -3400 and <= 2024, never 0 and NEVER < -3400 — for prehistoric/geological topics choose >=2 attested post-3400 BCE phases, excavations, or discoveries)>"},
    {"year": 1530, "label": "<second chronological moment (year in -3400..2024)>"}
  ],
  "citations": ["<exact citation IDs from Allowed citation IDs>"]
}`;

function loadStagedShortHistories(filePath: string): Map<string, ShortHistory> {
  const out = new Map<string, ShortHistory>();
  if (!existsSync(filePath)) return out;
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const parsed = ShortHistorySchema.safeParse(JSON.parse(line));
      if (parsed.success) out.set(parsed.data.slug, parsed.data);
    } catch {
      // ignore truncated trailing line
    }
  }
  return out;
}

function buildEvidenceFromDossier(dossier: Dossier, seed: ShortHistorySeed): string {
  const parts = [
    `Topic: ${seed.title}`,
    `Angle: ${seed.angle}`,
    `Dossier: ${dossier.title} (${dossier.eraLabel})`,
    `Allowed citation IDs: ${dossier.sources.map((s) => s.id).join(", ")}`,
    `\nBRIEFING:\n${dossier.historianIntro.paragraphs.join("\n\n")}`,
  ];
  if (dossier.historiographicalNote) {
    parts.push(`\nHISTORIOGRAPHY:\n${dossier.historiographicalNote}`);
  }
  if (dossier.facetBriefings) {
    for (const [facet, fb] of Object.entries(dossier.facetBriefings).slice(0, 6)) {
      if (fb) parts.push(`\nFACET (${facet}): ${fb.headline}\n${fb.summary}`);
    }
  }
  if (dossier.entities.length) {
    parts.push(
      `\nKEY PEOPLE & OBJECTS:\n${dossier.entities
        .slice(0, 16)
        .map((e) => `- ${e.name} (${e.dateLabel}): ${e.longBlurb || e.shortBlurb}`)
        .join("\n")}`,
    );
  }
  if (dossier.deepInsights?.length) {
    parts.push(
      `\nDEEP INSIGHTS:\n${dossier.deepInsights
        .map((ins) => `- [${ins.discipline}] ${ins.headline}: ${ins.mechanism} ${ins.insight}`)
        .join("\n")}`,
    );
  }
  if (dossier.causalChain?.length) {
    parts.push(
      `\nCAUSAL SEQUENCE:\n${dossier.causalChain
        .map((c) => `${c.step}. ${c.title}: ${c.detail}`)
        .join("\n")}`,
    );
  }
  if (dossier.mythVsEvidence?.length) {
    parts.push(
      `\nCONTESTED CLAIMS & EVIDENCE:\n${dossier.mythVsEvidence
        .map((m) => `- Claim: ${m.myth}\n  Evidence: ${m.evidence}`)
        .join("\n")}`,
    );
  }
  if (dossier.archivalSilences) {
    parts.push(`\nARCHIVAL SILENCES:\n${dossier.archivalSilences}`);
  }
  if (dossier.voices.length) {
    parts.push(
      `\nPRIMARY VOICES:\n${dossier.voices
        .slice(0, 6)
        .map((v) => `- ${v.author} (${v.dateline}): "${v.excerpt}" — ${v.editorialContext}`)
        .join("\n")}`,
    );
  }
  return parts.join("\n");
}

function collectProseErrors(draft: {
  title: string;
  dek: string;
  lead: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}): string[] {
  const errors: string[] = [];
  const texts = [
    draft.title,
    draft.dek,
    draft.lead,
    ...draft.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ];
  checkProse(texts, "short-history", errors);
  return errors;
}

interface RawShortHistoryDraft {
  title: string;
  dek: string;
  lead: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
  timeline: Array<{ year: number; label: string }>;
  citations: string[];
}

interface StoryEvidenceContext {
  prompt: string;
  year: number;
  yearSpan: [number, number];
  coords: [number, number];
  placeLabel: string;
  plate?: MediaAsset | undefined;
  sources: SourceCitation[];
  dossiers: string[];
  entities: string[];
  polities: string[];
}

async function fetchOneWikiExtract(
  wikiTitle: string,
  citeId: string,
  fallbackTitle: string,
): Promise<{ text: string; source: SourceCitation; resolvedTitle: string } | undefined> {
  const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&explaintext=1&inprop=url&redirects=1&titles=${encodeURIComponent(wikiTitle)}&format=json`;
  const res = await fetch(apiUrl, {
    headers: { "User-Agent": "PalimpsestAtlas/1.0 (https://palimpsest.world)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return undefined;
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { title?: string; extract?: string; fullurl?: string; lastrevid?: number }
      >;
    };
  };
  const page = Object.values(data.query?.pages ?? {})[0];
  if (!page?.extract || page.extract.length < 300) return undefined;
  const resolvedTitle = page.title ?? fallbackTitle;
  const source: SourceCitation = {
    id: citeId,
    source: "wikipedia",
    title: `Wikipedia — ${resolvedTitle}${page.lastrevid ? ` (rev ${page.lastrevid})` : ""}`,
    url: page.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
  return { text: page.extract, source, resolvedTitle };
}

async function fetchWikiEvidenceContext(
  seed: ShortHistorySeed,
): Promise<StoryEvidenceContext | undefined> {
  if (!seed.wikiTitle || seed.year === undefined || !seed.yearSpan || !seed.coords)
    return undefined;
  const titles = [seed.wikiTitle, ...(seed.extraWikiTitles ?? [])];
  const fetched: Array<{ text: string; source: SourceCitation; resolvedTitle: string }> = [];
  for (const [idx, title] of titles.entries()) {
    const suffix = idx === 0 ? seed.slug.slice(0, 40) : `${seed.slug.slice(0, 32)}-${idx + 1}`;
    const item = await fetchOneWikiExtract(title, `wp-en-${suffix}`, seed.title);
    if (item) fetched.push(item);
  }
  if (fetched.length === 0) return undefined;
  const perDocCap = Math.floor(72_000 / fetched.length);
  const articleBlocks = fetched
    .map(
      (f) =>
        `WIKIPEDIA ARTICLE (${f.resolvedTitle} [${f.source.id}]):\n${f.text.slice(0, perDocCap)}`,
    )
    .join("\n\n");
  const sources = fetched.map((f) => f.source);
  return {
    prompt: `Topic: ${seed.title}\nAngle: ${seed.angle}\nAllowed citation IDs: ${sources.map((s) => s.id).join(", ")}\n\n${articleBlocks}`,
    year: seed.year,
    yearSpan: seed.yearSpan,
    coords: seed.coords,
    placeLabel: seed.placeLabel ?? seed.kicker,
    sources,
    dossiers: [],
    entities: [],
    polities: [],
  };
}

async function resolveStoryEvidenceContext(
  rootDir: string,
  seed: ShortHistorySeed,
): Promise<StoryEvidenceContext | undefined> {
  if (seed.dossierSlug) {
    const dossierPath = join(rootDir, "data/api/v1/dossiers", `${seed.dossierSlug}.json`);
    if (!existsSync(dossierPath)) return undefined;
    const dossier = JSON.parse(readFileSync(dossierPath, "utf8")) as Dossier;
    const plate = dossier.entities.find((e) => e.media)?.media;
    return {
      prompt: buildEvidenceFromDossier(dossier, seed),
      year: dossier.focalYear,
      yearSpan: dossier.yearSpan,
      coords: dossier.coords,
      placeLabel: dossier.title.split(":")[0]?.trim() || seed.kicker,
      ...(plate ? { plate } : {}),
      sources: dossier.sources,
      dossiers: [dossier.slug],
      entities: dossier.entities
        .map((e) => e.entitySlug)
        .filter((s): s is string => typeof s === "string" && s.length > 0)
        .slice(0, 5),
      polities: dossier.hostPolitySlug ? [dossier.hostPolitySlug] : [],
    };
  }
  return fetchWikiEvidenceContext(seed);
}

function splitLongParagraphs(paragraphs: string[]): string[] {
  const out: string[] = [];
  for (const raw of paragraphs) {
    const p = raw.trim();
    if (p.length <= 860) {
      out.push(p);
      continue;
    }
    const mid = Math.floor(p.length / 2);
    const after = p.indexOf(". ", mid);
    const before = p.lastIndexOf(". ", mid);
    const splitAt = after > 0 && after < 860 ? after + 1 : before > 120 ? before + 1 : 850;
    out.push(p.slice(0, splitAt).trim(), p.slice(splitAt).trim());
  }
  return out.filter((p) => p.length > 0).slice(0, 4);
}

function assembleShortHistory(
  seed: ShortHistorySeed,
  ctx: StoryEvidenceContext,
  raw: RawShortHistoryDraft,
  model: string,
): { story: ShortHistory; wordCount: number } {
  const allowed = new Set(ctx.sources.map((s) => s.id));
  const validCites = (raw.citations ?? []).filter((c) => allowed.has(c));
  const citations = validCites.length > 0 ? validCites : [ctx.sources[0]?.id ?? "wdSpine"];
  const wordCount = [raw.lead, ...raw.sections.flatMap((s) => s.paragraphs)]
    .join(" ")
    .split(/\s+/).length;
  const story = ShortHistorySchema.parse({
    schemaVersion: 1,
    slug: seed.slug,
    title: raw.title,
    dek: raw.dek,
    dimension: seed.dimension,
    kicker: seed.kicker,
    year: ctx.year,
    yearSpan: ctx.yearSpan,
    region: seed.region,
    coords: ctx.coords,
    placeLabel: ctx.placeLabel,
    lens: seed.lens,
    readingMinutes: Math.max(2, Math.min(6, Math.round(wordCount / 220))),
    lead:
      raw.lead.length > 520
        ? raw.lead.slice(0, raw.lead.lastIndexOf(". ", 515) + 1 || 515).trim()
        : raw.lead,
    sections: raw.sections.map((s) => ({
      heading: s.heading,
      paragraphs: splitLongParagraphs(s.paragraphs),
    })),
    timeline: raw.timeline
      .filter((t) => t.year >= -3400 && t.year !== 0 && t.year <= 2024)
      .slice(0, 6),
    ...(ctx.plate ? { plate: ctx.plate } : {}),
    rabbitHoles: {
      dossiers: ctx.dossiers,
      entities: ctx.entities,
      polities: ctx.polities,
      trails: [],
      external: ctx.sources
        .filter((s) => s.url)
        .slice(0, 3)
        .map((s) => ({ label: s.title, url: s.url as string })),
    },
    citations,
    sources: ctx.sources.filter((s) => citations.includes(s.id)),
    modelMeta: {
      model,
      promptVersion: "short-history-v1.0",
      synthesizedAt: new Date().toISOString(),
    },
  });
  return { story, wordCount };
}

async function generateOneShortHistory(
  rootDir: string,
  seed: ShortHistorySeed,
  model: string,
): Promise<{ story: ShortHistory; wordCount: number } | undefined> {
  const ctx = await resolveStoryEvidenceContext(rootDir, seed);
  if (!ctx) return undefined;
  try {
    const res = await completeJsonObject({
      modelSpec: model,
      systemPrompt: SHORT_HISTORY_SYSTEM,
      userPrompt: ctx.prompt,
      temperature: 0.3,
      reasoningEffort: "low",
      maxTokens: 16_000,
      retries: 5,
      retryDelayMs: 6_000,
    });
    const raw = res.parsed as RawShortHistoryDraft;
    const proseErrs = collectProseErrors(raw);
    if (proseErrs.length > 0) {
      console.log(`  skip ${seed.slug}: prose hygiene (${proseErrs[0]})`);
      return undefined;
    }
    return assembleShortHistory(seed, ctx, raw, model);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`  err ${seed.slug}: ${msg.slice(0, 120)}`);
    return undefined;
  }
}

export async function runShortHistoriesBatch(
  rootDir: string,
  opts: { model?: string; limit?: number; concurrency?: number } = {},
): Promise<{ attempted: number; written: number; failed: number }> {
  const model = opts.model ?? "meta/muse-ember-1.1";
  const concurrency = opts.concurrency ?? 3;
  const outFile = join(rootDir, "data/research/short-histories-ember.jsonl");
  mkdirSync(dirname(outFile), { recursive: true });

  const done = loadStagedShortHistories(outFile);
  const todo = SHORT_HISTORY_SEEDS.filter((s) => !done.has(s.slug)).slice(
    0,
    opts.limit ?? SHORT_HISTORY_SEEDS.length,
  );
  console.log(`Short Histories: ${todo.length} pending of ${SHORT_HISTORY_SEEDS.length}`);

  let next = 0;
  let written = 0;
  let failed = 0;

  const worker = async (): Promise<void> => {
    while (next < todo.length) {
      const seed = todo[next++] as ShortHistorySeed;
      const out = await generateOneShortHistory(rootDir, seed, model);
      if (!out) {
        failed += 1;
        continue;
      }
      appendFileSync(outFile, `${JSON.stringify(out.story)}\n`);
      written += 1;
      console.log(`  + ${out.story.slug} (${out.wordCount}w, ${out.story.readingMinutes} min)`);
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));
  return { attempted: todo.length, written, failed };
}

/**
 * Compile staged Short Histories into `/api/v1/stories-index.json` + `/api/v1/stories/<slug>.json`.
 */
export function compileShortHistories(
  rootDir: string,
  apiOutData: string,
  apiOutWeb: string,
): ShortHistoriesIndex {
  const staged = loadStagedShortHistories(
    join(rootDir, "data/research/short-histories-ember.jsonl"),
  );
  const stories = [...staged.values()].sort((a, b) => a.year - b.year);
  const summaries: ShortHistorySummary[] = [];
  for (const story of stories) {
    const validated = ShortHistorySchema.parse(corrected("story", story));
    writeJsonDual(apiOutData, apiOutWeb, `stories/${validated.slug}.json`, validated);
    summaries.push({
      slug: validated.slug,
      title: validated.title,
      dek: validated.dek,
      dimension: validated.dimension,
      kicker: validated.kicker,
      year: validated.year,
      region: validated.region,
      coords: validated.coords,
      placeLabel: validated.placeLabel,
      lens: validated.lens,
      readingMinutes: validated.readingMinutes,
      dossierSlugs: validated.rabbitHoles.dossiers,
      politySlugs: validated.rabbitHoles.polities,
      ...(validated.plate ? { thumbUrl: validated.plate.url } : {}),
    });
  }
  const index = ShortHistoriesIndexSchema.parse({
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    stories: summaries,
  });
  writeJsonDual(apiOutData, apiOutWeb, "stories-index.json", index);
  return index;
}

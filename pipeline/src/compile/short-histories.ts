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
import { writeJsonDual } from "./ground-and-d1.ts";

interface ShortHistorySeed {
  slug: string;
  title: string;
  dimension: StoryDimension;
  kicker: string;
  dossierSlug?: string;
  wikiTitle?: string;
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
];

const SHORT_HISTORY_SYSTEM = `You write vivid, unforgettable "Short Histories" (< 850 words) for Palimpsest, a world-history atlas built to spark curiosity and send readers down rabbit holes.

VOICE & CRAFT:
- Write crisp, vivid, read-aloud storytelling — NEVER turgid, academic, formulaic, or textbook-stiff.
- Open with a concrete physical scene, object, or human moment from the EVIDENCE.
- Show how history braids together: chemistry, botany, trade, craft, astronomy, poetry, law, and human cost — without sanitizing cruelty, slavery, famine, or violence, and without lecturing.
- STRICT HONESTY: every date, name, number, and event MUST come from the EVIDENCE below. Never invent facts from outside memory.
- ZERO banned phrases: never write "testament", "tapestry", "vibrant", "complex web", "rich history", "worth noting", "crucial role", "played a key role", "interplay", "delve", "pivotal", "multifaceted", "beacon", "landscape of", "woven into", "stood as a", "enduring legacy", "in conclusion", "overall", "profound impact", "double-edged sword", "dark underbelly", "not just", "not only", "not merely", "what is now", "the packet", "evidence packet".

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
    {"year": 1526, "label": "<concise 1-line moment>"}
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
        .slice(0, 12)
        .map((e) => `- ${e.name} (${e.dateLabel}): ${e.shortBlurb}`)
        .join("\n")}`,
    );
  }
  if (dossier.voices.length) {
    parts.push(
      `\nPRIMARY VOICES:\n${dossier.voices
        .slice(0, 4)
        .map((v) => `- ${v.author} (${v.dateline}): "${v.excerpt.slice(0, 320)}"`)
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

async function fetchWikiEvidenceContext(
  seed: ShortHistorySeed,
): Promise<StoryEvidenceContext | undefined> {
  if (!seed.wikiTitle || seed.year === undefined || !seed.yearSpan || !seed.coords)
    return undefined;
  const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&explaintext=1&inprop=url&redirects=1&titles=${encodeURIComponent(seed.wikiTitle)}&format=json`;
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
  if (!page?.extract || page.extract.length < 400) return undefined;
  const citeId = `wp-en-${seed.slug.slice(0, 40)}`;
  const source: SourceCitation = {
    id: citeId,
    source: "wikipedia",
    title: `Wikipedia — ${page.title ?? seed.title}${page.lastrevid ? ` (rev ${page.lastrevid})` : ""}`,
    url: page.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(seed.wikiTitle)}`,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
  return {
    prompt: `Topic: ${seed.title}\nAngle: ${seed.angle}\nAllowed citation IDs: ${citeId}\n\nWIKIPEDIA ARTICLE (${page.title ?? seed.wikiTitle}):\n${page.extract.slice(0, 32_000)}`,
    year: seed.year,
    yearSpan: seed.yearSpan,
    coords: seed.coords,
    placeLabel: seed.placeLabel ?? seed.kicker,
    sources: [source],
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
    lead: raw.lead,
    sections: raw.sections,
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
    const validated = ShortHistorySchema.parse(story);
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

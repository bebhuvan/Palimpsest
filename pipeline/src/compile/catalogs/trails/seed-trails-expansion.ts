import type { OriginTrail } from "@palimpsest/schema";
import { collectSources } from "../../seed-sources.ts";

/** Seven additional cross-regional interconnection trails spanning faith, silver/finance, gunpowder, crops, science, and global communications. */
export function buildExpansionOriginTrails(): OriginTrail[] {
  return [
    {
      schemaVersion: 1,
      slug: "silk-road-of-faiths",
      title: "The Silk Road of Faiths: Caravans, Monasteries & Scripts",
      everydayItem: "Buddhist Sutras & Cave Murals",
      hook: "How caravan merchants carried Buddhism, Greek drapery, Sanskrit medicine, and Sogdian script from Gandhara to Japan.",
      accentColor: "#B45309",
      theme: "faiths-ideas",
      lenses: ["beliefs", "routes", "craft"],
      yearSpan: [150, 1008],
      summary:
        "Monasteries along the Tarim Basin doubled as banks, guesthouses, and translation studios. Funded by silk and lapis lazuli merchants, monks carried Pali and Sanskrit texts across mountain passes into Chinese, Tibetan, Korean, and Japanese worlds.",
      stops: [
        {
          step: 1,
          placeName: "Peshawar & Taxila, Gandhara",
          coords: [71.58, 34.01],
          year: 150,
          eraLabel: "Greco-Buddhist Synthesis",
          headline:
            "Kushan patronage fused Indian monastic teaching with Hellenistic stone sculpture",
          detail:
            "At the crossroads of India, Persia, and Central Asia, Gandharan workshops carved the earliest human-form statues of the Buddha while birch-bark scrolls preserved the oldest surviving Buddhist manuscripts.",
          dossierSlug: "rome-kushan-han-150",
          entitySlug: "gandhara-kushan-standing-buddha",
          arcToNext: {
            id: "trail-faith-1",
            kind: "pilgrimage",
            lenses: ["beliefs", "routes"],
            from: { name: "Taxila & Gandhara", coords: [71.58, 34.01] },
            to: { name: "Dunhuang (Hexi Corridor)", coords: [94.66, 40.14] },
            yearSpan: [150, 420],
            label: "Monk & Caravan Passage across the Pamirs",
            summary:
              "Kushan, Parthian, and Sogdian translators crossed the Karakoram and Tarim oases alongside silk caravans.",
            citations: ["wpSilkRoadBuddhism"],
          },
          citations: ["wpSilkRoadBuddhism"],
        },
        {
          step: 2,
          placeName: "Nalanda & Dunhuang Oasis",
          coords: [94.66, 40.14],
          year: 420,
          eraLabel: "Translation & Cave Libraries",
          headline:
            "Oasis cave temples preserved tens of thousands of multilingual manuscripts in sealed vaults",
          detail:
            "Pilgrims like Faxian and Xuanzang walked between Nalanda's residential university in Bihar and Dunhuang's Mogao caves, copying scriptures in Sanskrit, Chinese, Tibetan, Khotanese, and Sogdian.",
          dossierSlug: "nalanda-gupta-420",
          entitySlug: "mogao-caves-dunhuang",
          arcToNext: {
            id: "trail-faith-2",
            kind: "script",
            lenses: ["beliefs", "craft"],
            from: { name: "Dunhuang", coords: [94.66, 40.14] },
            to: { name: "Chang'an (Xi'an)", coords: [108.94, 34.26] },
            yearSpan: [420, 750],
            label: "Imperial Translation Bureaus of Chang'an",
            summary:
              "State-backed workshops rendered thousands of Indian sutras and astronomical treatises into literary Chinese.",
            citations: ["wpSilkRoadBuddhism", "wpChangan"],
          },
          citations: ["wpSilkRoadBuddhism"],
        },
        {
          step: 3,
          placeName: "Chang'an, Tang Empire",
          coords: [108.94, 34.26],
          year: 750,
          eraLabel: "Cosmopolitan Crossroads",
          headline:
            "Buddhist pagodas stood down the avenue from Zoroastrian fire temples, mosques, and Syriac churches",
          detail:
            "Chang'an's western market hosted Sogdian merchants, Indian astronomers, and Japanese monk-envoys who carried scriptures, tea seeds, and woodblock prints back to Nara and Heian-kyō.",
          dossierSlug: "changan-sogdiana-750",
          entitySlug: "changan",
          arcToNext: {
            id: "trail-faith-3",
            kind: "pilgrimage",
            lenses: ["beliefs", "routes"],
            from: { name: "Chang'an", coords: [108.94, 34.26] },
            to: { name: "Heian-kyō (Kyoto)", coords: [135.77, 35.01] },
            yearSpan: [750, 1008],
            label: "Maritime Envoys to Korea & Japan",
            summary:
              "Monk-scholars crossing the East China Sea brought Buddhist art, Chinese characters, and paper craft to East Asian courts.",
            citations: ["wpSilkRoadBuddhism"],
          },
          citations: ["wpSilkRoadBuddhism", "wpChangan"],
        },
        {
          step: 4,
          placeName: "Heian-kyō & Goryeo Courts",
          coords: [135.77, 35.01],
          year: 1008,
          eraLabel: "Local Scripts & Print Canons",
          headline:
            "Imported Buddhist learning sparked native kana scripts, court literature, and woodblock Tripitakas",
          detail:
            "In Kyoto and on Korea's Ganghwa Island, imported monastic texts inspired phonetic writing systems, vernacular prose, and the world's most ambitious woodblock and metal-type printing enterprises.",
          dossierSlug: "heian-kyoto-1008",
          entitySlug: "goryeo",
          citations: ["wpSilkRoadBuddhism"],
        },
      ],
      sources: collectSources(["wpSilkRoadBuddhism", "wpChangan"]),
    },
    {
      schemaVersion: 1,
      slug: "silver-tea-and-opium",
      title: "Silver, Tea & Bullion: The First Global Economy",
      everydayItem: "Silver Coin & Teacup",
      hook: "How Andean silver mines funded Chinese tax reform, Manila galleons, European tea habits, and the Opium Wars.",
      accentColor: "#0D9488",
      theme: "numbers-money",
      lenses: ["routes", "shocks", "peoples"],
      yearSpan: [1580, 1857],
      summary:
        "When Ming China commuted land taxes into silver, a single global price circuit snapped shut: Bolivian ore mined under forced mita labor sailed from Acapulco to Manila to buy Chinese silk and porcelain, eventually colliding with British tea demand.",
      stops: [
        {
          step: 1,
          placeName: "Potosí, Upper Peru (Bolivia)",
          coords: [-65.75, -19.59],
          year: 1580,
          eraLabel: "Silver Mountain",
          headline:
            "Cerro Rico's forced mita draft turned a high-altitude mining camp into one of the world's largest cities",
          detail:
            "Mercury amalgamation refined Andean silver into standardized Spanish eight-real coins accepted as hard currency from Seville to Canton.",
          dossierSlug: "potosi-manila-1580",
          entitySlug: "cerro-rico-potosi",
          arcToNext: {
            id: "trail-silver-1",
            kind: "finance",
            lenses: ["routes"],
            from: { name: "Potosí & Acapulco", coords: [-99.89, 16.85] },
            to: { name: "Manila, Philippines", coords: [120.98, 14.6] },
            yearSpan: [1571, 1815],
            label: "Manila Galleon Pacific Silver Bridge",
            summary:
              "Annual galleons crossed the Pacific bearing American silver pesos to trade for Fujian silk, tea, and porcelain.",
            citations: ["wpSilverTrade"],
          },
          citations: ["wpSilverTrade"],
        },
        {
          step: 2,
          placeName: "Manila & Fujian Coast",
          coords: [120.98, 14.6],
          year: 1615,
          eraLabel: "Pacific Clearinghouse",
          headline:
            "Chinese junks and Japanese ships converged on Manila and Hirado to absorb New World bullion",
          detail:
            "Fujian merchants carried millions of silver pesos back to coastal China, monetizing rural craft production and linking Asian harvests directly to American mine output.",
          dossierSlug: "hirado-ayutthaya-1615",
          entitySlug: "manila-galleon-route",
          arcToNext: {
            id: "trail-silver-2",
            kind: "trade",
            lenses: ["routes"],
            from: { name: "Canton & Fujian", coords: [113.26, 23.13] },
            to: { name: "Surat & Calcutta", coords: [88.36, 22.57] },
            yearSpan: [1665, 1839],
            label: "Tea Outflow vs. Opium & Silver Reversal",
            summary:
              "To stop draining silver to China for tea, British merchants turned Bengal opium into a forced export commodity.",
            citations: ["wpSilverTrade", "wpTeaTrade"],
          },
          citations: ["wpSilverTrade"],
        },
        {
          step: 3,
          placeName: "Calcutta, Canton & London",
          coords: [88.36, 22.57],
          year: 1857,
          eraLabel: "Imperial Trade Reversal",
          headline:
            "Opium revenue paid for British tea while steam gunboats broke open China's coastal tariffs",
          detail:
            "By 1857, Bengal opium auctions financed East India Company administration and reversed three centuries of bullion flow into China, triggering wars, rebellions, and treaty-port finance.",
          dossierSlug: "year-1857",
          citations: ["wpSilverTrade", "wpTeaTrade"],
        },
      ],
      sources: collectSources(["wpSilverTrade", "wpTeaTrade"]),
    },
    {
      schemaVersion: 1,
      slug: "gunpowder-and-walls",
      title: "Saltpeter & Bronze: How Gunpowder Remade Empires",
      everydayItem: "Black Powder & Cannon",
      hook: "From Song alchemists searching for immortality elixirs to Mongol siege trains, Ottoman bombards, and Mysore rockets.",
      accentColor: "#C83E2B",
      theme: "science-medicine",
      lenses: ["shocks", "craft", "routes"],
      yearSpan: [1080, 1792],
      summary:
        "No technology reshaped sovereignty faster than saltpeter, sulfur, and charcoal. Invented in China, carried across Eurasia by Mongol armies and maritime traders, gunpowder rendered medieval castles obsolete and rewarded states that could tax and cast bronze at scale.",
      stops: [
        {
          step: 1,
          placeName: "Kaifeng, Northern Song China",
          coords: [114.31, 34.8],
          year: 1080,
          eraLabel: "Alchemical Weaponry",
          headline:
            "Song military manuals published the first printed gunpowder formulas, fire lances, and bombs",
          detail:
            "The 1044 Wujing Zongyao recorded incendiary mixtures used in Song river warfare and siege defense, refined within two centuries into cast-iron bombs and early metal gun barrels.",
          dossierSlug: "kaifeng-song-1080",
          entitySlug: "song-kaifeng-metropolis",
          arcToNext: {
            id: "trail-gun-1",
            kind: "conflict",
            lenses: ["shocks", "craft"],
            from: { name: "Kaifeng & Xiangyang", coords: [114.31, 34.8] },
            to: { name: "Karakorum & Samarkand", coords: [66.96, 39.65] },
            yearSpan: [1230, 1300],
            label: "Mongol Siege Engineers Across Eurasia",
            summary:
              "Mongol armies conscripted Chinese, Persian, and Arab artillery crews, transmitting gunpowder formulas west.",
            citations: ["wpGunpowder"],
          },
          citations: ["wpGunpowder"],
        },
        {
          step: 2,
          placeName: "Constantinople & Panipat",
          coords: [28.98, 41.01],
          year: 1453,
          eraLabel: "Age of Bronze Bombards",
          headline:
            "Heavy bronze cannon cracked thousand-year-old stone ramparts from the Bosphorus to northern India",
          detail:
            "Ottoman, Safavid, and Mughal armies paired matchlock infantry with wagon forts and heavy cast artillery, shattering feudal cavalry charges at Constantinople (1453) and Panipat (1526).",
          dossierSlug: "panipat-mohacs-1526",
          entitySlug: "fall-of-constantinople",
          arcToNext: {
            id: "trail-gun-2",
            kind: "craft",
            lenses: ["craft", "shocks"],
            from: { name: "Ottoman & Mughal Arsenals", coords: [76.97, 29.39] },
            to: { name: "Seringapatam, Mysore", coords: [76.69, 12.42] },
            yearSpan: [1526, 1792],
            label: "Matchlocks & Iron-Cased Rockets",
            summary:
              "Indian metallurgists forged iron-tube war rockets whose range stunned British armies and inspired European Congreve rockets.",
            citations: ["wpGunpowder"],
          },
          citations: ["wpGunpowder"],
        },
        {
          step: 3,
          placeName: "Seringapatam, Kingdom of Mysore",
          coords: [76.69, 12.42],
          year: 1792,
          eraLabel: "Iron-Cased Rocket Artillery",
          headline:
            "Tipu Sultan's workshops mass-produced iron-tubed Mysorean rockets fired in massed barrages",
          detail:
            "Using high-carbon South Indian iron tubes that withstood higher propellant pressure than European paper rockets, Mysore's artillery reshaped 19th-century rocketry in London and Baltimore.",
          dossierSlug: "mysore-malabar-1792",
          entitySlug: "tipu-sultan",
          citations: ["wpGunpowder"],
        },
      ],
      sources: collectSources(["wpGunpowder"]),
    },
    {
      schemaVersion: 1,
      slug: "columbian-kitchen",
      title: "The Columbian Kitchen: Potato, Maize, Cacao & Cassava",
      everydayItem: "Potato, Maize & Tomato",
      hook: "How Indigenous American farmers bred crops that doubled Eurasian and African populations after 1492.",
      accentColor: "#15803D",
      theme: "kitchen-crops",
      lenses: ["routes", "peoples", "craft"],
      yearSpan: [750, 1815],
      summary:
        "Before 1492, Ireland had no potatoes, Italy had no tomatoes, West Africa had no cassava, and Sichuan had no chilies. Thousands of years of Andean and Mesoamerican plant breeding quietly remade global nutrition, demography, and state tax bases.",
      stops: [
        {
          step: 1,
          placeName: "Lake Titicaca & Cusco, Andes",
          coords: [-68.67, -16.55],
          year: 750,
          eraLabel: "Highland Crop Engineering",
          headline:
            "Andean farmers bred thousands of frost-hardy potato varieties and freeze-dried chuño",
          detail:
            "On raised sukakollu beds around Lake Titicaca and Inca terraces above Cusco, farmers domesticated potatoes, quinoa, and beans capable of feeding dense highland cities through frost and drought.",
          dossierSlug: "tiwanaku-wari-750",
          entitySlug: "tiwanaku-metropolis",
          arcToNext: {
            id: "trail-col-1",
            kind: "crop",
            lenses: ["routes"],
            from: { name: "Andes & Mesoamerica", coords: [-71.97, -13.52] },
            to: { name: "Kongo & West African Coast", coords: [14.24, -6.27] },
            yearSpan: [1526, 1650],
            label: "Maize & Cassava Across the South Atlantic",
            summary:
              "Drought-tolerant cassava and high-yield maize transformed farming across Central and West Africa.",
            citations: ["wpSpices"],
          },
          citations: ["wpSpices"],
        },
        {
          step: 2,
          placeName: "Mbanza-Kongo & Atlantic Ports",
          coords: [14.24, -6.27],
          year: 1526,
          eraLabel: "Atlantic Exchange",
          headline:
            "Cassava roots and maize cobs spread inland ahead of European ships, reshaping village diets",
          detail:
            "Because cassava tubers could stay stored underground for years safe from locusts and passing armies, African cultivators adopted them rapidly alongside yams, millet, and sorghum.",
          dossierSlug: "kongo-atlantic-1526",
          arcToNext: {
            id: "trail-col-2",
            kind: "crop",
            lenses: ["routes", "shocks"],
            from: { name: "Atlantic Ports", coords: [-9.14, 38.72] },
            to: { name: "Northern Europe & China", coords: [114.31, 34.8] },
            yearSpan: [1600, 1815],
            label: "Potatoes & Sweet Potatoes Fuel Population Boom",
            summary:
              "Calorie-dense tubers thrived on poor upland soils from Ireland to Qing China, creating both population surges and monoculture vulnerability.",
            citations: ["wpSpices"],
          },
          citations: ["wpSpices"],
        },
        {
          step: 3,
          placeName: "Qing China & Europe (1815)",
          coords: [118.0, -8.25],
          year: 1815,
          eraLabel: "Calories & Fragility",
          headline:
            "New World tubers multiplied populations—until blight and volcanic cooling exposed monoculture risks",
          detail:
            "Sweet potatoes and maize let Qing farmers settle steep mountain slopes, while potatoes fed Europe's industrial cities—making the 1815 Tambora cooling and 1845 Irish blight catastrophic shocks.",
          dossierSlug: "tambora-1815",
          entitySlug: "1815-eruption-of-mount-tambora",
          citations: ["wpSpices"],
        },
      ],
      sources: collectSources(["wpSpices"]),
    },
    {
      schemaVersion: 1,
      slug: "monsoon-mosque-and-script",
      title: "The Monsoon Mosque: How Trade Carried Faith & Law Across an Ocean",
      everydayItem: "Arabic-Script Coastal Ledger",
      hook: "How seasonal winds, Gujarati sailors, and Swahili-Malay marriage ties built an oceanic Islamic world without invading armies.",
      accentColor: "#D97706",
      theme: "faiths-ideas",
      lenses: ["beliefs", "routes", "voices"],
      yearSpan: [1331, 1615],
      summary:
        "Across the Indian Ocean from East Africa to Java, Islam spread primarily through merchant ships, Sufi brotherhoods, and shared commercial law rather than overland conquest—producing Swahili and Jawi scripts, coral-stone mosques, and multi-faith spice ports.",
      stops: [
        {
          step: 1,
          placeName: "Kilwa Kisiwani, Swahili Coast",
          coords: [39.51, -8.96],
          year: 1331,
          eraLabel: "Coral-Stone Ports",
          headline:
            "Ibn Battuta admired Kilwa's vaulted coral-stone Great Mosque and gold-trading sultanate",
          detail:
            "Swahili merchants linked inland Great Zimbabwe gold with Arabian and Indian dhows, writing Bantu speech in Arabic script and welcoming jurists from Yemen and the Hejaz.",
          dossierSlug: "kilwa-zimbabwe-1331",
          entitySlug: "kilwa-kisiwani",
          arcToNext: {
            id: "trail-monsoon-1",
            kind: "pilgrimage",
            lenses: ["beliefs", "routes"],
            from: { name: "Kilwa & Aden", coords: [45.03, 12.79] },
            to: { name: "Calicut & Malabar Coast", coords: [75.78, 11.25] },
            yearSpan: [1330, 1500],
            label: "Southwest Monsoon Dhows to Malabar",
            summary:
              "Arab, Persian, and Gujarati shipmasters relied on Shafi'i commercial contracts enforceable from Aden to Calicut.",
            citations: ["wpMonsoonIslam"],
          },
          citations: ["wpMonsoonIslam", "wpKilwaZimbabwe"],
        },
        {
          step: 2,
          placeName: "Calicut & Gujarat",
          coords: [75.78, 11.25],
          year: 1450,
          eraLabel: "Cosmopolitan Pepper Ports",
          headline:
            "Hindu Zamorins guaranteed mosque autonomy and guild law for Arab and Mappila maritime merchants",
          detail:
            "In Kerala's timber-roofed mosques—built in local temple joinery—and Gujarati ports like Cambay, maritime trade blended regional architecture with shared legal credit networks.",
          dossierSlug: "kerala-mathematics-malabar-1530",
          entitySlug: "kozhikode-zamorin-port",
          arcToNext: {
            id: "trail-monsoon-2",
            kind: "script",
            lenses: ["beliefs", "routes"],
            from: { name: "Gujarat & Malabar", coords: [72.83, 21.17] },
            to: { name: "Trowulan & Melaka Strait", coords: [112.38, -7.56] },
            yearSpan: [1365, 1600],
            label: "Jawi Script & Archipelago Sultanates",
            summary:
              "Gujarati tombstones, Malay Jawi manuscripts, and Sufi teachers linked Sumatra, Melaka, and Java to the wider ocean.",
            citations: ["wpMonsoonIslam"],
          },
          citations: ["wpMonsoonIslam"],
        },
        {
          step: 3,
          placeName: "Trowulan & Java's North Coast",
          coords: [112.38, -7.56],
          year: 1365,
          eraLabel: "Archipelago Synthesis",
          headline:
            "Hindu-Buddhist Majapahit courts hosted Muslim port merchants whose heirs built Javanese sultanates",
          detail:
            "Muslim tombstones dated 1368 inside Majapahit's own capital of Trowulan show how peaceful coastal commerce gradually braided Islamic law into Javanese shadow-puppet art and court culture.",
          dossierSlug: "majapahit-trowulan-1365",
          entitySlug: "trowulan-capital",
          citations: ["wpMonsoonIslam"],
        },
      ],
      sources: collectSources(["wpMonsoonIslam", "wpKilwaZimbabwe"]),
    },
    {
      schemaVersion: 1,
      slug: "alchemy-to-modern-science",
      title: "From Observatory to Laboratory: The Global Chain of Science",
      everydayItem: "Lens, Telescope & Formula",
      hook: "How Indian mathematics, Baghdad optics, Samarkand star tables, European telescopes, and modern laboratories built one shared method.",
      accentColor: "#2563EB",
      theme: "science-medicine",
      lenses: ["craft", "beliefs", "routes"],
      yearSpan: [830, 1913],
      summary:
        "Modern science was never born in a single city. Each breakthrough leaned on translated tables, glass lenses, decimal notation, and experimental instruments passed across Baghdad, Samarkand, Nuremberg, Cambridge, Beijing, and Calcutta.",
      stops: [
        {
          step: 1,
          placeName: "Baghdad, Abbasid Caliphate",
          coords: [44.37, 33.31],
          year: 830,
          eraLabel: "Algebra & Controlled Optics",
          headline:
            "Al-Khwarizmi systematized algebra while Arabic scholars tested Greek and Indian theories by experiment",
          detail:
            "Translating Sanskrit sine tables and Greek geometry onto cheap rag paper, Baghdad and Cairo scientists such as Ibn al-Haytham pioneered controlled optical experiments using darkrooms and lenses.",
          dossierSlug: "baghdad-house-of-wisdom-830",
          entitySlug: "al-khwarizmi",
          arcToNext: {
            id: "trail-sci-1",
            kind: "science",
            lenses: ["craft", "beliefs"],
            from: { name: "Baghdad", coords: [44.37, 33.31] },
            to: { name: "Samarkand, Timurid Empire", coords: [66.96, 39.65] },
            yearSpan: [830, 1445],
            label: "Astronomical Tables & Trigonometry",
            summary:
              "Observatories from Maragheh to Samarkand refined planetary models and trigonometric tables to unprecedented accuracy.",
            citations: ["wpHistoryOfScience", "wpBaghdad"],
          },
          citations: ["wpHistoryOfScience", "wpBaghdad"],
        },
        {
          step: 2,
          placeName: "Samarkand & Nuremberg",
          coords: [66.96, 39.65],
          year: 1445,
          eraLabel: "Precision Star Catalogs & Print",
          headline:
            "Ulugh Beg's giant marble sextant measured the solar year within a minute before print multiplied star charts",
          detail:
            "By 1543, Copernicus's heliocentric treatise and Vesalius's anatomical atlas used woodcut print to let observers across Europe test and correct diagrams simultaneously.",
          dossierSlug: "samarkand-herat-1445",
          entitySlug: "ali-qushji",
          arcToNext: {
            id: "trail-sci-2",
            kind: "science",
            lenses: ["craft"],
            from: { name: "Nuremberg & Padua", coords: [11.08, 49.45] },
            to: { name: "Cambridge & Beijing", coords: [0.12, 52.2] },
            yearSpan: [1543, 1692],
            label: "Telescopes, Gravity & Global Observatories",
            summary:
              "Newton's Principia and cross-cultural star surveys in Beijing unified earthly mechanics with celestial motion.",
            citations: ["wpHistoryOfScience", "wp1543"],
          },
          citations: ["wpHistoryOfScience", "wp1543"],
        },
        {
          step: 3,
          placeName: "Cambridge, Beijing & Calcutta",
          coords: [0.12, 52.2],
          year: 1692,
          eraLabel: "Universal Laws & Global Labs",
          headline:
            "Mathematical physics spread into colonial and nationalist laboratories from Tokyo to Calcutta",
          detail:
            "From Newton's gravitational laws to Jagadish Chandra Bose's millimeter-wave radio detectors in Calcutta and Tokyo's Meiji physics departments, modern science became an unmistakably global enterprise.",
          dossierSlug: "cambridge-1692",
          entitySlug: "elizabethan-to-newtonian-royal-society-lineage",
          citations: ["wpHistoryOfScience", "plNewton"],
        },
      ],
      sources: collectSources(["wpHistoryOfScience", "wpBaghdad", "wp1543", "plNewton"]),
    },
    {
      schemaVersion: 1,
      slug: "wire-rail-and-chip",
      title: "The Wire, Canal & Chip: Shrinking the Planet to Milliseconds",
      everydayItem: "Undersea Cable & Microchip",
      hook: "How gutta-percha telegraph cables, steam canals, radio waves, and silicon packets compressed six-month voyages into instant messages.",
      accentColor: "#0F62FE",
      theme: "craft-music-games",
      lenses: ["craft", "routes", "voices"],
      yearSpan: [1857, 1991],
      summary:
        "For five thousand years, news could move no faster than a galloping horse or a sailing ship. Between 1857 and 1991, submarine copper cables, canals, central banks, and fiber-optic packets fused distant markets, wars, and everyday voices into real time.",
      stops: [
        {
          step: 1,
          placeName: "Suez, Aden & Bombay",
          coords: [32.3, 30.58],
          year: 1869,
          eraLabel: "Canal & Submarine Cable",
          headline:
            "Malay tree latex insulated undersea copper lines that carried London-Bombay messages in hours instead of months",
          detail:
            "Opened the same decade as the Suez Canal, British submarine telegraph cables depended on Southeast Asian gutta-percha sap and turned imperial administration, commodity prices, and war alerts instantaneous.",
          dossierSlug: "suez-telegraph-1869",
          entitySlug: "submarine-telegraph-cable",
          arcToNext: {
            id: "trail-wire-1",
            kind: "finance",
            lenses: ["routes", "craft"],
            from: { name: "Suez & London", coords: [32.3, 30.58] },
            to: { name: "Bretton Woods & New York", coords: [-71.44, 44.26] },
            yearSpan: [1869, 1945],
            label: "Wired Capital & Dollar Clearing",
            summary:
              "Instant cable transfers bound stock exchanges and central banks together before Bretton Woods formalized post-war finance.",
            citations: ["wpTelegraphInternet"],
          },
          citations: ["wpTelegraphInternet"],
        },
        {
          step: 2,
          placeName: "Bretton Woods & Tokyo",
          coords: [-71.44, 44.26],
          year: 1945,
          eraLabel: "Post-War Global Grid",
          headline:
            "Wartime radar, codebreaking machines, and global monetary wiring set the stage for solid-state electronics",
          detail:
            "Out of World War II's computing and communications boom emerged transistors, container ships, and Bretton Woods institutions coordinating trade across newly decolonized nations.",
          dossierSlug: "bretton-woods-1945",
          entitySlug: "world-war-ii",
          arcToNext: {
            id: "trail-wire-2",
            kind: "science",
            lenses: ["craft", "voices"],
            from: { name: "Geneva (CERN)", coords: [6.05, 46.23] },
            to: { name: "Silicon Valley & Global Web", coords: [-122.08, 37.39] },
            yearSpan: [1969, 1991],
            label: "Packet Switching & the World Wide Web",
            summary:
              "Open protocols (TCP/IP and HTTP) turned military and physics networks into a planetary library and marketplace.",
            citations: ["wpTelegraphInternet"],
          },
          citations: ["wpTelegraphInternet"],
        },
        {
          step: 3,
          placeName: "Geneva & Silicon Valley",
          coords: [-122.08, 37.39],
          year: 1991,
          eraLabel: "Planetary Packet Network",
          headline:
            "Hypertext and fiber-optic cables placed billions of voices, markets, and archives on one shared network",
          detail:
            "Built atop East Asian semiconductor fabrication and global undersea fiber-optic cables following the exact 19th-century telegraph corridors, the open web linked every continent in milliseconds.",
          dossierSlug: "silicon-internet-1991",
          entitySlug: "tim-berners-lee",
          citations: ["wpTelegraphInternet"],
        },
      ],
      sources: collectSources(["wpTelegraphInternet"]),
    },
  ];
}

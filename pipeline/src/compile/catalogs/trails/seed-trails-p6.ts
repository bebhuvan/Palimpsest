import type { OriginTrail } from "@palimpsest/schema";
import { type BraidedTrailSpec, buildBraidedTrail } from "./seed-trails-braided.ts";

const P6_TRAIL_SPECS: readonly BraidedTrailSpec[] = [
  {
    slug: "bread-ferment-and-mill",
    title: "A Loaf of Bread: Einkorn Sickles, Watermills & Grain Riots",
    everydayItem: "Bread & Sourdough",
    hook: "How Bronze Age grinding stones, Roman cascading watermills, and high-yield wheat shaped politics and hunger.",
    accentColor: "#B45309",
    theme: "kitchen-crops",
    lenses: ["routes", "craft", "shocks"],
    yearSpan: [-3400, 1954],
    summary:
      "Wild-grain porridge turned into raised loaves through wild yeast fermentation and engineered water-power—making daily bread both an everyday staple and the flashpoint of urban grain riots from Rome to eighteenth-century Paris.",
    stops: [
      {
        placeName: "Ur & Upper Euphrates",
        coords: [38.9217, 37.2236],
        year: -3400,
        eraLabel: "Stone Querns & Grain Bins",
        headline:
          "Early Near Eastern grain settlements ground husked barley and emmer wheat on basalt saddle querns",
        detail:
          "Inherited wild-grain grinding troughs and reed-lined granaries turned seasonal einkorn harvests into daily flatbreads and starter mashes.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-bread-1",
          kind: "craft",
          lenses: ["craft"],
          toName: "Memphis, Old Kingdom Egypt",
          toCoords: [31.2509, 29.8447],
          yearSpan: [-3400, -2500],
          label: "Shared Wild-Yeast Sourdough & Brewing",
          summary:
            "Egyptian state bakeries linked sourdough bread starters directly to emmer beer vats.",
          citations: ["wpUrIndus"],
        },
      },
      {
        placeName: "Memphis, Egypt",
        coords: [31.2509, 29.8447],
        year: -2500,
        eraLabel: "Pyramid Builders' Bakeries",
        headline:
          "Old Kingdom state bakeries paired emmer sourdough fermentation with barley beer brewing",
        detail:
          "Excavated mudbrick bell-mold ovens beside Giza and Memphis fed thousands of stone-hauling laborers with leavened ration loaves and dense nutrient-rich ale.",
        entitySlug: "alexandreia-egypt-mint",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-bread-2",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Barbegal, Roman Gaul",
          toCoords: [4.7214, 43.7025],
          yearSpan: [-2500, 150],
          label: "Aqueduct-Fed Cascading Watermills",
          summary:
            "Roman hydraulic engineers harnessed sloped aqueduct runoff to drive sixteen overshot millwheels simultaneously.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Barbegal, Arles",
        coords: [4.7214, 43.7025],
        year: 150,
        eraLabel: "Roman Industrial Flour Complex",
        headline:
          "Sixteen-wheel Roman cascading watermill ground roughly four and a half tons of flour daily for Arles",
        detail:
          "Stepped down a Provençal hillside in parallel wooden pairs, Barbegal's waterwheels turned provincial wheat into steady rations for urban crowds and garrisons.",
        dossierSlug: "rome-kushan-han-150",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-bread-3",
          kind: "diplomacy",
          lenses: ["shocks", "peoples"],
          toName: "Paris, France",
          toCoords: [2.3522, 48.8567],
          yearSpan: [150, 1775],
          label: "Deregulated Grain Prices Spark Urban Riots",
          summary:
            "Harvest shortfalls and market price spikes turned Paris flour markets into political flashpoints.",
          citations: ["wpConstitutionLaw"],
        },
      },
      {
        placeName: "Paris, France",
        coords: [2.3522, 48.8567],
        year: 1775,
        eraLabel: "The 1775 Flour War",
        headline:
          "Widespread market seizures during the Guerre des farines showed bread prices were political dynamite",
        detail:
          "When grain price deregulation met poor harvests, townsfolk and river workers enforced 'just price' sales across Paris markets fourteen years before 1789.",
        dossierSlug: "haiti-atlantic-1791",
        citations: ["wpConstitutionLaw"],
        arcToNext: {
          id: "trail-bread-4",
          kind: "science",
          lenses: ["routes", "craft"],
          toName: "Ciudad Obregón, Sonora",
          toCoords: [-109.9408, 27.4864],
          yearSpan: [1775, 1954],
          label: "Rust-Resistant Dwarf Wheat Crosses",
          summary:
            "Japanese Norin-10 dwarf genes crossed into Mexican spring wheat transformed twentieth-century yields.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Ciudad Obregón, Sonora",
        coords: [-109.9408, 27.4864],
        year: 1954,
        eraLabel: "Sonoran Wheat Breeding",
        headline:
          "High-yield stem-rust-resistant dwarf wheat varieties doubled harvest stability across drylands",
        detail:
          "Field breeding stations in northwestern Mexico paired heavy fertilizer response with short sturdy stalks before expanding into South Asian irrigation plains.",
        dossierSlug: "buenos-aires-mexico-arts-1944",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "olive-oil-and-lamp",
    title: "Olive Oil & Clay Lamps: Carmel Pits, Knossos & Testaccio",
    everydayItem: "Olive Oil",
    hook: "How pressed hillside olives lit ancient rooms, lubricated baths, and built a whole hill of broken Roman jars.",
    accentColor: "#65A30D",
    theme: "kitchen-crops",
    lenses: ["routes", "craft", "beliefs"],
    yearSpan: [-3300, 900],
    summary:
      "Pressed in coastal stone pits and lever-beam mills, olive oil served simultaneously as Mediterranean cooking fat, soap, wrestling rub, sanctuary lamp fuel, and bulk maritime tax cargo.",
    stops: [
      {
        placeName: "Mount Carmel, Levant",
        coords: [35.0233, 32.6725],
        year: -3300,
        eraLabel: "Early Bronze Oil Presses",
        headline:
          "Coastal Levantine stone pressing pits scaled orchard olives into stored jars of golden lamp oil",
        detail:
          "Carved limestone crushing basins and woven matting bags separated clear oil from bitter black water long before iron screw presses.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-olive-1",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Knossos, Crete",
          toCoords: [25.1632, 35.298],
          yearSpan: [-3300, -1600],
          label: "Minoan Palace Pithoi & Aromatic Oil Exports",
          summary:
            "Cretan palaces inventoried tens of thousands of liters of sage-scented and plain olive oil on clay tablets.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Knossos, Crete",
        coords: [25.1632, 35.298],
        year: -1600,
        eraLabel: "Pithoi Oil Magazines",
        headline:
          "Minoan palace storerooms tracked perfumed and culinary olive oil across Linear B inventories",
        detail:
          "Shoulder-high clay pithoi with drainage spouts lined Knossos magazines, storing oil traded to Egypt and Mycenaean ports in stirrup jars.",
        dossierSlug: "knossos-minoan-sea-1600bce",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-olive-2",
          kind: "pilgrimage",
          lenses: ["beliefs", "craft"],
          toName: "Athens, Attica",
          toCoords: [23.7281, 37.9842],
          yearSpan: [-1600, -550],
          label: "Sacred Groves & Panathenaic Amphorae",
          summary:
            "Athenian law protected sacred moriai olive trees whose oil crowned civic festival champions.",
          citations: ["wpCoinageHistory"],
        },
      },
      {
        placeName: "Athens, Greece",
        coords: [23.7281, 37.9842],
        year: -550,
        eraLabel: "Panathenaic Olive Prizes",
        headline:
          "Protected Attic moriai olive groves filled painted black-figure amphorae awarded at city games",
        detail:
          "Winners carried home dozens of sealed jars of fine cold-pressed oil—valuable enough to fund estates or resale across Mediterranean harbors.",
        entitySlug: "athens-mint",
        citations: ["wpCoinageHistory"],
        arcToNext: {
          id: "trail-olive-3",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Monte Testaccio, Rome",
          toCoords: [12.4757, 41.876],
          yearSpan: [-550, 150],
          label: "Imperial Grain & Oil Fleet Annona",
          summary:
            "State fleets shipped millions of liters of Spanish and African olive oil annually to Rome's Tiber docks.",
          citations: ["wpSpiceTrade"],
        },
      },
      {
        placeName: "Monte Testaccio, Rome",
        coords: [12.4757, 41.876],
        year: 150,
        eraLabel: "Mountain of 53 Million Jars",
        headline:
          "A thirty-five-meter artificial Roman hill rose from discarded Baetican and African oil amphorae",
        detail:
          "Because oil-soaked terracotta turned rancid and could not be reused, Tiber dockworkers systematically smashed emptied jars and dusted them with quicklime.",
        entitySlug: "rome-mint",
        citations: ["wpSpiceTrade"],
        arcToNext: {
          id: "trail-olive-4",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Sfax, Ifriqiya (Tunisia)",
          toCoords: [10.76, 34.74],
          yearSpan: [150, 900],
          label: "Sahelian Dry-Farmed Groves",
          summary:
            "Widely spaced arid-land olive orchards fed Medieval Tunisian ports and lamp markets.",
          citations: ["wpQanat"],
        },
      },
      {
        placeName: "Sfax, Tunisia",
        coords: [10.76, 34.74],
        year: 900,
        eraLabel: "Fatimid Olive Groves",
        headline:
          "Dry-farmed Sahelian olive plantations fed Mediterranean lamp oil and castile soap exports",
        detail:
          "Planting drought-tolerant cuttings twenty-four meters apart in sandy moisture basins let Sfax growers harvest rich oil without rivers.",
        dossierSlug: "fez-qayrawan-learning-980",
        citations: ["wpQanat"],
      },
    ],
  },
  {
    slug: "brick-kiln-and-adobe",
    title: "Kiln Brick & Sun Adobe: Mohenjo-daro to Lübeck & Chan Chan",
    everydayItem: "Brick & Adobe",
    hook: "How standardized fired clay ratios built Indus drains, cobalt Babylonian gates, parabolic Sasanian vaults, and Chimor waves.",
    accentColor: "#C2410C",
    theme: "craft-music-games",
    lenses: ["craft", "peoples"],
    yearSpan: [-2400, 1400],
    summary:
      "Where timber or quarried marble ran scarce, builders shaped mud, straw, and kiln fire into cities—evolving identical modular proportions across river valleys separated by oceans.",
    stops: [
      {
        placeName: "Mohenjo-daro, Sindh",
        coords: [68.1389, 27.3292],
        year: -2400,
        eraLabel: "Standardized 1:2:4 Kiln Bricks",
        headline:
          "Uniform 1:2:4 oven-baked bricks formed waterproof baths, wells, and street drainage channels",
        detail:
          "Harappan brickmakers used an exact thickness-width-length ratio across hundreds of kilometers, maximizing corner bonding without cutting stones.",
        dossierSlug: "dholavira-lothal-indus-2200bce",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-brick-1",
          kind: "craft",
          lenses: ["craft"],
          toName: "Babylon, Mesopotamia",
          toCoords: [44.4222, 32.5433],
          yearSpan: [-2400, -575],
          label: "Cobalt Vitreous Glazed Bricks",
          summary:
            "Babylonian kilns fused cobalt and copper mineral glazes onto molded mudbrick reliefs.",
          citations: ["wpPorcelainCobalt"],
        },
      },
      {
        placeName: "Babylon, Iraq",
        coords: [44.4222, 32.5433],
        year: -575,
        eraLabel: "Lapis-Glazed Ishtar Gate",
        headline:
          "Cobalt-glazed molded relief bricks lined Babylon's processional walls with striding lions and bulls",
        detail:
          "Replacing scarce stone veneers, artisans stamped modular wet clay blocks, dried them, painted mineral glazes, and fired shimmering waterproof facades.",
        dossierSlug: "babylon-hammurabi-1750bce",
        citations: ["wpPorcelainCobalt"],
        arcToNext: {
          id: "trail-brick-2",
          kind: "craft",
          lenses: ["craft"],
          toName: "Ctesiphon, Tigris Plain",
          toCoords: [44.5807, 33.0937],
          yearSpan: [-575, 540],
          label: "Unreinforced Parabolic Brick Vaulting",
          summary:
            "Sasanian master masons leaned inclined courses of gypsum-mortared brick without wooden centering.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Ctesiphon, Iraq",
        coords: [44.5807, 33.0937],
        year: 540,
        eraLabel: "Taq Kasra Parabolic Vault",
        headline:
          "Sasanian engineers spanned thirty-seven meters with pure pitched mudbrick vaulting and zero timber ribs",
        detail:
          "By laying flat baked bricks edgewise on angled beds with fast-setting gypsum mortar, builders closed humanity's widest single-span unreinforced brick arch.",
        entitySlug: "ctesiphon-mint",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-brick-3",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Lübeck, Baltic Coast",
          toCoords: [10.6864, 53.8697],
          yearSpan: [540, 1350],
          label: "Baltic Brick Gothic Skylines",
          summary:
            "Lacking Baltic limestone quarries, Hanseatic guilds fired glacial clay into towering red-brick gables.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Lübeck, Baltic Sea",
        coords: [10.6864, 53.8697],
        year: 1350,
        eraLabel: "Hanseatic Brick Gothic",
        headline:
          "Baltic towns turned local glacial clay into ribbed vaults, salt warehouses, and stepped gables",
        detail:
          "Brick-kiln guilds along the Trave perfected frost-resistant dark glazed bricks that gave Hanseatic civic halls their signature red-and-black stripes.",
        entitySlug: "history-of-the-free-and-hanseatic-city-of-lubeck",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-brick-4",
          kind: "craft",
          lenses: ["peoples", "craft"],
          toName: "Chan Chan, Peru",
          toCoords: [-79.0744, -8.1058],
          yearSpan: [1350, 1400],
          label: "Earthquake-Resilient Sun-Dried Adobe",
          summary:
            "Andean Chimor masons tapered massive sun-dried adobe walls against coastal Pacific tremors.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Chan Chan, Peru",
        coords: [-79.0744, -8.1058],
        year: 1400,
        eraLabel: "Sculpted Chimor Adobe Walls",
        headline:
          "Chimor's sprawling coastal capital rose from sun-baked adobe bricks carved with ocean waves and pelicans",
        detail:
          "Broad tapering wall bases and reed-mat layers absorbed seismic shocks along the desert coast without burning scarce desert firewood.",
        dossierSlug: "chan-chan-chimor-1400",
        citations: ["wpArchDome"],
      },
    ],
  },
  {
    slug: "perfume-incense-and-still",
    title: "A Bottle of Scent: Tepe Gawra Pots, Al-Kindi & Kannauj Degs",
    everydayItem: "Perfume & Distillation",
    hook: "How ancient double-rimmed clay condensers, Arabic rosewater chemistry, and Indian rain attar built fragrance craft.",
    accentColor: "#BE185D",
    theme: "craft-music-games",
    lenses: ["routes", "craft"],
    yearSpan: [-3400, 1750],
    summary:
      "Perfumers literally built the laboratory still. Trying to trap fleeting flower oils inside resin, fat, and sandalwood drove pottery condensers, copper alembic coils, and modern enfleurage.",
    stops: [
      {
        placeName: "Tepe Gawra, Mesopotamia",
        coords: [43.25, 36.483],
        year: -3400,
        eraLabel: "Clay Double-Rim Condensers",
        headline:
          "Excavated double-rimmed pottery stills show Bronze Age condensers capturing boiled aromatic vapors",
        detail:
          "Heated botanical infusions condensed inside a cooled upper lid and dripped into the channel rim, anticipating copper chemistry alembics by three millennia.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-perf-1",
          kind: "trade",
          lenses: ["routes"],
          toName: "Dhofar Coast, Oman",
          toCoords: [54.0, 18.0],
          yearSpan: [-3400, -500],
          label: "Frankincense Monopolies",
          summary:
            "Southern Arabian groves bled Boswellia trees into hardened tears bound for Mediterranean temples.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Dhofar, Oman",
        coords: [54.0, 18.0],
        year: -500,
        eraLabel: "Boswellia Resin Groves",
        headline:
          "Monsoon-fed mountain trees yielded frankincense tears shipped north by dhow and camel caravan",
        detail:
          "Timed incisions during arid coastal breezes let amber sap harden into smoke incense prized by Persian kings, Nabataean brokers, and Egyptian embalmers.",
        dossierSlug: "aksum-red-sea-350",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-perf-2",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Baghdad, Abbasid Iraq",
          toCoords: [44.3661, 33.3153],
          yearSpan: [-500, 850],
          label: "Alembic Steam Chemistry & Rosewater",
          summary:
            "Abbasid treatises systematized steam distillation and alcohol-free oil fixation.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Baghdad, Iraq",
        coords: [44.3661, 33.3153],
        year: 850,
        eraLabel: "Al-Kindi's Chemistry of Perfume",
        headline:
          "Al-Kindi recorded over a hundred steam-distillation and oil-fixation recipes in Arabic treatise form",
        detail:
          "Working in ninth-century Baghdad, Al-Kindi described water-bath heating, rosewater condensers, and camphor-musk blends—carefully distinguishing authentic stills from counterfeit bark.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-perf-3",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Kannauj, North India",
          toCoords: [79.919, 27.0564],
          yearSpan: [850, 1600],
          label: "Deg-Bhapka Bamboo Distillation",
          summary:
            "Kannauj distillers condensed steam from baked Ganges clay and jasmine directly into sandalwood base oil.",
          citations: ["wpBotanicalGarden"],
        },
      },
      {
        placeName: "Kannauj, India",
        coords: [79.919, 27.0564],
        year: 1600,
        eraLabel: "Mitti Attar & Sandalwood Bases",
        headline:
          "Copper deg stills piped through bamboo into cool water captured monsoon petrichor inside sandalwood oil",
        detail:
          "Using hydro-distillation with zero electricity or synthetic solvents, Kannauj workshops trapped kiln-baked riverbank earth aroma before the first summer rains.",
        dossierSlug: "fatehpur-sikri-ibadat-1578",
        citations: ["wpBotanicalGarden"],
        arcToNext: {
          id: "trail-perf-4",
          kind: "trade",
          lenses: ["craft"],
          toName: "Grasse, Provence",
          toCoords: [6.9167, 43.6667],
          yearSpan: [1600, 1750],
          label: "Scented Leather Gloves to Cold Enfleurage",
          summary:
            "Provençal leather tanners switched from masking glove odors to cold-fat extraction of night jasmine.",
          citations: ["wpBotanicalGarden"],
        },
      },
      {
        placeName: "Grasse, France",
        coords: [6.9167, 43.6667],
        year: 1750,
        eraLabel: "Glove-Tanners Pivot to Blossoms",
        headline:
          "Provençal tanners abandoned foul leather hides to capture jasmine and tuberose in cold pomade",
        detail:
          "Tax breaks and limestone microclimates shifted Grasse artisans from scenting aristocratic riding gloves to laying thousands of fresh blossoms onto glass grease frames.",
        dossierSlug: "palermo-toledo-translations-1150",
        citations: ["wpBotanicalGarden"],
      },
    ],
  },
  {
    slug: "umbrella-parasol-to-raincoat",
    title: "Umbrellas: Nineveh Royal Sunshades to Oiled Edo Wagasa",
    everydayItem: "Umbrella",
    hook: "How ancient badges of kingship became tung-oiled Chinese rain canopies, Edo rental stalls, and London commuters' sticks.",
    accentColor: "#0284C7",
    theme: "craft-music-games",
    lenses: ["routes", "craft", "peoples"],
    yearSpan: [-650, 1750],
    summary:
      "Long before defending anyone against northern European drizzle, folding canopies signified sacred rank under Assyrian and Chinese skies—only becoming everyday street gear once tung oil waterproofed split bamboo.",
    stops: [
      {
        placeName: "Nineveh, Assyria",
        coords: [43.1528, 36.3594],
        year: -650,
        eraLabel: "Fringed Shade of Kings",
        headline:
          "Assyrian palace reliefs depicted fringed canopy parasols held strictly behind kings and generals",
        detail:
          "Carved limestone slabs at Nineveh show attendants hoisting heavy cloth sunshades with trailing curtains over Ashurbanipal's chariot against Mesopotamian heat.",
        entitySlug: "neo-assyrian-empire",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-umb-1",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Chang'an, Han China",
          toCoords: [108.8583, 34.3083],
          yearSpan: [-650, -100],
          label: "Collapsible Bamboo & Tung Oil",
          summary: "Han workshops waterproofed split-bamboo paper ribs with boiled tung seed oil.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Chang'an, China",
        coords: [108.8583, 34.3083],
        year: -100,
        eraLabel: "Oiled Paper Folding Ribs",
        headline:
          "Han craftsmen coated mulberry-paper canopies with tung oil to shed monsoon rain on city streets",
        detail:
          "Bronze sliding joints unearthed from Han tombs show sophisticated collapsible ribs pairing flexibility with waterproof tree resin.",
        dossierSlug: "changan-silk-road-126bce",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-umb-2",
          kind: "trade",
          lenses: ["craft", "peoples"],
          toName: "Edo, Japan",
          toCoords: [139.7744, 35.6839],
          yearSpan: [-100, 1700],
          label: "Shared Wagasa Rental Shops",
          summary:
            "Edo dry-goods shops lent branded oil-paper wagasa to commuters caught in sudden summer downpours.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Edo (Tokyo), Japan",
        coords: [139.7744, 35.6839],
        year: 1700,
        eraLabel: "Numbered Rental Wagasa",
        headline:
          "Edo shops lent stamped bamboo wagasa rain umbrellas to pedestrians caught in sudden squalls",
        detail:
          "Built with dozens of split bamboo splines pasted in tough washi paper and brushed in perilla oil, rental umbrellas acted as walking billboards for merchant houses.",
        dossierSlug: "nagasaki-rangaku-edo-1774",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-umb-3",
          kind: "trade",
          lenses: ["peoples", "routes"],
          toName: "London, England",
          toCoords: [-0.1275, 51.5072],
          yearSpan: [1700, 1750],
          label: "Breaking London's Sedan-Chair Taboo",
          summary:
            "Persian-trade traveler Jonas Hanway carried a rain umbrella openly through London drizzle despite cabbies' jeers.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "London, England",
        coords: [-0.1275, 51.5072],
        year: 1750,
        eraLabel: "Jonas Hanway's Wet Walk",
        headline:
          "Traveler Jonas Hanway defied cabmen for thirty years by walking London's rain under his own umbrella",
        detail:
          "After seeing oiled parasols in Lisbon and Iran, Hanway normalized carrying a rain stick for English men—undercutting hired sedan-chair carriers who pelted him with mud.",
        dossierSlug: "manchester-steam-1785",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "knitting-and-wool",
    title: "Knit & Fleece: Chiribaya Alpaca, Fatimid Socks & Shetland Lace",
    everydayItem: "Wool & Knitting",
    hook: "How Andean herders, Cairene two-needle sock makers, Castilian shepherds, and Shetland knitters clothed maritime worlds.",
    accentColor: "#9333EA",
    theme: "craft-music-games",
    lenses: ["routes", "craft"],
    yearSpan: [1100, 1850],
    summary:
      "Before power looms, animal fleece traveled in baskets and knitted pairs: true two-needle knitting blossomed along medieval Red Sea bazaars, while Shetland women traded featherweight lace directly to passing ships.",
    stops: [
      {
        placeName: "Moquegua, Peru",
        coords: [-70.9333, -17.2],
        year: 1100,
        eraLabel: "Chiribaya Camelid Breeding",
        headline:
          "Chiribaya coastal herders bred micron-fine alpaca lines producing lustered multi-century textiles",
        detail:
          "Selective herding in southern Peruvian river valleys produced naturally colored fleece finer than modern cashmere without metallic dyes.",
        dossierSlug: "cusco-andes-1532",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-wool-1",
          kind: "craft",
          lenses: ["craft"],
          toName: "Fustat / Cairo, Egypt",
          toCoords: [31.2358, 30.0444],
          yearSpan: [1100, 1150],
          label: "Independent Loops of Two-Needle Knitting",
          summary:
            "Medieval Egyptian artisans mastered seamless geometric colorwork in two-needle cotton and wool socks.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Cairo, Egypt",
        coords: [31.2358, 30.0444],
        year: 1150,
        eraLabel: "Fatimid Split-Toe Knit Socks",
        headline:
          "True two-needle knitted cotton and wool socks survived in dry Egyptian trash mounds",
        detail:
          "Worked spirally from the toe upward in crisp Kufic patterns and split-toe sandal heels, Cairene knitters passed continuous-loop techniques north into Spain and Italy.",
        dossierSlug: "cairo-mamluk-1450",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-wool-2",
          kind: "trade",
          lenses: ["routes", "peoples"],
          toName: "Toledo, Castile",
          toCoords: [-4.0333, 39.8667],
          yearSpan: [1150, 1450],
          label: "Merino Transhumance Highways",
          summary:
            "Spain's Mesta shepherd guild drove millions of fine-fleeced sheep seasonally across walled cañada trails.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Toledo, Spain",
        coords: [-4.0333, 39.8667],
        year: 1450,
        eraLabel: "Castilian Mesta Wool Guild",
        headline:
          "Spanish transhumance sheep trails monopolized dense Merino fleece prized by Flemish weavers",
        detail:
          "Crown-backed shepherd drovers moved huge Merino flocks winter-to-summer across Castile, guarding breed export under severe royal penalties.",
        dossierSlug: "cordoba-al-andalus-965",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-wool-3",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Shetland Islands, North Sea",
          toCoords: [-1.2606, 60.3567],
          yearSpan: [1450, 1750],
          label: "Maritime Fair Isle & Wedding-Ring Lace",
          summary:
            "Northern islanders traded sea-wind stranded woolens and hair-fine lace shawls to Dutch herring fleets.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Shetland, Scotland",
        coords: [-1.2606, 60.3567],
        year: 1750,
        eraLabel: "Maritime Lace & Stranded Knit",
        headline:
          "North Atlantic island women hand-spun lace wool fine enough to pull through a wedding ring",
        detail:
          "While fishermen sailed the North Sea, Shetland knitters bartered warm stranded jerseys and weightless wool lace directly off passing Dutch and Baltic decks.",
        dossierSlug: "iceland-althing-sagas-1000",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-wool-4",
          kind: "trade",
          lenses: ["craft", "routes"],
          toName: "Bradford, Yorkshire",
          toCoords: [-1.7519, 53.7944],
          yearSpan: [1750, 1850],
          label: "Mechanized Worsted Fleece Factories",
          summary:
            "Coal-fired combing mills in West Yorkshire drew Southern Hemisphere clip into industrial suits.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Bradford, England",
        coords: [-1.7519, 53.7944],
        year: 1850,
        eraLabel: "Global Worsted Looms",
        headline:
          "Steam-powered combing mills transformed global colonial wool clips into standardized worsted cloth",
        detail:
          "Bradford's stone mill chimneys processed Australian and Cape Town fleeces around the clock, turning artisanal shearing into industrial commodity trade.",
        dossierSlug: "manchester-steam-1785",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "drum-and-percussion",
    title: "Drums & Talking Skins: Đông Sơn Bronze to Steelpan",
    everydayItem: "Drums & Percussion",
    hook: "How rain-tuned Vietnamese bronze drums, Ottoman Mehter bands, Yoruba speech skins, and oil-barrel steelpans carried rhythm.",
    accentColor: "#E11D48",
    theme: "craft-music-games",
    lenses: ["craft", "voices", "peoples"],
    yearSpan: [-300, 1938],
    summary:
      "Drums broadcast warnings across forests, marched armies at fixed cadence, voiced tonal poetry without words, and rose from recycled industrial steel when island colonies banned wooden skins.",
    stops: [
      {
        placeName: "Thanh Hóa, Vietnam",
        coords: [105.5, 20.0],
        year: -300,
        eraLabel: "Đông Sơn Cast Bronze Drums",
        headline:
          "Lost-wax cast bronze Heger I drums sounded seasonal water rituals and river authority across maritime Asia",
        detail:
          "Decorated with feathered boats, rice pounders, and corner bronze frogs, heavy Đông Sơn kettledrums radiated trade prestige from Vietnam down to eastern Indonesia.",
        entitySlug: "dong-son-bronze-drum",
        citations: ["wpLuteOud"],
        arcToNext: {
          id: "trail-drum-1",
          kind: "craft",
          lenses: ["voices", "craft"],
          toName: "Istanbul, Ottoman Empire",
          toCoords: [28.9603, 41.01],
          yearSpan: [-300, 1550],
          label: "Copper Kettledrums Enter Military Bands",
          summary:
            "Central Asian and Ottoman Mehter timpani transformed European parade percussion and symphonic scoring.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Istanbul, Turkey",
        coords: [28.9603, 41.01],
        year: 1550,
        eraLabel: "Ottoman Mehter Band Cadence",
        headline:
          "Mehter kös giant kettledrums, snare tabl, and bronze cymbals set continuous military percussion tempos",
        detail:
          "Unlike spasmodic horn signals, Mehter ensembles played uninterrupted brass-and-drum harmonies that European composers later imitated in Alla Turca marches.",
        dossierSlug: "istanbul-edirne-sinan-1575",
        citations: ["wpLuteOud"],
        arcToNext: {
          id: "trail-drum-2",
          kind: "craft",
          lenses: ["voices", "peoples"],
          toName: "Oyo City, West Africa",
          toCoords: [3.9333, 7.8333],
          yearSpan: [1550, 1600],
          label: "Squeezing Tension Strings to Speak Tones",
          summary:
            "Yoruba drummers turned hourglass tension cords into pitch-gliding speech surrogates.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Oyo City, Nigeria",
        coords: [3.9333, 7.8333],
        year: 1600,
        eraLabel: "Yoruba Dùndún Talking Drums",
        headline:
          "Hourglass talking drums reproduced falling and rising speech syllables across crowded courtyards",
        detail:
          "Tucking leather-thinned cords under one arm let dùndún virtuosos mimic the three tones of Yoruba proverbs, greeting nobles and chronicling clan lineages.",
        dossierSlug: "benin-west-africa-1515",
        citations: ["wpLuteOud"],
        arcToNext: {
          id: "trail-drum-3",
          kind: "craft",
          lenses: ["craft"],
          toName: "Kyoto, Japan",
          toCoords: [135.7681, 35.0116],
          yearSpan: [1600, 1650],
          label: "Hollowed Zelkova Theater Drums",
          summary:
            "Japanese drum makers carved centuries-old zelkova trunks for Noh and kabuki acoustic resonance.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Kyoto, Japan",
        coords: [135.7681, 35.0116],
        year: 1650,
        eraLabel: "Taiko Zelkova Craft",
        headline:
          "Shrine and kabuki drum builders hollowed seasoned zelkova logs stretched over wet cowhide",
        detail:
          "Interior chisel grooves inside solid taiko shells tuned overtones carefully before artisans tacked tensioned leather heads with heavy iron studs.",
        dossierSlug: "heian-kyoto-1008",
        citations: ["wpLuteOud"],
        arcToNext: {
          id: "trail-drum-4",
          kind: "craft",
          lenses: ["voices", "peoples"],
          toName: "Port of Spain, Trinidad",
          toCoords: [-61.5167, 10.6667],
          yearSpan: [1650, 1938],
          label: "Repurposing Oil Barrels After Colonial Bans",
          summary:
            "Facing prohibitions on wooden hide drums and bamboo ensembles, Trinidadian tuners hammered pitched notes into steel oil drums.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Port of Spain, Trinidad",
        coords: [-61.5167, 10.6667],
        year: 1938,
        eraLabel: "Invention of the Steelpan",
        headline:
          "Musicians sank, dimpled, and fire-tempered discarded oil drums into chromatic acoustic steelpans",
        detail:
          "Starting from dented biscuit tins and paint cans after British authorities banned skin drums and tamboo-bamboo sticks, Port of Spain builders created the twentieth century's rare new acoustic instrument.",
        dossierSlug: "haiti-atlantic-1791",
        citations: ["wpLuteOud"],
      },
    ],
  },
  {
    slug: "tin-and-bronze-alloy",
    title: "The Alloy of Tin & Copper: Kestel Mines to Uluburun & Zeng Bells",
    everydayItem: "Tin & Bronze",
    hook: "Why making a bronze chisel required trading tiny rare deposits of tin thousands of miles across mountains and sunken ships.",
    accentColor: "#0F766E",
    theme: "craft-music-games",
    lenses: ["routes", "craft"],
    yearSpan: [-2600, 1750],
    summary:
      "Copper lies widespread across continents, yet cassiterite tin hides in a handful of granite veins and riverbeds—forcing Bronze Age kingdoms to build Eurasia's earliest transcontinental resource corridors.",
    stops: [
      {
        placeName: "Niğde (Kestel), Anatolia",
        coords: [34.6792, 37.9667],
        year: -2600,
        eraLabel: "Anatolian Tin Galleries",
        headline:
          "Early Bronze Age underground miners worked narrow Taurus cassiterite veins using fire-setting and stone hammers",
        detail:
          "Tunneling barely child-wide shafts at Kestel while processing ore in Göltepe stone crucibles supplied highland alloy smiths before overland trade boomed.",
        dossierSlug: "dilmun-magan-gulf-2100bce",
        citations: ["wpWootzSteel"],
        arcToNext: {
          id: "trail-tin-1",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Gonur Tepe, Margiana",
          toCoords: [62.0375, 38.2133],
          yearSpan: [-2600, -2000],
          label: "Zarafshan Tin Reaches Oxus Citadels",
          summary:
            "Central Asian miners extracted alluvial and hard-rock tin moving southwest toward Iran and Iraq.",
          citations: ["wpWootzSteel"],
        },
      },
      {
        placeName: "Gonur Tepe, Turkmenistan",
        coords: [62.0375, 38.2133],
        year: -2000,
        eraLabel: "Oxus Tin & Copper Foundry",
        headline:
          "Murghab oasis smiths alloyed Zarafshan tin into ceremonial bronze axes and compartmented seals",
        detail:
          "Positioned between northern steppe tin miners and Elamite markets, Margiana foundries anchored a continent-spanning bronze exchange.",
        dossierSlug: "bmac-gonur-oxus-2000bce",
        citations: ["wpWootzSteel"],
        arcToNext: {
          id: "trail-tin-2",
          kind: "trade",
          lenses: ["routes"],
          toName: "Uluburun, Mediterranean Sea",
          toCoords: [29.6858, 36.1286],
          yearSpan: [-2000, -1320],
          label: "Exact 10:1 Cargo Ratio on One Shipwreck",
          summary:
            "A Late Bronze Age vessel went down off Lycia carrying ten tons of copper to one ton of pure tin.",
          citations: ["wpSpiceTrade"],
        },
      },
      {
        placeName: "Uluburun, Lycian Coast",
        coords: [29.6858, 36.1286],
        year: -1320,
        eraLabel: "Ten Tons Copper, One Ton Tin",
        headline:
          "Sunken royal cargo carried oxhide copper ingots and tin bars in exact ten-to-one bronze ratio",
        detail:
          "Alongside Baltic amber, Nubian ebony, and Canaanite terebinth resin, divers raised enough raw tin and copper from one ship to arm a whole kingdom.",
        dossierSlug: "hatshepsut-punt-1470bce",
        citations: ["wpSpiceTrade"],
        arcToNext: {
          id: "trail-tin-3",
          kind: "craft",
          lenses: ["craft"],
          toName: "Suizhou, Hubei China",
          toCoords: [113.3658, 31.7175],
          yearSpan: [-1320, -433],
          label: "Acoustic Dual-Tone Chime Metallurgy",
          summary:
            "Warring States founders tailored tin content precisely so almond-shaped bronze bells sounded two clean pitches.",
          citations: ["wpWootzSteel"],
        },
      },
      {
        placeName: "Suizhou, Hubei",
        coords: [113.3658, 31.7175],
        year: -433,
        eraLabel: "Marquis Yi's 65-Bell Chime",
        headline:
          "Foundries cast two and a half tons of high-tin bronze bells tuned to sound two distinct notes each",
        detail:
          "Almond-sectioned bianzhong bells controlled crystalline bronze hardness cleanly—ringing one harmonic when struck dead center and a third higher on the shoulder.",
        dossierSlug: "zhou-iron-chariots-650bce",
        citations: ["wpWootzSteel"],
        arcToNext: {
          id: "trail-tin-4",
          kind: "trade",
          lenses: ["routes", "peoples"],
          toName: "Bangka Island, Sumatra",
          toCoords: [106.0, -2.25],
          yearSpan: [-433, 1750],
          label: "Hakka Kongsi Alluvial Tin Republics",
          summary:
            "Cooperative migrant mining societies sluiced Bangka's tin sands for Qing pewter, tea canisters, and Dutch spice fleets.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Bangka Island, Indonesia",
        coords: [106.0, -2.25],
        year: 1750,
        eraLabel: "Congsi Alluvial Tin Mining",
        headline:
          "Hakka kongsi miner cooperatives worked flooded Sumatran tin gravels supplying Asian pewter and cannon",
        detail:
          "Using Chinese chain-pumps and wooden sluices under Palembang sultanate contracts, island diggers turned Bangka into Asia's premier tin supplier.",
        dossierSlug: "srivijaya-chola-1025",
        citations: ["wpSpices"],
      },
    ],
  },
  {
    slug: "candle-tallow-and-kerosene",
    title: "Pushing Back Night: Wax Worms, Sperm Whales & Kerosene Lamps",
    everydayItem: "Candles & Lamps",
    hook: "How Chinese insect wax, Nantucket whale hunts, and Galician distilled crude reshaped work, reading, and hospital surgery after dusk.",
    accentColor: "#D97706",
    theme: "science-medicine",
    lenses: ["craft", "routes"],
    yearSpan: [-500, 1853],
    summary:
      "Smoky fat rushlights kept human nights dim and coughing until specialized wax harvesters, ocean-going whalers, and Carpathian chemists engineered cleaner, brighter portable flames.",
    stops: [
      {
        placeName: "Tarquinia, Etruria",
        coords: [11.7561, 42.2492],
        year: -500,
        eraLabel: "Beeswax Tapers & Tallow",
        headline:
          "Etruscan painted tombs depict dipped rush wicks and coiled beeswax tapers lighting nocturnal banquets",
        detail:
          "Unlike costly olive oil lamps, Mediterranean flax-core candles dipped repeatedly in animal tallow or sweet beeswax turned winter evenings indoors functional.",
        dossierSlug: "carthage-etruria-iberians-500bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-can-1",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Hangzhou, Southern Song China",
          toCoords: [120.1675, 30.25],
          yearSpan: [-500, 1180],
          label: "Smokeless White Insect Wax & Tallow Tree",
          summary:
            "Song wax farmers cultivated scale-insect secretions and vegetable tree tallow for bright temple candles.",
          citations: ["wpBotanicalGarden"],
        },
      },
      {
        placeName: "Hangzhou, China",
        coords: [120.1675, 30.25],
        year: 1180,
        eraLabel: "Song White Insect-Wax Candles",
        headline:
          "Song artisans farmed tree-scale white wax (bai-la) and tallow-tree seeds to pour drip-free bright candles",
        detail:
          "High-melting white wax coats cured smoky tallow cores so Hangzhou shopkeepers and night scholars could trim clean wicks without stinging soot.",
        dossierSlug: "hangzhou-song-printing-1200",
        citations: ["wpBotanicalGarden"],
        arcToNext: {
          id: "trail-can-2",
          kind: "trade",
          lenses: ["routes"],
          toName: "Nantucket, Massachusetts",
          toCoords: [-70.0994, 41.2828],
          yearSpan: [1180, 1760],
          label: "Global Ocean Hunts for Spermaceti Lumens",
          summary:
            "Purified head-oil from sperm whales burned so steadily that Britain defined the standard 'candlepower' from it.",
          citations: ["wpSpiceTrade"],
        },
      },
      {
        placeName: "Nantucket, North Atlantic",
        coords: [-70.0994, 41.2828],
        year: 1760,
        eraLabel: "Spermaceti Standard Candles",
        headline:
          "Atlantic whalers skimmed crystalline spermaceti oil to cast bright odorless candles for lighthouses and desks",
        detail:
          "Pressing chilled wax inside multi-year ships financed global New England voyages while giving opticians their exact photometric candlepower benchmark.",
        dossierSlug: "tahlequah-cherokee-press-1828",
        citations: ["wpSpiceTrade"],
        arcToNext: {
          id: "trail-can-3",
          kind: "science",
          lenses: ["craft"],
          toName: "Lviv, Galicia",
          toCoords: [24.0322, 49.8425],
          yearSpan: [1760, 1853],
          label: "Fractional Distillation of Kerosene",
          summary:
            "Pharmacist Ignacy Łukasiewicz refined safe clear petroleum lamp fuel for emergency hospital surgery.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Lviv, Galicia (Ukraine)",
        coords: [24.0322, 49.8425],
        year: 1853,
        eraLabel: "Safe Kerosene Hospital Lamp",
        headline:
          "Chemist Ignacy Łukasiewicz distilled Carpathian crude oil into clean kerosene for night surgery",
        detail:
          "Using sheet-tin baffles and tall glass chimneys after removing explosive light fractions, Łukasiewicz's July 1853 hospital lamp lit emergency operations without exploding.",
        dossierSlug: "darwin-pasteur-science-1859",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "honey-bee-and-mead",
    title: "From Sacred Combs to Removable Frames: Honey & Mead",
    everydayItem: "Honey & Beekeeping",
    hook: "How floating Nile clay cylinders, stingless Maya log hives, Ethiopian tej, and 'bee-space' carpentry sweetened world tables.",
    accentColor: "#CA8A04",
    theme: "kitchen-crops",
    lenses: ["beliefs", "craft", "routes"],
    yearSpan: [-3400, 1852],
    summary:
      "Before refined sugarcane plantations exploded across empires, honey was the planet's supreme sweetening agent, wound antiseptic, ritual libation, and source of smokeless wax.",
    stops: [
      {
        placeName: "Kültepe & Anatolian Highlands",
        coords: [32.8281, 37.6667],
        year: -3400,
        eraLabel: "Anatolian Honeycomb Shrines",
        headline:
          "Central Anatolian settlements maintained ancestral woven mud hives and sacred honeycomb plaster motifs",
        detail:
          "Carrying forward millennia of rock-wall foraging and bee veneration, Bronze Age Anatolian law codes soon fixed steep silver fines for anyone stealing an occupied swarm.",
        dossierSlug: "dilmun-magan-gulf-2100bce",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-bee-1",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Thebes, Nile Valley",
          toCoords: [32.6103, 25.7206],
          yearSpan: [-3400, -1400],
          label: "Floating Mud-Cylinder Bee Barges",
          summary:
            "Egyptian apiarists drifted stacked mud hives north down the Nile to track unfolding clover blossoms.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Thebes, Egypt",
        coords: [32.6103, 25.7206],
        year: -1400,
        eraLabel: "Migratory Nile River Hives",
        headline:
          "Egyptian beekeepers rafted mud-cylinder hives downstream to follow spring clover and lotus blooms",
        detail:
          "Sinking carefully measured marks along boat gunwales let owners read when heavy full honeycombs signaled a return sail home—harvested with calm incense smoke.",
        dossierSlug: "hatshepsut-punt-1470bce",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-bee-2",
          kind: "pilgrimage",
          lenses: ["beliefs", "craft"],
          toName: "Cobá, Yucatán",
          toCoords: [-87.7251, 20.4898],
          yearSpan: [-1400, 800],
          label: "Stingless Melipona Log Apiaries",
          summary:
            "Maya keepers hollowed sacred wooden jobones for native stingless bees pollinating forest orchards.",
          citations: ["wpChinampa"],
        },
      },
      {
        placeName: "Cobá, Yucatán",
        coords: [-87.7251, 20.4898],
        year: 800,
        eraLabel: "Sacred Melipona Jobones",
        headline:
          "Maya beekeepers tended hollowed log hives of stingless Melipona bees for medicinal dark honey",
        detail:
          "Protected beneath thatched garden shelters sacred to diving bee deities, domesticated Xunan Kab hives paid honey-pot tribute across Classic lowland cities.",
        dossierSlug: "palenque-maya-science-680",
        citations: ["wpChinampa"],
        arcToNext: {
          id: "trail-bee-3",
          kind: "craft",
          lenses: ["peoples", "craft"],
          toName: "Lalibela, Ethiopia",
          toCoords: [39.0462, 12.0356],
          yearSpan: [800, 1250],
          label: "Gesho-Spiced Tej Mead Culture",
          summary:
            "Highland Ethiopian households brewed amber mountain wildflower honey with bitter gesho leaves into tej.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Lalibela, Ethiopia",
        coords: [39.0462, 12.0356],
        year: 1250,
        eraLabel: "Ethiopian Tej & Flask Guilds",
        headline:
          "Ethiopian highlanders fermented wildflower blossom honey with bitter gesho twigs into royal tej mead",
        detail:
          "Poured exclusively in long-necked round berele glass flasks to keep bees and sediment settled, tej bound monastic feasts, diplomacy, and highland farmers.",
        dossierSlug: "lalibela-zagwe-ethiopia-1200",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-bee-4",
          kind: "science",
          lenses: ["craft"],
          toName: "Oxford, Ohio",
          toCoords: [-84.7467, 39.5075],
          yearSpan: [1250, 1852],
          label: "Measuring Exact 3/8-Inch Bee Space",
          summary:
            "L. L. Langstroth observed exact natural comb spacing to hang removable wooden frames without crushing colonies.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Oxford, Ohio",
        coords: [-84.7467, 39.5075],
        year: 1852,
        eraLabel: "Removable-Frame Hive Revolution",
        headline:
          "Pastor L. L. Langstroth discovered 'bee space' gaps that allowed lifting clean combs without destroying hives",
        detail:
          "Leaving an exact three-eighths-inch corridor halted bees from gluing frames shut with propolis—sparing millions of colonies previously suffocated at harvest.",
        dossierSlug: "darwin-pasteur-science-1859",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "marble-granite-and-quarry",
    title: "Stone by Hand: Aswan Granite, Pentelic Marble, Zimbabwe & Makrana",
    everydayItem: "Quarried Stone",
    hook: "How ancient quarrymen split multi-hundred-ton rock using fire, water-swelled wood wedges, and iron chisels without explosives.",
    accentColor: "#475569",
    theme: "craft-music-games",
    lenses: ["craft", "routes"],
    yearSpan: [-1470, 1632],
    summary:
      "Extracting clean blocks from living mountain bedrock required reading microscopic cleavage planes, pounding granite millimeter by millimeter with stone balls, and building stone slipways.",
    stops: [
      {
        placeName: "Aswan, Egypt",
        coords: [32.8997, 24.0889],
        year: -1470,
        eraLabel: "Dolerite Granite Trenches",
        headline:
          "Quarry teams pounded millimeter trenches through pink granite using hand-held balls of harder green dolerite",
        detail:
          "The 1,168-ton Unfinished Obelisk still wedged in Aswan bedrock reveals how charred test-fires, soaked timber wedges, and rhythmic stone-bashing cut massive shafts.",
        dossierSlug: "hatshepsut-punt-1470bce",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-stone-1",
          kind: "craft",
          lenses: ["craft"],
          toName: "Mount Pentelicus, Attica",
          toCoords: [23.8825, 38.0814],
          yearSpan: [-1470, -440],
          label: "Gravity Sledways for Parthenon Marble",
          summary:
            "Athenian masons lowered crisp white iron-flecked Pentelic marble down paved mountain ramps.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Mount Pentelicus, Greece",
        coords: [23.8825, 38.0814],
        year: -440,
        eraLabel: "Pentelic Acropolis Slipways",
        headline:
          "Rope-braked timber sledges eased bright Pentelic marble blocks down mountain stone tracks to Athens",
        detail:
          "Iron-flecked white marble warmed naturally golden over decades in Attic sun while postholes beside steep ramps show how counterweighted capstans checked descents.",
        dossierSlug: "athens-persia-480bce",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-stone-2",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Carrara / Luni, Italy",
          toCoords: [10.1, 44.0833],
          yearSpan: [-440, 100],
          label: "Mediterranean Sea-Barge Marble Network",
          summary:
            "Roman Luni quarries shipped numbered white marble columns and tubs along Mediterranean ports.",
          citations: ["wpSpiceTrade"],
        },
      },
      {
        placeName: "Carrara, Italy",
        coords: [10.1, 44.0833],
        year: 100,
        eraLabel: "Luni Imperial Quarries",
        headline:
          "Roman Apuan quarries fed imperial Rome by ox-sledge and sea barge with luminous white marble",
        detail:
          "Tracked down steep rocky gullies by lizzatura sled teams, Luni stone filled Trajan's Forum and provincial baths long before Michelangelo walked the ridges.",
        entitySlug: "rome-mint",
        citations: ["wpSpiceTrade"],
        arcToNext: {
          id: "trail-stone-3",
          kind: "craft",
          lenses: ["craft", "peoples"],
          toName: "Great Zimbabwe",
          toCoords: [30.9333, -20.2667],
          yearSpan: [100, 1300],
          label: "Fire-Heated Granite Exfoliation",
          summary:
            "Karanga builders crack-split smooth natural granite sheets using controlled hearth fires and water.",
          citations: ["wpKilwaZimbabwe"],
        },
      },
      {
        placeName: "Great Zimbabwe, Zimbabwe",
        coords: [30.9333, -20.2667],
        year: 1300,
        eraLabel: "Dry-Stone Granite Exfoliation",
        headline:
          "Masons split weathered granite domes by heating rock faces with fire and knapped dry blocks without mortar",
        detail:
          "Trapped cooling slabs peeled naturally in flat bricks that Karanga masons tapered eleven meters high across Great Zimbabwe's chevron-patterned enclosures.",
        entitySlug: "great-zimbabwe",
        citations: ["wpKilwaZimbabwe"],
        arcToNext: {
          id: "trail-stone-4",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Makrana, Rajasthan",
          toCoords: [74.7261, 27.0378],
          yearSpan: [1300, 1632],
          label: "Overland Ox-Carts of Makrana Marble",
          summary:
            "Rajasthani quarries hauled non-yellowing translucent white marble three hundred miles east to Agra.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Makrana, India",
        coords: [74.7261, 27.0378],
        year: 1632,
        eraLabel: "Translucent Agra Marble",
        headline:
          "Deep desert Makrana beds yielded high-calcium non-staining white marble hauled by ox-train to Agra",
        detail:
          "Requiring hundreds of heavy multi-ox carts along Rajasthan tracks, Makrana stone was dense enough to accept razor-thin jasper and lapis botanical inlays.",
        dossierSlug: "deccan-surat-1665",
        citations: ["wpArchDome"],
      },
    ],
  },
  {
    slug: "tattoo-henna-and-kohl",
    title: "Pigment on Skin: Ötzi Charcoal, Pazyryk Stags, Kohl & Tatau",
    everydayItem: "Body Art & Pigments",
    hook: "Why humanity painted, inked, and healed skin using soot punctures, lead eye-glare blockers, henna pastes, and Samoan bone combs.",
    accentColor: "#7C3AED",
    theme: "craft-music-games",
    lenses: ["beliefs", "peoples", "craft"],
    yearSpan: [-3250, 1700],
    summary:
      "Skin served as medicine chart, eye-protection sunblock, legal clan archive, and wedding amulet—carried across frozen mountains, desert dunes, and Polynesian ocean crossings.",
    stops: [
      {
        placeName: "Similaun (Ötztal Alps)",
        coords: [10.8806, 46.7636],
        year: -3250,
        eraLabel: "Copper Age Medical Tattoos",
        headline:
          "Sixty-one charcoal-rubbed puncture tattoos cluster cleanly over arthritic ankle, knee, and spine joints",
        detail:
          "Rather than decorative pictures, the Alpine glacier body carries soot-filled incisions directly above degenerated bone joints—an early acupuncture-like pain relief.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-tat-1",
          kind: "craft",
          lenses: ["craft", "beliefs"],
          toName: "Deir el-Medina, Egypt",
          toCoords: [32.6014, 25.7283],
          yearSpan: [-3250, -1250],
          label: "Galena Eye-Kohl Anti-Bacterial Cosmetics",
          summary:
            "Tomb-builders ground crushed lead-sulfide galena that stimulated nitric oxide eye defense against Nile glare.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Deir el-Medina, Egypt",
        coords: [32.6014, 25.7283],
        year: -1250,
        eraLabel: "Galena Kohl & Sacred Skin",
        headline:
          "Egyptian tomb artisans ground mineral lead-sulfide kohl to cut desert glare and prevent eye infections",
        detail:
          "Chemical analysis of surviving kohl pots revealed synthesized lead-chloride salts added deliberately to boost ocular immune defenses alongside women's protective throat tattoos.",
        dossierSlug: "bronze-age-collapse-1177bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-tat-2",
          kind: "craft",
          lenses: ["craft", "peoples"],
          toName: "Pazyryk, Altai",
          toCoords: [88.153, 49.579],
          yearSpan: [-1250, -400],
          label: "Permafrost Iron-Age Animal Style Ink",
          summary:
            "Steppe men and women wore sweeping horned stags and mythical griffins inked in stitched soot dots.",
          citations: ["wpNokCulture"],
        },
      },
      {
        placeName: "Pazyryk, Altai Mountains",
        coords: [88.153, 49.579],
        year: -400,
        eraLabel: "Frozen Scythian Tattoos",
        headline:
          "Frozen Altai burial ice kept crisp soot tattoos of twisting stags and snow leopards across shoulders",
        detail:
          "Microscopic inspection revealed multiple needle techniques—coarse punctures and fine delicate shading applied years apart as elders accumulated warrior and clan emblems.",
        dossierSlug: "pazyryk-scythian-steppe-350bce",
        citations: ["wpNokCulture"],
        arcToNext: {
          id: "trail-tat-3",
          kind: "trade",
          lenses: ["routes", "peoples"],
          toName: "Jodhpur, Marwar India",
          toCoords: [73.0278, 26.2944],
          yearSpan: [-400, 1500],
          label: "Desert Henna Cooling Leaves",
          summary:
            "Arid Thar farmers dried Lawsonia leaves into cooling medicinal dye traded across Arabian and Persian ports.",
          citations: ["wpBotanicalGarden"],
        },
      },
      {
        placeName: "Jodhpur, India",
        coords: [73.0278, 26.2944],
        year: 1500,
        eraLabel: "Thar Desert Henna Trade",
        headline:
          "Semi-arid Rajasthan henna fields supplied cooling mehndi hand paste from Marwar weddings to Ottoman hamams",
        detail:
          "Dry desert soils concentrated lawsone pigment naturally inside Lawsonia shrubs, cooling sun-baked palms and decorating brides and festival horses across the Indian Ocean.",
        dossierSlug: "gujarat-indigo-dyevats-1630",
        citations: ["wpBotanicalGarden"],
        arcToNext: {
          id: "trail-tat-4",
          kind: "craft",
          lenses: ["beliefs", "peoples"],
          toName: "Upolu, Samoa",
          toCoords: [-171.75, -13.9167],
          yearSpan: [1500, 1700],
          label: "Oceanic Bone-Comb Tatau Traditions",
          summary:
            "Master tufuga ta tatau kept dense geometric pe'a and women's malu rites unbroken across island chiefdoms.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Upolu, Samoa",
        coords: [-171.75, -13.9167],
        year: 1700,
        eraLabel: "Living Tufuga Tatau Guild",
        headline:
          "Samoan master inkers tapped boar-tusk combs dipped in candlenut soot across uninterrupted ceremonies",
        detail:
          "Passing down strict sacred apprenticeship chants, guild artists preserved dense thigh-to-knee pe'a and lacy women's malu despite nineteenth-century missionary crackdowns.",
        dossierSlug: "polynesia-wayfinding-900",
        citations: ["wpLuteOud"],
      },
    ],
  },
  {
    slug: "shoe-sandal-to-sneaker",
    title: "On Your Feet: Areni Cowhide, Vindolanda Boots, Geta & Rubber",
    everydayItem: "Footwear",
    hook: "How ancient laced leather hides, iron-hobnailed Roman soles, Japanese wooden rain clogs, and vulcanized rubber transformed walking.",
    accentColor: "#059669",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "peoples"],
    yearSpan: [-3400, 1839],
    summary:
      "Humans stuffed wet grass into single laced cowhides to cross mountain passes, hammered iron tacks against road gravel, walked above mud on carved clogs, and baked sulfuric jungle latex into durable soles.",
    stops: [
      {
        placeName: "Areni-1 Cave, Armenia",
        coords: [44.5142, 40.1787],
        year: -3400,
        eraLabel: "Oldest Preserved Leather Shoe",
        headline:
          "Dry cave sheep dung kept a grass-stuffed single-piece laced cowhide moccasin intact since 3400 BCE",
        detail:
          "Shaped to a specific right foot out of vegetable-tanned cattle hide and laced neatly through eyelet slits along heel and toe, it mirrors rural mountain opanci worn millennia later.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-shoe-1",
          kind: "trade",
          lenses: ["craft", "routes"],
          toName: "Vindolanda, Hadrian's Wall",
          toCoords: [-2.3608, 54.9911],
          yearSpan: [-3400, 100],
          label: "Hobnailed Army & Nursery Slippers",
          summary:
            "Waterlogged forts along northern Britain preserve over four thousand personalized Roman boots and baby shoes.",
          citations: ["wpQuarantine"],
        },
      },
      {
        placeName: "Vindolanda, Britain",
        coords: [-2.3608, 54.9911],
        year: 100,
        eraLabel: "Four Thousand Mud-Preserved Shoes",
        headline:
          "Anaerobic British fort ditches sealed hobnailed military caligae, bath clogs, and officers' wives' slippers",
        detail:
          "Every leather insole holds faint toe impressions of real soldiers, enslaved workers, and infants living along a cold Roman frontier post.",
        dossierSlug: "rome-kushan-han-150",
        citations: ["wpQuarantine"],
        arcToNext: {
          id: "trail-shoe-2",
          kind: "craft",
          lenses: ["craft", "peoples"],
          toName: "Kyoto, Japan",
          toCoords: [135.7681, 35.0116],
          yearSpan: [100, 1600],
          label: "Split-Toe Tabi & Paulownia Geta",
          summary:
            "Japanese walkers kept dry on wet lanes using raised wooden geta platforms paired with split-toe cloth tabi.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Kyoto, Japan",
        coords: [135.7681, 35.0116],
        year: 1600,
        eraLabel: "Tabi Socks & Rain Geta",
        headline:
          "Elevated paulownia geta clogs and braided straw waraji carried travelers over cobbled mud roads",
        detail:
          "Paired with stitched cotton split-toe tabi socks, cheap disposable straw sandals carried Edo couriers while sturdy twin-toothed clogs clattered cleanly over puddles.",
        dossierSlug: "hirado-ayutthaya-1615",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-shoe-3",
          kind: "science",
          lenses: ["routes", "craft"],
          toName: "Woburn, Massachusetts",
          toCoords: [-71.1528, 42.4792],
          yearSpan: [1600, 1839],
          label: "Sulfur Vulcanization of Indigenous Rubber",
          summary:
            "Building on Amazonian rubber tapping, Goodyear cooked raw latex with sulfur into tough elastic soles.",
          citations: ["wpNaturalRubber"],
        },
      },
      {
        placeName: "Woburn, Massachusetts",
        coords: [-71.1528, 42.4792],
        year: 1839,
        eraLabel: "Sulfur-Cured Rubber Soles",
        headline:
          "Heating Amazonian latex with sulfur cured brittle winter shoes into springy weatherproof soles",
        detail:
          "Solving how native Mesoamerican rubber previously melted in summer heat and cracked in frost, vulcanization launched rubber overshoes and athletic canvas sneakers worldwide.",
        entitySlug: "mesoamerican-ballgame",
        citations: ["wpNaturalRubber"],
      },
    ],
  },
];

/** Thirteen net-new Everyday Origin Trails added in Phase 6B (55 -> 68). */
export function buildP6OriginTrails(): OriginTrail[] {
  return P6_TRAIL_SPECS.map(buildBraidedTrail);
}

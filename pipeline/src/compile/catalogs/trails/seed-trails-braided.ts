import type {
  ArcKind,
  Coords,
  MapLens,
  OriginTrail,
  OriginTrailTheme,
  Year,
} from "@palimpsest/schema";
import { type COMMON_SOURCES, collectSources } from "../../seed-sources.ts";

type SourceId = keyof typeof COMMON_SOURCES;

interface BraidedStopSpec {
  placeName: string;
  coords: Coords;
  year: Year;
  eraLabel: string;
  headline: string;
  detail: string;
  dossierSlug?: string;
  entitySlug?: string;
  citations: readonly [SourceId, ...SourceId[]];
  arcToNext?: {
    id: string;
    kind: ArcKind;
    lenses: readonly [MapLens, ...MapLens[]];
    toName: string;
    toCoords: Coords;
    yearSpan: readonly [Year, Year];
    label: string;
    summary: string;
    citations: readonly [SourceId, ...SourceId[]];
  };
}

export interface BraidedTrailSpec {
  slug: string;
  title: string;
  everydayItem: string;
  hook: string;
  accentColor: string;
  theme: OriginTrailTheme;
  lenses: readonly [MapLens, ...MapLens[]];
  yearSpan: readonly [Year, Year];
  summary: string;
  stops: readonly [BraidedStopSpec, BraidedStopSpec, BraidedStopSpec, ...BraidedStopSpec[]];
}

export function buildBraidedTrail(spec: BraidedTrailSpec): OriginTrail {
  const usedIds = new Set<SourceId>();
  const stops = spec.stops.map((stop, idx) => {
    for (const id of stop.citations) usedIds.add(id);
    if (stop.arcToNext) {
      for (const id of stop.arcToNext.citations) usedIds.add(id);
    }
    return {
      step: idx + 1,
      placeName: stop.placeName,
      coords: stop.coords,
      year: stop.year,
      eraLabel: stop.eraLabel,
      headline: stop.headline,
      detail: stop.detail,
      ...(stop.dossierSlug ? { dossierSlug: stop.dossierSlug } : {}),
      ...(stop.entitySlug ? { entitySlug: stop.entitySlug } : {}),
      ...(stop.arcToNext
        ? {
            arcToNext: {
              id: stop.arcToNext.id,
              kind: stop.arcToNext.kind,
              lenses: [...stop.arcToNext.lenses],
              from: { name: stop.placeName, coords: stop.coords },
              to: { name: stop.arcToNext.toName, coords: stop.arcToNext.toCoords },
              yearSpan: [stop.arcToNext.yearSpan[0], stop.arcToNext.yearSpan[1]] as [Year, Year],
              label: stop.arcToNext.label,
              summary: stop.arcToNext.summary,
              citations: [...stop.arcToNext.citations],
            },
          }
        : {}),
      citations: [...stop.citations],
    };
  });
  return {
    schemaVersion: 1,
    slug: spec.slug,
    title: spec.title,
    everydayItem: spec.everydayItem,
    hook: spec.hook,
    accentColor: spec.accentColor,
    theme: spec.theme,
    lenses: [...spec.lenses],
    yearSpan: [spec.yearSpan[0], spec.yearSpan[1]],
    summary: spec.summary,
    stops,
    sources: collectSources([...usedIds]),
  };
}

const BRAIDED_TRAIL_SPECS: readonly BraidedTrailSpec[] = [
  {
    slug: "tea-cup-empire",
    title: "Your Cup of Tea: Forest Leaf to Caravan & Colonial Estate",
    everydayItem: "Your Cup of Tea",
    hook: "How a Yunnan mountain camellia moved from Han medicine and Tibetan caravan bricks to Japanese tea rooms and Assam hillside estates.",
    accentColor: "#147D64",
    theme: "kitchen-crops",
    lenses: ["routes", "craft", "voices"],
    yearSpan: [-150, 1857],
    summary:
      "Tea began as a forest leaf chewed or boiled in southwest China and upper Burma. Across two millennia it became an empire's tax commodity, an exchange currency for steppe horses, a Zen liturgy, and the geopolitical spark behind smuggling and plantations.",
    stops: [
      {
        placeName: "Pu'er & Sichuan Foothills",
        coords: [100.97, 22.78],
        year: -150,
        eraLabel: "Forest Leaf & Medicinal Brew",
        headline:
          "Yunnan and Sichuan communities domesticated Camellia sinensis and pressed leaves for long-distance storage",
        detail:
          "Western Han tomb finds and Sichuan purchase contracts show brewed tea spreading from southwest mountain valleys into urban households along the Yangtze long before brick caravans crossed Tibet.",
        dossierSlug: "changan-silk-road-126bce",
        citations: ["wpTeaTrade"],
        arcToNext: {
          id: "trail-tea-1",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Chang'an (Xi'an)",
          toCoords: [108.94, 34.26],
          yearSpan: [-150, 780],
          label: "Tea-Horse Road & Imperial Treatise",
          summary:
            "Caravans carried fermented tea bricks northwest to buy cavalry horses while Lu Yu codified boiling water and stoneware craft.",
          citations: ["wpTeaTrade", "wpChangan"],
        },
      },
      {
        placeName: "Chang'an & Tang Market",
        coords: [108.94, 34.26],
        year: 780,
        eraLabel: "Lu Yu's Classic of Tea",
        headline:
          "Tang kilns, poetry, and Tibetan border posts turned roasted tea bricks into daily tax and diplomacy",
        detail:
          "Lu Yu's Chajing systematized spring water, bamboo whisks, and celadon bowls in 760–780 while Tea-Horse bureaus traded Sichuan leaf bricks across Lhasa and the Silk Road.",
        dossierSlug: "changan-sogdiana-750",
        entitySlug: "changan",
        citations: ["wpTeaTrade", "wpChangan"],
        arcToNext: {
          id: "trail-tea-2",
          kind: "pilgrimage",
          lenses: ["beliefs", "craft"],
          toName: "Uji & Kyoto, Japan",
          toCoords: [135.77, 35.01],
          yearSpan: [780, 1215],
          label: "Monastic Seeds Across the East China Sea",
          summary:
            "Monk-scholars such as Saicho and Eisai carried camellia seeds and whisked powdered tea craft into Uji monastery slopes.",
          citations: ["wpTeaTrade"],
        },
      },
      {
        placeName: "Uji & Hirado Anchorage",
        coords: [135.8, 34.88],
        year: 1615,
        eraLabel: "Wabi-cha & Dutch Crates",
        headline:
          "Whisked shade-grown matcha evolved in Japan just as Dutch crates introduced green leaf to Europe",
        detail:
          "Japanese chakai tea gatherings turned ceramic imperfections into aesthetics while Dutch ships carried their first chests of camellia leaf westward from East Asian ports.",
        dossierSlug: "hirado-ayutthaya-1615",
        citations: ["wpTeaTrade"],
        arcToNext: {
          id: "trail-tea-3",
          kind: "crop",
          lenses: ["routes", "shocks"],
          toName: "Assam, Darjeeling & Calcutta",
          toCoords: [88.36, 22.57],
          yearSpan: [1780, 1857],
          label: "Wild Assam Cultivars & Smuggled Cuttings",
          summary:
            "Finding indigenous Assamese tea trees and smuggling seeds from Wuyi broke Qing monopolies and re-engineered global tastes toward black milk tea.",
          citations: ["wpTeaTrade"],
        },
      },
      {
        placeName: "Assam, Darjeeling & Calcutta",
        coords: [88.26, 27.04],
        year: 1857,
        eraLabel: "Indentured Gardens & Mass Mug",
        headline:
          "Plantation estates worked by displaced Adivasi and Nepali laborers made black tea a cheap industrial staple",
        detail:
          "Combining Singpho indigenous Assam tea varieties with Wuyi roasting techniques turned South Asia into a global supplier for British mill workers and Indian roadside stalls alike.",
        dossierSlug: "bengal-cosmopolis-1913",
        citations: ["wpTeaTrade"],
      },
    ],
  },
  {
    slug: "rice-monsoon-and-terrace",
    title: "A Bowl of Rice: Terraces, Champa Varieties & Transatlantic Marshes",
    everydayItem: "A Bowl of Rice",
    hook: "How separate rice domestications in the Yangtze Valley and West Africa met fast-ripening Champa strains and enslaved expertise in the Americas.",
    accentColor: "#15803D",
    theme: "kitchen-crops",
    lenses: ["routes", "peoples", "craft"],
    yearSpan: [-3000, 1740],
    summary:
      "Grain biology reveals at least two independent domestications—Oryza sativa in eastern Asia and Oryza glaberrima along the Niger River—later crossed with drought-hardy Champa cultivars and African sluice engineering.",
    stops: [
      {
        placeName: "Hemudu & Lower Yangtze Marshes",
        coords: [121.35, 29.96],
        year: -3000,
        eraLabel: "Paddy Bunds & Granary Stilt Houses",
        headline:
          "Early wet-rice villages built bunded paddies, bone spades, and raised granaries five millennia ago",
        detail:
          "Waterlogged excavations near Hangzhou Bay yielded non-shattering domesticated rice husks alongside wooden dikes that managed tidal freshwater deltas.",
        citations: ["wpRiceHistory"],
        arcToNext: {
          id: "trail-rice-1",
          kind: "crop",
          lenses: ["routes", "peoples"],
          toName: "Champa & Song China",
          toCoords: [114.3, 34.8],
          yearSpan: [900, 1080],
          label: "Fast-Ripening Champa Rice Doubles Yields",
          summary:
            "Sent via diplomatic tribute from central Vietnam, drought-tolerant Champa rice matured in 60–100 days and allowed two harvests across Song terraces.",
          citations: ["wpRiceHistory"],
        },
      },
      {
        placeName: "Kaifeng & Champa Terrace Networks",
        coords: [114.3, 34.8],
        year: 1080,
        eraLabel: "Champa Double-Cropping",
        headline:
          "Fast-ripening Champa rice from Vietnam fed a demographic surge in Song cities and Angkor reservoirs",
        detail:
          "By combining hill-slope terracing with Champa strains distributed by imperial prefectures, farmers harvested both rice and winter wheat in a single calendar year.",
        dossierSlug: "champa-dai-viet-1050",
        entitySlug: "champa-fast-rice",
        citations: ["wpRiceHistory"],
        arcToNext: {
          id: "trail-rice-2",
          kind: "ecology",
          lenses: ["peoples", "craft"],
          toName: "Inland Niger Delta, Mali",
          toCoords: [-4.55, 14.5],
          yearSpan: [1080, 1325],
          label: "Parallel African Rice (Oryza glaberrima)",
          summary:
            "Independently in West Africa, farmers bred flood-recession Oryza glaberrima along Niger bend marshes and coastal mangrove swamps.",
          citations: ["wpRiceHistory", "wpTimbuktu"],
        },
      },
      {
        placeName: "Inland Niger Delta & Upper Guinea",
        coords: [-4.55, 14.5],
        year: 1325,
        eraLabel: "Independent African Domestication",
        headline:
          "Floodplain communities from the Niger Bend to Casamance mastered tidal mangrove diking and sluices",
        detail:
          "Red-skinned Oryza glaberrima thrived in brackish seasonal estuaries where engineers built earthen embankments with hollowed-log trunk gates to flush salt before planting.",
        dossierSlug: "timbuktu-1325",
        citations: ["wpRiceHistory", "wpTimbuktu"],
        arcToNext: {
          id: "trail-rice-3",
          kind: "migration",
          lenses: ["shocks", "peoples", "craft"],
          toName: "Lowcountry Carolinas & Brazil",
          toCoords: [-79.93, 32.78],
          yearSpan: [1690, 1740],
          label: "Stolen Hydraulic Knowledge Across the Atlantic",
          summary:
            "Enslaved West African cultivators were specifically trafficked to Carolina and Maranhao tidal rivers for their dike, sluice, and mortar-hulling mastery.",
          citations: ["wpRiceHistory"],
        },
      },
      {
        placeName: "Charleston Lowcountry Estuaries",
        coords: [-79.93, 32.78],
        year: 1740,
        eraLabel: "Atlantic Tidal Rice",
        headline:
          "African tidal sluice engineering turned subtropical North American marshes into export rice belts",
        detail:
          "Planter wealth depended directly on African hydrological science—matching lunar river tides through wooden trunks to drown weeds without salting the soil.",
        citations: ["wpRiceHistory"],
      },
    ],
  },
  {
    slug: "chocolate-cacao-currency",
    title: "A Bar of Chocolate: Cacao Bean Currency to Swiss & Ghanaian Harvests",
    everydayItem: "A Bar of Chocolate",
    hook: "How a bitter Mesoamerican drink used as small-change money was sweetened with Asian sugar and transplanted to West African family farms.",
    accentColor: "#B45309",
    theme: "kitchen-crops",
    lenses: ["routes", "craft", "shocks"],
    yearSpan: [-1200, 1895],
    summary:
      "Theobroma cacao evolved in the upper Amazon, became fermented frothy ritual drink and marketplace currency across Maya and Mexica towns, and now grows overwhelmingly on West African smallholdings.",
    stops: [
      {
        placeName: "Olmec & Soconusco Groves",
        coords: [-94.04, 17.9],
        year: -1200,
        eraLabel: "Fermented Pod & Ceremonial Foam",
        headline:
          "Ancient jars in Veracruz preserve theobromine residues showing cacao beverages three millennia before sugar",
        detail:
          "Villagers fermented sticky cacao pulp in baskets before roasting nibs and grinding them on basalt metates into an unsweetened, chili-spiced, frothy stimulant.",
        dossierSlug: "san-lorenzo-olmec-1100bce",
        entitySlug: "olmec-colossal-heads",
        citations: ["wpCacaoChocolate"],
        arcToNext: {
          id: "trail-cacao-1",
          kind: "trade",
          lenses: ["routes"],
          toName: "Tenochtitlan (Valley of Mexico)",
          toCoords: [-99.13, 19.43],
          yearSpan: [-1200, 1519],
          label: "Cacao Beans as Daily Marketplace Currency",
          summary:
            "Pocteca long-distance merchants carried Chiapas cacao sacks north where beans bought tomatoes, firewood, and tamales at fixed exchange counts.",
          citations: ["wpCacaoChocolate", "wpTenochtitlan"],
        },
      },
      {
        placeName: "Tlatelolco Market, Tenochtitlan",
        coords: [-99.13, 19.43],
        year: 1519,
        eraLabel: "Bitter Drink & Small Change",
        headline:
          "Imperial tribute lists required tens of millions of cacao beans used simultaneously for drinking and small purchases",
        detail:
          "A single avocado cost a few cacao beans and a turkey hen two hundred; counterfeiters even stuffed hollow cacao shells with mud to cheat market inspectors.",
        dossierSlug: "tenochtitlan-1519",
        citations: ["wpCacaoChocolate", "wpTenochtitlan"],
        arcToNext: {
          id: "trail-cacao-2",
          kind: "crop",
          lenses: ["routes", "craft"],
          toName: "Seville & European Convents",
          toCoords: [-5.98, 37.39],
          yearSpan: [1540, 1650],
          label: "Mesoamerican Cacao Meets Old World Cane & Vanilla",
          summary:
            "Nuns and cooks in Oaxaca and Seville blended Mesoamerican cacao and vanilla with boiled Asian sugarcane, cinnamon, and warm milk.",
          citations: ["wpCacaoChocolate"],
        },
      },
      {
        placeName: "Seville & Vevey Pressing Mills",
        coords: [-5.98, 37.39],
        year: 1875,
        eraLabel: "Hydraulic Press & Solid Bar",
        headline:
          "Dutch alkalizing, cocoa-butter pressing, and condensed Alpine milk transformed a luxury drink into a pocket bar",
        detail:
          "Van Houten's hydraulic press separated fat from powder in 1828, while Rudolphe Lindt's conching and Daniel Peter's milk process created snap-molded bars.",
        citations: ["wpCacaoChocolate"],
        arcToNext: {
          id: "trail-cacao-3",
          kind: "migration",
          lenses: ["routes", "peoples"],
          toName: "Akuapem & Kumasi, Gold Coast",
          toCoords: [-1.62, 6.69],
          yearSpan: [1879, 1895],
          label: "African Smallholders Anchor Global Cocoa",
          summary:
            "Blacksmith Tetteh Quarshie carried pods home from Fernando Po in 1879, sparking Ghana's peasant farm boom that supplied half the world's cocoa.",
          citations: ["wpCacaoChocolate"],
        },
      },
      {
        placeName: "Akuapem Ridge, Ghana",
        coords: [-0.12, 5.95],
        year: 1895,
        eraLabel: "West African Peasant Harvest",
        headline:
          "Migrant Ghanaian and Ivorian farmers turned shade-grown agroforestry into the world's chocolate heartland",
        detail:
          "Unlike European colonial estates, West African family farmers organized land lineages and cooperative transport to grow cacao beneath forest shade across the Guinea belt.",
        dossierSlug: "accra-dakar-independence-1960",
        citations: ["wpCacaoChocolate"],
      },
    ],
  },
  {
    slug: "citrus-orchards-across-seas",
    title: "An Orange on Your Table: Himalayan Foothills to Iberian Courtyards",
    everydayItem: "An Orange",
    hook: "How three wild Asian ancestors—citron, pomelo, and mandarin—crossed into Persian gardens, Mediterranean patios, and Florida groves.",
    accentColor: "#D97706",
    theme: "kitchen-crops",
    lenses: ["routes", "craft", "peoples"],
    yearSpan: [-300, 1870],
    summary:
      "Every orange, lemon, and lime in modern supermarkets is an ancient botanical hybrid bred originally along eastern Himalayan river valleys and carried west through Arab agronomy manuals and Portuguese sailings.",
    stops: [
      {
        placeName: "Assam, Yunnan & Upper Mekong Valleys",
        coords: [94.9, 27.47],
        year: -300,
        eraLabel: "Wild Hybrids of Three Ancestors",
        headline:
          "Gardeners bred sweet oranges and mandarins by crossing wild Himalayan citrons with southern Chinese pomelos",
        detail:
          "Genomic sequencing traces almost all commercial citrus back to ancestral crossbreeding between wild pomelo, mandarin, and citron across Yunnan, Assam, and northern Burma.",
        citations: ["wpCitrusHistory"],
        arcToNext: {
          id: "trail-citrus-1",
          kind: "crop",
          lenses: ["routes", "craft"],
          toName: "Susa & Nishapur Oasis Gardens",
          toCoords: [58.79, 36.21],
          yearSpan: [-300, 950],
          label: "Qanat Irrigation Carries Bitter Orange West",
          summary:
            "Persian and Abbasid agronomists bred bitter oranges (naranj) and lemons inside sunken water-channel orchards called qanat gardens.",
          citations: ["wpCitrusHistory", "wpIsfahan"],
        },
      },
      {
        placeName: "Nishapur & Baghdad Agrarian Manuals",
        coords: [58.79, 36.21],
        year: 950,
        eraLabel: "Islamic Agricultural Revolution",
        headline:
          "Persian-to-Arabic words—naranj and laymun—traveled alongside grafting manuals and perfume stills",
        detail:
          "Summer irrigation via underground qanat canals let citrus fruit survive arid plains, carrying the Sanskrit-derived naranj into Persian, Arabic, Spanish naranja, and English orange.",
        dossierSlug: "samanid-bukhara-950",
        citations: ["wpCitrusHistory", "wpLoanwords"],
        arcToNext: {
          id: "trail-citrus-2",
          kind: "crop",
          lenses: ["beliefs", "routes"],
          toName: "Cordoba & Palermo Courtyards",
          toCoords: [-4.78, 37.88],
          yearSpan: [950, 1050],
          label: "Bitter Orange Trees Fill Andalusi Courtyards",
          summary:
            "Andalusi agronomists like Ibn al-Awwam cataloged citrus grafting, scent-water distillation, and stone irrigation basins in Seville and Cordoba.",
          citations: ["wpCitrusHistory", "wpCordoba"],
        },
      },
      {
        placeName: "Cordoba & Sicily Courtyards",
        coords: [-4.78, 37.88],
        year: 1050,
        eraLabel: "Patio de los Naranjos",
        headline:
          "Iberian and Sicilian gardeners raised bitter oranges in winter glasshouses long before sweet oranges arrived",
        detail:
          "Sweet navel and blood oranges arrived centuries later via Portuguese monsoon ships from southern China, turning bitter Seville trees into marmalade classics while sweet cultivars spread east and west.",
        dossierSlug: "cordoba-al-andalus-965",
        entitySlug: "mosque-cathedral-of-cordoba",
        citations: ["wpCitrusHistory", "wpCordoba"],
        arcToNext: {
          id: "trail-citrus-3",
          kind: "crop",
          lenses: ["routes"],
          toName: "Bahia & Riverside, California",
          toCoords: [-117.37, 33.95],
          yearSpan: [1520, 1870],
          label: "Seedless Bahia Buds Spark American Citrus Belts",
          summary:
            "A single seedless mutation discovered in a Bahia monastery in Brazil was grafted in Washington and planted across California groves in 1873.",
          citations: ["wpCitrusHistory"],
        },
      },
      {
        placeName: "Salvador da Bahia & Riverside",
        coords: [-38.51, -12.97],
        year: 1870,
        eraLabel: "Grafted Global Groves",
        headline:
          "A seedless Brazilian monastery bud cloned onto hardy rootstock created the global supermarket navel orange",
        detail:
          "Because navel oranges carry no seeds, every tree descended from the Bahia sport lives as a continuous clone grafted onto Asian citrus rootstocks.",
        citations: ["wpCitrusHistory"],
      },
    ],
  },
  {
    slug: "potato-and-famine",
    title: "The Andean Potato: Freeze-Dried Chuño to European & Himalayan Fields",
    everydayItem: "The Andean Potato",
    hook: "How high-altitude Quechua frost engineering gave the world a calorie superpower whose monoculture later sparked catastrophe.",
    accentColor: "#9333EA",
    theme: "kitchen-crops",
    lenses: ["peoples", "shocks", "routes"],
    yearSpan: [-2500, 1848],
    summary:
      "Bred by Andean farmers into thousands of frost-hardy tubers, the potato doubled Europe's carrying capacity before genetic uniformity left Ireland exposed to water-mold blight.",
    stops: [
      {
        placeName: "Lake Titicaca Altiplano",
        coords: [-69.1, -15.84],
        year: -2500,
        eraLabel: "Altiplano Raised Fields & Chuño",
        headline:
          "Farmers tamed bitter wild nightshades above 3,800 meters and freeze-dried chuño that lasted decades",
        detail:
          "Exposing harvested tubers to freezing Andean nights and bright midday sun before trampling out moisture produced lightweight chuño stockpiled across generations.",
        citations: ["wpPotatoHistory"],
        arcToNext: {
          id: "trail-potato-1",
          kind: "craft",
          lenses: ["peoples", "routes"],
          toName: "Cusco, Tawantinsuyu",
          toCoords: [-71.97, -13.53],
          yearSpan: [-2500, 1470],
          label: "Terrace Breeding of Three Thousand Landraces",
          summary:
            "Microclimate stone terraces from Moray to Cusco calibrated frost, sunlight, and soil drainage across thousands of tuber colors and starches.",
          citations: ["wpPotatoHistory"],
        },
      },
      {
        placeName: "Cusco & Moray Terraces",
        coords: [-71.97, -13.53],
        year: 1532,
        eraLabel: "Inca Granary Backbone",
        headline:
          "Imperial qullqa storehouses fed road-builders and armies off frost-resilient Andean biodiversity",
        detail:
          "When Spanish expeditions reached Cusco and Potosi's silver mines, freeze-dried chuño rations kept high-altitude mining camps and pack trains alive.",
        dossierSlug: "cusco-andes-1532",
        entitySlug: "cusco",
        citations: ["wpPotatoHistory"],
        arcToNext: {
          id: "trail-potato-2",
          kind: "crop",
          lenses: ["routes", "shocks"],
          toName: "Seville, Rhine & Pomerania",
          toCoords: [13.4, 52.52],
          yearSpan: [1570, 1785],
          label: "Andean Tubers Remap European Peasant Caloric Grids",
          summary:
            "Soldiers hiding from armies found underground tubers impossible to burn like wheat, turning potatoes from botanical curiosity into Prussia and Ireland's staple.",
          citations: ["wpPotatoHistory"],
        },
      },
      {
        placeName: "Prussian Plains & West Ireland",
        coords: [-9.05, 53.27],
        year: 1845,
        eraLabel: "Single-Cultivar Vulnerability",
        headline:
          "Dropping thousands of Andean varieties for one 'Lumper' clone invited Phytophthora blight and famine",
        detail:
          "When fungal water mold hit Ireland in 1845 alongside grain exports under British landlordism, a million starved and two million sailed—remaking North American cities.",
        dossierSlug: "darwin-pasteur-science-1859",
        entitySlug: "united-kingdom-of-great-britain-and-ireland",
        citations: ["wpPotatoHistory"],
        arcToNext: {
          id: "trail-potato-3",
          kind: "migration",
          lenses: ["peoples", "routes"],
          toName: "Shimla & East African Highlands",
          toCoords: [77.17, 31.1],
          yearSpan: [1830, 1848],
          label: "Mountain Stations Spread Aloo Across Asia & Africa",
          summary:
            "Adopted into Himalayan hill terraces, Bengali curries, and East African highlands, Andean potatoes became universal peasant security.",
          citations: ["wpPotatoHistory"],
        },
      },
      {
        placeName: "Shimla & Nilgiri Hills",
        coords: [77.17, 31.1],
        year: 1848,
        eraLabel: "Global Mountain Staple",
        headline:
          "Re-embraced as 'aloo' across South Asia and 'yangyu' in China, the tuber fed upland villages worldwide",
        detail:
          "Today Peruvian highland communities preserve thousands of living varieties inside international seed banks so monoculture famines never recur.",
        citations: ["wpPotatoHistory"],
      },
    ],
  },
  {
    slug: "alphabet-from-sinai-to-screen",
    title: "The Alphabet You Are Reading: Turquoise Mines to Print & Unicode",
    everydayItem: "The Alphabet",
    hook: "How Canaanite miners in Sinai scratched Egyptian hieroglyphs into 22 consonants—giving rise to Phoenician, Greek, Latin, Arabic, Hebrew, and Devanagari ancestors.",
    accentColor: "#8B5CF6",
    theme: "words-scripts",
    lenses: ["beliefs", "craft", "routes"],
    yearSpan: [-1800, 1453],
    summary:
      "Nearly every phonetic script on Earth shares one radical idea: use one tiny stroke for each sound in speech rather than thousands of whole-word pictures.",
    stops: [
      {
        placeName: "Serabit el-Khadim Turquoise Mines",
        coords: [33.46, 29.04],
        year: -1800,
        eraLabel: "Proto-Sinaitic Sound Borrowing",
        headline:
          "Semitic miners borrowed Egyptian shapes—like an ox head 'alp'—to spell just their opening consonant sounds",
        detail:
          "Stepped stone inscriptions in Sinai show workers adapting roughly two dozen simple Egyptian signs (ox = A, house = B, water = M) to write their own West Semitic prayers.",
        dossierSlug: "hatshepsut-punt-1470bce",
        citations: ["wpAlphabetHistory"],
        arcToNext: {
          id: "trail-alpha-1",
          kind: "script",
          lenses: ["routes", "craft"],
          toName: "Byblos & Tyre, Phoenicia",
          toCoords: [35.65, 34.12],
          yearSpan: [-1800, -1050],
          label: "Merchant Sailing Carries 22-Letter Abjad",
          summary:
            "Levantine port scribes streamlined Sinai shapes into crisp linear letters ideal for quick ink notes on papyrus bills of lading.",
          citations: ["wpAlphabetHistory"],
        },
      },
      {
        placeName: "Byblos, Carthage & Mediterranean Ports",
        coords: [35.65, 34.12],
        year: -800,
        eraLabel: "Phoenician Merchant Abjad",
        headline:
          "Greek sailors added vowels to Phoenician consonants while Aramaic scribes took the script east across Persia",
        detail:
          "Splitting at the Levant, one branch went west with Tyrian ships into Greek, Etruscan, and Latin capitals; the eastern branch via Aramaic spawned Arabic, Syriac, Sogdian, and Mongolian vertical lines.",
        dossierSlug: "carthage-phoenicia-800bce",
        entitySlug: "phoenician-alphabet",
        citations: ["wpAlphabetHistory"],
        arcToNext: {
          id: "trail-alpha-2",
          kind: "script",
          lenses: ["beliefs", "routes"],
          toName: "Taxila & Pataliputra, India",
          toCoords: [72.79, 33.75],
          yearSpan: [-500, -250],
          label: "Aramaic Imperial Clerks Meet Indian Phonetics",
          summary:
            "Indian grammarians fused Aramaic script ideas with crisp phonetic vowel markers to forge Kharosthi and Brahmi—mother of South and Southeast Asian scripts.",
          citations: ["wpAlphabetHistory", "wpAlexandriaMaurya"],
        },
      },
      {
        placeName: "Taxila & Ashokan Rock Edicts",
        coords: [72.79, 33.75],
        year: -250,
        eraLabel: "Brahmi & Devanagari Family",
        headline:
          "Inscriptions in Greek, Aramaic, Kharosthi, and Brahmi stood side by side along Mauryan border highways",
        detail:
          "Carved into sandstone boulders and pillars from Kandahar to Mysore, Brahmi organized consonants systematically by throat, palate, and lip placement.",
        dossierSlug: "alexandria-maurya-250bce",
        entitySlug: "ashoka",
        citations: ["wpAlphabetHistory", "wpAlexandriaMaurya"],
        arcToNext: {
          id: "trail-alpha-3",
          kind: "craft",
          lenses: ["craft", "voices"],
          toName: "Mainz & Venice",
          toCoords: [8.27, 50.0],
          yearSpan: [1040, 1453],
          label: "East Asian Movable Type & European Cast Metal",
          summary:
            "Whereas Bi Sheng in Song China cast clay blocks and Goryeo artisans cast bronze hangul/hanja type, Mainz applied oil inks to twenty-six alphabetic punches.",
          citations: ["wpAlphabetHistory", "wpPaper"],
        },
      },
      {
        placeName: "Mainz & Early Type Foundries",
        coords: [8.27, 50.0],
        year: 1453,
        eraLabel: "Lead-Tin-Antimony Matrices",
        headline:
          "Lead-tin molds cast thousands of reusable letters descended straight from Sinai quarry ox-heads",
        detail:
          "Each capital A on this screen still preserves the upturned horns of a Sinai ox drawn sideways nearly four thousand years ago.",
        dossierSlug: "year-1453",
        citations: ["wpAlphabetHistory", "wpPaper"],
      },
    ],
  },
  {
    slug: "fables-panchatantra-to-aesop",
    title: "Bedtime Fables Across Continents: Panchatantra to La Fontaine",
    everydayItem: "Animal Fables",
    hook: "How Sanskrit political tales of foxes, monkeys, and tortoises were carried into Sasanian Persian, Arabic, Hebrew, Greek, and French storybooks.",
    accentColor: "#9333EA",
    theme: "words-scripts",
    lenses: ["voices", "beliefs", "routes"],
    yearSpan: [-250, 1668],
    summary:
      "Before copyright or national canons, the same trickster jackals, grateful mice, and boastful turtles crossed continents in royal translation commissions—linking Indian statecraft, Abbasid prose, medieval Europe, and Swahili coasts.",
    stops: [
      {
        placeName: "Kashmir & Pataliputra Storytellers",
        coords: [74.79, 34.08],
        year: -250,
        eraLabel: "Nested Sanskrit Frame Tales",
        headline:
          "Indian teachers framed statecraft and ethics inside interconnected animal parables remembered orally as Panchatantra",
        detail:
          "Designed to instruct young princes in alliance-building and deception without dull sermons, the five books braided Jataka tales and folk proverbs into cascading stories-within-stories.",
        dossierSlug: "alexandria-maurya-250bce",
        entitySlug: "pataliputra-city",
        citations: ["wpPanchatantra"],
        arcToNext: {
          id: "trail-fable-1",
          kind: "script",
          lenses: ["voices", "routes"],
          toName: "Ctesiphon, Sasanian Persia",
          toCoords: [44.58, 33.09],
          yearSpan: [540, 570],
          label: "Physician Borzuya Carries Manuscripts West",
          summary:
            "Sent to India by Khosrow I alongside chess and medicinal herbs, court physician Borzuya translated the Sanskrit fables into Pahlavi (Middle Persian).",
          citations: ["wpPanchatantra"],
        },
      },
      {
        placeName: "Ctesiphon Royal Translation Hall",
        coords: [44.58, 33.09],
        year: 570,
        eraLabel: "Pahlavi 'Karirak ud Damanak'",
        headline:
          "Persian court scholars turned Sanskrit jackals Karataka and Damanaka into royal advisors on state prudence",
        detail:
          "Though the original Pahlavi manuscript later vanished, Syriac Christian translations preserved its path until Baghdad's prose revolution two centuries later.",
        dossierSlug: "justinian-plague-541",
        entitySlug: "sasanian-empire",
        citations: ["wpPanchatantra"],
        arcToNext: {
          id: "trail-fable-2",
          kind: "script",
          lenses: ["voices", "beliefs"],
          toName: "Baghdad (Kalila wa-Dimna)",
          toCoords: [44.37, 33.31],
          yearSpan: [750, 830],
          label: "Ibn al-Muqaffa Renders Crisp Abbasid Arabic",
          summary:
            "Translator Ibn al-Muqaffa turned Pahlavi into luminous Arabic as Kalila wa-Dimna—the foundational masterpiece of classical Arabic literary prose.",
          citations: ["wpPanchatantra", "wpBaghdad"],
        },
      },
      {
        placeName: "Baghdad & Cordoba Scriptoriums",
        coords: [44.37, 33.31],
        year: 830,
        eraLabel: "Kalila wa-Dimna Illuminated",
        headline:
          "Arabic, Persian, and Hebrew versions spread from Cairo to Castile—with courtly painted jackals on vellum",
        detail:
          "Rabbis translated Kalila into Hebrew, Alfonsine scholars into Old Spanish in 1251, and Timurid workshops in Herat illuminated golden-backed beast-fables.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        citations: ["wpPanchatantra", "wpBaghdad"],
        arcToNext: {
          id: "trail-fable-3",
          kind: "etymology",
          lenses: ["voices"],
          toName: "Paris (Fables de La Fontaine)",
          toCoords: [2.35, 48.86],
          yearSpan: [1251, 1668],
          label: "Pilpay's Indian Sage Meets French Verse",
          summary:
            "Reading Francois Bernier's French translation of Mughal-era Persian Kalila, Jean de La Fontaine openly credited 'the Indian sage Pilpay' for Book II of his Fables.",
          citations: ["wpPanchatantra"],
        },
      },
      {
        placeName: "Paris Literary Salons",
        coords: [2.35, 48.86],
        year: 1668,
        eraLabel: "Shared Eurasian Childhood Stories",
        headline:
          "Children reading La Fontaine, Aesop, or Panchatantra hear distant echoes of the same caravan-road animals",
        detail:
          "By acknowledging his debt to Delhi and Isfahan storytellers in his 1678 preface, La Fontaine proved folklore belonged to an unbroken Afro-Eurasian bookshelf.",
        citations: ["wpPanchatantra"],
      },
    ],
  },
  {
    slug: "bilingual-dictionary-and-lexicon",
    title: "The Bilingual Dictionary: Clay Glossaries to Comparative Philology",
    everydayItem: "The Bilingual Dictionary",
    hook: "From Sumerian-Akkadian clay tablets and Turkic-Arabic caravan phrasebooks to colonial Calcutta philologists discovering shared roots.",
    accentColor: "#7C3AED",
    theme: "words-scripts",
    lenses: ["voices", "beliefs", "peoples"],
    yearSpan: [-2300, 1859],
    summary:
      "Every time human beings needed to trade, pray, tax, or translate across a border, scribes invented dictionaries—discovering slowly that seemingly foreign languages were long-lost cousins.",
    stops: [
      {
        placeName: "Ebla & Nineveh Tablet Rooms",
        coords: [36.8, 35.8],
        year: -2300,
        eraLabel: "Clay Bilingual Columns",
        headline:
          "Syrian clerks in Ebla baked clay columns translating Sumerian bureaucratic signs side by side into Eblaite",
        detail:
          "Two-column vocabularies paired thousands of Sumerian cuneiform terms with Semitic pronunciations—the oldest surviving bilingual dictionaries on Earth.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpDictionaryHistory"],
        arcToNext: {
          id: "trail-dict-1",
          kind: "script",
          lenses: ["beliefs", "voices"],
          toName: "Alexandria & Amaravati",
          toCoords: [29.91, 31.2],
          yearSpan: [-2300, -250],
          label: "Glossary Lists Preserve Dialect Memory",
          summary:
            "Aristophanes of Byzantium indexed archaic Homeric words in Alexandria just as Amarasimha and Panini codified Sanskrit roots in India.",
          citations: ["wpDictionaryHistory", "wpAlexandriaMaurya"],
        },
      },
      {
        placeName: "Alexandria Mouseion Glossary Wing",
        coords: [29.91, 31.2],
        year: -250,
        eraLabel: "Lexicography & Septuagint Crossing",
        headline:
          "Jewish and Greek scholars compiled Hebrew-to-Greek meanings, inventing modern alphabetical glossaries",
        detail:
          "Translating sacred texts and medical botany across languages forced scholars to trace shades of synonymy rather than assume single fixed equivalents.",
        dossierSlug: "alexandria-maurya-250bce",
        entitySlug: "library-of-alexandria",
        citations: ["wpDictionaryHistory", "wpAlexandriaMaurya"],
        arcToNext: {
          id: "trail-dict-2",
          kind: "etymology",
          lenses: ["peoples", "routes"],
          toName: "Kashgar & Baghdad",
          toCoords: [75.99, 39.47],
          yearSpan: [1000, 1074],
          label: "Mahmud al-Kashgari Charts Turkic Caravans",
          summary:
            "Gathering dialects across steppe tents and oasis bazaars, Mahmud al-Kashgari compiled the first Turkic-Arabic comparative lexicon and world map.",
          citations: ["wpDictionaryHistory", "wpKarakorum"],
        },
      },
      {
        placeName: "Kashgar & Abbasid Travel Courts",
        coords: [75.99, 39.47],
        year: 1074,
        eraLabel: "Diwan Lughat al-Turk",
        headline:
          "A Karakhanid scholar mapped Turkic dialects alongside Arabic proverbs for Baghdad's multi-ethnic empire",
        detail:
          "Kashgari listed 7,500 words across Oghuz, Karluk, and Kipchak speech, even tracing loanwords flowing between Persian, Chinese, and steppe riders.",
        dossierSlug: "kashgar-balasagun-1070",
        entitySlug: "mahmud-al-kashgari-scholar",
        citations: ["wpDictionaryHistory", "wpKarakorum"],
        arcToNext: {
          id: "trail-dict-3",
          kind: "science",
          lenses: ["voices", "peoples"],
          toName: "Calcutta & Madras Pandits",
          toCoords: [88.36, 22.57],
          yearSpan: [1786, 1859],
          label: "Indo-European & Dravidian Cognates Unmasked",
          summary:
            "Working alongside Indian pandits in Calcutta and Tamil scholars in Madras, philologists traced shared structures binding Sanskrit, Greek, Persian, and Latin—and separately established Dravidian autonomy.",
          citations: ["wpDictionaryHistory"],
        },
      },
      {
        placeName: "Calcutta Asiatic Society Press",
        coords: [88.36, 22.57],
        year: 1859,
        eraLabel: "Historical Comparative Lexicons",
        headline:
          "Pandit collaborations and Dravidian grammars proved languages descend through kinship, not racial myths",
        detail:
          "Word histories (pita/pater/father; sugar/sarkara/sukkar) transformed dictionaries from rigid spelling rulers into archives of ancient human contact.",
        dossierSlug: "bengal-cosmopolis-1913",
        citations: ["wpDictionaryHistory"],
      },
    ],
  },
  {
    slug: "public-library-scroll-to-stack",
    title: "The Public Library: Ashurbanipal's Clay Shelves to Digital Commons",
    everydayItem: "The Public Library",
    hook: "How clay archive rooms, Buddhist caves, Abbasid translation endowments, and Timbuktu family vaults protected collective memory.",
    accentColor: "#0F62FE",
    theme: "words-scripts",
    lenses: ["beliefs", "voices", "craft"],
    yearSpan: [-650, 1852],
    summary:
      "Every library began with catalogers fighting decay and forgetting—tagging clay jars in Nineveh, bricking up silk caves at Dunhuang, funding public stipends in Baghdad, and guarding desert chests in Timbuktu.",
    stops: [
      {
        placeName: "Nineveh Palace Rooms",
        coords: [43.15, 36.36],
        year: -650,
        eraLabel: "Indexed Clay Catalogue",
        headline:
          "Royal librarians baked over 30,000 cuneiform tablets grouped by subject with edge colophons like spine labels",
        detail:
          "Fired accidentally during Nineveh's sack in 612 BCE, clay medicine manuals, Gilgamesh epics, and Venus omen logs survived precisely because librarians indexed multi-tablet series.",
        entitySlug: "nineveh",
        citations: ["wpLibrariesHistory"],
        arcToNext: {
          id: "trail-lib-1",
          kind: "script",
          lenses: ["beliefs", "routes"],
          toName: "Alexandria & Nalanda",
          toCoords: [29.91, 31.2],
          yearSpan: [-650, 420],
          label: "Endowed Manuscript Copying Centers",
          summary:
            "State and monastic endowments copied every passing ship's books in Alexandria and maintained three multi-story libraries at Nalanda.",
          citations: ["wpLibrariesHistory", "wpAlexandriaMaurya"],
        },
      },
      {
        placeName: "Alexandria & Nalanda Book Towers",
        coords: [85.44, 25.14],
        year: 420,
        eraLabel: "Ratnadadhi Book Quarter",
        headline:
          "Nalanda's nine-story library district copied palm-leaf Sanskrit treatises for visiting monks from Tibet and Tang China",
        detail:
          "Chinese pilgrim Xuanzang carried back hundreds of birch-bark and palm-leaf manuscripts that survived even after Bihar's monastic towers burned centuries later.",
        dossierSlug: "nalanda-gupta-420",
        entitySlug: "nalanda-mahavihara",
        citations: ["wpLibrariesHistory", "wpSilkRoadBuddhism"],
        arcToNext: {
          id: "trail-lib-2",
          kind: "trade",
          lenses: ["beliefs", "voices"],
          toName: "Timbuktu & Fez, Sahara Edge",
          toCoords: [-3.01, 16.77],
          yearSpan: [1000, 1325],
          label: "Sankore Stipends & Desert Household Vaults",
          summary:
            "Saharan salt profits funded copyist ateliers in Timbuktu and Fez where private families treasured astronomy, law, and poetry folios.",
          citations: ["wpLibrariesHistory", "wpTimbuktu"],
        },
      },
      {
        placeName: "Timbuktu Manuscript Families",
        coords: [-3.01, 16.77],
        year: 1325,
        eraLabel: "Private Houses Open to Students",
        headline:
          "Teachers lent ink, paper, and astronomical manuscripts to students arriving from Borno, Gao, and Cairo",
        detail:
          "Hundreds of thousands of Timbuktu folios endured five centuries inside mud-brick chests—later rescued again in bicycle trunks and rice sacks when conflict returned.",
        dossierSlug: "timbuktu-1325",
        entitySlug: "sankore-madrasah-timbuktu-manuscripts",
        citations: ["wpLibrariesHistory", "wpTimbuktu"],
        arcToNext: {
          id: "trail-lib-3",
          kind: "craft",
          lenses: ["voices", "beliefs"],
          toName: "Calcutta & Municipal Reading Rooms",
          toCoords: [88.36, 22.57],
          yearSpan: [1835, 1852],
          label: "Tax-Supported Open Civic Reading Halls",
          summary:
            "Abolishing noble subscriptions, public library movements in Manchester, Boston, and Calcutta opened printed shelves to any citizen regardless of guild or rank.",
          citations: ["wpLibrariesHistory"],
        },
      },
      {
        placeName: "Calcutta, Manchester & Boston Reading Rooms",
        coords: [-2.24, 53.48],
        year: 1852,
        eraLabel: "Tax-Supported Free Shelves",
        headline:
          "Publicly funded municipal reading halls turned aristocratic collections into a universal civic right",
        detail:
          "Cheap wood-pulp printing, Dewey shelving, and women librarianship made every town square library a doorway into global human thought.",
        dossierSlug: "bengal-cosmopolis-1913",
        citations: ["wpLibrariesHistory"],
      },
    ],
  },
  {
    slug: "coins-lydia-to-dollar",
    title: "The Coin in Your Pocket: Lydian Electrum to the Dollar Sign",
    everydayItem: "The Coin in Your Pocket",
    hook: "Why stamped lumps of gold-silver alloy appeared nearly simultaneously in Lydia, India, and China—and how Spanish 'Pieces of Eight' named the US dollar.",
    accentColor: "#0D9488",
    theme: "numbers-money",
    lenses: ["routes", "craft", "shocks"],
    yearSpan: [-610, 1945],
    summary:
      "Every coin saves sellers from weighing raw metal at each sale: a mint punches a trusted face and weight onto metal—from Pactolus electrum lions and Mauryan silver bars to Potosi pieces of eight.",
    stops: [
      {
        placeName: "Sardis Mint, Lydia",
        coords: [28.04, 38.49],
        year: -610,
        eraLabel: "Stamped Electrum Nuggets",
        headline:
          "Lydian rulers punched lion crests onto river electrum lumps so soldiers and merchants skipped scale weighing",
        detail:
          "Within decades, Greek port cities from Aegina to Ionia adopted stamped silver turtles and owls—monetizing retail fish stalls and warship pay alike.",
        dossierSlug: "athens-persia-480bce",
        citations: ["wpCoinageHistory"],
        arcToNext: {
          id: "trail-coin-1",
          kind: "finance",
          lenses: ["craft", "routes"],
          toName: "Magadha & Indo-Greek Mints",
          toCoords: [85.14, 25.61],
          yearSpan: [-610, -250],
          label: "Karshapana Silver Bars & Die-Struck Portraits",
          summary:
            "Across northern India, janapada merchant guilds stamped geometric sun-wheel marks onto silver karshapana bars while Indo-Greek mints exchanged designs across Gandhara.",
          citations: ["wpCoinageHistory", "wpAlexandriaMaurya"],
        },
      },
      {
        placeName: "Pataliputra & Indo-Greek Corridors",
        coords: [85.14, 25.61],
        year: -250,
        eraLabel: "Silver Punch-Marked Bars & Cowries",
        headline:
          "Stamped silver karshapanas circulated alongside Maldivian cowrie shells for petty village change",
        detail:
          "Mauryan inspectors enforced exact 32-ratti-seed silver weights while bilingual coins stamped Greek on one side and Prakrit Kharosthi on the reverse bridged Bactria and Punjab.",
        dossierSlug: "magadha-axial-500bce",
        entitySlug: "pataliputra-city",
        citations: ["wpCoinageHistory", "wpAlexandriaMaurya"],
        arcToNext: {
          id: "trail-coin-2",
          kind: "finance",
          lenses: ["routes", "shocks"],
          toName: "Potosi & Manila Mint Circuit",
          toCoords: [-65.75, -19.58],
          yearSpan: [1545, 1580],
          label: "Andean Silver Reales Become Planet's First Global Coin",
          summary:
            "Minted in Potosi and Mexico as eight-real coins ('pesos de a ocho'), milled Spanish dollars circulated from Boston and Aleppo to Canton.",
          citations: ["wpCoinageHistory", "wpSilverTrade"],
        },
      },
      {
        placeName: "Potosi & Manila Harbor",
        coords: [-65.75, -19.58],
        year: 1580,
        eraLabel: "Pieces of Eight & Pillar Dollars",
        headline:
          "Bohemian 'Joachimsthaler' silver standards plus Mexican reales named the 'dollar' used in Asia and America",
        detail:
          "Chinese merchants chopped Spanish pillar coins with steel ink stamps ('chopmarks') to guarantee silver purity, while American colonies legally adopted Spanish dollars as their unit of account.",
        dossierSlug: "potosi-manila-1580",
        entitySlug: "manila-galleon-route",
        citations: ["wpCoinageHistory", "wpSilverTrade"],
        arcToNext: {
          id: "trail-coin-3",
          kind: "finance",
          lenses: ["routes", "craft"],
          toName: "Bretton Woods, New Hampshire",
          toCoords: [-71.44, 44.26],
          yearSpan: [1792, 1945],
          label: "Paper Reserves Displace Bullion Coinage",
          summary:
            "At Bretton Woods, 44 nations pegged convertible paper and central bank ledgers to a dollar reserve framework instead of shipping physical bullion crates.",
          citations: ["wpCoinageHistory", "wpSilverTrade"],
        },
      },
      {
        placeName: "Bretton Woods Conference Hall",
        coords: [-71.44, 44.26],
        year: 1945,
        eraLabel: "Reserve Clearing & Token Change",
        headline:
          "Base-metal pocket coins and central bank wire balances replaced silver bullion across world trade",
        detail:
          "Even today, the U.S. quarter's reeded edge survives from anti-clipping grooves introduced on Potosi and London silver rims centuries ago.",
        dossierSlug: "bretton-woods-1945",
        citations: ["wpCoinageHistory"],
      },
    ],
  },
  {
    slug: "seven-day-week-and-clock",
    title: "The Seven-Day Week & Clock: Babylon Lunar Skies to Greenwich Noon",
    everydayItem: "The Seven-Day Week & Clock",
    hook: "Why there are 60 minutes in an hour, 7 days in your week, and 24 hours synced to a suburban observatory outside London.",
    accentColor: "#2563EB",
    theme: "numbers-money",
    lenses: ["beliefs", "craft", "routes"],
    yearSpan: [-600, 1884],
    summary:
      "Every glance at a phone clock combines Mesopotamian base-60 arithmetic, Egyptian shadow hours, Jewish Sabbath rhythm, Chinese water-escapements, and industrial railway timetables.",
    stops: [
      {
        placeName: "Babylon Ziggurat & Tablets",
        coords: [44.42, 32.54],
        year: -600,
        eraLabel: "Sexagesimal 60 & 7-Day Cycle",
        headline:
          "Sumerian-Babylonian scribes divided time by 60 because twelve factors split cleanly and tracked 7-day quarter moons",
        detail:
          "Combining Egypt's 12 daytime + 12 nighttime star hours with Mesopotamia's base-60 fractions created the 24 × 60 × 60 second clock still etched on wristwatches.",
        dossierSlug: "babylon-hammurabi-1750bce",
        entitySlug: "neo-babylonian-empire",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-clock-1",
          kind: "science",
          lenses: ["beliefs", "routes"],
          toName: "Alexandria & Rome",
          toCoords: [29.91, 31.2],
          yearSpan: [-300, 150],
          label: "Seven Wandering Stars Name the Days",
          summary:
            "Merging the Jewish seven-day Sabbath rhythm with Hellenistic astrology linked Saturday through Friday to Sun, Moon, and the five visible planets.",
          citations: ["wpCalendarClock", "wpAlexandriaMaurya"],
        },
      },
      {
        placeName: "Alexandria Water-Clock Workshops",
        coords: [29.91, 31.2],
        year: -150,
        eraLabel: "Clepsydra & Planetary Week",
        headline:
          "Ctesibius geared regulated water flow to turn geared sundials into year-round seasonal pointers",
        detail:
          "Meanwhile East Asia kept independent 10-day 'xun' weeks alongside 12 dual-hours until Buddhist and Jesuit astronomers synchronized weekly calendars worldwide.",
        dossierSlug: "alexandria-maurya-250bce",
        entitySlug: "library-of-alexandria",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-clock-2",
          kind: "craft",
          lenses: ["craft", "beliefs"],
          toName: "Kaifeng Cosmic Engine",
          toCoords: [114.3, 34.8],
          yearSpan: [725, 1088],
          label: "Su Song & Yi Xing Master Escapement Gears",
          summary:
            "Centuries before European steeple clocks, Yi Xing and Su Song built chain-driven astronomical towers with weighted water-bucket escapements.",
          citations: ["wpCalendarClock"],
        },
      },
      {
        placeName: "Kaifeng Imperial Observatory Tower",
        coords: [114.3, 34.8],
        year: 1080,
        eraLabel: "Chain-Driven Escapement",
        headline:
          "A forty-foot bronze armillary sphere rotated smoothly with star rise thanks to timed water-bucket release levers",
        detail:
          "Clockmakers in Syria (al-Jazari) and medieval Europe adapted mechanical verge escapements and coiled brass springs until factory whistles demanded uniform minutes.",
        dossierSlug: "kaifeng-song-1080",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-clock-3",
          kind: "diplomacy",
          lenses: ["routes", "craft"],
          toName: "Greenwich Prime Meridian",
          toCoords: [0.0, 51.48],
          yearSpan: [1840, 1884],
          label: "Telegraph Wires Standardize Planetary Time Zones",
          summary:
            "Rail collisions forced standard city clocks; delegates at the 1884 Meridian Conference synced Earth's 24-hour grid onto Greenwich astronomical noon.",
          citations: ["wpCalendarClock", "wpTelegraphInternet"],
        },
      },
      {
        placeName: "Greenwich & Railway Telegraph Desks",
        coords: [0.0, 51.48],
        year: 1884,
        eraLabel: "Global 24-Hour Time Zones",
        headline:
          "Synchronized astronomical pulses transformed every coastal harbor and rail platform onto one planetary clock",
        detail:
          "Yet beneath millisecond atomic synchronization, our wristwatches remain Babylonian in base-60 minutes and Levantine-Roman in seven-day names.",
        dossierSlug: "suez-telegraph-1869",
        entitySlug: "greenwich-mean-time-clock",
        citations: ["wpCalendarClock", "wpTelegraphInternet"],
      },
    ],
  },
  {
    slug: "insurance-and-double-entry",
    title: "Insurance & Double-Entry Ledgers: Medieval Ships to Modern Risk",
    everydayItem: "Insurance & Balance Sheets",
    hook: "How Muslim qirad risk-sharing contracts, Gujarati joint ventures, Venetian double-entry books, and Dutch bourses turned peril into math.",
    accentColor: "#0D9488",
    theme: "numbers-money",
    lenses: ["routes", "craft"],
    yearSpan: [1295, 1774],
    summary:
      "Modern capitalism runs on two quiet inventions: pooling risk across many voyages so one storm doesn't ruin a family, and balancing every debit against a credit in parallel columns.",
    stops: [
      {
        placeName: "Alexandria & Venice Counting Houses",
        coords: [12.33, 45.44],
        year: 1295,
        eraLabel: "Qirad, Commenda & Debit/Credit",
        headline:
          "Venetian and Genoese merchants adapted Islamic qirad profit-sharing and Hindu-Arabic numerals to balance dual ledgers",
        detail:
          "Writing 'dare' (debit) alongside 'avere' (credit) on facing pages in Hindu-Arabic digits instead of clumsy Roman numerals exposed arithmetic errors immediately.",
        dossierSlug: "venice-alexandria-1295",
        entitySlug: "republic-of-venice",
        citations: ["wpDoubleEntry", "wpZero"],
        arcToNext: {
          id: "trail-ins-1",
          kind: "finance",
          lenses: ["routes", "craft"],
          toName: "Amsterdam Dam Square Bourse",
          toCoords: [4.9, 52.37],
          yearSpan: [1494, 1602],
          label: "Pacioli's Printed Bookkeeping Meets Joint-Stock Shares",
          summary:
            "Printed in Venice in 1494 and harnessed by Amsterdam exchanges in 1602, double-entry books enabled thousands of strangers to buy transferable equity.",
          citations: ["wpDoubleEntry", "wpHundiFinance"],
        },
      },
      {
        placeName: "Amsterdam Exchange & Warehouse",
        coords: [4.9, 52.37],
        year: 1602,
        eraLabel: "Permanent Joint-Stock Equity",
        headline:
          "Instead of liquidating each voyage, investors traded continuous shares to finance armed spice monopolies",
        detail:
          "Share price tickers, marine underwriting syndicates, and options pricing all evolved beside the Amstel while imposing monopoly coercion on Banda nutmeg islands.",
        dossierSlug: "amsterdam-finance-1602",
        entitySlug: "amsterdam-stock-exchange",
        citations: ["wpDoubleEntry"],
        arcToNext: {
          id: "trail-ins-2",
          kind: "finance",
          lenses: ["routes"],
          toName: "Surat & Gujarat Banking Houses",
          toCoords: [72.83, 21.17],
          yearSpan: [1602, 1665],
          label: "Avagya Maritime Risk Notes & Respondentia",
          summary:
            "Indian insurers wrote monsoon 'avagya' cargo policies and high-seas bottomry loans in Surat and Mandvi alongside European factors.",
          citations: ["wpDoubleEntry", "wpHundiFinance", "akMoreland1623"],
        },
      },
      {
        placeName: "Surat & Bombay Merchant Chambers",
        coords: [72.83, 21.17],
        year: 1665,
        eraLabel: "Bazaar & Oceanic Underwriting",
        headline:
          "Gujarati and Marwari underwriters priced Red Sea piracy risk to the fraction of a percent using seasonal hundi books",
        detail:
          "Even European captains sailing between Surat and Aceh purchased local monsoon insurance notes whose rates spiked immediately when pirates or European warships blockaded ports.",
        dossierSlug: "deccan-surat-1665",
        citations: ["wpHundiFinance", "akMoreland1623"],
        arcToNext: {
          id: "trail-ins-3",
          kind: "finance",
          lenses: ["craft", "routes"],
          toName: "London Lombard Street Coffeehouse",
          toCoords: [-0.08, 51.51],
          yearSpan: [1688, 1774],
          label: "Actuarial Tables Move From Sea Cargo to Life Policies",
          summary:
            "Edmund Halley's Breslau mortality tables and Lloyd's shipping news turned coffeehouse risk bets into statistical insurance corporations.",
          citations: ["wpDoubleEntry"],
        },
      },
      {
        placeName: "London Marine Clearing Rooms",
        coords: [-0.08, 51.51],
        year: 1774,
        eraLabel: "Statistical Premium Pools",
        headline:
          "Shipping lists, mortality tables, and regulated reserves turned medieval voyage bets into modern health and fire risk pools",
        detail:
          "Underneath modern actuarial spreadsheets live the exact dual-column books Luca Pacioli printed in Venice and the risk-sharing customs of caravan and monsoon ports.",
        dossierSlug: "manchester-steam-1785",
        citations: ["wpDoubleEntry"],
      },
    ],
  },
  {
    slug: "constitutions-and-writs-of-law",
    title: "Constitutions & Writs of Law: Written Rules Over Naked Rule",
    everydayItem: "Your Written Rights",
    hook: "From Babylonian clay codes and Mali's oral Kouroukan Fouga charter to Haiti's 1805 constitution banning slavery on page one.",
    accentColor: "#B45309",
    theme: "numbers-money",
    lenses: ["voices", "beliefs", "shocks"],
    yearSpan: [-1750, 1804],
    summary:
      "The idea that even a ruler cannot invent law on a whim emerged across diverse societies—chiseled into stone pillars, recited at West African hunter assemblies, forged in English baronial writs, and universalized in Haitian independence.",
    stops: [
      {
        placeName: "Babylon & Susa Law Steles",
        coords: [44.42, 32.54],
        year: -1750,
        eraLabel: "Public Stone Codes",
        headline:
          "Diorite steles placed written civil statutes—debts, contracts, and judges' accountability—into open temple courts",
        detail:
          "Though stratified by class, Mesopotamian codes from Ur-Nammu to Hammurabi established a lasting norm: litigants could point to fixed public writing rather than secret caprice.",
        dossierSlug: "babylon-hammurabi-1750bce",
        entitySlug: "code-of-hammurabi",
        citations: ["wpConstitutionLaw"],
        arcToNext: {
          id: "trail-law-1",
          kind: "diplomacy",
          lenses: ["voices", "beliefs"],
          toName: "Athens Pnyx Hill",
          toCoords: [23.72, 37.97],
          yearSpan: [-1750, -480],
          label: "Athenian Civic Charters & Ostracism",
          summary:
            "Citizens excluded kings and chose magistrates by lottery—though women and enslaved workers remained excluded from the assembly floor.",
          citations: ["wpConstitutionLaw"],
        },
      },
      {
        placeName: "Athens Assembly & Pnyx",
        coords: [23.72, 37.97],
        year: -480,
        eraLabel: "Lot-Selected Citizen Juries",
        headline:
          "Cleisthenes and Solon separated citizenship from noble blood while proving democracy required continuous contestation",
        detail:
          "Written bronze jury tokens and civic audits constrained officeholders, sparking constitutional debates later adapted across Mediterranean and Enlightenment republics.",
        dossierSlug: "athens-persia-480bce",
        entitySlug: "athens-mint",
        citations: ["wpConstitutionLaw"],
        arcToNext: {
          id: "trail-law-2",
          kind: "diplomacy",
          lenses: ["peoples", "voices"],
          toName: "Kangaba (Kouroukan Fouga Clearing)",
          toCoords: [-8.42, 11.94],
          yearSpan: [1200, 1236],
          label: "Sundiata Keita's Oral Kouroukan Fouga",
          summary:
            "Following victory over Sosso, Mali's confederation proclaimed social charters guarding travelers' security, elders' arbitration, and women's representation.",
          citations: ["wpConstitutionLaw", "wpTimbuktu"],
        },
      },
      {
        placeName: "Kangaba & Timbuktu Courts",
        coords: [-8.42, 11.94],
        year: 1236,
        eraLabel: "Kouroukan Fouga Charter",
        headline:
          "Griot custodians recited West Africa's founding federal constitution guaranteeing peace across clans and trades",
        detail:
          "Passed orally through griot families for eight centuries and registered by UNESCO, Kouroukan Fouga bound rulers through public oath long before Atlantic declarations.",
        dossierSlug: "timbuktu-1325",
        entitySlug: "sunjata-keita",
        citations: ["wpConstitutionLaw", "wpTimbuktu"],
        arcToNext: {
          id: "trail-law-3",
          kind: "conflict",
          lenses: ["shocks", "voices"],
          toName: "Port-au-Prince & Le Cap, Haiti",
          toCoords: [-72.34, 18.54],
          yearSpan: [1789, 1804],
          label: "Haiti Extends Constitutional Rights to All Humanity",
          summary:
            "Where Philadelphia and Paris constitutions left slavery intact, formerly enslaved Haitians outlawed human bondage unconditionally in 1801 and 1805.",
          citations: ["wpConstitutionLaw"],
        },
      },
      {
        placeName: "Gonaives & Port-au-Prince, Haiti",
        coords: [-72.34, 18.54],
        year: 1804,
        eraLabel: "Universal Abolitionist Constitution",
        headline:
          "Haiti's founding constitution declared slavery abolished forever and granted asylum to freedom-seekers arriving on any ship",
        detail:
          "Forcing European empires to confront their own hypocritical exceptions, Black Jacobins turned parchment rights into universal emancipation.",
        dossierSlug: "haiti-atlantic-1791",
        entitySlug: "haiti",
        citations: ["wpConstitutionLaw"],
      },
    ],
  },
  {
    slug: "eyeglasses-optics-and-lenses",
    title: "Eyeglasses & Lenses: Cairo's Optics Laboratory to Telescopes & Microbes",
    everydayItem: "Eyeglasses & Lenses",
    hook: "How Ibn al-Haytham's darkened-room experiments on light rays led to Venetian reading spectacles, telescopes, and microscope discoveries.",
    accentColor: "#2563EB",
    theme: "science-medicine",
    lenses: ["craft", "beliefs", "routes"],
    yearSpan: [1021, 1886],
    summary:
      "One ground quartz curve solved three mysteries at once: restoring elders' reading sight after age forty, bringing Jupiter's moons into view, and uncovering unseen bacteria swimming in river drops.",
    stops: [
      {
        placeName: "Cairo House Study (Ibn al-Haytham)",
        coords: [31.26, 30.05],
        year: 1021,
        eraLabel: "Book of Optics & Reading Stones",
        headline:
          "Ibn al-Haytham proved eyes receive bounced light rays rather than shooting beams—and studied crystal magnifiers",
        detail:
          "Testing pinholes in a darkened camera obscura beside Cairo's Al-Azhar, Alhazen mathematically explained refraction through glass segments.",
        dossierSlug: "cairo-mamluk-1450",
        citations: ["wpEyeglassesOptics"],
        arcToNext: {
          id: "trail-lens-1",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Venice Murano & Pisa",
          toCoords: [12.35, 45.45],
          yearSpan: [1021, 1286],
          label: "Latin De Aspectibus Guides Glass Grinders",
          summary:
            "Translated in Toledo and studied by Roger Bacon, Ibn al-Haytham's geometry helped Tuscan glassworkers rivet two convex lenses over the nose.",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Pisa & Murano Glass Furnaces",
        coords: [12.35, 45.45],
        year: 1286,
        eraLabel: "Riveted Reading Spectacles",
        headline:
          "Clear 'cristallo' ash glass from Levant soda plants doubled the productive reading careers of scribes and weavers",
        detail:
          "Pisan friar Giordano remarked in 1306 that spectacles had been invented scarcely twenty years earlier; Murano glass guilds kept crystal recipes fed by Syrian plant ash.",
        dossierSlug: "venice-alexandria-1295",
        citations: ["wpEyeglassesOptics"],
        arcToNext: {
          id: "trail-lens-2",
          kind: "science",
          lenses: ["craft"],
          toName: "Padua & Delft Workshops",
          toCoords: [11.88, 45.41],
          yearSpan: [1608, 1610],
          label: "Spectacle Tubes Point Skyward & Downward",
          summary:
            "Pairing concave and convex spectacle lenses inside leather tubes in Middelburg and Padua revealed lunar mountains and single-celled 'animalcules'.",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Padua University & Delft",
        coords: [11.88, 45.41],
        year: 1610,
        eraLabel: "Refracting Telescope & Single-Lens Microscope",
        headline:
          "Spectacle-grinding tubes unveiled four moons orbiting Jupiter and bacteria swimming inside Delft rainwater",
        detail:
          "First Galileo in Padua and soon Antonie van Leeuwenhoek in Delft proved human naked sight covered only a tiny fraction of reality.",
        dossierSlug: "galileo-scientific-revolution-1610",
        entitySlug: "galileo-galilei",
        citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
        arcToNext: {
          id: "trail-lens-3",
          kind: "science",
          lenses: ["craft"],
          toName: "Jena Optical Works",
          toCoords: [11.59, 50.93],
          yearSpan: [1866, 1886],
          label: "Abbe's Sine Condition Eliminates Lens Blur",
          summary:
            "Ernst Abbe and Otto Schott calculated barium-glass diffraction formulas in Jena, guiding modern eyeglasses, pathology labs, and camera optics.",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Jena Glassworks",
        coords: [11.59, 50.93],
        year: 1886,
        eraLabel: "Precision Achromatic Lenses",
        headline:
          "Mathematical wave optics yielded thin distortion-free lenses for billions of eyes and laboratory microscopes",
        detail:
          "From a Cairo darkroom's geometry to pocket eyeglasses and chip-etching lithography lenses, humankind expanded its sight through shared glass craft.",
        dossierSlug: "gottingen-paris-symmetry-1918",
        citations: ["wpEyeglassesOptics"],
      },
    ],
  },
  {
    slug: "hospital-bimaristan-and-pharmacy",
    title: "The Public Hospital & Pharmacy: Bimaristans to Antibiotics",
    everydayItem: "The Public Hospital",
    hook: "How Jundishapur and Baghdad bimaristans pioneered free, secular, specialist wards and regulated pharmacies long before modern clinics.",
    accentColor: "#0E7490",
    theme: "science-medicine",
    lenses: ["voices", "beliefs", "craft"],
    yearSpan: [400, 1953],
    summary:
      "The hospital—meaning an institution staffed by salaried physicians organized into specialty wards with apothecaries and teaching rounds, free to all residents—took form across Persian, Islamic, and South Asian civic endowments.",
    stops: [
      {
        placeName: "Anuradhapura & Jundishapur",
        coords: [48.52, 32.28],
        year: 550,
        eraLabel: "Monastic & Academy Wards",
        headline:
          "Sri Lankan stone infirmaries and Sasanian Jundishapur united Greek, Indian Ayurvedic, and Syriac physicians",
        detail:
          "King Buddhadhasa's Sri Lankan hospitals and Jundishapur's medical academy proved diverse medical schools could diagnose side by side under civic patronage.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        entitySlug: "sasanian-empire",
        citations: ["wpBimaristan"],
        arcToNext: {
          id: "trail-hosp-1",
          kind: "science",
          lenses: ["beliefs", "craft"],
          toName: "Baghdad & Cairo Bimaristans",
          toCoords: [31.26, 30.05],
          yearSpan: [800, 1284],
          label: "Waqf Endowments Fund Free Teaching Hospitals",
          summary:
            "Charitable Islamic waqf trusts built Damascus and Cairo's Al-Mansuri Bimaristan—treating rich and poor regardless of faith with pharmacies and fountains.",
          citations: ["wpBimaristan", "wpBaghdad"],
        },
      },
      {
        placeName: "Cairo Al-Mansuri Bimaristan",
        coords: [31.26, 30.05],
        year: 1284,
        eraLabel: "Specialist Secular Teaching Wards",
        headline:
          "Separate wards for fever, ophthalmology, trauma, and mental distress—plus musicians and clean sheets on discharge",
        detail:
          "Eight thousand people could seek care daily in Cairo's endowed complex where muhtasib inspectors tested pharmacists' weights and physicians sat clinical examinations.",
        dossierSlug: "cairo-mamluk-1450",
        entitySlug: "bimaristan-hospital-model",
        citations: ["wpBimaristan"],
        arcToNext: {
          id: "trail-hosp-2",
          kind: "craft",
          lenses: ["craft", "beliefs"],
          toName: "Padua & European Anatomical Theatres",
          toCoords: [11.88, 45.41],
          yearSpan: [1348, 1543],
          label: "Bedside Observation Meets Direct Anatomy",
          summary:
            "Studying Ibn Sina's Canon alongside direct dissection in Padua and Bologna bridged bedside charts with empirical anatomy.",
          citations: ["wpBimaristan", "wp1543"],
        },
      },
      {
        placeName: "Padua Anatomy Hall & London Wards",
        coords: [11.88, 45.41],
        year: 1543,
        eraLabel: "Empirical Anatomy & Nursing Hygiene",
        headline:
          "Corrected anatomy, handwashing antisepsis, and Florence Nightingale's statistics slashed lethal ward sepsis",
        detail:
          "When Ignaz Semmelweis and Joseph Lister combined germ theory with clinical hygiene, surgical survival soared.",
        dossierSlug: "year-1543",
        entitySlug: "andreas-vesalius",
        citations: ["wpBimaristan", "wp1543"],
        arcToNext: {
          id: "trail-hosp-3",
          kind: "science",
          lenses: ["craft"],
          toName: "Oxford & Peoria Mold Vats",
          toCoords: [-1.26, 51.75],
          yearSpan: [1928, 1953],
          label: "Mass-Produced Penicillin Cuts Mortality Globally",
          summary:
            "Oxford biochemists and Illinois corn-steep fermentation vats turned Fleming's stray mold into cheap vials stocked inside clinics from Dakar to Delhi.",
          citations: ["wpHistoryOfScience", "wpBimaristan"],
        },
      },
      {
        placeName: "Oxford & Global Community Clinics",
        coords: [-1.26, 51.75],
        year: 1953,
        eraLabel: "Antibiotic & Diagnostic Age",
        headline:
          "Targeted antibiotics and vaccines turned historic plague wards into survivable civic care centers",
        detail:
          "Even today, the separation of inpatient triage, outpatient pharmacy dispensing, and teaching rounds echoes Baghdad and Cairo's medieval bimaristans.",
        dossierSlug: "dna-penicillin-1953",
        entitySlug: "penicillin-antibiotic",
        citations: ["wpHistoryOfScience", "wpBimaristan"],
      },
    ],
  },
  {
    slug: "algebra-and-the-algorithm",
    title: "The Word 'Algorithm': Baghdad Numerals & Kerala Series to Computers",
    everydayItem: "The Word 'Algorithm'",
    hook: "How a Khwarazm mathematician writing in Baghdad named every step-by-step recipe in modern computing and AI.",
    accentColor: "#0F62FE",
    theme: "science-medicine",
    lenses: ["craft", "beliefs", "routes"],
    yearSpan: [820, 1942],
    summary:
      "Every smartphone search and AI pass executes 'algorithms'—the Latinized surname of Muhammad ibn Musa al-Khwarizmi, who synthesized Indian decimal digits, Babylonian completion geometry, and Baghdad translation scholarship.",
    stops: [
      {
        placeName: "Merv & Baghdad House of Wisdom",
        coords: [44.37, 33.31],
        year: 820,
        eraLabel: "Al-Jabr & Hindu Calculation",
        headline:
          "Working from Central Asia in Baghdad, al-Khwarizmi wrote the twin manuals naming 'algebra' and 'algorithm'",
        detail:
          "His manual on Hindu numerals walked merchants step by step through decimal division while Hisab al-Jabr demonstrated equation restoration ('al-jabr') geometrically.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        entitySlug: "al-khwarizmi",
        citations: ["wpAlgebraAlgorithm", "wpZero"],
        arcToNext: {
          id: "trail-algo-1",
          kind: "script",
          lenses: ["routes", "beliefs"],
          toName: "Cordoba & Toledo Translation Schools",
          toCoords: [-4.78, 37.88],
          yearSpan: [830, 1145],
          label: "Latin Translators Coined 'Algorismi'",
          summary:
            "Reading 'Dixit Algorizmi' ('Thus spoke al-Khwarizmi') in Toledo, European scholars named decimal step-by-step calculation 'algorism'.",
          citations: ["wpAlgebraAlgorithm", "wpCordoba"],
        },
      },
      {
        placeName: "Toledo & Cordoba Study Rooms",
        coords: [-4.02, 39.86],
        year: 1145,
        eraLabel: "Arabic-to-Latin Mathematics",
        headline:
          "Robert of Chester and Adelard of Bath rendered al-Khwarizmi into Latin just as Leonardo of Pisa popularized them in Tuscany",
        detail:
          "Equipped with zero, negative balance debt rules, and equation reductions, Mediterranean merchants abandoned counting-boards for pen-and-paper computation.",
        dossierSlug: "palermo-toledo-translations-1150",
        entitySlug: "al-khwarizmi",
        citations: ["wpAlgebraAlgorithm", "wpCordoba"],
        arcToNext: {
          id: "trail-algo-2",
          kind: "science",
          lenses: ["craft", "beliefs"],
          toName: "Tirur & Thrissur, Kerala",
          toCoords: [75.92, 10.91],
          yearSpan: [1380, 1450],
          label: "Madhava Discovers Infinite Trigonometric Series",
          summary:
            "On Malabar's Nila riverbanks, Madhava of Sangamagrama wrote exact infinite series algorithms for pi, sine, and cosine two centuries before Newton and Leibniz.",
          citations: ["wpAlgebraAlgorithm", "wpZero"],
        },
      },
      {
        placeName: "Nila River School, Kerala",
        coords: [75.92, 10.91],
        year: 1420,
        eraLabel: "Power Series Calculations",
        headline:
          "Kerala astronomers calculated trigonometric tables to eleven decimal places using convergent infinite algorithms",
        detail:
          "Recorded in Malayalam-Sanskrit works like Yuktibhasa, teachers proved remainder corrections using rational geometric steps across generations of students.",
        dossierSlug: "kerala-mathematics-malabar-1530",
        entitySlug: "yuktibhasa-malayalam-proofs",
        citations: ["wpAlgebraAlgorithm", "wpZero"],
        arcToNext: {
          id: "trail-algo-3",
          kind: "science",
          lenses: ["craft", "shocks"],
          toName: "London & Bletchley Park",
          toCoords: [-0.74, 52.0],
          yearSpan: [1843, 1942],
          label: "Ada Lovelace & Turing Formalize Universal Machines",
          summary:
            "From Lovelace's Bernoulli-number loops for Babbage's Engine to Alan Turing's Entscheidungsproblem tape, algorithms shifted from human hands to silicon gates.",
          citations: ["wpAlgebraAlgorithm", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Bletchley Park & Modern Processors",
        coords: [-0.74, 52.0],
        year: 1942,
        eraLabel: "Codebreaking & Computability",
        headline:
          "Stored-program switches turned a thousand-year-old Khwarazmian word into the logic running modern civilization",
        detail:
          "Every compiler, GPS pathfinder, and image filter on Earth runs sequences still echoing a Central Asian scholar's Arabic textbook in ninth-century Baghdad.",
        dossierSlug: "world-war-two-1942",
        entitySlug: "alan-turing",
        citations: ["wpAlgebraAlgorithm"],
      },
    ],
  },
  {
    slug: "variolation-to-vaccine",
    title: "Variolation & Vaccination: Chinese Powders, Istanbul Wives & Onesimus",
    everydayItem: "A Vaccine Shot",
    hook: "How smallpox immunization moved through Sichuan Daoists, Ottoman folk healers, an enslaved West African in Boston, and global campaigns.",
    accentColor: "#C83E2B",
    theme: "science-medicine",
    lenses: ["shocks", "voices", "routes"],
    yearSpan: [1570, 1805],
    summary:
      "Public vaccination did not emerge inside a single European laboratory: Chinese nasal powders, Anatolian women practitioners, and West African skin-scarification traditions taught the Atlantic world how to preempt smallpox.",
    stops: [
      {
        placeName: "Taiping & Jiangnan Herbal Guilds",
        coords: [119.5, 31.8],
        year: 1570,
        eraLabel: "Silver-Tube Crust Insufflation",
        headline:
          "Ming doctors ground dried mild smallpox crusts and blew controlled doses into children's nostrils via silver pipes",
        detail:
          "Medical treatises such as Douzhen Xinfa warned families of controlled reactions while achieving lasting protection across Jiangnan, Korea, and northern borders.",
        citations: ["wpVaccinationHistory", "wpQuarantine"],
        arcToNext: {
          id: "trail-vax-1",
          kind: "migration",
          lenses: ["voices", "shocks"],
          toName: "Constantinople Courtyard Parties",
          toCoords: [28.98, 41.01],
          yearSpan: [1670, 1717],
          label: "Greek & Anatolian Women Inoculate With Needles",
          summary:
            "Old Greek and Turkish women practitioners gently nicked arms with fluid from benign pustules—observed first-hand by Emmanuel Timoni and Mary Wortley Montagu.",
          citations: ["wpVaccinationHistory"],
        },
      },
      {
        placeName: "Constantinople Courtyards",
        coords: [28.98, 41.01],
        year: 1717,
        eraLabel: "Lady Mary Wortley Montagu & Ottoman Folk Practice",
        headline:
          "After seeing elderly Greek women immunize children painlessly, Mary Wortley Montagu had her own son inoculated",
        detail:
          "Her April 1717 letters from Adrianople and Constantinople confronted British medical skepticism with lived testimony of safe Ottoman community medicine.",
        dossierSlug: "constantinople-1425",
        citations: ["wpVaccinationHistory"],
        arcToNext: {
          id: "trail-vax-2",
          kind: "migration",
          lenses: ["peoples", "shocks"],
          toName: "Boston & Berkeley, Atlantic",
          toCoords: [-71.06, 42.36],
          yearSpan: [1706, 1796],
          label: "Enslaved Onesimus Explains African Arm-Scratching",
          summary:
            "Independently in 1716, an enslaved West African named Onesimus taught Cotton Mather how childhood arm-inoculation stopped smallpox in his homeland, saving Boston lives in 1721.",
          citations: ["wpVaccinationHistory"],
        },
      },
      {
        placeName: "Boston Harbor & Gloucestershire Farms",
        coords: [-71.06, 42.36],
        year: 1796,
        eraLabel: "African Knowledge Meets Cowpox Vaccine",
        headline:
          "Milkmaids' cowpox lore guided Edward Jenner to swap dangerous human pox fluid for safe milder cowpox lymph",
        detail:
          "Eliminating the risk of triggering outbreaks, Jenner's cowpox 'vaccine' sparked an immediate transatlantic scramble to transport live lymph over long ocean voyages.",
        dossierSlug: "smallpox-eradication-1977",
        entitySlug: "edward-jenner-pioneer",
        citations: ["wpVaccinationHistory"],
        arcToNext: {
          id: "trail-vax-3",
          kind: "trade",
          lenses: ["routes", "shocks"],
          toName: "Manila & Macao Voyages",
          toCoords: [120.98, 14.6],
          yearSpan: [1803, 1805],
          label: "Human Arm-to-Arm Chain Bridges Three Oceans",
          summary:
            "Using 22 orphan boys inoculated sequentially one week apart aboard ship, the Balmis expedition carried live vaccine safely from Coruna across Veracruz to Manila and Canton.",
          citations: ["wpVaccinationHistory"],
        },
      },
      {
        placeName: "Veracruz, Manila & Canton Clinics",
        coords: [120.98, 14.6],
        year: 1805,
        eraLabel: "Arm-to-Arm Ocean Vaccine Chain",
        headline:
          "Coordinated clinics from Bogota to Manila and Canton completed history's first planetary immunization circuit",
        detail:
          "Two centuries of collective observation—spanning Ming herbalists, Ottoman grandmothers, West African elders, and milkmaids—ended smallpox forever by 1980.",
        dossierSlug: "potosi-manila-1580",
        citations: ["wpVaccinationHistory"],
      },
    ],
  },
  {
    slug: "chess-chaturanga-to-checkmate",
    title: "A Chessboard: Gupta Chaturanga to Checkers, Baghdad & Modern Rules",
    everydayItem: "A Chessboard",
    hook: "How four-branch Indian armies (elephant, horse, chariot, foot) became Persian 'Shah Mat' ('the king is helpless') and Spanish queen rules.",
    accentColor: "#B45309",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "voices"],
    yearSpan: [550, 1475],
    summary:
      "Every time you say 'checkmate' you speak Persian ('shah mat'—the king is ambushed), moving carved pieces born on north Indian Ashtapada boards and supercharged in Renaissance Valencia.",
    stops: [
      {
        placeName: "Kannauj & Ganges Courts",
        coords: [79.92, 27.06],
        year: 550,
        eraLabel: "Chaturanga Four-Division Game",
        headline:
          "Played on 8×8 Ashtapada squares, Chaturanga arrayed infantry, cavalry, elephants, and chariots without dice",
        detail:
          "Early Sanskrit references like Bana's Harshacharita praise a world where eight rows mimicked battles peacefully without bloodshed.",
        dossierSlug: "nalanda-gupta-420",
        citations: ["wpChessHistory"],
        arcToNext: {
          id: "trail-chess-1",
          kind: "diplomacy",
          lenses: ["routes", "craft"],
          toName: "Ctesiphon & Baghdad",
          toCoords: [44.37, 33.31],
          yearSpan: [570, 820],
          label: "Shatranj Masters Publish First Chess Problems",
          summary:
            "Persians coined 'Chatrang' and 'Shah Mat', before Baghdad grandmasters like al-Adli and al-Suli wrote full treatises on endgames and blindfold play.",
          citations: ["wpChessHistory", "wpBaghdad"],
        },
      },
      {
        placeName: "Baghdad & Samarkand Teahouses",
        coords: [44.37, 33.31],
        year: 820,
        eraLabel: "Baghdad Aliyat Grandmasters",
        headline:
          "Abbasid players recorded systematic chess openings ('tabiyat') and endgame puzzles still solvable on modern boards",
        detail:
          "Even Timur played grand 11×10 variants across Samarkand while eastward variants branched into Chinese xiangqi, Korean janggi, and Japanese shogi.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        entitySlug: "abbasid-caliphate",
        citations: ["wpChessHistory", "wpBaghdad"],
        arcToNext: {
          id: "trail-chess-2",
          kind: "trade",
          lenses: ["routes", "beliefs"],
          toName: "Cordoba & Toledo Studios",
          toCoords: [-4.78, 37.88],
          yearSpan: [965, 1283],
          label: "Two-Color Squares & Multilingual Courts",
          summary:
            "Christian, Muslim, and Jewish players in Iberia swapped rooks ('rukhkh', mythological bird/chariot) and bishops ('al-fil', the elephant).",
          citations: ["wpChessHistory", "wpCordoba"],
        },
      },
      {
        placeName: "Toledo & Cordoba Parlors",
        coords: [-4.78, 37.88],
        year: 1283,
        eraLabel: "Libro de los Juegos",
        headline:
          "Painted miniatures show turbans, crowns, and check-patterns sharing boards across Andalusia and Norse Isles",
        detail:
          "Remembered in the Lewis walrus-ivory chessmen carved in Norway and Alfonso X's 1283 illuminated game-book in Toledo.",
        dossierSlug: "cordoba-al-andalus-965",
        citations: ["wpChessHistory", "wpCordoba"],
        arcToNext: {
          id: "trail-chess-3",
          kind: "craft",
          lenses: ["craft"],
          toName: "Valencia Poets",
          toCoords: [-0.38, 39.47],
          yearSpan: [1470, 1475],
          label: "The Queen & Pawn Double-Jump Modernize Speed",
          summary:
            "In 1475 Valencia, poets celebrated 'Scachs d'amor' where the weak Vizier piece transformed into the all-powerful Queen, cutting game length dramatically.",
          citations: ["wpChessHistory"],
        },
      },
      {
        placeName: "Valencia & Global Club Boards",
        coords: [-0.38, 39.47],
        year: 1475,
        eraLabel: "Fast Modern Queen Rules",
        headline:
          "Valencia's queen upgrade, castling, and printed rulebooks standardized one shared board played in every village",
        detail:
          "Notice the French 'fou' (jester), Russian 'slon' (elephant), and English 'rook' still preserve separate layers of the same Persian-Indian journey.",
        citations: ["wpChessHistory"],
      },
    ],
  },
  {
    slug: "lute-oud-sitar-and-guitar",
    title: "The Plucked Lute & Guitar: Persian Barbat to Pipa, Oud & Six Strings",
    everydayItem: "The Plucked Lute & Guitar",
    hook: "How pear-shaped Persian barbat lutes split east along silk caravans to become China's pipa and west to Cordoba's oud and Spain's guitar.",
    accentColor: "#D97706",
    theme: "craft-music-games",
    lenses: ["voices", "routes", "craft"],
    yearSpan: [500, 1850],
    summary:
      "Stringed music proves cultural contact audible in wood and wire: one Central Asian bent-neck lute became Tang dynasty court music via Kuqa and Andalusia's modal harmonies via Ziryab.",
    stops: [
      {
        placeName: "Ctesiphon & Khorasan Workshops",
        coords: [44.58, 33.09],
        year: 500,
        eraLabel: "Sasanian Barbat",
        headline:
          "Persian woodcarvers scooped light mulberry or walnut bodies into bent-neck four-stringed barbats",
        detail:
          "Court musicians like Barbad paired poetic meters to barbat frets, sending one caravan lineage northeast through Sogdiana and another southwest to Arab courts.",
        dossierSlug: "baghdad-house-of-wisdom-830",
        entitySlug: "sasanian-empire",
        citations: ["wpLuteOud"],
        arcToNext: {
          id: "trail-oud-1",
          kind: "trade",
          lenses: ["routes", "voices"],
          toName: "Kucha & Chang'an Silk Courts",
          toCoords: [108.94, 34.26],
          yearSpan: [500, 750],
          label: "Sogdian Lutenists Reshape Tang Orchestras",
          summary:
            "Carried via Kucha oases into Tang banquets, four-string bent-neck barbats became the Chinese pipa, Korean bipa, and Japanese biwa preserved in Nara.",
          citations: ["wpLuteOud", "wpChangan"],
        },
      },
      {
        placeName: "Chang'an Pear Garden & Nara",
        coords: [108.94, 34.26],
        year: 750,
        eraLabel: "Four-String Tang Pipa",
        headline:
          "Poets celebrated oasis pipa virtuosos holding the upright wooden lute horizontally across silk robes",
        detail:
          "A Persian-inlaid five-string biwa made of red sandalwood from Southeast Asia still rests intact in Japan's 8th-century Shosoin treasury at Nara.",
        dossierSlug: "changan-sogdiana-750",
        entitySlug: "shosoin-cypress-vault",
        citations: ["wpLuteOud", "wpChangan"],
        arcToNext: {
          id: "trail-oud-2",
          kind: "migration",
          lenses: ["voices", "routes"],
          toName: "Cordoba Courtyard of Ziryab",
          toCoords: [-4.78, 37.88],
          yearSpan: [780, 830],
          label: "Baghdad Virtuoso Ziryab Adds Fifth Red String",
          summary:
            "Bringing Baghdad modal maqam theory to Umayyad Cordoba, Kurdish-Iraqi master Ziryab plucked the oud ('al-ud', wood) with an eagle feather.",
          citations: ["wpLuteOud", "wpCordoba"],
        },
      },
      {
        placeName: "Cordoba Workshops (Al-Ud to Laude)",
        coords: [-4.78, 37.88],
        year: 830,
        eraLabel: "Five-Course Oud & Vihuela",
        headline:
          "Arabic 'al-ud' entered European ears directly as lute, laute, and alaude—adding frets and flat backs in Iberia",
        detail:
          "Meanwhile Perso-Central Asian long-necked tamburs entered north India alongside veenas, later evolving under Amir Khusrau's heritage into the three/many-string sitar.",
        dossierSlug: "cordoba-al-andalus-965",
        entitySlug: "mosque-cathedral-of-cordoba",
        citations: ["wpLuteOud", "wpCordoba"],
        arcToNext: {
          id: "trail-oud-3",
          kind: "craft",
          lenses: ["craft", "voices"],
          toName: "Seville & Madrid Guitar Shops",
          toCoords: [-3.7, 40.42],
          yearSpan: [1550, 1850],
          label: "Fan-Bracing & Six Single Strings Birth Modern Guitar",
          summary:
            "Almerian luthier Antonio de Torres widened spruce bodies and fan-braced soundboards around 1850, shaping folk, flamenco, and blues guitars worldwide.",
          citations: ["wpLuteOud"],
        },
      },
      {
        placeName: "Seville & Almeria Luthiers",
        coords: [-2.46, 36.84],
        year: 1850,
        eraLabel: "Six-String Concert Frame",
        headline:
          "From Delta blues to Andean charangos and Brazilian bossa nova, an ancient Persian-Andalusi family kept reinventing itself",
        detail:
          "Whether plucked inside a Kyoto shrine, a Cairo radio studio, or a Nashville workshop, modern strings carry shared Eurasian woodwork.",
        citations: ["wpLuteOud"],
      },
    ],
  },
  {
    slug: "cobalt-and-blue-porcelain",
    title: "Blue-and-White Porcelain: Persian Cobalt Ore to Jingdezhen & Delft",
    everydayItem: "Blue-and-White China",
    hook: "Why iconic 'Chinese' blue-and-white bowls required cobalt mined in central Iran, Arabic-inscribed kilns in Jiangxi, and Indonesian monsoon junks.",
    accentColor: "#0F62FE",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "beliefs"],
    yearSpan: [1280, 1660],
    summary:
      "Nothing on Earth looks more 'national' than Ming blue-and-white porcelain or Dutch Delftware—yet neither could exist without Persian cobalt ore meeting Chinese high-fire kaolin under Mongol overland trade.",
    stops: [
      {
        placeName: "Kashan Mines & Ilkhanate Kilns",
        coords: [51.44, 33.98],
        year: 1280,
        eraLabel: "'Mohammedan Blue' Cobalt Ore",
        headline:
          "Miners in Kashan extracted pure 'su-ma-li' cobalt ore that yielded vivid sapphire beneath high-temperature glaze",
        detail:
          "Persian potters had brushed cobalt onto white tin-glazed bowls since Abbasid Basra, but Mongol unified Eurasia let raw Kashan cobalt travel four thousand miles east.",
        dossierSlug: "karakorum-pax-mongolica-1254",
        entitySlug: "ilkhanate-iran",
        citations: ["wpPorcelainCobalt"],
        arcToNext: {
          id: "trail-blue-1",
          kind: "trade",
          lenses: ["craft", "routes"],
          toName: "Jingdezhen Imperial Kilns",
          toCoords: [117.18, 29.27],
          yearSpan: [1310, 1350],
          label: "Kashan Ore Meets Jiangxi 1,300°C Kaolin Clay",
          summary:
            "At Jingdezhen, artisans painted Persian cobalt under clear feldspar glaze onto translucent porcelain fired hotter than any European kiln could match.",
          citations: ["wpPorcelainCobalt"],
        },
      },
      {
        placeName: "Jingdezhen & Quanzhou Docks",
        coords: [117.18, 29.27],
        year: 1350,
        eraLabel: "Yuan Temple Vases & Arab Calligraphy",
        headline:
          "Jingdezhen kilns painted dragon scrolls alongside Arabic verses and Middle Eastern brass-ewer shapes for export",
        detail:
          "Waitlists of Persian and Southeast Asian orders prompted Chinese factories to mold porcelain inkstands, mosque lamps, and huge communal pilaf platters.",
        dossierSlug: "potosi-manila-1580",
        citations: ["wpPorcelainCobalt"],
        arcToNext: {
          id: "trail-blue-2",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Ayutthaya, Banten & Istanbul",
          toCoords: [106.15, -6.04],
          yearSpan: [1405, 1615],
          label: "Sunken Junks & Sultan Palaces Collect Ming Blue",
          summary:
            "Recovered by tens of thousands from Hoi An and Banten shipwrecks—and stacked 10,000-strong in Topkapi and Ardabil shrines—blue porcelain became Asia's prestige ware.",
          citations: ["wpPorcelainCobalt"],
        },
      },
      {
        placeName: "Topkapi Kitchens & Hirado Kilns",
        coords: [129.55, 33.37],
        year: 1615,
        eraLabel: "Korean Potters in Arita & Ottoman Palaces",
        headline:
          "When Ming transition disrupted Jingdezhen, displaced Korean-Japanese Arita kilns supplied Dutch ships instead",
        detail:
          "Blue-and-white dishes inspired Turkish Iznik tiles, Safavid Isfahan imitation wares, and Mexican Talavera Poblana pottery within a single lifetime.",
        dossierSlug: "hirado-ayutthaya-1615",
        entitySlug: "edo-porcelain-medicine-bottle",
        citations: ["wpPorcelainCobalt"],
        arcToNext: {
          id: "trail-blue-3",
          kind: "craft",
          lenses: ["craft"],
          toName: "Delft Pottery Yards",
          toCoords: [4.36, 52.01],
          yearSpan: [1620, 1660],
          label: "Delftware Mimics Jingdezhen With Tin Glaze",
          summary:
            "Unable to fire true kaolin yet, Dutch artisans covered brown clay in opaque white tin glaze before painting Chinese-style cobalt canals and windmills.",
          citations: ["wpPorcelainCobalt"],
        },
      },
      {
        placeName: "Delft Canal Workshops",
        coords: [4.36, 52.01],
        year: 1660,
        eraLabel: "Earthenware Delft Blue",
        headline:
          "'Delft Blue' turned a Persian-Chinese synthesis into a Dutch civic emblem—until Saxony cracked true kaolin in 1708",
        detail:
          "Your grandma's blue-and-white willow saucer joins Persian cobalt chemistry, Chinese porcelain fire, Japanese Arita kilns, and Dutch maritime trade on one plate.",
        dossierSlug: "amsterdam-finance-1602",
        citations: ["wpPorcelainCobalt"],
      },
    ],
  },
  {
    slug: "silk-dye-and-drawloom",
    title: "Silk & Programmable Looms: Han Drawlooms to Punch-Card Software",
    everydayItem: "Silk & Woven Textiles",
    hook: "How ancient Chinese drawlooms taught mechanical pattern storage to Persia and France—giving Charles Babbage the punch cards behind computing.",
    accentColor: "#147D64",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "voices"],
    yearSpan: [-150, 1835],
    summary:
      "Textiles were humanity's first binary memory. Before silicon chips, weavers coded complex brocade patterns as 'up' or 'down' warp threads—passing pattern-lifting drawlooms across Eurasia straight into modern data punch cards.",
    stops: [
      {
        placeName: "Chengdu & Han Loom Workshops",
        coords: [104.07, 30.67],
        year: -150,
        eraLabel: "Multiple-Harness Figure Drawloom",
        headline:
          "Han tomb models reveal multi-pedal pattern looms weaving repeating cloud and phoenix brocades in silk",
        detail:
          "A second weaver sitting atop a tall drawloom frame pulled coded pattern harnesses above the shuttle—weaving repeatable pixel-like motifs millennia before photography.",
        dossierSlug: "changan-silk-road-126bce",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-loom-1",
          kind: "craft",
          lenses: ["routes", "craft"],
          toName: "Bukhara, Zandan & Yazd",
          toCoords: [64.42, 39.77],
          yearSpan: [200, 950],
          label: "Sogdian & Persian Zilu Master Drawlooms",
          summary:
            "Weavers in Bukhara and Yazd bred local silk workshops that exported pearl-roundel Sogdian brocades to Nara temples and Rhineland cathedrals.",
          citations: ["wpSilkDrawloom", "wpChangan"],
        },
      },
      {
        placeName: "Bukhara & Yazd Weaving Quarters",
        coords: [64.42, 39.77],
        year: 950,
        eraLabel: "Sogdian & Abbasid Tiraz Silks",
        headline:
          "Koranic and imperial tiraz inscriptions woven into Zandaniji silk set pattern fashion from Samarkand to Palermo",
        detail:
          "Drawboy pattern-reading traditions traveled from Syria and Sicily straight north into Renaissance Italian velvet looms of Lucca, Venice, and Lyon.",
        dossierSlug: "samanid-bukhara-950",
        entitySlug: "bukhara-mint",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-loom-2",
          kind: "craft",
          lenses: ["craft", "voices"],
          toName: "Lyon Silk Quarter (Croix-Rousse)",
          toCoords: [4.83, 45.77],
          yearSpan: [1725, 1804],
          label: "Falcon & Jacquard Automate Loom Harness With Punch Cards",
          summary:
            "French weavers Basile Bouchon, Jean-Baptiste Falcon, and Joseph-Marie Jacquard replaced the high drawboy with looped pasteboard punch cards: hole = lift warp, solid = keep down.",
          citations: ["wpSilkDrawloom"],
        },
      },
      {
        placeName: "Lyon Croix-Rousse & Manchester",
        coords: [4.83, 45.77],
        year: 1804,
        eraLabel: "Binary Pasteboard Cards",
        headline:
          "Jacquard's 24,000-card portrait weave stunned Charles Babbage and Ada Lovelace as 'weaving algebraic patterns'",
        detail:
          "Angry Lyon silk-weavers (Canuts) revolted against falling piecework wages even as Herman Hollerith adapted exact card-hole grids for the 1890 census and IBM.",
        dossierSlug: "manchester-steam-1785",
        citations: ["wpSilkDrawloom"],
        arcToNext: {
          id: "trail-loom-3",
          kind: "science",
          lenses: ["craft"],
          toName: "London & Computing Workshops",
          toCoords: [-0.13, 51.51],
          yearSpan: [1804, 1835],
          label: "Silk Memory Becomes Mechanical Program Storage",
          summary:
            "Ada Lovelace wrote in 1843 that Babbage's Analytical Engine 'weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves'.",
          citations: ["wpSilkDrawloom", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Manchester Mills & Analytical Engine",
        coords: [-2.24, 53.48],
        year: 1835,
        eraLabel: "From Silk Warp to Binary Code",
        headline:
          "Every software bit traces its ancestry back to a textile weaver encoding silk warp threads up (1) or down (0)",
        detail:
          "Textile workshops were the bridge joining East Asian craft engineering to West Asian symmetry and digital binary memory.",
        dossierSlug: "manchester-steam-1785",
        citations: ["wpSilkDrawloom"],
      },
    ],
  },
  {
    slug: "arch-vault-and-dome",
    title: "The Arch & Dome: Roman Poured Concrete to Hagia Sophia, Florence & Agra",
    everydayItem: "The Vault & Dome",
    hook: "How volcanic concrete domes in Rome taught pendentives in Istanbul, pointed brick double-shells in Samarkand, and marble beauty in Agra.",
    accentColor: "#B45309",
    theme: "faiths-ideas",
    lenses: ["beliefs", "craft", "routes"],
    yearSpan: [125, 1648],
    summary:
      "Spanning sacred spaces without interior columns pushed structural engineers from Rome and Ctesiphon to Samarkand and Agra to share rib physics, mortar chemistry, and double-shell vaults across empires.",
    stops: [
      {
        placeName: "Rome Pantheon Oculus",
        coords: [12.48, 41.9],
        year: 125,
        eraLabel: "Step-Ringed Poured Concrete Dome",
        headline:
          "Apollodorus of Damascus and Roman builders mixed volcanic pozzolana ash with light pumice near the 43-meter oculus",
        detail:
          "Grading aggregate density from heavy travertine at base to featherweight pumice at top allowed an unreinforced dome that still stands unbroken nearly two millennia later.",
        dossierSlug: "rome-kushan-han-150",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-dome-1",
          kind: "craft",
          lenses: ["beliefs", "craft"],
          toName: "Constantinople (Hagia Sophia)",
          toCoords: [28.98, 41.01],
          yearSpan: [125, 537],
          label: "Anthemius & Isidore Lift Round Domes Over Squares",
          summary:
            "Geometers Anthemius of Tralles and Isidore of Miletus balanced Hagia Sophia's vast brick dome on four curved triangular pendentives above light windows.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Constantinople Hagia Sophia",
        coords: [28.98, 41.01],
        year: 537,
        eraLabel: "Byzantine & Sinan Synthesis",
        headline:
          "Soaring pendentives carried brick arches over square halls, later studied masterfully by Ottoman architect Mimar Sinan",
        detail:
          "Fired hollow Rhodes bricks and crushed-tile hydraulic mortar kept Hagia Sophia light enough to endure centuries of earthquakes—a schoolbook for Islamic domed mosques.",
        dossierSlug: "justinian-plague-541",
        citations: ["wpArchDome", "wpConstantinople"],
        arcToNext: {
          id: "trail-dome-2",
          kind: "trade",
          lenses: ["craft", "routes"],
          toName: "Samarkand & Florence Double Shells",
          toCoords: [66.96, 39.65],
          yearSpan: [1088, 1445],
          label: "Double-Shell Brick Ribs Solve Tall Height Without Timber",
          summary:
            "Seljuk Isfahan, Timurid Samarkand, and Brunelleschi in Florence independently perfected self-supporting inner-and-outer double brick shells.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Samarkand & Florence",
        coords: [66.96, 39.65],
        year: 1445,
        eraLabel: "Timurid Herringbone Double Dome",
        headline:
          "Tile-clad Gur-e-Amir ribs rose alongside Florence's cathedral dome in the very same generation without central scaffolding",
        detail:
          "Using spiraling herringbone brickwork and wooden tension rings, builders pushed domes ever taller and bluer along caravan capitals.",
        dossierSlug: "samarkand-herat-1445",
        citations: ["wpArchDome"],
        arcToNext: {
          id: "trail-dome-3",
          kind: "migration",
          lenses: ["beliefs", "craft"],
          toName: "Agra & Mughal Delhi",
          toCoords: [78.04, 27.18],
          yearSpan: [1526, 1648],
          label: "Timurid Double-Dome Meets Indian Stonecraft",
          summary:
            "Mughal architects Ustad Ahmad Lahori paired Samarkand's high onion outer shell over Indian sandstone, red jali screens, and lotus finials at Humayun's Tomb and Taj Mahal.",
          citations: ["wpArchDome"],
        },
      },
      {
        placeName: "Agra (Taj Mahal & Sandstone Vaults)",
        coords: [78.04, 27.18],
        year: 1648,
        eraLabel: "Bulbous Double-Shell Marble",
        headline:
          "Makrana marble inlaid with Baghdadi, Deccani, and Badakhshan stones sealed a thousand years of arched geometry",
        detail:
          "Standing inside the Taj's inner chamber reveals a calm lower ceiling while an outer double shell towers 35 meters higher against the Yamuna sky.",
        dossierSlug: "deccan-surat-1665",
        citations: ["wpArchDome"],
      },
    ],
  },
  {
    slug: "astrolabe-and-star-chart",
    title: "The Astrolabe & Star Chart: Brass Sky-Computers Across Faiths & Seas",
    everydayItem: "The Star Chart & GPS Ancestor",
    hook: "How stereographic brass astrolabes made by Alexandrian, Baghdadi, Andalusi, and Timurid astronomers guided ocean navigation and modern coordinates.",
    accentColor: "#2563EB",
    theme: "faiths-ideas",
    lenses: ["beliefs", "craft", "routes"],
    yearSpan: [370, 1543],
    summary:
      "A brass astrolabe worked like a mechanical sky computer—fitting horizon altitude circles, interchangeable latitude plates, and zodiac pointers into a traveler's pocket across mosques, synagogues, monasteries, and ships.",
    stops: [
      {
        placeName: "Alexandria & Harran Observers",
        coords: [29.91, 31.2],
        year: 370,
        eraLabel: "Theon & Hypatia's Plane Sphere",
        headline:
          "Theon and Hypatia flattened three-dimensional star spheres cleanly onto flat engraved brass plates",
        detail:
          "Because stereographic projection maps every horizon circle onto an exact circle or straight line, star angles could be computed with ruler and compass.",
        dossierSlug: "alexandria-maurya-250bce",
        citations: ["wpAstrolabe", "wpAlexandriaMaurya"],
        arcToNext: {
          id: "trail-astro-1",
          kind: "science",
          lenses: ["beliefs", "routes"],
          toName: "Cordoba & Toledo Workshops",
          toCoords: [-4.78, 37.88],
          yearSpan: [780, 1060],
          label: "Abbasid Brass Makers Refine Latitude Timetables",
          summary:
            "Masters like Mariam al-Ijliya in Aleppo and al-Zarqali in Toledo built multi-latitude universal plates solving dawn prayer and planetary positions alike.",
          citations: ["wpAstrolabe", "wpCordoba"],
        },
      },
      {
        placeName: "Toledo & Cordoba Brass Mints",
        coords: [-4.02, 39.86],
        year: 1060,
        eraLabel: "Universal Azafea Plate",
        headline:
          "Al-Zarqali created the Azafea astrolabe requiring no heavy bag of interchangeable city plates",
        detail:
          "Hebrew, Arabic, and Latin-inscribed brass astrolabes—like the bilingual Toledan pieces carrying Arabic stars beside Latin months—served three faith communities side by side.",
        dossierSlug: "cordoba-al-andalus-965",
        entitySlug: "taifa-of-cordoba",
        citations: ["wpAstrolabe", "wpCordoba"],
        arcToNext: {
          id: "trail-astro-2",
          kind: "science",
          lenses: ["beliefs", "craft"],
          toName: "Samarkand & Jaipur Stone Yantras",
          toCoords: [66.96, 39.65],
          yearSpan: [1259, 1437],
          label: "Maragheh & Ulugh Beg Compute New Star Catalogs",
          summary:
            "Maragheh and Samarkand's colossal meridian sextant recalculated almost a thousand stars from scratch, inspiring Sawai Jai Singh's Jaipur stone Jantar Mantar.",
          citations: ["wpAstrolabe"],
        },
      },
      {
        placeName: "Samarkand Meridian Trench",
        coords: [66.96, 39.65],
        year: 1437,
        eraLabel: "Zij-i-Sultani Star Tables",
        headline:
          "Ulugh Beg, Ali Qushji, and Jamshid al-Kashi measured the sidereal year to within 58 seconds of modern atomic values",
        detail:
          "Following Timurid collapse, Ali Qushji carried Samarkand tables directly to Istanbul while Humayun and Jai Singh cast towering brass astrolabes in Delhi and Lahore.",
        dossierSlug: "samarkand-herat-1445",
        entitySlug: "ali-qushji",
        citations: ["wpAstrolabe"],
        arcToNext: {
          id: "trail-astro-3",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Lisbon & Indian Ocean Navigators",
          toCoords: [-9.14, 38.72],
          yearSpan: [1480, 1543],
          label: "Mariner's Perforated Astrolabe Crosses Open Oceans",
          summary:
            "Pairing Indian-Arab kamal latitude strings with Lisbon's heavy perforated brass wind-astrolabe let navigators measure midday sun height over pitching decks.",
          citations: ["wpAstrolabe", "wpSpices"],
        },
      },
      {
        placeName: "Lisbon, Malindi & Goa Decks",
        coords: [-9.14, 38.72],
        year: 1543,
        eraLabel: "Mariner's Wind-Astrolabe",
        headline:
          "Open-spoked brass rings dropped wind resistance so sailors measured latitude far outside sight of shore",
        detail:
          "From Hypatia's brass sky plate to Ahmad ibn Majid's star-altitude tables and modern satellite geodesy, human navigation always started by naming overhead stars.",
        dossierSlug: "year-1543",
        citations: ["wpAstrolabe"],
      },
    ],
  },
  {
    slug: "botanical-garden-and-paradise",
    title: "The Botanical Garden: Persian Paradise & Chinampas to Spice Sanctuaries",
    everydayItem: "The Botanical Garden",
    hook: "How 'paradise' entered world languages from Persian four-quarter walled gardens—meeting Aztec medicine parks and Padua's first living herbariums.",
    accentColor: "#15803D",
    theme: "faiths-ideas",
    lenses: ["beliefs", "craft", "peoples"],
    yearSpan: [-539, 1787],
    summary:
      "Notice how the English word 'paradise' literally translates the Old Persian 'pairidaeza'—meaning a walled irrigated garden. Living plant collections connected imperial botany, herbal pharmacies, and public parks worldwide.",
    stops: [
      {
        placeName: "Pasargadae Four-Quarter Garden",
        coords: [53.18, 30.2],
        year: -539,
        eraLabel: "The Original 'Pairidaeza' Charbagh",
        headline:
          "Persian kings laid out limestone water runnels in four quadrants planted with pomegranates, almonds, and cypress",
        detail:
          "Xenophon marvelled that Cyrus cultivated trees from distant provinces inside his pairidaeza—passing the Persian word into Greek paradeisos and English paradise.",
        dossierSlug: "persepolis-cyrus-539bce",
        citations: ["wpBotanicalGarden"],
        arcToNext: {
          id: "trail-garden-1",
          kind: "ecology",
          lenses: ["beliefs", "craft"],
          toName: "Chapultepec & Tenochtitlan Chinampas",
          toCoords: [-99.18, 19.42],
          yearSpan: [1450, 1519],
          label: "Parallel Aztec Living Herbarium at Huaxtepec",
          summary:
            "Long before Europe's first university garden, Nezahualcoyotl and Moctezuma I cultivated hundreds of medicinal highland and lowland species with stone irrigation in Mexico.",
          citations: ["wpBotanicalGarden", "wpTenochtitlan"],
        },
      },
      {
        placeName: "Chapultepec & Huaxtepec, Mexico",
        coords: [-99.18, 19.42],
        year: 1467,
        eraLabel: "Aztec Living Medicinal Herbarium",
        headline:
          "Nahua physicians transplanted tropical healing flowers beside terraced aqueducts decades before Paduan gardens opened",
        detail:
          "Recorded in 1552 in the Badianus Herbal by Nahua scholar Martin de la Cruz, Mexico's botanical classification stunned visiting Renaissance herbalists.",
        dossierSlug: "tenochtitlan-1519",
        entitySlug: "chinampas-maize-chili-amaranth-gardens",
        citations: ["wpBotanicalGarden", "wpTenochtitlan"],
        arcToNext: {
          id: "trail-garden-2",
          kind: "science",
          lenses: ["craft", "beliefs"],
          toName: "Padua Orto Botanico",
          toCoords: [11.88, 45.4],
          yearSpan: [1520, 1545],
          label: "University Medical Faculty Plants a Teaching Circle",
          summary:
            "Venetian senators founded Padua's circular walled botanical garden in 1545—explicitly echoing four-quadrant beds to teach medical students real plants instead of bad copies.",
          citations: ["wpBotanicalGarden"],
        },
      },
      {
        placeName: "Padua Orto Botanico",
        coords: [11.88, 45.4],
        year: 1545,
        eraLabel: "World's Oldest Continuous University Garden",
        headline:
          "Inside brick walls guarded against herbal thieves, Venetian ships brought lilacs, jasmine, and potatoes to flower",
        detail:
          "Still flourishing on its 1545 ground plan today, Padua hosted Europe's earliest surviving cultivated chaste trees, sycamores, and American succulents.",
        dossierSlug: "florence-venice-anatomy-1510",
        entitySlug: "padua-botanical-garden",
        citations: ["wpBotanicalGarden"],
        arcToNext: {
          id: "trail-garden-3",
          kind: "crop",
          lenses: ["routes", "shocks"],
          toName: "Shibpur (Calcutta) & Buitenzorg",
          toCoords: [88.3, 22.56],
          yearSpan: [1787, 1859],
          label: "Acclimatization Networks Shuttle Cinchona & Rubber",
          summary:
            "Colonial botany gardens in Calcutta, Kew, and Java tested Andean cinchona quinine, Wuyi tea, and Amazonian rubber—turning plant science into global empire and public parks.",
          citations: ["wpBotanicalGarden", "wpTeaTrade"],
        },
      },
      {
        placeName: "Shibpur Botanical Garden, Howrah",
        coords: [88.3, 22.56],
        year: 1787,
        eraLabel: "Giant Banyan & Botanical Exchange",
        headline:
          "With William Roxburgh and Indian botanical artists like Vishnupersaud, Asian flora was cataloged in shimmering watercolors",
        detail:
          "Walk through any public park today and its shaded four-way paths, labeled beds, and globe-trotting trees keep alive a Persian-Nahua-Paduan-Bengali chain.",
        dossierSlug: "bengal-cosmopolis-1913",
        citations: ["wpBotanicalGarden"],
      },
    ],
  },
  {
    slug: "quinine-and-artemisinin",
    title: "Malaria Fever Pill: Cold-Soaked Qinghao & Andean Bark to Artemisinin",
    everydayItem: "Malaria Fever Pill",
    hook: "How fourth-century Daoist herb manuals and Quechua fever-bark harvesters shaped modern antimalarial chemistry across four continents.",
    accentColor: "#0F766E",
    theme: "science-medicine",
    lenses: ["craft", "voices", "peoples"],
    yearSpan: [320, 1972],
    summary:
      "Every modern malaria tablet traces back to two distinct botanical traditions: Ge Hong's 340 CE cold-water qinghao extract in south China and Andean quina-quina bark from Loja—later united by colonial alkaloid plantations, swadeshi chemists in Calcutta, and Tu Youyou's cold-ether breakthrough.",
    stops: [
      {
        placeName: "Jiankang & Lingnan Marshes",
        coords: [118.79, 32.06],
        year: 320,
        eraLabel: "Cold-Water Qinghao Infusion",
        headline:
          "Ge Hong warned readers never to boil sweet wormwood, prescribing cold wrung juice for intermittent fevers",
        detail:
          "Inside Zhouhou Beiji Fang, Ge Hong preserved a temperature-sensitive extraction trick—cold-soaking Artemisia annua leaves—that survived intact for sixteen centuries.",
        dossierSlug: "beijing-artemisinin-science-1972",
        entitySlug: "ge-hong-jin-physician",
        citations: ["wpArtemisinin", "wpHistoryOfScience"],
        arcToNext: {
          id: "trail-quinine-1",
          kind: "science",
          lenses: ["routes", "peoples"],
          toName: "Loja & Lima, Viceroyalty of Peru",
          toCoords: [-79.2, -4.0],
          yearSpan: [1630, 1640],
          label: "Quechua Fever Bark Enters Global Pharmacies",
          summary:
            "Meanwhile in the cloud forests of Loja, Andean healers used quina-quina bark against shivering fevers long before Jesuit traders shipped cinchona chests to Rome and Beijing.",
          citations: ["wpCinchona", "wpQuinine"],
        },
      },
      {
        placeName: "Loja & Lima, Andes",
        coords: [-79.2, -4.0],
        year: 1640,
        eraLabel: "Quechua Quina-Quina Bark",
        headline:
          "Cloud-forest bark harvesters supplied the alkaloid quinine that later armed empires and saved millions from malaria",
        detail:
          "Shipped through Callao as 'Jesuit's bark', cinchona trees were stripped across Ecuador and Peru while botanists like José Celestino Mutis and local collectors mapped species altitude by altitude.",
        dossierSlug: "loja-cinchona-botany-1640",
        entitySlug: "quinine-alkaloid-medicine",
        citations: ["wpCinchona", "wpQuinine"],
        arcToNext: {
          id: "trail-quinine-2",
          kind: "science",
          lenses: ["craft", "voices"],
          toName: "Calcutta & Nilgiri Plantations",
          toCoords: [88.36, 22.57],
          yearSpan: [1860, 1905],
          label: "Alkaloid Gardens & Swadeshi Pharmaceutical Labs",
          summary:
            "British plantations moved Andean cinchona seeds to Darjeeling and the Nilgiris while Prafulla Chandra Ray built Bengal Chemical in Calcutta to break imported drug monopolies.",
          citations: ["wpQuinine", "wpHistoryOfScience"],
        },
      },
      {
        placeName: "Calcutta & Nilgiri Hills",
        coords: [88.36, 22.57],
        year: 1892,
        eraLabel: "Indigenous Alkaloid Chemistry",
        headline:
          "P. C. Ray and Bengal chemists turned botanical pharmacology into self-reliant laboratory production",
        detail:
          "Working in Presidency College and Bengal Chemical & Pharmaceutical Works, Ray trained a generation of Indian chemists to standardize febrifuges and clinical salts locally.",
        dossierSlug: "calcutta-dhaka-physics-1924",
        entitySlug: "pc-ray-swadeshi-chemistry",
        citations: ["wpQuinine", "wpHistoryOfScience"],
        arcToNext: {
          id: "trail-quinine-3",
          kind: "science",
          lenses: ["craft", "voices"],
          toName: "Beijing & Kunming Project 523",
          toCoords: [116.4, 39.9],
          yearSpan: [1967, 1972],
          label: "Drug-Resistant Malaria Drives Return to Ge Hong",
          summary:
            "When Plasmodium falciparum developed widespread chloroquine resistance, Tu Youyou's Project 523 team re-read Ge Hong's 340 CE cold-soak instruction and switched from boiling water to low-temperature ether.",
          citations: ["wpArtemisinin"],
        },
      },
      {
        placeName: "Beijing & Kunming Laboratories",
        coords: [116.4, 39.9],
        year: 1972,
        eraLabel: "Cold-Ether Qinghaosu Isolation",
        headline:
          "Tu Youyou's low-temperature extraction isolated crystalline artemisinin after 190 failed boiling trials",
        detail:
          "Confirmed first on mice and then tested by Tu Youyou on herself before clinical field trials in Hainan, artemisinin combination therapy became the frontline global cure for malaria.",
        dossierSlug: "beijing-artemisinin-science-1972",
        entitySlug: "artemisinin-molecule",
        citations: ["wpArtemisinin", "wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "crucible-steel-wootz-iron",
    title: "Steel Blade & Spring: Nok Furnaces & Kushite Slag to Wootz Crucibles",
    everydayItem: "Steel Blade & Spring",
    hook: "How West African natural-draft furnaces, Nile bloomeries, and Deccan crucible-steel cakes forged the world's finest edged steel.",
    accentColor: "#475569",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "peoples"],
    yearSpan: [-500, 1820],
    summary:
      "Long before Bessemer converters, African and South Asian metallurgists mastered high-temperature smelting. From Nok and Meroë's towering slag heaps to Tamil and Telangana crucible cakes exported westward as 'Damascus' blades, steel traveled through workshops from Nigeria to Mysore and Sheffield.",
    stops: [
      {
        placeName: "Taruga & Nok River Valley",
        coords: [8.03, 9.5],
        year: -500,
        eraLabel: "Early West African Iron Smelting",
        headline:
          "Taruga's clay shaft furnaces smelted iron ore alongside terracotta sculptors centuries before classical Rome",
        detail:
          "Excavated tuyeres and slag pits across central Nigeria show Nok ironworkers firing high-heat bloomeries alongside their celebrated hollow-coil terracotta figures.",
        dossierSlug: "nok-niger-iron-400bce",
        entitySlug: "taruga-iron-site",
        citations: ["wpNokCulture"],
        arcToNext: {
          id: "trail-steel-1",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Meroë, Kingdom of Kush",
          toCoords: [33.74, 16.93],
          yearSpan: [-300, 25],
          label: "Sub-Saharan Iron & Nile Bloomery Expansion",
          summary:
            "On the middle Nile, Kushite smiths turned Meroë into a royal ironworking hub whose vast black slag mounds still flank sandstone pyramids.",
          citations: ["wpNokCulture", "wpWootzSteel"],
        },
      },
      {
        placeName: "Meroë, Kingdom of Kush",
        coords: [33.74, 16.93],
        year: -25,
        eraLabel: "Nile Slag Mounds & Iron Workshops",
        headline:
          "Kushite furnaces supplied hoes, spearheads, and masonry chisels along Nubian-Red Sea trade corridors",
        detail:
          "Meroitic workshops used bellowed shaft furnaces lined with refractory clay, fueling monumental temple carving and desert defense.",
        dossierSlug: "meroe-kush-25bce",
        entitySlug: "kushite-iron-state",
        citations: ["wpWootzSteel"],
        arcToNext: {
          id: "trail-steel-2",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Kodumanal & Madurai, Tamilakam",
          toCoords: [78.11, 9.92],
          yearSpan: [-100, 200],
          label: "Red Sea Merchants Load Indian Crucible Steel",
          summary:
            "Greek and Roman ships riding the summer monsoon to Muziris and South India carried home 'Indian iron and steel' forged in sealed clay crucibles.",
          citations: ["akPeriplus", "wpWootzSteel"],
        },
      },
      {
        placeName: "Kodumanal, Golconda & Madurai",
        coords: [78.11, 9.92],
        year: 200,
        eraLabel: "Tamil Urukku & Deccan Crucible Cakes",
        headline:
          "Sealed clay crucibles packed with wrought iron and charred leaves melted into banded ultra-high-carbon wootz ingots",
        detail:
          "Called urukku in Tamil and hukka-metal in Telangana, slow-cooled crucible cakes developed microscopic carbide bands that Damascus and Persian bladesmiths forged into watered patterns.",
        dossierSlug: "madurai-sangam-literature-200",
        entitySlug: "wootz-crucible-steel",
        citations: ["wpWootzSteel", "akPeriplus"],
        arcToNext: {
          id: "trail-steel-3",
          kind: "science",
          lenses: ["craft", "voices"],
          toName: "Seringapatam & Sheffield Foundries",
          toCoords: [76.69, 12.42],
          yearSpan: [1792, 1820],
          label: "Mysore Furnace Surveys Reach European Metallurgists",
          summary:
            "Francis Buchanan documented Mysore's conical steel furnaces in 1800, sending ingots to London where Michael Faraday analyzed their trace chemistry.",
          citations: ["akBuchanan1", "wpWootzSteel", "plFaraday"],
        },
      },
      {
        placeName: "Seringapatam & Sheffield",
        coords: [76.69, 12.42],
        year: 1800,
        eraLabel: "Buchanan's Survey & Faraday's Alloys",
        headline:
          "South Indian crucible cakes prompted Michael Faraday's 1819 alloy experiments in London",
        detail:
          "Before British disarming and charcoal restrictions shuttered rural Indian furnaces, wootz cakes helped launch modern alloy metallurgy and precision springs.",
        dossierSlug: "mysore-malabar-1792",
        entitySlug: "tipu-sultan",
        citations: ["akBuchanan1", "wpWootzSteel", "plFaraday"],
      },
    ],
  },
  {
    slug: "salt-caravans-and-monopolies",
    title: "A Pinch of Salt: Qi Brine Taxes, Saharan Slabs & the Dandi March",
    everydayItem: "A Pinch of Salt",
    hook: "How table salt funded ancient Chinese armies, built Saharan caravan cities, and sparked one of the twentieth century's sharpest anti-colonial marches.",
    accentColor: "#0369A1",
    theme: "kitchen-crops",
    lenses: ["routes", "peoples", "voices"],
    yearSpan: [-650, 1930],
    summary:
      "Salt preserves food and keeps human nerves firing—making whoever controls brine wells or desert salt pans master of state revenue. From Guan Zhong's 7th-century BCE salt monopoly and Song percussion-drilled boreholes to Taghaza's salt-block houses and Gandhi's 1930 boil at Dandi, salt traces power from the ground up.",
    stops: [
      {
        placeName: "Linzi, State of Qi",
        coords: [118.3, 36.82],
        year: -650,
        eraLabel: "Guan Zhong's Fiscal Salt Monopoly",
        headline:
          "Qi's chancellor taxed coastal sea-salt boiling instead of overt poll taxes, turning brine into quiet state revenue",
        detail:
          "Recorded in the Guanzi, state salt licensing let Qi equip iron-tipped plows and bronze-fittings armies without triggering immediate peasant tax revolts.",
        dossierSlug: "zhou-iron-chariots-650bce",
        entitySlug: "guan-zhong",
        citations: ["wpSaltHistory"],
        arcToNext: {
          id: "trail-salt-1",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Zigong & Kaifeng Salt Bureau",
          toCoords: [114.3, 34.8],
          yearSpan: [1041, 1080],
          label: "Bamboo Percussion Drills Tap Deep Brine",
          summary:
            "By the Northern Song, Sichuan engineers drilled kilometer-deep wells using bamboo cable rigs and issued paper salt-vouchers traded in Kaifeng.",
          citations: ["wpSaltHistory"],
        },
      },
      {
        placeName: "Kaifeng & Zigong Brine Wells",
        coords: [114.3, 34.8],
        year: 1080,
        eraLabel: "Bamboo Boreholes & Salt Certificates",
        headline:
          "Song paper salt certificates (yan-yin) turned Sichuan deep brine and coastal pans into liquid mercantile credit",
        detail:
          "Sichuan saltworkers piped natural gas through bamboo tubes to boil underground brine, while frontier merchants redeemed Kaifeng vouchers for tea and grain.",
        dossierSlug: "kaifeng-song-1080",
        entitySlug: "song-kaifeng-metropolis",
        citations: ["wpSaltHistory"],
        arcToNext: {
          id: "trail-salt-2",
          kind: "trade",
          lenses: ["routes", "peoples"],
          toName: "Taghaza & Djenné, Sahara–Niger",
          toCoords: [-4.58, 13.9],
          yearSpan: [1200, 1352],
          label: "Saharan Camel Caravans Trade Salt Slabs for Gold",
          summary:
            "In waterless Taghaza, enslaved miners cut thick crystalline salt slabs loaded onto camels bound south across Timbuktu to Niger River markets.",
          citations: ["wpSaltHistory", "wpTimbuktu"],
        },
      },
      {
        placeName: "Taghaza & Djenné-jeno",
        coords: [-4.58, 13.9],
        year: 1325,
        eraLabel: "Saharan Rock-Salt Slab Economy",
        headline:
          "Ibn Battuta marveled at desert houses built from blocks of rock salt and camel skins where water was rarer than gold",
        detail:
          "Across the inland Niger delta, savanna farmers traded millet, shea butter, and Bure gold dust for Saharan salt bars essential for cattle and human survival.",
        dossierSlug: "djenne-jeno-niger-delta-1050",
        entitySlug: "taghaza-salt-mines",
        citations: ["wpSaltHistory", "wpTimbuktu"],
        arcToNext: {
          id: "trail-salt-3",
          kind: "conflict",
          lenses: ["voices", "shocks"],
          toName: "Sabarmati to Dandi, Gujarat",
          toCoords: [72.8, 20.89],
          yearSpan: [1882, 1930],
          label: "Imperial Salt Excise Broken on the Gujarat Coast",
          summary:
            "Colonial salt monopolies barred coastal families from gathering wild sea salt until March–April 1930, when 78 marchers walked 390 kilometers to Dandi.",
          citations: ["wpSaltHistory", "plGandhiFamous"],
        },
      },
      {
        placeName: "Sabarmati to Dandi",
        coords: [72.8, 20.89],
        year: 1930,
        eraLabel: "Satyagraha & Natural Salt Pans",
        headline:
          "Scooping natural mud-crusted sea salt at Dandi turned an everyday seasoning into an empire-shaking act of civil defiance",
        detail:
          "Supported by coastal villagers and women salt-makers led by Sarojini Naidu at Dharasana, the Salt March broke the legitimacy of colonial taxation.",
        dossierSlug: "india-partition-1947",
        entitySlug: "mahatma-gandhi",
        citations: ["wpSaltHistory", "plGandhiFamous"],
      },
    ],
  },
  {
    slug: "water-commons-qanats-subak",
    title: "Irrigation Canal & Terrace: Karez Tunnels, Suka Kollu & Subak Commons",
    everydayItem: "Irrigation Canal & Terrace",
    hook: "How four regions solved drought, frost, and flood without fossil pumps—through gravity tunnels, thermal raised beds, water temples, and lake gardens.",
    accentColor: "#0284C7",
    theme: "faiths-ideas",
    lenses: ["craft", "peoples", "beliefs"],
    yearSpan: [400, 1519],
    summary:
      "Every green valley in an arid desert or volcanic island hides an engineered water commons. From Central Asian karez tunnels that beat desert evaporation to Andean thermal canals, Balinese subak water temples, and Aztec chinampas, communities governed water through shared calendars and engineering.",
    stops: [
      {
        placeName: "Turpan Basin & Iranian Plateau",
        coords: [89.18, 42.95],
        year: 400,
        eraLabel: "Gravity Karez / Qanat Tunnels",
        headline:
          "Gently sloped underground tunnels tapped mountain snowmelt aquifers without losing a drop to desert sun",
        detail:
          "Dug by specialist muqannis down vertical maintenance shafts, qanat and karez chains turned hyper-arid oasis depressions like Turpan into grape and cotton gardens.",
        dossierSlug: "khotan-turfan-oasis-400",
        entitySlug: "turpan-karez-canals",
        citations: ["wpQanat"],
        arcToNext: {
          id: "trail-water-1",
          kind: "ecology",
          lenses: ["craft", "peoples"],
          toName: "Tiwanaku, Lake Titicaca Altiplano",
          toCoords: [-68.67, -16.55],
          yearSpan: [500, 850],
          label: "High-Altitude Thermal Water Engineering",
          summary:
            "At 3,850 meters above sea level on the Bolivian altiplano, Tiwanaku farmers used water-filled canals as solar heat batteries against lethal night frost.",
          citations: ["wpQanat"],
        },
      },
      {
        placeName: "Tiwanaku, Lake Titicaca",
        coords: [-68.67, -16.55],
        year: 750,
        eraLabel: "Suka Kollu Raised Fields",
        headline:
          "Heat-retaining canals between raised potato beds raised nighttime air temperatures and composted rich algae silt",
        detail:
          "Covering thousands of hectares around Lake Titicaca, suka kollu beds shielded crops from freezing highland nights while sheltering fish and edible aquatic plants.",
        dossierSlug: "tiwanaku-wari-750",
        entitySlug: "tiwanaku-metropolis",
        citations: ["wpSubak"],
        arcToNext: {
          id: "trail-water-2",
          kind: "ecology",
          lenses: ["beliefs", "peoples"],
          toName: "Pakerisan River Valleys, Bali",
          toCoords: [115.31, -8.43],
          yearSpan: [1000, 1100],
          label: "Volcanic Weir & Temple Water-Sharing Calendars",
          summary:
            "Across Bali's steep gorges, autonomous subak farmer associations coordinated planting and fallow flooding through ritual mountain water temples.",
          citations: ["wpSubak"],
        },
      },
      {
        placeName: "Pakerisan & Batur Valleys, Bali",
        coords: [115.31, -8.43],
        year: 1071,
        eraLabel: "Democratic Subak Water Temples",
        headline:
          "Copper-plate inscriptions from 1071 CE record subak farmers routing mountain tunnels and starving rice pests through synchronized fallows",
        detail:
          "By staggering water releases upstream and downstream, subak councils balanced water scarcity against pest outbreaks—a commons logic that failed when 1970s planners replaced it.",
        dossierSlug: "bali-subak-temples-1071",
        entitySlug: "bali-hydraulic-island",
        citations: ["wpSubak"],
        arcToNext: {
          id: "trail-water-3",
          kind: "ecology",
          lenses: ["craft", "routes"],
          toName: "Xochimilco & Lake Texcoco",
          toCoords: [-99.13, 19.43],
          yearSpan: [1350, 1519],
          label: "Willow-Anchored Lake Gardens Feed an Island Capital",
          summary:
            "In shallow Lake Texcoco, Nahua engineers wove willow roots and lake mud into chinampas yielding up to seven harvests a year.",
          citations: ["wpChinampa", "wpTenochtitlan"],
        },
      },
      {
        placeName: "Lake Texcoco & Xochimilco",
        coords: [-99.13, 19.43],
        year: 1519,
        eraLabel: "Chinampas & Nezahualcoyotl Dike",
        headline:
          "Engineered dikes separated brackish from fresh water so island beds fed two hundred thousand Tenochtitlan residents",
        detail:
          "Anchored by slender ahuejote willows and dredged with nutrient-rich canal muck, surviving Xochimilco chinampas remain living monuments to pre-industrial agroecology.",
        dossierSlug: "tenochtitlan-1519",
        entitySlug: "chinampas-maize-chili-amaranth-gardens",
        citations: ["wpChinampa", "wpTenochtitlan"],
      },
    ],
  },
  {
    slug: "world-maps-kashgari-to-atlas",
    title: "A World Map: Syene Shadows & Kashgar Circles to the Kangnido",
    everydayItem: "A World Map",
    hook: "How Greek solstice geometry, Karakhanid lexicon maps, Palermo's silver planisphere, and Joseon Korea's 1402 synthesis drew a single connected globe.",
    accentColor: "#1D4ED8",
    theme: "words-scripts",
    lenses: ["routes", "craft", "voices"],
    yearSpan: [-240, 1446],
    summary:
      "No single civilization mapped the Earth alone. Eratosthenes measured Earth's circumference from camel-caravan paces and solstice shadows; Mahmud al-Kashgari centered a circular map on Lake Issyk-Kul; al-Idrisi engraved seventy regional sheets in Palermo; and Korean officials fused Chinese, Persian, and European charts into the 1402 Kangnido.",
    stops: [
      {
        placeName: "Alexandria & Syene",
        coords: [29.91, 31.2],
        year: -240,
        eraLabel: "Solstice Shadow Geodesy",
        headline:
          "Eratosthenes calculated Earth's circumference using noon well-shadows in Aswan and obelisk angles in Alexandria",
        detail:
          "By combining royal bematist road distances with a 7.2-degree solstice arc, the Alexandrian librarian laid down the first latitude-longitude grid for Eurasia.",
        dossierSlug: "alexandria-maurya-250bce",
        entitySlug: "eratosthenes",
        citations: ["wpAlexandriaMaurya", "wpTabulaRogeriana"],
        arcToNext: {
          id: "trail-map-1",
          kind: "script",
          lenses: ["voices", "routes"],
          toName: "Kashgar & Baghdad",
          toCoords: [75.99, 39.47],
          yearSpan: [1065, 1077],
          label: "Steppe Lexicographer Draws a Circular Eurasian Map",
          summary:
            "Inside his Arabic-Turkic dictionary in 1074 CE, Mahmud al-Kashgari included the oldest surviving map of Turkic, Chinese, Tibetan, and Russian lands.",
          citations: ["wpTabulaRogeriana"],
        },
      },
      {
        placeName: "Kashgar & Balasagun",
        coords: [75.99, 39.47],
        year: 1074,
        eraLabel: "Al-Kashgari's Circular World Map",
        headline:
          "Oriented with east at the top and Balasagun near the hub, al-Kashgari mapped dialects, mountain passes, and Japan (Jabarka)",
        detail:
          "Included inside the Diwan Lughat al-Turk, the color-coded disk marked rivers in blue, mountains in red, and steppe confederations from the Volga to the Yellow Sea.",
        dossierSlug: "kashgar-balasagun-1070",
        entitySlug: "mahmud-al-kashgari-scholar",
        citations: ["wpTabulaRogeriana"],
        arcToNext: {
          id: "trail-map-2",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Palermo Royal Workshop",
          toCoords: [13.36, 38.11],
          yearSpan: [1138, 1154],
          label: "Arab-Norman Synthesis Produces the Tabula Rogeriana",
          summary:
            "Working fifteen years in Palermo by interviewing merchants and mariners, Muhammad al-Idrisi engraved a 70-section world atlas in silver and Arabic prose.",
          citations: ["wpTabulaRogeriana"],
        },
      },
      {
        placeName: "Palermo Royal Geography Studio",
        coords: [13.36, 38.11],
        year: 1154,
        eraLabel: "Tabula Rogeriana Planisphere",
        headline:
          "South-up Arabic cartography stitched Atlantic tides, West African gold towns, and Indian Ocean islands into seventy joined sheets",
        detail:
          "Rather than copying Ptolemaic dogma, al-Idrisi cross-checked merchant sailing days between Lisbon, Cairo, Sofala, and Quanzhou for King Roger II.",
        dossierSlug: "palermo-toledo-translations-1150",
        entitySlug: "muhammad-al-idrisi-map",
        citations: ["wpTabulaRogeriana"],
        arcToNext: {
          id: "trail-map-3",
          kind: "script",
          lenses: ["routes", "craft"],
          toName: "Hanyang (Seoul), Joseon Korea",
          toCoords: [126.98, 37.57],
          yearSpan: [1389, 1402],
          label: "Persian-Chinese Charts Reach Joseon Cartographers",
          summary:
            "Drawing on Yuan-era Islamic geographical tables carried through Beijing, Korean officials Kwon Kun and Yi Hoe painted the 1402 Kangnido.",
          citations: ["wpGangnido"],
        },
      },
      {
        placeName: "Hanyang (Seoul)",
        coords: [126.98, 37.57],
        year: 1402,
        eraLabel: "Kangnido Afro-Eurasian Map",
        headline:
          "Painted on silk ninety years before Columbus, the Kangnido accurately traced Africa's southern cape and the Mediterranean Sea",
        detail:
          "Surviving in Kyoto copies, the 1402 map fused Chinese province grids with Ilkhanate Islamic portolans—proving cartography was already planetary in fifteenth-century Seoul.",
        dossierSlug: "seoul-joseon-hangul-1446",
        entitySlug: "joseon",
        citations: ["wpGangnido", "wpTabulaRogeriana"],
      },
    ],
  },
  {
    slug: "womens-medical-manuals-healers",
    title: "Obstetric & Herbal Guide: Kairouan & Trotula to Rangaku Midwives & Sokoto",
    everydayItem: "Obstetric & Herbal Guide",
    hook: "How women physicians, translators, midwives, and poets across Tunisia, southern Italy, Nagasaki, and northern Nigeria wrote clinical manuals that crossed faith and script.",
    accentColor: "#BE185D",
    theme: "science-medicine",
    lenses: ["voices", "craft", "peoples"],
    yearSpan: [980, 1838],
    summary:
      "Women's health manuals were never a European monopoly. From Maghrebi pharmacy and Trota of Salerno's bedside gynecology to Edo midwives' anatomical treatises and Nana Asma'u's Sokoto Hausa-Fulfulde healing and literacy circles, clinical knowledge traveled through women practitioners' hands.",
    stops: [
      {
        placeName: "Kairouan & Fez Bimaristans",
        coords: [10.1, 35.68],
        year: 980,
        eraLabel: "Maghrebi Pharmacy & Patronage",
        headline:
          "Fatima al-Fihri's Fez academy and Kairouan medical authors preserved clinical recipes for fever, childbirth, and eye care",
        detail:
          "Ibn al-Jazzar's Kairouan manuals on women's diseases and children's fevers traveled north via Monte Cassino, seeding Mediterranean clinical handbooks.",
        dossierSlug: "fez-qayrawan-learning-980",
        entitySlug: "fatima-al-fihri-fez",
        citations: ["wpBimaristan", "wpTrotula"],
        arcToNext: {
          id: "trail-womenmed-1",
          kind: "science",
          lenses: ["voices", "craft"],
          toName: "Salerno Medical School",
          toCoords: [14.76, 40.68],
          yearSpan: [1080, 1150],
          label: "Ifriqiyan Clinical Texts Meet Salernitan Women Healers",
          summary:
            "As Constantine the African translated Arabic medical manuals nearby, Salernitan practitioner Trota authored bedside treatments rooted in women's testimony.",
          citations: ["wpTrotula", "wpBimaristan"],
        },
      },
      {
        placeName: "Salerno, Norman Italy",
        coords: [14.76, 40.68],
        year: 1120,
        eraLabel: "Trota of Salerno & the Trotula",
        headline:
          "Trota of Salerno compiled practical obstetrics, fertility remedies, and post-partum repairs copied across medieval Europe",
        detail:
          "Though later scribes tried to attribute her book to a man named 'Trotulus', surviving manuscripts preserve Trota's empirical bedside voice among Salerno's mulieres Salernitanae.",
        dossierSlug: "salerno-trotula-medicine-1120",
        entitySlug: "trota-of-salerno",
        citations: ["wpTrotula"],
        arcToNext: {
          id: "trail-womenmed-2",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Dejima & Edo, Tokugawa Japan",
          toCoords: [129.87, 32.75],
          yearSpan: [1765, 1774],
          label: "Illustrated Anatomy Reaches Midwives & Ranpo Surgeons",
          summary:
            "Alongside Kaitai Shinsho's anatomical woodblocks, Japanese obstetricians like Kagawa Gen'etsu and trained sanba midwives revised birthing techniques empirically.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Dejima & Edo",
        coords: [129.87, 32.75],
        year: 1774,
        eraLabel: "Kaitai Shinsho & Empirical Midwifery",
        headline:
          "Direct dissection woodblocks overturned inherited diagrams while Japanese obstetricians published empirical birth manuals",
        detail:
          "In eighteenth-century Kyoto and Edo, clinical obstetrics broke with abstract cosmological diagrams to document pelvic anatomy and breech delivery tools.",
        dossierSlug: "nagasaki-rangaku-edo-1774",
        entitySlug: "kaitai-shinsho-anatomy",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-womenmed-3",
          kind: "script",
          lenses: ["voices", "beliefs"],
          toName: "Sokoto, West Africa",
          toCoords: [5.24, 13.06],
          yearSpan: [1820, 1838],
          label: "Poetic Ajami Primers Carry Hygiene & Prophetic Medicine",
          summary:
            "In the Sokoto Caliphate, scholar Nana Asma'u wrote Hausa and Fulfulde verse primers on midwifery care, grief, and community clinics for women teachers.",
          citations: ["wpBimaristan", "wpTrotula"],
        },
      },
      {
        placeName: "Sokoto Caliphate",
        coords: [5.24, 13.06],
        year: 1838,
        eraLabel: "Nana Asma'u's Yan Taru Network",
        headline:
          "Traveling women educators (jajis) carried Asma'u's poetic manuals on childcare, prayer, and herbal care across rural villages",
        detail:
          "Writing in Arabic, Fulfulde, and Hausa Ajami script, Asma'u proved how rhythmic oral-written verse could turn medical and civic literacy into a mass women's movement.",
        dossierSlug: "sokoto-asmau-schools-1838",
        entitySlug: "nana-asma-u",
        citations: ["wpHistoryOfScience", "wpTrotula"],
      },
    ],
  },
  {
    slug: "weights-measures-balance-meter",
    title: "Standard Weight & Ruler: Indus Chert Cubes to Merv's Balance & the Meter",
    everydayItem: "Standard Weight & Ruler",
    hook: "How Indus stone cubes, Babylonian barley-weights, Merv's five-pan hydrostatic scale, and Paris meridian surveys standardized how humans weigh and measure.",
    accentColor: "#D97706",
    theme: "numbers-money",
    lenses: ["craft", "routes", "peoples"],
    yearSpan: [-2100, 1884],
    summary:
      "Fair trade collapses without trusted weights and lengths. Across four thousand years, merchants and scientists moved from polished Indus chert cubes and Hammurabi's barley-shekel statutes to al-Khazini's alloy-testing water balance in Merv and the 1875–1884 international metric conventions.",
    stops: [
      {
        placeName: "Mohenjo-daro, Lothal & Dilmun",
        coords: [68.13, 27.32],
        year: -2100,
        eraLabel: "Indus Binary Chert Cubes",
        headline:
          "Polished banded chert cubes followed strict 1:2:4:8:16 and decimal ratios from Harappa to Bahrain's Dilmun docks",
        detail:
          "Found in workshops from Gujarat to Oman, identical stone cube sets let merchants weigh carnelian beads, copper ingots, and tin across sea lanes without a shared alphabet.",
        dossierSlug: "uruk-indus-2100bce",
        entitySlug: "indus-valley-steatite-bull-seal",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-weights-1",
          kind: "diplomacy",
          lenses: ["voices", "craft"],
          toName: "Babylon, Euphrates Basin",
          toCoords: [44.42, 32.54],
          yearSpan: [-1800, -1750],
          label: "Silver Shekel & Barley Grain Statutory Standards",
          summary:
            "Old Babylonian courts audited tavern weights and silver loans against calibrated basalt duck-weights sealed at palace temples.",
          citations: ["wpUrIndus"],
        },
      },
      {
        placeName: "Babylon & Sippar",
        coords: [44.42, 32.54],
        year: -1750,
        eraLabel: "Hammurabi's Calibrated Shekel",
        headline:
          "Clauses in Hammurabi's basalt stele penalized merchants who switched heavier receipt weights for lighter payout stones",
        detail:
          "By anchoring silver minas to fixed barley-grain ratios, Mesopotamian contracts synchronized grain harvests, interest rates, and overland caravan credit.",
        dossierSlug: "babylon-hammurabi-1750bce",
        entitySlug: "code-of-hammurabi",
        citations: ["wpUrIndus"],
        arcToNext: {
          id: "trail-weights-2",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Merv Observatory, Khorasan",
          toCoords: [62.18, 37.66],
          yearSpan: [1118, 1121],
          label: "Hydrostatic Physics Tests Pure Gold vs Alloy Forgeries",
          summary:
            "Building on Archimedes and al-Biruni, al-Khazini built a five-pan precision scale in Merv that detected counterfeit alloys down to fractions of a grain.",
          citations: ["wpBalanceOfWisdom"],
        },
      },
      {
        placeName: "Merv, Seljuk Khorasan",
        coords: [62.18, 37.66],
        year: 1121,
        eraLabel: "Al-Khazini's Balance of Wisdom",
        headline:
          "Al-Khazini engineered a two-meter bronze balance beam with five movable pans measuring specific gravity in air and water",
        detail:
          "Dedicated in 1121 CE, The Book of the Balance of Wisdom coupled hydrostatics, center-of-gravity mechanics, and mint assaying inside one manual.",
        dossierSlug: "merv-khayyam-observatory-1118",
        entitySlug: "omar-khayyam-merv",
        citations: ["wpBalanceOfWisdom"],
        arcToNext: {
          id: "trail-weights-3",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Paris, Bern & Greenwich",
          toCoords: [7.45, 46.95],
          yearSpan: [1799, 1884],
          label: "Meridian Arc Survey Defines the International Meter",
          summary:
            "Revolutionary French surveyors tied the meter to Earth's quadrant, culminating in the 1875 Metre Convention and 1884 Greenwich time standard.",
          citations: ["wpMetricSystem"],
        },
      },
      {
        placeName: "Paris, Bern & Greenwich",
        coords: [7.45, 46.95],
        year: 1884,
        eraLabel: "Planetary Meter & Meridian Standards",
        headline:
          "Platinum-iridium bars, postal tariffs, and synchronized UTC clocks unified global trade and physics",
        detail:
          "Every kitchen scale and tape measure today descends from Indus chert ratios, Merv hydrostatic balances, and nineteenth-century geodesic treaties.",
        dossierSlug: "bern-greenwich-standard-time-1884",
        entitySlug: "international-meridian-1884",
        citations: ["wpMetricSystem", "wpBalanceOfWisdom"],
      },
    ],
  },
  {
    slug: "rubber-latex-olmec-to-tires",
    title: "Rubber Tire & Eraser: Olmec Ballcourts & Gutta-Percha to Congo Extraction",
    everydayItem: "Rubber Tire & Eraser",
    hook: "How Mesoamerican latex chemists cured elastic spheres three millennia before Goodyear—before subsea cables and bicycles turned wild vines into brutal colonial extraction.",
    accentColor: "#374151",
    theme: "craft-music-games",
    lenses: ["craft", "routes", "shocks"],
    yearSpan: [-1100, 1908],
    summary:
      "Vulcanized elasticity began in Veracruz wetlands where Olmec artisans mixed Castilla elastica sap with morning-glory juice. Centred later in Aztec tribute lists, tropical latex—alongside Malay gutta-percha for undersea telegraphs—triggered fierce colonial labor coercion in the Amazon and Congo before synthetic elastomers.",
    stops: [
      {
        placeName: "El Manatí & San Lorenzo, Veracruz",
        coords: [-94.75, 17.75],
        year: -1100,
        eraLabel: "Olmec Cross-Linked Latex",
        headline:
          "Olmec artisans vulcanized Castilla tree latex with moonflower vine juice to cast bouncing spheres and waterproof sandals",
        detail:
          "Preserved in anoxic mud at El Manatí, rubber balls dating to 1600–1100 BCE prove Mesoamerican chemists mastered sulfur-cross-linking polymers three thousand years before modern patents.",
        dossierSlug: "san-lorenzo-olmec-1100bce",
        entitySlug: "mesoamerican-ballgame",
        citations: ["wpNaturalRubber"],
        arcToNext: {
          id: "trail-rubber-1",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Tenochtitlan Tribute Markets",
          toCoords: [-99.13, 19.43],
          yearSpan: [1450, 1519],
          label: "Sixteen Thousand Rubber Balls Yearly in Aztec Tribute",
          summary:
            "Gulf coast towns shipped tens of thousands of cured olli rubber balls, waterproofed cloaks, and sandals northward to Tenochtitlan.",
          citations: ["wpNaturalRubber", "wpTenochtitlan"],
        },
      },
      {
        placeName: "Tenochtitlan, Lake Texcoco",
        coords: [-99.13, 19.43],
        year: 1519,
        eraLabel: "Olli Tribute & Waterproof Cloth",
        headline:
          "Spanish chroniclers gaped at bouncing solid olli spheres and rainproofed Mexican capes centuries before European raincoats",
        detail:
          "Recorded in the Codex Mendoza, lowland Veracruz cities like Tochtepec owed 16,000 rubber balls annually for ritual ballcourts and footwear.",
        dossierSlug: "tenochtitlan-1519",
        citations: ["wpNaturalRubber", "wpTenochtitlan"],
        arcToNext: {
          id: "trail-rubber-2",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Singapore, Suez & Bombay Cables",
          toCoords: [32.34, 30.58],
          yearSpan: [1843, 1870],
          label: "Malay Gutta-Percha Insulates Subsea Telegraph Wires",
          summary:
            "Without Southeast Asian gutta-percha tree sap—introduced by Malay gatherers and Dr. José d'Almeida—saltwater would have shorted every nineteenth-century ocean cable.",
          citations: ["wpNaturalRubber", "wpTelegraphInternet"],
        },
      },
      {
        placeName: "Singapore, Suez & Bombay",
        coords: [32.34, 30.58],
        year: 1869,
        eraLabel: "Gutta-Percha Subsea Insulation",
        headline:
          "Overcut Palaquium forests across Malaya and Borneo wrapped copper cables running through Suez to Bombay and Sydney",
        detail:
          "Unlike natural Hevea rubber, gutta-percha hardened smoothly in cold deep ocean water without cracking, sparking an early ecological rush across Southeast Asian jungles.",
        dossierSlug: "suez-telegraph-1869",
        entitySlug: "submarine-telegraph-cable",
        citations: ["wpNaturalRubber", "wpTelegraphInternet"],
        arcToNext: {
          id: "trail-rubber-3",
          kind: "conflict",
          lenses: ["shocks", "voices"],
          toName: "Congo Basin Forest Concessions",
          toCoords: [15.31, -4.32],
          yearSpan: [1885, 1908],
          label: "Pneumatic Bike & Auto Tires Trigger Coerced Wild Rubber",
          summary:
            "John Dunlop's 1888 pneumatic tire boomed global demand, driving Leopold II's Congo Free State into lethal hostage-taking rubber quotas exposed by African witnesses and Alice Harris's photographs.",
          citations: ["wpNaturalRubber"],
        },
      },
      {
        placeName: "Congo Basin",
        coords: [15.31, -4.32],
        year: 1908,
        eraLabel: "Wild-Rubber Terror & Reckoning",
        headline:
          "Forced Landolphia vine quotas devastated Central African villages before colonial scandals forced 1908 Belgian annexation",
        detail:
          "Before Malayan Hevea plantations and synthetic petro-rubbers took over, every bicycle tire carried the hidden price of Amazonian Putumayo and Congo forced extraction.",
        dossierSlug: "accra-dakar-independence-1960",
        entitySlug: "belgian-congo",
        citations: ["wpNaturalRubber"],
      },
    ],
  },
  {
    slug: "postal-relays-to-postcard",
    title: "Postage Stamp & Envelope: Royal Road Riders & Mongol Yam to the UPU",
    everydayItem: "Postage Stamp & Envelope",
    hook: "How Achaemenid mounted couriers, Mongol paiza passports, and penny steam-packets evolved into the 1874 Universal Postal Union.",
    accentColor: "#B91C1C",
    theme: "numbers-money",
    lenses: ["routes", "voices", "peoples"],
    yearSpan: [-539, 1884],
    summary:
      "Sending a letter across borders with a single stamp was a revolutionary diplomatic pact. Before the 1874 Bern treaty, empires built state relay networks—from Cyrus's Royal Road stations and Genghis Khan's Mongol Yam to nineteenth-century penny posts—while charging double or triple fees at every border.",
    stops: [
      {
        placeName: "Pasargadae to Sardis, Royal Road",
        coords: [52.89, 29.93],
        year: -539,
        eraLabel: "Achaemenid Angareion Relays",
        headline:
          "Fresh riders swapped clay tablets and Aramaic leather dispatches along 111 paved guardhouses spanning 2,700 kilometers",
        detail:
          "Administered through Persepolis's Elamite fortification tablets, Achaemenid couriers covered in seven days what walking caravans took three months to cross.",
        dossierSlug: "persepolis-cyrus-539bce",
        entitySlug: "persepolis-complex",
        citations: ["wpUniversalPostalUnion"],
        arcToNext: {
          id: "trail-post-1",
          kind: "letter",
          lenses: ["routes", "peoples"],
          toName: "Karakorum, Mongol Steppe",
          toCoords: [102.84, 47.2],
          yearSpan: [1229, 1255],
          label: "Transcontinental Yam Stations & Paiza Tablets",
          summary:
            "Expanding the relay model across all Eurasia, the Mongol Empire stationed fresh horses and bells every twenty-five miles from Korea to the Danube.",
          citations: ["wpKarakorum", "wsRubruck"],
        },
      },
      {
        placeName: "Karakorum & Steppe Post Houses",
        coords: [102.84, 47.2],
        year: 1254,
        eraLabel: "Mongol Yam & Metal Paiza",
        headline:
          "Bronze, silver, and falcon-stamped paiza passes commanded fresh remounts, rations, and armed escorts across Eurasia",
        detail:
          "Friar William of Rubruck and Marco Polo both marveled at express riders binding bells to their belts so station grooms stood ready with bridled horses before arrival.",
        dossierSlug: "karakorum-pax-mongolica-1254",
        entitySlug: "william-of-rubruck",
        citations: ["wpKarakorum", "wsRubruck"],
        arcToNext: {
          id: "trail-post-2",
          kind: "letter",
          lenses: ["voices", "routes"],
          toName: "Delhi, Canton & London Packet Ports",
          toCoords: [77.21, 28.65],
          yearSpan: [1840, 1857],
          label: "Adhesive Stamps & Steam Packets Speed Private Mail",
          summary:
            "Uniform prepaid postage and steamships let soldiers, families, and merchants flood mails during 1857—yet crossing borders still required messy bilateral treaties.",
          citations: ["wpUniversalPostalUnion"],
        },
      },
      {
        placeName: "Delhi, Canton & London",
        coords: [77.21, 28.65],
        year: 1857,
        eraLabel: "Steam Packets & Print Letters",
        headline:
          "Cheap adhesive stamps turned private correspondence into mass daily testimony across oceans and uprisings",
        detail:
          "In 1857 alone, letters between Lucknow, Calcutta, Canton, and London raced faster by steam packet and telegraph than any earlier crisis in human history.",
        dossierSlug: "year-1857",
        entitySlug: "1857-luck-print-culture-artifacts",
        citations: ["wpUniversalPostalUnion"],
        arcToNext: {
          id: "trail-post-3",
          kind: "diplomacy",
          lenses: ["routes", "voices"],
          toName: "Bern, Switzerland",
          toCoords: [7.45, 46.95],
          yearSpan: [1869, 1884],
          label: "Twenty-Two Nations Sign the 1874 Treaty of Bern",
          summary:
            "Championed by Prussian reformer Heinrich von Stephan, twenty-two states unified foreign postage rates, standardized postcards, and let every country keep outbound stamp fees.",
          citations: ["wpUniversalPostalUnion"],
        },
      },
      {
        placeName: "Bern Postal Congress",
        coords: [7.45, 46.95],
        year: 1874,
        eraLabel: "Universal Postal Union",
        headline:
          "The Universal Postal Union declared the whole world 'a single postal territory' for letters and postcards",
        detail:
          "Standardized blue-and-red airmail conventions and mutual transit rules let a villager anywhere stick one stamp on an envelope and reach every continent.",
        dossierSlug: "bern-greenwich-standard-time-1884",
        entitySlug: "heinrich-von-stephan-post",
        citations: ["wpUniversalPostalUnion"],
      },
    ],
  },
  {
    slug: "monsoon-almanacs-and-weather",
    title: "The Weather Forecast: Monsoon Calendars & Cheugugi to Volcanic Skies",
    everydayItem: "The Weather Forecast",
    hook: "How Indian Ocean wind tables, Joseon Korea's 1441 bronze rain gauges, Tambora's cold summer, and Pacific swell readers built atmospheric science.",
    accentColor: "#0E7490",
    theme: "faiths-ideas",
    lenses: ["craft", "routes", "shocks"],
    yearSpan: [60, 1976],
    summary:
      "Predicting rain and wind meant life or shipwreck long before weather satellites. Sailors read Hippalus monsoon calendars in the Arabian Sea, Korean county magistrates tallied standardized rainfall in 1441 bronze cylinders, nineteenth-century astronomers traced Tambora's dust-chilled summers, and Pacific master navigators read cloud looms over empty sea.",
    stops: [
      {
        placeName: "Muziris & Red Sea Harbors",
        coords: [76.2, 10.17],
        year: 60,
        eraLabel: "Periplus Monsoon Timetables",
        headline:
          "Indian, Arab, and Alexandrian skippers synchronized departures down to the month with reversing southwest and northeast monsoon winds",
        detail:
          "The Periplus of the Erythraean Sea recorded exact July departures from Berenike and November returns from Malabar to ride seasonal atmospheric reversals.",
        dossierSlug: "muziris-red-sea-60",
        entitySlug: "periplus-erythraean-sea",
        citations: ["akPeriplus", "wpMuziris"],
        arcToNext: {
          id: "trail-weather-1",
          kind: "science",
          lenses: ["craft", "peoples"],
          toName: "Gyeongbokgung, Seoul",
          toCoords: [126.98, 37.58],
          yearSpan: [1441, 1446],
          label: "From Seasonal Wind Sailing to National Rain Gauges",
          summary:
            "In 1441 CE, Joseon Korea deployed standardized iron-and-bronze Cheugugi rain cylinders across every province—two centuries before Europe's first rain-gauge networks.",
          citations: ["wpCheugugi"],
        },
      },
      {
        placeName: "Seoul, Joseon Korea",
        coords: [126.98, 37.58],
        year: 1441,
        eraLabel: "Cheugugi Bronze Rain Gauges",
        headline:
          "Jang Yeong-sil and Prince Munjong calibrated 32-centimeter bronze cylinders mounted on granite plinths across eight provinces",
        detail:
          "County clerks dipped standardized rulers after every storm to report millimeter-exact precipitation totals to Seoul for harvest tax relief.",
        dossierSlug: "seoul-joseon-hangul-1446",
        entitySlug: "chugugi-rain-gauge",
        citations: ["wpCheugugi"],
        arcToNext: {
          id: "trail-weather-2",
          kind: "ecology",
          lenses: ["shocks", "routes"],
          toName: "Mount Tambora, Sumbawa & Geneva",
          toCoords: [118.0, -8.25],
          yearSpan: [1815, 1816],
          label: "Stratospheric Ash Turns 1816 into the Year Without a Summer",
          summary:
            "Mount Tambora's April 1815 eruption injected sulfur aerosols into the upper atmosphere, triggering June snowstorms in New England and crop failures across Eurasia.",
          citations: ["wpCheugugi"],
        },
      },
      {
        placeName: "Sumbawa & Global Observatories",
        coords: [118.0, -8.25],
        year: 1815,
        eraLabel: "Tambora Aerosol & Synoptic Weather",
        headline:
          "Unexplained 1816 frosts, monsoon failures, and crimson sunsets pushed scientists to compare barometers across continents",
        detail:
          "Tracking the 1815 volcanic veil alongside nineteenth-century cholera outbreaks led directly to telegraph weather-map networks and global atmospheric physics.",
        dossierSlug: "tambora-1815",
        entitySlug: "year-without-summer-1816",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-weather-3",
          kind: "science",
          lenses: ["craft", "peoples"],
          toName: "Satawal & Hawaiʻi Open Ocean",
          toCoords: [-155.5, 19.6],
          yearSpan: [1970, 1976],
          label: "Micronesian Wayfinding Preserves Living Atmospheric Literacy",
          summary:
            "In 1976, Satawal navigator Mau Piailug guided Hōkūleʻa across 4,000 kilometers of Pacific swell without a barometer or GPS—reading wind shifts, zenith stars, and island cloud shadows.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Satawal & Hawaiʻi",
        coords: [-155.5, 19.6],
        year: 1976,
        eraLabel: "Mau Piailug's Living Sky Atlas",
        headline:
          "Refracted ocean swells, seabird wind-headings, and green atoll cloud reflections proved Indigenous weather science endures",
        detail:
          "From Arabian Sea periplus charts and Korean Cheugugi logs to modern climate models and Pacific pwo navigation, watching sky and water remains humanity's shared compass.",
        dossierSlug: "hokulea-pacific-revival-1976",
        entitySlug: "mau-piailug-pwo",
        citations: ["wpCheugugi", "wpHistoryOfScience"],
      },
    ],
  },
];

/** Thirty-four braided Everyday Origin Trails spanning crops, scripts, finance, medicine, arts & architecture. */
export function buildBraidedOriginTrails(): OriginTrail[] {
  return BRAIDED_TRAIL_SPECS.map(buildBraidedTrail);
}

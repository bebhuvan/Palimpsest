import type { OriginTrail } from "@atlas/schema";
import { collectSources } from "./seed-sources.ts";

export function buildOriginTrails(): OriginTrail[] {
  return [
    {
      schemaVersion: 1,
      slug: "chili-pepper-plot",
      title: "The Chili Pepper Plot",
      everydayItem: "Chili Pepper",
      hook: "How a Mesoamerican pod reached Konkan kitchens and Sichuan woks within two generations of 1492.",
      accentColor: "#C83E2B",
      lenses: ["routes", "craft"],
      yearSpan: [1519, 1620],
      summary:
        "Today chili peppers feel timeless inside Andhra, Sichuan, and Hungarian kitchens — yet every Capsicum annuum plant outside the Americas arrived through 16th-century oceanic ships, monsoon gardens, and Portuguese-Asian spice corridors.",
      stops: [
        {
          step: 1,
          placeName: "Tlatelolco & Tenochtitlan, Mexico",
          coords: [-99.13, 19.43],
          year: 1519,
          eraLabel: "Domesticated & Traded",
          headline:
            "Cultivated for millennia and sold daily in Tenochtitlan's sixty-thousand-person bazaar",
          detail:
            "Long before Old World ships crossed the Atlantic, Indigenous Mexican farmers bred hundreds of Capsicum varieties prized as food, tribute, and medicine in Aztec markets.",
          dossierSlug: "tenochtitlan-1519",
          arcToNext: {
            id: "trail-chili-1",
            kind: "crop",
            lenses: ["routes"],
            from: { name: "Tenochtitlan (Veracruz)", coords: [-99.13, 19.43] },
            to: { name: "Seville & Lisbon", coords: [-9.14, 38.72] },
            yearSpan: [1493, 1525],
            label: "Atlantic Crossing to Lisbon Gardens",
            summary:
              "Caravels carried chili pods across the Atlantic to monastery gardens in Iberia.",
            citations: ["wpSpices"],
          },
          citations: ["wpSpices", "wpTenochtitlan"],
        },
        {
          step: 2,
          placeName: "Goa & Vijayanagara, India",
          coords: [76.46, 15.335],
          year: 1535,
          eraLabel: "Monsoon Adoption",
          headline: "Renamed 'Pernambuco pepper' and blended effortlessly into Deccan cuisines",
          detail:
            "Carried around the Cape of Good Hope into Portuguese Goa, chili thrived in coastal soil and traveled inland into Vijayanagara markets alongside Arab warhorses.",
          dossierSlug: "vijayanagara-1520",
          arcToNext: {
            id: "trail-chili-2",
            kind: "crop",
            lenses: ["routes"],
            from: { name: "Goa / Vijayanagara", coords: [76.46, 15.335] },
            to: { name: "Bantam & Macao", coords: [106.15, -6.04] },
            yearSpan: [1535, 1580],
            label: "Monsoon Hop to Java & China",
            summary:
              "Indian, Malay, and Chinese junks carried capsicum pods east through Malacca and Bantam.",
            citations: ["wpSpices"],
          },
          citations: ["wpSpices", "wpVijayanagara"],
        },
        {
          step: 3,
          placeName: "Bantam & Coastal South China",
          coords: [106.15, -6.04],
          year: 1607,
          eraLabel: "Globalized Pantry",
          headline: "Ming herbalists cataloged 'barbarian pepper' while Java sambals ignited",
          detail:
            "Recorded as Fan Jiao by Gao Lian in 1591 and planted across Southeast Asia's spice anchorages by 1607, chili remade Eurasian cuisine forever.",
          dossierSlug: "indian-ocean-1607",
          citations: ["wpSpices"],
        },
      ],
      sources: collectSources(["wpSpices", "wpTenochtitlan", "wpVijayanagara"]),
    },
    {
      schemaVersion: 1,
      slug: "coffee-and-sugar",
      title: "Morning Cup: Coffee, Caravan & Monopolies",
      everydayItem: "Coffee",
      hook: "Trace your morning cup from Ethiopian forest cherries through Yemeni ports to Ottoman cafés.",
      accentColor: "#147D64",
      lenses: ["routes", "beliefs", "voices"],
      yearSpan: [1450, 1700],
      summary:
        "Before coffee became a global commodity, Ethiopian highland cherries were roasted by Sufi mystics in Yemen's Red Sea port of Mocha, debated by jurists in Constantinople, and smuggled to Java and Amsterdam.",
      stops: [
        {
          step: 1,
          placeName: "Kaffa & Solomonic Highlands, Ethiopia",
          coords: [37.5, 11.8],
          year: 1450,
          eraLabel: "Botanical Homeland",
          headline: "Wild highland Coffea arabica forests crossed the Red Sea into Aden & Zabid",
          detail:
            "Communities in Ethiopia's southwestern forests harvested and chewed roasted beans centuries before European merchants ever tasted coffee.",
          dossierSlug: "year-1543",
          arcToNext: {
            id: "trail-coffee-1",
            kind: "crop",
            lenses: ["routes", "beliefs"],
            from: { name: "Ethiopian Highlands", coords: [37.5, 11.8] },
            to: { name: "Mocha (Yemen)", coords: [43.25, 13.32] },
            yearSpan: [1450, 1520],
            label: "Red Sea Crossing to Mocha",
            summary:
              "Ethiopian beans fueled night vigils in Yemeni Sufi zawiyas and launched Mocha's trade.",
            citations: ["wpCoffee"],
          },
          citations: ["wpCoffee"],
        },
        {
          step: 2,
          placeName: "Constantinople, Ottoman Empire",
          coords: [28.98, 41.01],
          year: 1555,
          eraLabel: "Public Sphere Born",
          headline:
            "Syrian traders opened Constantinople's first kahvehane, sparking imperial debates",
          detail:
            "Neither tavern nor mosque, the urban coffeehouse mixed chess, shadow puppets, satirical poetry, and political gossip — thriving despite repeated sultanic bans.",
          dossierSlug: "constantinople-1425",
          arcToNext: {
            id: "trail-coffee-2",
            kind: "trade",
            lenses: ["routes", "voices"],
            from: { name: "Mocha & Constantinople", coords: [43.25, 13.32] },
            to: { name: "Bantam & Java", coords: [106.15, -6.04] },
            yearSpan: [1607, 1699],
            label: "From Mocha Monopolies to Javanese Plantations",
            summary:
              "Yemeni ports supplied Dutch and English factors until seedlings were cultivated in West Java.",
            citations: ["wpCoffee", "plEic1"],
          },
          citations: ["wpCoffee"],
        },
        {
          step: 3,
          placeName: "Bantam & Priangan, Java",
          coords: [106.15, -6.04],
          year: 1699,
          eraLabel: "Oceanic Scale",
          headline: "Dutch ships transplanted Arabian coffee seedlings to West Java",
          detail:
            "By 1700, seedlings moved between Mocha, Malabar, and Bantam turned an East African forest berry into an Indonesian and London staple.",
          dossierSlug: "indian-ocean-1607",
          citations: ["wpCoffee", "plEic1"],
        },
      ],
      sources: collectSources(["wpCoffee", "plEic1"]),
    },
    {
      schemaVersion: 1,
      slug: "how-zero-reached-you",
      title: "How Zero (0) Reached Your Keyboard",
      everydayItem: "The Digit Zero (0)",
      hook: "From 7th-century Ujjain astronomies to Baghdad translation halls and Cambridge equations.",
      accentColor: "#0F62FE",
      lenses: ["beliefs", "craft", "routes"],
      yearSpan: [628, 1692],
      summary:
        "Every line of software runs on 1s and 0s. Follow how Brahmagupta's zero arithmetic crossed linguistic and religious frontiers — from Sanskrit astronomy to Arabic al-jabr to European print.",
      stops: [
        {
          step: 1,
          placeName: "Ujjain, Madhya Pradesh",
          coords: [75.78, 23.18],
          year: 628,
          eraLabel: "Formal Arithmetic",
          headline: "Brahmagupta wrote explicit arithmetic rules for zero (śūnya) in 628 CE",
          detail:
            "Inside the Brāhmasphuṭasiddhānta, Indian astronomers formalized zero as an operational number alongside negative debts and fortunes.",
          arcToNext: {
            id: "trail-zero-1",
            kind: "script",
            lenses: ["beliefs", "craft"],
            from: { name: "Ujjain", coords: [75.78, 23.18] },
            to: { name: "Baghdad", coords: [44.4, 33.34] },
            yearSpan: [770, 825],
            label: "Sindh → Abbasid House of Wisdom",
            summary:
              "Indian embassies brought astronomical tables (Zij al-Sindhind) to Caliph al-Mansur's court.",
            citations: ["wpZero"],
          },
          citations: ["wpZero"],
        },
        {
          step: 2,
          placeName: "Baghdad, Abbasid Caliphate",
          coords: [44.4, 33.34],
          year: 820,
          eraLabel: "Translation Bridge",
          headline: "Al-Khwarizmi authored the treatise naming both 'algebra' and 'algorithm'",
          detail:
            "Writing On Calculation with Hindu Numerals, Persian polymath al-Khwarizmi taught Baghdad scholars how nine Indian digits plus sifr (zero) simplified commerce and astronomy.",
          arcToNext: {
            id: "trail-zero-2",
            kind: "script",
            lenses: ["beliefs", "craft", "routes"],
            from: { name: "Baghdad → Béjaïa (North Africa)", coords: [5.08, 36.75] },
            to: { name: "Pisa / Nuremberg / Cambridge", coords: [10.4, 43.72] },
            yearSpan: [1202, 1543],
            label: "Arabic Şifr → Latin Ziphrum → Print",
            summary:
              "Fibonacci studied Indian numerals with Arab merchants in Algeria and spread them across European counting houses.",
            citations: ["wpZero"],
          },
          citations: ["wpZero"],
        },
        {
          step: 3,
          placeName: "Nuremberg & Cambridge, Europe",
          coords: [0.12, 52.21],
          year: 1543,
          eraLabel: "Scientific Print",
          headline: "Copernicus and Newton calculated orbits with Hindu–Arabic decimal notation",
          detail:
            "Without Indian zero, Baghdad translation, and North African port bookkeeping, the tabular computations of 1543 and Newton's 1692 gravity calculations could never have been printed.",
          dossierSlug: "cambridge-1692",
          citations: ["wpZero", "wp1543", "plNewton"],
        },
      ],
      sources: collectSources(["wpZero", "wp1543", "plNewton"]),
    },
    {
      schemaVersion: 1,
      slug: "cotton-and-indigo",
      title: "Your Cotton Shirt: Gujarat Calicoes, Bengal Muslins & Global Trade",
      everydayItem: "Cotton Shirt",
      hook: "Follow South Asian cotton from ancient Malabar harbors to Gujarat calicoes, Mysore weavers, and Gandhi's 1924 charkha postcard.",
      accentColor: "#B45309",
      lenses: ["routes", "craft", "voices"],
      yearSpan: [60, 1924],
      summary:
        "Words like calico (from Calicut), chintz, and muslin mark centuries when Indian weavers clothed Southeast Asia, the Middle East, Europe, and Africa — before colonial tariffs reversed the flow and khadi spinning became an emblem of swadeshi self-rule.",
      stops: [
        {
          step: 1,
          placeName: "Muziris & Barygaza, Western India",
          coords: [76.21, 10.16],
          year: 60,
          eraLabel: "Ancient Monsoon Cloth",
          headline:
            "Indian muslins and calicoes sailed across the Arabian Sea alongside Cottonara pepper",
          detail:
            "The 1st-century Periplus of the Erythraean Sea records patterned Indian cotton garments and raw cloth moving from western Indian ports through Red Sea gateways toward Rome and Axum.",
          dossierSlug: "muziris-red-sea-60",
          arcToNext: {
            id: "trail-cotton-1",
            kind: "trade",
            lenses: ["routes", "craft"],
            from: { name: "Muziris & Gujarat", coords: [76.21, 10.16] },
            to: { name: "Bantam (West Java)", coords: [106.15, -6.04] },
            yearSpan: [60, 1607],
            label: "Indian Cloth Buys Southeast Asian Spices",
            summary:
              "For centuries across the Malay Archipelago, printed Indian cottons served as the prized exchange currency for nutmeg, cloves, and pepper.",
            citations: ["akPeriplus", "plEic1"],
          },
          citations: ["akPeriplus", "wpMuziris"],
        },
        {
          step: 2,
          placeName: "Surat & Bantam, Monsoon Textile-for-Spice Web",
          coords: [106.15, -6.04],
          year: 1607,
          eraLabel: "Cloth as Spice Currency",
          headline:
            "European factors quickly learned they could not buy Maluku spices without Gujarati cloth",
          detail:
            "Both EIC correspondence and W. H. Moreland's 1607 export conspectus confirm that painted Gujarat calicoes and Coromandel chintzes anchored Indian Ocean commerce long before European woolens found buyers.",
          dossierSlug: "indian-ocean-1607",
          arcToNext: {
            id: "trail-cotton-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            from: { name: "Bantam (Java)", coords: [106.15, -6.04] },
            to: { name: "Surat (Gujarat)", coords: [72.83, 21.17] },
            yearSpan: [1607, 1665],
            label: "Surat Calico & Indigo Boom",
            summary:
              "Tens of thousands of Gujarat cloth bales cleared Surat customs annually toward Bantam, Mocha, and London.",
            citations: ["akMoreland1623", "akFoster1661"],
          },
          citations: ["plEic1", "akMoreland1623"],
        },
        {
          step: 3,
          placeName: "Surat & Coromandel Loom Guilds, India",
          coords: [72.83, 21.17],
          year: 1665,
          eraLabel: "Calico Revolution",
          headline:
            "Bales of Gujarati calico and indigo drove global fashion — and European protectionism",
          detail:
            "William Foster's English Factories in India and Moreland's 1644 bale ledgers capture Surat weavers and dyers supplying Europe's 'calico craze' even amidst Maratha–Mughal frontier clashes.",
          dossierSlug: "deccan-surat-1665",
          arcToNext: {
            id: "trail-cotton-3",
            kind: "trade",
            lenses: ["routes", "craft"],
            from: { name: "Surat", coords: [72.83, 21.17] },
            to: { name: "Seringapatam & Mysore", coords: [76.68, 12.42] },
            yearSpan: [1665, 1792],
            label: "Deccan & Southern Loom Craft",
            summary:
              "Silk-and-cotton weaving workshops across Mysore and South India endured through late 18th-century wars.",
            citations: ["akMoreland1623", "akBuchanan1"],
          },
          citations: ["akFoster1661", "akMoreland1623"],
        },
        {
          step: 4,
          placeName: "Seringapatam & Mysore Weaving Districts",
          coords: [76.68, 12.42],
          year: 1792,
          eraLabel: "Artisan Looms & Tariffs",
          headline:
            "Buchanan's 1800 survey recorded household looms right as industrial tariffs hit",
          detail:
            "As Romesh Chunder Dutt documented in Project Akshara, parliamentary duties on Indian handloom imports coincided with mechanized Lancashire cotton inverting India's ancient textile surplus.",
          dossierSlug: "mysore-malabar-1792",
          arcToNext: {
            id: "trail-cotton-4",
            kind: "trade",
            lenses: ["routes", "voices"],
            from: { name: "Mysore", coords: [76.68, 12.42] },
            to: { name: "Faridpur & Santiniketan, Bengal", coords: [88.36, 22.57] },
            yearSpan: [1792, 1913],
            label: "From Deindustrialized Looms to Swadeshi Khadi",
            summary:
              "Bengal's peasant districts and anticolonial thinkers reclaimed hand-spun cotton as economic sovereignty.",
            citations: ["akDuttEarly", "akJackFaridpur"],
          },
          citations: ["akBuchanan1", "akDuttEarly"],
        },
        {
          step: 5,
          placeName: "Faridpur & Santiniketan, Bengal",
          coords: [88.36, 22.57],
          year: 1913,
          eraLabel: "Swadeshi Spinning Wheel",
          headline: "Gandhi's 1924 postcard thanked London supporter Mirabehn for charkha funds",
          detail:
            "Across the era of Tagore's 1913 Santiniketan letters and Jack's 1916 Faridpur household census, hand-spun khadi turned everyday cotton shirts into a global symbol of swadeshi autonomy.",
          dossierSlug: "bengal-cosmopolis-1913",
          citations: ["akJackFaridpur", "plBapuMira"],
        },
      ],
      sources: collectSources([
        "akPeriplus",
        "wpMuziris",
        "plEic1",
        "akMoreland1623",
        "akFoster1661",
        "akBuchanan1",
        "akDuttEarly",
        "akJackFaridpur",
        "plBapuMira",
      ]),
    },
  ];
}

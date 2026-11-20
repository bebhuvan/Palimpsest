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
  ];
}

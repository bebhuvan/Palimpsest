import type { OriginTrail } from "@palimpsest/schema";
import { type BraidedTrailSpec, buildBraidedTrail } from "./seed-trails-braided.ts";

const M4_TRAIL_SPECS: readonly BraidedTrailSpec[] = [
  {
    slug: "fermented-sauce-garum-to-soy",
    title: "Umami in a Bottle: Han Jiang, Garum & Nước Mắm",
    everydayItem: "Fermented Sauces",
    hook: "How ancient salt-fermented soy beans and Mediterranean fish vats converged into global pantry condiments.",
    accentColor: "#B45309",
    theme: "kitchen-crops",
    lenses: ["routes", "craft"],
    yearSpan: [-100, 1837],
    summary:
      "Salt fermentation solved protein preservation across East Asia and the Mediterranean simultaneously—turning surplus soy, wheat, and oily fish into shelf-stable liquid umami traded along rivers, Roman ports, and Indian Ocean decks.",
    stops: [
      {
        placeName: "Qufu, Shandong",
        coords: [116.983, 35.6],
        year: -100,
        eraLabel: "Han Stone Kitchens & Jiang",
        headline:
          "Han stone reliefs and texts record salted soybean jiang sauces fermenting in Shandong courtyards",
        detail:
          "Han households fermented steamed soybeans and roasted grains with brine in earthenware crocks, turning seasonal harvests into savory paste and early liquid soy.",
        dossierSlug: "changan-silk-road-126bce",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-umami-1",
          kind: "trade",
          lenses: ["routes"],
          toName: "Baelo Claudia, Hispania",
          toCoords: [-5.775, 36.09],
          yearSpan: [-100, 100],
          label: "Same-Era Salted Protein Preservation Across Eurasia",
          summary:
            "While Han kitchens brewed soy jiang, Atlantic and Mediterranean coasts salted bluefin tuna into amphorae of liquid garum.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Baelo Claudia, Hispania",
        coords: [-5.775, 36.09],
        year: 100,
        eraLabel: "Roman Seaside Garum Vats",
        headline:
          "Industrial stone-lined vats at Gibraltar fermented tuna viscera and sea salt into imperial exports",
        detail:
          "Excavated cetariae salting tanks at Baelo Claudia supplied sealed clay amphorae of garum to Roman camps from Pompeii to Britain.",
        dossierSlug: "rome-kushan-han-150",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-umami-2",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Yuasa, Wakayama",
          toCoords: [135.19, 34.029],
          yearSpan: [100, 1254],
          label: "Temple Miso Runoff Becomes Brewed Shoyu",
          summary:
            "Monastic fermented-grain techniques in Kamakura Japan separated dark savory liquid from Kinzanji miso vats.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Yuasa, Wakayama",
        coords: [135.19, 34.029],
        year: 1254,
        eraLabel: "Birthplace of Japanese Shoyu",
        headline:
          "Monk Kakushin refined miso liquid runoff into clear brewed soy sauce in Wakayama",
        detail:
          "Returning from Song China, Kakushin introduced Kinzanji miso whose cedar-vat pressings launched commercial Japanese shoyu brewing.",
        dossierSlug: "hangzhou-song-printing-1200",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-umami-3",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Phú Quốc Island, Vietnam",
          toCoords: [103.957, 10.229],
          yearSpan: [1254, 1820],
          label: "Southeast Asian Jackfruit-Vat Fish Fermentation",
          summary:
            "Gulf of Thailand fisheries perfected multi-month anchovy and sea-salt pressing inside towering timber barrels.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Phú Quốc, Vietnam",
        coords: [103.957, 10.229],
        year: 1820,
        eraLabel: "Nước Mắm Timber Cellars",
        headline:
          "Hooped tropical hardwood barrels pressed layered anchovies and sea salt into amber nước mắm",
        detail:
          "Carefully drained first-press liquid turned coastal Gulf catches into Vietnam's essential culinary seasoning traded across Indochina ports.",
        entitySlug: "vietnamese-kiln-ceramics",
        citations: ["wpSpices"],
        arcToNext: {
          id: "trail-umami-4",
          kind: "trade",
          lenses: ["routes", "craft"],
          toName: "Worcester, England",
          toCoords: [-2.221, 52.191],
          yearSpan: [1820, 1837],
          label: "Indian Tamarind & Anchovy Recipe Ferments in Worcestershire",
          summary:
            "Bengal colonial officials brought fermented tamarind-fish recipes to English apothecaries who aged a barrel into Worcestershire sauce.",
          citations: ["wpSpices"],
        },
      },
      {
        placeName: "Worcester, England",
        coords: [-2.221, 52.191],
        year: 1837,
        eraLabel: "Forgotten Barrel in the Cellar",
        headline:
          "Chemists John Wheeley Lea and William Perrins bottled fermented tamarind-anchovy vinegar",
        detail:
          "Initially too pungent to drink fresh, the spiced Bengal-inspired mash mellowed after eighteen months in cellar casks—becoming a global bottled condiment.",
        entitySlug: "cottonara-black-pepper-kitchen-globalization",
        citations: ["wpSpices"],
      },
    ],
  },
  {
    slug: "calendar-leap-and-almanac",
    title: "The Calendar on Your Wall: Sirius Floods, Khayyam & 1582",
    everydayItem: "Calendar",
    hook: "How Nile flood watchers, Maya day-keepers, Isfahan astronomers, and Roman clerks built the 365-day year.",
    accentColor: "#0E7490",
    theme: "numbers-money",
    lenses: ["beliefs", "craft", "peoples"],
    yearSpan: [-2700, 1873],
    summary:
      "Earth's orbit refuses to divide evenly into whole days. From Egyptian star priests and Mesoamerican Long Count stelae to Omar Khayyam's leap cycle and Meiji Tokyo's overnight switch, every wall calendar encodes centuries of cross-cultural sky-watching.",
    stops: [
      {
        placeName: "Heliopolis, Egypt",
        coords: [31.289, 30.13],
        year: -2700,
        eraLabel: "Sirius & the 365-Day Civic Year",
        headline:
          "Nile temple astronomers anchored a 365-day civic year to the heliacal rising of Sirius",
        detail:
          "Twelve thirty-day months plus five epagomenal festival days aligned irrigation accounting with the annual Nile inundation.",
        entitySlug: "alexandreia-egypt-mint",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-cal-1",
          kind: "science",
          lenses: ["beliefs", "craft"],
          toName: "Izapa, Chiapas",
          toCoords: [-92.18, 14.923],
          yearSpan: [-2700, -300],
          label: "Independent Solar & Ritual Timekeeping",
          summary:
            "Across the Atlantic, Mesoamerican astronomers synchronized a 260-day ritual count with a 365-day solar calendar.",
          citations: ["wpCalendarClock"],
        },
      },
      {
        placeName: "Izapa, Mesoamerica",
        coords: [-92.18, 14.923],
        year: -300,
        eraLabel: "Calendar Round & Long Count",
        headline:
          "Mesoamerican day-keepers interlocked 260-day and 365-day cycles into 52-year rounds",
        detail:
          "Stone monuments at Izapa bridged Olmec ritual timekeeping and Classic Maya astronomical stelae accurate across millennia.",
        entitySlug: "maya-shell-numerals",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-cal-2",
          kind: "science",
          lenses: ["craft", "routes"],
          toName: "Isfahan, Seljuk Iran",
          toCoords: [51.675, 32.653],
          yearSpan: [-300, 1079],
          label: "Seljuk Astronomical Leap-Year Reform",
          summary:
            "In eleventh-century Isfahan, Omar Khayyam's team refined solar year measurements far tighter than the Julian drift.",
          citations: ["wpCalendarClock"],
        },
      },
      {
        placeName: "Isfahan, Iran",
        coords: [51.675, 32.653],
        year: 1079,
        eraLabel: "Omar Khayyam's Jalali Year",
        headline:
          "Omar Khayyam's observatory calculated a vernal-equinox solar calendar accurate to 1 day in 5,000 years",
        detail:
          "Anchored precisely to the spring equinox (Nowruz), the Jalali intercalation scheme outperformed Europe's Julian calendar five centuries before Rome reformed it.",
        dossierSlug: "merv-khayyam-observatory-1118",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-cal-3",
          kind: "science",
          lenses: ["beliefs", "craft"],
          toName: "Rome, Papal States",
          toCoords: [12.483, 41.893],
          yearSpan: [1079, 1582],
          label: "Fixing the Ten-Day Julian Drift",
          summary:
            "By 1582, the Julian leap rule had pushed the spring equinox ten days off schedule, prompting the Gregorian reform.",
          citations: ["wpCalendarClock"],
        },
      },
      {
        placeName: "Rome, Italy",
        coords: [12.483, 41.893],
        year: 1582,
        eraLabel: "Gregorian Intercalation",
        headline:
          "Astronomer Aloysius Lilius and Pope Gregory XIII skipped ten October days to realign Easter",
        detail:
          "Dropping century leap years unless divisible by 400 cut seasonal drift, though Protestant, Orthodox, and Asian states adopted the rule across three centuries.",
        dossierSlug: "year-1543",
        citations: ["wpCalendarClock"],
        arcToNext: {
          id: "trail-cal-4",
          kind: "diplomacy",
          lenses: ["peoples", "routes"],
          toName: "Tokyo, Meiji Japan",
          toCoords: [139.692, 35.689],
          yearSpan: [1582, 1873],
          label: "Synchronizing Global Trade & Banking Schedules",
          summary:
            "Meiji Japan leaped directly from its traditional lunisolar twelfth month to January 1, 1873.",
          citations: ["wpCalendarClock"],
        },
      },
      {
        placeName: "Tokyo, Japan",
        coords: [139.692, 35.689],
        year: 1873,
        eraLabel: "Meiji Calendar Jump",
        headline:
          "Meiji reformers skipped twenty-eight days overnight to align banks, ports, and ministries globally",
        detail:
          "Emperor Meiji's decree turned the third day of the twelfth month into January 1, 1873—eliminating a costly thirteenth intercalary salary month in the state budget.",
        dossierSlug: "meiji-tokyo-1871",
        citations: ["wpCalendarClock"],
      },
    ],
  },
  {
    slug: "ice-house-to-fridge",
    title: "A Cold Drink: Persian Yakhchāls, Saltpeter & Ice Ships",
    everydayItem: "Ice & Refrigeration",
    hook: "How mudbrick desert cones, endothermic Mughal salts, and New England pond-ice clippers cooled the tropics.",
    accentColor: "#2563EB",
    theme: "science-medicine",
    lenses: ["craft", "routes"],
    yearSpan: [-400, 1833],
    summary:
      "Artificial cold began long before electric compressors: Iranian desert builders froze water under clear night skies, Mughal cooks swirled saltpeter around silver flasks, and Boston merchants shipped sawdusted pond ice across the equator to Calcutta.",
    stops: [
      {
        placeName: "Yazd, Iran",
        coords: [54.368, 31.897],
        year: -400,
        eraLabel: "Yakhchāl Radiative Cooling",
        headline:
          "Mudbrick yakhchāl domes froze desert winter water via nocturnal radiation and wind-catchers",
        detail:
          "Thick lime-ash mortar walls insulated subterranean ice pits fed by gravity qanat channels, storing winter ice through blistering summers.",
        entitySlug: "qanat-desert-engineering",
        citations: ["wpQanat", "wpHistoryOfScience"],
        arcToNext: {
          id: "trail-ice-1",
          kind: "trade",
          lenses: ["routes"],
          toName: "Damascus & Cairo",
          toCoords: [36.309, 33.513],
          yearSpan: [-400, 1280],
          label: "Mamluk Mountain Snow Relays",
          summary:
            "Medieval Syrian horse relays and fast galleys packed compacted Mount Lebanon snow to Damietta and Cairo hospitals.",
          citations: ["wpBimaristan"],
        },
      },
      {
        placeName: "Damascus, Mamluk Syria",
        coords: [36.309, 33.513],
        year: 1280,
        eraLabel: "Snow-Ships to Cairo",
        headline:
          "Mamluk relay runners and snow-ships hauled Lebanon snow to cool syrups and hospital wards",
        detail:
          "State-funded barid postal relays insulated mountain snow in felt and straw for royal kitchens and Cairo's Mansuri bimaristan pharmacy.",
        entitySlug: "bimaristan-hospital-model",
        citations: ["wpBimaristan"],
        arcToNext: {
          id: "trail-ice-2",
          kind: "science",
          lenses: ["craft"],
          toName: "Agra, Mughal India",
          toCoords: [78.02, 27.18],
          yearSpan: [1280, 1590],
          label: "Endothermic Saltpeter Chilling in Hindustan",
          summary:
            "Mughal court records describe chilling river water on the plains by dissolving Bihar potassium nitrate.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Agra, Mughal India",
        coords: [78.02, 27.18],
        year: 1590,
        eraLabel: "Ain-i-Akbari Chemical Cold",
        headline:
          "Abul-Fazl recorded saltpeter-water swirling chilling imperial sherbets on the Ganges plain",
        detail:
          "Spinning metal flasks inside brine-and-saltpeter baths drew heat out chemically, pairing chemical cooling with winter ice harvested in earthen pans near Lahore.",
        dossierSlug: "fatehpur-sikri-ibadat-1578",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-ice-3",
          kind: "trade",
          lenses: ["routes"],
          toName: "Calcutta, Bengal",
          toCoords: [88.37, 22.568],
          yearSpan: [1590, 1833],
          label: "Transoceanic Ice Clippers Reach the Hooghly",
          summary:
            "Frederic Tudor's brig Tuscany sailed 16,000 miles from Massachusetts around Africa with 180 tons of pond ice.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Calcutta, Bengal",
        coords: [88.37, 22.568],
        year: 1833,
        eraLabel: "Global Ice House Trade",
        headline:
          "Sawdust-packed New England pond ice reached Calcutta's Ice House after four months at sea",
        detail:
          "Residents built a vaulted masonry Ice House on Hare Street, turning frozen American lakes into an Indian Ocean summer staple until mechanical ice plants arrived.",
        entitySlug: "calcutta-presses-periodicals-universities",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "lock-key-and-seal",
    title: "A Lock & Key: Cylinder Seals, Assyrian Pin Tumblers & Safes",
    everydayItem: "Locks & Seals",
    hook: "How Mesopotamian clay seals, Assyrian wooden pin tumblers, and Ming brass puzzle locks guarded daily property.",
    accentColor: "#9333EA",
    theme: "craft-music-games",
    lenses: ["craft", "routes"],
    yearSpan: [-2600, 1818],
    summary:
      "Every house key traces back to an ingenious mechanical grammar invented across the ancient Near East: Mesopotamian rolled cylinder seals gave way to Assyrian wooden pin tumblers, pocketable Roman ring-keys, Ming trick padlocks, and precision steel safes.",
    stops: [
      {
        placeName: "Ur, Mesopotamia",
        coords: [46.105, 30.962],
        year: -2600,
        eraLabel: "Lapis Cylinder Seals",
        headline:
          "Carved stone cylinder seals rolled across wet clay jar stoppers as tamper-evident locks",
        detail:
          "Before metal bolts, Sumerian storerooms relied on unique engraved lapis lazuli and shell seals pressed over door-peg mud lumps.",
        dossierSlug: "uruk-indus-2100bce",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-lock-1",
          kind: "craft",
          lenses: ["craft"],
          toName: "Dur-Sharrukin (Khorsabad)",
          toCoords: [43.229, 36.51],
          yearSpan: [-2600, -710],
          label: "From Clay Seals to Falling Pin Tumblers",
          summary:
            "Assyrian palace carpenters turned gravity-dropped wooden pins inside hollow bolts into true mechanical locks.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Dur-Sharrukin (Khorsabad), Assyria",
        coords: [43.229, 36.51],
        year: -710,
        eraLabel: "Wooden Pin-Tumbler Locks",
        headline:
          "Earliest surviving wooden pin-tumbler lock used falling pins lifted by a peg-toothed key",
        detail:
          "Inserting the toothbrush-like wooden key raised loose interior pins clear of the bolt shear line—the exact ancestor of modern Yale cylinders.",
        entitySlug: "neo-assyrian-empire",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-lock-2",
          kind: "craft",
          lenses: ["routes", "craft"],
          toName: "Pompeii, Roman Italy",
          toCoords: [14.49, 40.751],
          yearSpan: [-710, 70],
          label: "Miniaturizing Iron & Bronze Keys",
          summary:
            "Roman smiths shrunk foot-long wooden keys into wearable bronze signet ring-keys guarding strongboxes.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Pompeii, Italy",
        coords: [14.49, 40.751],
        year: 70,
        eraLabel: "Warded Locks & Ring-Keys",
        headline:
          "Bronze and iron warded locks paired internal metal obstacles with wearable finger-ring keys",
        detail:
          "Ash-buried Pompeian strongboxes preserve spring bolts and intricate keyhole wards protecting household ledgers and coin chests.",
        entitySlug: "rome-mint",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-lock-3",
          kind: "craft",
          lenses: ["craft", "routes"],
          toName: "Suzhou, Ming China",
          toCoords: [120.619, 31.3],
          yearSpan: [70, 1400],
          label: "Eurasian Spring-Barb Brass Padlocks",
          summary:
            "Chinese and Silk Road metalworkers perfected animal-shaped brass padlocks requiring multi-step hidden slides.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Suzhou, China",
        coords: [120.619, 31.3],
        year: 1400,
        eraLabel: "Ming Trick Brass Padlocks",
        headline:
          "Ming locksmiths forged brass fish and dragon spring padlocks with concealed puzzle slides",
        detail:
          "Even holding the right key could not open a Suzhou trick lock without pressing hidden fins or sliding false belly plates in exact sequence.",
        dossierSlug: "beijing-grand-canal-1449",
        citations: ["wpHistoryOfScience"],
        arcToNext: {
          id: "trail-lock-4",
          kind: "craft",
          lenses: ["craft"],
          toName: "Wolverhampton, England",
          toCoords: [-2.125, 52.584],
          yearSpan: [1400, 1818],
          label: "Industrial Precision & Pick-Detector Levers",
          summary:
            "British Admiralty rewards for an unpickable naval dockyard lock drove Jeremiah Chubb's 1818 detector mechanism.",
          citations: ["wpHistoryOfScience"],
        },
      },
      {
        placeName: "Wolverhampton, England",
        coords: [-2.125, 52.584],
        year: 1818,
        eraLabel: "Chubb Detector Lever Lock",
        headline:
          "Jeremiah Chubb's lever lock jammed deliberately on pick attempts, launching modern safes",
        detail:
          "An internal detector spring trapped any false probe while signaling the rightful owner—standing unbeaten at Portsmouth naval trials.",
        entitySlug: "clockwork-celestial-globe-by-emmoser",
        citations: ["wpHistoryOfScience"],
      },
    ],
  },
  {
    slug: "university-degree-and-exam",
    title: "A Diploma & Exam: Nalanda Debates, Ijaza, Keju & Bologna",
    everydayItem: "Degrees & Exams",
    hook: "How monastic debates in Bihar, Islamic ijaza licenses in Fez, Song exam booths, and Bologna guilds shaped universities.",
    accentColor: "#147D64",
    theme: "faiths-ideas",
    lenses: ["beliefs", "voices", "peoples"],
    yearSpan: [630, 1088],
    summary:
      "Degrees, transcripts, and standardized entrance exams did not emerge from one continent. Residential scholarship in Nalanda, personal authorization chains (ijaza) in Morocco, anonymous essay cubicles in Kaifeng, and student guilds in Bologna built the modern academic credential.",
    stops: [
      {
        placeName: "Nalanda, Bihar",
        coords: [85.444, 25.137],
        year: 630,
        eraLabel: "Gatekeeper Oral Examinations",
        headline:
          "Nalanda gatekeepers tested logic and Sanskrit debate before admitting pilgrims from across Asia",
        detail:
          "Xuanzang noted that seven or eight out of ten applicants failed Nalanda's rigorous entrance disputation while scholars from Tibet, Korea, and Java studied astronomy, medicine, and logic inside.",
        dossierSlug: "nalanda-gupta-420",
        citations: ["wpLibrariesHistory"],
        arcToNext: {
          id: "trail-univ-1",
          kind: "script",
          lenses: ["beliefs", "voices"],
          toName: "Fez, Idrisid Morocco",
          toCoords: [-4.973, 34.064],
          yearSpan: [630, 859],
          label: "Endowed Mosque-Madrasas & Personal Ijaza Licenses",
          summary:
            "Scholarly travel across Dar al-Islam formalized written ijaza certificates authorizing graduates to teach specific texts.",
          citations: ["wpLibrariesHistory"],
        },
      },
      {
        placeName: "Fez, Morocco",
        coords: [-4.973, 34.064],
        year: 859,
        eraLabel: "Al-Qarawiyyin & the Ijaza",
        headline:
          "Fatima al-Fihri's endowed mosque-school issued personal ijaza teaching licenses across the Maghreb",
        detail:
          "Rather than certifying an institution alone, an ijaza named the student, the book mastered, and the unbroken oral chain back to the author.",
        dossierSlug: "fez-qayrawan-learning-980",
        citations: ["wpLibrariesHistory"],
        arcToNext: {
          id: "trail-univ-2",
          kind: "script",
          lenses: ["peoples", "voices"],
          toName: "Kaifeng, Northern Song",
          toCoords: [114.345, 34.795],
          yearSpan: [859, 1070],
          label: "Anonymous Numbered Civil-Service Exam Cubicles",
          summary:
            "Song China scaled written meritocratic testing so clerks recopied candidates' calligraphy to blind graders.",
          citations: ["wpLibrariesHistory"],
        },
      },
      {
        placeName: "Kaifeng, China",
        coords: [114.345, 34.795],
        year: 1070,
        eraLabel: "Northern Song Keju Cubicles",
        headline:
          "Song examiners sealed candidates' names and recopied essays in ink to prevent favoritism",
        detail:
          "Thousands sat for days inside individual brick stalls writing policy and classical prose—creating the earliest mass standardized written exam.",
        dossierSlug: "kaifeng-song-1080",
        citations: ["wpLibrariesHistory"],
        arcToNext: {
          id: "trail-univ-3",
          kind: "diplomacy",
          lenses: ["peoples", "beliefs"],
          toName: "Bologna, Northern Italy",
          toCoords: [11.343, 44.494],
          yearSpan: [1070, 1088],
          label: "Student Guilds Charter the European Universitas",
          summary:
            "Foreign law students organized mutual-protection corporations in Bologna that issued the licentia docendi degree.",
          citations: ["wpConstitutionLaw", "wpLibrariesHistory"],
        },
      },
      {
        placeName: "Bologna, Italy",
        coords: [11.343, 44.494],
        year: 1088,
        eraLabel: "Student Guilds & Licentia Docendi",
        headline:
          "Foreign student corporations hired law professors and coined the corporate term universitas",
        detail:
          "Fining teachers who arrived late or skipped hard statutes, Bologna's student-led law school granted degrees recognized across Latin Christendom.",
        dossierSlug: "salerno-trotula-medicine-1120",
        citations: ["wpConstitutionLaw", "wpLibrariesHistory"],
      },
    ],
  },
];

/** Five net-new Everyday Origin Trails added in M4 (50 -> 55). */
export function buildM4OriginTrails(): OriginTrail[] {
  return M4_TRAIL_SPECS.map(buildBraidedTrail);
}

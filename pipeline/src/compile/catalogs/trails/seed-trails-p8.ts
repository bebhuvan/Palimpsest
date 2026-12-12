import type { OriginTrail, SourceCitation } from "@palimpsest/schema";
import { type BraidedTrailSpec, buildBraidedTrail } from "./seed-trails-braided.ts";

function wpTopic(id: string, title: string, slug: string): SourceCitation {
  return {
    id,
    source: "wikipedia",
    title: `Wikipedia — ${title}`,
    url: `https://en.wikipedia.org/wiki/${slug}`,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

const P8_TOPIC_SOURCES = {
  wpPhotography: wpTopic(
    "wpPhotography",
    "History of Photography & Motion Picture Film",
    "History_of_photography",
  ),
  wpAnesthesia: wpTopic(
    "wpAnesthesia",
    "History of General Anesthesia & Antiseptic Surgery",
    "History_of_general_anesthesia",
  ),
  wpElectricity: wpTopic(
    "wpElectricity",
    "History of Electromagnetic Theory & Radio",
    "History_of_electromagnetic_theory",
  ),
  wpSanitation: wpTopic(
    "wpSanitation",
    "History of Water Supply & Sanitation",
    "History_of_water_supply_and_sanitation",
  ),
  wpGlass: wpTopic("wpGlass", "History of Glass & Silvered Mirrors", "History_of_glass"),
  wpSatire: wpTopic(
    "wpSatire",
    "History of Satire, Editorial Cartoons & Broadsheets",
    "Editorial_cartoon",
  ),
  wpBoardGames: wpTopic(
    "wpBoardGames",
    "History of Go, Mancala, Pachisi & Playing Cards",
    "History_of_games",
  ),
  wpBallotPassport: wpTopic(
    "wpBallotPassport",
    "Ostracism, Secret Ballots & the Nansen Passport",
    "Secret_ballot",
  ),
  wpBridgesCables: wpTopic(
    "wpBridgesCables",
    "Suspension Bridges & Transatlantic Telegraph Cables",
    "Suspension_bridge",
  ),
  wpSoap: wpTopic("wpSoap", "History of Soap & Alkali Hygiene", "Soap"),
  wpCanning: wpTopic("wpCanning", "Food Canning & Tin-Plate Preservation", "Canning"),
  wpCheeseTeahouse: wpTopic(
    "wpCheeseTeahouse",
    "History of Cheese, Fermented Milk & Teahouses",
    "History_of_cheese",
  ),
  wpMusicalNotation: wpTopic(
    "wpMusicalNotation",
    "History of Musical Notation & Polyphony",
    "Musical_notation",
  ),
  wpConcrete: wpTopic("wpConcrete", "Roman Pozzolana, Lime Mortar & Portland Cement", "Concrete"),
  wpSewingNeedle: wpTopic(
    "wpSewingNeedle",
    "Sewing Needles, Lockstitch Machines & Riveted Denim",
    "Sewing_needle",
  ),
  wpMatches: wpTopic(
    "wpMatches",
    "Sulfur Splints, Safety Phosphorus & Friction Matchboxes",
    "Match",
  ),
  wpAmberPaleo: wpTopic("wpAmberPaleo", "Amber Road, Baltic Succinite & Paleoentomology", "Amber"),
  wpGnosticScrolls: wpTopic(
    "wpGnosticScrolls",
    "Nag Hammadi Codices, Sabians, Dunhuang & Manichaean Texts",
    "Nag_Hammadi_library",
  ),
  wpFermentationMicrobes: wpTopic(
    "wpFermentationMicrobes",
    "Fermentation, Koji Mold, Microscopy & Microbial Biology",
    "Fermentation_in_food_processing",
  ),
  wpGiftAnthropology: wpTopic(
    "wpGiftAnthropology",
    "Reciprocity, Commons, Gift Exchange & Cultural Anthropology",
    "Cultural_anthropology",
  ),
} as const satisfies Record<string, SourceCitation>;

type P8TopicKey = keyof typeof P8_TOPIC_SOURCES;

interface P8TrailEntry {
  readonly topicSource: P8TopicKey;
  readonly spec: BraidedTrailSpec;
}

const P8_TRAIL_ENTRIES: readonly P8TrailEntry[] = [
  {
    topicSource: "wpPhotography",
    spec: {
      slug: "photography-camera-obscura-cinema",
      title: "The Snapshot & Movie Screen: Camera Obscura to Silent Film",
      everydayItem: "Photographs & Cinema",
      hook: "How pinhole optics in Fatimid Cairo, silvered copper plates, and Shanghai garden screenings taught light to hold still and move.",
      accentColor: "#0F62FE",
      theme: "science-medicine",
      lenses: ["craft", "routes", "voices"],
      yearSpan: [1021, 1931],
      summary:
        "Capturing and projecting reality began centuries before celluloid: Ibn al-Haytham proved light travels in straight lines inside darkened Cairo chambers, 19th-century chemists fixed shadows onto silver and iron salts, and Lumière operators turned Paris, Cairo, and Shanghai courtyards into cinema's first global circuit.",
      stops: [
        {
          placeName: "Cairo, Fatimid Egypt",
          coords: [31.2358, 30.0444],
          year: 1021,
          eraLabel: "Darkened Chamber & Pinhole Rays",
          headline:
            "Ibn al-Haytham projected inverted candle flames inside a dark room to prove vision enters the eye",
          detail:
            "In his Book of Optics (Kitab al-Manazir), Ibn al-Haytham lined up five lanterns before a tiny aperture in a shuttered room, demonstrating that upside-down images preserve order because light rays cross without mingling.",
          dossierSlug: "fez-qayrawan-learning-980",
          entitySlug: "cairo-citadel",
          citations: ["wpEyeglassesOptics"],
          arcToNext: {
            id: "trail-photo-1",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Paris & London",
            toCoords: [2.3522, 48.8567],
            yearSpan: [1021, 1839],
            label: "From Optical Projection to Light-Sensitive Chemistry",
            summary:
              "Artists traced camera-obscura projections for centuries until Niépce, Daguerre, Talbot, and Anna Atkins fixed shadows chemically.",
            citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
          },
        },
        {
          placeName: "Paris & London",
          coords: [2.3522, 48.8567],
          year: 1839,
          eraLabel: "Silver Plates & Botanical Cyanotypes",
          headline:
            "Daguerreotype silver-mercury plates and Herschel's Prussian-blue cyanotypes froze fleeting daylight",
          detail:
            "While Paris announced Louis Daguerre's mirror-sharp copper plates in 1839, English botanist Anna Atkins used ferric cyanotypes in 1843 to publish the world's first photographically illustrated book, preserving marine algae silhouettes.",
          dossierSlug: "darwin-pasteur-science-1859",
          entitySlug: "anna-atkins-british-algae-cyanotypes",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-photo-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Beirut & Cairo",
            toCoords: [31.26, 30.05],
            yearSpan: [1839, 1870],
            label: "Wet-Collodion Studios Along Suez Routes",
            summary:
              "Port studios across the eastern Mediterranean sold albumen prints and portraits to pilgrims, steamship passengers, and local elites.",
            citations: ["wpMulti"],
          },
        },
        {
          placeName: "Beirut & Cairo, Ottoman Levant",
          coords: [31.26, 30.05],
          year: 1870,
          eraLabel: "Albumen Prints & Portable Darkrooms",
          headline:
            "Traveling glass-plate studios turned Pyramids, city streets, and family portraits into affordable paper prints",
          detail:
            "Working out of Beirut and Cairo, studios such as Maison Bonfils and local Armenian photographers coated glass plates with collodion on the spot, supplying albums while Arab Nahda journals debated visual realism.",
          dossierSlug: "suez-telegraph-1869",
          entitySlug: "bonfils-photograph-of-cairo-pyramids",
          citations: ["wpMulti"],
          arcToNext: {
            id: "trail-photo-3",
            kind: "trade",
            lenses: ["routes", "voices"],
            toName: "Shanghai, China",
            toCoords: [121.4737, 31.2304],
            yearSpan: [1870, 1896],
            label: "Cinématographe Reaches Teahouse Gardens",
            summary:
              "Within eight months of Paris's first screening, cranked projectors illuminated Shanghai's Xu Garden with " +
              "electric shadow-plays.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Shanghai, China",
          coords: [121.4737, 31.2304],
          year: 1896,
          eraLabel: "Electric Shadow-Plays (Dianying)",
          headline:
            "Lumière and Spanish showmen screened moving trains and street scenes in Shanghai tea gardens within months of Paris",
          detail:
            "Chinese audiences dubbed projected film 'electric shadows' (dianying), connecting celluloid reels directly to centuries-old shadow-puppetry and soon launching domestic Peking-opera and silent-drama studios.",
          dossierSlug: "shanghai-tokyo-modernism-1922",
          entitySlug: "commercial-press-shanghai",
          citations: ["wpMulti"],
          arcToNext: {
            id: "trail-photo-4",
            kind: "craft",
            lenses: ["voices", "routes"],
            toName: "Buenos Aires, Argentina",
            toCoords: [-58.3816, -34.6037],
            yearSpan: [1896, 1931],
            label: "Synchronized Sound & Vernacular Cinema",
            summary:
              "Optical soundtracks turned silent neighborhood cinemas in Latin America, India, and Egypt into multilingual song halls.",
            citations: ["wpMulti"],
          },
        },
        {
          placeName: "Buenos Aires, Argentina",
          coords: [-58.3816, -34.6037],
          year: 1931,
          eraLabel: "Optical Sound & Studio Era",
          headline:
            "Movietone newsreels and Buenos Aires tango films married optical soundwaves directly onto 35mm film edges",
          detail:
            "Before Hollywood monopolized screens, local studios in Buenos Aires, Cairo, Bombay, and Shanghai recorded optical audio strips onto celluloid, making cinema a fiercely regional spoken and musical medium.",
          dossierSlug: "buenos-aires-mexico-arts-1944",
          citations: ["wpMulti"],
        },
      ],
    },
  },
  {
    topicSource: "wpAnesthesia",
    spec: {
      slug: "anesthesia-opium-ether-asepsis",
      title: "Surgery Without Screaming: Mandrake Sponges, Tsūsensan & Ether",
      everydayItem: "Surgical Anesthesia",
      hook: "How Han herbal wine, Salernitan soporific sponges, and Hanaoka Seishū's nightshade preceded ether and sterile wards.",
      accentColor: "#DC2626",
      theme: "science-medicine",
      lenses: ["craft", "beliefs", "shocks"],
      yearSpan: [200, 1867],
      summary:
        "For two millennia, surviving surgery meant enduring agonizing speed followed by fatal hospital infection. Across China, Italy, Byzantium, Edo Japan, and Victorian Europe, healers paired plant alkaloids with ward hygiene to conquer pain and sepsis together.",
      stops: [
        {
          placeName: "Luoyang & Bozhou, Han China",
          coords: [112.45, 34.62],
          year: 200,
          eraLabel: "Herbal Wine Draughts",
          headline:
            "Eastern Han physician Hua Tuo administered boiled Mafeisan powder in wine before abdominal incisions",
          detail:
            "Recorded in the Book of the Later Han, Hua Tuo induced deep unconsciousness for internal excisions and sutured wounds with herbal salves—though his exact formula vanished after his execution.",
          dossierSlug: "rome-kushan-han-150",
          entitySlug: "emperor-huan-of-han",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-anesth-1",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Salerno, Southern Italy",
            toCoords: [14.7667, 40.6833],
            yearSpan: [200, 1120],
            label: "Botanical Alkalis in Mediterranean Sponges",
            summary:
              "Arabic and Greek herbals merged in Salerno into inhaled soporific sponges soaked in mandrake, poppy, and henbane.",
            citations: ["wpTrotula", "wpBimaristan"],
          },
        },
        {
          placeName: "Salerno, Italy",
          coords: [14.7667, 40.6833],
          year: 1120,
          eraLabel: "Spongia Somnifera",
          headline:
            "Salernitan surgeons steeped sea sponges in opium, mandrake, and hemlock to dull patients' pain before cutting",
          detail:
            "Drawn from Greco-Arabic pharmacology translated along the Bay of Naples, the Antidotarium Nicolai instructed attendants to steam the dried sponge and hold it over the patient's nostrils, reviving them afterward with vinegar.",
          dossierSlug: "salerno-trotula-medicine-1120",
          entitySlug: "schola-medica-salernitana",
          citations: ["wpTrotula"],
          arcToNext: {
            id: "trail-anesth-2",
            kind: "science",
            lenses: ["craft", "beliefs"],
            toName: "Constantinople, Byzantium",
            toCoords: [28.955, 41.019],
            yearSpan: [1120, 1136],
            label: "Salaried Surgical Wards & Clean Linens",
            summary:
              "Byzantine monastic charters separated surgical beds, boiling tools and rotating fresh wool blankets to curb post-operative rot.",
            citations: ["wpBimaristan", "wpQuarantine"],
          },
        },
        {
          placeName: "Constantinople, Byzantine Empire",
          coords: [28.955, 41.019],
          year: 1136,
          eraLabel: "Pantokrator Surgical Ward",
          headline:
            "Pantokrator Hospital's 1136 charter dedicated a ten-bed surgical wing with hot baths and boiled instruments",
          detail:
            "Equipped with fifty beds across five wards, salaried male and female doctors, and a full-time herbalist-pharmacist, Pantokrator proved hospital survival depended on cleanliness as much as blades.",
          dossierSlug: "komnene-pantokrator-byzantium-1140",
          entitySlug: "byzantine-medicine",
          citations: ["wpBimaristan"],
          arcToNext: {
            id: "trail-anesth-3",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Wakayama & Edo, Japan",
            toCoords: [135.43, 34.26],
            yearSpan: [1136, 1804],
            label: "Dutch Anatomy Meets Japanese Alkaloids",
            summary:
              "Studying Kaitai Shinsho dissections alongside Chinese herbals, Hanaoka Seishū mastered repeatable general anesthesia.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Kishū & Edo, Japan",
          coords: [135.43, 34.26],
          year: 1804,
          eraLabel: "Tsūsensan & Rangaku Surgery",
          headline:
            "Hanaoka Seishū performed painless tumor excision in 1804—forty-two years before Boston's Ether Dome",
          detail:
            "Guided by Dutch anatomical books (Rangaku) and trials volunteered by his wife and mother, Hanaoka blended Datura metel and monkshood into Tsūsensan, putting sixty-year-old patient Kan Aiya into deep surgical sleep.",
          dossierSlug: "nagasaki-rangaku-edo-1774",
          entitySlug: "kaitai-shinsho-anatomy",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-anesth-4",
            kind: "science",
            lenses: ["craft", "shocks"],
            toName: "Paris & Glasgow",
            toCoords: [2.3522, 48.8567],
            yearSpan: [1804, 1867],
            label: "Ether Vapor Meets Carbolic Antisepsis",
            summary:
              "Volatile ether and chloroform conquered pain, while Pasteur's germ experiments guided Lister to sterilize wounds.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Paris & Glasgow",
          coords: [2.3522, 48.8567],
          year: 1867,
          eraLabel: "Antiseptic Operating Theater",
          headline:
            "Volatile ether and Pasteur's microbiology combined with carbolic sprays to slash surgical mortality",
          detail:
            "Once inhaled ether and chloroform freed surgeons from racing the clock, Joseph Lister applied Louis Pasteur's microbe findings—scrubbing hands, soaking dressings in phenol, and transforming the operating theater from a slaughterhouse into a clinic.",
          dossierSlug: "darwin-pasteur-science-1859",
          entitySlug: "louis-pasteur",
          citations: ["wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpElectricity",
    spec: {
      slug: "electricity-amber-volta-wireless",
      title: "Sparks in the Air: Baltic Amber, Erekiteru & Millimeter Radio",
      everydayItem: "Electricity & Radio",
      hook: "From rubbed fossil resin and an Edo inventor's friction box to Faraday's coils and J. C. Bose's Kolkata wireless bell.",
      accentColor: "#2563EB",
      theme: "science-medicine",
      lenses: ["craft", "routes", "voices"],
      yearSpan: [-585, 1901],
      summary:
        "Invisible forces that lift dry straw and spin magnetic needles baffled onlookers for two millennia—until Edo craftspeople cranked static boxes, London laboratories wound copper dynamos, and Calcutta physicists bounced invisible radio waves through stone walls.",
      stops: [
        {
          placeName: "Miletus, Aegean Anatolia",
          coords: [27.278, 37.531],
          year: -585,
          eraLabel: "Ēlektron & Lodestone",
          headline:
            "Ionian observers noted rubbed Baltic amber and Magnesia iron ore both moved objects without touching them",
          detail:
            "Amber traded south from Baltic beaches along river portages gave electricity its very name (ēlektron), sparking twenty centuries of debate over invisible effluvia.",
          dossierSlug: "athens-persia-480bce",
          entitySlug: "ephesus-mint",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-elec-1",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Edo (Tokyo), Japan",
            toCoords: [139.7744, 35.6839],
            yearSpan: [-585, 1776],
            label: "Dutch Leyden Jars Inspire Edo Static Boxes",
            summary:
              "Nagasaki Dutch ships carried static-electricity demonstrations that polymath Hiraga Gennai rebuilt in lacquered cedar.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Edo (Tokyo), Japan",
          coords: [139.7744, 35.6839],
          year: 1776,
          eraLabel: "The Erekiteru Generator",
          headline:
            "Polymath Hiraga Gennai rebuilt a broken Dutch electrostatic machine into Japan's lacquerware Erekiteru",
          detail:
            "Working off a damaged Dutch jar bought in Nagasaki, Gennai turned a cranked glass cylinder against gold-foil silk pads, wiring static sparks for curious Edo crowds and medical experiments twenty-four years before Volta's battery.",
          dossierSlug: "nagasaki-rangaku-edo-1774",
          entitySlug: "hiraga-gennai-inventor",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-elec-2",
            kind: "science",
            lenses: ["craft"],
            toName: "London, England",
            toCoords: [-0.1275, 51.5072],
            yearSpan: [1776, 1831],
            label: "Volta's Brine Pile to Faraday's Dynamo",
            summary:
              "Continuous chemical current from Pavia's stacked zinc-copper disks enabled Faraday to induce electricity from motion.",
            citations: ["plFaraday", "wpHistoryOfScience"],
          },
        },
        {
          placeName: "London, England",
          coords: [-0.1275, 51.5072],
          year: 1831,
          eraLabel: "Electromagnetic Induction",
          headline:
            "Bookbinder's apprentice Michael Faraday turned a spinning copper disk and magnet into steady electric current",
          detail:
            "Inside the Royal Institution's basement, Faraday mapped invisible magnetic 'lines of force'—building the prototype electric motor and transformer while corresponding across Europe with Schönbein on electrochemistry.",
          dossierSlug: "year-1857",
          entitySlug: "michael-faraday",
          citations: ["plFaraday", "wpHistoryOfScience"],
          arcToNext: {
            id: "trail-elec-3",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Calcutta, Bengal",
            toCoords: [88.3639, 22.5726],
            yearSpan: [1831, 1895],
            label: "60 GHz Millimeter Radio & Crystal Detectors",
            summary:
              "Using Maxwell's equations, Jagadish Chandra Bose built horn antennas and semiconductor galena receivers in Presidency College.",
            citations: ["wpHistoryOfScience", "wpTelegraphInternet"],
          },
        },
        {
          placeName: "Calcutta, India",
          coords: [88.3639, 22.5726],
          year: 1895,
          eraLabel: "Wireless Across Masonry Walls",
          headline:
            "Jagadish Chandra Bose rang a bell and fired gunpowder wirelessly through 75 feet of masonry in Calcutta Town Hall",
          detail:
            "Operating on a shoestring budget at Presidency College, Bose generated 5-millimeter radio waves, built waveguide horn antennas, and patented galena semiconductor coherers that Marconi's transatlantic receivers later adapted.",
          dossierSlug: "bengal-cosmopolis-1913",
          entitySlug: "calcutta-presses-periodicals-universities",
          citations: ["wpHistoryOfScience", "wpTelegraphInternet"],
          arcToNext: {
            id: "trail-elec-4",
            kind: "science",
            lenses: ["routes", "craft"],
            toName: "Poldhu & Signal Hill",
            toCoords: [-5.266, 50.032],
            yearSpan: [1895, 1901],
            label: "Transatlantic Spark & Solid-State Electronics",
            summary:
              "Long-wave radio arcs bridged oceans for ships at sea, evolving into today's Wi-Fi and wafer fabs.",
            citations: ["wpTelegraphInternet"],
          },
        },
        {
          placeName: "Cornwall & Hsinchu (Wireless Grid)",
          coords: [-5.266, 50.032],
          year: 1901,
          eraLabel: "Oceanic Radio Broadcast",
          headline:
            "Wireless dots crossed the Atlantic in 1901, linking shipboard distress calls and Bose's crystal physics to modern chips",
          detail:
            "As Marconi's spark transmitters spanned 3,500 kilometers of ocean without a single copper strand, the crystal point-contact detectors pioneered in Calcutta and Berlin laid the direct ancestor for transistors and 5G radio.",
          dossierSlug: "silicon-internet-1991",
          entitySlug: "submarine-telegraph-cable",
          citations: ["wpTelegraphInternet"],
        },
      ],
    },
  },
  {
    topicSource: "wpSanitation",
    spec: {
      slug: "sanitation-drains-baths-sewers",
      title: "Clean Water & Hidden Pipes: Mohenjo-daro Drains to Bazalgette",
      everydayItem: "Plumbing & Sewers",
      hook: "How Harappan brick soak-pits, Roman thermae, Ottoman hammams, and London's 1858 cholera crisis built the modern bathroom.",
      accentColor: "#0E7490",
      theme: "science-medicine",
      lenses: ["craft", "peoples", "shocks"],
      yearSpan: [-2200, 1865],
      summary:
        "Indoor plumbing feels like a Victorian invention, yet Bronze Age Indus cities laid graded baked-brick drains under every lane—a civic craft lost and reinvented across Roman aqueducts, Ottoman bathhouses, and nineteenth-century interceptor sewers.",
      stops: [
        {
          placeName: "Mohenjo-daro, Indus Valley",
          coords: [68.1386, 27.3292],
          year: -2200,
          eraLabel: "Baked-Brick Street Drains",
          headline:
            "Almost every house in Mohenjo-daro featured a waterproof bathing platform wired to covered street drains",
          detail:
            "Using standardized 1:2:4 fired bricks sealed with gypsum mortar, Harappan builders installed vertical terracotta chutes from upper stories, silt-catching cesspits, and removable manhole slabs along straight boulevards.",
          dossierSlug: "uruk-indus-2100bce",
          entitySlug: "mohenjo-daro",
          citations: ["wpUrIndus"],
          arcToNext: {
            id: "trail-sanit-1",
            kind: "craft",
            lenses: ["craft", "peoples"],
            toName: "Rome, Italy",
            toCoords: [12.4823, 41.8928],
            yearSpan: [-2200, 150],
            label: "Aqueduct Flushes & Civic Thermae",
            summary:
              "Roman urban engineers pressurized continuous spring runoff to flush multi-seat stone latrines and heated public bath halls.",
            citations: ["wpArchDome"],
          },
        },
        {
          placeName: "Rome, Italy",
          coords: [12.4823, 41.8928],
          year: 150,
          eraLabel: "Aqueducts & Public Thermae",
          headline:
            "Eleven aqueducts poured fountain overflow beneath multi-seat marble latrines and sweeping public bathhouses",
          detail:
            "Unlike elite-only palaces, imperial thermae welcomed artisans, enslaved workers, and senators alike for pennies—pairing underfloor hypocaust steam rooms with the stone-vaulted Cloaca Maxima trunk sewer.",
          dossierSlug: "rome-kushan-han-150",
          entitySlug: "roman-empire",
          citations: ["wpArchDome"],
          arcToNext: {
            id: "trail-sanit-2",
            kind: "craft",
            lenses: ["craft", "beliefs"],
            toName: "Istanbul, Ottoman Empire",
            toCoords: [28.9639, 41.0161],
            yearSpan: [150, 1575],
            label: "Neighborhood Hammams & Waqf Waterworks",
            summary:
              "Byzantine and Islamic cities adapted Roman baths into vaporous hammams funded by pious endowments for daily ritual washing.",
            citations: ["wpArchDome", "wpBimaristan"],
          },
        },
        {
          placeName: "Istanbul, Ottoman Empire",
          coords: [28.9639, 41.0161],
          year: 1575,
          eraLabel: "Sinan's Civic Hammams",
          headline:
            "Mimar Sinan designed dozens of domed public hammams whose boiler warmth and copper pipes anchored urban life",
          detail:
            "Integrated into mosque hospital complexes (külliyes), Ottoman bathhouses recycled hot bathwater through street fountains and latrine drains while regulating guild cleanliness across neighborhoods.",
          dossierSlug: "istanbul-edirne-sinan-1575",
          entitySlug: "mimar-sinan-architect",
          citations: ["wpArchDome"],
          arcToNext: {
            id: "trail-sanit-3",
            kind: "science",
            lenses: ["shocks", "craft"],
            toName: "London, England",
            toCoords: [-0.1275, 51.5072],
            yearSpan: [1575, 1865],
            label: "Cholera Maps & Interceptor Sewers",
            summary:
              "When cesspools poisoned the Thames during the 1858 Great Stink, John Snow's outbreak map and Bazalgette's tunnels remade sanitation.",
            citations: ["wpHistoryOfScience", "wpQuarantine"],
          },
        },
        {
          placeName: "London, England",
          coords: [-0.1275, 51.5072],
          year: 1865,
          eraLabel: "Cholera & Interceptor Tunnels",
          headline:
            "John Snow's Soho pump map and Joseph Bazalgette's 82-mile brick sewers ended London's riverborne cholera",
          detail:
            "After Dr. John Snow linked Broad Street's cholera deaths to a single contaminated well in 1854, engineer Joseph Bazalgette used Portland cement and 318 million bricks to bury monumental embankment sewers carrying waste far downstream.",
          dossierSlug: "darwin-pasteur-science-1859",
          entitySlug: "louis-pasteur",
          citations: ["wpHistoryOfScience", "wpQuarantine"],
        },
      ],
    },
  },
  {
    topicSource: "wpGlass",
    spec: {
      slug: "glass-sand-cristallo-mirrors",
      title: "Sand & Fire: Syrian Glassblowers, Murano Cristallo & Mirrors",
      everydayItem: "Glass & Mirrors",
      hook: "How Levantine blowpipes, Mamluk mosque lamps, and Venetian soda ash gave humanity clear windows, spectacles, and telescopes.",
      accentColor: "#0284C7",
      theme: "craft-music-games",
      lenses: ["routes", "craft"],
      yearSpan: [-50, 1610],
      summary:
        "For fifteen centuries after glass was invented, it remained opaque and jewel-toned. Only when Phoenician workshops invented the iron blowpipe, Syrian kilns exported pure plant-ash soda, and Murano glassmakers bleached away green iron tints did transparent windows and precision optics appear.",
      stops: [
        {
          placeName: "Tyre & Sidon, Levant",
          coords: [35.1939, 33.2731],
          year: -50,
          eraLabel: "The Iron Blowpipe Revolution",
          headline:
            "Levantine workshops blew molten sand-and-natron bubbles into cheap everyday cups and flasks",
          detail:
            "Replacing slow clay-core winding with hollow iron blowpipes and two-part molds transformed glass from royal lapis imitations into household tableware shipped from Alexandria to Aksum and Rome.",
          dossierSlug: "aksum-red-sea-350",
          entitySlug: "roman-mold-blown-grape-glass-flask",
          citations: ["metCc0"],
          arcToNext: {
            id: "trail-glass-1",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Damascus & Cairo",
            toCoords: [31.26, 30.05],
            yearSpan: [-50, 1330],
            label: "Plant-Ash Soda & Gilded Mosque Lamps",
            summary:
              "Syrian kilns fused coastal halophyte plant ashes with pure quartz, exporting both enameled lamps and raw soda ash to Italy.",
            citations: ["metCc0"],
          },
        },
        {
          placeName: "Cairo & Damascus, Mamluk Sultanate",
          coords: [31.26, 30.05],
          year: 1330,
          eraLabel: "Enameled Lamps & Soda Ash",
          headline:
            "Mamluk glasshouses enameled suspended mosque lamps while shipping Levantine kelp ash across the sea to Venice",
          detail:
            "Syrian and Egyptian artisans fired cobalt, gold leaf, and polychrome enamels onto clear blown vessels—while merchants sold pure Syrian Salsola soda ash (allume catino) that Venetian guilds guarded as an irreplaceable secret.",
          dossierSlug: "cairo-mamluk-1450",
          entitySlug: "mamluk-mosque-lamp",
          citations: ["metCc0"],
          arcToNext: {
            id: "trail-glass-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Murano, Venice",
            toCoords: [12.3569, 45.4586],
            yearSpan: [1330, 1455],
            label: "Leaching Syrian Soda into Cristallo",
            summary:
              "On Murano Island, Angelo Barovier boiled Levantine ash with manganese oxide to yield crystal-clear glass and amalgam mirrors.",
            citations: ["wpEyeglassesOptics"],
          },
        },
        {
          placeName: "Murano, Republic of Venice",
          coords: [12.3569, 45.4586],
          year: 1455,
          eraLabel: "Cristallo & Tin-Mercury Mirrors",
          headline:
            "Angelo Barovier's purified cristallo made glass colorless enough for flat tin-mercury looking glasses",
          detail:
            "Isolated on Murano Island to prevent city fires and industrial espionage, Venetian glassblowers flattened blown cylinders into panes backed with silver-bright tin amalgam—creating the first distortion-free mirrors.",
          dossierSlug: "venice-alexandria-1295",
          entitySlug: "republic-of-venice",
          citations: ["wpEyeglassesOptics"],
          arcToNext: {
            id: "trail-glass-3",
            kind: "science",
            lenses: ["craft"],
            toName: "Padua, Italy",
            toCoords: [11.8768, 45.4064],
            yearSpan: [1455, 1609],
            label: "Spectacle Makers' Glass Meets the Night Sky",
            summary:
              "Using Venetian crown glass and spectacle blanks, Galileo ground custom lenses in Padua to multiply spyglass magnification.",
            citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
          },
        },
        {
          placeName: "Padua & Florence, Italy",
          coords: [11.8768, 45.4064],
          year: 1609,
          eraLabel: "Telescopes & Silvered Specula",
          headline:
            "Murano lens blanks enabled Galileo's 20x spyglass, later superseded by chemically silvered pocket and observatory mirrors",
          detail:
            "Because pure optical glass remained scarce outside Venice and Nuremberg, Galileo sourced Murano blanks for Sidereus Nuncius—pioneering an optical craft that Liebig's 1835 silver-nitrate coating eventually put in every pocket.",
          dossierSlug: "galileo-scientific-revolution-1610",
          entitySlug: "galileo-galilei",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpSatire",
    spec: {
      slug: "satire-cartoons-and-broadsheets",
      title: "Talking Statues & Ink: Pasquino, Edo Kibyōshi & Avadh Punch",
      everydayItem: "Satire & Cartoons",
      hook: "How midnight epigrams on Roman marble, Suzhou street prints, and Calcutta bazaar scrolls forged modern political cartoons.",
      accentColor: "#D97706",
      theme: "words-scripts",
      lenses: ["voices", "craft", "peoples"],
      yearSpan: [1509, 1922],
      summary:
        "Before editorial cartoons occupied newspaper pages, city dwellers mocked rulers on broken statues, cheap woodblock comic novellas, and painted temple-road scrolls—turning humor into a surprisingly durable shield for public dissent.",
      stops: [
        {
          placeName: "Rome & Venice, Italy",
          coords: [12.4714, 41.8977],
          year: 1509,
          eraLabel: "Pasquinades & Praise of Folly",
          headline:
            "Romans pasted midnight lampoons onto the battered Pasquino statue while Erasmus printed pocket satire",
          detail:
            "Each dawn crowds gathered around Piazza di Pasquino to read anonymous rhymed jabs at popes and taxes—giving English the word 'pasquinade' just as Aldine and Basel pocket books carried Erasmus's Praise of Folly across Europe.",
          dossierSlug: "florence-venice-anatomy-1510",
          entitySlug: "aldine-press-venice",
          citations: ["wpPaper"],
          arcToNext: {
            id: "trail-satire-1",
            kind: "script",
            lenses: ["voices", "craft"],
            toName: "Suzhou & Edo",
            toCoords: [120.5853, 31.299],
            yearSpan: [1509, 1780],
            label: "Woodblock Street Prints & Yellow-Cover Kibyōshi",
            summary:
              "Urban woodblock workshops in Qing Suzhou and Tokugawa Edo serialized comic social sketches for shopkeepers and artisans.",
            citations: ["wpPaper", "metCc0"],
          },
        },
        {
          placeName: "Suzhou & Edo",
          coords: [120.5853, 31.299],
          year: 1780,
          eraLabel: "Suzhou Broadsheets & Kibyōshi",
          headline:
            "Woodblock street prints mocked vain mandarins in Suzhou while Edo kibyōshi and Hokusai sketches birthed comic books",
          detail:
            "Combining speech-bubble captions and witty caricatures on cheap mulberry paper, Qing satirical New Year prints and Santō Kyōden's Edo yellow-cover novellas dodged shogunal censors through allegorical visual puns.",
          dossierSlug: "beijing-jesuit-observatory-1674",
          entitySlug: "satirical-prints-of-suzhou-customs",
          citations: ["metCc0"],
          arcToNext: {
            id: "trail-satire-2",
            kind: "script",
            lenses: ["voices", "routes"],
            toName: "Calcutta & Lucknow, India",
            toCoords: [88.3639, 22.5726],
            yearSpan: [1780, 1877],
            label: "Kalighat Bazaar Scrolls Meet Avadh Punch",
            summary:
              "Cheap lithographs and Kalighat brush satires fueled vernacular Indian cartoon weeklies led by Lucknow's Urdu Avadh Punch.",
            citations: ["wpPaper", "cmaCc0"],
          },
        },
        {
          placeName: "Calcutta & Lucknow, India",
          coords: [88.3639, 22.5726],
          year: 1877,
          eraLabel: "Kalighat Satire & Avadh Punch",
          headline:
            "Kalighat painters lampooned pompous babus while Sajjad Husain's Urdu Avadh Punch parodied colonial durbars",
          detail:
            "Mixing London Punch's lithographic format with Mughal court wit and Kalighat bazaar caricature, Indian cartoonists turned bilingual periodicals into sharp critiques of imperial taxation and social hypocrisy.",
          dossierSlug: "calcutta-rammohun-press-1823",
          entitySlug: "calcutta-kalighat-painting",
          citations: ["cmaCc0"],
          arcToNext: {
            id: "trail-satire-3",
            kind: "script",
            lenses: ["voices"],
            toName: "Shanghai, China",
            toCoords: [121.4737, 31.2304],
            yearSpan: [1877, 1922],
            label: "Ah Q & Modern Mass-Print Cartoons",
            summary:
              "Serial fiction and editorial manhua turned vernacular irony into East Asia's sharpest mirror of rapid modernization.",
            citations: ["wpMulti"],
          },
        },
        {
          placeName: "Shanghai, China",
          coords: [121.4737, 31.2304],
          year: 1922,
          eraLabel: "Ah Q & Vernacular Irony",
          headline:
            "Lu Xun serialized The True Story of Ah Q in Beijing and Shanghai newspapers to skewer self-deceit",
          detail:
            "Reading Lu Xun's deadpan weekly installments alongside Feng Zikai's ink cartoons, millions of Chinese readers embraced modern vernacular satire as an indispensable civic habit.",
          dossierSlug: "shanghai-tokyo-modernism-1922",
          entitySlug: "lu-xun",
          citations: ["wpMulti"],
        },
      ],
    },
  },
  {
    topicSource: "wpBoardGames",
    spec: {
      slug: "board-games-go-mancala-cards",
      title: "Four Games Before Monopoly: Weiqi, Mancala, Pachisi & Mamluk Cards",
      everydayItem: "Board Games & Cards",
      hook: "How Han stone grids, Aksumite carved rock pits, Akbar's marble chaupar court, and Mamluk polo-stick cards fill today's game closet.",
      accentColor: "#7C3AED",
      theme: "craft-music-games",
      lenses: ["routes", "craft", "peoples"],
      yearSpan: [-200, 1575],
      summary:
        "Long before cardboard boxes, humanity carried strategy in river pebbles, carved church steps, embroidered cloth crosses, and lacquered pasteboard suits—tracing a global circuit from Chang'an and Aksum to Fatehpur Sikri and Cairo.",
      stops: [
        {
          placeName: "Chang'an, Han China",
          coords: [108.94, 34.26],
          year: -200,
          eraLabel: "Weiqi (Go) & Liubo Boards",
          headline:
            "Han scholars debated territory-capture strategy on 17x17 and 19x19 lacquered Weiqi boards",
          detail:
            "Played with black-and-white river stones as one of the Four Scholarly Arts, Weiqi (later Japanese Go and Korean Baduk) traveled along diplomatic missions across Baekje, Silla, and Nara.",
          dossierSlug: "changan-silk-road-126bce",
          entitySlug: "changan",
          citations: ["wpChessHistory"],
          arcToNext: {
            id: "trail-games-1",
            kind: "trade",
            lenses: ["routes", "peoples"],
            toName: "Adulis & Matara, Aksum",
            toCoords: [39.66, 15.26],
            yearSpan: [-200, 600],
            label: "Carved Stone Mancala Boards Across Red Sea & Sahel",
            summary:
              "Carved into Aksumite stone slabs and church thresholds, pit-and-seed mancala taught modular arithmetic without a single written digit.",
            citations: ["wpChessHistory"],
          },
        },
        {
          placeName: "Adulis & Aksum, Horn of Africa",
          coords: [39.66, 15.26],
          year: 600,
          eraLabel: "Gebeta & Mancala Pits",
          headline:
            "Travelers carved double rows of stone mancala cups at Aksumite caravan halts and Red Sea ports",
          detail:
            "Played with cowries, acacia seeds, or pebbles as gebeta, oware, and bao, count-and-capture games spread across the Sahara, Swahili coast, and Caribbean ships purely through scooped earth and memory.",
          dossierSlug: "aksum-red-sea-350",
          entitySlug: "adulis-port",
          citations: ["wpChessHistory"],
          arcToNext: {
            id: "trail-games-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Cairo, Mamluk Sultanate",
            toCoords: [31.26, 30.05],
            yearSpan: [600, 1380],
            label: "Tang Money-Cards Evolve into Mamluk Suits",
            summary:
              "Block-printed Chinese leaf-cards crossed Mongol Eurasia to inspire four-suited Mamluk Kanjifa decks reaching Italy and Spain.",
            citations: ["wpPaper", "wpChessHistory"],
          },
        },
        {
          placeName: "Cairo, Mamluk Sultanate",
          coords: [31.26, 30.05],
          year: 1380,
          eraLabel: "Mamluk Kanjifa Playing Cards",
          headline:
            "Surviving Topkapı Mamluk decks introduced polo-sticks, cups, coins, and swords—ancestors of modern clubs and spades",
          detail:
            "Descended from Tang and Song printed paper cards along Silk Road caravans, Mamluk workshops painted fifty-two-card decks on laminated paper with golden arabesques before Venetian and Catalan printers renamed polo-sticks 'batons'.",
          dossierSlug: "cairo-mamluk-1450",
          entitySlug: "mamluk-sultanate",
          citations: ["wpPaper"],
          arcToNext: {
            id: "trail-games-3",
            kind: "trade",
            lenses: ["peoples", "craft"],
            toName: "Fatehpur Sikri, India",
            toCoords: [77.6611, 27.0937],
            yearSpan: [1380, 1575],
            label: "Cruciform Pachisi Courts & Cowrie Dice",
            summary:
              "Rolled on cloth crosses across South Asia, Pachisi scaled up into a marble courtyard board—later patented in London as Ludo.",
            citations: ["wpChessHistory"],
          },
        },
        {
          placeName: "Fatehpur Sikri, Mughal India",
          coords: [77.6611, 27.0937],
          year: 1575,
          eraLabel: "Courtyard Chaupar & Ludo",
          headline:
            "Red-and-white sandstone squares in Akbar's palace courtyard hosted monumental games of Pachisi",
          detail:
            "Using thrown cowrie shells for chance and cruciform home-stretches for strategy, Indian Pachisi (Chaupar) survived across village mats for centuries until Victorian game-makers patented its four-color track as Ludo.",
          dossierSlug: "fatehpur-sikri-ibadat-1578",
          entitySlug: "ibadat-khana-debates",
          citations: ["wpChessHistory"],
        },
      ],
    },
  },
  {
    topicSource: "wpBallotPassport",
    spec: {
      slug: "ballots-juries-and-passports",
      title: "Potsherds, Sealed Rolls & Visas: The Ballot Box & Passport",
      everydayItem: "Ballot & Passport",
      hook: "How Athenian pottery ostraka, Song blinded exam rolls, Haudenosaunee consensus, and the 1922 Nansen certificate built civic paperwork.",
      accentColor: "#26547C",
      theme: "faiths-ideas",
      lenses: ["peoples", "beliefs", "shocks"],
      yearSpan: [-480, 1922],
      summary:
        "Modern citizenship runs on two modest pieces of paper: the folded secret ballot that shields a voter from intimidation, and the stamped travel passport that can either cage refugees or rescue them.",
      stops: [
        {
          placeName: "Athens, Greece",
          coords: [23.7281, 37.9842],
          year: -480,
          eraLabel: "Ostraka & Jury Allotment",
          headline:
            "Athenian citizens scratched rival leaders' names onto broken amphora sherds to vote ten-year exiles",
          detail:
            "Excavated piles of ostraka bearing Themistocles's name—some pre-written in matching handwriting—show both early voter-mobilization tricks and Athens's obsession with randomizing juries via bronze kleroterion slots.",
          dossierSlug: "athens-persia-480bce",
          entitySlug: "themistocles",
          citations: ["wpConstitutionLaw"],
          arcToNext: {
            id: "trail-ballot-1",
            kind: "diplomacy",
            lenses: ["peoples", "beliefs"],
            toName: "Kaifeng, Song China",
            toCoords: [114.3, 34.8],
            yearSpan: [-480, 1008],
            label: "Blind-Copied Exam Rolls & Parallel Assemblies",
            summary:
              "While Iceland's Althing voiced public arbitration on lava cliffs, Song civil-service bureaus sealed and hand-recopied scripts to mask names.",
            citations: ["wpConstitutionLaw"],
          },
        },
        {
          placeName: "Kaifeng, Northern Song",
          coords: [114.3, 34.8],
          year: 1008,
          eraLabel: "Anonymous Sealed Scripts",
          headline:
            "Song examiners introduced paper name-sealing and anonymous scribe recopying so rank could not sway graders",
          detail:
            "Northern Song officials pasted paper strips over candidates' lineages (humin) and hired clerks to rewrite every essay in neutral calligraphy (tenglu)—an institutional ancestor of modern blind grading and sealed ballots.",
          dossierSlug: "kaifeng-song-1080",
          entitySlug: "song-kaifeng-metropolis",
          citations: ["wpConstitutionLaw"],
          arcToNext: {
            id: "trail-ballot-2",
            kind: "diplomacy",
            lenses: ["peoples", "beliefs"],
            toName: "Onondaga & Melbourne",
            toCoords: [-76.1474, 43.0481],
            yearSpan: [1008, 1858],
            label: "Federal Consensus & the Australian Secret Ballot",
            summary:
              "From Haudenosaunee wampum councils and British Chartist demands, Victoria and South Australia printed the first state secret ballots in 1856.",
            citations: ["wpConstitutionLaw"],
          },
        },
        {
          placeName: "Onondaga & London",
          coords: [-76.1474, 43.0481],
          year: 1450,
          eraLabel: "Wampum Law to Secret Paper",
          headline:
            "Haudenosaunee clan mothers checked war-chief ambition long before secret paper ballots reached parliamentary booths",
          detail:
            "Under the Great Law of Peace, Confederacy councils balanced veto powers across five nations—complementing the long road from Magna Carta juries to 1856 Australian printed ballots that ended landlord coercion at open hustings.",
          dossierSlug: "haudenosaunee-great-law-1450",
          entitySlug: "great-law-of-peace",
          citations: ["wpConstitutionLaw"],
          arcToNext: {
            id: "trail-ballot-3",
            kind: "diplomacy",
            lenses: ["shocks", "peoples"],
            toName: "Geneva, Switzerland",
            toCoords: [6.1432, 46.2044],
            yearSpan: [1450, 1922],
            label: "Wartime Border Checks & the Nansen Passport",
            summary:
              "After World War I tore up empires and left millions stateless, explorer Fridtjof Nansen issued cross-border identity papers.",
            citations: ["wpConstitutionLaw"],
          },
        },
        {
          placeName: "Geneva, League of Nations",
          coords: [6.1432, 46.2044],
          year: 1922,
          eraLabel: "The Nansen Stateless Passport",
          headline:
            "Fridtjof Nansen's 1922 League certificate gave half a million stateless refugees legal right to cross borders",
          detail:
            "When wartime passports hardened into permanent checkpoints after 1918, Nansen persuaded fifty-two governments to honor a simple green identity booklet stamped with charitable five-franc Nansen stamps.",
          dossierSlug: "world-war-one-1914",
          entitySlug: "world-war-i",
          citations: ["wpConstitutionLaw"],
        },
      ],
    },
  },
  {
    topicSource: "wpBridgesCables",
    spec: {
      slug: "bridges-rope-iron-cables",
      title: "Spans Across the Void: Inca Rope Cables to Atlantic Telegraph",
      everydayItem: "Bridges & Undersea Cables",
      hook: "How Quechua braided grass spans, Safavid river-weir arches, Ironbridge ribs, and gutta-percha sea cables shrank distance.",
      accentColor: "#0D9488",
      theme: "craft-music-games",
      lenses: ["routes", "craft", "peoples"],
      yearSpan: [1450, 1866],
      summary:
        "Before steel wire hung over Manhattan or Golden Gate, Andean villages spun suspension cables from mountain grass every June, Safavid architects fused arched bridges with teahouse dams, and steamships dropped gutta-percha cables two miles down into Atlantic mud.",
      stops: [
        {
          placeName: "Apurímac Gorge & Cusco, Peru",
          coords: [-71.45, -13.91],
          year: 1450,
          eraLabel: "Braided Grass Suspension Cables",
          headline:
            "Inca road crews braided thigh-thick q'oya grass cables to suspend walkable highway bridges across sheer canyons",
          detail:
            "Spanning up to fifty meters above foaming Andean gorges where timber piers could never stand, Quechua communities still gather every year at Q'eswachaka to weave and tension fresh straw cables in three days.",
          dossierSlug: "cusco-andes-1532",
          entitySlug: "cusco",
          citations: ["wpArchDome"],
          arcToNext: {
            id: "trail-bridge-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Isfahan, Safavid Iran",
            toCoords: [51.666, 32.6539],
            yearSpan: [1450, 1650],
            label: "Masonry Arch Bridges as Dams & Promenades",
            summary:
              "Safavid engineers built multi-tiered brick spans on the Zayandeh Rud that regulated irrigation while hosting shaded riverfront arcades.",
            citations: ["wpIsfahan", "wpArchDome"],
          },
        },
        {
          placeName: "Isfahan, Safavid Iran",
          coords: [51.666, 32.6539],
          year: 1650,
          eraLabel: "Khaju Weir-Bridge & Teahouses",
          headline:
            "Isfahan's Khaju Bridge doubled as stone sluice dam, cool summer pavilion, and royal caravan causeway",
          detail:
            "Designed under Shah Abbas II with twenty-three pointed masonry arches and stepped stone sluiceways, Khaju stored Zayandeh Rud meltwater for Isfahan's gardens while sheltering travelers in glazed-tile upper galleries.",
          dossierSlug: "isfahan-silk-1615",
          entitySlug: "isfahan",
          citations: ["wpIsfahan", "wpArchDome"],
          arcToNext: {
            id: "trail-bridge-2",
            kind: "craft",
            lenses: ["craft"],
            toName: "Coalbrookdale, Shropshire",
            toCoords: [-2.4855, 52.6272],
            yearSpan: [1650, 1779],
            label: "Coke-Smelted Cast-Iron Ribs",
            summary:
              "Abraham Darby III cast interlocking 70-foot iron ribs joined by mortise-and-tenon carpentry joints without a bolt or rivet.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Coalbrookdale, England",
          coords: [-2.4855, 52.6272],
          year: 1779,
          eraLabel: "The First Cast-Iron Arch",
          headline:
            "Smelted with coal coke in Shropshire, the 1779 Iron Bridge spanned the Severn gorge with zero mortar",
          detail:
            "Using woodworking joints scaled up in three hundred seventy-eight tons of cast iron, Coalbrookdale ironmasters proved smelted metal could leap wide rivers—launching wrought-iron chains and modern steel cable bridges.",
          dossierSlug: "manchester-steam-1785",
          entitySlug: "industrial-revolution",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-bridge-3",
            kind: "science",
            lenses: ["routes", "craft"],
            toName: "Suez & Atlantic Trench",
            toCoords: [32.55, 29.97],
            yearSpan: [1779, 1866],
            label: "Malayan Gutta-Percha Insulates Sea Cables",
            summary:
              "Armored iron wire wrapped around Southeast Asian gutta-percha latex bridged oceans with instant telegraph pulses.",
            citations: ["wpTelegraphInternet", "wpNaturalRubber"],
          },
        },
        {
          placeName: "Valentia & Suez Cable Stations",
          coords: [32.55, 29.97],
          year: 1866,
          eraLabel: "Submarine Telegraph Spans",
          headline:
            "Gutta-percha latex from Borneo kept copper telegraph cores dry two miles beneath Atlantic and Red Sea shipping lanes",
          detail:
            "After four snapped tries, Isambard Kingdom Brunel's giant iron steamship Great Eastern laid a durable 1866 Atlantic cable—quickly linked through Alexandria and Suez to Bombay, cutting intercontinental dispatch times from six weeks to minutes.",
          dossierSlug: "suez-telegraph-1869",
          entitySlug: "submarine-telegraph-cable",
          citations: ["wpTelegraphInternet", "wpNaturalRubber"],
        },
      ],
    },
  },
  {
    topicSource: "wpSoap",
    spec: {
      slug: "soap-alkali-aleppo-castile",
      title: "Ash, Olive & Laurel: How Mesopotamian Wool-Wash Became Soap",
      everydayItem: "Bar of Soap",
      hook: "From Sumerian wood-ash wool scourers to Aleppo's laurel cauldrons, Castile olive bars, and Port Sunlight penny cakes.",
      accentColor: "#147D64",
      theme: "science-medicine",
      lenses: ["routes", "craft"],
      yearSpan: [-2200, 1884],
      summary:
        "Chemistry happened in laundries and dye-vats long before textbooks: Sumerian tablets boiled goat fat with plant ashes to degrease fleeces, Syrian soapmakers blended olive and laurel oils into cured green bricks, and Victorian industrial alkali democratized daily washing.",
      stops: [
        {
          placeName: "Girsu & Ur, Mesopotamia",
          coords: [46.1031, 30.9628],
          year: -2200,
          eraLabel: "Potash & Tallow Tablets",
          headline:
            "Ur III cuneiform accounts tracked wood-ash alkali and animal tallow rations for scouring temple wool",
          detail:
            "Clay tablets from Girsu record precise ratios—roughly one part oil or rendered sheep fat to five parts potash lye—used by fullers to strip raw lanolin from woven linen and wool.",
          dossierSlug: "uruk-indus-2100bce",
          entitySlug: "ur-nammu",
          citations: ["wpUrIndus"],
          arcToNext: {
            id: "trail-soap-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Aleppo & Damascus, Syria",
            toCoords: [37.1343, 36.2021],
            yearSpan: [-2200, 1100],
            label: "Saltwort Soda Ash Turns Liquid Gel into Hard Bars",
            summary:
              "Replacing wood potash with sodium-rich desert Salsola ash allowed Levantine boilers to slice soap into firm, shippable cubes.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Aleppo & Damascus, Syria",
          coords: [37.1343, 36.2021],
          year: 1100,
          eraLabel: "Cured Olive & Bay-Laurel Bricks",
          headline:
            "Syrian khan soapworks cooked olive pressings with desert soda ash and aromatic bay-laurel oil in stone vats",
          detail:
            "Poured onto waxed cellar floors, scored by hand with wooden rakes, stamped with maker seals, and stacked in airy towers to cure for months, Aleppo ghar soap traveled with Damascus caravans and Mediterranean merchants.",
          dossierSlug: "cairo-mamluk-1450",
          entitySlug: "damascus-mint",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-soap-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Córdoba & Castile, Spain",
            toCoords: [-4.7794, 37.8882],
            yearSpan: [1100, 1250],
            label: "Andalusi Barilla & Castile White Bars",
            summary:
              "Andalusi almonas boiled Mediterranean olive oil with coastal saltwort barilla into pure white Castile soap exported to northern Europe.",
            citations: ["wpCordoba"],
          },
        },
        {
          placeName: "Córdoba & Castile, Spain",
          coords: [-4.7794, 37.8882],
          year: 1250,
          eraLabel: "Almona White Olive Bars",
          headline:
            "Andalusi and Castilian soap-houses standardized hard white olive-oil soap free of tallow odor",
          detail:
            "Using coastal Spanish barilla ash rich in sodium carbonate, Seville and Córdoba almona guilds produced dense unscented white bars shipped to Bristol wool-fullers and royal apothecaries.",
          dossierSlug: "cordoba-al-andalus-965",
          entitySlug: "caliphate-of-cordoba",
          citations: ["wpCordoba"],
          arcToNext: {
            id: "trail-soap-3",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Manchester & Liverpool",
            toCoords: [-2.2426, 53.4808],
            yearSpan: [1250, 1884],
            label: "Leblanc Soda & West African Palm Oils",
            summary:
              "Synthetic salt-into-soda chemistry and imported West African palm oil turned taxed luxury cakes into wrapped penny bars.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Liverpool & Manchester, England",
          coords: [-2.2426, 53.4808],
          year: 1884,
          eraLabel: "Wrapped Penny Bars & Palm Oil",
          headline:
            "Synthetic Leblanc soda ash and palm-oil cargoes turned heavily taxed soap into wrapped household bars",
          detail:
            "Repealing Britain's 1853 soap excise duty coincided with West African palm-oil shipping and factory soda kilns—letting Sunlight and Pears flood working-class washbasins with cheap, antiseptic lather.",
          dossierSlug: "manchester-steam-1785",
          entitySlug: "united-kingdom",
          citations: ["wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpCanning",
    spec: {
      slug: "canning-glass-tin-pantry",
      title: "Bottled Summer: Appert's Champagne Jars to Tin-Plate Pantry",
      everydayItem: "Canned Food",
      hook: "How a Paris confectioner's boiled corks, London wrought-iron tins, trench rations, and Shenzhen container ports conquered rot.",
      accentColor: "#B45309",
      theme: "kitchen-crops",
      lenses: ["routes", "craft", "shocks"],
      yearSpan: [1809, 1982],
      summary:
        "Before refrigeration wired every kitchen, armies starved on salt pork and sailors rotted from scurvy. A Parisian jam-maker solved spoilage fifty years before anyone knew microbes existed—launching an iron-and-tin food chain spanning trenches and container ships.",
      stops: [
        {
          placeName: "Massy & Paris, France",
          coords: [2.3522, 48.8567],
          year: 1809,
          eraLabel: "Wired Champagne Preserves",
          headline:
            "Confectioner Nicolas Appert sealed boiled beef, peas, and milk in thick wired glass bottles for Napoleon's fleet",
          detail:
            "Working in a Massy workshop without knowing Pasteur's bacteria, Appert packed food in wide-mouthed champagne jars, drove out air in boiling water baths, and wired corks shut—winning a 12,000-franc state prize.",
          dossierSlug: "london-wollstonecraft-rights-1792",
          entitySlug: "french-first-republic",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-canning-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Bermondsey, London",
            toCoords: [-0.08, 51.49],
            yearSpan: [1809, 1813],
            label: "Swapping Fragile Glass for Tin-Plated Iron",
            summary:
              "London machinists Bryan Donkin and Peter Durand replaced breakable bottles with hand-soldered tin-coated wrought-iron cylinders.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Bermondsey, London",
          coords: [-0.08, 51.49],
          year: 1813,
          eraLabel: "Soldered Iron Canisters",
          headline:
            "Donkin & Hall shipped Arctic-bound veal and soup in hand-soldered iron cans so thick they needed chisels",
          detail:
            "A skilled tinsmith soldered sixty cans a day from Welsh tin-plated iron sheet; soldiers opened them with bayonets and stones until Robert Yeates patented the lever can opener forty-five years later.",
          dossierSlug: "manchester-steam-1785",
          entitySlug: "united-kingdom",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-canning-2",
            kind: "conflict",
            lenses: ["shocks", "routes"],
            toName: "Flanders & Gallipoli Fronts",
            toCoords: [2.88, 50.85],
            yearSpan: [1813, 1915],
            label: "Industrial Trench Rations & Key-Wind Tins",
            summary:
              "Automated double-seam crimpers and key-wind beef tins scaled canning to feed tens of millions across World War I fronts.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Ypres & Chicago Supply Lines",
          coords: [2.88, 50.85],
          year: 1915,
          eraLabel: "Bully Beef & Condensed Milk",
          headline:
            "Double-seamed cans from Chicago, Fray Bentos, and Sydney fed trenches from Flanders to Gallipoli",
          detail:
            "Soldered lead seams gave way to lead-free crimped steel tins stamped at sixty cans a minute—turning canned corned beef, sardines, peaches, and condensed milk into universal post-war groceries.",
          dossierSlug: "world-war-one-1914",
          entitySlug: "world-war-i",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-canning-3",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Shenzhen & Global Ports",
            toCoords: [114.0579, 22.5431],
            yearSpan: [1915, 1982],
            label: "Pop-Top Aluminum & Containerized Pantries",
            summary:
              "Seamless drawn cans and 40-foot shipping containers carried canned pineapples, tomatoes, and tuna across every ocean.",
            citations: ["wpTelegraphInternet"],
          },
        },
        {
          placeName: "Shenzhen & Global Container Ports",
          coords: [114.0579, 22.5431],
          year: 1982,
          eraLabel: "Seamless Aluminum & Container Trade",
          headline:
            "Two-piece drawn cans and intermodal containers turned seasonal coastal harvests into year-round supermarket aisles",
          detail:
            "Stacked twenty thousand cans per steel container from Thailand, Peru, and Guangdong, thin-walled aluminum and epoxy-lined steel brought Appert's boiled preservation to every corner shop on Earth.",
          dossierSlug: "deng-shenzhen-globalization-1980",
          entitySlug: "containerization",
          citations: ["wpTelegraphInternet"],
        },
      ],
    },
  },
  {
    topicSource: "wpCheeseTeahouse",
    spec: {
      slug: "cheese-curd-and-teahouses",
      title: "Curd, Koumiss & Teahouses: Steppe Saddlebags to Alpine Caves",
      everydayItem: "Cheese & Teahouse",
      hook: "How nomadic steppe fermented milk, Alpine mountain rennet caves, and Ottoman–Song urban lounges built social food culture.",
      accentColor: "#65A30D",
      theme: "kitchen-crops",
      lenses: ["routes", "peoples", "voices"],
      yearSpan: [-350, 1720],
      summary:
        "Cheese began as portable survival protein in Eurasian pasturelands—letting adult herders digest milk sugar through fermentation—before monastic caves perfected aged alpine wheels and city teahouses turned tea, coffee, and sweet curds into everyday public salons.",
      stops: [
        {
          placeName: "Altai & Pazyryk Steppe",
          coords: [87.6, 50.7],
          year: -350,
          eraLabel: "Koumiss Skins & Dried Qurut",
          headline:
            "Steppe pastoralists fermented mare's milk in leather skins and sun-dried salted curd stones for winter rides",
          detail:
            "Because most Bronze Age adults lacked lactase enzymes, turning milk into kefir, fermented koumiss, and hard travel-ready qurut curds unlocked grassland nutrition across Central Asia.",
          dossierSlug: "pazyryk-scythian-steppe-350bce",
          entitySlug: "nomad-pastoral-economy",
          citations: ["wpKarakorum"],
          arcToNext: {
            id: "trail-cheese-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Gruyère & Alpine Valleys",
            toCoords: [7.08, 46.58],
            yearSpan: [-350, 1350],
            label: "Cooperative Copper Vats & Limestone Cellars",
            summary:
              "High-altitude European dairies pooled summer herd milk into massive rennet-curd wheels aged in cool caves.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Gruyère & Alpine Valleys, Switzerland",
          coords: [7.08, 46.58],
          year: 1350,
          eraLabel: "Cooperative Cellar Wheels",
          headline:
            "Mountain villages pooled morning milk in copper cauldrons to press 35-kilogram aged alpine cheeses",
          detail:
            "Since no single peasant family owned enough cows to fill a giant wheel before summer milk soured, Alpine fruitières invented cooperative dairy guilds whose cave-ripened wheels traveled across Europe as winter bullion.",
          dossierSlug: "bern-greenwich-standard-time-1884",
          entitySlug: "switzerland",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-cheese-2",
            kind: "trade",
            lenses: ["voices", "routes"],
            toName: "Istanbul, Ottoman Empire",
            toCoords: [28.98, 41.01],
            yearSpan: [1350, 1575],
            label: "Urban Kahvehane & Qahveh-Khaneh Salons",
            summary:
              "From Isfahan to Istanbul's Tahtakale quarter, public lounges paired roasted beans, pastries, and curd sweets with debate.",
            citations: ["wpCoffee", "wpIsfahan"],
          },
        },
        {
          placeName: "Istanbul & Isfahan",
          coords: [28.98, 41.01],
          year: 1575,
          eraLabel: "Tahtakale Coffee & Tea Lounges",
          headline:
            "Ottoman kahvehane and Safavid qahveh-khaneh created a middle-class third space outside palace and mosque",
          detail:
            "Hosting storytellers, chess players, and sharp political gossip over spiced milk puddings and roasted Yemeni brews, Istanbul and Isfahan lounges inspired London's penny-university coffeehouses.",
          dossierSlug: "istanbul-edirne-sinan-1575",
          entitySlug: "tahtakale-coffeehouses",
          citations: ["wpCoffee"],
          arcToNext: {
            id: "trail-cheese-3",
            kind: "trade",
            lenses: ["routes", "voices"],
            toName: "Hangzhou & Edo",
            toCoords: [120.1551, 30.2741],
            yearSpan: [1575, 1720],
            label: "Whipped-Tea Shops to Roadside Ochaya",
            summary:
              "Urban tea parlors from Southern Song Hangzhou to Tokugawa highways fed travelers and city clerks alike.",
            citations: ["wpTeaTrade"],
          },
        },
        {
          placeName: "Hangzhou & Edo Roads",
          coords: [120.1551, 30.2741],
          year: 1720,
          eraLabel: "Whipped-Tea Parlors & Ochaya",
          headline:
            "Song urban tea stalls evolved into Kyoto and Edo roadside ochaya serving hot brews and steamed cakes",
          detail:
            "Listed in Hangzhou memoirs alongside porcelain teabowls and street snacks, East Asian teahouses matured into Edo highway rest-houses where pilgrims, merchants, and samurai paused at wooden benches.",
          dossierSlug: "hangzhou-song-printing-1200",
          entitySlug: "chinese-tea-whisk",
          citations: ["wpTeaTrade"],
        },
      ],
    },
  },
  {
    topicSource: "wpMusicalNotation",
    spec: {
      slug: "musical-notation-and-polyphony",
      title: "Writing Sound: Hurrian Clay Hymn to Oud Tablature & Five-Line Score",
      everydayItem: "Sheet Music",
      hook: "How a Ugarit clay tablet, Baghdad oud fingerboards, Guido's four-line staff, and Venetian type taught melodies to cross centuries.",
      accentColor: "#9333EA",
      theme: "craft-music-games",
      lenses: ["voices", "craft", "beliefs"],
      yearSpan: [-1250, 1501],
      summary:
        "Before recording needles existed, music vanished the moment a string stopped vibrating—unless scribes invented symbols for pitch and time. From Bronze Age Ugarit clay intervals to Arabic rhythmic cycles and Italian movable music type, written notation turned fleeting song into shared architecture.",
      stops: [
        {
          placeName: "Ugarit, Bronze Age Syria",
          coords: [35.7856, 35.6019],
          year: -1250,
          eraLabel: "Oldest Notated Melody",
          headline:
            "Cuneiform tablet h.6 from Ugarit pairs Hurrian lyrics to goddess Nikkal with numbered nine-string lyre intervals",
          detail:
            "Unearthed from the royal palace at Ras Shamra, the tablet names Babylonian tuning intervals alongside step counts—allowing modern musicians to pluck a 3,200-year-old Mediterranean hymn.",
          dossierSlug: "ugarit-hurrian-hymn-1250bce",
          entitySlug: "hurrian-hymn-h6",
          citations: ["wpMulti"],
          arcToNext: {
            id: "trail-music-1",
            kind: "script",
            lenses: ["craft", "voices"],
            toName: "Baghdad & Córdoba",
            toCoords: [44.3661, 33.3153],
            yearSpan: [-1250, 850],
            label: "Al-Kindi's Abjad Pitch & Rhythmic Cycles",
            summary:
              "Abbasid theorists mapped oud fret ratios with Arabic letters and geometric circles for repeating percussion meters.",
            citations: ["wpLuteOud", "wpBaghdad"],
          },
        },
        {
          placeName: "Baghdad, Abbasid Caliphate",
          coords: [44.3661, 33.3153],
          year: 850,
          eraLabel: "Oud Fingerboard & Rhythm Theory",
          headline:
            "Al-Kindi notated oud melodies with abjad letters and frets while Ziryab carried modal maqam craft to Córdoba",
          detail:
            "In ninth-century Baghdad, Al-Kindi wrote treatises linking proportional string lengths to Arabic letters for pitch and rhythm—while his contemporary Ziryab added a fifth bass string to the oud in Andalusi conservatories.",
          dossierSlug: "baghdad-house-of-wisdom-830",
          entitySlug: "abbasid-caliphate",
          citations: ["wpLuteOud", "wpBaghdad"],
          arcToNext: {
            id: "trail-music-2",
            kind: "script",
            lenses: ["beliefs", "craft"],
            toName: "Arezzo & Palermo",
            toCoords: [13.3614, 38.1157],
            yearSpan: [850, 1120],
            label: "Guido's Four-Line Staff & Solfège",
            summary:
              "Red and yellow ink lines fixed exact intervals, letting choirs sight-sing unfamiliar harmonies without memorizing by ear.",
            citations: ["wpLuteOud"],
          },
        },
        {
          placeName: "Arezzo & Norman Sicily",
          coords: [13.3614, 38.1157],
          year: 1120,
          eraLabel: "Staff Lines & Ut-Re-Mi Solfège",
          headline:
            "Guido d'Arezzo's colored staff lines and syllable ladder unlocked multi-voice polyphony across Europe",
          detail:
            "Assigning pitches to parallel lines and spaces—and naming steps Ut, Re, Mi, Fa, Sol, La from a Latin hymn—let scribes stack three or four independent vocal lines on parchment pages.",
          dossierSlug: "palermo-toledo-translations-1150",
          entitySlug: "roger-ii-palermo",
          citations: ["wpLuteOud"],
          arcToNext: {
            id: "trail-music-3",
            kind: "script",
            lenses: ["craft", "routes"],
            toName: "Venice, Italy",
            toCoords: [12.33, 45.44],
            yearSpan: [1120, 1501],
            label: "Movable Music Type in Venice",
            summary:
              "Printer Ottaviano Petrucci aligned staves and noteheads in double-impression press runs, launching printed partbooks.",
            citations: ["wpPaper"],
          },
        },
        {
          placeName: "Venice, Italy",
          coords: [12.33, 45.44],
          year: 1501,
          eraLabel: "Petrucci's Printed Scores",
          headline:
            "Ottaviano Petrucci printed the Odhecaton in 1501, turning choral polyphony into affordable portable sheet music",
          detail:
            "Feeding sheets through his Venetian press twice—once for crisp five-line staves, once for diamond noteheads—Petrucci put Franco-Flemish songs and lute tablatures onto parlor music stands across Europe.",
          dossierSlug: "florence-venice-anatomy-1510",
          entitySlug: "aldine-press-venice",
          citations: ["wpPaper"],
        },
      ],
    },
  },
  {
    topicSource: "wpConcrete",
    spec: {
      slug: "concrete-pozzolana-lime-portland",
      title: "Liquid Stone: Roman Pozzolana, Indian Surkhi & Portland Cement",
      everydayItem: "Concrete & Mortar",
      hook: "How volcanic ash that cured underwater, Deccan crushed-brick surkhi, Ottoman horasan, and Yorkshire kilns poured the modern skyline.",
      accentColor: "#64748B",
      theme: "craft-music-games",
      lenses: ["craft", "routes"],
      yearSpan: [125, 1824],
      summary:
        "Roman harbor concrete grows stronger inside saltwater, yet its volcanic recipe vanished after antiquity—while South Asian masons pounded brick dust into lime mortar and Ottoman engineers tempered domes against earthquakes before 1824 Yorkshire kilns reinvented hydraulic cement.",
      stops: [
        {
          placeName: "Pozzuoli & Rome, Italy",
          coords: [12.4769, 41.8986],
          year: 125,
          eraLabel: "Volcanic Pozzolana & The Pantheon",
          headline:
            "Builders mixed Bay of Naples volcanic ash with lime and pumice to pour the Pantheon's 43-meter unreinforced dome",
          detail:
            "Grading aggregate from heavy travertine at the base to featherweight volcanic pumice near the oculus, Roman crews poured hydraulic opus caementicium that hardened even inside sunken harbor piers.",
          dossierSlug: "rome-kushan-han-150",
          entitySlug: "roman-empire",
          citations: ["wpArchDome"],
          arcToNext: {
            id: "trail-cement-1",
            kind: "craft",
            lenses: ["craft"],
            toName: "Istanbul, Ottoman Empire",
            toCoords: [28.9639, 41.0161],
            yearSpan: [125, 1557],
            label: "Crushed-Brick Horasan & Seismic Elasticity",
            summary:
              "Byzantine and Ottoman masons replaced missing volcanic ash with fired brick powder and hemp fiber inside dome joints.",
            citations: ["wpArchDome"],
          },
        },
        {
          placeName: "Istanbul, Ottoman Empire",
          coords: [28.9639, 41.0161],
          year: 1557,
          eraLabel: "Horasan Brick-Dust Mortar",
          headline:
            "Mimar Sinan set Süleymaniye's arches in brick-dust horasan mortar blended for seismic flexibility",
          detail:
            "Crushing low-fired tiles into reactive silica-alumina dust and binding them with aged slaked lime and egg albumen, Ottoman builders gave monumental stone domes slight elasticity against Anatolian quakes.",
          dossierSlug: "istanbul-edirne-sinan-1575",
          entitySlug: "suleymaniye-mosque",
          citations: ["wpArchDome"],
          arcToNext: {
            id: "trail-cement-2",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Golconda & Deccan, India",
            toCoords: [78.4011, 17.3833],
            yearSpan: [1557, 1620],
            label: "Surkhi, Sea-Shell Lime & Jaggery Binders",
            summary:
              "Deccan masons mixed crushed terracotta surkhi, burnt shell-lime, and fermented jaggery into mirror-smooth waterproof cisterns.",
            citations: ["wpWootzSteel", "wpArchDome"],
          },
        },
        {
          placeName: "Golconda, Deccan India",
          coords: [78.4011, 17.3833],
          year: 1620,
          eraLabel: "Surkhi & Shell-Lime Cisterns",
          headline:
            "Deccan builders waterproofed stepwells and fortress arches with crushed-brick surkhi and organic lime mortars",
          detail:
            "Pounded in stone edge-runner mills (chakkis) with jaggery water and black-gram mucilage, Indian lime-surkhi plaster cured dense enough to polish like marble and hold monsoon reservoirs without cracks.",
          dossierSlug: "golconda-wootz-steel-1620",
          entitySlug: "golconda-fortress-forge",
          citations: ["wpWootzSteel"],
          arcToNext: {
            id: "trail-cement-3",
            kind: "science",
            lenses: ["craft"],
            toName: "Leeds, Yorkshire",
            toCoords: [-1.5491, 53.8008],
            yearSpan: [1620, 1824],
            label: "Clinkered Limestone & Clay Yield Portland Cement",
            summary:
              "Bricklayer Joseph Aspdin fired ground chalk and river clay into synthetic hydraulic powder named after Portland stone.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Leeds & Portland, England",
          coords: [-1.5491, 53.8008],
          year: 1824,
          eraLabel: "Portland Cement Patent",
          headline:
            "Yorkshire bricklayer Joseph Aspdin patented fired limestone-and-clay cement in 1824—poured into modern cities",
          detail:
            "By sintering chalk and clay past red heat and grinding the glassy clinker fine, Aspdin and his son William forged reliable hydraulic cement strong enough for London's sewers, breakwaters, and steel-reinforced skyscrapers.",
          dossierSlug: "manchester-steam-1785",
          entitySlug: "industrial-revolution",
          citations: ["wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpSewingNeedle",
    spec: {
      slug: "sewing-needles-steel-denim-rivets",
      title: "Through the Eye of a Needle: Anyang Bronze, Steel Wire & Denim",
      everydayItem: "Needle & Jeans",
      hook: "How Shang bone-and-bronze needles, Song drawn steel wire, lockstitch shuttles, and copper-riveted indigo workwear dressed the planet.",
      accentColor: "#1D4ED8",
      theme: "craft-music-games",
      lenses: ["routes", "craft", "peoples"],
      yearSpan: [-1200, 1990],
      summary:
        "Every garment hangs on a millimeter-wide metal eye. For millennia, artisans carved bone needles by hand until Chinese wire-drawers perfected tempered steel shafts—traveling west to launch the sewing machine and copper-riveted indigo denim.",
      stops: [
        {
          placeName: "Anyang (Yinxu), China",
          coords: [114.3167, 36.1167],
          year: -1200,
          eraLabel: "Carved Bone & Cast Bronze Needles",
          headline:
            "Shang workshops in Anyang polished needle eyes in bone and cast bronze beside royal silk-brocade looms",
          detail:
            "Unearthed in residential craft quarters around Yinxu, slender drilled bone and bronze needles joined woven hemp and silk panels long before iron wire-drawing made needles thin enough for fine embroidery.",
          dossierSlug: "anyang-yinxu-fu-hao-1200bce",
          entitySlug: "tomb-of-fu-hao",
          citations: ["wpSilkDrawloom"],
          arcToNext: {
            id: "trail-needle-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Hangzhou, Song China",
            toCoords: [120.1551, 30.2741],
            yearSpan: [-1200, 1150],
            label: "Drawn Steel Wire & Emery Polishing",
            summary:
              "Chinese workshops drew high-carbon iron through graduated die holes and tumbled batches in oil and sand, reaching Damascus and Nuremberg.",
            citations: ["wpSilkDrawloom", "wpWootzSteel"],
          },
        },
        {
          placeName: "Hangzhou & Jinan, Song China",
          coords: [120.1551, 30.2741],
          year: 1150,
          eraLabel: "Tempered Steel Sewing Needles",
          headline:
            "Song shops advertised 'White Rabbit' fine steel needles wrapped in printed paper packets—history's earliest printed brand mark",
          detail:
            "A surviving bronze printing plate from Jinan (c. 1100) advertises Liu's Fine Steel Needle Shop with a rabbit grinding herbs—marking a booming domestic industry whose wire-drawn needles spread west along Mongol routes.",
          dossierSlug: "hangzhou-song-printing-1200",
          entitySlug: "southern-song-realm",
          citations: ["wpPaper", "wpSilkDrawloom"],
          arcToNext: {
            id: "trail-needle-2",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Surat & San Francisco",
            toCoords: [72.83, 21.17],
            yearSpan: [1150, 1873],
            label: "Gujarati Indigo Meets Lockstitch Machines & Copper Rivets",
            summary:
              "Putting the needle's eye at the tip unlocked mechanical sewing, while indigo-dyed cotton duck got copper pocket rivets in Nevada.",
            citations: ["wpSilkDrawloom"],
          },
        },
        {
          placeName: "Surat & San Francisco",
          coords: [72.83, 21.17],
          year: 1873,
          eraLabel: "Eye-Pointed Needles & Copper-Riveted Indigo",
          headline:
            "Lockstitch sewing machines and Jacob Davis's copper-riveted indigo denim turned miner trousers into global workwear",
          detail:
            "Moving the needle's eye from blunt tail to sharp tip let Elias Howe and Isaac Singer loop a second bobbin thread beneath the cloth—stitching sturdy twill colored by centuries-old indigo dye craft with harness rivets at stress corners.",
          dossierSlug: "gujarat-indigo-dyevats-1630",
          entitySlug: "indigo-dye",
          citations: ["wpSilkDrawloom"],
          arcToNext: {
            id: "trail-needle-3",
            kind: "trade",
            lenses: ["routes", "peoples"],
            toName: "Shenzhen & Dhaka",
            toCoords: [114.0579, 22.5431],
            yearSpan: [1873, 1990],
            label: "Overlock Sergers & Global Garment Corridors",
            summary:
              "High-speed electric needles and containerized fabric bolts shifted mass apparel stitching to South and East Asian export zones.",
            citations: ["wpTelegraphInternet"],
          },
        },
        {
          placeName: "Shenzhen, China",
          coords: [114.0579, 22.5431],
          year: 1990,
          eraLabel: "Automated Overlock Apparel Zones",
          headline:
            "Five-thousand-stitch-per-minute sergers in Shenzhen and Dhaka stitched planetary closets of cotton tees and denim",
          detail:
            "Supplying zippers, buttons, and pre-washed denim alongside skilled garment operators, Asian export hubs fused mechanized lockstitching with container shipping to clothe billions.",
          dossierSlug: "deng-shenzhen-globalization-1980",
          entitySlug: "containerization",
          citations: ["wpTelegraphInternet"],
        },
      ],
    },
  },
  {
    topicSource: "wpMatches",
    spec: {
      slug: "matches-sulfur-phosphorus-firebox",
      title: "Instant Fire: Sulfur Pine Slivers, Matchgirls & Safety Strikers",
      everydayItem: "Box of Matches",
      hook: "How besieged Northern Qi women's sulfur sticks, Kaifeng fireworks peddlers, and London's 1888 Matchgirls' Strike gave us safe pocket fire.",
      accentColor: "#E11D48",
      theme: "science-medicine",
      lenses: ["craft", "shocks", "peoples"],
      yearSpan: [577, 1888],
      summary:
        "Before friction matches fit in a coat pocket, making fire meant striking steel on flint over charred rags—until sixth-century Chinese pine-sulfur splints met Victorian industrial chemistry, triggering one of labor history's most famous strikes over toxic white phosphorus.",
      stops: [
        {
          placeName: "Ye & Chang'an, China",
          coords: [114.41, 36.32],
          year: 577,
          eraLabel: "Sulfur-Dipped Pine Splints",
          headline:
            "Besieged Northern Qi court women dipped shaved pine slivers in molten sulfur to light cooking fires fast",
          detail:
            "Described in tenth-century miscellanies as 'light-bringing slaves' (yin-huo-er), sulfur-tipped pine splints caught instantly from a dying ember or spark without laborious tinder-blowing.",
          dossierSlug: "changan-sogdiana-750",
          entitySlug: "changan",
          citations: ["wpGunpowder"],
          arcToNext: {
            id: "trail-match-1",
            kind: "trade",
            lenses: ["craft", "routes"],
            toName: "Kaifeng, Northern Song",
            toCoords: [114.307, 34.797],
            yearSpan: [577, 1080],
            label: "Street-Peddled Fire Sticks & Saltpeter Fireworks",
            summary:
              "Song cities turned sulfur splints and bamboo saltpeter crackers into everyday alley-market wares.",
            citations: ["wpGunpowder"],
          },
        },
        {
          placeName: "Kaifeng, Northern Song",
          coords: [114.307, 34.797],
          year: 1080,
          eraLabel: "Urban Peddlers & Firecrackers",
          headline:
            "Kaifeng market vendors hawked bundled sulfur fire-sticks alongside saltpeter New Year rockets",
          detail:
            "Listed in Memories of the Eastern Capital alongside charcoal stoves and tea shops, Song sulfur matches coexisted with Huolongjing gunpowder recipes—centuries before Europe isolated phosphorus from urine.",
          dossierSlug: "kaifeng-song-1080",
          entitySlug: "song-kaifeng-metropolis",
          citations: ["wpGunpowder"],
          arcToNext: {
            id: "trail-match-2",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Tokyo, Meiji Japan",
            toCoords: [139.7744, 35.6839],
            yearSpan: [1080, 1880],
            label: "Swedish Red Phosphorus Meets Meiji Export Mills",
            summary:
              "Separating red phosphorus onto the box's sandpaper strip made safety matches ignite only when struck intentionally.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Tokyo & Osaka, Meiji Japan",
          coords: [139.7744, 35.6839],
          year: 1880,
          eraLabel: "Safety Matchboxes & Export Trade",
          headline:
            "Meiji engineers adapted Swedish red-phosphorus safety matchboxes into one of East Asia's top export industries",
          detail:
            "Studying European chemical workshops during the 1870s missions, Shimizu Makoto opened Tokyo's Shinsuisha factory—replacing toxic white-phosphorus heads with potassium chlorate sticks lit only against safe side-strips.",
          dossierSlug: "meiji-tokyo-1871",
          entitySlug: "meiji-restoration",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-match-3",
            kind: "diplomacy",
            lenses: ["shocks", "peoples"],
            toName: "Bow, East London",
            toCoords: [-0.02, 51.53],
            yearSpan: [1880, 1888],
            label: "White Phosphorus Poisoning Sparks the 1888 Matchgirls' Strike",
            summary:
              "Fourteen hundred teenage and women match-dippers walked out of Bryant & May over bone-rotting 'phossy jaw', forcing a global ban.",
            citations: ["wpConstitutionLaw", "wpHistoryOfScience"],
          },
        },
        {
          placeName: "Bow, East London",
          coords: [-0.02, 51.53],
          year: 1888,
          eraLabel: "The 1888 Matchgirls' Strike",
          headline:
            "Fourteen hundred women match-dippers struck at Bryant & May against bone-necrotizing white phosphorus",
          detail:
            "Facing fines, starvation wages, and 'phossy jaw' necrosis from white-phosphorus fumes, London's mostly teenage factory workers won public sympathy and union recognition—accelerating the 1906 Berne Convention banning toxic yellow matches worldwide.",
          dossierSlug: "bern-greenwich-standard-time-1884",
          entitySlug: "united-kingdom",
          citations: ["wpConstitutionLaw", "wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpAmberPaleo",
    spec: {
      slug: "amber-resin-deep-time-inclusions",
      title: "Pine Tears & Trapped Wings: Amber From Mycenae to Paleoentomology",
      everydayItem: "Amber & Insect Fossils",
      hook: "How washed-up conifer resin linked Baltic beaches to Bronze Age tombs, Tang apothecaries, and modern paleoentomology.",
      accentColor: "#C57B14",
      theme: "science-medicine",
      lenses: ["routes", "craft"],
      yearSpan: [-1300, 1910],
      summary:
        "Long before anyone knew amber was forty-million-year-old fossilized tree resin, coastal communities gathered glowing stones after Baltic storms, traded them south into Mycenaean shaft graves and Tang pharmacopeias, and eventually peered inside with lenses to discover intact ancient ecosystems of ants, midges, and pollen.",
      stops: [
        {
          placeName: "Mycenae & Eastern Mediterranean",
          coords: [22.7561, 37.7308],
          year: -1200,
          eraLabel: "Bronze Age Amber Road",
          headline:
            "Baltic succinite beads reached Mycenaean and Levant elite graves across river-and-pass portages",
          detail:
            "Infrared spectroscopy proved that hundreds of amber beads buried in Late Bronze Age Aegean tombs originated not from Mediterranean resin but from Eocene deposits along the distant Baltic coast.",
          dossierSlug: "bronze-age-collapse-1177bce",
          citations: ["wpHistoryOfScience"],
          arcToNext: {
            id: "trail-amber-1",
            kind: "trade",
            lenses: ["routes", "craft"],
            toName: "Chang'an, Tang China",
            toCoords: [108.94, 34.26],
            yearSpan: [-1200, 750],
            label: "Sogdian Caravans Carry 'Tiger-Soul' Resin East",
            summary:
              "Silk Road merchants ferried Baltic and Persian Gulf amber beads and incense medicine into Tang markets.",
            citations: ["wpChangan"],
          },
        },
        {
          placeName: "Chang'an, Tang Dynasty",
          coords: [108.94, 34.26],
          year: 750,
          eraLabel: "Materia Medica & Sogdian Trade",
          headline:
            "Tang herbalists cataloged pine-resin hupo remedies brought through Western Market caravans",
          detail:
            "Chinese naturalists recognized centuries before many European writers that hupo (amber) began as subterranean pine resin, prizing clear pieces trapping insects while grinding fragments into sedative medicines.",
          dossierSlug: "changan-sogdiana-750",
          citations: ["wpChangan", "wpHistoryOfScience"],
          arcToNext: {
            id: "trail-amber-2",
            kind: "science",
            lenses: ["craft", "routes"],
            toName: "Amsterdam & Baltic Ports",
            toCoords: [4.895, 52.37],
            yearSpan: [750, 1650],
            label: "Cabinets of Curiosity & Grinding Lenses",
            summary:
              "Northern European merchants and lens-grinders turned Baltic amber inclusions into natural-history specimens.",
            citations: ["wpEyeglassesOptics"],
          },
        },
        {
          placeName: "Amsterdam & Königsberg Coast",
          coords: [4.895, 52.37],
          year: 1650,
          eraLabel: "Microscopes & Succinite Guilds",
          headline:
            "Dutch optical cabinets examined fossilized gnats and bark beetles sealed inside polished Baltic amber",
          detail:
            "Strict coastal monopolies regulated amber gathering along Prussian beaches while early microscopists realized trapped flies and ants differed subtly from living European species.",
          dossierSlug: "amsterdam-finance-1602",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
          arcToNext: {
            id: "trail-amber-3",
            kind: "science",
            lenses: ["craft", "shocks"],
            toName: "Upper Irrawaddy & Kachin, Myanmar",
            toCoords: [96.65, 26.35],
            yearSpan: [1650, 1910],
            label: "Cretaceous Burmite Opens Deep-Time Paleoentomology",
            summary:
              "Hukawng Valley amber pushed the three-dimensional insect fossil record back nearly one hundred million years.",
            citations: ["wpHistoryOfScience"],
          },
        },
        {
          placeName: "Hukawng & Irrawaddy Corridor",
          coords: [96.65, 26.35],
          year: 1910,
          eraLabel: "Cretaceous Paleoentomology",
          headline:
            "Entomologists described Cretaceous wasps, ants, and pollinators preserved in Hukawng burmite",
          detail:
            "Known for centuries to Kachin miners and Yunnanese lapidaries, Burmese amber revealed ninety-nine-million-year-old insect anatomy down to compound-eye facets—later sparking urgent modern debates over conflict-mineral ethics in paleontology.",
          dossierSlug: "bengal-cosmopolis-1913",
          citations: ["wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpGnosticScrolls",
    spec: {
      slug: "gnostic-dualist-scrolls-and-sealed-caves",
      title: "Buried Jars & Sealed Caves: How Heterodox Worlds Survived",
      everydayItem: "Hidden Manuscripts & Heresies",
      hook: "Why everything we know about Gnostic, Sabian, and eastern Manichaean seekers survived in desert jars, pluralist salons, and walled-up caves.",
      accentColor: "#6929C4",
      theme: "faiths-ideas",
      lenses: ["beliefs", "voices", "routes"],
      yearSpan: [250, 1339],
      summary:
        "Victors regularly burned or outcopied rival scriptures, leaving defeated movements known only through hostile polemics—until earthenware jars in Upper Egypt, translation circles in Baghdad, a plastered cave at Dunhuang, and a cliff temple in Fujian returned forgotten Gnostic, astral-pagan, and Manichaean voices intact.",
      stops: [
        {
          placeName: "Alexandria & Upper Nile, Egypt",
          coords: [31.2, 29.9],
          year: 350,
          eraLabel: "Coptic Codices in Clay Jars",
          headline:
            "Egyptian scribes bound Coptic Gnostic gospels and Hermetic dialogues in leather before burying them near Nag Hammadi",
          detail:
            "Preserving texts like the Gospel of Thomas, Thunder: Perfect Mind, and Asclepius, fourth-century Coptic codices revealed fierce early debates over cosmic creation, feminine divine wisdom (Sophia), and inner gnosis.",
          dossierSlug: "alexandria-maurya-250bce",
          citations: ["wpLibrariesHistory"],
          arcToNext: {
            id: "trail-gnostic-1",
            kind: "script",
            lenses: ["beliefs", "voices"],
            toName: "Baghdad & Harran",
            toCoords: [44.3661, 33.3152],
            yearSpan: [350, 830],
            label: "Hermetic, Mandaean & Astral Lore Enters Arabic",
            summary:
              "Mesopotamian baptist sects and planetary Sabian scholars of Harran carried late-antique cosmologies into Abbasid Iraq.",
            citations: ["wpBaghdad"],
          },
        },
        {
          placeName: "Baghdad & Harran, Abbasid Iraq",
          coords: [44.3661, 33.3152],
          year: 830,
          eraLabel: "Sabian Star-Scholars & Dualist Debates",
          headline:
            "Harranian star-worshippers like Thabit ibn Qurra translated Greek geometry beside Mandaean and Manichaean scribes",
          detail:
            "Inside Abbasid Mesopotamia, pagan mathematicians from Harran maintained planetary philosophy while Ibn al-Nadim's Fihrist cataloged hundreds of Gnostic, Mandaean, and Manichaean treatises circulating in Baghdad bookshops.",
          dossierSlug: "baghdad-house-of-wisdom-830",
          citations: ["wpBaghdad", "wpLibrariesHistory"],
          arcToNext: {
            id: "trail-gnostic-2",
            kind: "pilgrimage",
            lenses: ["beliefs", "routes"],
            toName: "Dunhuang Mogao Caves",
            toCoords: [94.81, 40.04],
            yearSpan: [830, 1002],
            label: "Sogdian & Uyghur Dualist Hymns Cross the Tarim",
            summary:
              "Sogdian merchants translated Mani's Religion of Light into Chinese, Parthian, and Old Uyghur along oasis shrines.",
            citations: ["wpSilkRoadBuddhism"],
          },
        },
        {
          placeName: "Dunhuang, Gansu Corridor",
          coords: [94.81, 40.04],
          year: 1002,
          eraLabel: "Cave 17's Walled-Up Library",
          headline:
            "Monks plastered shut forty thousand scrolls—preserving Buddhist, Daoist, Judeo-Persian, Christian, and Manichaean texts together",
          detail:
            "Sealed around the turn of the eleventh century, Mogao's Library Cave safeguarded the Chinese Manichaean Compendium and Church of the East Jesus Sutras alongside everyday loan contracts and divorce templates.",
          dossierSlug: "silk-road-dunhuang-400",
          citations: ["wpSilkRoadBuddhism", "wpLibrariesHistory"],
          arcToNext: {
            id: "trail-gnostic-3",
            kind: "pilgrimage",
            lenses: ["beliefs", "routes"],
            toName: "Quanzhou (Zaytun), Fujian",
            toCoords: [118.59, 24.87],
            yearSpan: [1002, 1339],
            label: "Maritime Silk Road Refuge on the Fujian Coast",
            summary:
              "Persecuted inland, Chinese Manichaean 'Religion of Light' congregations took root in cosmopolitan Quanzhou.",
            citations: ["wpMonsoonIslam"],
          },
        },
        {
          placeName: "Quanzhou (Zaytun), Fujian",
          coords: [118.59, 24.87],
          year: 1339,
          eraLabel: "Cao'an's Stone Buddha of Light",
          headline:
            "Fujian stonecutters carved the Mesopotamian prophet Mani in lotus posture inside Cao'an cliff shrine",
          detail:
            "In cosmopolitan Yuan-dynasty Zaytun—where mosques, Hindu carvings, Franciscan friars, and Mazu temples shared one harbor—followers inscribed Mani as the 'Buddha of Light', letting a third-century Babylonian dualist faith survive disguised in Chinese village devotion.",
          dossierSlug: "quanzhou-zaytun-port-1280",
          citations: ["wpMonsoonIslam", "wpSilkRoadBuddhism"],
        },
      ],
    },
  },
  {
    topicSource: "wpFermentationMicrobes",
    spec: {
      slug: "fermentation-yeast-microbes-and-pasteur",
      title: "Invisible Workers: Wild Starters, Koji Mold & Microbial Biology",
      everydayItem: "Yeast, Koji & Microbes",
      hook: "How humanity partnered with yeasts and molds for five millennia before single-lens microscopes and chemistry revealed they were alive.",
      accentColor: "#198038",
      theme: "kitchen-crops",
      lenses: ["craft", "peoples"],
      yearSpan: [-2100, 1885],
      summary:
        "Every loaf, jar of soy sauce, beer vat, and antibiotic vial rests on domesticated microorganisms: Mesopotamian women brewers tended heirloom starter vessels, Chinese distillers mastered multi-mold qu cakes, Delft cloth-drapers first glimpsed swimming cells in rainwater, and nineteenth-century chemists proved fermentation was living biology rather than spontaneous decay.",
      stops: [
        {
          placeName: "Ur & Euphrates Alluvium",
          coords: [46.1031, 30.9625],
          year: -2100,
          eraLabel: "Bappir Beer Bread & Starter Jars",
          headline:
            "Sumerian brewers inoculated barley mash inside porous clay vats whose crevices harbored wild Saccharomyces yeasts",
          detail:
            "Cuneiform ration tablets and hymns to the brewing goddess Ninkasi record twice-baked bappir barley loaves and date syrup fermented into daily workers' beer—reusing seasoned vessels to carry live yeast cultures forward without knowing cells existed.",
          dossierSlug: "uruk-indus-2100bce",
          citations: ["wpUrIndus"],
          arcToNext: {
            id: "trail-ferment-1",
            kind: "craft",
            lenses: ["craft", "routes"],
            toName: "Kaifeng, Northern Song",
            toCoords: [114.307, 34.797],
            yearSpan: [-2100, 1080],
            label: "Enzymatic Mold Cakes (Qu / Koji) Mastered in East Asia",
            summary:
              "Cultivating Aspergillus molds on steamed grain allowed saccharification and fermentation to run side by side.",
            citations: ["wpRiceHistory"],
          },
        },
        {
          placeName: "Kaifeng, Northern Song",
          coords: [114.307, 34.797],
          year: 1080,
          eraLabel: "Qu Mold Cakes & Urban Taverns",
          headline:
            "Song brewing manuals standardized inoculated qu mold bricks powering rice wines, vinegars, and fermented bean pastes",
          detail:
            "Zhu Gong's Beishan Jiujing (Classic of Wine) detailed sterile boiling, temperature control, and starter-brick propagation—funding a huge share of Song urban tax revenue through licensed Kaifeng winehouses.",
          dossierSlug: "kaifeng-song-1080",
          citations: ["wpRiceHistory", "wpHistoryOfScience"],
          arcToNext: {
            id: "trail-ferment-2",
            kind: "science",
            lenses: ["craft", "voices"],
            toName: "Delft & Amsterdam",
            toCoords: [4.895, 52.37],
            yearSpan: [1080, 1680],
            label: "Tiny Glass Beads Reveal 'Animalcules' in Beer Mash",
            summary:
              "Antonie van Leeuwenhoek peered into fermenting beer and sketched budding yeast globules at 270x magnification.",
            citations: ["wpEyeglassesOptics"],
          },
        },
        {
          placeName: "Delft & Amsterdam, Dutch Republic",
          coords: [4.895, 52.37],
          year: 1680,
          eraLabel: "First Glimpse of Yeast Globules",
          headline:
            "Cloth merchant Antonie van Leeuwenhoek observed spherical yeast cells multiplying in fermenting wort",
          detail:
            "Using tiny flame-drawn soda-lime glass spheres mounted in brass plates, Leeuwenhoek mailed Royal Society letters describing microscopic globules in beer alongside bacteria scraped from human teeth—though chemists still doubted yeast was alive.",
          dossierSlug: "amsterdam-finance-1602",
          citations: ["wpEyeglassesOptics", "wpHistoryOfScience"],
          arcToNext: {
            id: "trail-ferment-3",
            kind: "science",
            lenses: ["craft", "shocks"],
            toName: "Paris & Zurich Laboratories",
            toCoords: [7.4474, 46.948],
            yearSpan: [1680, 1885],
            label: "Swan-Neck Flasks Overturn Spontaneous Generation",
            summary:
              "Proving specific microbes drive specific souring and alcoholic reactions birthed modern microbiology and vaccines.",
            citations: ["wpVaccinationHistory"],
          },
        },
        {
          placeName: "Western Europe & Pasteur Institutes",
          coords: [7.4474, 46.948],
          year: 1885,
          eraLabel: "Germ Chemistry & Pure Culture",
          headline:
            "Troubled beet-alcohol vats led Louis Pasteur and Emil Christian Hansen to isolate living single-cell yeast strains",
          detail:
            "Asked by Lille distillers why sugar-beet vats soured into lactic acid, Pasteur proved distinct living microbes drive distinct chemical pathways—bridging five thousand years of kitchen craft into pure-strain brewing, pasteurization, and germ medicine.",
          dossierSlug: "bern-greenwich-standard-time-1884",
          citations: ["wpVaccinationHistory", "wpHistoryOfScience"],
        },
      ],
    },
  },
  {
    topicSource: "wpGiftAnthropology",
    spec: {
      slug: "kinship-commons-gift-and-anthropology",
      title: "Beyond Kings & Cash: Commons, Gift Exchange & Cultural Anthropology",
      everydayItem: "Gift Giving & Shared Commons",
      hook: "How Andean labor reciprocity, Swahili-hinterland networks, Pacific shell rings, and field ethnography shattered colonial myths of 'primitive' society.",
      accentColor: "#005D5D",
      theme: "faiths-ideas",
      lenses: ["peoples", "routes", "voices"],
      yearSpan: [1331, 1955],
      summary:
        "Nineteenth-century evolutionary theorists ranked human societies on a single ladder culminating in European empire—yet centuries of non-monetized Andean storehouse reciprocity, East African civic confederations, Nusantara-Pacific ceremonial voyages, and twentieth-century comparative anthropology proved human communities invented dozens of sophisticated ways to coordinate wealth, obligation, and peace.",
      stops: [
        {
          placeName: "Kilwa & Great Zimbabwe Corridor",
          coords: [39.51, -8.96],
          year: 1331,
          eraLabel: "Cattle, Gold & Hospitality Law",
          headline:
            "Swahili merchant houses and Zimbabwean plateau lineages bridged gift reciprocity with Indian Ocean bullion credit",
          detail:
            "Visited by Ibn Battuta in 1331, Kilwa relied not on inland conquest armies but on brokerage partnerships, cloth gifts, and kinship alliances linking coastal coral towns to Shona cattle-and-gold plateau capitals.",
          dossierSlug: "kilwa-zimbabwe-1331",
          citations: ["wpKilwaZimbabwe"],
          arcToNext: {
            id: "trail-anthro-1",
            kind: "trade",
            lenses: ["peoples", "routes"],
            toName: "Trowulan & Eastern Archipelago",
            toCoords: [112.38, -7.55],
            yearSpan: [1331, 1365],
            label: "Monsoon Prestige Goods & Maritime Alliances",
            summary:
              "Across island Southeast Asia and Melanesia, prestige textiles, gongs, and shells cemented non-state alliances.",
            citations: ["wpSpiceTrade"],
          },
        },
        {
          placeName: "Trowulan & Nusantara Seas",
          coords: [112.38, -7.55],
          year: 1365,
          eraLabel: "Prestige Gifts & Water Commons",
          headline:
            "Archipelagic polities and village commons coordinated irrigation and inter-island peace through ritual gift circuits",
          detail:
            "From Javanese and Balinese water-sharing subaks to eastern island shell-exchange voyages, obligation and status flowed by keeping prized heirlooms moving rather than hoarding coin.",
          dossierSlug: "majapahit-trowulan-1365",
          citations: ["wpSubak", "wpSpiceTrade"],
          arcToNext: {
            id: "trail-anthro-2",
            kind: "ecology",
            lenses: ["peoples", "craft"],
            toName: "Cusco & Sacred Valley, Andes",
            toCoords: [-71.9675, -13.532],
            yearSpan: [1365, 1532],
            label: "Moneyless Continental Logistics Across Vertical Eco-Zones",
            summary:
              "Andean ayllu kin groups pooled labor across coast, highland, and jungle without markets or coined currency.",
            citations: ["wpPotatoHistory"],
          },
        },
        {
          placeName: "Cusco, Tawantinsuyu (Andes)",
          coords: [-71.9675, -13.532],
          year: 1532,
          eraLabel: "Ayllu Reciprocity & Qullqa Storehouses",
          headline:
            "Millions fed and clothed an empire across four thousand meters of altitude through ayni mutual aid and khipu ledgers",
          detail:
            "Without coin markets or wheeled carts, Andean ayllu communities exchanged highland freeze-dried chuño potatoes, coastal fish, and llama wool while recording labor turns (mit'a) and famine reserves on knotted cords.",
          dossierSlug: "cusco-andes-1532",
          citations: ["wpPotatoHistory"],
          arcToNext: {
            id: "trail-anthro-3",
            kind: "diplomacy",
            lenses: ["peoples", "voices"],
            toName: "Bandung, Indonesia",
            toCoords: [107.6191, -6.9175],
            yearSpan: [1532, 1955],
            label: "Field Ethnography & Anti-Colonial Pluralism Challenge Racial Hierarchy",
            summary:
              "Comparative cultural anthropology and post-colonial solidarities overturned nineteenth-century 'race science' rankings.",
            citations: ["wpConstitutionLaw"],
          },
        },
        {
          placeName: "Bandung & Decolonizing World",
          coords: [107.6191, -6.9175],
          year: 1955,
          eraLabel: "Pluralism Against Racial Hierarchy",
          headline:
            "Comparative anthropology and twenty-nine Asian-African delegations rejected colonial claims of civilizational hierarchy",
          detail:
            "Building on Marcel Mauss's gift theory, Boasian critiques of scientific racism, and Indigenous legal survivals, twentieth-century scholars and decolonizing movements affirmed that human societies are plural answers to shared human problems.",
          dossierSlug: "bandung-decolonization-1955",
          citations: ["wpConstitutionLaw"],
        },
      ],
    },
  },
];

function attachTopicCitation(trail: OriginTrail, topicCitation: SourceCitation): OriginTrail {
  return {
    ...trail,
    stops: trail.stops.map((stop) => ({
      ...stop,
      citations: [...stop.citations, topicCitation.id],
      ...(stop.arcToNext
        ? {
            arcToNext: {
              ...stop.arcToNext,
              citations: [...stop.arcToNext.citations, topicCitation.id],
            },
          }
        : {}),
    })),
    sources: [...trail.sources, topicCitation],
  };
}

/** 20 Phase 8+ everyday origin trails expanding total trails from 68 to 88. */
export function buildP8OriginTrails(): OriginTrail[] {
  return P8_TRAIL_ENTRIES.map((entry) =>
    attachTopicCitation(buildBraidedTrail(entry.spec), P8_TOPIC_SOURCES[entry.topicSource]),
  );
}

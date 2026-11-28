import type { CoreDossierSpec } from "./core-catalog-types.ts";

export const M4_DOSSIER_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "igbo-ukwu-nri-bronzes-850",
    kind: "place",
    title: "Igbo-Ukwu & Nri: Leaded Bronze Casters of the Lower Niger (850 CE)",
    subtitle:
      "Intricate ninth-century lost-wax bronzes, 165,000 trade beads, and stateless ritual authority in West Africa",
    eraLabel: "Early West African Iron & Bronze Age · 800–950 CE",
    focalYear: 850,
    yearSpan: [800, 950],
    region: "africa",
    coords: [7.017, 6.017],
    zoom: 4.4,
    primaryQid: "Q1024641",
    wpTitle: "Igbo-Ukwu",
    headline:
      "Three centuries before Ife's royal court bronzes, Lower Niger smiths cast intricate leaded-bronze ritual vessels in a society without kings or standing armies.",
    paragraphs: [
      "Uncovered in 1938 when Isaiah Anozie dug a cistern in eastern Nigeria and excavated scientifically by Thurstan Shaw in 1959–1964, the Igbo-Ukwu chambers revealed leaded-bronze roped water pots, insect-encrusted staffs, elephant-tusk castings, and over 165,000 glass and carnelian beads. Radiocarbon dates placed these shrines around the ninth to tenth centuries CE, proving an autonomous West African lost-wax bronze metallurgy centuries older than previously assumed.",
      "Unlike centralized monarchies, the spiritual influence radiating from neighboring Nri relied on ritual diplomacy, agricultural peace oaths, and traveling titled priests rather than fortified palaces. Local smiths smelted copper and lead ores from Benue Trough deposits while glass beads and carnelian arrived along long-distance Niger and trans-Saharan exchange corridors.",
    ],
    watchFor: [
      "Igbo-Ukwu smiths favored leaded bronze (copper-tin-lead) cast in thin lost-wax shells, distinct from Ife and Benin brass alloys.",
      "Over 165,000 beads inside a single shrine chamber linked rainforest settlements to Saharan and Red Sea glass networks.",
    ],
    arcs: [
      {
        id: "arc-m4-igbo-djenne-850",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Igbo-Ukwu & Lower Niger", [7.017, 6.017]],
        to: ["Jenne-Jeno & Middle Niger", [-4.55, 13.9]],
        label: "Niger Basin Bead & Copper Trade",
        summary:
          "Carnelian, glass beads, ivory, and Benue copper moved through West African river and savanna markets.",
        dossierSlug: "djenne-jeno-niger-delta-1050",
      },
      {
        id: "arc-m4-igbo-ife-850",
        kind: "craft",
        lenses: ["craft", "beliefs"],
        from: ["Igbo-Ukwu", [7.017, 6.017]],
        to: ["Ile-Ife", [4.56, 7.49]],
        label: "West African Lost-Wax Casting Heritage",
        summary:
          "Lower Niger bronze workshops preceded Ile-Ife's twelfth-to-fourteenth-century brass portrait casting tradition.",
        dossierSlug: "ile-ife-oyo-yoruba-1300",
      },
    ],
    beacons: [
      {
        id: "b-igbo-ukwu-850",
        title: "Igbo-Ukwu Lost-Wax Bronzes (850 CE)",
        placeLabel: "Anambra, Nigeria",
        hook: "Ninth-century roped bronze vessels and 165,000 beads in a ritual confederation without royal palaces.",
        lenses: ["craft", "routes", "beliefs"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-igbo-eze-nri",
        name: "Eze Nri (Priest-Kings of Nri)",
        role: "Ritual Arbiters of the Nri Tradition",
        reignLabel: "c. 900–1911 CE",
        startYear: 900,
        endYear: 1911,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Exercised ritual and agricultural authority across Igbo communities through taboo enforcement and peace mediation rather than conquest.",
      },
      {
        id: "r-igbo-shaw",
        name: "Thurstan Shaw",
        role: "Archaeologist of Igbo-Ukwu",
        reignLabel: "Excavations 1959–1964",
        startYear: 1914,
        endYear: 2013,
        parentIds: ["r-igbo-eze-nri"],
        edgeKind: "predecessor",
        qid: "Q5082948",
        blurb:
          "Led stratigraphic excavations at Igbo Isaiah, Igbo Richard, and Igbo Jonah, publishing radiocarbon dates that transformed African metallurgy history.",
      },
    ],
    contemporaries: [
      {
        name: "Al-Kindi",
        role: "Philosopher & Polymath",
        place: "Baghdad",
        region: "west-asia-north-africa",
        birthYear: 801,
        deathYear: 873,
        blurb:
          "Led translation circles in Abbasid Baghdad while Igbo-Ukwu workshops cast leaded bronze.",
      },
      {
        name: "Wang Wei / Tang Poets",
        role: "Tang Literary Generation (Du Mu)",
        place: "Chang'an",
        region: "east-asia",
        birthYear: 803,
        deathYear: 852,
        blurb:
          "Composed late Tang lyric verse across northern China during the ninth-century Lower Niger bronze horizon.",
      },
    ],
    entities: [
      {
        slug: "kingdom-of-nri",
        qid: "Q145749",
        wpTitle: "Kingdom of Nri",
        kind: "event",
        facet: "rulers",
        name: "Nri Ritual Polity",
        subtitle: "Stateless Igbo ritual confederation",
        dateLabel: "c. 900–1911 CE",
        shortBlurb:
          "Managed market peace, yam rituals, and dispute resolution across eastern Nigeria via titled Ozo and Nri diplomats.",
        longBlurb:
          "Unlike conquest states, Nri priests carried peace staffs (otonsi) to settle blood feuds, lift ritual pollution, and guarantee safe travel for traders.",
        coords: [7.03, 6.13],
        facts: [["Region", "Anambra Basin, Southeastern Nigeria"]],
        relatedSlugs: ["lost-wax-casting", "thurstan-shaw"],
      },
      {
        slug: "lost-wax-casting",
        qid: "Q765814",
        wpTitle: "Lost-wax casting",
        kind: "artifact",
        facet: "craft",
        name: "Lower Niger Lost-Wax Bronze Casting",
        subtitle: "Thin-walled leaded bronze craft",
        dateLabel: "c. 850 CE",
        shortBlurb:
          "Carved beeswax models over clay cores enabled paper-thin bronze vessels with lifelike snails, crickets, and knotted rope.",
        longBlurb:
          "Metallurgical assays show Igbo-Ukwu smiths deliberately added lead and tin to lower copper's melting viscosity for ultra-fine filigree.",
        coords: [7.017, 6.017],
        facts: [["Alloy", "Leaded tin-bronze (c. 9th century CE)"]],
        relatedSlugs: ["kingdom-of-nri", "thurstan-shaw"],
      },
      {
        slug: "thurstan-shaw",
        qid: "Q5082948",
        wpTitle: "Charles Thurstan Shaw",
        kind: "person",
        facet: "craft",
        name: "Charles Thurstan Shaw",
        subtitle: "Archaeologist of Igbo-Ukwu",
        dateLabel: "1914–2013 CE",
        shortBlurb:
          "Excavated Igbo-Ukwu in 1959–1964 and established radiocarbon proof of ninth-century indigenous West African bronze mastery.",
        longBlurb:
          "Shaw preserved fragile textiles, ivory, and cast bronzes in situ and trained a generation of Nigerian archaeologists at Ibadan.",
        coords: [7.017, 6.017],
        facts: [["Excavation", "1959–1964, Igbo-Ukwu"]],
        relatedSlugs: ["kingdom-of-nri", "lost-wax-casting"],
      },
    ],
  },
  {
    slug: "budj-bim-eel-aquaculture-1500bce",
    kind: "place",
    title: "Budj Bim: Gunditjmara Basalt Aquaculture & Stone Villages (1500 BCE)",
    subtitle:
      "Engineered volcanic lava channels, stone weirs, and smoked eel harvests supporting permanent Aboriginal towns",
    eraLabel: "Holocene Hydraulic Engineering · c. 4600 BCE–1840 CE",
    focalYear: -1500,
    yearSpan: [-2200, -1000],
    region: "southeast-asia-oceania",
    coords: [141.917, -38.067],
    zoom: 4.5,
    primaryQid: "Q260465",
    wpTitle: "Budj Bim",
    headline:
      "On Victoria's volcanic lava flows, Gunditjmara engineers sculpted stone channels and pond weirs to farm short-finned eels for millennia.",
    paragraphs: [
      "Far from the stereotype of purely nomadic foraging, the Gunditjmara people transformed the Tae Rak (Lake Condah) basalt wetlands around Mount Eccles (Budj Bim) into one of Earth's oldest surviving aquaculture landscapes. Radiocarbon dates from excavated channels push construction back at least 6,600 years, with intensive stone village complexes thriving across the second millennium BCE.",
      "Builders cleared volcanic boulders to link natural sinkholes with stone-lined sluices, holding pools, and woven eel-trap weirs that captured migrating short-finned eels as seasonal floods rose and fell. Families cured surplus eels inside hollow blackwood smoking trees and lived beside the traps in circular drystone-walled houses.",
    ],
    watchFor: [
      "Volcanic basalt eruptions around Budj Bim created impermeable basins ideal for stepped gravity-fed aquaculture ponds.",
      "Similar Indigenous stone fish traps at Brewarrina on the Barwon River show continent-wide hydraulic ingenuity.",
    ],
    arcs: [
      {
        id: "arc-m4-budjbim-brewarrina",
        kind: "ecology",
        lenses: ["craft", "peoples"],
        from: ["Budj Bim (Lake Condah)", [141.917, -38.067]],
        to: ["Brewarrina Fish Traps", [146.855, -29.956]],
        label: "Australian Indigenous Hydraulic & Trap Engineering",
        summary:
          "Gunditjmara volcanic eel-weirs and Ngemba river-stone fish traps represent enduring hydrological stewardship.",
      },
    ],
    beacons: [
      {
        id: "b-budj-bim-1500bce",
        title: "Budj Bim Stone Eel Aquaculture",
        placeLabel: "Victoria, Australia",
        hook: "Millennia-old volcanic basalt channels, woven weirs, and drystone villages built for eel farming.",
        lenses: ["craft", "peoples", "routes"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Hatshepsut",
        role: "Pharaoh of Egypt",
        place: "Thebes",
        region: "west-asia-north-africa",
        birthYear: -1507,
        deathYear: -1458,
        blurb:
          "Dispatched Red Sea ships to Punt while Gunditjmara stone weirs operated at Tae Rak.",
      },
      {
        name: "Tang of Shang / Early Shang Scribes",
        role: "Early Bronze Age Builders",
        place: "Yellow River Valley",
        region: "east-asia",
        birthYear: -1600,
        deathYear: -1500,
        blurb: "Cast early Shang bronzes during the same mid-second-millennium BCE horizon.",
      },
    ],
    entities: [
      {
        slug: "gunditjmara-people",
        qid: "Q1554625",
        wpTitle: "Gunditjmara",
        kind: "event",
        facet: "daily-life",
        name: "Gunditjmara Clans & Stone Villages",
        subtitle: "Aquaculture builders of southwest Victoria",
        dateLabel: "c. 4600 BCE–Present",
        shortBlurb:
          "Maintained basalt channels, stone house footings, and blackwood smoking trees around Tae Rak for generations.",
        longBlurb:
          "Gunditjmara oral histories remember Budj Bim's lava flow as an ancestral creation gift guiding seasonal eel migrations from ocean to wetland.",
        coords: [141.917, -38.067],
        facts: [["UNESCO Site", "Budj Bim Cultural Landscape"]],
        relatedSlugs: ["brewarrina-fish-traps", "short-finned-eel"],
      },
      {
        slug: "brewarrina-fish-traps",
        qid: "Q911374",
        wpTitle: "Brewarrina Aboriginal Fish Traps",
        kind: "artifact",
        facet: "craft",
        name: "Brewarrina River Stone Fish Traps",
        subtitle: "Interlocking drystone river pens",
        dateLabel: "Ancient–Present",
        shortBlurb:
          "Half-kilometer network of curved boulder pens (Baiame's Ngunnhu) designed to herd fish across shifting Darling River levels.",
        longBlurb:
          "Multiple nations gathered at Brewarrina during seasonal flows under shared stewardship laws regulating catch and ceremony.",
        coords: [146.855, -29.956],
        facts: [["River", "Barwon-Darling River, New South Wales"]],
        relatedSlugs: ["gunditjmara-people", "short-finned-eel"],
      },
      {
        slug: "short-finned-eel",
        qid: "Q2711492",
        wpTitle: "Short-finned eel",
        kind: "artifact",
        facet: "earth",
        name: "Kuyang (Short-Finned Eel Ecology)",
        subtitle: "Catadromous wetland staple",
        dateLabel: "Seasonal Migration",
        shortBlurb:
          "Migrates thousands of kilometers between Coral Sea spawning grounds and Victorian freshwater marshes.",
        longBlurb:
          "High-fat smoked eels provided year-round protein, lamp oil, and inter-clan trade wealth across western Victoria.",
        coords: [141.917, -38.067],
        facts: [["Species", "Anguilla australis"]],
        relatedSlugs: ["gunditjmara-people", "brewarrina-fish-traps"],
      },
    ],
  },
  {
    slug: "dholavira-lothal-indus-2200bce",
    kind: "place",
    title: "Dholavira & Lothal: Harappan Reservoirs & Carnelian Bead Cities (2200 BCE)",
    subtitle:
      "Rock-cut monsoon tanks in arid Kutch, tidal brick dockyards, and standardized chert weights shipped to Ur",
    eraLabel: "Mature Harappan Urbanism · 2500–1900 BCE",
    focalYear: -2200,
    yearSpan: [-2500, -1900],
    region: "south-asia",
    coords: [70.214, 23.889],
    zoom: 4.4,
    primaryQid: "Q9468",
    wpTitle: "Dholavira",
    hostPolitySlug: "indus-valley-civilization",
    headline:
      "Where monsoons fail most years, Dholavira carved cascading stone reservoirs while Lothal's brick tidal basin launched carnelian beads toward Sumer.",
    paragraphs: [
      "On Khadir island inside Gujarat's salty Rann of Kutch, Harappan urban planners built Dholavira out of dressed limestone around an extraordinary hydraulic spine: sixteen cascading rock-cut reservoirs capturing seasonal flash-flood streams from two dry channels. Covered drains, stone check-dams, and bathing platforms kept drinking water pure through multi-year droughts without monumental royal tombs or temple ziggurats.",
      "South along the Gulf of Khambhat, Lothal paired bead-drilling workshops with a baked-brick trapezoidal basin connected by sluice gates to high tides. Craftsmen etched white patterns onto deep-red carnelian, polished shell bangles, and weighed goods with binary cubic chert weights—some ending up in the royal graves of Ur as imports from 'Meluhha.'",
    ],
    watchFor: [
      "Dholavira's north gate held a fallen wooden signboard inlaid with ten large crystalline gypsum Indus signs.",
      "Binary and decimal Harappan stone weights maintained uniform accuracy from Shortughai on the Oxus to Lothal on the Arabian Sea.",
    ],
    arcs: [
      {
        id: "arc-m4-dholavira-ur-2200bce",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Lothal & Dholavira (Meluhha)", [70.214, 23.889]],
        to: ["Dilmun & Ur", [46.105, 30.962]],
        label: "Meluhha–Dilmun–Ur Sea Corridor",
        summary:
          "Etched carnelian beads, ivory inlays, and hardwood moved from Gujarat ports through Gulf entrepôts to Ur.",
        dossierSlug: "uruk-indus-2100bce",
      },
      {
        id: "arc-m4-dholavira-dilmun",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Lothal Dockyard", [72.249, 22.521]],
        to: ["Dilmun (Bahrain)", [50.55, 26.22]],
        label: "Harappan Weights in Persian Gulf Ports",
        summary:
          "Standardized cubic chert weights from Indus towns governed copper and carnelian exchange in Dilmun.",
        dossierSlug: "dilmun-magan-gulf-2100bce",
      },
    ],
    beacons: [
      {
        id: "b-dholavira-lothal-2200bce",
        title: "Dholavira & Lothal Harappan Cities",
        placeLabel: "Kutch & Gujarat, India",
        hook: "Rock-cut rainwater reservoirs, carnelian bead drills, and the ten-sign Dholavira gateway board.",
        lenses: ["craft", "routes", "peoples"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Ur-Nammu",
        role: "Founder of the Third Dynasty of Ur",
        place: "Ur, Mesopotamia",
        region: "west-asia-north-africa",
        birthYear: -2150,
        deathYear: -2095,
        blurb: "Built Ur's great ziggurat and code while Meluhhan ships sailed the Gulf.",
      },
      {
        name: "Pepi II",
        role: "Old Kingdom Pharaoh",
        place: "Memphis, Egypt",
        region: "west-asia-north-africa",
        birthYear: -2284,
        deathYear: -2184,
        blurb: "Ruled late Old Kingdom Egypt during Mature Harappan reservoir expansion.",
      },
    ],
    entities: [
      {
        slug: "lothal-harappan-port",
        qid: "Q9443",
        wpTitle: "Lothal",
        kind: "artifact",
        facet: "exchange",
        name: "Lothal Dockyard & Bead Town",
        subtitle: "Harappan maritime workshop city",
        dateLabel: "c. 2400–1900 BCE",
        shortBlurb:
          "Baked-brick tidal basin, warehouse plinths, and bronze-drilled carnelian bead kilns near the Gulf of Khambhat.",
        longBlurb:
          "Excavations uncovered Persian Gulf Dilmun seals, raw agate nodules from Ratanpur, and furnaces for heating pale chalcedony into crimson carnelian.",
        coords: [72.249, 22.521],
        facts: [["Basin", "214 × 36 m kiln-fired brick structure"]],
        relatedSlugs: ["indus-valley-civilization", "indus-script"],
      },
      {
        slug: "indus-valley-civilization",
        qid: "Q42534",
        wpTitle: "Indus Valley Civilisation",
        kind: "event",
        facet: "daily-life",
        name: "Indus Valley Urban Network",
        subtitle: "Bronze Age civic grid across Indus-Ghaggar",
        dateLabel: "c. 2600–1900 BCE",
        shortBlurb:
          "Standardized 1:2:4 brick ratios, covered street drains, and civic granaries spanning over a million square kilometers.",
        longBlurb:
          "Without visible royal statues or palace complexes, Harappan cities coordinated sanitation, weights, and craft specialization across Sindh, Punjab, and Gujarat.",
        coords: [68.138, 27.324],
        facts: [["Flourished", "c. 2600–1900 BCE"]],
        relatedSlugs: ["lothal-harappan-port", "indus-script"],
      },
      {
        slug: "indus-script",
        qid: "Q601388",
        wpTitle: "Indus script",
        kind: "artifact",
        facet: "beliefs",
        name: "Indus Seals & Dholavira Signboard",
        subtitle: "Undeciphered Bronze Age sign system",
        dateLabel: "c. 2600–1900 BCE",
        shortBlurb:
          "Over 4,000 steatite stamp seals and Dholavira's 3-meter gypsum gate inscription remain a vibrant linguistic puzzle.",
        longBlurb:
          "Short right-to-left inscriptions pair unicorn, bull, and elephant motifs with merchant or clan marks stamped onto clay cargo tags.",
        coords: [70.214, 23.889],
        facts: [["Average length", "4–5 signs per seal"]],
        relatedSlugs: ["lothal-harappan-port", "indus-valley-civilization"],
      },
    ],
  },
  {
    slug: "anyang-yinxu-fu-hao-1200bce",
    kind: "place",
    title: "Anyang (Yinxu) & Lady Fu Hao: Oracle Bones & Shang's Woman General (1200 BCE)",
    subtitle:
      "Inscribed turtle plastrons asking about toothaches, eclipses, and rain—and an unlooted royal warrior tomb",
    eraLabel: "Late Shang Dynasty · c. 1250–1046 BCE",
    focalYear: -1200,
    yearSpan: [-1250, -1046],
    region: "east-asia",
    coords: [114.319, 36.123],
    zoom: 4.4,
    primaryQid: "Q464904",
    wpTitle: "Yinxu",
    hostPolitySlug: "shang-dynasty",
    headline:
      "At Anyang, 150,000 cracked ox scapulae and turtle shells preserve China's earliest writing—alongside the intact tomb of Queen Fu Hao, who led 13,000 troops.",
    paragraphs: [
      "When nineteenth-century apothecaries ground 'dragon bones' into medicine, scholar Wang Yirong noticed archaic carved characters that led archaeologists to Yinxu near Anyang, the final Late Shang capital. Royal diviners drilled pits into ox shoulder blades and turtle plastrons, pressed glowing bronze pokers until cracks snapped across the bone, and carved the king's questions and outcomes—from comet sightings and royal childbirths to toothaches and border raids.",
      "In 1976, Tomb 5 at Yinxu yielded the only unlooted royal Shang burial ever found: that of Lady Fu Hao, consort of King Wu Ding. Oracle bone records confirm she presided over ancestor sacrifices, managed estates, and commanded campaigns of up to 13,000 soldiers; her tomb held 468 cast bronzes, 755 jades—including Neolithic Hongshan and Liangzhu heirlooms—and thousands of coastal cowrie shells.",
    ],
    watchFor: [
      "Fu Hao's grave included antique jades centuries older than the Shang dynasty alongside cowrie shells from southern seas.",
      "Oracle bone inscriptions already used the structural principles of modern Chinese characters.",
    ],
    arcs: [
      {
        id: "arc-m4-anyang-zhou-1200bce",
        kind: "craft",
        lenses: ["craft", "voices"],
        from: ["Yinxu (Anyang)", [114.319, 36.123]],
        to: ["Luoyang & Zhou Plains", [112.45, 34.62]],
        label: "Shang Bronze Piece-Molds to Zhou Script",
        summary:
          "Shang ceramic piece-mold bronze foundries and oracle scripts shaped Western Zhou ritual vessels and annals.",
        dossierSlug: "zhou-iron-chariots-650bce",
      },
    ],
    beacons: [
      {
        id: "b-anyang-yinxu-1200bce",
        title: "Anyang Oracle Bones & Fu Hao",
        placeLabel: "Anyang, Henan, China",
        hook: "150,000 inscribed divination bones and the intact tomb of Shang general and consort Fu Hao.",
        lenses: ["voices", "shocks", "craft"],
      },
    ],
    rulers: [
      {
        id: "r-shang-wuding",
        name: "King Wu Ding of Shang",
        role: "Late Shang Sovereign",
        reignLabel: "r. c. 1250–1192 BCE",
        startYear: -1250,
        endYear: -1192,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Presided over Yinxu's longest-documented reign and the vast majority of inscribed oracle bones.",
      },
      {
        id: "r-shang-fuhao",
        name: "Lady Fu Hao",
        role: "Shang Consort, High Priestess & General",
        reignLabel: "fl. c. 1200 BCE",
        startYear: -1250,
        endYear: -1190,
        parentIds: ["r-shang-wuding"],
        edgeKind: "consort",
        qid: "Q270018",
        blurb:
          "Commanded up to 13,000 Shang warriors against neighboring confederations and led major royal ritual sacrifices.",
      },
    ],
    contemporaries: [
      {
        name: "Ramesses II",
        role: "Pharaoh of New Kingdom Egypt",
        place: "Pi-Ramesses, Egypt",
        region: "west-asia-north-africa",
        birthYear: -1303,
        deathYear: -1213,
        blurb: "Signed the Egyptian–Hittite Kadesh peace treaty while Wu Ding ruled Anyang.",
      },
      {
        name: "Hattusili III",
        role: "Hittite Great King",
        place: "Hattusa, Anatolia",
        region: "west-asia-north-africa",
        birthYear: -1285,
        deathYear: -1237,
        blurb:
          "Maintained clay-tablet diplomatic archives in Anatolia contemporary with Shang oracle bones.",
      },
    ],
    entities: [
      {
        slug: "fu-hao-shang-general",
        qid: "Q270018",
        wpTitle: "Fu Hao",
        kind: "person",
        facet: "rulers",
        name: "Lady Fu Hao",
        subtitle: "Shang military commander and priestess",
        dateLabel: "fl. c. 1200 BCE",
        shortBlurb:
          "Led Shang forces against Tu-fang, Qiang, and Ba rivals and managed her own estate on the frontier.",
        longBlurb:
          "More than two hundred oracle bone inscriptions record King Wu Ding's divinations over Fu Hao's battles, harvests, and personal health.",
        coords: [114.319, 36.123],
        facts: [["Troops led", "Up to 13,000 in Qiang campaigns"]],
        relatedSlugs: ["oracle-bone-script", "tomb-of-fu-hao"],
      },
      {
        slug: "oracle-bone-script",
        qid: "Q283127",
        wpTitle: "Oracle bone",
        kind: "artifact",
        facet: "voices",
        name: "Yinxu Oracle Bones (Jiaguwen)",
        subtitle: "Earliest attested Chinese corpus",
        dateLabel: "c. 1250–1046 BCE",
        shortBlurb:
          "Turtle plastrons and ox scapulae recording daily royal anxieties, weather, eclipses, and harvests.",
        longBlurb:
          "Diviners recorded date stems, questioner names, cracks, and post-hoc outcomes—confirming solar and lunar eclipse cycles.",
        coords: [114.319, 36.123],
        facts: [["Surviving fragments", "~150,000 excavated"]],
        relatedSlugs: ["fu-hao-shang-general", "tomb-of-fu-hao"],
      },
      {
        slug: "tomb-of-fu-hao",
        qid: "Q6112269",
        wpTitle: "Tomb of Fu Hao",
        kind: "artifact",
        facet: "craft",
        name: "Tomb 5 of Fu Hao",
        subtitle: "Unlooted Late Shang royal shaft grave",
        dateLabel: "c. 1200 BCE",
        shortBlurb:
          "Contained 468 bronzes, 755 jades, bone hairpins, and nearly 7,000 cowrie shells beneath a ritual hall.",
        longBlurb:
          "Two massive bronze tripods weighing over 100 kilograms bore Fu Hao's posthumous temple title 'Si Mu Xin.'",
        coords: [114.319, 36.123],
        facts: [["Excavated", "1976 by Zheng Zhenxiang"]],
        relatedSlugs: ["fu-hao-shang-general", "oracle-bone-script"],
      },
    ],
  },
  {
    slug: "bmac-gonur-oxus-2000bce",
    kind: "place",
    title: "Gonur Depe & Oxus Oasis: Bronze Age Citadels & Tin Roads (2000 BCE)",
    subtitle:
      "Fortified Murghab delta towns, lapis lazuli seals, and tin caravans linking Central Asia to Elam and the Indus",
    eraLabel: "Central Asian Bronze Age · 2300–1700 BCE",
    focalYear: -2000,
    yearSpan: [-2300, -1700],
    region: "central-asia-steppe",
    coords: [62.04, 38.21],
    zoom: 4.3,
    primaryQid: "Q1054850",
    wpTitle: "Bactria–Margiana Archaeological Complex",
    headline:
      "In the Karakum desert's Murghab delta, mudbrick citadels at Gonur Depe bridged northern steppe pastoralists, Iranian plateaus, and Harappan Shortughai.",
    paragraphs: [
      "Before Silk Road camel caravans, Bronze Age farmers engineered irrigation canals along the Murghab and Amu Darya (Oxus) deltas to raise fortified mudbrick towns across Bactria and Margiana. At Gonur Depe in southern Turkmenistan, thick rectangular walls enclosed ritual fire-and-libation hearths, bronze metallurgy workshops, and royal graves packed with silver vessels and stone staffs.",
      "Because tin for bronze alloys was scarce in Mesopotamia and western Iran, Central Asian mines in Tajikistan and Uzbekistan supplied vital tin bronze alongside Badakhshan lapis lazuli. Excavations at Gonur Depe turned up Elamite cylinder seals, an etched Harappan carnelian bead, and steppe-style chariot horse burials—revealing a crossroads linking three continents two millennia before the Han Silk Road.",
    ],
    watchFor: [
      "Gonur Depe graves combined Bactrian silver goblets with Indus ivory combs and Elamite stone seals.",
      "Central Asian tin mines fed Bronze Age foundries from Mesopotamia to the Aegean.",
    ],
    arcs: [
      {
        id: "arc-m4-gonur-indus-2000bce",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Gonur Depe (Murghab)", [62.04, 38.21]],
        to: ["Dholavira & Indus", [70.214, 23.889]],
        label: "Oxus–Indus Lapis & Carnelian Corridor",
        summary:
          "Harappan outposts at Shortughai exchanged lapis lazuli, tin, and etched carnelian with Bactria–Margiana oases.",
        dossierSlug: "dholavira-lothal-indus-2200bce",
      },
      {
        id: "arc-m4-gonur-elam-2000bce",
        kind: "trade",
        lenses: ["routes", "peoples"],
        from: ["Gonur Depe", [62.04, 38.21]],
        to: ["Ur & Susa", [46.105, 30.962]],
        label: "Central Asian Tin & Lapis to Mesopotamia",
        summary:
          "Overland caravans brought Badakhshan lapis and Oxus tin southwest toward Elam and Sumerian temples.",
        dossierSlug: "uruk-indus-2100bce",
      },
    ],
    beacons: [
      {
        id: "b-bmac-gonur-2000bce",
        title: "Gonur Depe & Oxus Bronze Civilization",
        placeLabel: "Murghab Delta, Turkmenistan",
        hook: "Desert oasis citadels bridging Eurasian steppe horsemen, Iranian Elam, and Indus traders.",
        lenses: ["routes", "craft", "peoples"],
      },
    ],
    rulers: [],
    contemporaries: [
      {
        name: "Shulgi of Ur",
        role: "King of Ur III",
        place: "Ur, Mesopotamia",
        region: "west-asia-north-africa",
        birthYear: -2110,
        deathYear: -2047,
        blurb: "Standardized Sumerian weights and roads while Oxus tin caravans crossed Iran.",
      },
      {
        name: "Mentuhotep II",
        role: "Pharaoh of Middle Kingdom Egypt",
        place: "Thebes",
        region: "west-asia-north-africa",
        birthYear: -2080,
        deathYear: -2010,
        blurb: "Reunified Egypt during the peak century of Gonur Depe's urban construction.",
      },
    ],
    entities: [
      {
        slug: "gonur-depe-citadel",
        qid: "Q3110595",
        wpTitle: "Gonur Depe",
        kind: "artifact",
        facet: "craft",
        name: "Gonur Depe Oasis Citadel",
        subtitle: "Capital of Bronze Age Margiana",
        dateLabel: "c. 2200–1700 BCE",
        shortBlurb:
          "Monumental mudbrick palace-temple complex featuring water basins, ritual hearths, and royal necropolis tombs.",
        longBlurb:
          "Excavated by Viktor Sarianidi, Gonur Depe revealed intact chariot burials, mosaic wall inlays, and imported seals from across Eurasia.",
        coords: [62.04, 38.21],
        facts: [["Area", "~55 hectares in the Murghab delta"]],
        relatedSlugs: ["shortughai-oxus-outpost", "viktor-sarianidi"],
      },
      {
        slug: "shortughai-oxus-outpost",
        qid: "Q1550221",
        wpTitle: "Shortugai",
        kind: "artifact",
        facet: "exchange",
        name: "Shortughai Harappan Trading Post",
        subtitle: "Indus outpost on the Amu Darya",
        dateLabel: "c. 2200–1800 BCE",
        shortBlurb:
          "Northernmost Indus site beside Kokcha River lapis mines, complete with Harappan bricks, weights, and rhino seals.",
        longBlurb:
          "Positioned high in northeastern Afghanistan, Shortughai linked Badakhshan lapis lazuli and tin directly to Gujarat and Sindh.",
        coords: [69.517, 37.317],
        facts: [["Trade goods", "Lapis lazuli, tin, etched carnelian"]],
        relatedSlugs: ["gonur-depe-citadel", "viktor-sarianidi"],
      },
      {
        slug: "viktor-sarianidi",
        qid: "Q563640",
        wpTitle: "Viktor Sarianidi",
        kind: "person",
        facet: "craft",
        name: "Viktor Sarianidi",
        subtitle: "Archaeologist of the Oxus Civilization",
        dateLabel: "1929–2013 CE",
        shortBlurb:
          "Identified and excavated the Bactria–Margiana Archaeological Complex across northern Afghanistan and Turkmenistan.",
        longBlurb:
          "Sarianidi's excavations at Tillya Tepe and Gonur Depe uncovered previously unknown Central Asian Bronze Age cities.",
        coords: [62.04, 38.21],
        facts: [["Key site", "Gonur Depe (discovered 1972)"]],
        relatedSlugs: ["gonur-depe-citadel", "shortughai-oxus-outpost"],
      },
    ],
  },
  {
    slug: "petra-nabataean-babatha-50",
    kind: "place",
    title: "Petra & Babatha's Archive: Desert Cisterns & Women's Law (50 CE)",
    subtitle:
      "Nabataean terracotta flash-flood plumbing and thirty-five Dead Sea legal papyri carried by a Jewish woman landowner",
    eraLabel: "Nabataean & Roman Arabia · 100 BCE–135 CE",
    focalYear: 50,
    yearSpan: [-100, 135],
    region: "west-asia-north-africa",
    coords: [35.44, 30.329],
    zoom: 4.5,
    primaryQid: "Q5788",
    wpTitle: "Petra",
    headline:
      "Nabataean engineers turned desert canyons receiving 100 millimeters of annual rain into terraced gardens, while Babatha's leather pouch preserved women's property litigation across two empires.",
    paragraphs: [
      "Carved into rose-red sandstone canyons along the incense corridor from Dhofar to Gaza, Petra thrived in hyper-arid southern Jordan because Nabataean builders mastered hydraulic capture. Check-dams across wadi gorges slowed violent winter flash floods, channeling silt-free water through pressurized ceramic pipes into rock-cut cisterns capable of sustaining twenty thousand residents and lush ceremonial fountains.",
      "On the shores of the Dead Sea just decades after Rome annexed the Nabataean kingdom in 106 CE, a Jewish woman named Babatha hid thirty-five Greek, Aramaic, and Nabataean legal papyri wrapped in a leather pouch inside a cave during the Bar Kokhba revolt. Her marriage contracts, date-palm orchard deeds, loan receipts, and court petitions against her orphaned son's guardians give an intimate ground-level view of women's property rights across Nabataean and Roman law.",
    ],
    watchFor: [
      "Pressurized Nabataean terracotta pipelines used stepped sockets and plaster joints to carry spring water across kilometers without bursting.",
      "Babatha's archive shows Nabataean Aramaic scribes and Roman provincial courts operating side by side for decades.",
    ],
    arcs: [
      {
        id: "arc-m4-petra-aksum-50",
        kind: "trade",
        lenses: ["routes", "craft"],
        from: ["Dhofar & Red Sea Ports", [54.09, 17.02]],
        to: ["Petra & Gaza", [35.44, 30.329]],
        label: "Frankincense & Myrrh Caravan Corridor",
        summary:
          "Camel caravans carried South Arabian incense past Nabataean cistern stations to Mediterranean ports.",
        dossierSlug: "aksum-red-sea-350",
      },
      {
        id: "arc-m4-petra-rome-50",
        kind: "trade",
        lenses: ["routes", "voices"],
        from: ["Petra", [35.44, 30.329]],
        to: ["Alexandria & Rome", [12.483, 41.893]],
        label: "Incense Wealth Meets Roman Arabia",
        summary:
          "Roman annexation in 106 CE redirected Petra's trade toward Bosra while Babatha litigated in Roman-Nabataean courts.",
        dossierSlug: "rome-kushan-han-150",
      },
    ],
    beacons: [
      {
        id: "b-petra-babatha-50",
        title: "Petra Hydraulics & Babatha's Papyri",
        placeLabel: "Petra & Dead Sea, Jordan",
        hook: "Sandstone flash-flood engineering paired with a woman's thirty-five surviving legal papyri.",
        lenses: ["craft", "voices", "routes"],
      },
    ],
    rulers: [
      {
        id: "r-petra-aretas",
        name: "Aretas IV Philopatris",
        role: "King of Nabataea",
        reignLabel: "r. 9 BCE–40 CE",
        startYear: -9,
        endYear: 40,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Oversaw Petra's greatest monumental building phase, including the Treasury (Al-Khazneh) and civic colonnades.",
      },
      {
        id: "r-petra-rabbel",
        name: "Rabbel II Soter",
        role: "Last King of Nabataea",
        reignLabel: "r. 70–106 CE",
        startYear: 70,
        endYear: 106,
        parentIds: ["r-petra-aretas"],
        edgeKind: "predecessor",
        blurb:
          "Shifted royal administration north to Bosra before Rome peacefully annexed Nabataea as Arabia Petraea.",
      },
    ],
    contemporaries: [
      {
        name: "Pliny the Elder",
        role: "Roman Naturalist & Author",
        place: "Misenum & Rome",
        region: "europe",
        birthYear: 23,
        deathYear: 79,
        blurb:
          "Cataloged Arabian frankincense caravans and Indian Ocean monsoons during Petra's zenith.",
      },
      {
        name: "Ban Zhao",
        role: "Han Historian & Scholar",
        place: "Luoyang, Han China",
        region: "east-asia",
        birthYear: 45,
        deathYear: 117,
        blurb: "Completed the Book of Han while Babatha grew up near the Dead Sea.",
      },
    ],
    entities: [
      {
        slug: "nabataean-kingdom",
        qid: "Q11029653",
        wpTitle: "Nabataean Kingdom",
        kind: "event",
        facet: "exchange",
        name: "Nabataean Kingdom",
        subtitle: "Caravan federation from Sinai to Hegra",
        dateLabel: "c. 300 BCE–106 CE",
        shortBlurb:
          "Controlled desert water holes and frankincense routes between Arabia, Egypt, and the Levant.",
        longBlurb:
          "Nabataean pottery—egg-thin painted terracotta cups—and Aramaic script ancestral to Arabic spread across caravan stations.",
        coords: [35.44, 30.329],
        facts: [["Capital", "Petra (Raqmu)"]],
        relatedSlugs: ["incense-trade-route", "babatha-archive"],
      },
      {
        slug: "incense-trade-route",
        qid: "Q754999",
        wpTitle: "Incense trade route",
        kind: "event",
        facet: "exchange",
        name: "Arabian Incense Trade Route",
        subtitle: "Frankincense & myrrh caravan artery",
        dateLabel: "c. 700 BCE–200 CE",
        shortBlurb:
          "Over sixty camel stages from Dhofar and Saba carried aromatic resins to Petra, Gaza, and Mediterranean temples.",
        longBlurb:
          "Toll taxes at caravanserais turned oasis towns like Hegra and Avdat into stone architectural hubs.",
        coords: [36.5, 28.0],
        facts: [["Staples", "Boswellia frankincense, myrrh, spices"]],
        relatedSlugs: ["nabataean-kingdom", "babatha-archive"],
      },
      {
        slug: "babatha-archive",
        qid: "Q446642",
        wpTitle: "Babatha archive",
        kind: "artifact",
        facet: "voices",
        name: "The Babatha Legal Archive",
        subtitle: "Thirty-five Dead Sea leather-pouch papyri",
        dateLabel: "94–132 CE",
        shortBlurb:
          "Personal deeds, marriage contracts, and guardianship lawsuits carried by a Jewish orchard owner.",
        longBlurb:
          "Written in Nabataean, Aramaic, and Greek, the archive reveals how ordinary provincial women navigated overlapping legal traditions.",
        coords: [35.33, 31.43],
        facts: [["Discovered", "Cave of Letters, 1960–1961"]],
        relatedSlugs: ["nabataean-kingdom", "incense-trade-route"],
      },
    ],
  },
  {
    slug: "haudenosaunee-great-law-1450",
    kind: "place",
    title: "Haudenosaunee Confederacy: Great Law of Peace & Clan Mothers (1450 CE)",
    subtitle:
      "Five Nations burying weapons beneath the White Pine, wampum diplomacy, and Jigonsaseh's constitutional consensus",
    eraLabel: "Great Law of Peace · c. 1450–1776 CE",
    focalYear: 1450,
    yearSpan: [1400, 1750],
    region: "americas",
    coords: [-76.1, 43.0],
    zoom: 4.3,
    primaryQid: "Q68518",
    wpTitle: "Haudenosaunee",
    headline:
      "Across the Finger Lakes, the Peacemaker, Hiawatha, and Clan Mother Jigonhsasee forged a federal constitution binding Five Nations through wampum belts and women's veto power.",
    paragraphs: [
      "Ending generations of blood feuds among the Mohawk, Oneida, Onondaga, Cayuga, and Seneca, the Kaianerehkowa (Great Law of Peace) established a federal Grand Council of fifty sachems beneath the symbolic White Pine at Onondaga. Decisions passed sequentially between Elder Brothers, Younger Brothers, and Onondaga Firekeepers until unanimous consensus emerged—recorded on woven quahog and whelk shell wampum belts.",
      "Central to this constitutional balance was Jigonhsasee, the Seneca peace-builder remembered as the Mother of Nations. Under the Great Law, Clan Mothers nominated every federal chief and retained authority to depose leaders who failed the seventh-generation rule, while later Haudenosaunee diplomat Canassatego famously urged British colonists in 1744 to study Iroquois federal union.",
    ],
    watchFor: [
      "Clan Mothers held land stewardship and could recall sachems after three formal warnings.",
      "A mid-fifteenth-century solar eclipse recalled in Seneca oral tradition anchors one widely discussed dating of the Confederacy's founding.",
    ],
    arcs: [
      {
        id: "arc-m4-haudenosaunee-cherokee",
        kind: "diplomacy",
        lenses: ["peoples", "voices"],
        from: ["Onondaga (Haudenosaunee)", [-76.1, 43.0]],
        to: ["Cherokee Towns (Appalachia)", [-83.5, 35.5]],
        label: "Eastern Woodlands Councils & Federal Diplomacy",
        summary:
          "Iroquois wampum diplomacy and later Cherokee bilingual constitutionalism reshaped North American governance.",
        dossierSlug: "tahlequah-cherokee-press-1828",
      },
    ],
    beacons: [
      {
        id: "b-haudenosaunee-1450",
        title: "Haudenosaunee Great Law of Peace",
        placeLabel: "Onondaga, New York",
        hook: "Federal council consensus, wampum belts, and Clan Mothers' constitutional power.",
        lenses: ["peoples", "beliefs", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-iroq-jigonhsasee",
        name: "Jigonhsasee (Mother of Nations)",
        role: "Co-Founder of the Great Law & First Clan Mother",
        reignLabel: "fl. c. 1450 CE",
        startYear: 1410,
        endYear: 1470,
        parentIds: [],
        edgeKind: "predecessor",
        qid: "Q6192361",
        highlight: true,
        blurb:
          "Transformed her longhouse on the neutral crossroads into a peace sanctuary and secured Clan Mothers' authority to appoint and remove chiefs.",
      },
      {
        id: "r-iroq-hiawatha",
        name: "Hiawatha (Ayonwatha)",
        role: "Onondaga / Mohawk Orator & Lawgiver",
        reignLabel: "fl. c. 1450 CE",
        startYear: 1410,
        endYear: 1475,
        parentIds: ["r-iroq-jigonhsasee"],
        edgeKind: "predecessor",
        qid: "Q44853",
        blurb:
          "Created the Condolence Ceremony and wampum strings alongside the Peacemaker to unite the Five Nations.",
      },
    ],
    contemporaries: [
      {
        name: "Pachacuti",
        role: "Sapa Inca of Cusco",
        place: "Cusco, Andes",
        region: "americas",
        birthYear: 1418,
        deathYear: 1471,
        blurb:
          "Rebuilt Cusco and Machu Picchu as the Haudenosaunee Confederacy organized in eastern North America.",
      },
      {
        name: "Nezahualcoyotl",
        role: "Poet-King of Texcoco",
        place: "Valley of Mexico",
        region: "americas",
        birthYear: 1402,
        deathYear: 1472,
        blurb:
          "Codified Texcocan Triple Alliance law codes contemporary with the Great Law of Peace.",
      },
    ],
    entities: [
      {
        slug: "great-law-of-peace",
        qid: "Q2723596",
        wpTitle: "Great Law of Peace",
        kind: "work",
        facet: "rulers",
        name: "Kaianerehkowa (Great Law of Peace)",
        subtitle: "Oral federal constitution of the Five Nations",
        dateLabel: "c. 1450 CE",
        shortBlurb:
          "117-article oral constitution establishing bicameral council deliberation, consensus rules, and Clan Mother oversight.",
        longBlurb:
          "Transmitted by wampum-keepers and transcribed in Mohawk and English in the nineteenth century, it influenced early American debates on federalism.",
        coords: [-76.1, 43.0],
        facts: [["Nations", "Mohawk, Oneida, Onondaga, Cayuga, Seneca (later Tuscarora)"]],
        relatedSlugs: ["hiawatha-lawgiver", "jigonhsasee-peace"],
      },
      {
        slug: "hiawatha-lawgiver",
        qid: "Q44853",
        wpTitle: "Hiawatha",
        kind: "person",
        facet: "voices",
        name: "Hiawatha (Ayonwatha)",
        subtitle: "Co-architect of Haudenosaunee union",
        dateLabel: "fl. c. 1450 CE",
        shortBlurb:
          "Overcame grief over his slain daughters through shell wampum consolation and carried the Peacemaker's message across five nations.",
        longBlurb:
          "Distinct from Longfellow's nineteenth-century poem, the historical Ayonwatha forged diplomatic protocol across Iroquoian councils.",
        coords: [-76.1, 43.0],
        facts: [["Legacy", "Condolence Ceremony & Wampum Belt protocol"]],
        relatedSlugs: ["great-law-of-peace", "jigonhsasee-peace"],
      },
      {
        slug: "jigonhsasee-peace",
        qid: "Q6192361",
        wpTitle: "Jigonhsasee",
        kind: "person",
        facet: "daily-life",
        name: "Jigonhsasee (Mother of Nations)",
        subtitle: "Seneca peace broker & constitutional founder",
        dateLabel: "fl. c. 1450 CE",
        shortBlurb:
          "First to embrace the Great Law, anchoring Clan Mothers' power to nominate and depose Confederacy sachems.",
        longBlurb:
          "Her Ganondagan diplomatic house served warriors from warring bands with food on condition they lay down weapons.",
        coords: [-77.41, 42.96],
        facts: [["Tradition", "Mother of Nations, Seneca Nation"]],
        relatedSlugs: ["great-law-of-peace", "hiawatha-lawgiver"],
      },
    ],
  },
  {
    slug: "iceland-althing-sagas-1000",
    kind: "place",
    title: "Icelandic Althing & Sagas: North Atlantic Law Rock & Prose (1000 CE)",
    subtitle:
      "Open-air Thingvellir assemblies, peaceful arbitration over faith, and vernacular sagas of women Atlantic voyagers",
    eraLabel: "Icelandic Commonwealth · 930–1262 CE",
    focalYear: 1000,
    yearSpan: [930, 1262],
    region: "europe",
    coords: [-21.12, 64.256],
    zoom: 4.3,
    primaryQid: "Q131279",
    wpTitle: "Althing",
    headline:
      "At Thingvellir's volcanic rift in 1000 CE, pagan and Christian Icelanders hired one law-speaker to prevent civil war—preserving their world in vernacular prose sagas.",
    paragraphs: [
      "Founded around 930 CE in a basalt rift valley east of Reykjavik, the Althing gathered farmers, chieftains (goðar), traders, and poets each June around the Law Rock (Lögberg). Without a standing monarch or royal army, the Icelandic Commonwealth enforced fines and outlawry verdicts through reciprocal household alliances codified by an elected Lawspeaker memorizing a third of the law code each summer.",
      "When religious conflict threatened bloodshed in 999–1000 CE, both Christian and pagan factions agreed to abide by pagan Lawspeaker Thorgeir Ljósvetningagoði's verdict after he meditated beneath a cloak for a day and a night: public law would unify under baptism while private household practices remained untouched. Within two centuries, literate Icelanders wrote down Ari Thorgilsson's Íslendingabók and the Vinland Sagas chronicling Gudrid Thorbjarnardóttir's voyages between Greenland, North America, and Rome.",
    ],
    watchFor: [
      "The Vinland Sagas (Grænlendinga saga and Saga of Erik the Red) preserve contemporary European accounts of L'Anse aux Meadows voyages.",
      "Thorgeir's 1000 CE compromise separated public legal unity from quiet domestic toleration to avert factional war.",
    ],
    arcs: [
      {
        id: "arc-m4-iceland-novgorod",
        kind: "migration",
        lenses: ["routes", "peoples"],
        from: ["Thingvellir (Iceland)", [-21.12, 64.256]],
        to: ["Volga & Kiev Routes", [30.52, 50.45]],
        label: "North Atlantic to Eastern River Trade",
        summary:
          "Norse mariners linked Icelandic wool and walrus ivory east across Novgorod to Byzantine and Samanid silver markets.",
        dossierSlug: "volga-bulgar-silver-920",
      },
      {
        id: "arc-m4-iceland-vinland",
        kind: "migration",
        lenses: ["routes", "voices"],
        from: ["Iceland & Greenland", [-21.12, 64.256]],
        to: ["L'Anse aux Meadows (Vinland)", [-55.53, 51.6]],
        label: "North Atlantic Vinland Voyages",
        summary:
          "Gudrid Thorbjarnardóttir and Leif Erikson crossed Davis Strait around 1000 CE—remembered in two vernacular sagas.",
      },
    ],
    beacons: [
      {
        id: "b-iceland-althing-1000",
        title: "Icelandic Althing & Sagas (1000 CE)",
        placeLabel: "Thingvellir, Iceland",
        hook: "A kingless North Atlantic assembly that arbitrated peace in 1000 CE and wrote Europe's richest vernacular sagas.",
        lenses: ["peoples", "beliefs", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        id: "r-ice-thorgeir",
        name: "Thorgeir Ljósvetningagoði",
        role: "Lawspeaker of the Althing",
        reignLabel: "Lawspeaker 985–1001 CE",
        startYear: 985,
        endYear: 1001,
        parentIds: [],
        edgeKind: "predecessor",
        highlight: true,
        blurb:
          "Delivered the 1000 CE Law Rock arbitration preventing religious civil war across Iceland.",
      },
      {
        id: "r-ice-ari",
        name: "Ari Thorgilsson",
        role: "Chronicler & Priest (Íslendingabók)",
        reignLabel: "1067–1148 CE",
        startYear: 1067,
        endYear: 1148,
        parentIds: ["r-ice-thorgeir"],
        edgeKind: "predecessor",
        qid: "Q183362",
        blurb:
          "Wrote the Book of Icelanders in vernacular Old Norse around 1122 using eyewitness informants.",
      },
    ],
    contemporaries: [
      {
        name: "Al-Biruni",
        role: "Astronomer & Historian",
        place: "Khwarazm & Ghazna",
        region: "central-asia-steppe",
        birthYear: 973,
        deathYear: 1048,
        blurb:
          "Measured Earth's radius in Punjab while Icelandic sagas recorded the 1000 CE Althing.",
      },
      {
        name: "Murasaki Shikibu",
        role: "Novelist & Court Diarist",
        place: "Heian-kyō (Kyoto)",
        region: "east-asia",
        birthYear: 973,
        deathYear: 1014,
        blurb:
          "Authored The Tale of Genji in vernacular Japanese at the exact moment Icelanders met at Thingvellir.",
      },
    ],
    entities: [
      {
        slug: "islendingabok-iceland",
        qid: "Q183362",
        wpTitle: "Íslendingabók",
        kind: "work",
        facet: "voices",
        name: "Íslendingabók (Book of Icelanders)",
        subtitle: "Earliest vernacular Icelandic history",
        dateLabel: "c. 1122 CE",
        shortBlurb:
          "Ari Thorgilsson's concise chronicle of Iceland's settlement, 930 Althing law code, Greenland colony, and 1000 CE arbitration.",
        longBlurb:
          "Notable for naming female and scholarly informants and dating events precisely by winter counts and Lawspeaker terms.",
        coords: [-21.12, 64.256],
        facts: [["Author", "Ari Thorgilsson (c. 1122 CE)"]],
        relatedSlugs: ["vinland-sagas", "christianization-of-iceland"],
      },
      {
        slug: "vinland-sagas",
        qid: "Q950587",
        wpTitle: "Vinland sagas",
        kind: "work",
        facet: "daily-life",
        name: "The Vinland Sagas",
        subtitle: "Grænlendinga saga & Erik the Red's Saga",
        dateLabel: "Events c. 1000 CE (MS 13th–14th c.)",
        shortBlurb:
          "Narrate Norse and Indigenous Beothuk/Thule encounters in Newfoundland alongside Gudrid Thorbjarnardóttir's Atlantic travels.",
        longBlurb:
          "Archaeological discovery of iron nails and butternut shells at L'Anse aux Meadows confirmed the sagas' North American landing.",
        coords: [-55.53, 51.6],
        facts: [["Key figure", "Gudrid Thorbjarnardóttir"]],
        relatedSlugs: ["islendingabok-iceland", "christianization-of-iceland"],
      },
      {
        slug: "christianization-of-iceland",
        qid: "Q2965816",
        wpTitle: "Christianization of Iceland",
        kind: "event",
        facet: "beliefs",
        name: "The 1000 CE Thingvellir Compromise",
        subtitle: "Arbitrated conversion at the Althing",
        dateLabel: "999–1000 CE",
        shortBlurb:
          "Settled religious polarization by arbitration rather than battle, permitting private household rites during transition.",
        longBlurb:
          "Recorded in Íslendingabók, the decision became a foundational touchstone of Icelandic legal memory.",
        coords: [-21.12, 64.256],
        facts: [["Arbiter", "Thorgeir Ljósvetningagoði"]],
        relatedSlugs: ["islendingabok-iceland", "vinland-sagas"],
      },
    ],
  },
];

export const M4_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "igbo-ukwu-nri-bronzes-850": {
    "djenne-jeno-niger-delta-1050":
      "Compare Igbo-Ukwu's non-palace bronze shrines with Jenne-Jeno's urban craft guilds on the Middle Niger.",
    "ile-ife-oyo-yoruba-1300":
      "Follow West African lost-wax bronze mastery forward from ninth-century Igbo-Ukwu to Ile-Ife.",
  },
  "budj-bim-eel-aquaculture-1500bce": {
    "polynesia-wayfinding-900":
      "Pair Gunditjmara basalt aquaculture engineering with Oceanic environmental and navigational literacy.",
  },
  "dholavira-lothal-indus-2200bce": {
    "uruk-indus-2100bce":
      "Follow Lothal carnelian beads and Harappan stone weights directly into Gulf and Sumerian ports.",
    "dilmun-magan-gulf-2100bce":
      "Cross from Khutch's rainwater tanks to Dilmun's Persian Gulf copper-and-carnelian entrepôts.",
  },
  "anyang-yinxu-fu-hao-1200bce": {
    "zhou-iron-chariots-650bce":
      "Trace how Shang oracle script and piece-mold bronze foundries carried forward into Zhou courts.",
  },
  "bmac-gonur-oxus-2000bce": {
    "dholavira-lothal-indus-2200bce":
      "Connect Murghab oasis citadels and Shortughai lapis mines directly to Harappan bead makers.",
    "uruk-indus-2100bce":
      "Trace Central Asian tin and Badakhshan lapis southwest into Sumerian and Elamite workshops.",
  },
  "petra-nabataean-babatha-50": {
    "aksum-red-sea-350":
      "Follow incense caravans north from Red Sea ports through Petra's sandstone cisterns.",
    "rome-kushan-han-150":
      "See how Roman provincial law overlapped Nabataean contracts inside Babatha's leather pouch.",
  },
  "haudenosaunee-great-law-1450": {
    "tahlequah-cherokee-press-1828":
      "Compare Haudenosaunee wampum constitutionalism with nineteenth-century Cherokee bilingual print law.",
  },
  "iceland-althing-sagas-1000": {
    "volga-bulgar-silver-920":
      "Follow Norse river-and-sea mariners linking the North Atlantic to Baltic and Volga silver dirhams.",
  },
};

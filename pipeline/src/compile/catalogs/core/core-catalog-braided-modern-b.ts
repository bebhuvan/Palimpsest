import { CORE_ARCHIVAL_TABLES } from "./core-catalog-tables.ts";
import type { CoreDossierSpec } from "./core-catalog-types.ts";

/** 15 nineteenth & twentieth-century science, maverick, and solidarity braided dossiers. */
export const BRAIDED_MODERN_B_SPECS: readonly CoreDossierSpec[] = [
  {
    slug: "tahlequah-cherokee-press-1828",
    kind: "place",
    title: "Tahlequah & New Echota: Sequoyah's Cherokee Syllabary & Press (1828 CE)",
    subtitle:
      "How a silversmith who spoke zero English invented 85 syllable glyphs, birthing a bilingual newspaper within five years",
    eraLabel: "Indigenous Literacy & Resilience · 1821–1860 CE",
    focalYear: 1828,
    yearSpan: [1809, 1860],
    region: "americas",
    coords: [-94.97, 35.92],
    zoom: 4.5,
    primaryQid: "Q1070337",
    wpTitle: "Cherokee Phoenix",
    headline:
      "Working twelve quiet years in a Georgia-Arkansas blacksmith shop, Sequoyah created 85 spoken syllable signs that propelled Cherokee literacy past surrounding settlers overnight.",
    paragraphs: [
      "Convinced written 'talking leaves' shouldn't stay an outsider monopoly, Cherokee silversmith and veteran Sequoyah studied spoken language entirely by ear—unable to speak, read, or write English—until isolating every Cherokee consonant-vowel syllable into an eighty-five-character syllabary approved by tribal council in 1821. With daughter Ayokeh serving as child demonstrator before skeptical elders, adults learned to read letters in days rather than years.",
      "Cast into metal type in Boston in 1827, the syllabary powered North America's earliest Indigenous bilingual newspaper—the Cherokee Phoenix, launched at New Echota on February 21, 1828, under young editor Elias Boudinot. Even after brutal Trail of Tears forced relocation west onto Oklahoma Territory in 1838–1839, surviving families rebuilt presses at Tahlequah, raising boys' and girls' academies outperforming state neighbors.",
    ],
    watchFor: [
      "Notice one person working completely outside Latin schooling built history's fastest mass grassroots literacy wave.",
      "Read Boudinot's bilingual editorial lines pairing Cherokee legal rights straight alongside English news print.",
    ],
    arcs: [
      {
        id: "arc-cherokee-removal-tahlequah",
        kind: "migration",
        lenses: ["shocks", "voices"],
        from: ["New Echota (Georgia)", [-84.91, 34.54]],
        to: ["Tahlequah (Cherokee Capital)", [-94.97, 35.92]],
        label: "Trail of Tears Relocation & Press Rebirth",
        summary:
          "After armed dispossession destroyed New Echota's press in 1835, Cherokee leaders resurrected bilingual print at Tahlequah's Cherokee Advocate.",
      },
      {
        id: "arc-cherokee-boston-typefoundry",
        kind: "craft",
        lenses: ["craft", "routes"],
        from: ["Boston Metal Type Foundries", [-71.06, 42.36]],
        to: ["New Echota Print Shop", [-84.91, 34.54]],
        label: "85-Sign Syllabic Lead Type Casting",
        summary:
          "Missionary printer Samuel Worcester collaborated with Cherokee elders to cast Sequoyah's unique lead symbols for hand presses.",
      },
    ],
    beacons: [
      {
        id: "b-tahlequah-cherokee-press-1828",
        title: "Cherokee Syllabary & Press",
        placeLabel: "New Echota, GA & Tahlequah, OK",
        hook: "How self-taught inventor Sequoyah crafted 85 syllable glyphs that powered America's first Native-language newspaper.",
        lenses: ["voices", "craft", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Sequoyah (George Gist)",
        role: "Inventor of the Cherokee Syllabary",
        reignLabel: "c. 1770–1843 CE",
        startYear: 1809,
        endYear: 1843,
        qid: "Q313595",
        highlight: true,
        blurb:
          "Invented an original native writing system solely by analyzing spoken syllables and later traveled southwest documenting distant Indigenous tongues.",
      },
      {
        name: "Elias Boudinot (Gallegina Uwati)",
        role: "Founding Editor, Cherokee Phoenix",
        reignLabel: "1802–1839 CE",
        startYear: 1826,
        endYear: 1839,
        qid: "Q51754",
        blurb:
          "Launched the bilingual Cherokee-English weekly fighting for Cherokee sovereignty across national US readerships until tragic removal schisms.",
      },
    ],
    contemporaries: [
      {
        name: "King Sejong's Hangul Heirs",
        role: "Korean Phonetic Print Tradition",
        place: "Seoul, Korea",
        region: "east-asia",
        birthYear: 1446,
        deathYear: 1830,
        blurb:
          "Pioneered an equally accessible commoner script four centuries earlier; Sequoyah achieved the feat independently in Georgia.",
      },
      {
        name: "Sokoto Women Educators",
        role: "Sahel Vernacular Ajami Movement",
        place: "Sokoto, Nigeria",
        region: "africa",
        birthYear: 1793,
        deathYear: 1864,
        blurb:
          "Nana Asma'u turned Hausa and Fulfulde spoken women's classrooms into mass literacy networks right during the same 1830s.",
      },
    ],
    entities: [
      {
        slug: "sequoyah-inventor",
        qid: "Q313595",
        wpTitle: "Sequoyah",
        kind: "person",
        facet: "craft",
        name: "Sequoyah (Ssiquoya)",
        subtitle: "Silversmith & autonomous script creator",
        dateLabel: "c. 1770–1843 CE",
        shortBlurb:
          "Mocked by neighbors while scratching symbols onto tree bark for twelve years until perfecting 85 crisp syllabic glyphs.",
        longBlurb:
          "Honored with giant redwood California Sequoia trees' botanical name (now widely credited by historians) and US Congressional medals.",
        facts: [
          ["Test", "Six-year-old daughter Ayokeh read dictated messages accurately"],
          ["Disappearance", "Died around 1843 in Coahuila seeking displaced Cherokee bands"],
        ],
        relatedSlugs: [
          "cherokee-syllabary-script",
          "elias-boudinot-editor",
          "tahlequah-academy-town",
        ],
      },
      {
        slug: "cherokee-syllabary-script",
        qid: "Q26549",
        wpTitle: "Cherokee syllabary",
        kind: "work",
        facet: "voices",
        name: "85-Character Cherokee Syllabary",
        subtitle: "Open-learning phonetic orthography",
        dateLabel: "adopted 1821 CE",
        shortBlurb:
          "Eighty-five crisp glyphs assigning one printed mark cleanly to each spoken Cherokee vowel or consonant-vowel unit.",
        longBlurb:
          "Achieved near-universal adult literacy inside the Cherokee Nation within less than five years of formal adoption.",
        coords: [-94.97, 35.92],
        facts: [
          ["Glyphs", "85 signs reduced down from Sequoyah's original 86"],
          ["Modern Era", "Built directly into Unicode & smartphone keyboards"],
        ],
        relatedSlugs: ["sequoyah-inventor", "elias-boudinot-editor"],
      },
      {
        slug: "elias-boudinot-editor",
        qid: "Q51754",
        wpTitle: "Elias Boudinot (Cherokee)",
        kind: "person",
        facet: "voices",
        name: "Elias Boudinot (Gallegina)",
        subtitle: "Editor of America's first Native newspaper",
        dateLabel: "1802–1839 CE",
        shortBlurb:
          "Printed Cherokee laws, world news, poetry, and treaty defenses across East Coast and European libraries.",
        longBlurb:
          "Later tragically assassinated during bitter post-Treaty of New Echota political factionalism in 1839.",
        coords: [-84.91, 34.54],
        facts: [
          ["Newspaper", "Cherokee Phoenix (Tsalagi Tsulehisanunhi, 1828–1834)"],
          ["Audience", "Circulated in Boston, London, Paris, and Berlin"],
        ],
        relatedSlugs: ["sequoyah-inventor", "tahlequah-academy-town"],
      },
      {
        slug: "tahlequah-academy-town",
        qid: "Q736809",
        wpTitle: "Tahlequah, Oklahoma",
        kind: "event",
        facet: "daily-life",
        name: "Tahlequah Capital & Seminaries",
        subtitle: "Post-removal Cherokee seat of learning",
        dateLabel: "est. 1839 CE",
        shortBlurb:
          "Western Cherokee Nation capital operating the Cherokee Advocate press and public female & male seminaries.",
        longBlurb:
          "Cherokee Female Seminary (1851) taught Latin, trigonometry, and botany to Indigenous women before frontier public high schools existed.",
        coords: [-94.97, 35.92],
        facts: [
          ["Successors", "Northeastern State University rose on Seminary walls"],
          ["Press", "Launched bilingual Cherokee Advocate (1844)"],
        ],
        relatedSlugs: ["cherokee-syllabary-script", "sequoyah-inventor"],
      },
    ],
  },

  {
    slug: "sokoto-asmau-schools-1838",
    kind: "place",
    title: "Sokoto & Yan Taru: Nana Asma'u's Women's Literacy Network (1838 CE)",
    subtitle:
      "How a polyglot Nigerian poet organized traveling rural women teachers carrying Hausa, Arabic, and Fulfulde songs",
    eraLabel: "West African Sahel Scholarship · 1804–1864 CE",
    focalYear: 1838,
    yearSpan: [1804, 1864],
    region: "africa",
    coords: [5.24, 13.06],
    zoom: 4.5,
    primaryQid: "Q1964420",
    wpTitle: "Nana Asmaʼu",
    headline:
      "Inside early nineteenth-century northern Nigeria, poet-stateswoman Nana Asma'u launched the Yan Taru ('Associates') network sending trained women educators straight into rural villages.",
    paragraphs: [
      "Daughter of Islamic scholar-reformer Usman dan Fodio and sister of Caliph Muhammad Bello at Sokoto, Nana Asma'u mastered Arabic, Fulfulde, Hausa, and Tuareg Tamasheq inside a multi-ethnic scholarly household where her mother, grandmother, and co-mothers served as jurists and poets. Refusing to lock knowledge inside male palace chambers while newly unified rural villages needed medicine, conflict resolution, and literacy after wars, Asma'u composed over sixty surviving treatises, elegies, and mnemonic rhymes.",
      "Starting around the 1830s, she established the 'Yan Taru' ('Those Who Gather Together') organization: appointing mature rural leaders called 'jaji' wearing distinctive broad-brimmed straw hats ('malfa') to shepherd groups of secluded or peasant women from remote farms into Sokoto, returning home carrying vernacular Hausa Ajami memorized verse teaching hygiene, women's property laws, grief consolation, and classical history.",
    ],
    watchFor: [
      "Follow how vernacular Hausa written in Ajami script put legal literacy and women's health guides into peasant homes.",
      "Notice how rural jaji teachers carried broad woven malfa hats as living diplomas across the savanna.",
    ],
    arcs: [
      {
        id: "arc-sokoto-yantaru-kano",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Sokoto Hubba Yard", [5.24, 13.06]],
        to: ["Kano & Katsina Villages", [8.52, 12.0]],
        label: "Yan Taru Traveling Women Teachers",
        summary:
          "Over thirty regional 'jaji' leaders escorted village delegations along Hausa roads bringing songs back to isolated compounds.",
      },
      {
        id: "arc-sokoto-gwandu-libraries",
        kind: "letter",
        lenses: ["voices", "craft"],
        from: ["Gwandu & Degel Scribes", [4.65, 12.5]],
        to: ["Sokoto Paper Bureaus", [5.24, 13.06]],
        label: "Tri-Lingual Poetry & Manuscript Correspondence",
        summary:
          "Asma'u swapped Arabic metrical acrostic puzzles and political mourning verses directly with Mauritanian and Bornu scholars.",
      },
    ],
    beacons: [
      {
        id: "b-sokoto-asmau-schools-1838",
        title: "Sokoto & Yan Taru Schools",
        placeLabel: "Sokoto & Kano, Nigeria",
        hook: "Polyglot poet Nana Asma'u's organized women's adult-education movement teaching hygiene, law, and Hausa Ajami.",
        lenses: ["voices", "beliefs", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Usman dan Fodio",
        role: "Scholar-Founder & Father of Female Education",
        reignLabel: "1754–1817 CE",
        startYear: 1804,
        endYear: 1817,
        qid: "Q380452",
        highlight: true,
        blurb:
          "Published sharp pamphlets rebuking male jurists who treated wives like unpaid cooks while denying them education.",
      },
      {
        name: "Nana Asma'u",
        role: "Poet, Translator & Yan Taru Founder",
        reignLabel: "1793–1864 CE",
        startYear: 1817,
        endYear: 1864,
        qid: "Q1964420",
        blurb:
          "Authored 60+ surviving Arabic, Fulfulde, and Hausa works—building a rural women's education movement active today in Nigeria and Niger.",
      },
    ],
    contemporaries: [
      {
        name: "Mary Wollstonecraft's & Sequoyah's Readers",
        role: "Simultaneous Vernacular Literacy Advocates",
        place: "Tahlequah & London",
        region: "americas",
        birthYear: 1770,
        deathYear: 1843,
        blurb:
          "Built popular native/women literacy systems cleanly outside metropolitan European schools during the early 1800s.",
      },
      {
        name: "Hugh Clapperton at Sokoto",
        role: "Scottish Explorer-Guest",
        place: "Sokoto, Nigeria",
        region: "africa",
        birthYear: 1788,
        deathYear: 1827,
        blurb:
          "Received warmly by Asma'u's brother Caliph Muhammad Bello who questioned him keenly on astronomy and ocean steam.",
      },
    ],
    entities: [
      {
        slug: "usman-dan-fodio-degel",
        qid: "Q380452",
        wpTitle: "Usman dan Fodio",
        kind: "person",
        facet: "rulers",
        name: "Shehu Usman dan Fodio",
        subtitle: "Fulani reformer & Sokoto founder",
        dateLabel: "1754–1817 CE",
        shortBlurb:
          "Teacher-jurist who urged husbands to educate wives first in Irshad al-Ikhwan before establishing federal Sokoto emirates.",
        longBlurb:
          "Also wrote extensive practical guides balancing anti-slavery ethics toward freeborn Muslims with agrarian stability across northern Nigeria.",
        coords: [5.24, 13.06],
        facts: [
          ["Tract", "Nur al-Albab demanding female literacy rights"],
          ["Legacy", "Trained daughters Khadija, Maryam, Fatima, and Nana Asma'u"],
        ],
        relatedSlugs: ["yan-taru-educators", "hausa-ajami-script", "kano-dyepits-emirate"],
      },
      {
        slug: "yan-taru-educators",
        qid: "Q118904621",
        wpTitle: "Yan Taru",
        kind: "work",
        facet: "daily-life",
        name: "Yan Taru Traveling Sisterhood",
        subtitle: "Mobile grass-roots women's academy",
        dateLabel: "est. 1830s–present",
        shortBlurb:
          "Decentralized grassroots network training 'jaji' women delegates with straw-hat emblems to guide remote village classrooms.",
        longBlurb:
          "Still functioning visibly across northern Nigerian and Diaspora study gatherings nearly two centuries later.",
        coords: [5.24, 13.06],
        facts: [
          ["Badge", "Malfa woven palm hat symbolizing appointed jaji teacher"],
          ["Curriculum", "Hygiene, childbirth ethics, prophecy lore, property law"],
        ],
        relatedSlugs: ["usman-dan-fodio-degel", "hausa-ajami-script"],
      },
      {
        slug: "hausa-ajami-script",
        qid: "Q56475",
        wpTitle: "Hausa language",
        kind: "work",
        facet: "voices",
        name: "Hausa Ajami Poetic Literature",
        subtitle: "West African Chadic language in Arabic letters",
        dateLabel: "17th c. CE–present",
        shortBlurb:
          "Pre-colonial adapted Arabic orthography making Sahelian contracts, medicine manuals, and women's verse legible to villagers.",
        longBlurb:
          "Over 100 million modern speakers across West Africa rely on Hausa spanning Ajami newspapers to BBC broadcasts.",
        coords: [8.52, 12.0],
        facts: [
          ["Status", "Widely spoken West African Chadic lingua franca"],
          ["Script Dualism", "Long historical Ajami calligraphy alongside Boko Latin"],
        ],
        relatedSlugs: ["yan-taru-educators", "kano-dyepits-emirate"],
      },
      {
        slug: "kano-dyepits-emirate",
        qid: "Q182984",
        wpTitle: "Kano (city)",
        kind: "event",
        facet: "craft",
        name: "Kano Indigo Dyepits & Leather Hub",
        subtitle: "Commercial craft powerhouse of Sokoto",
        dateLabel: "11th c. CE–present",
        shortBlurb:
          "Walled metropolis supplying deep indigo cotton cloth, Moroccan dyed leather goods, and books across the Sahara.",
        longBlurb:
          "Kofar Mata's centuries-old subterranean fermentation dye pits still gloss indigo cotton pounded manually with wood mallets.",
        coords: [8.52, 12.0],
        facts: [
          ["Exports", "'Moroccan' red goatskin leather often tanned & dyed in Kano"],
          ["Guilds", "Kofar Mata communal dyeing wells dating to 1498 CE"],
        ],
        relatedSlugs: ["hausa-ajami-script", "usman-dan-fodio-degel"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Nana Asma'u's Poem Naming Exemplary Scholarly Women Across Islam",
      author: "Nana Asma'u",
      dateline: "Sokoto, c. 1840 CE",
      year: 1840,
      origin: ["Sokoto, Nigeria", [5.24, 13.06]],
      fallbackExcerpt:
        "I have named these pious women for you so that you may imitate their learning and resolute hearts; seek wisdom humbly inside your homes and teach daughters every truth clearly.",
      editorialContext:
        "Written in both Fulfulde and Hausa ('Tawassuli ga Mata'), empowering rural women across Sokoto to claim spiritual and intellectual lineage.",
    },
  },

  {
    slug: "tashkent-bukhara-jadids-1880",
    kind: "place",
    title: "Tashkent, Samarkand & Crimea: Jadid Modernist Schools & Press (1880 CE)",
    subtitle:
      "How Crimean Tatar Ismail Gasprinsky and Turkestani playwrights built open phonics classrooms for boys and girls",
    eraLabel: "Central Asian Jadid Reform · 1883–1924 CE",
    focalYear: 1880,
    yearSpan: [1880, 1925],
    region: "central-asia-steppe",
    coords: [69.24, 41.3],
    zoom: 4.3,
    primaryQid: "Q269",
    wpTitle: "Tashkent",
    headline:
      "Linking Crimea's Tercüman newspapers straight into Tashkent, Bukhara, and Samarkand theater halls, Jadid reformers taught children literacy in 40 days and staged Central Asia's first social plays.",
    paragraphs: [
      "As Tsarist railways bridged Orenburg into Samarkand and Tashkent in the 1880s, young Central Asian and Crimean intellectuals launched 'Usul-i Jadid' ('New Method') phonics classrooms—reforming dusty rote memorization so boys and girls learned reading, arithmetic, geography, and hygiene inside sunlit desks in barely six weeks. Inspired directly by Crimean Tatar editor Ismail Gasprinsky's bilingual Bahçesaray newspaper Tercüman ('The Translator', read from Cairo to Kashgar), Samarkand playwright Mahmudkhoja Behbudi wrote Padarkush ('The Parricide', 1911) to ignite urgent civic debate over poverty and schooling.",
      "Alongside Tashkent educator Abdulla Avloni and Tajik-Uzbek novelist Sadriddin Ayni—who narrowly survived the Bukharan Emir's prison flogging in 1917—Bukharan scholar Abdurauf Fitrat published scorching cross-border dialogues mocking complacent reactionaries while building Tashkent newspapers, girls' teacher colleges, and historical dramas before 1930s Stalinist purges silenced the movement.",
    ],
    watchFor: [
      "Notice one tiny Crimean printing press in Bakhchisaray stitching reform networks across Azerbaijan, Iran, Tatarstan, and Uzbekistan.",
      "Follow how Jadid dramatists used traveling stage theater directly as adult civic education.",
    ],
    arcs: [
      {
        id: "arc-jadid-crimea-tashkent",
        kind: "letter",
        lenses: ["voices", "beliefs"],
        from: ["Bakhchisaray (Tercüman)", [33.86, 44.75]],
        to: ["Tashkent & Samarkand Schools", [69.24, 41.3]],
        label: "Gasprinsky's Tercüman Print & Phonics Route",
        summary:
          "Shared newspapers and New-Method phonetic textbooks moved east by rail uniting Turkic and Persian reformers across Central Asia.",
      },
      {
        id: "arc-jadid-bukhara-istanbul",
        kind: "script",
        lenses: ["voices", "shocks"],
        from: ["Bukhara & Dushanbe", [64.42, 39.77]],
        to: ["Istanbul Young Turk Presses", [28.97, 41.01]],
        label: "Fitrat's Reform Dialogues Across Borders",
        summary:
          "Abdurauf Fitrat studied in Istanbul before printing sharp anti-autocratic debates targeting traditionalist misrule back in Bukhara.",
      },
    ],
    beacons: [
      {
        id: "b-tashkent-bukhara-jadids-1880",
        title: "Central Asian Jadid Movement",
        placeLabel: "Tashkent, Bukhara & Crimea",
        hook: "Grassroots phonics classrooms, girls' schooling, and bold reform theater linking Crimea and Central Asia.",
        lenses: ["voices", "beliefs", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Ismail Gasprinsky",
        role: "Crimean Pioneer of Usul-i Jadid",
        reignLabel: "1851–1914 CE",
        startYear: 1851,
        endYear: 1914,
        qid: "Q335495",
        highlight: true,
        blurb:
          "Founded the 1883 bilingual paper Tercüman and pioneered 40-day phonetic literacy across Muslim Eurasia.",
      },
      {
        name: "Abdurauf Fitrat & Sadriddin Ayni",
        role: "Bukharan Literary Reformers",
        reignLabel: "1878–1954 CE",
        startYear: 1900,
        endYear: 1938,
        qid: "Q317907",
        blurb:
          "Rebuilt Tajik and Uzbek modern prose, compiled cultural anthologies, and founded early teacher training institutes.",
      },
    ],
    contemporaries: [
      {
        name: "Begum Rokeya in Bengal",
        role: "Girls' Education Pioneer",
        place: "Kolkata, India",
        region: "south-asia",
        birthYear: 1880,
        deathYear: 1932,
        blurb:
          "Opened Bengali Muslim girls' schools at the exact moment Gasprinsky's sister Pembe and Jadid women expanded schools in Central Asia.",
      },
      {
        name: "Qasim Amin in Cairo",
        role: "Arab Social & Gender Reformer",
        place: "Cairo, Egypt",
        region: "west-asia-north-africa",
        birthYear: 1863,
        deathYear: 1908,
        blurb:
          "Debated public schooling and women's civic agency in Cairo alongside Istanbul and Tashkent reformers.",
      },
    ],
    entities: [
      {
        slug: "jadid-reform-movement",
        qid: "Q1325236",
        wpTitle: "Jadid",
        kind: "event",
        facet: "beliefs",
        name: "Jadid Educational Reformers",
        subtitle: "40-day phonics, maps & theater",
        dateLabel: "1884–1938 CE",
        shortBlurb:
          "Modernizing Muslim educators introducing science, desks, world globes, girls' literacy, and vernacular newspapers across Central Asia.",
        longBlurb:
          "By 1916 hundreds of community-funded Jadid schools thrived across Tatarstan, Uzbekistan, and Kazakhstan despite conservative hostility.",
        coords: [69.24, 41.3],
        facts: [
          ["Core Slogan", "'Unity in Language, Thought, and Action'"],
          ["Tragedy", "Many surviving Jadid leaders perished in 1937–1938 purges"],
        ],
        relatedSlugs: [
          "ismail-gasprinsky-crimea",
          "abdurauf-fitrat-bukhara",
          "sadriddin-ayni-samarkand",
        ],
      },
      {
        slug: "ismail-gasprinsky-crimea",
        qid: "Q335495",
        wpTitle: "Ismail Gasprinsky",
        kind: "person",
        facet: "voices",
        name: "Ismail Bey Gasprinsky",
        subtitle: "Printer & pedagogue of Bakhchisaray",
        dateLabel: "1851–1914 CE",
        shortBlurb:
          "Crimean Tatar educator whose sister and daughter Shafika edited Alem-i Nisvan ('Women's World'), pioneering Turkic women's press.",
        longBlurb:
          "Nobel Peace Prize nominee praised from Kazan and Samarkand straight to Cairo and Lucknow.",
        coords: [33.86, 44.75],
        facts: [
          ["Press", "Tercüman / Perevodchik (published continuously 1883–1918)"],
          ["Visit", "Established model phonics schools in Samarkand & Bukhara (1893)"],
        ],
        relatedSlugs: ["jadid-reform-movement", "sadriddin-ayni-samarkand"],
      },
      {
        slug: "abdurauf-fitrat-bukhara",
        qid: "Q317907",
        wpTitle: "Abdurauf Fitrat",
        kind: "person",
        facet: "voices",
        name: "Abdurauf Fitrat",
        subtitle: "Bilingual Uzbek-Tajik playwright & scholar",
        dateLabel: "1886–1938 CE",
        shortBlurb:
          "Authored Debate Between a Bukharan Teacher and a European, co-founding modern Central Asian literary criticism and Shashmaqam music preservation.",
        longBlurb:
          "Saved classical Chagatai manuscripts and traditional musical notations before falling victim to Stalin's Great Purge in Tashkent.",
        coords: [64.42, 39.77],
        facts: [
          ["Works", "Debates (Munozara), Tales of an Indian Traveler"],
          ["Legacy", "Preserved Central Asian classical Shashmaqam scores"],
        ],
        relatedSlugs: ["jadid-reform-movement", "sadriddin-ayni-samarkand"],
      },
      {
        slug: "sadriddin-ayni-samarkand",
        qid: "Q558794",
        wpTitle: "Sadriddin Ayni",
        kind: "person",
        facet: "voices",
        name: "Sadriddin Ayni",
        subtitle: "Founding modern Tajik & Uzbek realist writer",
        dateLabel: "1878–1954 CE",
        shortBlurb:
          "Born to poor weavers outside Bukhara, wrote Samarkand memoirs and Odina chronicling ordinary peasants' dignity.",
        longBlurb:
          "Endured 75 lashes in the Bukharan Emir's prison (1917) yet survived to help rescue historical literacy across Tajik and Uzbek letters.",
        coords: [66.96, 39.65],
        facts: [
          ["Masterwork", "Yoddoshtho (Reminiscences) on pre-1917 Bukhara"],
          ["Bilingualism", "Central pioneer of both modern Tajik and Uzbek fiction"],
        ],
        relatedSlugs: ["abdurauf-fitrat-bukhara", "jadid-reform-movement"],
      },
    ],
  },

  {
    slug: "bern-greenwich-standard-time-1884",
    kind: "place",
    title: "Bern & Greenwich: Global Postal Union & Planetary Standard Time (1884 CE)",
    subtitle:
      "How 22 nations signed away border mail chaos at Bern while railroad engineer Sandford Fleming pushed Greenwich time zones across Earth",
    eraLabel: "Global Civic Plumbing · 1874–1900 CE",
    focalYear: 1884,
    yearSpan: [1870, 1914],
    region: "europe",
    coords: [7.45, 46.95],
    zoom: 4.5,
    primaryQid: "Q17495",
    wpTitle: "Universal Postal Union",
    headline:
      "Before 1874, posting a single letter from Europe to Calcutta meant gluing half a dozen bilateral transit fees; after Bern's Postal Treaty and Greenwich's 1884 Meridian Conference, Earth ran on one shared clock and envelope.",
    paragraphs: [
      "Until the mid-nineteenth century, international mail resembled a chaotic toll road: sending one envelope across three borders required separate treaties, incompatible weight units, and different currencies. German Postmaster General Heinrich von Stephan convened twenty-two countries in Bern in 1874—including Egypt, the United States, Ottoman Turkey, and European realms—creating one single unified global postal territory (today's Universal Postal Union) where a single stamp paid delivery straight into any signatory village worldwide.",
      "Ten years later in Washington, delegates from twenty-six countries including Brazil, Japan, Liberia, and Ottoman Turkey debated Scottish-Canadian railway engineer Sandford Fleming's plan to abolish thousands of erratic town noons in favor of twenty-four 15-degree hourly time zones pegged to the Greenwich Prime Meridian. Though France held out for 'Paris Time' at home until 1911 and Brazil's clock debate persisted locally, global steamship schedules, telegraphs, and everyday wristwatches began ticking to one synchronized Earth clock.",
    ],
    watchFor: [
      "Appreciate quiet unsung civic triumphs: unified postage and shared time zones connected families globally without conquering empires.",
      "Follow Sandford Fleming—inventor of cosmic standard time after missing an Irish train due to mismatched 'A.M./P.M.' schedules.",
    ],
    arcs: [
      {
        id: "arc-bern-cairo-yokohama-mail",
        kind: "letter",
        lenses: ["routes", "peoples"],
        from: ["Bern UPU Secretariat", [7.45, 46.95]],
        to: ["Yokohama, Cairo & Buenos Aires", [139.64, 35.44]],
        label: "Single-Stamp Worldwide Postal Territory",
        summary:
          "Meiji Japan joined in 1877 and China followed in 1914—letting emigrants mail money orders and postcards worldwide reliably.",
      },
      {
        id: "arc-greenwich-ottawa-time",
        kind: "science",
        lenses: ["craft", "routes"],
        from: ["Greenwich Observatory (0°)", [0.0, 51.48]],
        to: ["Ottawa & Tokyo Meridian Zones", [-75.7, 45.42]],
        label: "Twenty-Four Global Hourly Time Belts",
        summary:
          "Telegraph lines flashed standardized GMT pulses synchronizing coastal ship chronometers, weather maps, and rail switches.",
      },
    ],
    beacons: [
      {
        id: "b-bern-greenwich-standard-time-1884",
        title: "UPU Mail & Greenwich Time",
        placeLabel: "Bern, Switzerland & Greenwich, UK",
        hook: "How 1874 single-stamp postage and 1884 24-hour time zones quietly wired humanity into one shared schedule.",
        lenses: ["routes", "peoples", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Heinrich von Stephan",
        role: "Architect of Universal Postal Union",
        reignLabel: "1831–1897 CE",
        startYear: 1870,
        endYear: 1897,
        qid: "Q215482",
        highlight: true,
        blurb:
          "German Postmaster General who championed the postcard (1865) and brokered the 1874 Treaty of Bern uniting international letters.",
      },
      {
        name: "Sandford Fleming",
        role: "Advocate of Global Time Zones",
        reignLabel: "1827–1915 CE",
        startYear: 1876,
        endYear: 1915,
        qid: "Q41411",
        blurb:
          "Scottish-born Canadian railway surveyor whose 'Terrestrial Time' papers spurred the 1884 International Meridian Conference.",
      },
    ],
    contemporaries: [
      {
        name: "Maejima Hisoka",
        role: "Founder of Modern Japanese Post",
        place: "Tokyo, Japan",
        region: "east-asia",
        birthYear: 1835,
        deathYear: 1919,
        blurb:
          "Guided Japan's rapid entry into the Universal Postal Union in 1877—East Asia's earliest full member.",
      },
      {
        name: "Luiz Cruls of Brazil",
        role: "Rio Observatory Delegate",
        place: "Rio de Janeiro, Brazil",
        region: "americas",
        birthYear: 1848,
        deathYear: 1908,
        blurb:
          "Represented Brazil carefully inside the 1884 Meridian Conference advocating neutral scientific astronomy norms.",
      },
    ],
    entities: [
      {
        slug: "international-meridian-1884",
        qid: "Q1194993",
        wpTitle: "International Meridian Conference",
        kind: "event",
        facet: "craft",
        name: "1884 International Meridian Conference",
        subtitle: "41 delegates choosing Earth's 0° longitude",
        dateLabel: "October 1884 CE",
        shortBlurb:
          "Washington diplomatic summit adopting Greenwich Observatory as the neutral international Zero Meridian for global sea charts and clocks.",
        longBlurb:
          "Twenty-two countries backed Greenwich, Brazil and France abstained peacefully, and San Domingo voted no—settling maps cleanly.",
        coords: [-77.03, 38.9],
        facts: [
          ["Delegates", "26 independent nations including Liberia, Hawaii, Turkey, Japan"],
          ["Result", "24-hour 'Universal Day' beginning at Greenwich midnight"],
        ],
        relatedSlugs: [
          "greenwich-mean-time-clock",
          "sandford-fleming-engineer",
          "heinrich-von-stephan-post",
        ],
      },
      {
        slug: "greenwich-mean-time-clock",
        qid: "Q30192",
        wpTitle: "Greenwich Mean Time",
        kind: "work",
        facet: "earth",
        name: "Greenwich Time & UTC Backbone",
        subtitle: "Planetary synchronized civil clock",
        dateLabel: "1884 CE–present",
        shortBlurb:
          "Reference solar mean clock along 0° longitude later refined by atomic cesium clocks into Coordinated Universal Time (UTC).",
        longBlurb:
          "Every global aviation timetable, ocean weather report, and digital Internet NTP timestamp rests directly on UTC/GMT roots.",
        coords: [0.0, 51.48],
        facts: [
          ["Before 1884", "France had Paris time, Spain Madrid, US had 50+ rail times"],
          ["Modern Form", "Atomic UTC kept within 0.9s of GMT astronomical solar time"],
        ],
        relatedSlugs: ["international-meridian-1884", "sandford-fleming-engineer"],
      },
      {
        slug: "sandford-fleming-engineer",
        qid: "Q41411",
        wpTitle: "Sandford Fleming",
        kind: "person",
        facet: "craft",
        name: "Sir Sandford Fleming",
        subtitle: "Railway surveyor & father of standard time",
        dateLabel: "1827–1915 CE",
        shortBlurb:
          "Designed Canada's earliest three-pence Beaver postage stamp and fought relentlessly to align transcontinental rails onto clean hourly zones.",
        longBlurb:
          "His humorous anecdote about missing an Irish evening train inspired decades of polite global astronomical diplomacy.",
        coords: [-75.7, 45.42],
        facts: [
          ["Innovation", "First standardized stamp designer of Canada (1851) + 24 zones"],
          ["Project", "Championed the All Red Line trans-Pacific telegraph cable"],
        ],
        relatedSlugs: ["international-meridian-1884", "heinrich-von-stephan-post"],
      },
      {
        slug: "heinrich-von-stephan-post",
        qid: "Q215482",
        wpTitle: "Heinrich von Stephan",
        kind: "person",
        facet: "exchange",
        name: "Heinrich von Stephan",
        subtitle: "Co-founder of Universal Postal Union & Postcard",
        dateLabel: "1831–1897 CE",
        shortBlurb:
          "Son of a Pomeranian tailor who conceived cheap pre-stamped correspondence cards (1865) and unified global borders for mail.",
        longBlurb:
          "Bern's 1874 Treaty guaranteed every single signatory letter crossed neutral transit states undisturbed even in political rivalry.",
        coords: [7.45, 46.95],
        facts: [
          ["Postal Territory", "Treated Earth's member nations as 'one single postal territory'"],
          ["Headquarters", "Bern, Switzerland (since 1874)"],
        ],
        relatedSlugs: ["international-meridian-1884", "greenwich-mean-time-clock"],
      },
    ],
  },

  {
    slug: "cairo-beirut-nahda-1885",
    kind: "place",
    title: "Cairo & Beirut: Women Printers & Thinkers of the Arab Nahda (1885 CE)",
    subtitle:
      "How Beirut printing presses and Cairo women's literary salons reshaped modern Arabic encyclopedias, law, and debate",
    eraLabel: "Al-Nahda Arab Renaissance · 1860–1925 CE",
    focalYear: 1885,
    yearSpan: [1860, 1925],
    region: "west-asia-north-africa",
    coords: [35.5, 33.89],
    zoom: 4.4,
    primaryQid: "Q1520921",
    wpTitle: "Nahda",
    headline:
      "Before twentieth-century dictatorships, Beirut lexicographers and Cairo women salon hosts forged the Arabic Nahda ('Awakening')—launching encyclopedias, secular plays, and women's periodicals.",
    paragraphs: [
      "Sparked by printing workshops in Mount Lebanon and Cairo's cosmopolitan intellectual cafes, al-Nahda ('Awakening') wrestled boldly with how Arab societies could modernize law, medicine, and civic liberties without mimicking European colonialism. In Beirut after 1860 sectarian violence devastated Syria and Lebanon, Christian polymath Butrus al-Bustani printed the famous patriotic broadside Nafir Suriyya ('Clarion of Syria') declaring equal citizenship across Muslims, Christians, and Jews—while authoring the modern Muhit al-Muhit Arabic dictionary and first modern Arabic encyclopedia.",
      "Migrating south into thriving Cairo newspapers and salons by the 1880s, pioneers like Turkish-Egyptian-Kurdish poet Aisha Taymur (writing equally in Arabic, Persian, and Ottoman Turkish), Lebanese-born Cairo salon host May Ziadeh, jurist Qasim Amin, and Hind Nawfal's Alexandria magazine Al-Fatah (1892) placed women's education, marriage reform, and public civic journalism at the heart of modern Arabic letters.",
    ],
    watchFor: [
      "Meet Hind Nawfal launching the Arab world's first women-edited periodical Al-Fatah in Alexandria in 1892 alongside Aisha Taymur.",
      "Trace Beirut teacher Butrus al-Bustani's 1860 civic pledge ('Love of homeland is part of faith') overcoming sectarian strife.",
    ],
    arcs: [
      {
        id: "arc-beirut-cairo-presses",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Beirut Presses & Colleges", [35.5, 33.89]],
        to: ["Cairo & Alexandria Salons", [31.24, 30.05]],
        label: "Levantine Editors Migrating to Egypt",
        summary:
          "Beirut typesetters, women journalists like Hind Nawfal and May Ziadeh, and journal Al-Muqtataf turned Cairo into Arab publishing's metropolis.",
      },
      {
        id: "arc-cairo-paris-mahjar",
        kind: "letter",
        lenses: ["voices", "routes"],
        from: ["Cairo Tuesday Literary Salon", [31.24, 30.05]],
        to: ["New York (Al-Rabitah Mahjar)", [-74.0, 40.71]],
        yearSpan: [1912, 1931],
        label: "May Ziadeh & Khalil Gibran Pen Friendship",
        summary:
          "Lebanese-Egyptian host May Ziadeh exchanged twenty years of incandescent Arabic literary letters with Khalil Gibran in New York without meeting in person.",
      },
    ],
    beacons: [
      {
        id: "b-cairo-beirut-nahda-1885",
        title: "Cairo & Beirut Arab Nahda",
        placeLabel: "Beirut, Lebanon & Cairo, Egypt",
        hook: "Arab enlightenment publishers, non-sectarian encyclopedias, and trailblazing women's literary salons.",
        lenses: ["voices", "beliefs", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Butrus al-Bustani",
        role: "Beirut Lexicographer & Civic Reformer",
        reignLabel: "1819–1883 CE",
        startYear: 1850,
        endYear: 1883,
        qid: "Q710866",
        highlight: true,
        blurb:
          "Founded Al-Madrasa al-Wataniyya (1863), the Levant's first non-sectarian modern high school, and compiled Muhit al-Muhit.",
      },
      {
        name: "Aisha Taymur & May Ziadeh",
        role: "Women Poets & Cairo Salon Conveners",
        reignLabel: "1840–1941 CE",
        startYear: 1875,
        endYear: 1936,
        qid: "Q2876220",
        blurb:
          "Trilingual Egyptian writer Taymur and Cairo Tuesday Salon host Ziadeh mentored generations including Taha Hussein and Huda Sha'arawi.",
      },
    ],
    contemporaries: [
      {
        name: "Abai Qunanbaiuly",
        role: "Kazakh Enlightenment Thinker",
        place: "Semey, Steppe",
        region: "central-asia-steppe",
        birthYear: 1845,
        deathYear: 1904,
        blurb:
          "Urged rationalist education and cross-cultural translation across Kazakh pastures right during Cairo's Nahda.",
      },
      {
        name: "Rabindranath Tagore",
        role: "Bengali & Global Humanist",
        place: "Kolkata, India",
        region: "south-asia",
        birthYear: 1861,
        deathYear: 1941,
        blurb:
          "Shared parallel anti-sectarian literary awakening ideals across early-twentieth-century Cairo and Calcutta.",
      },
    ],
    entities: [
      {
        slug: "butrus-al-bustani-beirut",
        qid: "Q710866",
        wpTitle: "Butrus al-Bustani",
        kind: "person",
        facet: "voices",
        name: "Butrus al-Bustani",
        subtitle: "'Master Teacher' of Lebanon's civic press",
        dateLabel: "1819–1883 CE",
        shortBlurb:
          "Published Dairat al-Ma'arif, the first modern Arabic encyclopedia, while educating Jewish, Druze, Christian, and Muslim pupils together.",
        longBlurb:
          "Coined Arabic technical vocabulary for steam physics, constitutional parliaments, and natural history alongside son Salim.",
        coords: [35.5, 33.89],
        facts: [
          ["School", "National School (Al-Madrasa al-Wataniyya, est. 1863)"],
          ["Dictionary", "Muhit al-Muhit ('Ocean of Oceans', 1870)"],
        ],
        relatedSlugs: ["aisha-taymur-cairo", "may-ziadeh-salon", "qasim-amin-reformer"],
      },
      {
        slug: "aisha-taymur-cairo",
        qid: "Q2876220",
        wpTitle: "Aisha Taymur",
        kind: "person",
        facet: "voices",
        name: "Aisha Taymur",
        subtitle: "Pioneering Arabic-Turkish-Persian feminist poet",
        dateLabel: "1840–1902 CE",
        shortBlurb:
          "Cairo aristocrat's daughter who demanded home tutors over embroidery, printing Mir'at al-Ta'ammul defending girls' literacy.",
        longBlurb:
          "Co-shaped early Egyptian feminist critique years before Huda Sha'arawi's 1923 union.",
        coords: [31.24, 30.05],
        facts: [
          ["Languages", "Published poetry collections in Arabic, Persian & Turkish"],
          ["Milestone", "Authored early feminist prose treatise (1892 CE)"],
        ],
        relatedSlugs: ["may-ziadeh-salon", "qasim-amin-reformer"],
      },
      {
        slug: "may-ziadeh-salon",
        qid: "Q2919042",
        wpTitle: "May Ziadeh",
        kind: "person",
        facet: "voices",
        name: "May Ziadeh",
        subtitle: "Convener of Cairo's weekly literary salon",
        dateLabel: "1886–1941 CE",
        shortBlurb:
          "Palestinian-Lebanese-Egyptian essayist hosting writers Taha Hussein, Ahmad Shawqi, and Malak Hifni Nasif every Tuesday afternoon.",
        longBlurb:
          "Wrote biographies of pioneer Arab women Aisha Taymur and Bahithat al-Badiya while speaking six languages fluently.",
        coords: [31.24, 30.05],
        facts: [
          ["Salon", "20-year Tuesday gathering at 105 Shari' al-Maghrabi, Cairo"],
          ["Essays", "Equal Rights, Bahithat al-Badiya, correspondence with Gibran"],
        ],
        relatedSlugs: ["aisha-taymur-cairo", "butrus-al-bustani-beirut"],
      },
      {
        slug: "qasim-amin-reformer",
        qid: "Q740282",
        wpTitle: "Qasim Amin",
        kind: "person",
        facet: "daily-life",
        name: "Qasim Amin",
        subtitle: "Egyptian judge & educational reformer",
        dateLabel: "1863–1908 CE",
        shortBlurb:
          "Published The Liberation of Women (1899) urging public girls' schools and marriage reform while co-founding Cairo University.",
        longBlurb:
          "Worked alongside Muhammad Abduh and Saad Zaghloul, igniting passionate press debates across Istanbul, Beirut, and Tunis.",
        coords: [31.24, 30.05],
        facts: [
          ["Books", "Tahrir al-Mar'a (1899), Al-Mar'a al-Jadida (1900)"],
          ["Institution", "Co-organizer of National Egyptian University (1908)"],
        ],
        relatedSlugs: ["aisha-taymur-cairo", "may-ziadeh-salon"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Butrus al-Bustani's 1860 Broadside Against Sectarian Hatred in Beirut",
      author: "Butrus al-Bustani",
      dateline: "Beirut, October 1860 CE",
      year: 1860,
      origin: ["Beirut, Mount Lebanon", [35.5, 33.89]],
      fallbackExcerpt:
        "Oh children of the homeland! Those who dwell on one soil share one roof and one future; sectarian bitterness poisons the spring all neighbors drink from equally. Love of one's homeland demands justice, mercy, and mutual schooling above every narrow faction.",
      editorialContext:
        "Nafir Suriyya ('The Clarion of Syria', Beirut, 1860) — leaflets distributed freely in Beirut streets calling for cross-confessional civic unity after civil strife.",
    },
  },

  {
    slug: "semey-bishkek-steppe-1895",
    kind: "place",
    title: "Semey, Bishkek & the Steppe: Abai, Manas & Aitmatov (1895 CE)",
    subtitle:
      "How Kazakh poet Abai Qunanbaiuly braided Goethe and Al-Farabi with nomadic oral epics, echoed into Chingiz Aitmatov's prose",
    eraLabel: "Modern Kazakh & Kyrgyz Thought · 1885–1985 CE",
    focalYear: 1895,
    yearSpan: [1885, 1985],
    region: "central-asia-steppe",
    coords: [80.26, 50.41],
    zoom: 4.1,
    primaryQid: "Q304890",
    wpTitle: "Abai Qunanbaiuly",
    headline:
      "Reading exiled Russian thinkers, Persian classics, and German verse in remote Semipalatinsk libraries, Kazakh sage Abai forged modern steppe prose beside half-million-line Kyrgyz Manas bards.",
    paragraphs: [
      "Born among Tobykty pastoral clans near Chingiztau hills while Tsarist forts turned nearby Semey into an unexpected exile crossroads, Abai (Ibrahim) Qunanbaiuly turned a colonial outpost library into a world salon. befriending exiled Petersburg democrats, Abai translated Pushkin, Goethe, and Byron seamlessly into lyrical Kazakh verse—urging fellow nomads in his forty-five prose 'Book of Words' (Qara Sözder) to reject hollow clan flattery and acquire practical trades, science, and honest compassion.",
      "A generation later in Almaty, novelist Mukhtar Auezov immortalized Abai's youth in The Path of Abai while rescuing Kyrgyz heroic memory alongside mountain bards chanting the monumental Epic of Manas (twenty times longer than the Odyssey!). After 1958, Kyrgyz diplomat-author Chingiz Aitmatov blended Kyrgyz folklore with fierce indictments of Soviet nuclear tests near Semey and cultural erasure ('mankurts') in classics read worldwide.",
    ],
    watchFor: [
      "See how Tsarist exile outposts in Semey unintentionally forged a vibrant library bridge uniting Kazakh youth, Petersburg exiles, and global literature.",
      "Follow Chingiz Aitmatov turning traditional Kyrgyz tales into universal critiques of historical amnesia ('The Day Lasts More Than a Hundred Years').",
    ],
    arcs: [
      {
        id: "arc-semey-petersburg-abai",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Semey Public Library (Kazakhstan)", [80.26, 50.41]],
        to: ["Chingiztau & Almaty Circles", [76.89, 43.24]],
        label: "Abai's Steppe Translation & Prose Awakening",
        summary:
          "Abai translated Pushkin's Tatiana letter into Kazakh steppesong still sung warmly inside yurts and cities.",
      },
      {
        id: "arc-bishkek-manas-aitmatov",
        kind: "letter",
        lenses: ["voices", "peoples"],
        from: ["Talas & Tian Shan Pastures", [72.24, 42.52]],
        to: ["Bishkek & International Presses", [74.59, 42.87]],
        label: "Oral Manas Epics to World Fiction",
        summary:
          "Auezov and Aitmatov championed live improvising Kyrgyz Manaschi chanters alongside bold twentieth-century ecological novels.",
      },
    ],
    beacons: [
      {
        id: "b-semey-bishkek-steppe-1895",
        title: "Steppe Literature & Epics",
        placeLabel: "Semey, Kazakhstan & Bishkek, Kyrgyzstan",
        hook: "From Abai's Book of Words and oral Manas chanters to Chingiz Aitmatov's critiques of cultural amnesia.",
        lenses: ["voices", "beliefs", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Abai Qunanbaiuly",
        role: "Founder of Modern Kazakh Written Letters",
        reignLabel: "1845–1904 CE",
        startYear: 1845,
        endYear: 1904,
        qid: "Q304890",
        highlight: true,
        blurb:
          "Author of 45 philosophical essays (Book of Words) calling for critical self-reflection, universal schooling, and cross-cultural dignity.",
      },
      {
        name: "Chingiz Aitmatov & Mukhtar Auezov",
        role: "Kazakh-Kyrgyz Twentieth-Century Novelists",
        reignLabel: "1897–2008 CE",
        startYear: 1920,
        endYear: 2008,
        qid: "Q484292",
        blurb:
          "Defended oral epic Manas from censorship while confronting ecological ruin and cultural amnesia in Jamilia and A Day Lasts Longer Than a Century.",
      },
    ],
    contemporaries: [
      {
        name: "Ismail Gasprinsky in Crimea",
        role: "Turkic Educator & Printer",
        place: "Bakhchisaray, Crimea",
        region: "central-asia-steppe",
        birthYear: 1851,
        deathYear: 1914,
        blurb:
          "Coincided completely with Abai's later prose essays advocating literacy, crafts, and peaceful pluralism.",
      },
      {
        name: "José Martí & Rubén Darío",
        role: "Latin American Essayists",
        place: "Havana & Buenos Aires",
        region: "americas",
        birthYear: 1853,
        deathYear: 1916,
        blurb:
          "Created modern Latin American vernacular essays across another continent at the same time Abai drafted Book of Words.",
      },
    ],
    entities: [
      {
        slug: "semey-cultural-outpost",
        qid: "Q61944",
        wpTitle: "Semey",
        kind: "event",
        facet: "daily-life",
        name: "Semey (Semipalatinsk) Library Hub",
        subtitle: "Irtysh steppe literary crossroads",
        dateLabel: "1718–present",
        shortBlurb:
          "Steppe river town where Dostoevsky wrote House of the Dead beside Abai's library meetings—later shadowed by tragic Soviet nuclear tests.",
        longBlurb:
          "Anti-nuclear Nevada-Semipalatinsk civic movement founded in 1989 closed the Cold War Polygon test site permanently.",
        coords: [80.26, 50.41],
        facts: [
          ["Cultural Link", "Abai-Mikhaylis study society at Semey museum"],
          ["Environmental Victory", "1991 closure of Semipalatinsk Nuclear Test Site"],
        ],
        relatedSlugs: ["mukhtar-auezov-almaty", "manas-kyrgyz-epic", "chingiz-aitmatov-author"],
      },
      {
        slug: "manas-kyrgyz-epic",
        qid: "Q690174",
        wpTitle: "Epic of Manas",
        kind: "work",
        facet: "voices",
        name: "Oral Kyrgyz Trilogy of Manas",
        subtitle: "500,000-line living improvisational chant",
        dateLabel: "c. 16th c. CE–present",
        shortBlurb:
          "Monumental three-generation mountain chant performed without printed prompts by master Sayakbai Karalaev and Sagymbay Orozbakov.",
        longBlurb:
          "Twenty times longer than the Odyssey, preserving steppe pastures, herbalism, hospitality codes, and women's diplomatic counsel (Kanykei).",
        coords: [76.0, 41.43],
        facts: [
          ["Master Bards", "Sagymbay Orozbakov & Sayakbai Karalaev"],
          ["Scale", "Over 500,000 poetic lines chanted from rhythmic memory"],
        ],
        relatedSlugs: ["mukhtar-auezov-almaty", "chingiz-aitmatov-author"],
      },
      {
        slug: "mukhtar-auezov-almaty",
        qid: "Q557348",
        wpTitle: "Mukhtar Auezov",
        kind: "person",
        facet: "voices",
        name: "Mukhtar Auezov",
        subtitle: "Author of The Path of Abai & Manas champion",
        dateLabel: "1897–1961 CE",
        shortBlurb:
          "Kazakh playwright and scholar who championed preservation of Kyrgyz Manas epics during tense 1952 ideological trials.",
        longBlurb:
          "Four-volume epic novel Abai Zholy (The Path of Abai) traced how nomadic oral memory and world letters converged.",
        coords: [76.89, 43.24],
        facts: [
          ["Novel", "Abai Zholy (1942–1956)"],
          ["Courage", "Risked career defending Kyrgyz epic bards in 1952"],
        ],
        relatedSlugs: ["manas-kyrgyz-epic", "semey-cultural-outpost"],
      },
      {
        slug: "chingiz-aitmatov-author",
        qid: "Q484292",
        wpTitle: "Chinghiz Aitmatov",
        kind: "person",
        facet: "voices",
        name: "Chingiz Aitmatov",
        subtitle: "Kyrgyz conscience against amnesia",
        dateLabel: "1928–2008 CE",
        shortBlurb:
          "Kyrgyz-Russian bilingual author whose White Steamship, Jamila, and Day Lasts More Than a Hundred Years went global.",
        longBlurb:
          "Fiercely rescued disappearing oral epics in Central Asia and invented the lasting term 'mankurt' for a person stripped of historical memory.",
        coords: [74.59, 42.87],
        facts: [
          ["Origin", "Sheker village, Talas valley, Kyrgyzstan"],
          ["Term Coined", "'Mankurt' (one severed from ancestral memory)"],
        ],
        relatedSlugs: ["manas-kyrgyz-epic", "mukhtar-auezov-almaty"],
      },
    ],
  },

  {
    slug: "gottingen-paris-symmetry-1918",
    kind: "place",
    title: "Göttingen & Paris: Emmy Noether, Marie Curie & Modern Physics (1918 CE)",
    subtitle:
      "How two women barred initially from standard German and Polish university ranks rebuilt nuclear radioactivity and theoretical physics",
    eraLabel: "Relativity, Symmetry & Radioactivity · 1898–1938 CE",
    focalYear: 1918,
    yearSpan: [1898, 1945],
    region: "europe",
    coords: [9.93, 51.54],
    zoom: 4.5,
    primaryQid: "Q578555",
    wpTitle: "Noether's theorem",
    headline:
      "Denied salary at Göttingen in 1915, Emmy Noether proved physics' deepest symmetry-conservation theorem—while Warsaw-born Marie Curie extracted radium by hand inside a leaky Paris shed.",
    paragraphs: [
      "Working over freezing months inside a converted Paris medical shed alongside husband Pierre, Polish migrant Maria Skłodowska Curie hauled metric tons of Czech pitchblende tailings—inventing radiochemistry by proving radiation comes directly from inside individual atoms rather than chemical bonds. First woman to win two Nobel Prizes across Physics and Chemistry, she transformed Curie Institute into an international physics refuge training her daughter Irène and Chinese, French, and Polish women researchers.",
      "Simultaneously at Germany's Göttingen mathematics powerhouse, David Hilbert fought outraged faculty critics protesting 'Do we let women enter the university senate—it is not a bathhouse!' to hire algebraist Emmy Noether. In 1918 Noether solved Einstein's general-relativity energy puzzle by proving every differentiable continuous symmetry generates an exact conservation law—turning theoretical physics into symmetry groups before Nazi laws drove Noether, Lise Meitner, and colleagues into exile.",
    ],
    watchFor: [
      "Notice Marie Curie refusing to patent radium purification—saying scientific knowledge belongs openly to all humanity.",
      "Follow Lise Meitner and Otto Frisch sketching nuclear fission on snowy Swedish walks in 1938 after Vienna-to-Berlin exile.",
    ],
    arcs: [
      {
        id: "arc-warsaw-paris-curie",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Warsaw Flying University", [21.01, 52.23]],
        to: ["Curie Institute (Paris)", [2.35, 48.84]],
        label: "Clandestine Polish Women's Classes to Radium",
        summary:
          "Barred by Russian Tsarist schools from university labs in Poland, Maria Skłodowska trained secretly before moving to Paris.",
      },
      {
        id: "arc-gottingen-stockholm-exile",
        kind: "science",
        lenses: ["craft", "shocks"],
        from: ["Göttingen & Berlin Institutes", [9.93, 51.54]],
        to: ["Bryn Mawr & Kungälv (Sweden)", [-75.31, 40.02]],
        label: "1933–1938 Brain-Drain Under Nazi Purges",
        summary:
          "Stripped of university chairs in 1933–1938, Emmy Noether brought abstract algebra to Bryn Mawr while Lise Meitner explained nuclear fission in Sweden.",
      },
    ],
    beacons: [
      {
        id: "b-gottingen-paris-symmetry-1918",
        title: "Noether, Curie & Atomic Symmetry",
        placeLabel: "Göttingen, Germany & Paris, France",
        hook: "How Noether's 1918 symmetry theorem and Curie's Paris shed rebuilt twentieth-century physics past exclusion barriers.",
        lenses: ["craft", "voices", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Marie Skłodowska-Curie",
        role: "Pioneer of Radioactivity & Curie Institute",
        reignLabel: "1867–1934 CE",
        startYear: 1895,
        endYear: 1934,
        qid: "Q7186",
        highlight: true,
        blurb:
          "Co-discovered polonium and radium, staffed mobile wartime X-ray ambulances ('Petites Curies'), and won two science Nobels.",
      },
      {
        name: "Emmy Noether",
        role: "Architect of Abstract Algebra & Symmetry Laws",
        reignLabel: "1882–1935 CE",
        startYear: 1915,
        endYear: 1935,
        qid: "Q7099",
        blurb:
          "Proved Noether's Theorem linking spacetime symmetries to energy and momentum conservation; revolutionized ring & ideal theory.",
      },
    ],
    contemporaries: [
      {
        name: "Satyendra Nath Bose & Raman",
        role: "Indian Quantum Physicists",
        place: "Kolkata & Dhaka",
        region: "south-asia",
        birthYear: 1894,
        deathYear: 1974,
        blurb:
          "Visited Paris Curie and Berlin laboratories during the mid-1920s shaping quantum photon statistics.",
      },
      {
        name: "Niels Bohr in Copenhagen",
        role: "Quantum Atomic Architect",
        place: "Copenhagen, Denmark",
        region: "europe",
        birthYear: 1885,
        deathYear: 1962,
        blurb:
          "Collaborated closely with Lise Meitner in transmitting word of Hahn-Strassmann barium results worldwide in 1939.",
      },
    ],
    entities: [
      {
        slug: "marie-curie-radium",
        qid: "Q7186",
        wpTitle: "Marie Curie",
        kind: "person",
        facet: "craft",
        name: "Marie Skłodowska-Curie",
        subtitle: "Double Nobel chemist & nuclear pioneer",
        dateLabel: "1867–1934 CE",
        shortBlurb:
          "Trained at Warsaw's clandestine 'Flying University' before isolating radium-226 and mentoring young international physicists in Paris.",
        longBlurb:
          "With daughter Irène drove portable battlefield X-ray vans along WWI fronts saving wounded soldiers without amputation.",
        coords: [2.35, 48.84],
        facts: [
          ["Nobels", "1903 Physics & 1911 Chemistry (sole multi-field laureate)"],
          ["Ethics", "Shared radium isolation process freely without private patents"],
        ],
        relatedSlugs: ["curie-institute-paris", "david-hilbert-gottingen", "lise-meitner-fission"],
      },
      {
        slug: "curie-institute-paris",
        qid: "Q2451973",
        wpTitle: "Curie Institute (Paris)",
        kind: "event",
        facet: "daily-life",
        name: "Curie Radium Laboratory (Paris)",
        subtitle: "Physics research & cancer clinic synergy",
        dateLabel: "est. 1909–1914 CE",
        shortBlurb:
          "Pioneer interdisciplinary foundation marrying pure subatomic radiation physics alongside targeted hospital radiotherapy clinics.",
        longBlurb:
          "Trained forty+ women scientists from Europe, Asia, and Americas between 1914 and 1934.",
        coords: [2.35, 48.84],
        facts: [
          ["Co-Founder", "Marie Curie & physician Claudius Regaud"],
          ["Focus", "Radiochemistry, artificial isotopes, oncology"],
        ],
        relatedSlugs: ["marie-curie-radium", "lise-meitner-fission"],
      },
      {
        slug: "david-hilbert-gottingen",
        qid: "Q41585",
        wpTitle: "David Hilbert",
        kind: "person",
        facet: "craft",
        name: "David Hilbert",
        subtitle: "Convener of Göttingen's 23 Problems",
        dateLabel: "1862–1943 CE",
        shortBlurb:
          "Champion of mathematical foundations who recruited Emmy Noether over sexist objections and coined 'We must know, we will know'.",
        longBlurb:
          "Before Nazi expulsions emptied his department, Hilbert turned small German university town Göttingen into mathematics' world mecca.",
        coords: [9.93, 51.54],
        facts: [
          ["Impact", "1900 Paris 23 unsolved problems guided 20th-c. mathematics"],
          ["Allies", "Felix Klein, Emmy Noether, Hermann Minkowski"],
        ],
        relatedSlugs: ["marie-curie-radium", "lise-meitner-fission"],
      },
      {
        slug: "lise-meitner-fission",
        qid: "Q56189",
        wpTitle: "Lise Meitner",
        kind: "person",
        facet: "voices",
        name: "Lise Meitner",
        subtitle: "Nuclear fission theorist who refused war bombs",
        dateLabel: "1878–1968 CE",
        shortBlurb:
          "Austrian physicist who escaped Nazi Berlin in 1938 yet interpreted Otto Hahn's barium experiment as atomic nuclear splitting.",
        longBlurb:
          "Called 'our German Marie Curie' by Einstein yet omitted tragically from the 1944 Nobel prize—she later refused to work on atomic weapons.",
        coords: [13.28, 52.45],
        facts: [
          ["Discovery", "Co-authored nuclear liquid-drop fission calculation (1939)"],
          ["Element", "Chemical Element 109 (Meitnerium) named in honor"],
        ],
        relatedSlugs: ["marie-curie-radium", "david-hilbert-gottingen"],
      },
    ],
  },

  {
    slug: "shanghai-tokyo-modernism-1922",
    kind: "place",
    title: "Shanghai & Tokyo: Lu Xun, May Fourth Satire & Women Writers (1922 CE)",
    subtitle:
      "How medical student Lu Xun swapped anatomy knives for vernacular prose alongside Commercial Press printers and Akiko Yosano",
    eraLabel: "East Asian Vernacular Awakening · 1905–1936 CE",
    focalYear: 1922,
    yearSpan: [1905, 1938],
    region: "east-asia",
    coords: [121.47, 31.23],
    zoom: 4.5,
    primaryQid: "Q23114",
    wpTitle: "Lu Xun",
    headline:
      "Inside Shanghai printshops and Tokyo student dorms, East Asian writers scrapped aristocratic literary syntax to fight social cruelty, patriarchal cages, and militarism in crisp everyday prose.",
    paragraphs: [
      "Studying medicine in Sendai, Japan when a slide-show revealed apathetic crowds watching an execution in China, Zhejiang native Zhou Shuren (Lu Xun) concluded healing minds mattered more urgently than mending bodies. Dropping scalpels for ink, Lu Xun helped spark China's 1919 New Culture and May Fourth turn toward 'baihua' spoken vernacular prose alongside philosopher Hu Shih—exposing moral cowardice in piercing satires like 'Diary of a Madman' (1918) and 'The True Story of Ah Q' (1921).",
      "Operating around Shanghai's bustling Commercial Press—Asia's largest modern book publisher printing world science, translations, and women's magazines even after 1932 aerial bombings—East Asian writers read across sea lanes fluently. Meanwhile in Tokyo, poetess Akiko Yosano broke Victorian and Meiji deference in 1904 with her fierce anti-war poem 'Brother, Do Not Give Your Life' outside Port Arthur sieges while championing women's schools and translating Genji into modern Japanese.",
    ],
    watchFor: [
      "Watch Lu Xun drawing deeply on Gogol, Natsume Sōseki, and traditional Chinese woodcuts—building global realism out of local street types.",
      "Read Japanese poet Akiko Yosano's astonishing 1904 anti-war cry urging her brother home alive rather than dying for imperial slogans.",
    ],
    arcs: [
      {
        id: "arc-shanghai-tokyo-students",
        kind: "letter",
        lenses: ["voices", "shocks"],
        from: ["Tokyo & Sendai Classrooms", [139.75, 35.68]],
        to: ["Shanghai Hongkou Presses", [121.47, 31.23]],
        label: "Trans-Sea Student Magazines & Woodcuts",
        summary:
          "Over ten thousand Chinese students studying inside Meiji/Taisho Tokyo carried Esperanto, Tolstoy, and modern medical journals back to Shanghai.",
      },
      {
        id: "arc-shanghai-commercial-press",
        kind: "script",
        lenses: ["craft", "voices"],
        from: ["Shanghai Commercial Press", [121.47, 31.23]],
        to: ["Beijing Peking University", [116.31, 39.99]],
        label: "Vernacular Dictionaries & New Youth Movement",
        summary:
          "Shanghai printworks distributed unified phonetic dictionaries, science texts, and New Youth ('Xin Qingnian') essays to every provincial high school.",
      },
    ],
    beacons: [
      {
        id: "b-shanghai-tokyo-modernism-1922",
        title: "Shanghai & Tokyo Modernism",
        placeLabel: "Shanghai, China & Tokyo, Japan",
        hook: "How doctors-turned-writers, woodcut artists, and feminist poets dismantled dogma in everyday East Asian vernacular.",
        lenses: ["voices", "craft", "shocks"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Lu Xun (Zhou Shuren)",
        role: "Architect of Modern Chinese Fiction",
        reignLabel: "1881–1936 CE",
        startYear: 1881,
        endYear: 1936,
        qid: "Q23114",
        highlight: true,
        blurb:
          "Pioneered Baihua vernacular prose and championed socially engaged woodcut printmakers in Shanghai before his untimely 1936 death.",
      },
      {
        name: "Akiko Yosano",
        role: "Japanese Feminist & Anti-War Poet",
        reignLabel: "1878–1942 CE",
        startYear: 1901,
        endYear: 1942,
        qid: "Q464104",
        blurb:
          "Reclaimed erotic subjectivity in Midaregami, protested war fever in 1904, and co-founded Bunka Gakuin coeducational college.",
      },
    ],
    contemporaries: [
      {
        name: "Rabindranath Tagore in 1924 China",
        role: "Visiting Bengali Poet",
        place: "Shanghai & Beijing",
        region: "south-asia",
        birthYear: 1861,
        deathYear: 1941,
        blurb:
          "Sparked heated, lively campus debates across 1924 China and Japan warning Asia against copying Western nationalist militarism.",
      },
      {
        name: "George Orwell & Virginia Woolf",
        role: "Anti-Authoritarian Essayists",
        place: "London, Britain",
        region: "europe",
        birthYear: 1882,
        deathYear: 1950,
        blurb:
          "Diagnosed authoritarian clichés in crisp English prose just years after Lu Xun crafted 'The True Story of Ah Q'.",
      },
    ],
    entities: [
      {
        slug: "new-culture-may-fourth",
        qid: "Q852377",
        wpTitle: "New Culture Movement",
        kind: "event",
        facet: "beliefs",
        name: "May Fourth & New Culture Awakening",
        subtitle: "'Mr. Democracy & Mr. Science' debate",
        dateLabel: "1915–1927 CE",
        shortBlurb:
          "Passionate student and literary revolt against warlordism, footbinding, arranged marriages, and fossilized exam classics.",
        longBlurb:
          "Women students like Bing Xin and Ding Ling broke into public print for the first time beside Esperanto and dialect campaigns.",
        coords: [116.39, 39.91],
        facts: [
          ["Flagship Journal", "New Youth (Xin Qingnian), founded 1915 Shanghai"],
          ["Literary Turn", "Shifted national print from dead Wenyan to living Baihua"],
        ],
        relatedSlugs: ["hu-shih-vernacular", "akiko-yosano-tokyo", "commercial-press-shanghai"],
      },
      {
        slug: "hu-shih-vernacular",
        qid: "Q47667",
        wpTitle: "Hu Shih",
        kind: "person",
        facet: "voices",
        name: "Hu Shih",
        subtitle: "Philosopher championing plain spoken prose",
        dateLabel: "1891–1962 CE",
        shortBlurb:
          "Returned from John Dewey's seminars to draft the 1917 eight-point manifesto telling writers: skip dead clichés, write plain speech.",
        longBlurb:
          "Promoted pragmatic evidence-first scholarship reclaiming vernacular masterpieces like Dream of the Red Chamber as serious literature.",
        coords: [116.31, 39.99],
        facts: [
          ["Rule", "Eight Principles rejecting decorative parallelisms & stale allusions"],
          ["Teacher", "Student of John Dewey at Columbia"],
        ],
        relatedSlugs: ["new-culture-may-fourth", "commercial-press-shanghai"],
      },
      {
        slug: "akiko-yosano-tokyo",
        qid: "Q464104",
        wpTitle: "Yosano Akiko",
        kind: "person",
        facet: "voices",
        name: "Akiko Yosano",
        subtitle: "Tangled Hair & anti-war poetess",
        dateLabel: "1878–1942 CE",
        shortBlurb:
          "Sakai confectioner's daughter whose passionate waka verse and peace pleas defied police censorship in imperial Tokyo.",
        longBlurb:
          "Completed the first full modern Japanese translation of Murasaki's Tale of Genji—sustaining twelve children simultaneously.",
        coords: [139.75, 35.68],
        facts: [
          ["Books", "Midaregami (1901), Kimi Shinitamō Koto Nakare (1904)"],
          ["Education", "Co-founded egalitarian Bunka Gakuin arts school (1921)"],
        ],
        relatedSlugs: ["new-culture-may-fourth", "commercial-press-shanghai"],
      },
      {
        slug: "commercial-press-shanghai",
        qid: "Q5152520",
        wpTitle: "Commercial Press",
        kind: "event",
        facet: "craft",
        name: "Commercial Press of Shanghai",
        subtitle: "Asia's largest modern book publisher",
        dateLabel: "est. 1897 CE",
        shortBlurb:
          "Started by four former Christian typesetting craftsmen in Shanghai into China's towering textbook, encyclopedia, and library printer.",
        longBlurb:
          "Built the famous Oriental Library housing 500,000 volumes until tragic 1932 firebombs during the January 28 Incident.",
        coords: [121.47, 31.23],
        facts: [
          ["Founders", "Xia Ruifang & Bao brothers (Shanghai printers)"],
          ["Series", "Wan You Wenku Universal Library putting 2,000 classics into towns"],
        ],
        relatedSlugs: ["new-culture-may-fourth", "hu-shih-vernacular"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Akiko Yosano's Anti-War Cry to Her Younger Brother Outside Port Arthur",
      author: "Akiko Yosano",
      dateline: "Tokyo, September 1904 CE",
      year: 1904,
      origin: ["Tokyo, Japan", [139.75, 35.68]],
      fallbackExcerpt:
        "Oh my younger brother, I weep for you—never throw your life away! Does our Emperor himself step forward upon the battlefield? Think of our aged mother waiting in Sakai's market shop: what does it matter if Port Arthur fortress falls?",
      editorialContext:
        "Published boldly in Myōjō journal during the Russo-Japanese War of 1904, becoming one of modern East Asia's fiercest feminist anti-war poems.",
    },
  },

  {
    slug: "calcutta-dhaka-physics-1924",
    kind: "place",
    title: "Calcutta & Dhaka: Quantum Statistics, Optics & Cosmic Mavericks (1924 CE)",
    subtitle:
      "How a Dhaka lecturer's four-page rejection correction sparked Einstein's boson physics beside Raman's light prisms and Rokeya's solar fiction",
    eraLabel: "Bengal Scientific Awakening · 1905–1935 CE",
    focalYear: 1924,
    yearSpan: [1905, 1938],
    region: "south-asia",
    coords: [88.36, 22.57],
    zoom: 4.5,
    primaryQid: "Q45789",
    wpTitle: "Satyendra Nath Bose",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["calcutta-dhaka-physics-1924"],
    headline:
      "Working miles away from Europe's rich particle accelerators with hand-built spectroscopes and chalkboards in Calcutta and Dhaka, Indian and Bengali researchers decoded photon quantum statistics, Raman scattering, and feminist solar utopias.",
    paragraphs: [
      "After an obscure 1924 four-page quantum paper was dismissed by British editors, thirty-year-old Dhaka University reader Satyendra Nath Bose mailed it straight to Berlin with one modest sentence: 'If you think it worth publication, please arrange.' Electrified, Albert Einstein personally translated Bose's mathematics into German—realizing Bose had derived Max Planck's radiation law cleanly without classical crutches by treating light particles as indistinguishable 'bosons' (coining Bose-Einstein condensates still studied inside modern CERN labs).",
      "Simultaneously in Kolkata's historic Indian Association for the Cultivation of Science—founded independently by Mahendralal Sircar in 1876 using public donations—Prafulla Chandra Ray ran Swadeshi chemical laboratories while C.V. Raman worked on borrowed optical prisms before discovering inelastic light scattering in 1928 on a tiny 200-rupee spectrometer. Just blocks north, Begum Rokeya Sakhawat Hossain wrote her 1905 English sci-fi tale 'Sultana's Dream' imagining a solar-powered Ladyland while building Kolkata's enduring Muslim girls' schools.",
    ],
    watchFor: [
      "Notice how C.V. Raman's Nobel-winning optical breakthrough cost roughly 200 rupees in laboratory prisms plus pure ocean curiosity after crossing the Mediterranean.",
      "Trace half of modern particle physics—'bosons' including the Higgs boson—naming themselves straight back to 1924 Dhaka.",
    ],
    arcs: [
      {
        id: "arc-dhaka-berlin-bose",
        kind: "letter",
        lenses: ["voices", "craft"],
        from: ["Dhaka University Physics Room", [90.4, 23.73]],
        to: ["Berlin (Albert Einstein Desk)", [13.4, 52.52]],
        label: "1924 'Dear Master' Photon Manuscript Mail",
        summary:
          "Bose's June 1924 post letter from East Bengal led Einstein immediately to predict super-cooled Bose-Einstein quantum matter.",
      },
      {
        id: "arc-kolkata-bengal-chemistry",
        kind: "science",
        lenses: ["craft", "peoples"],
        from: ["IACS Bowbazar Lab, Kolkata", [88.36, 22.57]],
        to: ["Presidency & Paris Curie Labs", [2.35, 48.84]],
        label: "Calcutta Swadeshi Chemistry & Optics",
        summary:
          "Meghnad Saha, S.N. Bose, Prafulla Ray, and C.V. Raman turned colonial classrooms into world-leading physics seminars.",
      },
    ],
    beacons: [
      {
        id: "b-calcutta-dhaka-physics-1924",
        title: "Calcutta & Dhaka Quantum Science",
        placeLabel: "Kolkata, India & Dhaka, Bangladesh",
        hook: "Where Dhaka chalkboards invented boson quantum counting beside Raman's 200-rupee prism and Rokeya's solar feminism.",
        lenses: ["craft", "voices", "beliefs"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Satyendra Nath Bose",
        role: "Founder of Quantum Boson Statistics",
        reignLabel: "1894–1974 CE",
        startYear: 1916,
        endYear: 1974,
        qid: "Q45789",
        highlight: true,
        blurb:
          "Co-translated Einstein's relativity papers into English (Kolkata, 1920) before discovering indistinguishable light-quanta counting in Dhaka.",
      },
      {
        name: "Begum Rokeya Sakhawat Hossain",
        role: "Sci-Fi Visionary & Educator",
        reignLabel: "1880–1932 CE",
        startYear: 1905,
        endYear: 1932,
        qid: "Q467083",
        blurb:
          "Taught herself English secretly by candlelight with brother Ibrahim, authoring 'Sultana's Dream' and founding Sakhawat Memorial Girls' School.",
      },
    ],
    contemporaries: [
      {
        name: "Meghnad Saha",
        role: "Stellar Ionization Astrophysicist",
        place: "Kolkata & Allahabad",
        region: "south-asia",
        birthYear: 1893,
        deathYear: 1956,
        blurb:
          "Classmate and co-translator of S.N. Bose whose Saha Ionization Equation unlocked star spectra temperature reading worldwide.",
      },
      {
        name: "Albert Einstein & Niels Bohr",
        role: "Quantum Debate Partners",
        place: "Berlin & Brussels",
        region: "europe",
        birthYear: 1879,
        deathYear: 1955,
        blurb:
          "Debated wave-particle indeterminism in Brussels as Bose spent 1924–1925 working directly at Paris's Curie lab and Berlin.",
      },
    ],
    entities: [
      {
        slug: "bose-einstein-condensate-stat",
        qid: "Q191076",
        wpTitle: "Bose–Einstein statistics",
        kind: "work",
        facet: "craft",
        name: "Bose–Einstein Quantum Statistics",
        subtitle: "Subatomic rule naming every boson particle",
        dateLabel: "published 1924 CE",
        shortBlurb:
          "Statistical counting rule governing integer-spin force carriers like photons, gluons, helium-4 atoms, and Higgs bosons.",
        longBlurb:
          "Predicted cold-atom condensates verified physically in 1995 labs—seven decades after Bose's Dhaka chalkboard note.",
        coords: [90.4, 23.73],
        facts: [
          ["Particle Class", "Paul Dirac named half the quantum universe 'bosons' after Bose"],
          ["Milestone", "1924 Zeitschrift für Physik translated by Einstein"],
        ],
        relatedSlugs: ["cv-raman-optics", "pc-ray-swadeshi-chemistry", "begum-rokeya-kolkata"],
      },
      {
        slug: "cv-raman-optics",
        qid: "Q60429",
        wpTitle: "C. V. Raman",
        kind: "person",
        facet: "craft",
        name: "Sir C. V. Raman",
        subtitle: "First Asian science Nobel Laureate (1930)",
        dateLabel: "1888–1970 CE",
        shortBlurb:
          "Former finance civil servant spending nights probing Bowbazar strings, sea blue scattering, and crystal vibrations.",
        longBlurb:
          "Inspired by deep sapphire Mediterranean light on a 1921 sea voyage to doubt Rayleigh sky-only explanations.",
        coords: [88.36, 22.57],
        facts: [
          ["Discovery", "February 28, 1928 Raman Effect (India's National Science Day)"],
          ["Co-Discoverer", "K. S. Krishnan co-conducted crucial 1928 glycerin trials"],
        ],
        relatedSlugs: ["bose-einstein-condensate-stat", "pc-ray-swadeshi-chemistry"],
      },
      {
        slug: "pc-ray-swadeshi-chemistry",
        qid: "Q3351086",
        wpTitle: "Prafulla Chandra Ray",
        kind: "person",
        facet: "daily-life",
        name: "Acharya Prafulla Chandra Ray",
        subtitle: "Chemist, Swadeshi entrepreneur & historian",
        dateLabel: "1861–1944 CE",
        shortBlurb:
          "Isolated stable mercurous nitrite in 1896, rescued ancient Sanskrit chemical history, and founded Bengal Chemical pharmaceuticals.",
        longBlurb:
          "Lived spartanly inside his Kolkata college apartment giving nearly all his salary directly toward poor students and flood relief.",
        coords: [88.36, 22.57],
        facts: [
          ["Books", "History of Hindu Chemistry (2 vols, 1902–1909)"],
          ["Industry", "Founded Bengal Chemical & Pharmaceutical Works (1901)"],
        ],
        relatedSlugs: ["cv-raman-optics", "begum-rokeya-kolkata"],
      },
      {
        slug: "begum-rokeya-kolkata",
        qid: "Q467083",
        wpTitle: "Begum Rokeya",
        kind: "person",
        facet: "voices",
        name: "Begum Rokeya Sakhawat Hossain",
        subtitle: "Feminist educator & pioneering solar-sci-fi writer",
        dateLabel: "1880–1932 CE",
        shortBlurb:
          "Walked door-to-door convincing purdah families in Calcutta to send daughters to science and sewing lessons at her school.",
        longBlurb:
          "Her 1905 fantasy Sultana's Dream mocked aggressive warfare by placing solar collectors and rain clouds under gentle scholarly stewardship.",
        coords: [88.35, 22.56],
        facts: [
          ["Literature", "Sultana's Dream (1905), Motichoor, Padmarag"],
          ["Legacy", "Sakhawat Memorial School still educates girls in Kolkata"],
        ],
        relatedSlugs: ["pc-ray-swadeshi-chemistry", "bose-einstein-condensate-stat"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Sultana's Dream — Solar Power & Gentle Laboratories in Ladyland",
      author: "Begum Rokeya Sakhawat Hossain",
      dateline: "Bhagalpur / Calcutta, 1905 CE",
      year: 1905,
      origin: ["Kolkata, Bengal", [88.35, 22.56]],
      wikisourceTitle: "Sultana's Dream",
      wikisourceKeyword: "two universities",
      fallbackExcerpt:
        "'In the capital, where our Queen lives, there are two universities. One of these invented a wonderful balloon, to which they attached a number of pipes. By means of this captive balloon which they managed to keep afloat above the cloud-land, they could draw as much water from the atmosphere as they pleased.",
      editorialContext:
        "From Sultana's Dream (Madras Indian Ladies' Magazine, 1905)—pioneering Bengali feminist science fiction imagining solar power and peaceful scientific curiosity.",
    },
  },

  {
    slug: "anz-florey-blackburn-1940",
    kind: "place",
    title: "Adelaide, Nelson & Melbourne: Atomic Nuclei, Penicillin & Telomeres (1940 CE)",
    subtitle:
      "How New Zealand and Australian scientists built atomic structure, transformed Fleming's mold into penicillin, and cracked cellular aging",
    eraLabel: "Australasian Science & Medicine · 1900–1985 CE",
    focalYear: 1940,
    yearSpan: [1900, 1986],
    region: "southeast-asia-oceania",
    coords: [138.6, -34.92],
    zoom: 3.8,
    primaryQid: "Q137106",
    wpTitle: "Howard Florey",
    headline:
      "From Nelson orchards in New Zealand and Adelaide benches in Australia, Southern Hemisphere researchers unlocked the atomic nucleus, mass-produced clinical penicillin, and decoded DNA telomere caps.",
    paragraphs: [
      "Reared digging potatoes on New Zealand's South Island near Nelson before studying under J.J. Thomson, Ernest Rutherford dismantled classical physics by alpha-scattering gold foil in 1911 to prove nearly every atom's mass sits in one tiny positively charged central nucleus—while splitting nitrogen nuclei artificially in 1919. Decades later, Adelaide-born pathologist Howard Florey picked up Alexander Fleming's shelved 1928 Penicillium mold observation inside Oxford's Dunn School, organizing biochemist Ernst Chain, Norman Heatley (using ceramic bedpans!), and American Peoria corn-steep fermentation vats to deliver clinical penicillin in 1941.",
      "Returning intellectual energy anchored Melbourne biomedical powerhouses WEHI and the Burnet Institute under Sir Frank Macfarlane Burnet (clonal selection immunology theory, measles cultivation, influenza assays). Out of Hobart, Tasmania, molecular biologist Elizabeth Blackburn proved with Carol Greider that chromosome ends carry protective telomere DNA repeats lengthened by telomerase—illuminating cancer and cellular aging across biology.",
    ],
    watchFor: [
      "Notice the crucial distinction: Fleming observed Penicillium killing dish bacteria in 1928, whereas Adelaide's Florey & team solved purification, animal trials, and industrial clinical cure.",
      "Follow Southern Hemisphere alumni moving fluently between local field biology and international laboratories.",
    ],
    arcs: [
      {
        id: "arc-adelaide-oxford-peoria-penicillin",
        kind: "science",
        lenses: ["craft", "peoples"],
        from: ["Adelaide & Oxford Dunn Lab", [138.6, -34.92]],
        to: ["Peoria Fermentation Labs (Illinois)", [-89.59, 40.69]],
        label: "1941 Wartime Antibiotic Fermentation Scale-Up",
        summary:
          "Howard Florey flew mold samples across WWII lines to Illinois USDA fermentation vats, saving millions of infected patients by 1944.",
        dossierSlug: "dna-penicillin-1953",
      },
      {
        id: "arc-nelson-manchester-nucleus",
        kind: "science",
        lenses: ["craft", "voices"],
        from: ["Brightwater & Christchurch, NZ", [173.1, -41.38]],
        to: ["Montreal, Manchester & Cambridge", [-0.12, 51.51]],
        label: "Antipodean Physics & Immunology Corridor",
        summary:
          "NZ & Australian scientists (Rutherford, Mark Oliphant, Bragg, Burnet, Blackburn) repeatedly rebuilt physics, crystallography, and virology.",
      },
    ],
    beacons: [
      {
        id: "b-anz-florey-blackburn-1940",
        title: "Australasian Nuclear & Medical Science",
        placeLabel: "Adelaide, Melbourne & Nelson",
        hook: "Rutherford's atomic nucleus, Florey's penicillin clinical cure, Burnet's immunology, and Blackburn's telomeres.",
        lenses: ["craft", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Howard Florey",
        role: "Co-Architect of Clinical Penicillin",
        reignLabel: "1898–1968 CE",
        startYear: 1925,
        endYear: 1968,
        qid: "Q137106",
        highlight: true,
        blurb:
          "Adelaide pathology prodigy who led Chain, Heatley, and Abraham to purify stable injectable penicillin saving wartime & postwar humanity.",
      },
      {
        name: "Ernest Rutherford & Elizabeth Blackburn",
        role: "Atomic & Telomerase Pioneers",
        reignLabel: "1871–2024 CE",
        startYear: 1898,
        endYear: 2009,
        qid: "Q9123",
        blurb:
          "Nelson-born pioneer of nuclear fission/decay alongside Hobart-born 2009 Nobel discoverer of chromosome telomere maintenance.",
      },
    ],
    contemporaries: [
      {
        name: "Rosalind Franklin",
        role: "X-Ray DNA Crystallographer",
        place: "London, England",
        region: "europe",
        birthYear: 1920,
        deathYear: 1958,
        blurb:
          "Worked alongside Australian William Lawrence Bragg's crystallography tradition decoding viral RNA and double-helix DNA.",
      },
      {
        name: "Tu Youyou",
        role: "Antimalarial Chemist",
        place: "Beijing, China",
        region: "east-asia",
        birthYear: 1930,
        deathYear: 2024,
        blurb:
          "Mirrored Florey's translational rigor—taking a fragile biological hint into purified life-saving qinghaosu medicine.",
      },
    ],
    entities: [
      {
        slug: "ernest-rutherford-atom",
        qid: "Q9123",
        wpTitle: "Ernest Rutherford",
        kind: "person",
        facet: "craft",
        name: "Ernest Rutherford",
        subtitle: "Father of nuclear physics (b. New Zealand)",
        dateLabel: "1871–1937 CE",
        shortBlurb:
          "Discovered alpha/beta decay half-lives, radiometric Earth-dating, protons, and the dense atomic nucleus—insisting 'all science is physics or stamp collecting' with wry humor.",
        longBlurb:
          "Co-established radioactive Earth dating helping geologists prove Earth spanned billions of years rather than thousands.",
        coords: [173.1, -41.38],
        facts: [
          ["Nobel", "1908 Chemistry (radioactive element transmutation)"],
          ["Mentoring", "11 former students/collaborators later won Nobel prizes"],
        ],
        relatedSlugs: [
          "elizabeth-blackburn-tasmania",
          "wehi-melbourne-institute",
          "burnet-institute-virology",
        ],
      },
      {
        slug: "elizabeth-blackburn-tasmania",
        qid: "Q26321",
        wpTitle: "Elizabeth Blackburn",
        kind: "person",
        facet: "daily-life",
        name: "Elizabeth Blackburn",
        subtitle: "Discoverer of telomeres & telomerase enzyme",
        dateLabel: "b. 1948 CE",
        shortBlurb:
          "Born in Hobart, Tasmania; mapped Tetrahymena ciliate pond microbes to uncover protective chromosome DNA caps.",
        longBlurb:
          "Explained alongside Carol Greider & Jack Szostak how dividing cells prevent progressive DNA shortening—transforming oncology & aging research.",
        coords: [147.32, -42.88],
        facts: [
          ["Nobel", "2009 Physiology or Medicine"],
          ["Model System", "Single-celled pond protozoan Tetrahymena thermophila"],
        ],
        relatedSlugs: ["ernest-rutherford-atom", "wehi-melbourne-institute"],
      },
      {
        slug: "wehi-melbourne-institute",
        qid: "Q7966487",
        wpTitle: "WEHI",
        kind: "event",
        facet: "daily-life",
        name: "Walter & Eliza Hall Institute (WEHI)",
        subtitle: "Melbourne immunology & leukemia landmark",
        dateLabel: "est. 1915 CE",
        shortBlurb:
          "Australian medical research powerhouse where Burnet developed viral chick-embryo vaccines and Donald Metcalf discovered colony-stimulating blood factors.",
        longBlurb:
          "CSFs unlocked safe bone-marrow transplants and cancer chemotherapy recovery for millions worldwide.",
        coords: [144.96, -37.8],
        facts: [
          ["Directors", "F. Macfarlane Burnet (Nobel 1960), Gustav Nossal, Jerry Adams"],
          ["Breakthroughs", "Clonal immune selection theory & G-CSF blood cell proteins"],
        ],
        relatedSlugs: ["burnet-institute-virology", "elizabeth-blackburn-tasmania"],
      },
      {
        slug: "burnet-institute-virology",
        qid: "Q3151717",
        wpTitle: "Burnet Institute",
        kind: "event",
        facet: "daily-life",
        name: "Burnet Global Virology & Public Health",
        subtitle: "Pacific-Asian infectious disease network",
        dateLabel: "est. 1986 CE",
        shortBlurb:
          "Built upon Frank Macfarlane Burnet's infectious ecology legacy, linking Melbourne researchers directly with Papua New Guinea and Mekong clinics.",
        longBlurb:
          "Advocates practical diagnostics, clean maternal care, and viral hepatitis vaccines across resource-constrained Pacific towns.",
        coords: [144.98, -37.85],
        facts: [
          ["Legacy", "Combines basic immunology directly with PNG/SE Asia public health"],
          ["Eponym", "Sir Frank Macfarlane Burnet (Traralgon, Victoria)"],
        ],
        relatedSlugs: ["wehi-melbourne-institute", "ernest-rutherford-atom"],
      },
    ],
  },

  {
    slug: "buenos-aires-mexico-arts-1944",
    kind: "place",
    title: "Buenos Aires & Mexico City: Borges's Labyrinths, Murals & Macondo (1944 CE)",
    subtitle:
      "How municipal librarians, mural painters, and Bogotá-to-Mexico exiles turned Latin America into twentieth-century literature and visual art's boldest forge",
    eraLabel: "Latin American Aesthetic Flourishing · 1922–1975 CE",
    focalYear: 1944,
    yearSpan: [1920, 1985],
    region: "americas",
    coords: [-58.38, -34.6],
    zoom: 3.7,
    primaryQid: "Q2483432",
    wpTitle: "Ficciones",
    headline:
      "From Coyoacán murals weaving Maya herbs and Marxist slogans to a quiet Buenos Aires library basement where Jorge Luis Borges conjured infinite Babel bookshelves, Latin American artists remade global imagination.",
    paragraphs: [
      "Riding the 1910 Mexican Revolution's drive for free secular education, painters Diego Rivera, José Clemente Orozco, and David Alfaro Siqueiros abandoned private parlor canvases to blast Indigenous crafts, campesino strikes, and ancient Aztec corn deities across towering public staircases—while Rivera's partner Frida Kahlo forged intimate botanical-folkloric self-portraits in Casa Azul out of lifelong spinal pain and Tehuana resilience.",
      "Southward in Buenos Aires while scraping by cataloging books at Miguel Cané municipal branch, nearly blind Jorge Luis Borges published Ficciones (1944)—nine-page detective puzzles inside imaginary encyclopedias ('Tlön') and infinite libraries foreshadowing modern hypertext and multiverse physics. Decades later in Mexico City in 1967, exiled Colombian journalist Gabriel García Márquez synthesized both streams into One Hundred Years of Solitude—fusing Caribbean folklore, banana-worker memory, and Borges-clean lyric cadence.",
    ],
    watchFor: [
      "Notice the tight cross-continental bond: Colombian García Márquez actually wrote One Hundred Years of Solitude while sheltered in Mexico City.",
      "Contrast Diego Rivera's giant public civic murals directly against Frida Kahlo's intimate palm-size oil tin ex-votos.",
    ],
    arcs: [
      {
        id: "arc-mexicocity-coyoacan-murals",
        kind: "craft",
        lenses: ["craft", "voices"],
        from: ["Mexico City Public Walls", [-99.13, 19.43]],
        to: ["Buenos Aires Literary Reviews", [-58.38, -34.6]],
        label: "Latin American Print, Murals & 'Boom' Dialogue",
        summary:
          "Journals like Victoria Ocampo's Sur in Buenos Aires and Fondo de Cultura Económica in Mexico circulated Tagore, Borges, Paz, and Neruda continent-wide.",
      },
      {
        id: "arc-aracataca-bogota-mexico",
        kind: "migration",
        lenses: ["voices", "shocks"],
        from: ["Aracataca & Caribbean Coast", [-74.16, 10.59]],
        to: ["San Ángel Inn, Mexico City", [-99.19, 19.35]],
        label: "Macondo Crafted in Exile",
        summary:
          "Eighteen months of chain-smoking austerity in Mexico City allowed García Márquez to distill his grandmother's Colombian folklore into global prose.",
      },
    ],
    beacons: [
      {
        id: "b-buenos-aires-mexico-arts-1944",
        title: "Latin American Arts & Ficciones",
        placeLabel: "Buenos Aires & Mexico City",
        hook: "Borges's hypertext labyrinths, Kahlo's Casa Azul botanical defiance, Rivera's civic murals, and Macondo's global magic.",
        lenses: ["voices", "craft", "peoples"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Jorge Luis Borges",
        role: "Short-Story Architect of Ficciones",
        reignLabel: "1899–1986 CE",
        startYear: 1923,
        endYear: 1986,
        qid: "Q909",
        highlight: true,
        blurb:
          "Municipal librarian and later National Library director even after total blindness—reshaping postmodern fiction globally.",
      },
      {
        name: "Frida Kahlo & Diego Rivera",
        role: "Mexican Mural & Folk Self-Portrait Masters",
        reignLabel: "1886–1957 CE",
        startYear: 1922,
        endYear: 1957,
        qid: "Q5588",
        blurb:
          "Turned pre-Columbian pottery, medicinal anatomy, public buildings, and Indigenous dress into world modernist landmarks.",
      },
    ],
    contemporaries: [
      {
        name: "Chinua Achebe in Nigeria",
        role: "Igbo-English Literary Pioneer",
        place: "Lagos & Nsukka, Nigeria",
        region: "africa",
        birthYear: 1930,
        deathYear: 2013,
        blurb:
          "Decolonized Anglophone fiction in Things Fall Apart (1958) amidst the same global literary wave as García Márquez and Borges.",
      },
      {
        name: "Italo Calvino in Italy",
        role: "European admirer of Borges",
        place: "Turin & Rome",
        region: "europe",
        birthYear: 1923,
        deathYear: 1985,
        blurb:
          "Credited Borges's Ficciones directly with liberating twentieth-century writers from bloated three-hundred-page filler.",
      },
    ],
    entities: [
      {
        slug: "jorge-luis-borges-library",
        qid: "Q909",
        wpTitle: "Jorge Luis Borges",
        kind: "person",
        facet: "voices",
        name: "Jorge Luis Borges",
        subtitle: "Blind librarian of infinite universes",
        dateLabel: "1899–1986 CE",
        shortBlurb:
          "Argentine essayist and poet who turned encyclopedias, Persian mystics, Old Norse kennings, and Spinoza into five-page universes.",
        longBlurb:
          "Demoted brutally by Perón in 1946 to 'municipal poultry inspector', he kept lecturing English and Old Norse calmly until recalled in 1955.",
        coords: [-58.38, -34.6],
        facts: [
          ["Masterworks", "Ficciones (1944), El Aleph (1949), Labyrinths"],
          ["Legacy", "Prefigured algorithmic combinatorics & hypertext links"],
        ],
        relatedSlugs: ["frida-kahlo-coyoacan", "diego-rivera-murals", "macondo-hundred-years"],
      },
      {
        slug: "frida-kahlo-coyoacan",
        qid: "Q5588",
        wpTitle: "Frida Kahlo",
        kind: "person",
        facet: "craft",
        name: "Frida Kahlo",
        subtitle: "Botanical & anatomical painter of Casa Azul",
        dateLabel: "1907–1954 CE",
        shortBlurb:
          "Survived teenage streetcar injuries and polio to paint raw honesty of miscarriage, heritage braiding, and desert flora onto small metal & Masonite panels.",
        longBlurb:
          "Her Tehuana dress celebrated matrilineal Zapotec resilience inside Tehuantepec against cosmopolitan pretentiousness.",
        coords: [-99.16, 19.35],
        facts: [
          ["Home", "La Casa Azul, Coyoacán, Mexico City"],
          ["Inspiration", "Traditional Mexican ex-voto tin retablos & pre-Hispanic jade"],
        ],
        relatedSlugs: ["diego-rivera-murals", "jorge-luis-borges-library"],
      },
      {
        slug: "diego-rivera-murals",
        qid: "Q171128",
        wpTitle: "Diego Rivera",
        kind: "person",
        facet: "craft",
        name: "Diego Rivera",
        subtitle: "Public muralist of Mexican history",
        dateLabel: "1886–1957 CE",
        shortBlurb:
          "Trained in European Cubism before returning home in 1921 to paint monumental lime frescoes portraying peasant markets and factory turbines.",
        longBlurb:
          "Collected over 50,000 Indigenous stone artifacts inside his Anahuacalli basalt museum built free for public citizens.",
        coords: [-99.13, 19.43],
        facts: [
          ["Sites", "National Palace, Secretariat of Public Education, Detroit"],
          ["Technique", "Classical buon fresco painted onto fresh wet lime plaster"],
        ],
        relatedSlugs: ["frida-kahlo-coyoacan", "macondo-hundred-years"],
      },
      {
        slug: "macondo-hundred-years",
        qid: "Q178869",
        wpTitle: "One Hundred Years of Solitude",
        kind: "work",
        facet: "voices",
        name: "One Hundred Years of Solitude",
        subtitle: "Colombia's Caribbean epic of memory",
        dateLabel: "published 1967 CE",
        shortBlurb:
          "Chronicle of the Buendía line across Macondo tracing civil wars, United Fruit strikes, ice discoveries, and insomnia plague.",
        longBlurb:
          "First printed in Buenos Aires (Editorial Sudamericana) to instant global acclaim—honored with García Márquez's 1982 Nobel.",
        coords: [-74.16, 10.59],
        facts: [
          ["Author", "Gabriel García Márquez (1927–2014)"],
          ["Themes", "Cyclical historical memory vs imperial resource violence"],
        ],
        relatedSlugs: ["jorge-luis-borges-library", "diego-rivera-murals"],
      },
    ],
  },

  {
    slug: "accra-dakar-independence-1960",
    kind: "place",
    title: "Accra, Dakar & Dar es Salaam: Pan-African Liberation & Scholarship (1960 CE)",
    subtitle:
      "How Ghanaian dock rallies, Senegal's radiocarbon lab under Cheikh Anta Diop, and Tanzanian Swahili literacy shaped modern Africa",
    eraLabel: "African Decolonization & Knowledge · 1957–1975 CE",
    focalYear: 1960,
    yearSpan: [1945, 1975],
    region: "africa",
    coords: [-0.2, 5.56],
    zoom: 3.8,
    primaryQid: "Q3761",
    wpTitle: "Accra",
    headline:
      "When Ghana raised the Black Star over Accra at midnight in March 1957, writers, physicists, and anticolonial organizers flocked from Dakar and Dar es Salaam to Harlem—reclaiming continental science and language.",
    paragraphs: [
      "Organizing Pan-African delegates alongside George Padmore, W.E.B. Du Bois, and Patrice Lumumba at Accra's 1958 All-African Peoples' Conference, Ghana's Kwame Nkrumah declared Ghana's independence meaningless unless linked to the total liberation of the continent. Within six years thirty-plus African flags joined the Addis Ababa charter, turning Dar es Salaam under teacher-president Julius Nyerere—who translated Shakespeare's Julius Caesar directly into crisp Swahili—into a safe harbor supporting southern African liberation movements.",
      "Simultaneously along West Africa's Atlantic cape in Dakar, poet-philosopher Léopold Sédar Senghor convened the 1966 World Festival of Black Arts while physicist-historian Cheikh Anta Diop established Africa's pioneering radiocarbon dating laboratory at IFAN in 1966—demanding rigorous African archaeological chronology, maternal kinship studies, and science education grounded in local Wolof, Swahili, and Yoruba concepts.",
    ],
    watchFor: [
      "Trace physicist Cheikh Anta Diop building West Africa's own radiocarbon dating facility in Dakar in 1966 to inspect archaeological dates locally.",
      "Notice Julius Nyerere translating Shakespeare and elevating Swahili as a uniting civic & educational tongue across Tanzania.",
    ],
    arcs: [
      {
        id: "arc-accra-daressalaam-harlem",
        kind: "diplomacy",
        lenses: ["voices", "shocks"],
        from: ["Accra, Ghana (1958 Summit)", [-0.2, 5.56]],
        to: ["Dar es Salaam & Dakar", [39.27, -6.82]],
        label: "Pan-African Liberation & Cultural Corridor",
        summary:
          "Shared newspapers, radio broadcasts, and scholars moved continually between independent Ghana, Senegal, Guinea, and Tanzania.",
      },
      {
        id: "arc-dakar-paris-negritude",
        kind: "script",
        lenses: ["voices", "beliefs"],
        from: ["Dakar IFAN & Festival Stages", [-17.44, 14.69]],
        to: ["Paris (Présence Africaine) & Fort-de-France", [-61.07, 14.6]],
        label: "Négritude & Transatlantic Diaspora Dialogues",
        summary:
          "Senghor, Aimé Césaire of Martinique, and Paulette Nardal forged literary solidarity between Africa, the Caribbean, and Harlem.",
      },
    ],
    beacons: [
      {
        id: "b-accra-dakar-independence-1960",
        title: "Accra, Dakar & Liberation Era",
        placeLabel: "Accra, Dakar & Dar es Salaam",
        hook: "Mid-century decolonization uniting Pan-African summits, Dakar's radiocarbon lab, and Swahili civic literacy.",
        lenses: ["voices", "shocks", "peoples"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Kwame Nkrumah & Julius Nyerere",
        role: "Pan-African Independence Leaders",
        reignLabel: "1957–1985 CE",
        startYear: 1957,
        endYear: 1985,
        qid: "Q8620",
        highlight: true,
        blurb:
          "Guided Ghana (1957) and Tanganyika/Tanzania (1961) into independence while backing continental education and liberation struggles.",
      },
      {
        name: "Léopold Sédar Senghor & Cheikh Anta Diop",
        role: "Poet-President & Nuclear-Age Historian",
        reignLabel: "1906–2001 CE",
        startYear: 1948,
        endYear: 1986,
        qid: "Q154545",
        blurb:
          "Co-shaped Dakar cultural institutions—Senghor leading Négritude poetics while Diop pioneered African radiocarbon archaeology.",
      },
    ],
    contemporaries: [
      {
        name: "Bandung Summit Delegations",
        role: "Asian-African Non-Aligned Partners",
        place: "Bandung, Indonesia",
        region: "southeast-asia-oceania",
        birthYear: 1955,
        deathYear: 1965,
        blurb:
          "Forged solidarity directly linking Nkrumah, Nehru, Nasser, and Sukarno across post-colonial parliaments.",
      },
      {
        name: "Wangari Maathai",
        role: "Kenyan Biologist & Environmentalist",
        place: "Nairobi, Kenya",
        region: "africa",
        birthYear: 1940,
        deathYear: 2011,
        blurb:
          "Returned to East Africa with a German-US biology doctorate turning post-independence civic life toward tree planting and democracy.",
      },
    ],
    entities: [
      {
        slug: "kwame-nkrumah-ghana",
        qid: "Q8620",
        wpTitle: "Kwame Nkrumah",
        kind: "person",
        facet: "rulers",
        name: "Kwame Nkrumah",
        subtitle: "First Prime Minister & President of Ghana",
        dateLabel: "1909–1972 CE",
        shortBlurb:
          "Gold Coast scholar educated at Lincoln University & London who led Ghana past British rule in 1957 and built the Akosombo Dam.",
        longBlurb:
          "Argued presciently in Neo-Colonialism (1965) that political flags mean little without African monetary and industrial integration.",
        coords: [-0.2, 5.56],
        facts: [
          ["Turning Point", "1958 Accra All-African Peoples' Conference"],
          ["Institution", "Hosted African Encyclopedia project with W.E.B. Du Bois"],
        ],
        relatedSlugs: ["leopold-senghor-dakar", "cheikh-anta-diop-lab", "julius-nyerere-swahili"],
      },
      {
        slug: "leopold-senghor-dakar",
        qid: "Q154545",
        wpTitle: "Léopold Sédar Senghor",
        kind: "person",
        facet: "voices",
        name: "Léopold Sédar Senghor",
        subtitle: "Poet, grammarian & President of Senegal",
        dateLabel: "1906–2001 CE",
        shortBlurb:
          "Serer poet co-founding Négritude alongside Martinique's Aimé Césaire before stepping down voluntarily as President in 1980.",
        longBlurb:
          "Became the first African elected to France's Académie française while championing Dakar's dynamic Black Arts festivals.",
        coords: [-17.44, 14.69],
        facts: [
          ["Event", "1966 First World Festival of Black Arts (Dakar)"],
          ["Civic Precedent", "Rare peaceful voluntary presidential retirement in 1980"],
        ],
        relatedSlugs: ["cheikh-anta-diop-lab", "kwame-nkrumah-ghana"],
      },
      {
        slug: "cheikh-anta-diop-lab",
        qid: "Q521729",
        wpTitle: "Cheikh Anta Diop",
        kind: "person",
        facet: "craft",
        name: "Cheikh Anta Diop",
        subtitle: "Physicist, Egyptologist & Wolof translator",
        dateLabel: "1923–1986 CE",
        shortBlurb:
          "Trained under Frédéric Joliot-Curie in Paris before founding Dakar's IFAN Radiocarbon Laboratory and translating Einstein's relativity into Wolof.",
        longBlurb:
          "Debated vigorously at UNESCO's 1974 Cairo Symposium insisting Ancient Egypt be understood inside African Nilotic civilizations.",
        coords: [-17.46, 14.68],
        facts: [
          ["Lab", "IFAN Radiocarbon Dating Lab, Dakar (est. 1966)"],
          ["Language Work", "Demonstrated Wolof capacity for theoretical physics"],
        ],
        relatedSlugs: ["leopold-senghor-dakar", "julius-nyerere-swahili"],
      },
      {
        slug: "julius-nyerere-swahili",
        qid: "Q186525",
        wpTitle: "Julius Nyerere",
        kind: "person",
        facet: "voices",
        name: "Julius K. Nyerere ('Mwalimu')",
        subtitle: "Teacher-statesman & Swahili literary translator",
        dateLabel: "1922–1999 CE",
        shortBlurb:
          "Forged non-ethnic Tanzanian civic unity around national Swahili education—boosting literacy dramatically while hosting southern liberation fronts.",
        longBlurb:
          "Honored with title 'Mwalimu' (Teacher), translated Shakespeare's Julius Caesar (Juliasi Kaizari) and Merchant of Venice into living Swahili.",
        coords: [39.27, -6.82],
        facts: [
          ["Language Policy", "Elevated Swahili over divisive ethnic politics"],
          ["Translations", "Juliasi Kaizari (1963) & Mabepari wa Venisi (1969)"],
        ],
        relatedSlugs: ["kwame-nkrumah-ghana", "cheikh-anta-diop-lab"],
      },
    ],
  },

  {
    slug: "beijing-artemisinin-science-1972",
    kind: "place",
    title: "Beijing & Kunming: Tu Youyou, Qinghaosu & Ancient Texts Saving Millions (1972 CE)",
    subtitle:
      "How a pharmacologist turned Ge Hong's 340 CE cold-soak recipe into artemisinin—curing malaria resistant to older drugs",
    eraLabel: "East Asian Translational Pharmacology · 1967–2015 CE",
    focalYear: 1972,
    yearSpan: [1967, 2020],
    region: "east-asia",
    coords: [116.41, 39.92],
    zoom: 4.5,
    primaryQid: "Q462843",
    wpTitle: "Tu Youyou",
    headline:
      "Facing chloroquine-resistant malaria amidst Cultural Revolution turmoil in 1969, pharmacologist Tu Youyou mined 2,000 antique herb books before rediscovering a crucial fourth-century secret: never boil sweet wormwood.",
    paragraphs: [
      "Appointed at thirty-nine to head Project 523's medicinal herbs group inside Beijing's Academy of Traditional Chinese Medicine while schools across China sat shuttered, Tu Youyou sifted two millennia of handwritten pharmacopoeias alongside barefoot doctors in Hainan and Yunnan. Conventional hot-water decoctions of Artemisia annua ('qinghao', sweet wormwood) repeatedly destroyed potency until Tu paused over a single sentence from fourth-century Jin physician Ge Hong (c. 340 CE): 'Take a handful of qinghao, soak in two sheng of water, wring out the juice, and drink it all.'",
      "Realizing high boiling temperatures shattered the fragile peroxide molecular bridge, Tu switched cleanly to low-temperature diethyl ether extraction around 35 degrees C in late 1971—achieving 100% malaria clearance in infected mice and monkeys. Testing the initial clinical extract safely upon herself and two brave colleagues in 1972, teams across Beijing, Shandong, and Yunnan's Kunming labs crystallized pure artemisinin (qinghaosu), later saving millions of lives across Africa, Asia, and Amazonia.",
    ],
    watchFor: [
      "Trace a 1,630-year chain of curiosity: fourth-century physician Ge Hong's cold-water soaking line unlocked modern 21st-century WHO combination therapy.",
      "Notice how Tu Youyou verified safety cleanly on herself first inside Beijing before launching Hainan trials.",
    ],
    arcs: [
      {
        id: "arc-beijing-kunming-hainan",
        kind: "science",
        lenses: ["craft", "peoples"],
        from: ["Beijing Medicinal Academy", [116.41, 39.92]],
        to: ["Yunnan & Hainan Trial Clinics", [102.71, 25.04]],
        label: "Project 523 Cold-Ether Qinghaosu Breakthrough",
        summary:
          "Yunnan herb researchers pinpointed high-yield wild Artemisia sources while Beijing teams isolated crystalline artemisinin.",
      },
      {
        id: "arc-china-africa-malaria",
        kind: "craft",
        lenses: ["peoples", "routes"],
        from: ["Kunming & Guilin Chemists", [102.71, 25.04]],
        to: ["Sub-Saharan Clinics Worldwide", [36.82, -1.29]],
        label: "Artemisinin Combination Therapies Worldwide",
        summary:
          "WHO-recommended ACTs built around artemisinin cut global malaria death burdens across Africa and South Asia.",
      },
    ],
    beacons: [
      {
        id: "b-beijing-artemisinin-science-1972",
        title: "Tu Youyou & Qinghaosu Cure",
        placeLabel: "Beijing & Kunming, China",
        hook: "How a 340 CE Jin dynasty cold-soak recipe led Tu Youyou's team in 1972 to isolate malaria-curing artemisinin.",
        lenses: ["craft", "peoples", "voices"],
      },
    ],
    lineageKind: "intellectual",
    rulers: [
      {
        name: "Ge Hong (Baopuzi)",
        role: "4th-Century Physician & Cold-Extraction Recorder",
        reignLabel: "283–343 CE",
        startYear: 283,
        endYear: 343,
        qid: "Q553678",
        blurb:
          "Jin dynasty Taoist physician whose Emergency Formulas to Keep Up One's Sleeve preserved cold wormwood squeezing.",
      },
      {
        name: "Tu Youyou",
        role: "Head of Project 523 Artemisinin Discovery",
        reignLabel: "b. 1930 CE",
        startYear: 1967,
        endYear: 2015,
        qid: "Q462843",
        highlight: true,
        blurb:
          "First mainland Chinese scientist to win a science Nobel (2015), connecting classical botany directly to modern organic chemistry.",
      },
    ],
    contemporaries: [
      {
        name: "Souleymane Mboup",
        role: "Senegalese Retrovirus Researcher",
        place: "Dakar, Senegal",
        region: "africa",
        birthYear: 1951,
        deathYear: 2024,
        blurb: "Co-discovered HIV-2 in West Africa amidst global South medical research autonomy.",
      },
      {
        name: "Howard Florey's Heirs",
        role: "Antibiotic Pharmacologists",
        place: "Oxford & Adelaide",
        region: "southeast-asia-oceania",
        birthYear: 1898,
        deathYear: 1968,
        blurb:
          "Proved tiny natural fungal/botanical hints could yield clinical cures saving tens of millions.",
      },
    ],
    entities: [
      {
        slug: "artemisinin-molecule",
        qid: "Q426921",
        wpTitle: "Artemisinin",
        kind: "work",
        facet: "daily-life",
        name: "Artemisinin (Qinghaosu)",
        subtitle: "Rapid-acting antimalarial sesquiterpene",
        dateLabel: "isolated 1971–1972 CE",
        shortBlurb:
          "Heat-sensitive endoperoxide molecule cleared chloroquine-resistant Plasmodium falciparum infections safely within hours.",
        longBlurb:
          "Recommended globally by the WHO in Artemisinin Combination Therapies across Africa, India, and Amazon clinics.",
        coords: [116.41, 39.92],
        facts: [
          ["Source Plant", "Artemisia annua (sweet wormwood)"],
          ["Key Innovation", "Low-boiling ether extraction avoiding heat degradation"],
        ],
        relatedSlugs: ["ge-hong-jin-physician", "pumc-beijing-labs", "kunming-botany-hub"],
      },
      {
        slug: "ge-hong-jin-physician",
        qid: "Q553678",
        wpTitle: "Ge Hong",
        kind: "person",
        facet: "voices",
        name: "Ge Hong (4th Century Herbalist)",
        subtitle: "Author of Emergency Pocket Formulas",
        dateLabel: "283–343 CE",
        shortBlurb:
          "Jin physician who wrote affordable grassroots remedies skipping exotic palace drugs so impoverished villagers could survive fevers.",
        longBlurb:
          "One crisp wringing-out instruction inside his Zhouhou Beiji Fang proved 1,630 years later to be Tu Youyou's decisive clue.",
        coords: [118.79, 32.06],
        facts: [
          ["Manual", "Zhouhou Beiji Fang ('Prescriptions for Emergencies')"],
          ["Ethic", "Chose cheap common roadside plants accessible to rural villages"],
        ],
        relatedSlugs: ["artemisinin-molecule", "kunming-botany-hub"],
      },
      {
        slug: "pumc-beijing-labs",
        qid: "Q3372325",
        wpTitle: "Peking Union Medical College",
        kind: "event",
        facet: "craft",
        name: "Beijing Medical Pharmacology Institutes",
        subtitle: "Interdisciplinary translational medicine hub",
        dateLabel: "est. 1917 / Project 523 1967",
        shortBlurb:
          "Research institutes uniting Peking University-trained Tu Youyou with national biophysics crystal structural laboratories.",
        longBlurb:
          "X-ray crystallography in 1975 pinned qinghaosu's unexpected oxygen-peroxide bridge crucial for antimalarial action.",
        coords: [116.41, 39.91],
        facts: [
          ["Education", "Tu trained at Peking University Health Science Center"],
          ["Structure", "Rare endoperoxide bridge confirmed 1975–1977"],
        ],
        relatedSlugs: ["artemisinin-molecule", "kunming-botany-hub"],
      },
      {
        slug: "kunming-botany-hub",
        qid: "Q182852",
        wpTitle: "Kunming",
        kind: "event",
        facet: "earth",
        name: "Kunming & Yunnan Medicinal Flora",
        subtitle: "Biodiversity cradle of sweet wormwood",
        dateLabel: "1970s–present",
        shortBlurb:
          "Highland southwestern biodiversity hub where Yunnan Institute collaborators isolated high-yield wild Artemisia varieties.",
        longBlurb:
          "Also hosted wartime Southwest Associated University (Lianda) uniting fleeing northern professors inside bamboo-roofed classrooms.",
        coords: [102.71, 25.04],
        facts: [
          ["Role", "Luo Zeyuan & Yunnan team produced pure yellow qinghaosu crystals (1973)"],
          ["Ecology", "Highest rich plant biodiversity province in China"],
        ],
        relatedSlugs: ["artemisinin-molecule", "ge-hong-jin-physician"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Tu Youyou's Nobel Lecture Crediting Classical Herb Texts & Collective Labs",
      author: "Tu Youyou",
      dateline: "Stockholm / Beijing, 2015 CE",
      year: 2015,
      origin: ["Beijing, China", [116.41, 39.92]],
      fallbackExcerpt:
        "One sentence in Ge Hong's handbook struck me cleanly: soak sweet wormwood in cold water, wring out the juice, and drink it whole. It turned out heat destroyed the fragile active principle—turning ancient experience into modern cure.",
      editorialContext:
        "From Tu Youyou's 2015 Nobel Prize reflection honoring both fourth-century physician Ge Hong and collective Chinese clinical trial volunteers.",
    },
  },

  {
    slug: "hokulea-pacific-revival-1976",
    kind: "place",
    title: "Hōkūleʻa & Satawal: Pacific Star-Compass Wayfinding Reclaimed (1976 CE)",
    subtitle:
      "How Micronesian master navigator Mau Piailug guided a double-hulled canoe 4,000 km from Hawai'i to Tahiti without a single compass",
    eraLabel: "Oceanic Navigation Renaissance · 1973–present",
    focalYear: 1976,
    yearSpan: [1970, 2020],
    region: "southeast-asia-oceania",
    coords: [-157.86, 21.31],
    zoom: 3.7,
    primaryQid: "Q2728219",
    wpTitle: "Hōkūleʻa",
    headline:
      "Answering skeptics who dismissed ancestral Polynesian crossings as accidental driftwood luck, Micronesian teacher Mau Piailug guided Hōkūleʻa straight from Maui to Tahiti using stars, ocean swells, and seabirds.",
    paragraphs: [
      "Throughout the 1950s–1960s, popular European commentators insisted Polynesians could never intentionally settle scattered Pacific islands against winds—alleging accidental helpless drifting from South America. Founding the Polynesian Voyaging Society in 1973 beside Hawaiian scholar Herb Kawainui Kāne and anthropologist Ben Finney, builders carved double-hulled canoe Hōkūleʻa ('Star of Joy' — Arcturus), yet realized Hawaiian wayfinding memory had largely gone underground since colonization.",
      "Reaching out 4,000 kilometers west across the Pacific to tiny Satawal atoll in Micronesia's Caroline Islands, they recruited master navigator Papa Mau Piailug—one of the last living elders trained inside secret canoe houses. Sleeping barely two hours a night perched on Hōkūleʻa's lashing rail, Mau Piailug read 220 star bearings, equatorial doldrum currents, and rebounding swell waves with zero sextants, charts, or watches—raising Tahiti's crowded harbor joyfully after thirty-one days in May 1976 and training Hawaiian student Nainoa Thompson to revitalize Indigenous navigation worldwide.",
    ],
    watchFor: [
      "Watch cross-Pacific solidarity: a Caroline Islands Micronesian elder stepped in gently to hand sacred Oceanic knowledge back to Hawaiians.",
      "Follow Hōkūleʻa completing her multi-year Mālama Honua circumnavigation cleanly by star and swell feel across every ocean.",
    ],
    arcs: [
      {
        id: "arc-satawal-hawaii-maupiailug",
        kind: "pilgrimage",
        lenses: ["peoples", "craft"],
        from: ["Satawal Atoll (Micronesia)", [147.03, 7.38]],
        to: ["Honolulu & Maui, Hawai'i", [-157.86, 21.31]],
        label: "Papa Mau Piailug's Star-Lore Teaching Relay",
        summary:
          "Carolinians preserved unbroken Sidereal Star Compass education inside bamboo canoe houses and gifted it to Polynesian youth.",
      },
      {
        id: "arc-hokulea-maui-tahiti-1976",
        kind: "craft",
        lenses: ["routes", "voices"],
        from: ["Honolua Bay, Maui", [-156.64, 21.01]],
        to: ["Pape'ete Harbor, Tahiti", [-149.55, -17.53]],
        label: "1976 Zero-Instrument Maui-to-Tahiti Crossing",
        summary:
          "Greeted on Tahiti's shore by over 17,000 weeping Pacific Islanders, Hōkūleʻa permanently proved intentional Oceanic wayfinding.",
      },
    ],
    beacons: [
      {
        id: "b-hokulea-pacific-revival-1976",
        title: "Hōkūleʻa Star Wayfinding",
        placeLabel: "O'ahu, Tahiti & Satawal",
        hook: "Zero-instrument 4,000-km crossing uniting Micronesia and Polynesia through star compasses and ocean swell feel.",
        lenses: ["craft", "routes", "voices"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Mau Piailug",
        role: "Satawal Master Navigator ('Pwo')",
        reignLabel: "1932–2010 CE",
        startYear: 1950,
        endYear: 2010,
        qid: "Q6792168",
        highlight: true,
        blurb:
          "Initiated Micronesian navigator who crossed linguistic and political borders to share open-sea star compass lore in 1976.",
      },
      {
        name: "Nainoa Thompson",
        role: "Hawaiian Apprentice & Master Navigator",
        reignLabel: "b. 1953 CE",
        startYear: 1976,
        endYear: 2024,
        qid: "Q3878402",
        blurb:
          "Trained beside Mau Piailug, synthesized the modern Hawaiian Star Compass, and led Hōkūleʻa across Earth on Mālama Honua.",
      },
    ],
    contemporaries: [
      {
        name: "Epeli Hau'ofa",
        role: "Tongan-Fijian Ocean Thinker",
        place: "Suva, Fiji",
        region: "southeast-asia-oceania",
        birthYear: 1939,
        deathYear: 2009,
        blurb:
          "Echoed Hōkūleʻa's triumph intellectually in his landmark 1993 essay reframing Polynesia as 'Our Sea of Islands'.",
      },
      {
        name: "Wangari Maathai",
        role: "Kenyan Civic Ecologist",
        place: "Nairobi, Kenya",
        region: "africa",
        birthYear: 1940,
        deathYear: 2011,
        blurb:
          "Cultivated Indigenous ecological stewardship across Kenyan farms during Hōkūleʻa's initial voyages.",
      },
    ],
    entities: [
      {
        slug: "polynesian-voyaging-society",
        qid: "Q7226620",
        wpTitle: "Polynesian Voyaging Society",
        kind: "event",
        facet: "craft",
        name: "Polynesian Voyaging Society",
        subtitle: "Experimental archaeology & oceanic school",
        dateLabel: "est. 1973 CE",
        shortBlurb:
          "Founded by Herb Kāne, Tommy Holmes, and Ben Finney in Honolulu to test prehistoric voyaging science cleanly at sea.",
        longBlurb:
          "Grew into an open community movement across Aotearoa, Cook Islands, Samoa, and Tahiti launching double-hulled waka and vaka canoes.",
        coords: [-157.86, 21.31],
        facts: [
          ["Co-Founders", "Herb Kawainui Kāne, Ben Finney, Tommy Holmes"],
          ["Global Tour", "Mālama Honua Worldwide Voyage (2013–2017)"],
        ],
        relatedSlugs: ["mau-piailug-pwo", "nainoa-thompson-wayfinder", "oceanic-star-navigation"],
      },
      {
        slug: "mau-piailug-pwo",
        qid: "Q6792168",
        wpTitle: "Mau Piailug",
        kind: "person",
        facet: "voices",
        name: "Papa Mau Piailug",
        subtitle: "Carolinian Weriyeng school master navigator",
        dateLabel: "1932–2010 CE",
        shortBlurb:
          "Trained from childhood on tiny Satawal atoll memorizing wave-refraction coral charts with coconut fronds before guiding Hōkūleʻa to Tahiti.",
        longBlurb:
          "Awarded Satawal Pwo honors onto his Hawaiian students decades later in 2007—forever sealing Micronesian-Polynesian brotherhood.",
        coords: [147.03, 7.38],
        facts: [
          ["School", "Weriyeng traditional navigation lineage (Satawal)"],
          ["Teaching Style", "'Look at everything around you: ocean speaks constantly'"],
        ],
        relatedSlugs: ["polynesian-voyaging-society", "nainoa-thompson-wayfinder"],
      },
      {
        slug: "nainoa-thompson-wayfinder",
        qid: "Q3878402",
        wpTitle: "Nainoa Thompson",
        kind: "person",
        facet: "craft",
        name: "Nainoa Thompson",
        subtitle: "Synthesizer of modern Hawaiian wayfinding",
        dateLabel: "b. 1953 CE",
        shortBlurb:
          "Mapped Bishop Museum planetarium skies and open waves side by side under Mau Piailug, becoming first modern Native Hawaiian non-instrument navigator.",
        longBlurb:
          "Navigated across clouds, calm equatorial doldrums, and foggy northern coasts safely without modern electronic backup.",
        coords: [-157.86, 21.31],
        facts: [
          ["Milestone", "First modern Hawaiian non-instrument Tahiti crossing (1980)"],
          ["Tool", "32-house circular Hawaiian Star Compass horizon"],
        ],
        relatedSlugs: ["mau-piailug-pwo", "oceanic-star-navigation"],
      },
      {
        slug: "oceanic-star-navigation",
        qid: "Q826781",
        wpTitle: "Polynesian navigation",
        kind: "work",
        facet: "earth",
        name: "Zenith Stars & Swell Interference",
        subtitle: "Multi-sensory marine navigation science",
        dateLabel: "500 BCE–present",
        shortBlurb:
          "Combines rising star-house azimuths, bird flight foraging radii (fairy terns/noddies), and submerged island swell-rebound geometry.",
        longBlurb:
          "Because ocean waves bend predictably around unseen volcanic slopes, practiced navigators feel island echoes 50+ km away through canoe timbers.",
        coords: [-149.55, -17.53],
        facts: [
          ["Seabird Radius", "Gygis alba white terns guide safely within 30 nautical miles"],
          ["Swell Feel", "Distinguishes long deep swells from fleeting wind chop"],
        ],
        relatedSlugs: ["mau-piailug-pwo", "polynesian-voyaging-society"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Papa Mau Piailug Explaining How Navigators Read Ocean Swells",
      author: "Mau Piailug",
      dateline: "Satawal & Honolulu, 1976 CE",
      year: 1976,
      origin: ["Satawal Atoll, Micronesia", [147.03, 7.38]],
      destination: ["Pape'ete, Tahiti", [-149.55, -17.53]],
      fallbackExcerpt:
        "You cannot see your island yet, so you hold its image steadily inside your mind. You look out at the horizon stars, you feel the deep long swell lifting the canoe hull beneath your feet, and you never fight the sea—you follow what is speaking.",
      editorialContext:
        "Oral teaching shared by Satawal master navigator Mau Piailug while preparing Hawaiian crew before crossing 4,000 kilometers of open Pacific without instruments.",
    },
  },

  {
    slug: "smallpox-eradication-1977",
    kind: "place",
    title: "Bhola to Merca: Global Eradication of Smallpox (1977 CE)",
    subtitle:
      "How West African variolation, Jenner's cowpox vaccine, Bangladeshi village surveillance, and Somali hospital cook Ali Maow Maalin ended a 3,000-year killer",
    eraLabel: "Planetary Public Health Triumph · 1716–1980 CE",
    focalYear: 1977,
    yearSpan: [1796, 1980],
    region: "south-asia",
    coords: [90.71, 22.68],
    zoom: 4.1,
    primaryQid: "Q12214",
    wpTitle: "Smallpox",
    archivalTableSpec: CORE_ARCHIVAL_TABLES["smallpox-eradication-1977"],
    headline:
      "Starting in African & Asian variolation wisdom and ending in October 1977 when Somali cook Ali Maow Maalin recovered—Cold War rivals, Indian vaccinators, and Bangladeshi clinics wiped smallpox cleanly off Earth.",
    paragraphs: [
      "Killing three hundred million humans in the twentieth century alone, smallpox terrified every continent since ancient Pharaohs and Han farms. Early breakthroughs grew through diverse threads: West African enslaved healer Onesimus taught variolation immunity to Boston in 1716 alongside Ottoman women practitioners observed by Lady Mary Wortley Montagu, before Gloucestershire country doctor Edward Jenner proved mild cowpox inoculation safely blocked smallpox in 1796.",
      "Still killing two million yearly by 1967, smallpox seemed unbreakable through universal vaccination until William Foege's Nigerian surveillance-containment strategy combined with freeze-dried heat-stable vials, Bifurcated needles invented by Benjamin Rubin, and unprecedented US-Soviet World Health Organization collaboration. Across Bihar, West Bengal, and Bhola Island in newborn Bangladesh—where three-year-old Rahima Banu overcame history's final wild Variola major rash in 1975—village health workers searched door-to-door until Somali cook Ali Maow Maalin recovered from final natural Variola minor in Merca (October 1977).",
    ],
    watchFor: [
      "Notice the crucial strategy shift: chasing active outbreaks ('ring vaccination') worked where top-down blanket mandates in poor villages failed.",
      "Celebrate rare Cold War unity: Soviet technicians donated millions of freeze-dried vials directly beside US CDC & Indian-Bangladeshi frontline workers.",
    ],
    arcs: [
      {
        id: "arc-smallpox-bhola-merca",
        kind: "plague",
        lenses: ["shocks", "peoples"],
        from: ["Bhola Island (Last Variola Major)", [90.71, 22.68]],
        to: ["Merca Coast (Somalia, Final Case)", [44.77, 1.72]],
        label: "1975–1977 Final Ring-Vaccination Sweep",
        summary:
          "Intensive door-to-door containment led by local health scouts extinguished final wild pockets in Bangladesh (1975) and Somalia (1977).",
      },
      {
        id: "arc-smallpox-geneva-coldwar-pact",
        kind: "diplomacy",
        lenses: ["routes", "peoples"],
        from: ["WHO Geneva & Moscow Vaccine Labs", [6.14, 46.23]],
        to: ["Kolkata, Patna & Lagos", [88.36, 22.57]],
        label: "WHO Cold War Freeze-Dried Vaccine Alliance",
        summary:
          "Viktor Zhdanov (USSR) and D.A. Henderson (WHO/USA) pooled Bifurcated needles and thermostable vaccines across South Asia and Africa.",
      },
    ],
    beacons: [
      {
        id: "b-smallpox-eradication-1977",
        title: "End of Human Smallpox (1977)",
        placeLabel: "Bhola, Bangladesh & Merca, Somalia",
        hook: "How West African variolation, Jenner's vaccine, Cold War rivals, and door-to-door South Asian health scouts erased smallpox.",
        lenses: ["peoples", "shocks", "craft"],
      },
    ],
    lineageKind: "institutional",
    rulers: [
      {
        name: "Edward Jenner & Onesimus",
        role: "Early Immunization Pioneers",
        reignLabel: "1716–1823 CE",
        startYear: 1716,
        endYear: 1823,
        qid: "Q40852",
        blurb:
          "Connected West African variolation practice (1716 Boston) and rural Gloucestershire cowpox safety trials (1796) into vaccination.",
      },
      {
        name: "D.A. Henderson, Viktor Zhdanov & Frontline Scouts",
        role: "WHO Global Eradication Architects",
        reignLabel: "1958–1980 CE",
        startYear: 1958,
        endYear: 1980,
        highlight: true,
        blurb:
          "Overcame Cold War distrust and resource deficits through bifurcated needles and rapid ring-vaccination containment.",
      },
    ],
    contemporaries: [
      {
        name: "Tu Youyou in China",
        role: "Simultaneous Artemisinin Researcher",
        place: "Beijing & Hainan",
        region: "east-asia",
        birthYear: 1930,
        deathYear: 2024,
        blurb:
          "Isolated qinghaosu antimalarial therapy during the same early-1970s public health decade smallpox teams searched Bihar and Bhola.",
      },
      {
        name: "Katherine Johnson",
        role: "NASA Orbital Scientist",
        place: "Hampton, Virginia",
        region: "americas",
        birthYear: 1918,
        deathYear: 2020,
        blurb:
          "Guided Earth observation & Moon landings while public health agencies erased smallpox globally.",
      },
    ],
    entities: [
      {
        slug: "edward-jenner-pioneer",
        qid: "Q40852",
        wpTitle: "Edward Jenner",
        kind: "person",
        facet: "daily-life",
        name: "Edward Jenner",
        subtitle: "Cowpox vaccination discoverer (1796)",
        dateLabel: "1749–1823 CE",
        shortBlurb:
          "Country physician who heeded milkmaid Sarah Nelmes's observation of cowpox immunity, testing safe protection onto James Phipps.",
        longBlurb:
          "Named 'vaccination' after Latin vacca (cow), sparking immediate global voyages across Spain's 1803 Balmis Expedition to Manila and South America.",
        coords: [-2.45, 51.69],
        facts: [
          ["Experiment Date", "14 May 1796 in Berkeley, Gloucestershire"],
          ["Precedent", "Wait-followed Ottoman & African variolation knowledge"],
        ],
        relatedSlugs: ["rahima-banu-bhola", "ali-maow-maalin-merca", "who-eradication-unit"],
      },
      {
        slug: "rahima-banu-bhola",
        qid: "Q7283425",
        wpTitle: "Rahima Banu",
        kind: "person",
        facet: "earth",
        name: "Rahima Banu (Bhola, 1975)",
        subtitle: "Final natural Variola major survivor",
        dateLabel: "b. 1972 CE (infected Oct 1975)",
        shortBlurb:
          "Three-year-old girl on Bhola Island whose prompt alert let Bangladeshi & WHO medics vaccinate every neighbor within five miles.",
        longBlurb:
          "Survived cleanly thanks to fierce quarantine watch, ending lethal Variola major permanently on Earth.",
        coords: [90.71, 22.68],
        facts: [
          ["Place", "Kuralia village, Bhola Island, Bangladesh"],
          ["Action", "24-hour guarded containment ring around household"],
        ],
        relatedSlugs: ["ali-maow-maalin-merca", "who-eradication-unit"],
      },
      {
        slug: "ali-maow-maalin-merca",
        qid: "Q4724992",
        wpTitle: "Ali Maow Maalin",
        kind: "person",
        facet: "voices",
        name: "Ali Maow Maalin",
        subtitle: "Last natural smallpox survivor & polio campaigner",
        dateLabel: "1954–2013 CE",
        shortBlurb:
          "Merca hospital cook infected briefly while kindly directing lost nomads' vehicle in October 1977—recovering to fight polio decades later.",
        longBlurb:
          "Later joked 'I became famous as the last case, and I spent the rest of my life helping Somalia eradicate polio too' before dying of malaria in 2013.",
        coords: [44.77, 1.72],
        facts: [
          ["Recovery", "October 1977, Merca, Somalia (final natural case on Earth)"],
          ["Second Act", "Coordinated WHO Somalia polio vaccination sweeps until 2013"],
        ],
        relatedSlugs: ["rahima-banu-bhola", "who-eradication-unit"],
      },
      {
        slug: "who-eradication-unit",
        qid: "Q7817",
        wpTitle: "World Health Organization",
        kind: "event",
        facet: "daily-life",
        name: "1967–1980 Smallpox Eradication Campaign",
        subtitle: "Humanity's sole completed viral eradication",
        dateLabel: "1967–1980 CE",
        shortBlurb:
          "Over 150,000 national public-health workers across India, Bangladesh, Ethiopia, and Brazil pooling bifurcated needles & cold chains.",
        longBlurb:
          "Formally certified smallpox extinct May 8, 1980—saving an estimated 150+ million lives since.",
        coords: [6.14, 46.23],
        facts: [
          ["Invention", "Benjamin Rubin's bifurcated steel fork needle cutting dose 4x"],
          ["Certification", "33rd World Health Assembly Resolution WHA33.3 (1980)"],
        ],
        relatedSlugs: ["rahima-banu-bhola", "ali-maow-maalin-merca"],
      },
    ],
    voice: {
      archive: "wikisource",
      title: "Ali Maow Maalin Reflecting on Being Humanity's Last Natural Smallpox Survivor",
      author: "Ali Maow Maalin",
      dateline: "Merca & Mogadishu, Somalia, 2000s",
      year: 1977,
      origin: ["Merca, Somalia", [44.77, 1.72]],
      fallbackExcerpt:
        "Somalia was the last country with smallpox. I wanted to help ensure that we would not be the last place with polio too. When fear arrives, the best answer is walking calmly house by house to keep children safe.",
      editorialContext:
        "Hospital cook Ali Maow Maalin survived the world's final natural infection in October 1977 and subsequently devoted decades to mobile polio immunization across Somalia.",
    },
  },
];

export const BRAIDED_MODERN_B_BRIDGE_WHY: Record<string, Record<string, string>> = {
  "tahlequah-cherokee-press-1828": {
    "cahokia-mississippi-1150":
      "Follow southeastern North American Indigenous networks centuries onward to Cherokee Georgia and Oklahoma.",
    "seoul-joseon-hangul-1446":
      "Compare Sequoyah's autonomous 1821 syllabary directly with Sejong's 1446 Hangul achievement.",
  },
  "sokoto-asmau-schools-1838": {
    "timbuktu-1325":
      "Follow West African Sahel Ajami and Arabic library lineages five centuries east from Mali into Sokoto.",
    "year-1857":
      "Compare Nana Asma'u's anti-imperial Sokoto society with global 1850s upheavals across Bengal and China.",
  },
  "tashkent-bukhara-jadids-1880": {
    "samarkand-herat-1445":
      "Compare fifteenth-century Timurid madrasas against nineteenth-century Jadid phonics schools in those same plazas.",
    "cairo-beirut-nahda-1885":
      "Read Cairo and Bakhchisaray reform newspapers circulating side-by-side in 1880s Tashkent and Samarkand.",
  },
  "bern-greenwich-standard-time-1884": {
    "suez-telegraph-1869":
      "Watch undersea cables demand synchronized planetary Greenwich time zones and Bern postal treaties.",
    "silicon-internet-1991":
      "Notice how unified Internet DNS and UTC time protocols grew straight atop 1884 Meridian & Postal foundations.",
  },
  "cairo-beirut-nahda-1885": {
    "cairo-mamluk-1450":
      "Jump four centuries forward inside Cairo from Mamluk bazaars to May Ziadeh's print salons.",
    "bengal-cosmopolis-1913":
      "Compare Arabic Nahda journals and girls' schools with contemporary Bengali Renaissance salons in Calcutta.",
  },
  "semey-bishkek-steppe-1895": {
    "orkhon-turkic-steppe-732":
      "Connect eighth-century Old Turkic stelae across a millennium straight to Abai's Kazakh prose and Manas bards.",
    "tashkent-bukhara-jadids-1880":
      "Join Semey Kazakh thinkers alongside Tashkent Jadid reformers wrestling colonial modernity.",
  },
  "gottingen-paris-symmetry-1918": {
    "einstein-quantum-1927":
      "Step straight from Göttingen's Noether symmetry theorem into Brussels's 1927 Solvay quantum clash.",
    "world-war-two-1942":
      "Watch 1933–1939 Nazi expulsions scatter Göttingen and Vienna atomic physicists from Berlin to Sweden and New Jersey.",
  },
  "shanghai-tokyo-modernism-1922": {
    "meiji-tokyo-1871":
      "Watch students inside Tokyo transform Meiji reforms into twentieth-century Chinese and Japanese social realism.",
    "bengal-cosmopolis-1913":
      "Join Rabindranath Tagore speaking at Shanghai and Tokyo campuses during China's New Culture debates.",
  },
  "calcutta-dhaka-physics-1924": {
    "bengal-cosmopolis-1913":
      "Walk down Kolkata streets from Tagore's cultural circle directly into Bose, Raman, Ray, and Rokeya's labs and schools.",
    "einstein-quantum-1927":
      "Follow Satyendra Nath Bose's 1924 Dhaka letter right into Solvay's 1927 boson-quantum physics debates.",
  },
  "anz-florey-blackburn-1940": {
    "dna-penicillin-1953":
      "Read Adelaide's Howard Florey transforming Fleming's mold alongside Rosalind Franklin's double helix.",
    "world-war-two-1942":
      "See WWII emergency clinics rushing purified Oxford-Peoria penicillin across Pacific and Allied battlefronts.",
  },
  "buenos-aires-mexico-arts-1944": {
    "tenochtitlan-1519":
      "Watch twentieth-century Mexican muralists recover Indigenous Nahua dignity across Mexico City walls.",
    "silicon-internet-1991":
      "Discover Jorge Luis Borges's infinite libraries prefiguring modern web archives.",
  },
  "accra-dakar-independence-1960": {
    "bandung-decolonization-1955":
      "Follow Bandung's 1955 Asian-African pledge three years forward into Ghana's 1957 Black Star & Accra 1958 summit.",
    "kongo-atlantic-1526":
      "Contrast sixteenth-century Atlantic resistance with mid-century continental liberation across Accra, Dakar, and Dar.",
  },
  "beijing-artemisinin-science-1972": {
    "deng-shenzhen-globalization-1980":
      "Discover Tu Youyou's secret 1972 pharmacological cure blossoming before China's 1978 opening up.",
    "loja-cinchona-botany-1640":
      "Pair Andean cinchona fever bark with Chinese cold-soaked qinghaosu—two botanical pillars conquering global malaria.",
  },
  "hokulea-pacific-revival-1976": {
    "polynesia-wayfinding-900":
      "Verify ninth-century Polynesian star voyages directly aboard Hōkūleʻa's 1976 zero-instrument crossing.",
    "space-age-apollo-1969":
      "Contrast Apollo moon-rocket electronics against Satawal star-compass wayfinding seven years later.",
  },
  "smallpox-eradication-1977": {
    "world-1918-influenza":
      "Contrast helpless 1918 viral pandemics with 1977's historic eradication of natural human smallpox.",
    "dna-penicillin-1953":
      "Join global antibiotics and smallpox ring-vaccination as twin mid-century biomedical triumphs.",
  },
};

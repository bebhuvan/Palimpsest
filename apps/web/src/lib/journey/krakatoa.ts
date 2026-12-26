import type { Coords } from "@palimpsest/schema";
import type { HeardReport, Journey, JourneyMark, Palette } from "./types.ts";

// The site's proposed grammar: white land, one flat sea to a feeling.
const DAY: Palette = { ground: "#7cc6ec", sea: "#7cc6ec", land: "#ffffff" };
const ASH: Palette = { ground: "#b9afc6", sea: "#b9afc6", land: "#ffffff" };
const BLANK: Palette = { ground: "#ffffff", sea: "#ffffff", land: "#ffffff" };
const DARK: Palette = { ground: "#15181c", sea: "#15181c", land: "#15181c" };
const NIGHT: Palette = { ...DARK, land: "#2b3036" };
const SOUND: Palette = { ground: "#ffd06f", sea: "#ffd06f", land: "#ffffff" };
const AIR: Palette = { ground: "#e3f2fb", sea: "#7cc6ec", land: "#ffffff" };
const GREEN: Palette = { ground: "#e5f4e4", sea: "#a5dba4", land: "#ffffff" };
const RED: Palette = { ground: "#fde3dc", sea: "#f58d72", land: "#ffffff" };
const LIFE: Palette = { ground: "#a5dba4", sea: "#a5dba4", land: "#ffffff" };

const KRAKATOA: Coords = [105.423, -6.102];
const origin: JourneyMark = { name: "Krakatoa", at: KRAKATOA };
const lost: JourneyMark = { name: "Krakatoa", at: KRAKATOA, kind: "open" };

const RODRIGUES: JourneyMark = { name: "Rodrigues", at: [63.42, -19.71] };
const BATAVIA: JourneyMark = { name: "Batavia", at: [106.82, -6.13] };
const TOWNS: readonly JourneyMark[] = [
  { name: "Merak", at: [106.0, -5.93] },
  { name: "Anjer", at: [105.92, -6.06] },
  { name: "Caringin", at: [105.83, -6.36] },
  { name: "Telok Betong", at: [105.27, -5.45] },
  { name: "Ketimbang", at: [105.58, -5.78] },
];
const drowned = TOWNS.map(
  (t): JourneyMark => (t.name === "Ketimbang" ? t : { ...t, kind: "open" }),
);

const KARIMUNJAWA: JourneyMark = { name: "Karimunjawa", at: [110.43, -5.86] };
const PENANG: JourneyMark = { name: "Penang", at: [100.33, 5.41] };
const ACEH: JourneyMark = { name: "Aceh", at: [95.32, 5.55], side: "left" };
const ST_LUCIA: JourneyMark = { name: "St Lucia Bay", at: [117.9, 4.2] };
const MANILA: JourneyMark = { name: "Manila", at: [120.98, 14.6] };
const DALY_WATERS: JourneyMark = { name: "Daly Waters", at: [133.37, -16.25] };
const DIEGO_GARCIA: JourneyMark = { name: "Diego Garcia", at: [72.42, -7.31] };
const MAKASSAR: JourneyMark = { name: "Makassar", at: [119.43, -5.14] };
const TIMOR: JourneyMark = { name: "Timor", at: [124.9, -9.2] };

const reports: readonly HeardReport[] = [
  { place: "Karimunjawa", at: KARIMUNJAWA.at, took: "a ship in distress, and sent boats to help" },
  { place: "Penang", at: PENANG.at, took: "a salute from an American corvette" },
  { place: "Aceh", at: ACEH.at, took: "an attack on a fort, and put the troops under arms" },
  { place: "Manila", at: MANILA.at, took: "signals from a ship in distress" },
  { place: "Port Blair", at: [92.75, 11.67], took: "signals from a ship in distress" },
  { place: "Batticaloa, Ceylon", at: [81.69, 7.72], took: "thunder" },
  { place: "Daly Waters, Australia", at: DALY_WATERS.at, took: "the blasting of a rock" },
  { place: "Alice Springs, Australia", at: [133.88, -23.7], took: "a rifle shot" },
  { place: "Perth, Australia", at: [115.86, -31.95], took: "guns being fired inland" },
  { place: "Diego Garcia", at: DIEGO_GARCIA.at, took: "signals from a ship in distress" },
  { place: "Rodrigues", at: RODRIGUES.at, took: "heavy guns, somewhere to the east" },
];

export const KRAKATOA_JOURNEY: Journey = {
  slug: "krakatoa-1883",
  title: "Guns from the east",
  dek: "In August 1883 people on nearly a thirteenth of the earth’s surface heard the same sound. Most of them thought it was something close by.",
  description:
    "Krakatoa, 1883, told through the people who heard it: an ocean of mistaken guns, a wave in the air that lapped the earth, and 36,417 dead on the coasts beside it.",
  yearSpan: [1883, 2018],
  origin,
  before: [
    {
      id: "rodrigues",
      when: "Rodrigues, night of 26 August 1883",
      text: [
        "James Wallis is chief of police on a small island in the Indian Ocean. Several times in the night he hears reports from the east, “like the distant roars of heavy guns”.",
        "They keep coming, every three or four hours, until three the next afternoon.",
      ],
      cites: ["table-ix"],
      camera: { at: [63.8, -19.6], span: 480 },
      palette: DAY,
      marks: [RODRIGUES],
    },
    {
      id: "source",
      text: [
        "They are not guns. The sound has crossed 4,777 kilometres of ocean, from a volcano in the strait between Java and Sumatra.",
        "No sound had ever been known to carry so far.",
      ],
      cites: ["table-ix", "watchers"],
      camera: { at: [84, -11], span: 7200 },
      palette: DAY,
      marks: [RODRIGUES, origin],
    },
    {
      id: "may",
      when: "Sunda Strait, May 1883",
      text: [
        "Krakatoa had woken on 20 May. A week later an excursion party went out to see it.",
        "They found the island under fine white dust, with an explosion every five or ten minutes.",
      ],
      note: "Coastlines are modern. The island is a point, because the shape it had is gone.",
      cites: ["wikipedia"],
      camera: { at: [105.6, -6.0], span: 230 },
      palette: DAY,
      marks: [origin, ...TOWNS],
    },
    {
      id: "sunday",
      when: "Sunday 26 August, half past three",
      quote: {
        text: "a strange sound as of a mighty, crackling fire",
        by: "Captain W. J. Watson, the Charles Bal",
      },
      text: [
        "The last phase began at about one that afternoon. By a quarter past four Watson’s ship was ten miles south of the volcano. From about five, warm stones fell on her.",
      ],
      note: "The ship is placed from the bearing Watson gives for a quarter past four.",
      cites: ["watson", "wikipedia"],
      camera: { at: [105.5, -6.12], span: 90 },
      palette: ASH,
      marks: [origin, { name: "Charles Bal", at: [105.41, -6.27] }],
    },
    {
      id: "monday",
      when: "Monday 27 August, about six in the morning",
      quote: { text: "a lofty ridge of water many feet high", by: "An old Dutch pilot at Anjer" },
      text: [
        "The first of the great explosions came at half past five, the second at sixteen minutes to seven. Between them the sea came into Anjer, where the pilot had lived all his life.",
      ],
      cites: ["wikipedia", "van-sandick"],
      camera: { at: [105.72, -6.05], span: 120 },
      palette: ASH,
      marks: [origin, ...TOWNS.filter((t) => t.name !== "Telok Betong")],
    },
    {
      id: "telegram",
      when: "Batavia to Singapore, by telegraph, 27 August",
      quote: { text: "unable communicate with Anjer—fear calamity there", by: "Telegram" },
      text: [
        "In Batavia, 150 kilometres to the east, many of the gas lights had gone out in the night. By day it was almost dark.",
      ],
      cites: ["morgan", "living-age"],
      camera: { at: [106.1, -6.05], span: 240 },
      palette: ASH,
      marks: [
        { ...origin, side: "left" },
        { name: "Anjer", at: [105.92, -6.06], kind: "open" },
        BATAVIA,
      ],
    },
    {
      id: "explosion",
      figure: "10.02",
      text: [],
      cites: [],
      camera: { at: [105.5, -6.1], span: 240 },
      palette: BLANK,
      marks: [{ name: "", at: KRAKATOA }],
      front: [0, 130],
    },
    {
      id: "dark",
      when: "In the strait, half past eleven",
      quote: {
        text: "we were inclosed in a darkness that might almost be felt",
        by: "Captain Watson",
      },
      text: ["At noon his crew were groping their way about the deck. The ash shut out the day."],
      cites: ["watson"],
      camera: { at: [105.6, -6.0], span: 230 },
      palette: DARK,
    },
    {
      id: "sea",
      when: "Soon after ten",
      text: [
        "The sea had already wrecked Anjer and much of Telok Betong. Now came the largest wave. By the end Merak, Caringin and the villages between them were gone too.",
        "The waves carried the steamer Berouw nearly two miles inland up a valley. On both coasts 165 villages were destroyed.",
      ],
      note: "Reports of the time put the wave at about a hundred feet at Merak. Later researchers could not verify that; about fifteen metres was typical.",
      cites: ["living-age", "van-sandick", "volcanolive", "geoscopy"],
      camera: { at: [105.6, -6.0], span: 230 },
      palette: NIGHT,
      marks: drowned,
    },
    {
      id: "ketimbang",
      when: "Ketimbang, about noon",
      text: [
        "On the Sumatran side it was not only water. Hot ash came across the sea to Ketimbang and killed about a thousand people.",
        "About three thousand lived on the island of Sebesi. Nobody there survived.",
      ],
      cites: ["wikipedia"],
      camera: { at: [105.5, -5.9], span: 120 },
      palette: NIGHT,
      marks: [
        { name: "Ketimbang", at: [105.58, -5.78], kind: "open" },
        { name: "Sebesi", at: [105.49, -5.95], kind: "open", side: "left" },
      ],
    },
    {
      id: "saleh",
      when: "Tanjung Karang, Sumatra",
      quote: {
        original: "Lalu beberapa berpegang-pegangan, / Takut bercerai ia sekalian.",
        text: "They held on for dear life to one another",
        by: "Muhammad Saleh, translated by John McGlynn",
      },
      text: [
        "Muhammad Saleh was there. In Singapore, seven weeks later, he finished a long poem in Malay about what he had seen and the villages it had happened to. He names more than thirty.",
      ],
      cites: ["aveling"],
      camera: { at: [105.5, -5.8], span: 170 },
      palette: NIGHT,
      marks: [{ name: "Tanjung Karang", at: [105.26, -5.41], kind: "open" }],
    },
  ],
  toll: {
    total: 36417,
    text: "One mark for each person in the Dutch count, by the district they were counted in. Nearly all lived in the coastal towns and villages of Java and Sumatra.",
    after: "Some estimates are far higher. This is the number that was written down.",
    districts: [
      { name: "Banten", dead: 21565 },
      { name: "Lampung", dead: 12466 },
      { name: "Batavia", dead: 2350 },
      { name: "Bengkulu", dead: 34 },
      { name: "West Java", dead: 2 },
    ],
    cites: ["wikipedia", "morgan", "aveling"],
  },
  after: [
    {
      id: "sea-plays",
      when: "By telegraph, about noon on 28 August",
      quote: { text: "Where once Mount Krakatau stood the sea now plays", by: "Telegram" },
      text: [],
      cites: ["morgan"],
      camera: { at: [105.6, -6.0], span: 230 },
      palette: DARK,
      marks: [lost],
    },
    {
      id: "boats",
      when: "Karimunjawa, 570 kilometres away",
      text: [
        "The sound had been going out since Sunday. On the islands of Karimunjawa, that evening, people took it for a ship in distress and sent several boats out to help her.",
      ],
      note: "The ring is a sound leaving Krakatoa at 10.02. The mountain had been exploding since the day before, and some of these reports are of earlier blasts.",
      cites: ["table-ix"],
      camera: { at: [106, -6], span: 1500 },
      palette: SOUND,
      marks: [{ ...origin, side: "left" }, KARIMUNJAWA],
      front: [0, 570],
    },
    {
      id: "aceh",
      when: "Aceh, 1,700 kilometres",
      text: [
        "The Dutch were at war in Aceh. They supposed a fort was being attacked and put the troops under arms.",
        "At Penang it was taken for a salute from an American corvette.",
      ],
      cites: ["table-ix"],
      camera: { at: [103, -1], span: 4200 },
      palette: SOUND,
      marks: [origin, ACEH, PENANG],
      front: [570, 1730],
    },
    {
      id: "borneo",
      when: "North Borneo, 1,800 kilometres",
      text: [
        "Inland from St Lucia Bay, the people of a village that had killed the explorer Witti heard it and ran. They thought the British were coming for them “from the east and west coasts”.",
      ],
      note: "This is how a British report told it. We have found no account from the village itself.",
      cites: ["table-ix"],
      camera: { at: [106, -2], span: 4600 },
      palette: SOUND,
      marks: [origin, ACEH, PENANG, ST_LUCIA],
      front: [1730, 1900],
    },
    {
      id: "australia",
      when: "Daly Waters, Australia, 3,260 kilometres",
      text: [
        "At midnight on Sunday people here were woken by what sounded like the blasting of a rock. It came again on Monday morning, and went on for fifteen minutes.",
      ],
      cites: ["table-ix"],
      camera: { at: [109, -5], span: 6800 },
      palette: SOUND,
      marks: [origin, ACEH, PENANG, ST_LUCIA, MANILA, DALY_WATERS],
      front: [1900, 3300],
    },
    {
      id: "distress",
      when: "Diego Garcia, 3,650 kilometres",
      text: [
        "Over and over, people made the same guess. At Diego Garcia, at Manila, at Port Blair, they thought it was a ship calling for help.",
        "Two steamers put out from Makassar to look for the cause, and another from Timor.",
      ],
      cites: ["table-ix"],
      camera: { at: [100, -4], span: 7600 },
      palette: SOUND,
      marks: [
        origin,
        MANILA,
        DIEGO_GARCIA,
        MAKASSAR,
        TIMOR,
        { name: "Port Blair", at: [92.75, 11.67], side: "left" },
      ],
      front: [3300, 4000],
    },
    {
      id: "wallis",
      when: "Rodrigues, 4,777 kilometres",
      text: [
        "And the sound that left at two minutes past ten reached James Wallis about four hours later.",
      ],
      note: "Four hours is worked out from the distance and the speed of sound. Wallis did not time each report.",
      cites: ["table-ix"],
      camera: { at: [84, -11], span: 8200 },
      palette: SOUND,
      marks: [origin, DIEGO_GARCIA, RODRIGUES],
      front: [4000, 4777],
    },
    {
      id: "silent-wave",
      when: "Past the last place that heard it",
      text: [
        "The sound faded, but the push of air behind it did not. No ear could catch it now. It went on over Asia and Africa at about eleven hundred kilometres an hour.",
        "It crossed Tokyo six hours after the explosion and Vienna after ten. Nobody noticed, but the barometers recorded it.",
      ],
      cites: ["gabrielson", "strachey"],
      camera: { at: [88, 18] },
      palette: AIR,
      marks: [
        origin,
        { name: "Tokyo", at: [139.75, 35.69] },
        { name: "Vienna", at: [16.37, 48.21], side: "left" },
      ],
      front: [4777, 11000],
    },
    {
      id: "antipode",
      when: "18 hours",
      text: [
        "Eighteen hours out, the ring had passed the widest part of the earth and was closing. It met itself over Colombia, north of Bogotá, the point exactly opposite Krakatoa.",
        "Then it opened again and started home.",
      ],
      note: "The ring’s position is worked out from the lap times Richard Strachey published that December.",
      cites: ["strachey", "gabrielson"],
      camera: { at: [-62, 14] },
      palette: AIR,
      marks: [
        { name: "New York", at: [-74.0, 40.7] },
        { name: "Opposite Krakatoa", at: [-74.58, 6.1] },
      ],
      front: [11000, 20015],
    },
    {
      id: "seven",
      when: "Glasgow, five days",
      text: [
        "It crossed Glasgow eleven hours after the explosion. It came back from the other side fourteen hours after that, and then it came round again.",
        "The barograph there marked it seven times. The last was five days after the explosion.",
      ],
      passages: { place: "Glasgow", hours: [11, 25, 48, 59, 84, 94, 121] },
      cites: ["gabrielson"],
      camera: { at: [10, 38] },
      palette: AIR,
      marks: [{ name: "Glasgow", at: [-4.25, 55.86] }],
      front: [20015, 52000],
    },
    {
      id: "green-sun",
      when: "2 to 10 September",
      text: [
        "The dust went round more slowly, from east to west, in about thirteen days. Under it the sun changed colour.",
        "It was blue over Trinidad and Panama on 2 September and green at Honolulu on the 5th. By the 9th and 10th green and blue suns were being seen over nearly the whole of India.",
      ],
      cites: ["living-age", "volcanocafe"],
      camera: { at: [-128, 12] },
      palette: GREEN,
      marks: [
        { name: "Trinidad", at: [-61.4, 10.5], kind: "sun", side: "left" },
        { name: "Honolulu", at: [-157.86, 21.31], kind: "sun" },
      ],
    },
    {
      id: "red-sky",
      when: "November and December",
      quote: {
        text: "the glow is intense; that is what strikes everyone",
        by: "Gerard Manley Hopkins, in a letter to Nature",
      },
      text: [
        "By the end of November the haze had reached the north, and evenings burned long after sunset. William Ascroft stood on the bank of the Thames on the 26th and sketched the sky as it changed.",
        "The next evening, in New York and Connecticut, fire brigades were called out to it.",
      ],
      cites: ["morgan", "volcanocafe", "hamblyn"],
      camera: { at: [-38, 38] },
      palette: RED,
      marks: [
        { name: "London", at: [-0.12, 51.5] },
        { name: "New Haven", at: [-72.93, 41.31], side: "left" },
      ],
    },
    {
      id: "pumice",
      when: "The Indian Ocean, 1884",
      text: [
        "Pumice floats. Fields of it drifted on the ocean for months, and some crossed to Africa.",
        "Human remains are reported to have come ashore with it there, up to a year after the eruption.",
      ],
      note: "The accounts of remains are second-hand in the sources we could read.",
      cites: ["wikipedia", "futility"],
      camera: { at: [74, -8], span: 8200 },
      palette: DAY,
      marks: [lost],
    },
    {
      id: "spider",
      when: "Krakatoa, May 1884",
      quote: {
        text: "I only discovered one microscopic spider—only one; this strange pioneer of the renovation was busy spinning its web",
        by: "A naturalist with the French expedition",
      },
      text: [
        "A piece of the old island still stood, buried in ash. Nine months after the explosion, that spider was the one living thing he found on it.",
        "Two years later there were fifteen kinds of plant. In 1897 there were forty-nine, and by 1928 nearly three hundred.",
      ],
      cites: ["wilson"],
      camera: { at: [105.5, -6.08], span: 110 },
      palette: LIFE,
      marks: [{ name: "One spider", at: [105.44, -6.15] }],
    },
    {
      id: "child",
      when: "Anak Krakatau, December 2018",
      text: [
        "By 1930 a new volcano had come up through the water where the old one fell in. It is called Anak Krakatau, the child of Krakatoa.",
        "In December 2018 part of it slid into the sea. The wave killed 437 people on the same coasts. No warning was given.",
      ],
      cites: ["wilson", "geoscopy"],
      camera: { at: [105.6, -6.0], span: 230 },
      palette: DAY,
      marks: [{ name: "Anak Krakatau", at: KRAKATOA }],
    },
  ],
  reports,
  doors: [
    {
      href: "/dossier/tambora-1815",
      kicker: "Dossier",
      title: "Tambora, 1815",
      meta: "The larger eruption, before the telegraph",
    },
    {
      href: "/dossier/suez-telegraph-1869",
      kicker: "Dossier",
      title: "Suez and the telegraph",
      meta: "The wires the news went out on",
    },
    {
      href: "/atlas?year=1883",
      kicker: "The globe",
      title: "The rest of the world in 1883",
      meta: "Who ruled, traded and wrote that year",
    },
  ],
  sources: [
    {
      id: "table-ix",
      title:
        "G. J. Symons (ed.), The Eruption of Krakatoa, and Subsequent Phenomena (Royal Society, 1888), Table IX: places where the sounds were heard, in a modern transcription",
      url: "https://www.universalcompendium.com/tables/science/krak.htm",
      license: "Report in the public domain",
    },
    {
      id: "watchers",
      title: "The Watchers, on the Royal Society’s record of the sound at Rodrigues",
      url: "https://watchers.news/epicenter/detonations-from-krakatoa-on-26-and-27-august-1883-were-heard-over-nearly-one-thirteenth-of-the-globe-as-far-as-rodrigues-about-4800-km-away-where-the-chief-of-police-logged-roars-like-heavy-guns-u/",
      license: "Consulted for facts",
    },
    {
      id: "wikipedia",
      title: "1883 eruption of Krakatoa, Wikipedia: course of the eruption and deaths by district",
      url: "https://en.wikipedia.org/wiki/1883_eruption_of_Krakatoa",
      license: "CC BY-SA 4.0",
    },
    {
      id: "watson",
      title:
        "Captain W. J. Watson’s letter on the voyage of the Charles Bal, 1883, reprinted by Scientific American",
      url: "https://blogs.scientificamerican.com/history-of-geology/august-27-1883-krakatoa/",
      license: "Letter in the public domain",
    },
    {
      id: "van-sandick",
      title:
        "Eyewitness accounts from Anjer and Telok Betong, after Simkin and Fiske, Krakatau 1883 (1983)",
      url: "https://www.vansandick.com/familie/links/vulcaan2.php",
      license: "Quoted briefly",
    },
    {
      id: "morgan",
      title:
        "Monique R. Morgan, “The Eruption of Krakatoa (also known as Krakatau) in 1883”, BRANCH",
      url: "https://branchcollective.org/?ps_articles=monique-morgan-the-eruption-of-krakatoa-also-known-as-krakatau-in-1883",
      license: "Telegrams of 1883 in the public domain",
    },
    {
      id: "living-age",
      title: "“Krakatoa”, Littell’s Living Age, volume 180, issue 2332, Wikisource",
      url: "https://en.wikisource.org/wiki/Littell's_Living_Age/Volume_180/Issue_2332/Krakatoa",
      license: "Public domain",
    },
    {
      id: "volcanolive",
      title: "John Seach, Krakatau Volcano, 1883 Eruption",
      url: "https://volcanolive.com/krakatau1883.html",
      license: "Consulted for facts",
    },
    {
      id: "geoscopy",
      title: "Krakatoa Eruption 1883: Loudest Sound in History, Fact-Checked, Geoscopy",
      url: "https://geoscopy.com/krakatoa-1883-eruption/",
      license: "Consulted for facts",
    },
    {
      id: "aveling",
      title:
        "Harry Aveling, review of Muhammad Saleh, Krakatau: The Tale of Lampung Submerged (Syair Lampung Karam), International Journal of Asia Pacific Studies 12.2 (2016)",
      url: "https://ijaps.usm.my/wp-content/uploads/2016/06/Art5.pdf",
      license: "Poem in the public domain; one translated line quoted from John McGlynn",
    },
    {
      id: "gabrielson",
      title: "Thomas B. Gabrielson, “Krakatoa and the Royal Society”, Acoustics Today 6 (2010)",
      url: "https://acousticstoday.org/wp-content/uploads/2019/07/KRAKATOA-AND-THE-ROYAL-SOCIETY-THE-KRAKATOA-EXPLOSION-OF-1883-Thomas-B.-Gabrielson.pdf",
      license: "Consulted for facts",
    },
    {
      id: "strachey",
      title:
        "Richard Strachey, note on the barometric disturbances of August 1883, Nature 29 (20 December 1883)",
      url: "https://www.nature.com/articles/029181a0.pdf",
      license: "Public domain",
    },
    {
      id: "volcanocafe",
      title: "Krakatoa skies: when the Sun turned blue, VolcanoCafe",
      url: "https://www.volcanocafe.org/krakatoa-skies-when-the-sun-turned-blue/",
      license: "Consulted for facts; Hopkins in the public domain",
    },
    {
      id: "hamblyn",
      title: "Richard Hamblyn, “The Krakatoa Sunsets”, The Public Domain Review (2012)",
      url: "https://publicdomainreview.org/essay/the-krakatoa-sunsets/",
      license: "Consulted for facts; Hopkins in the public domain",
    },
    {
      id: "futility",
      title: "Casualties, Futility Closet, after Simon Winchester, Krakatoa",
      url: "https://www.futilitycloset.com/2026/02/20/casualties/",
      license: "Consulted for facts",
    },
    {
      id: "wilson",
      title: "Edward O. Wilson, “Krakatau”, from The Diversity of Life",
      url: "https://loa-shared.s3.amazonaws.com/static/pdf/Wilson-Krakatau.pdf",
      license: "Quoted briefly",
    },
  ],
};

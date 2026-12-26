import type { Coords, Qid, WorldRegion } from "@palimpsest/schema";

/**
 * Where Wikidata, or a rule of ours applied to it, says something wrong about a person of the age.
 * Each was found by reading the lists the build makes (2026-12-26).
 */

/** People the regions' plain boxes put on the wrong side of a line, by the region they belong to. */
const REGIONS: Partial<Record<WorldRegion, readonly Qid[]>> = {
  "west-asia-north-africa": [
    "Q458365", // Himilco
    "Q36456", // Hannibal
    "Q172048", // Terence
    "Q185101", // Hamilcar Barca
    "Q170512", // Apuleius
    "Q1752", // Macrinus
    "Q9294", // Ibn Khaldun
    "Q34670", // Albert Camus
    "Q59180", // Diogenes of Sinope
    "Q185126", // Mithridates VI of Pontus
    "Q1972824", // Ketevan the Martyr
  ],
  africa: [
    "Q262589", // Tewodros II
    "Q2736541", // Zoskales
    "Q546639", // Kashta
    "Q460342", // Amda Seyon I
    "Q1270024", // Gudit
  ],
  "east-asia": [
    "Q320122", // Songtsän Gampo
    "Q558271", // Langdarma
    "Q1391159", // Tonmi Sambhota
    "Q58431", // Milarepa
    "Q379577", // Marpa Chokyi Lodro
    "Q25260", // 1st Dalai Lama
    "Q323439", // Tsongkhapa
    "Q25252", // Ngawang Lobzang Gyatso
    "Q25256", // Sonam Gyatso
    "Q25259", // Gedun Gyatso
    "Q25248", // Jamphel Gyatso
    "Q25238", // Thubten Gyatso
  ],
  "southeast-asia-oceania": [
    "Q470978", // Alaungpaya
    "Q796571", // Bodawpaya
    "Q574358", // Mindon Min
    "Q1207428", // Trung sisters
    "Q702734", // Lý Thường  Kiệt
  ],
  europe: [
    "Q262884", // Alexander V
    "Q440558", // Cyril Lucaris
    "Q214622", // Nikos Kazantzakis
    "Q160478", // Odysseas Elytis
    "Q212872", // Alcaeus of Mytilene
    "Q311835", // Pittacus of Mytilene
    "Q83406", // Spartacus
    "Q1777", // Maximinus Thrax
    "Q239260", // Pyotr Bagration
    // Born in Russia, no farther east than the Urals.
    "Q467438", // Stephen of Perm
    "Q469684", // Yerofey Khabarov
    "Q270275", // Gavrila Derzhavin
    "Q1079586", // Ivan Polzunov
    "Q189665", // Ivan Goncharov
    "Q191598", // Nikolay Karamzin
    "Q381482", // Hyacinth
    "Q270336", // Aleksandr Aleksandrov
    "Q7315", // Pyotr Ilyich Tchaikovsky
    "Q192331", // Nikolay Chernyshevsky
    "Q193064", // Ivan Shishkin
    "Q204138", // Viktor Vasnetsov
    "Q221723", // Vladimir Bekhterev
    "Q318427", // Mikhail Nesterov
    "Q467705", // Vladimir Markovnikov
    "Q380243", // Ivan Sechenov
    "Q561659", // John of Kronstadt
    "Q719418", // Vasilij Vasilʹevič Rozanov
    "Q132899", // Vyacheslav Molotov
    "Q48211", // Alexander Kerensky
    "Q192279", // Aleksey Tolstoy
    "Q48990", // Nikolay Semyonov
    "Q207682", // Sergei Kirov
    "Q185024", // Ivan Konev
    "Q185110", // Igor Kurchatov
    "Q189164", // Feodor Chaliapin
    "Q294339", // Alexei Rykov
    "Q283451", // Mikhail Suslov
    "Q319816", // Pitirim Sorokin
    "Q48067", // Dmitriy Ustinov
    "Q213997", // Alexander Grin
    "Q55195", // Vsevolod Pudovkin
    "Q165721", // Vsevolod Meyerhold
    "Q48047", // Boris Shaposhnikov
    "Q157615", // Andrey Vlasov
    "Q368072", // Lidia Ruslanova
    "Q234765", // Nadezhda Mandelstam
    "Q291310", // Alexander Ilyich Yegorov
  ],
};

/** People placed at the middle of a whole country or empire, or in the wrong one. */
const PLACES: Readonly<Record<Qid, { region: WorldRegion; coords: Coords }>> = {
  // Bilal ibn Ribah: born in Mecca.
  Q493136: { region: "west-asia-north-africa", coords: [39.826, 21.423] },
  // Khalid ibn al-Walid: Mecca.
  Q26918: { region: "west-asia-north-africa", coords: [39.826, 21.423] },
  // Şehsuvar Sultan: lived at the palace in Istanbul.
  Q623087: { region: "west-asia-north-africa", coords: [28.976, 41.012] },
  // Ivan Argunov: grew up in Saint Petersburg.
  Q948370: { region: "europe", coords: [30.3, 59.95] },
  // Afanasy Fet: born near Mtsensk.
  Q314212: { region: "europe", coords: [36.57, 53.28] },
  // Golda Meir: born in Kyiv.
  Q42992: { region: "europe", coords: [30.524, 50.45] },
  // Lucy Terry: taken from Africa as an infant; lived at Deerfield, Massachusetts.
  Q3381321: { region: "americas", coords: [-72.605, 42.545] },
  // Victor I: born at Leptis Magna.
  Q127989: { region: "west-asia-north-africa", coords: [14.293, 32.638] },
  // Gelasius I: Roman Africa: Carthage.
  Q162135: { region: "west-asia-north-africa", coords: [10.323, 36.853] },
};

const MOVED: ReadonlyMap<Qid, { region: WorldRegion; coords?: Coords }> = new Map([
  ...Object.entries(REGIONS).flatMap(([region, qids]) =>
    qids.map((qid) => [qid, { region: region as WorldRegion }] as const),
  ),
  ...Object.entries(PLACES).map(([qid, place]) => [qid as Qid, place] as const),
]);

/** A person with their region, and their place where it was wrong too, put right. */
export function placed<P extends { qid: Qid; region: WorldRegion; coords: Coords }>(person: P): P {
  return { ...person, ...MOVED.get(person.qid) };
}

/** Wikidata's one-line descriptions that praise, ramble or slip, said plainly. */
export const PLAIN_ROLES: Readonly<Record<string, string>> = {
  bhasa: "Early Indian playwright in Sanskrit",
  "ching-shih": "Chinese pirate leader",
  "dandin-q1190757": "Sanskrit grammarian and author of prose romances",
  "hattori-hanzo": "Samurai of the Sengoku era",
  "henri-fayol": "French mining engineer and theorist of business administration",
  "jahan-shah": "Ruler of the Qara Qoyunlu",
  jayadeva: "12th-century Sanskrit poet of the Gita Govinda",
  "juan-diego-cuauhtlatoatzin": "First Indigenous saint of the Americas",
  "malik-shah-i": "Sultan of the Seljuk Empire",
  "mithridates-ii-of-parthia": "King of the Parthian Empire",
  "mori-motonari": "Daimyō in the west Chūgoku region of Japan in the 16th century",
  "nizamuddin-auliya": "Indian Sufi saint of Delhi",
  "okubo-toshimichi": "Samurai of Satsuma and leader of the Meiji Restoration",
  "orodes-ii-of-parthia": "King of the Parthian Empire",
  "saigo-takamori": "Samurai of Satsuma and leader of the Meiji Restoration",
  "shri-ramanujacharya": "Philosopher of the Vishishtadvaita Vedanta school",
  "sunan-gunungjati": "Sufi saint and preacher in Java",
  tahirih: "Poet and theologian of the Bábí faith in Iran",
  "uzun-hassan": "Ruler of the Aq Qoyunlu",
  "xi-shi": "One of the Four Beauties of ancient China",
  "youssef-ibn-tashfin": "Leader of the Almoravid dynasty and founder of Marrakesh",
};

/** People whose listed first language is not the one their own people named them in. */
export const OTHER_TONGUE: ReadonlySet<Qid> = new Set<Qid>([
  "Q1849933", // Sheikh Mansur
  "Q135392", // Shoqan Walikhanov
  "Q152293", // Aram Khachaturian
  "Q152738", // Anastas Mikoyan
  "Q48112", // Ivan Bagramyan
  "Q326766", // Musa Cälil
  "Q181878", // Rani Lakshmibai
  "Q25248", // Jamphel Gyatso
  "Q25246", // Dalai Lama 09 Lungtok Gyatso
]);

/** Pictures that show a map, a coat of arms, a signature, or a figure nobody can name. */
export const NOT_A_PORTRAIT: ReadonlySet<Qid> = new Set<Qid>([
  "Q24395", // Agnimitra
  "Q854679", // Bhagabhadra
  "Q2660255", // Yizhixie
  "Q2660002", // Wuwei Chanyu
  "Q2660263", // Qiedihou
  "Q779323", // Ekkathat
  "Q889151", // Uthumphon
  "Q458365", // Himilco
  "Q2840568", // Álvaro I of Kongo
  "Q131733", // Henry Cavendish
]);

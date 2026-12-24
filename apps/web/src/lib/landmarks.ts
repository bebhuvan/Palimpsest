/**
 * The events, works and places the play button never passes by: an editor's choice, by record slug
 * or arc id, because no count in the data can tell the Black Death from a border war. Everything
 * else is chosen to fill the stretches between them (`journey` in lens-chronicle.ts).
 */
const LANDMARK_KEYS = `
minoan-eruption-thera battle-of-kadesh battle-of-marathon plague-of-athens-430bce battle-of-gaugamela
kalinga-war battle-of-cannae siege-of-carthage-146bce vesuvius-pompeii-79 battle-of-red-cliffs
battle-of-the-catalaunian-plains plague-of-justinian-541 battle-of-yarmouk battle-of-talas
an-lushan-rebellion battle-of-hastings siege-of-jerusalem-1099 siege-of-baghdad-1258
great-famine-of-1315-1317 black-death-steppe-1338 timur-sack-of-delhi-1398 fall-of-constantinople
fall-of-tenochtitlan first-battle-of-panipat cocoliztli-epidemic-1545 shaanxi-earthquake-1556
imjin-war thirty-years-war-1618 pueblo-revolt-1680 lisbon-earthquake-1755 great-bengal-famine-1770
french-revolution-1789 battle-of-vertieres eruption-of-tambora-1815 first-opium-war-1839
great-irish-famine-1845 taiping-rebellion indian-rebellion-1857 battle-of-adwa
herero-nama-genocide-1904 battle-of-the-somme-1916 influenza-pandemic-1918 holodomor-1932
battle-of-stalingrad bengal-famine-1943 hiroshima-nagasaki-1945 partition-of-india-1947
great-chinese-famine-1959 bangladesh-liberation-war-1971 chernobyl-disaster-1986
rwandan-genocide-1994 indian-ocean-tsunami-2004 covid-19-pandemic-2019

enheduanna-ur-temple-hymns edwin-smith-trauma-papyrus panini-ashtadhyayi-grammar
eratosthenes-alexandria-earth antikythera-geared-calculator maya-long-count-positional-zero
cai-lun-rag-papermaking aryabhata-rotation-sine brahmagupta-zero-arithmetic
polynesian-wayfinding-star-compass alkhwarizmi-baghdad-algebra murasaki-tale-of-genji
ibn-al-haytham-book-of-optics bi-sheng-movable-type al-jazari-crankshaft-automata
ife-copper-lost-wax-heads madhava-kerala-series gutenberg-oil-ink-movable-press
galileo-padua-telescope shakespeare-first-folio-london newton-principia-cambridge
matsuo-basho-deep-north onesimus-west-african-variolation jenner-gloucester-cowpox-vaccine
beethoven-ninth-symphony-vienna hokusai-prussian-blue-wave ada-lovelace-analytical-algorithm
darwin-natural-selection-down curie-radium-radioactivity-paris ramanujan-kumbakonam-partitions
turing-universal-computability franklin-photo51-dna-helix achebe-things-fall-apart
tu-youyou-artemisinin-beijing doudna-charpentier-crispr-gene

uruk-eanna-cuneiform stonehenge-solstice serabit-el-khadim-alphabet jerusalem-temple-sacred-city
delphi-oracle-sanctuary bodh-gaya-mahabodhi library-of-alexandria teotihuacan-sacred-avenue
aksum-geez-stelae nalanda-mahavihara-site hagia-sophia-constantinople mecca-kaaba-pilgrimage
borobudur-java baghdad-house-of-wisdom al-qarawiyyin-fez university-of-bologna angkor-wat-sanctuary
lalibela-rock-churches rapa-nui-moai sankore-timbuktu-madrasah machu-picchu-intihuatana
hall-of-worthies-hangul wittenberg-reformation-print harmandir-sahib-amritsar

arc-ur-dilmun-meluhha-2100bce arc-berenike-muziris-60 arc-p7-xuanzang-nalanda
arc-samarkand-baghdad-paper arc-m4-iceland-vinland arc-mali-cairo-mecca arc-caffa-alexandria-florence
arc-chili-atlantic-1520 arc-mocha-cairo-istanbul-coffee arc-manila-acapulco-pacific
arc-p8-accra-jamaica-zong arc-suez-bombay-steam arc-p8-congo-antwerp-rubber
arc-1918-troopships-bombay arc-hokulea-maui-tahiti-1976 arc-shenzhen-los-angeles-containers
`;

export const LANDMARKS: ReadonlySet<string> = new Set(LANDMARK_KEYS.trim().split(/\s+/));

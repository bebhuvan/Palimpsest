import type {
  ArchivalTable,
  ArchiveVoice,
  ConnectionArc,
  Dossier,
  DossierFacet,
  MuseumArtifact,
} from "@atlas/schema";
import { addUniqueSources, attachMuseumArtifact, type S3ArchivesBundle } from "./s3-dossiers.ts";

type MuseumEnrichmentRow = readonly [
  slug: string,
  museumId: string,
  facet: DossierFacet,
  shortBlurb: string,
  longBlurb: string,
  extraCitations?: readonly string[],
];

const MUSEUM_ENRICHMENTS: readonly MuseumEnrichmentRow[] = [
  [
    "muziris-red-sea-60",
    "met-249215",
    "exchange",
    "Roman gold coins mounted as prestige jewelry, mirroring the imperial aurei pouring eastward toward Malabar.",
    "This 3rd-century Roman gold necklace set with coin pendants illustrates how Roman imperial bullion served simultaneously as currency, adornment, and long-distance Indian Ocean trade capital.",
    ["wpMuziris"],
  ],
  [
    "muziris-red-sea-60",
    "met-248132",
    "craft",
    "Julio-Claudian Pentelic marble sculpture (14–68 CE), contemporary with the Alexandrian ships docking at Muziris.",
    "Carved during the exact decades described in the Periplus of the Erythraean Sea, this Metropolitan Museum Roman work anchors Mediterranean urban demand for Indian pepper and aromatics.",
    ["wpMuziris"],
  ],
  [
    "muziris-red-sea-60",
    "cma-1930.331",
    "beliefs",
    "11th-century Tamil Nadu Chola bronze Nataraja, preserving South India's enduring lost-wax bronze and maritime guild tradition.",
    "Although cast centuries later during the Chola maritime zenith, this Cleveland Museum of Art bronze testifies to the uninterrupted Tamil metallurgical and temple-port heritage linking Kerala and Coromandel coasts.",
    ["wpMuziris"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-rome",
    "exchange",
    "Imperial Mint of Rome striking silver denarii and gold aurei excavated in South Indian pepper hoards.",
    "Nomisma mint record for Rome: coinage of Augustus, Tiberius, and Nero minted here traveled via Alexandria and Berenike to Muziris in exchange for Cottonara black pepper.",
    ["akPeriplus"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-alexandreia_egypt",
    "exchange",
    "Alexandrian Mint anchoring Mediterranean–Red Sea capital markets for monsoon spice voyages.",
    "Nomisma mint record for Alexandria: provincial tetradrachms and customs loans financed the Nile-to-Berenike freight caravans bound for Kerala.",
    ["akPeriplus"],
  ],
  [
    "muziris-red-sea-60",
    "nomisma-taxila",
    "exchange",
    "Taxila / Gandhara crossroads mint linking Indo-Greek and early Kushan Silk Road silver toward western Indian ports.",
    "Nomisma mint record for Taxila: northern caravan coinage connected Central Asian silk routes with Arabian Sea coastal markets cataloged in the Periplus.",
    ["akPeriplus"],
  ],
  [
    "indian-ocean-1607",
    "cma-2013.325",
    "rulers",
    "Mughal portrait (c. 1627) depicting Empress Nur Jahan holding a likeness of Emperor Jahangir.",
    "Empress Nur Jahan issued imperial decrees, struck silver coins in her own name, and operated ocean-going ships out of Surat trading indigo and textiles along the Red Sea.",
    ["wdSpine"],
  ],
  [
    "indian-ocean-1607",
    "cma-1944.496",
    "rulers",
    "Early 17th-century Mughal miniature of Emperor Jahangir framed as a royal jewel portrait.",
    "Painted at Jahangir's court as English and Dutch envoys vied for farmans at Agra and Surat, showcasing miniature portraiture fused with Mediterranean-style framing.",
    ["wdSpine"],
  ],
  [
    "indian-ocean-1607",
    "met-452680",
    "exchange",
    "Early 17th-century Mughal painting showing a Safavid Persian embassy welcomed at court.",
    "Captures the diplomatic choreography linking Isfahan, Agra, and Hormuz-to-Surat sea lanes during the exact years Gabriel Towerson wrote from Bantam.",
    ["akMughal"],
  ],
  [
    "timbuktu-1325",
    "cma-1985.199",
    "craft",
    "Inland Niger Delta terracotta sculpture from the Djenné-Djenno region of Mali.",
    "Reflecting West African urban artistry along the same Niger River bend that carried gold dust, kola nuts, and manuscripts between Djenné, Gao, and Timbuktu.",
    ["wpTimbuktu"],
  ],
  [
    "constantinople-1425",
    "nomisma-constantinople",
    "exchange",
    "Imperial Mint of Constantinople striking late Palaiologan silver stavrata and gold hyperpyra.",
    "Nomisma mint record for Constantinople: reduced coin weights during Manuel II's reign trace the fiscal squeeze between Timur's 1402 Ankara campaign and 1453.",
    ["wpConstantinople"],
  ],
  [
    "samarkand-herat-1445",
    "met-451287",
    "craft",
    "Calligraphy folio attributed to Herat master Mir 'Ali Haravi, later mounted in the Mughal Shah Jahan Album.",
    "Illustrates how Timurid Persianate calligraphy traveled directly from Herat and Samarkand into Mughal Delhi and Agra.",
    ["wdSpine"],
  ],
  [
    "samarkand-herat-1445",
    "cma-1996.298",
    "craft",
    "Samanid slip-painted earthenware jar from 10th-century Samarkand inscribed with an Arabic aphorism.",
    "Demonstrates Samarkand's centuries-deep tradition of ceramic workshops and calligraphic literacy predating Ulugh Beg's observatory.",
    ["wdSpine"],
  ],
  [
    "samarkand-herat-1445",
    "nomisma-baghdad",
    "exchange",
    "Mint of Baghdad linking Abbasid, Ilkhanid, and Timurid silver circulation across West and Central Asia.",
    "Nomisma mint record for Baghdad: overland caravan coinage connected Iranian and Mesopotamian markets with Samarkand and Herat.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "met-444718",
    "beliefs",
    "14th-century Mamluk enameled and gilded glass mosque lamp from Cairo.",
    "Blown in Damascus or Cairo for Mamluk charitable complexes funded by Karimi spice-customs endowments.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "nomisma-venice",
    "exchange",
    "Mint of Venice striking gold ducats that circulated alongside Mamluk Ashrafi dinars in Alexandria.",
    "Nomisma mint record for Venice: silver-poor Europe paid for Malabar pepper in Alexandria using uniform gold ducats struck at the Zecca.",
    ["wdSpine"],
  ],
  [
    "cairo-mamluk-1450",
    "nomisma-damascus",
    "exchange",
    "Mamluk Mint of Damascus connecting Levant caravan silver to Cairo's Red Sea spice tariffs.",
    "Nomisma mint record for Damascus: provincial Syrian mints sustained trade across Mamluk Egypt, Anatolia, and northern Mesopotamia.",
    ["wdSpine"],
  ],
  [
    "ryukyu-ming-1453",
    "met-39739",
    "craft",
    "Silk and gold-thread lampas textile woven across 13th–14th-century Central and East Asian workshops.",
    "Highlights the high-value silk-and-metal-thread textiles traded across Ming, Ryukyu, and Southeast Asian ports before European arrival.",
    ["wdSpine"],
  ],
  [
    "ryukyu-ming-1453",
    "cma-1980.82",
    "craft",
    "Ryukyu Namban ware stoneware sake bottle connecting Okinawan kilns to Southeast Asian ceramic glazes.",
    "Preserves Ryukyu's hybrid ceramic tradition shaped by centuries of licensed shipping between Naha, Fuzhou, Siam, and Luzon.",
    ["wdSpine"],
  ],
  [
    "tenochtitlan-1519",
    "cma-1949.555",
    "daily-life",
    "Mexica carved volcanic stone figure carrying harvested maize ears.",
    "Honors the agricultural foundation of Tenochtitlan's chinampa gardens, which fed over two hundred thousand urban residents alongside cacao and chilies.",
    ["wpTenochtitlan"],
  ],
  [
    "tenochtitlan-1519",
    "cma-1984.37",
    "craft",
    "Post-Classic Central Mexican lost-wax cast gold-silver-copper warrior figure (possibly Texcoco).",
    "Exemplifies the fine Nahua metallurgy traded daily inside Tlatelolco's sixty-thousand-person bazaar described by Cortés in 1520.",
    ["plCortes", "wpTenochtitlan"],
  ],
  [
    "vijayanagara-1520",
    "met-31521",
    "conflict",
    "Forged steel South Indian push dagger (katar) rooted in Vijayanagara court armory traditions.",
    "Demonstrates the crisp Indian crucible-steel forging prized by Vijayanagara warriors and Persian horse merchants at Hampi.",
    ["wpVijayanagara"],
  ],
  [
    "kongo-atlantic-1526",
    "met-318324",
    "beliefs",
    "16th–17th-century cast brass and copper-alloy Kongo crucifix (nkangi kiditu).",
    "Synthesizes Central African copper metallurgy and Christian royal iconography during the century Afonso I built Mbanza Kongo's Christian chancery.",
    ["wdSpine"],
  ],
  [
    "panipat-mohacs-1526",
    "met-449534",
    "rulers",
    "Illuminated imperial tughra monogram of Ottoman Sultan Suleiman the Magnificent (r. 1520–1566).",
    "Chancery insignia authenticating Ottoman firmans across Anatolia, Hungary after Mohács, and the Red Sea.",
    ["wdSpine"],
  ],
  [
    "panipat-mohacs-1526",
    "cma-1995.17",
    "craft",
    "Ottoman Iznik underglaze fritware charger (c. 1535–1540) blending Chinese porcelain forms with Anatolian floral craft.",
    "Produced in Iznik workshops a decade after Mohács, showcasing cross-Eurasian ceramic taste from Ming kilns to Istanbul.",
    ["wdSpine"],
  ],
  [
    "cusco-andes-1532",
    "cma-1957.136",
    "craft",
    "Inca tapestry tunic (unku) woven from highland camelid fiber and coastal Peruvian cotton.",
    "In Tawantinsuyu, standardized geometric tocapu textiles functioned as imperial insignia, diplomatic gifts, and state treasury wealth.",
    ["wdSpine"],
  ],
  [
    "cusco-andes-1532",
    "cma-1951.182",
    "exchange",
    "Andean pottery vessel shaped as a pack-laden llama carrying cargo.",
    "Pack llamas sustained high-altitude supply lines along forty thousand kilometers of Qhapaq Ñan mountain highways.",
    ["wdSpine"],
  ],
  [
    "cambridge-1692",
    "nomisma-london",
    "exchange",
    "Mint of London inside the Tower, where Isaac Newton himself became Warden in 1696 just four years after the Bentley letters.",
    "Nomisma mint record for London: ties Newton's 1692 Cambridge natural philosophy directly to his subsequent Great Recoinage reforms at the Royal Mint.",
    ["plNewton"],
  ],
];

function pushArcIfMissing(dossier: Dossier, arc: ConnectionArc): void {
  if (dossier.connections.some((c) => c.id === arc.id)) return;
  addUniqueSources(dossier, arc.citations);
  dossier.connections.push(arc);
}

function pushVoiceIfMissing(dossier: Dossier, voice: ArchiveVoice): void {
  if (dossier.voices.some((v) => v.id === voice.id)) return;
  addUniqueSources(dossier, [voice.citationId]);
  dossier.voices.push(voice);
}

function setTableIfMissing(dossier: Dossier, table: ArchivalTable): void {
  if (dossier.archivalTable) return;
  addUniqueSources(dossier, [table.citationId]);
  dossier.archivalTable = table;
}

function attachNurJahanPortrait(dossier: Dossier, artifact: MuseumArtifact | undefined): void {
  if (!artifact?.media) return;
  for (const node of dossier.dynastyTree) {
    if (node.id === "d-nurjahan" && !node.portrait) node.portrait = artifact.media;
  }
  for (const person of dossier.contemporaries) {
    if (person.id === "c-nurjahan-07" && !person.portrait) person.portrait = artifact.media;
  }
}

function enrichMuziris(dossier: Dossier, archives: S3ArchivesBundle): void {
  pushArcIfMissing(dossier, {
    id: "arc-misenum-rome-79",
    kind: "letter",
    lenses: ["voices", "shocks"],
    from: { name: "Misenum / Bay of Naples", coords: [14.08, 40.79] },
    to: { name: "Rome (Tacitus)", coords: [12.48, 41.89] },
    yearSpan: [79, 79],
    label: "Pliny the Younger on Vesuvius (79 CE)",
    summary:
      "Firsthand eyewitness account sent to historian Tacitus describing the eruption that killed Pliny the Elder — two years after he cataloged Muziris pepper fleets.",
    citations: ["plFiftyFamous"],
  });
  pushVoiceIfMissing(dossier, {
    id: "v-pliny-79",
    archive: "paper-lanterns",
    title: "Letter 10 · Pliny the Younger to Tacitus on the Eruption of Vesuvius",
    author: "Pliny the Younger",
    recipient: "Cornelius Tacitus",
    dateline: "Misenum / Campania (describing August 24, 79 CE)",
    year: 79,
    origin: { name: "Misenum, Campania", coords: [14.08, 40.79] },
    destination: { name: "Rome", coords: [12.48, 41.89] },
    arcId: "arc-misenum-rome-79",
    excerpt: archives.plinyVesuvius79,
    editorialContext:
      "Digitized in Paper Lanterns (Fifty Famous Letters). Pliny the Elder commanded the Misenum fleet — and died in this very 79 CE eruption — right after recording Roman gold sailing to Muziris.",
    citationId: "plFiftyFamous",
  });
}

function enrichYear1857(dossier: Dossier, archives: S3ArchivesBundle): void {
  setTableIfMissing(dossier, archives.tables.duttIndiaTrade1850s);
  pushArcIfMissing(dossier, {
    id: "arc-london-florence-1857",
    kind: "letter",
    lenses: ["voices", "shocks"],
    from: { name: "East India House, London", coords: [-0.08, 51.51] },
    to: { name: "Florence (Pasquale Villari)", coords: [11.25, 43.77] },
    yearSpan: [1857, 1857],
    label: "John Stuart Mill · East India House to Florence (June 1857)",
    summary:
      "Writing in French from East India Company headquarters at the height of summer 1857, Mill corresponded with Italian historian Pasquale Villari.",
    citations: ["plMill"],
  });
  pushArcIfMissing(dossier, {
    id: "arc-london-basel-1857",
    kind: "letter",
    lenses: ["voices", "craft"],
    from: { name: "Royal Institution, London", coords: [-0.14, 51.51] },
    to: { name: "Basel (Christian Schoenbein)", coords: [7.59, 47.56] },
    yearSpan: [1857, 1857],
    label: "Michael Faraday · Royal Institution to Basel (Jan 1857)",
    summary:
      "Scientific and family exchange between London's Royal Institution and Basel's ozone discoverer C. F. Schoenbein.",
    citations: ["plFaraday"],
  });
  pushVoiceIfMissing(dossier, {
    id: "v-mill-1857",
    archive: "paper-lanterns",
    title: "John Stuart Mill at East India House to Pasquale Villari",
    author: "John Stuart Mill",
    recipient: "Pasquale Villari, Florence",
    dateline: "East India House, 30th June 1857",
    year: 1857,
    origin: { name: "East India House, London", coords: [-0.08, 51.51] },
    destination: { name: "Florence", coords: [11.25, 43.77] },
    arcId: "arc-london-florence-1857",
    excerpt: archives.millEastIndia1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. Mill served inside the East India Company's Examiner's Office in London as the 1857 rebellion erupted across northern India.",
    citationId: "plMill",
  });
  pushVoiceIfMissing(dossier, {
    id: "v-faraday-1857",
    archive: "paper-lanterns",
    title: "Michael Faraday to Christian Friedrich Schoenbein",
    author: "Michael Faraday",
    recipient: "Christian Friedrich Schoenbein, Basel",
    dateline: "Royal Institution, 23 January 1857",
    year: 1857,
    origin: { name: "Royal Institution, London", coords: [-0.14, 51.51] },
    destination: { name: "Basel", coords: [7.59, 47.56] },
    arcId: "arc-london-basel-1857",
    excerpt: archives.faradayBasel1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. Pairs scientific journal news in Philosophical Magazine with warm family hospitality across London and Basel in early 1857.",
    citationId: "plFaraday",
  });
  pushVoiceIfMissing(dossier, {
    id: "v-humboldt-1857",
    archive: "paper-lanterns",
    title: "Letter 195 · Alexander von Humboldt to Varnhagen von Ense",
    author: "Alexander von Humboldt",
    recipient: "Karl August Varnhagen von Ense",
    dateline: "Berlin, Feb. 7th, 1857",
    year: 1857,
    origin: { name: "Berlin", coords: [13.4, 52.52] },
    excerpt: archives.humboldtBerlin1857,
    editorialContext:
      "Digitized verbatim in Paper Lanterns. At age 87 in Berlin, Humboldt debates European historiography and philology with fellow critic Varnhagen von Ense.",
    citationId: "plHumboldt",
  });
}

export function applyS3Enrichments(
  dossiers: Dossier[],
  archives: S3ArchivesBundle,
  museumById: ReadonlyMap<string, MuseumArtifact>,
): void {
  const bySlug = new Map(dossiers.map((d) => [d.slug, d]));

  for (const [slug, museumId, facet, shortBlurb, longBlurb, extraCitations] of MUSEUM_ENRICHMENTS) {
    const dossier = bySlug.get(slug);
    if (!dossier) continue;
    const artifact = attachMuseumArtifact(
      dossier,
      museumById,
      museumId,
      facet,
      shortBlurb,
      longBlurb,
      extraCitations,
    );
    if (slug === "indian-ocean-1607" && museumId === "cma-2013.325") {
      attachNurJahanPortrait(dossier, artifact);
    }
  }

  const muziris = bySlug.get("muziris-red-sea-60");
  if (muziris) enrichMuziris(muziris, archives);

  const indianOcean = bySlug.get("indian-ocean-1607");
  if (indianOcean) setTableIfMissing(indianOcean, archives.tables.moreland1607);

  const year1857 = bySlug.get("year-1857");
  if (year1857) enrichYear1857(year1857, archives);
}

import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  checkProse,
  type Dossier,
  type MapLens,
  type ShortHistoriesIndex,
  ShortHistoriesIndexSchema,
  type ShortHistory,
  ShortHistorySchema,
  type ShortHistorySummary,
  type StoryDimension,
  type WorldRegion,
} from "@palimpsest/schema";
import { completeJsonObject } from "../sources/index.ts";
import { writeJsonDual } from "./ground-and-d1.ts";

interface ShortHistorySeed {
  slug: string;
  title: string;
  dimension: StoryDimension;
  kicker: string;
  dossierSlug: string;
  region: WorldRegion;
  lens: MapLens;
  angle: string;
}

const SHORT_HISTORY_SEEDS: readonly ShortHistorySeed[] = [
  {
    slug: "tyrian-purple-and-twenty-two-letters",
    title: "Crushed Snails and Twenty-Two Letters",
    dimension: "everyday-things",
    kicker: "Chemistry & Trade",
    dossierSlug: "carthage-phoenicia-800bce",
    region: "africa",
    lens: "routes",
    angle:
      "Murex purple dye workshops, Atlantic tin, and how Phoenician ship captains carried a 22-letter alphabet across the Mediterranean.",
  },
  {
    slug: "earth-radius-from-a-punjab-hilltop",
    title: "Measuring Earth from a Punjab Hilltop",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Math",
    dossierSlug: "ghazna-nandana-al-biruni-1030",
    region: "south-asia",
    lens: "craft",
    angle:
      "How al-Biruni used an astrolabe, trigonometry, and a single hilltop at Nandana to calculate Earth's radius while studying Sanskrit science.",
  },
  {
    slug: "nutmeg-cloves-and-banda-1621",
    title: "The Nutmeg Islands and the 1621 Monopoly War",
    dimension: "shocks-and-survival",
    kicker: "Botany & Empire",
    dossierSlug: "banda-ternate-spices-1610",
    region: "southeast-asia-oceania",
    lens: "routes",
    angle:
      "How nutmeg and cloves growing on tiny Maluku islands drew Portuguese, Dutch, and English fleets — and led to the VOC massacre on Banda.",
  },
  {
    slug: "the-forbidden-script-of-heian-kyoto",
    title: "The Court Women Who Invented Literary Prose",
    dimension: "poetry-and-art",
    kicker: "Literature & Script",
    dossierSlug: "heian-kyoto-1008",
    region: "east-asia",
    lens: "craft",
    angle:
      "How women at the Heian court turned phonetic kana script into diary, satire, and long-form fiction.",
  },
  {
    slug: "ulugh-begs-underground-sextant",
    title: "The Forty-Meter Underground Sextant of Samarkand",
    dimension: "sky-and-calendars",
    kicker: "Astronomy & Architecture",
    dossierSlug: "samarkand-herat-1445",
    region: "central-asia-steppe",
    lens: "craft",
    angle:
      "Ulugh Beg's buried marble meridian arc, his star catalog, and how Timurid palace politics destroyed the observatory.",
  },
  {
    slug: "star-paths-and-swell-maps-of-polynesia",
    title: "Reading Ocean Swells Across the Open Pacific",
    dimension: "science-and-nature",
    kicker: "Navigation & Nature",
    dossierSlug: "polynesia-wayfinding-900",
    region: "southeast-asia-oceania",
    lens: "craft",
    angle:
      "How Polynesian wayfinders crossed thousands of miles of open sea using star compasses, wave refraction, and seabirds.",
  },
  {
    slug: "the-baqt-seven-centuries-of-border-diplomacy",
    title: "The Baqt: Seven Centuries of Border Treaty",
    dimension: "law-and-dissent",
    kicker: "Diplomacy & Tribute",
    dossierSlug: "makuria-dongola-baqt-750",
    region: "africa",
    lens: "peoples",
    angle:
      "The treaty between Christian Makuria and Muslim Egypt: grain, textiles, peace, and an annual tribute of enslaved people.",
  },
  {
    slug: "chinampas-the-floating-farms-of-tenochtitlan",
    title: "The Engineered Lake Gardens of Tenochtitlan",
    dimension: "everyday-things",
    kicker: "Botany & Engineering",
    dossierSlug: "tenochtitlan-1519",
    region: "americas",
    lens: "routes",
    angle:
      "How Mexica engineers built raised chinampa islands, aqueducts, and dikes across Lake Texcoco to feed an island metropolis.",
  },
  {
    slug: "paper-mills-and-translation-houses-of-baghdad",
    title: "Paper Mills and the Translators of Baghdad",
    dimension: "philosophy-and-faith",
    kicker: "Knowledge & Craft",
    dossierSlug: "baghdad-house-of-wisdom-830",
    region: "west-asia-north-africa",
    lens: "beliefs",
    angle:
      "How rag paper from Samarkand and multilingual translation workshops in Baghdad reshaped mathematics, medicine, and philosophy.",
  },
  {
    slug: "stone-reservoirs-and-dockyards-of-dholavira",
    title: "Step-Cut Water Tanks in the Bronze Age Desert",
    dimension: "archaeology-and-archives",
    kicker: "Archaeology & Water",
    dossierSlug: "dholavira-lothal-indus-2200bce",
    region: "south-asia",
    lens: "craft",
    angle:
      "Stone reservoirs, standardized chert weights, carnelian bead drills, and coastal trade in the Indus world.",
  },
  {
    slug: "manuscripts-salt-and-gold-in-timbuktu",
    title: "Salt Slabs, Gold Dust, and Private Libraries",
    dimension: "archaeology-and-archives",
    kicker: "Books & Caravans",
    dossierSlug: "timbuktu-1325",
    region: "africa",
    lens: "beliefs",
    angle:
      "How Saharan trade routes funded family libraries of law, astronomy, and poetry in Timbuktu.",
  },
  {
    slug: "rubber-vines-and-the-casement-report",
    title: "Wild Rubber Vines and the Eyewitnesses Who Exposed Congo",
    dimension: "law-and-dissent",
    kicker: "Commodity & Atrocity",
    dossierSlug: "congo-rubber-casement-1899",
    region: "africa",
    lens: "shocks",
    angle:
      "How industrial demand for wild rubber drove forced labor and mutilation in the Congo Free State, and how witnesses documented it.",
  },
  {
    slug: "woodcuts-cadavers-and-venetian-presses",
    title: "When Artists and Printers Looked Inside the Body",
    dimension: "science-and-nature",
    kicker: "Medicine & Print",
    dossierSlug: "florence-venice-anatomy-1510",
    region: "europe",
    lens: "craft",
    angle:
      "How dissections, woodcut workshops, and Venetian presses overturned centuries of inherited medical dogma.",
  },
  {
    slug: "knotted-cords-and-mountain-roads-of-cusco",
    title: "Knotted Cords and Forty Thousand Kilometers of Road",
    dimension: "everyday-things",
    kicker: "Infrastructure & Data",
    dossierSlug: "cusco-andes-1532",
    region: "americas",
    lens: "peoples",
    angle:
      "How the Inca state tracked tribute, harvests, and storehouses across the Andes using khipu cords and mountain highways.",
  },
  {
    slug: "the-revolution-that-broke-atlantic-slavery",
    title: "The Sugar Colony That Defeated Three Empires",
    dimension: "law-and-dissent",
    kicker: "Rebellion & Rights",
    dossierSlug: "haiti-atlantic-1791",
    region: "americas",
    lens: "shocks",
    angle:
      "How enslaved people in Saint-Domingue organized a revolution that abolished slavery and shook the entire Atlantic world.",
  },
  {
    slug: "water-barays-and-stone-temples-of-angkor",
    title: "The Hydraulic Megacity of Angkor",
    dimension: "shocks-and-survival",
    kicker: "Climate & Engineering",
    dossierSlug: "angkor-khmer-1190",
    region: "southeast-asia-oceania",
    lens: "shocks",
    angle:
      "Massive stone reservoirs, monsoon canals, and what prolonged climate shifts did to Southeast Asia's largest pre-industrial city.",
  },
];

const SHORT_HISTORY_SYSTEM = `You write vivid, unforgettable "Short Histories" (< 850 words) for Palimpsest, a world-history atlas built to spark curiosity and send readers down rabbit holes.

VOICE & CRAFT:
- Write crisp, vivid, read-aloud storytelling — NEVER turgid, academic, formulaic, or textbook-stiff.
- Open with a concrete physical scene, object, or human moment from the EVIDENCE.
- Show how history braids together: chemistry, botany, trade, craft, astronomy, poetry, law, and human cost — without sanitizing cruelty, slavery, famine, or violence, and without lecturing.
- STRICT HONESTY: every date, name, number, and event MUST come from the EVIDENCE below. Never invent facts from outside memory.
- ZERO banned phrases: never write "testament", "tapestry", "vibrant", "complex web", "rich history", "worth noting", "crucial role", "played a key role", "interplay", "delve", "pivotal", "multifaceted", "beacon", "landscape of", "woven into", "stood as a", "enduring legacy", "in conclusion", "overall", "profound impact", "double-edged sword", "dark underbelly", "not just", "not only", "not merely", "what is now", "the packet", "evidence packet".

Return JSON ONLY:
{
  "title": "<sharp, concrete 4-10 word title>",
  "dek": "<1 compelling standfirst sentence, 40-180 chars>",
  "lead": "<1 vivid concrete opening paragraph, 140-480 chars>",
  "sections": [
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>", "<140-620 chars>"]},
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>", "<140-620 chars>"]},
    {"heading": "<crisp 3-7 word beat heading>", "paragraphs": ["<140-620 chars>"]}
  ],
  "timeline": [
    {"year": 1526, "label": "<concise 1-line moment>"}
  ],
  "citations": ["<exact citation IDs from Allowed citation IDs>"]
}`;

function loadStagedShortHistories(filePath: string): Map<string, ShortHistory> {
  const out = new Map<string, ShortHistory>();
  if (!existsSync(filePath)) return out;
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const parsed = ShortHistorySchema.safeParse(JSON.parse(line));
      if (parsed.success) out.set(parsed.data.slug, parsed.data);
    } catch {
      // ignore truncated trailing line
    }
  }
  return out;
}

function buildEvidenceFromDossier(dossier: Dossier, seed: ShortHistorySeed): string {
  const parts = [
    `Topic: ${seed.title}`,
    `Angle: ${seed.angle}`,
    `Dossier: ${dossier.title} (${dossier.eraLabel})`,
    `Allowed citation IDs: ${dossier.sources.map((s) => s.id).join(", ")}`,
    `\nBRIEFING:\n${dossier.historianIntro.paragraphs.join("\n\n")}`,
  ];
  if (dossier.historiographicalNote) {
    parts.push(`\nHISTORIOGRAPHY:\n${dossier.historiographicalNote}`);
  }
  if (dossier.facetBriefings) {
    for (const [facet, fb] of Object.entries(dossier.facetBriefings).slice(0, 6)) {
      if (fb) parts.push(`\nFACET (${facet}): ${fb.headline}\n${fb.summary}`);
    }
  }
  if (dossier.entities.length) {
    parts.push(
      `\nKEY PEOPLE & OBJECTS:\n${dossier.entities
        .slice(0, 12)
        .map((e) => `- ${e.name} (${e.dateLabel}): ${e.shortBlurb}`)
        .join("\n")}`,
    );
  }
  if (dossier.voices.length) {
    parts.push(
      `\nPRIMARY VOICES:\n${dossier.voices
        .slice(0, 4)
        .map((v) => `- ${v.author} (${v.dateline}): "${v.excerpt.slice(0, 320)}"`)
        .join("\n")}`,
    );
  }
  return parts.join("\n");
}

function collectProseErrors(draft: {
  title: string;
  dek: string;
  lead: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}): string[] {
  const errors: string[] = [];
  const texts = [
    draft.title,
    draft.dek,
    draft.lead,
    ...draft.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ];
  checkProse(texts, "short-history", errors);
  return errors;
}

interface RawShortHistoryDraft {
  title: string;
  dek: string;
  lead: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
  timeline: Array<{ year: number; label: string }>;
  citations: string[];
}

function assembleShortHistory(
  seed: ShortHistorySeed,
  dossier: Dossier,
  raw: RawShortHistoryDraft,
  model: string,
): { story: ShortHistory; wordCount: number } {
  const allowed = new Set(dossier.sources.map((s) => s.id));
  const validCites = (raw.citations ?? []).filter((c) => allowed.has(c));
  const citations = validCites.length > 0 ? validCites : [dossier.sources[0]?.id ?? "wdSpine"];
  const wordCount = [raw.lead, ...raw.sections.flatMap((s) => s.paragraphs)]
    .join(" ")
    .split(/\s+/).length;
  const plate = dossier.entities.find((e) => e.media)?.media;
  const story = ShortHistorySchema.parse({
    schemaVersion: 1,
    slug: seed.slug,
    title: raw.title,
    dek: raw.dek,
    dimension: seed.dimension,
    kicker: seed.kicker,
    year: dossier.focalYear,
    yearSpan: dossier.yearSpan,
    region: seed.region,
    coords: dossier.coords,
    placeLabel: dossier.title.split(":")[0]?.trim() || seed.kicker,
    lens: seed.lens,
    readingMinutes: Math.max(2, Math.min(6, Math.round(wordCount / 220))),
    lead: raw.lead,
    sections: raw.sections,
    timeline: raw.timeline.slice(0, 6),
    ...(plate ? { plate } : {}),
    rabbitHoles: {
      dossiers: [dossier.slug],
      entities: dossier.entities
        .map((e) => e.entitySlug)
        .filter((s): s is string => typeof s === "string" && s.length > 0)
        .slice(0, 5),
      polities: dossier.hostPolitySlug ? [dossier.hostPolitySlug] : [],
      trails: [],
      external: dossier.sources
        .filter((s) => s.url)
        .slice(0, 3)
        .map((s) => ({ label: s.title, url: s.url as string })),
    },
    citations,
    sources: dossier.sources.filter((s) => citations.includes(s.id)),
    modelMeta: {
      model,
      promptVersion: "short-history-v1.0",
      synthesizedAt: new Date().toISOString(),
    },
  });
  return { story, wordCount };
}

async function generateOneShortHistory(
  rootDir: string,
  seed: ShortHistorySeed,
  model: string,
): Promise<{ story: ShortHistory; wordCount: number } | undefined> {
  const dossierPath = join(rootDir, "data/api/v1/dossiers", `${seed.dossierSlug}.json`);
  if (!existsSync(dossierPath)) return undefined;
  const dossier = JSON.parse(readFileSync(dossierPath, "utf8")) as Dossier;
  try {
    const res = await completeJsonObject({
      modelSpec: model,
      systemPrompt: SHORT_HISTORY_SYSTEM,
      userPrompt: buildEvidenceFromDossier(dossier, seed),
      temperature: 0.3,
      reasoningEffort: "low",
      maxTokens: 16_000,
      retries: 5,
      retryDelayMs: 6_000,
    });
    const raw = res.parsed as RawShortHistoryDraft;
    const proseErrs = collectProseErrors(raw);
    if (proseErrs.length > 0) {
      console.log(`  skip ${seed.slug}: prose hygiene (${proseErrs[0]})`);
      return undefined;
    }
    return assembleShortHistory(seed, dossier, raw, model);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`  err ${seed.slug}: ${msg.slice(0, 120)}`);
    return undefined;
  }
}

export async function runShortHistoriesBatch(
  rootDir: string,
  opts: { model?: string; limit?: number; concurrency?: number } = {},
): Promise<{ attempted: number; written: number; failed: number }> {
  const model = opts.model ?? "meta/muse-ember-1.1";
  const concurrency = opts.concurrency ?? 3;
  const outFile = join(rootDir, "data/research/short-histories-ember.jsonl");
  mkdirSync(dirname(outFile), { recursive: true });

  const done = loadStagedShortHistories(outFile);
  const todo = SHORT_HISTORY_SEEDS.filter((s) => !done.has(s.slug)).slice(
    0,
    opts.limit ?? SHORT_HISTORY_SEEDS.length,
  );
  console.log(`Short Histories: ${todo.length} pending of ${SHORT_HISTORY_SEEDS.length}`);

  let next = 0;
  let written = 0;
  let failed = 0;

  const worker = async (): Promise<void> => {
    while (next < todo.length) {
      const seed = todo[next++] as ShortHistorySeed;
      const out = await generateOneShortHistory(rootDir, seed, model);
      if (!out) {
        failed += 1;
        continue;
      }
      appendFileSync(outFile, `${JSON.stringify(out.story)}\n`);
      written += 1;
      console.log(`  + ${out.story.slug} (${out.wordCount}w, ${out.story.readingMinutes} min)`);
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));
  return { attempted: todo.length, written, failed };
}

/**
 * Compile staged Short Histories into `/api/v1/stories-index.json` + `/api/v1/stories/<slug>.json`.
 */
export function compileShortHistories(
  rootDir: string,
  apiOutData: string,
  apiOutWeb: string,
): ShortHistoriesIndex {
  const staged = loadStagedShortHistories(
    join(rootDir, "data/research/short-histories-ember.jsonl"),
  );
  const stories = [...staged.values()].sort((a, b) => a.year - b.year);
  const summaries: ShortHistorySummary[] = [];
  for (const story of stories) {
    const validated = ShortHistorySchema.parse(story);
    writeJsonDual(apiOutData, apiOutWeb, `stories/${validated.slug}.json`, validated);
    summaries.push({
      slug: validated.slug,
      title: validated.title,
      dek: validated.dek,
      dimension: validated.dimension,
      kicker: validated.kicker,
      year: validated.year,
      region: validated.region,
      coords: validated.coords,
      placeLabel: validated.placeLabel,
      lens: validated.lens,
      readingMinutes: validated.readingMinutes,
      dossierSlugs: validated.rabbitHoles.dossiers,
      politySlugs: validated.rabbitHoles.polities,
      ...(validated.plate ? { thumbUrl: validated.plate.url } : {}),
    });
  }
  const index = ShortHistoriesIndexSchema.parse({
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    stories: summaries,
  });
  writeJsonDual(apiOutData, apiOutWeb, "stories-index.json", index);
  return index;
}

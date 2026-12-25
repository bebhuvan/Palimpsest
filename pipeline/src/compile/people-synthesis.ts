import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Coords,
  coordsToCell,
  type EnrichmentPassRecord,
  EntityCorePayloadSchema,
  formatHistoricalDate,
  formatYear,
  type Qid,
  REGION_LABELS,
  type SourceCitation,
} from "@palimpsest/schema";
import {
  chooseWikiLangs,
  completeJsonObject,
  type LabelEntry,
  type ParsedWikipediaArticle,
  PERSON_FACT_PROPS,
  parseWikidataEntity,
  parseWikipediaBundle,
  summarizeWikidataEntity,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { extractAttestedYears } from "./grounding-gate.ts";
import {
  checkProseStringsHygiene,
  createTelemetryState,
  generateAndRepairPassRecord,
} from "./llm-batch.ts";
import type { SelectedPerson } from "./people-select.ts";
import { judgeTwice as judgeTwiceUnion } from "./scriptorium/check-loop.ts";
import { groundingCheck, splitSentences } from "./scriptorium/metrics.ts";

/**
 * People of the Age, the writer (BUILD_PLAN §17). Each profile is written from a packet of
 * numbered evidence: the person's Wikidata statements in words, the realm the atlas maps at
 * their place and time, the whole English Wikipedia article section by section, and up to two
 * articles in the person's own languages. It then has to pass, in order: the schema, citation
 * and prose-hygiene gates every pass uses; a people style gate (no puffery, no AI tells); a
 * names-and-numbers gate (every proper name and number must appear in the evidence); and a
 * sentence-by-sentence check against the evidence, run twice and unioned. Flagged sentences go
 * back for one revision; anything still unsupported is not published and a reserve takes its place.
 */

export const PEOPLE_PASS_ID = "people.core";
export const PEOPLE_PROMPT_VERSION = "people-v1.1";

const EN_BUDGET = 30_000;
const OTHER_BUDGET = 9_000;
const SECTION_MAX = 7_000;
/** Below this much English evidence a short profile would be padding, not history. */
const MIN_EVIDENCE_CHARS = 2_400;
const MIN_EVIDENCE_CHARS_CURATED = 1_000;

const SKIP_HEADING_RE =
  /^(?:see also|references|bibliography|further reading|external links|notes|citations|sources|gallery|footnotes|works cited|works|selected works|filmography|discography|honours|honors|awards|in popular culture|popular culture|legacy in popular culture|family tree|ancestry|genealogy|primary sources|secondary sources)$/i;

export interface PeopleGround {
  cells: Map<number, number[]>;
  polities: Map<number, { name: string; from: number; to: number }>;
}

/** The atlas's own map of who held which ground when (Cliopatria, CC BY 4.0). */
export function loadPeopleGround(rootDir: string): PeopleGround {
  const cells = new Map<number, number[]>();
  const dir = join(rootDir, "data/api/v1/ground");
  for (const file of readdirSync(dir)) {
    if (!/^\d+_\d+\.json$/.test(file)) continue;
    const tile = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
      cells: Record<string, number[]>;
    };
    for (const [id, packed] of Object.entries(tile.cells)) cells.set(Number(id), packed);
  }
  const polities = new Map<number, { name: string; from: number; to: number }>();
  const index = JSON.parse(
    readFileSync(join(rootDir, "data/api/v1/polities-index.json"), "utf8"),
  ) as Array<{ id: number; name: string; from: number; to: number }>;
  for (const p of index) polities.set(p.id, { name: p.name, from: p.from, to: p.to });
  return { cells, polities };
}

function realmsAt(ground: PeopleGround, coords: Coords, year: number): string[] {
  const packed = ground.cells.get(coordsToCell(coords).cellId) ?? [];
  const out: string[] = [];
  for (let i = 0; i + 2 < packed.length; i += 3) {
    const [id, from, to] = [packed[i], packed[i + 1], packed[i + 2]];
    if (id === undefined || from === undefined || to === undefined) continue;
    if (year < from || year > to) continue;
    const pol = ground.polities.get(id);
    if (pol && !out.includes(pol.name)) out.push(pol.name);
  }
  return out;
}

interface Passage {
  n: number;
  cite: string;
  label: string;
  text: string;
}

export interface PersonPacket {
  person: SelectedPerson;
  slug: string;
  name: string;
  description?: string | undefined;
  dateLabel: string;
  facts: Array<{ label: string; value: string }>;
  realms: string[];
  passages: Passage[];
  sources: SourceCitation[];
  imageFileTitle?: string | undefined;
  nativeLabel?: string | undefined;
  evidenceSha256: string;
}

function clipAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("。"), cut.lastIndexOf("? "));
  return end > max * 0.5 ? cut.slice(0, end + 1) : cut;
}

function articleSource(wp: ParsedWikipediaArticle): SourceCitation {
  return {
    id:
      wp.lang === "en"
        ? `wp-en-${slugPart(wp.title)}-${wp.revision}`
        : `wp-${wp.lang}-${wp.revision}`,
    source: "wikipedia",
    title: `Wikipedia (${wp.lang}) — ${wp.title} (rev ${wp.revision})`,
    url: wp.url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

function slugPart(s: string): string {
  return (
    s
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "x"
  );
}

function articlePassages(
  wp: ParsedWikipediaArticle,
  cite: string,
  budget: number,
): Omit<Passage, "n">[] {
  const out: Omit<Passage, "n">[] = [];
  let used = 0;
  const lead = wp.leadParagraphs
    .map((p) => p.text)
    .join(" ")
    .trim();
  const push = (heading: string, body: string) => {
    if (used >= budget) return;
    const text = clipAtSentence(body, Math.min(SECTION_MAX, budget - used));
    if (text.length < 80) return;
    out.push({ cite, label: `${wp.lang}:${wp.title} — ${heading}`, text });
    used += text.length;
  };
  if (lead) push("Overview", lead);
  if (wp.infoboxFacts && wp.infoboxFacts.length > 0) push("Infobox", wp.infoboxFacts.join(" · "));
  for (const sec of wp.sections) {
    if (SKIP_HEADING_RE.test(sec.heading.trim())) continue;
    push(sec.heading.trim(), sec.paragraphs.join(" ").trim());
  }
  return out;
}

type ParsedEntity = ReturnType<typeof parseWikidataEntity>;

function yearOfQualifier(values: readonly { kind: string; time?: string }[] | undefined): string {
  const t = values?.[0];
  if (t?.kind !== "time" || !t.time) return "";
  const m = /^([+-])(\d+)-/.exec(t.time);
  if (!m) return "";
  const y = Number(m[2]) * (m[1] === "-" ? -1 : 1);
  return y === 0 ? "" : formatYear(y);
}

function spanLabel(from: string, to: string): string {
  if (!from && !to) return "";
  return ` (${from}${to ? `–${to}` : from ? "–" : ""})`;
}

/** One property's item values in words, with their start–end span, without repeats. */
function propertyValues(
  entity: ParsedEntity,
  propId: string,
  labels: ReadonlyMap<Qid, LabelEntry>,
): string[] {
  const values: string[] = [];
  for (const st of entity.claims[propId] ?? []) {
    if (st.rank === "deprecated" || st.value.kind !== "item") continue;
    const name = labels.get(st.value.qid)?.label;
    if (!name) continue;
    const from = yearOfQualifier(st.qualifiers.P580 as never);
    const to = yearOfQualifier(st.qualifiers.P582 as never);
    const v = `${name}${spanLabel(from, to)}`;
    if (!values.includes(v)) values.push(v);
  }
  return values;
}

/** Wikidata statements in words. Deprecated claims are left out; labels come from labels.tsv. */
function personFacts(
  entity: ParsedEntity,
  labels: ReadonlyMap<Qid, LabelEntry>,
): Array<{ label: string; value: string }> {
  const summary = summarizeWikidataEntity(entity);
  const facts: Array<{ label: string; value: string }> = [];
  if (summary.birthOrStart)
    facts.push({ label: "Born", value: formatHistoricalDate(summary.birthOrStart) });
  if (summary.deathOrEnd)
    facts.push({ label: "Died", value: formatHistoricalDate(summary.deathOrEnd) });
  for (const prop of PERSON_FACT_PROPS) {
    const values = propertyValues(entity, prop.id, labels);
    if (values.length > 0) facts.push({ label: prop.label, value: values.slice(0, 12).join("; ") });
  }
  return facts;
}

/** Build the packet, or say why this person cannot have a good profile yet. */
export async function preparePersonPacket(
  vault: Vault,
  person: SelectedPerson,
  slug: string,
  labels: ReadonlyMap<Qid, LabelEntry>,
  ground: PeopleGround,
): Promise<PersonPacket | { skip: string }> {
  const hit = await vault.get("wikidata", person.qid);
  if (hit.status !== "hit") return { skip: "no Wikidata entity pinned" };
  const entity = parseWikidataEntity(hit.bytes);
  const summary = summarizeWikidataEntity(entity);
  const articles: ParsedWikipediaArticle[] = [];
  for (const lang of chooseWikiLangs(entity, person.region, labels)) {
    const title = entity.sitelinks[`${lang.replace(/-/g, "_")}wiki`];
    if (!title) continue;
    const page = await vault.get("wikipedia", `${lang}:${title}`);
    if (page.status !== "hit") continue;
    articles.push(parseWikipediaBundle(page.bytes, lang, { full: true }));
  }
  const en = articles.find((a) => a.lang === "en");
  if (!en) return { skip: "no English Wikipedia article pinned" };

  const facts = personFacts(entity, labels);
  const realms = realmsAt(ground, person.coords, person.focalYear);
  const wd: SourceCitation = {
    id: `wd-${person.qid.toLowerCase()}-${entity.revision}`,
    source: "wikidata",
    title: `Wikidata — ${summary.label ?? person.label} (${person.qid}, rev ${entity.revision})`,
    url: `https://www.wikidata.org/wiki/${person.qid}`,
    license: "CC0-1.0",
    pdBasis: "cc0",
  };
  const sources: SourceCitation[] = [wd];
  const raw: Omit<Passage, "n">[] = [];
  for (const wp of articles) {
    const src = articleSource(wp);
    sources.push(src);
    raw.push(...articlePassages(wp, src.id, wp.lang === "en" ? EN_BUDGET : OTHER_BUDGET));
  }
  const enChars = raw
    .filter((p) => p.cite === sources[1]?.id)
    .reduce((s, p) => s + p.text.length, 0);
  const floor = person.rank < 0 ? MIN_EVIDENCE_CHARS_CURATED : MIN_EVIDENCE_CHARS;
  if (enChars < floor) return { skip: `thin evidence (${enChars} English chars)` };
  if (realms.length > 0) {
    sources.push({
      id: "cliopatria-borders",
      source: "cliopatria",
      title: "Cliopatria historical borders (Seshat)",
      url: "https://github.com/Seshat-Global-History-Databank/cliopatria",
      license: "CC-BY-4.0",
      pdBasis: "cc-by",
    });
  }
  const passages = raw.map((p, i) => ({ ...p, n: i + 1 }));
  const dateLabel = lifeLabel(summary.birthOrStart, summary.deathOrEnd, person);
  const name = summary.label ?? person.label;
  const nativeLabel = Object.values(summary.nativeLabels).find((l) => l && l !== name);
  const evidenceSha256 = createHash("sha256")
    .update(
      JSON.stringify({
        v: PEOPLE_PROMPT_VERSION,
        qid: person.qid,
        rev: entity.revision,
        articles: articles.map((a) => `${a.lang}:${a.revision}`),
        realms,
      }),
    )
    .digest("hex");
  return {
    person,
    slug,
    name,
    description: summary.description,
    dateLabel,
    facts,
    realms,
    passages,
    sources,
    imageFileTitle: summary.imageFileTitle,
    nativeLabel,
    evidenceSha256,
  };
}

function lifeLabel(
  birth: Parameters<typeof formatHistoricalDate>[0] | undefined,
  death: Parameters<typeof formatHistoricalDate>[0] | undefined,
  person: SelectedPerson,
): string {
  if (birth && death) {
    const b = formatHistoricalDate(birth);
    const d = formatHistoricalDate(death);
    if (birth.year < 0 && death.year < 0) return `${b.replace(/ BCE$/, "")}–${d}`;
    return `${b}–${d}`;
  }
  if (death) return `died ${formatHistoricalDate(death)}`;
  if (birth) return `born ${formatHistoricalDate(birth)}`;
  return `fl. c. ${formatYear(person.focalYear)}`;
}

const SYSTEM_PROMPT = `You write short biographical profiles for Palimpsest, a public history atlas read by curious people of every background. Each profile introduces one person who mattered in their age: a ruler, rebel, poet, scholar, saint, merchant, scientist, tyrant or reformer. The model to beat is the best entry in a fine biographical dictionary, written in the clean English of a good essayist.

WHAT A PROFILE DOES
- In about 250 words, the reader should come away knowing the three or four things that matter most about this person, and why the age looks different with them in it.
- Select like an editor. The evidence holds far more than fits; most of it must be left out. Keep what explains the person's importance. Drop minor relatives, officials, honours, place names and dates that do not change the story. Never list more than three items in a row.
- Place the person in their world: the realm, city, faith, court, trade or war that made their life possible. The realm facts given are there for this.
- Prefer concrete particulars to general claims: what was built, written, conquered, taxed, cured or lost, with a number or a place where the evidence gives one.
- For rulers, conquerors and enforcers, state the violence and its victims plainly, with numbers when the evidence gives them. No euphemism, no moralising adjectives; the facts carry the weight.
- When the record is thin, legendary or contested, say so in plain words ("later chronicles claim", "tradition holds", "historians disagree about"), and keep legend apart from record.
- When the evidence shows that different peoples or traditions remember the person differently, say so, naming the tradition, never the language of a passage ("Hindi Wikipedia" is not a tradition; say what the claim is and whose it is).

VOICE
- Plain, exact, unhurried English. Varied sentence lengths. Active verbs and concrete nouns.
- Explain any unfamiliar term in a few plain words where it first appears (for example "a qadi, an Islamic judge").
- Tell, do not sell. Never call a person great, brilliant, visionary, legendary, iconic, towering, renowned, celebrated or remarkable in your own voice; show what they did. Praise or blame may appear only when attributed to someone named in the evidence.
- No rhetorical questions, no exclamations, no second person, no "imagine".
- Never use these: testament to, tapestry, beacon, pivotal, indelible, enduring legacy, left a mark, shaped the course of history, changed the world, ahead of his time, ahead of her time, larger than life, in a world where, stands as, serves as a reminder, delve, navigate the complexities, multifaceted, unparalleled, rich history, it is worth noting, notably, crucially, fascinating, intriguing, a figure of, the stuff of legend.
- No "not just X but Y" or "not merely X; it was Y" constructions. No sentences that only summarise what the paragraph already said. At most two dashes in the whole profile.
- Never mention the evidence, passages, sources, Wikipedia, Wikidata, this website or the atlas.

FACTS
- Every statement must be supported by the EVIDENCE below. Do not add facts from memory, however well known. Do not infer causes, motives, feelings or connections the evidence does not state. Two things happening at the same time is not a connection.
- Copy names, numbers and dates exactly as the evidence gives them. Prefer CE and BCE. When dates disagree between passages, give the range or say the date is uncertain.
- Text in other languages is evidence like any other; translate what you use, and keep names in their usual English form.

FORM (return ONLY a JSON object, no fences)
{
  "shortBlurb": "One sentence, 60-190 characters: who they were and the single most important thing about them, in plain words. No dates (they are shown beside it).",
  "paragraphs": [
    "Paragraph 1 (50-90 words): their world and how they came to the position or work that matters.",
    "Paragraph 2 (80-120 words): what they did, concretely, including the cost to others where the evidence shows it.",
    "Paragraph 3 (50-90 words): why they matter for understanding their age: what lasted, what changed, how they have been remembered or used, what is still disputed."
  ],
  "weirdFact": "Optional, 40-220 characters: one genuinely surprising, specific detail from the evidence that the paragraphs do not already use. Omit if nothing qualifies.",
  "citations": ["the exact source ids of every source you drew on"]
}
Two paragraphs are acceptable when the evidence cannot honestly fill three; never pad.`;

function packetText(p: PersonPacket): string {
  const lines = [
    `PERSON: ${p.name}${p.nativeLabel ? ` (${p.nativeLabel})` : ""}`,
    `Life: ${p.dateLabel} · Region: ${REGION_LABELS[p.person.region]}${p.description ? ` · Wikidata description: ${p.description}` : ""}`,
    "",
    "STRUCTURED FACTS (Wikidata):",
    ...p.facts.map((f) => `- ${f.label}: ${f.value}`),
  ];
  if (p.realms.length > 0) {
    lines.push(
      "",
      `REALM AT THIS PLACE IN ${formatYear(p.person.focalYear)} (historical border maps; for setting only):`,
      ...p.realms.map((r) => `- ${r}`),
    );
  }
  lines.push(
    "",
    "SOURCES (cite by id):",
    ...p.sources.map((s) => `- ${s.id}: ${s.title}`),
    "",
    "EVIDENCE:",
    ...p.passages.map((x) => `[${x.n}] (${x.cite}) ${x.label}\n${x.text}`),
  );
  return lines.join("\n");
}

/** Evidence text for the gates and the judge: the packet minus the instructions. */
function evidenceText(p: PersonPacket): string {
  return [
    p.name,
    p.dateLabel,
    ...p.facts.map((f) => `${f.label}: ${f.value}`),
    ...p.realms,
    ...p.passages.map((x) => x.text),
  ].join("\n");
}

const PUFFERY_RE =
  /\b(?:visionary|iconic|towering|legendary|renowned|celebrated|remarkable|brilliant|unparalleled|larger than life|ahead of (?:his|her|their) time|changed the world|shaped the course|left (?:an? )?(?:indelible |lasting )?mark|enduring legacy|in a world where|serves? as a reminder|multifaceted|fascinating|intriguing|rich history|the stuff of legend|a figure of|crucially|notably|navigat\w+ the complexit\w+|delv\w+)\b/i;
const QUESTION_OR_YOU_RE = /\?|\byou(?:r)?\b|\bimagine\b|!/i;
const NOT_JUST_RE = /\bnot (?:just|merely|only|simply)\b[^.]{0,80}\bbut\b/i;
const META_RE =
  /\b(?:the (?:evidence|passages?|sources?|record above|packet)|wikipedia|wikidata|palimpsest|this (?:atlas|website|profile))\b/i;

/**
 * The people style gate, on top of the shared hygiene gate.
 * @internal exported for tests
 */
export function peopleStyleErrors(texts: readonly string[], name: string): string[] {
  const errors: string[] = [];
  const all = texts.join("\n");
  checkProseStringsHygiene(texts, errors);
  for (const [re, why] of [
    [PUFFERY_RE, "puffery or an AI cliché; show what they did instead"],
    [QUESTION_OR_YOU_RE, "no questions, exclamations or second person"],
    [NOT_JUST_RE, "drop the 'not just X but Y' construction; state the point directly"],
    [META_RE, "do not mention the evidence, sources or this website"],
  ] as const) {
    const m = re.exec(all);
    if (m) errors.push(`style: "${m[0]}" — ${why}`);
  }
  const dashes = (all.match(/—|–(?!\d)| - /g) ?? []).length;
  if (dashes > 2) errors.push(`style: ${dashes} dashes; use at most two`);
  const firstWords = texts.slice(1).map((t) => t.split(/\s+/).slice(0, 2).join(" "));
  if (new Set(firstWords).size < firstWords.length)
    errors.push("style: two paragraphs open with the same words; vary them");
  if (texts.slice(1).every((t) => t.startsWith(name)))
    errors.push("style: every paragraph opens with the person's name; vary the openings");
  return errors;
}

interface Draft {
  shortBlurb: string;
  paragraphs: string[];
  weirdFact?: string | undefined;
  citations: string[];
}

function proseOf(d: Draft): string[] {
  return [d.shortBlurb, ...d.paragraphs, ...(d.weirdFact ? [d.weirdFact] : [])];
}

/** Names and numbers in the prose that appear nowhere in the evidence. */
function ungrounded(d: Draft, evidence: string): string[] {
  const draftText = proseOf(d).join("\n");
  const g = groundingCheck(draftText, evidence, draftText);
  return [
    ...g.ungroundedNames.map((n) => `name "${n}"`),
    ...g.ungroundedNumbers.map((n) => `number "${n}"`),
  ];
}

/** The scriptorium's two unioned judge passes, which must cover every sentence. */
async function judgeTwice(evidence: string, sentences: readonly string[], judge: string) {
  const verdicts = await judgeTwiceUnion(judge, evidence, sentences);
  if (verdicts.length < sentences.length) throw new Error("judge skipped sentences");
  return verdicts.sort((x, y) => x.n - y.n);
}

export interface PersonWriteOutcome {
  status: "published" | "rejected" | "skipped";
  reason?: string;
  record?: EnrichmentPassRecord;
  unsupported?: number;
  partial?: number;
  sentences?: number;
  revised?: boolean;
}

/** Write, gate, judge, revise once, judge again. Only a clean draft becomes a record. */
export async function writePersonProfile(
  p: PersonPacket,
  model: string,
): Promise<PersonWriteOutcome> {
  const user = packetText(p);
  const evidence = evidenceText(p);
  const allowed = new Set(p.sources.map((s) => s.id));
  const attestedYears = extractAttestedYears([evidence]);
  const record = await generateAndRepairPassRecord({
    slug: p.slug,
    targetKind: "entity",
    passId: PEOPLE_PASS_ID,
    domain: "core",
    promptVersion: PEOPLE_PROMPT_VERSION,
    evidenceSha256: p.evidenceSha256,
    evidenceTier: "rich",
    allowedSourceIds: allowed,
    attestedYears,
    payloadSchema: EntityCorePayloadSchema,
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: user,
    repairHint:
      "Return the corrected JSON object only: shortBlurb (60-200 chars), 2-3 paragraphs, optional weirdFact, citations with exact source ids.",
    modelSpec: model,
    reasoningEffort: "medium",
    maxTokens: 8_000,
    temperature: 0.4,
    state: createTelemetryState(),
  });
  let draft: Draft = {
    ...(record.payload as Omit<Draft, "citations">),
    citations: record.citations,
  };

  const check = async (d: Draft) => {
    const words = d.paragraphs.join(" ").split(/\s+/).length;
    const style = [
      ...peopleStyleErrors(proseOf(d), p.name),
      ...(words > 330
        ? [`length: ${words} words in the paragraphs; cut to about 250 by leaving out minor detail`]
        : []),
    ];
    const names = ungrounded(d, evidence);
    const sentences = proseOf(d).flatMap((t) => splitSentences(t));
    const verdicts = await judgeTwice(evidence, sentences, model);
    const flagged = verdicts.filter((v) => v.v !== "S");
    return { style, names, sentences, verdicts, flagged };
  };

  let result = await check(draft);
  let revised = false;
  if (result.style.length + result.names.length + result.flagged.length > 0) {
    revised = true;
    const problems = [
      ...result.style,
      ...result.names.map(
        (n) => `${n} does not appear in the evidence: remove it or use the evidence's form`,
      ),
      ...result.flagged.map(
        (v) =>
          `sentence "${v.sentence}" is ${v.v === "U" ? "NOT supported" : "only partly supported"} (${v.why}): rewrite it to say only what the evidence states, or delete it`,
      ),
    ];
    const res = await completeJsonObject({
      modelSpec: model,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: `${user}\n\nYOUR DRAFT:\n${JSON.stringify(draft)}\n\nFIX THESE PROBLEMS, change nothing else, keep the prose fluent:\n${problems.map((x) => `- ${x}`).join("\n")}\n\nReturn the full corrected JSON object.`,
      maxTokens: 8_000,
      reasoningEffort: "medium",
      temperature: 0.25,
      retries: 3,
      retryDelayMs: 2_000,
    });
    const parsed = EntityCorePayloadSchema.safeParse(res.parsed);
    const cites = (res.parsed as { citations?: unknown }).citations;
    if (!parsed.success || !Array.isArray(cites)) {
      return { status: "rejected", reason: "revision did not parse", revised };
    }
    draft = { ...parsed.data, citations: cites.map(String).filter((c) => allowed.has(c)) };
    if (draft.citations.length === 0)
      return { status: "rejected", reason: "no valid citations", revised };
    result = await check(draft);
  }

  const unsupported = result.verdicts.filter((v) => v.v === "U").length;
  const partial = result.verdicts.filter((v) => v.v === "P").length;
  const stats = { unsupported, partial, sentences: result.sentences.length, revised };
  if (result.style.length > 0)
    return { status: "rejected", reason: result.style.join("; "), ...stats };
  if (result.names.length > 0)
    return { status: "rejected", reason: `ungrounded ${result.names.join(", ")}`, ...stats };
  if (unsupported > 0 || partial > 1) {
    return {
      status: "rejected",
      reason: `judge: ${unsupported} unsupported, ${partial} partial`,
      ...stats,
    };
  }
  const final: EnrichmentPassRecord = {
    ...record,
    synthesizedAt: new Date().toISOString(),
    citations: draft.citations,
    payload: {
      shortBlurb: draft.shortBlurb,
      paragraphs: draft.paragraphs,
      ...(draft.weirdFact ? { weirdFact: draft.weirdFact } : {}),
    },
  };
  return { status: "published", record: final, ...stats };
}

import type { EvidencePack } from "../synthesis.ts";
import { computedNumbers, contemporaryIsContact, linkIsContact, meanwhileLines } from "./slots.ts";

/**
 * Turns a dossier evidence pack into numbered passages (BUILD_PLAN §10.2 part 3). The writer
 * cites passage ids per paragraph and the checker reads only the cited passages, so every
 * sentence can be traced. Order follows what a mid-size model attends to best: people of the
 * time first, then the main sources, then facts, then wider context, then curated links last
 * with an explicit warning, because §9 found that same-time links invite invented contact.
 */

export interface Passage {
  id: string;
  group: "voice" | "source" | "fact" | "people" | "object" | "other-language" | "context" | "link";
  label: string;
  text: string;
  /** Citation id from `allowedSources`, when the passage maps to one. */
  cite?: string | undefined;
}

type SourceRef = EvidencePack["allowedSources"][number];

/** Source titles look like "Wikipedia — Makuria" or "Wikipedia (fr) — Makurie (rev 241610772)". */
function bareTitle(sourceTitle: string): string {
  return sourceTitle
    .replace(/^Wikipedia(?:\s*\([a-z-]+\))?\s*—\s*/i, "")
    .replace(/\s*\(rev \d+\)$/, "")
    .trim()
    .toLowerCase();
}

function citeForTitle(sources: readonly SourceRef[], title: string): string | undefined {
  const t = title.trim().toLowerCase();
  return sources.find((s) => s.source === "wikipedia" && bareTitle(s.title) === t)?.id;
}

const MODERN_HEADING_RE =
  /\b(human rights|freedom of the press|tourism|sports?|media|telecommunications?|transport|infrastructure|demographics?|politics|government|military|education|health(?:care)?|economy|foreign relations|law)\b/i;

function headingYears(heading: string): number[] {
  const years: number[] = [];
  for (const m of heading.matchAll(/(\d{1,4})\s*(BCE|BC|CE|AD)?/gi)) {
    const n = Number(m[1]);
    years.push(/^b/i.test(m[2] ?? "") ? -n : n);
  }
  for (const m of heading.matchAll(/(\d{1,2})(?:st|nd|rd|th)\b/gi)) {
    const c = Number(m[1]);
    years.push((c - 1) * 100, c * 100);
  }
  return years.filter((y) => y !== 0);
}

/**
 * Drops Wikipedia sections that are plainly about another era: a heading whose dates all fall
 * far outside the dossier's span, or, for pre-modern dossiers, a section about a modern state
 * ("Freedom of the press" in a 750 CE dossier). Off-era text crowds out the passages that
 * matter and invites anachronism.
 */
/** @internal exported for tests */
export function isOffEra(heading: string, span: readonly [number, number]): boolean {
  const [start, end] = span;
  if (end < 1800 && MODERN_HEADING_RE.test(heading)) return true;
  const ys = headingYears(heading);
  return ys.length > 0 && ys.every((y) => y < start - 300 || y > end + 300);
}

/** A whole Wikipedia section chosen by the K1 builder (`packet.ts`), already cited. */
export interface WikiPassageInput {
  topic: string;
  heading: string;
  text: string;
  cite: string;
}

/** A hard term's own Wikipedia article, first sentence only, chosen by the K1c builder. */
export interface GlossaryInput {
  term: string;
  text: string;
  cite: string;
}

/**
 * Builds the passages. With `wiki` (the K1 builder's full sections) those replace the pack's
 * clipped `deepWikiSections`/`extraWikiSections`; without it, the v8 bench path is unchanged.
 */
function otherLanguagePassages(
  pack: EvidencePack,
  multilingualTexts?: Readonly<Record<string, string>>,
): Omit<Passage, "id">[] {
  return pack.multilingual.map((m) => ({
    group: "other-language" as const,
    label: `${m.langLabel} Wikipedia "${m.nativeTitle}" (lang ${m.lang})`,
    text: multilingualTexts?.[m.lang] ?? [m.summary, m.sectionExcerpt].filter(Boolean).join(" "),
    cite: m.citationId,
  }));
}

export function packToPassages(
  pack: EvidencePack,
  wiki?: readonly WikiPassageInput[],
  glossary: readonly GlossaryInput[] = [],
  multilingualTexts?: Readonly<Record<string, string>>,
): Passage[] {
  const out: Omit<Passage, "id">[] = [];
  const src = pack.allowedSources;
  const span = pack.yearSpan as readonly [number, number];
  const wikiCites = new Map((wiki ?? []).map((w) => [w.topic.toLowerCase(), w.cite]));
  const citeTopic = (topic: string) =>
    citeForTitle(src, topic) ?? wikiCites.get(topic.toLowerCase());

  for (const v of pack.voices) {
    out.push({
      group: "voice",
      label: `Voice: ${v.author}, "${v.title}" (${v.dateline}). Context: ${v.editorialContext}`,
      text: v.excerptPreview,
      cite: v.citationId,
    });
  }
  const mainSections = wiki
    ? wiki.map((w) => ({ topic: w.topic, heading: w.heading, excerpt: w.text, cite: w.cite }))
    : pack.deepWikiSections
        .filter((x) => !isOffEra(x.heading, span))
        .map((x) => ({ ...x, cite: citeForTitle(src, x.topic) }));
  for (const s of mainSections) {
    out.push({
      group: "source",
      label: `Wikipedia "${s.topic}", ${s.heading}`,
      text: s.excerpt,
      cite: s.cite,
    });
  }
  for (const box of pack.infoboxFacts) {
    out.push({
      group: "fact",
      label: `Facts box, "${box.topic}"`,
      text: box.facts.join("; "),
      cite: citeTopic(box.topic),
    });
  }
  if (pack.wikidataFacts.length > 0) {
    out.push({
      group: "fact",
      label: "Wikidata facts",
      text: pack.wikidataFacts.map((f) => `${f.topic} — ${f.relation}: ${f.value}`).join("; "),
    });
  }
  if (pack.archivalTable) {
    const t = pack.archivalTable;
    out.push({
      group: "fact",
      label: `Table: ${t.title}`,
      text: [t.columns.join(" | "), ...t.rows.map((r) => r.join(" | "))].join("\n"),
      cite: t.citationId,
    });
  }
  for (const r of pack.dynastyTree) {
    out.push({
      group: "people",
      label: `Ruler: ${r.name} (${r.role}, ${r.reignLabel})`,
      text: r.blurb,
      cite: r.citations[0],
    });
  }
  if (!wiki) out.push(...v8Contemporaries(pack));
  for (const e of pack.entities) {
    out.push({
      group: "people",
      label: `Entity ${e.id}: ${e.name} (${e.kind}, ${e.dateLabel})`,
      text: `${e.subtitle}. ${e.longBlurb}`,
      cite: e.citations[0],
    });
  }
  for (const w of pack.museumWorks) {
    out.push({
      group: "object",
      label: `Object: ${w.name} (${w.dateLabel}; ${w.medium}; ${w.repository})`,
      text: w.shortBlurb,
      cite: w.citations[0],
    });
  }
  out.push(...otherLanguagePassages(pack, multilingualTexts));
  const extra = wiki ? [] : pack.extraWikiSections.filter((x) => !isOffEra(x.heading, span));
  for (const s of extra) {
    out.push({
      group: "context",
      label: `Wikipedia "${s.topic}", ${s.heading}`,
      text: s.excerpt,
      cite: citeForTitle(src, s.topic),
    });
  }

  out.push(...(wiki ? k1Slots(pack, out, glossary) : v8Links(pack)));

  return out
    .filter((p) => p.text.trim().length > 0)
    .map((p, i) => ({ ...p, id: `P${String(i + 1).padStart(2, "0")}` }));
}

/** v8 path: every contemporary, with a warning; K1c gives the writer only connected ones. */
function v8Contemporaries(pack: EvidencePack): Omit<Passage, "id">[] {
  const out: Omit<Passage, "id">[] = [];
  for (const c of pack.contemporaries) {
    const life = [c.birthYear, c.deathYear].map((y) => y ?? "?").join("–");
    out.push({
      group: "people",
      label: `Living at the same time elsewhere (not connected unless a source says so): ${c.name}, ${c.role}, ${c.place} (${life})`,
      text: c.blurb,
    });
  }
  return out;
}

/** v8 path: every curated link, with a warning; K1c gives the writer only contact links. */
function v8Links(pack: EvidencePack): Omit<Passage, "id">[] {
  const out: Omit<Passage, "id">[] = [];
  for (const c of pack.connections) {
    out.push({
      group: "link",
      label: `Curated link ${c.id} (${c.kind}): ${c.from} → ${c.to}. Write it as contact only if a passage above states the contact; otherwise only as happening at the same time.`,
      text: `${c.label}. ${c.summary}`,
      cite: c.citations[0],
    });
  }
  return out;
}

const K1_SLOT_LABEL_RE = /^(?:Worked out from|What "|Person of the time)/;

/**
 * K1c slots (§10.2 part 3, invariant I2): computed numbers and glossary entries, then only the
 * contemporaries and curated links the evidence itself connects. The rest go to `meanwhileFor`.
 */
function k1Slots(
  pack: EvidencePack,
  core: readonly Omit<Passage, "id">[],
  glossary: readonly GlossaryInput[],
): Omit<Passage, "id">[] {
  const texts = core.map((p) => `${p.label}\n${p.text}`);
  const all = texts.join("\n");
  const out: Omit<Passage, "id">[] = [];
  const numbers = computedNumbers(pack);
  if (numbers.length > 0) {
    out.push({ group: "fact", label: "Worked out from the dates above", text: numbers.join(" ") });
  }
  for (const g of glossary) {
    out.push({
      group: "context",
      label: `What "${g.term}" means (Wikipedia)`,
      text: g.text,
      cite: g.cite,
    });
  }
  for (const c of pack.contemporaries.filter((x) => contemporaryIsContact(x, all))) {
    out.push({
      group: "people",
      label: `Person of the time, also named above: ${c.name}, ${c.role}, ${c.place}`,
      text: c.blurb,
    });
  }
  for (const c of pack.connections.filter((x) => linkIsContact(x, texts))) {
    out.push({
      group: "link",
      label: `Curated link ${c.id} (${c.kind}): ${c.from} → ${c.to}. A passage above names both ends; write only the contact that passage states.`,
      text: `${c.label}. ${c.summary}`,
      cite: c.citations[0],
    });
  }
  return out;
}

/** What the writer was not given: same-time people and links, as code-written lines. */
export function meanwhileFor(pack: EvidencePack, passages: readonly Passage[]): string[] {
  const core = passages.filter((p) => p.group !== "link" && !K1_SLOT_LABEL_RE.test(p.label));
  const texts = core.map((p) => `${p.label}\n${p.text}`);
  const all = texts.join("\n");
  return meanwhileLines(
    pack.connections.filter((c) => !linkIsContact(c, texts)),
    pack.contemporaries.filter((c) => !contemporaryIsContact(c, all)),
  );
}

export function formatPassages(passages: readonly Passage[]): string {
  return passages
    .map((p) => `[${p.id}]${p.cite ? ` (cite: ${p.cite})` : ""} ${p.label}\n${p.text.trim()}`)
    .join("\n\n");
}

export function passagesText(passages: readonly Passage[]): string {
  return passages.map((p) => `${p.label}\n${p.text}`).join("\n");
}

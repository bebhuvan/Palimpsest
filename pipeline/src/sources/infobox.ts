import { parseHTML } from "linkedom";
import { z } from "zod";

/**
 * One template transclusion as Parsoid serializes it into `data-mw`: the template name the
 * source wrote and every parameter's raw wikitext. Infobox fields are the only place many
 * numbers (strengths, losses) exist, so they are read here rather than paraphrased.
 */
export interface Infobox {
  /** The source's template name, trimmed, e.g. "Infobox military conflict". */
  template: string;
  params: Record<string, string>;
}

/** A leading number with its unit, plus the hedge the source put in front of it. */
export interface ParsedQuantity {
  value: number;
  unit: string;
  bound?: "about" | "at-least" | "over" | "at-most";
}

const ParamSchema = z.object({ wt: z.string() });
const TemplateSchema = z.object({
  target: z.object({ wt: z.string() }),
  params: z.record(z.string(), z.unknown()).optional(),
});
const TransclusionSchema = z.object({
  parts: z.array(z.object({ template: TemplateSchema.optional() })),
});

const BR = /<br\s*\/?>/gi;
const NEWLINE = /\n/;
const REF_SELF_CLOSING = /<ref[^>]*\/>/gi;
const REF_PAIRED = /<ref[^>]*>[\s\S]*?<\/ref>/gi;
const COMMENT = /<!--[\s\S]*?-->/g;
/** The innermost template: no braces inside, so nested templates resolve from the inside out. */
const INNERMOST_TEMPLATE = /\{\{([^{}]*)\}\}/g;
/** List templates whose parameters are the content, one item per line. */
const LIST_TEMPLATES: ReadonlySet<string> = new Set([
  "ubl",
  "unbulleted list",
  "plainlist",
  "plain list",
  "flatlist",
  "hlist",
  "bulleted list",
]);
const EMPHASIS = /'{2,}/g;
const BULLET = /^\s*[*#:;]+\s*/;
const WIKILINK = /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g;
const WHITESPACE = /\s+/g;

/** The first Infobox template in the article, or undefined when there is none. */
export function readInfobox(html: string): Infobox | undefined {
  const { document } = parseHTML(html);
  for (const element of Array.from(document.querySelectorAll('[typeof="mw:Transclusion"]'))) {
    const raw = element.getAttribute("data-mw");
    if (raw === null) continue;
    const infobox = parseTransclusion(raw);
    if (infobox !== undefined) return infobox;
  }
  return undefined;
}

function parseTransclusion(raw: string): Infobox | undefined {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const parsed = TransclusionSchema.safeParse(data);
  if (!parsed.success) return undefined;
  for (const part of parsed.data.parts) {
    const template = part.template;
    if (template === undefined) continue;
    const name = template.target.wt.replace(COMMENT, "").trim();
    if (!name.toLowerCase().startsWith("infobox")) continue;
    return { template: name, params: readParams(template.params) };
  }
  return undefined;
}

function readParams(params: Record<string, unknown> | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    const wt = readWt(value);
    if (wt !== undefined) result[key] = wt;
  }
  return result;
}

// A param repeated in the source arrives as an array of values; the last one is what renders.
function readWt(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0; index -= 1) {
      const wt = readWt(value[index]);
      if (wt !== undefined) return wt;
    }
    return undefined;
  }
  const parsed = ParamSchema.safeParse(value);
  return parsed.success ? parsed.data.wt : undefined;
}

/**
 * One parameter's value as display lines. Comments and references go first; links render as
 * their visible label (so their pipes cannot split a template); templates resolve from the
 * innermost out, list templates (ubl, plainlist, hlist…) becoming one line per item and every
 * other template (footnotes, date templates: dates come from Wikidata) vanishing, even when it
 * spans lines. Then `<br>`, newlines and bullets split lines, bold/italic marks drop.
 */
export function infoboxText(wikitext: string): string[] {
  const cleaned = resolveTemplates(
    renderLinks(
      wikitext.replace(COMMENT, "").replace(REF_SELF_CLOSING, "").replace(REF_PAIRED, ""),
    ),
  );
  const lines: string[] = [];
  for (const raw of cleaned.split(BR).flatMap((part) => part.split(NEWLINE))) {
    const line = raw.replace(BULLET, "").replace(EMPHASIS, "").replace(WHITESPACE, " ").trim();
    if (line !== "") lines.push(line);
  }
  return lines;
}

function resolveTemplates(text: string): string {
  let current = text;
  let previous: string;
  do {
    previous = current;
    current = current.replace(INNERMOST_TEMPLATE, (_match, body: string) => {
      const [name = "", ...params] = body.split("|");
      if (!LIST_TEMPLATES.has(name.trim().toLowerCase())) return "";
      // Named params (class=, style=) are presentation, not content.
      return `\n${params.filter((param) => !/^\s*\w+\s*=/.test(param)).join("\n")}\n`;
    });
  } while (current !== previous);
  return current;
}

/** The link targets of a param, in order; a piped link yields its target, never its label. */
export function infoboxLinks(wikitext: string): string[] {
  const targets: string[] = [];
  for (const match of wikitext.matchAll(WIKILINK)) {
    const target = match[1];
    if (target !== undefined) targets.push(target.trim());
  }
  return targets;
}

function renderLinks(text: string): string {
  return text.replace(WIKILINK, (_match, target: string, label?: string) =>
    label === undefined ? target : label,
  );
}

const BOUNDS: readonly [RegExp, ParsedQuantity["bound"]][] = [
  [/^(?:c\.|about|around)\s+/i, "about"],
  [/^~\s*/i, "about"],
  [/^more than\s+/i, "over"],
  [/^over\s+/i, "over"],
  [/^at least\s+/i, "at-least"],
  [/^up to\s+/i, "at-most"],
  [/^at most\s+/i, "at-most"],
];
const NUMBER = /^([0-9][0-9,]*(?:\.[0-9]+)?)/;
const RANGE = /^[-–—]\s*[0-9]/;

/**
 * A leading number, its unit and its hedge. A range ("10,000–12,000") or a numberless line is
 * refused: the source gives no single figure, and picking an end would invent one.
 */
export function parseQuantity(line: string): ParsedQuantity | undefined {
  let rest = line.trim();
  let bound: ParsedQuantity["bound"];
  for (const [pattern, candidate] of BOUNDS) {
    const match = pattern.exec(rest);
    if (match === null) continue;
    bound = candidate;
    rest = rest.slice(match[0].length);
    break;
  }
  const match = NUMBER.exec(rest);
  if (match === null) return undefined;
  const value = Number((match[1] ?? "").replaceAll(",", ""));
  if (!Number.isFinite(value)) return undefined;
  rest = rest.slice(match[0].length);
  if (RANGE.test(rest)) return undefined;
  // A second figure ("60,000 or 100,000", "700 … 50,000 …") means the source gives no single
  // number; flattening it to the first would hide the source's own uncertainty.
  if (/[0-9]/.test(rest)) return undefined;
  const unit = rest.replace(WHITESPACE, " ").trim();
  if (unit === "") return undefined;
  return bound === undefined ? { value, unit } : { value, unit, bound };
}

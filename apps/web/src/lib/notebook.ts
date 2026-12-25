/** The reader's notebook: pages kept with their sources and the reader's notes, in this browser only. */
import { formatYear, type SourceCitation, type Year } from "@palimpsest/schema";

export interface KeptSource {
  title: string;
  url?: string;
  license?: string;
}

export interface KeepablePage {
  path: string;
  /** What the page is, as a reader would say it: "Dossier", "Person", "Origin trail". */
  kind: string;
  title: string;
  year: Year;
  sources: readonly KeptSource[];
}

export interface KeptPage extends KeepablePage {
  note: string;
  /** The day it was kept, as YYYY-MM-DD: the "accessed" date of its citation. */
  kept: string;
}

const KEY = "palimpsest-notebook";
/** Fired on this page when the notebook changes; other tabs hear the browser's own "storage" event. */
const NOTEBOOK_CHANGED = "palimpsest:notebook";

export const today = (): string => new Date().toISOString().slice(0, 10);

export const keptSources = (sources: readonly SourceCitation[]): KeptSource[] =>
  sources.map(({ title, url, license }) => ({ title, license, ...(url ? { url } : {}) }));

function isKept(value: unknown): value is KeptPage {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<Record<keyof KeptPage, unknown>>;
  // Paths become links, so only this site's own are let back in.
  const ours = typeof v.path === "string" && /^\/[a-z]/.test(v.path);
  const words = [v.kind, v.title, v.note, v.kept].every((x) => typeof x === "string");
  return ours && words && Number.isInteger(v.year) && Array.isArray(v.sources);
}

/**
 * Everything kept, earliest first. Anything unreadable is left out rather than breaking the page.
 * @internal exported for its test
 */
export function readNotebook(raw: string | null): KeptPage[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isKept).sort((a, b) => a.year - b.year) : [];
  } catch {
    return [];
  }
}

export function loadNotebook(): KeptPage[] {
  try {
    return readNotebook(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

/** Applies one change to what is stored now, so a second open tab is never overwritten. */
export function changeNotebook(change: (pages: KeptPage[]) => KeptPage[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(change(loadNotebook())));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(NOTEBOOK_CHANGED));
  return true;
}

/** Calls `read` now and whenever the notebook changes, here or in another tab. */
export function watchNotebook(read: (pages: KeptPage[]) => void): () => void {
  const update = () => read(loadNotebook());
  update();
  window.addEventListener(NOTEBOOK_CHANGED, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(NOTEBOOK_CHANGED, update);
    window.removeEventListener("storage", update);
  };
}

export type ExportFormat = "md" | "bib" | "ris";

/** One reference per page and per distinct source, so a source shared by ten pages is listed once. */
function references(pages: readonly KeptPage[], site: string) {
  const out = new Map<string, { title: string; url?: string; note: string; kept: string }>();
  for (const p of pages) {
    const url = `${site}${p.path}`;
    out.set(url, { title: `${p.title} (Palimpsest)`, url, note: p.note, kept: p.kept });
  }
  for (const p of pages) {
    for (const s of p.sources) {
      const key = s.url ?? s.title;
      if (!out.has(key)) out.set(key, { ...s, note: "", kept: p.kept });
    }
  }
  return [...out.values()];
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const LATEX: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};
const latex = (text: string) =>
  oneLine(text).replace(/[\\~^{}$&#_%]/g, (c) => LATEX[c] ?? `\\${c}`);

function toMarkdown(pages: readonly KeptPage[], site: string): string {
  const blocks = pages.map((p) =>
    [
      `## ${p.title}`,
      `${p.kind}, ${formatYear(p.year)}. ${site}${p.path} (accessed ${p.kept})`,
      ...(p.note.trim() ? [p.note.trim()] : []),
      ...(p.sources.length > 0
        ? [p.sources.map((s) => `- ${oneLine(s.title)}${s.url ? `: ${s.url}` : ""}`).join("\n")]
        : []),
    ].join("\n\n"),
  );
  return `${["# Notebook", ...blocks].join("\n\n")}\n`;
}

function toBibTex(pages: readonly KeptPage[], site: string): string {
  return references(pages, site)
    .map((r, i) =>
      [
        `@misc{palimpsest${i + 1},`,
        `  title = {${latex(r.title)}},`,
        // BibTeX reads a url raw, so only the characters that would end the field are encoded.
        ...(r.url ? [`  url = {${r.url.replace(/[{}]/g, encodeURIComponent)}},`] : []),
        `  urldate = {${r.kept}},`,
        ...(r.note.trim() ? [`  annote = {${latex(r.note)}},`] : []),
        "}\n",
      ].join("\n"),
    )
    .join("\n");
}

function toRis(pages: readonly KeptPage[], site: string): string {
  return references(pages, site)
    .map((r) =>
      [
        "TY  - ELEC",
        `TI  - ${oneLine(r.title)}`,
        ...(r.url ? [`UR  - ${r.url}`] : []),
        `Y2  - ${r.kept.replaceAll("-", "/")}`,
        ...(r.note.trim() ? [`N1  - ${oneLine(r.note)}`] : []),
        "ER  - \r\n",
      ].join("\r\n"),
    )
    .join("");
}

export function exportNotebook(pages: readonly KeptPage[], format: ExportFormat, site: string) {
  if (format === "md") return toMarkdown(pages, site);
  return format === "bib" ? toBibTex(pages, site) : toRis(pages, site);
}

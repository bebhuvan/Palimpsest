// Fixture harness (I11): golden chronicles and reference prose cells load with
// their revision pins; diffJson is the differential runner — compiler output
// (⑦+) must diff green against the committed dream baselines before merging.
import { readdir } from "node:fs/promises";
import { join } from "node:path";

// Full V1 chronicle-entry shape (16 fields). The harness carries entries whole —
// ⑦/⑧ build against these records, so projecting a subset here would silently
// starve the compiler of entity links, dates, and lens tags.
export interface GoldenEntry {
  entryId: string;
  kind: string;
  year: number;
  month: number | null;
  day: number | null;
  datePrecision: string;
  text: string;
  qualifier: string | null;
  subjectTitle: string | null;
  subjectWikidataId: string | null;
  linkedTitles: string[];
  relatedYear: number | null;
  sitelinkCount: number;
  sourcePage: string;
  topic: string;
  lens: string;
}

/** The pinned source revision a chronicle was parsed from (fetchers pin these). */
export interface GoldenSourceRef {
  sourceId: string;
  recordId: string;
  title: string;
  url: string;
  version: string;
  checksumSha256: string;
}

export interface GoldenChronicle {
  chronicleId: string;
  year: number;
  revisionId: number;
  revisionTimestamp: string;
  /** Checksum of the pinned source revision bytes (not this JSON file). */
  contentChecksum: string;
  /** Main source first, companions after. */
  sourceRefs: GoldenSourceRef[];
  entries: GoldenEntry[];
}

export interface Diff {
  kind: "added" | "removed" | "changed";
  path: string;
  actual?: unknown;
  expected?: unknown;
}

export async function readFixtureFiles(
  dir: string,
): Promise<Array<{ name: string; text: string }>> {
  const names = (await readdir(dir)).filter((n) => n.endsWith(".json")).sort();
  const files = [];
  for (const name of names) {
    files.push({ name, text: await Bun.file(join(dir, name)).text() });
  }
  return files;
}

export async function loadGoldenChronicles(dir: string): Promise<GoldenChronicle[]> {
  const files = await readFixtureFiles(dir);
  const chronicles = [];
  for (const { name, text } of files) {
    const raw = requireJson(name, text);
    for (const field of [
      "chronicle_id",
      "year",
      "revision_id",
      "revision_timestamp",
      "content_checksum_sha256",
      "source_ref",
      "entries",
    ]) {
      if (!(field in raw)) throw new Error(`${name}: golden chronicle missing ${field}`);
    }
    const sourceRef = raw.source_ref as Record<string, unknown>;
    const revisionId = raw.revision_id as number;
    if (`${revisionId}` !== sourceRef.version) {
      throw new Error(
        `${name}: revision_id ${revisionId} != source_ref.version ${sourceRef.version}`,
      );
    }
    if (sourceRef.checksum_sha256 !== raw.content_checksum_sha256) {
      throw new Error(`${name}: source_ref checksum disagrees with content_checksum_sha256`);
    }
    const entries = (raw.entries as Array<Record<string, unknown>>).map(entryFromRaw);
    const refFields = ["source_id", "record_id", "title", "url", "version", "checksum_sha256"];
    const toSourceRef = (ref: Record<string, unknown>, label: string): GoldenSourceRef => {
      for (const field of refFields) {
        if (typeof ref[field] !== "string") throw new Error(`${name}: ${label} missing ${field}`);
      }
      return {
        sourceId: ref.source_id as string,
        recordId: ref.record_id as string,
        title: ref.title as string,
        url: ref.url as string,
        version: ref.version as string,
        checksumSha256: ref.checksum_sha256 as string,
      };
    };
    const sourceRefs = [toSourceRef(sourceRef, "source_ref")];
    for (const companion of (raw.companion_source_refs ?? []) as Array<Record<string, unknown>>) {
      sourceRefs.push(toSourceRef(companion, "companion_source_ref"));
    }
    chronicles.push({
      chronicleId: raw.chronicle_id as string,
      year: raw.year as number,
      revisionId,
      revisionTimestamp: raw.revision_timestamp as string,
      contentChecksum: raw.content_checksum_sha256 as string,
      sourceRefs,
      entries,
    });
  }
  return chronicles;
}

function entryFromRaw(e: Record<string, unknown>): GoldenEntry {
  return {
    entryId: e.entry_id as string,
    kind: e.kind as string,
    year: e.year as number,
    month: (e.month ?? null) as number | null,
    day: (e.day ?? null) as number | null,
    datePrecision: e.date_precision as string,
    text: e.text as string,
    qualifier: (e.qualifier ?? null) as string | null,
    subjectTitle: (e.subject_title ?? null) as string | null,
    subjectWikidataId: (e.subject_wikidata_id ?? null) as string | null,
    linkedTitles: (e.linked_titles ?? []) as string[],
    relatedYear: (e.related_year ?? null) as number | null,
    sitelinkCount: (e.sitelink_count ?? 0) as number,
    sourcePage: (e.source_page ?? "") as string,
    topic: (e.topic ?? "") as string,
    lens: (e.lens ?? "") as string,
  };
}

export interface GoldenProseCell {
  subjectEntityId: string;
  chapterId: string;
  era: string;
  overview: string;
  shortAnswer: string;
  paragraphs: string[];
  evidenceChecksum: string;
  model: string;
  generatedAt: string;
  promptVersion: string;
  checks: Record<string, unknown>;
}

export interface GoldenProseFile {
  file: string;
  subjectEntityId: string;
  cells: GoldenProseCell[];
}

export async function loadProseCells(dir: string): Promise<GoldenProseFile[]> {
  const files = await readFixtureFiles(dir);
  const records = [];
  for (const { name, text } of files) {
    const raw = requireJson(name, text);
    if (!Array.isArray(raw.cells) || typeof raw.subject_entity_id !== "string") {
      throw new Error(`${name}: prose-cell file missing cells[] or subject_entity_id`);
    }
    records.push({
      file: name,
      subjectEntityId: raw.subject_entity_id,
      cells: raw.cells.map((cell) => ({
        subjectEntityId: (cell.subject_entity_id ?? raw.subject_entity_id) as string,
        chapterId: cell.chapter_id as string,
        era: (cell.era ?? "") as string,
        overview: cell.overview as string,
        shortAnswer: (cell.short_answer ?? "") as string,
        paragraphs: cell.paragraphs as string[],
        evidenceChecksum: cell.evidence_checksum_sha256 as string,
        model: cell.model_identifier as string,
        generatedAt: (cell.generated_at ?? "") as string,
        promptVersion: (cell.prompt_version ?? "") as string,
        checks: (cell.checks ?? {}) as Record<string, unknown>,
      })),
    });
  }
  return records;
}

function requireJson(name: string, text: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${name}: expected a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

export function diffJson(actual: unknown, expected: unknown, path = "$"): Diff[] {
  if (actual === expected) return [];
  const bothPlain =
    typeof actual === "object" &&
    typeof expected === "object" &&
    actual !== null &&
    expected !== null &&
    !Array.isArray(actual) &&
    !Array.isArray(expected);
  if (bothPlain) {
    const diffs: Diff[] = [];
    const a = actual as Record<string, unknown>;
    const e = expected as Record<string, unknown>;
    for (const key of Object.keys(a)) {
      if (!(key in e)) diffs.push({ kind: "added", path: `${path}.${key}`, actual: a[key] });
      else diffs.push(...diffJson(a[key], e[key], `${path}.${key}`));
    }
    for (const key of Object.keys(e)) {
      if (!(key in a)) diffs.push({ kind: "removed", path: `${path}.${key}`, expected: e[key] });
    }
    return diffs;
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    const diffs: Diff[] = [];
    const shared = Math.min(actual.length, expected.length);
    for (let i = 0; i < shared; i++)
      diffs.push(...diffJson(actual[i], expected[i], `${path}[${i}]`));
    for (let i = shared; i < actual.length; i++)
      diffs.push({ kind: "added", path: `${path}[${i}]`, actual: actual[i] });
    for (let i = shared; i < expected.length; i++)
      diffs.push({ kind: "removed", path: `${path}[${i}]`, expected: expected[i] });
    return diffs;
  }
  return [{ kind: "changed", path, actual, expected }];
}

export function formatDiffs(diffs: Diff[]): string {
  if (diffs.length === 0) return "green: no differences";
  return diffs
    .map((d) => {
      const base = `${d.kind} at ${d.path}`;
      if (d.kind === "changed")
        return `${base} — expected ${JSON.stringify(d.expected)}, actual ${JSON.stringify(d.actual)}`;
      if (d.kind === "added") return `${base} — actual ${JSON.stringify(d.actual)} not in baseline`;
      return `${base} — baseline ${JSON.stringify(d.expected)} missing from actual`;
    })
    .join("\n");
}

// ---- Test-only pack projection (demoted from compose/year at ⑧) -------------
import type { PlaceMomentSidebar, YearDossier } from "@palimpsest/contracts";
import { LENSES, type LensId } from "@palimpsest/contracts";
import type { PlaceProsePack } from "./compose/place";
import {
  bestRecord,
  formatDate,
  slugify,
  type ThreadPersonSpec,
  type YearProsePack,
} from "./compose/year";

/**
 * Project the editorial prose pack from the frozen dream dossier. HARNESS ONLY —
 * this is how the compiler differential feeds the baseline back as input; it is
 * never a production authoring path. The authoring path is the prose lane
 * (pipeline/src/prose/year.ts), gated by I7.
 */
export function loadYearProsePack(
  baseline: YearDossier,
  chronicle: GoldenChronicle,
): YearProsePack {
  if (baseline.year !== chronicle.year) {
    throw new Error(`pack year ${baseline.year} != chronicle year ${chronicle.year}`);
  }
  const assertLens = (value: string, where: string): LensId => {
    if (!(LENSES as readonly string[]).includes(value)) {
      throw new Error(`${where}: "${value}" is not a lens in the closed set`);
    }
    return value as LensId;
  };
  const carryPerson = (
    kind: "birth" | "death",
    p: NonNullable<YearDossier["threads"]["born"]>[number],
  ): ThreadPersonSpec => {
    const spec: ThreadPersonSpec = { door: p.door };
    const best = bestRecord(chronicle, kind, p.door);
    const derivedName = best?.subjectTitle ?? undefined;
    const derivedWhen = best ? formatDate(best) : null;
    if (!best && (p.name !== undefined || p.when !== undefined)) spec.editorialOnly = true;
    if (p.name !== derivedName) spec.name = p.name;
    if (p.when !== derivedWhen) spec.when = p.when;
    if (p.where !== undefined) spec.where = p.where;
    if (p.note !== undefined) spec.note = p.note;
    return spec;
  };
  return {
    year: baseline.year,
    lede: baseline.lede,
    throughlines: baseline.throughlines.map((t) => ({
      id: t.id,
      lens: assertLens(t.lens, `throughline ${t.id}`),
      title: t.title,
      text: t.text,
      cites: t.cites,
    })),
    register: baseline.register.map((cell) => ({
      id: cell.id,
      door: cell.door,
      title: cell.title,
      text: cell.text,
      whyHere: cell.whyHere,
      where: cell.where,
      lens: assertLens(cell.lens, `register ${cell.id}`),
      starred: cell.starred === true ? true : undefined,
    })),
    state: baseline.state,
    born: (baseline.threads.born ?? []).map((p) => carryPerson("birth", p)),
    died: (baseline.threads.died ?? []).map((p) => carryPerson("death", p)),
    places: baseline.threads.places.map((p) => ({
      door: p.door,
      name: p.name,
      note: p.note ?? "",
    })),
  };
}

/**
 * Project the editorial prose pack from the frozen dream briefing. HARNESS ONLY
 * (same discipline as loadYearProsePack): what the compiler derives — the delta
 * strip's provenance note, the people's domain grouping, the strip's order —
 * is deliberately stripped, so the I11 differential against the frozen bytes
 * proves the compiler rather than echoing the baseline. Record joins (dates,
 * names compiled from sources) arrive with identity resolution at ⑭.
 */
export function loadPlaceProsePack(baseline: PlaceMomentSidebar): PlaceProsePack {
  return {
    place: baseline.place,
    moment: baseline.moment,
    lede: baseline.lede,
    polityArc: baseline.polityArc,
    rulers: baseline.rulers,
    wars: baseline.wars,
    delta: { since: baseline.delta.since, entries: baseline.delta.entries },
    constellation: {
      domains: baseline.constellation.domains,
      people: baseline.constellation.people,
      links: baseline.constellation.links,
    },
  };
}

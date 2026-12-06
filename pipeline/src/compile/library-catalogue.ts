import {
  HISTORY_END,
  HISTORY_START,
  type LibraryBook,
  LibraryBookSchema,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  type IaRecord,
  isBannedTierDWork,
  LIBRARY_COLLECTIONS,
  type LibraryCollectionKey,
  matchRegionByName,
} from "../sources/index.ts";

/**
 * Deciding only: turns archive.org catalogue records into Library books, or says why a record is
 * left out. No network, no files. Every rule here is a choice about what readers see, so each one
 * is named in `LibraryRejection` and counted in the build report.
 */

export type LibraryRejection =
  | "no-title"
  | "no-year"
  | "after-1930"
  | "periodical"
  | "banned-tier-d"
  | "implausible-year"
  | "invalid";

const LAST_PRINTED_YEAR = 1930;
/** Before printing reached Europe, a catalogue date is only believed for manuscripts and the like. */
const FIRST_PRINTED_YEAR = 1450;
const PRE_PRINT_SUBJECT_RE = /\b(?:manuscripts?|genizah|papyri|inscriptions|codex|charters)\b/i;
/** A subject period wider than this says little about when a book is set ("History -- To 1800"). */
const MAX_ABOUT_SPAN = 400;

const PERIODICAL_TITLE_RE =
  /\b(?:annual report|report of the|reports? of|bulletin|proceedings|transactions|journal of|journals of the (?:senate|house|legislative|council|general assembly|assembly)|journaux (?:de la chambre|du s[ée]nat|de l'assembl[ée]e)|sessional papers|parliamentary debates|d[ée]bats de la chambre|anzeiger|bl[äa]tter|zeitschrift|revue|magazine|gazette|calendar of|directory|year[ -]?book|annuaire|jahrbuch|jahresbericht|bollettino|minutes of|catalogue of (?:the )?(?:library|books|manuscripts)|sale catalogue|auction)\b/i;

const PERIODICAL_SUBJECT_RE =
  /\b(?:periodicals?|p[ée]riodiques|publicaciones peri[óo]dicas|societies, etc|congresses|yearbooks|directories)\b/i;

const CREATOR_ROLE_RE =
  /,?\s*\b(?:author|editor|ed\.|illustrator|translator|tr\.|compiler|engraver|printer|publisher|former owner|bookseller|joint author|creator|contributor)\b\.?/gi;

const MARC_LANG_REGION: Readonly<Record<string, WorldRegion>> = {
  chi: "east-asia",
  jpn: "east-asia",
  kor: "east-asia",
  san: "south-asia",
  hin: "south-asia",
  tam: "south-asia",
  ben: "south-asia",
  urd: "south-asia",
  mar: "south-asia",
  tel: "south-asia",
  guj: "south-asia",
  pan: "south-asia",
  pli: "south-asia",
  ara: "west-asia-north-africa",
  per: "west-asia-north-africa",
  heb: "west-asia-north-africa",
  tur: "west-asia-north-africa",
  ota: "west-asia-north-africa",
  syr: "west-asia-north-africa",
  arm: "west-asia-north-africa",
  swa: "africa",
  amh: "africa",
  gez: "africa",
  vie: "southeast-asia-oceania",
  tha: "southeast-asia-oceania",
  may: "southeast-asia-oceania",
  ind: "southeast-asia-oceania",
  tib: "central-asia-steppe",
  mon: "central-asia-steppe",
};

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
}

function list(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return (Array.isArray(value) ? value : [value]).map((v) => v.trim()).filter((v) => v !== "");
}

function inHistory(year: number): year is Year {
  return Number.isInteger(year) && year !== 0 && year >= HISTORY_START && year <= HISTORY_END;
}

const HONORIFIC_RE = /^(?:sir|lady|dame|rev\.?|mrs\.?|baron|count|countess|lord)$/i;

/** "Sarkar", "Jadunath", "Sir" → "Sir Jadunath Sarkar"; anything else unrecognised → undefined. */
function invertName(parts: readonly string[]): string | undefined {
  const [surname, given, title] = parts;
  if (surname === undefined || given === undefined || /\d/.test(given)) return undefined;
  if (parts.length === 2) return `${given} ${surname}`;
  if (parts.length === 3 && title !== undefined && HONORIFIC_RE.test(title)) {
    return `${title} ${given} ${surname}`;
  }
  return undefined;
}

/** "Schenk, Peter, 1660-1718 or 9" → name "Peter Schenk", born 1660, died 1718.
 * @internal exported for tests
 */
export function parseCreator(raw: string | undefined): {
  name?: string;
  born?: Year;
  died?: Year;
} {
  if (raw === undefined) return {};
  const cleaned = raw
    .replace(/\[.*?\]/g, "")
    .replace(CREATOR_ROLE_RE, "")
    .trim();
  const dates =
    cleaned.match(/(\d{3,4})\??\s*-\s*(\d{3,4})?/) ??
    cleaned.match(/\bb\.\s*(?:ca\.\s*)?(\d{3,4})()/i);
  const nameOnly = cleaned
    .replace(/,?\s*(?:(?:b|d|fl|ca|active|approximately)\.?\s+)*\d{3,4}.*$/i, "")
    .replace(/[,.;:\s]+$/, "")
    .trim();
  const name = invertName(nameOnly.split(/,\s*/)) ?? nameOnly;
  const born = dates?.[1] ? Number(dates[1]) : Number.NaN;
  const died = dates?.[2] ? Number(dates[2]) : Number.NaN;
  return {
    ...(name !== "" ? { name: name.slice(0, 160) } : {}),
    ...(inHistory(born) ? { born } : {}),
    ...(inHistory(died) && died >= born ? { died } : {}),
  };
}

function centuryRange(n: number, bc: boolean): [number, number] {
  return bc ? [-n * 100, -(n - 1) * 100 - 1] : [(n - 1) * 100 + 1, n * 100];
}

/** Periods named in one subject heading: centuries and year ranges, B.C. aware. */
function subjectPeriods(subject: string): Array<[number, number]> {
  const periods: Array<[number, number]> = [];
  for (const m of subject.matchAll(/\b(\d{1,2})(?:st|nd|rd|th) century(\s*B\.?\s*C)?/gi)) {
    periods.push(centuryRange(Number(m[1]), m[2] !== undefined));
  }
  for (const m of subject.matchAll(/\b(\d{1,4})\s*-\s*(\d{1,4})(\s*B\.?\s*C)?/g)) {
    const bc = m[3] !== undefined;
    const a = Number(m[1]);
    const b = Number(m[2]);
    const range: [number, number] = bc ? [-a, -b] : [a, b];
    if (range[1] >= range[0] && (bc || a >= 100)) periods.push(range);
  }
  return periods;
}

/** The narrowest usable period named across a book's subject headings, if any.
 * @internal exported for tests
 */
export function aboutPeriod(subjects: readonly string[]): { from: Year; to: Year } | undefined {
  let best: [number, number] | undefined;
  for (const subject of subjects) {
    if (/early works to \d{4}/i.test(subject)) continue;
    for (const p of subjectPeriods(subject)) {
      if (!inHistory(p[0]) || !inHistory(p[1]) || p[1] - p[0] > MAX_ABOUT_SPAN) continue;
      if (best === undefined || p[1] - p[0] < best[1] - best[0]) best = p;
    }
  }
  return best === undefined ? undefined : { from: best[0] as Year, to: best[1] as Year };
}

/** Region named by the place parts of subject headings, by majority. Person names are skipped. */
/** Language names that place a dictionary or grammar where the shared place-name rules do not. */
const LANGUAGE_REGION_RE: ReadonlyArray<readonly [WorldRegion, RegExp]> = [
  [
    "south-asia",
    /\b(?:bengali|hindustani|hindi|urdu|tamil|telugu|marathi|gujarati|punjabi|sanskrit|pali|kannada|malayalam|sinhalese|oriya|assamese|prakrit)\b/i,
  ],
  [
    "africa",
    /\b(?:hausa|swahili|zulu|amharic|igbo|ibo|twi|wolof|xhosa|kikongo|luganda|fula|somali)\b/i,
  ],
];
/** In "Hausa language -- Dictionaries -- English", English is the reader's language, not a place. */
const READER_LANGUAGE_RE =
  /^\s*(?:english|french|german|latin|dutch|portuguese|spanish|italian)(?: language)?\s*$/i;

function partRegion(part: string): WorldRegion | undefined {
  if (/,\s*\d{3,4}/.test(part)) return undefined;
  return LANGUAGE_REGION_RE.find(([, re]) => re.test(part))?.[0] ?? matchRegionByName(part);
}

/**
 * Region votes from one heading. In a bilingual heading ("Hausa language -- Dictionaries --
 * English") the reader's European language is not counted; in "French language -- Grammar" it is.
 */
function subjectVotes(subject: string): WorldRegion[] {
  const parts = subject.split("--");
  const placed = parts.flatMap((part) => {
    const region = partRegion(part);
    return region === undefined ? [] : [{ region, reader: READER_LANGUAGE_RE.test(part) }];
  });
  const bilingual = /\blanguages?\b/i.test(subject) && placed.some((p) => !p.reader);
  return placed.filter((p) => !(bilingual && p.reader)).map((p) => p.region);
}

function subjectRegion(subjects: readonly string[]): WorldRegion | undefined {
  const votes = new Map<WorldRegion, number>();
  for (const region of subjects.flatMap(subjectVotes)) {
    votes.set(region, (votes.get(region) ?? 0) + 1);
  }
  let winner: WorldRegion | undefined;
  let top = 0;
  for (const [region, n] of votes) {
    if (n > top) {
      winner = region;
      top = n;
    }
  }
  return winner;
}

/** "Berlin : Überreicht von …" → "Berlin"; "[Netherlands : s.n.]" → "Netherlands".
 * @internal exported for tests
 */
export function printedPlace(publisher: string | undefined): string | undefined {
  if (publisher === undefined) return undefined;
  const place = publisher
    .replace(/^\[|\]$/g, "")
    .split(/\s*:\s*/)[0]
    ?.replace(/[[\]?]/g, "")
    .replace(/[,.;\s]+$/, "")
    .trim()
    // Old imprints run on: "In Padoua, Appresso Pietro Paolo Tozzi" → "Padoua".
    .split(/,\s*/)[0]
    ?.replace(/^(?:in|apud|a|à|en|par|zu|bey|bei|impressum)\s+/i, "");
  if (place === undefined || place === "" || /^s\.\s*l\.?$/i.test(place) || /\d/.test(place)) {
    return undefined;
  }
  return place.slice(0, 80);
}

function parseYear(record: IaRecord): number {
  const raw = record.year ?? first(record.date)?.slice(0, 4);
  return Number(typeof raw === "string" ? raw.slice(0, 4) : raw);
}

/** Catalogues use 1 January of a round century when they only know "1900s". */
function isPlaceholderDate(record: IaRecord, year: number): boolean {
  return year % 100 === 0 && (first(record.date)?.startsWith(`${year}-01-01`) ?? false);
}

const HIJRI_LANG_RE = /^(?:ara|arabic|per|persian|ota|ottoman|urd|urdu)/i;
const PERSIAN_LANG_RE = /^(?:per|persian)/i;
const EAST_ASIAN_LANG_RE = /^(?:chi|chinese|zh|jpn|japanese|ja|kor|korean|ko)\b/i;

/**
 * The printed year in the Common Era, and whether it is uncertain. Arabic, Persian, Ottoman and
 * Urdu books are often catalogued in Hijri years (1307 AH is about 1890 CE); a year before printing
 * reached Europe in one of those languages is read as Hijri. Persian years from 1300 may be solar
 * Hijri (used in Iran from 1925, 1307 SH is 1928), so those are flagged uncertain.
 */
function catalogueYear(
  record: IaRecord,
  subjects: readonly string[],
): { year: number; uncertain: boolean } {
  const raw = parseYear(record);
  const langs = list(record.language);
  const hijri =
    raw >= 1000 &&
    raw < FIRST_PRINTED_YEAR &&
    langs.some((l) => HIJRI_LANG_RE.test(l)) &&
    !subjects.some((s) => PRE_PRINT_SUBJECT_RE.test(s));
  if (!hijri) return { year: raw, uncertain: isPlaceholderDate(record, raw) };
  return {
    year: Math.round(raw * 0.970229 + 621.5643),
    uncertain: raw >= 1300 && langs.some((l) => PERSIAN_LANG_RE.test(l)),
  };
}

/** Strip volume and copy markers so the volumes of one set share a key. */
function volumeKey(title: string, creator: string | undefined, year: number): string {
  const norm = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b(?:vol|v|tome|bd|band|t|pt|part|no|nr)\.?\s*[\divxlc]+\b/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return `${norm}|${(creator ?? "").toLowerCase()}|${year}`;
}

/** Drop keys whose value is undefined, so optional fields are absent rather than empty. */
function withoutUndefined(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
}

interface Candidate {
  book: LibraryBook;
  key: string;
}

function libraryLabel(key: LibraryCollectionKey): string {
  return LIBRARY_COLLECTIONS.find((c) => c.key === key)?.label ?? key;
}

function rejectReason(
  record: IaRecord,
  title: string | undefined,
  year: number,
  subjects: readonly string[],
) {
  if (title === undefined) return "no-title" as const;
  // "19" or "18" is a catalogue's "19--": the century only, which may also mean after 1930.
  if (!inHistory(year) || year < 100) return "no-year" as const;
  if (year > LAST_PRINTED_YEAR) return "after-1930" as const;
  // Woodblock printing in China, Korea and Japan is centuries older than Gutenberg.
  const eastAsian = year >= 700 && list(record.language).some((l) => EAST_ASIAN_LANG_RE.test(l));
  if (
    year < FIRST_PRINTED_YEAR &&
    !eastAsian &&
    !subjects.some((s) => PRE_PRINT_SUBJECT_RE.test(s))
  ) {
    return "implausible-year" as const;
  }
  if (PERIODICAL_TITLE_RE.test(title) || subjects.some((s) => PERIODICAL_SUBJECT_RE.test(s))) {
    return "periodical" as const;
  }
  if (isBannedTierDWork(title, first(record.creator) ?? "")) return "banned-tier-d" as const;
  return undefined;
}

/** One catalogue record → a Library book (importance filled in later), or the reason it is left out. */
export function decideRecord(
  record: IaRecord,
  collection: LibraryCollectionKey,
): Candidate | { rejected: LibraryRejection } {
  const title = first(record.title)?.replace(/\s+/g, " ");
  const subjects = list(record.subject);
  const { year, uncertain } = catalogueYear(record, subjects);
  const reason = rejectReason(record, title, year, subjects);
  if (reason !== undefined || title === undefined) return { rejected: reason ?? "no-title" };
  const creator = parseCreator(first(record.creator));
  const about = aboutPeriod(subjects);
  const place = printedPlace(first(record.publisher));
  const lang = first(record.language)?.toLowerCase().slice(0, 8);
  const pages = Number(record.imagecount);
  const parsed = LibraryBookSchema.safeParse(
    withoutUndefined({
      id: `ia:${record.identifier}`,
      iaId: record.identifier,
      title: title.slice(0, 300),
      creator: creator.name,
      creatorBorn: creator.born,
      creatorDied: creator.died,
      printedYear: year,
      printedYearUncertain: uncertain,
      printedPlace: place,
      printedRegion: place !== undefined ? matchRegionByName(place) : undefined,
      aboutFrom: about?.from,
      aboutTo: about?.to,
      region: subjectRegion(subjects) ?? MARC_LANG_REGION[lang ?? ""],
      lang: lang !== undefined && lang.length >= 2 ? lang : undefined,
      subjects: subjects.slice(0, 6).map((s) => s.slice(0, 200)),
      earlyWork: subjects.some((s) => /early works to 1800/i.test(s)),
      library: libraryLabel(collection),
      volumes: 1,
      otherIaIds: [],
      pages: Number.isInteger(pages) && pages > 0 ? pages : undefined,
      downloads: Math.max(0, Math.round(record.downloads ?? 0)),
      importance: 0,
    }),
  );
  if (!parsed.success) return { rejected: "invalid" };
  return { book: parsed.data, key: volumeKey(title, creator.name, year) };
}

/** Fold the volumes and copies of one set into a single book, led by its most-read volume. */
export function groupVolumes(candidates: readonly Candidate[]): LibraryBook[] {
  const groups = new Map<string, LibraryBook[]>();
  for (const c of candidates) {
    const group = groups.get(c.key);
    if (group === undefined) groups.set(c.key, [c.book]);
    else group.push(c.book);
  }
  return [...groups.values()].map((group) => {
    const sorted = [...group].sort((a, b) => b.downloads - a.downloads);
    const lead = sorted[0] as LibraryBook;
    return {
      ...lead,
      volumes: group.length,
      otherIaIds: sorted.slice(1, 41).map((b) => b.iaId),
      // A set ranks by its most-read volume: summing would lift a magazine's 200 issues above any book.
      downloads: lead.downloads,
    };
  });
}

const UNSIGNED_RUN_MIN_VOLUMES = 10;

/**
 * An unsigned run of ten or more scans with no subject headings is a magazine the title rules
 * missed (The Atlantic, Stead's Review, The Forum): in the 2026-12 catalogue 328 such sets were
 * almost all periodicals, against a handful of text series.
 */
export function isUnsignedRun(book: LibraryBook): boolean {
  return (
    book.creator === undefined &&
    book.subjects.length === 0 &&
    book.volumes >= UNSIGNED_RUN_MIN_VOLUMES
  );
}

/**
 * Importance 0–100: how much a book is read (log of downloads, against the most-read book), plus
 * a fairness lift for books about places outside Europe and the Americas, and a rarity lift for
 * books printed before 1700.
 */
export function scoreImportance(books: readonly LibraryBook[]): LibraryBook[] {
  // A loop, not Math.max(...spread): the catalogue has hundreds of thousands of books.
  const most = books.reduce((max, b) => Math.max(max, b.downloads), 1);
  const maxLog = Math.log10(1 + most);
  return books.map((book) => {
    const reach = (Math.log10(1 + book.downloads) / maxLog) * 80;
    const fairness =
      book.region !== undefined && book.region !== "europe" && book.region !== "americas" ? 12 : 0;
    const rarity = book.printedYear < 1700 ? 8 : 0;
    return {
      ...book,
      importance: Math.min(100, Math.round((reach + fairness + rarity) * 10) / 10),
    };
  });
}

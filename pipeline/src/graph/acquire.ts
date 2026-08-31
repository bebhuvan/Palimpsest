// Corpus candidate acquisition (P2 ⑯): one pinned WDQS snapshot of the
// candidate pool — per-kind bands, each filled by walking Wikipedia sitelink
// counts DOWNWARD from the top (prominence, V1 chronicle_subjects' measure).
// WDQS cannot ORDER BY wikibase:sitelinks across the knowledge base (504s at
// 60s, verified 2026-08-31), but an exact-value lookup is an indexed scan
// (<1s) — so the acquirer descends value-by-value in small batches until the
// band fills. Deterministic: strict descending values, ?item order within a
// value, band cut recorded in the snapshot. Live WDQS is an acquisition-time
// dependency only (I6): builds read the digest-verified envelope offline.
import { createHash } from "node:crypto";
import { ENTITY_KINDS, type EntityKind } from "@palimpsest/contracts";
import { type CorpusCandidate, mostSpecificKind, type WeirdPick } from "./corpus";

export const CANDIDATES_FORMAT = "wikidata-corpus-candidates-v1";
export const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";

const QID = /^Q\d+$/;

/** The walk window: 500 sitelinks is already past every plausible entity;
 * below 40 the per-value sets get huge and the corpus tail isn't the point. */
const SL_MAX = 500;
const SL_MIN = 40;
/** Small batches: the NOT EXISTS exclusion walk makes each request heavy —
 * three values keeps every query inside WDQS's 60s wall (504s verified). */
const VALUES_PER_BATCH = 3;

/** Span years in repo convention (BCE negative, no year zero) — an entity
 * dated outside is dropped; undated rows are kept (honest absence). */
const SPAN_START = -3400;
const SPAN_END = 2024;

/**
 * Wikidata's YEAR() is astronomical ISO (verified 2026-08-31: Julius Caesar,
 * born 100 BC → -99, died 44 BC → -43; historical year N BCE is stored as
 * -(N-1), and ISO 0 is 1 BCE). Repo convention (timeline.ts, chronicles) is
 * historical numbering with no year zero: shift negatives (and 0) by −1 once,
 * here, at the boundary — consumers never see an ISO year.
 */
export function isoYearToRepoYear(isoYear: number): number {
  return isoYear <= 0 ? isoYear - 1 : isoYear;
}

export function digestOf(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Canonical bytes the envelope's digest pins: rows sorted by numeric QID,
 * then kind, then label — never arrival order, and codepoint compares only
 * (same rule as the search index; a different ICU must not change the bytes
 * a digest pins). */
export function canonicalCandidatesBytes(rows: CorpusCandidate[]): Uint8Array {
  const sorted = [...rows].sort(
    (a, b) =>
      Number(a.qid.slice(1)) - Number(b.qid.slice(1)) ||
      cmpCodepoints(a.kind, b.kind) ||
      cmpCodepoints(a.label, b.label),
  );
  return new TextEncoder().encode(JSON.stringify(sorted));
}

/** Lowercase-codepoint string compare — deterministic across platforms
 * (never localeCompare; compose/search.ts's rule, shared here). */
function cmpCodepoints(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isCandidate(row: unknown): row is CorpusCandidate {
  const r = row as Record<string, unknown>;
  if (typeof r.qid !== "string" || !QID.test(r.qid)) return false;
  if (typeof r.label !== "string" || r.label.length === 0) return false;
  if (typeof r.kind !== "string" || !ENTITY_KINDS.includes(r.kind as EntityKind)) return false;
  if (typeof r.sitelinks !== "number" || !Number.isInteger(r.sitelinks) || r.sitelinks < 0) {
    return false;
  }
  if (r.enwikiTitle !== undefined && (typeof r.enwikiTitle !== "string" || !r.enwikiTitle)) {
    return false;
  }
  for (const key of ["startYear", "endYear"] as const) {
    const value = r[key];
    if (value !== undefined && (typeof value !== "number" || !Number.isInteger(value)))
      return false;
  }
  if (r.weirdFetched !== undefined && typeof r.weirdFetched !== "boolean") return false;
  return true;
}

/**
 * Load a pinned candidate snapshot. Malformed rows are dropped so a partially
 * corrupt snapshot cannot poison admission; the recorded digest covers the
 * KEPT rows in canonical form, so tampering with kept rows fails closed.
 * Bands that failed mid-walk are carried back to the caller — a truncated
 * snapshot must never pass as complete.
 */
export async function loadCandidates(
  path: string,
): Promise<{ rows: CorpusCandidate[]; failedBands: Array<{ kind: string; where: string }> }> {
  const payload = (await Bun.file(path).json()) as Record<string, unknown>;
  if (
    payload.format !== CANDIDATES_FORMAT ||
    !Array.isArray(payload.rows) ||
    typeof payload.sha256 !== "string"
  ) {
    throw new Error(`candidate snapshot ${path}: not a ${CANDIDATES_FORMAT} envelope`);
  }
  const rows: CorpusCandidate[] = [];
  for (const raw of payload.rows) if (isCandidate(raw)) rows.push(raw as CorpusCandidate);
  const digest = digestOf(canonicalCandidatesBytes(rows));
  if (digest !== payload.sha256) {
    throw new Error(
      `candidate snapshot ${path}: recorded digest does not match its rows (got ${digest.slice(0, 12)}…, want ${payload.sha256.slice(0, 12)}…)`,
    );
  }
  const failedBands = Array.isArray(payload.failed_bands)
    ? (payload.failed_bands as Array<{ kind?: unknown; where?: unknown }>)
        .filter((b) => typeof b?.kind === "string" && typeof b?.where === "string")
        .map((b) => ({ kind: b.kind as string, where: b.where as string }))
    : [];
  return { rows, failedBands };
}

// ---- Band plan --------------------------------------------------------------
//
// Per-kind maxima summing to the 2,550 prominence share of the 3,000 target
// (the other 450 seats are the weird quota). Bands are MAXIMA: a thin band
// (few entities with ≥40 sitelinks) undershoots and admit's floor guard
// judges the total, not each band. Classes verified against Wikidata
// 2026-08-31 (labels + instance-of reality: Hagia Sophia is mosque/museum —
// both under building via P279*; Plague of Justinian is pandemic, not
// epidemic; The Tale of Genji is literary work, not book).

interface Band {
  kind: EntityKind;
  /** Class roots constraining P31 (walked via P279* unless directOnly). */
  roots: string[];
  /** Extra roots used ONLY to classify weird picks (never to fill bands):
   * owner picks may be typed more broadly than the band admits — written
   * work reaches chronicles AND websites/lists/software, so bands stay
   * narrow while picks close. */
  pickRoots?: string[];
  /** Classes that disqualify an item for this band even though a root
   * reaches it — the broad roots (architectural structure) also reach
   * cities, airports, ships, restaurant chains. Verified closures. */
  excludeRoots?: string[];
  directOnly?: boolean;
  limit: number;
  /** Wikidata properties binding start/end years (first bound wins). */
  startProps?: string[];
  endProps?: string[];
}

export const BANDS: Band[] = [
  {
    kind: "person",
    roots: ["Q5"],
    directOnly: true,
    limit: 1100,
    startProps: ["P569"],
    endProps: ["P570"],
  },
  { kind: "place", roots: ["Q515", "Q486972"], limit: 350 },
  // Polity keeps NO exclude roots: the NOT EXISTS city walk is the one query
  // shape WDQS reliably 504s on for this band (two runs died there; structure
  // completes with the same clause). City-states (Hamburg, Venice) therefore
  // ride the polity band — admission's merge gives them one row each, and the
  // kind mix reports the assignment honestly. Owner can steer next acquire.
  {
    kind: "polity",
    roots: ["Q3024240"],
    limit: 300,
    startProps: ["P571"],
    endProps: ["P576"],
  },
  {
    kind: "conflict",
    roots: ["Q198", "Q178561", "Q645883"],
    limit: 300,
    startProps: ["P580", "P585"],
    endProps: ["P582"],
  },
  // Books, literary works, maps only. written work (Q47461344) is the junk
  // magnet — in Wikidata's tree websites, list pages, time zones, and
  // software all walk into it — so it stays OUT of the band and survives
  // only as a pickRoot: an owner pick like the Ravenna Cosmography (typed
  // written work) still classifies as work.
  {
    kind: "work",
    roots: ["Q571", "Q7725634", "Q4006"],
    pickRoots: ["Q47461344"],
    limit: 300,
    startProps: ["P577"],
  },
  // architectural structure (Q811979) + archaeological site (Q839954): covers
  // tombs, walls, earthworks — the ancient built world beyond "building". The
  // broad root also reaches cities, airports, ships, spacecraft, streets,
  // squares, parks, and restaurant chains; the exclude roots prune those
  // (closures verified live 2026-08-31).
  {
    kind: "structure",
    roots: ["Q811979", "Q839954"],
    excludeRoots: [
      "Q515",
      "Q486972",
      "Q62447",
      "Q11446",
      "Q40218",
      "Q34442",
      "Q174782",
      "Q212869",
      "Q11707",
      "Q4830453",
    ],
    limit: 150,
    startProps: ["P571"],
    endProps: ["P576"],
  },
  {
    kind: "epidemic",
    roots: ["Q44512", "Q12184"],
    limit: 50,
    startProps: ["P585", "P580"],
    endProps: ["P582"],
  },
];

// ---- SPARQL -----------------------------------------------------------------

interface SparqlRow {
  item?: { value?: string };
  label?: { value?: string };
  sl?: { value?: string };
  enwiki?: { value?: string };
  ys?: { value?: string };
  ye?: { value?: string };
  root?: { value?: string };
}

export type Fetcher = (query: string) => Promise<SparqlRow[]>;

const SELECT = `SELECT DISTINCT ?item ?label ?sl ?enwiki ?ys ?ye WHERE {
__WHERE__
}
ORDER BY DESC(?sl) ?item`;

function bandQuery(band: Band, values: number[]): string {
  const where: string[] = [];
  where.push(`  VALUES ?sl { ${values.join(" ")} }`);
  where.push("  ?item wikibase:sitelinks ?sl .");
  const classPath = band.directOnly
    ? `?item wdt:P31 wd:${band.roots[0]} .`
    : `?item wdt:P31/wdt:P279* ?root .\n  VALUES ?root { ${band.roots
        .map((r) => `wd:${r}`)
        .join(" ")} } .`;
  where.push(`  ${classPath}`);
  if (band.excludeRoots && band.excludeRoots.length > 0) {
    where.push(
      `  FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* ?exRoot . VALUES ?exRoot { ${band.excludeRoots
        .map((r) => `wd:${r}`)
        .join(" ")} } }`,
    );
  }
  where.push('  ?item rdfs:label ?label . FILTER(LANG(?label) = "en")');
  where.push(
    "  OPTIONAL { ?enw schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }",
  );
  for (const [slot, props] of [
    ["ys", band.startProps ?? []],
    ["ye", band.endProps ?? []],
  ] as const) {
    props.forEach((prop, i) => {
      where.push(
        `  OPTIONAL { ?item wdt:${prop} ?d${slot}${i} . BIND(YEAR(?d${slot}${i}) AS ?${slot}Raw${i}) }`,
      );
    });
    if (props.length > 0) {
      where.push(
        `  BIND(COALESCE(${props.map((_, i) => `?${slot}Raw${i}`).join(", ")}) AS ?${slot})`,
      );
    }
  }
  return SELECT.replace("__WHERE__", where.join("\n"));
}

function weirdQuery(picks: WeirdPick[], bands: Band[]): string {
  const where: string[] = [];
  where.push(`  VALUES ?item { ${picks.map((p) => `wd:${p.qid}`).join(" ")} }`);
  where.push("  ?item wikibase:sitelinks ?sl .");
  where.push("  ?item wdt:P31/wdt:P279* ?root .");
  where.push('  ?item rdfs:label ?label . FILTER(LANG(?label) = "en")');
  where.push(
    "  OPTIONAL { ?enw schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }",
  );
  // Every band's date properties, so a pick's span comes back the same way a
  // band row's does (a pick matches at most a few of these OPTIONALs).
  const propsFor = (role: "start" | "end") => {
    const props = new Set<string>();
    for (const band of bands) {
      const list = role === "start" ? band.startProps : band.endProps;
      for (const prop of list ?? []) props.add(prop);
    }
    return [...props];
  };
  for (const [slot, role] of [
    ["ys", "start"],
    ["ye", "end"],
  ] as const) {
    const props = propsFor(role);
    props.forEach((prop, i) => {
      where.push(
        `  OPTIONAL { ?item wdt:${prop} ?d${slot}${i} . BIND(YEAR(?d${slot}${i}) AS ?${slot}Raw${i}) }`,
      );
    });
    if (props.length > 0) {
      where.push(
        `  BIND(COALESCE(${props.map((_, i) => `?${slot}Raw${i}`).join(", ")}) AS ?${slot})`,
      );
    }
  }
  return `SELECT DISTINCT ?item ?label ?sl ?enwiki ?root ?ys ?ye WHERE {
${where.join("\n")}
}`;
}

function qidFromUri(uri: string | undefined): string | null {
  if (!uri) return null;
  const qid = uri.replace(/.*\//, "");
  return QID.test(qid) ? qid : null;
}

/** Map a band row to a candidate, or null when it must not join the pool. */
// Wikidata's tree carries Wikimedia's own pages as items ("Module:Category
// handler" walks to written work); they are not entities of any corpus kind.
// Same filter class as identity resolve's NOT_AN_ENTITY — mechanical, honest.
const WIKI_NAMESPACE =
  /^(Wikipedia|Project|Module|Template|Category|Portal|Help|File|Talk|Draft|User|Special):/i;
/** Q52 is Wikipedia itself — an encyclopedia/website, not a historical entity. */
const WIKIMEDIA_INTERNAL_QIDS = new Set(["Q52"]);

/** Post-acquisition quality gate over loaded rows: drops wiki-namespace
 * pages and the Wikipedia item. Applied during band filling too — junk must
 * not consume band slots, or lower-sitelink real entities never backfill. */
export function isWikimediaJunk(qid: string, label: string, enwikiTitle?: string): boolean {
  if (WIKIMEDIA_INTERNAL_QIDS.has(qid)) return true;
  if (WIKI_NAMESPACE.test(label)) return true;
  if (enwikiTitle && WIKI_NAMESPACE.test(enwikiTitle)) return true;
  return false;
}

export function filterCandidateRows(rows: CorpusCandidate[]): CorpusCandidate[] {
  return rows.filter((row) => !isWikimediaJunk(row.qid, row.label, row.enwikiTitle));
}

function bandRowToCandidate(row: SparqlRow, kind: EntityKind): CorpusCandidate | null {
  const qid = qidFromUri(row.item?.value);
  const label = row.label?.value ?? "";
  const sitelinks = Number(row.sl?.value);
  if (!qid || !label || !Number.isInteger(sitelinks) || sitelinks < 0) return null;
  const enwiki = row.enwiki?.value;
  if (isWikimediaJunk(qid, label, enwiki)) return null;
  const candidate: CorpusCandidate = { qid, label, kind, sitelinks };
  if (enwiki) candidate.enwikiTitle = enwiki;
  const ys = row.ys?.value;
  const ye = row.ye?.value;
  if (ys !== undefined) {
    const start = isoYearToRepoYear(Number(ys));
    if (start < SPAN_START || start > SPAN_END) return null; // outside the corpus span
    candidate.startYear = start;
  }
  if (ye !== undefined) {
    const end = isoYearToRepoYear(Number(ye));
    if (end < SPAN_START || end > SPAN_END) return null;
    candidate.endYear = end;
  }
  return candidate;
}

/** Fill one band by walking sitelink values downward until the band holds
 * `limit` distinct QIDs (or the window bottoms out). Returns rows in walk
 * order — the band cut is recorded by the snapshot, never re-derived. A band
 * whose fetches fail even after retries returns what it banked plus its
 * identity — the run continues, the shortfall is loud. */
async function fillBand(
  band: Band,
  fetcher: Fetcher,
  log: (line: string) => void,
): Promise<{ rows: CorpusCandidate[]; failedAt?: string }> {
  const seen = new Set<string>();
  const rows: CorpusCandidate[] = [];
  for (let top = SL_MAX; top >= SL_MIN; top -= VALUES_PER_BATCH) {
    const values: number[] = [];
    for (let v = top; v > top - VALUES_PER_BATCH && v >= SL_MIN; v--) values.push(v);
    let batch: SparqlRow[];
    try {
      batch = await fetcher(bandQuery(band, values));
    } catch (err) {
      const where = `sitelinks ${values[0]}–${values[values.length - 1]}`;
      log(
        `  band ${band.kind}: FAILED at ${where} after retries (${err instanceof Error ? err.message : err}) — banking ${rows.length}/${band.limit}`,
      );
      return { rows, failedAt: where };
    }
    for (const raw of batch) {
      const candidate = bandRowToCandidate(raw, band.kind);
      if (!candidate || seen.has(candidate.qid)) continue;
      seen.add(candidate.qid);
      rows.push(candidate);
      if (rows.length >= band.limit) return { rows };
    }
    if (top % 50 < VALUES_PER_BATCH) {
      log(`  band ${band.kind}: ${rows.length}/${band.limit} at sitelinks ≥ ${top}`);
    }
  }
  log(
    `  band ${band.kind}: window exhausted at ${rows.length}/${band.limit} (fewer ${band.kind}s with ≥${SL_MIN} sitelinks than the band maximum)`,
  );
  return { rows };
}

/** Fetch the weird picks (any class), mapping each to a kind via the band
 * roots it matches. Unmatched picks fail loudly — the owner sees why. */
async function fetchWeirdPicks(
  picks: WeirdPick[],
  bands: Band[],
  fetcher: Fetcher,
): Promise<CorpusCandidate[]> {
  if (picks.length === 0) return [];
  const rootToKind = new Map<string, EntityKind>();
  for (const band of bands) {
    for (const root of band.roots) rootToKind.set(root, band.kind);
    for (const root of band.pickRoots ?? []) rootToKind.set(root, band.kind);
  }
  const raw = await fetcher(weirdQuery(picks, bands));
  const byQid = new Map<string, { kinds: Set<EntityKind>; row: SparqlRow }>();
  for (const row of raw) {
    const qid = qidFromUri(row.item?.value);
    if (!qid || !picks.some((p) => p.qid === qid)) continue;
    const rootUri = row.root?.value ?? "";
    const root = rootUri.replace(/.*\//, "");
    const kind = rootToKind.get(root);
    const entry = byQid.get(qid) ?? { kinds: new Set<EntityKind>(), row };
    if (kind) entry.kinds.add(kind);
    entry.row = row;
    byQid.set(qid, entry);
  }
  const out: CorpusCandidate[] = [];
  for (const pick of picks) {
    const entry = byQid.get(pick.qid);
    if (!entry || entry.kinds.size === 0) {
      throw new Error(
        `corpus acquire: weird pick ${pick.qid} matched no band class — Wikidata types it outside the corpus kinds${
          entry
            ? ` (item found: ${entry.row.label?.value ?? ""})`
            : " (item not found or label-less)"
        } — pick an entity of the corpus kinds or extend a band`,
      );
    }
    const candidate = bandRowToCandidate(entry.row, mostSpecificKind(entry.kinds));
    if (!candidate) {
      throw new Error(`corpus acquire: weird pick ${pick.qid} returned a malformed row`);
    }
    candidate.weirdFetched = true;
    out.push(candidate);
  }
  return out;
}

/**
 * Bounded retry with backoff for transient WDQS failures (5xx/timeout blips).
 * A 30-minute acquisition must not die on one bad gateway: attempts burn
 * through 502s/429s, and only the final failure propagates.
 */
export function retryFetch(
  fetcher: Fetcher,
  opts: { attempts?: number; delayMs?: number } = {},
): Fetcher {
  // Deep by design: a full walk takes ~40 minutes, and WDQS sheds load with
  // 504s in windows that outlast polite retries. Ten attempts with 30s
  // escalating backoff rides out an outage instead of discarding the run.
  const attempts = opts.attempts ?? 10;
  const delayMs = opts.delayMs ?? 30_000;
  return async (query: string) => {
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await fetcher(query);
      } catch (err) {
        lastError = err;
        if (attempt < attempts) {
          await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
        }
      }
    }
    throw lastError;
  };
}

/** Acquire the full pool into a pinned envelope at `outputPath`. */
export async function acquireCandidates(opts: {
  outputPath: string;
  picks: WeirdPick[];
  userAgent: string;
  /** Band plan override (tests use tiny bands; production uses BANDS). */
  bands?: Band[];
  fetchWdqs?: Fetcher;
  log?: (line: string) => void;
}): Promise<{
  perBand: Record<string, number>;
  weird: number;
  total: number;
  sha256: string;
  failedBands: Array<{ kind: EntityKind; where: string }>;
}> {
  if (!opts.userAgent.trim()) {
    throw new Error("a descriptive User-Agent is required by the Wikidata Query Service");
  }
  const log = opts.log ?? (() => {});
  const bands = opts.bands ?? BANDS;
  const rawFetcher: Fetcher =
    opts.fetchWdqs ??
    (async (query: string) => {
      const response = await fetch(`${WIKIDATA_SPARQL_URL}?query=${encodeURIComponent(query)}`, {
        headers: {
          accept: "application/sparql-results+json",
          "user-agent": opts.userAgent,
        },
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) {
        throw new Error(`WDQS failed: HTTP ${response.status}`);
      }
      const payload = (await response.json()) as { results?: { bindings?: SparqlRow[] } };
      return payload.results?.bindings ?? [];
    });
  const fetcher: Fetcher = opts.fetchWdqs ?? retryFetch(rawFetcher);

  const rows: CorpusCandidate[] = [];
  const perBand: Record<string, number> = {};
  const failedBands: Array<{ kind: EntityKind; where: string }> = [];
  for (const band of bands) {
    const { rows: bandRows, failedAt } = await fillBand(band, fetcher, log);
    perBand[band.kind] = bandRows.length;
    rows.push(...bandRows);
    if (failedAt) failedBands.push({ kind: band.kind, where: failedAt });
  }
  const weirdRows = await fetchWeirdPicks(opts.picks, bands, fetcher);
  const bandQids = new Set(rows.map((r) => r.qid));
  const extraWeird = weirdRows.filter((r) => !bandQids.has(r.qid));
  rows.push(...extraWeird);

  const kept = filterCandidateRows(rows);

  const sha256 = digestOf(canonicalCandidatesBytes(kept));
  const envelope = {
    format: CANDIDATES_FORMAT,
    description:
      "Corpus candidate pool: per-kind sitelink bands walked downward from 500, plus " +
      "weird-list picks fetched explicitly. Acquisition-time only; builds read offline.",
    source: WIKIDATA_SPARQL_URL,
    acquired_at: new Date().toISOString(),
    row_count: kept.length,
    sha256,
    failed_bands: failedBands,
    rows: kept,
  };
  await Bun.write(opts.outputPath, JSON.stringify(envelope));
  return { perBand, weird: extraWeird.length, total: kept.length, sha256, failedBands };
}

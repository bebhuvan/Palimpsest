import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Coords, type Qid, QidSchema, type WorldRegion } from "@palimpsest/schema";
import type { Vault } from "../vault/index.ts";
import { harvestCommonsFilesIntoVault } from "./museum-fetch.ts";
import { parseWikidataEntity, summarizeWikidataEntity } from "./wikidata.ts";
import {
  fetchWikidataQidsIntoVault,
  fetchWikimediaJson,
  fetchWikipediaPage,
} from "./wikimedia-fetch.ts";

/**
 * The candidate pool for "People of the Age": every dead (or floruit-dated) human on
 * Wikidata with at least 8 Wikipedia/Wikimedia sitelinks, with dates, the coordinates of
 * the places tied to their life, and their occupations. Fetched from the QLever Wikidata
 * mirror because the Wikidata Query Service times out on a query this wide. Wikidata is CC0.
 */

const QLEVER_ENDPOINT = "https://qlever.dev/api/wikidata";
const USER_AGENT = "Palimpsest/3.0 (https://palimpsest.world)";
const POOL_DIR = "wikidata-people";
const POOL_FILE = "pool.tsv";

const POOL_QUERY = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/>
SELECT ?p ?sl (SAMPLE(?lab) AS ?label) (SAMPLE(?enw) AS ?enwiki) (SAMPLE(?b) AS ?birth) (SAMPLE(?d) AS ?death) (SAMPLE(?fl) AS ?floruit) (SAMPLE(?bc) AS ?bcoord) (SAMPLE(?wc) AS ?wcoord) (SAMPLE(?dc) AS ?dcoord) (SAMPLE(?cc) AS ?ccoord) (GROUP_CONCAT(DISTINCT STR(?occ); separator=" ") AS ?occs) WHERE {
  ?p wdt:P31 wd:Q5 ; wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  FILTER NOT EXISTS { ?p wdt:P31 ?myth . VALUES ?myth { wd:Q4271324 wd:Q13002315 wd:Q178885 wd:Q979507 wd:Q15632617 wd:Q95074 wd:Q20643955 } }
  OPTIONAL { ?p wdt:P569 ?b }
  OPTIONAL { ?p wdt:P570 ?d }
  OPTIONAL { ?p wdt:P1317 ?fl }
  FILTER(BOUND(?d) || BOUND(?fl))
  OPTIONAL { ?p rdfs:label ?lab . FILTER(LANG(?lab) = "en") }
  OPTIONAL { ?enw schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?p wdt:P19 ?bp . ?bp wdt:P625 ?bc }
  OPTIONAL { ?p wdt:P937|wdt:P551 ?wp . ?wp wdt:P625 ?wc }
  OPTIONAL { ?p wdt:P20|wdt:P119 ?dp . ?dp wdt:P625 ?dc }
  OPTIONAL { ?p wdt:P27 ?cy . ?cy wdt:P625|(wdt:P36/wdt:P625) ?cc }
  OPTIONAL { ?p wdt:P106 ?occ }
} GROUP BY ?p ?sl`;

/** POST a query to QLever, waiting out its rate limit (it answers 429 to bursts). */
async function qleverTsv(query: string, timeoutMs: number): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(QLEVER_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "text/tab-separated-values",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: new URLSearchParams({ query }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) return res.text();
    if ((res.status !== 429 && res.status < 500) || attempt >= 5) {
      throw new Error(`QLever: HTTP ${res.status}`);
    }
    const wait = Number(res.headers.get("retry-after")) || 15 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, Math.min(wait, 400) * 1000));
  }
}

export interface PeoplePoolRow {
  qid: Qid;
  sitelinks: number;
  label: string;
  enwikiTitle?: string | undefined;
  /** Historical years (1 BCE = -1, no year zero). */
  birth?: number | undefined;
  death?: number | undefined;
  floruit?: number | undefined;
  /** Birthplace, then place of work or residence, then death or burial place, then country. */
  coords?: Coords | undefined;
  occupations: Qid[];
}

/** Download the pool to `data/raw/wikidata-people/` with a manifest recording when and from where. */
export async function fetchPeoplePool(rawDir: string): Promise<string> {
  const tsv = await qleverTsv(POOL_QUERY, 600_000);
  const rows = parsePeoplePool(tsv);
  if (rows.length < 100_000) {
    throw new Error(`QLever people pool looks truncated: only ${rows.length} rows.`);
  }
  const dir = join(rawDir, POOL_DIR);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, POOL_FILE);
  writeFileSync(path, tsv);
  writeFileSync(
    join(dir, "manifest.json"),
    `${JSON.stringify(
      {
        source: "Wikidata via QLever",
        endpoint: QLEVER_ENDPOINT,
        licence: "CC0-1.0",
        retrieved: new Date().toISOString().slice(0, 10),
        rows: rows.length,
        query: POOL_QUERY,
      },
      null,
      2,
    )}\n`,
  );
  return path;
}

export function loadPeoplePool(rawDir: string): PeoplePoolRow[] {
  return parsePeoplePool(readFileSync(join(rawDir, POOL_DIR, POOL_FILE), "utf8"));
}

const ENTITY_IRI_RE = /entity\/(Q[1-9]\d*)/;
const POINT_RE = /POINT\((-?[\d.]+) (-?[\d.]+)\)/i;
const DATE_RE = /^"?(-?\d{1,6})-\d\d-\d\d/;

/** RDF dates follow XSD 1.1, where year 0 is 1 BCE; Palimpsest has no year zero. */
function historicalYear(cell: string | undefined): number | undefined {
  const m = DATE_RE.exec(cell ?? "");
  if (!m) return undefined;
  const y = Number(m[1]);
  return y <= 0 ? y - 1 : y;
}

function point(cell: string | undefined): Coords | undefined {
  const m = POINT_RE.exec(cell ?? "");
  if (!m) return undefined;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return undefined;
  return [lon, lat];
}

function literal(cell: string | undefined): string {
  const m = /^"(.*)"(?:@[\w-]+)?$/.exec(cell ?? "");
  return (m?.[1] ?? cell ?? "").replace(/\\"/g, '"').trim();
}

function enwikiTitle(cell: string | undefined): string | undefined {
  const m = /en\.wikipedia\.org\/wiki\/([^>]+)/.exec(cell ?? "");
  return m?.[1] ? decodeURIComponent(m[1]).replace(/_/g, " ") : undefined;
}

/**
 * Parse QLever's TSV. Rows without a QID or with an impossible sitelink count are skipped;
 * the fetch step refuses a pool that is suspiciously small, so a bad download cannot slip through.
 * @internal exported for tests
 */
export function parsePeoplePool(tsv: string): PeoplePoolRow[] {
  const out: PeoplePoolRow[] = [];
  for (const line of tsv.split("\n").slice(1)) {
    if (!line.trim()) continue;
    const c = line.split("\t");
    const qid = QidSchema.safeParse(ENTITY_IRI_RE.exec(c[0] ?? "")?.[1]);
    const sitelinks = Number(literal(c[1]).split("^^")[0]?.replace(/"/g, ""));
    if (!qid.success || !Number.isInteger(sitelinks) || sitelinks < 1) continue;
    const occupations = [...literal(c[11]).matchAll(/entity\/(Q[1-9]\d*)/g)].map(
      (m) => m[1] as Qid,
    );
    out.push({
      qid: qid.data,
      sitelinks,
      // Wikidata now keeps many famous names only as language-neutral ("mul") labels.
      label: literal(c[2]) || enwikiTitle(c[3]) || qid.data,
      enwikiTitle: enwikiTitle(c[3]),
      birth: historicalYear(c[4]),
      death: historicalYear(c[5]),
      floruit: historicalYear(c[6]),
      coords: point(c[7]) ?? point(c[8]) ?? point(c[9]) ?? point(c[10]),
      occupations,
    });
  }
  return out;
}

/** Wikipedias to try after English, by region, when a person's own languages give none. */
const REGION_WIKIS: Record<WorldRegion, readonly string[]> = {
  "south-asia": ["hi", "ta", "bn", "kn", "te", "ml", "mr", "ur", "fa", "ne", "si", "pa", "gu"],
  "east-asia": ["zh", "ja", "ko", "bo"],
  "west-asia-north-africa": ["ar", "fa", "he", "tr", "el", "hy", "ka"],
  "central-asia-steppe": ["ru", "fa", "tr", "mn", "kk", "uz", "ky", "tg"],
  africa: ["fr", "ar", "pt", "am", "sw", "ha", "yo", "so"],
  "southeast-asia-oceania": ["id", "vi", "th", "ms", "tl", "my", "km", "jv"],
  europe: ["de", "fr", "it", "es", "ru", "pl", "nl", "el", "la", "pt", "sv", "cs", "hu", "uk"],
  americas: ["es", "pt", "fr", "qu", "nah"],
};

type ParsedEntity = ReturnType<typeof parseWikidataEntity>;

const LABEL_FILE = "labels.tsv";

/** Every item a person's statements point at, so their packet can name them in words. */
function referencedQids(entity: ParsedEntity): Qid[] {
  const out = new Set<Qid>();
  for (const prop of PERSON_FACT_PROPS) {
    for (const st of entity.claims[prop.id] ?? []) {
      if (st.value.kind === "item") out.add(st.value.qid);
    }
  }
  return [...out];
}

export const PERSON_FACT_PROPS = [
  { id: "P19", label: "Born in" },
  { id: "P20", label: "Died in" },
  { id: "P27", label: "Subject of" },
  { id: "P106", label: "Occupation" },
  { id: "P39", label: "Position held" },
  { id: "P97", label: "Title" },
  { id: "P140", label: "Religion or school" },
  { id: "P135", label: "Movement" },
  { id: "P101", label: "Field of work" },
  { id: "P800", label: "Notable work" },
  { id: "P1066", label: "Student of" },
  { id: "P802", label: "Teacher of" },
  { id: "P737", label: "Influenced by" },
  { id: "P22", label: "Father" },
  { id: "P25", label: "Mother" },
  { id: "P26", label: "Spouse" },
  { id: "P40", label: "Child" },
  { id: "P53", label: "Family or dynasty" },
  { id: "P607", label: "Took part in" },
  { id: "P108", label: "Employer or patron" },
  { id: "P463", label: "Member of" },
  { id: "P166", label: "Honour" },
  { id: "P1412", label: "Language" },
  { id: "P103", label: "Native language" },
  { id: "P509", label: "Cause of death" },
  { id: "P1196", label: "Manner of death" },
] as const;

export interface LabelEntry {
  label: string;
  /** Wikimedia language code, for language items (P424). */
  wikiCode?: string | undefined;
}

export function loadPeopleLabels(rawDir: string): Map<Qid, LabelEntry> {
  const map = new Map<Qid, LabelEntry>();
  const path = join(rawDir, POOL_DIR, LABEL_FILE);
  if (!existsSync(path)) return map;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const [qid, label, code] = line.split("\t");
    if (qid && label) map.set(qid as Qid, { label, wikiCode: code || undefined });
  }
  return map;
}

interface LabelsResponse {
  entities?: Record<
    string,
    {
      labels?: Record<string, { value: string }>;
      claims?: { P424?: Array<{ mainsnak?: { datavalue?: { value?: unknown } } }> };
    }
  >;
}

/** labels.tsv lines from one wbgetentities reply; a label with a tab or newline is dropped. */
function labelLines(data: LabelsResponse): string[] {
  const lines: string[] = [];
  for (const [qid, ent] of Object.entries(data.entities ?? {})) {
    const label = ent.labels?.en?.value ?? ent.labels?.mul?.value;
    if (!label || /[\t\n]/.test(label)) continue;
    const code = ent.claims?.P424?.[0]?.mainsnak?.datavalue?.value;
    lines.push(`${qid}\t${label}\t${typeof code === "string" ? code : ""}`);
  }
  return lines;
}

/**
 * Fetch English (or language-neutral "mul") labels for QIDs not yet in labels.tsv from the
 * Wikidata API, 50 at a time, and the Wikimedia language code (P424) of language items.
 */
async function fetchMissingLabels(
  rawDir: string,
  qids: readonly Qid[],
  languageQids: ReadonlySet<Qid>,
): Promise<number> {
  const have = loadPeopleLabels(rawDir);
  const missing = [...new Set(qids)].filter((q) => !have.has(q));
  const path = join(rawDir, POOL_DIR, LABEL_FILE);
  const chunks: Qid[][] = [];
  for (let i = 0; i < missing.length; i += 50) chunks.push(missing.slice(i, i + 50));
  let added = 0;
  let next = 0;
  const worker = async () => {
    while (next < chunks.length) {
      const chunk = chunks[next++];
      if (!chunk) break;
      const wantClaims = chunk.some((q) => languageQids.has(q));
      const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({
        action: "wbgetentities",
        format: "json",
        ids: chunk.join("|"),
        props: wantClaims ? "labels|claims" : "labels",
        languages: "en|mul",
      })}`;
      const lines = labelLines((await fetchWikimediaJson(url)) as LabelsResponse);
      if (lines.length > 0) appendFileSync(path, `${lines.join("\n")}\n`);
      added += lines.length;
      if (next % 100 === 0) console.log(`  people labels: ${next}/${chunks.length} requests`);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return added;
}

/** Items the person spoke or wrote (P103 native language, P1412 languages used). */
function languageItems(entity: ParsedEntity): Qid[] {
  const out: Qid[] = [];
  for (const prop of ["P103", "P1412"]) {
    for (const st of entity.claims[prop] ?? []) {
      if (st.value.kind === "item") out.push(st.value.qid);
    }
  }
  return out;
}

/**
 * The person's name in the first language given as theirs. A second one is never tried: Golda Meir
 * used Russian, but Голда Меир is not what her own people called her.
 */
export function ownLanguageName(
  entity: ParsedEntity,
  name: string,
  labels: ReadonlyMap<Qid, LabelEntry>,
): string | undefined {
  const [first] = languageItems(entity);
  const label = first && entity.nativeLabels[labels.get(first)?.wikiCode ?? ""];
  return label && label !== name && !/\p{Script=Latin}/u.test(label) ? label : undefined;
}

/** English first, then the person's own languages that have a Wikipedia article, then the region's. */
export function chooseWikiLangs(
  entity: ParsedEntity,
  region: WorldRegion,
  labels: ReadonlyMap<Qid, LabelEntry>,
  extra = 2,
): string[] {
  const own: string[] = [];
  for (const qid of languageItems(entity)) {
    const code = labels.get(qid)?.wikiCode;
    if (code) own.push(code);
  }
  const picked: string[] = [];
  for (const code of [...own, ...REGION_WIKIS[region]]) {
    if (picked.length >= extra) break;
    if (code === "en" || picked.includes(code)) continue;
    if (entity.sitelinks[`${code.replace(/-/g, "_")}wiki`]) picked.push(code);
  }
  return ["en", ...picked];
}

export interface PeopleHarvestTarget {
  qid: Qid;
  region: WorldRegion;
}

interface PageJob {
  lang: string;
  title: string;
}

function wikipediaJobs(
  targets: readonly PeopleHarvestTarget[],
  entities: ReadonlyMap<Qid, ParsedEntity>,
  labels: ReadonlyMap<Qid, LabelEntry>,
): PageJob[] {
  const jobs: PageJob[] = [];
  for (const t of targets) {
    const entity = entities.get(t.qid);
    if (!entity) continue;
    for (const lang of chooseWikiLangs(entity, t.region, labels)) {
      const title = entity.sitelinks[`${lang.replace(/-/g, "_")}wiki`];
      if (title) jobs.push({ lang, title });
    }
  }
  return jobs;
}

/** True when the page was newly pinned; a failure is recorded so the harvest carries on. */
async function pinPage(
  vault: Vault,
  job: PageJob,
  today: string,
  failed: string[],
): Promise<boolean> {
  try {
    return (await fetchWikipediaPage(vault, job.lang, job.title, today)) === "pinned";
  } catch (error) {
    failed.push(`${job.lang}:${job.title}: ${error instanceof Error ? error.message : error}`);
    return false;
  }
}

/**
 * Pin each person's Wikidata entity, labels for everything it points at, and their English
 * plus own-language Wikipedia articles. Wikipedia pages are fetched by a few workers at once;
 * each still waits between its own requests, as the shared fetcher does.
 */
export async function harvestPeopleIntoVault(
  vault: Vault,
  rawDir: string,
  targets: readonly PeopleHarvestTarget[],
  concurrency = 6,
): Promise<{ pages: number; failed: string[] }> {
  const qids = targets.map((t) => t.qid);
  await fetchWikidataQidsIntoVault(vault, qids);
  const entities = new Map<Qid, ParsedEntity>();
  for (const qid of qids) {
    const hit = await vault.get("wikidata", qid);
    if (hit.status === "hit") entities.set(qid, parseWikidataEntity(hit.bytes));
  }
  const refs = [...entities.values()].flatMap(referencedQids);
  const languageQids = new Set<Qid>([...entities.values()].flatMap(languageItems));
  const added = await fetchMissingLabels(rawDir, refs, languageQids);
  console.log(`  people: ${entities.size} Wikidata entities, ${added} new labels`);
  const labels = loadPeopleLabels(rawDir);

  const today = new Date().toISOString().slice(0, 10);
  const jobs = wikipediaJobs(targets, entities, labels);
  let next = 0;
  let pages = 0;
  const failed: string[] = [];
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      if (!job) break;
      if (await pinPage(vault, job, today, failed)) pages += 1;
      if (next % 250 === 0) console.log(`  people pages: ${next}/${jobs.length} (new ${pages})`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  // Portraits: Commons metadata (licence, author, thumbnail) for each person's Wikidata image.
  const images = [...entities.values()].flatMap((e) => {
    const title = summarizeWikidataEntity(e).imageFileTitle;
    return title ? [title] : [];
  });
  const portraits = await harvestCommonsFilesIntoVault(vault, images);
  console.log(`  people portraits: ${portraits} new Commons records of ${images.length}`);
  return { pages, failed };
}

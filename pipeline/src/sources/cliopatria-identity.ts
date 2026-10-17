import type { Qid, Year } from "@palimpsest/contracts";
import type { Vault } from "../vault";
import type { CliopatriaRow } from "./cliopatria";
import type { HttpClient } from "./http";
import { parseEntity, resolveDate, type Statement, type WikidataEntity } from "./wikidata";
import { fetchEntities } from "./wikidata-fetch";
import { resolveTitles } from "./wikipedia-qids";

interface IdentityDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

/** One polity whose Cliopatria QID was replaced by the item its own Wikipedia title names. */
interface IdentityCorrection {
  name: string;
  title: string;
  from: Qid;
  to: Qid;
}

/** One drawn polity whose Wikidata item proved not to be a polity; its rows keep Cliopatria's name. */
interface PolityRefusal {
  name: string;
  qid: Qid;
  label?: string;
}

/**
 * The P31 "instance of" classes that make an item a polity even without dates. Cliopatria can
 * point a polity at a concept instead ("sultan" Q43292, "history of Tibet" Q521263), which a
 * page then prints as the polity's name; these classes, or a P571/P576, prove polityhood.
 * Labels verified against Wikidata on 2026-10-17.
 */
const POLITY_CLASSES = new Set<Qid>([
  "Q3024240", // historical country
  "Q6256", // country
  "Q7275", // state
  "Q48349", // empire
  "Q417175", // kingdom
  "Q1250464", // realm
  "Q12759805", // sultanate
  "Q331644", // khanate
  "Q208500", // principality
  "Q133442", // city-state
  "Q3624078", // sovereign state
  "Q15634554", // state with limited recognition
  "Q1763527", // constituent country
  "Q107390", // federated state
  "Q3241965", // tributary state
  "Q1371288", // vassal state
  "Q1642488", // chiefdom
  "Q170156", // confederation
]);

const DECODER = new TextDecoder();

/**
 * Cliopatria gives each polity a Wikidata QID and an English Wikipedia title, and about one in
 * twenty disagree. Either side can be the wrong one: "Byzantine Empire" carries the item for
 * its foreign relations and "Cao (state)" carries Cao Cao, while "Japan" rightly carries the
 * Empire of Japan where the title names the modern country. The item whose own lifespan
 * (inception to dissolution) best overlaps the years the polity is drawn is kept; the title's
 * item wins only when it overlaps strictly better, and a disambiguation page never does. A
 * person, a relations article or a region has no inception, so it overlaps nothing.
 */
export async function reconcilePolityQids(
  deps: IdentityDeps,
  rows: readonly CliopatriaRow[],
): Promise<{ rows: CliopatriaRow[]; corrections: IdentityCorrection[]; refused: PolityRefusal[] }> {
  const drawn = drawnSpans(rows);
  const titles = [...new Set([...drawn.values()].map((entry) => entry.title))];
  const resolved = await resolveTitles({ http: deps.http }, "en", titles);
  const disagreements = [...drawn.values()].flatMap((entry) => {
    const found = resolved.get(entry.title);
    if (found?.status !== "found" || found.disambiguation || found.qid === entry.qid) return [];
    return [{ ...entry, titleQid: found.qid }];
  });
  const entities = await readEntities(
    deps,
    disagreements.flatMap((entry) => [entry.qid, entry.titleQid]),
  );
  const replace = new Map<string, Qid>();
  const corrections: IdentityCorrection[] = [];
  for (const entry of disagreements) {
    const kept = overlap(entities.get(entry.qid), entry, deps.today);
    const titled = overlap(entities.get(entry.titleQid), entry, deps.today);
    if (titled <= kept) continue;
    replace.set(pairKey(entry.qid, entry.title), entry.titleQid);
    corrections.push({ name: entry.name, title: entry.title, from: entry.qid, to: entry.titleQid });
  }
  const corrected = rows.map((row) => {
    if (row.wikidata === undefined || row.wikipedia === undefined) return row;
    const to = replace.get(pairKey(row.wikidata, row.wikipedia));
    return to === undefined ? row : { ...row, wikidata: to };
  });
  const checked = await checkPolities(deps, corrected, entities);
  return { rows: checked.rows, corrections, refused: checked.refused };
}

/**
 * After the title reconciliation, an item can still be the wrong kind of thing: Cliopatria
 * links some polities to concepts, persons or articles. Every distinct QID a drawn row has left
 * is checked once; a row whose item shows no inception, no dissolution and no polity class
 * loses its QID, so the page falls back to Cliopatria's own name.
 */
async function checkPolities(
  deps: IdentityDeps,
  rows: readonly CliopatriaRow[],
  known: Map<Qid, WikidataEntity>,
): Promise<{ rows: CliopatriaRow[]; refused: PolityRefusal[] }> {
  const names = new Map<Qid, string>();
  for (const row of rows) {
    if (row.wikidata !== undefined && !names.has(row.wikidata)) names.set(row.wikidata, row.name);
  }
  const qids = [...names.keys()];
  const unread = qids.filter((qid) => !known.has(qid));
  const entities = new Map([...known, ...(await readEntities(deps, unread))]);
  const refused: PolityRefusal[] = [];
  const dropped = new Set<Qid>();
  for (const qid of qids) {
    const entity = entities.get(qid);
    // An item the vault never held cannot be judged; keeping it is the honest gap.
    if (entity === undefined || isPolity(entity)) continue;
    dropped.add(qid);
    refused.push({
      name: names.get(qid) ?? qid,
      qid,
      ...(entity.label === undefined ? {} : { label: entity.label }),
    });
  }
  const checked = rows.map((row) =>
    row.wikidata !== undefined && dropped.has(row.wikidata) ? stripWikidata(row) : row,
  );
  return { rows: checked, refused };
}

/**
 * A dissolution counts as much as an inception; either dates the item to the years it is drawn.
 * Deprecated statements never count, for P31 as in `qualifiesAsHeadOffice` and for P571/P576 too:
 * a curator deprecating a claim withdraws it from the item's story.
 */
function isPolity(entity: WikidataEntity): boolean {
  if (hasCurrentClaim(entity.claims.P571) || hasCurrentClaim(entity.claims.P576)) return true;
  return (entity.claims.P31 ?? []).some(
    (statement) =>
      statement.rank !== "deprecated" &&
      statement.value.kind === "item" &&
      POLITY_CLASSES.has(statement.value.qid),
  );
}

/** Whether any statement survives at a rank other than deprecated. */
function hasCurrentClaim(statements: Statement[] | undefined): boolean {
  return (statements ?? []).some((statement) => statement.rank !== "deprecated");
}

/** Drop the QID rather than set it undefined, so the row matches CliopatriaRow under exactOptional. */
function stripWikidata(row: CliopatriaRow): CliopatriaRow {
  const { wikidata: _refused, ...rest } = row;
  return rest;
}

interface DrawnSpan {
  name: string;
  qid: Qid;
  title: string;
  from: Year;
  to: Year;
}

function pairKey(qid: Qid, title: string): string {
  return `${qid}\u0000${title}`;
}

/** Every QID–title pair with the whole span its rows are drawn across. */
function drawnSpans(rows: readonly CliopatriaRow[]): Map<string, DrawnSpan> {
  const spans = new Map<string, DrawnSpan>();
  for (const row of rows) {
    if (row.wikidata === undefined || row.wikipedia === undefined) continue;
    const key = pairKey(row.wikidata, row.wikipedia);
    const seen = spans.get(key);
    spans.set(key, {
      name: row.name,
      qid: row.wikidata,
      title: row.wikipedia,
      from: seen === undefined ? row.from : (Math.min(seen.from, row.from) as Year),
      to: seen === undefined ? row.to : (Math.max(seen.to, row.to) as Year),
    });
  }
  return spans;
}

async function readEntities(deps: IdentityDeps, qids: Qid[]): Promise<Map<Qid, WikidataEntity>> {
  const { redirects } = await fetchEntities(deps, qids);
  const entities = new Map<Qid, WikidataEntity>();
  for (const qid of new Set(qids)) {
    const stored = await deps.vault.get("wikidata", (redirects[qid] ?? qid) as Qid);
    if (stored.status === "hit") {
      entities.set(qid, parseEntity(JSON.parse(DECODER.decode(stored.bytes))));
    }
  }
  return entities;
}

/**
 * Intersection over union of the item's lifespan and the drawn span, in years. An item still
 * standing has no dissolution and runs to today; an item with no inception scores zero.
 */
function overlap(entity: WikidataEntity | undefined, drawn: DrawnSpan, today: string): number {
  if (entity === undefined) return 0;
  const inception = resolveDate(entity.claims.P571 ?? []);
  if (!inception.ok) return 0;
  const dissolved = resolveDate(entity.claims.P576 ?? []);
  const start = inception.date.year;
  const end = dissolved.ok ? dissolved.date.year : Number(today.slice(0, 4));
  if (end < start) return 0;
  const shared = Math.min(end, drawn.to) - Math.max(start, drawn.from);
  if (shared < 0) return 0;
  const union = Math.max(end, drawn.to) - Math.min(start, drawn.from);
  return union === 0 ? 1 : shared / union;
}

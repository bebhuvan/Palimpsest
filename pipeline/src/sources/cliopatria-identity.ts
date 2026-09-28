import type { Qid, Year } from "@palimpsest/contracts";
import type { Vault } from "../vault";
import type { CliopatriaRow } from "./cliopatria";
import type { HttpClient } from "./http";
import { parseEntity, resolveDate, type WikidataEntity } from "./wikidata";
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
): Promise<{ rows: CliopatriaRow[]; corrections: IdentityCorrection[] }> {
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
  return { rows: corrected, corrections };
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

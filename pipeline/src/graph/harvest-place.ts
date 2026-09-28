import { type Band, HISTORY_END, HISTORY_START, type Qid } from "@palimpsest/contracts";
import { discoverPlace, type WikidataEntity } from "../sources";
import {
  type Candidate,
  collectMentions,
  fetchAndRead,
  type HarvestArticle,
  type HarvestDeps,
  type HarvestDropped,
  harvestCandidates,
  type Mention,
  type Span,
} from "./harvest";

/** A place-era harvest: the year harvest's candidate shape for one place across one band. */
export interface PlaceHarvest {
  place: Qid;
  band: string;
  articles: HarvestArticle[];
  candidates: Candidate[];
  dropped: HarvestDropped;
}

/**
 * Everything the sources say about one place across one band, as the same closed candidate set
 * the year harvest produces (BUILD_PLAN §6.6 stage 1): the entities linked from the place's own
 * articles for paragraphs and list items naming a year in the band, plus the Wikidata items
 * tied to the place whose own dates fall in the band. `holders` are the polities that held the
 * place during the band: a small town's own article is thin (Hampi's says little of Vijayanagara's
 * wars), and the empire's history is where its era is told, under the same year filter.
 * The place is the unit, never a candidate.
 */
export async function harvestPlace(
  deps: HarvestDeps,
  place: Qid,
  band: Band,
  holders: Qid[] = [],
): Promise<PlaceHarvest> {
  const span: Span = { start: band.start, end: band.end };
  const discovered = await discoverPlace({ http: deps.http }, place, span);
  const articles: HarvestArticle[] = [];
  const mentions = new Map<Qid, Mention[]>();
  for (const qid of [place, ...holders.filter((holder) => holder !== place)]) {
    // A place or empire article spans all its history, so only text naming a year in the band
    // carries this era's evidence; the year harvest keeps every paragraph because its article is
    // about the year.
    const read = await collectMentions(deps, await readEntity(deps, qid), (text) =>
      mentionsSpan(text, span),
    );
    articles.push(...read.articles);
    for (const [target, found] of read.mentions) {
      mentions.set(target, [...(mentions.get(target) ?? []), ...found]);
    }
  }
  // A self-link in the place's own article must not seat the unit as one of its candidates.
  mentions.delete(place);
  const inPlace = discovered.filter((entry) => entry.qid !== place);
  const { candidates, dropped } = await harvestCandidates(deps, span, inPlace, mentions);
  return { place, band: band.id, articles, candidates, dropped };
}

async function readEntity(deps: HarvestDeps, qid: Qid): Promise<WikidataEntity> {
  const { entities } = await fetchAndRead(deps, [qid]);
  const entity = entities.get(qid);
  if (entity === undefined) {
    throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetch`);
  }
  return entity;
}

/**
 * A paragraph's year tokens and ranges, as intervals. Only 3–4 digit standalone numbers read as
 * years: shorter numbers are quantities far more often than years, and an adjacent digit or comma
 * would make them part of a larger number. "BC"/"BCE" signs a token, and in a BCE band a bare
 * token is a magnitude because prose writes "480 BC"; "CE"/"AD" forces the positive sign.
 */
const YEAR_RANGE =
  /(?<![\d,.])(\d{3,4})(?:\s*(?:[–—-]|\bto\b)\s*(\d{3,4}))?\s*(BCE?|CE|AD)?(?![\d]|[,.]\d)/gi;

const BCE_ERA = /^BC/i;

export function mentionsSpan(text: string, span: Span): boolean {
  const bceBand = span.end < 0;
  for (const match of text.matchAll(YEAR_RANGE)) {
    const first = match[1];
    if (first === undefined) continue;
    const era = match[3] ?? "";
    const negative = BCE_ERA.test(era) || (era === "" && bceBand);
    const start = signedYear(first, negative);
    const second = match[2];
    const end = second === undefined ? start : signedYear(second, negative);
    if (start === undefined || end === undefined) continue;
    if (Math.min(start, end) <= span.end && Math.max(start, end) >= span.start) return true;
  }
  return false;
}

function signedYear(digits: string, negative: boolean): number | undefined {
  const magnitude = Number(digits);
  const year = negative ? -magnitude : magnitude;
  if (year === 0 || year < HISTORY_START || year > HISTORY_END) return undefined;
  return year;
}

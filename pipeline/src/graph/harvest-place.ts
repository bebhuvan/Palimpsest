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
 * tied to the place whose own dates fall in the band. The place is the unit, never a candidate.
 */
export async function harvestPlace(
  deps: HarvestDeps,
  place: Qid,
  band: Band,
): Promise<PlaceHarvest> {
  const span: Span = { start: band.start, end: band.end };
  const discovered = await discoverPlace({ http: deps.http }, place, span);
  const placeEntity = await readPlaceEntity(deps, place);
  // A place article spans all its history, so only text naming a year in the band carries this
  // era's evidence; the year harvest keeps every paragraph because its article is about the year.
  const { articles, mentions } = await collectMentions(deps, placeEntity, (text) =>
    mentionsSpan(text, span),
  );
  // A self-link in the place's own article must not seat the unit as one of its candidates.
  mentions.delete(place);
  const inPlace = discovered.filter((entry) => entry.qid !== place);
  const { candidates, dropped } = await harvestCandidates(deps, span, inPlace, mentions);
  return { place, band: band.id, articles, candidates, dropped };
}

async function readPlaceEntity(deps: HarvestDeps, place: Qid): Promise<WikidataEntity> {
  const { entities } = await fetchAndRead(deps, [place]);
  const entity = entities.get(place);
  if (entity === undefined) {
    throw new Error(`vault holds no pinned Wikidata entity ${place} after fetch`);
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

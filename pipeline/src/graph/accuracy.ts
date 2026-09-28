import type { Qid } from "@palimpsest/contracts";
import type { CliopatriaRow, NaturalEarthCountry } from "../sources";
import { type PreparedPart, partContains, prepareGeometry } from "./geometry";

/** Natural Earth's code for Antarctica; no other admin-0 feature uses it. */
const ANTARCTICA = "ATA";

const LATITUDE_LIMIT = 89.5;
const LONGITUDE_LIMIT = 179.5;

/** One side of a disagreement: a country, or a polity the sampled point fell inside. */
interface AuditRef {
  name: string;
  /** Absent when the source carries no Wikidata item, so the join can never match. */
  wikidata: Qid | undefined;
}

/** Disagreements sharing a country and a set of containing polities, collapsed for review. */
interface DisagreementPair {
  country: AuditRef;
  polities: readonly AuditRef[];
  count: number;
  /** The first lattice coordinate in the group, so a reviewer can look at one instance. */
  sample: { lat: number; lon: number };
}

export interface ModernAudit {
  year: number;
  stepDegrees: number;
  /** Lattice points that fall inside an admin-0 country other than Antarctica. */
  points: number;
  agree: number;
  disagree: number;
  noPolity: number;
  /** Points inside two or more Cliopatria polities at once (real overlap, never an error). */
  overlaps: number;
  /** disagree / (agree + disagree); no-polity points are excluded. */
  disagreementRate: number;
  pairs: readonly DisagreementPair[];
}

interface PreparedCountry {
  adm0: string;
  name: string;
  wikidata: Qid | undefined;
  parts: readonly PreparedPart[];
}

interface PreparedPolity {
  name: string;
  wikidata: Qid | undefined;
  parts: readonly PreparedPart[];
}

type Verdict = "agree" | "disagree" | "no-polity";

interface PointAssessment {
  country: PreparedCountry;
  containing: readonly PreparedPolity[];
  verdict: Verdict;
  lat: number;
  lon: number;
}

interface Tally {
  points: number;
  agree: number;
  disagree: number;
  noPolity: number;
  overlaps: number;
  groups: Map<string, DisagreementPair>;
}

/** The lattice values from -limit to +limit at `stepDegrees`, multiplied to avoid drift. */
function axis(limit: number, stepDegrees: number): number[] {
  const steps = Math.floor((2 * limit) / stepDegrees + 1e-9);
  const values: number[] = [];
  for (let i = 0; i <= steps; i += 1) values.push(-limit + i * stepDegrees);
  return values;
}

function findCountry(
  countries: readonly PreparedCountry[],
  lat: number,
  lon: number,
): PreparedCountry | undefined {
  for (const country of countries) {
    if (country.adm0 === ANTARCTICA) continue;
    if (country.parts.some((part) => partContains(part, lat, lon))) return country;
  }
  return undefined;
}

/** The point's verdict, plus the polities it fell inside (for the overlap flag). */
function assessPoint(
  country: PreparedCountry,
  alive: readonly PreparedPolity[],
  lat: number,
  lon: number,
): PointAssessment {
  const containing = alive.filter((polity) =>
    polity.parts.some((part) => partContains(part, lat, lon)),
  );
  if (containing.length === 0) return { country, containing, verdict: "no-polity", lat, lon };
  const matches = containing.some(
    (polity) => polity.wikidata !== undefined && polity.wikidata === country.wikidata,
  );
  return { country, containing, verdict: matches ? "agree" : "disagree", lat, lon };
}

function assessLattice(
  countries: readonly PreparedCountry[],
  alive: readonly PreparedPolity[],
  stepDegrees: number,
): PointAssessment[] {
  const assessments: PointAssessment[] = [];
  for (const lat of axis(LATITUDE_LIMIT, stepDegrees)) {
    for (const lon of axis(LONGITUDE_LIMIT, stepDegrees)) {
      const country = findCountry(countries, lat, lon);
      if (country !== undefined) assessments.push(assessPoint(country, alive, lat, lon));
    }
  }
  return assessments;
}

function refKey(ref: AuditRef): string {
  return `${ref.wikidata ?? ""}\u0000${ref.name}`;
}

function recordDisagreement(groups: Map<string, DisagreementPair>, point: PointAssessment): void {
  const countryRef: AuditRef = { name: point.country.name, wikidata: point.country.wikidata };
  const polityRefs: AuditRef[] = point.containing
    .map((polity) => ({ name: polity.name, wikidata: polity.wikidata }))
    .sort((a, b) => refKey(a).localeCompare(refKey(b)));
  const key = [refKey(countryRef), ...polityRefs.map(refKey)].join("|");
  const existing = groups.get(key);
  if (existing === undefined) {
    groups.set(key, {
      country: countryRef,
      polities: polityRefs,
      count: 1,
      sample: { lat: point.lat, lon: point.lon },
    });
  } else {
    existing.count += 1;
  }
}

function tally(assessments: readonly PointAssessment[]): Tally {
  const groups = new Map<string, DisagreementPair>();
  const counts = { points: 0, agree: 0, disagree: 0, noPolity: 0, overlaps: 0 };
  for (const point of assessments) {
    counts.points += 1;
    if (point.containing.length >= 2) counts.overlaps += 1;
    if (point.verdict === "no-polity") {
      counts.noPolity += 1;
    } else if (point.verdict === "agree") {
      counts.agree += 1;
    } else {
      counts.disagree += 1;
      recordDisagreement(groups, point);
    }
  }
  return { ...counts, groups };
}

/**
 * Sample the globe on a fixed lattice at `year` and compare the admin-0 country under each
 * point with every Cliopatria polity alive then. The audit publishes where the two disagree
 * instead of resolving it: disagreements are a review queue, not an error to paper over.
 */
export function auditModernBorders(
  polities: CliopatriaRow[],
  countries: NaturalEarthCountry[],
  year = 2020,
  stepDegrees = 1,
): ModernAudit {
  if (!Number.isFinite(stepDegrees) || stepDegrees <= 0) {
    throw new Error(`stepDegrees must be a positive finite number, got ${stepDegrees}`);
  }
  const preparedCountries: PreparedCountry[] = countries.map((country) => ({
    adm0: country.adm0,
    name: country.name,
    wikidata: country.wikidata,
    parts: prepareGeometry(country.geometry),
  }));
  const alive: PreparedPolity[] = polities
    .filter((polity) => polity.from <= year && year <= polity.to)
    .map((polity) => ({
      name: polity.name,
      wikidata: polity.wikidata,
      parts: prepareGeometry(polity.geometry),
    }));

  const { groups, ...counts } = tally(assessLattice(preparedCountries, alive, stepDegrees));
  const pairs = [...groups.values()].sort(
    (a, b) => b.count - a.count || a.country.name.localeCompare(b.country.name),
  );
  const joinable = counts.agree + counts.disagree;
  return {
    year,
    stepDegrees,
    ...counts,
    disagreementRate: joinable === 0 ? 0 : counts.disagree / joinable,
    pairs,
  };
}

import {
  classifyRegionFromCoords,
  PEOPLE_ERA_BANDS,
  type PeopleEraId,
  type Qid,
  WORLD_REGIONS,
  type WorldRegion,
} from "@palimpsest/schema";
import type { PeoplePoolRow } from "../sources/index.ts";
import type { PeopleSupplementEntry } from "./catalogs/people-supplement.ts";

/**
 * Choosing "People of the Age" (BUILD_PLAN §17). Raw fame (Wikidata sitelinks) is badly
 * skewed: at 8+ sitelinks there are ~36,000 Europeans in the first half of the 20th century
 * and six Africans before 500 CE. So the pool is cut into era × region cells and each cell
 * gets its own quota: era totals are set by hand, and each era's quota is spread across the
 * eight regions by the square root of how many candidates each has, so thin regions get far
 * more than their raw share without inventing people the record does not hold. Within a cell
 * people are ranked by sitelinks, with caps that stop athletes, screen performers and
 * aristocrats known only for their birth from crowding out the people who shaped the age.
 */

const ERA_QUOTAS: Record<PeopleEraId, number> = {
  "before-500bce": 200,
  "500bce-1": 350,
  "1-500": 380,
  "500-1000": 380,
  "1000-1300": 420,
  "1300-1500": 420,
  "1500-1700": 560,
  "1700-1800": 450,
  "1800-1850": 420,
  "1850-1900": 560,
  "1900-1950": 660,
};

const PEOPLE_ERAS = PEOPLE_ERA_BANDS.map((b) => ({ ...b, quota: ERA_QUOTAS[b.id] }));

const SPORT = new Set([
  "Q937857",
  "Q628099",
  "Q2066131",
  "Q11513337",
  "Q2309784",
  "Q13382576",
  "Q13381572",
  "Q12299841",
  "Q3665646",
  "Q11774891",
  "Q11338576",
  "Q10349745",
  "Q10843402",
  "Q10833314",
  "Q10871364",
  "Q19204627",
  "Q13474373",
]);
const SCREEN = new Set([
  "Q33999",
  "Q10800557",
  "Q2259451",
  "Q10798782",
  "Q2405480",
  "Q3282637",
  "Q947873",
  "Q4610556",
  "Q245068",
  "Q183945",
  "Q55960555",
]);
const ARISTOCRAT = "Q2478141";

type Kind = "sport" | "screen" | "aristocrat" | "other";

const CAP_SHARE: Record<Exclude<Kind, "other">, number> = {
  sport: 0.03,
  screen: 0.08,
  aristocrat: 0.12,
};

function kindOf(occupations: readonly Qid[]): Kind {
  if (occupations.length === 0) return "other";
  if (occupations.every((o) => SPORT.has(o))) return "sport";
  if (
    occupations.some((o) => SPORT.has(o)) &&
    occupations.every((o) => SPORT.has(o) || SCREEN.has(o))
  )
    return "sport";
  if (occupations.every((o) => SCREEN.has(o))) return "screen";
  if (occupations.every((o) => o === ARISTOCRAT)) return "aristocrat";
  return "other";
}

/**
 * A year to pin a life to: about age 35, or 25 years before death, or the floruit.
 * @internal exported for tests
 */
export function focalYearOf(
  row: Pick<PeoplePoolRow, "birth" | "death" | "floruit">,
): number | undefined {
  const { birth, death, floruit } = row;
  if (birth !== undefined) {
    const at35 = shiftYear(birth, 35);
    return death !== undefined ? Math.min(at35, death) : at35;
  }
  if (death !== undefined) return shiftYear(death, -25);
  return floruit;
}

/** Year arithmetic across the missing year zero: 20 BCE plus 35 years is 16 CE. */
function shiftYear(year: number, delta: number): number {
  let out = year + delta;
  if (year < 0 && out >= 0) out += 1;
  else if (year > 0 && out <= 0) out -= 1;
  return out;
}

export interface SelectedPerson {
  qid: Qid;
  label: string;
  enwikiTitle: string;
  sitelinks: number;
  focalYear: number;
  birth?: number | undefined;
  death?: number | undefined;
  coords: PeoplePoolRow["coords"] & {};
  region: WorldRegion;
  era: string;
  /** Rank within the cell, 0 = most prominent. Ranks at or past the quota are reserves; -1 = curated. */
  rank: number;
  reserve: boolean;
  occupations: Qid[];
}

export interface PeopleSelection {
  people: SelectedPerson[];
  quotas: Record<string, Record<WorldRegion, number>>;
}

function spreadQuota(
  total: number,
  counts: Record<WorldRegion, number>,
): Record<WorldRegion, number> {
  const out = Object.fromEntries(WORLD_REGIONS.map((r) => [r, 0])) as Record<WorldRegion, number>;
  let left = total;
  let open = WORLD_REGIONS.filter((r) => counts[r] > 0);
  // Water-filling: regions that cannot use their share give the rest back to the others.
  while (left > 0 && open.length > 0) {
    const weight = open.reduce((s, r) => s + Math.sqrt(counts[r]), 0);
    let given = 0;
    for (const r of open) {
      const share = Math.max(1, Math.floor((left * Math.sqrt(counts[r])) / weight));
      const take = Math.min(share, counts[r] - out[r], left - given);
      out[r] += take;
      given += take;
    }
    left -= given;
    open = open.filter((r) => out[r] < counts[r]);
    if (given === 0) break;
  }
  return out;
}

type Candidate = Omit<SelectedPerson, "rank" | "reserve"> & { kind: Kind };

/** Pool rows with a focal year, a place and an English article, keyed by `era|region` cell. */
function groupIntoCells(pool: readonly PeoplePoolRow[]): Map<string, Candidate[]> {
  const cells = new Map<string, Candidate[]>();
  for (const row of pool) {
    const focalYear = focalYearOf(row);
    if (focalYear === undefined || !row.coords || !row.enwikiTitle) continue;
    const era = PEOPLE_ERAS.find((e) => focalYear >= e.from && focalYear < e.to);
    if (!era) continue;
    const region = classifyRegionFromCoords(row.coords);
    const key = `${era.id}|${region}`;
    const list = cells.get(key) ?? [];
    list.push({
      qid: row.qid,
      label: row.label,
      enwikiTitle: row.enwikiTitle,
      sitelinks: row.sitelinks,
      focalYear,
      birth: row.birth,
      death: row.death,
      coords: row.coords,
      region,
      era: era.id,
      occupations: row.occupations,
      kind: kindOf(row.occupations),
    });
    cells.set(key, list);
  }
  return cells;
}

/** Rank one cell by sitelinks and draw its quota plus reserves, applying the kind caps. */
function drawCell(
  candidates: readonly Candidate[],
  quota: number,
  reserveShare: number,
  people: SelectedPerson[],
): void {
  const ranked = [...candidates].sort(
    (a, b) => b.sitelinks - a.sitelinks || a.qid.localeCompare(b.qid),
  );
  const want = Math.ceil(quota * (1 + reserveShare));
  // Caps are shares of the list actually drawn, which is smaller than `want` in thin cells.
  const drawn = Math.min(want, ranked.length);
  const used: Record<Kind, number> = { sport: 0, screen: 0, aristocrat: 0, other: 0 };
  let rank = 0;
  for (const c of ranked) {
    if (rank >= want) break;
    if (c.kind !== "other" && used[c.kind] >= Math.floor(drawn * CAP_SHARE[c.kind])) continue;
    used[c.kind] += 1;
    const { kind: _kind, ...person } = c;
    people.push({ ...person, rank, reserve: rank >= quota });
    rank += 1;
  }
}

/**
 * Pick the people. `reserveShare` adds extra ranked candidates per cell so the writer can skip
 * anyone whose evidence turns out too thin and still fill the quota.
 */
export function selectPeople(
  pool: readonly PeoplePoolRow[],
  opts: {
    reserveShare?: number;
    scale?: number;
    supplement?: readonly PeopleSupplementEntry[];
  } = {},
): PeopleSelection {
  const reserveShare = opts.reserveShare ?? 0.4;
  const scale = opts.scale ?? 1;
  const cells = groupIntoCells(pool);

  const people: SelectedPerson[] = [];
  const quotas: PeopleSelection["quotas"] = {};
  for (const era of PEOPLE_ERAS) {
    const counts = Object.fromEntries(
      WORLD_REGIONS.map((r) => [r, cells.get(`${era.id}|${r}`)?.length ?? 0]),
    ) as Record<WorldRegion, number>;
    const eraQuota = spreadQuota(Math.round(era.quota * scale), counts);
    quotas[era.id] = eraQuota;
    for (const region of WORLD_REGIONS) {
      const quota = eraQuota[region];
      if (quota === 0) continue;
      drawCell(cells.get(`${era.id}|${region}`) ?? [], quota, reserveShare, people);
    }
  }
  addSupplement(people, pool, opts.supplement ?? []);
  return { people, quotas };
}

/** Curated figures join as main entries; one already drawn as a reserve is promoted. */
function addSupplement(
  people: SelectedPerson[],
  pool: readonly PeoplePoolRow[],
  supplement: readonly PeopleSupplementEntry[],
): void {
  const byQid = new Map(people.map((p) => [p.qid, p]));
  const poolByQid = new Map(pool.map((r) => [r.qid, r]));
  for (const s of supplement) {
    const drawn = byQid.get(s.qid);
    if (drawn) {
      drawn.reserve = false;
      continue;
    }
    const row = poolByQid.get(s.qid);
    const coords = s.seat ?? row?.coords;
    if (!coords) throw new Error(`People supplement ${s.qid} (${s.title}) needs a seat.`);
    const era = PEOPLE_ERAS.find((e) => s.focalYear >= e.from && s.focalYear < e.to);
    if (!era)
      throw new Error(`People supplement ${s.qid} focal year ${s.focalYear} is outside every era.`);
    const person: SelectedPerson = {
      qid: s.qid,
      label: row?.label ?? s.title,
      enwikiTitle: s.title,
      sitelinks: row?.sitelinks ?? 0,
      focalYear: s.focalYear,
      birth: row?.birth,
      death: row?.death,
      coords,
      region: classifyRegionFromCoords(coords),
      era: era.id,
      rank: -1,
      reserve: false,
      occupations: row?.occupations ?? [],
    };
    people.push(person);
    byQid.set(s.qid, person);
  }
}

function slugBase(label: string): string {
  return (
    label
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[ʼʻ'’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "person"
  );
}

/**
 * Stable page slugs. A person who already has an entity page keeps it; a name clash with any
 * other page (or another selected person) adds the QID, so a slug never changes between runs
 * of the same selection and never points two people at one page.
 */
export function assignPeopleSlugs(
  people: readonly SelectedPerson[],
  existing: ReadonlyMap<Qid, string>,
  takenSlugs: ReadonlySet<string>,
): Map<Qid, string> {
  const out = new Map<Qid, string>();
  const used = new Set(takenSlugs);
  const counts = new Map<string, number>();
  for (const p of people) counts.set(slugBase(p.label), (counts.get(slugBase(p.label)) ?? 0) + 1);
  for (const p of people) {
    const kept = existing.get(p.qid);
    if (kept) {
      out.set(p.qid, kept);
      continue;
    }
    const base = slugBase(p.label);
    const slug =
      (counts.get(base) ?? 0) > 1 || used.has(base) ? `${base}-${p.qid.toLowerCase()}` : base;
    used.add(slug);
    out.set(p.qid, slug);
  }
  return out;
}

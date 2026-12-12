import {
  type Dossier,
  type DynastyNode,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  type HistoricalConflict,
  type PolityBrief,
  type PolityMilestone,
  type PolityRulerProfile,
  type PolityRulerRef,
  type PolityWarShock,
  type Year,
} from "@palimpsest/schema";

type RealmRulerSource = "almanac" | "dynasty" | "ruler-ref";

export interface RealmRulerBar {
  id: string;
  name: string;
  role: string;
  dateLabel: string;
  dynastyBranch?: string;
  spans: [Year, Year][];
  isReign: boolean;
  isConsort: boolean;
  source: RealmRulerSource;
  entitySlug?: string;
  portrait?: string;
  humanDetail?: string;
}

export type RealmEventKind =
  | "war"
  | "civil-war"
  | "rebellion"
  | "siege"
  | "treaty"
  | "shock"
  | "milestone";

type RealmEventSource = "almanac" | "conflict" | "turning-point";

interface RealmTimelineEvent {
  id: string;
  year: Year;
  endYear?: Year;
  dateLabel: string;
  kind: RealmEventKind;
  isMilitaryOrCrisis: boolean;
  title: string;
  opponents?: string;
  summary: string;
  outcome?: string;
  source: RealmEventSource;
  entitySlug?: string;
}

export interface RealmTimeline {
  minYear: Year;
  maxYear: Year;
  ticks: Year[];
  focalYear?: Year;
  focalPct?: number;
  rulers: RealmRulerBar[];
  events: RealmTimelineEvent[];
}

interface RealmTimelineInput {
  brief: PolityBrief;
  dossier?: Dossier | null | undefined;
  conflicts?: readonly HistoricalConflict[] | undefined;
  focalYear?: Year | undefined;
}

const SPAN_RE =
  /(?:c\.|ca\.|circa)?\s*(\d{1,4})\s*(BCE|BC|CE|AD)?\s*[–—-]\s*(?:c\.|ca\.|circa)?\s*(\d{1,4})\s*(BCE|BC|CE|AD)?/gi;

const GENERIC_POLITY_WORDS = new Set([
  "the",
  "of",
  "and",
  "great",
  "empire",
  "kingdom",
  "dynasty",
  "republic",
  "sultanate",
  "caliphate",
  "state",
  "states",
  "principality",
  "duchy",
  "confederacy",
  "khanate",
  "shogunate",
  "union",
  "federation",
  "imperial",
  "royal",
  "grand",
]);

/** Roles of people at a court who did not themselves rule: chroniclers, viziers, royal children. */
const NON_RULER_ROLE_RE =
  /\b(princess|prince(?! regent)|chronicler|historian|vizier|wazir|commander|general|architect|priest|priestess|poet|scholar|scribe|courtier|adviser|advisor|daughter|son|wife|mother|sister|brother)\b/i;
const REIGN_LABEL_RE = /\br\.|\breign|\bruled\b/i;

/** A profile is a reign unless its dates are not a reign and its role says the person did not rule. */
function profileIsReign(reignLabel: string, role: string): boolean {
  return REIGN_LABEL_RE.test(reignLabel) || !NON_RULER_ROLE_RE.test(role);
}

const MILITARY_CRISIS_RE =
  /\b(war|battle|siege|rebellion|revolt|uprising|invasion|conquest|civil war|plague|famine|sack|fall|collapse|crisis|mutiny|massacre|coup|assassination|expedition|defeat|victory)\b/i;

function clampHistoricalYear(signed: number): Year | null {
  if (!Number.isFinite(signed) || signed === 0) return null;
  const clamped = Math.max(HISTORY_START, Math.min(HISTORY_END, Math.round(signed)));
  return clamped === 0 ? null : (clamped as Year);
}

function toSignedYear(magnitude: number, isBce: boolean): Year | null {
  if (!Number.isFinite(magnitude) || magnitude <= 0) return null;
  return clampHistoricalYear(isBce ? -magnitude : magnitude);
}

/** Parse reign or life spans such as `"r. c. 321–297 BCE"`, `"1530–1540; 1555–1556"`, or `"1940–2011 CE"`. */
export function parseRulerDateSpan(
  dateLabel: string,
): { spans: [Year, Year][]; isReign: boolean } | null {
  const trimmed = dateLabel.trim();
  if (!trimmed) return null;

  const trailingBce = /\b(BCE|BC)\s*$/i.test(trimmed);
  const spans: [Year, Year][] = [];

  for (const match of trimmed.matchAll(SPAN_RE)) {
    const rawStart = Number(match[1]);
    const rawEnd = Number(match[3]);
    const startEra = match[2]?.toUpperCase();
    const endEra = match[4]?.toUpperCase();
    const endIsBce = endEra ? endEra.startsWith("B") : trailingBce && !startEra;
    const startIsBce = startEra ? startEra.startsWith("B") : endIsBce;

    const start = toSignedYear(rawStart, startIsBce);
    const end = toSignedYear(rawEnd, endIsBce);
    if (start === null || end === null) continue;
    spans.push(start <= end ? [start, end] : [end, start]);
  }

  if (spans.length === 0) return null;
  const isReign = /\br\.|\breign/i.test(trimmed) || spans.length > 1;
  return { spans, isReign };
}

function normalizeText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function spansOverlapNear(a: readonly [Year, Year][], b: readonly [Year, Year][]): boolean {
  for (const [a0, a1] of a) {
    for (const [b0, b1] of b) {
      if (a0 <= b1 + 10 && b0 <= a1 + 10) return true;
    }
  }
  return false;
}

function isSameRuler(
  existing: RealmRulerBar,
  name: string,
  spans: readonly [Year, Year][],
): boolean {
  const normA = normalizeText(existing.name);
  const normB = normalizeText(name);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  if (!spansOverlapNear(existing.spans, spans)) return false;
  const tokensA = normA.split(" ").filter((t) => t.length >= 5);
  const tokensB = normB.split(" ").filter((t) => t.length >= 5);
  return (
    (tokensA.length === 1 && tokensB.includes(tokensA[0] as string)) ||
    (tokensB.length === 1 && tokensA.includes(tokensB[0] as string))
  );
}

function resolveAlmanacSpans(profile: PolityRulerProfile): [Year, Year][] | null {
  const parsed = parseRulerDateSpan(profile.reignLabel);
  if (profile.reignStart !== undefined && profile.reignEnd !== undefined) {
    if (parsed && parsed.spans.length > 1) return parsed.spans;
    const lo = Math.min(profile.reignStart, profile.reignEnd) as Year;
    const hi = Math.max(profile.reignStart, profile.reignEnd) as Year;
    return [[lo, hi]];
  }
  if (parsed) return parsed.spans;
  if (profile.reignStart !== undefined) return [[profile.reignStart, profile.reignStart]];
  return null;
}

function rulerFromAlmanac(profile: PolityRulerProfile, idx: number): RealmRulerBar | null {
  const spans = resolveAlmanacSpans(profile);
  if (!spans) return null;
  return {
    id: `alm-r-${idx}`,
    name: profile.name,
    role: profile.role,
    dateLabel: profile.reignLabel,
    spans,
    isReign: profileIsReign(profile.reignLabel, profile.role),
    isConsort: /\bconsort\b/i.test(profile.role),
    source: "almanac",
    portrait: profile.portrait,
    ...(profile.dynastyBranch !== undefined ? { dynastyBranch: profile.dynastyBranch } : {}),
    ...(profile.entitySlug !== undefined ? { entitySlug: profile.entitySlug } : {}),
    ...(profile.humanDetail !== undefined ? { humanDetail: profile.humanDetail } : {}),
  };
}

function rulerFromDynasty(node: DynastyNode, idx: number): RealmRulerBar {
  const parsed = parseRulerDateSpan(node.reignLabel);
  const spans: [Year, Year][] =
    parsed && parsed.spans.length > 1 && node.startYear > 0
      ? parsed.spans
      : [
          [
            Math.min(node.startYear, node.endYear) as Year,
            Math.max(node.startYear, node.endYear) as Year,
          ],
        ];
  return {
    id: `dyn-r-${node.id || idx}`,
    name: node.name,
    role: node.role,
    dateLabel: node.reignLabel,
    spans,
    isReign: true,
    isConsort: node.edgeKind === "consort",
    source: "dynasty",
    portrait: node.blurb,
    ...(node.entitySlug !== undefined ? { entitySlug: node.entitySlug } : {}),
  };
}

function rulerFromRef(ref: PolityRulerRef, idx: number): RealmRulerBar | null {
  if (!ref.dateLabel) return null;
  const parsed = parseRulerDateSpan(ref.dateLabel);
  if (!parsed) return null;
  const role = ref.role ?? "Ruler";
  return {
    id: `ref-r-${idx}`,
    name: ref.name,
    role,
    dateLabel: ref.dateLabel,
    spans: parsed.spans,
    isReign: parsed.isReign,
    isConsort: /\bconsort\b/i.test(role),
    source: "ruler-ref",
    ...(ref.entitySlug !== undefined ? { entitySlug: ref.entitySlug } : {}),
  };
}

function pushOrMergeRuler(out: RealmRulerBar[], candidate: RealmRulerBar | null): void {
  if (!candidate || candidate.spans.length === 0) return;
  const match = out.find((r) => isSameRuler(r, candidate.name, candidate.spans));
  if (match) {
    if (!match.entitySlug && candidate.entitySlug) match.entitySlug = candidate.entitySlug;
    return;
  }
  out.push(candidate);
}

function earliestYear(spans: readonly [Year, Year][]): number {
  return Math.min(...spans.map(([a]) => a));
}

function latestYear(spans: readonly [Year, Year][]): number {
  return Math.max(...spans.map(([, b]) => b));
}

function mergeRulers(brief: PolityBrief, dossier?: Dossier | null): RealmRulerBar[] {
  const out: RealmRulerBar[] = [];
  for (const [i, p] of (brief.almanac?.rulerProfiles ?? []).entries()) {
    pushOrMergeRuler(out, rulerFromAlmanac(p, i));
  }
  for (const [i, r] of brief.rulers.entries()) {
    pushOrMergeRuler(out, rulerFromRef(r, i));
  }
  // A story's family tree belongs to that story; it stands in for the realm's rulers only when the
  // realm itself names none, so a Maratha lineage never lands among the Mughal emperors.
  const realmHasReigns = out.some((r) => r.isReign && !r.isConsort);
  if (dossier && dossier.lineageKind !== "intellectual" && !realmHasReigns) {
    for (const [i, n] of dossier.dynastyTree.entries()) {
      pushOrMergeRuler(out, rulerFromDynasty(n, i));
    }
  }
  return out.sort(
    (a, b) =>
      earliestYear(a.spans) - earliestYear(b.spans) || latestYear(a.spans) - latestYear(b.spans),
  );
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function polityStems(name: string): string[] {
  const words = normalizeText(name)
    .split(" ")
    .filter((w) => w.length >= 3 && !GENERIC_POLITY_WORDS.has(w));
  if (words.length > 0) return words;
  const fallback = normalizeText(name);
  return fallback ? [fallback] : [];
}

function conflictMatchesPolity(conflict: HistoricalConflict, stems: readonly string[]): boolean {
  if (stems.length === 0) return false;
  const wikiText = (conflict.wikiLinks ?? []).map((w) => w.label).join(" ");
  const haystack = `${conflict.belligerents} ${wikiText} ${conflict.blurb} ${conflict.name}`;
  return stems.some((stem) =>
    new RegExp(`\\b${escapeRegExp(stem)}[a-z]{0,2}\\b`, "i").test(haystack),
  );
}

function mapConflictKind(kind: HistoricalConflict["kind"]): RealmEventKind {
  if (kind === "siege") return "siege";
  if (kind === "rebellion") return "rebellion";
  if (kind === "plague" || kind === "disaster" || kind === "famine") return "shock";
  return "war";
}

function eventFromAlmanac(w: PolityWarShock, idx: number): RealmTimelineEvent {
  return {
    id: `alm-e-${idx}`,
    year: w.year,
    dateLabel: w.dateLabel,
    kind: w.kind,
    isMilitaryOrCrisis: w.kind !== "treaty",
    title: w.title,
    summary: w.summary,
    outcome: w.outcome,
    source: "almanac",
    ...(w.endYear !== undefined ? { endYear: w.endYear } : {}),
    ...(w.opponents !== undefined ? { opponents: w.opponents } : {}),
  };
}

function eventFromConflict(c: HistoricalConflict): RealmTimelineEvent {
  const hasSpan = c.yearSpan[0] !== c.yearSpan[1];
  return {
    id: `cnf-${c.id}`,
    year: c.year,
    dateLabel: hasSpan ? formatYearSpan(c.yearSpan[0], c.yearSpan[1]) : formatYear(c.year),
    kind: mapConflictKind(c.kind),
    isMilitaryOrCrisis: true,
    title: c.name,
    opponents: c.belligerents,
    summary: c.blurb,
    outcome: c.outcome,
    source: "conflict",
    ...(hasSpan ? { endYear: c.yearSpan[1] } : {}),
  };
}

function parseMilestoneYear(tp: PolityMilestone): Year | null {
  if (tp.year !== undefined) return tp.year;
  const match = tp.dateLabel.match(/(\d{1,4})\s*(BCE|BC|CE|AD)?/i);
  if (!match) return null;
  const isBce = /\b(BCE|BC)\b/i.test(tp.dateLabel);
  return toSignedYear(Number(match[1]), isBce);
}

function eventFromMilestone(tp: PolityMilestone, idx: number): RealmTimelineEvent | null {
  const year = parseMilestoneYear(tp);
  if (year === null) return null;
  const text = `${tp.title} ${tp.detail}`;
  const isMilitaryOrCrisis = MILITARY_CRISIS_RE.test(text);
  const kind: RealmEventKind = !isMilitaryOrCrisis
    ? "milestone"
    : /\brebellion|revolt|uprising|mutiny\b/i.test(text)
      ? "rebellion"
      : /\bsiege\b/i.test(text)
        ? "siege"
        : /\bplague|famine|crisis|collapse\b/i.test(text)
          ? "shock"
          : "war";
  return {
    id: `tp-${idx}`,
    year,
    dateLabel: tp.dateLabel,
    kind,
    isMilitaryOrCrisis,
    title: tp.title,
    summary: tp.detail,
    source: "turning-point",
  };
}

function titleTokens(title: string): Set<string> {
  return new Set(
    normalizeText(title)
      .split(" ")
      .filter((t) => t.length >= 3 && t !== "the" && t !== "and"),
  );
}

function titlesSimilar(a: string, b: string): boolean {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return false;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) return true;

  const setA = titleTokens(a);
  const setB = titleTokens(b);
  if (setA.size === 0 || setB.size === 0) return false;
  let shared = 0;
  for (const tok of setA) {
    if (setB.has(tok)) shared += 1;
  }
  return shared / Math.min(setA.size, setB.size) >= 0.5;
}

function isDuplicateEvent(
  existing: readonly RealmTimelineEvent[],
  candidate: RealmTimelineEvent,
): boolean {
  return existing.some(
    (ev) => Math.abs(ev.year - candidate.year) <= 2 && titlesSimilar(ev.title, candidate.title),
  );
}

function mergeEvents(
  brief: PolityBrief,
  conflicts: readonly HistoricalConflict[] | undefined,
): RealmTimelineEvent[] {
  const out: RealmTimelineEvent[] = [];
  for (const [i, w] of (brief.almanac?.warsAndShocks ?? []).entries()) {
    out.push(eventFromAlmanac(w, i));
  }

  const stems = polityStems(brief.name);
  for (const c of conflicts ?? []) {
    if (c.year < brief.from - 2 || c.year > brief.to + 2) continue;
    if (!conflictMatchesPolity(c, stems)) continue;
    const ev = eventFromConflict(c);
    if (!isDuplicateEvent(out, ev)) out.push(ev);
  }

  for (const [i, tp] of brief.turningPoints.entries()) {
    const ev = eventFromMilestone(tp, i);
    if (ev && !isDuplicateEvent(out, ev)) out.push(ev);
  }

  return out.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
}

/**
 * Axis years a reader can count by: three to five round years (steps of 1, 2 or 5 times a power
 * of ten) inside the span. Quartering the span gave years like 1594, 1657, 1720, which read as data.
 * There is no year 0, so a tick there is written as 1 CE.
 * @internal exported for its test
 */
export function computeAxisTicks(minYear: Year, maxYear: Year): Year[] {
  const span = Math.max(1, maxYear - minYear);
  const target = span / 4;
  const mag = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => span / s <= 5) ?? 10 * mag;
  const ticks: Year[] = [];
  for (let raw = Math.ceil(minYear / step) * step; raw <= maxYear; raw += step) {
    const y = clampHistoricalYear(raw === 0 ? 1 : raw);
    if (y !== null && !ticks.includes(y)) ticks.push(y);
  }
  return ticks;
}

function computeBounds(
  baseMin: Year,
  baseMax: Year,
  rulers: readonly RealmRulerBar[],
  events: readonly RealmTimelineEvent[],
): { minYear: Year; maxYear: Year } {
  const years: number[] = [baseMin, baseMax];
  for (const r of rulers) {
    for (const [a, b] of r.spans) years.push(a, b);
  }
  for (const e of events) {
    years.push(e.year);
    if (e.endYear !== undefined) years.push(e.endYear);
  }
  let minY = Math.min(...years);
  let maxY = Math.max(...years);
  if (minY === maxY) {
    minY = clampHistoricalYear(minY - 10) ?? minY;
    maxY = clampHistoricalYear(maxY + 10) ?? maxY;
  }
  return { minYear: minY as Year, maxYear: maxY as Year };
}

function buildAxisFields(
  minYear: Year,
  maxYear: Year,
  focalYear?: Year,
): Pick<RealmTimeline, "minYear" | "maxYear" | "ticks" | "focalYear" | "focalPct"> {
  const ticks = computeAxisTicks(minYear, maxYear);
  const inRange = focalYear !== undefined && focalYear >= minYear && focalYear <= maxYear;
  const focalPct = inRange
    ? ((focalYear - minYear) / Math.max(1, maxYear - minYear)) * 100
    : undefined;
  return {
    minYear,
    maxYear,
    ticks,
    ...(inRange && focalYear !== undefined ? { focalYear } : {}),
    ...(focalPct !== undefined ? { focalPct } : {}),
  };
}

/** Merge polity rulers, dossier lineage, wars, in-span conflicts, and turning points onto one linear timeline. */
export function buildRealmTimeline(input: RealmTimelineInput): RealmTimeline {
  const { brief, dossier, conflicts, focalYear } = input;
  const rulers = mergeRulers(brief, dossier);
  const events = mergeEvents(brief, conflicts);
  const { minYear, maxYear } = computeBounds(brief.from, brief.to, rulers, events);
  return {
    ...buildAxisFields(minYear, maxYear, focalYear),
    rulers,
    events,
  };
}

/** Build a lineage-only timeline for dossiers without a host polity. */
export function buildLineageTimeline(dossier: Dossier): RealmTimeline {
  const rulers = dossier.dynastyTree
    .map((n, i) => rulerFromDynasty(n, i))
    .sort((a, b) => earliestYear(a.spans) - earliestYear(b.spans));
  const { minYear, maxYear } = computeBounds(dossier.yearSpan[0], dossier.yearSpan[1], rulers, []);
  return {
    ...buildAxisFields(minYear, maxYear, dossier.focalYear),
    rulers,
    events: [],
  };
}

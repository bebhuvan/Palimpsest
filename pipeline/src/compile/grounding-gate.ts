const URL_RE = /https?:\/\/\S+/gi;
const QID_RE = /\bQ[1-9]\d*\b/g;
const CITATION_ID_RE = /\b(?:wp|ws|wq|pl|ak|met|aic|cma|si|nomisma)-[a-z0-9-]+\b/gi;

const CROSS_ERA_RANGE_RE =
  /\b(\d{1,4})\s*(?:BCE|BC)\s*(?:[–-]|\bto\b)\s*(?:(?:c\.|ca\.|circa|around)\s*)?(?:(?:CE|AD)\s*)?(\d{1,4})(?:\s*(?:CE|AD))?\b/gi;
const SLASH_ERA_RE =
  /\b(\d{3,4})\/(\d{1,2})\s*(?:(BCE|BC|CE|AD)\b|(a\.\s*C\.|av\.\s*J\.\s*-\s*C\.|v\.\s*Chr\.))/gi;
const SLASH_RANGE_RE =
  /(?<![–-])\b(\d{3,4})\/(\d{1,2})\s*[–-]\s*(\d{3,4})\b(?![a-zA-Z0-9–-]|[.,]\d)/g;
const ERA_SUFFIX_TOKEN =
  "(?:(B\\.?\\s*C\\.?(?:\\s*E\\.?)?|C\\.?\\s*E\\.?|A\\.?\\s*D\\.?)(?!\\w)|(a\\.\\s*C\\.|av\\.\\s*J\\.\\s*-\\s*C\\.|v\\.\\s*Chr\\.))";
const ERA_RANGE_RE = new RegExp(
  `\\b(\\d{1,4})(\\s*[–-]\\s*(?:(?:c\\.|ca\\.|circa)\\s*)?|\\s+(?:to|and|y|a|et|à|und|bis)\\s+)(\\d{1,4})\\s*${ERA_SUFFIX_TOKEN}`,
  "gi",
);
const BETWEEN_TEMPORAL_CUE_RE =
  /\b(?:built|carved|founded|dated|reigned|lived|ruled|written|minted|composed|struck|flourished|active|occupied|settled|established|era|period|years|circa)\b|\bc\./i;
const UNIT_COUNT_NOUN_BODY =
  "(?:(?:artisans|soldiers|workers|people|men|women|troops|ships|tons|tonnes|kilometres|kilometers|km|meters|metres|m|centimeters|cm|millimeters|mm|miles|feet|ft|inches|years|days|months|weeks|hours|pages|lines|percent|coins|vessels|horses|cattle|families|households|villages|cities|books|volumes|scrolls|manuscripts|items|pieces|objects|fragments|verses|grams|kg|pounds|lbs)\\b|%)";
const ADJ_MODIFIER_RE =
  "(?:approximate|approx|estimated|roughly|nearly|about|around|some|total|extra|additional|skilled|unskilled|highly|local|foreign|armed|mounted|nomadic|coastal|inland|stone|bronze|silver|gold|copper|iron|wooden|ceramic|clay|painted|glazed|illuminated|printed|hand-[a-z]+|well-[a-z]+|fine|coarse|raw|dried|salted|fermented|woven|carved|engraved|cast|minted|surviving|extant|known|recorded|documented|remaining|metric|nautical|square|cubic|royal|imperial|sacred|monumental|rock-cut|ancient|medieval|early|late|different|distinct|separate|major|minor|large|small|tall|long|wide|deep|heavy|light|fresh|new|old|male|female|adult|young|full|half|double|single|multiple|various|several|hundred|thousand|million|billion|short)\\b\\s+";
const UNIT_COUNT_PHRASE_RE = new RegExp(`^(?:${ADJ_MODIFIER_RE}){0,2}${UNIT_COUNT_NOUN_BODY}`, "i");
const NON_YEAR_RANGE_PREFIX_RE =
  /\b(?:no|nos|vol|vols|p|pp|fig|cat|inv|ms|folio|folios|plate|plates|line|lines|verse|verses|ch|sec|box|lot|item)\s*\.?\s*$|#\s*$/i;
const BETWEEN_YEARS_RE =
  /\bbetween\s+(\d{3,4})\s+and\s+(\d{3,4})(?=\s*(?:[.,;)\]]|\b(?:during|in\s+the|CE|AD|by|for|under|to|before|after|from)\b|$))/gi;
const ERA_SUFFIX_RE = new RegExp(`\\b(\\d{1,4})\\s*${ERA_SUFFIX_TOKEN}`, "gi");
const ERA_PREFIX_AD_RE = /\bA\.?\s*D\.?\s*(\d{1,4})\b/gi;
const ABBR_CE_RANGE_RE =
  /(?<![–-])\b(1\d{3}|20[0-2]\d)\s*[–-]\s*(\d{2})\b(?![a-zA-Z0-9–-]|[.,]\d)/g;
const BARE_CE_RANGE_RE = /(?<![–-])\b(\d{3,4})\s*[–-]\s*(\d{3,4})\b(?![a-zA-Z0-9–-]|[.,]\d)/g;
const BARE_CE_YEAR_RE =
  /(?<!\d[–-])\b(1\d{3}|20[0-2]\d)\b(?![.,]\d|\s*[–-]\s*\d+(?:\s*[–-]\s*\d|[.,]\d|(?!s\b)[a-zA-Z%]))/g;
const CONTEXTUAL_3DIGIT_PREP_RE =
  /\b(?:in|by|around|about|from|circa|until|till|before|after|since|during|year|c\.|ca\.)\s+([1-9]\d{2})\b(?![.,]\d|\s*(?:%|°|\d))/gi;
const CONTEXTUAL_3DIGIT_TITLE_RE = /\bthe\s+([1-9]\d{2})\s+[A-Z][a-z]+/g;
const CONTEXTUAL_3DIGIT_MONTH_RE =
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+([1-9]\d{2})\b(?![.,]\d|\s*(?:%|°))/gi;
const CONTEXTUAL_3DIGIT_INFOBOX_RE =
  /^(?:Span\/Subtitle|Established|Disestablished|Founded|Dissolved|Unification|Reign|Date|Dates|Invasion|Conquest|Battle|Treaty|Capital|Tributary[^:\n]{0,30}|Integration[^:\n]{0,30}|Vassal[^:\n]{0,30}|Annexation[^:\n]{0,30}|Annexed[^:\n]{0,30}|Secession[^:\n]{0,30}|Partition[^:\n]{0,30}|Coronation[^:\n]{0,30}|Death[^:\n]{0,30}|Abdication[^:\n]{0,30}|Succession[^:\n]{0,30}|Fall[^:\n]{0,30}|Collapse[^:\n]{0,30}|[^:\n]{2,40}\([^)]+\)):\s*(?:c\.|ca\.|circa|around)?\s*([1-9]\d{2})\b(?![.,]\d|\s*(?:%|°))/gim;
const CONTEXTUAL_3DIGIT_PAREN_RE =
  /\((?:(?:c\.|ca\.|circa|r\.|d\.|b\.|fl\.|until|since|about|around)\s*)?([1-9]\d{2})\)/gi;
const FROM_TO_YEARS_RE = /\bfrom\s+([1-9]\d{2,3})\s+to\s+([1-9]\d{2,3})\b(?![.,]\d|\s*(?:%|°))/gi;
const PAREN_RANGE_RE = /\(([1-9]\d{2,3})\s+(?:a|à|et|y|to|bis|und)\s+([1-9]\d{2,3})\)/gi;
const CONTEXTUAL_3DIGIT_RES: readonly RegExp[] = [
  CONTEXTUAL_3DIGIT_PREP_RE,
  CONTEXTUAL_3DIGIT_TITLE_RE,
  CONTEXTUAL_3DIGIT_MONTH_RE,
  CONTEXTUAL_3DIGIT_INFOBOX_RE,
  CONTEXTUAL_3DIGIT_PAREN_RE,
];

const NAMED_YEAR_KEYS = new Set([
  "reignStart",
  "reignEnd",
  "year",
  "birthYear",
  "deathYear",
  "foundedYear",
]);

const SKIP_OBJECT_KEYS = new Set([
  "citations",
  "citationIds",
  "url",
  "sourceUrl",
  "id",
  "entityId",
  "arcId",
  "qid",
  "slug",
  "targetSlug",
]);

function addSignedYear(target: Set<number>, year: number, isBce: boolean): void {
  const maxYear = isBce ? 4000 : 2029;
  if (!Number.isInteger(year) || year < 1 || year > maxYear) return;
  target.add(isBce ? -year : year);
}

function foldRegionalDigits(raw: string): string {
  return raw.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (ch) =>
    String.fromCharCode((ch.charCodeAt(0) & 0x0f) + 48),
  );
}

function sanitizeTextForYears(raw: string): string {
  return foldRegionalDigits(raw)
    .replace(URL_RE, " ")
    .replace(QID_RE, " ")
    .replace(CITATION_ID_RE, " ");
}

function replaceBareRange(
  text: string,
  pattern: RegExp,
  target: Set<number>,
  abbreviated: boolean,
): string {
  return text.replace(
    pattern,
    (full, aStr: string, bStr: string, offset: number, source: string) => {
      const before = source.slice(Math.max(0, offset - 24), offset);
      const after = source.slice(offset + full.length).trimStart();
      if (NON_YEAR_RANGE_PREFIX_RE.test(before) || UNIT_COUNT_PHRASE_RE.test(after)) return " ";
      const a = Number(aStr);
      const b = abbreviated ? Number(`${aStr.slice(0, 2)}${bStr}`) : Number(bStr);
      if (a >= 100 && b > a && b <= 2029) {
        target.add(a);
        target.add(b);
        return " ";
      }
      return full;
    },
  );
}

function extractFromToYears(text: string, target: Set<number>): void {
  for (const re of [FROM_TO_YEARS_RE, PAREN_RANGE_RE]) {
    for (const match of text.matchAll(re)) {
      const offset = match.index ?? 0;
      const before = text.slice(Math.max(0, offset - 24), offset);
      const after = text.slice(offset + match[0].length).trimStart();
      if (NON_YEAR_RANGE_PREFIX_RE.test(before) || UNIT_COUNT_PHRASE_RE.test(after)) continue;
      const a = Number(match[1]);
      const b = Number(match[2]);
      if (a >= 100 && b > a && b <= 2029) {
        target.add(a);
        target.add(b);
      }
    }
  }
}

function extractContextual3DigitYears(text: string, target: Set<number>): void {
  extractFromToYears(text, target);
  for (const re of CONTEXTUAL_3DIGIT_RES) {
    for (const match of text.matchAll(re)) {
      const offset = match.index ?? 0;
      const full = match[0];
      const y = Number(match[1]);
      const before = text.slice(Math.max(0, offset - 24), offset);
      const after = text.slice(offset + full.length).trimStart();
      if (
        NON_YEAR_RANGE_PREFIX_RE.test(before) ||
        UNIT_COUNT_PHRASE_RE.test(after) ||
        /^\s*(?:to|and|[–-])\s*\d/i.test(after)
      ) {
        continue;
      }
      if (y >= 100 && y <= 999) target.add(y);
    }
  }
}

function expandSlashYears(text: string, target: Set<number>): string {
  let out = text.replace(
    SLASH_ERA_RE,
    (full, aStr: string, bAbbr: string, enEra?: string, mlBce?: string) => {
      if (aStr.length < bAbbr.length) return full;
      const a = Number(aStr);
      const b = Number(`${aStr.slice(0, aStr.length - bAbbr.length)}${bAbbr}`);
      const isBce = Boolean(mlBce) || /^B/i.test(enEra ?? "");
      if (isBce ? b >= a : b <= a) return full;
      addSignedYear(target, a, isBce);
      addSignedYear(target, b, isBce);
      return " ";
    },
  );
  out = out.replace(SLASH_RANGE_RE, (full, aStr: string, bAbbr: string, cStr: string) => {
    if (aStr.length < bAbbr.length) return full;
    const a = Number(aStr);
    const b = Number(`${aStr.slice(0, aStr.length - bAbbr.length)}${bAbbr}`);
    const c = Number(cStr);
    if (a >= 100 && b > a && c > b && c <= 2029) {
      target.add(a);
      target.add(b);
      target.add(c);
      return " ";
    }
    return full;
  });
  return out;
}

function extractYearsFromText(
  raw: string,
  target: Set<number>,
  includeContextual3Digit = false,
): void {
  let text = sanitizeTextForYears(raw);
  text = expandSlashYears(text, target);

  text = text.replace(CROSS_ERA_RANGE_RE, (_, a: string, b: string) => {
    addSignedYear(target, Number(a), true);
    addSignedYear(target, Number(b), false);
    return " ";
  });

  text = text.replace(
    ERA_RANGE_RE,
    (_, aStr: string, connector: string, bStr: string, enEra?: string, mlBce?: string) => {
      const isBce = Boolean(mlBce) || /^B/i.test(enEra ?? "");
      const isDashConnector = /^[–-]/.test(connector.trim());
      const a = Number(aStr);
      let b = Number(bStr);
      if (isDashConnector && aStr.length === 4 && bStr.length === 2) {
        const expanded = Number(`${aStr.slice(0, 2)}${bStr}`);
        if ((isBce && expanded < a) || (!isBce && expanded > a)) b = expanded;
      }
      addSignedYear(target, a, isBce);
      addSignedYear(target, b, isBce);
      return " ";
    },
  );

  text = text.replace(
    BETWEEN_YEARS_RE,
    (full, aStr: string, bStr: string, offset: number, source: string) => {
      const after = source.slice(offset + full.length);
      if (/^\s*(?:,\s*)?(?:during|in\s+the)\b/i.test(after)) {
        const sentenceStart = Math.max(
          source.lastIndexOf(".", offset),
          source.lastIndexOf(";", offset),
          source.lastIndexOf("\n", offset),
        );
        const beforeInSentence = source.slice(sentenceStart + 1, offset);
        if (!BETWEEN_TEMPORAL_CUE_RE.test(beforeInSentence)) return full;
      } else if (/^\s*,/.test(after)) {
        const afterComma = after.replace(/^\s*,\s*/, "");
        if (UNIT_COUNT_PHRASE_RE.test(afterComma)) return full;
      }
      const a = Number(aStr);
      const b = Number(bStr);
      if (a >= 100 && b > a && b <= 2029) {
        target.add(a);
        target.add(b);
        return " ";
      }
      return full;
    },
  );

  text = text.replace(ERA_SUFFIX_RE, (_, yStr: string, enEra?: string, mlBce?: string) => {
    addSignedYear(target, Number(yStr), Boolean(mlBce) || /^B/i.test(enEra ?? ""));
    return " ";
  });

  text = text.replace(ERA_PREFIX_AD_RE, (_, yStr: string) => {
    addSignedYear(target, Number(yStr), false);
    return " ";
  });

  text = replaceBareRange(text, ABBR_CE_RANGE_RE, target, true);
  text = replaceBareRange(text, BARE_CE_RANGE_RE, target, false);

  for (const match of text.matchAll(BARE_CE_YEAR_RE)) {
    const y = Number(match[1]);
    if (y >= 1000 && y <= 2029) target.add(y);
  }
  if (includeContextual3Digit) {
    extractContextual3DigitYears(text, target);
  }
}

/**
 * Extract signed attested years (`BCE` negative, `CE` positive) from source evidence texts,
 * expanding abbreviated hyphen/en-dash ranges like `1804–08`, `1914-18`, `322–185 BC`, and `2024–25`.
 */
export function extractAttestedYears(texts: readonly string[]): Set<number> {
  const out = new Set<number>();
  for (const text of texts) {
    if (text) extractYearsFromText(text, out, true);
  }
  return out;
}

function collectClaimedYears(value: unknown, target: Set<number>, depth = 0): void {
  if (depth > 10 || value === null || value === undefined) return;
  if (typeof value === "string") {
    extractYearsFromText(value, target);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectClaimedYears(item, target, depth + 1);
    return;
  }
  if (typeof value !== "object") return;
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SKIP_OBJECT_KEYS.has(key)) continue;
    if (
      NAMED_YEAR_KEYS.has(key) &&
      typeof val === "number" &&
      Number.isInteger(val) &&
      val !== 0 &&
      val >= -4000 &&
      val <= 2029
    ) {
      target.add(val);
      continue;
    }
    collectClaimedYears(val, target, depth + 1);
  }
}

/**
 * Extract claimed signed years from structured year keys (`reignStart`, `reignEnd`, `year`,
 * `birthYear`, `deathYear`, `foundedYear`) and prose strings while ignoring URLs, citation IDs, and QIDs.
 */
export function extractClaimedYears(payload: unknown): number[] {
  const out = new Set<number>();
  collectClaimedYears(payload, out);
  return [...out];
}

/**
 * Verify that every year claimed in a candidate synthesis payload is present in `attestedYears`.
 */
export function auditCandidateGrounding(
  payload: unknown,
  attestedYears: ReadonlySet<number>,
  claimed: readonly number[] = extractClaimedYears(payload),
): { ok: boolean; ungroundedYears: number[]; totalYears: number } {
  const ungroundedYears = claimed.filter((y) => !attestedYears.has(y));
  return {
    ok: ungroundedYears.length === 0,
    ungroundedYears,
    totalYears: claimed.length,
  };
}

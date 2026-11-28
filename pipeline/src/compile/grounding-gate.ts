const URL_RE = /https?:\/\/\S+/gi;
const QID_RE = /\bQ[1-9]\d*\b/g;
const CITATION_ID_RE = /\b(?:wp|ws|wq|pl|ak|met|aic|cma|si|nomisma)-[a-z0-9-]+\b/gi;

const CROSS_ERA_RANGE_RE = /\b(\d{1,4})\s*(?:BCE|BC)\s*[–-]\s*(\d{1,4})\s*(?:CE|AD)\b/gi;
const ERA_RANGE_RE = /\b(\d{1,4})\s*(?:[–-]|to|and)\s*(\d{1,4})\s*(BCE|BC|CE|AD)\b/gi;
const BETWEEN_YEARS_RE =
  /\bbetween\s+(\d{3,4})\s+and\s+(\d{3,4})(?=\s*(?:,|during\b|in\s+the\b|CE\b|AD\b|$))/gi;
const ERA_SUFFIX_RE = /\b(\d{1,4})\s*(?:(BCE|BC|CE|AD)\b|(a\.\s*C\.|av\.\s*J\.-C\.|v\.\s*Chr\.))/gi;
const ERA_PREFIX_AD_RE = /\bAD\s*(\d{1,4})\b/gi;
const ABBR_CE_RANGE_RE = /\b(1\d{3}|20[0-2]\d)\s*[–-]\s*(\d{2})\b(?![a-zA-Z0-9])/g;
const BARE_CE_YEAR_RE = /\b(1\d{3}|20[0-2]\d)\b/g;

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
  if (!Number.isInteger(year) || year < 1 || year > 2029) return;
  target.add(isBce ? -year : year);
}

function sanitizeTextForYears(raw: string): string {
  return raw.replace(URL_RE, " ").replace(QID_RE, " ").replace(CITATION_ID_RE, " ");
}

function extractYearsFromText(raw: string, target: Set<number>): void {
  let text = sanitizeTextForYears(raw);

  text = text.replace(CROSS_ERA_RANGE_RE, (_, a: string, b: string) => {
    addSignedYear(target, Number(a), true);
    addSignedYear(target, Number(b), false);
    return " ";
  });

  text = text.replace(ERA_RANGE_RE, (_, aStr: string, bStr: string, era: string) => {
    const isBce = /^BC/i.test(era);
    const a = Number(aStr);
    let b = Number(bStr);
    if (bStr.length < aStr.length) {
      const expanded = Number(`${aStr.slice(0, aStr.length - bStr.length)}${bStr}`);
      if ((isBce && expanded < a) || (!isBce && expanded > a)) b = expanded;
    }
    addSignedYear(target, a, isBce);
    addSignedYear(target, b, isBce);
    return " ";
  });

  text = text.replace(BETWEEN_YEARS_RE, (full, aStr: string, bStr: string) => {
    const a = Number(aStr);
    const b = Number(bStr);
    if (a >= 100 && b > a && b <= 2029) {
      target.add(a);
      target.add(b);
      return " ";
    }
    return full;
  });

  text = text.replace(ERA_SUFFIX_RE, (_, yStr: string, enEra?: string, mlBce?: string) => {
    addSignedYear(target, Number(yStr), Boolean(mlBce) || /^BC/i.test(enEra ?? ""));
    return " ";
  });

  text = text.replace(ERA_PREFIX_AD_RE, (_, yStr: string) => {
    addSignedYear(target, Number(yStr), false);
    return " ";
  });

  text = text.replace(ABBR_CE_RANGE_RE, (full, aStr: string, bStr: string) => {
    const a = Number(aStr);
    const b = Number(`${aStr.slice(0, 2)}${bStr}`);
    if (b > a && b <= 2029) {
      target.add(a);
      target.add(b);
      return " ";
    }
    return full;
  });

  for (const match of text.matchAll(BARE_CE_YEAR_RE)) {
    const y = Number(match[1]);
    if (y >= 1000 && y <= 2029) target.add(y);
  }
}

/**
 * Extract signed attested years (`BCE` negative, `CE` positive) from source evidence texts,
 * expanding abbreviated hyphen/en-dash ranges like `1804–08`, `1914-18`, `322–185 BC`, and `2024–25`.
 */
export function extractAttestedYears(texts: readonly string[]): Set<number> {
  const out = new Set<number>();
  for (const text of texts) {
    if (text) extractYearsFromText(text, out);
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

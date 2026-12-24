import {
  type BridgeCard,
  type Dossier,
  formatYear,
  haversineKm,
  REGION_LABELS,
} from "@palimpsest/schema";
import { parseWikipediaBundle } from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";

const STOPWORDS = new Set([
  "about",
  "after",
  "along",
  "among",
  "ancient",
  "around",
  "based",
  "before",
  "between",
  "built",
  "called",
  "capital",
  "carried",
  "center",
  "centuries",
  "century",
  "cities",
  "city",
  "coastal",
  "common",
  "connected",
  "court",
  "cross",
  "cultural",
  "culture",
  "different",
  "during",
  "early",
  "empire",
  "empires",
  "first",
  "following",
  "formed",
  "found",
  "global",
  "great",
  "history",
  "human",
  "imperial",
  "including",
  "kingdom",
  "known",
  "large",
  "later",
  "linked",
  "major",
  "making",
  "modern",
  "other",
  "people",
  "peoples",
  "period",
  "place",
  "political",
  "power",
  "region",
  "regional",
  "route",
  "routes",
  "ruled",
  "ruler",
  "rulers",
  "second",
  "shaped",
  "shared",
  "since",
  "single",
  "state",
  "states",
  "story",
  "system",
  "their",
  "there",
  "these",
  "third",
  "those",
  "three",
  "through",
  "trade",
  "trading",
  "under",
  "until",
  "where",
  "which",
  "while",
  "within",
  "without",
  "world",
  "years",
]);

const ARC_EXTRA_STOPWORDS = new Set([
  "from",
  "into",
  "west",
  "east",
  "north",
  "south",
  "road",
  "silk",
  "sea",
  "ship",
  "ships",
  "port",
  "ports",
  "ocean",
  "river",
  "silver",
  "gold",
  "spice",
  "spices",
  "cloth",
  "paper",
  "press",
  "book",
  "books",
  "war",
  "wars",
  "treaty",
  "route",
  "routes",
  "league",
  "atlas",
  "court",
  "embassy",
  "mission",
  "exile",
  "letter",
  "letters",
  "chronicle",
  "temple",
  "temples",
  "mosque",
  "school",
  "academy",
  "council",
  "mint",
  "coin",
  "coins",
  "grain",
  "textile",
  "textiles",
  "copper",
  "iron",
  "stone",
  "jade",
  "porcelain",
  "across",
  "persian",
  "correspondence",
  "mountain",
  "eurasian",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "hundred",
  "india",
  "japan",
  "ethiopia",
  "java",
  "allied",
  "andean",
  "saharan",
  "gujarati",
  "malabar",
  "asian",
  "nile",
  "deccan",
  "bronze",
  "cuneiform",
  "manuscript",
  "song",
  "monsoon",
]);

const ARC_PLACE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  alexandria: ["alexandria"],
  babylon: ["babylon", "baghdad"],
  beijing: ["beijing", "peking"],
  peking: ["beijing", "peking"],
  benin: ["benin", "edo"],
  bombay: ["bombay", "mumbai"],
  cairo: ["cairo", "fustat"],
  calcutta: ["calcutta", "kolkata"],
  changan: ["changan", "xian", "sian"],
  xian: ["changan", "xian", "sian"],
  sian: ["changan", "xian", "sian"],
  constantinople: ["constantinople", "istanbul", "byzantium"],
  cordoba: ["cordoba", "qurtuba"],
  dadu: ["dadu", "khanbaliq"],
  khanbaliq: ["dadu", "khanbaliq"],
  edo: ["edo", "tokyo"],
  florence: ["florence", "firenze"],
  pataliputra: ["pataliputra", "patna"],
  rome: ["rome", "roma"],
  tenochtitlan: ["tenochtitlan", "mexico"],
  timbuktu: ["timbuktu", "mali"],
  venice: ["venice", "venezia"],
};

/**
 * Curated arcs whose true destination lacks a co-era/topical dossier in the 142-dossier corpus
 * and must stay unlinked rather than snapping to a nearby but unrelated dossier.
 */
const SKIP_AUTO_DOOR_ARCS = new Set([
  "anz-florey-blackburn-1940::arc-nelson-manchester-nucleus",
  "bengal-cosmopolis-1913::arc-faridpur-calcutta-1916",
  "cairo-mamluk-1450::arc-alexandria-venice-1450",
  "champa-dai-viet-1050::arc-champa-fujian-rice",
  "constantinople-1425::arc-ankara-const",
  "india-partition-1947::arc-partition-punjab-bengal",
  "isfahan-silk-1615::arc-isfahan-aleppo-venice-silk",
  "khotan-turfan-oasis-400::arc-khotan-jade-changan",
  "loja-cinchona-botany-1640::arc-loja-rome-beijing-quinine",
  "madurai-sangam-literature-200::arc-madurai-korkai-pearls",
  "majapahit-trowulan-1365::arc-majapahit-melaka-china",
  "manchester-steam-1785::arc-manchester-bengal-textiles",
  "muziris-red-sea-60::arc-misenum-rome-79",
  "orkhon-turkic-steppe-732::arc-orkhon-changan-diplomacy",
  "ryukyu-ming-1453::arc-ryukyu-fuzhou-1453",
  "samanid-bukhara-950::arc-bukhara-baghdad-books",
  "samarkand-herat-1445::arc-samarkand-istanbul-1472",
  "shanghai-tokyo-modernism-1922::arc-shanghai-commercial-press",
  "silk-road-dunhuang-400::arc-dunhuang-changan-sutras",
  "smallpox-eradication-1977::arc-smallpox-geneva-coldwar-pact",
  "timbuktu-1325::arc-fez-timbuktu",
  "year-1453::arc-edirne-constantinople-1453",
  "year-1453::arc-mainz-print-1453",
]);

function normalizeArcText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’ʼ]s\b/gi, "")
    .replace(/['’ʼ]/g, "")
    .toLowerCase();
}

function normalizedArcTokens(text: string): Set<string> {
  const tokens = normalizeArcText(text).match(/[a-z]{4,}/g) ?? [];
  const expanded = new Set<string>();
  for (const token of tokens) {
    if (STOPWORDS.has(token) || ARC_EXTRA_STOPWORDS.has(token)) continue;
    expanded.add(token);
    const aliases = ARC_PLACE_ALIASES[token];
    if (aliases) {
      for (const alias of aliases) expanded.add(alias);
    }
  }
  return expanded;
}

function spanGap(a: readonly [number, number], b: readonly [number, number]): number {
  if (a[1] < b[0]) return b[0] - a[1];
  if (b[1] < a[0]) return a[0] - b[1];
  return 0;
}

function scoreArcTarget(
  source: Dossier,
  arc: Dossier["connections"][number],
  arcWords: ReadonlySet<string>,
  cand: Dossier,
): number | undefined {
  if (cand.slug === source.slug) return undefined;
  const toDist = haversineKm(arc.to.coords, cand.coords);
  const fromDist =
    haversineKm(arc.from.coords, source.coords) > 250
      ? haversineKm(arc.from.coords, cand.coords)
      : Number.POSITIVE_INFINITY;
  const dist = Math.min(toDist, fromDist);
  if (dist > 450) return undefined;

  const yearGap = Math.abs(source.focalYear - cand.focalYear);
  if (yearGap > 450) return undefined;
  if (spanGap(arc.yearSpan, cand.yearSpan) > 75) return undefined;

  const candWordSet = normalizedArcTokens(`${cand.title} ${cand.subtitle}`);
  const hasWordMatch = [...arcWords].some((w) => candWordSet.has(w));
  if (!hasWordMatch) return undefined;
  return dist + yearGap * 0.35 - 180;
}

function extractArcTargets(
  source: Dossier,
  arc: Dossier["connections"][number],
  dossiers: readonly Dossier[],
): Dossier | undefined {
  let best: { dossier: Dossier; score: number } | undefined;
  const arcWords = normalizedArcTokens(`${arc.label} ${arc.to.name}`);

  for (const cand of dossiers) {
    const score = scoreArcTarget(source, arc, arcWords, cand);
    if (score !== undefined && (!best || score < best.score)) {
      best = { dossier: cand, score };
    }
  }
  return best?.dossier;
}

/** Link `ConnectionArc.dossierSlug` to matching regional/era dossiers so globe arcs open doors. */
export function wireArcDossierDoors(dossiers: Dossier[]): void {
  for (const dossier of dossiers) {
    for (const arc of dossier.connections) {
      if (arc.dossierSlug) continue;
      if (SKIP_AUTO_DOOR_ARCS.has(`${dossier.slug}::${arc.id}`)) continue;
      const target = extractArcTargets(dossier, arc, dossiers);
      if (target) arc.dossierSlug = target.slug;
    }
  }
}

function collectWikiTitlesForDossier(dossier: Dossier): string[] {
  const titles: string[] = [];
  for (const src of dossier.sources) {
    if (src.source !== "wikipedia" || !src.url) continue;
    const match = /en\.wikipedia\.org\/wiki\/([^?#]+)/.exec(src.url);
    if (match?.[1]) titles.push(decodeURIComponent(match[1]).replace(/_/g, " "));
  }
  return [...new Set(titles)].slice(0, 3);
}

function extractDossierTokens(dossier: Dossier, wikiLinks: readonly string[]): Map<string, string> {
  const tokens = new Map<string, string>();
  const rawProse = [
    dossier.title,
    dossier.subtitle,
    ...dossier.historianIntro.paragraphs,
    ...dossier.entities.map((e) => `${e.name} ${e.shortBlurb}`),
  ].join(" ");
  for (const word of rawProse.toLowerCase().match(/[a-z]{5,}/g) ?? []) {
    if (!STOPWORDS.has(word) && !tokens.has(word)) {
      tokens.set(word, word);
    }
  }
  for (const link of wikiLinks) {
    const clean = link.trim();
    if (clean.length < 4 || clean.length > 48 || /\d{3,4}/.test(clean)) continue;
    const key = `wl:${clean.toLowerCase()}`;
    if (!tokens.has(key)) tokens.set(key, clean);
  }
  return tokens;
}

async function collectDossierWikiLinks(dossier: Dossier, vault: Vault | null): Promise<string[]> {
  if (!vault) return [];
  const wikiLinks: string[] = [];
  for (const title of collectWikiTitlesForDossier(dossier)) {
    const hit = await vault.get("wikipedia", `en:${title}`);
    if (hit.status !== "hit") continue;
    for (const p of parseWikipediaBundle(hit.bytes, "en").leadParagraphs) {
      for (const link of p.links) wikiLinks.push(link.targetTitle);
    }
  }
  return wikiLinks;
}

async function buildDossierFeatureIndex(
  dossiers: readonly Dossier[],
  vault: Vault | null,
): Promise<{
  tokensBySlug: Map<string, Map<string, string>>;
  idf: Map<string, number>;
}> {
  const tokensBySlug = new Map<string, Map<string, string>>();
  const docFreq = new Map<string, number>();

  for (const d of dossiers) {
    const tokens = extractDossierTokens(d, await collectDossierWikiLinks(d, vault));
    tokensBySlug.set(d.slug, tokens);
    for (const key of tokens.keys()) {
      docFreq.set(key, (docFreq.get(key) ?? 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  const maxDf = Math.max(4, Math.floor(dossiers.length * 0.32));
  for (const [key, df] of docFreq.entries()) {
    if (df >= 2 && df <= maxDf) {
      const weight = Math.log((dossiers.length + 1) / (df + 1)) * (key.startsWith("wl:") ? 1.8 : 1);
      idf.set(key, weight);
    }
  }
  return { tokensBySlug, idf };
}

function toBridgeCard(
  target: Dossier,
  whyRelated: string,
  bridgeKind: BridgeCard["bridgeKind"],
  sharedSignal?: string,
): BridgeCard {
  return {
    slug: target.slug,
    title: target.title,
    subtitle: target.subtitle,
    eraLabel: target.eraLabel,
    focalYear: target.focalYear,
    region: target.region,
    whyRelated,
    ...(bridgeKind ? { bridgeKind } : {}),
    ...(sharedSignal ? { sharedSignal: sharedSignal.slice(0, 90) } : {}),
  };
}

function findSameSkyCandidate(
  dossier: Dossier,
  dossiers: readonly Dossier[],
  seen: ReadonlySet<string>,
): BridgeCard | undefined {
  let best: { target: Dossier; gap: number } | undefined;
  for (const cand of dossiers) {
    if (seen.has(cand.slug) || cand.region === dossier.region) continue;
    const gap = Math.abs(cand.focalYear - dossier.focalYear);
    if (gap > 60) continue;
    if (!best || gap < best.gap) best = { target: cand, gap };
  }
  if (!best) return undefined;
  const target = best.target;
  const yr = formatYear(target.focalYear);
  return toBridgeCard(
    target,
    `Same Sky (${REGION_LABELS[target.region]}, ${yr}): see how a distant region was reshaping daily life in the same era.`,
    "same-sky",
    `${yr} · ${REGION_LABELS[target.region]}`,
  );
}

function scoreTokenOverlap(
  mine: ReadonlyMap<string, string>,
  theirs: ReadonlyMap<string, string>,
  idf: ReadonlyMap<string, number>,
): { score: number; topLabel: string } {
  let score = 0;
  let topWeight = 0;
  let topLabel = "";
  for (const [key, label] of mine.entries()) {
    if (!theirs.has(key)) continue;
    const w = idf.get(key) ?? 0;
    if (w <= 0) continue;
    score += w;
    // Only a linked subject can name a rhyme; one ordinary word in common ("outside") is not a tie.
    if (key.startsWith("wl:") && w > topWeight) {
      topWeight = w;
      topLabel = label;
    }
  }
  return { score, topLabel };
}

function findUnexpectedRhymeCandidate(
  dossier: Dossier,
  dossiers: readonly Dossier[],
  seen: ReadonlySet<string>,
  tokensBySlug: ReadonlyMap<string, Map<string, string>>,
  idf: ReadonlyMap<string, number>,
): BridgeCard | undefined {
  const mine = tokensBySlug.get(dossier.slug);
  if (!mine) return undefined;
  let best: { target: Dossier; score: number; topLabel: string } | undefined;

  for (const cand of dossiers) {
    if (seen.has(cand.slug) || cand.region === dossier.region) continue;
    if (Math.abs(cand.focalYear - dossier.focalYear) < 180) continue;
    const theirs = tokensBySlug.get(cand.slug);
    if (!theirs) continue;

    const match = scoreTokenOverlap(mine, theirs, idf);
    if (match.score > 0 && match.topLabel && (!best || match.score > best.score)) {
      best = { target: cand, score: match.score, topLabel: match.topLabel };
    }
  }
  if (!best) return undefined;
  return toBridgeCard(
    best.target,
    `Unexpected Rhyme via "${best.topLabel}" across centuries (${formatYear(dossier.focalYear)} ↔ ${formatYear(best.target.focalYear)}) and continents.`,
    "unexpected-rhyme",
    `Shared thread: ${best.topLabel}`,
  );
}

function enrichSingleDossierBridges(
  dossier: Dossier,
  dossiers: readonly Dossier[],
  tokensBySlug: ReadonlyMap<string, Map<string, string>>,
  idf: ReadonlyMap<string, number>,
): void {
  for (const card of dossier.relatedCards) {
    if (card.bridgeKind) continue;
    const isSameSky =
      Math.abs(dossier.focalYear - card.focalYear) <= 45 && dossier.region !== card.region;
    card.bridgeKind = isSameSky ? "same-sky" : "direct";
  }
  const seen = new Set<string>([dossier.slug, ...dossier.relatedCards.map((c) => c.slug)]);

  if (
    !dossier.relatedCards.some((c) => c.bridgeKind === "same-sky") &&
    dossier.relatedCards.length < 5
  ) {
    const sameSky = findSameSkyCandidate(dossier, dossiers, seen);
    if (sameSky) {
      dossier.relatedCards.push(sameSky);
      seen.add(sameSky.slug);
    }
  }

  if (
    !dossier.relatedCards.some((c) => c.bridgeKind === "unexpected-rhyme") &&
    dossier.relatedCards.length < 5
  ) {
    const rhyme = findUnexpectedRhymeCandidate(dossier, dossiers, seen, tokensBySlug, idf);
    if (rhyme) dossier.relatedCards.push(rhyme);
  }

  if (dossier.relatedCards.length > 5) {
    dossier.relatedCards = dossier.relatedCards.slice(0, 5);
  }
}

/**
 * Tag curated bridges and add computed `same-sky` and IDF-matched `unexpected-rhyme` bridges.
 */
export async function enrichSerendipityBridges(
  dossiers: Dossier[],
  vault: Vault | null,
): Promise<void> {
  const { tokensBySlug, idf } = await buildDossierFeatureIndex(dossiers, vault);
  for (const dossier of dossiers) {
    enrichSingleDossierBridges(dossier, dossiers, tokensBySlug, idf);
  }
}

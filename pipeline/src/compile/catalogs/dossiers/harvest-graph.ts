import {
  type Coords,
  classifyRegionFromCoords,
  type Dossier,
  type DossierFacet,
  type EntityCard,
  type EntityRecord,
  type EntityRecordKind,
  type EntitySummary,
  FACET_LABELS,
  formatYear,
  formatYearSpan,
  HISTORY_END,
  HISTORY_START,
  haversineKm,
  type MediaAsset,
  type MultilingualPerspective,
  type Qid,
  REGION_LABELS,
  type SourceCitation,
  WORLD_REGIONS,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import {
  type ParsedWikipediaArticle,
  parseWikidataEntity,
  parseWikipediaBundle,
  parseWikiquoteBundle,
  parseWikisourceBundle,
  slugifyUnique,
  summarizeWikidataEntity,
  trimCleanSentences,
  type WikidataSummary,
  type WikipediaSection,
} from "../../../sources/index.ts";
import type { Vault } from "../../../vault/index.ts";
import { publishedEntities } from "../../published-entities.ts";
import { COMMON_SOURCES, makeMediaHelper } from "../../seed-sources.ts";
import {
  DOSSIER_MULTILINGUAL_KEYS,
  ENTITY_SEEDS,
  type EntitySeedSpec,
  type MultilingualSourceRef,
} from "./harvest-specs.ts";
import { S4_DOSSIER_MULTILINGUAL_KEYS, S4_ENTITY_SEEDS } from "./s4-specs.ts";

interface GraphSeedSpec extends EntitySeedSpec {
  fallbackMedia?: MediaAsset | undefined;
}

interface QidMeta {
  label?: string | undefined;
  enwiki?: string | undefined;
}

interface EntityGraphLookup {
  slugByQid: Map<Qid, string>;
  slugByTitleLower: Map<string, string>;
}

const BASE_ENTITY_SEEDS: readonly EntitySeedSpec[] = [...ENTITY_SEEDS, ...S4_ENTITY_SEEDS];
const BASE_DOSSIER_MULTILINGUAL_KEYS: Record<string, readonly MultilingualSourceRef[]> = {
  ...DOSSIER_MULTILINGUAL_KEYS,
  ...S4_DOSSIER_MULTILINGUAL_KEYS,
};

const DEFAULT_TARGET_TOTAL_ENTITIES = 1940;
const DEFAULT_DOSSIER_MULTILINGUAL_CAP = 6;
const DEFAULT_ENTITY_MULTILINGUAL_CAP = 8;
const MAX_DOSSIER_PEEK_DOORS = 36;
const MIN_MULTILINGUAL_CHARS = 40;
const MAX_ENTITY_SECTIONS = 5;
const MAX_SECTION_LINKS = 12;
const MAX_RELATED_ENTITIES = 8;
const MAX_INTRO_SCAN_DOORS = 28;

const MULTILINGUAL_SITES = [
  ["zhwiki", "中文"],
  ["arwiki", "العربية"],
  ["eswiki", "Español"],
  ["fawiki", "فارسی"],
  ["jawiki", "日本語"],
  ["trwiki", "Türkçe"],
  ["ptwiki", "Português"],
  ["frwiki", "Français"],
  ["hiwiki", "हिन्दी"],
  ["tawiki", "தமிழ்"],
  ["ruwiki", "Русский"],
  ["swwiki", "Kiswahili"],
  ["idwiki", "Bahasa Indonesia"],
] as const;

const BARE_YEAR_RE = /^\d{1,4}(?:\s*(?:年|BC|BCE|AD|CE|a\.\s*C\.|d\.\s*C\.))?\.?$/i;
const JUNK_TITLE_RE =
  /^(?:\d{1,4}(?:\s*(?:BC|BCE|AD|CE))?|\d{2,4}s(?:\s+in\b.*)?|\d{3,4}\s+in\b.*|\d+(?:st|nd|rd|th)[-\s](?:century|millennium)\b.*|(?:List|Timeline|History|Index|Outline|Glossary|Category|Template|Portal)\s+of\b.*)$|\(disambiguation\)/i;
const JUNK_DESC_RE =
  /\b(?:disambiguation page|wikimedia list|calendar year|common year|leap year|decade|century)\b/i;
const MODERN_STATE_DESC_RE = /\b(?:sovereign state|u\.s\. state|country in|federal republic)\b/i;
const NOISY_ENTITY_DESC_RE =
  /\b(?:municipality|commune|town in|village in|city in|county in|parish in|canton of|u\.s\. state|state of the united states|federal state|province of|district in|municipal seat|christmas song|holiday song|song written|song by|album by|film by|television|video game|populated place|human settlement|seat of government)\b/i;
const TITLE_PREFIX_RE =
  /^(?:Emperor|Empress|Sultan|King|Queen|Imam|Caliph|Pope|Saint|Lord|Sir)\s+/i;
const THIRD_PERSON_QUOTE_RE = /^In (?:his|her|their|Major)\b/i;
const TRANSLATOR_INTRO_RE = /was not at .* is certain/i;
const LEADING_TRANS_TAG_RE = /^[{([]\s*(?:translation|trans\.?|literally)\s*[)\]}]:?\s*/i;
const CLEAN_QUOTE_END_RE = /[.!?]["”'\]]?$/;
const SPEECH_STUTTER_RE = /\s--\s/;
const SCRIPT_DIALOGUE_RE = /^(?:[A-Z][a-z]+|Narrator):\s+/;
const MODERN_POLITY_NOISE_RE =
  /\b(?:NATO|European Union|Eurozone|EU|U\.S\. Treasury|Cato Institute|ECHR|astrotourism|Putin|Maduro|Evo Morales|Daniel Ortega|Rosario Murillo|Xi Jinping|Trump|Biden|Obama|Bernie Sanders|David Cameron|Stand up\.\s+Welcome|no toilet paper|get-rich-quick|Luxies|boulangerie|Austin Powers|Gilmore Girls|Compiler's Note|anti-cult|PROTEX|Mercosur|anti-trafficking|Black Market|World War Two|Soviet Union|Cold War|Malaysia's infrastructures|relationship with the city|striped shroud|rudest word in the universe|parts of the Galaxy|sun rising off the shore|would you ride then|Teqball|Human Rights Watch|said in a report)\b|\bstandin'/i;
const MODERN_YEAR_OR_CENTURY_RE = /\b(?:20[012]\d|199\d|21st century|20th century)\b/i;
const ANCIENT_ANACHRONISM_RE = /\b(?:Christianity|Islam|Muslim|Christian)\b/i;
const TITLE_STOP_WORDS = new Set([
  "the",
  "of",
  "and",
  "in",
  "kingdom",
  "empire",
  "dynasty",
  "republic",
  "state",
  "sultanate",
  "principality",
  "duchy",
  "county",
]);
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;

const DEEP_FACT_FIELDS: ReadonlyArray<[keyof WikidataSummary, string]> = [
  ["capitalQids", "Capital"],
  ["languageQids", "Official Language"],
  ["religionQids", "Religion / Tradition"],
  ["fieldOfWorkQids", "Field of Work"],
  ["materialQids", "Material"],
  ["discovererQids", "Discoverer / Inventor"],
  ["productQids", "Product"],
  ["replacesQids", "Preceded by"],
  ["replacedByQids", "Succeeded by"],
];

const FACET_HEADING_RULES: ReadonlyArray<[DossierFacet, RegExp]> = [
  [
    "rulers",
    /\b(?:reign|dynast|succession|ruler|monarch|government|politic|administrat|emperor|king|caliph|sultan|state|empire|court)\b/i,
  ],
  [
    "conflict",
    /\b(?:war|battle|siege|military|conquest|campaign|rebellion|revolt|conflict|invasion|army|navy|fall|collapse)\b/i,
  ],
  [
    "exchange",
    /\b(?:trade|econom|commerc|maritime|currenc|coinage|merchant|route|silk|spice|tax|financ|market|diplomac|foreign)\b/i,
  ],
  [
    "beliefs",
    /\b(?:relig|faith|belief|philosoph|theolog|teaching|script|language|literatur|buddhis|islam|christian|hindu|temple|church|mosque|pilgrim)\b/i,
  ],
  [
    "craft",
    /\b(?:art|architect|scien|astron|math|tech|inven|medic|craft|music|poet|work|writing|book|print|engineer|legacy|cultur|scholar|educat)\b/i,
  ],
  [
    "earth",
    /\b(?:geograph|climat|plague|diseas|famine|earthquak|volcan|flood|environ|epidemic|water|irrigat|canal)\b/i,
  ],
  ["voices", /\b(?:source|chronicl|account|letter|memoir|inscript|edict|historiograph|primary)\b/i],
  [
    "daily-life",
    /\b(?:societ|daily|life|food|agricult|city|urban|populat|women|famil|law|custom|clothing|early life|background|biograph)\b/i,
  ],
];

const REGION_TEXT_RULES: ReadonlyArray<[WorldRegion, RegExp]> = [
  [
    "south-asia",
    /\b(?:india|indian|mughal|delhi|bengal|chola|maurya|vijayanagara|deccan|gujarat|maratha|sikh|punjab|kashmir|sanskrit|tamil|telugu|hindi|mysore|pakistan|sri lanka|nepal)\b/i,
  ],
  [
    "east-asia",
    /\b(?:china|chinese|ming|qing|tang|song|han|zhou|japan|japanese|tokugawa|edo|meiji|korea|korean|joseon|ryukyu|beijing|kyoto|tokyo)\b/i,
  ],
  [
    "southeast-asia-oceania",
    /\b(?:khmer|angkor|java|javanese|sumatra|malay|malacca|srivijaya|siam|thai|ayutthaya|vietnam|burma|myanmar|indonesia|philippines|polynesia|maori|hawaii|oceania|australia)\b/i,
  ],
  [
    "west-asia-north-africa",
    /\b(?:ottoman|arab|abbasid|umayyad|fatimid|mamluk|persia|persian|iran|safavid|achaemenid|babylon|sumer|egypt|cairo|baghdad|damascus|syria|morocco|andalus|byzantine|constantinople|istanbul|anatolia|turkey|yemen|oman|levant|mesopotamia)\b/i,
  ],
  [
    "africa",
    /\b(?:africa|african|ethiopia|aksum|mali|songhai|timbuktu|kongo|benin|swahili|kilwa|zimbabwe|ghana|nigeria|kenya|zulu|nubia|kush|senegal|yoruba)\b/i,
  ],
  [
    "central-asia-steppe",
    /\b(?:mongol|timurid|samarkand|bukhara|fergana|sogdia|steppe|turkic|uyghur|tibetan|tibet|dalai lama|kazakh|uzbek|kushan|bactria|khwarazm|karakorum|chagatai)\b/i,
  ],
  [
    "americas",
    /\b(?:aztec|mexica|inca|maya|mexico|peru|andes|cusco|tenochtitlan|cahokia|haiti|brazil|colombia|american|united states|canada|caribbean|mesoamerica|zapotec|olmec|tiwanaku)\b/i,
  ],
];

function toValidYear(raw: number | undefined): Year | undefined {
  if (raw === undefined || !Number.isInteger(raw)) return undefined;
  const adjusted = raw === 0 ? 1 : raw;
  if (adjusted < HISTORY_START || adjusted > HISTORY_END) return undefined;
  return adjusted as Year;
}

function inferRegionFromText(text: string): WorldRegion | undefined {
  for (const [region, re] of REGION_TEXT_RULES) {
    if (re.test(text)) return region;
  }
  return undefined;
}

function refineEntityKind(wd: WikidataSummary, title: string): EntityRecordKind {
  if (wd.kind !== "artifact") return wd.kind;
  const text = `${title} ${wd.description ?? ""}`;
  if (
    /\b(?:empire|kingdom|sultanate|caliphate|dynasty|republic|duchy|principality|khanate|shogunate|confederacy|sovereign state|country|dominion|commonwealth|state in)\b/i.test(
      text,
    )
  ) {
    return "polity";
  }
  if (
    /\b(?:battle|war|siege|rebellion|uprising|revolt|treaty|expedition|eruption|earthquake|flood|famine|plague|pandemic|council|voyage|conquest|massacre|revolution|crisis|panic|congress|conference)\b/i.test(
      text,
    )
  ) {
    return "event";
  }
  if (
    /\b(?:book|treatise|poem|epic|manuscript|chronicle|scroll|sutra|novel|play|painting|fresco|codex|atlas|dictionary|encyclopedia|constitution|charter|declaration|edict|inscription|opera|symphony)\b/i.test(
      text,
    )
  ) {
    return "work";
  }
  if (
    /\b(?:city|town|village|river|sea|strait|mountain|valley|peninsula|island|region|province|capital|port|monastery|temple|mosque|palace|castle|fortress|observatory|university|library|ruins|archaeological site|cathedral|church|citadel|shrine|monument|canal)\b/i.test(
      text,
    )
  ) {
    return "place";
  }
  return "artifact";
}

function classifySectionFacet(heading: string): DossierFacet | undefined {
  for (const [facet, re] of FACET_HEADING_RULES) {
    if (re.test(heading)) return facet;
  }
  return undefined;
}

function isSubstantiveMultilingualSummary(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= MIN_MULTILINGUAL_CHARS && !BARE_YEAR_RE.test(trimmed);
}

function makeWikiCitation(lang: string, title: string, rev: number, url: string): SourceCitation {
  return {
    id: `wp-${lang}-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 32)}-${rev}`,
    source: "wikipedia",
    title: `Wikipedia (${lang}) — ${title} (rev ${rev})`,
    url,
    license: "CC-BY-SA-4.0",
    pdBasis: "cc-by-sa",
  };
}

function enWikiUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

const GENERIC_ALIAS_RE =
  /^(?:ancient|early|late|royal|imperial|great|grand|city|state|empire|kingdom|dynasty|history|trade|route|road|canal|bridge|temple|palace|court|school|council|treaty|war|battle|siege|expedition|voyage|script|alphabet|paper|silver|gold|bronze|iron|copper|silk|cotton|salt|spice|pepper)$/i;

function isCleanShortAlias(term: string, maxWords = 3): boolean {
  const trimmed = term.trim();
  const words = trimmed.split(/\s+/);
  return (
    trimmed.length >= 4 &&
    trimmed.length <= 28 &&
    words.length <= maxWords &&
    !/[&:—–|()]/.test(trimmed) &&
    !GENERIC_ALIAS_RE.test(trimmed) &&
    /^[A-Z\p{Lu}]/u.test(trimmed)
  );
}

function deriveSafeAliases(
  name: string,
  existing?: readonly string[],
  wpTitle?: string,
): string[] | undefined {
  const set = new Set<string>(existing ?? []);
  const noParen = name.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (noParen.length >= 4 && noParen !== name) set.add(noParen);
  const noPrefix = noParen.replace(TITLE_PREFIX_RE, "").trim();
  if (noPrefix.length >= 5 && noPrefix !== name) set.add(noPrefix);
  if (name.includes("&")) {
    const head = name.split("&")[0]?.trim() ?? "";
    if (isCleanShortAlias(head, 2) && head !== name) set.add(head);
  }
  if (wpTitle && isCleanShortAlias(wpTitle, 3) && wpTitle !== name) set.add(wpTitle);
  return set.size > 0 ? [...set] : undefined;
}

function toSummary(
  record: EntityRecord,
  seedBySlug: ReadonlyMap<string, GraphSeedSpec>,
): EntitySummary {
  const seed = seedBySlug.get(record.slug);
  const aliases = deriveSafeAliases(record.name, seed?.aliases, seed?.wpTitle);
  return {
    slug: record.slug,
    ...(record.qid !== undefined ? { qid: record.qid } : {}),
    kind: record.kind,
    name: record.name,
    ...(record.nativeLabel !== undefined ? { nativeLabel: record.nativeLabel } : {}),
    subtitle: record.subtitle,
    dateLabel: record.dateLabel,
    focalYear: record.focalYear,
    region: record.region,
    ...(record.coords !== undefined ? { coords: record.coords } : {}),
    shortBlurb: record.shortBlurb,
    ...(record.media?.url !== undefined ? { thumbUrl: record.media.url } : {}),
    primaryDossierSlug: record.dossierLinks[0]?.slug ?? "year-1543",
    ...(aliases !== undefined ? { aliases } : {}),
  };
}

async function resolveMultilingualForDossier(
  vault: Vault | null,
  slug: string,
  allKeys: Readonly<Record<string, readonly MultilingualSourceRef[]>>,
  maxPerspectives = DEFAULT_DOSSIER_MULTILINGUAL_CAP,
): Promise<{ perspectives: MultilingualPerspective[]; extraSources: SourceCitation[] }> {
  const refs = allKeys[slug];
  if (!vault || !refs) return { perspectives: [], extraSources: [] };
  const perspectives: MultilingualPerspective[] = [];
  const extraSources: SourceCitation[] = [];

  for (const ref of refs) {
    if (perspectives.length >= maxPerspectives) break;
    const hit = await vault.get("wikipedia", ref.wpKey);
    if (hit.status !== "hit") continue;
    const parsed = parseWikipediaBundle(hit.bytes, ref.lang);
    if (!isSubstantiveMultilingualSummary(parsed.leadSummary)) continue;
    const cit = makeWikiCitation(ref.lang, parsed.title, parsed.revision, parsed.url);
    extraSources.push(cit);
    perspectives.push({
      lang: ref.lang,
      langLabel: ref.label,
      nativeTitle: parsed.title,
      summary: parsed.leadSummary,
      url: parsed.url,
      citationId: cit.id,
    });
  }
  return { perspectives, extraSources };
}

async function extractEnWikiArticle(
  vault: Vault,
  primaryTitle: string | undefined,
  fallbackTitle: string | undefined,
): Promise<{ article?: ParsedWikipediaArticle; citation?: SourceCitation }> {
  const titles = [primaryTitle, fallbackTitle].filter(
    (t, idx, arr): t is string => Boolean(t) && arr.indexOf(t) === idx,
  );
  for (const title of titles) {
    const enHit = await vault.get("wikipedia", `en:${title}`);
    if (enHit.status !== "hit") continue;
    const article = parseWikipediaBundle(enHit.bytes, "en");
    return {
      article,
      citation: makeWikiCitation("en", article.title, article.revision, article.url),
    };
  }
  return {};
}

async function extractMultilingualLeads(
  vault: Vault,
  wd: WikidataSummary,
  maxPerspectives = DEFAULT_ENTITY_MULTILINGUAL_CAP,
): Promise<{ perspectives: MultilingualPerspective[]; sources: SourceCitation[] }> {
  const perspectives: MultilingualPerspective[] = [];
  const sources: SourceCitation[] = [];
  for (const [site, label] of MULTILINGUAL_SITES) {
    if (perspectives.length >= maxPerspectives) break;
    const title = wd.sitelinks[site];
    if (!title) continue;
    const lang = site.slice(0, 2);
    const mHit = await vault.get("wikipedia", `${lang}:${title}`);
    if (mHit.status !== "hit") continue;
    const mWp = parseWikipediaBundle(mHit.bytes, lang);
    if (!isSubstantiveMultilingualSummary(mWp.leadSummary)) continue;
    const cit = makeWikiCitation(lang, mWp.title, mWp.revision, mWp.url);
    sources.push(cit);
    perspectives.push({
      lang,
      langLabel: label,
      nativeTitle: mWp.title,
      summary: mWp.leadSummary,
      url: mWp.url,
      citationId: cit.id,
    });
  }
  return { perspectives, sources };
}

async function hydrateFromWikidata(
  vault: Vault | null,
  qid: Qid | undefined,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<WikidataSummary | undefined> {
  if (!vault || !qid) return undefined;
  const cached = wdCache.get(qid);
  if (cached !== undefined) return cached ?? undefined;
  const wdHit = await vault.get("wikidata", qid);
  const summary =
    wdHit.status === "hit" ? summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes)) : null;
  wdCache.set(qid, summary);
  return summary ?? undefined;
}

async function resolveQidMeta(
  vault: Vault,
  qid: Qid,
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<QidMeta> {
  const cached = metaCache.get(qid);
  if (cached) return cached;
  const wd = await hydrateFromWikidata(vault, qid, wdCache);
  const meta: QidMeta = {
    ...(wd?.label ? { label: wd.label } : {}),
    ...(wd?.sitelinks.enwiki ? { enwiki: wd.sitelinks.enwiki } : {}),
  };
  metaCache.set(qid, meta);
  return meta;
}

function pickNativeLabel(spec: GraphSeedSpec, wd: WikidataSummary | undefined) {
  return (
    spec.nativeLabel ??
    wd?.nativeLabels.zh ??
    wd?.nativeLabels.ar ??
    wd?.nativeLabels.hi ??
    wd?.nativeLabels.ta ??
    wd?.nativeLabels.ja ??
    wd?.nativeLabels.fa
  );
}

async function resolveEntityMedia(
  mediaFn: ReturnType<typeof makeMediaHelper>,
  spec: GraphSeedSpec,
  wd: WikidataSummary | undefined,
): Promise<MediaAsset | undefined> {
  const primary = wd?.imageFileTitle
    ? await mediaFn(wd.imageFileTitle, `${spec.name} historical portrait or site`)
    : undefined;
  if (primary) return primary;
  if (spec.fallbackCommonsFile) {
    const fb = await mediaFn(spec.fallbackCommonsFile, `${spec.name} historical visual archive`);
    if (fb) return fb;
  }
  return spec.fallbackMedia;
}

async function resolveQidLabelList(
  vault: Vault,
  qids: readonly Qid[],
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<string[]> {
  const names: string[] = [];
  for (const qid of qids.slice(0, 2)) {
    const meta = await resolveQidMeta(vault, qid, metaCache, wdCache);
    if (meta.label) names.push(meta.label);
  }
  return names;
}

async function buildDeepFacts(
  vault: Vault | null,
  wd: WikidataSummary | undefined,
  baseFacts: readonly { label: string; value: string }[],
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{ label: string; value: string }[]> {
  const out = [...baseFacts];
  if (!vault || !wd) return out;
  const seenLabels = new Set(out.map((f) => f.label.toLowerCase()));
  for (const [field, label] of DEEP_FACT_FIELDS) {
    if (out.length >= 8 || seenLabels.has(label.toLowerCase())) continue;
    const qids = wd[field];
    if (!Array.isArray(qids) || qids.length === 0) continue;
    const names = await resolveQidLabelList(vault, qids as readonly Qid[], metaCache, wdCache);
    if (names.length > 0) {
      out.push({ label, value: names.join(", ") });
      seenLabels.add(label.toLowerCase());
    }
  }
  if (wd.wikisourceTitle && out.length < 8 && !seenLabels.has("wikisource")) {
    out.push({ label: "Wikisource", value: wd.wikisourceTitle });
  }
  return out;
}

function collectRelationSpecs(wd: WikidataSummary): ReadonlyArray<[string, readonly Qid[]]> {
  const parents = [...(wd.fatherQids ?? []), ...(wd.motherQids ?? [])];
  const creators = [...(wd.creatorQids ?? []), ...(wd.authorQids ?? [])];
  const groups: Array<[string, readonly Qid[] | undefined]> = [
    ["Capital", wd.capitalQids],
    ["Official Language", wd.languageQids],
    ["Religion / Tradition", wd.religionQids],
    ["Currency", wd.currencyQids],
    ["Preceded by", wd.replacesQids],
    ["Succeeded by", wd.replacedByQids],
    ["Parents", parents],
    ["Children", wd.childQids],
    ["Teacher / Mentor", wd.studentOfQids],
    ["Notable Students", wd.notableStudentQids],
    ["Influenced by", wd.influencedByQids],
    ["Notable Works", wd.notableWorkQids],
    ["Conflicts", wd.conflictQids],
    ["Creator / Author", creators],
    ["Movement", wd.movementQids],
    ["Field of Work", wd.fieldOfWorkQids],
    ["Material", wd.materialQids],
    ["Discoverer / Inventor", wd.discovererQids],
    ["Product", wd.productQids],
    ["Cause", wd.causeQids],
    ["Effect", wd.effectQids],
    ["Named After", wd.namedAfterQids],
    ["Languages", wd.spokenLanguageQids],
    ["Location", wd.locationQids],
    ["Polity / Country", wd.countryQids],
  ];
  return groups.filter((entry): entry is [string, readonly Qid[]] => Boolean(entry[1]?.length));
}

async function buildRelationGroupItems(
  vault: Vault,
  rawQids: readonly Qid[],
  selfSlug: string,
  lookup: EntityGraphLookup,
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<NonNullable<EntityRecord["relations"]>[number]["items"]> {
  const items: NonNullable<EntityRecord["relations"]>[number]["items"] = [];
  const seen = new Set<Qid>();
  for (const qid of rawQids) {
    if (seen.has(qid) || items.length >= 4) continue;
    seen.add(qid);
    const meta = await resolveQidMeta(vault, qid, metaCache, wdCache);
    if (!meta.label) continue;
    const targetSlug = lookup.slugByQid.get(qid);
    const slug = targetSlug && targetSlug !== selfSlug ? targetSlug : undefined;
    items.push({
      name: meta.label,
      qid,
      ...(slug ? { slug } : {}),
      ...(!slug && meta.enwiki ? { wikipediaUrl: enWikiUrl(meta.enwiki) } : {}),
    });
  }
  return items;
}

async function buildEntityRelations(
  vault: Vault | null,
  wd: WikidataSummary | undefined,
  selfSlug: string,
  lookup: EntityGraphLookup,
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<EntityRecord["relations"]> {
  if (!vault || !wd) return undefined;
  const groups: NonNullable<EntityRecord["relations"]> = [];
  for (const [label, rawQids] of collectRelationSpecs(wd)) {
    const items = await buildRelationGroupItems(
      vault,
      rawQids,
      selfSlug,
      lookup,
      metaCache,
      wdCache,
    );
    if (items.length > 0) groups.push({ label, items });
  }
  return groups.length > 0 ? groups : undefined;
}

function resolveSectionLinkSlug(
  targetTitle: string,
  vault: Vault | null,
  lookup: EntityGraphLookup,
): string | undefined {
  const direct = lookup.slugByTitleLower.get(targetTitle.toLowerCase());
  if (direct || !vault) return direct;
  const qid = vault.qidForSitelink("enwiki", targetTitle);
  return qid ? lookup.slugByQid.get(qid) : undefined;
}

function buildSectionLinks(
  section: WikipediaSection,
  selfSlug: string,
  vault: Vault | null,
  lookup: EntityGraphLookup,
): NonNullable<NonNullable<EntityRecord["sections"]>[number]["links"]> | undefined {
  const internal: NonNullable<NonNullable<EntityRecord["sections"]>[number]["links"]> = [];
  const external: NonNullable<NonNullable<EntityRecord["sections"]>[number]["links"]> = [];
  const seen = new Set<string>();

  for (const link of (section.paragraphLinks ?? []).flat()) {
    const key = link.targetTitle.toLowerCase();
    const label = link.text.trim();
    if (seen.has(key) || label.length < 2) continue;
    seen.add(key);
    const targetSlug = resolveSectionLinkSlug(link.targetTitle, vault, lookup);
    if (targetSlug === selfSlug) continue;
    if (targetSlug) {
      internal.push({ text: label, targetSlug });
    } else {
      external.push({ text: label, wikipediaUrl: enWikiUrl(link.targetTitle) });
    }
  }
  const merged = [...internal, ...external].slice(0, MAX_SECTION_LINKS);
  return merged.length > 0 ? merged : undefined;
}

function buildEntitySections(
  article: ParsedWikipediaArticle | undefined,
  selfSlug: string,
  vault: Vault | null,
  lookup: EntityGraphLookup,
): EntityRecord["sections"] {
  if (!article || article.sections.length === 0) return undefined;
  const sections: NonNullable<EntityRecord["sections"]> = [];
  for (const sec of article.sections) {
    if (sections.length >= MAX_ENTITY_SECTIONS) break;
    const paragraphs = sec.paragraphs.filter((p) => p.trim().length >= 30).slice(0, 3);
    if (paragraphs.length === 0) continue;
    const facet = classifySectionFacet(sec.heading);
    const links = buildSectionLinks(sec, selfSlug, vault, lookup);
    sections.push({
      heading: sec.heading,
      ...(facet ? { facet } : {}),
      paragraphs,
      ...(links ? { links } : {}),
    });
  }
  return sections.length > 0 ? sections : undefined;
}

function normalizeWikiPageTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/_/g, " ")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titleEditDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0] ?? 0;
    dp[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = dp[j] ?? 0;
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j] ?? 0, dp[j - 1] ?? 0);
      prev = temp;
    }
  }
  return dp[b.length] ?? 99;
}

function isWikiquoteTitleMatch(requested: string, resolved: string): boolean {
  const a = normalizeWikiPageTitle(requested);
  const b = normalizeWikiPageTitle(resolved);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a) || titleEditDistance(a, b) <= 2) return true;
  const tokensA = a.split(" ").filter((t) => t.length >= 4 && !TITLE_STOP_WORDS.has(t));
  const tokensB = new Set(b.split(" ").filter((t) => t.length >= 4 && !TITLE_STOP_WORDS.has(t)));
  return tokensA.some((t) => tokensB.has(t));
}

function isCleanPrimaryQuoteText(text: string): boolean {
  return (
    text.length >= 20 &&
    !/^[a-z]/.test(text) &&
    !/\.{2,}|…|\.\s+\.\s+\./.test(text) &&
    !SPEECH_STUTTER_RE.test(text) &&
    !LEADING_TRANS_TAG_RE.test(text) &&
    !THIRD_PERSON_QUOTE_RE.test(text) &&
    !TRANSLATOR_INTRO_RE.test(text) &&
    CLEAN_QUOTE_END_RE.test(text)
  );
}

function matchesPolityTopic(text: string, spec: GraphSeedSpec, wd: WikidataSummary): boolean {
  const rawName = normalizeWikiPageTitle(wd.label ?? spec.name);
  const tokens = rawName
    .split(" ")
    .filter((t) => t.length >= 4 && !TITLE_STOP_WORDS.has(t))
    .map((t) => t.slice(0, Math.min(5, t.length)));
  if (tokens.length === 0) return true;
  const lower = text.toLowerCase();
  return tokens.some((stem) => lower.includes(stem));
}

function isAppropriateNonPersonQuote(
  text: string,
  spec: GraphSeedSpec,
  wd: WikidataSummary,
): boolean {
  if (spec.kind !== "polity" && spec.kind !== "artifact" && spec.kind !== "place") return true;
  if (SCRIPT_DIALOGUE_RE.test(text) || MODERN_POLITY_NOISE_RE.test(text)) return false;
  const endYear = toValidYear(wd.deathOrEnd?.year) ?? spec.focalYear;
  if (endYear < 1945 && MODERN_YEAR_OR_CENTURY_RE.test(text)) return false;
  if (endYear < 0 && ANCIENT_ANACHRONISM_RE.test(text)) return false;
  if (spec.kind !== "polity" || wd.deathOrEnd?.year !== undefined) return true;
  if (MODERN_YEAR_OR_CENTURY_RE.test(text)) return false;
  if (spec.slug !== "united-states" && /\bUnited States of America\b/i.test(text)) return false;
  return matchesPolityTopic(text, spec, wd);
}

function isAppropriateEntityQuote(
  text: string,
  spec: GraphSeedSpec | undefined,
  wd: WikidataSummary,
): boolean {
  if (!isCleanPrimaryQuoteText(text)) return false;
  if (!spec || spec.kind === "person") return true;
  return isAppropriateNonPersonQuote(text, spec, wd);
}

interface PrimaryQuoteResult {
  quote?: EntityRecord["primaryQuote"];
  citation?: SourceCitation;
}

async function resolveWikisourceQuote(
  vault: Vault,
  wd: WikidataSummary,
  spec?: GraphSeedSpec,
): Promise<PrimaryQuoteResult> {
  if (!wd.wikisourceTitle) return {};
  const hit = await vault.get("wikisource", wd.wikisourceTitle);
  if (hit.status !== "hit") return {};
  const parsed = parseWikisourceBundle(hit.bytes);
  const text = parsed.excerpt.trim();
  if (!isAppropriateEntityQuote(text, spec, wd)) return {};
  return {
    quote: { text, sourceTitle: parsed.title, sourceUrl: parsed.url, archive: "wikisource" },
    citation: {
      id: `ws-${wd.qid}`,
      source: "wikisource",
      title: `Wikisource — ${parsed.title} (rev ${parsed.revision})`,
      url: parsed.url,
      license: "CC-BY-SA-4.0",
      pdBasis: "cc-by-sa",
    },
  };
}

async function resolveWikiquoteEntry(
  vault: Vault,
  wd: WikidataSummary,
  spec?: GraphSeedSpec,
): Promise<PrimaryQuoteResult> {
  if (!wd.wikiquoteTitle) return {};
  const hit = await vault.get("wikiquote", wd.wikiquoteTitle);
  if (hit.status !== "hit") return {};
  const parsed = parseWikiquoteBundle(hit.bytes);
  if (!isWikiquoteTitleMatch(wd.wikiquoteTitle, parsed.title)) return {};
  const text = parsed.quotes
    .map((q) => q.trim())
    .find((q) => isAppropriateEntityQuote(q, spec, wd));
  if (!text) return {};
  return {
    quote: { text, sourceTitle: parsed.title, sourceUrl: parsed.url, archive: "wikiquote" },
    citation: {
      id: `wq-${wd.qid}`,
      source: "wikiquote",
      title: `Wikiquote — ${parsed.title} (rev ${parsed.revision})`,
      url: parsed.url,
      license: "CC-BY-SA-4.0",
      pdBasis: "cc-by-sa",
    },
  };
}

async function resolveEntityPrimaryQuote(
  vault: Vault | null,
  wd: WikidataSummary | undefined,
  spec?: GraphSeedSpec,
): Promise<PrimaryQuoteResult> {
  if (!vault || !wd) return {};
  const ws = await resolveWikisourceQuote(vault, wd, spec);
  if (ws.quote) return ws;
  return resolveWikiquoteEntry(vault, wd, spec);
}

function buildEntityCardFacts(card: EntityCard): { label: string; value: string }[] {
  if (card.museumMeta) {
    return [
      { label: "Repository", value: card.museumMeta.repository },
      ...(card.museumMeta.medium ? [{ label: "Medium", value: card.museumMeta.medium }] : []),
      { label: "Accession", value: card.museumMeta.accessionOrId },
    ];
  }
  return [
    { label: "Era", value: card.dateLabel },
    { label: "Theme", value: FACET_LABELS[card.facet] },
  ];
}

function registerSeedAliases(
  seed: GraphSeedSpec,
  byQid: Map<Qid, GraphSeedSpec>,
  byNameLower: Map<string, GraphSeedSpec>,
): void {
  if (seed.qid && !byQid.has(seed.qid)) byQid.set(seed.qid, seed);
  byNameLower.set(seed.name.toLowerCase(), seed);
  if (seed.wpTitle) byNameLower.set(seed.wpTitle.toLowerCase(), seed);
  for (const alias of seed.aliases ?? []) byNameLower.set(alias.toLowerCase(), seed);
}

function addDossierLinkIfMissing(seed: GraphSeedSpec, slug: string, roleInStory: string): void {
  if (seed.dossierLinks.some((l) => l.slug === slug)) return;
  seed.dossierLinks = [...seed.dossierLinks, { slug, roleInStory }];
}

interface SeedRegistry {
  seeds: GraphSeedSpec[];
  usedSlugs: Set<string>;
  bySlug: Map<string, GraphSeedSpec>;
  byQid: Map<Qid, GraphSeedSpec>;
  byNameLower: Map<string, GraphSeedSpec>;
}

function registerSeed(reg: SeedRegistry, seed: GraphSeedSpec): void {
  reg.seeds.push(seed);
  reg.bySlug.set(seed.slug, seed);
  registerSeedAliases(seed, reg.byQid, reg.byNameLower);
}

function createCardSeed(
  dossier: Dossier,
  card: EntityCard,
  qid: Qid | undefined,
  usedSlugs: Set<string>,
): GraphSeedSpec {
  const slug = slugifyUnique(card.name, usedSlugs, "entity");
  const region = card.coords ? classifyRegionFromCoords(card.coords) : card.region;
  return {
    slug,
    ...(qid ? { qid } : {}),
    wpTitle: card.name,
    kind: card.kind,
    name: card.name,
    subtitle: card.subtitle,
    dateLabel: card.dateLabel,
    focalYear: dossier.focalYear,
    region,
    ...(card.coords ? { coords: card.coords } : {}),
    shortBlurb: card.shortBlurb,
    fallbackParagraphs: [card.longBlurb],
    ...(card.media ? { fallbackMedia: card.media } : {}),
    facts: buildEntityCardFacts(card),
    dossierLinks: [{ slug: dossier.slug, roleInStory: card.shortBlurb }],
    relatedSlugs: [],
  };
}

function promoteOneEntityCard(
  dossier: Dossier,
  card: EntityCard,
  vault: Vault | null,
  reg: SeedRegistry,
): void {
  const qid = card.qid ?? (vault ? vault.qidForSitelink("enwiki", card.name) : undefined);
  const existing =
    (card.entitySlug ? reg.bySlug.get(card.entitySlug) : undefined) ??
    (qid ? reg.byQid.get(qid) : undefined) ??
    reg.byNameLower.get(card.name.toLowerCase());
  if (existing) {
    addDossierLinkIfMissing(existing, dossier.slug, card.shortBlurb);
    return;
  }
  registerSeed(reg, createCardSeed(dossier, card, qid, reg.usedSlugs));
}

function promoteUnlinkedEntityCards(
  dossiers: readonly Dossier[],
  vault: Vault | null,
  reg: SeedRegistry,
): void {
  for (const dossier of dossiers) {
    for (const card of dossier.entities) {
      promoteOneEntityCard(dossier, card, vault, reg);
    }
  }
}

interface PersonNodeSeedInput {
  name: string;
  role: string;
  dateLabel: string;
  focalYear: Year;
  region: WorldRegion;
  qid?: Qid | undefined;
  blurb: string;
  portrait?: MediaAsset | undefined;
}

function createPersonSeed(
  dossier: Dossier,
  node: PersonNodeSeedInput,
  qid: Qid,
  wd: WikidataSummary,
  usedSlugs: Set<string>,
): GraphSeedSpec {
  const slug = slugifyUnique(wd.label ?? node.name, usedSlugs, "entity");
  const region = wd.coords ? classifyRegionFromCoords(wd.coords) : node.region;
  const roleInStory = `${node.role} — ${node.blurb.slice(0, 120)}`;
  return {
    slug,
    qid,
    ...(wd.sitelinks.enwiki ? { wpTitle: wd.sitelinks.enwiki } : {}),
    kind: wd.kind,
    name: node.name,
    subtitle: node.role,
    dateLabel: node.dateLabel,
    focalYear: node.focalYear,
    region,
    ...(wd.coords ? { coords: wd.coords } : {}),
    shortBlurb: node.blurb,
    fallbackParagraphs: [node.blurb],
    ...(node.portrait ? { fallbackMedia: node.portrait } : {}),
    facts: [{ label: "Role", value: node.role }],
    dossierLinks: [{ slug: dossier.slug, roleInStory }],
    relatedSlugs: [],
  };
}

async function promoteOnePersonNode(
  dossier: Dossier,
  node: PersonNodeSeedInput,
  vault: Vault,
  reg: SeedRegistry,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<void> {
  const roleInStory = `${node.role} — ${node.blurb.slice(0, 120)}`;
  const matched =
    (node.qid ? reg.byQid.get(node.qid) : undefined) ??
    reg.byNameLower.get(node.name.toLowerCase());
  if (matched) {
    addDossierLinkIfMissing(matched, dossier.slug, roleInStory);
    return;
  }
  const qid = node.qid ?? vault.qidForSitelink("enwiki", node.name);
  if (!qid || reg.byQid.has(qid)) return;
  const wd = await hydrateFromWikidata(vault, qid, wdCache);
  if (!wd) return;
  registerSeed(reg, createPersonSeed(dossier, node, qid, wd, reg.usedSlugs));
}

async function promotePersonNodesFromVault(
  dossiers: readonly Dossier[],
  vault: Vault,
  reg: SeedRegistry,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<void> {
  for (const dossier of dossiers) {
    for (const r of dossier.dynastyTree) {
      await promoteOnePersonNode(
        dossier,
        {
          name: r.name,
          role: r.role,
          dateLabel: r.reignLabel,
          focalYear: toValidYear(r.startYear) ?? dossier.focalYear,
          region: dossier.region,
          qid: r.qid,
          blurb: r.blurb,
          portrait: r.portrait,
        },
        vault,
        reg,
        wdCache,
      );
    }
    for (const c of dossier.contemporaries) {
      await promoteOnePersonNode(
        dossier,
        {
          name: c.name,
          role: c.role,
          dateLabel: formatYearSpan(c.birthYear, c.deathYear),
          focalYear: toValidYear(Math.round((c.birthYear + c.deathYear) / 2)) ?? dossier.focalYear,
          region: c.region,
          qid: c.qid,
          blurb: c.blurb,
          portrait: c.portrait,
        },
        vault,
        reg,
        wdCache,
      );
    }
  }
}

interface VaultCandidate {
  qid: Qid;
  title: string;
  wd: WikidataSummary;
  kind: EntityRecordKind;
  focalYear: Year;
  region: WorldRegion;
  score: number;
}

function collectSeedReferencedQids(
  seeds: readonly GraphSeedSpec[],
  wdCache: ReadonlyMap<Qid, WikidataSummary | null>,
): Set<Qid> {
  const refs = new Set<Qid>();
  for (const seed of seeds) {
    if (!seed.qid) continue;
    const wd = wdCache.get(seed.qid);
    if (!wd) continue;
    for (const [, qids] of collectRelationSpecs(wd)) {
      for (const q of qids) refs.add(q);
    }
  }
  return refs;
}

function deriveVaultDateLabel(wd: WikidataSummary, focalYear: Year): string {
  const start = toValidYear(wd.birthOrStart?.year);
  const end = toValidYear(wd.deathOrEnd?.year);
  if (start !== undefined && end !== undefined && start !== end) {
    return formatYearSpan(start, end);
  }
  if (start !== undefined) return `from ${formatYear(start)}`;
  return formatYear(focalYear);
}

function findBestDossierLink(
  dossiers: readonly Dossier[],
  name: string,
  region: WorldRegion,
  focalYear: Year,
  coords: Coords | undefined,
  kind: EntityRecordKind,
  dateLabel: string,
): { slug: string; roleInStory: string } {
  const lower = name.toLowerCase();
  const direct = dossiers.find(
    (d) =>
      d.title.toLowerCase().includes(lower) ||
      d.subtitle.toLowerCase().includes(lower) ||
      d.entities.some((e) => e.name.toLowerCase() === lower),
  );
  if (direct) {
    return {
      slug: direct.slug,
      roleInStory: `Key ${kind} (${dateLabel}) connected to ${direct.title}`,
    };
  }

  let best = dossiers[0];
  let bestPenalty = Number.POSITIVE_INFINITY;
  for (const d of dossiers) {
    const regionPenalty = d.region === region ? 0 : 1200;
    const inSpan = focalYear >= d.yearSpan[0] && focalYear <= d.yearSpan[1];
    const timePenalty = inSpan ? 0 : Math.abs(focalYear - d.focalYear);
    const geoPenalty = coords ? Math.min(800, haversineKm(coords, d.coords) / 10) : 0;
    const total = regionPenalty + timePenalty + geoPenalty;
    if (total < bestPenalty) {
      bestPenalty = total;
      best = d;
    }
  }
  const chosen = best;
  if (!chosen) return { slug: "year-1543", roleInStory: `Historical ${kind} (${dateLabel})` };
  const inSpan = focalYear >= chosen.yearSpan[0] && focalYear <= chosen.yearSpan[1];
  const roleInStory = inSpan
    ? `Contemporaneous ${kind} (${dateLabel}) in ${REGION_LABELS[region]}`
    : `Historical ${kind} (${dateLabel}) linked to ${chosen.eraLabel}`;
  return { slug: chosen.slug, roleInStory };
}

function pickBalancedCandidates(
  candidates: readonly VaultCandidate[],
  limit: number,
): VaultCandidate[] {
  const byRegion = new Map<WorldRegion, VaultCandidate[]>();
  for (const r of WORLD_REGIONS) byRegion.set(r, []);
  for (const c of candidates) byRegion.get(c.region)?.push(c);
  for (const list of byRegion.values()) list.sort((a, b) => b.score - a.score);

  const selected: VaultCandidate[] = [];
  const cursors = new Map<WorldRegion, number>(WORLD_REGIONS.map((r) => [r, 0]));
  let progressed = true;
  while (selected.length < limit && progressed) {
    progressed = false;
    for (const region of WORLD_REGIONS) {
      if (selected.length >= limit) break;
      const list = byRegion.get(region) ?? [];
      const idx = cursors.get(region) ?? 0;
      const next = list[idx];
      if (!next) continue;
      cursors.set(region, idx + 1);
      selected.push(next);
      progressed = true;
    }
  }
  return selected;
}

function isCandidateDisqualified(
  wd: WikidataSummary,
  qid: Qid,
  kind: EntityRecordKind,
  focalYear: Year,
  referencedQids: ReadonlySet<Qid>,
): boolean {
  const desc = wd.description;
  if (desc && (JUNK_DESC_RE.test(desc) || NOISY_ENTITY_DESC_RE.test(desc))) return true;
  if (focalYear > 1945 && desc && MODERN_STATE_DESC_RE.test(desc)) return true;
  const notableHistorical =
    wd.sitelinkCount >= 45 &&
    (kind === "person" || kind === "event" || kind === "work") &&
    focalYear <= 1945;
  return kind !== "polity" && !referencedQids.has(qid) && !notableHistorical;
}

function scoreCandidateProminence(
  wd: WikidataSummary,
  kind: EntityRecordKind,
  isReferenced: boolean,
): number {
  let score = wd.sitelinkCount;
  if (kind === "polity") score += 180;
  if (isReferenced) score += 120;
  if (wd.coords) score += 40;
  if (wd.imageFileTitle) score += 30;
  return score;
}

async function scoreVaultCandidate(
  vault: Vault,
  row: { qid: Qid; title: string },
  referencedQids: ReadonlySet<Qid>,
  wdCache: Map<Qid, WikidataSummary | null>,
  published: boolean,
): Promise<VaultCandidate | undefined> {
  if (!published && JUNK_TITLE_RE.test(row.title)) return undefined;
  const wd = await hydrateFromWikidata(vault, row.qid, wdCache);
  if (!wd) return undefined;
  const focalYear = toValidYear(
    wd.pointInTime?.year ?? wd.birthOrStart?.year ?? wd.deathOrEnd?.year,
  );
  if (focalYear === undefined) return undefined;
  const kind = refineEntityKind(wd, row.title);
  if (!published && isCandidateDisqualified(wd, row.qid, kind, focalYear, referencedQids))
    return undefined;
  const region =
    (wd.coords ? classifyRegionFromCoords(wd.coords) : undefined) ??
    inferRegionFromText(`${row.title} ${wd.description ?? ""}`) ??
    "europe";
  const score = scoreCandidateProminence(wd, kind, referencedQids.has(row.qid));
  return { qid: row.qid, title: row.title, wd, kind, focalYear, region, score };
}

function formatVaultSubtitle(
  wd: WikidataSummary,
  kind: EntityRecordKind,
  region: WorldRegion,
): string {
  const desc = wd.description?.trim();
  if (desc && desc.length >= 6) {
    return `${desc.slice(0, 1).toUpperCase()}${desc.slice(1)}`;
  }
  return `${kind.slice(0, 1).toUpperCase()}${kind.slice(1)} · ${REGION_LABELS[region]}`;
}

async function materializeVaultCandidate(
  vault: Vault,
  c: VaultCandidate,
  dossiers: readonly Dossier[],
  usedSlugs: Set<string>,
  publishedSlug?: string,
): Promise<GraphSeedSpec | undefined> {
  const wpHit = await vault.get("wikipedia", `en:${c.title}`);
  if (wpHit.status !== "hit") return undefined;
  const wp = parseWikipediaBundle(wpHit.bytes, "en");
  const leadText = wp.leadParagraphs.map((p) => p.text).join(" ");
  if (leadText.length < 150 || wp.leadSummary.length < 40) return undefined;

  const name = c.wd.label?.trim() || c.title;
  const slug = publishedSlug ?? slugifyUnique(name, usedSlugs, "entity");
  usedSlugs.add(slug);
  const dateLabel = deriveVaultDateLabel(c.wd, c.focalYear);
  const shortBlurb = trimCleanSentences(wp.leadSummary, 200);
  const subtitle = formatVaultSubtitle(c.wd, c.kind, c.region);
  const link = findBestDossierLink(
    dossiers,
    name,
    c.region,
    c.focalYear,
    c.wd.coords,
    c.kind,
    dateLabel,
  );
  return {
    slug,
    qid: c.qid,
    wpTitle: c.title,
    kind: c.kind,
    name,
    subtitle,
    dateLabel,
    focalYear: c.focalYear,
    region: c.region,
    ...(c.wd.coords ? { coords: c.wd.coords } : {}),
    shortBlurb,
    fallbackParagraphs: wp.leadParagraphs.slice(0, 2).map((p) => p.text),
    facts: [{ label: "Period", value: dateLabel }],
    dossierLinks: [link],
    relatedSlugs: [],
  };
}

/** The vault's candidates, with the ones that already have a live page set apart under its slug. */
async function collectVaultCandidates(
  vault: Vault,
  reg: SeedRegistry,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<{ live: Map<string, VaultCandidate>; others: VaultCandidate[] }> {
  const published = publishedEntities();
  const referencedQids = collectSeedReferencedQids(reg.seeds, wdCache);
  const live = new Map<string, VaultCandidate>();
  const others: VaultCandidate[] = [];
  for (const row of vault.listPinnedEnWikiPairs()) {
    if (reg.byQid.has(row.qid) || reg.byNameLower.has(row.title.toLowerCase())) continue;
    const slug = published.get(row.qid);
    const keep = slug !== undefined && !reg.usedSlugs.has(slug);
    const scored = await scoreVaultCandidate(vault, row, referencedQids, wdCache, keep);
    if (!scored) continue;
    if (keep) live.set(slug, scored);
    else others.push(scored);
  }
  return { live, others };
}

async function promoteTopVaultEntities(
  vault: Vault,
  dossiers: readonly Dossier[],
  reg: SeedRegistry,
  wdCache: Map<Qid, WikidataSummary | null>,
  targetTotalEntities = DEFAULT_TARGET_TOTAL_ENTITIES,
): Promise<void> {
  for (const seed of reg.seeds) {
    if (seed.qid) await hydrateFromWikidata(vault, seed.qid, wdCache);
  }
  const { live, others } = await collectVaultCandidates(vault, reg, wdCache);

  // A page readers can already link to outranks any newcomer, and keeps its address: otherwise each
  // harvest into the vault would push live pages out from under the total.
  for (const [slug, candidate] of live) {
    const spec = await materializeVaultCandidate(vault, candidate, dossiers, reg.usedSlugs, slug);
    if (spec) registerSeed(reg, spec);
  }

  const budget = Math.max(0, targetTotalEntities - reg.seeds.length);
  const ordered = pickBalancedCandidates(others, Math.min(others.length, budget + 80));
  let added = 0;
  for (const c of ordered) {
    if (added >= budget) break;
    const created = await materializeVaultCandidate(vault, c, dossiers, reg.usedSlugs);
    if (!created) continue;
    registerSeed(reg, created);
    added += 1;
  }
}

function indexSeedLookup(
  spec: GraphSeedSpec,
  qid: Qid | undefined,
  enwiki: string | undefined,
  lookup: EntityGraphLookup,
): void {
  if (qid) {
    if (!spec.qid) spec.qid = qid;
    if (!lookup.slugByQid.has(qid)) lookup.slugByQid.set(qid, spec.slug);
  }
  if (enwiki) lookup.slugByTitleLower.set(enwiki.toLowerCase(), spec.slug);
  if (spec.wpTitle) lookup.slugByTitleLower.set(spec.wpTitle.toLowerCase(), spec.slug);
  lookup.slugByTitleLower.set(spec.name.toLowerCase(), spec.slug);
  for (const alias of spec.aliases ?? []) {
    lookup.slugByTitleLower.set(alias.toLowerCase(), spec.slug);
  }
}

async function buildEntityGraphLookup(
  seeds: readonly GraphSeedSpec[],
  vault: Vault | null,
  wdCache: Map<Qid, WikidataSummary | null>,
): Promise<EntityGraphLookup> {
  const lookup: EntityGraphLookup = {
    slugByQid: new Map<Qid, string>(),
    slugByTitleLower: new Map<string, string>(),
  };
  for (const spec of seeds) {
    const qid =
      spec.qid ??
      (vault && spec.wpTitle ? vault.qidForSitelink("enwiki", spec.wpTitle) : undefined);
    const wd = await hydrateFromWikidata(vault, qid, wdCache);
    indexSeedLookup(spec, qid, wd?.sitelinks.enwiki, lookup);
  }
  return lookup;
}

function assembleDossierLinks(
  spec: GraphSeedSpec,
  dossierBySlug: ReadonlyMap<string, Dossier>,
): EntityRecord["dossierLinks"] {
  return spec.dossierLinks.map((link) => {
    const d = dossierBySlug.get(link.slug);
    return {
      slug: link.slug,
      title: d?.title ?? link.slug,
      eraLabel: d?.eraLabel ?? String(spec.focalYear),
      roleInStory: link.roleInStory,
    };
  });
}

async function loadEntityWikiSources(
  vault: Vault | null,
  spec: GraphSeedSpec,
  wd: WikidataSummary | undefined,
  maxMultilingualPerspectives?: number,
): Promise<{
  enWiki: Awaited<ReturnType<typeof extractEnWikiArticle>>;
  multi: Awaited<ReturnType<typeof extractMultilingualLeads>>;
}> {
  if (!vault) return { enWiki: {}, multi: { perspectives: [], sources: [] } };
  const enWiki = await extractEnWikiArticle(vault, wd?.sitelinks.enwiki, spec.wpTitle);
  const multi = wd
    ? await extractMultilingualLeads(vault, wd, maxMultilingualPerspectives)
    : { perspectives: [], sources: [] };
  return { enWiki, multi };
}

async function resolveOneEntity(
  vault: Vault | null,
  mediaFn: ReturnType<typeof makeMediaHelper>,
  spec: GraphSeedSpec,
  dossierBySlug: Map<string, Dossier>,
  lookup: EntityGraphLookup,
  metaCache: Map<Qid, QidMeta>,
  wdCache: Map<Qid, WikidataSummary | null>,
  maxMultilingualPerspectives?: number,
): Promise<EntityRecord> {
  const sources: SourceCitation[] = [COMMON_SOURCES.wdSpine];
  const qid = spec.qid;
  const wd = await hydrateFromWikidata(vault, qid, wdCache);
  const nativeLabel = pickNativeLabel(spec, wd);
  const coords = spec.coords ?? wd?.coords;

  const { enWiki, multi } = await loadEntityWikiSources(
    vault,
    spec,
    wd,
    maxMultilingualPerspectives,
  );
  if (enWiki.citation) sources.push(enWiki.citation);
  sources.push(...multi.sources);

  const media = await resolveEntityMedia(mediaFn, spec, wd);
  const leadParas = enWiki.article?.leadParagraphs.slice(0, 2).map((p) => p.text) ?? [];
  const paragraphs = leadParas.length > 0 ? leadParas : [...spec.fallbackParagraphs];
  const sections = buildEntitySections(enWiki.article, spec.slug, vault, lookup);
  const relations = await buildEntityRelations(vault, wd, spec.slug, lookup, metaCache, wdCache);
  const quoteRes = await resolveEntityPrimaryQuote(vault, wd, spec);
  if (quoteRes.citation) sources.push(quoteRes.citation);
  const facts = await buildDeepFacts(vault, wd, spec.facts, metaCache, wdCache);
  const dossierLinks = assembleDossierLinks(spec, dossierBySlug);

  return {
    schemaVersion: 1,
    slug: spec.slug,
    ...(qid !== undefined ? { qid } : {}),
    kind: spec.kind,
    name: spec.name,
    ...(nativeLabel !== undefined ? { nativeLabel } : {}),
    subtitle: spec.subtitle,
    dateLabel: spec.dateLabel,
    focalYear: spec.focalYear,
    region: spec.region,
    ...(coords !== undefined ? { coords } : {}),
    shortBlurb: spec.shortBlurb,
    ...(media !== undefined ? { media } : {}),
    paragraphs,
    ...(sections !== undefined ? { sections } : {}),
    ...(relations !== undefined ? { relations } : {}),
    ...(quoteRes.quote !== undefined ? { primaryQuote: quoteRes.quote } : {}),
    facts,
    multilingual: multi.perspectives,
    dossierLinks,
    relatedEntities: [],
    ...(enWiki.article?.url !== undefined ? { wikipediaUrl: enWiki.article.url } : {}),
    sources,
  };
}

function collectDiscoveredRelatedSlugs(
  record: EntityRecord,
  seed: GraphSeedSpec | undefined,
  peersByDossier: ReadonlyMap<string, readonly string[]>,
): string[] {
  const relSlugs = (record.relations ?? []).flatMap((g) =>
    g.items.flatMap((item) => (item.slug ? [item.slug] : [])),
  );
  const secSlugs = (record.sections ?? []).flatMap((s) =>
    (s.links ?? []).flatMap((link) => (link.targetSlug ? [link.targetSlug] : [])),
  );
  const primaryDossier = record.dossierLinks[0]?.slug;
  const peerSlugs = primaryDossier ? (peersByDossier.get(primaryDossier) ?? []) : [];
  return [...(seed?.relatedSlugs ?? []), ...relSlugs, ...secSlugs, ...peerSlugs];
}

function attachRelatedEntities(
  records: EntityRecord[],
  seedBySlug: ReadonlyMap<string, GraphSeedSpec>,
): void {
  const bySlug = new Map(records.map((r) => [r.slug, r]));
  const peersByDossier = new Map<string, string[]>();
  for (const r of records) {
    for (const link of r.dossierLinks) {
      const list = peersByDossier.get(link.slug) ?? [];
      list.push(r.slug);
      peersByDossier.set(link.slug, list);
    }
  }

  for (const record of records) {
    const seen = new Set<string>([record.slug]);
    const related: EntityRecord["relatedEntities"] = [];
    const candidates = collectDiscoveredRelatedSlugs(
      record,
      seedBySlug.get(record.slug),
      peersByDossier,
    );
    for (const slug of candidates) {
      if (related.length >= MAX_RELATED_ENTITIES || seen.has(slug)) continue;
      const target = bySlug.get(slug);
      if (!target) continue;
      seen.add(slug);
      related.push({
        slug: target.slug,
        name: target.name,
        subtitle: target.subtitle,
        kind: target.kind,
      });
    }
    record.relatedEntities = related;
  }
}

function pushGalleryCandidate(
  gallery: MediaAsset[],
  seenUrls: Set<string>,
  asset: MediaAsset | undefined,
): void {
  if (!asset || gallery.length >= 3 || seenUrls.has(asset.url)) return;
  seenUrls.add(asset.url);
  gallery.push(asset);
}

function collectGalleryForRecord(
  record: EntityRecord,
  mediaBySlug: ReadonlyMap<string, MediaAsset>,
  dossierMedia: ReadonlyMap<string, readonly MediaAsset[]>,
): MediaAsset[] {
  const seenUrls = new Set<string>(record.media ? [record.media.url] : []);
  const gallery: MediaAsset[] = [];
  for (const rel of record.relatedEntities) {
    pushGalleryCandidate(gallery, seenUrls, mediaBySlug.get(rel.slug));
  }
  for (const link of record.dossierLinks) {
    for (const asset of dossierMedia.get(link.slug) ?? []) {
      pushGalleryCandidate(gallery, seenUrls, asset);
    }
  }
  return gallery;
}

function attachEntityGalleries(records: EntityRecord[], dossiers: readonly Dossier[]): void {
  const mediaBySlug = new Map(
    records.flatMap((r) => (r.media ? [[r.slug, r.media] as const] : [])),
  );
  const dossierMedia = new Map<string, MediaAsset[]>();
  for (const d of dossiers) {
    const sorted = [...d.entities].sort(
      (a, b) => Number(Boolean(b.museumMeta)) - Number(Boolean(a.museumMeta)),
    );
    const list = sorted.flatMap((c) => (c.media ? [c.media] : []));
    if (list.length > 0) dossierMedia.set(d.slug, list);
  }
  for (const record of records) {
    const gallery = collectGalleryForRecord(record, mediaBySlug, dossierMedia);
    if (gallery.length > 0) record.gallery = gallery;
  }
}

interface LinkableNode {
  name: string;
  qid?: Qid | undefined;
  entitySlug?: string | undefined;
}

function buildEntityMatchers(summaries: readonly EntitySummary[]) {
  const bySlug = new Map(summaries.map((s) => [s.slug, s]));
  const byNameLower = new Map<string, EntitySummary>();
  for (const s of summaries) {
    byNameLower.set(s.name.toLowerCase(), s);
    for (const alias of s.aliases ?? []) byNameLower.set(alias.toLowerCase(), s);
  }
  const byQid = new Map(summaries.filter((s) => s.qid).map((s) => [s.qid, s]));

  return (node: LinkableNode): EntitySummary | undefined => {
    if (node.entitySlug) {
      const sHit = bySlug.get(node.entitySlug);
      if (sHit) return sHit;
    }
    if (node.qid) {
      const qHit = byQid.get(node.qid);
      if (qHit) return qHit;
    }
    const lower = node.name.toLowerCase();
    const direct = byNameLower.get(lower);
    if (direct) return direct;
    return summaries.find((s) => s.name.length >= 4 && lower.includes(s.name.toLowerCase()));
  };
}

function linkNodeList(
  nodes: LinkableNode[],
  match: (n: LinkableNode) => EntitySummary | undefined,
  doorSet: Map<string, EntitySummary>,
): void {
  for (const node of nodes) {
    const hit = match(node);
    if (!hit) continue;
    node.entitySlug = hit.slug;
    if (hit.qid) node.qid = hit.qid;
    doorSet.set(hit.slug, hit);
  }
}

function hasBoundaryMatch(text: string, term: string): boolean {
  if (term.length < 5) return false;
  let pos = 0;
  while (pos < text.length) {
    const idx = text.indexOf(term, pos);
    if (idx < 0) return false;
    const before = text[idx - 1];
    const after = text[idx + term.length];
    const leftOk = before === undefined || !WORD_CHAR_RE.test(before);
    const rightOk = after === undefined || !WORD_CHAR_RE.test(after);
    if (leftOk && rightOk) return true;
    pos = idx + 1;
  }
  return false;
}

function addIntroMatchedDoors(
  dossier: Dossier,
  summaries: readonly EntitySummary[],
  doorSet: Map<string, EntitySummary>,
): void {
  const introText = [
    dossier.historianIntro.headline,
    ...dossier.historianIntro.paragraphs,
    ...dossier.historianIntro.watchFor,
  ].join("\n");
  for (const summary of summaries) {
    if (doorSet.size >= MAX_DOSSIER_PEEK_DOORS) break;
    if (doorSet.has(summary.slug)) continue;
    const terms = [summary.name, ...(summary.aliases ?? [])];
    if (terms.some((term) => hasBoundaryMatch(introText, term))) {
      doorSet.set(summary.slug, summary);
    }
  }
}

export function syncIntroPeekDoors(dossiers: Dossier[], summaries: readonly EntitySummary[]): void {
  for (const dossier of dossiers) {
    const doorSet = new Map<string, EntitySummary>(
      (dossier.peekDoors ?? []).map((d) => [d.slug, d]),
    );
    addIntroMatchedDoors(dossier, summaries, doorSet);
    dossier.peekDoors = [...doorSet.values()];
  }
}

function wireDossierEntityLinks(
  dossiers: Dossier[],
  summaries: readonly EntitySummary[],
  seedBySlug: ReadonlyMap<string, GraphSeedSpec>,
): void {
  const match = buildEntityMatchers(summaries);
  for (const dossier of dossiers) {
    const doorSet = new Map<string, EntitySummary>();
    linkNodeList(dossier.dynastyTree, match, doorSet);
    linkNodeList(dossier.contemporaries, match, doorSet);
    linkNodeList(dossier.entities, match, doorSet);
    addIntroMatchedDoors(dossier, summaries, doorSet);
    for (const summary of summaries) {
      if (doorSet.size >= Math.min(32, MAX_INTRO_SCAN_DOORS + 4)) break;
      if (doorSet.has(summary.slug)) continue;
      const linked = seedBySlug
        .get(summary.slug)
        ?.dossierLinks.some((l) => l.slug === dossier.slug);
      if (linked) doorSet.set(summary.slug, summary);
    }
    dossier.peekDoors = [...doorSet.values()];
  }
}

function buildInitialSeeds(extraSeeds?: readonly EntitySeedSpec[]): SeedRegistry {
  const reg: SeedRegistry = {
    seeds: [],
    usedSlugs: new Set<string>(),
    bySlug: new Map<string, GraphSeedSpec>(),
    byQid: new Map<Qid, GraphSeedSpec>(),
    byNameLower: new Map<string, GraphSeedSpec>(),
  };

  for (const raw of [...BASE_ENTITY_SEEDS, ...(extraSeeds ?? [])]) {
    if (reg.usedSlugs.has(raw.slug)) continue;
    const copy: GraphSeedSpec = { ...raw, dossierLinks: [...raw.dossierLinks] };
    reg.usedSlugs.add(copy.slug);
    registerSeed(reg, copy);
  }
  return reg;
}

function resolveTargetTotalEntities(override?: number): number {
  if (override !== undefined) return override;
  const envTarget = Number(process.env.PALIMPSEST_TARGET_ENTITIES);
  return Number.isFinite(envTarget) && envTarget > 0 ? envTarget : DEFAULT_TARGET_TOTAL_ENTITIES;
}

async function attachDossierMultilingual(
  vault: Vault | null,
  dossiers: Dossier[],
  allMultilingualKeys: Readonly<Record<string, readonly MultilingualSourceRef[]>>,
  maxDossierMulti: number,
): Promise<void> {
  for (const dossier of dossiers) {
    const { perspectives, extraSources } = await resolveMultilingualForDossier(
      vault,
      dossier.slug,
      allMultilingualKeys,
      maxDossierMulti,
    );
    if (perspectives.length === 0) continue;
    dossier.multilingualPerspectives = perspectives;
    const haveIds = new Set(dossier.sources.map((s) => s.id));
    for (const src of extraSources) {
      if (haveIds.has(src.id)) continue;
      dossier.sources.push(src);
      haveIds.add(src.id);
    }
  }
}

function mergeMultilingualKeyMaps(
  base: Readonly<Record<string, readonly MultilingualSourceRef[]>>,
  extra?: Readonly<Record<string, readonly MultilingualSourceRef[]>>,
): Record<string, readonly MultilingualSourceRef[]> {
  const merged: Record<string, readonly MultilingualSourceRef[]> = { ...base };
  if (!extra) return merged;
  for (const [slug, refs] of Object.entries(extra)) {
    const baseRefs = merged[slug] ?? [];
    const seenLangs = new Set(refs.map((r) => r.lang));
    merged[slug] = [...refs, ...baseRefs.filter((r) => !seenLangs.has(r.lang))];
  }
  return merged;
}

export async function harvestGraphIntoDossiers(
  vault: Vault | null,
  dossiers: Dossier[],
  extra?: {
    entitySeeds?: readonly EntitySeedSpec[];
    multilingualKeys?: Readonly<Record<string, readonly MultilingualSourceRef[]>>;
    targetTotalEntities?: number;
    maxMultilingualPerspectives?: number;
  },
): Promise<{ entities: EntityRecord[]; entitySummaries: EntitySummary[] }> {
  const targetTotalEntities = resolveTargetTotalEntities(extra?.targetTotalEntities);
  const maxDossierMulti = extra?.maxMultilingualPerspectives ?? DEFAULT_DOSSIER_MULTILINGUAL_CAP;
  const maxEntityMulti = extra?.maxMultilingualPerspectives ?? DEFAULT_ENTITY_MULTILINGUAL_CAP;
  const dossierBySlug = new Map(dossiers.map((d) => [d.slug, d]));
  const mediaFn = makeMediaHelper(vault);
  const allMultilingualKeys = mergeMultilingualKeyMaps(
    BASE_DOSSIER_MULTILINGUAL_KEYS,
    extra?.multilingualKeys,
  );

  await attachDossierMultilingual(vault, dossiers, allMultilingualKeys, maxDossierMulti);

  const wdCache = new Map<Qid, WikidataSummary | null>();
  const metaCache = new Map<Qid, QidMeta>();
  const reg = buildInitialSeeds(extra?.entitySeeds);

  promoteUnlinkedEntityCards(dossiers, vault, reg);
  if (vault) {
    await promotePersonNodesFromVault(dossiers, vault, reg, wdCache);
    await promoteTopVaultEntities(vault, dossiers, reg, wdCache, targetTotalEntities);
  }

  const lookup = await buildEntityGraphLookup(reg.seeds, vault, wdCache);
  const entities: EntityRecord[] = [];
  for (const spec of reg.seeds) {
    entities.push(
      await resolveOneEntity(
        vault,
        mediaFn,
        spec,
        dossierBySlug,
        lookup,
        metaCache,
        wdCache,
        maxEntityMulti,
      ),
    );
  }
  attachRelatedEntities(entities, reg.bySlug);
  attachEntityGalleries(entities, dossiers);
  const entitySummaries = entities.map((r) => toSummary(r, reg.bySlug));
  wireDossierEntityLinks(dossiers, entitySummaries, reg.bySlug);
  return { entities, entitySummaries };
}

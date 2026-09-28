import { type Block, BlockSchema, type Party, type RecordId } from "@palimpsest/contracts";
import {
  fetchEntities,
  type HttpClient,
  type Infobox,
  infoboxLines,
  infoboxText,
  type ParsedQuantity,
  parseEntity,
  parseQuantity,
  rankedStatements,
  resolveDate,
  type Statement,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";

/**
 * Whether a thing's own dates (point in time, start and end, publication) meet a unit's span.
 * A specimen block reads as an event of the unit, so a battle a paragraph only looks back to
 * (Kosovo, 1389, in Constantinople 1401–1450) keeps its register note but earns no block. An
 * item with none of these dates is not judged here.
 */
export function happensIn(entity: WikidataEntity, span: { start: number; end: number }): boolean {
  const years = ["P585", "P580", "P582", "P577"].flatMap((property) => {
    const result = resolveDate(entity.claims[property] ?? []);
    return result.ok ? [result.date.year] : [];
  });
  if (years.length === 0) return true;
  return Math.max(...years) >= span.start && Math.min(...years) <= span.end;
}

/** Maps a Wikipedia article title to the record it opens, or undefined when there is none. */
type PartyResolver = (title: string) => RecordId | undefined;

interface LabelDeps {
  vault: Vault;
  http: HttpClient;
  today: string;
}

type BattleBlock = Extract<Block, { kind: "battle" }>;
type BattleSide = BattleBlock["sides"][number];
type WorkBlock = Extract<Block, { kind: "work" }>;
type TreatyBlock = Extract<Block, { kind: "treaty" }>;
type DisasterBlock = Extract<Block, { kind: "disaster" }>;
type Quantity = BattleSide["strength"][number];
type Verbatim = NonNullable<BattleSide["lossesText"]>;

/** The contract's limits: a longer unit is a sentence, kept as verbatim text instead. */
const MAX_UNIT = 80;
const MAX_VERBATIM = 300;

// P31 values that make an item a work even when its article carries no infobox.
const WRITTEN_WORK = "Q47461344";
const LITERARY_WORK = "Q7725634";

interface BuildContext {
  entity: WikidataEntity;
  infobox: Infobox | undefined;
  evidenceLabel: string;
  resolveParty: PartyResolver;
  labels: ReadonlyMap<string, string>;
}

/**
 * The specimen block for one register entry, chosen by its P31 class and its infobox template,
 * every field drawn from the source. An entry with no block shape returns undefined; the caller
 * falls back to prose. The result is validated against the contract, so a malformed field is
 * refused rather than rendered.
 */
export function buildBlock(
  entity: WikidataEntity,
  infobox: Infobox | undefined,
  evidenceLabel: string,
  resolveParty: PartyResolver,
  labels: ReadonlyMap<string, string> = new Map(),
): Block | undefined {
  const context: BuildContext = { entity, infobox, evidenceLabel, resolveParty, labels };
  const block = build(context);
  return block === undefined ? undefined : BlockSchema.parse(block);
}

function build(context: BuildContext): Block | undefined {
  const template = context.infobox?.template.toLowerCase() ?? "";
  if (template.startsWith("infobox military conflict")) return buildBattle(context);
  if (template.startsWith("infobox treaty")) return buildTreaty(context);
  if (isDisasterTemplate(template)) return buildDisaster(context);
  if (template.startsWith("infobox book") || isWork(context.entity)) return buildWork(context);
  return undefined;
}

function isWork(entity: WikidataEntity): boolean {
  const classes = new Set(itemQids(entity.claims.P31));
  return classes.has(WRITTEN_WORK) || classes.has(LITERARY_WORK);
}

function buildWork(context: BuildContext): WorkBlock | undefined {
  const title = firstMonolingual(context.entity.claims.P1476) ?? context.entity.label;
  if (title === undefined) return undefined;
  const block: WorkBlock = { kind: "work", title: clamp(title, 200) };
  const author = labelOf(context.entity.claims.P50, context.labels);
  if (author !== undefined) block.author = { name: clamp(author, 120) };
  const language = labelOf(context.entity.claims.P407, context.labels);
  if (language !== undefined) block.language = clamp(language, 60);
  const form = labelOf(context.entity.claims.P136, context.labels);
  if (form !== undefined) block.form = clamp(form, 60);
  return block;
}

function buildBattle(context: BuildContext): BattleBlock | undefined {
  if (context.infobox === undefined) return undefined;
  const sideA = buildSide(context, "1");
  const sideB = buildSide(context, "2");
  if (sideA.parties.length === 0 || sideB.parties.length === 0) return undefined;
  const block: BattleBlock = { kind: "battle", sides: [sideA, sideB] };
  const resultLines =
    context.infobox.params.result === undefined ? [] : infoboxText(context.infobox.params.result);
  // Every line the source gives ("Moroccan victory", "Collapse of the Songhai Empire").
  const result = resultLines.length > 0 ? resultLines.join("; ") : undefined;
  if (result !== undefined)
    block.result = { text: clamp(result, 300), evidence: context.evidenceLabel };
  const winner = winnerIndex(block.sides, resultLines[0]);
  if (winner !== undefined) block.winner = winner;
  return block;
}

function buildSide(context: BuildContext, suffix: "1" | "2"): BattleSide {
  const { infobox, resolveParty, labels, evidenceLabel } = context;
  const params = infobox?.params ?? {};
  const parties = partiesFromValue(params[`combatant${suffix}`], resolveParty);
  let commanders = partiesFromValue(params[`commander${suffix}`], resolveParty);
  if (commanders.length === 0) commanders = fallbackCommanders(context.entity, parties, labels);
  const strength = splitFigures(params[`strength${suffix}`], evidenceLabel);
  const losses = splitFigures(params[`casualties${suffix}`], evidenceLabel);
  const side: BattleSide = {
    parties,
    commanders,
    strength: strength.quantities,
    losses: losses.quantities,
  };
  if (strength.text !== undefined) side.strengthText = strength.text;
  if (losses.text !== undefined) side.lossesText = losses.text;
  return side;
}

/**
 * The Wikidata route for commanders: each P710 participant whose label matches one of this
 * side's parties, and its P4791 qualifier as the commander. Matching is by label because the
 * participant and the infobox party are the same named thing under different identifiers.
 */
function fallbackCommanders(
  entity: WikidataEntity,
  parties: Party[],
  labels: ReadonlyMap<string, string>,
): Party[] {
  const partyNames = new Set(parties.map((party) => party.name));
  const commanders: Party[] = [];
  for (const statement of rankedStatements(entity.claims.P710)) {
    if (statement.value.kind !== "item") continue;
    const participant = labels.get(statement.value.qid);
    if (participant === undefined || !partyNames.has(participant)) continue;
    for (const qualifier of statement.qualifiers.P4791 ?? []) {
      if (qualifier.kind !== "item") continue;
      const name = labels.get(qualifier.qid);
      if (name !== undefined) commanders.push({ name: clamp(name, 120) });
    }
  }
  return commanders;
}

function buildTreaty(context: BuildContext): TreatyBlock | undefined {
  if (context.infobox === undefined) return undefined;
  const value = context.infobox.params.parties ?? context.infobox.params.signatories;
  const parties = partiesFromValue(value, context.resolveParty);
  if (parties.length < 2) return undefined;
  const block: TreatyBlock = { kind: "treaty", parties };
  const place = firstParty(context.infobox.params.location_signed, context.resolveParty);
  if (place !== undefined) block.place = place;
  return block;
}

function isDisasterTemplate(template: string): boolean {
  return (
    template.startsWith("infobox earthquake") ||
    template.startsWith("infobox flood") ||
    template.startsWith("infobox disaster")
  );
}

function buildDisaster(context: BuildContext): DisasterBlock | undefined {
  if (context.infobox === undefined) return undefined;
  const hazard = context.infobox.template.slice("Infobox".length).trim();
  if (hazard === "") return undefined;
  const block: DisasterBlock = { kind: "disaster", hazard: clamp(hazard, 80) };
  const place = firstParty(
    context.infobox.params.place ?? context.infobox.params.location,
    context.resolveParty,
  );
  if (place !== undefined) block.place = place;
  // Same figures path as a battle's strength: a counted death goes in `deaths`, a line the
  // source gives only in words stays verbatim, and an over-long unit never fails the contract.
  const deaths = splitFigures(
    context.infobox.params.casualties ?? context.infobox.params.deaths,
    context.evidenceLabel,
  );
  const [counted, ...others] = deaths.quantities;
  if (counted !== undefined) block.deaths = counted;
  // The contract holds one counted figure; every further one stays, verbatim, beside it.
  const extra = [
    ...others.map((quantity) => `${quantity.value.toLocaleString("en")} ${quantity.unit}`),
    ...(deaths.text === undefined ? [] : [deaths.text.text]),
  ];
  if (extra.length > 0) {
    block.deathsText = {
      text: clamp(extra.join("; "), MAX_VERBATIM),
      evidence: context.evidenceLabel,
    };
  }
  return block;
}

// One party per line, each resolving against its own line's first link, so an extra link on one
// line ("[[A]] and [[B]]") cannot hand its target to the next line's party.
function partiesFromValue(value: string | undefined, resolveParty: PartyResolver): Party[] {
  if (value === undefined) return [];
  // A line ending in a colon ("Supported by:") labels the lines under it; it is not a party.
  return infoboxLines(value)
    .filter((line) => !isGroupHeading(line.text))
    .map((line) => {
      const party: Party = { name: clamp(line.text, 120) };
      const [target] = line.links;
      if (target !== undefined) {
        const record = resolveParty(target);
        if (record !== undefined) party.record = record;
      }
      return party;
    });
}

function firstParty(value: string | undefined, resolveParty: PartyResolver): Party | undefined {
  const [party] = partiesFromValue(value, resolveParty);
  return party;
}

/**
 * A strength or losses field split into counted figures and, for every line that is not a
 * single figure ("60,000 or 100,000", "over half of the army killed or captured"), that text
 * verbatim, so nothing the source says is dropped or flattened into a false number. A field
 * the source divides under headings ("Contemporary sources:" … "Modern estimates:", or a field
 * army and "Inside fort:") holds groups that may be alternatives or parts, which code cannot
 * tell apart: it is kept verbatim, group by group, and yields no figures to sum or compare.
 */
function splitFigures(
  value: string | undefined,
  evidence: string,
): { quantities: Quantity[]; text?: Verbatim } {
  if (value === undefined) return { quantities: [] };
  const lines = infoboxText(value);
  if (lines.some(isGroupHeading)) {
    return { quantities: [], text: { text: clamp(groupedText(lines), MAX_VERBATIM), evidence } };
  }
  const quantities: Quantity[] = [];
  const words: string[] = [];
  for (const line of lines) {
    const parsed = parseQuantity(line);
    if (parsed !== undefined && parsed.unit.length <= MAX_UNIT) {
      quantities.push(toQuantity(parsed, evidence));
    } else {
      words.push(line);
    }
  }
  if (words.length === 0) return { quantities };
  return { quantities, text: { text: clamp(words.join("; "), MAX_VERBATIM), evidence } };
}

function isGroupHeading(line: string): boolean {
  return /:\s*$/.test(line);
}

/** "Contemporary sources: 32,000 cavalry, 550 elephants; Modern estimates: 30,000 troops". */
function groupedText(lines: readonly string[]): string {
  const groups: string[][] = [];
  for (const line of lines) {
    if (isGroupHeading(line) || groups.length === 0) groups.push([line.replace(/\s*$/, "")]);
    else groups[groups.length - 1]?.push(line);
  }
  return groups
    .map(([head, ...rest]) =>
      head !== undefined && isGroupHeading(head)
        ? `${head} ${rest.join(", ")}`.trim()
        : [head, ...rest].join(", "),
    )
    .join("; ");
}

function toQuantity(parsed: ParsedQuantity, evidence: string): Quantity {
  return parsed.bound === undefined
    ? { value: parsed.value, unit: parsed.unit, evidence }
    : { value: parsed.value, unit: parsed.unit, bound: parsed.bound, evidence };
}

/** The result names a side when it contains the party's full name or its distinctive first word. */
/**
 * The winning side only when the result says so in the form "<side> victory" (or win), naming
 * exactly one side: "Adal defeat" or "Portuguese withdrawal" name a side but not a winner, and
 * guessing would invert the source. Otherwise no winner; the verbatim result still shows.
 */
function winnerIndex(sides: BattleSide[], result: string | undefined): number | undefined {
  if (result === undefined) return undefined;
  const claim =
    /^(.*?)\s+(?:(?:decisive|pyrrhic|major|minor|tactical|strategic)\s+)?(?:victory|win)\b/i.exec(
      result.trim(),
    );
  const victor = claim?.[1]?.toLowerCase();
  if (victor === undefined || victor === "") return undefined;
  const named: number[] = [];
  sides.forEach((side, index) => {
    const first = side.parties[0];
    if (first !== undefined && namesParty(victor, first.name)) named.push(index);
  });
  return named.length === 1 ? named[0] : undefined;
}

function namesParty(lowerResult: string, name: string): boolean {
  const lowerName = name.toLowerCase();
  if (lowerResult.includes(lowerName)) return true;
  const firstWord = lowerName.split(/\s+/)[0] ?? "";
  return firstWord.length >= 4 && lowerResult.includes(firstWord);
}

function firstMonolingual(statements: Statement[] | undefined): string | undefined {
  for (const statement of rankedStatements(statements)) {
    if (statement.value.kind === "monolingual") return statement.value.text;
  }
  return undefined;
}

function labelOf(
  statements: Statement[] | undefined,
  labels: ReadonlyMap<string, string>,
): string | undefined {
  const qid = firstItemQid(statements);
  return qid === undefined ? undefined : labels.get(qid);
}

function firstItemQid(statements: Statement[] | undefined): string | undefined {
  for (const statement of rankedStatements(statements)) {
    if (statement.value.kind === "item") return statement.value.qid;
  }
  return undefined;
}

function itemQids(statements: Statement[] | undefined): string[] {
  const qids: string[] = [];
  for (const statement of rankedStatements(statements)) {
    if (statement.value.kind === "item") qids.push(statement.value.qid);
  }
  return qids;
}

const DECODER = new TextDecoder();

/** Read the labels of items a block names (a work's language and form), batched into one call. */
export async function fetchLabels(
  deps: LabelDeps,
  qids: readonly string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(qids)];
  const labels = new Map<string, string>();
  if (unique.length === 0) return labels;
  const result = await fetchEntities(deps, unique);
  const missing = new Set(result.missing);
  for (const qid of unique) {
    if (missing.has(qid)) continue;
    const stored = await deps.vault.get("wikidata", result.redirects[qid] ?? qid);
    if (stored.status !== "hit") {
      throw new Error(`vault holds no pinned Wikidata entity ${qid} after fetch`);
    }
    const label = parseEntity(JSON.parse(DECODER.decode(stored.bytes))).label;
    if (label !== undefined) labels.set(qid, label);
  }
  return labels;
}

/** Fit a field's limit without hiding the cut: a shortened source text ends in "…" at a word. */
function clamp(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const atWord = cut.lastIndexOf(" ");
  return `${(atWord > max / 2 ? cut.slice(0, atWord) : cut).trimEnd()}…`;
}

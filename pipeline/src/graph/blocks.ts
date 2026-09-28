import { type Block, BlockSchema, type Party, type RecordId } from "@palimpsest/contracts";
import {
  fetchEntities,
  type HttpClient,
  type Infobox,
  infoboxLinks,
  infoboxText,
  type ParsedQuantity,
  parseEntity,
  parseQuantity,
  rankedStatements,
  type Statement,
  type WikidataEntity,
} from "../sources";
import type { Vault } from "../vault";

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
  const result = firstLine(context.infobox.params.result);
  if (result !== undefined)
    block.result = { text: clamp(result, 300), evidence: context.evidenceLabel };
  const winner = winnerIndex(block.sides, result);
  if (winner !== undefined) block.winner = winner;
  return block;
}

function buildSide(context: BuildContext, suffix: "1" | "2"): BattleSide {
  const { infobox, resolveParty, labels, evidenceLabel } = context;
  const params = infobox?.params ?? {};
  const parties = partiesFromValue(params[`combatant${suffix}`], resolveParty);
  let commanders = partiesFromValue(params[`commander${suffix}`], resolveParty);
  if (commanders.length === 0) commanders = fallbackCommanders(context.entity, parties, labels);
  const strength = quantitiesFromValue(params[`strength${suffix}`], evidenceLabel);
  const { losses, lossesText } = lossesFromValue(params[`casualties${suffix}`], evidenceLabel);
  const side: BattleSide = { parties, commanders, strength, losses };
  if (lossesText !== undefined) side.lossesText = lossesText;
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
  const deaths = firstQuantity(context.infobox.params.casualties ?? context.infobox.params.deaths);
  if (deaths !== undefined) block.deaths = toQuantity(deaths, context.evidenceLabel);
  return block;
}

function partiesFromValue(value: string | undefined, resolveParty: PartyResolver): Party[] {
  if (value === undefined) return [];
  const names = infoboxText(value);
  const targets = infoboxLinks(value);
  return names.map((name, index) => {
    const party: Party = { name: clamp(name, 120) };
    const target = targets[index];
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

function quantitiesFromValue(value: string | undefined, evidence: string): Quantity[] {
  if (value === undefined) return [];
  const quantities: Quantity[] = [];
  for (const line of infoboxText(value)) {
    const parsed = parseQuantity(line);
    if (parsed !== undefined) quantities.push(toQuantity(parsed, evidence));
  }
  return quantities;
}

function firstQuantity(value: string | undefined): ParsedQuantity | undefined {
  if (value === undefined) return undefined;
  for (const line of infoboxText(value)) {
    const parsed = parseQuantity(line);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

/**
 * Losses split into counted figures and, when the field's first line gives only words, that
 * line verbatim, so the source's own "over half of the army killed or captured" survives.
 */
function lossesFromValue(
  value: string | undefined,
  evidence: string,
): { losses: Quantity[]; lossesText?: Verbatim } {
  if (value === undefined) return { losses: [] };
  const losses: Quantity[] = [];
  let lossesText: Verbatim | undefined;
  infoboxText(value).forEach((line, index) => {
    const parsed = parseQuantity(line);
    if (parsed !== undefined) {
      losses.push(toQuantity(parsed, evidence));
      return;
    }
    if (index === 0) lossesText = { text: clamp(line, 300), evidence };
  });
  return lossesText === undefined ? { losses } : { losses, lossesText };
}

function toQuantity(parsed: ParsedQuantity, evidence: string): Quantity {
  const unit = clamp(parsed.unit, 40);
  return parsed.bound === undefined
    ? { value: parsed.value, unit, evidence }
    : { value: parsed.value, unit, bound: parsed.bound, evidence };
}

/** The result names a side when it contains the party's full name or its distinctive first word. */
function winnerIndex(sides: BattleSide[], result: string | undefined): number | undefined {
  if (result === undefined) return undefined;
  const lower = result.toLowerCase();
  const named: number[] = [];
  sides.forEach((side, index) => {
    const first = side.parties[0];
    if (first !== undefined && namesParty(lower, first.name)) named.push(index);
  });
  return named.length === 1 ? named[0] : undefined;
}

function namesParty(lowerResult: string, name: string): boolean {
  const lowerName = name.toLowerCase();
  if (lowerResult.includes(lowerName)) return true;
  const firstWord = lowerName.split(/\s+/)[0] ?? "";
  return firstWord.length >= 4 && lowerResult.includes(firstWord);
}

function firstLine(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return infoboxText(value)[0];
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

function clamp(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max).trimEnd();
}

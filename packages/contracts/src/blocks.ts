import { z } from "zod";
import { RecordIdSchema } from "./prose";
import { RegionSchema } from "./taxonomy";
import { DateSpanSchema } from "./time";

// Visual data (owner, 2026-09-28): every block, panel and map point is drawn from harvested
// data, never from model output. A model may choose which entries a chapter features; it never
// writes a field here. The page's visual gloss (the mood of a battle block against a literary
// one) belongs to the design system, which keys on `kind` alone.

/** A named party: a person, polity, place or group, linked when it has a record. */
const PartySchema = z.object({
  name: z.string().min(1).max(120),
  record: RecordIdSchema.optional(),
});
export type Party = z.infer<typeof PartySchema>;

/**
 * A sourced number. `evidence` is the packet label the value came from: a figure with no
 * source cannot enter a block. `bound` keeps the evidence's own hedge ("over 14,000").
 */
const QuantitySchema = z.object({
  value: z.number().nonnegative(),
  unit: z.string().min(1).max(80),
  bound: z.enum(["about", "at-least", "over", "at-most"]).optional(),
  evidence: z.string().min(1),
});

export const PointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

/** Source text shown exactly as the source states it (an infobox field), never a model's words. */
const VerbatimSchema = z.object({ text: z.string().min(1).max(300), evidence: z.string().min(1) });

const BattleSideSchema = z.object({
  /** The combatants on this side (Ethiopian Empire and Portuguese Empire fought as one side). */
  parties: z.array(PartySchema).min(1),
  commanders: z.array(PartySchema),
  /** Each arm the source counts separately: 8,000 infantry, 500 cavalry, 70 arquebusiers. */
  strength: z.array(QuantitySchema),
  /** Strength lines the source gives in words ("60,000 or 100,000"). */
  strengthText: VerbatimSchema.optional(),
  losses: z.array(QuantitySchema),
  /** Losses lines the source gives in words ("over half of the army killed or captured"). */
  lossesText: VerbatimSchema.optional(),
});

/** One specimen block per kind of thing; the shape of the block comes from its kind. */
export const BlockSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("battle"),
    sides: z.array(BattleSideSchema).min(2),
    /** Index into `sides` when the evidence names a winner; absent when it does not. */
    winner: z.number().int().nonnegative().optional(),
    /** The result as the source words it ("Ethiopian–Portuguese victory"). */
    result: VerbatimSchema.optional(),
    place: PartySchema.optional(),
  }),
  z.object({
    kind: z.literal("work"),
    title: z.string().min(1).max(200),
    author: PartySchema.optional(),
    language: z.string().min(1).max(60).optional(),
    form: z.string().min(1).max(60).optional(),
    /** An opening line from a pinned text, never a model's rendering of one. */
    incipit: z
      .object({
        text: z.string().min(1).max(400),
        lang: z.string().min(2),
        evidence: z.string().min(1),
      })
      .optional(),
  }),
  z.object({
    kind: z.literal("discovery"),
    subject: z.string().min(1).max(200),
    by: z.array(PartySchema),
    field: z.string().min(1).max(60).optional(),
  }),
  z.object({
    kind: z.literal("treaty"),
    parties: z.array(PartySchema).min(2),
    place: PartySchema.optional(),
  }),
  z.object({
    kind: z.literal("disaster"),
    hazard: z.string().min(1).max(80),
    place: PartySchema.optional(),
    deaths: QuantitySchema.optional(),
    /** Deaths lines the source gives in words rather than as a single figure. */
    deathsText: VerbatimSchema.optional(),
  }),
  z.object({
    kind: z.literal("reign"),
    ruler: PartySchema,
    polity: PartySchema,
    title: z.string().min(1).max(80).optional(),
    reign: DateSpanSchema,
  }),
]);
export type Block = z.infer<typeof BlockSchema>;

/**
 * "Who held the ground": one polity alive in the unit, with its ruler at the time when the
 * evidence names one. `changedHands` marks a succession or conquest inside the unit.
 */
export const RulerEntrySchema = z.object({
  polity: PartySchema,
  region: RegionSchema.optional(),
  ruler: PartySchema.optional(),
  title: z.string().min(1).max(80).optional(),
  reign: DateSpanSchema.optional(),
  changedHands: z.boolean(),
  evidence: z.array(z.string().min(1)).min(1),
});

/** Every record a block or ruler entry links to (I3 closure). */
export function partyRecords(parties: readonly (Party | undefined)[]): string[] {
  return parties.flatMap((party) => (party?.record === undefined ? [] : [party.record]));
}

export function blockParties(block: Block): (Party | undefined)[] {
  switch (block.kind) {
    case "battle":
      return [...block.sides.flatMap((side) => [...side.parties, ...side.commanders]), block.place];
    case "work":
      return [block.author];
    case "discovery":
      return block.by;
    case "treaty":
      return [...block.parties, block.place];
    case "disaster":
      return [block.place];
    case "reign":
      return [block.ruler, block.polity];
  }
}

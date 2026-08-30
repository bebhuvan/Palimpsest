// The year prose lane (P0b ⑧, BUILD_PLAN §6): a model writes the year's prose
// cells — lede, throughlines, register texts — from one closed evidence packet,
// under the I7 gates. The editorial structure (which register lines exist, their
// doors/titles/lenses, the allowed door universe) is supplied by the caller and
// is never model output; the lane fills prose and only prose. Every attempt is
// schema-parsed and gate-checked against the same packet; rejections are fed
// back and retried, never accommodated. Provenance (model, prompt, evidence
// checksum, usage) is returned for the fail-closed retirement check at publish.

import { type DoorRef, LENSES, type LensId } from "@palimpsest/contracts";
import {
  bindEvidence,
  type ChatDispatcher,
  chatJson,
  extractJson,
  fusionReasons,
  gateRegisterText,
  gateThroughline,
  gateWhyHere,
  gateYearLede,
  generateValidated,
  type ProviderConfig,
} from "@palimpsest/llm";
import { z } from "zod";
import { type RegisterCellSpec, slugify } from "../compose/year";
import type { GoldenChronicle } from "../fixtures";
import { evidenceFromWikitext } from "./wikitext";

export const PROMPT_VERSION = "year-prose-v6";

export interface RegisterLineSpec {
  door: string;
  title: string;
  lens: LensId;
  /** Line id on the page; defaults to the door. */
  id?: string;
  where?: string;
  /** Editorial highlight flag — structure, never model output. */
  starred?: boolean;
}

export interface YearStructure {
  registerLines: RegisterLineSpec[];
  /** Every door the cells may name (cites, subjects): the closed identity world. */
  allowedDoors: Array<{ door: string; label: string }>;
}

export interface YearEvidence {
  text: string;
  checksum: string;
}

/** The evidence packet: pinned source revisions + the chronicle's own record
 * lines. Fail-closed — a source that is not pinned stops the lane. */
export async function buildYearEvidence(
  chronicle: GoldenChronicle,
  cacheRoot: string,
): Promise<YearEvidence> {
  const { SnapshotCache } = await import("../cache");
  const cache = new SnapshotCache(cacheRoot);
  const parts: string[] = [];
  for (const ref of chronicle.sourceRefs) {
    const hit = await cache.get(ref.sourceId, ref.recordId);
    if (!hit) {
      throw new Error(
        `evidence: ${ref.sourceId}:${ref.recordId} "${ref.title}" is not pinned — run sources pin first`,
      );
    }
    parts.push(
      `## ${ref.title} (revision ${ref.version})\n${evidenceFromWikitext(new TextDecoder().decode(hit.bytes))}`,
    );
  }
  parts.push(
    `## Chronicle records for ${chronicle.year}\n${chronicle.entries
      .map((entry) => `- ${entry.subjectTitle ?? "(untitled)"}: ${entry.text}`)
      .join("\n")}`,
  );
  const text = parts.join("\n\n");
  return { text, checksum: bindEvidence(text) };
}

const OutputSchema = z.object({
  lede: z.string(),
  subjects: z.array(z.string()),
  throughlines: z
    .array(
      z.object({
        lens: z.string(),
        title: z.string(),
        text: z.string(),
        cites: z.array(z.string()),
      }),
    )
    .min(2)
    .max(4),
});

const LineOutputSchema = z.object({
  text: z.string(),
  whyHere: z.string(),
});

export function systemPrompt(): string {
  return `You write prose cells for one year of a reader's history dossier.

You receive one closed evidence packet: revision-pinned encyclopedia sources and a chronicle of dated records for the year. Write only from this packet. Every name, number, date and connection you state must be in it; if the packet does not say how two things are connected, do not connect them. Two things that merely happened in the same year are not connected: say them separately, and never imply cause, sequence, preparation or destiny between them ("the boy who would become shōgun", "arrived in the same year the first Europeans reached"). One event per sentence, and one subject per sentence: do not join two events or two people's facts into a single sentence, even with "and" — a birth and a death belong in separate sentences. These rules are enforced mechanically on your answer: a sentence carrying a join marker ("while", ", and", "as the", "after") or forward narration ("will later", "eventually") is rejected, and a sentence naming two of the packet's record subjects is rejected when it conjoins them. Write one record's fact, end the sentence, start the next: "Copernicus published De revolutionibus in 1543. The Ottoman fleet wintered at Toulon." — never "Copernicus published De revolutionibus in 1543, and the Ottoman fleet wintered at Toulon." Keep the packet's own attributions and referents: never name an actor the packet does not name, and never let a pronoun or "the city" attach a fact to the wrong subject — repeat the subject's name when the packet's fact belongs to it. Where two packet sources disagree — a date, a count, a name — carry the disagreement as the sources do ("probably", "in the autumn", "some sources give"); never state a contested detail flatly, and where the packet hedges a subject's claim, your sentence about that subject must keep a hedge of its own. Prefer the specific fact to the general claim. Do not judge importance, do not call anything pivotal or a turning point, and do not end with a summary. Every sentence must state something the packet states: no framing sentences that interpret several events at once ("authority was asserted on several fronts", "contact ran through the year's events"), and no negative assertions from the packet's silence ("no plague is recorded", "without precedent") — what the packet does not say is not evidence.

Write plainly, in the voice of a good encyclopedia entry written for a curious adult: concrete, unhurried, no flourish. Write for a reader of the finished page: never mention the packet, the records, the evidence, the sources, this task, or the instructions; never say why a line is kept. No headings, bullet points, citations, URLs or Markdown.

Hard limits, checked mechanically after you answer: the word bounds in the request; every name and number must exist in the evidence packet; output may not exceed its evidence; the join and hedge rules above. A rejected answer is retried with its rejection reasons — fix those exactly; the same checks run again. Return only the JSON object described in the request.`;
}

function argumentUserPrompt(
  year: number,
  evidence: YearEvidence,
  structure: YearStructure,
): string {
  const lenses = LENSES.join(", ");
  const doors = structure.allowedDoors.map((d) => `- ${d.door}: ${d.label}`).join("\n");
  return `YEAR: ${year}

EVIDENCE PACKET (the only source of facts):
${evidence.text}

ALLOWED DOORS (the only things you may name):
${doors}

CLOSED LENS SET: ${lenses}

Return only a JSON object with:
- \`lede\`: 40 to 120 words naming its subjects from the allowed doors; it must never say it assembles records;
- \`subjects\`: the door slugs the lede names, from the allowed doors only;
- \`throughlines\`: two to four contrast themes, each \`{lens, title, text, cites}\` — lens from the closed lens set, text 40 to 120 words, cites door slugs from the allowed doors.`;
}

function lineUserPrompt(
  year: number,
  evidence: YearEvidence,
  line: { door: string; title: string; lens: string },
): string {
  return `YEAR: ${year}

EVIDENCE PACKET (the only source of facts):
${evidence.text}

REGISTER LINE (write exactly this line, door ${line.door}):
- title: ${line.title}
- lens: ${line.lens}

Return only a JSON object with:
- \`text\`: 12 to 60 words telling this line's story from the packet;
- \`whyHere\`: 4 to 25 words saying why the line belongs on this year's page, using only geography and names the packet contains — a region, sea or continent the packet never names is outside the closed world, so ground the line where the packet does.`;
}

export interface YearProseFill {
  lede: { text: string; subjects: DoorRef[] };
  throughlines: Array<{ id: string; lens: LensId; title: string; text: string; cites: DoorRef[] }>;
  register: RegisterCellSpec[];
}

export interface YearProvenance {
  model: string;
  promptVersion: string;
  promptSha256: string;
  evidenceChecksumSha256: string;
  providerResponseId: string;
  generatedAt: string;
  attemptsUsed: number;
}

export interface YearUsage {
  promptTokens: number;
  completionTokens: number;
}

export interface YearLaneResult {
  pack: YearProseFill;
  provenance: YearProvenance;
  usage: YearUsage;
  attemptsUsed: number;
  /** The exact evidence text the cells were gated against: sources, chronicle
   * lines, and the compiler-supplied structure labels the model was given. */
  evidence: YearEvidence;
}

/** A lane run persisted to disk (data/prose/year-<year>.prose.json): the fill,
 * its provenance, and the exact evidence bytes the cells were gated against. */
export interface LaneRunFile extends YearLaneResult {
  year: number;
  evidence: YearEvidence;
}

// ---- Editorial structure extraction (never carries approved prose) ----------

export interface LaneStructureInput {
  structure: YearStructure;
  editorial: {
    state: import("@palimpsest/contracts").YearDossier["state"];
    born: import("../compose/year").ThreadPersonSpec[];
    died: import("../compose/year").ThreadPersonSpec[];
    places: Array<{ door: string; name: string; note: string }>;
  };
}

/**
 * Read the page's skeleton from an approved dossier: which register lines
 * exist, which doors may be named, the state and thread specs. Prose cells
 * are deliberately dropped — the lane writes them under gates.
 */
export function structureFromDossier(
  dossier: import("@palimpsest/contracts").YearDossier,
): LaneStructureInput {
  const labels = new Map<string, string>();
  const add = (door: string | undefined, label: string | undefined) => {
    if (door && label && !labels.has(door)) labels.set(door, label);
  };
  for (const cell of dossier.register) add(cell.door, cell.title);
  for (const subject of dossier.lede.subjects) add(subject.door, subject.name);
  for (const t of dossier.throughlines) for (const cite of t.cites) add(cite.door, cite.name);
  for (const ruler of dossier.state.rulers) add(ruler.door, ruler.name);
  for (const war of dossier.state.wars) add(war.door, war.name);
  for (const plague of dossier.state.plagues ?? []) add(plague.door, plague.name);
  for (const person of dossier.threads.born ?? []) add(person.door, person.name);
  for (const person of dossier.threads.died ?? []) add(person.door, person.name);
  for (const place of dossier.threads.places) add(place.door, place.name);

  return {
    structure: {
      registerLines: dossier.register.map((cell) => ({
        door: cell.door,
        title: cell.title,
        lens: cell.lens,
        id: cell.id,
        where: cell.where,
        starred: cell.starred,
      })),
      allowedDoors: Array.from(labels, ([door, label]) => ({ door, label })),
    },
    editorial: {
      state: dossier.state,
      // Person specs carry the full editorial override (name/when hedges);
      // the compiler keeps its ⑦ precedence — derived records win unless the
      // editorial hedge differs, and join misses flag editorialOnly.
      born: (dossier.threads.born ?? []).map((p) => ({
        door: p.door,
        name: p.name,
        when: p.when,
        where: p.where,
        note: p.note,
      })),
      died: (dossier.threads.died ?? []).map((p) => ({
        door: p.door,
        name: p.name,
        when: p.when,
        where: p.where,
        note: p.note,
      })),
      places: dossier.threads.places.map((p) => ({
        door: p.door,
        name: p.name,
        note: p.note ?? "",
      })),
    },
  };
}

export async function generateYearProse(
  chronicle: GoldenChronicle,
  structure: YearStructure,
  cacheRoot: string,
  opts: { config: ProviderConfig; dispatcher?: ChatDispatcher; attempts?: number },
): Promise<YearLaneResult> {
  const evidence = await buildYearEvidence(chronicle, cacheRoot);
  const system = systemPrompt();
  // Gate evidence = the packet plus the structure labels: the model may reuse
  // the names the compiler handed it (line titles, door labels), and must not
  // be punished for them — but every other name and number is closed-world.
  const structureText = [
    "## Editorial structure (compiler-supplied labels)",
    ...structure.allowedDoors.map((d) => `- ${d.label} [${d.door}]`),
    ...structure.registerLines.map((l) => `- register line: ${l.title} [${l.door}]`),
  ].join("\n");
  const gateEvidence: YearEvidence = {
    text: `${evidence.text}\n\n${structureText}`,
    checksum: "",
  };
  gateEvidence.checksum = bindEvidence(gateEvidence.text);
  const promptSha256 = bindEvidence(`${PROMPT_VERSION}\n${system}`);
  const doorUniverse = new Set(structure.allowedDoors.map((d) => d.door));
  const fusionGate = (cellText: string): { ok: boolean; reasons: string[] } => {
    const reasons = fusionReasons(cellText);
    return { ok: reasons.length === 0, reasons };
  };

  let usage = { promptTokens: 0, completionTokens: 0 };
  let responseId = "";
  let model = opts.config.model;
  let attemptsUsed = 0;
  const attemptsPerCall = opts.attempts ?? 3;

  const track = (result: {
    responseId: string;
    model: string;
    usage: { promptTokens: number; completionTokens: number };
  }) => {
    usage = {
      promptTokens: usage.promptTokens + result.usage.promptTokens,
      completionTokens: usage.completionTokens + result.usage.completionTokens,
    };
    responseId = result.responseId;
    model = result.model;
  };

  // ---- Phase 1: the year's argument (lede + throughlines, one coherent call)
  const argumentUser = argumentUserPrompt(chronicle.year, evidence, structure);
  const argument = await generateValidated({
    attempts: attemptsPerCall,
    call: async (feedback) => {
      const result = await chatJson(
        {
          system,
          user: feedback ? `${argumentUser}\n\n${feedback}` : argumentUser,
          // GLM-5.3-family reasons by default at max effort and will exhaust a
          // small budget before writing any content (verified 2026-08-29 against
          // docs.z.ai): cap effort to low and give the JSON room.
          maxTokens: 8192,
          reasoningEffort: "low",
        },
        { config: opts.config, dispatcher: opts.dispatcher },
      );
      track(result);
      return result.text;
    },
    parse: (text) => OutputSchema.parse(extractJson(text)),
    validate: (output) => {
      const reasons: string[] = [];
      const gateArg = (result: { ok: boolean; reasons: string[] }, label: string) => {
        for (const reason of result.reasons) reasons.push(`${label}: ${reason}`);
      };
      for (const slug of output.subjects) {
        if (!doorUniverse.has(slug)) reasons.push(`subject ${slug} is not among the allowed doors`);
      }
      if (output.subjects.length < 1)
        reasons.push("subjects: the lede must name at least one subject");
      gateArg(gateYearLede(output.lede, gateEvidence.text, gateEvidence.checksum), "lede");
      gateArg(fusionGate(output.lede), "lede");
      for (const throughline of output.throughlines) {
        const label = `throughline "${throughline.title}"`;
        if (!(LENSES as readonly string[]).includes(throughline.lens)) {
          reasons.push(`${label}: lens ${throughline.lens} is not in the closed set`);
        }
        for (const cite of throughline.cites) {
          if (!doorUniverse.has(cite))
            reasons.push(`${label}: cite ${cite} is not among the allowed doors`);
        }
        gateArg(gateThroughline(throughline.text, gateEvidence.text, gateEvidence.checksum), label);
        gateArg(fusionGate(throughline.text), label);
      }
      return reasons;
    },
  });
  attemptsUsed += argument.attemptsUsed;

  // ---- Phase 2: register lines, authored one at a time — a rejected line
  // retries alone with its own feedback and never reshuffles the others.
  const lineCells: RegisterCellSpec[] = [];
  for (const line of structure.registerLines) {
    const lineUser = lineUserPrompt(chronicle.year, evidence, line);
    const lineRun = await generateValidated({
      attempts: attemptsPerCall,
      call: async (feedback) => {
        const result = await chatJson(
          {
            system,
            user: feedback ? `${lineUser}\n\n${feedback}` : lineUser,
            maxTokens: 4096,
            reasoningEffort: "low",
          },
          { config: opts.config, dispatcher: opts.dispatcher },
        );
        track(result);
        return result.text;
      },
      parse: (text) => LineOutputSchema.parse(extractJson(text)),
      validate: (output) => {
        const reasons: string[] = [];
        const gateLine = (result: { ok: boolean; reasons: string[] }, label: string) => {
          for (const reason of result.reasons) reasons.push(`${label}: ${reason}`);
        };
        gateLine(
          gateRegisterText(output.text, gateEvidence.text, gateEvidence.checksum),
          `register ${line.door}`,
        );
        gateLine(fusionGate(output.text), `register ${line.door}`);
        gateLine(
          gateWhyHere(output.whyHere, gateEvidence.text, gateEvidence.checksum),
          `register ${line.door} whyHere`,
        );
        // whyHere invites causal language, so it gets the fusion scan too
        // (recorded: the fusion AUDIT samples lede/throughlines/register text
        // only — whyHere is gate-only coverage).
        gateLine(fusionGate(output.whyHere), `register ${line.door} whyHere`);
        return reasons;
      },
    });
    attemptsUsed += lineRun.attemptsUsed;
    lineCells.push({
      id: line.id,
      door: line.door,
      title: line.title,
      lens: line.lens,
      where: line.where,
      starred: line.starred,
      text: lineRun.value.text,
      whyHere: lineRun.value.whyHere,
    });
  }

  const labelFor = (door: string) =>
    structure.allowedDoors.find((d) => d.door === door)?.label ?? door;

  // Throughline ids are structure, never model output: derived deterministically
  // from the titles the compiler will publish.
  const usedIds = new Set<string>();
  const throughlineId = (title: string): string => {
    const base = slugify(title) || "throughline";
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);
    return id;
  };

  return {
    pack: {
      lede: {
        text: argument.value.lede,
        subjects: argument.value.subjects.map((door) => ({ door, name: labelFor(door) })),
      },
      throughlines: argument.value.throughlines.map((t) => ({
        id: throughlineId(t.title),
        lens: t.lens as LensId,
        title: t.title,
        text: t.text,
        cites: t.cites.map((door) => ({ door, name: labelFor(door) })),
      })),
      register: lineCells,
    },
    provenance: {
      model,
      promptVersion: PROMPT_VERSION,
      promptSha256,
      evidenceChecksumSha256: gateEvidence.checksum,
      providerResponseId: responseId,
      generatedAt: new Date().toISOString(),
      attemptsUsed,
    },
    usage,
    attemptsUsed,
    evidence: gateEvidence,
  };
}

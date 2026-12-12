import type { Dossier } from "@palimpsest/schema";
import { completeJsonObject } from "../../sources/index.ts";
import { extractAttestedYears } from "../grounding-gate.ts";
import { type EvidencePack, validateDossierCandidate } from "../synthesis.ts";
import {
  type LoopOutcome,
  repairSections,
  retryOptionsForModel,
  runCheckLoop,
} from "./check-loop.ts";
import {
  applyPassageCitations,
  buildDossierSystemPrompt,
  buildDossierUserPrompt,
  DOSSIER_PROMPT_VERSION,
} from "./dossier-recipe.ts";
import type { ScriptoriumPacket } from "./packet.ts";
import { type Passage, packToPassages } from "./passages.ts";
import { normalizeDraftShape } from "./shape.ts";

const WRITER_TIMEOUT_MS = 900_000;
const WRITER_MAX_TOKENS = 16_000;

export interface PreparedScriptoriumDossier {
  passages: Passage[];
  dossierWithSources: Dossier;
  allowed: Set<string>;
  system: string;
  user: string;
  attested: Set<number>;
}

export type CandidateVerdict = ReturnType<typeof validateDossierCandidate>;

export interface ScriptoriumRunOutcome {
  draft: unknown;
  verdict: CandidateVerdict;
  repaired: boolean;
  loop?: LoopOutcome | undefined;
}

export async function writeScriptoriumOnce(
  model: string,
  system: string,
  user: string,
): Promise<unknown> {
  const res = await completeJsonObject({
    modelSpec: model,
    systemPrompt: system,
    userPrompt: user,
    maxTokens: WRITER_MAX_TOKENS,
    reasoningEffort: "low",
    timeoutMs: WRITER_TIMEOUT_MS,
    streamIdleTimeoutMs: 180_000,
    stream: model.startsWith("nvidia/") ? true : undefined,
    ...retryOptionsForModel(model),
  });
  return res.parsed;
}

export function prepareScriptoriumDossier(
  dossier: Dossier,
  pack: EvidencePack,
  scriptorium: ScriptoriumPacket,
  baseAttestedYears: Iterable<number>,
): PreparedScriptoriumDossier {
  const passages = packToPassages(
    pack,
    scriptorium.wikiPassages,
    scriptorium.glossary,
    scriptorium.multilingualTexts,
  );
  const dossierWithSources: Dossier = {
    ...dossier,
    sources: [...dossier.sources, ...scriptorium.addedSources],
  };
  const allowed = new Set(dossierWithSources.sources.map((s) => s.id));
  const packWithSources = { ...pack, allowedSources: dossierWithSources.sources };
  const attested = new Set([
    ...baseAttestedYears,
    ...extractAttestedYears(passages.map((p) => `${p.label}\n${p.text}`)),
  ]);
  return {
    passages,
    dossierWithSources,
    allowed,
    system: buildDossierSystemPrompt(),
    user: buildDossierUserPrompt(packWithSources, passages),
    attested,
  };
}

function validateScriptoriumDraft(
  draft: unknown,
  prep: Pick<
    PreparedScriptoriumDossier,
    "passages" | "dossierWithSources" | "allowed" | "attested"
  >,
  opts: {
    model: string;
    evidenceSha256: string;
    requireAllSections?: boolean | undefined;
    promptVersion?: string | undefined;
  },
): CandidateVerdict {
  normalizeDraftShape(draft);
  applyPassageCitations(draft, prep.passages, prep.allowed);
  return validateDossierCandidate(
    draft,
    prep.dossierWithSources,
    opts.model,
    opts.evidenceSha256,
    prep.attested,
    undefined,
    opts.requireAllSections ?? false,
    opts.promptVersion ?? DOSSIER_PROMPT_VERSION,
  );
}

export async function writeAndCheckScriptoriumDossier(
  prep: PreparedScriptoriumDossier,
  opts: {
    model: string;
    judge?: string | undefined;
    evidenceSha256: string;
    requireAllSections?: boolean | undefined;
    promptVersion?: string | undefined;
  },
): Promise<ScriptoriumRunOutcome> {
  const validate = (d: unknown) => validateScriptoriumDraft(d, prep, opts);
  let draft = await writeScriptoriumOnce(opts.model, prep.system, prep.user);
  let verdict = validate(draft);
  let repaired = false;

  if (!verdict.ok) {
    // A repair that makes things worse is thrown away (seen in K1 run 1: a repaired intro lost its citations).
    const before = structuredClone(draft);
    const errorsBefore = verdict.errors.length;
    await repairSections(opts.model, draft, verdict.errors, prep.passages);
    verdict = validate(draft);
    if (!verdict.ok && verdict.errors.length > errorsBefore) {
      draft = before;
      verdict = validate(draft);
    }
    repaired = true;
  }

  let loop: LoopOutcome | undefined;
  if (draft && opts.judge) {
    loop = await runCheckLoop(draft, prep.passages, {
      writer: opts.model,
      judge: opts.judge,
    });
    verdict = validate(draft);
    if (!verdict.ok) loop.status = "wait";
  }

  return { draft, verdict, repaired, loop };
}

import { join } from "node:path";
import type { EnrichmentDomain, EnrichmentTargetKind } from "@palimpsest/schema";
import { SOURCE_ADAPTERS } from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import {
  ALMANAC_PASS_ID,
  ALMANAC_PROMPT_VERSION,
  runSynthesizeAlmanacs,
} from "./almanac-synthesis.ts";
import {
  ARCHIVE_PROMPT_VERSION,
  ARTIFACT_PASS_ID,
  POSTMARK_PASS_ID,
  runSynthesizeArtifacts,
  runSynthesizePostmarks,
} from "./archive-synthesis.ts";
import { BELIEF_PASS_ID, BELIEF_PROMPT_VERSION, runSynthesizeBeliefs } from "./belief-synthesis.ts";
import {
  CONFLICT_PASS_ID,
  CONFLICT_PROMPT_VERSION,
  runSynthesizeConflicts,
} from "./conflict-synthesis.ts";
import {
  DISCOVERY_PASS_ID,
  DISCOVERY_PROMPT_VERSION,
  runSynthesizeDiscoveries,
} from "./discovery-synthesis.ts";
import {
  ENTITY_PASS_ID,
  ENTITY_PROMPT_VERSION,
  runSynthesizeEntities,
} from "./entity-synthesis.ts";
import { INSIGHT_PASS_SPECS, runSynthesizeInsightTheme } from "./insight-shards.ts";
import {
  LANGUAGE_PASS_ID,
  LANGUAGE_PROMPT_VERSION,
  runSynthesizeLanguages,
} from "./language-synthesis.ts";
import { LENS_PASS_ID, LENS_PROMPT_VERSION, runSynthesizeDeepLenses } from "./lens-synthesis.ts";
import { LINKS_PASS_ID, LINKS_PROMPT_VERSION, runSynthesizeLinksGraph } from "./links-synthesis.ts";
import { PLACE_PASS_ID, PLACE_PROMPT_VERSION, runSynthesizePlaces } from "./place-synthesis.ts";
import {
  POLITY_PROMPT_VERSION,
  runSynthesizePolities,
  type SynthesizePolitiesOptions,
} from "./polity-synthesis.ts";
import {
  runSynthesizePrimarySourceBriefings,
  runSynthesizeYearZeitgeists,
  SOURCE_BRIEFING_PASS_ID,
  SOURCE_BRIEFING_PROMPT_VERSION,
  ZEITGEIST_PASS_ID,
  ZEITGEIST_PROMPT_VERSION,
} from "./primary-source-synthesis.ts";
import { runSynthesize } from "./run-synthesize.ts";
import { PROMPT_VERSION } from "./synthesis.ts";
import { runSynthesizeVoices, VOICE_PASS_ID, VOICE_PROMPT_VERSION } from "./voice-synthesis.ts";

interface EnrichmentPassSpec {
  passId: string;
  targetKind: EnrichmentTargetKind;
  domain: EnrichmentDomain;
  promptVersion: string;
  status: "active" | "planned";
  description: string;
}

const ENRICHMENT_PASS_SPECS: readonly EnrichmentPassSpec[] = [
  {
    passId: "polity.core",
    targetKind: "polity",
    domain: "core",
    promptVersion: POLITY_PROMPT_VERSION,
    status: "active",
    description:
      "Tier-1 polity broadsheet (overview, optional closerLook, turningPoints, connectedWorld) with evidence-tier caps.",
  },
  {
    passId: ALMANAC_PASS_ID,
    targetKind: "polity",
    domain: "core",
    promptVersion: ALMANAC_PROMPT_VERSION,
    status: "active",
    description:
      "Deep Realm Almanac (rulerProfiles, warsAndShocks, achievements/disachievements, culturalCuts, strangeTruths).",
  },
  {
    passId: LENS_PASS_ID,
    targetKind: "polity",
    domain: "mind",
    promptVersion: LENS_PROMPT_VERSION,
    status: "active",
    description:
      "Evidence-gated specialist lenses across Society & Coercion, Trade & Fiscal, Material & Archaeology, and Thought & Mind.",
  },
  {
    passId: "dossier.insights",
    targetKind: "dossier",
    domain: "mind",
    promptVersion: PROMPT_VERSION,
    status: "active",
    description:
      "Deep multi-discipline dossier briefings (causalChain, deepInsights, mythVsEvidence, archivalSilences, contrasts).",
  },
  {
    passId: PLACE_PASS_ID,
    targetKind: "place",
    domain: "core",
    promptVersion: PLACE_PROMPT_VERSION,
    status: "active",
    description: "Chandler urban hubs & archaeological site stratigraphy overviews.",
  },
  {
    passId: ENTITY_PASS_ID,
    targetKind: "entity",
    domain: "core",
    promptVersion: ENTITY_PROMPT_VERSION,
    status: "active",
    description:
      "Fluent, unsanitized biographies & portraits for people, events, works, and places.",
  },
  {
    passId: ARTIFACT_PASS_ID,
    targetKind: "archive",
    domain: "material",
    promptVersion: ARCHIVE_PROMPT_VERSION,
    status: "active",
    description: "Museum objects, coins, hoards, ceramics, textiles, and arms dot stories.",
  },
  {
    passId: POSTMARK_PASS_ID,
    targetKind: "archive",
    domain: "mind",
    promptVersion: ARCHIVE_PROMPT_VERSION,
    status: "active",
    description:
      "Human context cards for Paper Lanterns historical letters and correspondence routes.",
  },
  {
    passId: LANGUAGE_PASS_ID,
    targetKind: "language",
    domain: "society",
    promptVersion: LANGUAGE_PROMPT_VERSION,
    status: "active",
    description:
      "Glottolog language and family-homeland micro-histories with script & sovereignty links.",
  },
  {
    passId: CONFLICT_PASS_ID,
    targetKind: "conflict",
    domain: "core",
    promptVersion: CONFLICT_PROMPT_VERSION,
    status: "active",
    description:
      "Global battles, sieges, wars, rebellions, plagues, famines & earth disasters for the Shocks lens.",
  },
  {
    passId: BELIEF_PASS_ID,
    targetKind: "belief",
    domain: "mind",
    promptVersion: BELIEF_PROMPT_VERSION,
    status: "active",
    description:
      "Global sacred sites, script birthplaces, monasteries, universities & pilgrimage hubs for the Beliefs lens.",
  },
  {
    passId: VOICE_PASS_ID,
    targetKind: "voice",
    domain: "mind",
    promptVersion: VOICE_PROMPT_VERSION,
    status: "active",
    description:
      "Primary historical voices (inscriptions, chronicles, travelogues, letters, poems, treatises) across all eras for the Voices lens.",
  },
  {
    passId: DISCOVERY_PASS_ID,
    targetKind: "discovery",
    domain: "mind",
    promptVersion: DISCOVERY_PROMPT_VERSION,
    status: "active",
    description:
      "208 breakthroughs in math, science, medicine, invention, art, literature, philosophy & mavericks for the Craft, Science & Art lens.",
  },
  {
    passId: LINKS_PASS_ID,
    targetKind: "polity",
    domain: "links",
    promptVersion: LINKS_PROMPT_VERSION,
    status: "active",
    description:
      "Canonical slug-verified cross-polity edges (trade, war, diplomacy, vassalage, faith, science).",
  },
  {
    passId: SOURCE_BRIEFING_PASS_ID,
    targetKind: "dossier",
    domain: "mind",
    promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
    status: "active",
    description:
      "Primary-source reading notes (fromTheSource) across dossiers, polities, and landmark Culture works.",
  },
  {
    passId: ZEITGEIST_PASS_ID,
    targetKind: "zeitgeist",
    domain: "mind",
    promptVersion: ZEITGEIST_PROMPT_VERSION,
    status: "active",
    description:
      "Cross-continental Year Zeitgeist cultural syntheses spanning BCE to 20th-century pivotal years.",
  },
  ...INSIGHT_PASS_SPECS.map((spec) => ({
    passId: spec.passId,
    targetKind: spec.targetKind,
    domain: spec.domain,
    promptVersion: spec.promptVersion,
    status: "active" as const,
    description: spec.description,
  })),
  {
    passId: "lens.society",
    targetKind: "polity",
    domain: "society",
    promptVersion: "society-v1.0",
    status: "planned",
    description: "Lived social order: labor, slavery, caste, gender rules, peasant tax, coercion.",
  },
  {
    passId: "lens.exchange",
    targetKind: "polity",
    domain: "exchange",
    promptVersion: "exchange-v1.0",
    status: "planned",
    description: "Fiscal plumbing: coinage, tribute systems, maritime/caravan corridors, guilds.",
  },
  {
    passId: "lens.material",
    targetKind: "polity",
    domain: "material",
    promptVersion: "material-v1.0",
    status: "planned",
    description: "Archaeology & material culture: monuments, inscriptions, shipwrecks, mints.",
  },
  {
    passId: "lens.mind",
    targetKind: "polity",
    domain: "mind",
    promptVersion: "mind-v1.0",
    status: "planned",
    description: "Thought, jurisprudence, ritual, psychology, and surviving primary voices.",
  },
];

export interface EnrichOptions extends SynthesizePolitiesOptions {
  passId?: string | undefined;
  list?: boolean | undefined;
  scope?: readonly string[] | undefined;
}

function resolvePinnedCount(
  spec: EnrichmentPassSpec,
  counts: ReturnType<Vault["getEnrichmentCounts"]>,
): number {
  if (spec.passId === "polity.core") return counts.polities;
  if (spec.passId === "dossier.insights") return counts.dossiers;
  if (spec.passId === SOURCE_BRIEFING_PASS_ID) {
    return counts.passes
      .filter((p) => p.passId === spec.passId && p.promptVersion === spec.promptVersion)
      .reduce((sum, p) => sum + p.count, 0);
  }
  const hit = counts.passes.find(
    (p) => p.passId === spec.passId && p.promptVersion === spec.promptVersion,
  );
  return hit ? hit.count : 0;
}

function printPassCatalog(rootDir: string): void {
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const counts = vault.getEnrichmentCounts();
    console.log("Palimpsest — Multi-Pass Agent Enrichment Registry:");
    for (const spec of ENRICHMENT_PASS_SPECS) {
      const pinned = resolvePinnedCount(spec, counts);
      console.log(
        `  - ${spec.passId.padEnd(17)} [${spec.status.padEnd(7)}] scope=${spec.targetKind.padEnd(7)} domain=${spec.domain.padEnd(8)} ver=${spec.promptVersion.padEnd(11)} pinned=${pinned} · ${spec.description}`,
      );
    }
    console.log("\nPalimpsest — Declarative Source Adapters:");
    for (const adapter of SOURCE_ADAPTERS) {
      console.log(
        `  - ${adapter.id.padEnd(19)} [${adapter.status.padEnd(7)}] cat=${adapter.category.padEnd(15)} basis=${adapter.pdBasis.padEnd(12)} · ${adapter.label} (${adapter.licenseLabel})`,
      );
    }
  } finally {
    vault.close();
  }
}

function toDossierSynthesizeOpts(opts: EnrichOptions) {
  return {
    rootDir: opts.rootDir ?? process.cwd(),
    modelSpec: opts.modelSpec,
    noCritique: true,
    reasoningEffort: opts.reasoningEffort,
    maxUsd: opts.maxUsd,
    slugs: opts.slugs,
    concurrency: opts.concurrency,
    force: opts.force,
    replaceBanned: opts.replaceBanned,
    batchAnthropic: opts.batch,
    batchId: opts.batchId,
    dryRun: opts.dryRun,
  };
}

const PASS_RUNNERS: Readonly<Record<string, (opts: EnrichOptions) => Promise<unknown>>> = {
  "polity.core": (opts) => runSynthesizePolities(opts),
  [ALMANAC_PASS_ID]: (opts) => runSynthesizeAlmanacs(opts),
  [LENS_PASS_ID]: (opts) => runSynthesizeDeepLenses(opts),
  [PLACE_PASS_ID]: (opts) => runSynthesizePlaces(opts),
  [ENTITY_PASS_ID]: (opts) => runSynthesizeEntities(opts),
  [ARTIFACT_PASS_ID]: (opts) => runSynthesizeArtifacts(opts),
  [POSTMARK_PASS_ID]: (opts) => runSynthesizePostmarks(opts),
  [LANGUAGE_PASS_ID]: (opts) => runSynthesizeLanguages(opts),
  [CONFLICT_PASS_ID]: (opts) => runSynthesizeConflicts(opts),
  [BELIEF_PASS_ID]: (opts) => runSynthesizeBeliefs(opts),
  [VOICE_PASS_ID]: (opts) => runSynthesizeVoices(opts),
  [DISCOVERY_PASS_ID]: (opts) => runSynthesizeDiscoveries(opts),
  [LINKS_PASS_ID]: (opts) => runSynthesizeLinksGraph(opts),
  [SOURCE_BRIEFING_PASS_ID]: (opts) => runSynthesizePrimarySourceBriefings(opts),
  [ZEITGEIST_PASS_ID]: (opts) => runSynthesizeYearZeitgeists(opts),
  ...Object.fromEntries(
    INSIGHT_PASS_SPECS.map((spec) => [
      spec.passId,
      (opts: EnrichOptions) => runSynthesizeInsightTheme(spec.theme, opts),
    ]),
  ),
  "dossier.insights": (opts) => runSynthesize(toDossierSynthesizeOpts(opts)),
};

/**
 * Unified multi-pass enrichment dispatcher backed by Vault `enrichment_passes` + domain synthesizers.
 */
export async function runEnrich(opts: EnrichOptions = {}): Promise<void> {
  const rootDir = opts.rootDir ?? process.cwd();
  if (opts.list || !opts.passId) {
    printPassCatalog(rootDir);
    return;
  }

  const spec = ENRICHMENT_PASS_SPECS.find((s) => s.passId === opts.passId);
  if (!spec) {
    const valid = ENRICHMENT_PASS_SPECS.map((s) => s.passId).join(", ");
    throw new Error(`Unknown enrichment pass "${opts.passId}". Valid passes: ${valid}`);
  }
  if (spec.status === "planned") {
    console.log(
      `Pass "${spec.passId}" (scope=${spec.targetKind}, domain=${spec.domain}, version=${spec.promptVersion}) is registered as planned schema work and not yet active.`,
    );
    return;
  }
  const runner = PASS_RUNNERS[spec.passId];
  if (runner) await runner(opts);
}

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  type Dossier,
  type EraTileId,
  eraTileIdForYear,
  MAP_LENSES,
  type MapLens,
  type SynthesisOverlay,
  WORLD_REGIONS,
  type WorldRegion,
} from "@palimpsest/schema";
import { loadLocalArchivesCorpus } from "../../sources/index.ts";
import { Vault } from "../../vault/index.ts";
import { buildSeedContent } from "../catalogs/dossiers/seed-dossiers.ts";
import { isBannedModel } from "../llm-batch.ts";

/**
 * Coverage Matrix & Growth Planner (BUILD_PLAN §10.2 part 6, slice K6): computes an
 * 8-region × 4-era grid, model provenance audit, and evidence-readiness ranking so
 * batch runs target banned-model rewrites and regional/lens gaps instead of ad-hoc picks.
 */

const ERAS: readonly EraTileId[] = ["ancient", "medieval", "early-modern", "modern"];
const FAIRNESS_FLOOR = 3;

type EvidenceReadiness = "rich" | "medium" | "sparse";

interface CoverageCell {
  region: WorldRegion;
  era: EraTileId;
  dossierCount: number;
  bannedCount: number;
  richCount: number;
  byLens: Record<MapLens, number>;
  underCovered: boolean;
}

interface RankedRewrite {
  slug: string;
  region: WorldRegion;
  era: EraTileId;
  model: string;
  readiness: EvidenceReadiness;
}

interface CoveragePlan {
  generatedAt: string;
  totalDossiers: number;
  byModel: Record<string, number>;
  readinessCounts: Record<EvidenceReadiness, number>;
  matrix: CoverageCell[];
  worklist: {
    rewriteBanned: RankedRewrite[];
    fillGaps: Array<{
      region: WorldRegion;
      era: EraTileId;
      dossierCount: number;
      missingLenses: MapLens[];
    }>;
    waitingForEvidence: Array<{ slug: string; region: WorldRegion; era: EraTileId }>;
  };
}

function emptyLensCounts(): Record<MapLens, number> {
  return Object.fromEntries(MAP_LENSES.map((l) => [l, 0])) as Record<MapLens, number>;
}

function classifyReadiness(dossier: Dossier): EvidenceReadiness {
  let score = 0;
  if (dossier.voices.length > 0) score += 1;
  if ((dossier.multilingualPerspectives?.length ?? 0) >= 2) score += 1;
  if (dossier.entities.length >= 3) score += 1;
  if (dossier.connections.length >= 2) score += 1;
  if (dossier.archivalTable) score += 1;
  if (Object.keys(dossier.facetBriefings ?? {}).length >= 2) score += 1;
  if (score >= 4) return "rich";
  if (score >= 2) return "medium";
  return "sparse";
}

function dossierLenses(dossier: Dossier): Set<MapLens> {
  const out = new Set<MapLens>(["peoples"]);
  for (const arc of dossier.connections) {
    for (const l of arc.lenses) out.add(l);
  }
  if (dossier.voices.length > 0 || dossier.facetBriefings?.voices) out.add("voices");
  if (dossier.facetBriefings?.exchange || dossier.facetBriefings?.["daily-life"]) {
    out.add("routes");
  }
  if (dossier.facetBriefings?.beliefs) out.add("beliefs");
  if (dossier.facetBriefings?.conflict || dossier.facetBriefings?.earth) out.add("shocks");
  if (dossier.facetBriefings?.craft) out.add("craft");
  return out;
}

const READINESS_RANK: Record<EvidenceReadiness, number> = { rich: 3, medium: 2, sparse: 1 };

function initMatrixCells(): Map<string, CoverageCell> {
  const cells = new Map<string, CoverageCell>();
  for (const region of WORLD_REGIONS) {
    for (const era of ERAS) {
      cells.set(`${region}|${era}`, {
        region,
        era,
        dossierCount: 0,
        bannedCount: 0,
        richCount: 0,
        byLens: emptyLensCounts(),
        underCovered: true,
      });
    }
  }
  return cells;
}

function recordDossierCell(
  cell: CoverageCell | undefined,
  dossier: Dossier,
  banned: boolean,
  readiness: EvidenceReadiness,
): void {
  if (!cell) return;
  cell.dossierCount += 1;
  if (banned) cell.bannedCount += 1;
  if (readiness === "rich") cell.richCount += 1;
  for (const l of dossierLenses(dossier)) cell.byLens[l] += 1;
}

/** @internal exported for tests */
export function buildCoveragePlan(
  dossiers: readonly Dossier[],
  synthesesBySlug: ReadonlyMap<string, SynthesisOverlay>,
): CoveragePlan {
  const cells = initMatrixCells();
  const byModel: Record<string, number> = {};
  const readinessCounts: Record<EvidenceReadiness, number> = { rich: 0, medium: 0, sparse: 0 };
  const rewriteBanned: RankedRewrite[] = [];
  const waitingForEvidence: Array<{ slug: string; region: WorldRegion; era: EraTileId }> = [];

  for (const d of dossiers) {
    const era = eraTileIdForYear(d.focalYear);
    const overlay = synthesesBySlug.get(d.slug);
    const model = overlay?.model ?? "none";
    const banned = overlay ? isBannedModel(model) : false;
    const readiness = classifyReadiness(d);

    byModel[model] = (byModel[model] ?? 0) + 1;
    readinessCounts[readiness] += 1;
    recordDossierCell(cells.get(`${d.region}|${era}`), d, banned, readiness);
    if (banned) rewriteBanned.push({ slug: d.slug, region: d.region, era, model, readiness });
    if (readiness === "sparse") waitingForEvidence.push({ slug: d.slug, region: d.region, era });
  }

  const matrix = [...cells.values()].map((c) => ({
    ...c,
    underCovered: c.dossierCount < FAIRNESS_FLOOR,
  }));
  const regionTotals = new Map<WorldRegion, number>();
  for (const c of matrix) {
    regionTotals.set(c.region, (regionTotals.get(c.region) ?? 0) + c.dossierCount);
  }

  rewriteBanned.sort(
    (a, b) =>
      READINESS_RANK[b.readiness] - READINESS_RANK[a.readiness] ||
      (regionTotals.get(a.region) ?? 0) - (regionTotals.get(b.region) ?? 0) ||
      a.slug.localeCompare(b.slug),
  );

  const fillGaps = matrix
    .map((c) => ({
      region: c.region,
      era: c.era,
      dossierCount: c.dossierCount,
      missingLenses: MAP_LENSES.filter((l) => c.byLens[l] === 0),
    }))
    .filter((g) => g.dossierCount < FAIRNESS_FLOOR || g.missingLenses.length > 0);

  return {
    generatedAt: new Date().toISOString(),
    totalDossiers: dossiers.length,
    byModel,
    readinessCounts,
    matrix,
    worklist: { rewriteBanned, fillGaps, waitingForEvidence },
  };
}

export async function runKnowledgePlanCommand(rootDir = process.cwd()): Promise<CoveragePlan> {
  const vault = new Vault(join(rootDir, "data/vault"));
  try {
    const { dossiers } = await buildSeedContent(vault, loadLocalArchivesCorpus().excerpts, {
      applySynthesis: false,
    });
    const syntheses = new Map<string, SynthesisOverlay>();
    for (const d of dossiers) {
      const overlay = await vault.getSynthesis(d.slug);
      if (overlay) syntheses.set(d.slug, overlay);
    }
    const plan = buildCoveragePlan(dossiers, syntheses);
    const outPath = join(rootDir, "data/research/coverage-plan.json");
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${JSON.stringify(plan, null, 2)}\n`);
    console.log(
      `Coverage plan: ${plan.totalDossiers} dossiers · readiness(rich=${plan.readinessCounts.rich}, medium=${plan.readinessCounts.medium}, sparse=${plan.readinessCounts.sparse}) · rewriteBanned=${plan.worklist.rewriteBanned.length} · gapCells=${plan.worklist.fillGaps.length} -> ${outPath}`,
    );
    return plan;
  } finally {
    vault.close();
  }
}

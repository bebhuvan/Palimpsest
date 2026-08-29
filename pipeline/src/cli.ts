#!/usr/bin/env bun
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Commands land with their slices:
// fixtures check at ⑥–⑦, publish/verify at ⑨.
import { fileURLToPath } from "node:url";
import { YearDossierSchema } from "@palimpsest/contracts/schemas";
import { SnapshotCache } from "./cache";
import { compileYearDossier, loadYearProsePack } from "./compose/year";
import { diffJson, formatDiffs, loadGoldenChronicles, loadProseCells } from "./fixtures";
import { pinRevision } from "./sources/wikipedia";

const name = "palimpsest";
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

async function fixturesCheck(): Promise<number> {
  const golden = `${repoRoot}fixtures/golden`;
  try {
    const chronicles = await loadGoldenChronicles(`${golden}/chronicles`);
    for (const c of chronicles) {
      console.log(
        `chronicle ${c.chronicleId} rev ${c.revisionId} — ${c.entries.length} entries, pinned ${c.contentChecksum.slice(0, 12)}…`,
      );
    }
    const proseFiles = await loadProseCells(`${golden}/prose-cells`);
    const cellCount = proseFiles.reduce((n, f) => n + f.cells.length, 0);
    console.log(`prose cells: ${proseFiles.length} files, ${cellCount} cells`);

    // Differential (I11): the compiler must reproduce the frozen dream dossier
    // from records + the projected editorial pack.
    const chronicle1543 = chronicles.find((c) => c.year === 1543);
    if (!chronicle1543) throw new Error("golden chronicle for 1543 not found");
    const baseline = YearDossierSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/year-1543.json`).json(),
    );
    const pack = loadYearProsePack(baseline, chronicle1543);
    const compiled = compileYearDossier(pack, chronicle1543);
    const diffs = diffJson(compiled, baseline);
    if (diffs.length > 0) {
      console.error(`differential /year/1543 FAILED:\n${formatDiffs(diffs)}`);
      return 1;
    }
    console.log(
      `differential /year/1543: green — compiler reproduces the frozen page (${baseline.register.length} register lines, threads compiled from ${chronicle1543.entries.length} records)`,
    );
    return 0;
  } catch (err) {
    console.error(`fixtures check FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function sourcesPin(year: number): Promise<number> {
  try {
    const chronicles = await loadGoldenChronicles(`${repoRoot}fixtures/golden/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const cache = new SnapshotCache(`${repoRoot}data/raw`);
    for (const ref of chronicle.sourceRefs) {
      const entry = await pinRevision(
        {
          sourceId: ref.sourceId,
          recordId: ref.recordId,
          title: ref.title,
          url: ref.url,
          version: ref.version,
          checksumSha256: ref.checksumSha256,
        },
        cache,
      );
      console.log(
        `pinned ${ref.sourceId}:${ref.recordId} "${ref.title}" rev ${ref.version} → sha256 ${entry.sha256.slice(0, 12)}…`,
      );
    }
    return 0;
  } catch (err) {
    console.error(`sources pin FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (!command || command === "help") {
    console.log(`usage: ${name} <command>

commands:
  fixtures check   load golden fixtures + differential baselines (I11)
  sources pin <year>  fetch + verify + cache the chronicle's pinned source revisions
  help             show this message`);
    process.exit(0);
  }
  if (command === "fixtures" && process.argv[3] === "check") {
    process.exit(await fixturesCheck());
  }
  if (command === "sources" && process.argv[3] === "pin") {
    const year = Number(process.argv[4]);
    if (!Number.isInteger(year)) {
      console.error("usage: sources pin <year>");
      process.exit(1);
    }
    process.exit(await sourcesPin(year));
  }
  console.error(`unknown command: ${command} (not built yet — see BUILD_PLAN §9)`);
  process.exit(1);
}

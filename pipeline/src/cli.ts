#!/usr/bin/env bun
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Commands land with their slices:
// fixtures check at ⑥, publish/verify at ⑨.
import { fileURLToPath } from "node:url";
import { loadGoldenChronicles, loadProseCells } from "./fixtures";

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

    // Differential comparison against real compiler output lands at ⑦; today the
    // honest claim is only that the baselines load and parse.
    const baseline = await Bun.file(`${repoRoot}fixtures/dream/year-1543.json`).json();
    console.log(
      `differential baseline (dream /year/1543): loads OK, ${Object.keys(baseline).length} top-level keys`,
    );
    return 0;
  } catch (err) {
    console.error(`fixtures check FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (!command || command === "help") {
    console.log(`usage: ${name} <command>

commands:
  fixtures check   load golden fixtures + differential baselines (I11)
  help             show this message`);
    process.exit(0);
  }
  if (command === "fixtures" && process.argv[3] === "check") {
    process.exit(await fixturesCheck());
  }
  console.error(`unknown command: ${command} (not built yet — see BUILD_PLAN §9)`);
  process.exit(1);
}

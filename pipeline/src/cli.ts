#!/usr/bin/env bun
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Commands land with their slices:
// fixtures check at ⑥–⑦, publish/verify at ⑨.
import { fileURLToPath } from "node:url";
import { PlaceMomentSidebarSchema, YearDossierSchema } from "@palimpsest/contracts/schemas";
import { providerConfigFromEnv } from "@palimpsest/llm";
import { SnapshotCache } from "./cache";
import { compilePlaceSidebar } from "./compose/place";
import { compileYearDossier } from "./compose/year";
import {
  diffJson,
  formatDiffs,
  loadGoldenChronicles,
  loadPlaceProsePack,
  loadProseCells,
  loadYearProsePack,
} from "./fixtures";
import { auditLaneRun } from "./prose/audit";
import { generateYearProse, structureFromDossier } from "./prose/year";
import {
  buildRelease,
  verifyBuild,
  verifyReleaseTree,
  writeLatestPointer,
  writeReleaseFiles,
} from "./publish";
import { buildTiles, verifyTilesTree } from "./publish/tiles";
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

    // Differential (I11): the place compiler must reproduce the frozen dream
    // briefing — the sidebar surface of the place-briefing family.
    const placeBaseline = PlaceMomentSidebarSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/place-constantinople-1453.json`).json(),
    );
    const placeCompiled = compilePlaceSidebar(loadPlaceProsePack(placeBaseline));
    const placeDiffs = diffJson(placeCompiled, placeBaseline);
    if (placeDiffs.length > 0) {
      console.error(`differential /place/constantinople/1453 FAILED:\n${formatDiffs(placeDiffs)}`);
      return 1;
    }
    console.log(
      `differential /place/constantinople/1453: green — compiler reproduces the frozen briefing (${placeBaseline.constellation.people.length} people, ${placeBaseline.delta.entries.length} strip entries)`,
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

/**
 * Run the prose lane on one year (P0b ⑧). The frozen dream dossier supplies the
 * page's editorial structure ONLY (register lines, allowed doors, state and
 * thread specs — never prose); the lane writes lede/throughline/register prose
 * from the pinned evidence packet under I7 gates. Outputs under data/prose/.
 */
async function proseYear(year: number): Promise<number> {
  try {
    const chronicles = await loadGoldenChronicles(`${repoRoot}fixtures/golden/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const dreamPath = `${repoRoot}fixtures/dream/year-${year}.json`;
    if (!(await Bun.file(dreamPath).exists())) {
      throw new Error(
        `no dream baseline at fixtures/dream/year-${year}.json — the editorial structure must come from an approved page`,
      );
    }
    const dream = YearDossierSchema.parse(await Bun.file(dreamPath).json());
    const { structure, editorial } = structureFromDossier(dream);

    const result = await generateYearProse(chronicle, structure, `${repoRoot}data/raw`, {
      config: providerConfigFromEnv(),
      // Applies to EVERY call: the argument call and each register line. The
      // join + hedge gates make the argument call the slow one to converge.
      attempts: 12,
    });
    const { evidence } = result;

    const pack = {
      year,
      ...result.pack,
      state: editorial.state,
      born: editorial.born,
      died: editorial.died,
      places: editorial.places,
    };
    const compiled = compileYearDossier(pack, chronicle);

    const outDir = `${repoRoot}data/prose`;
    await mkdir(outDir, { recursive: true });
    const runFile = join(outDir, `year-${year}.prose.json`);
    await Bun.write(runFile, `${JSON.stringify({ year, ...result, evidence }, null, 2)}\n`);
    await Bun.write(join(outDir, `year-${year}.pack.json`), `${JSON.stringify(pack, null, 2)}\n`);
    await Bun.write(
      join(outDir, `year-${year}.dossier.json`),
      `${JSON.stringify(compiled, null, 2)}\n`,
    );
    console.log(
      `prose year ${year}: gated green in ${result.attemptsUsed} attempt(s) — ` +
        `${result.usage.promptTokens} prompt + ${result.usage.completionTokens} completion tokens, ` +
        `model ${result.provenance.model}, evidence ${result.provenance.evidenceChecksumSha256.slice(0, 12)}…`,
    );
    console.log(
      `run: ${runFile}\ndossier compiled: year-${year}.dossier.json (eyeball against the dream)`,
    );
    return 0;
  } catch (err) {
    console.error(`prose year FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** Fusion audit (I8) over a lane run file. Exit 2 = tripwire: halt the lane. */
async function proseAudit(runPath: string, sample: number): Promise<number> {
  try {
    const config = providerConfigFromEnv();
    // I8: a different model grades the sample than wrote it. With one key, set
    // PROSE_AUDIT_MODEL to the grader; default is the lane model under a
    // different prompt (V1's approximation), recorded in the changelog.
    const grader = { ...config, model: process.env.PROSE_AUDIT_MODEL ?? config.model };
    const run = (await Bun.file(runPath).json()) as Parameters<typeof auditLaneRun>[0];
    const report = await auditLaneRun(run, { config: grader, sample });
    const reportPath = runPath.replace(/\.prose\.json$/, ".audit.json");
    await Bun.write(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
      `fusion audit (${runPath}): sampled ${report.sampled} — ` +
        `supported ${report.counts.supported}, fused ${report.counts.fused}, ` +
        `hedge_dropped ${report.counts.hedge_dropped}, unsupported ${report.counts.unsupported}`,
    );
    for (const verdict of report.verdicts) {
      if (verdict.grade !== "supported") {
        console.log(`  [${verdict.grade}] ${verdict.cellId}: ${verdict.sentence}`);
        console.log(`    ↳ ${verdict.reason}`);
      }
    }
    console.log(`report: ${reportPath}`);
    console.log(
      `fused per 100 sampled: ${report.fusedPer100} (tripwire at >4) — ${report.halt ? "HALT: change the prompt or the gate before shipping this lane" : "pass"}`,
    );
    return report.halt ? 2 : 0;
  } catch (err) {
    console.error(`prose audit FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Build the publishable release for one year (P0b ⑨). Owner decision ⑨: the
 * release compiles from the golden chronicle + the FROZEN DREAM editorial pack
 * (owner-approved at ⑤) — the exact path the fixture differential proves. The
 * pack projection is therefore a production input until a lane run ships (the
 * I8 audit passed at 3.3/100 on 2026-08-30, un-halting the lane — but that run
 * predates the strengthened hedge gate, so a FRESH gated run is required
 * before any model prose ships). The frozen pack remains the release source,
 * so shipped model prose is none and the scoreboard's fusion rate is null.
 */
async function publishBuild(year: number): Promise<number> {
  try {
    const golden = `${repoRoot}fixtures/golden`;
    const chronicles = await loadGoldenChronicles(`${golden}/chronicles`);
    const chronicle = chronicles.find((c) => c.year === year);
    if (!chronicle) throw new Error(`no golden chronicle for ${year}`);
    const baseline = YearDossierSchema.parse(
      await Bun.file(`${repoRoot}fixtures/dream/year-${year}.json`).json(),
    );
    const pack = loadYearProsePack(baseline, chronicle);
    const dossier = compileYearDossier(pack, chronicle);

    const built = await buildRelease({
      dossier,
      sourceRevisions: chronicle.sourceRefs,
      createdAt: new Date().toISOString(),
      fusionRatePer100: null,
    });
    const root = `${repoRoot}data/builds`;
    // Fail-closed order: the build must prove itself BEFORE the pointer arms.
    await writeReleaseFiles(root, built);
    const report = await verifyBuild(root, built.manifest.buildId);
    await writeLatestPointer(root, built);

    const sb = report.manifest.scoreboard;
    console.log(`published build ${report.manifest.buildId} (verified fail-closed):`);
    for (const file of built.files) console.log(`  ${file.key} (${file.bytes.length} bytes)`);
    console.log(`  latest.json → ${report.manifest.buildId}`);
    console.log(
      `scoreboard: yearPages ${sb.yearPages}, proseWords ${sb.proseWords}, ` +
        `fusionRatePer100 ${sb.fusionRatePer100} (no model prose shipped yet)`,
    );
    console.log(
      `sources: ${report.manifest.sourceRevisions.map((r) => `${r.sourceId}:${r.recordId}@${r.version}`).join(", ")}`,
    );
    console.log(`next: bun pipeline/src/cli.ts publish sync`);
    return 0;
  } catch (err) {
    console.error(`publish build FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

async function publishVerify(root: string): Promise<number> {
  try {
    const report = await verifyReleaseTree(root);
    console.log(
      `verify ${root}: green — ${report.manifest.buildId}, ` +
        `${report.manifest.artifacts.length} artifact(s) — checksums verified; scoreboard counts re-measured, fusion rate as reported by the lane audit`,
    );
    return 0;
  } catch (err) {
    console.error(`publish verify FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/**
 * Locate a node executable for spawning node CLIs (wrangler). Snap-packaged bun
 * scrubs PATH, so version-manager installs (fnm/nvm) are invisible to children;
 * probe the usual locations under the real home before giving up.
 */
async function resolveNode(): Promise<string> {
  const onPath = Bun.which("node");
  if (onPath) return onPath;
  const home = process.env.SNAP_REAL_HOME ?? process.env.HOME;
  // Snap confinement denies directory listing, so probe exact paths: version
  // managers' default aliases first, then common locations.
  const candidates = [
    `${home}/.local/share/fnm/aliases/default/bin/node`,
    `${home}/.nvm/current/bin/node`,
    `${home}/.volta/bin/node`,
    `${home}/.local/bin/node`,
    "/usr/local/bin/node",
    "/usr/bin/node",
  ];
  for (const candidate of candidates) {
    if (await Bun.file(candidate).exists()) return candidate;
  }
  throw new Error(
    "node not found on PATH or at a known default-alias location — needed for wrangler",
  );
}

/** R2 sync (builds/<id>/… immutable, then latest.json LAST). Wrangler puts each object. */
async function publishSync(root: string, dryRun: boolean): Promise<number> {
  try {
    await verifyReleaseTree(root);
    const node = await resolveNode();
    const pointer = (await Bun.file(join(root, "latest.json")).json()) as { buildId: string };
    const buildDir = join(root, "builds", pointer.buildId);
    const keys: string[] = [];
    for await (const rel of new Bun.Glob("**/*.json").scan({ cwd: buildDir, onlyFiles: true })) {
      keys.push(`builds/${pointer.buildId}/${rel}`);
    }
    keys.push("latest.json"); // the pointer goes last: readers never see a half build

    for (const key of keys) {
      const abs = join(root, key);
      if (dryRun) {
        console.log(`dry-run: would put palimpsest-data/${key} ← ${abs}`);
        continue;
      }
      const proc = Bun.spawnSync({
        cmd: [
          node,
          join(repoRoot, "node_modules", "wrangler", "bin", "wrangler.js"),
          "r2",
          "object",
          "put",
          `palimpsest-data/${key}`,
          "--file",
          abs,
          "--content-type",
          "application/json",
          "--remote",
          "-y",
        ],
        // Snap-packaged bun remaps HOME into its sandbox; wrangler's credentials
        // live in the real one. No-op outside snap installs.
        env: { ...process.env, HOME: process.env.SNAP_REAL_HOME ?? process.env.HOME },
        stdout: "inherit",
        stderr: "inherit",
      });
      if (proc.exitCode !== 0) {
        throw new Error(`wrangler put failed for ${key} (exit ${proc.exitCode})`);
      }
      console.log(`put palimpsest-data/${key}`);
    }
    console.log(
      `synced ${keys.length} object(s)${dryRun ? " (dry-run, nothing written)" : " — latest.json last, atomic for readers"}`,
    );
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Snap-confined bun may be unable to spawn wrangler at all (EACCES on
    // posix_spawn). Fail loudly, never half-synced: the operator runs the puts
    // from an unconfined shell, in the printed order (pointer last).
    if (/EACCES|posix_spawn/.test(message)) {
      console.error(`publish sync BLOCKED by environment confinement: ${message}`);
      console.error("run these from an unconfined shell, in order:");
      const pointer = (await Bun.file(join(root, "latest.json")).json()) as { buildId: string };
      const buildDir = join(root, "builds", pointer.buildId);
      for await (const rel of new Bun.Glob("**/*.json").scan({ cwd: buildDir, onlyFiles: true })) {
        console.error(
          `  npx wrangler r2 object put palimpsest-data/builds/${pointer.buildId}/${rel} --file ${join(buildDir, rel)} --content-type application/json --remote -y`,
        );
      }
      console.error(
        `  npx wrangler r2 object put palimpsest-data/latest.json --file ${join(root, "latest.json")} --content-type application/json --remote -y`,
      );
      return 1;
    }
    console.error(`publish sync FAILED: ${message}`);
    return 1;
  }
}

/**
 * Build the tiles family (P1 ⑩): Cliopatria → per-era PMTiles + land base,
 * content-addressed under data/tiles/, fail-closed verified before anything
 * syncs. The manifest is the pointer — written last, only after every tileset
 * verified.
 */
async function tilesBuild(): Promise<number> {
  try {
    const cache = new SnapshotCache(`${repoRoot}data/raw`);
    const manifest = await buildTiles({ cache, outRoot: `${repoRoot}data` });
    await verifyTilesTree(`${repoRoot}data`);
    console.log(`tiles built (verified fail-closed):`);
    for (const era of manifest.eras) {
      console.log(
        `  ${era.id} ${era.startYear}–${era.endYear}: ${era.file} ` +
          `${(era.bytes / 1024 / 1024).toFixed(1)}MB, ${era.featureCount} polities`,
      );
    }
    console.log(
      `  ${manifest.base.id}: ${manifest.base.file} ${(manifest.base.bytes / 1024 / 1024).toFixed(1)}MB`,
    );
    for (const s of manifest.sources) {
      console.log(
        `  source ${s.sourceId}:${s.recordId}@${s.version} → ${s.checksumSha256.slice(0, 12)}…`,
      );
    }
    console.log(`next: bun pipeline/src/cli.ts tiles sync`);
    return 0;
  } catch (err) {
    console.error(`tiles build FAILED: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

/** R2 sync for tiles: content-addressed .pmtiles first, the manifest LAST. */
async function tilesSync(dryRun: boolean): Promise<number> {
  const putOrder = async (): Promise<Array<{ key: string; abs: string; type: string }>> => {
    await verifyTilesTree(`${repoRoot}data`);
    const manifest = (await Bun.file(`${repoRoot}data/tiles/manifest.json`).json()) as {
      eras: { file: string }[];
      base: { file: string };
    };
    const files = [...manifest.eras.map((e) => e.file), manifest.base.file];
    const puts = files.map((file) => ({
      key: file,
      abs: join(repoRoot, "data", file),
      type: "application/vnd.pmtiles",
    }));
    puts.push({
      key: "tiles/manifest.json",
      abs: `${repoRoot}data/tiles/manifest.json`,
      type: "application/json",
    });
    return puts;
  };
  try {
    const node = await resolveNode();
    const puts = await putOrder();
    for (const put of puts) {
      if (dryRun) {
        console.log(`dry-run: would put palimpsest-data/${put.key} ← ${put.abs}`);
        continue;
      }
      const proc = Bun.spawnSync({
        cmd: [
          node,
          join(repoRoot, "node_modules", "wrangler", "bin", "wrangler.js"),
          "r2",
          "object",
          "put",
          `palimpsest-data/${put.key}`,
          "--file",
          put.abs,
          "--content-type",
          put.type,
          "--remote",
          "-y",
        ],
        env: { ...process.env, HOME: process.env.SNAP_REAL_HOME ?? process.env.HOME },
        stdout: "inherit",
        stderr: "inherit",
      });
      if (proc.exitCode !== 0) {
        throw new Error(`wrangler put failed for ${put.key} (exit ${proc.exitCode})`);
      }
      console.log(`put palimpsest-data/${put.key}`);
    }
    console.log(
      `tiles synced${dryRun ? " (dry-run, nothing written)" : " — manifest last, atomic for readers"}`,
    );
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Same confinement escape hatch as publish sync: fail loudly, print the
    // exact ordered puts for an unconfined shell, manifest last.
    if (/EACCES|posix_spawn|not found/i.test(message)) {
      console.error(`tiles sync BLOCKED by environment confinement: ${message}`);
      console.error("run these from an unconfined shell, in order:");
      try {
        for (const put of await putOrder()) {
          console.error(
            `  npx wrangler r2 object put palimpsest-data/${put.key} --file ${put.abs} --content-type ${put.type} --remote -y`,
          );
        }
      } catch {
        console.error("  (no tiles manifest to print)");
      }
      return 1;
    }
    console.error(`tiles sync FAILED: ${message}`);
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
  prose year <year>   run the gated prose lane on a year (dream structure + pinned sources)
  prose audit <file> [--sample N]  fusion audit (I8) over a lane run; exit 2 = halt
  publish build <year>  compile + write builds/<id>/ + atomic latest.json + verify
  publish verify [root]  fail-closed verification of a build tree (default data/builds)
  publish sync [--dry-run]  R2 sync of the verified build; latest.json last
  tiles build   Cliopatria → per-era PMTiles + land base, verified (P1 ⑩)
  tiles sync [--dry-run]  R2 sync of verified tiles; the manifest goes last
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
  if (command === "prose" && process.argv[3] === "year") {
    const year = Number(process.argv[4]);
    if (!Number.isInteger(year)) {
      console.error("usage: prose year <year>");
      process.exit(1);
    }
    process.exit(await proseYear(year));
  }
  if (command === "prose" && process.argv[3] === "audit") {
    const runPath = process.argv[4];
    if (!runPath) {
      console.error("usage: prose audit <file> [--sample N]");
      process.exit(1);
    }
    const sampleFlag = process.argv.indexOf("--sample");
    const sample = sampleFlag === -1 ? 30 : Number(process.argv[sampleFlag + 1]);
    process.exit(await proseAudit(runPath, sample));
  }
  if (command === "publish") {
    const sub = process.argv[3];
    if (sub === "build") {
      const year = Number(process.argv[4]);
      if (!Number.isInteger(year)) {
        console.error("usage: publish build <year>");
        process.exit(1);
      }
      process.exit(await publishBuild(year));
    }
    if (sub === "verify") {
      process.exit(await publishVerify(process.argv[4] ?? `${repoRoot}data/builds`));
    }
    if (sub === "sync") {
      process.exit(await publishSync(`${repoRoot}data/builds`, process.argv.includes("--dry-run")));
    }
    console.error("usage: publish build <year> | verify [root] | sync [--dry-run]");
    process.exit(1);
  }
  if (command === "tiles") {
    const sub = process.argv[3];
    if (sub === "build") {
      process.exit(await tilesBuild());
    }
    if (sub === "sync") {
      process.exit(await tilesSync(process.argv.includes("--dry-run")));
    }
    console.error("usage: tiles build | sync [--dry-run]");
    process.exit(1);
  }
  console.error(`unknown command: ${command} (not built yet — see BUILD_PLAN §9)`);
  process.exit(1);
}

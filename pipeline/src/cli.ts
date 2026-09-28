// Thin CLI (BUILD_PLAN §5.1): parse arguments, build the dependencies, call one module function.
//   bun pipeline/src/cli.ts year 1543
//   bun pipeline/src/cli.ts place Q16869 constantinople 1401-1450
//   bun pipeline/src/cli.ts recompile place-constantinople-1401-1450   (compile only, from a run)
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { bandById, QidSchema, RecordIdSchema, YearSchema } from "@palimpsest/contracts";
import { createChatClient } from "@palimpsest/llm";
import {
  compileDossier,
  parseCompileInput,
  runPlaceDossier,
  runYearDossier,
  serializeCompileInput,
} from "./compile";
import { createRegionLocator } from "./graph";
import {
  createHttpClient,
  parseCliopatria,
  parseNaturalEarthCountries,
  reconcilePolityQids,
} from "./sources";
import { Vault } from "./vault";

const ROOT = resolve(import.meta.dir, "../..");
const USER_AGENT = "PalimpsestBuild/0.1 (r.bhuvanesh2007@gmail.com)";
const LANGUAGES = ["en", "zh", "ar", "es"];
const OUT = join(ROOT, "data/builds/dossiers");

async function bytes(path: string): Promise<Uint8Array> {
  return new Uint8Array(await Bun.file(join(ROOT, path)).arrayBuffer());
}

type Runner = (deps: Parameters<typeof runYearDossier>[0]) => ReturnType<typeof runYearDossier>;

/** Build the dependencies once, run one unit, write its dossier and report. */
async function runUnit(name: string, runner: Runner): Promise<void> {
  const build = `b-${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const vault = new Vault(join(ROOT, "data/vault"));
  try {
    const session = `palimpsest-${build}`;
    const http = createHttpClient({ userAgent: USER_AGENT });
    const today = new Date().toISOString().slice(0, 10);
    const log = (line: string) =>
      console.log(`[${new Date().toISOString().slice(11, 19)}] ${line}`);
    const { rows: polities, corrections } = await reconcilePolityQids(
      { vault, http, today },
      parseCliopatria(await bytes("data/downloads/cliopatria-v0.2.0.zip")),
    );
    log(`polity identities: ${corrections.length} Cliopatria QIDs replaced by their titles' items`);
    const { dossier, report, input } = await runner({
      vault,
      http,
      today,
      locator: createRegionLocator(
        parseNaturalEarthCountries(await bytes("data/downloads/ne50.geojson")),
      ),
      polities,
      writer: createChatClient({ model: "openrouter/stealth/space-bunny-alpha", env: process.env }),
      grader: createChatClient({ model: "opencode-go/deepseek-v4-pro", env: process.env, session }),
      languages: LANGUAGES,
      build,
      log,
    });
    await mkdir(OUT, { recursive: true });
    await Bun.write(join(OUT, `${name}.input.json`), serializeCompileInput(input));
    await Bun.write(join(OUT, `${name}.report.json`), JSON.stringify(report, null, 1));
    if (dossier !== null) await Bun.write(join(OUT, `${name}.json`), JSON.stringify(dossier));
    console.log(JSON.stringify(report, null, 1));
  } finally {
    vault.close();
  }
}

const [command, ...args] = process.argv.slice(2);
if (command === "year") {
  const year = YearSchema.parse(Number(args[0]));
  await runUnit(`year-${year}`, (deps) => runYearDossier(deps, year));
} else if (command === "place") {
  const place = QidSchema.parse(args[0]);
  const record = RecordIdSchema.parse(args[1]);
  const band = bandById(String(args[2]));
  await runUnit(`place-${record}-${band.id}`, (deps) => runPlaceDossier(deps, place, record, band));
} else if (command === "recompile") {
  const name = String(args[0]);
  const vault = new Vault(join(ROOT, "data/vault"));
  try {
    const input = parseCompileInput(await Bun.file(join(OUT, `${name}.input.json`)).text());
    const compiled = await compileDossier({ vault }, input);
    if (compiled.ok) await Bun.write(join(OUT, `${name}.json`), JSON.stringify(compiled.dossier));
    console.log(
      JSON.stringify(compiled.ok ? { ok: true, notes: compiled.notes } : compiled, null, 1),
    );
  } finally {
    vault.close();
  }
} else {
  console.error(
    "usage: bun pipeline/src/cli.ts year <year> | place <qid> <record-id> <band> | recompile <name>",
  );
  process.exit(2);
}

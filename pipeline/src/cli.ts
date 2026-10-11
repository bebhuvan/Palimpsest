// Thin CLI (BUILD_PLAN §5.1): parse arguments, build the dependencies, call one module function.
//   bun pipeline/src/cli.ts year 1543
//   bun pipeline/src/cli.ts place Q16869 constantinople 1401-1450
//   bun pipeline/src/cli.ts recompile place-constantinople-1401-1450   (compile from a run's saved input)
//   bun pipeline/src/cli.ts resume year-1543   (audit onward, from the drafts a run saved)
//   bun pipeline/src/cli.ts preview year-1543  (compile the saved drafts unaudited, marked so)
//   bun pipeline/src/cli.ts flags [name...]     (sentences dropped unjudged, left to fix later)
import { mkdir, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { bandById, QidSchema, RecordIdSchema, YearSchema } from "@palimpsest/contracts";
import { createChatClient } from "@palimpsest/llm";
import {
  compileDossier,
  type DraftCheckpoint,
  parseCompileInput,
  registerImages,
  runPlaceDossier,
  runYearDossier,
  serializeCompileInput,
} from "./compile";
import { createRegionLocator } from "./graph";
import type { SentenceVerdict } from "./prose";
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

/**
 * Build the dependencies once, run one unit, write its dossier and report. The unit's own
 * arguments travel with its saved drafts, so `resume` rebuilds the same unit from them.
 */
async function runUnit(
  name: string,
  unitArgs: string[],
  runner: Runner,
  from?: { checkpoint: DraftCheckpoint; preview: boolean },
): Promise<void> {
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
      // OpenRouter withdrew the stealth Space Bunny (HTTP 404, 2026-10-11); Go serves it.
      writer: createChatClient({ model: "opencode-go/space-bunny", env: process.env, session }),
      grader: createChatClient({ model: "opencode-go/deepseek-v4-pro", env: process.env, session }),
      languages: LANGUAGES,
      build,
      log,
      saveDrafts: async (checkpoint) => {
        await mkdir(OUT, { recursive: true });
        await Bun.write(
          join(OUT, `${name}.drafts.json`),
          JSON.stringify({ args: unitArgs, checkpoint }),
        );
      },
      ...(from === undefined ? {} : { resume: from.checkpoint, preview: from.preview }),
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

/** The unit a command names: its output name and how to run it. */
function unitOf(unitArgs: string[]): { name: string; runner: Runner } {
  const [kind, ...rest] = unitArgs;
  if (kind === "year") {
    const year = YearSchema.parse(Number(rest[0]));
    return { name: `year-${year}`, runner: (deps) => runYearDossier(deps, year) };
  }
  if (kind === "place") {
    const place = QidSchema.parse(rest[0]);
    const record = RecordIdSchema.parse(rest[1]);
    const band = bandById(String(rest[2]));
    return {
      name: `place-${record}-${band.id}`,
      runner: (deps) => runPlaceDossier(deps, place, record, band),
    };
  }
  throw new Error(`not a unit: ${unitArgs.join(" ")}`);
}

const [command, ...args] = process.argv.slice(2);
if (command === "year" || command === "place") {
  const unitArgs = [command, ...args];
  const { name, runner } = unitOf(unitArgs);
  await runUnit(name, unitArgs, runner);
} else if (command === "resume" || command === "preview") {
  const saved = (await Bun.file(join(OUT, `${String(args[0])}.drafts.json`)).json()) as {
    args: string[];
    checkpoint: DraftCheckpoint;
  };
  const { name, runner } = unitOf(saved.args);
  await runUnit(name, saved.args, runner, {
    checkpoint: saved.checkpoint,
    preview: command === "preview",
  });
} else if (command === "recompile") {
  const name = String(args[0]);
  const vault = new Vault(join(ROOT, "data/vault"));
  try {
    let input = parseCompileInput(await Bun.file(join(OUT, `${name}.input.json`)).text());
    // An input saved before images existed gains them once, then recompiles offline from the file.
    if (input.images.size === 0) {
      const http = createHttpClient({ userAgent: USER_AGENT });
      const today = new Date().toISOString().slice(0, 10);
      const { images } = await registerImages({ vault, http, today }, input.plan.register);
      input = { ...input, images };
      await Bun.write(join(OUT, `${name}.input.json`), serializeCompileInput(input));
    }
    const compiled = await compileDossier({ vault }, input);
    if (compiled.ok) await Bun.write(join(OUT, `${name}.json`), JSON.stringify(compiled.dossier));
    console.log(
      JSON.stringify(compiled.ok ? { ok: true, notes: compiled.notes } : compiled, null, 1),
    );
  } finally {
    vault.close();
  }
} else if (command === "flags") {
  const names =
    args.length > 0
      ? args
      : (await readdir(OUT))
          .filter((file) => file.endsWith(".report.json"))
          .map((file) => file.slice(0, -".report.json".length))
          .sort();
  for (const name of names) {
    const report = (await Bun.file(join(OUT, `${name}.report.json`)).json()) as {
      flagged: SentenceVerdict[];
    };
    const flags = report.flagged.filter((verdict) => verdict.flag !== undefined);
    console.log(`${name}: ${flags.length} open flag${flags.length === 1 ? "" : "s"}`);
    for (const verdict of flags) {
      // DeepSeek's upstream answers HTTP 400 "Content Exists Risk" to some China-politics prose.
      const cause = verdict.reason.includes("Content Exists Risk") ? " (content filter)" : "";
      console.log(
        `  ${verdict.flag}${cause} · ${verdict.unitId} ¶${verdict.paragraphIndex}.${verdict.sentenceIndex} · ${verdict.sentence}`,
      );
    }
  }
} else {
  console.error(
    "usage: bun pipeline/src/cli.ts year <year> | place <qid> <record-id> <band> | recompile <name> | resume <name> | preview <name> | flags [name...]",
  );
  process.exit(2);
}

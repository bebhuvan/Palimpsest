// Thin CLI (BUILD_PLAN §5.1): parse arguments, build the dependencies, call one module function.
//   bun pipeline/src/cli.ts year 1543
//   bun pipeline/src/cli.ts place Q16869 constantinople 1401-1450
//   bun pipeline/src/cli.ts recompile place-constantinople-1401-1450   (compile from a run's saved input)
//   bun pipeline/src/cli.ts resume year-1543   (audit onward, from the drafts a run saved)
//   bun pipeline/src/cli.ts preview year-1543  (compile the saved drafts unaudited, marked so)
//   bun pipeline/src/cli.ts flags [name...]     (sentences dropped unjudged, left to fix later)
//   bun pipeline/src/cli.ts bakeoff <name> <writer-model> [grader-model]  (writers compared on one saved packet)
import { mkdir, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  bandById,
  type DossierUnit,
  QidSchema,
  RecordIdSchema,
  YearSchema,
} from "@palimpsest/contracts";
import { createChatClient } from "@palimpsest/llm";
import {
  bakeoffRow,
  compileDossier,
  type DraftCheckpoint,
  parseCompileInput,
  registerImages,
  runBakeoff,
  runPlaceDossier,
  runYearDossier,
  serializeCompileInput,
} from "./compile";
import { createRegionLocator } from "./graph";
import type { SentenceVerdict } from "./prose";
import {
  createHttpClient,
  type HttpClient,
  parseCliopatria,
  parseNaturalEarthCountries,
  reconcilePolityQids,
} from "./sources";
import { Vault } from "./vault";

const ROOT = resolve(import.meta.dir, "../..");
const USER_AGENT = "PalimpsestBuild/0.1 (r.bhuvanesh2007@gmail.com)";
const LANGUAGES = ["en", "zh", "ar", "es"];
const OUT = join(ROOT, "data/builds/dossiers");
/**
 * The writer and grader the 2026-10-17 bake-off chose on identical 1543 packets: Beam (free) at
 * 2.0 fused/100 against Space Bunny's 6.4, both graded by DeepSeek v4.1 Flash (I13).
 */
const WRITER = "opencode-go/beam-free";
const GRADER = "opencode-go/deepseek-v4.1-flash";

async function bytes(path: string): Promise<Uint8Array> {
  return new Uint8Array(await Bun.file(join(ROOT, path)).arrayBuffer());
}

type Runner = (deps: Parameters<typeof runYearDossier>[0]) => ReturnType<typeof runYearDossier>;

interface Tooling {
  build: string;
  session: string;
  vault: Vault;
  http: HttpClient;
  today: string;
  log: (line: string) => void;
}

/** The vault, HTTP client, build id and log every command runs on; the session names the batch. */
function buildTooling(): Tooling {
  const build = `b-${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  return {
    build,
    session: `palimpsest-${build}`,
    vault: new Vault(join(ROOT, "data/vault")),
    http: createHttpClient({ userAgent: USER_AGENT }),
    today: new Date().toISOString().slice(0, 10),
    log: (line: string) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${line}`),
  };
}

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
  const { build, session, vault, http, today, log } = buildTooling();
  try {
    const {
      rows: polities,
      corrections,
      refused,
    } = await reconcilePolityQids(
      { vault, http, today },
      parseCliopatria(await bytes("data/downloads/cliopatria-v0.2.0.zip")),
    );
    log(
      `polity identities: ${corrections.length} Cliopatria QIDs replaced by their titles' items; ${refused.length} refused as not polities`,
    );
    const { dossier, report, input } = await runner({
      vault,
      http,
      today,
      locator: createRegionLocator(
        parseNaturalEarthCountries(await bytes("data/downloads/ne50.geojson")),
      ),
      polities,
      writer: createChatClient({ model: WRITER, env: process.env, session }),
      grader: createChatClient({ model: GRADER, env: process.env, session }),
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

/** The unit a command names: its output name, its unit and how to run it. */
function unitOf(unitArgs: string[]): { name: string; unit: DossierUnit; runner: Runner } {
  const [kind, ...rest] = unitArgs;
  if (kind === "year") {
    const year = YearSchema.parse(Number(rest[0]));
    return {
      name: `year-${year}`,
      unit: { kind: "year", year },
      runner: (deps) => runYearDossier(deps, year),
    };
  }
  if (kind === "place") {
    const place = QidSchema.parse(rest[0]);
    const record = RecordIdSchema.parse(rest[1]);
    const band = bandById(String(rest[2]));
    return {
      name: `place-${record}-${band.id}`,
      unit: { kind: "place-era", place: record, band: band.id },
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
} else if (command === "bakeoff") {
  const name = String(args[0]);
  const writerModel = String(args[1]);
  // A bake-off may fix a cheaper grader for all its writers; the comparison only needs it fixed.
  const graderModel = args[2] ?? GRADER;
  const saved = (await Bun.file(join(OUT, `${name}.drafts.json`)).json()) as {
    args: string[];
    checkpoint: DraftCheckpoint;
  };
  const { unit } = unitOf(saved.args);
  const { session, vault, http, today, log } = buildTooling();
  try {
    const result = await runBakeoff(
      {
        vault,
        http,
        today,
        writer: createChatClient({ model: writerModel, env: process.env, session }),
        grader: createChatClient({ model: graderModel, env: process.env, session }),
        languages: LANGUAGES,
        log,
      },
      unit,
      saved.checkpoint,
    );
    const dir = join(ROOT, "data/builds/bakeoff");
    await mkdir(dir, { recursive: true });
    await Bun.write(
      join(
        dir,
        `${name}.${writerModel.replaceAll("/", "_")}.${graderModel.replaceAll("/", "_")}.json`,
      ),
      JSON.stringify(result),
    );
    console.log(JSON.stringify(bakeoffRow(result)));
  } finally {
    vault.close();
  }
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
    "usage: bun pipeline/src/cli.ts year <year> | place <qid> <record-id> <band> | recompile <name> | resume <name> | preview <name> | flags [name...] | bakeoff <name> <writer-model> [grader-model]",
  );
  process.exit(2);
}

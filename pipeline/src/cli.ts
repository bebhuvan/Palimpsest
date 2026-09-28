// Thin CLI (BUILD_PLAN §5.1): parse arguments, build the dependencies, call one module function.
//   bun pipeline/src/cli.ts year 1543
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { YearSchema } from "@palimpsest/contracts";
import { createChatClient } from "@palimpsest/llm";
import { runYearDossier } from "./compile";
import { createRegionLocator } from "./graph";
import { createHttpClient, parseCliopatria, parseNaturalEarthCountries } from "./sources";
import { Vault } from "./vault";

const ROOT = resolve(import.meta.dir, "../..");
const USER_AGENT = "PalimpsestBuild/0.1 (r.bhuvanesh2007@gmail.com)";
const LANGUAGES = ["en", "zh", "ar", "es"];

async function bytes(path: string): Promise<Uint8Array> {
  return new Uint8Array(await Bun.file(join(ROOT, path)).arrayBuffer());
}

async function year(arg: string | undefined): Promise<void> {
  const target = YearSchema.parse(Number(arg));
  const build = `b-${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const vault = new Vault(join(ROOT, "data/vault"));
  try {
    const session = `palimpsest-${build}`;
    const { dossier, report } = await runYearDossier(
      {
        vault,
        http: createHttpClient({ userAgent: USER_AGENT }),
        today: new Date().toISOString().slice(0, 10),
        locator: createRegionLocator(
          parseNaturalEarthCountries(await bytes("data/downloads/ne50.geojson")),
        ),
        polities: parseCliopatria(await bytes("data/downloads/cliopatria-v0.2.0.zip")),
        writer: createChatClient({
          model: "openrouter/stealth/space-bunny-alpha",
          env: process.env,
        }),
        grader: createChatClient({
          model: "opencode-go/deepseek-v4-pro",
          env: process.env,
          session,
        }),
        languages: LANGUAGES,
        build,
        log: (line) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${line}`),
      },
      target,
    );
    const out = join(ROOT, "data/builds/dossiers");
    await mkdir(out, { recursive: true });
    await Bun.write(join(out, `year-${target}.report.json`), JSON.stringify(report, null, 1));
    if (dossier !== null)
      await Bun.write(join(out, `year-${target}.json`), JSON.stringify(dossier));
    console.log(JSON.stringify({ ...report, audit: report.audit }, null, 1));
  } finally {
    vault.close();
  }
}

const [command, arg] = process.argv.slice(2);
if (command === "year") await year(arg);
else {
  console.error("usage: bun pipeline/src/cli.ts year <year>");
  process.exit(2);
}

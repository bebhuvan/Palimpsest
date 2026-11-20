import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { QidSchema } from "@atlas/schema";
import { z } from "zod";
import { runBuild, runSynthesize } from "./compile/index.ts";
import {
  harvestCommonsFilesIntoVault,
  harvestMuseumsIntoVault,
  harvestQidsIntoVault,
  parseWikidataEntity,
  summarizeWikidataEntity,
} from "./sources/index.ts";
import { Vault } from "./vault/index.ts";

const command = process.argv[2] ?? "build";

function runD1SeedLocal(): void {
  const d1Dir = join(process.cwd(), "data/api/v1/d1");
  const manifestPath = join(d1Dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    console.error(`Missing ${manifestPath}. Run "npm run seed" first.`);
    process.exit(1);
  }
  const manifest = z
    .object({ files: z.array(z.string().min(1)) })
    .parse(JSON.parse(readFileSync(manifestPath, "utf8")));
  for (const file of manifest.files) {
    const filePath = join(d1Dir, file);
    console.log(`Seeding D1 local: ${file}...`);
    execFileSync(
      "npx",
      ["wrangler", "d1", "execute", "atlas-of-when-index", "--local", "--file", filePath],
      { stdio: "inherit" },
    );
  }
}

async function runHarvestCommand(args: readonly string[]): Promise<void> {
  if (args.length === 0) {
    console.error("Usage: node pipeline/src/cli.ts harvest <QID...> [--langs en,zh,ar,es]");
    process.exit(1);
  }
  let langs = ["en"];
  const qids = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--langs" && args[i + 1]) {
      langs = (args[i + 1] ?? "en").split(",").map((s) => s.trim());
      i += 1;
    } else if (arg) {
      qids.push(QidSchema.parse(arg));
    }
  }
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const count = await harvestQidsIntoVault(vault, qids, langs);
    const commonsTitles: string[] = [];
    for (const qid of qids) {
      const hit = await vault.get("wikidata", qid);
      if (hit.status !== "hit") continue;
      const summary = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
      if (summary.imageFileTitle) commonsTitles.push(summary.imageFileTitle);
    }
    const commonsPinned = await harvestCommonsFilesIntoVault(vault, commonsTitles);
    console.log(
      `Harvested & pinned ${count} Wikipedia bundles and ${commonsPinned} Commons thumbnails across ${qids.length} QIDs.`,
    );
  } finally {
    vault.close();
  }
}

const SYNTHESIZE_USAGE =
  "Usage: node pipeline/src/cli.ts synthesize [--model <spec>] [--slugs <a,b>] [--concurrency <N>] [--force] [--dry-run]";

function requireFlagValue(args: readonly string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    console.error(`Missing value for ${flag}.\n${SYNTHESIZE_USAGE}`);
    process.exit(1);
  }
  return value;
}

function parseSlugsFlag(raw: string): string[] {
  const slugs = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (slugs.length === 0) {
    console.error(`--slugs must include at least one slug.\n${SYNTHESIZE_USAGE}`);
    process.exit(1);
  }
  return slugs;
}

function parseConcurrencyFlag(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) {
    console.error(
      `Invalid --concurrency "${raw}"; expected positive integer.\n${SYNTHESIZE_USAGE}`,
    );
    process.exit(1);
  }
  return n;
}

function parseSynthesizeArgs(args: readonly string[]): {
  modelSpec?: string;
  slugs?: readonly string[];
  concurrency?: number;
  force?: boolean;
  dryRun?: boolean;
} {
  const opts: {
    modelSpec?: string;
    slugs?: readonly string[];
    concurrency?: number;
    force?: boolean;
    dryRun?: boolean;
  } = {};

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--model") {
      opts.modelSpec = requireFlagValue(args, i, "--model");
      i += 1;
    } else if (arg === "--slugs") {
      opts.slugs = parseSlugsFlag(requireFlagValue(args, i, "--slugs"));
      i += 1;
    } else if (arg === "--concurrency") {
      opts.concurrency = parseConcurrencyFlag(requireFlagValue(args, i, "--concurrency"));
      i += 1;
    } else if (arg === "--force") {
      opts.force = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else {
      console.error(`Unknown synthesize option "${arg}".\n${SYNTHESIZE_USAGE}`);
      process.exit(1);
    }
  }

  return opts;
}

if (command === "build") {
  await runBuild();
} else if (command === "harvest") {
  await runHarvestCommand(process.argv.slice(3));
} else if (command === "harvest-museums") {
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const result = await harvestMuseumsIntoVault(vault);
    console.log(
      `Harvested CC0 museums & Nomisma: pinned=${result.pinned}, skipped=${result.skipped}, failed=${result.failed.length}`,
    );
    if (result.failed.length > 0) console.error(result.failed.join("\n"));
  } finally {
    vault.close();
  }
} else if (command === "synthesize") {
  await runSynthesize(parseSynthesizeArgs(process.argv.slice(3)));
} else if (command === "d1-seed-local") {
  runD1SeedLocal();
} else {
  console.error(
    `Unknown command "${command}". Supported: build, harvest, harvest-museums, synthesize, d1-seed-local`,
  );
  process.exit(1);
}

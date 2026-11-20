import { join } from "node:path";
import { QidSchema } from "@atlas/schema";
import { runBuild } from "./compile/index.ts";
import {
  harvestCommonsFilesIntoVault,
  harvestMuseumsIntoVault,
  harvestQidsIntoVault,
  parseWikidataEntity,
  summarizeWikidataEntity,
} from "./sources/index.ts";
import { Vault } from "./vault/index.ts";

const command = process.argv[2] ?? "build";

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
} else {
  console.error(`Unknown command "${command}". Supported: build, harvest, harvest-museums`);
  process.exit(1);
}

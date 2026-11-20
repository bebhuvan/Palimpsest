import { join } from "node:path";
import { QidSchema } from "@atlas/schema";
import { runBuild } from "./compile/index.ts";
import { harvestQidsIntoVault } from "./sources/index.ts";
import { Vault } from "./vault/index.ts";

const command = process.argv[2] ?? "build";

if (command === "build") {
  await runBuild();
} else if (command === "harvest") {
  const args = process.argv.slice(3);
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
    console.log(`Harvested & pinned ${count} Wikipedia bundles across ${qids.length} QIDs.`);
  } finally {
    vault.close();
  }
} else {
  console.error(`Unknown command "${command}". Supported: build, harvest`);
  process.exit(1);
}

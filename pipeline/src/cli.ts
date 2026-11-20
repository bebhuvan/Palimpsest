import { runBuild } from "./compile/index.ts";

const command = process.argv[2] ?? "build";
if (command !== "build") {
  console.error(`Unknown command "${command}". Supported: build`);
  process.exit(1);
}

await runBuild();

#!/usr/bin/env bun
// Pipeline CLI (~10 commands per BUILD_PLAN §4). Scaffold only — real commands land with
// their slices (cache/fixture harness at ⑥, publish at ⑨).

const name = "palimpsest";

if (import.meta.main) {
  const [command] = process.argv.slice(2);
  if (!command || command === "help") {
    console.log(`usage: ${name} <command>

commands:
  help        show this message`);
    process.exit(0);
  }
  console.error(`unknown command: ${command} (not built yet — see BUILD_PLAN §9)`);
  process.exit(1);
}

// Generates CONTRACTS.md from the Zod schemas in packages/contracts (one definition
// per artifact; this doc is derived, never hand-edited). Run: `bun run contracts`.
import { z } from "zod";
import { ARTIFACTS } from "../packages/contracts/src/schemas";

const lines: string[] = [
  "# CONTRACTS — the published artifact contracts (generated; do not edit)",
  "",
  "Derived from the Zod schemas in `packages/contracts/src/index.ts` — one definition per",
  "artifact shape (I4). Regenerate with `bun run contracts`. Parsing an artifact against its",
  "schema is the fail-closed step: drift between bytes and contract dies at parse, never",
  "renders (I6). Prose floors and hedge rules are gate logic (pipeline/test and the P0b",
  "gates), intentionally not part of the structural schema.",
  "",
  "Families (I4, five ever): release · tiles · entities · place briefing · year dossier.",
  "`LensMapSnapshot` is a surface extension of the year-dossier family (owner decision at",
  "P0a ⑤), not a sixth family.",
  "",
];

for (const [name, { schema, description }] of Object.entries(ARTIFACTS)) {
  const jsonSchema = z.toJSONSchema(schema, { io: "input" });
  lines.push(
    `## ${name}`,
    "",
    description,
    "",
    "```json",
    JSON.stringify(jsonSchema, null, 2),
    "```",
    "",
  );
}

await Bun.write("CONTRACTS.md", lines.join("\n"));
console.log(`CONTRACTS.md written: ${Object.keys(ARTIFACTS).length} artifacts`);

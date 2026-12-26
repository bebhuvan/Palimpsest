import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Qid, QidSchema } from "@palimpsest/schema";
import { z } from "zod";
import { buildAppIcons } from "./compile/app-icons.ts";
import { restoreCorpus, saveCorpus } from "./compile/corpus.ts";
import {
  buildOgImages,
  buildReliefTiles,
  buildSheets,
  CORE_HARVEST_QIDS,
  CORE_WIKISOURCE_TITLES,
  type EnrichOptions,
  harvestLiteratureIntoVault,
  LIBRARY_D1_DATABASE,
  type R2SyncOptions,
  runBuild,
  runEnrich,
  runHarvestPolities,
  runKnowledgeBench,
  runKnowledgePlanCommand,
  runKnowledgeWriteCommand,
  runLibraryBuild,
  runLibraryDescribeTrial,
  runPeopleCommand,
  runR2Sync,
  runShortHistoriesBatch,
  runSynthesize,
  runSynthesizePolities,
  runVisionGuidesBatch,
  runWikisourceWorksBuild,
} from "./compile/index.ts";
import {
  extractSitelinksFast,
  harvestArchiveOcrBookIntoVault,
  harvestCommonsFilesIntoVault,
  harvestCultureCatalogsIntoVault,
  harvestCuratedArchiveOcrCatalog,
  harvestLibraryCollection,
  harvestMuseumsIntoVault,
  harvestQidsIntoVault,
  harvestWikiquoteIntoVault,
  harvestWikisourceIntoVault,
  harvestWikisourceWorks,
  LIBRARY_COLLECTIONS,
  type LibraryCollectionKey,
  parseWikidataEntity,
  summarizeWikidataEntity,
  WIKISOURCE_WORK_LANGS,
  type WikisourceWorkLang,
} from "./sources/index.ts";
import { Vault } from "./vault/index.ts";

async function runHarvestLibraryCommand(args: readonly string[]): Promise<void> {
  const known = new Set<string>(LIBRARY_COLLECTIONS.map((c) => c.key));
  const keys = args.length > 0 ? args : [...known];
  for (const key of keys) {
    if (!known.has(key))
      throw new Error(`Unknown library "${key}". Known: ${[...known].join(", ")}`);
    console.log(`Harvesting the ${key} catalogue from archive.org...`);
    const manifest = await harvestLibraryCollection(
      join(process.cwd(), "data/raw"),
      key as LibraryCollectionKey,
    );
    console.log(`  ${key}: ${manifest.total} records in ${manifest.pages} pages`);
  }
}

async function runHarvestWikisourceWorksCommand(args: readonly string[]): Promise<void> {
  const known = new Set<string>(WIKISOURCE_WORK_LANGS);
  for (const lang of args.length > 0 ? args : [...known]) {
    if (!known.has(lang))
      throw new Error(`Unknown Wikisource "${lang}". Known: ${[...known].join(", ")}`);
    console.log(`Harvesting ${lang}.wikisource works from Wikidata...`);
    const result = await harvestWikisourceWorks(
      join(process.cwd(), "data/raw"),
      lang as WikisourceWorkLang,
    );
    console.log(`  ${lang}: ${result.rows} works in ${result.pages} pages`);
  }
}

const command = process.argv[2] ?? "build";

function runD1Seed(
  target: "local" | "remote",
  database = "palimpsest-index",
  d1Dir = join(process.cwd(), "data/api/v1/d1"),
): void {
  const manifestPath = join(d1Dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    console.error(
      `Missing ${manifestPath}. Build it first ("npm run seed" or "npm run library:build").`,
    );
    process.exit(1);
  }
  const manifest = z
    .object({ files: z.array(z.string().min(1)) })
    .parse(JSON.parse(readFileSync(manifestPath, "utf8")));
  for (const file of manifest.files) {
    const filePath = join(d1Dir, file);
    console.log(`Seeding D1 ${target}: ${file}...`);
    execFileSync(
      "npx",
      ["wrangler", "d1", "execute", database, `--${target}`, "--yes", "--file", filePath],
      { stdio: "inherit" },
    );
  }
}

function parseHarvestArgs(args: readonly string[]): { langs: string[]; qids: Qid[] } {
  let langs = ["en"];
  const qidSet = new Set<Qid>();
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--langs" && args[i + 1]) {
      langs = (args[i + 1] ?? "en").split(",").map((s) => s.trim());
      i += 1;
    } else if (arg === "--core") {
      for (const qid of CORE_HARVEST_QIDS) qidSet.add(qid);
    } else if (arg) {
      qidSet.add(QidSchema.parse(arg));
    }
  }
  return { langs, qids: [...qidSet] };
}

async function collectCommonsTitles(vault: Vault, qids: readonly Qid[]): Promise<string[]> {
  const commonsTitles: string[] = [];
  for (const qid of qids) {
    const hit = await vault.get("wikidata", qid);
    if (hit.status !== "hit") continue;
    const summary = summarizeWikidataEntity(parseWikidataEntity(hit.bytes));
    if (summary.imageFileTitle) commonsTitles.push(summary.imageFileTitle);
  }
  return commonsTitles;
}

async function runHarvestCommand(args: readonly string[]): Promise<void> {
  if (args.length === 0) {
    console.error("Usage: node pipeline/src/cli.ts harvest <QID...|--core> [--langs en,zh,ar,es]");
    process.exit(1);
  }
  const { langs, qids } = parseHarvestArgs(args);
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const count = await harvestQidsIntoVault(vault, qids, langs);
    const commonsTitles = await collectCommonsTitles(vault, qids);
    const commonsPinned = await harvestCommonsFilesIntoVault(vault, commonsTitles);
    console.log(
      `Harvested & pinned ${count} Wikipedia bundles and ${commonsPinned} Commons thumbnails across ${qids.length} QIDs.`,
    );
  } finally {
    vault.close();
  }
}

async function runHarvestWikisourceCommand(args: readonly string[]): Promise<void> {
  if (args.length === 0) {
    console.error("Usage: node pipeline/src/cli.ts harvest-wikisource <title...|--core>");
    process.exit(1);
  }
  const titles = new Set<string>();
  for (const arg of args) {
    if (arg === "--core") {
      for (const t of CORE_WIKISOURCE_TITLES) titles.add(t);
    } else if (arg) {
      titles.add(arg);
    }
  }
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const result = await harvestWikisourceIntoVault(vault, [...titles]);
    console.log(
      `Harvested Wikisource: pinned=${result.pinned}, skipped=${result.skipped}, failed=${result.failed.length}`,
    );
    if (result.failed.length > 0) console.error(result.failed.join("\n"));
  } finally {
    vault.close();
  }
}

const BARE_YEAR_WIKIQUOTE_RE = /^\d{1,4}(?:\s*(?:BC|BCE|AD|CE))?$/i;

function loadEntityKinds(): Map<string, string> {
  const idxPath = join(process.cwd(), "data/api/v1/entities-index.json");
  const entityKinds = new Map<string, string>();
  if (!existsSync(idxPath)) return entityKinds;
  const entries = JSON.parse(readFileSync(idxPath, "utf8")) as Array<{
    qid?: string;
    kind?: string;
  }>;
  for (const entry of entries) {
    if (entry.qid) entityKinds.set(entry.qid, entry.kind ?? "");
  }
  return entityKinds;
}

async function collectTopWikiquoteTitles(vault: Vault, limit = 80): Promise<string[]> {
  await vault.ensureSitelinkIndex(extractSitelinksFast);
  const entityKinds = loadEntityKinds();
  const scored: Array<{ title: string; priority: number }> = [];
  for (const row of vault.listSitelinks("enwikiquote")) {
    if (BARE_YEAR_WIKIQUOTE_RE.test(row.title.trim())) continue;
    const kind = entityKinds.get(row.qid);
    if (entityKinds.size > 0 && kind === undefined) continue;
    const wdHit = await vault.get("wikidata", row.qid);
    const isWoman =
      wdHit.status === "hit" &&
      summarizeWikidataEntity(parseWikidataEntity(wdHit.bytes)).genderQids?.includes("Q6581072");
    const kindScore = kind === "person" || kind === "work" ? 2 : 0;
    scored.push({ title: row.title, priority: kindScore + (isWoman ? 3 : 0) });
  }
  scored.sort((a, b) => b.priority - a.priority || a.title.localeCompare(b.title));
  return [...new Set(scored.map((s) => s.title))].slice(0, limit);
}

async function runHarvestWikiquoteCommand(args: readonly string[]): Promise<void> {
  if (args.length === 0) {
    console.error(
      "Usage: node pipeline/src/cli.ts harvest-wikiquote <title...|--top> [--limit <N>]",
    );
    process.exit(1);
  }
  let top = false;
  let limit = 80;
  const titles = new Set<string>();
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--top") {
      top = true;
    } else if (arg === "--limit") {
      limit = parsePositiveNum(requireFlagValue(args, i, arg), arg, true);
      i += 1;
    } else if (arg) {
      titles.add(arg);
    }
  }
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    if (top) {
      for (const t of await collectTopWikiquoteTitles(vault, limit)) titles.add(t);
    }
    const result = await harvestWikiquoteIntoVault(vault, [...titles]);
    console.log(
      `Harvested Wikiquote: pinned=${result.pinned}, skipped=${result.skipped}, failed=${result.failed.length}`,
    );
    if (result.failed.length > 0) console.error(result.failed.slice(0, 15).join("\n"));
  } finally {
    vault.close();
  }
}

const SYNTHESIZE_USAGE =
  "Usage: node pipeline/src/cli.ts synthesize [--model <spec>|--models <a,b>] [--fallback-model <spec>] [--critique-model <spec>|--no-critique] [--fill-contrasts] [--batch-anthropic] [--batch-id <id>] [--reasoning-effort low|medium|high|max] [--max-usd X] [--slugs <a,b>] [--concurrency <N>] [--force] [--replace-banned] [--dry-run]";

function requireFlagValue(args: readonly string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    console.error(`Missing value for ${flag}.\n${SYNTHESIZE_USAGE}`);
    process.exit(1);
  }
  return value;
}

function parseCommaListFlag(raw: string, flag: string): string[] {
  const items = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) {
    console.error(`${flag} must include at least one value.\n${SYNTHESIZE_USAGE}`);
    process.exit(1);
  }
  return items;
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

interface SynthesizeCliOpts {
  modelSpec?: string;
  modelPool?: readonly string[];
  fallbackModelSpec?: string;
  critiqueModelSpec?: string;
  noCritique?: boolean;
  fillContrasts?: boolean;
  batchAnthropic?: boolean;
  batchId?: string;
  batchSubmitOnly?: boolean;
  reasoningEffort?: "low" | "medium" | "high" | "max";
  maxUsd?: number;
  slugs?: readonly string[];
  concurrency?: number;
  force?: boolean;
  replaceBanned?: boolean;
  dryRun?: boolean;
}

const BOOLEAN_SYNTHESIZE_FLAGS: Readonly<Record<string, keyof SynthesizeCliOpts>> = {
  "--no-critique": "noCritique",
  "--fill-contrasts": "fillContrasts",
  "--batch": "batchAnthropic",
  "--batch-anthropic": "batchAnthropic",
  "--batch-moonshot": "batchAnthropic",
  "--batch-submit-only": "batchSubmitOnly",
  "--force": "force",
  "--replace-banned": "replaceBanned",
  "--dry-run": "dryRun",
};

function applySynthesizeOption(
  arg: string,
  args: readonly string[],
  index: number,
  opts: SynthesizeCliOpts,
): number {
  const boolKey = BOOLEAN_SYNTHESIZE_FLAGS[arg];
  if (boolKey) {
    (opts as Record<string, unknown>)[boolKey] = true;
    return 0;
  }
  if (arg === "--model") {
    opts.modelSpec = requireFlagValue(args, index, "--model");
    return 1;
  }
  if (arg === "--models") {
    opts.modelPool = parseCommaListFlag(requireFlagValue(args, index, "--models"), "--models");
    return 1;
  }
  if (arg === "--fallback-model" || arg === "--fallback") {
    opts.fallbackModelSpec = requireFlagValue(args, index, arg);
    return 1;
  }
  if (arg === "--critique-model") {
    opts.critiqueModelSpec = requireFlagValue(args, index, "--critique-model");
    return 1;
  }
  if (arg === "--batch-id") {
    opts.batchId = requireFlagValue(args, index, arg);
    return 1;
  }
  if (arg === "--reasoning-effort") {
    opts.reasoningEffort = parseReasoningEffort(requireFlagValue(args, index, arg));
    return 1;
  }
  if (arg === "--max-usd") {
    opts.maxUsd = parsePositiveNum(requireFlagValue(args, index, arg), arg, false);
    return 1;
  }
  if (arg === "--slugs") {
    opts.slugs = parseCommaListFlag(requireFlagValue(args, index, "--slugs"), "--slugs");
    return 1;
  }
  if (arg === "--concurrency") {
    opts.concurrency = parseConcurrencyFlag(requireFlagValue(args, index, "--concurrency"));
    return 1;
  }
  console.error(`Unknown synthesize option "${arg}".\n${SYNTHESIZE_USAGE}`);
  process.exit(1);
}

function parseSynthesizeArgs(args: readonly string[]): SynthesizeCliOpts {
  const opts: SynthesizeCliOpts = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg) i += applySynthesizeOption(arg, args, i, opts);
  }
  return opts;
}

interface PolityCliOpts {
  modelSpec?: string | undefined;
  modelPool?: readonly string[] | undefined;
  fallbackModelSpec?: string | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  slugs?: readonly string[] | undefined;
  limit?: number | undefined;
  balanced?: boolean | undefined;
  includeSparse?: boolean | undefined;
  fillMissing?: boolean | undefined;
  concurrency?: number | undefined;
  force?: boolean | undefined;
  replaceBanned?: boolean | undefined;
  dryRun?: boolean | undefined;
  maxUsd?: number | undefined;
  batch?: boolean | undefined;
  batchId?: string | undefined;
  batchSubmitOnly?: boolean | undefined;
}

function parseReasoningEffort(raw: string): "low" | "medium" | "high" | "max" {
  if (raw === "low" || raw === "medium" || raw === "high" || raw === "max") return raw;
  console.error(`Invalid --reasoning-effort "${raw}". Expected low, medium, high, or max.`);
  process.exit(1);
}

function parsePositiveNum(raw: string, flag: string, integer: boolean): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || (integer && !Number.isInteger(n))) {
    console.error(`Invalid ${flag} "${raw}".`);
    process.exit(1);
  }
  return n;
}

const BOOLEAN_POLITY_FLAGS: Readonly<Record<string, keyof PolityCliOpts>> = {
  "--balanced": "balanced",
  "--include-sparse": "includeSparse",
  "--fill-missing": "fillMissing",
  "--force": "force",
  "--replace-banned": "replaceBanned",
  "--dry-run": "dryRun",
  "--batch": "batch",
  "--batch-anthropic": "batch",
  "--batch-gemini": "batch",
  "--batch-moonshot": "batch",
  "--batch-submit-only": "batchSubmitOnly",
};

function applyPolityOption(
  arg: string,
  args: readonly string[],
  index: number,
  opts: PolityCliOpts,
): number {
  const boolKey = BOOLEAN_POLITY_FLAGS[arg];
  if (boolKey) {
    (opts as Record<string, unknown>)[boolKey] = true;
    return 0;
  }
  if (arg === "--model") {
    opts.modelSpec = requireFlagValue(args, index, arg);
    return 1;
  }
  if (arg === "--models") {
    opts.modelPool = parseCommaListFlag(requireFlagValue(args, index, arg), arg);
    return 1;
  }
  if (arg === "--fallback-model" || arg === "--fallback") {
    opts.fallbackModelSpec = requireFlagValue(args, index, arg);
    return 1;
  }
  if (arg === "--reasoning-effort") {
    opts.reasoningEffort = parseReasoningEffort(requireFlagValue(args, index, arg));
    return 1;
  }
  if (arg === "--slugs") {
    opts.slugs = parseCommaListFlag(requireFlagValue(args, index, arg), arg);
    return 1;
  }
  if (arg === "--limit") {
    opts.limit = parsePositiveNum(requireFlagValue(args, index, arg), arg, true);
    return 1;
  }
  if (arg === "--concurrency") {
    opts.concurrency = parseConcurrencyFlag(requireFlagValue(args, index, arg));
    return 1;
  }
  if (arg === "--max-usd") {
    opts.maxUsd = parsePositiveNum(requireFlagValue(args, index, arg), arg, false);
    return 1;
  }
  if (arg === "--batch-id") {
    opts.batchId = requireFlagValue(args, index, arg);
    return 1;
  }
  console.error(`Unknown polity option "${arg}".`);
  process.exit(1);
}

function parsePolityCliArgs(args: readonly string[]): PolityCliOpts {
  const opts: PolityCliOpts = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg) i += applyPolityOption(arg, args, i, opts);
  }
  return opts;
}

function parseEnrichArgs(args: readonly string[]): EnrichOptions {
  const opts: EnrichOptions = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (!arg) continue;
    if (arg === "--pass") {
      opts.passId = requireFlagValue(args, i, arg);
      i += 1;
    } else if (arg === "--scope") {
      opts.scope = parseCommaListFlag(requireFlagValue(args, i, arg), arg);
      i += 1;
    } else if (arg === "--list") {
      opts.list = true;
    } else {
      i += applyPolityOption(arg, args, i, opts);
    }
  }
  return opts;
}

function parseHarvestArchiveOcrArgs(args: readonly string[]): {
  useCatalog: boolean;
  limit: number | undefined;
  ids: string[];
} {
  let useCatalog = false;
  let limit: number | undefined;
  const ids: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (!arg) continue;
    if (arg === "--catalog") {
      useCatalog = true;
    } else if (arg === "--limit") {
      limit = parsePositiveNum(requireFlagValue(args, i, arg), arg, true);
      i += 1;
    } else if (!arg.startsWith("--")) {
      ids.push(arg);
    }
  }
  return { useCatalog, limit, ids };
}

async function harvestExplicitIaIds(vault: Vault, ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    const outcome = await harvestArchiveOcrBookIntoVault(vault, id);
    const chapInfo = outcome.payload
      ? ` [${outcome.payload.chapters.length} chapters, score=${outcome.payload.readabilityScore}]`
      : "";
    console.log(
      `OCR ${id}: ${outcome.status}${outcome.reason ? ` (${outcome.reason})` : ""}${chapInfo}`,
    );
  }
}

async function runHarvestArchiveOcrCommand(args: readonly string[]): Promise<void> {
  const { useCatalog, limit, ids } = parseHarvestArchiveOcrArgs(args);
  if (!useCatalog && ids.length === 0) {
    console.error(
      "Usage: node pipeline/src/cli.ts harvest-archive-ocr <--catalog | iaId...> [--limit N]",
    );
    process.exit(1);
  }
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    if (useCatalog) {
      const res = await harvestCuratedArchiveOcrCatalog(vault, {
        ...(limit !== undefined ? { limit } : {}),
        ...(ids.length > 0 ? { iaIds: ids } : {}),
      });
      console.log(
        `OCR catalog: pinned=${res.pinned}, skipped=${res.skipped}, rejected=${res.rejected}, failed=${res.failed.length}`,
      );
      if (res.failed.length > 0) console.error(res.failed.slice(0, 15).join("\n"));
      return;
    }
    await harvestExplicitIaIds(vault, limit !== undefined ? ids.slice(0, limit) : ids);
  } finally {
    vault.close();
  }
}

const R2_SYNC_SWITCHES = {
  "--dry-run": "dryRun",
  "--tiles-only": "tilesOnly",
  "--force": "force",
} as const satisfies Record<string, keyof R2SyncOptions>;

function r2SyncSwitch(
  arg: string | undefined,
): (typeof R2_SYNC_SWITCHES)[keyof typeof R2_SYNC_SWITCHES] | undefined {
  if (!arg || !Object.hasOwn(R2_SYNC_SWITCHES, arg)) return undefined;
  return R2_SYNC_SWITCHES[arg as keyof typeof R2_SYNC_SWITCHES];
}

function parseR2SyncArgs(args: readonly string[]): R2SyncOptions {
  const opts: R2SyncOptions = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const switchName = r2SyncSwitch(arg);
    if (switchName) {
      opts[switchName] = true;
    } else if (arg === "--bucket") {
      opts.bucket = requireFlagValue(args, i, arg);
      i += 1;
    } else if (arg === "--tiles-bucket") {
      opts.tilesBucket = requireFlagValue(args, i, arg);
      i += 1;
    } else if (arg === "--data-bucket") {
      opts.dataBucket = requireFlagValue(args, i, arg);
      i += 1;
    } else if (arg === "--concurrency") {
      opts.concurrency = parseConcurrencyFlag(requireFlagValue(args, i, arg));
      i += 1;
    } else if (arg) {
      console.error(`Unknown r2-sync option "${arg}".`);
      process.exit(1);
    }
  }
  return opts;
}

if (command === "build") {
  await runBuild();
} else if (command === "og") {
  const count = await buildOgImages(join(process.cwd(), "apps/web/static"));
  console.log(`OG cards OK: ${count} written to apps/web/static/og/`);
} else if (command === "icons") {
  const count = await buildAppIcons(join(process.cwd(), "apps/web/static"));
  console.log(`App icons OK: ${count} written to apps/web/static/icons/`);
} else if (command === "harvest") {
  await runHarvestCommand(process.argv.slice(3));
} else if (command === "harvest-polities") {
  await runHarvestPolities(parsePolityCliArgs(process.argv.slice(3)));
} else if (command === "harvest-wikisource") {
  await runHarvestWikisourceCommand(process.argv.slice(3));
} else if (command === "harvest-wikiquote") {
  await runHarvestWikiquoteCommand(process.argv.slice(3));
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
} else if (command === "harvest-literature") {
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const result = await harvestLiteratureIntoVault(vault);
    console.log("Harvested literature:", JSON.stringify(result));
  } finally {
    vault.close();
  }
} else if (command === "harvest-culture") {
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const result = await harvestCultureCatalogsIntoVault(vault, join(process.cwd(), "data/raw"));
    console.log("Harvested culture catalogs:", JSON.stringify(result.results));
    if (result.errors.length > 0) console.error("Culture errors:", JSON.stringify(result.errors));
  } finally {
    vault.close();
  }
} else if (command === "harvest-archive-ocr") {
  await runHarvestArchiveOcrCommand(process.argv.slice(3));
} else if (command === "relief") {
  const levels = buildReliefTiles(
    join(process.cwd(), "data/raw/SR_50M.zip"),
    join(process.cwd(), "data/tiles/relief"),
  );
  console.log(`Relief tiles written to data/tiles/relief (${levels} zoom levels)`);
} else if (command === "sheets") {
  const { pages, drawn } = await buildSheets(process.cwd());
  console.log(`Maps OK: ${pages} pages, ${drawn} sheets drawn, the rest already here`);
} else if (command === "synthesize") {
  await runSynthesize(parseSynthesizeArgs(process.argv.slice(3)));
} else if (command === "synthesize-polities") {
  await runSynthesizePolities(parsePolityCliArgs(process.argv.slice(3)));
} else if (command === "knowledge-bench") {
  await runKnowledgeBench(process.argv.slice(3));
} else if (command === "knowledge-plan") {
  await runKnowledgePlanCommand();
} else if (command === "knowledge-write") {
  await runKnowledgeWriteCommand(process.argv.slice(3));
} else if (command === "enrich") {
  await runEnrich(parseEnrichArgs(process.argv.slice(3)));
} else if (command === "r2-sync") {
  await runR2Sync(parseR2SyncArgs(process.argv.slice(3)));
} else if (command === "d1-seed-local" || command === "d1-seed-remote") {
  runD1Seed(command === "d1-seed-remote" ? "remote" : "local");
} else if (command === "harvest-library") {
  await runHarvestLibraryCommand(process.argv.slice(3));
} else if (command === "harvest-wikisource-works") {
  await runHarvestWikisourceWorksCommand(process.argv.slice(3));
} else if (command === "wikisource-works-build") {
  const vault = new Vault(join(process.cwd(), "data/vault"));
  try {
    const report = await runWikisourceWorksBuild(join(process.cwd(), "data/raw"), vault);
    writeFileSync(
      join(process.cwd(), "data/research/wikisource-works-report.json"),
      `${JSON.stringify(report, null, 2)}\n`,
    );
    console.log(
      `Wikisource works OK: ${report.works} works; report in data/research/wikisource-works-report.json`,
    );
  } finally {
    vault.close();
  }
} else if (command === "library-describe-trial") {
  // library-describe-trial [size] [model] [earlier-trial.jsonl to reuse its books]
  const size = Number(process.argv[3] ?? "200");
  if (!Number.isInteger(size) || size < 1 || size > 20_000)
    throw new Error("Sample size must be 1-20000");
  const model = process.argv[4] ?? "nvidia/minimaxai/minimax-m3.1-flash";
  const outFile =
    model === "meta/muse-ember-1.1"
      ? join(process.cwd(), "data/research/library-descriptions-ember.jsonl")
      : join(
          process.cwd(),
          `data/research/library-descriptions-trial${
            model === "nvidia/minimaxai/minimax-m3.1-flash"
              ? ""
              : `-${model.replace(/[^a-z0-9]+/gi, "-")}`
          }.jsonl`,
        );
  const result = await runLibraryDescribeTrial(
    join(process.cwd(), "data/raw"),
    outFile,
    size,
    model,
    process.argv[5],
  );
  console.log(
    `Descriptions: ${result.kept} kept of ${result.attempted}; left out: ${JSON.stringify(result.reasons)}`,
  );
} else if (command === "library-build") {
  const report = await runLibraryBuild(
    join(process.cwd(), "data/raw"),
    join(process.cwd(), "data/api/v1/d1-library"),
  );
  writeFileSync(
    join(process.cwd(), "data/research/library-report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(
    `Library OK: ${report.books} books from ${report.collections.length} collections; report in data/research/library-report.json`,
  );
} else if (command === "short-histories") {
  const limitRaw = process.argv[3];
  const limit = limitRaw ? Number(limitRaw) : undefined;
  const model = process.argv[4] ?? "meta/muse-ember-1.1";
  const result = await runShortHistoriesBatch(process.cwd(), {
    model,
    ...(limit !== undefined && Number.isFinite(limit) ? { limit } : {}),
  });
  console.log(
    `Short Histories complete: attempted=${result.attempted}, written=${result.written}, failed=${result.failed}`,
  );
} else if (command === "vision-guides") {
  const limitRaw = process.argv[3];
  const limit = limitRaw ? Number(limitRaw) : undefined;
  const model = process.argv[4] ?? "meta/muse-ember-1.1";
  const result = await runVisionGuidesBatch(process.cwd(), {
    model,
    ...(limit !== undefined && Number.isFinite(limit) ? { limit } : {}),
  });
  console.log(
    `Vision QC complete: attempted=${result.attempted}, ok=${result.ok}, flagged=${result.flagged}, broken=${result.broken}`,
  );
} else if (command === "people") {
  await runPeopleCommand(process.argv[3], process.argv.slice(4));
} else if (command === "corpus-save") {
  const saved = await saveCorpus(process.cwd());
  console.log(`Saved ${saved.texts} texts and a list of ${saved.sources} sources to corpus/`);
} else if (command === "corpus-restore") {
  const back = await restoreCorpus(process.cwd());
  console.log(
    `Put back ${back.texts} texts and ${back.files} files; kept ${back.kept} already here`,
  );
} else if (command === "library-seed-local" || command === "library-seed-remote") {
  runD1Seed(
    command === "library-seed-remote" ? "remote" : "local",
    LIBRARY_D1_DATABASE,
    join(process.cwd(), "data/api/v1/d1-library"),
  );
} else {
  console.error(
    `Unknown command "${command}". Supported: build, og, relief, sheets, harvest, harvest-polities, harvest-wikisource, harvest-wikiquote, harvest-museums, harvest-literature, harvest-culture, harvest-archive-ocr, synthesize, synthesize-polities, knowledge-bench, knowledge-plan, knowledge-write, enrich, r2-sync, d1-seed-local, d1-seed-remote, harvest-library, library-build, library-seed-local, library-seed-remote, library-describe-trial, harvest-wikisource-works, wikisource-works-build, corpus-save, corpus-restore`,
  );
  process.exit(1);
}

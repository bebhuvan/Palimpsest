import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { completeJsonObject } from "../../sources/index.ts";
import { isBannedModel } from "../llm-batch.ts";
import { buildV7Prompts, validateDossierCandidate } from "../synthesis.ts";
import {
  BENCH_SLUGS,
  type BenchFixture,
  benchDir,
  freezeBenchFixtures,
  loadBenchFixture,
} from "./bench-fixtures.ts";
import {
  applyPassageCitations,
  buildDossierSystemPrompt,
  buildDossierUserPrompt,
  DOSSIER_PROMPT_VERSION,
} from "./dossier-recipe.ts";
import { judgeSentences, type SentenceVerdict } from "./judge.ts";
import { collectProse, narrativeSentences, type ProseMetrics, scoreProse } from "./metrics.ts";
import { packToPassages, passagesText } from "./passages.ts";

/**
 * `npm run knowledge:bench` (BUILD_PLAN §10.2 part 5): the place where writer prompts are
 * tuned. It never writes to the vault and never publishes. Bench runs may use models that are
 * banned from publishing (that is how a ban gets re-examined), but only free or explicitly
 * chosen ones: nothing runs unless `--model` is given.
 */

type PromptId = "v7" | "v8";

interface RunOptions {
  prompt: PromptId;
  model: string;
  judge?: string | undefined;
  runs: number;
  slugs: readonly string[];
  concurrency: number;
  label: string;
}

interface BenchResult {
  slug: string;
  run: number;
  prompt: PromptId;
  promptVersion: string;
  model: string;
  ms: number;
  valid: boolean;
  repaired: boolean;
  errors: string[];
  draft: unknown;
  metrics?: ProseMetrics | undefined;
  judge?: string | undefined;
  verdicts?: SentenceVerdict[] | undefined;
  failure?: string | undefined;
  judgeFailure?: string | undefined;
}

const WRITER_TIMEOUT_MS = 900_000;
const WRITER_MAX_TOKENS = 12_000;

function buildPrompts(prompt: PromptId, fx: BenchFixture) {
  const passages = packToPassages(fx.pack);
  if (prompt === "v7") return { ...buildV7Prompts(fx.pack, fx.baseBytes), passages };
  return {
    system: buildDossierSystemPrompt(),
    user: buildDossierUserPrompt(fx.pack, passages),
    passages,
  };
}

async function writeOnce(model: string, system: string, user: string): Promise<unknown> {
  const res = await completeJsonObject({
    modelSpec: model,
    systemPrompt: system,
    userPrompt: user,
    maxTokens: WRITER_MAX_TOKENS,
    reasoningEffort: "low",
    timeoutMs: WRITER_TIMEOUT_MS,
    streamIdleTimeoutMs: 180_000,
    stream: model.startsWith("nvidia/") ? true : undefined,
    retries: 1,
  });
  return res.parsed;
}

async function benchOne(fx: BenchFixture, run: number, opts: RunOptions): Promise<BenchResult> {
  const started = Date.now();
  const { system, user, passages } = buildPrompts(opts.prompt, fx);
  const allowed = new Set(fx.pack.allowedSources.map((s) => s.id));
  const attested = new Set(fx.attestedYears);
  const requireAll = opts.prompt === "v7";
  const validate = (draft: unknown) => {
    if (opts.prompt === "v8") applyPassageCitations(draft, passages, allowed);
    return validateDossierCandidate(
      draft,
      fx.dossier,
      opts.model,
      fx.evidenceSha256,
      attested,
      undefined,
      requireAll,
    );
  };
  const base = {
    slug: fx.slug,
    run,
    prompt: opts.prompt,
    promptVersion: opts.prompt === "v7" ? "v7.0" : DOSSIER_PROMPT_VERSION,
    model: opts.model,
  };

  let draft: unknown;
  let verdict: ReturnType<typeof validate>;
  let repaired = false;
  try {
    draft = await writeOnce(opts.model, system, user);
    verdict = validate(draft);
    if (!verdict.ok) {
      repaired = true;
      const repair = `${user}\n\nYour previous JSON:\n${JSON.stringify(draft)}\n\nIt failed these checks:\n- ${verdict.errors.join("\n- ")}\n\nReturn the full corrected JSON object. Fix only what the checks name; add no new facts.`;
      draft = await writeOnce(opts.model, system, repair);
      verdict = validate(draft);
    }
  } catch (error) {
    return {
      ...base,
      ms: Date.now() - started,
      valid: false,
      repaired,
      errors: [],
      draft,
      failure: error instanceof Error ? error.message : String(error),
    };
  }

  const evidence = passagesText(passages);
  const units = collectProse(draft);
  const result: BenchResult = {
    ...base,
    ms: Date.now() - started,
    valid: verdict.ok,
    repaired,
    errors: verdict.ok ? [] : verdict.errors,
    draft,
    metrics: scoreProse(units, evidence),
  };
  if (opts.judge) {
    result.judge = opts.judge;
    // A bad judge reply is recorded, never fatal: the draft and its free metrics still count.
    try {
      result.verdicts = await judgeSentences(opts.judge, evidence, narrativeSentences(units));
    } catch (error) {
      result.judgeFailure = error instanceof Error ? error.message : String(error);
    }
  }
  return result;
}

async function runPool<T>(
  items: readonly T[],
  size: number,
  worker: (t: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const item = items[next];
        next += 1;
        if (item !== undefined) await worker(item);
      }
    }),
  );
}

async function runBench(rootDir: string, opts: RunOptions): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = join(benchDir(rootDir), "runs", `${stamp}-${opts.label}`);
  mkdirSync(outDir, { recursive: true });
  const jobs = opts.slugs.flatMap((slug) =>
    Array.from({ length: opts.runs }, (_, i) => ({ slug, run: i + 1 })),
  );
  await runPool(jobs, opts.concurrency, async ({ slug, run }) => {
    const fx = loadBenchFixture(rootDir, slug);
    const res = await benchOne(fx, run, opts);
    writeFileSync(join(outDir, `${slug}--${run}.json`), JSON.stringify(res, null, 2));
    console.log(`${res.prompt} ${slug} #${run}: ${summarizeLine([res])}`);
  });
  console.log(`\nRun saved to ${outDir}`);
  return outDir;
}

function loadRun(dir: string): BenchResult[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as BenchResult);
}

function pct(n: number, d: number): string {
  return d === 0 ? "—" : `${((100 * n) / d).toFixed(1)}%`;
}

function summarizeLine(results: readonly BenchResult[]): string {
  const ok = results.filter((r) => r.metrics);
  const sum = (f: (m: ProseMetrics) => number) =>
    ok.reduce((a, r) => a + (r.metrics ? f(r.metrics) : 0), 0);
  const verdicts = results.flatMap((r) => r.verdicts ?? []);
  const count = (v: string) => verdicts.filter((x) => x.v === v).length;
  const hardIn = sum((m) => m.hardTermsInEvidence.length);
  const parts = [
    `valid ${results.filter((r) => r.valid).length}/${results.length}`,
    `words ${ok.length ? Math.round(sum((m) => m.words) / ok.length) : 0}`,
    `ungrounded nums ${sum((m) => m.ungroundedNumbers.length)}/${sum((m) => m.numbers)}`,
    `names ${sum((m) => m.ungroundedNames.length)}/${sum((m) => m.names)}`,
    `banned ${sum((m) => m.bannedPhraseHits)}`,
    `len-var ${ok.length ? (sum((m) => m.sentenceLengthCv) / ok.length).toFixed(2) : "—"}`,
    `repeat ${
      ok.length
        ? pct(
            sum((m) => m.repeatedTrigramShare),
            ok.length,
          )
        : "—"
    }`,
    `hard-carried ${pct(
      sum((m) => m.hardTermsCarried.length),
      hardIn,
    )}`,
    `min ${(results.reduce((a, r) => a + r.ms, 0) / Math.max(1, results.length) / 60_000).toFixed(1)}`,
  ];
  if (verdicts.length > 0) {
    parts.push(`U ${pct(count("U"), verdicts.length)}`, `P ${pct(count("P"), verdicts.length)}`);
  }
  const failed = results.filter((r) => r.failure).length;
  if (failed > 0) parts.push(`call failures ${failed}`);
  const unjudged = results.filter((r) => r.judgeFailure).length;
  if (unjudged > 0) parts.push(`unjudged ${unjudged}`);
  return parts.join(" · ");
}

function describeResult(r: BenchResult): string[] {
  const lines: string[] = [];
  if (r.failure) lines.push(`call failed: ${r.failure.slice(0, 160)}`);
  else if (!r.valid) lines.push(`invalid: ${r.errors.slice(0, 3).join("; ")}`);
  const names = r.metrics?.ungroundedNames ?? [];
  if (names.length) lines.push(`ungrounded names: ${names.join(" | ")}`);
  return lines.map((l) => `    #${r.run} ${l}`);
}

function report(dirs: readonly string[]): void {
  for (const dir of dirs) {
    const results = loadRun(dir);
    console.log(`\n## ${dir.split("/").pop()}`);
    console.log(`ALL: ${summarizeLine(results)}`);
    for (const slug of [...new Set(results.map((r) => r.slug))].sort()) {
      const rs = results.filter((r) => r.slug === slug);
      console.log(`  ${slug}: ${summarizeLine(rs)}`);
      for (const line of rs.flatMap(describeResult)) console.log(line);
    }
  }
}

function flagValue(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function parseRunOptions(rest: readonly string[]): RunOptions {
  const prompt = flagValue(rest, "--prompt");
  const model = flagValue(rest, "--model");
  if (prompt !== "v7" && prompt !== "v8") throw new Error("--prompt must be v7 or v8");
  if (!model) throw new Error("--model is required; the bench never picks a model for you");
  const judge = flagValue(rest, "--judge");
  if (judge && model.split("/")[1] === judge.split("/")[1]) {
    throw new Error("Writer and judge must be different model families (BUILD_PLAN §10.2).");
  }
  if (isBannedModel(model)) {
    console.warn(`Note: ${model} is banned from publishing; bench output is never published.`);
  }
  return {
    prompt,
    model,
    judge,
    runs: Number(flagValue(rest, "--runs") ?? 1),
    slugs: flagValue(rest, "--slugs")?.split(",") ?? [...BENCH_SLUGS],
    concurrency: Number(flagValue(rest, "--concurrency") ?? 3),
    label: `${prompt}-${model.replace(/[^a-z0-9.-]+/gi, "_")}`,
  };
}

const USAGE =
  "Usage: knowledge-bench freeze [slug…] | run --prompt v7|v8 --model <spec> [--judge <spec>] [--runs N] [--slugs a,b] [--concurrency N] | report <dir…>";

export async function runKnowledgeBench(args: readonly string[], rootDir = process.cwd()) {
  const [sub, ...rest] = args;
  if (sub === "freeze") {
    await freezeBenchFixtures(rootDir, rest.length > 0 ? rest : BENCH_SLUGS);
  } else if (sub === "report" && rest.length > 0) {
    report(rest);
  } else if (sub === "run") {
    const dir = await runBench(rootDir, parseRunOptions(rest));
    report([dir]);
  } else {
    throw new Error(USAGE);
  }
}

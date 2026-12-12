import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const ALLOWED_DOCS = new Set([
  "README.md",
  "AGENTS.md",
  "BUILD_PLAN.md",
  "docs-vision.md",
  "PROGRESS.md",
]);
// `.claude` holds local agent worktrees (git-excluded copies of the repo), not project files.
const SKIP_DIRS = new Set([
  ".git",
  ".claude",
  "node_modules",
  "data",
  ".tools",
  ".svelte-kit",
  "build",
  ".wrangler",
]);
const BANNED_JUNK = [".opencode", ".worktrees", "bun.lock"];

function walk(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, results);
    else results.push(relative(ROOT, full));
  }
  return results;
}

function nonEmptyLoc(file) {
  return readFileSync(join(ROOT, file), "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0).length;
}

const files = walk(ROOT);
const failures = [];

for (const junk of BANNED_JUNK) {
  if (existsSync(join(ROOT, junk))) failures.push(`Forbidden V2 artifact exists: ${junk}`);
}
for (const file of files) {
  if (!file.includes("/") && file.endsWith(".log")) {
    failures.push(`Stray root log file: ${file}`);
  }
  if (file.endsWith(".md") && !ALLOWED_DOCS.has(file)) {
    failures.push(`Doc sprawl detected (5-doc cap): ${file}`);
  }
}

if (existsSync(join(ROOT, "PROGRESS.md"))) {
  const progressLines = readFileSync(join(ROOT, "PROGRESS.md"), "utf8").split("\n").length;
  if (progressLines > 35) {
    failures.push(`PROGRESS.md too long (${progressLines} lines; ceiling is 35).`);
  }
}

const srcFiles = files.filter(
  (f) =>
    !f.endsWith(".d.ts") &&
    (/^(packages\/[^/]+\/src|pipeline\/src)\/.+\.ts$/.test(f) ||
      /^apps\/[^/]+\/src\/.+\.(ts|svelte)$/.test(f)),
);
const testFiles = files.filter((f) =>
  /^(packages\/[^/]+|pipeline|apps\/[^/]+)\/test\/.+\.test\.ts$/.test(f),
);

const srcLoc = srcFiles.reduce((sum, f) => sum + nonEmptyLoc(f), 0);
const testLoc = testFiles.reduce((sum, f) => sum + nonEmptyLoc(f), 0);
const ratio = srcLoc === 0 ? 0 : testLoc / srcLoc;

if (srcLoc > 0 && ratio > 0.35) {
  failures.push(
    `Test sprawl detected: test LOC (${testLoc}) is ${(ratio * 100).toFixed(1)}% of source LOC (${srcLoc}); ceiling is 35%.`,
  );
}

// The Daylight type system (apps/web/src/app.css, BUILD_PLAN.md §13): components size type only
// through the named sizes and the serif display sizes only through the --type-* shorthands.
const TYPE_RULES = [
  [
    /font-size:(?!\s*(?:var\(--fs-[a-z]+\)|inherit|calc\(var\(--fs-[a-z]+\) \* var\(--aa(?:, 1)?\)\));)[^;]*;/g,
    "raw font-size (use var(--fs-*))",
  ],
  [/\bfont:(?!\s*(?:var\(--type-[a-z]+\)|inherit);)[^;]*;/g, "font shorthand (use var(--type-*))"],
  // A paragraph's first rendered line restyled (big spaced capitals, then plain text) breaks a
  // sentence in two at whatever width the screen happens to wrap it; the owner rejected it.
  [/::first-line\b/g, "::first-line styling (a sentence must read in one voice)"],
];
for (const file of files.filter((f) => /^apps\/web\/src\/.+\.svelte$/.test(f))) {
  const text = readFileSync(join(ROOT, file), "utf8");
  for (const [pattern, why] of TYPE_RULES) {
    for (const match of text.matchAll(pattern)) failures.push(`${file}: ${why}: ${match[0]}`);
  }
}

if (failures.length > 0) {
  console.error(`Guardrails failed:\n${failures.map((msg) => `  - ${msg}`).join("\n")}`);
  process.exit(1);
}

console.log(
  `Guardrails OK: ${files.filter((f) => f.endsWith(".md")).length}/5 docs · src=${srcLoc} LOC · test=${testLoc} LOC (${(ratio * 100).toFixed(1)}% <= 35%)`,
);

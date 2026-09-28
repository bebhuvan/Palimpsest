import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = fileURLToPath(new URL("..", import.meta.url));
// adapter-static's default trailing-slash setting writes this file for the route /year/1543.
const pagePath = join(webRoot, "build", "year", "1543.html");
const SIZE_BUDGET_BYTES = 150 * 1024;

let html = "";

beforeAll(() => {
  const build = Bun.spawnSync([process.execPath, "run", "build"], {
    cwd: webRoot,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (build.exitCode !== 0) {
    throw new Error(`web build failed with exit code ${build.exitCode}`);
  }
  html = readFileSync(pagePath, "utf8");
}, 180_000);

describe("prerendered /year/1543", () => {
  test("ships no JavaScript", () => {
    expect(html.includes("<script")).toBe(false);
  });

  test("stays under the dossier HTML budget", () => {
    expect(statSync(pagePath).size).toBeLessThan(SIZE_BUDGET_BYTES);
  });

  test("renders every section in order", () => {
    const headings = [
      "In view",
      "What flowed in",
      "Science &amp; discovery",
      "Print, Bodies, and Matchlocks",
      "War",
      "Sieges and alliances",
      "Born",
      "Died",
      "Echoes",
      "Curiosities",
      "Disclosure",
      "Sources",
    ];
    let cursor = -1;
    for (const heading of headings) {
      const at = html.indexOf(heading, cursor + 1);
      expect(at, `heading ${heading}`).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  test("carries the disclosure block with its licence attribution", () => {
    expect(html).toContain("Written with AI assistance from public sources.");
    expect(html).toContain("fixture: hand-assembled from the 2026-09-28 writer trial");
    expect(html).toContain("none (fixture)");
    expect(html).toContain("Wikipedia contributors");
  });

  test("renders a door as a record link", () => {
    expect(html).toContain('<a href="/record/nicolaus-copernicus">');
  });
});

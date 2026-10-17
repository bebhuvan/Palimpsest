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

  test("carries no hydration markers (the page has no JavaScript to hydrate)", () => {
    expect(html.match(/<!--.*?-->/g) ?? []).toEqual([]);
  });

  test("stays under the dossier HTML budget", () => {
    expect(statSync(pagePath).size).toBeLessThan(SIZE_BUDGET_BYTES);
  });

  test("renders every section in order", () => {
    const headings = [
      '<h1 class="year">1543</h1>',
      '<div class="rail">In view</div>',
      "When Heavens and Bodies Moved",
      "Fires Across Three Continents",
      "Lives that began in 1543",
      "Lives that ended in 1543",
      '<div class="rail">The register</div>',
      "Power &amp; politics",
      "How this page was made",
    ];
    let cursor = -1;
    for (const heading of headings) {
      const at = html.indexOf(heading, cursor + 1);
      expect(at, `heading ${heading}`).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  test("ends with a disclosure that says the preview is unaudited", () => {
    expect(html).toContain("Written with AI assistance from public sources.");
    expect(html).toContain("has not yet been checked sentence by sentence by a second model");
    expect(html).not.toContain("every name and number was verified");
    expect(html).toContain("Wikipedia contributors");
    expect(html.lastIndexOf("<h2")).toBe(html.indexOf('<h2 class="rail">How this page was made'));
  });

  test("renders a featured battle block from data inside its chapter", () => {
    expect(html).toContain('<figure class="specimen wide">');
    expect(html).toContain("Andrea Doria");
    expect(html.indexOf('<figure class="specimen wide">')).toBeLessThan(
      html.indexOf('<div class="rail">The register</div>'),
    );
  });

  test("renders who held the ground", () => {
    expect(html).toContain("Who held the ground");
    expect(html).toContain("Suleiman the Magnificent");
  });

  test("renders the register as an index of cards opening the register page", () => {
    expect(html).toContain('<a class="card" href="/year/1543/register#gelawdewos">');
  });

  test("renders a door as a link into the register page", () => {
    expect(html).toContain('<a class="door" href="/year/1543/register#nicolaus-copernicus">');
  });

  test("the register page holds every note, ships no JavaScript and ends with the disclosure", () => {
    const register = readFileSync(join(webRoot, "build", "year", "1543", "register.html"), "utf8");
    expect(register).toContain('id="gelawdewos"');
    expect(register).toContain('<a class="door" href="#nicolaus-copernicus">');
    expect(register.includes("<script")).toBe(false);
    expect(register.lastIndexOf("<h2")).toBe(
      register.indexOf('<h2 class="rail">How this page was made'),
    );
  });
});

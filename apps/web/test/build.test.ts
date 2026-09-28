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
      "<h1>1543</h1>",
      "<h2>In view</h2>",
      "When Heavens and Bodies Moved",
      "Fires Across Three Continents",
      "<h2>Born</h2>",
      "<h2>Died</h2>",
      "<h2>Register</h2>",
      "<h3>Power &amp; politics</h3>",
      "<h2>Disclosure</h2>",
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
    expect(html.lastIndexOf("<h2>")).toBe(html.indexOf("<h2>Disclosure</h2>"));
  });

  test("renders a featured battle block from data inside its chapter", () => {
    expect(html).toContain('<figure class="block battle">');
    expect(html).toContain("Andrea Doria");
    expect(html.indexOf('<figure class="block battle">')).toBeLessThan(
      html.indexOf("<h2>Register</h2>"),
    );
  });

  test("renders who held the ground", () => {
    expect(html).toContain("<h2>Who held the ground</h2>");
    expect(html).toContain("Suleiman the Magnificent");
  });

  test("renders the register with its entries' notes", () => {
    expect(html).toContain('<a href="#gelawdewos">Gelawdewos</a>');
  });

  test("renders a door as a record link", () => {
    expect(html).toContain('<a href="#nicolaus-copernicus">');
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Door, Paragraph } from "@palimpsest/contracts";
import { compile } from "svelte/compiler";
import { render } from "svelte/server";
import { paragraphSegments, RECORDS_ON_PAGE } from "../src/lib/prose";

const lib = fileURLToPath(new URL("../src/lib/", import.meta.url));
const testDir = fileURLToPath(new URL(".", import.meta.url));
let counter = 0;

/** Render the real Paragraph component server-side, as the build does. */
async function renderParagraph(
  paragraph: Paragraph,
  onPage: ReadonlySet<string> = new Set(paragraph.doors.map((door) => door.record)),
): Promise<string> {
  const source = readFileSync(join(lib, "Paragraph.svelte"), "utf8");
  const compiled = compile(source, {
    generate: "server",
    filename: "Paragraph.svelte",
    dev: false,
  });
  const prose = JSON.stringify(pathToFileURL(join(lib, "prose.ts")).href);
  const file = join(testDir, `.__render.${process.pid}.${counter++}.mjs`);
  writeFileSync(file, compiled.js.code.replace('"./prose"', prose));
  // The imported module must share the context key the test passes, so both read one prose.ts.
  try {
    const component = await import(pathToFileURL(file).href);
    const context = new Map([[RECORDS_ON_PAGE, onPage]]);
    return render(component.default, { props: { paragraph }, context }).body;
  } finally {
    rmSync(file, { force: true });
  }
}

function paragraph(text: string, doorText: string, record: string): Paragraph {
  const start = text.indexOf(doorText);
  if (start < 0) throw new Error(`test setup: ${JSON.stringify(doorText)} not in text`);
  const door: Door = { start, end: start + doorText.length, record };
  return { text, doors: [door], origin: "curated", evidence: [] };
}

describe("Paragraph rendering", () => {
  test("a door wraps exactly its anchored text and nothing else", async () => {
    const body = await renderParagraph(
      paragraph(
        "On 21 March, Nicholas Copernicus died.",
        "Nicholas Copernicus",
        "nicolaus-copernicus",
      ),
    );
    expect(body).toContain('<a class="door" href="#nicolaus-copernicus">Nicholas Copernicus</a>');
    expect(body).toContain("On 21 March, ");
    expect(body).toContain(" died.");
  });

  test("a door whose record is not on the page renders as plain text", async () => {
    const body = await renderParagraph(
      paragraph("Salt went north to the coast.", "north", "north"),
      new Set(["nicolaus-copernicus"]),
    );
    expect(body).not.toContain("<a");
    expect(body.replace(/<!--[^>]*-->/g, "")).toContain("Salt went north to the coast.");
  });

  test("an astral character before a door keeps the anchor exact", async () => {
    const text = "𝔸thenian Nicholas Copernicus";
    const body = await renderParagraph(
      paragraph(text, "Nicholas Copernicus", "nicolaus-copernicus"),
    );
    expect(body).toContain('<a class="door" href="#nicolaus-copernicus">Nicholas Copernicus</a>');
    expect(body).toContain("𝔸thenian ");
  });

  test("text outside doors is escaped, never parsed as markup", async () => {
    const body = await renderParagraph(
      paragraph("<b>bold</b> & Nicholas Copernicus", "Nicholas Copernicus", "nicolaus-copernicus"),
    );
    expect(body).toContain("&lt;b>bold&lt;/b> &amp; ");
    expect(body).not.toContain("<b>bold</b>");
  });

  test("segments concatenate back to the full text", () => {
    const text = "𝔸thenian Nicholas Copernicus";
    const segments = paragraphSegments(
      paragraph(text, "Nicholas Copernicus", "nicolaus-copernicus"),
    );
    expect(segments.map((segment) => segment.value).join("")).toBe(text);
  });
});

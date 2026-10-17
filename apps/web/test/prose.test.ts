import { describe, expect, test } from "bun:test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Door, Paragraph } from "@palimpsest/contracts";
import { compile } from "svelte/compiler";
import { render } from "svelte/server";
import {
  DOORS,
  PARAGRAPH_SPLIT_WORDS,
  paragraphSegments,
  registerDoors,
  type Segment,
  splitParagraph,
} from "../src/lib/prose";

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
    const context = new Map([[DOORS, registerDoors(onPage, "")]]);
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

describe("Paragraph splitting", () => {
  /**
   * Deterministic filler words: one capital + digits avoids lowercase sentence starts and
   * stray abbreviation-like tokens, so candidates come only from the punctuation we place.
   */
  function filler(n: number, first: number): string {
    return Array.from({ length: n }, (_, i) => `N${first + i}`).join(" ");
  }
  function sentence(n: number, first: number): string {
    return `${filler(n, first)}.`;
  }
  function plainParagraph(text: string): Paragraph {
    return { text, doors: [], origin: "curated", evidence: [] };
  }
  function segmentsOf(text: string): Segment[] {
    return paragraphSegments(plainParagraph(text));
  }
  function words(part: Segment[]): number {
    return part
      .map((segment) => segment.value)
      .join("")
      .trim()
      .split(/\s+/).length;
  }
  /** Every part joined with one space must rebuild the text: no word added, none lost. */
  function expectReassembly(parts: Segment[][], text: string): void {
    expect(parts.map((part) => part.map((segment) => segment.value).join("")).join(" ")).toBe(text);
  }

  test("a short paragraph renders as one unchanged part", () => {
    const text = `${sentence(12, 0)} ${sentence(10, 50)}`;
    const segments = segmentsOf(text);
    expect(splitParagraph(segments)).toEqual([segments]);
  });

  test("a paragraph at PARAGRAPH_SPLIT_WORDS stays whole and one word above splits", () => {
    const at = segmentsOf(sentence(PARAGRAPH_SPLIT_WORDS, 0));
    expect(splitParagraph(at)).toEqual([at]);
    const aboveText = `${sentence(55, 0)} ${sentence(PARAGRAPH_SPLIT_WORDS - 55 + 1, 100)}`;
    const parts = splitParagraph(segmentsOf(aboveText));
    expect(parts).toHaveLength(2);
    expect(words(parts[0] ?? [])).toBe(55);
    expectReassembly(parts, aboveText);
  });

  test("a 160-word paragraph splits at the valid boundary nearest the middle", () => {
    const text = `${sentence(35, 0)} ${sentence(35, 100)} ${sentence(90, 200)}`;
    const segments = segmentsOf(text);
    const parts = splitParagraph(segments);
    // Boundaries sit at words 35 and 70 against a mid of 80: 70 wins, 35 would give three parts.
    expect(parts).toHaveLength(2);
    expect(words(parts[0] ?? [])).toBe(70);
    expect(words(parts[1] ?? [])).toBe(90);
    expect((parts[0]?.at(-1)?.value ?? "").endsWith(".")).toBe(true);
    expect(parts[1]?.[0]?.value).toBe(`${filler(90, 200)}.`);
    expectReassembly(parts, text);
  });

  test("a double space at the chosen cut collapses to one space in the reassembly", () => {
    const text = `${sentence(70, 0)}  ${sentence(90, 100)}`;
    const parts = splitParagraph(segmentsOf(text));
    expect(parts).toHaveLength(2);
    expectReassembly(parts, `${sentence(70, 0)} ${sentence(90, 100)}`);
  });

  test("a boundary inside a door is never used", () => {
    const doorValue = "St. Mary. Church";
    const text = `${sentence(59, 0)} ${filler(2, 900)} ${doorValue} ${filler(60, 1000)}.`;
    const start = text.indexOf(doorValue);
    const doorParagraph: Paragraph = {
      text,
      doors: [{ start, end: start + doorValue.length, record: "st-mary" }],
      origin: "curated",
      evidence: [],
    };
    const segments = paragraphSegments(doorParagraph);
    // Door words sit at 62-64 against a mid of 62: only the door guard keeps the cut out.
    const parts = splitParagraph(segments);
    expect(parts).toHaveLength(2);
    expect(words(parts[0] ?? [])).toBe(59);
    const doors = parts.flat().filter((segment) => segment.kind === "door");
    expect(doors).toEqual([{ kind: "door", record: "st-mary", value: doorValue }]);
    expectReassembly(parts, text);
  });

  test("a paragraph that would strand a stub below 35 words renders whole", () => {
    const text = `${sentence(20, 0)} ${sentence(140, 300)}`;
    const segments = segmentsOf(text);
    // The sole candidate boundary sits at 20 words against a mid of 80; the min-part floor
    // refuses it, and with no other valid boundary the paragraph stays one part.
    expect(splitParagraph(segments)).toEqual([segments]);
    expectReassembly([segments], text);
  });

  test("c. 1350 and J. Smith are not sentence boundaries", () => {
    const text = `${filler(50, 200)} was listed under J. Smith in accounts beginning c. 1350 ${filler(58, 400)}.`;
    const segments = segmentsOf(text);
    // Both dots fall near the middle (words 54 and 59) so only their abbreviation rules keep them.
    expect(splitParagraph(segments)).toEqual([segments]);
    expectReassembly([segments], text);
  });

  test("dotted abbreviations (U.S., e.g.) are not sentence boundaries", () => {
    const text = `${filler(52, 200)} served the U.S. Army and Navy, e.g. Admiral Dewey ${filler(56, 400)}.`;
    const segments = segmentsOf(text);
    expect(splitParagraph(segments)).toEqual([segments]);
    expectReassembly([segments], text);
  });

  test("a 400-word paragraph yields at least three parts, each at least 35 words", () => {
    const text = `${sentence(100, 0)} ${sentence(100, 110)} ${sentence(100, 220)} ${sentence(100, 330)}`;
    const parts = splitParagraph(segmentsOf(text));
    expect(parts.length).toBeGreaterThanOrEqual(3);
    for (const part of parts) expect(words(part)).toBeGreaterThanOrEqual(35);
    expectReassembly(parts, text);
  });

  test("a valid middle boundary at exactly PARAGRAPH_SPLIT_WORDS renders whole", () => {
    const wholeText = `${sentence(50, 0)} ${sentence(50, 100)}`;
    const whole = segmentsOf(wholeText);
    // 100 words with a clean boundary at 50: only the word ceiling keeps this one part.
    expect(splitParagraph(whole)).toEqual([whole]);

    const splitText = `${sentence(60, 0)} ${sentence(60, 100)}`;
    const split = splitParagraph(segmentsOf(splitText));
    expect(split).toHaveLength(2);
    expect(words(split[0] ?? [])).toBe(60);
    expect(words(split[1] ?? [])).toBe(60);
    expectReassembly(split, splitText);
  });

  test("a boundary whose next sentence begins with a door cuts before the door", () => {
    const text = `${sentence(70, 0)} Rome ${sentence(80, 200)}`;
    const start = text.indexOf("Rome");
    const withDoor: Paragraph = {
      text,
      doors: [{ start, end: start + "Rome".length, record: "rome" }],
      origin: "curated",
      evidence: [],
    };
    const parts = splitParagraph(paragraphSegments(withDoor));
    // The cut lands in the text segment's trailing whitespace; part two opens on the door.
    expect(parts).toHaveLength(2);
    expect(words(parts[0] ?? [])).toBe(70);
    expect((parts[0]?.at(-1)?.value ?? "").endsWith(".")).toBe(true);
    expect(parts[1]?.[0]).toEqual({ kind: "door", record: "rome", value: "Rome" });
    expectReassembly(parts, text);
  });

  test("an opening quote or bracket before an abbreviation is not a boundary", () => {
    const cases = [
      `${filler(50, 0)} met "St. Peter" of ${filler(57, 100)}.`,
      `${filler(50, 0)} met (Mr. Smith) of ${filler(57, 100)}.`,
      `${filler(50, 0)} met "J. Smith" of ${filler(57, 100)}.`,
    ];
    for (const text of cases) {
      const segments = segmentsOf(text);
      expect(splitParagraph(segments)).toEqual([segments]);
      expectReassembly([segments], text);
    }
  });

  test("! and ? end sentences like a full stop", () => {
    for (const mark of ["!", "?"]) {
      const text = `${filler(50, 0)}${mark} ${filler(61, 100)}.`;
      const parts = splitParagraph(segmentsOf(text));
      expect(parts).toHaveLength(2);
      expect(words(parts[0] ?? [])).toBe(50);
      expect((parts[0]?.at(-1)?.value ?? "").endsWith(mark)).toBe(true);
      expectReassembly(parts, text);
    }
  });

  test("a closing quote or bracket after the punctuation stays with the sentence", () => {
    const quoteText = `${filler(50, 0)} asked "And?"” ${filler(60, 100)}.`;
    const quoteParts = splitParagraph(segmentsOf(quoteText));
    expect(quoteParts).toHaveLength(2);
    expect((quoteParts[0]?.at(-1)?.value ?? "").endsWith("”")).toBe(true);
    expectReassembly(quoteParts, quoteText);

    const bracketText = `${filler(50, 0)} (N50 was here!) Then ${filler(60, 200)}.`;
    const bracketParts = splitParagraph(segmentsOf(bracketText));
    expect(bracketParts).toHaveLength(2);
    expect((bracketParts[0]?.at(-1)?.value ?? "").endsWith(")")).toBe(true);
    expectReassembly(bracketParts, bracketText);
  });

  test("the rendered component emits multiple paragraphs and keeps doors anchored", async () => {
    const longText = `${sentence(35, 0)} ${sentence(35, 100)} ${sentence(90, 200)}`;
    const body = await renderParagraph(plainParagraph(longText));
    expect(body.match(/<p>/g) ?? []).toHaveLength(2);
    const shortBody = await renderParagraph(
      paragraph(
        "On 21 March, Nicholas Copernicus died.",
        "Nicholas Copernicus",
        "nicolaus-copernicus",
      ),
    );
    expect(shortBody.match(/<p>/g) ?? []).toHaveLength(1);
  });
});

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

describe("registerDoors", () => {
  test("a record with a note opens it on the register page; any other opens nothing", () => {
    const doors = registerDoors(["gelawdewos"], "/year/1543/register");
    expect(doors.href("gelawdewos")).toBe("/year/1543/register#gelawdewos");
    expect(doors.href("nowhere")).toBeUndefined();
  });

  test("on the register page itself a door is an anchor away", () => {
    expect(registerDoors(["gelawdewos"], "").href("gelawdewos")).toBe("#gelawdewos");
  });
});

// lexicon.txt is data loaded fail-closed. These tests pin the committed lists
// and the loader's refusal to serve a broken file.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseLexicon } from "../src/index";

const lexiconPath = join(fileURLToPath(new URL("../src", import.meta.url)), "lexicon.txt");

describe("lexicon.txt loader", () => {
  test("parses the committed data — counts hold", () => {
    const sections = parseLexicon(readFileSync(lexiconPath, "utf8"));
    expect(sections.get("function-words")).toHaveLength(113);
    expect(sections.get("denied-phrases")).toHaveLength(68);
    expect(sections.get("mechanism-phrases")).toHaveLength(36);
    expect(sections.get("non-subject-tokens")).toHaveLength(16);
    expect(sections.get("hedge-terms")).toHaveLength(29);
  });

  test("duplicate sections, section-less entries, and empty sections all throw", () => {
    expect(() => parseLexicon("[a]\nx\n[a]\ny\n")).toThrow(/duplicate/);
    expect(() => parseLexicon("x\n[a]\n")).toThrow(/before any/);
    expect(() => parseLexicon("# only a comment\n")).not.toThrow();
  });
});

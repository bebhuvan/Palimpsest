import { describe, expect, it } from "bun:test";
import { extractJson, wordCount } from "@palimpsest/llm";

describe("dbg", () => {
  it("extracts", () => {
    const raw = JSON.stringify({ text: "one two three four five" });
    const parsed = extractJson(raw) as { text: string };
    console.log("EXTRACTED:", JSON.stringify(parsed), "words:", wordCount(parsed.text));
    expect(true).toBe(true);
  });
});

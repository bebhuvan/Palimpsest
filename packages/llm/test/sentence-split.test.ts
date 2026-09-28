// The quality rules count runs and windows of sentences, so the splitter has to
// agree with a reader: abbreviations, initials and decimals do not end a sentence.
import { describe, expect, test } from "bun:test";
import { splitSentences } from "../src/index";

describe("splitSentences", () => {
  test("splits on terminal punctuation followed by a new capital", () => {
    expect(splitSentences("One thing. Two things. Three things.")).toEqual([
      "One thing.",
      "Two things.",
      "Three things.",
    ]);
  });

  test("keeps an abbreviating year whole: 'c. 1350'", () => {
    const sentences = splitSentences(
      "The revolt began c. 1350 and ended later. The town recovered.",
    );
    expect(sentences).toHaveLength(2);
    expect(sentences[0]).toBe("The revolt began c. 1350 and ended later.");
  });

  test("keeps a saint whole: 'St. Sophia'", () => {
    const sentences = splitSentences("They prayed at St. Sophia that morning. The fleet arrived.");
    expect(sentences).toHaveLength(2);
    expect(sentences[0]).toBe("They prayed at St. Sophia that morning.");
  });

  test("keeps initials whole: 'J. R. R.'", () => {
    const sentences = splitSentences("J. R. R. Tolkien wrote the book. Fans read it.");
    expect(sentences).toHaveLength(2);
    expect(sentences[0]).toBe("J. R. R. Tolkien wrote the book.");
  });

  test("keeps decimals whole", () => {
    const sentences = splitSentences("Pi is about 3.14 and e is 2.71. Numbers are useful.");
    expect(sentences).toHaveLength(2);
    expect(sentences[0]).toBe("Pi is about 3.14 and e is 2.71.");
  });

  test("does not split inside a quoted sentence final", () => {
    const sentences = splitSentences('He said "Stop." Then he left the room.');
    expect(sentences).toEqual(['He said "Stop."', "Then he left the room."]);
  });

  test("empty and whitespace text yield no sentences", () => {
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("   ")).toEqual([]);
  });
});

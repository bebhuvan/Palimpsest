import { expect, it } from "vitest";
import { corrected } from "../src/compile/corrections.ts";
import { publishedEntities } from "../src/compile/published-entities.ts";

it("puts a stored claim right wherever it sits in the record, and leaves other records alone", () => {
  const story = {
    slug: "chinampas-the-floating-farms-of-tenochtitlan",
    timeline: [{ year: 1520, label: "Smallpox kills Emperor Cuitláhuac" }],
  };
  expect(corrected("story", story).timeline).toEqual([
    { year: 1520, label: "Emperor Cuitláhuac dies, probably of smallpox" },
  ]);
  const other = { slug: "elsewhere", text: "Smallpox kills Emperor Cuitláhuac" };
  expect(corrected("story", other)).toBe(other);
});

it("reads the live pages the build has to keep", () => {
  expect([...publishedEntities().values()]).toContain("al-ghazali");
});

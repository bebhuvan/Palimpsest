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

it("dates the An Lushan rebellion to 755 and leaves the battle of Talas in 751", () => {
  const samye = {
    slug: "tibetan-empire-samye-780",
    detail: "weakened by the An Lushan rebellion, which began in 751 and lasted until 763",
    other: "the 751 CE Talas frontier",
  };
  expect(corrected("dossier", samye)).toEqual({
    ...samye,
    detail: "weakened by the An Lushan rebellion, which began in 755 and lasted until 763",
  });
});

it("gives Talleyrand's ten million francs to him and his associates together", () => {
  const talleyrand = {
    slug: "charles-maurice-de-talleyrand-perigord",
    text: "amassed about 10 million francs during the reorganisation of German lands",
  };
  expect(corrected("entity", talleyrand).text).toContain("with associates amassed about");
});

it("reads the live pages the build has to keep", () => {
  expect([...publishedEntities().values()]).toContain("al-ghazali");
});

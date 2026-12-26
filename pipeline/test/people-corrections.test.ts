import { QidSchema } from "@palimpsest/schema";
import { expect, it } from "vitest";
import { placed } from "../src/compile/catalogs/people-corrections.ts";
import { ownLanguageName, parseWikidataEntity } from "../src/sources/index.ts";

const qid = (id: string) => QidSchema.parse(id);

function speaker(...languages: string[]) {
  const claims = languages.map((id) => ({
    mainsnak: {
      snaktype: "value",
      property: "P1412",
      datatype: "wikibase-item",
      datavalue: { type: "wikibase-entityid", value: { "entity-type": "item", id } },
    },
    rank: "normal",
    type: "statement",
  }));
  return parseWikidataEntity(
    new TextEncoder().encode(
      JSON.stringify({
        id: "Q42992",
        labels: {
          en: { language: "en", value: "Golda Meir" },
          ru: { language: "ru", value: "Голда Меир" },
        },
        claims: { P1412: claims },
      }),
    ),
  );
}

it("never gives a name in a second language when the first is not held", () => {
  const labels = new Map([
    [qid("Q9288"), { label: "Hebrew", wikiCode: "he" }],
    [qid("Q7737"), { label: "Russian", wikiCode: "ru" }],
  ]);
  expect(ownLanguageName(speaker("Q9288", "Q7737"), "Golda Meir", labels)).toBeUndefined();
  expect(ownLanguageName(speaker("Q7737", "Q9288"), "Golda Meir", labels)).toBe("Голда Меир");
});

it("puts people the plain boxes misplace where they belong", () => {
  const hannibal = { qid: qid("Q36456"), region: "europe", coords: [10.3, 36.9] } as const;
  expect(placed({ ...hannibal, coords: [10.3, 36.9] })).toMatchObject({
    region: "west-asia-north-africa",
    coords: [10.3, 36.9],
  });
  const meir = { qid: qid("Q42992"), region: "central-asia-steppe" as const };
  const { region, coords } = placed({ ...meir, coords: [70.1167, 58.65] as [number, number] });
  expect([region, coords]).toEqual(["europe", [30.524, 50.45]]);
});

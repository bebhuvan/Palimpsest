import { expect, it } from "vitest";
import { yearsInTitle } from "../src/compile/arc-years.ts";

it("reads a connection's years from its title and nothing from other numbers", () => {
  const cases: [string, [number, number] | null][] = [
    ["1281 Bilingual Tamil Shiva Temple Charter", [1281, 1281]],
    ["Yaqut al-Hamawi's 1219 Library Copying", [1219, 1219]],
    ["Orbital Spaceflight Rivalries (1957–1969)", [1957, 1969]],
    ["821–823 CE Sino-Tibetan Parity Pillar", [821, 823]],
    ["The 1185 BCE Sea-Raiders Correspondence", [-1185, -1185]],
    ["From 1348 Plague Chaos to 1377 Quarantine Law", [1348, 1377]],
    ["Mahad Satyagraha to 1950 Constitution", null],
    ["Shiji Chapter 123: Zhang Qian's Dayuan Reports", null],
    ["Project 523 Cold-Ether Qinghaosu Breakthrough", null],
    ["260-Day Ritual Calendar & Zapotec Glyphs", null],
    ["Qhapaq Ñan (40,000 km Andean Stone Highway)", null],
    ["Female Literary & Historical Genius in the 1140s", null],
    ["Red Sea Pepper Route", null],
  ];
  for (const [title, years] of cases) expect(yearsInTitle(title), title).toEqual(years);
});

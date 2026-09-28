import { describe, expect, test } from "bun:test";
import { infoboxLinks, infoboxText, parseQuantity, readInfobox } from "../src/sources";
import { loadHtml } from "./helpers";

const waynaDaga = await loadHtml("infobox-wayna-daga.json");
const revolutionibus = await loadHtml("infobox-de-revolutionibus.json");

describe("readInfobox", () => {
  test("reads the Wayna Daga military conflict template and its params", () => {
    const infobox = readInfobox(waynaDaga);
    expect(infobox?.template).toBe("Infobox military conflict");
    expect(infobox?.params.combatant1).toBe("[[Ethiopian Empire]]<br /> [[Portuguese Empire]]");
    expect(infobox?.params.result).toBe("Ethiopian–Portuguese victory");
  });

  test("reads the De revolutionibus book template", () => {
    expect(readInfobox(revolutionibus)?.template).toBe("Infobox book");
  });

  test("returns undefined when no transclusion names an infobox", () => {
    expect(readInfobox("<html><body><p>No template here.</p></body></html>")).toBeUndefined();
  });

  test("throws with the page context when a transclusion's data-mw is malformed", () => {
    const html =
      "<html><head><title>Broken page</title></head><body>" +
      '<div typeof="mw:Transclusion" data-mw="{not json"></div></body></html>';
    expect(() => readInfobox(html)).toThrow(/Broken page/);
  });
});

describe("infoboxText", () => {
  const params = readInfobox(waynaDaga)?.params ?? {};

  test("splits every br variant and renders piped links as their label", () => {
    expect(infoboxText(params.strength1 ?? "")).toEqual([
      "8,000 infantry",
      "500 cavalry",
      "70 Portuguese arquebusiers",
      "60 Portuguese cavalry",
    ]);
  });

  test("drops <ref>…</ref> so only the source's own words survive", () => {
    expect(infoboxText(params.casualties1 ?? "")).toEqual(["Unknown", "4 Portuguese killed"]);
  });

  test("drops templates, including a KIA marker and a date template", () => {
    expect(infoboxText("[[Ahmad ibn Ibrahim al-Ghazi| Ahmad ibn Ibrahim]]{{KIA}}")).toEqual([
      "Ahmad ibn Ibrahim",
    ]);
    expect(infoboxText("{{start date and age|1543|2|21|df=y}}")).toEqual([]);
  });

  test("collapses whitespace and drops empty lines", () => {
    expect(infoboxText("  a   b  <br />  <br>\nc  ")).toEqual(["a b", "c"]);
  });
});

describe("infoboxLinks", () => {
  test("returns link targets in order, never their labels", () => {
    expect(infoboxLinks("[[Ethiopian Empire]]<br /> [[Portuguese Empire]]")).toEqual([
      "Ethiopian Empire",
      "Portuguese Empire",
    ]);
    expect(infoboxLinks("[[Gelawdewos of Ethiopia|Gelawdewos]]")).toEqual([
      "Gelawdewos of Ethiopia",
    ]);
  });

  test("reads each line's own links, so a line with two does not shift the next", () => {
    expect(infoboxLinks("[[A]] and [[B]]<br>[[C]]")).toEqual(["A", "B", "C"]);
  });

  test("ignores links inside refs and templates", () => {
    expect(infoboxLinks("[[A]]<ref>[[X]]</ref>{{sfn|[[Y]]}}<br>[[C]]")).toEqual(["A", "C"]);
  });
});

describe("parseQuantity", () => {
  test("reads a leading number and keeps its thousands separators out of the value", () => {
    expect(parseQuantity("8,000 infantry")).toEqual({ value: 8000, unit: "infantry" });
    expect(parseQuantity("1,200 cavalry")).toEqual({ value: 1200, unit: "cavalry" });
  });

  test("carries each hedge the source uses", () => {
    expect(parseQuantity("c. 500 cavalry")).toEqual({
      value: 500,
      unit: "cavalry",
      bound: "about",
    });
    expect(parseQuantity("about 1,000 men")).toEqual({
      value: 1000,
      unit: "men",
      bound: "about",
    });
    expect(parseQuantity("~3,000 soldiers")).toEqual({
      value: 3000,
      unit: "soldiers",
      bound: "about",
    });
    expect(parseQuantity("over 14,000 troops")).toEqual({
      value: 14000,
      unit: "troops",
      bound: "over",
    });
    expect(parseQuantity("more than 5 ships")).toEqual({
      value: 5,
      unit: "ships",
      bound: "over",
    });
    expect(parseQuantity("at least 3,000 men")).toEqual({
      value: 3000,
      unit: "men",
      bound: "at-least",
    });
    expect(parseQuantity("up to 10,000 men")).toEqual({
      value: 10000,
      unit: "men",
      bound: "at-most",
    });
    expect(parseQuantity("at most 100 men")).toEqual({
      value: 100,
      unit: "men",
      bound: "at-most",
    });
  });

  test("refuses a range rather than picking an end", () => {
    expect(parseQuantity("10,000–12,000")).toBeUndefined();
    expect(parseQuantity("10,000-12,000 men")).toBeUndefined();
  });

  test("refuses a words-only line", () => {
    expect(parseQuantity("Unknown")).toBeUndefined();
    expect(parseQuantity("Extensive; over half of the army killed or captured")).toBeUndefined();
  });

  test("refuses a number with no unit to name it", () => {
    expect(parseQuantity("8,000")).toBeUndefined();
  });
});

describe("infobox wikitext from the 2026-09-28 sweep of real articles", () => {
  test("expands a list template spanning lines and drops a footnote template", () => {
    const wt =
      "{{ubl|'''Land forces:'''|100,000 soldiers in total, including:}}\n* 75,000 regulars{{efn|A note\nacross lines}}";
    expect(infoboxText(wt)).toEqual([
      "Land forces:",
      "100,000 soldiers in total, including:",
      "75,000 regulars",
    ]);
  });

  test("keeps a piped link inside a list template whole", () => {
    expect(infoboxText("{{plainlist|[[Ottoman Empire|Ottomans]]|[[Safavid Iran]]}}")).toEqual([
      "Ottomans",
      "Safavid Iran",
    ]);
  });

  test("drops bullets, emphasis and comments", () => {
    expect(infoboxText("* Moroccan victory<br>*''Indios auxiliares''<!-- hidden -->")).toEqual([
      "Moroccan victory",
      "Indios auxiliares",
    ]);
  });

  test("refuses a line that gives alternative figures", () => {
    expect(parseQuantity("60,000 or 100,000")).toBeUndefined();
    expect(parseQuantity("700 Spaniards (as for early 1537), 50,000 auxiliaries")).toBeUndefined();
    expect(parseQuantity("80,000 soldiers in total (estimates)")).toEqual({
      value: 80000,
      unit: "soldiers in total (estimates)",
    });
  });
});

describe("infobox templates that wrap or separate text", () => {
  test("a wrapper keeps its text and a dropped template never fuses words", () => {
    expect(infoboxText("{{nowrap|Ottoman Empire}}")).toEqual(["Ottoman Empire"]);
    expect(infoboxText("Ottomans{{·}}Safavids")).toEqual(["Ottomans Safavids"]);
  });
});

test("a flag icon's file link leaves no size label in a name", () => {
  expect(
    infoboxText(
      "[[File:Flag of the Ottoman Empire.svg|24px]] [[Ottoman Empire]]<br>[[Image:X.png|20px|link=Y]] [[Hayreddin Barbarossa]]",
    ),
  ).toEqual(["Ottoman Empire", "Hayreddin Barbarossa"]);
});

test("a flag icon's file link is never a party's link target", () => {
  expect(infoboxLinks("[[File:Flag of the Ottoman Empire.svg|24px]] [[Ottoman Empire]]")).toEqual([
    "Ottoman Empire",
  ]);
});

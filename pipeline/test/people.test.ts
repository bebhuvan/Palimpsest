import { describe, expect, it } from "vitest";
import {
  assignPeopleSlugs,
  focalYearOf,
  parsePeoplePool,
  peopleStyleErrors,
  readFurtherLinks,
  selectPeople,
} from "../src/compile/index.ts";
import { parsoidPageMeta } from "../src/sources/index.ts";

const HEAD =
  "?p\t?sl\t?label\t?enwiki\t?birth\t?death\t?floruit\t?bcoord\t?wcoord\t?dcoord\t?ccoord\t?occs";
const E = "http://www.wikidata.org/entity";

function row(
  q: string,
  sl: number,
  label: string,
  birth: string,
  death: string,
  point: string,
  occs = "",
) {
  return [
    `<${E}/${q}>`,
    String(sl),
    label ? `"${label}"@en` : "",
    `<https://en.wikipedia.org/wiki/${label.replace(/ /g, "_") || q}>`,
    birth,
    death,
    "",
    point,
    "",
    "",
    "",
    `"${occs}"`,
  ].join("\t");
}

describe("People of the Age: Wikidata pool", () => {
  it("reads RDF dates (year 0 is 1 BCE) into history years with no year zero", () => {
    const [socrates, oneBce] = parsePeoplePool(
      [
        HEAD,
        row(
          "Q913",
          200,
          "Socrates",
          "-0469-01-01T00:00:00Z",
          "-0398-01-01T00:00:00Z",
          "POINT(23.72 37.97)",
        ),
        row("Q1", 9, "", "0000-01-01T00:00:00Z", "0030-01-01T00:00:00Z", "POINT(35.2 31.7)"),
      ].join("\n"),
    );
    expect(socrates?.birth).toBe(-470);
    expect(socrates?.death).toBe(-399);
    expect(oneBce?.birth).toBe(-1);
    // A person with no English label is named by their article, never by a bare QID.
    expect(oneBce?.label).toBe("Q1");
  });

  it("counts lives across the missing year zero", () => {
    expect(focalYearOf({ birth: -20, death: 40 })).toBe(16);
    expect(focalYearOf({ birth: -470, death: -399 })).toBe(-435);
    expect(focalYearOf({ death: 10 })).toBe(-16);
  });
});

describe("People of the Age: fair selection", () => {
  const europe = Array.from({ length: 400 }, (_, i) =>
    row(
      `Q${1000 + i}`,
      500 - i,
      `European ${i}`,
      "1600-01-01T00:00:00Z",
      "1660-01-01T00:00:00Z",
      "POINT(2.35 48.85)",
      `${E}/Q36180`,
    ),
  );
  const africa = Array.from({ length: 6 }, (_, i) =>
    row(
      `Q${5000 + i}`,
      9,
      `African ${i}`,
      "1600-01-01T00:00:00Z",
      "1660-01-01T00:00:00Z",
      "POINT(-1.6 6.7)",
      `${E}/Q82955`,
    ),
  );
  const footballers = Array.from({ length: 40 }, (_, i) =>
    row(
      `Q${7000 + i}`,
      900,
      `Footballer ${i}`,
      "1600-01-01T00:00:00Z",
      "1660-01-01T00:00:00Z",
      "POINT(2.35 48.85)",
      `${E}/Q937857`,
    ),
  );
  const pool = parsePeoplePool([HEAD, ...europe, ...africa, ...footballers].join("\n"));
  const sel = selectPeople(pool);

  it("gives a thin region every candidate it has instead of its raw share", () => {
    expect(sel.quotas["1500-1700"]?.africa).toBe(6);
    expect(sel.people.filter((p) => p.region === "africa" && !p.reserve)).toHaveLength(6);
  });

  it("caps athletes however famous they are", () => {
    const sport = sel.people.filter((p) => p.label.startsWith("Footballer"));
    const cell = sel.people.filter((p) => p.region === "europe");
    expect(sport.length).toBeLessThanOrEqual(Math.floor(cell.length * 0.03) + 1);
  });

  it("keeps existing pages and breaks name clashes with the QID", () => {
    const people = parsePeoplePool(
      [
        HEAD,
        row("Q10", 50, "Ali", "1300-01-01T00:00:00Z", "1350-01-01T00:00:00Z", "POINT(44 33)"),
        row("Q11", 40, "Ali", "1500-01-01T00:00:00Z", "1550-01-01T00:00:00Z", "POINT(44 33)"),
        row(
          "Q12",
          30,
          "Ibn Battuta",
          "1304-01-01T00:00:00Z",
          "1369-01-01T00:00:00Z",
          "POINT(-5.8 35.8)",
        ),
      ].join("\n"),
    );
    const picked = selectPeople(people).people;
    const slugs = assignPeopleSlugs(picked, new Map([["Q12", "ibn-battuta-traveller"]]), new Set());
    expect(slugs.get("Q10")).toBe("ali-q10");
    expect(slugs.get("Q11")).toBe("ali-q11");
    expect(slugs.get("Q12")).toBe("ibn-battuta-traveller");
  });
});

describe("People of the Age: style gate", () => {
  it("rejects puffery and second person but allows plain attribution", () => {
    expect(peopleStyleErrors(["A visionary ruler.", "You can see his walls."], "X")).toHaveLength(
      2,
    );
    expect(
      peopleStyleErrors(
        ["Ibn Battuta called him generous.", "He ruled Mali from Niani."],
        "Mansa Musa",
      ),
    ).toEqual([]);
  });
});

describe("Read further links", () => {
  const id = (value: string) => ({
    rank: "normal" as const,
    value: { kind: "string" as const, value },
    qualifiers: {},
  });
  it("builds links from Wikidata identifiers and drops ids that could escape the path", () => {
    const links = readFurtherLinks({
      qid: "Q37151",
      revision: 1,
      nativeLabels: {},
      sitelinks: {},
      claims: {
        P3123: [id("sun-tzu")],
        P1417: [id("../evil?x=1")],
        P1938: [id("javascript:alert(1)")],
      },
    });
    expect(links).toEqual([
      {
        work: "Stanford Encyclopedia of Philosophy",
        url: "https://plato.stanford.edu/entries/sun-tzu/",
      },
    ]);
  });
});

describe("Wikipedia page metadata from one request", () => {
  it("reads revision and title from the Parsoid response and never guesses a revision", () => {
    const html =
      '<html about="https://zh.wikipedia.org/wiki/Special:Redirect/revision/95821997"><head><title>Ibn Khald&#039;un &amp; 孙武</title>';
    expect(parsoidPageMeta('W/"95821997/d5f1/view+lang:und"', html)).toEqual({
      title: "Ibn Khald'un & 孙武",
      revision: 95821997,
    });
    expect(parsoidPageMeta(null, html)?.revision).toBe(95821997);
    expect(parsoidPageMeta(null, "<title>No revision</title>")).toBeNull();
  });
});

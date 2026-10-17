import { describe, expect, test } from "bun:test";
import type { Chapter, Dossier, HistoricalDate, Paragraph } from "@palimpsest/contracts";
import { chapterSequence, paragraphKey, pullQuotes, sidenotes } from "../src/lib/page-notes";

type Entry = Dossier["register"][number];

function para(text: string, ...records: string[]): Paragraph {
  const doors = records.map((record) => {
    const start = text.indexOf(record);
    if (start < 0) throw new Error(`test setup: ${record} not in ${text}`);
    return { record, start, end: start + record.length };
  });
  return { text, doors, origin: "generated", evidence: ["e1"] };
}

function day(year: number, month: number, dayOfMonth: number): HistoricalDate {
  return { year, precision: "day", month, day: dayOfMonth, calendar: "gregorian" };
}

const IMAGE = {
  file: "File:X.jpg",
  thumbUrl: "https://upload.wikimedia.org/x/330px-X.jpg",
  width: 320,
  height: 400,
  author: "Unknown",
  licenceName: "Public domain",
  alt: "X",
};

function entry(record: string, extra: Partial<Entry> = {}): Entry {
  return {
    record,
    heading: record,
    kind: "event",
    dimension: "war",
    notes: [para(`${record} note`, record)],
    ...extra,
  };
}

function chapter(dimension: Chapter["dimension"], paragraphs: Paragraph[]): Chapter {
  return { dimension, title: dimension, paragraphs, figures: [] };
}

function dossier(inView: Paragraph[], chapters: Chapter[], register: Entry[]): Dossier {
  return { inView, chapters, register } as unknown as Dossier;
}

describe("sidenotes", () => {
  test("a record noted In view is not noted again, in In view or in a chapter", () => {
    const register = [entry("nice", { image: IMAGE })];
    const notes = sidenotes(
      dossier(
        [para("nice in view", "nice"), para("nice again", "nice")],
        [chapter("war", [para("nice here", "nice"), para("nice twice", "nice")])],
        register,
      ),
    );
    expect(notes.get(paragraphKey("inview", 0))?.map((e) => e.record)).toEqual(["nice"]);
    expect(notes.get(paragraphKey("inview", 1))).toBeUndefined();
    expect(notes.get(paragraphKey("war", 0))).toBeUndefined();
  });

  test("a chapter notes a record once; another chapter may note it again", () => {
    const register = [entry("wogera")];
    const notes = sidenotes(
      dossier(
        [],
        [
          chapter("war", [para("wogera", "wogera"), para("wogera", "wogera")]),
          chapter("faith", [para("wogera", "wogera")]),
        ],
        register,
      ),
    );
    expect(notes.get(paragraphKey("war", 0))?.map((e) => e.record)).toEqual(["wogera"]);
    expect(notes.get(paragraphKey("war", 1))).toBeUndefined();
    expect(notes.get(paragraphKey("faith", 0))?.map((e) => e.record)).toEqual(["wogera"]);
  });

  test("a place without a picture earns no note; one with a picture does", () => {
    const register = [
      entry("goa", { kind: "place" }),
      entry("hampi", { kind: "place", image: IMAGE }),
    ];
    const notes = sidenotes(dossier([para("goa hampi", "goa", "hampi")], [], register));
    expect(notes.get(paragraphKey("inview", 0))?.map((e) => e.record)).toEqual(["hampi"]);
  });

  test("a chapter's featured specimens are not repeated as notes", () => {
    const register = [entry("nice"), entry("muros")];
    const featured = {
      ...chapter("war", [para("nice muros", "nice", "muros")]),
      featured: ["nice"],
    };
    const notes = sidenotes(dossier([], [featured], register));
    expect(notes.get(paragraphKey("war", 0))?.map((e) => e.record)).toEqual(["muros"]);
  });

  test("a paragraph carries at most three notes, in reading order", () => {
    const records = ["d4", "a1", "b2", "c3"];
    const register = records.map((record) => entry(record));
    const notes = sidenotes(dossier([para("a1 b2 c3 d4", ...records)], [], register));
    expect(notes.get(paragraphKey("inview", 0))?.map((e) => e.record)).toEqual(["a1", "b2", "c3"]);
  });

  test("a door to a record outside the register earns nothing", () => {
    const notes = sidenotes(dossier([para("elsewhere", "elsewhere")], [], []));
    expect(notes.size).toBe(0);
  });
});

describe("chapterSequence", () => {
  const year = { kind: "year", year: 1543 } as const;

  test("orders the chapter's day- and month-dated records by date", () => {
    const register = [
      entry("nice", { date: day(1543, 8, 22) }),
      entry("wogera", { date: day(1543, 2, 13) }),
      entry("muros", { date: { year: 1543, precision: "month", month: 7, calendar: "gregorian" } }),
    ];
    const text = para("muros nice wogera", "muros", "nice", "wogera");
    const sequence = chapterSequence(chapter("war", [text]), register, year);
    expect(sequence.map((e) => e.record)).toEqual(["wogera", "muros", "nice"]);
  });

  test("fewer than three dated records make no sequence", () => {
    const register = [
      entry("a1", { date: day(1543, 1, 1) }),
      entry("b2", { date: day(1543, 2, 1) }),
    ];
    expect(chapterSequence(chapter("war", [para("a1 b2", "a1", "b2")]), register, year)).toEqual(
      [],
    );
  });

  test("a year-precision date does not place an event inside a year", () => {
    const register = [
      entry("a1", { date: day(1543, 1, 1) }),
      entry("b2", { date: day(1543, 2, 1) }),
      entry("c3", { date: { year: 1543, precision: "year", calendar: "gregorian" } }),
    ];
    const text = para("a1 b2 c3", "a1", "b2", "c3");
    expect(chapterSequence(chapter("war", [text]), register, year)).toEqual([]);
  });

  test("a place-era sequences records dated to the year inside its band", () => {
    const band = { kind: "place-era", place: "constantinople", band: "1401-1450" } as const;
    const at = (y: number): HistoricalDate => ({ year: y, precision: "year", calendar: "julian" });
    const register = [
      entry("siege", { date: at(1422) }),
      entry("union", { date: at(1439) }),
      entry("varna", { date: at(1444) }),
      entry("fall", { date: at(1453) }),
    ];
    const text = para("fall varna union siege", "fall", "varna", "union", "siege");
    expect(chapterSequence(chapter("war", [text]), register, band).map((e) => e.record)).toEqual([
      "siege",
      "union",
      "varna",
    ]);
  });
});

describe("pullQuotes", () => {
  const dated =
    "Two agreements signed at Greenwich Palace on 1 July 1543 established peace between England and Scotland.";
  const plain =
    "Mary would remain in the custody of barons appointed by the Three Estates of Scotland.";
  const all = () => true;

  test("a run quotes its first fully dated sentence two paragraphs on, not right beside it", () => {
    const quotes = pullQuotes([plain, dated, plain, plain], new Set(), all);
    expect([...quotes]).toEqual([[3, dated]]);
  });

  test("a visual breaks the run: two plain paragraphs earn no quote", () => {
    expect(pullQuotes([plain, dated, plain], new Set([1]), all).size).toBe(0);
  });

  test("the quote goes beside an empty margin only, else the run's last empty one", () => {
    const quotes = pullQuotes([plain, plain, dated, plain], new Set(), (index) => index < 2);
    expect([...quotes]).toEqual([[1, dated]]);
  });

  test("no sentence names a full date: no quote", () => {
    expect(pullQuotes([plain, plain, plain, plain], new Set(), all).size).toBe(0);
  });
});

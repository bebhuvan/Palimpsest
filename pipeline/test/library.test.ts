import { describe, expect, it } from "vitest";
import {
  aboutPeriod,
  checkDescription,
  cleanOpeningText,
  decideRecord,
  groupVolumes,
  isUnsignedRun,
  openingProblem,
  parseCreator,
  printedPlace,
  sampleBooks,
  scoreImportance,
} from "../src/compile/index.ts";

const base = { identifier: "atalanta00maie", title: "Atalanta fugiens", year: 1618, downloads: 10 };

describe("library catalogue rules", () => {
  it("reads library-style creator names and life dates", () => {
    expect(parseCreator("Schenk, Peter, 1660-1718 or 9")).toEqual({
      name: "Peter Schenk",
      born: 1660,
      died: 1718,
    });
    expect(parseCreator("Franke, Willibald, 1871- author")).toEqual({
      name: "Willibald Franke",
      born: 1871,
    });
    expect(parseCreator("Galerie Hugo Helbing")).toEqual({ name: "Galerie Hugo Helbing" });
    expect(parseCreator("Cartari, Vincenzo, b. ca. 1500")).toEqual({
      name: "Vincenzo Cartari",
      born: 1500,
    });
  });

  it("finds the narrowest period in subject headings, B.C. aware, ignoring 'Early works to 1800'", () => {
    expect(aboutPeriod(["Greece -- History -- Peloponnesian War, 431-404 B.C."])).toEqual({
      from: -431,
      to: -404,
    });
    expect(aboutPeriod(["Art, Italian -- 16th century", "World war, 1914-1918"])).toEqual({
      from: 1914,
      to: 1918,
    });
    expect(aboutPeriod(["Painting -- Early works to 1800"])).toBeUndefined();
    expect(aboutPeriod(["Europe -- History -- 1000-1900"])).toBeUndefined();
  });

  it("takes the printing place from the publisher field", () => {
    expect(printedPlace("Berlin : Überreicht von Wilhelm Felsing")).toBe("Berlin");
    expect(printedPlace("[Netherlands : s.n.]")).toBe("Netherlands");
    expect(printedPlace("In Padoua, Appresso Pietro Paolo Tozzi")).toBe("Padoua");
    expect(printedPlace("[S.l. : s.n.]")).toBeUndefined();
  });

  it("leaves out periodicals, post-1930 printings and undated records, and flags placeholder dates", () => {
    const periodical = { ...base, subject: ["Architecture -- Periodicals"] };
    expect(decideRecord(periodical, "getty")).toEqual({ rejected: "periodical" });
    const yearbook = { ...base, title: "The Japan Christian year-book" };
    expect(decideRecord(yearbook, "toronto")).toEqual({ rejected: "periodical" });
    const sittings = { ...base, title: "Journaux de la Chambre des communes du Canada" };
    expect(decideRecord(sittings, "toronto")).toEqual({ rejected: "periodical" });
    expect(decideRecord({ ...base, year: 1931 }, "getty")).toEqual({ rejected: "after-1930" });
    expect(decideRecord({ ...base, year: undefined }, "getty")).toEqual({ rejected: "no-year" });
    expect(decideRecord({ ...base, year: 19 }, "getty")).toEqual({ rejected: "no-year" });
    expect(decideRecord({ ...base, year: 1364 }, "getty")).toEqual({
      rejected: "implausible-year",
    });
    const genizah = decideRecord({ ...base, year: 1054, subject: ["Cairo Genizah"] }, "cornell");
    expect("book" in genizah).toBe(true);
    const placeholder = decideRecord(
      { ...base, year: 1900, date: "1900-01-01T00:00:00Z" },
      "getty",
    );
    expect("book" in placeholder && placeholder.book.printedYearUncertain).toBe(true);
  });

  it("places a dictionary by the language it explains, not the reader's language", () => {
    const hausa = decideRecord(
      { ...base, subject: ["Hausa language -- Dictionaries -- English"] },
      "toronto",
    );
    expect("book" in hausa && hausa.book.region).toBe("africa");
    const bengal = decideRecord(
      { ...base, subject: ["English language -- Dictionaries -- Bengali"] },
      "california",
    );
    expect("book" in bengal && bengal.book.region).toBe("south-asia");
    const grammar = decideRecord({ ...base, subject: ["French language -- Grammar"] }, "toronto");
    expect("book" in grammar && grammar.book.region).toBe("europe");
  });

  it("reads Hijri years on Arabic, Persian, Ottoman and Urdu books, and early East Asian printing", () => {
    const arabic = decideRecord({ ...base, year: 1307, language: "Arabic" }, "toronto");
    expect("book" in arabic && arabic.book.printedYear).toBe(1890);
    expect("book" in arabic && arabic.book.printedYearUncertain).toBe(false);
    const persian = decideRecord({ ...base, year: 1307, language: "per" }, "toronto");
    expect("book" in persian && persian.book.printedYearUncertain).toBe(true);
    expect(decideRecord({ ...base, year: 1364, language: "eng" }, "toronto")).toEqual({
      rejected: "implausible-year",
    });
    const ming = decideRecord({ ...base, year: 1407, language: "chi" }, "toronto");
    expect("book" in ming && ming.book.printedYear).toBe(1407);
  });

  it("folds the volumes of one set into a single book led by its most-read volume", () => {
    const vols = [1, 2, 3].map((n) =>
      decideRecord(
        { ...base, identifier: `set0${n}`, title: `Voyages, vol. ${n}`, downloads: n * 100 },
        "toronto",
      ),
    );
    const books = groupVolumes(vols.flatMap((v) => ("book" in v ? [v] : [])));
    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({
      iaId: "set03",
      volumes: 3,
      downloads: 300,
      otherIaIds: ["set02", "set01"],
    });
  });

  it("treats an unsigned run of ten or more scans with no subjects as a magazine", () => {
    const issue = decideRecord(
      { ...base, title: "The Atlantic, v. 1", creator: undefined },
      "toronto",
    );
    if (!("book" in issue)) throw new Error("issue should be kept");
    const run = { ...issue.book, creator: undefined, subjects: [], volumes: 125 };
    expect(isUnsignedRun(run)).toBe(true);
    expect(isUnsignedRun({ ...run, volumes: 9 })).toBe(false);
    expect(isUnsignedRun({ ...run, subjects: ["Spain -- History Sources"] })).toBe(false);
  });

  it("scores a catalogue of hundreds of thousands of books without overflowing the stack", () => {
    const one = decideRecord(base, "getty");
    if (!("book" in one)) throw new Error("fixture rejected");
    const books = Array.from({ length: 300_000 }, (_, i) => ({ ...one.book, downloads: i }));
    const scored = scoreImportance(books);
    expect(scored.at(-1)?.importance).toBeGreaterThan(scored[1]?.importance ?? 0);
  });
});

describe("library descriptions", () => {
  const opening = cleanOpeningText(
    [
      "Digitized by the Internet Archive",
      "^ ; '(.'V i'.'* ' J",
      "ATALANTA FUGIENS, hoc est, EMBLEMATA NOVA",
      "de secretis naturae chymica, accommodata partim oculis",
    ].join("\n"),
  );

  it("keeps the readable lines of an OCR opening and drops noise and boilerplate", () => {
    expect(opening).toBe(
      "ATALANTA FUGIENS, hoc est, EMBLEMATA NOVA\nde secretis naturae chymica, accommodata partim oculis",
    );
  });

  it("keeps a description only when every quote is in the opening text", () => {
    const sentence = (text: string, evidence: string) => ({ text, evidence });
    const good = {
      sentences: [
        sentence(
          "A book of new emblems on the secrets of nature, written in Latin and printed in 1618.",
          "catalogue",
        ),
        sentence(
          "Its title page says the emblems are meant partly for the eyes.",
          "accommodata partim oculis",
        ),
      ],
    };
    expect(checkDescription(good, opening)).toMatchObject({ kept: true });
    const invented = {
      sentences: [
        good.sentences[0],
        sentence(good.sentences[1]?.text ?? "", "set to fifty fugues"),
      ],
    };
    expect(checkDescription(invented, opening)).toMatchObject({ kept: false });
    expect(checkDescription({ sentences: [good.sentences[0]] }, opening)).toMatchObject({
      kept: false,
    });
    // A quote with one OCR slip corrected still counts; a short one with a wrong word does not.
    const corrected = {
      sentences: [
        good.sentences[0],
        sentence("It is about nature.", "EMBLEMATA NOVA de secretis naturae chemica accommodata"),
      ],
    };
    expect(checkDescription(corrected, opening)).toMatchObject({ kept: true });
    const inserted = cleanOpeningText(
      "They gave us the Tables of the M pny\nSatellites of Fupiter, which have been made",
    );
    const tables = {
      sentences: [
        good.sentences[0],
        sentence("It lists tables.", "They gave us the Tables of the Satellites of Jupiter"),
      ],
    };
    expect(checkDescription(tables, inserted)).toMatchObject({ kept: true });
    const altered = {
      sentences: [good.sentences[0], sentence("It is about nature.", "emblemata nova de arcanis")],
    };
    expect(checkDescription(altered, opening)).toMatchObject({ kept: false });
    const praise = {
      sentences: [
        sentence(
          "A famous and remarkable book of emblems on nature.",
          "EMBLEMATA NOVA de secretis",
        ),
      ],
    };
    expect(checkDescription(praise, opening)).toMatchObject({ kept: false, reason: "praise word" });
    expect(checkDescription({ skip: "unreadable" }, opening)).toMatchObject({ kept: false });
  });

  it("will not describe unreadable non-Latin OCR or a modern printing", () => {
    expect(openingProblem("ATALANTA FUGIENS hoc est EMBLEMATA NOVA, printed 1618")).toBeUndefined();
    expect(openingProblem("م عانره لا اك ك اانا الب ملو الله ته عا اه وله عدو عر باكيم")).toBe(
      "opening not in Latin script",
    );
    expect(openingProblem("© Oxford University Press 1990\nAll rights reserved")).toBe(
      "scan is a modern printing",
    );
    expect(openingProblem("British Library Cataloguing in Publication Data")).toBeUndefined();
    expect(openingProblem("Library of Congress Cataloging in Publication Data")).toBe(
      "scan is a modern printing",
    );
    const sitting =
      "CHAMBRE DES COMMUNES\nDepuis le jeudi 12 novembre 1953 jusqu'au samedi 26 juin 1954";
    expect(openingProblem(sitting)).toBe("scan is a modern printing");
    const credit =
      "Digitized by the Internet Archive in 2007 with funding from\nHISTORIA GENERAL 1726";
    expect(openingProblem(credit)).toBeUndefined();
  });

  it("samples across regions and periods, most-read first in each", () => {
    const book = (
      n: number,
      region: "europe" | "east-asia" | undefined,
      year: number,
      downloads: number,
    ) =>
      ({
        ...base,
        id: `ia:b${n}`,
        iaId: `b${n}`,
        region,
        printedYear: year,
        importance: downloads,
        pages: 100,
      }) as never;
    const books = [
      book(1, "europe", 1850, 90),
      book(2, "europe", 1860, 80),
      book(3, "east-asia", 1650, 10),
      book(4, undefined, 1910, 5),
    ];
    expect(sampleBooks(books, 3).map((b) => b.iaId)).toEqual(["b1", "b3", "b4"]);
  });
});

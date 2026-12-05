import { describe, expect, it } from "vitest";
import {
  aboutPeriod,
  decideRecord,
  groupVolumes,
  parseCreator,
  printedPlace,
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
      downloads: 600,
      otherIaIds: ["set02", "set01"],
    });
  });

  it("scores a catalogue of hundreds of thousands of books without overflowing the stack", () => {
    const one = decideRecord(base, "getty");
    if (!("book" in one)) throw new Error("fixture rejected");
    const books = Array.from({ length: 300_000 }, (_, i) => ({ ...one.book, downloads: i }));
    const scored = scoreImportance(books);
    expect(scored.at(-1)?.importance).toBeGreaterThan(scored[1]?.importance ?? 0);
  });
});

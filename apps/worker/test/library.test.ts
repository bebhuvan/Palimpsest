/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import {
  LIBRARY_SCHEMA_SQL,
  type LibraryBook,
  LibraryQueryResponseSchema,
} from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import { handleLibraryRequest } from "../src/library.ts";
import { createD1Shim } from "./d1-shim.ts";

function book(
  id: string,
  printedYear: number,
  importance: number,
  extra: Partial<LibraryBook> = {},
): LibraryBook {
  return {
    id: `ia:${id}`,
    iaId: id,
    title: id,
    printedYear,
    printedYearUncertain: false,
    subjects: [],
    earlyWork: false,
    library: "Toronto",
    volumes: 1,
    otherIaIds: [],
    downloads: 1,
    importance,
    ...extra,
  };
}

/** Rows as the pipeline writes them: ranks within year (and year and region), plus count tables. */
function seededDb(): D1Database {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(LIBRARY_SCHEMA_SQL);
  const rows: Array<[LibraryBook, number, number | null]> = [
    [book("a", 1880, 90, { region: "south-asia" }), 1, 1],
    [book("b", 1880, 50), 2, null],
    [book("c", 1881, 70, { region: "europe", aboutFrom: 1600, aboutTo: 1700 }), 1, 1],
    [book("d", 1890, 99), 1, null],
  ];
  const insert = sqlite.prepare(
    "INSERT INTO library_books (id, printed_year, year_rank, year_region_rank, about_from, about_to, region, importance, payload_json) VALUES (?,?,?,?,?,?,?,?,?)",
  );
  for (const [b, yr, yrr] of rows) {
    insert.run(
      b.id,
      b.printedYear,
      yr,
      yrr,
      b.aboutFrom ?? null,
      b.aboutTo ?? null,
      b.region ?? null,
      b.importance,
      JSON.stringify(b),
    );
  }
  sqlite.exec(`INSERT INTO library_year_counts VALUES (1880,'south-asia',1),(1880,'',1),(1881,'europe',1),(1890,'',1);
    INSERT INTO library_period_counts VALUES (1600,1700,'europe',1);`);
  return createD1Shim(sqlite);
}

const get = (query: string, db: D1Database | undefined, method = "GET") =>
  handleLibraryRequest(new Request(`https://x.test/api/v1/library?${query}`, { method }), db);

describe("library route", () => {
  it("refuses bad requests and reports a missing or unseeded database", async () => {
    const empty = createD1Shim(new DatabaseSync(":memory:"));
    expect((await get("year=1880", seededDb(), "POST")).status).toBe(405);
    expect((await get("year=1880", undefined)).status).toBe(503);
    expect((await get("year=1880", empty)).status).toBe(503);
    expect((await get("year=1880&window=51", seededDb())).status).toBe(400);
    expect((await get("year=1880&offset=601", seededDb())).status).toBe(400);
    expect((await get("year=1880&region=mars", seededDb())).status).toBe(400);
  });

  it("lists a window's books most-read first, with region counts from the count tables", async () => {
    const body = LibraryQueryResponseSchema.parse(
      await (await get("year=1880&window=1", seededDb())).json(),
    );
    expect(body.books.map((b) => b.iaId)).toEqual(["a", "c", "b"]);
    expect(body.total).toBe(3);
    expect(body.regions["south-asia"]).toBe(1);
    const page2 = LibraryQueryResponseSchema.parse(
      await (await get("year=1880&window=1&limit=1&offset=1", seededDb())).json(),
    );
    expect(page2.books.map((b) => b.iaId)).toEqual(["c"]);
    const europe = LibraryQueryResponseSchema.parse(
      await (await get("year=1880&window=1&region=europe", seededDb())).json(),
    );
    expect([europe.total, europe.books.map((b) => b.iaId)]).toEqual([1, ["c"]]);
    const about = LibraryQueryResponseSchema.parse(
      await (await get("year=1650&window=0&axis=about", seededDb())).json(),
    );
    expect([about.total, about.books.map((b) => b.iaId)]).toEqual([1, ["c"]]);
  });
});

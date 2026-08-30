// Search index (P1 ⑮): the schema contract and the build-time compiler that
// derives the overlay's index from the release's own inputs. Because the index
// compiles from the same record/year/place inputs the release ships, it can
// never name an unpublished door (I3) — and every entry carries a standing
// line, so no result is a bare label (I1).
import { describe, expect, it } from "bun:test";
import type { EntityRecord } from "@palimpsest/contracts";
import { SearchIndexSchema } from "@palimpsest/contracts/schemas";
import { buildSearchIndex, placeSearchEntry } from "../src/compose/search";
import { compileYearDossier, type YearProsePack } from "../src/compose/year";
import type { GoldenChronicle } from "../src/fixtures";

const PIN = {
  sourceId: "wikipedia",
  recordId: "1543",
  title: "Wikipedia: 1543",
  url: "https://en.wikipedia.org/wiki/1543",
  version: "1",
  checksumSha256: "c".repeat(64),
};

const CHRONICLE: GoldenChronicle = {
  chronicleId: "test-1543",
  year: 1543,
  revisionId: 1,
  revisionTimestamp: "2026-08-29T00:00:00Z",
  contentChecksum: PIN.checksumSha256,
  sourceRefs: [PIN],
  entries: [],
};

// Minimal pack that clears the compiler's gates (same shape as publish.test.ts).
const PACK: YearProsePack = {
  year: 1543,
  lede: { text: "X".repeat(200), subjects: [{ name: "Copernicus", door: "nicolaus-copernicus" }] },
  throughlines: [
    {
      id: "t1",
      lens: "knowledge-ideas",
      title: "Title one",
      text: "Y".repeat(150),
      cites: [{ name: "Copernicus", door: "nicolaus-copernicus" }],
    },
    {
      id: "t2",
      lens: "power-conflict",
      title: "Title two",
      text: "Z".repeat(150),
      cites: [{ name: "Copernicus", door: "nicolaus-copernicus" }],
    },
  ],
  register: [
    {
      door: "nicolaus-copernicus",
      title: "De revolutionibus",
      text: "W".repeat(60),
      whyHere: "Published in this year",
      lens: "knowledge-ideas",
      starred: true,
    },
  ],
  state: { rulers: [], wars: [] },
  born: [],
  died: [],
  places: [{ door: "mainz", name: "Mainz", note: "A note here" }],
};

function record(id: string, name: string, kind: EntityRecord["kind"]): EntityRecord {
  return {
    id,
    name,
    kind,
    summary: `${name} standing line`,
    joins: [{ page: "year/1543", note: `${name} dated join` }],
  };
}

const RECORDS: EntityRecord[] = [
  record("henry-viii", "Henry VIII", "person"),
  record("siege-of-constantinople-1453", "Siege of Constantinople", "conflict"),
];

const PLACE = {
  href: "/place/constantinople/1453",
  title: "Constantinople, 1453",
  detail: "The city's briefing lede.",
};

function compiledIndex() {
  return buildSearchIndex(compileYearDossier(PACK, CHRONICLE), RECORDS, [PLACE]);
}

describe("SearchIndexSchema", () => {
  it("accepts the compiled shape", () => {
    expect(SearchIndexSchema.parse(compiledIndex())).toBeTruthy();
  });

  it("rejects sections outside the closed set", () => {
    expect(() =>
      SearchIndexSchema.parse({
        entries: [{ href: "/record/x", section: "thing", title: "X", detail: "d" }],
      }),
    ).toThrow();
  });

  it("rejects hrefs that are not record/year/place doors", () => {
    for (const href of ["https://example.com/x", "/entity/x", "/year/", "/place/x", "/record/"]) {
      expect(() =>
        SearchIndexSchema.parse({
          entries: [{ href, section: "record", title: "X", detail: "d" }],
        }),
      ).toThrow();
    }
  });

  it("rejects bare labels (I1): an entry without title or detail", () => {
    expect(() =>
      SearchIndexSchema.parse({
        entries: [{ href: "/record/x", section: "record", title: "", detail: "d" }],
      }),
    ).toThrow();
    expect(() =>
      SearchIndexSchema.parse({
        entries: [{ href: "/record/x", section: "record", title: "X", detail: "" }],
      }),
    ).toThrow();
  });

  it("rejects entries whose section and href disagree", () => {
    expect(() =>
      SearchIndexSchema.parse({
        entries: [{ href: "/record/ghost", section: "place", title: "Ghost", detail: "d" }],
      }),
    ).toThrow(/does not belong to section/);
  });

  it("rejects non-canonical years, accepts BCE and year-zero forms", () => {
    for (const href of ["/year/000042", "/year/007", "/year/1234567", "/place/x/01453"]) {
      expect(() =>
        SearchIndexSchema.parse({
          entries: [
            { href, section: href.startsWith("/year") ? "year" : "place", title: "X", detail: "d" },
          ],
        }),
      ).toThrow();
    }
    for (const href of ["/year/0", "/year/-44", "/year/1543", "/place/x/1453", "/place/x/-44"]) {
      expect(() =>
        SearchIndexSchema.parse({
          entries: [
            { href, section: href.startsWith("/year") ? "year" : "place", title: "X", detail: "d" },
          ],
        }),
      ).not.toThrow();
    }
  });

  it("refuses dossier years that cannot be door paths, with the cause named", () => {
    const far = { ...compileYearDossier(PACK, CHRONICLE), year: 1_234_567 };
    expect(() => buildSearchIndex(far, [])).toThrow(/cannot be a door path/);
  });
});

describe("buildSearchIndex", () => {
  it("derives one entry per record, the year, and each place — with standing lines", () => {
    const index = compiledIndex();
    expect(index.entries).toHaveLength(RECORDS.length + 1 + 1);
    const siege = index.entries.find((e) => e.href === "/record/siege-of-constantinople-1453");
    expect(siege).toEqual({
      href: "/record/siege-of-constantinople-1453",
      section: "record",
      title: "Siege of Constantinople",
      detail: "Siege of Constantinople standing line",
    });
    const year = index.entries.find((e) => e.section === "year");
    expect(year).toEqual({
      href: "/year/1543",
      section: "year",
      title: "1543",
      detail: PACK.lede.text,
    });
    expect(index.entries.find((e) => e.section === "place")).toEqual({
      ...PLACE,
      section: "place",
    });
  });

  it("orders sections record → year → place, codepoint order within a section", () => {
    const index = compiledIndex();
    const sections = index.entries.map((e) => e.section);
    const rank = { record: 0, year: 1, place: 2 } as const;
    for (let i = 1; i < sections.length; i += 1) {
      const a = rank[sections[i - 1]!];
      const b = rank[sections[i]!];
      expect(b).toBeGreaterThanOrEqual(a);
    }
    // The comparator is deliberately lowercase codepoint (never locale):
    // case-insensitive byte order, so "apple" precedes "Banana" — a locale
    // collation would reverse them. This pins that contract.
    const mixed = buildSearchIndex(compileYearDossier(PACK, CHRONICLE), [
      record("apple", "apple", "work"),
      record("banana", "Banana", "work"),
    ]);
    expect(mixed.entries.filter((e) => e.section === "record").map((e) => e.title)).toEqual([
      "apple",
      "Banana",
    ]);
  });

  it("is deterministic: same inputs, same entries", () => {
    expect(compiledIndex()).toEqual(compiledIndex());
  });

  it("compiles without places (the default) — year + records only", () => {
    const index = buildSearchIndex(compileYearDossier(PACK, CHRONICLE), RECORDS);
    expect(index.entries.map((e) => e.section)).toEqual(["record", "record", "year"]);
  });

  it("survives duplicate place hrefs by keeping the first", () => {
    const index = buildSearchIndex(compileYearDossier(PACK, CHRONICLE), RECORDS, [PLACE, PLACE]);
    expect(index.entries.filter((e) => e.href === PLACE.href)).toHaveLength(1);
  });
});

describe("placeSearchEntry", () => {
  it("maps the real frozen briefing to its published door", async () => {
    const { PlaceMomentSidebarSchema } = await import("@palimpsest/contracts/schemas");
    const fixture = new URL("../../fixtures/dream/place-constantinople-1453.json", import.meta.url);
    const sidebar = PlaceMomentSidebarSchema.parse(await Bun.file(fixture).json());
    const entry = placeSearchEntry(sidebar);
    expect(entry).toEqual({
      href: "/place/constantinople/1453",
      title: "Constantinople, 1453",
      detail: sidebar.lede.text,
    });
  });
});

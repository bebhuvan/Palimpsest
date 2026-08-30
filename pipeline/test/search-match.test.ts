// Search overlay matching (P1 ⑮): pure client-side ranking over the
// checksum-verified index. Deterministic; no library; small enough for the
// shell budget (I9).
import { describe, expect, it } from "bun:test";
import type { SearchIndex } from "@palimpsest/contracts";
import { matchEntries } from "../../apps/web/src/lib/search";

const INDEX: SearchIndex = {
  entries: [
    {
      href: "/record/henry-viii",
      section: "record",
      title: "Henry VIII",
      detail: "King of England",
    },
    {
      href: "/record/ottoman-habsburg-war-in-hungary",
      section: "record",
      title: "Ottoman–Habsburg war in Hungary",
      detail: "The long war Henry fought against",
    },
    { href: "/year/1543", section: "year", title: "1543", detail: "Copernicus and Vesalius" },
    {
      href: "/place/constantinople/1453",
      section: "place",
      title: "Constantinople, 1453",
      detail: "The fall of the city",
    },
  ],
};

describe("matchEntries", () => {
  it("returns nothing for an empty or whitespace query", () => {
    expect(matchEntries(INDEX, "")).toEqual([]);
    expect(matchEntries(INDEX, "   ")).toEqual([]);
  });

  it("matches case-insensitively on title and detail", () => {
    const hits = matchEntries(INDEX, "henry");
    // "Henry VIII" matches the title (rank 0); the war record's detail also
    // names Henry, and ranks behind it.
    expect(hits[0]?.entry.href).toBe("/record/henry-viii");
    expect(hits[0]?.score).toBe(0);
    expect(hits[1]?.score).toBe(2);
    const details = matchEntries(INDEX, "copernicus").map((m) => m.entry.href);
    expect(details).toEqual(["/year/1543"]);
  });

  it("ranks title prefixes above title substrings above detail-only matches", () => {
    const ranked = matchEntries(INDEX, "henry");
    // "Henry VIII" is not in INDEX twice; forge a substring case by ranking a
    // query that prefix-matches nothing but substring-matches one entry.
    const q = "viii";
    const scores = matchEntries(INDEX, q).map((m) => m.score);
    expect(scores).toEqual([1]);
    expect(ranked[0]?.score).toBe(0);
  });

  it("ANDs multiple tokens across title and detail", () => {
    const hits = matchEntries(INDEX, "henry england").map((m) => m.entry.href);
    expect(hits).toEqual(["/record/henry-viii"]);
    expect(matchEntries(INDEX, "henry constantinople")).toEqual([]);
  });

  it("keeps index order for equal scores", () => {
    const hits = matchEntries(INDEX, "the");
    const orders = hits.map((m) => INDEX.entries.indexOf(m.entry));
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(hits.length).toBeGreaterThan(1);
  });

  it("caps results at the limit", () => {
    const big: SearchIndex = {
      entries: Array.from({ length: 40 }, (_, i) => ({
        href: `/record/entry-${i}`,
        section: "record" as const,
        title: `Entry ${i}`,
        detail: "filler",
      })),
    };
    expect(matchEntries(big, "entry")).toHaveLength(24);
    expect(matchEntries(big, "entry", 5)).toHaveLength(5);
  });
});

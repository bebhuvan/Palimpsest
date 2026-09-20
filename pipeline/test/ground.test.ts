// Who-walked-this-ground compiler (P4 ㉘, §5.4): the committed briefing joins
// re-projected as a per-seat ground index — for each seated place, the people
// its joins tie to it and the events pinned to it, each with a dated line (I1)
// and its record door when one is published (I3). Compiled inside the release
// from its own inputs, so the index cannot name an unpublished page.
import { describe, expect, it } from "bun:test";
import { compileGroundIndex, type GroundInput, type GroundPublished } from "../src/compose/ground";

const BRIEFINGS = new Map([
  ["berlin", 1930],
  ["athens", -429],
]);

const PUBLISHED: GroundPublished = {
  briefings: BRIEFINGS,
  // Two of the four evidence people carry records; the compiler must drop the
  // rest (a guessed door is worse than an absent one, I3).
  doorOf: (qid) => (qid === "Q9036" ? "nikola-tesla" : qid === "Q5588" ? "frida-kahlo" : undefined),
  recordIds: new Set(["berlin", "athens", "nikola-tesla", "frida-kahlo"]),
};

const INPUT: GroundInput = {
  places: [
    {
      slug: "berlin",
      label: "Berlin",
      lon: 13.383,
      lat: 52.517,
      moment: 1930,
      era: "modern",
      people: [
        {
          qid: "Q5588",
          name: "Frida Kahlo",
          born: 1907,
          died: 1954,
          relations: ["worked"],
        },
        {
          qid: "Q9036",
          name: "Nikola Tesla",
          born: 1856,
          died: 1943,
          relations: ["died"],
        },
        {
          qid: "Q999999",
          name: "Someone Unrecorded",
          relations: ["worked"],
        },
        {
          qid: "Q999998",
          name: "Also Unrecorded",
          born: 1800,
          relations: ["born"],
        },
      ],
      events: [
        { qid: "Q1066650", name: "Battle of Berlin", kind: "conflict", start: 1945 },
        {
          qid: "Q1000",
          name: "Some Completed Work",
          kind: "work",
          start: 1800,
          end: 1830,
        },
      ],
    },
    {
      slug: "athens",
      label: "Athens",
      lon: 23.728,
      lat: 37.984,
      moment: -429,
      era: "ancient",
      people: [
        { qid: "Q9036", name: "Nikola Tesla", born: -470, relations: ["born"] },
        { qid: "Q5588", name: "Frida Kahlo", relations: ["worked"] },
      ],
      events: [
        { qid: "Q2000", name: "Plague of Athens", kind: "conflict", start: -430, end: -426 },
        { qid: "Q2001", name: "The Long Wall", kind: "structure", start: -459 },
      ],
    },
  ],
};

describe("compileGroundIndex (㉘)", () => {
  it("carries each seat's briefed page as its href and every doored person", () => {
    const index = compileGroundIndex(INPUT, PUBLISHED);
    const berlin = index.seats.find((s) => s.slug === "berlin");
    expect(berlin?.href).toBe("/place/berlin/1930");
    expect(berlin?.door).toBe("berlin");
    const people = berlin?.evidence.filter((row) => row.kind === "person");
    expect(people?.map((p) => p.door)).toEqual(["nikola-tesla", "frida-kahlo"]);
  });

  it("drops an evidence person with no published record rather than guessing a door", () => {
    const berlin = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "berlin");
    expect(berlin?.evidence.map((p) => p.name)).not.toContain("Someone Unrecorded");
    expect(berlin?.evidence.map((p) => p.name)).not.toContain("Also Unrecorded");
  });

  it("orders people across time — the anchor year, undated rows last", () => {
    const athens = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "athens");
    // Tesla's row anchors at -470 and opens the list; the events (−459, −430)
    // follow in time; Kahlo's undated row falls to the end.
    expect(athens?.evidence.map((p) => p.name)).toEqual([
      "Nikola Tesla",
      "The Long Wall",
      "Plague of Athens",
      "Frida Kahlo",
    ]);
  });

  it("writes the dated presence line, BC years included", () => {
    const athens = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "athens");
    const tesla = athens?.evidence.find((p) => p.door === "nikola-tesla");
    expect(tesla?.line).toContain("470 BC");
    expect(tesla?.line).toContain("born here");
    expect(tesla?.year).toBe(-470);
    const kahlo = athens?.evidence.find((p) => p.door === "frida-kahlo");
    expect(kahlo?.line).toContain("dates unrecorded");
  });

  it("falls back to the record page when no briefing ships for the seat", () => {
    const published = { ...PUBLISHED, briefings: new Map<string, number>() };
    const index = compileGroundIndex(INPUT, published);
    expect(index.seats.find((s) => s.slug === "berlin")?.href).toBe("/record/berlin");
  });

  it("does not take a briefing at a different moment as the seat's page", () => {
    const published = { ...PUBLISHED, briefings: new Map([["berlin", 1890]]) };
    const index = compileGroundIndex(INPUT, published);
    expect(index.seats.find((s) => s.slug === "berlin")?.href).toBe("/record/berlin");
  });

  it("dates an event's line with its pinned span and anchors its year", () => {
    const athens = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "athens");
    const plague = athens?.evidence.find((e) => e.name === "Plague of Athens");
    expect(plague?.line).toContain("430 BC–426 BC");
    expect(plague?.year).toBe(-430);
    expect(plague?.door).toBeUndefined();
  });

  it("dates a work's span from its pinned start and end", () => {
    const berlin = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "berlin");
    const work = berlin?.evidence.find((e) => e.name === "Some Completed Work");
    expect(work?.line).toContain("dated 1800–1830");
    expect(work?.year).toBe(1800);
  });

  it("treats year 0 in a person's dates as no date, never as a year", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "berlin",
          label: "Berlin",
          lon: 13.383,
          lat: 52.517,
          moment: 1930,
          era: "modern",
          people: [{ qid: "Q9036", name: "Nikola Tesla", born: 0, relations: ["born"] }],
          events: [],
        },
      ],
    };
    const row = compileGroundIndex(input, PUBLISHED).seats[0]?.evidence[0];
    expect(row?.year).toBeUndefined();
    expect(row?.line).not.toContain("0,");
    expect(row?.line).toContain("dates unrecorded");
  });

  it("keeps an undated event honestly undated instead of inventing a year", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "lyon",
          label: "Lyon",
          lon: 4.835,
          lat: 45.764,
          moment: 1600,
          era: "early-modern",
          people: [],
          events: [{ qid: "Q3000", name: "A Lost Building", kind: "structure" }],
        },
      ],
    };
    const published = { ...PUBLISHED, recordIds: new Set([...PUBLISHED.recordIds, "lyon"]) };
    const lyon = compileGroundIndex(input, published).seats[0];
    expect(lyon?.evidence[0]?.line).toContain("no date");
    expect(lyon?.evidence[0]?.year).toBeUndefined();
  });

  it("orders events across time", () => {
    const berlin = compileGroundIndex(INPUT, PUBLISHED).seats.find((s) => s.slug === "berlin");
    const events = berlin?.evidence.filter((e) => e.kind !== "person");
    expect(events?.map((e) => e.year)).toEqual([1800, 1945]);
  });

  it("refuses a seat without pinned coordinates", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "nowhere",
          label: "Nowhere",
          moment: 1600,
          era: "early-modern",
          people: [],
          events: [],
        },
      ],
    };
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/nowhere/);
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/coord/i);
  });

  it("refuses a seat whose own record this release does not publish", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "venice",
          label: "Venice",
          lon: 12.335,
          lat: 45.437,
          moment: 1500,
          era: "early-modern",
          people: [],
          events: [],
        },
      ],
    };
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/venice/);
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/no published record/);
  });

  it("refuses an event kind that matches no row kind — extend the mapping, never misfile", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "berlin",
          label: "Berlin",
          lon: 13.383,
          lat: 52.517,
          moment: 1930,
          era: "modern",
          people: [],
          events: [{ qid: "Q9", name: "A Strange Thing", kind: "epidemic", start: 1900 }],
        },
      ],
    };
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/matches no row kind/);
  });

  it("refuses year zero — the calendar has no year 0, as recorded", () => {
    const input: GroundInput = {
      places: [
        {
          slug: "nowhere",
          label: "Nowhere",
          lon: 0,
          lat: 0,
          moment: 0,
          era: "ancient",
          people: [],
          events: [],
        },
      ],
    };
    expect(() => compileGroundIndex(input, PUBLISHED)).toThrow(/year 0/);
  });

  it("orders seats deterministically by slug", () => {
    const index = compileGroundIndex(INPUT, PUBLISHED);
    expect(index.seats.map((s) => s.slug)).toEqual(["athens", "berlin"]);
  });
});

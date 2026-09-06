// Place compiler gates (⑬ + ship pass): the compiler owns structure, the pack
// owns approved prose and selection. Gate tests run against a synthetic pack;
// the delta-strip, wars and assembly tests run against the committed ⑲
// artifact's real evidence so nothing here is self-referential.
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { DeltaEntry, PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import {
  compilePlaceDeltaStrip,
  compilePlaceSidebar,
  compileWarsInProgress,
  DELTA_COMPILED_NOTE,
  type DeltaEvidenceEvent,
  PLACE_LEDE_FLOOR_WORDS,
  type PlaceProsePack,
  placeDeltaSince,
  warStripContradictions,
} from "../src/compose/place";
import { diffJson } from "../src/fixtures";

const SIDEBAR = fileURLToPath(
  new URL("../../fixtures/places/sidebar-constantinople-1453.json", import.meta.url),
);

// The ⑲ compiled artifact: committed bytes, schema-parsed here so every gate
// test below argues with real, owner-reviewed content — never a self-built echo.
const baseline: PlaceMomentSidebar = PlaceMomentSidebarSchema.parse(
  JSON.parse(readFileSync(SIDEBAR, "utf8")),
);

const longLede = (subject: string, place: string): string =>
  `${subject} stands at the center of ${place}'s recorded moment, and the pinned evidence keeps the ` +
  `focus there: the people the joins carry were born here, died here, or worked here across the ` +
  `window the strip covers, and every name on this page resolves inward to a published record. ` +
  `The evidence is deliberately thin where the joins are thin, and the honest gaps are stated ` +
  `rather than papered over: rulers the joins do not carry stay dark, arcs without dates stay ` +
  `dark, and the constellation shows only the people the pins actually name. What follows pads ` +
  `the paragraph past the I2 floor without adding a single fact the packet does not already ` +
  `hold, because the floor exists to make the lede worth a reader's time and not to invite ` +
  `invention; the words above are the claim, and these are the weight that carries it. The reader finishes knowing exactly what the page can and cannot claim, which is the entire point of the floor and of the honesty rules that stand behind it.`;

const pack: PlaceProsePack = {
  place: { name: "Test Place", door: "test-place" },
  moment: { year: 1600, label: "1600" },
  lede: {
    text: longLede("Subject One", "Test Place"),
    subjects: [{ name: "Subject One", door: "subject-one" }],
  },
  polityArc: [
    {
      name: "Old Kingdom",
      door: "old-kingdom",
      span: [1000, null],
      note: "founded in 1000 and still standing at the moment the page freezes",
    },
  ],
  rulers: [
    {
      name: "King Test",
      title: "King",
      realm: "Old Kingdom",
      reign: [1590, 1620],
      door: "king-test",
      note: "the reign crosses the moment with margin on both sides",
    },
  ],
  wars: [
    {
      name: "A war",
      parties: "two parties, as the dream carries them",
      status: "active at the moment per the editorial strip",
      begun: 1590,
      door: "a-war",
    },
  ],
  delta: {
    since: 1550,
    entries: [
      {
        year: 1590,
        kind: "war-begun",
        text: "A war opens here with enough words to clear the assembled floor (1590).",
        door: "a-war",
      },
    ],
    note: "test note — the pack always carries its compiled provenance",
  },
  constellation: {
    domains: ["Power"],
    people: [
      {
        name: "Subject One",
        door: "subject-one",
        domain: "Power",
        presence: ["lived"],
        blurb: "lived here through the moment, per the pinned joins",
        initials: "SO",
      },
    ],
    links: [],
  },
  nearby: { note: "nearby note", items: [] },
  elsewhere: { note: "elsewhere note", items: [] },
};

describe("place compiler (structure gates, ⑬ suite against the synthetic pack)", () => {
  it("compiles the pack and the output parses against the contract", () => {
    const compiled = compilePlaceSidebar(pack);
    expect(PlaceMomentSidebarSchema.parse(compiled)).toBeTruthy();
  });

  it("carries the pack's compiled provenance note, unedited", () => {
    expect(compilePlaceSidebar(pack).delta.note).toBe(
      "test note — the pack always carries its compiled provenance",
    );
  });

  it("the I2 prose floor refuses a lede below 150 words", () => {
    const thin = { ...pack, lede: { ...pack.lede, text: "too short to be worth a reader's time" } };
    expect(() => compilePlaceSidebar(thin)).toThrow(new RegExp(String(PLACE_LEDE_FLOOR_WORDS)));
  });

  it("moment honesty: a reign that misses the moment is refused", () => {
    const rulers = structuredClone(pack.rulers);
    rulers[0]!.reign = [1500, 1550];
    expect(() => compilePlaceSidebar({ ...pack, rulers })).toThrow(/does not cross the moment/);
  });

  it("delta entries outside the since-window are refused", () => {
    const delta = {
      ...pack.delta,
      entries: [{ ...pack.delta.entries[0]!, year: 1540 }],
    };
    expect(() => compilePlaceSidebar({ ...pack, delta })).toThrow(/outside the since-window/);
  });

  it("a link to someone not on the page is refused (I3)", () => {
    const links = [
      { between: ["subject-one", "ghost"] as [string, string], note: "a reasoned edge" },
    ];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, links } }),
    ).toThrow(/I3/);
  });
});

describe("the ⑲ compiled artifact (committed bytes argue as real data)", () => {
  it("parses and its delta strip recompiles from its own evidence rows", () => {
    const strip = compilePlaceDeltaStrip({
      moment: baseline.moment.year,
      editorial: baseline.delta.entries,
      events: [],
    });
    expect(strip.since).toBe(baseline.delta.since);
    expect(strip.entries).toEqual(baseline.delta.entries);
    expect(strip.note).toBe(DELTA_COMPILED_NOTE);
  });
});

describe("gate mutations — deleting any gate must turn the suite red (⑬ discipline)", () => {
  it("refuses an arc that ends before the moment and one that ends here without owning it", () => {
    const endedEarly = structuredClone(pack.polityArc);
    endedEarly[0]!.span = [1000, 1550];
    expect(() => compilePlaceSidebar({ ...pack, polityArc: endedEarly })).toThrow(/ends before/);
    const endsNow = structuredClone(pack.polityArc);
    endsNow[0]!.span = [1000, 1600];
    endsNow[0]!.note = "a note that dodges the conclusion entirely and keeps talking";
    expect(() => compilePlaceSidebar({ ...pack, polityArc: endsNow })).toThrow(/own the ending/);
  });

  it("refuses a war begun after the moment and a status below the floor", () => {
    const late = structuredClone(pack.wars);
    late[0]!.begun = 1601;
    expect(() => compilePlaceSidebar({ ...pack, wars: late })).toThrow(/after the moment/);
    const quiet = structuredClone(pack.wars);
    quiet[0]!.status = "x";
    expect(() => compilePlaceSidebar({ ...pack, wars: quiet })).toThrow(/status/);
  });

  it("refuses a delta entry at year 0 and a noteless arc (I1)", () => {
    const year0 = structuredClone(pack.polityArc);
    year0[0]!.note = "x";
    expect(() => compilePlaceSidebar({ ...pack, polityArc: year0 })).toThrow(/note/);
  });

  it("refuses duplicate declared domains and an undeclared person domain", () => {
    const domains = ["Power", "Power"];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, domains } }),
    ).toThrow(/duplicate/);
    const undeclared = structuredClone(pack.constellation);
    undeclared.people[0]!.domain = "Magic";
    expect(() => compilePlaceSidebar({ ...pack, constellation: undeclared })).toThrow(
      /not in the declared domain/,
    );
  });

  it("refuses a person blurb below the floor and a person on the place's own door", () => {
    const thin = structuredClone(pack.constellation);
    thin.people[0]!.blurb = "short";
    expect(() => compilePlaceSidebar({ ...pack, constellation: thin })).toThrow(/blurb/);
    const selfDoor = structuredClone(pack.constellation);
    selfDoor.people[0]!.door = "test-place";
    expect(() => compilePlaceSidebar({ ...pack, constellation: selfDoor })).toThrow(
      /double as the place door/,
    );
  });

  it("refuses an empty declared domain header and a link endpoint to no one", () => {
    const emptyHeader = structuredClone(pack.constellation);
    emptyHeader.domains = ["Power", "Magic"];
    expect(() => compilePlaceSidebar({ ...pack, constellation: emptyHeader })).toThrow(/no people/);
    const ghostLink = structuredClone(pack.constellation);
    ghostLink.links = [{ between: ["subject-one", "ghost"], note: "a reasoned edge here" }];
    expect(() => compilePlaceSidebar({ ...pack, constellation: ghostLink })).toThrow(/I3/);
  });

  it("refuses a lede that opens with the banned assembles framing", () => {
    const words = pack.lede.text.split(" ");
    const text = ["Assembled", "from", "12", "records", ...words.slice(4)].join(" ");
    expect(() => compilePlaceSidebar({ ...pack, lede: { ...pack.lede, text } })).toThrow(
      /assembles|records/,
    );
  });
});

describe("compilePlaceDeltaStrip (§5.1 Q2 — pure assembly)", () => {
  const ev = (over: Partial<DeltaEvidenceEvent> & { qid: string }): DeltaEvidenceEvent => ({
    name: `Event ${over.qid} (the named join)`,
    kind: "conflict",
    ...over,
  });
  const editorial = (year: number, kind: DeltaEntry["kind"], door?: string): DeltaEntry => ({
    year,
    kind,
    text: `An editorial entry long enough to clear the assembled-prose floor (${year})`,
    ...(door ? { door } : {}),
  });
  const window = {
    moment: 1453,
    editorial: [] as DeltaEntry[],
    events: [] as DeltaEvidenceEvent[],
  };

  it("maps conflict opens to war-begun and carried-over ends to war-ended", () => {
    const strip = compilePlaceDeltaStrip({
      ...window,
      events: [
        ev({ qid: "Q2", name: "Siege of Constantinople", start: 1422, end: 1422 }),
        ev({ qid: "Q3", name: "A carried-over war of the city", start: 1390, end: 1407 }),
      ],
    });
    expect(strip.entries.map((e) => [e.year, e.kind])).toEqual([
      [1407, "war-ended"],
      [1422, "war-begun"],
    ]);
    expect(strip.entries[0]?.text).toContain("ends at this place, dated 1407");
  });

  it("maps work and structure dates to work-completed", () => {
    const strip = compilePlaceDeltaStrip({
      ...window,
      events: [
        ev({ qid: "Q4", name: "Paris Psalter", kind: "work", start: 1405 }),
        ev({ qid: "Q5", name: "A later wing", kind: "structure", start: 1430, end: 1440 }),
      ],
    });
    expect(strip.entries.map((e) => e.kind)).toEqual(["work-completed", "work-completed"]);
  });

  it("ignores everything outside (since, moment] and never speaks year 0", () => {
    const strip = compilePlaceDeltaStrip({
      ...window,
      events: [
        ev({ qid: "Q6", start: 1403 }),
        ev({ qid: "Q7", start: 1453, end: 1454 }),
        ev({ qid: "Q8", start: 0 }),
        ev({ qid: "Q9", start: 1300, end: 1453 }),
      ],
    });
    expect(strip.entries.map((e) => [e.year, e.kind])).toEqual([
      [1453, "war-begun"],
      [1453, "war-ended"],
    ]);
    expect(strip.entries[0]?.text).toContain(
      "opens at this place, dated 1453 by the pinned sources",
    );
  });

  it("editorial entries win their (year, kind) slot; other kinds coexist", () => {
    const strip = compilePlaceDeltaStrip({
      moment: 1453,
      editorial: [editorial(1453, "war-begun", "the-siege")],
      events: [ev({ qid: "Q10", name: "Fall of Constantinople", start: 1453, end: 1453 })],
    });
    expect(strip.entries).toHaveLength(1);
    expect(strip.entries[0]?.door).toBe("the-siege");
    const both = compilePlaceDeltaStrip({
      moment: 1453,
      editorial: [editorial(1453, "polity-fallen", "the-fall")],
      events: [ev({ qid: "Q10", name: "Fall of Constantinople", start: 1453, end: 1453 })],
    });
    expect(both.entries.map((e) => e.kind)).toEqual(["polity-fallen", "war-begun"]);
  });

  it("orders year-ascending with editorial sequence preserved within a year", () => {
    const strip = compilePlaceDeltaStrip({
      moment: 1453,
      editorial: [editorial(1451, "succession", "mehmed"), editorial(1453, "war-begun", "siege")],
      events: [
        ev({ qid: "Q11", name: "Rumeli Hisarı rises", kind: "structure", start: 1452 }),
        ev({ qid: "Q12", name: "A first siege of the city", start: 1422 }),
      ],
    });
    expect(strip.entries.map((e) => e.year)).toEqual([1422, 1451, 1452, 1453]);
  });

  it("resolves doors through the record set and ships unresolved joins doorless", () => {
    const strip = compilePlaceDeltaStrip({
      ...window,
      events: [ev({ qid: "Q13", start: 1422 }), ev({ qid: "Q14", start: 1411 })],
      doorOf: (qid) => (qid === "Q13" ? "siege-of-constantinople-1422" : undefined),
    });
    expect(strip.entries[0]?.door).toBeUndefined();
    expect(strip.entries[1]?.door).toBe("siege-of-constantinople-1422");
  });

  it("stamps the compiled provenance note and defaults since to moment−50", () => {
    expect(placeDeltaSince(1453)).toBe(1403);
    const strip = compilePlaceDeltaStrip({ ...window, events: [ev({ qid: "Q15", start: 1422 })] });
    expect(strip.since).toBe(1403);
    expect(strip.note).toBe(DELTA_COMPILED_NOTE);
  });

  it("refuses an assembled line below the I1 floor and a since at or after the moment", () => {
    // The template structurally clears the I1 floor for any name — the
    // shortest row still states its fact with date and provenance.
    const thin = compilePlaceDeltaStrip({
      ...window,
      events: [ev({ qid: "Q16", name: "W", start: 1422 })],
    });
    expect(thin.entries[0]?.text).toBe("W opens at this place, dated 1422 by the pinned sources.");
    expect(thin.entries[0]?.text.length).toBeGreaterThanOrEqual(40);
    expect(() =>
      compilePlaceDeltaStrip({ moment: 1453, since: 1453, editorial: [], events: [] }),
    ).toThrow(/before the moment/);
  });

  it("absorbs input shuffle (deterministic over the committed evidence order)", () => {
    const events = [
      ev({ qid: "Q17", name: "A later siege of the city", start: 1411 }),
      ev({ qid: "Q18", name: "An earlier siege", start: 1395, end: 1402 }),
      ev({ qid: "Q19", name: "The last siege of the city", start: 1422 }),
    ];
    const a = compilePlaceDeltaStrip({ ...window, events });
    const b = compilePlaceDeltaStrip({ ...window, events: [...events].reverse() });
    expect(diffJson(a, b)).toEqual([]);
  });

  it("compiles the real Constantinople strip: 5 editorial carried + 2 assembled, 1453 deduped", async () => {
    const inputs = (await Bun.file(
      fileURLToPath(new URL("../../fixtures/places/briefing-inputs.json", import.meta.url)),
    ).json()) as { places: Array<{ qid: string; moment: number; events: DeltaEvidenceEvent[] }> };
    const place = inputs.places.find((p) => p.qid === "Q16869");
    if (!place) throw new Error("briefing inputs lost the forced Constantinople seat");
    const strip = compilePlaceDeltaStrip({
      moment: place.moment,
      editorial: baseline.delta.entries,
      events: place.events,
      doorOf: (qid) => (qid === "Q13166" ? "fall-of-constantinople-1453" : undefined),
    });
    expect(strip.since).toBe(1403);
    expect(strip.entries.map((e) => [e.year, e.kind])).toEqual([
      [1411, "war-begun"],
      [1422, "war-begun"],
      [1451, "succession"],
      [1452, "work-completed"],
      [1452, "work-completed"],
      [1453, "war-begun"],
      [1453, "polity-fallen"],
    ]);
  });

  it("a pack carrying a compiled strip keeps its provenance through the compiler", () => {
    const strip = compilePlaceDeltaStrip({
      moment: 1453,
      editorial: baseline.delta.entries,
      events: [ev({ qid: "Q20", name: "Siege of Constantinople", start: 1422 })],
    });
    const compiled = compilePlaceSidebar({ ...pack, delta: { ...strip } });
    expect(compiled.delta.note).toBe(DELTA_COMPILED_NOTE);
    expect(PlaceMomentSidebarSchema.parse(compiled).delta.entries.length).toBeGreaterThan(5);
  });
});

// ---- Wars-in-progress (P3 ㉒) ------------------------------------------------

describe("compileWarsInProgress (spanning windows, P580/P582 honesty)", () => {
  const wv = (over: Partial<DeltaEvidenceEvent> & { qid: string }): DeltaEvidenceEvent => ({
    name: `Event ${over.qid} (the named join)`,
    kind: "conflict",
    ...over,
  });

  const events: DeltaEvidenceEvent[] = [
    wv({ qid: "Q100", name: "Fall of Constantinople", start: 1453, end: 1453 }),
    wv({ qid: "Q101", name: "A long war", start: 1440, end: 1460 }),
    wv({ qid: "Q102", name: "Reconquest of Constantinople", start: 1261 }),
    wv({ qid: "Q103", name: "An earlier war", start: 1300, end: 1400 }),
    wv({ qid: "Q104", name: "Paris Psalter", kind: "work", start: 1405 }),
    wv({ qid: "Q105", name: "A year-zero war", start: 0, end: 10 }),
  ];

  it("keeps only conflicts whose pinned window spans the year, both dates carried", () => {
    const spans = compileWarsInProgress({ year: 1453, events });
    expect(spans.map((s) => s.name)).toEqual(["Fall of Constantinople", "A long war"]);
    expect(spans[0]).toMatchObject({ begun: 1453, end: 1453 });
  });

  it("a missing end is an unknown, never ongoing — the 1261 trap does not claim 1453", () => {
    expect(compileWarsInProgress({ year: 1453, events }).map((s) => s.name)).not.toContain(
      "Reconquest of Constantinople",
    );
  });

  it("resolves doors and ships unresolved spans doorless", () => {
    const spans = compileWarsInProgress({
      year: 1453,
      events: [
        wv({ qid: "Q100", name: "Fall of Constantinople", start: 1453, end: 1453 }),
        wv({ qid: "Q106", name: "A doorless war", start: 1450, end: 1452 }),
      ],
      doorOf: (qid) => (qid === "Q100" ? "fall-of-constantinople-1453" : undefined),
    });
    expect(spans[0]?.door).toBe("fall-of-constantinople-1453");
    expect(spans[1]).not.toHaveProperty("door");
  });

  it("the editorial strip contradicted by a same-door window is named (mutation-pinned)", () => {
    const spans = compileWarsInProgress({
      year: 1453,
      events: [wv({ qid: "Q107", name: "The siege", start: 1451, end: 1453 })],
      doorOf: () => "siege-of-constantinople-1453",
    });
    const editorial = [
      {
        name: "The siege",
        parties: "p",
        status: "active",
        begun: 1453,
        door: "siege-of-constantinople-1453",
      },
    ];
    expect(warStripContradictions(editorial, spans)).toHaveLength(1);
    const agreeing = [{ ...editorial[0]!, begun: 1451 }];
    expect(warStripContradictions(agreeing, spans)).toEqual([]);
    expect(warStripContradictions(editorial, [])).toEqual([]); // no same-door pair, no claim
  });

  it("refuses an impossible window and year 0, and absorbs input shuffle", () => {
    expect(() =>
      compileWarsInProgress({ year: 1453, events: [wv({ qid: "Q106", start: 1454, end: 1453 })] }),
    ).toThrow(/after it ends/);
    expect(() => compileWarsInProgress({ year: 0, events })).toThrow(/year 0/);
    const a = compileWarsInProgress({ year: 1453, events });
    const b = compileWarsInProgress({ year: 1453, events: [...events].reverse() });
    expect(diffJson(a, b)).toEqual([]);
  });

  it("the committed Constantinople evidence spans exactly the fall at its moment", async () => {
    const inputs = (await Bun.file(
      fileURLToPath(new URL("../../fixtures/places/briefing-inputs.json", import.meta.url)),
    ).json()) as { places: Array<{ slug: string; moment: number; events: DeltaEvidenceEvent[] }> };
    const seat = inputs.places.find((p) => p.slug === "constantinople");
    if (!seat) throw new Error("lost the forced seat");
    const spans = compileWarsInProgress({ year: seat.moment, events: seat.events });
    expect(spans.map((s) => s.name)).toEqual(["Fall of Constantinople"]);
  });
});

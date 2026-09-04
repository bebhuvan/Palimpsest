// Place compiler gate (P1 ⑬): deterministic assembly must reproduce the frozen,
// owner-approved dream briefing exactly (I11 differential), and its editorial
// inputs must fail closed when a gate is violated. The differential is kept
// honest by deriving what the compiler owns — the domain grouping, the delta
// strip's order and its provenance note — and refusing the moment-dishonesty
// classes the dream-sidebar test holds the fixture to.
import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import type { DeltaEntry, PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import {
  compilePlaceDeltaStrip,
  compilePlaceSidebar,
  DELTA_COMPILED_NOTE,
  DELTA_MOCK_NOTE,
  type DeltaEvidenceEvent,
  PLACE_LEDE_FLOOR_WORDS,
  type PlaceProsePack,
  placeDeltaSince,
} from "../src/compose/place";
import { diffJson, loadPlaceProsePack } from "../src/fixtures";

const DREAM = fileURLToPath(new URL("../../fixtures/dream", import.meta.url));

const baseline: PlaceMomentSidebar = PlaceMomentSidebarSchema.parse(
  await Bun.file(`${DREAM}/place-constantinople-1453.json`).json(),
);
const pack: PlaceProsePack = loadPlaceProsePack(baseline);

describe("place compiler differential (I11)", () => {
  it("reproduces the frozen dream briefing exactly", () => {
    const compiled = compilePlaceSidebar(pack);
    expect(diffJson(compiled, baseline)).toEqual([]);
  });

  it("output parses against the contract (fail-closed, validator visibly called)", () => {
    expect(() => PlaceMomentSidebarSchema.parse(compilePlaceSidebar(pack))).not.toThrow();
  });

  it("the delta strip's provenance note is not editorial input (stripped from the pack)", () => {
    expect("note" in pack.delta).toBe(false);
  });

  it("domain grouping is compiler-owned (a domain-shuffled pack compiles identically)", () => {
    const shuffled: PlaceProsePack = {
      ...pack,
      constellation: {
        ...pack.constellation,
        people: [
          ...pack.constellation.people.filter((p) => p.domain === "Church & letters"),
          ...pack.constellation.people.filter((p) => p.domain !== "Church & letters"),
        ],
      },
    };
    const diffs = diffJson(compilePlaceSidebar(shuffled), baseline);
    expect(diffs).toEqual([]);
  });

  it("within-domain sequence is editorial (reordering people changes the artifact)", () => {
    const power = pack.constellation.people.filter((p) => p.domain === "Power");
    const rest = pack.constellation.people.filter((p) => p.domain !== "Power");
    const reordered: PlaceProsePack = {
      ...pack,
      constellation: { ...pack.constellation, people: [...rest, ...[...power].reverse()] },
    };
    const diffs = diffJson(compilePlaceSidebar(reordered), baseline);
    expect(diffs.length).toBeGreaterThan(0);
    expect(diffs.every((d) => d.path.startsWith("$.constellation.people["))).toBe(true);
  });

  it("delta entries compile year-ascending; within a year the editorial sequence stands", () => {
    const reversed: PlaceProsePack = {
      ...pack,
      delta: { ...pack.delta, entries: [...pack.delta.entries].reverse() },
    };
    const compiled = compilePlaceSidebar(reversed);
    const years = compiled.delta.entries.map((e) => e.year);
    const sorted = [...years].sort((a, b) => a - b);
    expect(years).toEqual(sorted);
    for (const year of new Set(years)) {
      const inPack = reversed.delta.entries.filter((e) => e.year === year).map((e) => e.text);
      const compiledTexts = compiled.delta.entries
        .filter((e) => e.year === year)
        .map((e) => e.text);
      expect(compiledTexts).toEqual(inPack);
    }
  });

  it("the mock note is the compiler's provenance line, not editorial prose", () => {
    expect(compilePlaceSidebar(pack).delta.note).toBe(DELTA_MOCK_NOTE);
  });
});

describe("I2 prose floor", () => {
  it("refuses a lede below 150 words, accepts exactly the floor", () => {
    const words = (n: number): string => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
    const noThrow = (text: string): unknown =>
      compilePlaceSidebar({ ...pack, lede: { ...pack.lede, text } });
    expect(() => noThrow(words(PLACE_LEDE_FLOOR_WORDS - 1))).toThrow(/I2/);
    expect(() => noThrow(words(PLACE_LEDE_FLOOR_WORDS))).not.toThrow();
  });

  it("refuses an 'assembles N records' lede", () => {
    const padded = `${pack.lede.text} This briefing assembles 15 records for the reader.`;
    expect(() => compilePlaceSidebar({ ...pack, lede: { ...pack.lede, text: padded } })).toThrow(
      /assembles|records/,
    );
  });

  it("refuses a lede that names no subjects", () => {
    expect(() => compilePlaceSidebar({ ...pack, lede: { ...pack.lede, subjects: [] } })).toThrow(
      /subject/,
    );
  });
});

describe("moment honesty (the briefing is about THIS moment)", () => {
  it("refuses a polity arc that starts at or after the moment", () => {
    const arcs = structuredClone(pack.polityArc);
    arcs[0]!.span = [1453, null];
    expect(() => compilePlaceSidebar({ ...pack, polityArc: arcs })).toThrow(/reach/);
  });

  it("refuses a polity arc that ends before the moment", () => {
    const arcs = structuredClone(pack.polityArc);
    arcs[0]!.span = [330, 1452];
    expect(() => compilePlaceSidebar({ ...pack, polityArc: arcs })).toThrow(/span.*1453|1453/);
  });

  it("refuses an arc ending at the moment whose note does not own the ending", () => {
    const arcs = structuredClone(pack.polityArc);
    arcs[0]!.note = "a realm of cities and hills along the eastern Mediterranean";
    expect(() => compilePlaceSidebar({ ...pack, polityArc: arcs })).toThrow(/end|ends/);
  });

  it("refuses a ruler whose reign misses the moment", () => {
    const rulers = structuredClone(pack.rulers);
    rulers[1]!.reign = [1444, 1446];
    expect(() => compilePlaceSidebar({ ...pack, rulers })).toThrow(/reign/);
  });

  it("refuses a single-year reign (a reign is a range)", () => {
    const rulers = structuredClone(pack.rulers);
    rulers[0]!.reign = [1453, 1453];
    expect(() => compilePlaceSidebar({ ...pack, rulers })).toThrow(/range/);
  });

  it("refuses a ruler note below the floor", () => {
    const rulers = structuredClone(pack.rulers);
    rulers[0]!.note = "brief";
    expect(() => compilePlaceSidebar({ ...pack, rulers })).toThrow(/note/);
  });

  it("refuses a war status below the floor", () => {
    const wars = structuredClone(pack.wars);
    wars[0]!.status = "hot";
    expect(() => compilePlaceSidebar({ ...pack, wars })).toThrow(/status/);
  });

  it("refuses a war begun after the moment", () => {
    const wars = structuredClone(pack.wars);
    wars[0]!.begun = 1454;
    expect(() => compilePlaceSidebar({ ...pack, wars })).toThrow(/begun/);
  });

  it("refuses a delta entry newer than the moment (the strip is the past, seen from here)", () => {
    const entries = structuredClone(pack.delta.entries);
    entries[0]!.year = 1454;
    expect(() => compilePlaceSidebar({ ...pack, delta: { ...pack.delta, entries } })).toThrow(
      /window|since/,
    );
  });

  it("refuses a delta window that reaches the moment itself", () => {
    expect(() => compilePlaceSidebar({ ...pack, delta: { ...pack.delta, since: 1453 } })).toThrow(
      /since/,
    );
  });

  it("refuses an empty strip (an offered section must carry entries)", () => {
    expect(() => compilePlaceSidebar({ ...pack, delta: { ...pack.delta, entries: [] } })).toThrow(
      /entries/,
    );
  });

  it("refuses a delta entry no newer than the since bound (the window is open)", () => {
    const entries = structuredClone(pack.delta.entries);
    entries[0]!.year = 1450;
    expect(() => compilePlaceSidebar({ ...pack, delta: { ...pack.delta, entries } })).toThrow(
      /window/,
    );
  });

  it("refuses a delta entry below the text floor", () => {
    const entries = structuredClone(pack.delta.entries);
    entries[0]!.text = "Mehmed II succeeds.";
    expect(() => compilePlaceSidebar({ ...pack, delta: { ...pack.delta, entries } })).toThrow(/I1/);
  });

  it("refuses moment year 0 (no year zero, as recorded)", () => {
    expect(() => compilePlaceSidebar({ ...pack, moment: { ...pack.moment, year: 0 } })).toThrow(
      /year 0/,
    );
  });
});

describe("constellation gates (I1 no bare labels, I3 doors resolve)", () => {
  it("refuses a person whose blurb is below the floor", () => {
    const people = structuredClone(pack.constellation.people);
    people[0]!.blurb = "emperor";
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, people } }),
    ).toThrow(/blurb/);
  });

  it("refuses a link whose endpoints are not constellation people", () => {
    const links = structuredClone(pack.constellation.links);
    links[0]!.between = ["constantine-xi", "hagia-sophia"];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, links } }),
    ).toThrow(/hagia-sophia|resolv/i);
  });

  it("refuses a self-link", () => {
    const links = structuredClone(pack.constellation.links);
    links[0]!.between = ["constantine-xi", "constantine-xi"];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, links } }),
    ).toThrow(/self|distinct/i);
  });

  it("refuses duplicate person doors", () => {
    const people = structuredClone(pack.constellation.people);
    people[1] = { ...people[1]!, door: people[0]!.door };
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, people } }),
    ).toThrow(/duplicate/);
  });

  it("refuses a person door doubling as the place door", () => {
    const people = structuredClone(pack.constellation.people);
    people[0]!.door = pack.place.door;
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, people } }),
    ).toThrow(/place/);
  });

  it("refuses an arc door doubling as a person door (a polity is not a person)", () => {
    const people = structuredClone(pack.constellation.people);
    people[0]!.door = pack.polityArc[0]!.door;
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, people } }),
    ).toThrow(/polity|arc/i);
  });

  it("refuses duplicate declared domains", () => {
    const domains = [...pack.constellation.domains, "Power"];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, domains } }),
    ).toThrow(/duplicate/);
  });

  it("refuses a link note below the floor", () => {
    const links = structuredClone(pack.constellation.links);
    links[0]!.note = "allies";
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, links } }),
    ).toThrow(/note/);
  });

  it("refuses a person whose domain the sidebar never declares (they would vanish)", () => {
    const people = structuredClone(pack.constellation.people);
    people[0]!.domain = "The sea";
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, people } }),
    ).toThrow(/domain/);
  });

  it("refuses a declared domain with no people (an empty header is a bare label)", () => {
    const domains = [...pack.constellation.domains, "The sea"];
    expect(() =>
      compilePlaceSidebar({ ...pack, constellation: { ...pack.constellation, domains } }),
    ).toThrow(/The sea/);
  });

  it("groups people contiguously by the declared domain order", () => {
    const compiled = compilePlaceSidebar(pack);
    const domainsInOrder = compiled.constellation.people.map((p) => p.domain);
    const uniqueInOrder = domainsInOrder.filter((d, i) => domainsInOrder.indexOf(d) === i);
    expect(uniqueInOrder).toEqual(compiled.constellation.domains);
  });
});

describe("I1 sweep — every named thing carries its note when the compiler accepts it", () => {
  it("accepts the dream pack only with notes intact (mutation is refused)", () => {
    const arcs = structuredClone(pack.polityArc);
    arcs[1]!.note = "short";
    expect(() => compilePlaceSidebar({ ...pack, polityArc: arcs })).toThrow(/note/);
  });
});

// ---- The delta-strip compiler (P2 ⑲) ----------------------------------------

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

describe("compilePlaceDeltaStrip (§5.1 Q2 — pure assembly)", () => {
  const window = { moment: 1453, editorial: [], events: [] as DeltaEvidenceEvent[] };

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
    expect(strip.entries[0]?.text).toContain("ends here (1407)");
  });

  it("maps work and structure dates to work-completed, never people", () => {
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
    expect(strip.entries[0]?.text).toContain("opens here (1453).");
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

  it("stamps the compiled provenance note, never the mock, and defaults since to moment−50", () => {
    expect(placeDeltaSince(1453)).toBe(1403);
    const strip = compilePlaceDeltaStrip({ ...window, events: [ev({ qid: "Q15", start: 1422 })] });
    expect(strip.since).toBe(1403);
    expect(strip.note).toBe(DELTA_COMPILED_NOTE);
  });

  it("refuses an assembled line below the I1 floor and a since at or after the moment", () => {
    expect(() =>
      compilePlaceDeltaStrip({ ...window, events: [ev({ qid: "Q16", name: "War", start: 1422 })] }),
    ).toThrow(/I1/);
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
    const doored = strip.entries.filter((e) => e.door);
    expect(doored.length).toBeGreaterThanOrEqual(5);
  });

  it("a pack carrying a compiled strip overrides the mock note through the sidebar compiler", () => {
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

import { compileWarsInProgress, warStripContradictions } from "../src/compose/place";

describe("compileWarsInProgress (spanning windows, P580/P582 honesty)", () => {
  const events: DeltaEvidenceEvent[] = [
    ev({ qid: "Q100", name: "Fall of Constantinople", start: 1453, end: 1453 }),
    ev({ qid: "Q101", name: "A long war", start: 1440, end: 1460 }),
    ev({ qid: "Q102", name: "Reconquest of Constantinople", start: 1261 }),
    ev({ qid: "Q103", name: "An earlier war", start: 1300, end: 1400 }),
    ev({ qid: "Q104", name: "Paris Psalter", kind: "work", start: 1405 }),
    ev({ qid: "Q105", name: "A year-zero war", start: 0, end: 10 }),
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
        ev({ qid: "Q100", name: "Fall of Constantinople", start: 1453, end: 1453 }),
        ev({ qid: "Q106", name: "A doorless war", start: 1450, end: 1452 }),
      ],
      doorOf: (qid) => (qid === "Q100" ? "fall-of-constantinople-1453" : undefined),
    });
    expect(spans[0]?.door).toBe("fall-of-constantinople-1453");
    expect(spans[1]).not.toHaveProperty("door");
  });

  it("the editorial strip contradicted by a same-door window is named (mutation-pinned)", () => {
    const spans = compileWarsInProgress({
      year: 1453,
      events: [ev({ qid: "Q107", name: "The siege", start: 1451, end: 1453 })],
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
      compileWarsInProgress({ year: 1453, events: [ev({ qid: "Q106", start: 1454, end: 1453 })] }),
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

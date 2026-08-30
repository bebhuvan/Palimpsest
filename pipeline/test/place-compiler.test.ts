// Place compiler gate (P1 ⑬): deterministic assembly must reproduce the frozen,
// owner-approved dream briefing exactly (I11 differential), and its editorial
// inputs must fail closed when a gate is violated. The differential is kept
// honest by deriving what the compiler owns — the domain grouping, the delta
// strip's order and its provenance note — and refusing the moment-dishonesty
// classes the dream-sidebar test holds the fixture to.
import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import type { PlaceMomentSidebar } from "@palimpsest/contracts";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";
import {
  compilePlaceSidebar,
  DELTA_MOCK_NOTE,
  PLACE_LEDE_FLOOR_WORDS,
  type PlaceProsePack,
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

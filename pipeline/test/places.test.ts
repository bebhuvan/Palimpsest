// Place-briefing build inputs (P2 ⑱): seat selection across eras, pinned WDQS
// evidence, the deterministic moment rule, integrity problems, and the
// honest-gap report. The committed file (fixtures/places/briefing-inputs.json)
// is a build input, not a sixth artifact family (I4) — same standing as the
// corpus; its git diff is the review surface.
import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Fetcher } from "../src/graph/acquire";
import type { CorpusCandidate } from "../src/graph/corpus";
import {
  acquireBriefingInputs,
  BRIEFING_INPUTS_FORMAT,
  type BriefingInputs,
  briefingProblems,
  type EventJoin,
  eraOfInception,
  gapReport,
  momentForPlace,
  occupationDomains,
  type PlaceBriefingInput,
  type PlaceFacts,
  SEAT_PLAN,
  selectPlaces,
} from "../src/graph/places";
import type { EraWindow } from "../src/publish/tiles";

const ERAS: EraWindow[] = [
  { id: "ancient", startYear: -3400, endYear: 499 },
  { id: "medieval", startYear: 500, endYear: 1499 },
  { id: "early-modern", startYear: 1500, endYear: 1799 },
  { id: "modern", startYear: 1800, endYear: 2024 },
];

const facts = (over: Partial<PlaceFacts> & { qid: string }): PlaceFacts => ({
  label: `Place ${over.qid}`,
  sitelinks: 100,
  ...over,
});

describe("eraOfInception", () => {
  it("assigns the era window containing the inception year", () => {
    expect(eraOfInception(-753, ERAS)).toBe("ancient");
    expect(eraOfInception(330, ERAS)).toBe("ancient");
    expect(eraOfInception(900, ERAS)).toBe("medieval");
    expect(eraOfInception(1624, ERAS)).toBe("early-modern");
    expect(eraOfInception(1851, ERAS)).toBe("modern");
  });

  it("clamps pre-window inceptions into the first era and returns null when undated", () => {
    expect(eraOfInception(-5000, ERAS)).toBe("ancient");
    expect(eraOfInception(undefined, ERAS)).toBeNull();
  });
});

describe("occupationDomains", () => {
  it("maps closed occupation QIDs to constellation domains", () => {
    expect(occupationDomains(["Q116", "Q82955"])).toContain("rulers");
  });

  it("ignores occupations outside the closed map (no invented domains)", () => {
    expect(occupationDomains(["Q999999"])).toEqual([]);
    expect(occupationDomains([])).toEqual([]);
  });
});

describe("selectPlaces", () => {
  const seats = { ancient: 1, medieval: 1, "early-modern": 1, modern: 1 };

  it("fills each era seat with the highest-sitelink place of that era", () => {
    const pool = [
      facts({ qid: "Q1", sitelinks: 50, inception: -700 }),
      facts({ qid: "Q2", sitelinks: 300, inception: -800 }),
      facts({ qid: "Q3", sitelinks: 200, inception: 900 }),
      facts({ qid: "Q4", sitelinks: 100, inception: 1600 }),
      facts({ qid: "Q5", sitelinks: 90, inception: 1900 }),
    ];
    const { chosen, filled, shortfall } = selectPlaces(pool, {
      eras: ERAS,
      seats,
      forced: [],
    });
    expect(chosen.map((c) => c.qid)).toEqual(["Q2", "Q3", "Q4", "Q5"]);
    expect(filled).toEqual({ ancient: 1, medieval: 1, "early-modern": 1, modern: 1 });
    expect(shortfall).toEqual({ ancient: 0, medieval: 0, "early-modern": 0, modern: 0 });
  });

  it("never seats undated places and reports the shortfall honestly", () => {
    const pool = [
      facts({ qid: "Q1", sitelinks: 300 }),
      facts({ qid: "Q2", sitelinks: 200, inception: 900 }),
    ];
    const { chosen, undated, shortfall } = selectPlaces(pool, { eras: ERAS, seats, forced: [] });
    expect(chosen.map((c) => c.qid)).toEqual(["Q2"]);
    expect(undated.map((u) => u.qid)).toEqual(["Q1"]);
    expect(shortfall).toMatchObject({ ancient: 1, "early-modern": 1, modern: 1 });
  });

  it("a forced seat consumes its era seat and keeps its declared slug", () => {
    const pool = [
      facts({ qid: "Q9", sitelinks: 400, inception: 600, label: "Forced Town" }),
      facts({ qid: "Q2", sitelinks: 200, inception: 900 }),
    ];
    const { chosen } = selectPlaces(pool, {
      eras: ERAS,
      seats: { ancient: 0, medieval: 2, "early-modern": 0, modern: 0 },
      forced: [{ slug: "forced-town", qid: "Q9", why: "the door exists" }],
    });
    const forced = chosen.find((c) => c.qid === "Q9");
    expect(forced?.slug).toBe("forced-town");
    expect(chosen).toHaveLength(2);
  });

  it("refuses when a forced seat's facts are missing (fail-closed)", () => {
    expect(() =>
      selectPlaces([], {
        eras: ERAS,
        seats: { ancient: 0, medieval: 1, "early-modern": 0, modern: 0 },
        forced: [{ slug: "x", qid: "Q404", why: "w" }],
      }),
    ).toThrow(/Q404/);
  });

  it("refuses on slug collisions (two places cannot share a door)", () => {
    const pool = [
      facts({ qid: "Q1", sitelinks: 300, label: "Springfield", inception: 1820 }),
      facts({ qid: "Q2", sitelinks: 200, label: "Springfield", inception: 1830 }),
    ];
    expect(() =>
      selectPlaces(pool, {
        eras: ERAS,
        seats: { ancient: 0, medieval: 0, "early-modern": 0, modern: 2 },
        forced: [],
      }),
    ).toThrow(/slug/);
  });

  it("refuses forced seats that overfill their declared era's quota", () => {
    const pool = [
      facts({ qid: "Q1", sitelinks: 400, inception: 600, label: "Alpha" }),
      facts({ qid: "Q2", sitelinks: 300, inception: 700, label: "Beta" }),
    ];
    expect(() =>
      selectPlaces(pool, {
        eras: ERAS,
        seats: { ancient: 0, medieval: 1, "early-modern": 0, modern: 0 },
        forced: [
          { slug: "alpha", qid: "Q1", why: "w", era: "medieval" },
          { slug: "beta", qid: "Q2", why: "w", era: "medieval" },
        ],
      }),
    ).toThrow(/overfill/);
  });

  it("a forced seat may declare its era (an editorial override the audit sees)", () => {
    const pool = [
      facts({ qid: "Q16869", sitelinks: 250, inception: 330, label: "Constantinople" }),
    ];
    const { chosen, filled } = selectPlaces(pool, {
      eras: ERAS,
      seats: { ancient: 0, medieval: 1, "early-modern": 0, modern: 0 },
      forced: [
        {
          slug: "constantinople",
          qid: "Q16869",
          why: "the dream door",
          era: "medieval",
        },
      ],
    });
    expect(chosen[0]?.era).toBe("medieval");
    expect(filled).toMatchObject({ medieval: 1, ancient: 0 });
  });
});

describe("momentForPlace", () => {
  const base = { era: "medieval", inception: 100, dissolution: 1500 };

  it("peaks where people alive and active conflicts cluster (ties → earliest)", () => {
    const people = [
      { born: 1440, died: 1503 },
      { born: 1435, died: 1495 },
    ];
    const events: EventJoin[] = [
      { qid: "E1", name: "Siege", sitelinks: 80, kind: "conflict", start: 1453, end: 1453 },
    ];
    // weight at 1453: 2 alive + 2×1 conflict = 4 — beats 1495 (2 alive)
    const { moment, basis } = momentForPlace(base, people, events, ERAS);
    expect(moment).toBe(1453);
    expect(basis).toBe("joins-peak");
  });

  it("clamps to the era window and skips year 0", () => {
    const people = [{ born: -10, died: 10 }];
    const { moment } = momentForPlace(
      { era: "ancient", inception: undefined, dissolution: undefined },
      people,
      [],
      ERAS,
    );
    expect(moment).not.toBe(0);
    expect(moment).toBeGreaterThanOrEqual(-3400);
    expect(moment).toBeLessThanOrEqual(499);
  });

  it("falls back to the era start (post-inception) with an honest basis", () => {
    const { moment, basis } = momentForPlace(base, [], [], ERAS);
    expect(moment).toBe(500);
    expect(basis).toBe("era-start");
  });
});

describe("briefingProblems", () => {
  const place = (over: Partial<PlaceBriefingInput>): PlaceBriefingInput => ({
    qid: "Q1",
    label: "Place one",
    slug: "place-one",
    sitelinks: 100,
    era: "medieval",
    moment: 1200,
    momentBasis: "era-start",
    people: [],
    events: [],
    truncated: { people: 0, events: 0 },
    ...over,
  });
  const inputs = (
    places: PlaceBriefingInput[],
    seats: Record<string, number> = { medieval: places.length },
  ): BriefingInputs => ({
    format: BRIEFING_INPUTS_FORMAT,
    frozenAt: "2026-09-01T00:00:00Z",
    seats,
    forced: [],
    places,
  });

  it("accepts well-formed inputs with no problems", () => {
    expect(briefingProblems(inputs([place({})]), ERAS)).toEqual([]);
  });

  it("catches a lying format, unordered places, year-zero moments, and out-of-era moments", () => {
    expect(briefingProblems({ ...inputs([]), format: "nope" }, ERAS)).toHaveLength(1);
    expect(
      briefingProblems(inputs([place({ qid: "Q2" }), place({ qid: "Q1" })]), ERAS).some((p) =>
        p.includes("canonical order"),
      ),
    ).toBe(true);
    expect(
      briefingProblems(inputs([place({ moment: 0 })]), ERAS).some((p) => p.includes("Q1")),
    ).toBe(true);
    expect(
      briefingProblems(inputs([place({ moment: 1600 })]), ERAS).some((p) =>
        p.includes("outside its era"),
      ),
    ).toBe(true);
  });

  it("catches over-cap rows and truncated-count lies", () => {
    const many = Array.from({ length: 25 }, (_, i) => ({
      qid: `P${i}`,
      name: `P${i}`,
      sitelinks: 100 - i,
      relations: ["born" as const],
      domains: [],
    }));
    expect(briefingProblems(inputs([place({ people: many })]), ERAS)).not.toEqual([]);
    expect(
      briefingProblems(
        inputs([place({ people: many.slice(0, 10), truncated: { people: 5, events: 0 } })]),
        ERAS,
      ).some((p) => p.includes("truncation")),
    ).toBe(true);
  });

  it("catches an unknown domain and a place outside the era partition", () => {
    expect(
      briefingProblems(
        inputs([
          place({
            people: [
              { qid: "P1", name: "x", sitelinks: 5, relations: ["born"], domains: ["magic"] },
            ],
          }),
        ]),
        ERAS,
      ).some((p) => p.includes("domain")),
    ).toBe(true);
    expect(briefingProblems(inputs([place({ era: "zero" })]), ERAS)).not.toEqual([]);
  });

  it("refuses the four provable lies: empty file, duplicate slugs, joins-peak with no evidence, absent forced seats", () => {
    expect(briefingProblems(inputs([], SEAT_PLAN), ERAS).some((p) => p.includes("seat"))).toBe(
      true,
    );
    expect(
      briefingProblems(
        inputs([place({ slug: "twin" }), place({ qid: "Q2", slug: "twin" })]),
        ERAS,
      ).some((p) => p.includes("slug")),
    ).toBe(true);
    expect(
      briefingProblems(inputs([place({ momentBasis: "joins-peak" })]), ERAS).some((p) =>
        p.includes("joins-peak"),
      ),
    ).toBe(true);
    expect(
      briefingProblems(
        { ...inputs([place({})]), forced: [{ slug: "ghost", qid: "Q404", why: "w" }] },
        ERAS,
      ).some((p) => p.includes("forced")),
    ).toBe(true);
  });

  it("flags malformed person QIDs (era drift lives in the gap report, not here)", () => {
    expect(
      briefingProblems(
        inputs([
          place({
            people: [{ qid: "X1", name: "x", sitelinks: 5, relations: ["born"], domains: [] }],
          }),
        ]),
        ERAS,
      ).some((p) => p.includes("X1")),
    ).toBe(true);
  });

  it("refuses impossible dates, junk bases/relations/kinds, non-finite coords, lying counts", () => {
    const diedBeforeBorn = briefingProblems(
      inputs([
        place({
          people: [
            {
              qid: "Q5",
              name: "x",
              sitelinks: 5,
              born: 1500,
              died: 1400,
              relations: ["born"],
              domains: [],
            },
          ],
        }),
      ]),
      ERAS,
    );
    expect(diedBeforeBorn.some((p) => p.includes("before birth"))).toBe(true);
    expect(
      briefingProblems(
        inputs([
          place({
            events: [
              { qid: "Q6", name: "w", sitelinks: 9, kind: "conflict", start: 1454, end: 1453 },
            ],
          }),
        ]),
        ERAS,
      ).some((p) => p.includes("before start")),
    ).toBe(true);
    expect(
      briefingProblems(
        inputs([place({ momentBasis: "vibes" as unknown as "joins-peak" })]),
        ERAS,
      ).some((p) => p.includes("momentBasis")),
    ).toBe(true);
    expect(
      briefingProblems(
        inputs([
          place({
            people: [
              {
                qid: "Q7",
                name: "x",
                sitelinks: 5,
                relations: ["haunted" as unknown as "born"],
                domains: [],
              },
            ],
          }),
        ]),
        ERAS,
      ).some((p) => p.includes("unknown relation")),
    ).toBe(true);
    expect(
      briefingProblems(
        inputs([
          place({
            events: [
              { qid: "Q8", name: "w", sitelinks: 9, kind: "haunted" as unknown as "conflict" },
            ],
          }),
        ]),
        ERAS,
      ).some((p) => p.includes("unknown kind")),
    ).toBe(true);
    expect(
      briefingProblems(inputs([place({ lon: null as unknown as number })]), ERAS).some((p) =>
        p.includes("coords"),
      ),
    ).toBe(true);
    expect(
      briefingProblems(inputs([place({ sitelinks: -3 })]), ERAS).some((p) =>
        p.includes("sitelinks"),
      ),
    ).toBe(true);
  });
});

describe("gapReport", () => {
  it("measures section material per place and rolls up briefability", () => {
    const rich: PlaceBriefingInput = {
      qid: "Q1",
      label: "Rich",
      slug: "rich",
      sitelinks: 200,
      lon: 28.9,
      lat: 41,
      era: "medieval",
      moment: 1453,
      momentBasis: "joins-peak",
      people: Array.from({ length: 6 }, (_, i) => ({
        qid: `P${i}`,
        name: `P${i}`,
        sitelinks: 90,
        born: 1420,
        died: 1460,
        relations: ["born" as const],
        domains: ["rulers"],
      })),
      events: [
        { qid: "E1", name: "Siege", kind: "conflict", sitelinks: 80, start: 1453, end: 1453 },
        { qid: "E2", name: "Walls", kind: "structure", sitelinks: 70, start: 1448 },
        { qid: "E3", name: "Book", kind: "work", sitelinks: 60, start: 1450 },
      ],
      truncated: { people: 0, events: 0 },
    };
    const thin: PlaceBriefingInput = {
      ...rich,
      qid: "Q2",
      slug: "thin",
      label: "Thin",
      lon: undefined,
      lat: undefined,
      people: rich.people.slice(0, 2),
      events: [],
    };
    const report = gapReport(
      {
        format: BRIEFING_INPUTS_FORMAT,
        frozenAt: "x",
        seats: SEAT_PLAN,
        forced: [],
        places: [rich, thin],
      },
      ERAS,
    );
    expect(report.places).toBe(2);
    expect(report.withCoords).toBe(1);
    expect(report.briefable).toBe(1);
    expect(report.belowFloor.coords).toEqual(["thin"]);
    expect(report.belowFloor.people).toEqual(["thin"]);
    expect(report.belowFloor.conflicts).toEqual(["thin"]);
    const richRow = report.perPlace.find((r) => r.slug === "rich");
    expect(richRow?.deltaCandidates).toBeGreaterThanOrEqual(3);
    expect(richRow?.domains).toContain("rulers");
  });

  it("non-finite coords are dark, not counted as present", () => {
    const report = gapReport(
      {
        format: BRIEFING_INPUTS_FORMAT,
        frozenAt: "x",
        seats: SEAT_PLAN,
        forced: [],
        places: [
          {
            qid: "Q3",
            label: "Broken coords",
            slug: "broken-coords",
            sitelinks: 10,
            lon: null as unknown as number,
            lat: 41,
            era: "medieval",
            moment: 1200,
            momentBasis: "era-start",
            people: [],
            events: [],
            truncated: { people: 0, events: 0 },
          },
        ],
      },
      ERAS,
    );
    expect(report.withCoords).toBe(0);
    expect(report.belowFloor.coords).toEqual(["broken-coords"]);
  });
});

describe("acquireBriefingInputs", () => {
  const corpusRow = (qid: string, sitelinks: number, inception?: number): CorpusCandidate => ({
    qid,
    label: `Corpus ${qid}`,
    kind: "place",
    sitelinks,
    ...(inception !== undefined ? { startYear: inception } : {}),
  });

  const bindings = {
    facts: (qid: string, over: Record<string, unknown> = {}) => ({
      item: { value: `http://www.wikidata.org/entity/${qid}` },
      label: { value: `Place ${qid}` },
      sl: { value: "150" },
      enwiki: { value: `Place ${qid}` },
      coord: { value: "Point(13.4 52.5)" },
      inc: { value: "900" },
      ...over,
    }),
    person: (qid: string, place: string, over: Record<string, unknown> = {}) => ({
      item: { value: `http://www.wikidata.org/entity/${qid}` },
      label: { value: `Person ${qid}` },
      sl: { value: "120" },
      enwiki: { value: `Person ${qid}` },
      born: { value: "1440" },
      died: { value: "1500" },
      pl: { value: `http://www.wikidata.org/entity/${place}` },
      ...over,
    }),
    occupation: (qid: string, occ: string) => ({
      item: { value: `http://www.wikidata.org/entity/${qid}` },
      occ: { value: `http://www.wikidata.org/entity/${occ}` },
    }),
    event: (qid: string, place: string) => ({
      item: { value: `http://www.wikidata.org/entity/${qid}` },
      label: { value: `Event ${qid}` },
      sl: { value: "80" },
      enwiki: { value: `Event ${qid}` },
      start: { value: "1450" },
      end: { value: "1453" },
      pl: { value: `http://www.wikidata.org/entity/${place}` },
    }),
  };

  it("walks facts → joins → committed inputs end-to-end over a fake WDQS", async () => {
    const calls: string[] = [];
    const fetchWdqs: Fetcher = async (query) => {
      calls.push(query);
      if (query.includes("P625")) {
        return [
          bindings.facts("Q2", { inc: { value: "0900" } }),
          bindings.facts("Q3", { inc: { value: "1850" } }),
          bindings.facts("Q4", { inc: { value: "-0700" } }),
        ];
      }
      if (query.includes("P19")) {
        return [
          bindings.person("Q111", "Q2"),
          bindings.person("Q444", "Q4", { born: { value: "1350" }, died: { value: "1400" } }),
        ];
      }
      if (query.includes("P20")) return [bindings.person("Q222", "Q2")];
      if (query.includes("P937") || query.includes("P1071")) return [];
      if (query.includes("P106")) return [bindings.occupation("Q111", "Q116")];
      return [bindings.event("Q333", "Q2")];
    };
    const dir = mkdtempSync(join(tmpdir(), "places-"));
    const out = join(dir, "briefing-inputs.json");
    try {
      const inputs = await acquireBriefingInputs({
        outputPath: out,
        candidates: [corpusRow("Q2", 150), corpusRow("Q3", 140), corpusRow("Q4", 130)],
        forced: [],
        userAgent: "test-agent",
        seats: { ancient: 1, medieval: 1, "early-modern": 0, modern: 1 },
        fetchWdqs,
        now: "2026-09-01T00:00:00Z",
      });
      expect(calls[0]).toContain("P625");
      expect(inputs.places).toHaveLength(3);
      const medieval = inputs.places.find((p) => p.qid === "Q2");
      expect(medieval?.era).toBe("medieval");
      expect(medieval?.lon).toBe(13.4);
      expect(medieval?.lat).toBe(52.5);
      // Q4 is seated ancient (founded −700) but its evidence lives at 1350 —
      // the briefing follows the evidence, not the founding.
      const reassigned = inputs.places.find((p) => p.qid === "Q4");
      expect(reassigned?.era).toBe("medieval");
      expect(reassigned?.moment).toBe(1350);
      expect(reassigned?.momentBasis).toBe("joins-peak");
      expect(medieval?.people.map((p) => p.qid)).toEqual(["Q111", "Q222"]);
      expect(medieval?.people[0]?.relations).toEqual(["born"]);
      expect(medieval?.people[0]?.domains).toEqual(["rulers"]);
      expect(medieval?.events[0]?.kind).toBe("conflict");
      const written = (await Bun.file(out).json()) as BriefingInputs;
      expect(written.format).toBe(BRIEFING_INPUTS_FORMAT);
      expect(written.frozenAt).toBe("2026-09-01T00:00:00Z");
      expect(briefingProblems(written, ERAS)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses to write when a forced seat's facts never come back", async () => {
    const fetchWdqs: Fetcher = async (query) => (query.includes("P625") ? [] : []);
    const dir = mkdtempSync(join(tmpdir(), "places-"));
    const out = join(dir, "briefing-inputs.json");
    try {
      await expect(
        acquireBriefingInputs({
          outputPath: out,
          candidates: [corpusRow("Q2", 150)],
          forced: [{ slug: "constantinople", qid: "Q16869", why: "w" }],
          userAgent: "test-agent",
          seats: { ancient: 0, medieval: 1, "early-modern": 0, modern: 0 },
          fetchWdqs,
        }),
      ).rejects.toThrow(/Q16869/);
      expect(await Bun.file(out).exists()).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails at selection — before the joins walk — when seats cannot fill", async () => {
    let joinsQueried = false;
    const fetchWdqs: Fetcher = async (query) => {
      if (!query.includes("P625")) joinsQueried = true;
      return [bindings.facts("Q2", { inc: { value: "0900" } })];
    };
    const dir = mkdtempSync(join(tmpdir(), "places-"));
    const out = join(dir, "briefing-inputs.json");
    try {
      await expect(
        acquireBriefingInputs({
          outputPath: out,
          candidates: [corpusRow("Q2", 150)],
          forced: [],
          userAgent: "test-agent",
          seats: { ancient: 1, medieval: 1, "early-modern": 0, modern: 0 },
          fetchWdqs,
        }),
      ).rejects.toThrow(/shortfall/);
      expect(joinsQueried).toBe(false);
      expect(await Bun.file(out).exists()).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Curated walks (P4 ㉗): the fixture is editorial content; the compiler derives
// every step's display name from the published artifact its door resolves to
// (never the slug), and refuses any door this release does not publish (I3).
import { describe, expect, it } from "bun:test";
import type { EntityRecord, PlaceMomentSidebar } from "@palimpsest/contracts";
import { WalkIndexSchema } from "@palimpsest/contracts/schemas";
import { compileWalkIndex, WALK_FIXTURE_FORMAT, type WalkFixture } from "../src/compose/walks";

function testRecord(id: string, name: string): EntityRecord {
  return {
    id,
    name,
    kind: "person",
    summary: `${name} stands in for a published record.`,
    joins: [{ page: "year/1543", note: "named by the test dossier" }],
  };
}

const SIDEBAR: PlaceMomentSidebar = {
  place: { name: "Test Place", door: "test-place" },
  moment: { year: 1600, label: "1600" },
  lede: { text: "A gated lede.", subjects: [] },
  polityArc: [],
  rulers: [],
  wars: [],
  delta: { since: 1550, note: "compiled", entries: [] },
  constellation: { domains: [], people: [], links: [] },
  nearby: { note: "nearby", items: [] },
  elsewhere: { note: "elsewhere", items: [] },
};

const ATHENS: PlaceMomentSidebar = {
  ...SIDEBAR,
  place: { name: "Athens", door: "athens" },
  moment: { year: -429, label: "429 BC" },
};

const PUBLISHED = {
  records: [
    testRecord("henry-viii", "Henry VIII"),
    testRecord("nicolaus-copernicus", "Nicolaus Copernicus"),
  ],
  sidebars: [SIDEBAR, ATHENS],
  year: 1543,
};

function fixture(walk: Partial<WalkFixture["walks"][number]> = {}): WalkFixture {
  return {
    format: WALK_FIXTURE_FORMAT,
    frozenAt: "2026-09-19T00:00:00Z",
    walks: [
      {
        id: "test-walk",
        title: "A test trail",
        standfirst: "A walk through the test fixtures, honest and small.",
        steps: [
          { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
          {
            href: "/record/nicolaus-copernicus",
            line: "The astronomer follows, one book behind him.",
          },
          { href: "/year/1543", line: "The year itself takes the third step of this walk." },
          {
            href: "/place/test-place/1600",
            line: "And the place closes it, standing still through it all.",
          },
        ],
        ...walk,
      },
    ],
  };
}

describe("compileWalkIndex (㉗)", () => {
  it("derives every step's display name from the published artifact", () => {
    const index = compileWalkIndex(fixture(), PUBLISHED);
    expect(index.walks[0]?.steps.map((s) => s.name)).toEqual([
      "Henry VIII",
      "Nicolaus Copernicus",
      "1543",
      "Test Place, 1600",
    ]);
    expect(WalkIndexSchema.parse(index)).toEqual(index);
  });

  it("moves with a renamed record — the name is derived, not copied", () => {
    const renamed = {
      ...PUBLISHED,
      records: [testRecord("henry-viii", "Henry the Eighth"), PUBLISHED.records[1]!],
    };
    const index = compileWalkIndex(fixture(), renamed);
    expect(index.walks[0]?.steps[0]?.name).toBe("Henry the Eighth");
  });

  it("renders a BC place door's year the way the page does", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/place/athens/-429", line: "The city takes the third step of this short trail." },
        { href: "/year/1543", line: "And the year closes it, standing outside the city walls." },
      ],
    });
    const index = compileWalkIndex(f, PUBLISHED);
    expect(index.walks[0]?.steps.map((s) => s.name)).toEqual([
      "Henry VIII",
      "Nicolaus Copernicus",
      "Athens, 429 BC",
      "1543",
    ]);
  });

  it("refuses a record door this release does not publish, naming it", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        { href: "/record/not-published", line: "A stranger tries to join a published trail." },
        { href: "/year/1543", line: "The year itself takes the third step of this walk." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/not-published/);
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/does not publish/);
  });

  it("refuses a year door this release does not publish", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/year/1492", line: "A year nobody built a dossier for waits offstage." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/1492/);
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/does not publish/);
  });

  it("refuses a place door whose briefing this release does not publish", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        {
          href: "/place/test-place/1700",
          line: "The right place at the wrong moment cannot open.",
        },
        { href: "/year/1543", line: "The year itself takes the last step of this short walk." },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/test-place\/1700/);
  });

  it("refuses duplicate walk ids", () => {
    const f = fixture();
    f.walks.push({ ...f.walks[0]!, title: "A copy of the first trail" });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/duplicate walk id/);
  });

  it("refuses a walk that revisits the same door", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/record/henry-viii", line: "The king returns, which a trail must never do." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/revisits/);
  });

  it("refuses a walk shorter than four steps", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/year/1543", line: "The year itself takes the last step of this walk." },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/at least four steps/);
  });

  it("refuses a line that repeats the name even when it clears the word floor", () => {
    const published = {
      ...PUBLISHED,
      records: [PUBLISHED.records[0]!, testRecord("wayna-daga", "The Battle of Wayna Daga")],
    };
    const f = fixture({
      steps: [
        { href: "/record/wayna-daga", line: "The Battle of Wayna Daga" },
        { href: "/record/henry-viii", line: "The king follows, in a different order here." },
        { href: "/year/1543", line: "The year itself takes the third step of this walk." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, published)).toThrow(/repeats the name/);
  });

  it("refuses a one-word line — a bare label is not a hand-off (I1)", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "Henry VIII" },
        {
          href: "/record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/year/1543", line: "The year itself takes the third step of this walk." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/at least four words/);
  });

  it("refuses a standfirst that says nothing", () => {
    const f = fixture({ standfirst: "A trail." });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/standfirst/);
  });

  it("refuses a malformed step href instead of guessing its kind", () => {
    const f = fixture({
      steps: [
        { href: "/record/henry-viii", line: "The king opens the walk, as kings do in tests." },
        {
          href: "record/nicolaus-copernicus",
          line: "The astronomer follows, one book behind him.",
        },
        { href: "/year/1543", line: "The year itself takes the third step of this walk." },
        {
          href: "/place/test-place/1600",
          line: "And the place closes it, standing still through it all.",
        },
      ],
    });
    expect(() => compileWalkIndex(f, PUBLISHED)).toThrow(/malformed step/);
  });

  it("preserves the curated order of walks and refuses a foreign fixture format", () => {
    const f = fixture();
    f.walks.push({
      id: "second-walk",
      title: "A second trail",
      standfirst: "Another walk through the same small fixtures, honestly.",
      steps: [
        { href: "/record/nicolaus-copernicus", line: "The astronomer opens this second walk." },
        { href: "/record/henry-viii", line: "The king follows him here, in a different order." },
        { href: "/place/test-place/1600", line: "The place takes the third step of this walk." },
        { href: "/year/1543", line: "And the year closes the second trail as well." },
      ],
    });
    const index = compileWalkIndex(f, PUBLISHED);
    expect(index.walks.map((w) => w.id)).toEqual(["test-walk", "second-walk"]);
    expect(() => compileWalkIndex({ ...f, format: "something-else" }, PUBLISHED)).toThrow(
      /fixture format/,
    );
  });
});

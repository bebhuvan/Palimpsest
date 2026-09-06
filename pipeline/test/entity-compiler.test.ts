// Entity-record compiler (P1 ⑭): drafts + the committed editorial decisions
// file → EntityRecord artifacts, schema-parsed, fail-closed. I1 (no bare
// labels) and I3 (doors resolve inward) are enforced here and in publish
// verify; these tests pin both against the real dream fixtures.
import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import type { LensMapSnapshot, PlaceMomentSidebar, YearDossier } from "@palimpsest/contracts";
import { EntityRecordSchema } from "@palimpsest/contracts/schemas";
import {
  collectEntityDrafts,
  compileEntityRecords,
  DECISIONS_FORMAT,
  type EntityDecisionFile,
  mergePlacePeopleDrafts,
} from "../src/compose/entity";
import { loadGoldenChronicles } from "../src/fixtures";

const root = fileURLToPath(new URL("../..", import.meta.url));
const year = (await Bun.file(`${root}fixtures/dream/year-1543.json`).json()) as YearDossier;
const place = (await Bun.file(
  `${root}fixtures/dream/place-constantinople-1453.json`,
).json()) as PlaceMomentSidebar;
const lens = (await Bun.file(`${root}fixtures/dream/crisis-1349.json`).json()) as LensMapSnapshot;
const chronicle1543 = (await loadGoldenChronicles(`${root}fixtures/golden/chronicles`)).find(
  (c) => c.year === 1543,
)!;

const PAGES = {
  year: "year/1543",
  place: "place/constantinople/1453",
  lens: "lens/crisis/1349",
} as const;

const EDITORIAL = {
  format: DECISIONS_FORMAT,
  frozenAt: "2026-08-30T00:00:00Z",
  overrides: {
    "charles-v": {
      qid: "Q150813",
      resolvedVia: "label" as const,
      wikipediaTitle: "Charles V, Holy Roman Emperor",
    },
    constantinople: {
      qid: "Q106999",
      pleiadesId: "640044",
      resolvedVia: "p1584" as const,
      wikipediaTitle: "Constantinople",
    },
    "nicolaus-copernicus": { qid: "Q622", resolvedVia: "label" as const },
  },
};

function drafts() {
  return collectEntityDrafts(
    year,
    PAGES.year,
    place,
    PAGES.place,
    lens,
    PAGES.lens,
    chronicle1543,
    {
      "catherine-parr": { kind: "person" },
      "act-for-the-advancement-of-true-religion": { kind: "work" },
      "de-humani-corporis-fabrica": { kind: "work" },
      "de-revolutionibus": { kind: "work" },
      "the-grounde-of-artes": { kind: "work" },
      "fall-of-constantinople-1453": { name: "The Fall of Constantinople", kind: "event" },
      "fall-of-szekesfehervar": { name: "The Fall of Székesfehérvár", kind: "event" },
      "ottoman-capture-of-esztergom": { name: "The Ottoman capture of Esztergom", kind: "event" },
      "battle-of-wayna-daga": { name: "The Battle of Wayna Daga", kind: "conflict" },
      "battle-of-muros-bay": { name: "The Battle of Muros Bay", kind: "conflict" },
      "siege-of-nice": { name: "The Siege of Nice", kind: "conflict" },
      "siege-of-constantinople-1453": { name: "The Siege of Constantinople", kind: "conflict" },
      "ottoman-fleet-wintering-at-toulon": {
        name: "The Ottoman fleet wintering at Toulon",
        kind: "event",
      },
      "toulon-wintering": {
        name: "The Toulon wintering",
        kind: "event",
        note: "the fleet overwintered in French waters, 1543–44",
      },
      "hagia-sophia": {
        kind: "structure",
        note: "became the sultan's Great Mosque after the fall, 1453",
      },
      "rumeli-hisari": { name: "Rumeli Hisarı", kind: "structure" },
    },
  );
}

function records() {
  return compileEntityRecords(drafts(), EDITORIAL);
}

describe("compileEntityRecords", () => {
  it("compiles one record per door — 54 of them, exactly the universe", () => {
    const list = records();
    expect(list).toHaveLength(54);
    const doors = new Set(drafts().map((d) => d.door));
    expect(new Set(list.map((r) => r.id)).size).toBe(54);
    expect(new Set(list.map((r) => r.id))).toEqual(doors);
  });

  it("emits records the published schema accepts — all of them", () => {
    for (const record of records()) {
      expect(EntityRecordSchema.parse(record).id).toBe(record.id);
    }
  });

  it("joins identity: qid, pleiades bridge, and the demoted outbound row", () => {
    const constantinople = records().find((r) => r.id === "constantinople")!;
    expect(constantinople.identity?.qid).toBe("Q106999");
    expect(constantinople.identity?.pleiadesId).toBe("640044");
    expect(constantinople.outbound?.url).toBe("https://en.wikipedia.org/wiki/Constantinople");
  });

  it("ships unresolved identity as absence — and never an outbound row without it", () => {
    for (const record of records()) {
      if (!record.identity) expect(record.outbound).toBeUndefined();
    }
    const anonymous = records().find(
      (r) => !EDITORIAL.overrides[r.id as keyof typeof EDITORIAL.overrides],
    );
    expect(anonymous?.identity).toBeUndefined();
  });

  it("encodes the outbound Wikipedia title into the demoted row", () => {
    const charles = records().find((r) => r.id === "charles-v")!;
    expect(charles.outbound?.url).toContain("Charles_V,_Holy_Roman_Emperor");
  });

  it("is deterministic — same inputs, same bytes", () => {
    expect(JSON.stringify(records())).toBe(JSON.stringify(records()));
  });

  it("refuses an editorial entry whose qid is malformed (fail-closed)", () => {
    expect(() =>
      compileEntityRecords(drafts(), {
        ...EDITORIAL,
        overrides: { "charles-v": { qid: "not-a-qid", resolvedVia: "label" } },
      }),
    ).toThrow(/qid/i);
  });

  it("refuses decisions for doors no draft names (typos die at compile, not in review)", () => {
    expect(() =>
      compileEntityRecords(drafts(), {
        ...EDITORIAL,
        overrides: { ...EDITORIAL.overrides, "typo-do-slug": { kind: "event" } },
      }),
    ).toThrow(/typo-do-slug/);
  });

  it("jewel tier: a curated summary in the decisions file becomes the standing line", () => {
    const curated = "The city that sat astride two continents for a thousand years.";
    const list = compileEntityRecords(drafts(), {
      ...EDITORIAL,
      overrides: {
        ...EDITORIAL.overrides,
        constantinople: { ...EDITORIAL.overrides.constantinople, summary: curated },
      },
    });
    expect(list.find((r) => r.id === "constantinople")?.summary).toBe(curated);
  });

  it("jewel tier: without a curated summary the assembled dated join stands", () => {
    const withDraft = compileEntityRecords(drafts(), EDITORIAL);
    const bare = compileEntityRecords(drafts(), { ...EDITORIAL, overrides: {} });
    for (const record of withDraft) {
      expect(record.summary.length).toBeGreaterThan(0);
      const assembled = bare.find((r) => r.id === record.id)?.summary;
      if (assembled === undefined) throw new Error(`no bare record for ${record.id}`);
      expect(record.summary).toBe(assembled);
    }
  });

  it("jewel tier: a curated summary is schema-checked like any prose (fail-closed)", () => {
    expect(() =>
      compileEntityRecords(drafts(), {
        ...EDITORIAL,
        overrides: {
          ...EDITORIAL.overrides,
          constantinople: { ...EDITORIAL.overrides.constantinople, summary: "" },
        },
      }),
    ).toThrow();
  });
});

describe("mergePlacePeopleDrafts (ship pass door rules)", () => {
  const draft = (door: string, name = `Person of ${door}`) => ({
    door,
    name,
    kind: "person" as const,
    when: null,
    joins: [{ page: "place/toulon/1543", note: `${name}: worked here` }],
    summaryNote: `${name}: worked here`,
  });
  const decisions: EntityDecisionFile = {
    format: DECISIONS_FORMAT,
    frozenAt: "2026-09-06T00:00:00Z",
    overrides: {
      "francis-i": { qid: "Q13470", resolvedVia: "owner" },
    },
  };

  it("dream drafts win a door collision — one door, one record", () => {
    const merged = mergePlacePeopleDrafts({
      dream: [draft("francis-i", "Francis I")],
      briefing: [draft("francis-i", "Francis I (briefing form)")],
      doors: new Map([["Q13470", "francis-i"]]),
      decisions,
    });
    expect(merged).toHaveLength(1);
    expect(merged[0]?.summaryNote).toBe("Francis I: worked here");
  });

  it("refuses a door whose briefing qid differs from the record's resolved qid", () => {
    expect(() =>
      mergePlacePeopleDrafts({
        dream: [],
        briefing: [draft("francis-i")],
        doors: new Map([["Q999999", "francis-i"]]),
        decisions,
      }),
    ).toThrow(/claims Q999999.*resolves Q13470|resolves Q13470/s);
  });

  it("keeps a briefing draft when no dream draft claims the door", () => {
    const merged = mergePlacePeopleDrafts({
      dream: [draft("francis-i", "Francis I")],
      briefing: [draft("barbarossa", "Barbarossa")],
      doors: new Map([
        ["Q13470", "francis-i"],
        ["Q12554", "barbarossa"],
      ]),
      decisions,
    });
    expect(merged.map((d) => d.door).sort()).toEqual(["barbarossa", "francis-i"]);
  });
});

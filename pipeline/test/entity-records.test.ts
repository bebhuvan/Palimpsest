// Entity-record family (P1 ⑭, I4 family #3): the /record/<id> artifact. The
// schema is the structural contract; the I1 standing-line rule and the I3
// publish-graph completeness rule are gate/verify logic on top.
import { describe, expect, it } from "bun:test";
import { ENTITY_KINDS } from "@palimpsest/contracts";
import {
  EntityRecordSchema,
  ReleaseArtifactSchema,
  ReleaseManifestSchema,
} from "@palimpsest/contracts/schemas";

const validRecord = {
  id: "charles-v",
  name: "Charles V",
  kind: "person",
  when: "1500–1558",
  identity: { qid: "Q150813", resolvedVia: "label" },
  summary: "Holy Roman Emperor throughout the register's wars — Ottoman ally against France.",
  joins: [{ page: "year/1543", note: "Holy Roman Emperor 1543, at war with France" }],
  outbound: {
    label: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Charles_V,_Holy_Roman_Emperor",
  },
};

describe("EntityRecordSchema", () => {
  it("parses a record with identity, summary, joins, and a demoted outbound row", () => {
    const parsed = EntityRecordSchema.parse(validRecord);
    expect(parsed.id).toBe("charles-v");
    expect(parsed.identity?.qid).toBe("Q150813");
  });

  it("parses honestly without identity or outbound (unresolved is allowed, not hidden)", () => {
    const parsed = EntityRecordSchema.parse({
      id: "wayna-daga",
      name: "Wayna Daga",
      kind: "event",
      summary: "Battle north of Lake Tana, joined 1543.",
      joins: [{ page: "year/1543", note: "battle that killed Cristoção da Gama" }],
    });
    expect(parsed.identity).toBeUndefined();
    expect(parsed.outbound).toBeUndefined();
  });

  it("carries a Pleiades id on the identity when the item asserts P1584", () => {
    const parsed = EntityRecordSchema.parse({
      ...validRecord,
      identity: { qid: "Q106999", pleiadesId: "640044", resolvedVia: "p1584" },
    });
    expect(parsed.identity?.pleiadesId).toBe("640044");
  });

  it("refuses an unknown kind (closed set)", () => {
    expect(() => EntityRecordSchema.parse({ ...validRecord, kind: "mystery" })).toThrow();
  });

  it("refuses a record with no joins (a record no page names is not a record)", () => {
    expect(() => EntityRecordSchema.parse({ ...validRecord, joins: [] })).toThrow();
  });

  it("refuses a join whose page is not a published-page path", () => {
    expect(() =>
      EntityRecordSchema.parse({
        ...validRecord,
        joins: [{ page: "https://elsewhere.example", note: "x" }],
      }),
    ).toThrow();
  });

  it("refuses a bare label: summary is required (I1 at the schema's edge)", () => {
    expect(() => EntityRecordSchema.parse({ ...validRecord, summary: "" })).toThrow();
  });

  it("ENTITY_KINDS is the closed set both schema and code share", () => {
    expect(ENTITY_KINDS).toContain("person");
    expect(ENTITY_KINDS).toContain("polity");
    expect(() => EntityRecordSchema.parse({ ...validRecord, kind: "Person" })).toThrow();
  });
});

describe("Release artifacts gain the entity-record kind", () => {
  const artifact = {
    key: "entities/charles-v.json",
    kind: "entity-record",
    sha256: "a".repeat(64),
    bytes: 10,
  };

  it("accepts entities/<slug>.json as an entity-record artifact", () => {
    expect(ReleaseArtifactSchema.parse(artifact).kind).toBe("entity-record");
  });

  it("still refuses unknown kinds", () => {
    expect(() => ReleaseArtifactSchema.parse({ ...artifact, kind: "widget" })).toThrow();
  });

  it("keeps the manifest shape intact with mixed artifacts", () => {
    const manifest = ReleaseManifestSchema.parse({
      buildId: "b-20260830T000000Z-abcdef01",
      createdAt: "2026-08-30T00:00:00Z",
      artifacts: [
        { key: "year/1543.json", kind: "year-dossier", sha256: "b".repeat(64), bytes: 10 },
        artifact,
      ],
      sourceRevisions: [],
      scoreboard: { yearPages: 1, proseWords: 5, fusionRatePer100: null },
    });
    expect(manifest.artifacts).toHaveLength(2);
  });
});

import { describe, expect, test } from "bun:test";
import {
  DIMENSIONS,
  type Dossier,
  DossierSchema,
  dossierRecordIds,
  ParagraphSchema,
} from "../src/index";

const pin = {
  source: "wikipedia",
  key: "en:1543",
  revision: "1234567",
  retrieved: "2026-09-28",
  sha256: "a".repeat(64),
  licence: "CC-BY-SA-4.0",
} as const;

function paragraph(words: number, doors: { start: number; end: number; record: string }[] = []) {
  const text = `Copernicus ${"word ".repeat(words - 1).trim()}`;
  return { text, doors, origin: "generated" as const, evidence: ["e1"] };
}

function dossier(overrides: Partial<Dossier> = {}): unknown {
  return {
    unit: { kind: "year", year: 1543 },
    title: "1543",
    inView: [
      paragraph(500, [{ start: 0, end: 10, record: "nicolaus-copernicus" }]),
      paragraph(500),
      paragraph(500),
    ],
    flowedIn: [],
    chapters: [
      {
        dimension: "science",
        title: "Anatomies and heavens",
        paragraphs: [paragraph(500), paragraph(500)],
        figures: [],
      },
    ],
    born: [],
    died: [],
    echoes: [],
    curiosities: [],
    register: [
      {
        record: "andreas-vesalius",
        heading: "Andreas Vesalius",
        kind: "person",
        dimension: "medicine",
        notes: [paragraph(80, [{ start: 0, end: 10, record: "nicolaus-copernicus" }])],
      },
    ],
    disclosure: {
      writer: "model-a",
      audit: { auditor: "model-b", sentencesAudited: 40, fusedPer100: 0 },
      translatedFrom: [],
      generated: "2026-09-28",
      build: "b-20260928T000000Z-00000000",
      licences: [
        { source: "wikipedia", licence: "CC-BY-SA-4.0", attribution: "Wikipedia contributors" },
      ],
    },
    sources: [pin],
    ...overrides,
  };
}

describe("paragraph doors", () => {
  test("accept a door on its exact anchor", () => {
    const result = ParagraphSchema.safeParse(
      paragraph(5, [{ start: 0, end: 10, record: "nicolaus-copernicus" }]),
    );
    expect(result.success).toBe(true);
  });

  test("refuse doors that run past the text, overlap, or grab whitespace", () => {
    const text = "Copernicus met Rheticus";
    const make = (doors: { start: number; end: number; record: string }[]) =>
      ParagraphSchema.safeParse({ text, doors, origin: "assembled", evidence: [] }).success;
    expect(make([{ start: 15, end: 40, record: "rheticus" }])).toBe(false);
    expect(
      make([
        { start: 0, end: 10, record: "nicolaus-copernicus" },
        { start: 5, end: 14, record: "rheticus" },
      ]),
    ).toBe(false);
    expect(make([{ start: 0, end: 11, record: "nicolaus-copernicus" }])).toBe(false);
  });

  test("generated prose must cite evidence", () => {
    expect(ParagraphSchema.safeParse({ ...paragraph(5), evidence: [] }).success).toBe(false);
  });
});

describe("dossiers", () => {
  test("a well-formed year dossier parses", () => {
    expect(DossierSchema.safeParse(dossier()).success).toBe(true);
  });

  test("refuse prose below the unit's floor (I2)", () => {
    const thin = dossier({
      inView: [paragraph(50), paragraph(50), paragraph(50)] as Dossier["inView"],
    });
    expect(DossierSchema.safeParse(thin).success).toBe(false);
  });

  test("refuse a dimension told twice", () => {
    const chapter = {
      dimension: "science",
      title: "Twice",
      paragraphs: [paragraph(200)],
      figures: [],
    };
    const twice = dossier({ chapters: [chapter, chapter] as Dossier["chapters"] });
    expect(DossierSchema.safeParse(twice).success).toBe(false);
  });

  test("refuse a place-era dossier on an unknown band", () => {
    const unit = { kind: "place-era", place: "constantinople", band: "1450-1500" };
    expect(DossierSchema.safeParse(dossier({ unit } as Partial<Dossier>)).success).toBe(false);
    const valid = { ...unit, band: "1451-1500" };
    expect(DossierSchema.safeParse(dossier({ unit: valid } as Partial<Dossier>)).success).toBe(
      true,
    );
  });

  test("collect every record the page names, for inward-door closure (I3)", () => {
    const parsed = DossierSchema.parse(
      dossier({
        unit: { kind: "place-era", place: "constantinople", band: "1451-1500" },
      } as Partial<Dossier>),
    );
    expect([...dossierRecordIds(parsed)].sort()).toEqual([
      "andreas-vesalius",
      "constantinople",
      "nicolaus-copernicus",
    ]);
  });

  test("an unaudited preview says so rather than claiming an audit", () => {
    const base = dossier() as { disclosure: Record<string, unknown> };
    const preview = dossier({
      disclosure: { ...base.disclosure, audit: null },
    } as Partial<Dossier>);
    expect(DossierSchema.safeParse(preview).success).toBe(true);
    const missing = { ...base.disclosure };
    delete missing.audit;
    expect(
      DossierSchema.safeParse(dossier({ disclosure: missing } as Partial<Dossier>)).success,
    ).toBe(false);
  });

  test("accept a dossier as long as a dense year needs: no content ceilings", () => {
    const chapters = DIMENSIONS.map((dimension) => ({
      dimension,
      title: `On ${dimension}`,
      paragraphs: Array.from({ length: 20 }, () => paragraph(150)),
      figures: [],
    }));
    const register = Array.from({ length: 300 }, (_, index) => ({
      record: `entry-${index}`,
      heading: `Entry ${index}`,
      kind: "event",
      dimension: "war",
      notes: Array.from({ length: 6 }, () => paragraph(120)),
    }));
    const dense = dossier({
      inView: Array.from({ length: 12 }, () => paragraph(150)) as Dossier["inView"],
      chapters: chapters as Dossier["chapters"],
      register: register as Dossier["register"],
    });
    expect(DossierSchema.safeParse(dense).success).toBe(true);
  });

  test("refuse a record registered twice", () => {
    const entry = {
      record: "andreas-vesalius",
      heading: "Andreas Vesalius",
      kind: "person",
      dimension: "medicine",
      notes: [paragraph(80)],
    };
    const twice = dossier({ register: [entry, entry] as Dossier["register"] });
    expect(DossierSchema.safeParse(twice).success).toBe(false);
  });

  test("a large register cannot stand in for thin narrative", () => {
    const entries = Array.from({ length: 40 }, (_, index) => ({
      record: `person-${index}`,
      heading: `Person ${index}`,
      kind: "person",
      dimension: "society",
      notes: [paragraph(150)],
    }));
    const thinButBroad = dossier({
      inView: [paragraph(50), paragraph(50), paragraph(50)] as Dossier["inView"],
      register: entries as Dossier["register"],
    });
    expect(DossierSchema.safeParse(thinButBroad).success).toBe(false);
  });
});

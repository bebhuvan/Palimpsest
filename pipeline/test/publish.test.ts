// Publish core gate (I4 release, I6 fail-closed, §8 scoreboard): builds a
// release from a compiled dossier, writes the build tree atomically (latest.json
// last), and verifies a tree fail-closed — checksum drift, missing artifacts,
// and scoreboard lies must all die here.
import { describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type EntityRecord,
  LENSES,
  type PlaceMomentSidebar,
  type PointLayers,
} from "@palimpsest/contracts";
import { sha256Hex } from "@palimpsest/contracts/release";
import { ReleaseManifestSchema, ReleasePointerSchema } from "@palimpsest/contracts/schemas";
import { placeSearchEntry } from "../src/compose/search";
import { WALK_FIXTURE_FORMAT, type WalkFixture } from "../src/compose/walks";
import { compileYearDossier, type YearProsePack } from "../src/compose/year";
import type { GoldenChronicle } from "../src/fixtures";
import {
  buildRelease,
  countProseWords,
  verifyBuild,
  verifyReleaseTree,
  writeLatestPointer,
  writeReleaseFiles,
} from "../src/publish";

const PIN = {
  sourceId: "wikipedia",
  recordId: "1543",
  title: "Wikipedia: 1543",
  url: "https://en.wikipedia.org/wiki/1543",
  version: "1",
  checksumSha256: "c".repeat(64),
};

const CHRONICLE: GoldenChronicle = {
  chronicleId: "test-1543",
  year: 1543,
  revisionId: 1,
  revisionTimestamp: "2026-08-29T00:00:00Z",
  contentChecksum: PIN.checksumSha256,
  sourceRefs: [PIN],
  entries: [],
};

// A minimal pack that clears the compiler's gates. Word counts are chosen so the
// scoreboard assertion below is a hand count, not a re-run of the counter:
// lede 1 word, two throughlines 1+1, register text 1 + whyHere 4, place note 3.
const PACK: YearProsePack = {
  year: 1543,
  lede: { text: "X".repeat(200), subjects: [{ name: "Copernicus", door: "nicolaus-copernicus" }] },
  throughlines: [
    {
      id: "t1",
      lens: "knowledge-ideas",
      title: "Title one",
      text: "Y".repeat(150),
      cites: [{ name: "Copernicus", door: "nicolaus-copernicus" }],
    },
    {
      id: "t2",
      lens: "power-conflict",
      title: "Title two",
      text: "Z".repeat(150),
      cites: [{ name: "Copernicus", door: "nicolaus-copernicus" }],
    },
  ],
  register: [
    {
      door: "nicolaus-copernicus",
      title: "De revolutionibus",
      text: "W".repeat(60),
      whyHere: "Published in this year",
      lens: "knowledge-ideas",
      starred: true,
    },
  ],
  state: {
    rulers: [
      {
        name: "Henry VIII",
        title: "King",
        realm: "England",
        reign: [1509, 1547],
        door: "henry-viii",
      },
    ],
    wars: [],
  },
  born: [],
  died: [],
  places: [{ door: "mainz", name: "Mainz", note: "A note here" }],
};

// The place-briefing family (ship pass): the verify pass refuses a release
// that ships none, so the test builds carry one minimal, schema-valid sidebar.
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

const POINT_LAYERS: PointLayers = {
  format: "palimpsest-point-layers-v1",
  layers: LENSES.map((lens) => ({ lens, points: [] })),
};

// Who walked this ground (P4 ㉘): the briefing joins for the one test seat —
// one doored person, one doorless battle — compiled inside buildRelease.
const GROUND = {
  places: [
    {
      slug: "test-place",
      label: "Test Place",
      lon: 10,
      lat: 50,
      moment: 1600,
      era: "early-modern",
      people: [
        { qid: "Q1", name: "Henry VIII", born: 1491, died: 1547, relations: ["died"] as string[] },
      ],
      events: [{ qid: "Q999", name: "A Test Battle", kind: "conflict", start: 1599, end: 1601 }],
    },
  ],
};

// The curated walks fixture (P4 ㉗), minimal: four steps naming exactly the
// pages this test release publishes (the three test records, the year, the
// place briefing).
const WALKS: WalkFixture = {
  format: WALK_FIXTURE_FORMAT,
  frozenAt: "2026-08-29T00:00:00Z",
  walks: [
    {
      id: "test-trail",
      title: "A test trail",
      standfirst: "A walk through the release's own test doors, honestly.",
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
    },
  ],
};

async function buildTestRelease() {
  const dossier = compileYearDossier(PACK, CHRONICLE);
  return await buildRelease({
    dossier,
    records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
    sidebars: [SIDEBAR],
    pointLayers: POINT_LAYERS,
    walks: WALKS,
    ground: GROUND,
    places: [placeSearchEntry(SIDEBAR)],
    sourceRevisions: [PIN],
    createdAt: "2026-08-29T12:00:00.000Z",
    fusionRatePer100: null,
  });
}

/** The CLI's publish order: files, verify, then the pointer arms. */
async function publishTestTree(root: string, built: Awaited<ReturnType<typeof buildRelease>>) {
  await writeReleaseFiles(root, built);
  const report = await verifyBuild(root, built.manifest.buildId);
  await writeLatestPointer(root, built);
  return report;
}

function tmpRoot(): string {
  return mkdtempSync(join(tmpdir(), "palimpsest-publish-"));
}

describe("buildRelease", () => {
  it("produces a schema-valid manifest whose artifact checksum matches the dossier bytes", async () => {
    const built = await buildTestRelease();
    const manifest = ReleaseManifestSchema.parse(built.manifest);
    // year + 4 records + search + point layers + walk index + ground index + place briefing
    expect(manifest.artifacts).toHaveLength(10);
    const artifact = manifest.artifacts[0];
    if (!artifact) throw new Error("manifest must list its artifact");
    expect(artifact.key).toBe("year/1543.json");
    expect(artifact.kind).toBe("year-dossier");
    const dossierBytes = built.files.find(
      (f) => f.key === `builds/${manifest.buildId}/year/1543.json`,
    )?.bytes;
    if (!dossierBytes) throw new Error("release must carry the dossier artifact");
    expect(artifact.sha256).toBe(await sha256Hex(dossierBytes));
    expect(artifact.bytes).toBe(dossierBytes.length);
    expect(manifest.sourceRevisions).toEqual([PIN]);
  });

  it("derives the pointer honestly: releaseSha256 is the release bytes' digest", async () => {
    const built = await buildTestRelease();
    const pointer = ReleasePointerSchema.parse(
      JSON.parse(new TextDecoder().decode(built.pointer.bytes)),
    );
    const releaseBytes = built.files.find(
      (f) => f.key === `builds/${built.manifest.buildId}/release.json`,
    )?.bytes as Uint8Array;
    expect(pointer.buildId).toBe(built.manifest.buildId);
    expect(pointer.releaseSha256).toBe(await sha256Hex(releaseBytes));
  });

  it("is deterministic: same inputs, same bytes", async () => {
    const a = await buildTestRelease();
    const b = await buildTestRelease();
    expect(a.manifest.buildId).toBe(b.manifest.buildId);
    expect(new TextDecoder().decode(a.files[0]?.bytes)).toBe(
      new TextDecoder().decode(b.files[0]?.bytes),
    );
    expect(new TextDecoder().decode(a.pointer.bytes)).toBe(
      new TextDecoder().decode(b.pointer.bytes),
    );
  });

  it("moves the buildId when the prose moves", async () => {
    const a = await buildTestRelease();
    const dossierB = compileYearDossier(
      { ...PACK, places: [{ door: "mainz", name: "Mainz", note: "A different note" }] },
      CHRONICLE,
    );
    const b = await buildRelease({
      dossier: dossierB,
      records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
      sourceRevisions: [PIN],
      createdAt: "2026-08-29T12:00:00.000Z",
      fusionRatePer100: null,
    });
    expect(a.manifest.buildId).not.toBe(b.manifest.buildId);
  });

  it("counts prose words by hand: 1+1+1+1+4+3 = 11 for the synthetic dossier", async () => {
    const built = await buildTestRelease();
    expect(built.manifest.scoreboard.yearPages).toBe(1);
    expect(built.manifest.scoreboard.proseWords).toBe(11);
    expect(built.manifest.scoreboard.fusionRatePer100).toBeNull();
    const dossier = compileYearDossier(PACK, CHRONICLE);
    expect(countProseWords(dossier)).toBe(11);
  });
});

describe("write + verify (pointer arms only after the build proves itself)", () => {
  it("publishes in the CLI's order — files, verifyBuild, pointer last — and verifies green", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      const report = await publishTestTree(root, built);
      expect(report.manifest.buildId).toBe(built.manifest.buildId);
      const reread = await verifyReleaseTree(root);
      expect(reread.manifest.scoreboard.proseWords).toBe(11);
      const latest = JSON.parse(readFileSync(join(root, "latest.json"), "utf8"));
      expect(latest.buildId).toBe(built.manifest.buildId);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses a build whose scoreboard lies BEFORE the pointer is ever written", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.scoreboard.proseWords = 9999;
      const bytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, bytes);
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/scoreboard/i);
      expect(Bun.file(join(root, "latest.json")).exists()).resolves.toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("counts duplicated artifact entries as shipped pages, so dupes die on scoreboard drift", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.artifacts.push({ ...manifest.artifacts[0] });
      const bytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, bytes);
      // the pointer was never involved: verifyBuild rejects before arming
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/scoreboard/i);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws fail-closed when an artifact's bytes drift on disk", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await publishTestTree(root, built);
      const artifactPath = join(root, "builds", built.manifest.buildId, "year", "1543.json");
      writeFileSync(artifactPath, '{"year":1544}');
      await expect(verifyReleaseTree(root)).rejects.toThrow(/year\/1543\.json/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws when the release manifest drifts from the pointer checksum", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await publishTestTree(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      writeFileSync(releasePath, '{"tampered":true}');
      await expect(verifyReleaseTree(root)).rejects.toThrow(/drift|release\.json/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws when a listed artifact is missing from the tree", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await publishTestTree(root, built);
      const artifactPath = join(root, "builds", built.manifest.buildId, "year", "1543.json");
      rmSync(artifactPath);
      await expect(verifyReleaseTree(root)).rejects.toThrow(/missing|not found/i);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws when the scoreboard lies about the shipped prose", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await publishTestTree(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.scoreboard.proseWords = 9999;
      const bytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, bytes);
      // repair the pointer so ONLY the scoreboard is wrong
      const { sha256Hex } = await import("@palimpsest/contracts/release");
      writeFileSync(
        join(root, "latest.json"),
        JSON.stringify({ buildId: built.manifest.buildId, releaseSha256: await sha256Hex(bytes) }),
      );
      await expect(verifyReleaseTree(root)).rejects.toThrow(/scoreboard/i);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses to overwrite an existing buildId with different bytes", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await publishTestTree(root, built);
      // Same buildId, different release bytes — only a hash collision or a
      // tampered BuiltRelease can produce this, and the tree must refuse it.
      const forged = {
        manifest: built.manifest,
        files: [
          {
            key: `builds/${built.manifest.buildId}/release.json`,
            bytes: new TextEncoder().encode('{"forged":true}'),
          },
        ],
        pointer: built.pointer,
      };
      await expect(writeReleaseFiles(root, forged)).rejects.toThrow(/collision/);
      // the honest bytes must survive the refusal untouched
      const reread = await verifyReleaseTree(root);
      expect(reread.manifest.buildId).toBe(built.manifest.buildId);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---- Publish-graph completeness (I3, P1 ⑭): doors resolve inward -----------

const TEST_DOORS = ["henry-viii", "mainz", "nicolaus-copernicus", "test-place"];

// Human names, deliberately different from the slugs: a compiler that rendered
// ids would stay green everywhere else, and the walk test must not.
const RECORD_NAMES: Record<string, string> = {
  "henry-viii": "Henry VIII",
  mainz: "Mainz",
  "nicolaus-copernicus": "Nicolaus Copernicus",
  "test-place": "Test Place",
};

function testRecord(id: string, name = RECORD_NAMES[id] ?? id, qid?: string): EntityRecord {
  const record: EntityRecord = {
    id,
    name,
    kind: "person",
    summary: `${name} standing line`,
    joins: [{ page: "year/1543", note: `${name} dated join` }],
  };
  if (qid) record.identity = { qid, resolvedVia: "owner" };
  return record;
}

/** Identity for the doors the ground fixture's evidence rows resolve through. */
const TEST_QIDS: Record<string, string> = { "henry-viii": "Q1" };

async function buildTestReleaseWithRecords(
  records: EntityRecord[],
  sidebars?: PlaceMomentSidebar[],
) {
  const dossier = compileYearDossier(PACK, CHRONICLE);
  return await buildRelease({
    dossier,
    records,
    sidebars: sidebars ?? [SIDEBAR],
    pointLayers: POINT_LAYERS,
    walks: WALKS,
    ground: GROUND,
    places: [placeSearchEntry(SIDEBAR)],
    sourceRevisions: [PIN],
    createdAt: "2026-08-29T12:00:00.000Z",
    fusionRatePer100: null,
  });
}

describe("publish-graph completeness (I3)", () => {
  it("refuses to verify a release whose dossier names an unpublished record", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestReleaseWithRecords(
        TEST_DOORS.filter((d) => d !== "mainz").map((d) => testRecord(d)),
      );
      await writeReleaseFiles(root, built);
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /mainz.*not published|not published.*mainz/i,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies green when every named door resolves to a published record", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestReleaseWithRecords(
        TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
        [SIDEBAR],
      );
      await writeReleaseFiles(root, built);
      const report = await verifyBuild(root, built.manifest.buildId);
      const entityKeys = report.manifest.artifacts
        .filter((a) => a.kind === "entity-record")
        .map((a) => a.key);
      expect(entityKeys).toHaveLength(4);
      expect(entityKeys.every((k) => k.startsWith("entities/"))).toBe(true);
      // pointer flow still arms after the stricter verify
      await writeLatestPointer(root, built);
      expect((await verifyReleaseTree(root)).manifest.buildId).toBe(built.manifest.buildId);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses duplicate record ids at build time", async () => {
    await expect(
      buildTestReleaseWithRecords([testRecord("mainz"), testRecord("mainz", "Mainz again")]),
    ).rejects.toThrow(/duplicate/i);
  });
});

// ---- Search index (release family's derived artifact, P1 ⑮) ----------------

describe("search index artifact", () => {
  it("ships the derived index checksum-pinned, with one entry per shipped door", async () => {
    const built = await buildTestRelease();
    const artifact = built.manifest.artifacts.find((a) => a.key === "search/index.json");
    if (!artifact) throw new Error("release must ship search/index.json");
    expect(artifact.kind).toBe("search-index");
    const file = built.files.find(
      (f) => f.key === `builds/${built.manifest.buildId}/search/index.json`,
    );
    if (!file) throw new Error("release must carry the search index bytes");
    expect(artifact.sha256).toBe(await sha256Hex(file.bytes));
    expect(artifact.bytes).toBe(file.bytes.length);
    const index = JSON.parse(new TextDecoder().decode(file.bytes));
    const sections = index.entries.map((e: { section: string }) => e.section);
    expect(sections).toEqual(["record", "record", "record", "record", "year", "place"]);
    expect(index.entries.at(-1)).toEqual({
      href: "/place/test-place/1600",
      section: "place",
      title: "Test Place, 1600",
      detail: "A gated lede.",
    });
  });

  it("verifies fail-closed when the index names a record the release does not ship", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      // Forge a consistent tree: new index bytes, repaired artifact pin and
      // release.json. The forged entry sits in canonical order ("mainz" <
      // "never-published" < "nicolaus-copernicus") so ONLY the closure can
      // catch this, and it must.
      const indexPath = join(root, "builds", built.manifest.buildId, "search", "index.json");
      const index = JSON.parse(readFileSync(indexPath, "utf8"));
      index.entries.splice(2, 0, {
        href: "/record/never-published",
        section: "record",
        title: "Never Published",
        detail: "A door the release does not ship.",
      });
      const indexBytes = new TextEncoder().encode(JSON.stringify(index));
      writeFileSync(indexPath, indexBytes);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const artifact = manifest.artifacts.find(
        (a: { key: string }) => a.key === "search/index.json",
      );
      artifact.sha256 = await sha256Hex(indexBytes);
      artifact.bytes = indexBytes.length;
      const releaseBytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, releaseBytes);
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /does not publish: never-published/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the index names a year the release does not ship", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      // Canonical order is records then years then places, and "1066" < "1543":
      // splice before the shipped year so ONLY the year closure catches it.
      const indexPath = join(root, "builds", built.manifest.buildId, "search", "index.json");
      const index = JSON.parse(readFileSync(indexPath, "utf8"));
      index.entries.splice(4, 0, {
        href: "/year/1066",
        section: "year",
        title: "1066",
        detail: "A year page this release does not ship.",
      });
      const indexBytes = new TextEncoder().encode(JSON.stringify(index));
      writeFileSync(indexPath, indexBytes);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const artifact = manifest.artifacts.find(
        (a: { key: string }) => a.key === "search/index.json",
      );
      artifact.sha256 = await sha256Hex(indexBytes);
      artifact.bytes = indexBytes.length;
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /does not publish: 1066/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships no search index at all", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.artifacts = manifest.artifacts.filter(
        (a: { kind: string }) => a.kind !== "search-index",
      );
      const bytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, bytes);
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one search index — found 0/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships two search indexes", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const index = manifest.artifacts.find((a: { kind: string }) => a.kind === "search-index");
      manifest.artifacts.push({
        ...index,
        key: "search/index-copy.json",
        sha256: index.sha256,
      });
      const bytes = new TextEncoder().encode(JSON.stringify(manifest));
      writeFileSync(releasePath, bytes);
      // the duplicate's bytes must exist, or the missing-artifact check fires first
      writeFileSync(
        join(root, "builds", built.manifest.buildId, "search", "index-copy.json"),
        readFileSync(join(root, "builds", built.manifest.buildId, "search", "index.json")),
      );
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one search index — found 2/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("carries place inputs into the index and their hrefs agree with the section", async () => {
    const dossier = compileYearDossier(PACK, CHRONICLE);
    const built = await buildRelease({
      dossier,
      records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
      places: [
        { href: "/place/constantinople/1453", title: "Constantinople, 1453", detail: "The lede." },
      ],
      sourceRevisions: [PIN],
      createdAt: "2026-08-29T12:00:00.000Z",
      fusionRatePer100: null,
    });
    const file = built.files.find(
      (f) => f.key === `builds/${built.manifest.buildId}/search/index.json`,
    );
    if (!file) throw new Error("release must carry the search index bytes");
    const index = JSON.parse(new TextDecoder().decode(file.bytes));
    expect(index.entries.at(-1)).toEqual({
      href: "/place/constantinople/1453",
      section: "place",
      title: "Constantinople, 1453",
      detail: "The lede.",
    });
  });

  it("verifies fail-closed when the index names a place the release does not ship", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      // Places sort after years; "Never Shipped" < "Test Place", so the forged
      // entry sits in canonical order and ONLY the place closure can catch it.
      const indexPath = join(root, "builds", built.manifest.buildId, "search", "index.json");
      const index = JSON.parse(readFileSync(indexPath, "utf8"));
      index.entries.splice(5, 0, {
        href: "/place/never-shipped/1600",
        section: "place",
        title: "Never Shipped, 1600",
        detail: "A briefing the release does not ship.",
      });
      const indexBytes = new TextEncoder().encode(JSON.stringify(index));
      writeFileSync(indexPath, indexBytes);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const artifact = manifest.artifacts.find(
        (a: { key: string }) => a.key === "search/index.json",
      );
      artifact.sha256 = await sha256Hex(indexBytes);
      artifact.bytes = indexBytes.length;
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /does not publish: never-shipped\/1600/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the index falls out of canonical order", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const indexPath = join(root, "builds", built.manifest.buildId, "search", "index.json");
      const index = JSON.parse(readFileSync(indexPath, "utf8"));
      index.entries.reverse();
      const indexBytes = new TextEncoder().encode(JSON.stringify(index));
      writeFileSync(indexPath, indexBytes);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const artifact = manifest.artifacts.find(
        (a: { key: string }) => a.key === "search/index.json",
      );
      artifact.sha256 = await sha256Hex(indexBytes);
      artifact.bytes = indexBytes.length;
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/canonical order/i);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("point-layers artifact gates (㉓)", () => {
  const FRAME_POINT = {
    name: "Vienna",
    slug: "vienna",
    lon: 16.37,
    lat: 48.2,
    lenses: ["power-conflict" as const],
    people: 3,
    conflicts: 1,
    works: 0,
  };

  function buildWithLayers(pointLayers: typeof POINT_LAYERS) {
    return buildRelease({
      dossier: compileYearDossier(PACK, CHRONICLE),
      records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
      sidebars: [SIDEBAR],
      pointLayers,
      walks: WALKS,
      ground: GROUND,
      places: [placeSearchEntry(SIDEBAR)],
      sourceRevisions: [PIN],
      createdAt: "2026-08-29T12:00:00.000Z",
      fusionRatePer100: null,
    });
  }

  it("refuses a release shipping two point-layers artifacts", async () => {
    const root = tmpRoot();
    try {
      const built = await buildWithLayers(POINT_LAYERS);
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const layers = manifest.artifacts.find((a: { kind: string }) => a.kind === "point-layers");
      manifest.artifacts.push({ ...layers });
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one point-layers/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses duplicate place slugs inside one lens layer", async () => {
    const root = tmpRoot();
    try {
      const built = await buildWithLayers({
        format: "palimpsest-point-layers-v1",
        layers: [{ lens: "power-conflict", points: [FRAME_POINT, { ...FRAME_POINT, lon: 16.4 }] }],
      });
      await writeReleaseFiles(root, built);
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /duplicate place slugs/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses a point outside the published map frame", async () => {
    const root = tmpRoot();
    try {
      // The map frame is schema-bounded too; verifyBuild re-checks it after
      // the parse, so the forged point dies at its artifact either way.
      const built = await buildWithLayers({
        format: "palimpsest-point-layers-v1",
        layers: [{ lens: "power-conflict", points: [{ ...FRAME_POINT, lat: 89 }] }],
      });
      await writeReleaseFiles(root, built);
      // The refusal is the schema frame bound itself: lat 89 against max 88.
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /"too_big"[\s\S]*"lat"[\s\S]*88/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("walk index artifact gates (㉗)", () => {
  /** Forge one walk artifact: new bytes, repaired pin, rewritten release.json. */
  async function forgeWalks(
    root: string,
    built: Awaited<ReturnType<typeof buildRelease>>,
    mutate: (index: { walks: Array<{ id: string; steps: Array<{ href: string }> }> }) => void,
  ) {
    const path = join(root, "builds", built.manifest.buildId, "walks", "index.json");
    const index = JSON.parse(readFileSync(path, "utf8"));
    mutate(index);
    const bytes = new TextEncoder().encode(JSON.stringify(index));
    writeFileSync(path, bytes);
    const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
    const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
    const artifact = manifest.artifacts.find((a: { key: string }) => a.key === "walks/index.json");
    artifact.sha256 = await sha256Hex(bytes);
    artifact.bytes = bytes.length;
    writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
  }

  it("ships the compiled walks checksum-pinned, with names derived from the release", async () => {
    const built = await buildTestRelease();
    const artifact = built.manifest.artifacts.find((a) => a.key === "walks/index.json");
    if (!artifact) throw new Error("release must ship walks/index.json");
    expect(artifact.kind).toBe("walk-index");
    const file = built.files.find(
      (f) => f.key === `builds/${built.manifest.buildId}/walks/index.json`,
    );
    if (!file) throw new Error("release must carry the walk index bytes");
    expect(artifact.sha256).toBe(await sha256Hex(file.bytes));
    expect(artifact.bytes).toBe(file.bytes.length);
    const index = JSON.parse(new TextDecoder().decode(file.bytes));
    // Names come from the published records, never from the slugs.
    expect(index.walks[0].steps.map((s: { name: string }) => s.name)).toEqual([
      "Henry VIII",
      "Nicolaus Copernicus",
      "1543",
      "Test Place, 1600",
    ]);
  });

  it("verifies fail-closed when a walk names a record the release does not ship", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeWalks(root, built, (index) => {
        index.walks[0]!.steps[1]!.href = "/record/never-published";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/never-published/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a walk names a briefing the release does not ship", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeWalks(root, built, (index) => {
        index.walks[0]!.steps[3]!.href = "/place/test-place/1700";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /unpublished briefing test-place\/1700/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a walk revisits a door", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeWalks(root, built, (index) => {
        index.walks[0]!.steps[2]!.href = "/record/henry-viii";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/revisits/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a walk id appears twice", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeWalks(root, built, (index) => {
        index.walks.push({ ...index.walks[0]! });
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /lists walk test-trail more than once/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships two walk indexes", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const index = manifest.artifacts.find((a: { kind: string }) => a.kind === "walk-index");
      manifest.artifacts.push({ ...index, key: "walks/index-copy.json" });
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      // the duplicate's bytes must exist, or the missing-artifact check fires first
      writeFileSync(
        join(root, "builds", built.manifest.buildId, "walks", "index-copy.json"),
        readFileSync(join(root, "builds", built.manifest.buildId, "walks", "index.json")),
      );
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one walk index — found 2/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships no walk index at all", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.artifacts = manifest.artifacts.filter(
        (a: { kind: string }) => a.kind !== "walk-index",
      );
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one walk index — found 0/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses at build time to compile a walk naming an unpublished door", async () => {
    await expect(
      buildRelease({
        dossier: compileYearDossier(PACK, CHRONICLE),
        records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
        sidebars: [SIDEBAR],
        walks: {
          ...WALKS,
          walks: [
            {
              ...WALKS.walks[0]!,
              steps: [
                {
                  href: "/record/henry-viii",
                  line: "The king opens the walk, as kings do in tests.",
                },
                { href: "/record/absent", line: "A stranger nobody published tries to join." },
                { href: "/year/1543", line: "The year itself takes the third step of this walk." },
                {
                  href: "/place/test-place/1600",
                  line: "And the place closes it, standing still through it all.",
                },
              ],
            },
          ],
        },
        sourceRevisions: [PIN],
        createdAt: "2026-08-29T12:00:00.000Z",
        fusionRatePer100: null,
      }),
    ).rejects.toThrow(/absent/);
  });
});

describe("ground index artifact gates (㉘)", () => {
  interface ForgedGround {
    seats: Array<{
      slug: string;
      name: string;
      lon: number;
      lat: number;
      moment: number;
      era: string;
      door: string;
      href: string;
      evidence: Array<{ kind: string; name: string; line: string; year?: number; door?: string }>;
    }>;
  }

  /** Forge the ground artifact: new bytes, repaired pin, rewritten release.json. */
  async function forgeGround(
    root: string,
    built: Awaited<ReturnType<typeof buildRelease>>,
    mutate: (index: ForgedGround) => void,
  ) {
    const path = join(root, "builds", built.manifest.buildId, "ground", "index.json");
    const index = JSON.parse(readFileSync(path, "utf8")) as ForgedGround;
    mutate(index);
    const bytes = new TextEncoder().encode(JSON.stringify(index));
    writeFileSync(path, bytes);
    const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
    const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
    const artifact = manifest.artifacts.find((a: { key: string }) => a.key === "ground/index.json");
    artifact.sha256 = await sha256Hex(bytes);
    artifact.bytes = bytes.length;
    writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
  }

  it("ships the compiled ground index checksum-pinned, with doored people and doorless evidence", async () => {
    const built = await buildTestRelease();
    const artifact = built.manifest.artifacts.find((a) => a.key === "ground/index.json");
    if (!artifact) throw new Error("release must ship ground/index.json");
    expect(artifact.kind).toBe("ground-index");
    const file = built.files.find(
      (f) => f.key === `builds/${built.manifest.buildId}/ground/index.json`,
    );
    if (!file) throw new Error("release must carry the ground index bytes");
    expect(artifact.sha256).toBe(await sha256Hex(file.bytes));
    expect(artifact.bytes).toBe(file.bytes.length);
    const index = JSON.parse(new TextDecoder().decode(file.bytes));
    expect(index.seats[0].href).toBe("/place/test-place/1600");
    expect(index.seats[0].evidence[0]).toEqual({
      kind: "person",
      name: "Henry VIII",
      line: "1491–1547, died here per the pinned joins.",
      year: 1491,
      door: "henry-viii",
    });
    expect(index.seats[0].evidence[1]).toEqual({
      kind: "conflict",
      name: "A Test Battle",
      line: "A Test Battle is pinned to this ground, dated 1599–1601 per the pinned joins.",
      year: 1599,
    });
  });

  it("verifies fail-closed when a ground row names an unpublished record", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.evidence[0]!.door = "never-published";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/never-published/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a seat's href is not its published page", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.href = "/record/test-place";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /not its published page/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a seat appears twice", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats.push({ ...index.seats[0]! });
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/more than once/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a seat's door is not its own slug", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.slug = "ghost-place";
        index.seats[0]!.href = "/record/ghost-place";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /not the seat's own record id/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a seat's moment is year 0", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.moment = 0;
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/year 0/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a row carries year 0", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.evidence[0]!.year = 0;
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/carries year 0/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when a row's line is below the I1 floor", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      await forgeGround(root, built, (index) => {
        index.seats[0]!.evidence[1]!.line = "A bare label";
      });
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(/I1 floor/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships two ground indexes", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      const index = manifest.artifacts.find((a: { kind: string }) => a.kind === "ground-index");
      manifest.artifacts.push({ ...index, key: "ground/index-copy.json" });
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      writeFileSync(
        join(root, "builds", built.manifest.buildId, "ground", "index-copy.json"),
        readFileSync(join(root, "builds", built.manifest.buildId, "ground", "index.json")),
      );
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one ground index — found 2/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("verifies fail-closed when the release ships no ground index at all", async () => {
    const root = tmpRoot();
    try {
      const built = await buildTestRelease();
      await writeReleaseFiles(root, built);
      const releasePath = join(root, "builds", built.manifest.buildId, "release.json");
      const manifest = JSON.parse(readFileSync(releasePath, "utf8"));
      manifest.artifacts = manifest.artifacts.filter(
        (a: { kind: string }) => a.kind !== "ground-index",
      );
      writeFileSync(releasePath, new TextEncoder().encode(JSON.stringify(manifest)));
      await expect(verifyBuild(root, built.manifest.buildId)).rejects.toThrow(
        /exactly one ground index — found 0/,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses at build time a seat whose record this release does not publish", async () => {
    await expect(
      buildRelease({
        dossier: compileYearDossier(PACK, CHRONICLE),
        records: TEST_DOORS.map((d) => testRecord(d, RECORD_NAMES[d]!, TEST_QIDS[d])),
        sidebars: [SIDEBAR],
        walks: WALKS,
        ground: {
          places: [
            {
              slug: "absent",
              label: "Absent",
              lon: 0,
              lat: 0,
              moment: 1600,
              era: "early-modern",
              people: [],
              events: [],
            },
          ],
        },
        sourceRevisions: [PIN],
        createdAt: "2026-08-29T12:00:00.000Z",
        fusionRatePer100: null,
      }),
    ).rejects.toThrow(/absent/);
  });
});

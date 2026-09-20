// Publish (BUILD_PLAN §4 publish/, P0b ⑨): builds/<id>/ trees, an atomic
// latest.json pointer, fail-closed verification, and the §8 scoreboard. The
// release is the compiler's output — same path the fixture differential proves —
// so what ships is what the golden chronicle + approved editorial pack compile to.
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  EntityRecord,
  GroundIndex,
  PlaceMomentSidebar,
  PointLayers,
  ReleaseManifest,
  ReleasePointer,
  SearchIndex,
  WalkIndex,
  YearDossier,
} from "@palimpsest/contracts";
import { sha256Hex, verifyBytes } from "@palimpsest/contracts/release";
import {
  EntityRecordSchema,
  GroundIndexSchema,
  PlaceMomentSidebarSchema,
  PointLayersSchema,
  ReleaseManifestSchema,
  ReleasePointerSchema,
  SearchIndexSchema,
  WalkIndexSchema,
  YearDossierSchema,
} from "@palimpsest/contracts/schemas";
import { doorsOf } from "./compose/entity";
import { compileGroundIndex, GROUND_LINE_FLOOR, type GroundInput } from "./compose/ground";
import { buildSearchIndex, compareSearchEntries, type PlaceSearchInput } from "./compose/search";
import { compileWalkIndex, type WalkFixture } from "./compose/walks";

export type SourcePin = ReleaseManifest["sourceRevisions"][number];

export interface ReleaseBuildInput {
  dossier: YearDossier;
  /** The entities family: one record per door the release names (I3). */
  records: EntityRecord[];
  /** The statically served place pages, as search inputs (P1 ⑮). */
  places?: PlaceSearchInput[];
  /** The place-briefing family: compiled sidebars (ship pass). */
  sidebars?: PlaceMomentSidebar[];
  /** Entity point layers per lens (P3 ㉓): derived from the briefing inputs. */
  pointLayers?: PointLayers;
  /** The curated walks fixture (P4 ㉗): compiled inside the builder, so every
   * step door is structurally one this release publishes (I3). */
  walks?: WalkFixture;
  /** The briefing joins (P4 ㉘): compiled inside the builder into the ground
   * index, so every named row opens a page this release publishes (I3). */
  ground?: GroundInput;
  sourceRevisions: SourcePin[];
  createdAt: string;
  /** Sampled fusion rate of SHIPPED model prose; null — this release ships none. */
  fusionRatePer100: number | null;
}

export interface ReleaseFile {
  key: string;
  bytes: Uint8Array;
}

export interface BuiltRelease {
  manifest: ReleaseManifest;
  /** Artifacts + manifest, in write order; latest.json is the pointer, last. */
  files: ReleaseFile[];
  pointer: ReleaseFile & { key: "latest.json" };
}

/**
 * §8 scoreboard, honest subset: the prose a reader reads (lede, throughline
 * bodies, register text + why-here, thread and plague notes) as whitespace
 * tokens. Titles, dates, places, and state rows are headings/data, not prose.
 */
export function countProseWords(dossier: YearDossier): number {
  const words = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;
  let total = words(dossier.lede.text);
  for (const t of dossier.throughlines) total += words(t.text);
  for (const r of dossier.register) total += words(r.text) + words(r.whyHere);
  for (const p of dossier.state.plagues ?? []) total += words(p.note);
  const threads = [dossier.threads.born ?? [], dossier.threads.died ?? [], dossier.threads.places];
  for (const list of threads) {
    for (const item of list) total += words(item.note ?? "");
  }
  return total;
}

function compactUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`createdAt is not an ISO instant: ${iso}`);
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

/**
 * Build the release: deterministic bytes, buildId derived from the body
 * (b-<compactUTC>-<bodySha8>), manifest schema-parsed before anything is written.
 */
export async function buildRelease(input: ReleaseBuildInput): Promise<BuiltRelease> {
  const recordIds = input.records.map((r) => r.id);
  if (new Set(recordIds).size !== recordIds.length) {
    const dupes = recordIds.filter((id, i) => recordIds.indexOf(id) !== i);
    throw new Error(`duplicate entity record ids: ${[...new Set(dupes)].join(", ")}`);
  }
  const dossierBytes = new TextEncoder().encode(JSON.stringify(input.dossier));
  const recordBytesList = [...input.records]
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((record) => ({
      record,
      bytes: new TextEncoder().encode(JSON.stringify(record)),
    }));
  const searchIndex = buildSearchIndex(input.dossier, input.records, input.places ?? []);
  const searchBytes = new TextEncoder().encode(JSON.stringify(searchIndex));
  const pointLayersBytes = input.pointLayers
    ? new TextEncoder().encode(JSON.stringify(input.pointLayers))
    : null;
  const pointLayerFiles = pointLayersBytes
    ? [
        {
          key: "points/layers.json",
          bytes: pointLayersBytes,
        },
      ]
    : [];
  const walkIndex: WalkIndex | null = input.walks
    ? compileWalkIndex(input.walks, {
        records: input.records,
        sidebars: input.sidebars ?? [],
        year: input.dossier.year,
      })
    : null;
  const walkBytes = walkIndex ? new TextEncoder().encode(JSON.stringify(walkIndex)) : null;
  const groundDoorByQid = input.ground ? doorsOf(input.records) : null;
  const groundIndex: GroundIndex | null =
    input.ground && groundDoorByQid
      ? compileGroundIndex(input.ground, {
          doorOf: (qid) => groundDoorByQid.get(qid),
          briefings: new Map(
            (input.sidebars ?? []).map((sidebar) => [sidebar.place.door, sidebar.moment.year]),
          ),
          recordIds: new Set(recordIds),
        })
      : null;
  const groundBytes = groundIndex ? new TextEncoder().encode(JSON.stringify(groundIndex)) : null;
  const sidebarBytesList = [...(input.sidebars ?? [])]
    .sort((a, b) => (a.place.door < b.place.door ? -1 : a.place.door > b.place.door ? 1 : 0))
    .map((sidebar) => ({
      sidebar,
      bytes: new TextEncoder().encode(JSON.stringify(sidebar)),
    }));
  const artifacts = [
    {
      key: `year/${input.dossier.year}.json`,
      kind: "year-dossier" as const,
      sha256: await sha256Hex(dossierBytes),
      bytes: dossierBytes.length,
    },
    ...(await Promise.all(
      recordBytesList.map(async ({ record, bytes }) => ({
        key: `entities/${record.id}.json`,
        kind: "entity-record" as const,
        sha256: await sha256Hex(bytes),
        bytes: bytes.length,
      })),
    )),
    {
      key: "search/index.json",
      kind: "search-index" as const,
      sha256: await sha256Hex(searchBytes),
      bytes: searchBytes.length,
    },
    ...(pointLayersBytes
      ? [
          {
            key: "points/layers.json",
            kind: "point-layers" as const,
            sha256: await sha256Hex(pointLayersBytes),
            bytes: pointLayersBytes.length,
          },
        ]
      : []),
    ...(walkBytes
      ? [
          {
            key: "walks/index.json",
            kind: "walk-index" as const,
            sha256: await sha256Hex(walkBytes),
            bytes: walkBytes.length,
          },
        ]
      : []),
    ...(groundBytes
      ? [
          {
            key: "ground/index.json",
            kind: "ground-index" as const,
            sha256: await sha256Hex(groundBytes),
            bytes: groundBytes.length,
          },
        ]
      : []),
    ...(await Promise.all(
      sidebarBytesList.map(async ({ sidebar, bytes }) => ({
        key: `places/${sidebar.place.door}/${sidebar.moment.year}.json`,
        kind: "place-briefing" as const,
        sha256: await sha256Hex(bytes),
        bytes: bytes.length,
      })),
    )),
  ];
  const body = {
    artifacts,
    sourceRevisions: input.sourceRevisions,
    scoreboard: {
      yearPages: 1,
      proseWords: countProseWords(input.dossier),
      fusionRatePer100: input.fusionRatePer100,
    },
  };
  const bodySha = await sha256Hex(new TextEncoder().encode(JSON.stringify(body)));
  const buildId = `b-${compactUtc(input.createdAt)}-${bodySha.slice(0, 8)}`;
  const manifest = ReleaseManifestSchema.parse({ ...body, buildId, createdAt: input.createdAt });
  const releaseBytes = new TextEncoder().encode(JSON.stringify(manifest));

  const files: ReleaseFile[] = [
    { key: `builds/${buildId}/${artifacts[0]?.key}`, bytes: dossierBytes },
    ...recordBytesList.map(({ record, bytes }) => ({
      key: `builds/${buildId}/entities/${record.id}.json`,
      bytes,
    })),
    { key: `builds/${buildId}/search/index.json`, bytes: searchBytes },
    ...pointLayerFiles.map((f) => ({ key: `builds/${buildId}/${f.key}`, bytes: f.bytes })),
    ...(walkBytes ? [{ key: `builds/${buildId}/walks/index.json`, bytes: walkBytes }] : []),
    ...(groundBytes ? [{ key: `builds/${buildId}/ground/index.json`, bytes: groundBytes }] : []),
    ...sidebarBytesList.map(({ sidebar, bytes }) => ({
      key: `builds/${buildId}/places/${sidebar.place.door}/${sidebar.moment.year}.json`,
      bytes,
    })),
    { key: `builds/${buildId}/release.json`, bytes: releaseBytes },
  ];
  const pointer: ReleasePointer = {
    buildId,
    releaseSha256: await sha256Hex(releaseBytes),
  };
  return {
    manifest,
    files,
    pointer: { key: "latest.json", bytes: new TextEncoder().encode(JSON.stringify(pointer)) },
  };
}

async function writeFileAtomic(path: string, bytes: Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, bytes);
  await rename(tmp, path);
}

/**
 * Write one build's files (artifacts + manifest) under builds/<id>/. The root
 * mirrors the R2 bucket, so keys here are object keys there. The pointer is
 * written separately — after verification passes (see writeLatestPointer) — so
 * a build that cannot prove itself never becomes "latest".
 */
export async function writeReleaseFiles(root: string, built: BuiltRelease): Promise<void> {
  for (const file of built.files) {
    const path = join(root, file.key);
    if (await Bun.file(path).exists()) {
      const existing = new Uint8Array(await Bun.file(path).arrayBuffer());
      if (existing.length !== file.bytes.length || existing.some((b, i) => b !== file.bytes[i])) {
        throw new Error(
          `buildId collision: ${file.key} already exists with different bytes — refusing to overwrite`,
        );
      }
      continue;
    }
    await writeFileAtomic(path, file.bytes);
  }
}

/** Arm the pointer: latest.json flips to this build. Call only after verifyBuild. */
export async function writeLatestPointer(root: string, built: BuiltRelease): Promise<void> {
  await writeFileAtomic(join(root, built.pointer.key), built.pointer.bytes);
}

export interface VerifyReport {
  manifest: ReleaseManifest;
}

/**
 * Fail-closed verification (I6) of the published tree, exactly what a reader
 * does: the pointer resolves, the manifest matches its checksum, every artifact
 * matches its pin, every year dossier parses, and the scoreboard counts are
 * re-measured from the shipped bytes. Any drift throws.
 */
export async function verifyReleaseTree(root: string): Promise<VerifyReport> {
  const pointerFile = Bun.file(join(root, "latest.json"));
  if (!(await pointerFile.exists())) throw new Error("no release published (latest.json missing)");
  const pointer = ReleasePointerSchema.parse(await pointerFile.json());

  // The pointer's checksum pins the manifest before anything inside is trusted.
  const releaseBytes = new Uint8Array(
    await Bun.file(join(root, "builds", pointer.buildId, "release.json")).arrayBuffer(),
  );
  try {
    await verifyBytes(releaseBytes, pointer.releaseSha256);
  } catch (err) {
    throw new Error(`release.json: ${err instanceof Error ? err.message : err}`);
  }

  const report = await verifyBuild(root, pointer.buildId);
  if (report.manifest.buildId !== pointer.buildId) {
    throw new Error(
      `release.json buildId ${report.manifest.buildId} != pointer ${pointer.buildId}`,
    );
  }
  return report;
}

/**
 * Every internal door an artifact names: any `door` string anywhere in the
 * parsed artifact, plus `between` link tuples. Schema-agnostic on purpose —
 * the year dossier names doors a dozen ways, and the place family will too.
 */
export function collectDoors(parsed: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(parsed)) {
    for (const item of parsed) collectDoors(item, into);
  } else if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    for (const [key, value] of Object.entries(record)) {
      if (key === "door" && typeof value === "string") into.add(value);
      if (key === "between" && Array.isArray(value)) {
        for (const slug of value) if (typeof slug === "string") into.add(slug);
      }
      collectDoors(value, into);
    }
  }
  return into;
}

/** Verify one build directory (no pointer involved): checksums, schemas, scoreboard. */
export async function verifyBuild(root: string, buildId: string): Promise<VerifyReport> {
  const releasePath = join(root, "builds", buildId, "release.json");
  const releaseFile = Bun.file(releasePath);
  if (!(await releaseFile.exists())) throw new Error(`dangling pointer: ${releasePath} not found`);
  const releaseBytes = new Uint8Array(await releaseFile.arrayBuffer());
  const manifest = ReleaseManifestSchema.parse(JSON.parse(new TextDecoder().decode(releaseBytes)));
  if (manifest.buildId !== buildId) {
    throw new Error(`release.json buildId ${manifest.buildId} != build directory ${buildId}`);
  }

  let yearPages = 0;
  let proseWords = 0;
  let searchCount = 0;
  let placeCount = 0;
  let pointLayerCount = 0;
  let walkCount = 0;
  const doors = new Set<string>();
  const recordIds = new Set<string>();
  const publishedYears = new Set<string>();
  /** Shipped place briefings, keyed `<door>/<year>` (walks resolve against this). */
  const placeKeys = new Set<string>();
  let searchIndex: SearchIndex | null = null;
  let walkIndex: WalkIndex | null = null;
  let groundCount = 0;
  let groundIndex: GroundIndex | null = null;
  for (const artifact of manifest.artifacts) {
    const path = join(root, "builds", buildId, artifact.key);
    const file = Bun.file(path);
    if (!(await file.exists())) throw new Error(`artifact ${artifact.key} missing from build`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length !== artifact.bytes) {
      throw new Error(
        `artifact ${artifact.key}: ${bytes.length} bytes, manifest pins ${artifact.bytes}`,
      );
    }
    try {
      await verifyBytes(bytes, artifact.sha256);
    } catch (err) {
      throw new Error(`artifact ${artifact.key}: ${err instanceof Error ? err.message : err}`);
    }
    if (artifact.kind === "year-dossier") {
      const dossier = YearDossierSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      collectDoors(dossier, doors);
      publishedYears.add(String(dossier.year));
      yearPages += 1;
      proseWords += countProseWords(dossier);
    } else if (artifact.kind === "entity-record") {
      const record = EntityRecordSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      recordIds.add(record.id);
    } else if (artifact.kind === "point-layers") {
      pointLayerCount += 1;
      const layers = PointLayersSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      for (const layer of layers.layers) {
        const slugs = layer.points.map((p) => p.slug);
        if (new Set(slugs).size !== slugs.length) {
          throw new Error(`point layer ${layer.lens}: duplicate place slugs`);
        }
        for (const point of layer.points) {
          if (point.lon < -180 || point.lon > 180 || point.lat < -56 || point.lat > 88) {
            throw new Error(
              `point layer ${layer.lens}: ${point.slug} sits outside the published map frame`,
            );
          }
        }
      }
    } else if (artifact.kind === "search-index") {
      searchCount += 1;
      searchIndex = SearchIndexSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
    } else if (artifact.kind === "walk-index") {
      walkCount += 1;
      walkIndex = WalkIndexSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
    } else if (artifact.kind === "ground-index") {
      groundCount += 1;
      groundIndex = GroundIndexSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      collectDoors(groundIndex, doors);
    } else if (artifact.kind === "place-briefing") {
      const sidebar = PlaceMomentSidebarSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      placeCount += 1;
      placeKeys.add(`${sidebar.place.door}/${sidebar.moment.year}`);
      doors.add(sidebar.place.door);
      for (const subject of sidebar.lede.subjects) doors.add(subject.door);
      for (const person of sidebar.constellation.people) doors.add(person.door);
      for (const link of sidebar.constellation.links) {
        doors.add(link.between[0]);
        doors.add(link.between[1]);
      }
      for (const war of sidebar.wars) doors.add(war.door);
      for (const entry of sidebar.delta.entries) if (entry.door) doors.add(entry.door);
      for (const arc of sidebar.polityArc) doors.add(arc.door);
      for (const ruler of sidebar.rulers) doors.add(ruler.door);
      // §5.4 cross sections (P4 ㉖): each item names the other seat's record
      // and, when resolved, the evidence row's own record (I3).
      for (const section of [sidebar.nearby, sidebar.elsewhere]) {
        for (const item of section.items) {
          if (item.place.door) doors.add(item.place.door);
          if (item.door) doors.add(item.door);
        }
      }
      // The optional narrative dossier (SP4): every link's door is an internal
      // door (I3) — compile attaches them from the published records, and this
      // re-closes them on the shipped bytes.
      for (const chapter of sidebar.dossier?.chapters ?? []) {
        for (const field of [
          chapter.cell.overview,
          chapter.cell.shortAnswer,
          ...chapter.cell.paragraphs,
        ]) {
          for (const link of field.links) doors.add(link.door);
        }
      }
    }
  }

  // The overlay reads only this index, so exactly one must ship: a release
  // without it would verify green while every search dies at the reader.
  if (searchCount !== 1 || !searchIndex) {
    throw new Error(`release must ship exactly one search index — found ${searchCount}`);
  }

  // The search index is a release-family artifact, so it verifies against the
  // release itself: canonical order, no duplicate doors, and every record/year
  // it names must be shipped by this build (I3 for the overlay's index).
  if (searchIndex) {
    const entries = searchIndex.entries;
    for (let i = 1; i < entries.length; i += 1) {
      const prev = entries[i - 1]!;
      const curr = entries[i]!;
      if (compareSearchEntries(prev, curr) > 0) {
        throw new Error(
          `search index is not in canonical order at entries ${i - 1}→${i} (${prev.href} → ${curr.href})`,
        );
      }
    }
    const hrefs = new Set(entries.map((e) => e.href));
    if (hrefs.size !== entries.length) {
      throw new Error("search index lists a door more than once");
    }
    const unpublished: string[] = [];
    for (const entry of entries) {
      if (entry.section === "record") {
        const id = entry.href.slice("/record/".length);
        if (!recordIds.has(id)) unpublished.push(id);
      } else if (entry.section === "year") {
        const y = entry.href.slice("/year/".length);
        if (!publishedYears.has(y)) unpublished.push(y);
      } else {
        // Place entries are consumed by the search overlay AND the /explore
        // daily door, so they close against the shipped briefings like the rest.
        const key = entry.href.slice("/place/".length);
        if (!placeKeys.has(key)) unpublished.push(key);
      }
    }
    if (unpublished.length > 0) {
      throw new Error(
        `search index names door(s) this build does not publish: ${unpublished.sort().join(", ")}`,
      );
    }
  }

  // The walk index (P4 ㉗) is a release-family artifact too: exactly one ships,
  // and every step must open a page this build publishes — a record, the year
  // dossier, or a shipped place briefing (I3 for the serendipity landing).
  if (walkCount !== 1 || !walkIndex) {
    throw new Error(`release must ship exactly one walk index — found ${walkCount}`);
  }
  const walkIds = new Set<string>();
  for (const walk of walkIndex.walks) {
    if (walkIds.has(walk.id)) throw new Error(`walk index lists walk ${walk.id} more than once`);
    walkIds.add(walk.id);
    const seen = new Set<string>();
    for (const step of walk.steps) {
      if (seen.has(step.href)) throw new Error(`walk ${walk.id} revisits ${step.href}`);
      seen.add(step.href);
      if (step.href.startsWith("/record/")) {
        const id = step.href.slice("/record/".length);
        if (!recordIds.has(id))
          throw new Error(`walk ${walk.id} names unpublished record ${id} (I3)`);
      } else if (step.href.startsWith("/year/")) {
        const year = step.href.slice("/year/".length);
        if (!publishedYears.has(year)) {
          throw new Error(`walk ${walk.id} names unpublished year ${year} (I3)`);
        }
      } else {
        const key = step.href.slice("/place/".length);
        if (!placeKeys.has(key)) {
          throw new Error(`walk ${walk.id} names unpublished briefing ${key} (I3)`);
        }
      }
    }
  }

  // The ground index (P4 ㉘) is a release-family derived artifact too: exactly
  // one ships, and each seat's page, moment, and rows must hold against the
  // release it ships with — no year 0, no bare labels (I1), no unpublished
  // pages (I3). Row doors are collected above; this closes the rest.
  if (groundCount !== 1 || !groundIndex) {
    throw new Error(`release must ship exactly one ground index — found ${groundCount}`);
  }
  const groundSlugs = new Set<string>();
  for (const seat of groundIndex.seats) {
    if (groundSlugs.has(seat.slug)) {
      throw new Error(`ground index lists seat ${seat.slug} more than once`);
    }
    groundSlugs.add(seat.slug);
    if (seat.moment === 0) throw new Error(`ground seat ${seat.slug}: year 0 does not exist`);
    if (seat.door !== seat.slug) {
      throw new Error(
        `ground seat ${seat.slug}: door ${seat.door} is not the seat's own record id`,
      );
    }
    if (!recordIds.has(seat.door)) {
      throw new Error(`ground seat ${seat.slug}: record ${seat.door} is not published (I3)`);
    }
    const expected = placeKeys.has(`${seat.slug}/${seat.moment}`)
      ? `/place/${seat.slug}/${seat.moment}`
      : `/record/${seat.slug}`;
    if (seat.href !== expected) {
      throw new Error(
        `ground seat ${seat.slug}: href ${seat.href} is not its published page ${expected}`,
      );
    }
    for (const row of seat.evidence) {
      if (row.year === 0) throw new Error(`ground seat ${seat.slug}: ${row.name} carries year 0`);
      if (row.line.length <= GROUND_LINE_FLOOR) {
        throw new Error(`ground seat ${seat.slug}: ${row.name} carries a line below the I1 floor`);
      }
    }
  }

  // I3 — doors resolve inward: every named entity is in the published set.
  const unresolved = [...doors].filter((door) => !recordIds.has(door)).sort();
  if (unresolved.length > 0) {
    throw new Error(
      `publish graph incomplete: inward door(s) named but not published — ` +
        `${unresolved.join(", ")}`,
    );
  }

  if (placeCount === 0) {
    throw new Error("release ships no place briefings — the place-briefing family is required");
  }
  if (pointLayerCount !== 1) {
    throw new Error(
      `release must ship exactly one point-layers artifact — found ${pointLayerCount}`,
    );
  }
  const measured = {
    yearPages,
    proseWords,
    fusionRatePer100: manifest.scoreboard.fusionRatePer100,
  };
  if (
    measured.yearPages !== manifest.scoreboard.yearPages ||
    measured.proseWords !== manifest.scoreboard.proseWords
  ) {
    throw new Error(
      `scoreboard drift: manifest claims ${JSON.stringify(manifest.scoreboard)}, ` +
        `the shipped artifacts measure ${JSON.stringify(measured)}`,
    );
  }
  return { manifest };
}

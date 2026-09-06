// Publish (BUILD_PLAN §4 publish/, P0b ⑨): builds/<id>/ trees, an atomic
// latest.json pointer, fail-closed verification, and the §8 scoreboard. The
// release is the compiler's output — same path the fixture differential proves —
// so what ships is what the golden chronicle + approved editorial pack compile to.
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  EntityRecord,
  PlaceMomentSidebar,
  PointLayers,
  ReleaseManifest,
  ReleasePointer,
  SearchIndex,
  YearDossier,
} from "@palimpsest/contracts";
import { sha256Hex, verifyBytes } from "@palimpsest/contracts/release";
import {
  EntityRecordSchema,
  PlaceMomentSidebarSchema,
  PointLayersSchema,
  ReleaseManifestSchema,
  ReleasePointerSchema,
  SearchIndexSchema,
  YearDossierSchema,
} from "@palimpsest/contracts/schemas";
import { buildSearchIndex, compareSearchEntries, type PlaceSearchInput } from "./compose/search";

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
  const doors = new Set<string>();
  const recordIds = new Set<string>();
  const publishedYears = new Set<string>();
  let searchIndex: SearchIndex | null = null;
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
    } else if (artifact.kind === "place-briefing") {
      const sidebar = PlaceMomentSidebarSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
      placeCount += 1;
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
      }
    }
    if (unpublished.length > 0) {
      throw new Error(
        `search index names door(s) this build does not publish: ${unpublished.sort().join(", ")}`,
      );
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

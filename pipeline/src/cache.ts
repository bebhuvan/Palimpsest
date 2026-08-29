// Content-addressed snapshot cache (BUILD_PLAN §4): objects stored once by
// sha256, manifest maps source identity → pinned revision (I6). No network
// here — fetchers (⑦+) call put(); nothing in the browser ever reads this.
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface SourceRef {
  sourceId: string;
  recordId: string;
  title?: string;
  url?: string;
  version: string;
  retrievedAt?: string;
}

export interface CacheEntry extends SourceRef {
  sha256: string;
}

interface Manifest {
  entries: Record<string, CacheEntry>;
}

function manifestKey(sourceId: string, recordId: string): string {
  return `${sourceId}:${recordId}`;
}

export class SnapshotCache {
  private readonly objectsDir: string;
  private readonly manifestPath: string;

  constructor(private readonly root: string) {
    this.objectsDir = join(root, "objects");
    this.manifestPath = join(root, "manifest.json");
  }

  async put(ref: SourceRef, bytes: Uint8Array): Promise<CacheEntry> {
    const sha256 = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
    const shard = join(this.objectsDir, sha256.slice(0, 2));
    const objectPath = join(shard, sha256);
    if (!(await Bun.file(objectPath).exists())) {
      // Atomic: an interrupted write must never leave truncated bytes at the
      // content address, where a later put would trust the corrupt object.
      await mkdir(shard, { recursive: true });
      const tmp = `${objectPath}.tmp`;
      await writeFile(tmp, bytes);
      await rename(tmp, objectPath);
    }
    const manifest = await this.readManifest();
    manifest.entries[manifestKey(ref.sourceId, ref.recordId)] = { ...ref, sha256 };
    await this.writeManifest(manifest);
    return { ...ref, sha256 };
  }

  /**
   * Fail-closed read (I6): verifies the digest before returning bytes. A null
   * means "not pinned"; a digest mismatch throws — drift dies, never drifts.
   * Single-writer assumption: the manifest is read-modify-write per put.
   */
  async get(
    sourceId: string,
    recordId: string,
  ): Promise<{ entry: CacheEntry; bytes: Uint8Array } | null> {
    const manifest = await this.readManifest();
    const entry = manifest.entries[manifestKey(sourceId, recordId)];
    if (!entry) return null;
    const objectPath = join(this.objectsDir, entry.sha256.slice(0, 2), entry.sha256);
    if (!(await Bun.file(objectPath).exists())) return null;
    const bytes = new Uint8Array(await Bun.file(objectPath).arrayBuffer());
    const digest = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
    if (digest !== entry.sha256) {
      throw new Error(
        `cache object corrupt at ${entry.sha256}: digest ${digest} — refuse bytes, refetch`,
      );
    }
    return { entry, bytes };
  }

  private async readManifest(): Promise<Manifest> {
    const file = Bun.file(this.manifestPath);
    if (!(await file.exists())) return { entries: {} };
    return (await file.json()) as Manifest;
  }

  private async writeManifest(manifest: Manifest): Promise<void> {
    await mkdir(this.root, { recursive: true });
    const tmp = `${this.manifestPath}.tmp`;
    await writeFile(tmp, JSON.stringify(manifest, null, 2));
    await rename(tmp, this.manifestPath);
  }
}

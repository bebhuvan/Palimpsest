// Cache gate: content-addressed snapshot store (I6 — revision pins + checksums).
// Objects live by sha256; the manifest maps source identity → pinned revision.
import { describe, expect, it } from "bun:test";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SnapshotCache } from "../src/cache";

const REF_A = {
  sourceId: "wikipedia",
  recordId: "90839",
  title: "Wikipedia: 600 BC",
  url: "https://en.wikipedia.org/wiki/600_BC",
  version: "1354175059",
  retrievedAt: "2026-07-30T02:04:20.493070Z",
};

function tmpCache(): { cache: SnapshotCache; root: string } {
  const root = mkdtempSync(join(tmpdir(), "palimpsest-cache-"));
  return { cache: new SnapshotCache(root), root };
}

describe("SnapshotCache.put", () => {
  it("roundtrips bytes and pins the revision", async () => {
    const { cache, root } = tmpCache();
    try {
      const bytes = new TextEncoder().encode('{"year":-600}');
      const entry = await cache.put(REF_A, bytes);
      expect(entry.sha256).toBe("dbf9f5d1c44ca96055a5876e65721e14145f580e9c2e3e2a13af9fb4f0ac4a1d");
      const hit = await cache.get("wikipedia", "90839");
      expect(hit !== null).toBe(true);
      if (hit) {
        expect(new TextDecoder().decode(hit.bytes)).toBe('{"year":-600}');
        expect(hit.entry.version).toBe("1354175059");
        expect(hit.entry.retrievedAt).toBe("2026-07-30T02:04:20.493070Z");
        expect(hit.entry.title).toBe("Wikipedia: 600 BC");
        expect(hit.entry.url).toBe("https://en.wikipedia.org/wiki/600_BC");
      }
      // object stored content-addressed, sharded by first two hex chars
      expect(readdirSync(join(root, "objects", "db"))).toContain(entry.sha256);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("re-putting new bytes under the same record moves the pin, keeps both objects", async () => {
    const { cache, root } = tmpCache();
    try {
      const v1 = new TextEncoder().encode("revision one");
      const v2 = new TextEncoder().encode("revision two");
      const e1 = await cache.put(REF_A, v1);
      const e2 = await cache.put({ ...REF_A, version: "999" }, v2);
      expect(e1.sha256).not.toBe(e2.sha256);
      const hit = await cache.get("wikipedia", "90839");
      expect(hit !== null).toBe(true);
      if (hit) {
        expect(hit.entry.sha256).toBe(e2.sha256);
        expect(hit.entry.version).toBe("999");
      }
      expect(readdirSync(join(root, "objects", e1.sha256.slice(0, 2)))).toContain(e1.sha256);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("dedupes identical bytes to one object regardless of record", async () => {
    const { cache, root } = tmpCache();
    try {
      const bytes = new TextEncoder().encode("shared payload");
      const a = await cache.put(REF_A, bytes);
      const b = await cache.put({ ...REF_A, recordId: "other" }, bytes);
      expect(a.sha256).toBe(b.sha256);
      expect(readdirSync(join(root, "objects", a.sha256.slice(0, 2)))).toHaveLength(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("SnapshotCache.get", () => {
  it("returns null on a miss without throwing", async () => {
    const { cache, root } = tmpCache();
    try {
      expect(await cache.get("wikipedia", "missing")).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("survives a new instance over the same root (manifest persisted)", async () => {
    const { cache, root } = tmpCache();
    try {
      const bytes = new TextEncoder().encode("persisted");
      await cache.put(REF_A, bytes);
      const reopened = new SnapshotCache(root);
      const hit = await reopened.get("wikipedia", "90839");
      expect(hit !== null).toBe(true);
      if (hit) expect(new TextDecoder().decode(hit.bytes)).toBe("persisted");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("throws fail-closed when stored bytes no longer match their digest", async () => {
    const { cache, root } = tmpCache();
    try {
      const entry = await cache.put(REF_A, new TextEncoder().encode("good bytes"));
      const objectPath = join(root, "objects", entry.sha256.slice(0, 2), entry.sha256);
      await writeFileSync(objectPath, "corrupted bytes");
      await expect(cache.get("wikipedia", "90839")).rejects.toThrow(/corrupt/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Release family gate (I4 release, I6 fail-closed): the manifest pins every
// published object by sha256; readers verify before rendering — drift dies,
// never drifts. Covers the schemas, the shared verify helpers, and the
// client-side loader against in-memory bytes.
import { describe, expect, it } from "bun:test";
import {
  loadRelease,
  type ReleaseLoader,
  sha256Hex,
  verifyBytes,
} from "@palimpsest/contracts/release";
import { ReleaseManifestSchema, ReleasePointerSchema } from "@palimpsest/contracts/schemas";

const PIN = {
  sourceId: "wikipedia",
  recordId: "1543",
  title: "Wikipedia: 1543",
  url: "https://en.wikipedia.org/wiki/1543",
  version: "1354175059",
  checksumSha256: "a".repeat(64),
};

const dossierBytes = new TextEncoder().encode('{"year":1543}');
const DOSSIER_SHA = await sha256Hex(dossierBytes);

function manifestInput() {
  return {
    buildId: "b-20260829T120000Z-0123abcd",
    createdAt: "2026-08-29T12:00:00.000Z",
    artifacts: [
      {
        key: "year/1543.json",
        kind: "year-dossier",
        sha256: DOSSIER_SHA,
        bytes: dossierBytes.length,
      },
    ],
    sourceRevisions: [PIN],
    scoreboard: { yearPages: 1, proseWords: 637, fusionRatePer100: null },
  };
}

async function fakeRelease(): Promise<{
  loader: ReleaseLoader;
  releaseBytes: Uint8Array;
  pointerBytes: Uint8Array;
}> {
  const release = {
    ...manifestInput(),
    artifacts: [
      {
        key: "year/1543.json",
        kind: "year-dossier" as const,
        sha256: DOSSIER_SHA,
        bytes: dossierBytes.length,
      },
    ],
  };
  const releaseBytes = new TextEncoder().encode(JSON.stringify(release));
  const pointerBytes = new TextEncoder().encode(
    JSON.stringify({ buildId: release.buildId, releaseSha256: await sha256Hex(releaseBytes) }),
  );
  const objects = new Map<string, Uint8Array>([
    ["latest.json", pointerBytes],
    [`builds/${release.buildId}/release.json`, releaseBytes],
    [`builds/${release.buildId}/year/1543.json`, dossierBytes],
  ]);
  return {
    loader: {
      fetchObject: async (key: string) => objects.get(key) ?? null,
    },
    releaseBytes,
    pointerBytes,
  };
}

describe("release schemas", () => {
  it("accepts a well-formed manifest", () => {
    expect(ReleaseManifestSchema.parse(manifestInput())).toBeTruthy();
  });

  it("rejects a corrupt sha256, an unknown artifact kind, and a non-positive byte count", () => {
    const base = manifestInput();
    expect(() =>
      ReleaseManifestSchema.parse({
        ...base,
        artifacts: [{ ...base.artifacts[0], sha256: "nothex" }],
      }),
    ).toThrow();
    expect(() =>
      ReleaseManifestSchema.parse({
        ...base,
        artifacts: [{ ...base.artifacts[0], kind: "place-briefing" }],
      }),
    ).toThrow();
    expect(() =>
      ReleaseManifestSchema.parse({
        ...base,
        artifacts: [{ ...base.artifacts[0], bytes: 0 }],
      }),
    ).toThrow();
  });

  it("rejects a pointer whose buildId or checksum is malformed", () => {
    expect(() =>
      ReleasePointerSchema.parse({ buildId: "latest", releaseSha256: "a".repeat(64) }),
    ).toThrow();
    expect(() =>
      ReleasePointerSchema.parse({ buildId: "b-20260829T120000Z-0123abcd", releaseSha256: "xyz" }),
    ).toThrow();
  });
});

describe("sha256Hex / verifyBytes", () => {
  it("matches Bun's sha256 for the same bytes", async () => {
    const bytes = new TextEncoder().encode('{"year":1543}');
    const expected = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
    expect(await sha256Hex(bytes)).toBe(expected);
  });

  it("verifyBytes passes on match and throws fail-closed on drift", async () => {
    const bytes = new TextEncoder().encode("good bytes");
    const sha = await sha256Hex(bytes);
    await expect(verifyBytes(bytes, sha)).resolves.toBeUndefined();
    await expect(verifyBytes(bytes, "b".repeat(64))).rejects.toThrow(/checksum drift|drift/);
  });
});

describe("loadRelease (client path)", () => {
  it("returns the verified manifest and verified artifact bytes", async () => {
    const { loader } = await fakeRelease();
    const release = await loadRelease(loader);
    expect(release.manifest.buildId).toBe("b-20260829T120000Z-0123abcd");
    expect(release.manifest.scoreboard.yearPages).toBe(1);
    const bytes = await release.artifact("year/1543.json");
    expect(new TextDecoder().decode(bytes)).toBe('{"year":1543}');
  });

  it("throws when nothing is published (latest.json missing)", async () => {
    const empty: ReleaseLoader = { fetchObject: async () => null };
    await expect(loadRelease(empty)).rejects.toThrow(/no release published/);
  });

  it("throws when the release bytes drift from the pointer checksum", async () => {
    const { loader } = await fakeRelease();
    const drifted: ReleaseLoader = {
      fetchObject: async (key) =>
        key.endsWith("release.json")
          ? new TextEncoder().encode('{"tampered":true}')
          : loader.fetchObject(key),
    };
    await expect(loadRelease(drifted)).rejects.toThrow(/drift/);
  });

  it("throws when the pointer names a build that does not exist", async () => {
    const { pointerBytes } = await fakeRelease();
    const dangling: ReleaseLoader = {
      fetchObject: async (key) => (key === "latest.json" ? pointerBytes : null),
    };
    await expect(loadRelease(dangling)).rejects.toThrow(/release.json/);
  });

  it("throws when an artifact's bytes drift from its manifest checksum", async () => {
    const { loader } = await fakeRelease();
    const poisoned: ReleaseLoader = {
      fetchObject: async (key) =>
        key.endsWith("1543.json")
          ? new TextEncoder().encode('{"year":1544}')
          : loader.fetchObject(key),
    };
    const release = await loadRelease(poisoned);
    await expect(release.artifact("year/1543.json")).rejects.toThrow(/drift/);
  });
});

// Release family runtime (I6, zod-free): the browser imports this module, so it
// must never pull Zod — full schema validation happened at build; the reader
// verifies CHECKSUMS. Chain: latest.json → builds/<id>/release.json → artifact
// bytes. Every hop digest-verified; drift dies fail-closed, never renders.
//
// crypto.subtle (WebCrypto) is the one hash implementation shared by the
// pipeline (Bun) and the static browser.

import type { ReleaseManifest, ReleasePointer } from "./index";

export type { ReleaseManifest, ReleasePointer };

/** Byte fetcher for release objects, keyed like R2 ("latest.json", "builds/<id>/…"). */
export interface ReleaseLoader {
  fetchObject(key: string): Promise<Uint8Array | null>;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Fail-closed: throws unless the bytes hash to exactly the expected digest. */
export async function verifyBytes(bytes: Uint8Array, expectedSha256: string): Promise<void> {
  const actual = await sha256Hex(bytes);
  if (actual !== expectedSha256) {
    throw new Error(
      `checksum drift: expected ${expectedSha256.slice(0, 12)}…, got ${actual.slice(0, 12)}…`,
    );
  }
}

function asRecord(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${what}: expected a JSON object`);
  }
  return value as Record<string, unknown>;
}

function requireSha(value: unknown, what: string): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${what}: missing or malformed sha256`);
  }
  return value;
}

function requireString(value: unknown, what: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${what}: missing`);
  return value;
}

/** Minimal structural guard (the full Zod parse is build-side). */
function assertPointer(raw: unknown): ReleasePointer {
  const pointer = asRecord(raw, "latest.json");
  return {
    buildId: requireString(pointer.buildId, "latest.json.buildId"),
    releaseSha256: requireSha(pointer.releaseSha256, "latest.json.releaseSha256"),
  };
}

/** Minimal structural guard; artifact entries are checksum-verified on read. */
function assertManifest(raw: unknown): ReleaseManifest {
  const manifest = asRecord(raw, "release.json");
  const artifactsRaw = manifest.artifacts;
  if (!Array.isArray(artifactsRaw) || artifactsRaw.length === 0) {
    throw new Error("release.json: artifacts[] missing or empty");
  }
  for (const entry of artifactsRaw) {
    const artifact = asRecord(entry, "release.json artifact");
    requireString(artifact.key, "artifact.key");
    requireString(artifact.kind, "artifact.kind");
    requireSha(artifact.sha256, `artifact ${String(artifact.key)} sha256`);
  }
  return manifest as unknown as ReleaseManifest;
}

export interface LoadedRelease {
  manifest: ReleaseManifest;
  /** Fetch + checksum-verify one artifact of this release (fail-closed). */
  artifact(key: string): Promise<Uint8Array>;
}

/**
 * Resolve the published release from its pointer. Throws when nothing is
 * published, the manifest drifts from the pointer, or the build is dangling —
 * an unverifiable page must die here, not render stale or foreign bytes.
 */
export async function loadRelease(loader: ReleaseLoader): Promise<LoadedRelease> {
  const pointerBytes = await loader.fetchObject("latest.json");
  if (pointerBytes === null) throw new Error("no release published (latest.json missing)");
  const pointer = assertPointer(JSON.parse(new TextDecoder().decode(pointerBytes)));

  const releaseKey = `builds/${pointer.buildId}/release.json`;
  const releaseBytes = await loader.fetchObject(releaseKey);
  if (releaseBytes === null) throw new Error(`dangling pointer: ${releaseKey} not found`);
  await verifyBytes(releaseBytes, pointer.releaseSha256);
  const manifest = assertManifest(JSON.parse(new TextDecoder().decode(releaseBytes)));
  if (manifest.buildId !== pointer.buildId) {
    throw new Error(`release.json buildId ${manifest.buildId} != pointer ${pointer.buildId}`);
  }

  return {
    manifest,
    async artifact(key: string): Promise<Uint8Array> {
      const entry = manifest.artifacts.find((a) => a.key === key);
      if (!entry) throw new Error(`artifact ${key} is not in release ${pointer.buildId}`);
      const bytes = await loader.fetchObject(`builds/${pointer.buildId}/${key}`);
      if (bytes === null) throw new Error(`artifact ${key} missing from build ${pointer.buildId}`);
      await verifyBytes(bytes, entry.sha256);
      return bytes;
    },
  };
}

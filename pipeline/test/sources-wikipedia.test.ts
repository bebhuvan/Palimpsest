// Wikipedia source fetcher (P0b ⑦): fetchers put pinned revision bytes into the
// SnapshotCache. The pin's checksum is the trust anchor — fetched bytes that do
// not match it are refused and cached nowhere (I6: drift dies, never drifts).
// The fetch target is derived from the pin's own URL, allowlisted to
// en.wikipedia.org, so tampered metadata cannot aim the fetcher elsewhere.
import { describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SnapshotCache } from "../src/cache";
import { type FetchLike, pinRevision, type RevisionPin } from "../src/sources/wikipedia";

const WIKITEXT = "==Events==\n\n* 1543 — a year worth compiling.\n";

function digest(bytes: Uint8Array): string {
  return new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
}

const PIN: RevisionPin = {
  sourceId: "wikipedia",
  recordId: "34943",
  title: "Wikipedia: 1543",
  url: "https://en.wikipedia.org/wiki/1543",
  version: "1366306458",
  checksumSha256: digest(new TextEncoder().encode(WIKITEXT)),
};

interface FetchCall {
  url: string;
  headers: Record<string, string>;
}

function fakeFetch(status: number, body: string): { calls: FetchCall[]; fetch: FetchLike } {
  const calls: FetchCall[] = [];
  const fetchImpl: FetchLike = async (input, init) => {
    calls.push({ url: input, headers: init?.headers ?? {} });
    return new Response(body, { status });
  };
  return { calls, fetch: fetchImpl };
}

async function scratchCache(): Promise<{ cache: SnapshotCache; clean: () => Promise<void> }> {
  const dir = await mkdtemp(join(tmpdir(), "palimpsest-pin-"));
  return { cache: new SnapshotCache(dir), clean: () => rm(dir, { recursive: true, force: true }) };
}

describe("pinRevision", () => {
  it("pins matching bytes into the cache and returns the entry", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { calls, fetch } = fakeFetch(200, WIKITEXT);
      const entry = await pinRevision(PIN, cache, fetch);
      expect(entry.sha256).toBe(PIN.checksumSha256);
      expect(entry.version).toBe("1366306458");
      const roundTrip = await cache.get("wikipedia", "34943");
      if (!roundTrip) throw new Error("pinned bytes not readable from the cache");
      expect(new TextDecoder().decode(roundTrip.bytes)).toBe(WIKITEXT);
      const call = calls[0];
      if (!call) throw new Error("fetch was never called");
      const url = new URL(call.url);
      expect(url.pathname).toBe("/w/index.php");
      expect(url.searchParams.get("title")).toBe("1543");
      expect(url.searchParams.get("oldid")).toBe("1366306458");
      expect(url.searchParams.get("action")).toBe("raw");
      expect(call.headers["User-Agent"]).toContain("palimpsest");
    } finally {
      await clean();
    }
  });

  it("refuses drifted bytes and caches nothing (I6)", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { fetch } = fakeFetch(200, "==Events==\n\n* tampered content\n");
      expect(pinRevision(PIN, cache, fetch)).rejects.toThrow(/drift|refus/i);
      expect(await cache.get("wikipedia", "34943")).toBeNull();
    } finally {
      await clean();
    }
  });

  it("fails loudly on HTTP errors", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { fetch } = fakeFetch(404, "missing");
      expect(pinRevision(PIN, cache, fetch)).rejects.toThrow(/HTTP 404/);
    } finally {
      await clean();
    }
  });

  it("refuses to fetch outside en.wikipedia.org (fetch target allowlist)", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { calls, fetch } = fakeFetch(200, WIKITEXT);
      const hostile: RevisionPin = { ...PIN, url: "https://evil.example.com/wiki/1543" };
      expect(pinRevision(hostile, cache, fetch)).rejects.toThrow(/en\.wikipedia\.org/);
      expect(calls).toHaveLength(0);
    } finally {
      await clean();
    }
  });
});

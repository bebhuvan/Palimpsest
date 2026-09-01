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
import {
  type FetchLike,
  fetchLeadRevision,
  pinRevision,
  type RevisionPin,
} from "../src/sources/wikipedia";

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

describe("fetchLeadRevision", () => {
  const LEAD = "'''Constantinople''' was the capital of the Byzantine Empire.\n";
  const API_OK = JSON.stringify({
    query: {
      pages: [{ pageid: 6465, title: "Constantinople", revisions: [{ revid: 1300000001 }] }],
    },
  });

  function routingFetch(
    apiBody: string,
    rawBody: string,
    apiStatus = 200,
    rawStatus = 200,
  ): { calls: FetchCall[]; fetch: FetchLike } {
    const calls: FetchCall[] = [];
    const fetchImpl: FetchLike = async (input, init) => {
      calls.push({ url: input, headers: init?.headers ?? {} });
      if (input.includes("api.php")) return new Response(apiBody, { status: apiStatus });
      return new Response(rawBody, { status: rawStatus });
    };
    return { calls, fetch: fetchImpl };
  }

  it("resolves the current revision, fetches exactly its wikitext, and caches it pinned", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { calls, fetch } = routingFetch(API_OK, LEAD);
      const lead = await fetchLeadRevision("Constantinople", cache, fetch);
      expect(lead.version).toBe("1300000001");
      expect(new TextDecoder().decode(lead.bytes)).toBe(LEAD);
      const roundTrip = await cache.get("wikipedia", "6465");
      if (!roundTrip) throw new Error("lead bytes not readable from the cache");
      expect(roundTrip.entry.version).toBe("1300000001");
      const api = new URL(calls.find((c) => c.url.includes("api.php"))?.url ?? "");
      expect(api.hostname).toBe("en.wikipedia.org");
      expect(api.searchParams.get("titles")).toBe("Constantinople");
      const raw = new URL(calls.find((c) => c.url.includes("index.php"))?.url ?? "");
      expect(raw.searchParams.get("oldid")).toBe("1300000001");
      expect(raw.searchParams.get("action")).toBe("raw");
    } finally {
      await clean();
    }
  });

  it("dies loudly when the page does not exist", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const missing = JSON.stringify({ query: { pages: [{ missing: true, title: "Nope" }] } });
      const { fetch } = routingFetch(missing, LEAD);
      expect(fetchLeadRevision("Nope", cache, fetch)).rejects.toThrow(/missing|not found/i);
    } finally {
      await clean();
    }
  });

  it("refuses a malformed revid in the API reply (untrusted boundary, defensive parse)", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const evil = JSON.stringify({
        query: { pages: [{ pageid: 1, revisions: [{ revid: "1&action=edit" }] }] },
      });
      const { calls, fetch } = routingFetch(evil, LEAD);
      expect(fetchLeadRevision("X", cache, fetch)).rejects.toThrow(/revid/i);
      expect(calls.filter((c) => c.url.includes("index.php"))).toHaveLength(0);
    } finally {
      await clean();
    }
  });

  it("rejects an empty or wiki-forbidden title before any fetch", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const { calls, fetch } = routingFetch(API_OK, LEAD);
      expect(fetchLeadRevision("  ", cache, fetch)).rejects.toThrow(/title/i);
      expect(fetchLeadRevision("Foo#Bar", cache, fetch)).rejects.toThrow(/title/i);
      expect(calls).toHaveLength(0);
    } finally {
      await clean();
    }
  });

  it("rides out a 429 honoring Retry-After, then pins", async () => {
    const { cache, clean } = await scratchCache();
    try {
      let throttled = true;
      const fetchImpl: FetchLike = async (input, init) => {
        void init;
        if (throttled) {
          throttled = false;
          return new Response("slow down", { status: 429, headers: { "Retry-After": "0" } });
        }
        if (input.includes("api.php")) return new Response(API_OK, { status: 200 });
        return new Response(LEAD, { status: 200 });
      };
      const lead = await fetchLeadRevision("Constantinople", cache, fetchImpl);
      expect(lead.version).toBe("1300000001");
    } finally {
      await clean();
    }
  });

  it("gives up after a few 429s — loudly, caching nothing", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const fetchImpl: FetchLike = async () =>
        new Response("slow down", { status: 429, headers: { "Retry-After": "0" } });
      expect(fetchLeadRevision("Constantinople", cache, fetchImpl)).rejects.toThrow(/429/);
      expect(await cache.get("wikipedia", "6465")).toBeNull();
    } finally {
      await clean();
    }
  });

  it("backs off when a 429 carries no Retry-After header", async () => {
    const { cache, clean } = await scratchCache();
    try {
      let throttled = true;
      const fetchImpl: FetchLike = async (input) => {
        if (throttled) {
          throttled = false;
          return new Response("slow down", { status: 429 });
        }
        if (input.includes("api.php")) return new Response(API_OK, { status: 200 });
        return new Response(LEAD, { status: 200 });
      };
      const start = Date.now();
      await fetchLeadRevision("Constantinople", cache, fetchImpl);
      expect(Date.now() - start).toBeGreaterThanOrEqual(900);
    } finally {
      await clean();
    }
  });

  it("reuses already-pinned bytes when the live revision is unchanged", async () => {
    const { cache, clean } = await scratchCache();
    try {
      const first = routingFetch(API_OK, LEAD);
      await fetchLeadRevision("Constantinople", cache, first.fetch);
      const second = routingFetch(API_OK, "TAMPERED BODY THAT MUST NOT BE READ");
      const lead = await fetchLeadRevision("Constantinople", cache, second.fetch);
      expect(new TextDecoder().decode(lead.bytes)).toBe(LEAD);
      expect(second.calls.filter((c) => c.url.includes("index.php"))).toHaveLength(0);
    } finally {
      await clean();
    }
  });
});

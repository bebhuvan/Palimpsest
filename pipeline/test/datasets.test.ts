import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createHttpClient,
  DATASETS,
  type DatasetPin,
  type FetchLike,
  fetchDataset,
  type GetBytesOptions,
  HttpError,
} from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";

const DIGEST = (bytes: Uint8Array): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

function testPin(payload: Uint8Array, overrides: Partial<DatasetPin> = {}): DatasetPin {
  return {
    id: "test@v1",
    source: "cliopatria",
    revision: "v1",
    url: "https://datasets.example/test",
    bytes: payload.length,
    sha256: DIGEST(payload),
    licence: "CC-BY-4.0",
    ...overrides,
  };
}

interface RecordedRequest {
  url: string;
  options: GetBytesOptions | undefined;
}

interface FakeHttp {
  requests: RecordedRequest[];
  getBytes(url: string, options?: GetBytesOptions): Promise<Uint8Array>;
  sleep(ms: number): Promise<void>;
  maxAttempts: number;
}

function fakeHttp(payload: Uint8Array): FakeHttp {
  const requests: RecordedRequest[] = [];
  return {
    requests,
    async getBytes(url, options) {
      requests.push({ url, options });
      return payload;
    },
    async sleep() {},
    maxAttempts: 5,
  };
}

describe("fetchDataset", () => {
  let root: string;
  let vault: Vault;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "palimpsest-datasets-"));
    vault = new Vault(root);
  });

  afterEach(async () => {
    vault.close();
    await rm(root, { recursive: true, force: true });
  });

  test("stores a verified download and serves it from the vault without a request", async () => {
    const payload = bytes("dataset payload");
    const pin = testPin(payload);
    const http = fakeHttp(payload);

    const first = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([{ url: pin.url, options: undefined }]);
    expect(first.pin.sha256).toBe(DIGEST(payload));
    expect(first.pin.key).toBe(pin.id);
    expect(first.pin.revision).toBe(pin.revision);
    expect(first.pin.retrieved).toBe(TODAY);
    expect(first.pin.licence).toBe(pin.licence);

    const second = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toHaveLength(1);
    expect(second.bytes).toEqual(payload);
    expect(vault.pins("cliopatria")).toHaveLength(1);
  });

  test("refuses a download whose digest disagrees with the pin", async () => {
    const payload = bytes("tampered");
    const pin = testPin(payload, { sha256: "0".repeat(64) });
    const http = fakeHttp(payload);

    await expect(
      fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin }),
    ).rejects.toThrow(/sha256/);
    expect(vault.pins("cliopatria")).toHaveLength(0);
  });

  test("refuses a download whose length disagrees with the pin", async () => {
    const payload = bytes("short");
    const pin = testPin(payload, { bytes: payload.length + 1 });
    const http = fakeHttp(payload);

    await expect(
      fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin }),
    ).rejects.toThrow(/bytes/);
    expect(vault.pins("cliopatria")).toHaveLength(0);
  });

  test("throws for an id that is not in the registry", async () => {
    const http = fakeHttp(bytes(""));
    await expect(fetchDataset({ vault, http, today: TODAY }, "missing@v1", {})).rejects.toThrow(
      /unknown dataset/,
    );
    expect(http.requests).toHaveLength(0);
  });

  test("passes the pin's allowlisted redirect hosts to the http client", async () => {
    const payload = bytes("redirected payload");
    const pin = testPin(payload, { followRedirectsTo: ["cdn.example"] });
    const http = fakeHttp(payload);

    await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([
      { url: pin.url, options: { followRedirectsTo: ["cdn.example"] } },
    ]);
  });

  test("refetches when the vault holds a different pin than the registry", async () => {
    const stale = bytes("stale bytes");
    const fresh = bytes("fresh bytes");
    const pin = testPin(fresh, { revision: "v2" });
    // Seed a vault hit under the same id but an older revision and digest.
    await vault.put(
      { source: pin.source, key: pin.id, revision: "v1", retrieved: TODAY, licence: pin.licence },
      stale,
    );
    const http = fakeHttp(fresh);

    const first = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([{ url: pin.url, options: undefined }]);
    expect(first.bytes).toEqual(fresh);
    expect(first.pin.revision).toBe("v2");
    expect(first.pin.sha256).toBe(DIGEST(fresh));
    expect(vault.pins("cliopatria")).toHaveLength(1);
    expect(vault.pins("cliopatria")[0]?.sha256).toBe(DIGEST(fresh));
  });

  test("refetches when the vault holds the same revision but a different digest", async () => {
    const stale = bytes("stale bytes");
    const fresh = bytes("fresh bytes");
    // Same revision as the pin, so only the digest half of the staleness check can catch it.
    const pin = testPin(fresh);
    await vault.put(
      {
        source: pin.source,
        key: pin.id,
        revision: pin.revision,
        retrieved: TODAY,
        licence: pin.licence,
      },
      stale,
    );
    const http = fakeHttp(fresh);

    const first = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([{ url: pin.url, options: undefined }]);
    expect(first.bytes).toEqual(fresh);
    expect(vault.pins("cliopatria")[0]?.sha256).toBe(DIGEST(fresh));
  });

  test("refetches when the vault holds the same digest and licence but a different revision", async () => {
    const payload = bytes("same bytes");
    const pin = testPin(payload, { revision: "v2" });
    // Only the revision differs, so only the revision half of the staleness check can catch it.
    await vault.put(
      { source: pin.source, key: pin.id, revision: "v1", retrieved: TODAY, licence: pin.licence },
      payload,
    );
    const http = fakeHttp(payload);

    const first = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([{ url: pin.url, options: undefined }]);
    expect(first.pin.revision).toBe("v2");
  });

  test("refetches when the vault holds the same revision and digest but a different licence", async () => {
    const payload = bytes("same bytes");
    const pin = testPin(payload);
    // A re-pin can correct the licence without changing the bytes; the pin's trust includes it.
    await vault.put(
      {
        source: pin.source,
        key: pin.id,
        revision: pin.revision,
        retrieved: TODAY,
        licence: "CC0-1.0",
      },
      payload,
    );
    const http = fakeHttp(payload);

    const first = await fetchDataset({ vault, http, today: TODAY }, pin.id, { [pin.id]: pin });

    expect(http.requests).toEqual([{ url: pin.url, options: undefined }]);
    expect(first.pin.licence).toBe("CC-BY-4.0");
    expect(vault.pins("cliopatria")[0]?.licence).toBe("CC-BY-4.0");
  });
});

describe("pinned registry", () => {
  test("carries the four verified datasets with their exact pins", () => {
    expect(Object.keys(DATASETS).sort()).toEqual([
      "chandler@v2",
      "cliopatria@v0.2.0",
      "glottolog-cldf@v5.3",
      "natural-earth-admin0@v5.1.2",
    ]);
    expect(DATASETS["cliopatria@v0.2.0"]).toEqual({
      id: "cliopatria@v0.2.0",
      source: "cliopatria",
      revision: "v0.2.0",
      url: "https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.0/cliopatria.geojson.zip",
      bytes: 44_231_317,
      sha256: "d01ae3a20d358cc5d54f69d9d725d390767d9c8759ac89ad6f90c58d106f3370",
      licence: "CC-BY-4.0",
    });
    expect(DATASETS["glottolog-cldf@v5.3"]).toEqual({
      id: "glottolog-cldf@v5.3",
      source: "glottolog",
      revision: "v5.3",
      url: "https://zenodo.org/api/records/18840967/files/glottolog/glottolog-cldf-v5.3.zip/content",
      bytes: 49_646_070,
      sha256: "d302baaf0da5af98da2798974ddf75d68c28d6ebd80718d9f6c336f3a843f063",
      licence: "CC-BY-4.0",
      followRedirectsTo: ["zenodo.org"],
    });
    expect(DATASETS["chandler@v2"]).toEqual({
      id: "chandler@v2",
      source: "reba-chandler",
      revision: "v2",
      url: "https://ndownloader.figshare.com/files/5407640",
      bytes: 1_416_656,
      sha256: "5b8df64e46988b216988eef18b46ebc2cba57ecc1adc8a5c2e1e6d5b78068031",
      licence: "CC-BY-4.0",
      followRedirectsTo: ["s3-eu-west-1.amazonaws.com"],
    });
    expect(DATASETS["natural-earth-admin0@v5.1.2"]).toEqual({
      id: "natural-earth-admin0@v5.1.2",
      source: "natural-earth",
      revision: "v5.1.2",
      url: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson",
      bytes: 3_083_490,
      sha256: "3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb",
      licence: "public-domain",
    });
  });
});

describe("allowlisted redirects", () => {
  test("follows a 3xx to an allowlisted host", async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      if (url === "https://start.example/file") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://allowed.example/real" },
        });
      }
      return new Response("payload", { status: 200 });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const out = await client.getBytes("https://start.example/file", {
      followRedirectsTo: ["allowed.example"],
    });

    expect(new TextDecoder().decode(out)).toBe("payload");
    expect(calls).toEqual(["https://start.example/file", "https://allowed.example/real"]);
  });

  test("resolves a relative Location against the current url", async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      if (url === "https://allowed.example/a") {
        return new Response(null, { status: 307, headers: { Location: "/b" } });
      }
      return new Response("relative", { status: 200 });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const out = await client.getBytes("https://allowed.example/a", {
      followRedirectsTo: ["allowed.example"],
    });

    expect(new TextDecoder().decode(out)).toBe("relative");
    expect(calls).toEqual(["https://allowed.example/a", "https://allowed.example/b"]);
  });

  test("follows a chain of three redirects across allowlisted hosts", async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      if (url === "https://start.example/file") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://a.example/1" },
        });
      }
      if (url === "https://a.example/1") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://b.example/2" },
        });
      }
      if (url === "https://b.example/2") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://a.example/3" },
        });
      }
      return new Response("payload", { status: 200 });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const out = await client.getBytes("https://start.example/file", {
      followRedirectsTo: ["a.example", "b.example"],
    });

    expect(new TextDecoder().decode(out)).toBe("payload");
    expect(calls).toEqual([
      "https://start.example/file",
      "https://a.example/1",
      "https://b.example/2",
      "https://a.example/3",
    ]);
  });

  test("refuses a chain whose second hop points at a disallowed host", async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      if (url === "https://start.example/file") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://allowed.example/1" },
        });
      }
      return new Response(null, {
        status: 302,
        headers: { Location: "https://evil.example/2" },
      });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const error: unknown = await client
      .getBytes("https://start.example/file", { followRedirectsTo: ["allowed.example"] })
      .catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(HttpError);
    expect(calls).toEqual(["https://start.example/file", "https://allowed.example/1"]);
  });

  test("queues each redirect hop on the target host's politeness gap", async () => {
    const sleeps: number[] = [];
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      if (url === "https://start.example/file") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://allowed.example/1" },
        });
      }
      if (url === "https://allowed.example/1") {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://allowed.example/2" },
        });
      }
      return new Response("payload", { status: 200 });
    };
    const client = createHttpClient({
      userAgent: "ua/1",
      minIntervalMs: 200,
      fetch: fetchImpl,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    const out = await client.getBytes("https://start.example/file", {
      followRedirectsTo: ["allowed.example"],
    });

    expect(new TextDecoder().decode(out)).toBe("payload");
    expect(calls).toEqual([
      "https://start.example/file",
      "https://allowed.example/1",
      "https://allowed.example/2",
    ]);
    expect(sleeps).toEqual([200]);
  });

  test("refuses a redirect to a host that is not allowlisted", async () => {
    const fetchImpl: FetchLike = async () =>
      new Response(null, { status: 302, headers: { Location: "https://evil.example/x" } });
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const error: unknown = await client
      .getBytes("https://start.example/file", { followRedirectsTo: ["allowed.example"] })
      .catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(HttpError);
  });

  test("refuses a 3xx with no Location header", async () => {
    const fetchImpl: FetchLike = async () => new Response(null, { status: 302 });
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const error: unknown = await client
      .getBytes("https://start.example/file", { followRedirectsTo: ["allowed.example"] })
      .catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(HttpError);
  });

  test("throws when a redirect chain reaches a fourth hop", async () => {
    const fetchImpl: FetchLike = async (url) => {
      const step = Number(new URL(url).pathname.slice(1));
      return new Response(null, {
        status: 302,
        headers: { Location: `https://allowed.example/${step + 1}` },
      });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    await expect(
      client.getBytes("https://allowed.example/0", { followRedirectsTo: ["allowed.example"] }),
    ).rejects.toThrow(/redirects/);
  });

  test("throws a malformed-Location error distinct from a disallowed host", async () => {
    const malformedClient = createHttpClient({
      userAgent: "ua/1",
      fetch: async () => new Response(null, { status: 302, headers: { Location: "http://[" } }),
      sleep: async () => {},
    });
    const malformed: unknown = await malformedClient
      .getBytes("https://start.example/file", { followRedirectsTo: ["allowed.example"] })
      .catch((cause: unknown) => cause);

    const disallowedClient = createHttpClient({
      userAgent: "ua/1",
      fetch: async () =>
        new Response(null, { status: 302, headers: { Location: "https://evil.example/x" } }),
      sleep: async () => {},
    });
    const disallowed: unknown = await disallowedClient
      .getBytes("https://start.example/file", { followRedirectsTo: ["allowed.example"] })
      .catch((cause: unknown) => cause);

    expect(malformed).toBeInstanceOf(Error);
    expect((malformed as Error).message).toMatch(/malformed/i);
    expect((malformed as Error).message).not.toBe((disallowed as Error).message);
  });

  test("leaves a 3xx an HttpError when no allowlist is given", async () => {
    const fetchImpl: FetchLike = async () => new Response(null, { status: 301 });
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    await expect(client.getBytes("https://a.example/moved")).rejects.toBeInstanceOf(HttpError);
  });
});

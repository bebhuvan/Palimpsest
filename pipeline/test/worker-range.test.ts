// Worker /data range-serving gate (P1 ⑩): the PMTiles protocol reads archives
// with HTTP Range requests; the worker must answer 206 with exact byte windows.
// These tests pin the pure pieces: Range parsing and the cache-control split.
import { describe, expect, it } from "bun:test";
import worker, { cacheControlFor, parseByteRange } from "../../worker/index";

describe("parseByteRange", () => {
  it("parses a single closed range", () => {
    expect(parseByteRange("bytes=0-99", 1000)).toEqual({ offset: 0, length: 100 });
    expect(parseByteRange("bytes=100-199", 1000)).toEqual({ offset: 100, length: 100 });
    expect(parseByteRange("bytes=0-0", 1000)).toEqual({ offset: 0, length: 1 });
  });

  it("parses open-ended and suffix ranges against the object size", () => {
    expect(parseByteRange("bytes=100-", 1000)).toEqual({ offset: 100, length: 900 });
    expect(parseByteRange("bytes=-100", 1000)).toEqual({ offset: 900, length: 100 });
  });

  it("clamps an end past the object size", () => {
    expect(parseByteRange("bytes=900-2000", 1000)).toEqual({ offset: 900, length: 100 });
  });

  it("refuses what it cannot serve exactly (caller falls back to a full 200)", () => {
    expect(parseByteRange("bytes=0-9,10-19", 1000)).toBeNull();
    expect(parseByteRange("bytes=banana", 1000)).toBeNull();
    expect(parseByteRange("bytes=1000-", 1000)).toBeNull();
    expect(parseByteRange("bytes=2000-2100", 1000)).toBeNull();
    expect(parseByteRange("bytes=5-3", 1000)).toBeNull();
  });

  it("refuses zero-length results (empty object, empty suffix)", () => {
    expect(parseByteRange("bytes=0-", 0)).toBeNull();
    expect(parseByteRange("bytes=-5", 0)).toBeNull();
    expect(parseByteRange("bytes=0-99", 0)).toBeNull();
  });
});

describe("cacheControlFor", () => {
  it("serves content-addressed artifacts immutable and pointers no-cache", () => {
    expect(cacheControlFor("builds/b-20260829T000000Z-deadbeef/year/1543.json")).toBe(
      "public, max-age=31536000, immutable",
    );
    expect(cacheControlFor("tiles/ancient-d01ae3a2.pmtiles")).toBe(
      "public, max-age=31536000, immutable",
    );
    expect(cacheControlFor("latest.json")).toBe("no-cache");
    expect(cacheControlFor("tiles/manifest.json")).toBe("no-cache");
  });
});

describe("record shell routing (P1 ⑭)", () => {
  const shellEnv = (urls: string[]) => ({
    DATA: {} as R2Bucket,
    ASSETS: {
      fetch: async (request: Request) => {
        urls.push(request.url);
        return new Response("shell");
      },
    } as unknown as Fetcher,
  });

  it("serves the SPA fallback for /record/<slug>", async () => {
    const urls: string[] = [];
    const response = await worker.fetch(
      new Request("https://palimpsest.test/record/charles-v"),
      shellEnv(urls),
    );
    expect(response.status).toBe(200);
    expect(urls).toEqual(["https://palimpsest.test/record.html"]);
  });

  it("leaves every other path to the assets", async () => {
    const urls: string[] = [];
    await worker.fetch(new Request("https://palimpsest.test/year/1543"), shellEnv(urls));
    expect(urls).toEqual(["https://palimpsest.test/year/1543"]);
  });
});

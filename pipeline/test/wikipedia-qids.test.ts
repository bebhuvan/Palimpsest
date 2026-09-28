import { describe, expect, test } from "bun:test";
import {
  createHttpClient,
  type HttpClient,
  resolveTitles,
  type TitleResolution,
} from "../src/sources";

interface FakeHttp extends HttpClient {
  requests: string[];
}

function fakeHttp(handler: (url: string) => unknown | Promise<unknown>): FakeHttp {
  const requests: string[] = [];
  return {
    async getBytes(url) {
      requests.push(url);
      return new TextEncoder().encode(JSON.stringify(await handler(url)));
    },
    async sleep() {},
    maxAttempts: 1,
    requests,
  };
}

function requestedTitles(url: string): string[] {
  const raw = new URL(url).searchParams.get("titles") ?? "";
  return raw === "" ? [] : raw.split("|");
}

function found(title: string, qid: string): Record<string, unknown> {
  return {
    title,
    pageid: 1,
    lastrevid: 42,
    length: 1234,
    pageprops: { wikibase_item: qid },
  };
}

function fullResponse(query: Record<string, unknown>): Record<string, unknown> {
  return { batchcomplete: true, query };
}

describe("resolveTitles", () => {
  test("batches 120 unique titles into 50/50/20 in order and requests duplicates once", async () => {
    const titles = Array.from({ length: 120 }, (_, index) => `Title ${index}`);
    const http = fakeHttp((url) => {
      const pages = requestedTitles(url).map((title) => found(title, "Q1"));
      return fullResponse({ pages });
    });

    const result = await resolveTitles({ http }, "en", [...titles, "Title 0"]);

    expect(http.requests).toHaveLength(3);
    expect(requestedTitles(http.requests[0] ?? "")).toEqual(titles.slice(0, 50));
    expect(requestedTitles(http.requests[1] ?? "")).toEqual(titles.slice(50, 100));
    expect(requestedTitles(http.requests[2] ?? "")).toEqual(titles.slice(100));
    expect(result.size).toBe(120);
  });

  test("composes normalized, converted and redirect maps into the page (zh)", async () => {
    const http = fakeHttp(() =>
      fullResponse({
        normalized: [{ from: "維薩里 ", to: "維薩里" }],
        converted: [{ from: "維薩里", to: "维萨里" }],
        redirects: [{ from: "维萨里", to: "安德烈亚斯·维萨留斯" }],
        pages: [found("安德烈亚斯·维萨留斯", "Q170267")],
      }),
    );

    const result = await resolveTitles({ http }, "zh", ["維薩里 "]);

    expect(result.get("維薩里 ")).toEqual({
      status: "found",
      qid: "Q170267",
      title: "安德烈亚斯·维萨留斯",
      length: 1234,
      revision: 42,
      disambiguation: false,
    });
  });

  test("reports a page the API marks missing", async () => {
    const http = fakeHttp(() =>
      fullResponse({ pages: [{ title: "火器傳入日本", missing: true }] }),
    );

    const result = await resolveTitles({ http }, "zh", ["火器傳入日本"]);

    expect(result.get("火器傳入日本")).toEqual({ status: "missing" });
  });

  test("throws naming an invalid title instead of calling it an existing page", async () => {
    const http = fakeHttp(() =>
      fullResponse({
        pages: [{ title: "<bad>", invalid: true, invalidreason: "contains invalid characters" }],
      }),
    );

    await expect(resolveTitles({ http }, "en", ["<bad>"])).rejects.toThrow(/<bad>.*invalid/);
  });

  test("names an API error body instead of calling it a partial answer", async () => {
    const http = fakeHttp(() => ({ error: { code: "ratelimited", info: "slow down" } }));

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow(/ratelimited/);
  });

  test("reports an existing page with no wikibase_item as no-item", async () => {
    const http = fakeHttp(() =>
      fullResponse({ pages: [{ title: "A", pageid: 2, lastrevid: 3, length: 4 }] }),
    );

    const result = await resolveTitles({ http }, "en", ["A"]);

    expect(result.get("A")).toEqual({ status: "no-item" });
  });

  test("a found title carries its page length and revision", async () => {
    const http = fakeHttp(() => fullResponse({ pages: [found("A", "Q42")] }));

    const result = await resolveTitles({ http }, "en", ["A"]);

    const resolution: TitleResolution | undefined = result.get("A");
    expect(resolution).toEqual({
      status: "found",
      qid: "Q42",
      title: "A",
      length: 1234,
      revision: 42,
      disambiguation: false,
    });
  });

  test("throws naming a requested title the response does not account for", async () => {
    const http = fakeHttp(() => fullResponse({ pages: [found("Other", "Q1")] }));

    await expect(resolveTitles({ http }, "en", ["Missing"])).rejects.toThrow(/Missing/);
  });

  test("throws when batchcomplete is absent", async () => {
    const http = fakeHttp(() => ({ query: { pages: [found("A", "Q1")] } }));

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow(/partial/);
  });

  test("throws when the response carries a continue", async () => {
    const http = fakeHttp(() => ({
      batchcomplete: true,
      continue: { plcontinue: "1|2" },
      query: { pages: [found("A", "Q1")] },
    }));

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow(/partial/);
  });

  test("rejects an invalid language before any request", async () => {
    const http = fakeHttp(() => ({}));

    await expect(resolveTitles({ http }, "EN", ["A"])).rejects.toThrow(/language/);
    await expect(resolveTitles({ http }, "en/../x", ["A"])).rejects.toThrow(/language/);
    expect(http.requests).toHaveLength(0);
  });

  test("throws when wikibase_item is not a QID", async () => {
    const http = fakeHttp(() =>
      fullResponse({
        pages: [{ title: "A", lastrevid: 1, length: 2, pageprops: { wikibase_item: "not-a-qid" } }],
      }),
    );

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow();
  });

  test("throws on a redirect cycle", async () => {
    const http = fakeHttp(() =>
      fullResponse({
        redirects: [
          { from: "A", to: "B" },
          { from: "B", to: "A" },
        ],
        pages: [],
      }),
    );

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow(/cycle/);
  });

  test("throws when the chain runs longer than the three maps allow", async () => {
    const http = fakeHttp(() =>
      fullResponse({
        redirects: [
          { from: "A", to: "B" },
          { from: "B", to: "C" },
          { from: "C", to: "D" },
          { from: "D", to: "E" },
        ],
        pages: [found("E", "Q1")],
      }),
    );

    await expect(resolveTitles({ http }, "en", ["A"])).rejects.toThrow(/longer than/);
  });

  test("URL-encodes ampersands, spaces and non-Latin titles", async () => {
    const http = fakeHttp((url) => {
      const pages = requestedTitles(url).map((title) => found(title, "Q1"));
      return fullResponse({ pages });
    });

    await resolveTitles({ http }, "en", ["A & B", "维萨里", "C D"]);

    expect(http.requests[0]).toBe(
      "https://en.wikipedia.org/w/api.php?action=query&prop=pageprops|info&ppprop=wikibase_item|disambiguation&redirects=1&converttitles=1&format=json&formatversion=2&titles=A%20%26%20B|%E7%BB%B4%E8%90%A8%E9%87%8C|C%20D",
    );
  });
});

const live = test.skipIf(!process.env.LIVE);
live(
  "zh live: resolves 菲律賓, 維薩里 and the converted 火器傳入日本",
  async () => {
    const http = createHttpClient({
      userAgent: "palimpsest-build/1.0 (test)",
    });

    const result = await resolveTitles({ http }, "zh", ["菲律賓", "維薩里", "火器傳入日本"]);

    expect(result.get("菲律賓")).toMatchObject({ status: "found", qid: "Q928" });
    expect(result.get("維薩里")).toMatchObject({ status: "found", qid: "Q170267" });
    // converttitles turns 火器傳入日本 into 火器传入日本, which then redirects to 鐵砲傳來, so the
    // live answer is an item; a redirects-only query, where no conversion applies, is where this
    // title is missing, and the fake tests cover the missing path.
    expect(result.get("火器傳入日本")).toMatchObject({ status: "found", qid: "Q11649593" });
  },
  60_000,
);

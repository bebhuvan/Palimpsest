import { describe, expect, test } from "bun:test";
import { createHttpClient, type FetchLike, HttpError } from "../src/sources";

function ok(body = "ok"): Response {
  return new Response(body, { status: 200 });
}

describe("createHttpClient", () => {
  test("refuses an empty user agent", () => {
    expect(() => createHttpClient({ userAgent: "  " })).toThrow();
  });

  test("sends the User-Agent header and refuses redirects", async () => {
    const calls: RequestInit[] = [];
    const fetchImpl: FetchLike = async (_url, init) => {
      calls.push(init);
      return ok();
    };
    const client = createHttpClient({
      userAgent: "palimpsest-build/1.0",
      fetch: fetchImpl,
      sleep: async () => {},
    });

    await client.getBytes("https://example.org/a");

    expect(calls).toHaveLength(1);
    expect(calls[0]?.headers).toEqual({ "User-Agent": "palimpsest-build/1.0" });
    expect(calls[0]?.redirect).toBe("error");
    expect(calls[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  test("serializes same-host requests and spaces them by the interval", async () => {
    const events: string[] = [];
    const sleeps: number[] = [];
    const fetchImpl: FetchLike = async (url) => {
      events.push(`fetch:${url}`);
      return ok();
    };
    const client = createHttpClient({
      userAgent: "ua/1",
      minIntervalMs: 200,
      fetch: fetchImpl,
      sleep: async (ms) => {
        sleeps.push(ms);
        events.push(`sleep:${ms}`);
      },
    });

    await Promise.all([
      client.getBytes("https://a.example/1"),
      client.getBytes("https://a.example/2"),
    ]);

    expect(sleeps).toEqual([200]);
    expect(events).toEqual(["fetch:https://a.example/1", "sleep:200", "fetch:https://a.example/2"]);
  });

  test("does not make different hosts wait on each other", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const seen: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      seen.push(url);
      if (url.includes("slow.example")) await gate;
      return ok();
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const slow = client.getBytes("https://slow.example/1");
    await client.getBytes("https://fast.example/1");

    expect(seen).toContain("https://fast.example/1");
    release();
    await slow;
  });

  test("retries a 503 with exponential backoff and then succeeds", async () => {
    let attempts = 0;
    const sleeps: number[] = [];
    const fetchImpl: FetchLike = async () => {
      attempts += 1;
      return attempts === 1 ? new Response("busy", { status: 503 }) : ok("recovered");
    };
    const client = createHttpClient({
      userAgent: "ua/1",
      fetch: fetchImpl,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    const bytes = await client.getBytes("https://a.example/1");

    expect(new TextDecoder().decode(bytes)).toBe("recovered");
    expect(attempts).toBe(2);
    expect(sleeps).toEqual([1000]);
  });

  test("waits exactly Retry-After seconds when told to", async () => {
    let attempts = 0;
    const sleeps: number[] = [];
    const fetchImpl: FetchLike = async () => {
      attempts += 1;
      return attempts === 1
        ? new Response("slow down", { status: 429, headers: { "Retry-After": "7" } })
        : ok();
    };
    const client = createHttpClient({
      userAgent: "ua/1",
      fetch: fetchImpl,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    await client.getBytes("https://a.example/1");

    expect(sleeps).toEqual([7000]);
  });

  test("retries a network error", async () => {
    let attempts = 0;
    const fetchImpl: FetchLike = async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("connection reset");
      return ok();
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const bytes = await client.getBytes("https://a.example/1");

    expect(new TextDecoder().decode(bytes)).toBe("ok");
    expect(attempts).toBe(2);
  });

  test("throws HttpError for a non-retryable status without retrying", async () => {
    let attempts = 0;
    const fetchImpl: FetchLike = async () => {
      attempts += 1;
      return new Response("gone", { status: 404 });
    };
    const client = createHttpClient({ userAgent: "ua/1", fetch: fetchImpl, sleep: async () => {} });

    const error: unknown = await client
      .getBytes("https://a.example/missing")
      .catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(HttpError);
    if (!(error instanceof HttpError)) throw new Error("expected HttpError");
    expect(error.status).toBe(404);
    expect(error.url).toBe("https://a.example/missing");
    expect(attempts).toBe(1);
  });

  test("gives up after maxAttempts and names the url and attempts", async () => {
    let attempts = 0;
    const fetchImpl: FetchLike = async () => {
      attempts += 1;
      return new Response("busy", { status: 503 });
    };
    const client = createHttpClient({
      userAgent: "ua/1",
      maxAttempts: 3,
      fetch: fetchImpl,
      sleep: async () => {},
    });

    const error: unknown = await client
      .getBytes("https://a.example/down")
      .catch((cause: unknown) => cause);

    const message = error instanceof Error ? error.message : "";
    expect(message).toContain("https://a.example/down");
    expect(message).toContain("3");
    expect(message).toContain("503");
    expect(attempts).toBe(3);
  });
});

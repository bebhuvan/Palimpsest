import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchEntities, type HttpClient, HttpError } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

async function loadFixture(name: string): Promise<Record<string, unknown>> {
  const file = Bun.file(new URL(`../../fixtures/wikidata/${name}.json`, import.meta.url));
  return (await file.json()) as Record<string, unknown>;
}

const caesar = await loadFixture("Q1048");
const timbuktu = await loadFixture("Q9427");

interface FakeHttp extends HttpClient {
  requests: string[];
  sleeps: number[];
}

function fakeHttp(
  handler: (url: string) => Response | Promise<Response>,
  maxAttempts = 5,
): FakeHttp {
  const requests: string[] = [];
  const sleeps: number[] = [];
  return {
    async getBytes(url) {
      requests.push(url);
      const response = await handler(url);
      return new Uint8Array(await response.arrayBuffer());
    },
    async sleep(ms) {
      sleeps.push(ms);
    },
    maxAttempts,
    requests,
    sleeps,
  };
}

function entitiesResponse(entities: Record<string, unknown>): Response {
  return Response.json({ entities });
}

function requestedIds(url: string): string[] {
  return new URL(url).searchParams.get("ids")?.split("|") ?? [];
}

describe("fetchEntities", () => {
  let root: string;
  let vault: Vault;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "palimpsest-wikidata-fetch-"));
    vault = new Vault(root);
  });

  afterEach(async () => {
    vault.close();
    await rm(root, { recursive: true, force: true });
  });

  test("requests at most 50 ids per call and keeps input order", async () => {
    const qids = Array.from({ length: 120 }, (_, index) => `Q${1000 + index}`);
    const http = fakeHttp((url) => {
      const entities = Object.fromEntries(
        requestedIds(url).map((id) => [id, { ...timbuktu, id, lastrevid: 7 }]),
      );
      return entitiesResponse(entities);
    });

    const result = await fetchEntities({ vault, http, today: TODAY }, qids);

    expect(http.requests).toHaveLength(3);
    for (const url of http.requests) {
      const count = requestedIds(url).length;
      expect(count).toBeGreaterThan(0);
      expect(count).toBeLessThanOrEqual(50);
    }
    expect(result.fetched).toEqual(qids);
    expect(result.cached).toEqual([]);
    expect(result.missing).toEqual([]);
  });

  test("reports cached QIDs and does not request them", async () => {
    await vault.put(
      { source: "wikidata", key: "Q1048", revision: "1", retrieved: TODAY, licence: "CC0-1.0" },
      bytes("{}"),
    );
    const http = fakeHttp((url) => {
      const entities = Object.fromEntries(requestedIds(url).map((id) => [id, { ...timbuktu, id }]));
      return entitiesResponse(entities);
    });

    const result = await fetchEntities({ vault, http, today: TODAY }, ["Q1048", "Q9427"]);

    expect(result.cached).toEqual(["Q1048"]);
    expect(result.fetched).toEqual(["Q9427"]);
    expect(http.requests).toHaveLength(1);
    expect(http.requests).toHaveLength(1);
    expect(requestedIds(http.requests[0] ?? "")).toEqual(["Q9427"]);
  });

  test("refresh re-requests a cached QID", async () => {
    await vault.put(
      { source: "wikidata", key: "Q1048", revision: "1", retrieved: TODAY, licence: "CC0-1.0" },
      bytes("{}"),
    );
    const http = fakeHttp(() => entitiesResponse({ Q1048: caesar }));

    const result = await fetchEntities({ vault, http, today: TODAY }, ["Q1048"], {
      refresh: true,
    });

    expect(result.cached).toEqual([]);
    expect(result.fetched).toEqual(["Q1048"]);
    expect(http.requests).toHaveLength(1);
  });

  test("records a redirect and stores the entity under its target id", async () => {
    const http = fakeHttp(() => entitiesResponse({ Q1: { ...caesar, id: "Q2", lastrevid: 99 } }));

    const result = await fetchEntities({ vault, http, today: TODAY }, ["Q1"]);

    expect(result.redirects).toEqual({ Q1: "Q2" });
    expect(result.fetched).toEqual(["Q1"]);
    const stored = await vault.get("wikidata", "Q2");
    expect(stored.status).toBe("hit");
    if (stored.status !== "hit") throw new Error("expected a hit");
    expect(stored.pin.revision).toBe("99");
    expect(await vault.get("wikidata", "Q1")).toEqual({ status: "unpinned" });
  });

  test("reports an entity the API marks missing without storing it", async () => {
    const http = fakeHttp(() => entitiesResponse({ Q9: { id: "Q9", missing: "" } }));

    const result = await fetchEntities({ vault, http, today: TODAY }, ["Q9"]);

    expect(result.missing).toEqual(["Q9"]);
    expect(result.fetched).toEqual([]);
    expect(vault.pins("wikidata")).toHaveLength(0);
  });

  test("reads do not opt into maxlag, which would block on unrelated query-service lag", async () => {
    const http = fakeHttp(() => entitiesResponse({ Q1048: caesar }));

    await fetchEntities({ vault, http, today: TODAY }, ["Q1048"]);

    expect(http.requests).toHaveLength(1);
    expect(http.requests[0]).not.toContain("maxlag");
  });

  test("backs off and re-requests a maxlag error, never storing it", async () => {
    let attempts = 0;
    const http = fakeHttp(() => {
      attempts += 1;
      if (attempts === 1) return Response.json({ error: { code: "maxlag", info: "lagged" } });
      return entitiesResponse({ Q1048: caesar });
    });

    const result = await fetchEntities({ vault, http, today: TODAY }, ["Q1048"]);

    expect(attempts).toBe(2);
    expect(http.sleeps).toEqual([1000]);
    expect(result.fetched).toEqual(["Q1048"]);
    expect(vault.pins("wikidata")).toHaveLength(1);
    expect((await vault.get("wikidata", "Q1048")).status).toBe("hit");
  });

  test("throws on an invalid QID before making a request", async () => {
    const http = fakeHttp(() => entitiesResponse({}));

    await expect(
      fetchEntities({ vault, http, today: TODAY }, ["Q1048", "not-a-qid"]),
    ).rejects.toThrow();
    expect(http.requests).toHaveLength(0);
  });

  test("a transport failure surfaces as itself, not as a parse fault", async () => {
    const http = fakeHttp((url) => {
      throw new HttpError(404, url);
    });

    const error: unknown = await fetchEntities({ vault, http, today: TODAY }, ["Q1048"]).catch(
      (cause: unknown) => cause,
    );

    expect(error).toBeInstanceOf(HttpError);
    expect(error instanceof Error ? error.message : "").not.toContain("failed to parse");
  });

  test("names the batch ends and url when the response is not JSON", async () => {
    const http = fakeHttp(() => new Response("not json", { status: 200 }));

    const error: unknown = await fetchEntities({ vault, http, today: TODAY }, [
      "Q1048",
      "Q9427",
    ]).catch((cause: unknown) => cause);

    const message = error instanceof Error ? error.message : "";
    expect(message).toContain("Q1048..Q9427");
    expect(http.requests).toHaveLength(1);
    expect(message).toContain(http.requests[0] ?? "");
  });

  test("names the batch ends and url when the response fails the schema", async () => {
    const http = fakeHttp(() => Response.json({ entities: { Q1048: { id: 42 } } }));

    const error: unknown = await fetchEntities({ vault, http, today: TODAY }, ["Q1048"]).catch(
      (cause: unknown) => cause,
    );

    const message = error instanceof Error ? error.message : "";
    expect(message).toContain("Q1048..Q1048");
    expect(http.requests).toHaveLength(1);
    expect(message).toContain(http.requests[0] ?? "");
  });

  test("stores the entity bytes and pins the revision to lastrevid", async () => {
    const http = fakeHttp(() => entitiesResponse({ Q1048: caesar }));

    await fetchEntities({ vault, http, today: TODAY }, ["Q1048"]);

    const stored = await vault.get("wikidata", "Q1048");
    expect(stored.status).toBe("hit");
    if (stored.status !== "hit") throw new Error("expected a hit");
    expect(JSON.parse(new TextDecoder().decode(stored.bytes))).toEqual(caesar);
    expect(stored.pin.revision).toBe(String(caesar.lastrevid));
    expect(stored.pin.retrieved).toBe(TODAY);
    expect(stored.pin.licence).toBe("CC0-1.0");
  });
});

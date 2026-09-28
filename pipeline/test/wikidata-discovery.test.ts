import { describe, expect, test } from "bun:test";
import {
  createHttpClient,
  DISCOVERY_PROPERTIES,
  type Discovered,
  type DiscoveredPlace,
  type DiscoveryVia,
  discoverPlace,
  discoverYear,
  type HttpClient,
  HttpError,
  PLACE_PROPERTIES,
} from "../src/sources";

interface FakeHttp extends HttpClient {
  requests: string[];
}

function fakeHttp(handler: (url: string) => Response | Promise<Response>): FakeHttp {
  const requests: string[] = [];
  return {
    async getBytes(url) {
      requests.push(url);
      return new Uint8Array(await (await handler(url)).arrayBuffer());
    },
    async sleep() {},
    maxAttempts: 5,
    requests,
  };
}

const itemUri = (qid: string): string => `http://www.wikidata.org/entity/${qid}`;

function sparqlResponse(bindings: Array<{ item: string; sitelinks: number | string }>): Response {
  return Response.json({
    results: {
      bindings: bindings.map((binding) => ({
        item: { type: "uri", value: binding.item },
        sitelinks: { type: "literal", value: String(binding.sitelinks) },
      })),
    },
  });
}

function placeResponse(
  bindings: Array<{ item: string; sitelinks: number | string; via: string }>,
): Response {
  return Response.json({
    results: {
      bindings: bindings.map((binding) => ({
        item: { type: "uri", value: binding.item },
        sitelinks: { type: "literal", value: String(binding.sitelinks) },
        via: { type: "literal", value: binding.via },
      })),
    },
  });
}

function queryOf(url: string): string {
  const query = new URL(url).searchParams.get("query");
  if (query === null) throw new Error(`no query param in ${url}`);
  return query;
}

const foundBy = (url: string, property: string): boolean =>
  queryOf(url).includes(`p:${property}/psv:${property}`);

/** The year and decade queries a property ran, in that order (discovery is serial per property). */
function queriesFor(http: FakeHttp, property: string): { year: string; decade: string } {
  const matches = http.requests.filter((url) => foundBy(url, property));
  const year = matches.find((url) => queryOf(url).includes("?precision >= 9"));
  const decade = matches.find((url) => queryOf(url).includes("?precision = 8"));
  if (year === undefined || decade === undefined) {
    throw new Error(`missing year or decade query for ${property}`);
  }
  return { year: queryOf(year), decade: queryOf(decade) };
}

describe("discoverYear", () => {
  test("maps every discovery property to a via label", () => {
    const vias: DiscoveryVia[] = Object.values(DISCOVERY_PROPERTIES);

    expect(vias).toEqual(["born", "died", "happened", "began", "ended", "founded", "published"]);
  });

  test("builds the P569 year query with the hint, precision filter and padded window", async () => {
    const http = fakeHttp(() => sparqlResponse([]));

    await discoverYear({ http }, 1543);

    // Two queries per property: the year-or-finer window, then the decade window.
    expect(http.requests).toHaveLength(2 * Object.keys(DISCOVERY_PROPERTIES).length);
    const { year: query } = queriesFor(http, "P569");
    expect(query).toContain("p:P569/psv:P569");
    expect(query).toContain("hint:Prior hint:rangeSafe true");
    expect(query).toContain("?precision >= 9");
    // 1543's Julian–Gregorian gap is 10 days; the window pads by 11, day and month dates only.
    expect(query).toContain('"+1542-12-21T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain('"+1544-01-12T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain(
      'FILTER(?precision >= 10 || ?time < "+1544-01-01T00:00:00Z"^^xsd:dateTime)',
    );
    expect(query).toContain("FILTER(?sitelinks > 0)");
  });

  test("builds the P569 decade query with precision 8 over the decade containing 1543", async () => {
    const http = fakeHttp(() => sparqlResponse([]));

    await discoverYear({ http }, 1543);

    const { decade: query } = queriesFor(http, "P569");
    expect(query).toContain("p:P569/psv:P569");
    expect(query).toContain("hint:Prior hint:rangeSafe true");
    expect(query).toContain("?precision = 8");
    // 1543's decade is 1540–1549: no Julian padding, so the bounds are the decade's first days.
    expect(query).toContain('"+1540-01-01T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain('"+1550-01-01T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain("FILTER(?sitelinks > 0)");
  });

  test("windows a BCE target in the query service's astronomical numbering", async () => {
    // 300 BCE is -0300 in the entity JSON but -0299 in the query service, which has a year 0.
    const http = fakeHttp(() => sparqlResponse([]));

    await discoverYear({ http }, -300);

    const query = queryOf(http.requests[0] ?? "");
    expect(query).toContain('"-0300-12-27T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain('"-0298-01-06T00:00:00Z"^^xsd:dateTime');
  });

  test("windows a BCE decade in the service's astronomical numbering", async () => {
    const http = fakeHttp(() => sparqlResponse([]));

    await discoverYear({ http }, -300);

    const { decade: query } = queriesFor(http, "P569");
    // 300 BCE is -0300 in the entity JSON; the 300s BCE decade runs -0309…-0300 there, and the
    // service (which has a year zero) sees those bounds as -0308…-0298 after the same +1 shift.
    expect(query).toContain("?precision = 8");
    expect(query).toContain('"-0308-01-01T00:00:00Z"^^xsd:dateTime');
    expect(query).toContain('"-0298-01-01T00:00:00Z"^^xsd:dateTime');
  });

  test("crosses the year-zero boundary in astronomical numbering", async () => {
    const bce = fakeHttp(() => sparqlResponse([]));
    await discoverYear({ http: bce }, -1);
    const bceQuery = queryOf(bce.requests[0] ?? "");
    expect(bceQuery).toContain('"-0001-12-29T00:00:00Z"^^xsd:dateTime');
    expect(bceQuery).toContain('"+0001-01-04T00:00:00Z"^^xsd:dateTime');

    const ce = fakeHttp(() => sparqlResponse([]));
    await discoverYear({ http: ce }, 1);
    const ceQuery = queryOf(ce.requests[0] ?? "");
    expect(ceQuery).toContain('"+0000-12-29T00:00:00Z"^^xsd:dateTime');
    expect(ceQuery).toContain('"+0002-01-04T00:00:00Z"^^xsd:dateTime');
  });

  test("merges one QID found by two properties and lists both vias", async () => {
    const http = fakeHttp((url) => {
      if (foundBy(url, "P569") || foundBy(url, "P570")) {
        return sparqlResponse([{ item: itemUri("Q42"), sitelinks: 12 }]);
      }
      return sparqlResponse([]);
    });

    const result: Discovered[] = await discoverYear({ http }, 1543);

    expect(result).toEqual([
      { qid: "Q42", sitelinks: 12, via: ["born", "died"], precision: "year" },
    ]);
  });

  test("keeps a decade-only find as decade and upgrades it to year when found both ways", async () => {
    const http = fakeHttp((url) => {
      const decade = queryOf(url).includes("?precision = 8");
      if (foundBy(url, "P569")) {
        return sparqlResponse(
          decade
            ? [
                { item: itemUri("Q42"), sitelinks: 5 },
                { item: itemUri("Q7"), sitelinks: 9 },
              ]
            : [{ item: itemUri("Q7"), sitelinks: 9 }],
        );
      }
      return sparqlResponse([]);
    });

    const result = await discoverYear({ http }, 1543);

    expect(result).toEqual([
      { qid: "Q7", sitelinks: 9, via: ["born"], precision: "year" },
      { qid: "Q42", sitelinks: 5, via: ["born"], precision: "decade" },
    ]);
  });

  test("upgrades to year when one property finds an item by decade and another by year", async () => {
    const http = fakeHttp((url) => {
      const decade = queryOf(url).includes("?precision = 8");
      if (foundBy(url, "P569")) {
        return sparqlResponse(decade ? [{ item: itemUri("Q42"), sitelinks: 9 }] : []);
      }
      if (foundBy(url, "P570")) {
        return sparqlResponse(decade ? [] : [{ item: itemUri("Q42"), sitelinks: 9 }]);
      }
      return sparqlResponse([]);
    });

    expect(await discoverYear({ http }, 1543)).toEqual([
      { qid: "Q42", sitelinks: 9, via: ["born", "died"], precision: "year" },
    ]);
  });

  test("lists a via once when one property matches an item twice", async () => {
    // Copernicus carries two death-date statements in the window, so the query returns him twice.
    const http = fakeHttp((url) =>
      foundBy(url, "P570")
        ? sparqlResponse([
            { item: itemUri("Q619"), sitelinks: 214 },
            { item: itemUri("Q619"), sitelinks: 214 },
          ])
        : sparqlResponse([]),
    );

    expect(await discoverYear({ http }, 1543)).toEqual([
      { qid: "Q619", sitelinks: 214, via: ["died"], precision: "year" },
    ]);
  });

  test("orders by sitelinks descending, then QID number ascending", async () => {
    const http = fakeHttp((url) => {
      if (!foundBy(url, "P569")) return sparqlResponse([]);
      return sparqlResponse([
        { item: itemUri("Q100"), sitelinks: 5 },
        { item: itemUri("Q20"), sitelinks: 5 },
        { item: itemUri("Q3"), sitelinks: 9 },
      ]);
    });

    const result = await discoverYear({ http }, 1543);

    expect(result.map((entry) => entry.qid)).toEqual(["Q3", "Q20", "Q100"]);
  });

  test("throws naming a binding that is not a Wikidata entity URI", async () => {
    const http = fakeHttp((url) => {
      if (foundBy(url, "P569")) {
        return sparqlResponse([{ item: "http://example.org/Q1", sitelinks: 1 }]);
      }
      return sparqlResponse([]);
    });

    const error: unknown = await discoverYear({ http }, 1543).catch((cause: unknown) => cause);

    expect(error instanceof Error ? error.message : "").toContain("http://example.org/Q1");
  });

  test("throws when sitelinks is not a non-negative integer", async () => {
    const http = fakeHttp((url) => {
      if (foundBy(url, "P569")) {
        return sparqlResponse([{ item: itemUri("Q1"), sitelinks: "1.5" }]);
      }
      return sparqlResponse([]);
    });

    await expect(discoverYear({ http }, 1543)).rejects.toThrow();
  });

  test("a failed query rejects the whole year with no partial result", async () => {
    const http = fakeHttp((url) => {
      if (foundBy(url, "P585")) throw new HttpError(503, url);
      if (foundBy(url, "P569")) return sparqlResponse([{ item: itemUri("Q1"), sitelinks: 1 }]);
      return sparqlResponse([]);
    });

    await expect(discoverYear({ http }, 1543)).rejects.toBeInstanceOf(HttpError);
  });

  test.skipIf(!process.env.LIVE)(
    "discovers 1543 live, including Copernicus (Q619)",
    async () => {
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });

      const result = await discoverYear({ http }, 1543);

      expect(result.length).toBeGreaterThanOrEqual(500);
      expect(result.map((entry) => entry.qid)).toContain("Q619");
      const decades = result.filter((entry) => entry.precision === "decade");
      console.log(`1543 decade-precision discoveries: ${decades.length}`);
      expect(decades.length).toBeGreaterThan(0);
    },
    120_000,
  );

  test.skipIf(!process.env.LIVE)(
    "discovers 300 BCE live through the astronomical window, including its year item",
    async () => {
      // Q47353 ("300 BC") is dated -0300 in its JSON and -0299 in the query service; a window
      // built on the JSON numbering would miss it.
      const http = createHttpClient({ userAgent: "palimpsest-build/1.0 (test)" });

      const result = await discoverYear({ http }, -300);

      expect(result.map((entry) => entry.qid)).toContain("Q47353");
    },
    120_000,
  );
});

describe("discoverPlace", () => {
  const PLACE = "Q16869";
  const SPAN = { start: 1401, end: 1450 };

  test("runs one query per place property, unioning every date property inside the span window", async () => {
    const http = fakeHttp(() => sparqlResponse([]));

    await discoverPlace({ http }, PLACE, SPAN);

    expect(http.requests).toHaveLength(Object.keys(PLACE_PROPERTIES).length);
    for (const property of Object.keys(PLACE_PROPERTIES)) {
      const request = http.requests.find((url) =>
        queryOf(url).includes(`wdt:${property} wd:${PLACE}`),
      );
      expect(request).toBeDefined();
      const query = queryOf(request ?? "");
      for (const dateProperty of Object.keys(DISCOVERY_PROPERTIES)) {
        expect(query).toContain(`p:${dateProperty}/psv:${dateProperty}`);
      }
      expect(query).toContain("hint:Prior hint:rangeSafe true");
      expect(query).toContain("?precision >= 8");
      expect(query).toContain("FILTER(?sitelinks > 0)");
      // The window reaches back ten years so the 1400s decade (stored at 1400-01-01) is found:
      // 1391 opens at 1390-12-23 (Julian pad); 1450 closes at 1451-01-11.
      expect(query).toContain('"+1390-12-23T00:00:00Z"^^xsd:dateTime');
      expect(query).toContain('"+1451-01-11T00:00:00Z"^^xsd:dateTime');
      expect(query).toContain(
        'FILTER(?precision >= 10 || ?time < "+1451-01-01T00:00:00Z"^^xsd:dateTime)',
      );
    }
  });

  test("merges ties across place properties, keeping every via and the first tie", async () => {
    const http = fakeHttp((url) => {
      const query = queryOf(url);
      if (query.includes("wdt:P276")) {
        return placeResponse([{ item: itemUri("Q10"), sitelinks: 5, via: "happened" }]);
      }
      if (query.includes("wdt:P131")) {
        return placeResponse([
          { item: itemUri("Q10"), sitelinks: 5, via: "born" },
          { item: itemUri("Q11"), sitelinks: 9, via: "founded" },
        ]);
      }
      return sparqlResponse([]);
    });

    const result: DiscoveredPlace[] = await discoverPlace({ http }, PLACE, SPAN);

    expect(result).toEqual([
      { qid: "Q11", sitelinks: 9, via: ["founded"], where: "territory" },
      // via follows the fixed property order (born before happened), whatever the row order.
      { qid: "Q10", sitelinks: 5, via: ["born", "happened"], where: "location" },
    ]);
  });

  test("throws naming a binding with no via", async () => {
    const http = fakeHttp((url) =>
      queryOf(url).includes("wdt:P276")
        ? sparqlResponse([{ item: itemUri("Q1"), sitelinks: 1 }])
        : sparqlResponse([]),
    );

    await expect(discoverPlace({ http }, PLACE, SPAN)).rejects.toThrow(/via/);
  });
});

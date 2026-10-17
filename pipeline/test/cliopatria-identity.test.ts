import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Qid, Year } from "@palimpsest/contracts";
import { type CliopatriaRow, type HttpClient, reconcilePolityQids } from "../src/sources";
import { Vault } from "../src/vault";

const TODAY = "2026-09-28";

function year(value: number, rank = "normal"): unknown {
  const sign = value < 0 ? "-" : "+";
  return {
    rank,
    mainsnak: {
      snaktype: "value",
      datatype: "time",
      datavalue: {
        type: "time",
        value: {
          time: `${sign}${String(Math.abs(value)).padStart(4, "0")}-00-00T00:00:00Z`,
          precision: 9,
          calendarmodel: "http://www.wikidata.org/entity/Q1985727",
          timezone: 0,
          before: 0,
          after: 0,
        },
      },
    },
    qualifiers: {},
  };
}

/** A P31 "instance of" claim pointing at one class item. */
function classClaim(qid: string): unknown {
  return {
    rank: "normal",
    mainsnak: {
      snaktype: "value",
      datatype: "wikibase-item",
      datavalue: {
        type: "wikibase-entityid",
        value: { "entity-type": "item", id: qid },
      },
    },
    qualifiers: {},
  };
}

/** An item with an optional lifespan and P31 classes; a person or an article topic has none. */
function item(id: string, inception?: number, dissolved?: number, classes: string[] = []): unknown {
  const claims: Record<string, unknown[]> = {};
  if (inception !== undefined) claims.P571 = [year(inception)];
  if (dissolved !== undefined) claims.P576 = [year(dissolved)];
  if (classes.length > 0) claims.P31 = classes.map(classClaim);
  return { id, lastrevid: 1, labels: { en: { value: id } }, claims };
}

interface Page {
  qid: string;
  disambiguation?: boolean;
}

function fakeHttp(entities: Record<string, unknown>, pages: Record<string, Page>): HttpClient {
  const respond = (url: string): Response => {
    const params = new URL(url).searchParams;
    if (url.startsWith("https://www.wikidata.org/")) {
      const ids = (params.get("ids") ?? "").split("|");
      return Response.json({ entities: Object.fromEntries(ids.map((id) => [id, entities[id]])) });
    }
    const titles = (params.get("titles") ?? "").split("|");
    return Response.json({
      batchcomplete: "",
      query: {
        pages: titles.map((title) => {
          const page = pages[title];
          if (page === undefined) return { title, missing: true };
          return {
            title,
            pageid: 1,
            lastrevid: 2,
            length: 10,
            pageprops: {
              wikibase_item: page.qid,
              ...(page.disambiguation === true ? { disambiguation: "" } : {}),
            },
          };
        }),
      },
    });
  };
  return {
    maxAttempts: 1,
    async sleep() {},
    async getBytes(url) {
      return new Uint8Array(await respond(url).arrayBuffer());
    },
  };
}

function row(name: string, wikidata: string, wikipedia: string, from: number, to: number) {
  return {
    name,
    wikidata: wikidata as Qid,
    wikipedia,
    from: from as Year,
    to: to as Year,
    areaKm2: 1,
    geometry: { type: "Polygon", coordinates: [] },
  } as CliopatriaRow;
}

const roots: string[] = [];
const vaults: Vault[] = [];
afterAll(async () => {
  for (const vault of vaults) vault.close();
  for (const root of roots) await rm(root, { recursive: true, force: true });
});

async function reconcile(
  rows: CliopatriaRow[],
  entities: Record<string, unknown>,
  pages: Record<string, Page>,
) {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-identity-"));
  roots.push(root);
  const vault = new Vault(root);
  vaults.push(vault);
  return reconcilePolityQids({ vault, http: fakeHttp(entities, pages), today: TODAY }, rows);
}

describe("reconcilePolityQids", () => {
  test("the title's item replaces a QID that has no lifespan, in every slice", async () => {
    const rows = [
      row("Byzantine Empire", "Q900", "Byzantine Empire", 1395, 1401),
      row("Byzantine Empire", "Q900", "Byzantine Empire", 1440, 1467),
    ];
    const result = await reconcile(
      rows,
      { Q900: item("Q900"), Q12544: item("Q12544", 395, 1453) },
      { "Byzantine Empire": { qid: "Q12544" } },
    );
    expect(result.rows.map((entry) => entry.wikidata)).toEqual(["Q12544", "Q12544"]);
    expect(result.corrections).toEqual([
      { name: "Byzantine Empire", title: "Byzantine Empire", from: "Q900", to: "Q12544" },
    ]);
  });

  test("a more specific QID whose lifespan fits the drawn years is kept", async () => {
    const rows = [row("Japan", "Q188712", "Japan", 1868, 1945)];
    const result = await reconcile(
      rows,
      { Q188712: item("Q188712", 1868, 1947), Q17: item("Q17", -660) },
      { Japan: { qid: "Q17" } },
    );
    expect(result.rows[0]?.wikidata).toBe("Q188712");
    expect(result.corrections).toEqual([]);
  });

  test("a title on a disambiguation page never replaces the QID", async () => {
    const rows = [row("Rus", "Q1108445", "Rus", 882, 1240)];
    const result = await reconcile(
      rows,
      {
        Q1108445: item("Q1108445", undefined, undefined, ["Q3024240"]),
        Q5995412: item("Q5995412", 882, 1240),
      },
      { Rus: { qid: "Q5995412", disambiguation: true } },
    );
    expect(result.rows[0]?.wikidata).toBe("Q1108445");
    expect(result.corrections).toEqual([]);
  });

  test("refuses an item whose only P31 is a non-polity class and no dates", async () => {
    const rows = [row("Sultan", "Q43292", "Sultan", 1540, 1560)];
    const result = await reconcile(
      rows,
      { Q43292: item("Q43292", undefined, undefined, ["Q12737077"]) },
      { Sultan: { qid: "Q43292" } },
    );
    // The row loses its QID so the page names the polity from Cliopatria, not the concept.
    expect(result.rows[0]?.wikidata).toBeUndefined();
    expect(result.refused).toEqual([{ name: "Sultan", qid: "Q43292", label: "Q43292" }]);
  });

  test("keeps an item that carries an inception", async () => {
    const rows = [row("Kingdom", "Q101", "Kingdom", 1500, 1540)];
    const result = await reconcile(
      rows,
      { Q101: item("Q101", 1500) },
      { Kingdom: { qid: "Q101" } },
    );
    expect(result.rows[0]?.wikidata).toBe("Q101");
    expect(result.refused).toEqual([]);
  });

  test("keeps an item with no dates whose P31 is a polity class", async () => {
    const rows = [row("Realm", "Q102", "Realm", 1500, 1540)];
    const result = await reconcile(
      rows,
      { Q102: item("Q102", undefined, undefined, ["Q3024240"]) },
      { Realm: { qid: "Q102" } },
    );
    expect(result.rows[0]?.wikidata).toBe("Q102");
    expect(result.refused).toEqual([]);
  });

  test("lists a refused QID once however many drawn rows carry it", async () => {
    const rows = [
      row("Sultanate", "Q103", "Sultanate", 1500, 1540),
      row("Sultanate", "Q103", "Sultanate", 1540, 1560),
    ];
    const result = await reconcile(
      rows,
      { Q103: item("Q103", undefined, undefined, ["Q12737077"]) },
      { Sultanate: { qid: "Q103" } },
    );
    expect(result.refused).toEqual([{ name: "Sultanate", qid: "Q103", label: "Q103" }]);
    expect(result.rows.map((entry) => entry.wikidata)).toEqual([undefined, undefined]);
  });

  test("ignores a deprecated inception, so a date-less concept is still refused", async () => {
    const rows = [row("Concept", "Q105", "Concept", 1500, 1540)];
    const result = await reconcile(
      rows,
      {
        Q105: {
          id: "Q105",
          lastrevid: 1,
          labels: { en: { value: "Q105" } },
          claims: { P571: [year(1500, "deprecated")], P31: [classClaim("Q12737077")] },
        },
      },
      { Concept: { qid: "Q105" } },
    );
    expect(result.rows[0]?.wikidata).toBeUndefined();
    expect(result.refused).toEqual([{ name: "Concept", qid: "Q105", label: "Q105" }]);
  });

  test("keeps a row whose item Wikidata does not hold, refusing nothing", async () => {
    const rows = [row("Kingdom", "Q104", "Kingdom", 1500, 1540)];
    const result = await reconcile(
      rows,
      { Q104: { id: "Q104", missing: true } },
      { Kingdom: { qid: "Q104" } },
    );
    expect(result.rows[0]?.wikidata).toBe("Q104");
    expect(result.refused).toEqual([]);
  });
});

import { describe, expect, test } from "bun:test";
import { formatHistoricalDate, type HistoricalDate } from "@palimpsest/contracts";
import {
  type Coordinates,
  coordinates,
  type DatedName,
  datedNames,
  type HistoricalDateResult,
  imageFile,
  parseEntity,
  type RawTime,
  resolveDate,
  type Statement,
  type StatementValue,
  toHistoricalDate,
  type WikidataEntity,
} from "../src/sources";

const JULIAN = "http://www.wikidata.org/entity/Q1985786";
const GREGORIAN = "http://www.wikidata.org/entity/Q1985727";

async function loadEntity(name: string): Promise<WikidataEntity> {
  const file = Bun.file(new URL(`../../fixtures/wikidata/${name}.json`, import.meta.url));
  return parseEntity(await file.json());
}

function dateOf(entity: WikidataEntity, pid: string): HistoricalDate {
  const result: HistoricalDateResult = resolveDate(entity.claims[pid] ?? []);
  if (!result.ok) throw new Error(`expected ${pid} to resolve: ${result.reason}`);
  return result.date;
}

function firstValue(entity: WikidataEntity, pid: string): StatementValue | undefined {
  return entity.claims[pid]?.[0]?.value;
}

interface RawSnak {
  snaktype: string;
  datatype: string;
  datavalue?: unknown;
}

function timeSnak(time: string, precision = 9, calendar = GREGORIAN): RawSnak {
  return {
    snaktype: "value",
    datatype: "time",
    datavalue: { type: "time", value: { time, precision, calendarmodel: calendar } },
  };
}

function coordinateSnak(latitude: number, longitude: number): RawSnak {
  return {
    snaktype: "value",
    datatype: "globe-coordinate",
    datavalue: { type: "globecoordinate", value: { latitude, longitude } },
  };
}

function itemSnak(id: string, entityType = "item"): RawSnak {
  return {
    snaktype: "value",
    datatype: "wikibase-item",
    datavalue: { type: "wikibase-entityid", value: { "entity-type": entityType, id } },
  };
}

function monolingualSnak(text: string, language: string): RawSnak {
  return {
    snaktype: "value",
    datatype: "monolingualtext",
    datavalue: { type: "monolingualtext", value: { text, language } },
  };
}

function statement(
  rank: string,
  mainsnak: RawSnak,
  qualifiers?: Record<string, RawSnak[]>,
): unknown {
  return { rank, mainsnak, ...(qualifiers === undefined ? {} : { qualifiers }) };
}

function entityWith(pid: string, statements: unknown[]): WikidataEntity {
  return parseEntity({ id: "Q1", lastrevid: 1, claims: { [pid]: statements } });
}

const caesar = await loadEntity("Q1048");
const plato = await loadEntity("Q859");
const constantinople = await loadEntity("Q16869");
const timbuktu = await loadEntity("Q9427");

describe("parseEntity", () => {
  test("names an entity by its en label, else its mul label, else its English article", () => {
    const base = { id: "Q42891", lastrevid: 1 };
    const mul = parseEntity({ ...base, labels: { mul: { value: "Krishna" } } });
    expect(mul.label).toBe("Krishna");
    const both = parseEntity({
      ...base,
      labels: { en: { value: "Lord Krishna" }, mul: { value: "Krishna" } },
    });
    expect(both.label).toBe("Lord Krishna");
    const titled = parseEntity({
      ...base,
      sitelinks: { enwiki: { title: "Mercury (planet)" } },
    });
    expect(titled.label).toBe("Mercury");
    expect(parseEntity(base).label).toBeUndefined();
  });

  test("reads the fields the pipeline uses", () => {
    expect(caesar.qid).toBe("Q1048");
    expect(caesar.revision).toBe(2548779039);
    expect(caesar.label).toBe("Julius Caesar");
    expect(caesar.description).toBe("Roman general and dictator");
    expect(caesar.sitelinks.enwiki).toBe("Julius Caesar");
    expect(caesar.claims.P569).toHaveLength(4);
  });

  test("rejects an entity whose lastrevid is not a number", () => {
    expect(() => parseEntity({ id: "Q1", lastrevid: "1" })).toThrow();
  });

  test("rejects an entity whose lastrevid is not an integer", () => {
    expect(() => parseEntity({ id: "Q1", lastrevid: 1.5 })).toThrow();
  });
});

describe("parseEntity value routing", () => {
  test("a property-valued entityid is not an item", () => {
    const entity = entityWith("P31", [statement("normal", itemSnak("P31", "property"))]);
    expect(firstValue(entity, "P31")).toEqual({ kind: "other", datatype: "wikibase-item" });
  });

  test("an item entityid whose id is not a QID is not an item", () => {
    const entity = entityWith("P31", [statement("normal", itemSnak("P31"))]);
    expect(firstValue(entity, "P31")).toEqual({ kind: "other", datatype: "wikibase-item" });
  });

  test("an item entityid with a QID stays an item", () => {
    const entity = entityWith("P31", [statement("normal", itemSnak("Q42"))]);
    expect(firstValue(entity, "P31")).toEqual({ kind: "item", qid: "Q42" });
  });

  test("a wikibase-entityid without entity-type fails the parse", () => {
    const snak: RawSnak = {
      snaktype: "value",
      datatype: "wikibase-item",
      datavalue: { type: "wikibase-entityid", value: { id: "Q42" } },
    };
    expect(() => entityWith("P31", [statement("normal", snak)])).toThrow();
  });
});

describe("toHistoricalDate", () => {
  const timeValue = (time: string, precision: number, calendar = JULIAN): RawTime => ({
    time,
    precision,
    calendar,
  });

  test("refuses the year zero", () => {
    expect(toHistoricalDate(timeValue("+0000-00-00T00:00:00Z", 9), {}).ok).toBe(false);
  });

  test("refuses a precision too coarse to seat a year", () => {
    expect(toHistoricalDate(timeValue("+1453-00-00T00:00:00Z", 5), {}).ok).toBe(false);
  });

  test("lowers a day precision whose day digits are zero down to the month", () => {
    const result = toHistoricalDate(timeValue("-0100-07-00T00:00:00Z", 11), {});
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.precision).toBe("month");
    expect(result.date.month).toBe(7);
    expect(result.date.day).toBeUndefined();
  });

  test("refuses an unknown calendar model", () => {
    expect(
      toHistoricalDate(timeValue("+1453-01-01T00:00:00Z", 11, "http://example.org/Q1"), {}).ok,
    ).toBe(false);
  });

  test("refuses a year before the history span", () => {
    expect(toHistoricalDate(timeValue("-4000-00-00T00:00:00Z", 9), {}).ok).toBe(false);
  });
});

describe("resolveDate with the fixtures", () => {
  test("Caesar's birth is July 100 BCE at month precision, Julian and disputed", () => {
    const date = dateOf(caesar, "P569");
    expect(date).toEqual({
      year: -100,
      precision: "month",
      month: 7,
      calendar: "julian",
      qualifier: "disputed",
    });
    expect(formatHistoricalDate(date)).toBe("July 100 BCE (Julian) (disputed)");
  });

  test("Caesar's death is the Ides of March 44 BCE", () => {
    expect(formatHistoricalDate(dateOf(caesar, "P570"))).toBe("15 March 44 BCE (Julian)");
  });

  test("Plato's birth carries the sharper 428–427 BCE bounds", () => {
    const date = dateOf(plato, "P569");
    expect(date.between).toEqual({ earliest: -428, latest: -427 });
    expect(formatHistoricalDate(date)).toBe("428–427 BCE");
  });

  test("Plato's death carries the 348–347 BCE bounds", () => {
    expect(formatHistoricalDate(dateOf(plato, "P570"))).toBe("348–347 BCE");
  });

  test("Constantinople was founded in 330 and its empire ended in 1922", () => {
    expect(formatHistoricalDate(dateOf(constantinople, "P571"))).toBe("330");
    expect(formatHistoricalDate(dateOf(constantinople, "P576"))).toBe("1922");
  });

  test("several dates at the chosen rank are marked disputed", () => {
    const entity = parseEntity({
      id: "Q1",
      lastrevid: 1,
      claims: {
        P569: [
          {
            rank: "normal",
            mainsnak: {
              snaktype: "value",
              datatype: "time",
              datavalue: {
                type: "time",
                value: { time: "+1500-00-00T00:00:00Z", precision: 9, calendarmodel: GREGORIAN },
              },
            },
          },
          {
            rank: "normal",
            mainsnak: {
              snaktype: "value",
              datatype: "time",
              datavalue: {
                type: "time",
                value: { time: "+1510-00-00T00:00:00Z", precision: 9, calendarmodel: GREGORIAN },
              },
            },
          },
        ],
      },
    });
    const result = resolveDate(entity.claims.P569 ?? []);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.year).toBe(1500);
    expect(result.date.qualifier).toBe("disputed");
  });

  test("a presumably (Q18122778) qualifier reads as circa", () => {
    const entity = entityWith("P569", [
      statement("normal", timeSnak("+1500-00-00T00:00:00Z"), { P1480: [itemSnak("Q18122778")] }),
    ]);
    const result = resolveDate(entity.claims.P569 ?? []);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.qualifier).toBe("circa");
  });

  test("an unrelated P1480 value leaves the qualifier undefined", () => {
    const entity = entityWith("P569", [
      statement("normal", timeSnak("+1500-00-00T00:00:00Z"), { P1480: [itemSnak("Q123")] }),
    ]);
    const result = resolveDate(entity.claims.P569 ?? []);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.qualifier).toBeUndefined();
  });

  test("a deprecated statement neither wins nor marks the date disputed", () => {
    const entity = entityWith("P569", [
      statement("normal", timeSnak("+1453-00-00T00:00:00Z")),
      statement("deprecated", timeSnak("+1200-00-00T00:00:00Z")),
    ]);
    const result = resolveDate(entity.claims.P569 ?? []);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.year).toBe(1453);
    expect(result.date.qualifier).toBeUndefined();
  });
});

describe("resolveDate failure and fallback", () => {
  test("an empty statement list cannot resolve", () => {
    expect(resolveDate([]).ok).toBe(false);
  });

  test("an all-deprecated list cannot resolve", () => {
    const statements: Statement[] =
      entityWith("P569", [
        statement("deprecated", timeSnak("+1400-00-00T00:00:00Z")),
        statement("deprecated", timeSnak("+1410-00-00T00:00:00Z")),
      ]).claims.P569 ?? [];
    expect(resolveDate(statements).ok).toBe(false);
  });

  test("a preferred statement that cannot convert falls back to the normals", () => {
    const statements: Statement[] =
      entityWith("P569", [
        statement("preferred", timeSnak("+0000-00-00T00:00:00Z")),
        statement("normal", timeSnak("+1453-00-00T00:00:00Z")),
      ]).claims.P569 ?? [];
    const result = resolveDate(statements);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.date.year).toBe(1453);
  });
});

describe("datedNames", () => {
  test("Constantinople's Greek name carries the span it was used for", () => {
    const name: DatedName | undefined = datedNames(constantinople).find(
      (entry) => entry.name === "Βυζάντιον",
    );
    expect(name).toBeDefined();
    if (name === undefined) throw new Error("expected the Greek name");
    expect(name.lang).toBe("grc");
    expect(name.span?.start?.year).toBe(-657);
    expect(name.span?.end?.year).toBe(330);
  });

  test("a span that ends before it starts is dropped, but the name stays", () => {
    const entity = entityWith("P1448", [
      statement("normal", monolingualSnak("Test name", "en"), {
        P580: [timeSnak("+1500-00-00T00:00:00Z")],
        P582: [timeSnak("+1400-00-00T00:00:00Z")],
      }),
    ]);
    const names: DatedName[] = datedNames(entity);
    expect(names).toHaveLength(1);
    expect(names[0]?.name).toBe("Test name");
    expect(names[0]?.span).toBeUndefined();
  });
});

describe("imageFile", () => {
  test("the preferred image wins over a normal one", () => {
    expect(imageFile(timbuktu)).toBe("Timbuktu Mosque Sankore.jpg");
  });

  test("an item with only normal-rank images gets the first", () => {
    expect(imageFile(caesar)).toBe("Retrato de Julio César (26724093101) (cropped).jpg");
  });

  test("an item without P18 has no image", () => {
    expect(
      imageFile(entityWith("P625", [statement("normal", coordinateSnak(1, 2))])),
    ).toBeUndefined();
  });
});

describe("coordinates", () => {
  test("Timbuktu's best-ranked site sits inside Mali", () => {
    const point = coordinates(timbuktu);
    expect(point).toBeDefined();
    if (point === undefined) throw new Error("expected coordinates");
    expect(point.latitude).toBeGreaterThanOrEqual(16);
    expect(point.latitude).toBeLessThanOrEqual(17.5);
    expect(point.longitude).toBeGreaterThanOrEqual(-3.5);
    expect(point.longitude).toBeLessThanOrEqual(-2.5);
  });

  test("Timbuktu carries English and French sitelinks", () => {
    expect(timbuktu.sitelinks.enwiki).toBe("Timbuktu");
    expect(timbuktu.sitelinks.frwiki).toBe("Tombouctou");
  });

  test("Constantinople's preferred coordinate wins over its normal one", () => {
    const preferred = (constantinople.claims.P625 ?? []).find(
      (s) => s.rank === "preferred" && s.value.kind === "coordinate",
    );
    if (preferred === undefined || preferred.value.kind !== "coordinate") {
      throw new Error("expected a preferred coordinate statement");
    }
    const point: Coordinates | undefined = coordinates(constantinople);
    expect(point).toEqual({
      latitude: preferred.value.latitude,
      longitude: preferred.value.longitude,
    });
  });

  test("rank picks the preferred point even when a normal one is listed first", () => {
    const entity = entityWith("P625", [
      statement("normal", coordinateSnak(10, 20)),
      statement("preferred", coordinateSnak(30, 40)),
    ]);
    expect(coordinates(entity)).toEqual({ latitude: 30, longitude: 40 });
  });
});

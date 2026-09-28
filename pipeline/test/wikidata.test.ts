import { describe, expect, test } from "bun:test";
import { formatHistoricalDate, type HistoricalDate } from "@palimpsest/contracts";
import {
  coordinates,
  datedNames,
  parseEntity,
  resolveDate,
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
  const result = resolveDate(entity.claims[pid] ?? []);
  if (!result.ok) throw new Error(`expected ${pid} to resolve: ${result.reason}`);
  return result.date;
}

const caesar = await loadEntity("Q1048");
const plato = await loadEntity("Q859");
const constantinople = await loadEntity("Q16869");
const timbuktu = await loadEntity("Q9427");

describe("parseEntity", () => {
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
});

describe("toHistoricalDate", () => {
  const timeValue = (time: string, precision: number, calendar = JULIAN) => ({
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
});

describe("datedNames", () => {
  test("Constantinople's Greek name carries the span it was used for", () => {
    const name = datedNames(constantinople).find((entry) => entry.name === "Βυζάντιον");
    expect(name).toBeDefined();
    if (name === undefined) throw new Error("expected the Greek name");
    expect(name.lang).toBe("grc");
    expect(name.span?.start?.year).toBe(-657);
    expect(name.span?.end?.year).toBe(330);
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
});

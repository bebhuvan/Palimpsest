import { type HistoricalDate, HistoricalDateSchema, YearSchema } from "@palimpsest/schema";
import { expect, it } from "vitest";
import { asTold, lifeDates, withoutYears } from "../src/compile/people-dates.ts";

const date = (year: number, more: Partial<HistoricalDate> = {}) =>
  HistoricalDateSchema.parse({ year, precision: "year", calendar: "gregorian", ...more });
const at = YearSchema.parse(500);
const between = { earliest: YearSchema.parse(350), latest: YearSchema.parse(550) };

it("writes a life in years, whatever the source knows of days and calendars", () => {
  const birth = date(1405, { precision: "day", month: 5, day: 6 });
  const death = date(1468, { precision: "day", month: 1, day: 17, calendar: "julian" });
  expect(lifeDates(birth, death, at)).toBe("1405–1468 CE");
  expect(lifeDates(date(-59), date(17), at)).toBe("59 BCE–17 CE");
  const circa = { qualifier: "circa" } as const;
  expect(lifeDates(date(-544, circa), date(-496, circa), at)).toBe("c. 544–c. 496 BCE");
});

it("claims no more than the source does", () => {
  const century = { precision: "century" } as const;
  expect(lifeDates(date(1350, century), date(1429), at)).toBe("d. 1429 CE");
  expect(lifeDates(date(-550, century), date(-450, century), at)).toBe("6th–5th century BCE");
  expect(lifeDates(date(-550, century), date(-510, century), at)).toBe("6th century BCE");
  expect(lifeDates(date(450, { between }), date(450, { between }), at)).toBe("5th century CE");
  expect(lifeDates(undefined, undefined, at)).toBe("fl. c. 500 CE");
});

it("drops the years a role or an office carries", () => {
  expect(withoutYears("Albanian noble and military commander (1405–1468)")).toBe(
    "Albanian noble and military commander",
  );
  expect(withoutYears("king of Joseon (1494 CE–1506 CE); prince")).toBe("king of Joseon; prince");
});

it("dates a life as the profile tells it, in the heading and the facts alike", () => {
  const facts = [
    { label: "Born", value: "1339 CE" },
    { label: "Died", value: "20 June 1399 CE (Julian)" },
    { label: "Occupation", value: "king" },
  ];
  const life = { birth: date(1339), death: date(1399) };
  const barquq = asTold("barquq", life, facts);
  expect(lifeDates(barquq.birth, barquq.death, at)).toBe("c. 1336–1399 CE");
  expect(barquq.facts.map((f) => f.value)).toEqual(["c. 1336 CE", facts[1]?.value, "king"]);
  // No birth year can be given for Seljuk, so neither place gives one.
  const seljuk = asTold("seljuk", life, facts);
  expect(lifeDates(seljuk.birth, seljuk.death, at)).toBe("d. c. 1008 CE");
  expect(seljuk.facts.map((f) => f.label)).toEqual(["Died", "Occupation"]);
  expect(asTold("someone-else", life, facts)).toEqual({ ...life, facts });
});

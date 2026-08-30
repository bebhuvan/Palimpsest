// Click → honest-gap sidebar (P1 ⑫). The sidebar assembles a place skeleton from
// the clicked tile feature's pinned properties — the client never invents data,
// and a feature it cannot read is reported as unreadable, never guessed into
// shape. Ordering is the owner's ⑫ decision: most specific (shortest span) first.
import { describe, expect, test } from "bun:test";
import {
  clickedPolities,
  formatSpanBound,
  type PolitySkeleton,
  parsePolity,
  polityKey,
  spanNote,
} from "../../apps/web/src/lib/place";

const ottomans: PolitySkeleton = {
  name: "Ottoman Empire",
  fromYear: 1299,
  toYear: 1573,
  wikidata: "Q125954",
};

describe("parsePolity", () => {
  test("reads the pinned tile properties", () => {
    expect(
      parsePolity({
        name: "Ottoman Empire",
        type: "POLITY",
        fromYear: 1299,
        toYear: 1573,
        wikidata: "Q125954",
      }),
    ).toEqual(ottomans);
  });

  test("tolerates a missing or malformed wikidata id (4 rows have none)", () => {
    expect(parsePolity({ name: "X", type: "POLITY", fromYear: 1, toYear: 2 })?.wikidata).toBeNull();
    expect(
      parsePolity({ name: "X", type: "POLITY", fromYear: 1, toYear: 2, wikidata: "human" })
        ?.wikidata,
    ).toBeNull();
  });

  test("carries unicode names verbatim (361 Cliopatria names are non-ASCII)", () => {
    expect(
      parsePolity({ name: "Janapada of Aśmaka", type: "POLITY", fromYear: -600, toYear: -300 }),
    ).toEqual({ name: "Janapada of Aśmaka", fromYear: -600, toYear: -300, wikidata: null });
  });

  test("refuses non-polity rows, unusable names, bad years, inverted spans", () => {
    expect(parsePolity({ name: "X", type: "RELATION", fromYear: 1, toYear: 2 })).toBeNull();
    expect(parsePolity({ type: "POLITY", fromYear: 1, toYear: 2 })).toBeNull();
    expect(parsePolity({ name: "  ", type: "POLITY", fromYear: 1, toYear: 2 })).toBeNull();
    expect(parsePolity({ name: "X", type: "POLITY", fromYear: 1.5, toYear: 2 })).toBeNull();
    expect(parsePolity({ name: "X", type: "POLITY", fromYear: 3, toYear: 2 })).toBeNull();
  });
});

describe("formatSpanBound", () => {
  test("keeps the calendar's BCE/CE wording and reports a recorded zero honestly", () => {
    expect(formatSpanBound(-3400)).toBe("3400 BCE");
    expect(formatSpanBound(1543)).toBe("1543 CE");
    expect(formatSpanBound(0)).toBe("0 (as recorded)");
  });
});

describe("spanNote", () => {
  test("inside the span: the dated join says the polity is on the map this year", () => {
    expect(spanNote(ottomans, 1543)).toBe("attested 1299 CE – 1573 CE; on the map in 1543 CE");
  });

  test("outside the span: the dated join says it has slipped off this year's map", () => {
    expect(spanNote(ottomans, -100)).toBe("attested 1299 CE – 1573 CE; not on the map in 100 BCE");
  });

  test("a single-year span reads as a single year, not a degenerate range", () => {
    expect(spanNote({ ...ottomans, fromYear: 1543, toYear: 1543 }, 1543)).toBe(
      "attested 1543 CE only; on the map in 1543 CE",
    );
  });

  test("year 0 does not exist and is refused, as everywhere on the timeline", () => {
    expect(() => spanNote(ottomans, 0)).toThrow(/year 0/);
  });
});

describe("clickedPolities", () => {
  test("parses, collapses tile-boundary duplicates, orders most specific first, counts unreadable", () => {
    const click = [
      // same feature returned twice — once per vector tile it spans
      { name: "Ottoman Empire", type: "POLITY", fromYear: 1299, toYear: 1573, wikidata: "Q125954" },
      { name: "Ottoman Empire", type: "POLITY", fromYear: 1299, toYear: 1573, wikidata: "Q125954" },
      // an overlapping subject polity — shorter span, so it leads
      { name: "Karaman", type: "POLITY", fromYear: 1250, toYear: 1487 },
      // a row the client cannot read — counted, never guessed
      { name: "Broken", type: "RELATION", fromYear: 1, toYear: 2 },
    ];
    const { polities, unreadable } = clickedPolities(click);
    expect(unreadable).toBe(1);
    expect(polities.map((p) => p.name)).toEqual(["Karaman", "Ottoman Empire"]);
  });

  test("same name at different spans are genuinely distinct rows and both survive", () => {
    const click = [
      { name: "Egypt", type: "POLITY", fromYear: -3000, toYear: -343 },
      { name: "Egypt", type: "POLITY", fromYear: 1517, toYear: 1914 },
    ];
    const { polities, unreadable } = clickedPolities(click);
    expect(unreadable).toBe(0);
    expect(polities).toEqual([
      { name: "Egypt", fromYear: 1517, toYear: 1914, wikidata: null },
      { name: "Egypt", fromYear: -3000, toYear: -343, wikidata: null },
    ]);
    // and their keys are distinct — the panel's keyed each must never collide
    expect(polityKey(polities[0]!)).not.toBe(polityKey(polities[1]!));
  });

  test("equal spans break ties by name, deterministically", () => {
    const { polities } = clickedPolities([
      { name: "B", type: "POLITY", fromYear: 100, toYear: 200 },
      { name: "A", type: "POLITY", fromYear: 100, toYear: 200 },
    ]);
    expect(polities.map((p) => p.name)).toEqual(["A", "B"]);
  });

  test("a click on nothing yields an empty skeleton, honestly", () => {
    expect(clickedPolities([])).toEqual({ polities: [], unreadable: 0 });
  });
});

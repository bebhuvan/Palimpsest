import type { BridgeCard, Dossier, PolityBrief } from "@palimpsest/schema";
import { describe, expect, it } from "vitest";
import { ageIn, bridgeNote, splitCausalBeats } from "../src/lib/dossier-view.ts";
import { bridgeView, polityToneExpression } from "../src/lib/glaze.ts";
import { buildRealmTimeline } from "../src/lib/realm-timeline.ts";
import { searchHitHref } from "../src/lib/search-href.ts";
import { findNearestSeaBasin } from "../src/lib/seas.ts";

const card = (over: Partial<BridgeCard>): BridgeCard => ({
  slug: "x",
  title: "X",
  subtitle: "Y",
  eraLabel: "Z",
  focalYear: -10,
  region: "europe",
  whyRelated: "Unexpected Rhyme via winter across centuries and continents.",
  ...over,
});

describe("Glaze reading rules", () => {
  it("splits causal beats only when all four markers appear in order", () => {
    const beats = splitCausalBeats(
      "Trigger: monsoon reversal. Mechanism: a round trip ate a year. Shockwave: factors lent alone. Echo: joint-stock capital.",
    );
    expect(beats?.map((b) => b.label)).toEqual([
      "Trigger",
      "How it worked",
      "What followed",
      "What lasted",
    ]);
    expect(beats?.[0]?.text).toBe("Monsoon reversal.");
    expect(splitCausalBeats("Echo: late. Trigger: early. Mechanism: m. Shockwave: s.")).toBeNull();
    expect(splitCausalBeats("Trigger: only one marker here.")).toBeNull();
  });

  it("hides single-word rhymes, never shows rhyme template text, and counts across year zero", () => {
    expect(
      bridgeView(card({ bridgeKind: "unexpected-rhyme", sharedSignal: "Shared thread: winter" })),
    ).toBeNull();
    expect(
      bridgeView(
        card({ bridgeKind: "unexpected-rhyme", sharedSignal: "Shared thread: Byzantine Empire" }),
      )?.tag,
    ).toBe("Unexpected rhyme: Byzantine Empire");
    expect(bridgeNote(card({ bridgeKind: "unexpected-rhyme" }), 10)).toBe("19 years apart");
    expect(ageIn(5, -5)).toBe(9);
  });

  it("makes tone 0 the map fallback so the largest list is never inlined", () => {
    expect(polityToneExpression([["A", "B"], ["C"], [], [], [], [], [], []])).toEqual([
      "match",
      ["get", "name"],
      ["C"],
      "#C4E1D5",
      "#C5D1EE",
    ]);
  });

  it("matches open-ocean coordinates to named sea basins and curated trail slugs", () => {
    const med = findNearestSeaBasin([16, 35]);
    expect(med.name).toBe("Mediterranean Sea");
    expect(med.trailSlugs.length).toBeGreaterThanOrEqual(2);

    const arabian = findNearestSeaBasin([62, 15]);
    expect(arabian.name).toBe("Arabian Sea");
    expect(arabian.trailSlugs).toContain("monsoon-mosque-and-script");

    const pacific = findNearestSeaBasin([-150, 10]);
    expect(pacific.name).toBe("Pacific Ocean");
  });

  it("routes slugged polity search hits to the Realm Almanac broadsheet and keeps coord fallback otherwise", () => {
    expect(
      searchHitHref({
        id: "polity:mughal-empire",
        kind: "polity",
        title: "Mughal Empire",
        subtitle: "South Asia",
        slug: "mughal-empire",
        coords: [77.2, 28.6],
        year: 1600,
      }),
    ).toBe("/polity?slug=mughal-empire");
    expect(
      searchHitHref({
        id: "polity:unknown",
        kind: "polity",
        title: "Unknown Polity",
        subtitle: "Unknown",
        coords: [77.2, 28.6],
        year: 1500,
      }),
    ).toBe("/?ground=28.6,77.2&year=1500&lens=peoples");
  });

  it("keeps a story's own lineage and court figures out of a realm's ruler list", () => {
    const brief = {
      name: "Mughal Empire",
      from: 1526,
      to: 1858,
      rulers: [],
      turningPoints: [],
      almanac: {
        warsAndShocks: [],
        rulerProfiles: [
          { name: "Akbar", role: "Third Mughal emperor", reignLabel: "r. 1556–1605 CE" },
          {
            name: "Gulbadan Begum",
            role: "Mughal princess and chronicler",
            reignLabel: "1523–1603 CE",
          },
        ],
      },
    } as unknown as PolityBrief;
    const dossier = {
      lineageKind: "dynasty",
      dynastyTree: [
        {
          id: "s",
          name: "Shahaji Bhonsle",
          role: "Maratha general",
          reignLabel: "1624–1664",
          startYear: 1624,
          endYear: 1664,
        },
      ],
    } as unknown as Dossier;
    const rulers = buildRealmTimeline({ brief, dossier }).rulers;
    expect(rulers.map((r) => [r.name, r.isReign])).toEqual([
      ["Gulbadan Begum", false],
      ["Akbar", true],
    ]);
  });
});

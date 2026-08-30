// Entity mentions (P1 ⑭): the door universe of the reader-visible pages, walked
// into per-door drafts — names, kind hints, when hints, dated joins. This is
// the deterministic input the entity compiler assembles records from; the
// I3 completeness story starts here (universe ⊆ records must hold exactly).
import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import type { LensMapSnapshot, PlaceMomentSidebar, YearDossier } from "@palimpsest/contracts";
import { collectEntityDrafts } from "../src/compose/entity";
import { loadGoldenChronicles } from "../src/fixtures";

const year = (await Bun.file(
  new URL("../../fixtures/dream/year-1543.json", import.meta.url),
).json()) as YearDossier;
const place = (await Bun.file(
  new URL("../../fixtures/dream/place-constantinople-1453.json", import.meta.url),
).json()) as PlaceMomentSidebar;
const lens = (await Bun.file(
  new URL("../../fixtures/dream/crisis-1349.json", import.meta.url),
).json()) as LensMapSnapshot;

const chronicle1543 = (
  await loadGoldenChronicles(
    fileURLToPath(new URL("../../fixtures/golden/chronicles", import.meta.url)),
  )
).find((c) => c.year === 1543)!;

const PAGES = {
  year: "year/1543",
  place: "place/constantinople/1453",
  lens: "lens/crisis/1349",
} as const;

function drafts() {
  return collectEntityDrafts(
    year,
    PAGES.year,
    place,
    PAGES.place,
    lens,
    PAGES.lens,
    chronicle1543,
    // Owner-approved kinds for doors no record context can classify — the
    // identity file carries these in production.
    {
      "catherine-parr": { kind: "person" },
      "act-for-the-advancement-of-true-religion": { kind: "work" },
      "de-humani-corporis-fabrica": { kind: "work" },
      "de-revolutionibus": { kind: "work" },
      "the-grounde-of-artes": { kind: "work" },
      "fall-of-constantinople-1453": { name: "The Fall of Constantinople", kind: "event" },
      "fall-of-szekesfehervar": { name: "The Fall of Székesfehérvár", kind: "event" },
      "ottoman-capture-of-esztergom": { name: "The Ottoman capture of Esztergom", kind: "event" },
      "battle-of-wayna-daga": { name: "The Battle of Wayna Daga", kind: "conflict" },
      "battle-of-muros-bay": { name: "The Battle of Muros Bay", kind: "conflict" },
      "siege-of-nice": { name: "The Siege of Nice", kind: "conflict" },
      "siege-of-constantinople-1453": { name: "The Siege of Constantinople", kind: "conflict" },
      "ottoman-fleet-wintering-at-toulon": {
        name: "The Ottoman fleet wintering at Toulon",
        kind: "event",
      },
      "toulon-wintering": {
        name: "The Toulon wintering",
        kind: "event",
        note: "the fleet overwintered in French waters, 1543–44",
      },
      "hagia-sophia": {
        kind: "structure",
        note: "became the sultan's Great Mosque after the fall, 1453",
      },
      "rumeli-hisari": { name: "Rumeli Hisarı", kind: "structure" },
      "wayna-daga": { name: "Wayna Daga", kind: "place" },
    },
  );
}

describe("collectEntityDrafts", () => {
  it("covers exactly the 54-door universe of the three reader-visible pages", () => {
    const list = drafts();
    expect(list).toHaveLength(54);
    const ids = list.map((d) => d.door);
    expect(new Set(ids).size).toBe(54);
    expect([...ids].sort()).toEqual(ids); // deterministic order
  });

  it("gives every door a display name and at least one dated join (I1 reachable)", () => {
    for (const d of drafts()) {
      expect(d.name, `no name for ${d.door}`).toBeTruthy();
      expect(d.joins.length, `no joins for ${d.door}`).toBeGreaterThan(0);
      for (const j of d.joins) {
        expect(Object.values(PAGES) as string[]).toContain(j.page);
        expect(j.note.length).toBeGreaterThan(0);
      }
    }
  });

  it("derives the kind from the most specific mention context", () => {
    const byDoor = new Map(drafts().map((d) => [d.door, d]));
    expect(byDoor.get("charles-v")?.kind).toBe("person");
    expect(byDoor.get("constantinople")?.kind).toBe("place");
    expect(byDoor.get("byzantine-empire")?.kind).toBe("polity");
    expect(byDoor.get("italian-war-1542-1546")?.kind).toBe("conflict");
    expect(byDoor.get("black-death")?.kind).toBe("epidemic");
  });

  it("lets the owner's name correction beat a mention-derived name", () => {
    const waynaDaga = drafts().find((d) => d.door === "wayna-daga");
    expect(waynaDaga?.name).toBe("Wayna Daga");
  });

  it("carries the date lines the pages assert, rulers first", () => {
    const byDoor = new Map(drafts().map((d) => [d.door, d]));
    expect(byDoor.get("charles-v")?.when).toBe("r. 1519–1556");
    expect(byDoor.get("byzantine-empire")?.when).toBe("330–1453");
    const born = byDoor.get("tokugawa-ieyasu");
    expect(born?.when).toBe("31 January 1543");
    expect(
      born?.joins.some((j) => j.note.includes("31 January") && j.note.includes("Okazaki")),
    ).toBe(true);
  });

  it("prefers the richest line as the standing-note candidate (constellation blurb)", () => {
    const byDoor = new Map(drafts().map((d) => [d.door, d]));
    const xi = byDoor.get("constantine-xi");
    expect(xi?.summaryNote).toContain("last Byzantine emperor");
  });

  it("compiles a join from the year page's state rows", () => {
    const byDoor = new Map(drafts().map((d) => [d.door, d]));
    const war = byDoor.get("italian-war-1542-1546");
    expect(war?.joins.some((j) => j.page === "year/1543" && j.note.includes("France"))).toBe(true);
  });
});

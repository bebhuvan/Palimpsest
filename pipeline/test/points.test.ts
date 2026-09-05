// Entity point layers (P3 ㉓): lens matching from evidence classes, honest
// darks, deterministic order, coords-in-frame — and no invented doors.
import { describe, expect, it } from "bun:test";
import { buildPointLayers, type PointLayerInput } from "../src/compose/points";

const input: PointLayerInput = {
  places: [
    {
      slug: "constantinople",
      label: "Constantinople",
      moment: 1453,
      lon: 28.98,
      lat: 41.01,
      people: [
        { domains: ["rulers"] },
        { domains: ["clergy", "thinkers"] },
        { domains: ["unrecorded"] },
      ],
      events: [{ kind: "conflict" }, { kind: "work" }],
    },
    {
      slug: "edirne",
      label: "Edirne",
      moment: 1700,
      // no coords: never rendered, never counted
      people: [{ domains: ["rulers"] }],
      events: [{ kind: "conflict" }],
    },
    {
      slug: "helsinki",
      label: "Helsinki",
      moment: 1900,
      lon: 24.94,
      lat: 60.17,
      people: [{ domains: ["unrecorded"] }],
      events: [],
    },
  ],
};

describe("buildPointLayers (㉓)", () => {
  const layers = buildPointLayers(input);
  const byLens = new Map(layers.layers.map((l) => [l.lens, l.points]));

  it("matches evidence classes to lens layers, coords required", () => {
    expect(byLens.get("power-conflict")?.map((p) => p.slug)).toEqual(["constantinople"]);
    expect(byLens.get("knowledge-ideas")?.map((p) => p.slug)).toEqual(["constantinople"]);
    expect(byLens.get("belief-meaning")?.map((p) => p.slug)).toEqual(["constantinople"]);
    expect(byLens.get("society-culture")).toEqual([]);
    expect(byLens.get("exchange-movement")).toEqual([]);
    expect(byLens.get("crisis-catastrophe")).toEqual([]);
  });

  it("a place with no matching evidence stays out of every layer (honest dark)", () => {
    expect(byLens.get("power-conflict")?.some((p) => p.slug === "helsinki")).toBe(false);
  });

  it("counts people, conflicts and works per place", () => {
    const point = byLens.get("power-conflict")?.[0];
    expect(point).toMatchObject({ people: 3, conflicts: 1, works: 1 });
  });

  it("is deterministic under input shuffle", () => {
    const shuffled: PointLayerInput = {
      places: [...input.places].reverse(),
    };
    expect(JSON.stringify(buildPointLayers(shuffled))).toBe(JSON.stringify(layers));
  });

  it("every point stays inside the published map frame", () => {
    for (const layer of layers.layers) {
      for (const point of layer.points) {
        expect(point.lon).toBeGreaterThanOrEqual(-180);
        expect(point.lon).toBeLessThanOrEqual(180);
        expect(point.lat).toBeGreaterThanOrEqual(-56);
        expect(point.lat).toBeLessThanOrEqual(88);
      }
    }
  });
});

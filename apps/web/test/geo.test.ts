import { describe, expect, test } from "bun:test";
import { frame, LAND_VIEWBOX, project } from "../src/lib/geo";

describe("project", () => {
  test("Greenwich on the equator sits at the map's centre", () => {
    const dot = project({ lat: 0, lon: 0 });
    expect(dot.x).toBeCloseTo(500);
    expect(dot.y).toBeCloseTo((88 / 144) * 400, 5);
  });

  test("latitudes outside the backdrop clamp to its edges", () => {
    expect(project({ lat: 89.5, lon: 10 }).y).toBe(0);
    expect(project({ lat: -90, lon: 10 }).y).toBe(400);
    expect(project({ lat: -56, lon: 10 }).y).toBeCloseTo(400, 5);
  });

  test("longitude maps across the full width", () => {
    expect(project({ lat: 0, lon: -180 }).x).toBe(0);
    expect(project({ lat: 0, lon: 180 }).x).toBe(1000);
  });
});

describe("frame", () => {
  test("no points shows the whole map", () => {
    expect(frame([])).toEqual({ x: 0, y: 0, width: 1000, height: 400 });
  });

  test("a single point yields a centred 200×80 frame", () => {
    const rect = frame([project({ lat: 0, lon: 0 })]);
    expect(rect.width).toBe(200);
    expect(rect.height).toBe(80);
    expect(rect.x).toBe(400);
    expect(rect.y).toBeCloseTo((88 / 144) * 400 - 40, 5);
    expect(rect.x + rect.width / 2).toBeCloseTo(500, 5);
  });

  test("a single point near the map's edge shifts inside", () => {
    const rect = frame([project({ lat: 0, lon: 179 })]);
    expect(rect.x).toBe(800);
    expect(rect.x + rect.width).toBe(1000);
    expect(rect.x + rect.width / 2).toBeCloseTo(900, 5);
  });

  test("a single point near the bottom edge shifts up", () => {
    const rect = frame([{ x: 500, y: 395 }]);
    expect(rect.y).toBe(320);
    expect(rect.y + rect.height).toBe(400);
  });

  test("points spanning the world fill the whole map", () => {
    const rect = frame([project({ lat: -90, lon: -180 }), project({ lat: 89, lon: 180 })]);
    expect(rect).toEqual({ x: 0, y: 0, width: 1000, height: 400 });
  });

  test("every frame keeps the exact 5:2 ratio inside the map", () => {
    const cases = [
      [project({ lat: 42, lon: -8 }), project({ lat: 41.9, lon: -8.1 })],
      [project({ lat: 51.5, lon: 0 }), project({ lat: 48.8, lon: 2.3 })],
      [project({ lat: -34, lon: 151 }), project({ lat: -37.8, lon: 145 })],
      [project({ lat: 64, lon: -21 }), project({ lat: 65, lon: 25 })],
    ];
    for (const rect of cases.map((points) => frame(points))) {
      expect(rect.width / rect.height).toBeCloseTo(2.5, 9);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(1000);
      expect(rect.y + rect.height).toBeLessThanOrEqual(400);
    }
  });

  test("LAND_VIEWBOX matches the backdrop file's geometry", () => {
    expect(LAND_VIEWBOX).toEqual({ width: 1000, height: 400 });
  });
});

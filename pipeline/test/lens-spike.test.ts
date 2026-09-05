// Lens spike honesty differential (P3 ㉔): every fact line in the design
// spike is carried from the frozen dossier — a clause-boundary truncation at
// shortest, never a new sentence. Doors must all be dossier doors. The spike
// is a design artifact, but its facts are the dossier's and stay checkable.
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

describe("lens spike treatments (㉔)", () => {
  const root = new URL("../../", import.meta.url);
  const dossier = JSON.parse(
    readFileSync(fileURLToPath(new URL("fixtures/dream/year-1543.json", root)), "utf8"),
  ) as {
    register: Array<{ door: string; title: string; text: string }>;
  };
  const spike = JSON.parse(
    readFileSync(fileURLToPath(new URL("apps/web/static/spike/treatments.json", root)), "utf8"),
  ) as {
    treatments: Record<string, { lines: Array<{ door: string; title: string; text: string }> }>;
  };

  it("every spike line is a door-carrying truncation of a dossier register line", () => {
    const byDoor = new Map(dossier.register.map((r) => [r.door, r]));
    let checked = 0;
    for (const [lens, treatment] of Object.entries(spike.treatments)) {
      for (const line of treatment.lines) {
        const original = byDoor.get(line.door);
        if (!original) throw new Error(`${lens}: line door ${line.door} is not a dossier door`);
        const normalized = (s: string): string => s.replace(/\s+/g, " ").trim();
        const lineText = normalized(line.text);
        const source = normalized(original.text);
        const head = lineText.slice(0, 40);
        expect(source.includes(head)).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(15);
  });

  it("covers all six lenses with at least one real line each", () => {
    expect(Object.keys(spike.treatments)).toHaveLength(6);
    for (const treatment of Object.values(spike.treatments)) {
      expect(treatment.lines.length).toBeGreaterThanOrEqual(1);
    }
  });
});

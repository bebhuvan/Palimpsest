// The lane's editorial input is structure only. structureFromDossier reads the
// frozen dream dossier for the page's skeleton — register lines, allowed doors,
// state/thread specs — and must never carry dream prose into a lane run.
import { describe, expect, test } from "bun:test";
import { YearDossierSchema } from "@palimpsest/contracts/schemas";
import { structureFromDossier } from "../src/prose/year";

const dream = YearDossierSchema.parse(
  JSON.parse(await Bun.file("fixtures/dream/year-1543.json").text()),
);

describe("structureFromDossier", () => {
  const built = structureFromDossier(dream);

  test("carries every register line's door, title and lens", () => {
    expect(built.structure.registerLines.length).toBe(dream.register.length);
    expect(built.structure.registerLines[0]).toMatchObject({
      door: dream.register[0]?.door,
      title: dream.register[0]?.title,
      lens: dream.register[0]?.lens,
    });
  });

  test("allowed doors span register, subjects, cites, state and threads", () => {
    const doors = new Set(built.structure.allowedDoors.map((d) => d.door));
    for (const cell of dream.register) expect(doors.has(cell.door)).toBe(true);
    for (const s of dream.lede.subjects) expect(doors.has(s.door)).toBe(true);
    for (const t of dream.throughlines)
      for (const c of t.cites) expect(doors.has(c.door)).toBe(true);
    for (const r of dream.state.rulers) expect(doors.has(r.door)).toBe(true);
    for (const w of dream.state.wars) expect(doors.has(w.door)).toBe(true);
    for (const p of dream.threads.places) expect(doors.has(p.door)).toBe(true);
  });

  test("carries no dream prose: no lede, throughline or register text", () => {
    const serialized = JSON.stringify(built);
    expect(serialized).not.toContain(dream.lede.text.slice(0, 40));
    expect(serialized).not.toContain(dream.throughlines[0]?.text.slice(0, 40));
    expect(serialized).not.toContain(dream.register[0]?.text.slice(0, 40));
  });

  test("editorial specs carry state and thread structure", () => {
    expect(built.editorial.state.rulers.length).toBe(dream.state.rulers.length);
    expect(built.editorial.born.length).toBe((dream.threads.born ?? []).length);
    expect(built.editorial.died.length).toBe((dream.threads.died ?? []).length);
    expect(built.editorial.places.length).toBe(dream.threads.places.length);
  });
});

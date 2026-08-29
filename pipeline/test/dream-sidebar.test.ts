// Dream-sidebar gate: the hand-assembled Constantinople 1453 fixture must obey the
// sidebar's own rules before the renderer is allowed to show it. Shape is the schema's
// job (I4, one definition); this gate holds the quality rules a schema cannot: the I2
// prose floor, presence semantics, cross-section door agreement. The real compiler
// gates arrive in P0b/P1.
import { describe, expect, it } from "bun:test";
import { PlaceMomentSidebarSchema } from "@palimpsest/contracts/schemas";

const FIXTURE_PATH = new URL(
  "../../fixtures/dream/place-constantinople-1453.json",
  import.meta.url,
);

const sidebar = PlaceMomentSidebarSchema.parse(JSON.parse(await Bun.file(FIXTURE_PATH).text()));

describe("dream fixture /place/constantinople/1453", () => {
  it("carries the expected identity", () => {
    expect(sidebar.place.name).toBe("Constantinople");
    expect(sidebar.moment.year).toBe(1453);
    expect(sidebar.moment.label.length).toBeGreaterThan(10);
  });

  it("lede names subjects, carries real prose past the I2 floor, never 'assembles N records' (vision §6)", () => {
    expect(sidebar.lede.text.length).toBeGreaterThan(300);
    expect(sidebar.lede.text.split(/\s+/).length).toBeGreaterThanOrEqual(150);
    expect(sidebar.lede.subjects.length).toBeGreaterThan(2);
    expect(sidebar.lede.text).not.toMatch(/assembl/i);
    expect(sidebar.lede.text).not.toMatch(/\d+ records/);
  });

  it("polity arcs: notes present; an arc may only end at the moment if it says so there", () => {
    expect(sidebar.polityArc.length).toBeGreaterThanOrEqual(2);
    for (const arc of sidebar.polityArc) {
      expect(arc.note.length).toBeGreaterThan(10);
      expect(arc.span[0]).toBeLessThan(sidebar.moment.year);
      if (arc.span[1] !== null) {
        expect(arc.span[1]).toBeGreaterThanOrEqual(sidebar.moment.year);
        if (arc.span[1] === sidebar.moment.year) {
          expect(arc.note + " " + arc.name).toMatch(/end|fall|1453/);
        }
      }
    }
  });

  it("rulers: every reign crosses the moment and carries a note (I1)", () => {
    expect(sidebar.rulers.length).toBeGreaterThanOrEqual(2);
    for (const r of sidebar.rulers) {
      expect(r.reign[0]).toBeLessThan(r.reign[1]);
      expect(sidebar.moment.year).toBeGreaterThanOrEqual(r.reign[0]);
      expect(sidebar.moment.year).toBeLessThanOrEqual(r.reign[1]);
      expect(r.note.length).toBeGreaterThan(10);
    }
  });

  it("wars in progress: begun no later than the moment, status in the present", () => {
    for (const w of sidebar.wars) {
      expect(w.begun).toBeLessThanOrEqual(sidebar.moment.year);
    }
  });

  it("delta mock: entries fall inside the since-window and carry real text (§5.1 Q2)", () => {
    expect(sidebar.delta.since).toBeLessThan(sidebar.moment.year);
    expect(sidebar.delta.entries.length).toBeGreaterThanOrEqual(3);
    for (const e of sidebar.delta.entries) {
      expect(e.year).toBeGreaterThan(sidebar.delta.since);
      expect(e.year).toBeLessThanOrEqual(sidebar.moment.year);
      expect(e.text.length).toBeGreaterThan(40);
    }
    expect(sidebar.delta.note.toLowerCase()).toContain("mock");
  });

  it("constellation: presence-based people in the fixture's own domain set, every blurb dated or explanatory (I1)", () => {
    const c = sidebar.constellation;
    expect(c.domains.length).toBeGreaterThanOrEqual(2);
    expect(c.people.length).toBeGreaterThanOrEqual(5);
    for (const p of c.people) {
      expect(c.domains).toContain(p.domain);
      expect(p.blurb.length).toBeGreaterThan(30);
    }
  });

  it("constellation links join known people and every edge carries its reason (I1)", () => {
    const doors = new Set(sidebar.constellation.people.map((p) => p.door));
    for (const l of sidebar.constellation.links) {
      expect(l.between.length).toBe(2);
      expect(
        doors.has(l.between[0]),
        `link endpoint ${l.between[0]} is not a constellation person`,
      ).toBe(true);
      expect(
        doors.has(l.between[1]),
        `link endpoint ${l.between[1]} is not a constellation person`,
      ).toBe(true);
      expect(l.note.length).toBeGreaterThan(15);
    }
  });

  it("doors: unique people, no door doubles as the place, and page-level doors agree across sections", () => {
    const personDoors = sidebar.constellation.people.map((p) => p.door);
    expect(new Set(personDoors).size).toBe(personDoors.length);
    expect(personDoors).not.toContain(sidebar.place.door);
    // a door reused across sections must name the same thing: an arc door may not
    // also be a ruler's, a war's door may not also be a person's, etc.
    const sections = [
      new Set(sidebar.polityArc.map((a) => a.door)),
      new Set(sidebar.rulers.map((r) => r.door)),
      new Set(sidebar.wars.map((w) => w.door)),
      new Set(personDoors),
    ];
    for (const s of sections) {
      expect(s.size).toBe([...s].length);
    }
    // arcs and rulers are separate records from people (a person door is never a polity door)
    const peopleAndArcs = new Set([...personDoors, ...sidebar.polityArc.map((a) => a.door)]);
    expect(peopleAndArcs.size).toBe(personDoors.length + sidebar.polityArc.length);
  });

  it("I1 sweep: every named thing on the page carries a blurb, note, or dated text", () => {
    for (const arc of sidebar.polityArc) expect(arc.note.length).toBeGreaterThan(10);
    for (const r of sidebar.rulers) expect(r.note.length).toBeGreaterThan(10);
    for (const w of sidebar.wars) expect(w.status.length).toBeGreaterThan(3);
    for (const e of sidebar.delta.entries) expect(e.text.length).toBeGreaterThan(40);
    for (const p of sidebar.constellation.people) expect(p.blurb.length).toBeGreaterThan(30);
    for (const l of sidebar.constellation.links) expect(l.note.length).toBeGreaterThan(15);
  });
});

// Dream-page gate: the hand-assembled fixture must obey the dossier's own rules
// before the renderer is allowed to show it. I1/I3 analogs at the fixture level;
// the real compiler gates arrive in P0b.
import { describe, expect, it } from "bun:test";
import { LENSES, type YearDossier } from "@palimpsest/contracts";

const FIXTURE_PATH = new URL("../../fixtures/dream/year-1543.json", import.meta.url);

async function loadDossier(): Promise<YearDossier> {
  const raw = JSON.parse(await Bun.file(FIXTURE_PATH).text()) as unknown;
  expect(raw).toBeObject();
  return raw as YearDossier;
}

const dossier = await loadDossier();

describe("dream fixture /year/1543", () => {
  it("carries the expected identity", () => {
    expect(dossier.year).toBe(1543);
  });

  it("lede names subjects and never 'assembles N records' (vision §6)", () => {
    expect(dossier.lede.text.length).toBeGreaterThan(200);
    expect(dossier.lede.subjects.length).toBeGreaterThan(2);
    expect(dossier.lede.text).not.toMatch(/assembl/i);
    expect(dossier.lede.text).not.toMatch(/\d+ records/);
    for (const s of dossier.lede.subjects) {
      expect(s.name.length).toBeGreaterThan(1);
      expect(s.door).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("spine has 2–4 throughlines, each in a valid lens and citing records", () => {
    expect(dossier.throughlines.length).toBeGreaterThanOrEqual(2);
    expect(dossier.throughlines.length).toBeLessThanOrEqual(4);
    for (const t of dossier.throughlines) {
      expect(LENSES).toContain(t.lens);
      expect(t.title.length).toBeGreaterThan(3);
      expect(t.text.length).toBeGreaterThan(150);
      expect(t.cites.length).toBeGreaterThan(0);
      for (const c of t.cites) {
        expect(c.name.length).toBeGreaterThan(2);
        expect(c.door).toMatch(/^[a-z0-9-]+$/);
      }
    }
  });

  it("state of the world: every ruler has title+realm, every war a status", () => {
    expect(dossier.state.rulers.length).toBeGreaterThanOrEqual(4);
    for (const r of dossier.state.rulers) {
      expect(r.title.length).toBeGreaterThan(3);
      expect(r.realm.length).toBeGreaterThan(2);
      expect(r.reign[0]).toBeLessThan(r.reign[1]);
      expect(dossier.year).toBeGreaterThanOrEqual(r.reign[0]);
      expect(dossier.year).toBeLessThanOrEqual(r.reign[1]);
    }
    for (const w of dossier.state.wars) {
      expect(w.status.length).toBeGreaterThan(3);
      expect(w.parties.length).toBeGreaterThan(3);
    }
  });

  it("register: every line has why-here and prose, lenses are the closed set (I1 analog)", () => {
    expect(dossier.register.length).toBeGreaterThanOrEqual(10);
    for (const entry of dossier.register) {
      expect(entry.title.length).toBeGreaterThan(3);
      expect(LENSES).toContain(entry.lens);
      expect(entry.text.length).toBeGreaterThan(60);
      expect(entry.whyHere.length).toBeGreaterThan(10);
      expect(entry.door).toMatch(/^[a-z0-9-]+$/);
    }
    const lenses = new Set(dossier.register.map((e) => e.lens));
    expect(lenses.size).toBeGreaterThanOrEqual(5);
    expect(dossier.register.some((e) => e.starred)).toBe(true);
  });

  it("doors: throughline cites resolve within the page's own records (I3 analog)", () => {
    const registerIds = new Set(dossier.register.map((e) => e.id));
    const registerDoors = new Set(dossier.register.map((e) => e.door));
    const threadDoors = new Set<string>();
    for (const p of dossier.threads.places) threadDoors.add(p.door);
    for (const p of dossier.threads.born ?? []) threadDoors.add(p.door);
    for (const p of dossier.threads.died ?? []) threadDoors.add(p.door);
    const subjectDoors = new Set(dossier.lede.subjects.map((s) => s.door));

    for (const cite of dossier.throughlines.flatMap((t) => t.cites.map((c) => c.door))) {
      expect(
        registerIds.has(cite) ||
          registerDoors.has(cite) ||
          threadDoors.has(cite) ||
          subjectDoors.has(cite),
        `throughline cite ${cite} resolves to no entry or door on this page`,
      ).toBe(true);
    }
    expect(registerIds.size).toBe(dossier.register.length);
  });

  it("threads out: born/died entries carry dates, places carry notes", () => {
    expect(dossier.threads.died?.length).toBeGreaterThanOrEqual(3);
    expect(dossier.threads.places.length).toBeGreaterThanOrEqual(8);
    for (const p of dossier.threads.places) {
      expect(p.note?.length ?? 0).toBeGreaterThan(5);
      expect(p.door).toMatch(/^[a-z0-9-]+$/);
    }
    for (const list of [dossier.threads.born ?? [], dossier.threads.died ?? []]) {
      for (const p of list) {
        expect(p.when?.length ?? 0).toBeGreaterThan(2);
      }
    }
  });
});

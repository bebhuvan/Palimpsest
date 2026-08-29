// Year compiler gate (P0b ⑦): deterministic assembly must reproduce the frozen,
// owner-approved dream dossier exactly (I11 differential), and its editorial
// inputs must fail closed when a gate is violated. The differential is kept
// honest by proving the output moves when the records move: the threads' dates
// are compiled from the golden chronicle, not carried from the baseline.
import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import type { YearDossier } from "@palimpsest/contracts";
import { YearDossierSchema } from "@palimpsest/contracts/schemas";
import { compileYearDossier, type YearProsePack } from "../src/compose/year";
import {
  diffJson,
  type GoldenChronicle,
  loadGoldenChronicles,
  loadYearProsePack,
} from "../src/fixtures";

const DREAM = fileURLToPath(new URL("../../fixtures/dream", import.meta.url));
const GOLDEN = fileURLToPath(new URL("../../fixtures/golden", import.meta.url));

const chronicles = await loadGoldenChronicles(`${GOLDEN}/chronicles`);
const chronicle = chronicles.find((c) => c.year === 1543);
if (!chronicle) throw new Error("golden chronicle 1543 missing");
const chronicle1543: GoldenChronicle = chronicle;
const baseline: YearDossier = YearDossierSchema.parse(
  await Bun.file(`${DREAM}/year-1543.json`).json(),
);
const pack: YearProsePack = loadYearProsePack(baseline, chronicle1543);

describe("year compiler differential (I11)", () => {
  it("reproduces the frozen dream 1543 dossier exactly", () => {
    const compiled = compileYearDossier(pack, chronicle1543);
    expect(diffJson(compiled, baseline)).toEqual([]);
  });

  it("output parses against the contract (fail-closed, validator visibly called)", () => {
    expect(() => YearDossierSchema.parse(compileYearDossier(pack, chronicle1543))).not.toThrow();
  });

  it("cross-lens register order is compiler-owned (pack order does not leak)", () => {
    // Pull the crisis-catastrophe cells to the front; grouping by contract lens
    // order must absorb it.
    const shuffled: YearProsePack = {
      ...pack,
      register: [
        ...pack.register.filter((c) => c.lens === "crisis-catastrophe"),
        ...pack.register.filter((c) => c.lens !== "crisis-catastrophe"),
      ],
    };
    expect(diffJson(compileYearDossier(shuffled, chronicle1543), baseline)).toEqual([]);
  });

  it("within-lens sequence is editorial (reordering changes the artifact)", () => {
    const firstTwo = pack.register.filter((c) => c.lens === "power-conflict").slice(0, 2);
    const rest = pack.register.filter(
      (c) => !(c.lens === "power-conflict" && firstTwo.includes(c)),
    );
    const reordered: YearProsePack = {
      ...pack,
      register: [...rest, ...firstTwo], // move the frame lines to the end of the array
    };
    const diffs = diffJson(compileYearDossier(reordered, chronicle1543), baseline);
    expect(diffs.length).toBeGreaterThan(0);
    for (const d of diffs) expect(d.path.startsWith("$.register[")).toBe(true);
  });

  it("thread dates compile from chronicle records — mutating a record moves the output", () => {
    const tampered: GoldenChronicle = structuredClone(chronicle1543);
    const copernicus = tampered.entries.find(
      (e) => e.kind === "death" && e.subjectTitle === "Nicolaus Copernicus",
    );
    if (!copernicus) throw new Error("Copernicus death record missing from golden chronicle");
    copernicus.day = 25;
    const compiled = compileYearDossier(pack, tampered);
    expect(compiled.threads.died?.[0]?.when).toBe("25 May");
    const diffs = diffJson(compiled, baseline);
    expect(diffs).toEqual([
      {
        kind: "changed",
        path: "$.threads.died[0].when",
        actual: "25 May",
        expected: "24 May",
      },
    ]);
  });

  it("editorial hedge overrides beat the best record date", () => {
    // The real pack carries "autumn" for Holbein (sources dispute the date);
    // drop the override and the compiler derives from the exact 29 November entry.
    const unhedged: YearProsePack = {
      ...pack,
      died: pack.died.map((p) =>
        p.door === "hans-holbein-the-younger" ? { ...p, when: undefined } : p,
      ),
    };
    const compiled = compileYearDossier(unhedged, chronicle1543);
    expect(compiled.threads.died?.find((d) => d.door === "hans-holbein-the-younger")?.when).toBe(
      "29 November",
    );
  });

  it("pack minimality: exactly the join-missed person is carried editorially", () => {
    // Copernicus and Ieyasu join their records fully (nothing carried); Holbein
    // carries only the hedge override; al-Ghazi's record titles him differently
    // from his door, so only that one may flag editorialOnly.
    const people = pack.born.concat(pack.died);
    const mustCarryNothing = ["nicolaus-copernicus", "tokugawa-ieyasu"];
    for (const door of mustCarryNothing) {
      const person = people.find((p) => p.door === door);
      if (!person) throw new Error(`${door} missing from pack threads`);
      expect(person.name).toBeUndefined();
      expect(person.when).toBeUndefined();
      expect(person.editorialOnly).toBeUndefined();
    }
    const holbein = people.find((p) => p.door === "hans-holbein-the-younger");
    if (!holbein) throw new Error("holbein missing from pack threads");
    expect(holbein.when).toBe("autumn");
    expect(holbein.name).toBeUndefined();
    expect(holbein.editorialOnly).toBeUndefined();
    const gragn = people.find((p) => p.door === "ahmad-gragn");
    if (!gragn) throw new Error("gragn missing from pack threads");
    expect(gragn.editorialOnly).toBe(true);
    expect(gragn.name).toBe("Ahmad Gragn");
    expect(gragn.when).toBe("21 February");
  });
});

describe("compiler gates (fail closed)", () => {
  it("rejects a register line without why-here (I1)", () => {
    const broken: YearProsePack = {
      ...pack,
      register: pack.register.map((c, i) => (i === 0 ? { ...c, whyHere: "" } : c)),
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/whyHere/);
  });

  it("rejects a lede that narrates the record count (vision §6)", () => {
    const broken: YearProsePack = {
      ...pack,
      lede: {
        ...pack.lede,
        text: "This page assembles 192 records for 1543, and this padding clause exists purely so the sentence is long enough to clear the compiler's independent prose floor, which exists to catch short and empty ledes before the record-count ban is even evaluated.",
      },
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/assembl/i);
  });

  it("rejects a ruler whose reign does not cross the year", () => {
    const broken: YearProsePack = {
      ...pack,
      state: {
        ...pack.state,
        rulers: pack.state.rulers.map((r, i) =>
          i === 0 ? { ...r, reign: [1550, 1560] as [number, number] } : r,
        ),
      },
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/reign/);
  });

  it("rejects a throughline cite that resolves to nothing on the page (I3)", () => {
    const broken: YearProsePack = {
      ...pack,
      throughlines: pack.throughlines.map((t, i) =>
        i === 0 ? { ...t, cites: [...t.cites, { name: "Nowhere", door: "nowhere-at-all" }] } : t,
      ),
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/resolves/);
  });

  it("rejects an editorial thread person with no dated record and no declared date", () => {
    const broken: YearProsePack = {
      ...pack,
      born: [
        ...pack.born,
        { door: "some-undated-person", name: "Someone", note: "claimed without evidence" },
      ],
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/some-undated-person/);
  });

  it("a throughline may cite a state door (rulers/wars render as doors)", () => {
    const citing: YearProsePack = {
      ...pack,
      throughlines: pack.throughlines.map((t, i) =>
        i === 0
          ? {
              ...t,
              cites: [
                ...t.cites,
                { name: "Suleiman the Magnificent", door: "suleiman-the-magnificent" },
              ],
            }
          : t,
      ),
    };
    expect(() => compileYearDossier(citing, chronicle1543)).not.toThrow();
  });

  it("a register cell whose lens is outside the closed set fails instead of vanishing", () => {
    const broken: YearProsePack = {
      ...pack,
      register: [
        ...pack.register,
        {
          door: "ghost-line",
          title: "A line that would silently disappear",
          text: "If the lens were merely unrecognized this line would match no group and never render.",
          whyHere: "it proves stray lenses cannot silently shrink the register",
          lens: "powr-conflict" as YearProsePack["register"][number]["lens"],
        },
      ],
    };
    expect(() => compileYearDossier(broken, chronicle1543)).toThrow(/closed set/);
  });

  it("a corrupt record day fails closed instead of rendering '0 May'", () => {
    const tampered: GoldenChronicle = structuredClone(chronicle1543);
    const copernicus = tampered.entries.find(
      (e) => e.kind === "death" && e.subjectTitle === "Nicolaus Copernicus",
    );
    if (!copernicus) throw new Error("Copernicus death record missing from golden chronicle");
    copernicus.day = 0;
    expect(() => compileYearDossier(pack, tampered)).toThrow(/nicolaus-copernicus/);
  });
});

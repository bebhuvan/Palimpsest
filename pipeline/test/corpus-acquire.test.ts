// Candidate-snapshot loader (P2 ⑯): the acquired WDQS pool is a pinned,
// digest-verified envelope (same discipline as the P1584 snapshot) — builds
// and admission read it offline; only `corpus acquire` touches the network.
import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  acquireCandidates,
  BANDS,
  CANDIDATES_FORMAT,
  canonicalCandidatesBytes,
  digestOf,
  type Fetcher,
  isoYearToRepoYear,
  loadCandidates,
  retryFetch,
} from "../src/graph/acquire";
import type { CorpusCandidate } from "../src/graph/corpus";

function envelopeFor(rows: CorpusCandidate[]) {
  return {
    format: CANDIDATES_FORMAT,
    description: "test snapshot",
    acquired_at: "2026-08-31T00:00:00Z",
    row_count: rows.length,
    rows,
    sha256: undefined as string | undefined,
  };
}

async function writeSnapshot(rows: Array<Record<string, unknown>>) {
  const dir = mkdtempSync(join(tmpdir(), "corpus-"));
  const path = join(dir, "candidates.json");
  const wellFormed = rows.filter(
    (r) =>
      typeof r.qid === "string" &&
      /^Q\d+$/.test(r.qid as string) &&
      typeof r.label === "string" &&
      (r.label as string).length > 0 &&
      typeof r.kind === "string" &&
      ["person", "polity", "conflict", "work", "structure", "place", "epidemic", "event"].includes(
        r.kind as string,
      ) &&
      typeof r.sitelinks === "number" &&
      Number.isInteger(r.sitelinks) &&
      (r.sitelinks as number) >= 0,
  );
  const envelope = envelopeFor(wellFormed as unknown as CorpusCandidate[]);
  envelope.sha256 = digestOf(canonicalCandidatesBytes(wellFormed as unknown as CorpusCandidate[]));
  await Bun.write(path, JSON.stringify(envelope));
  return { path, dir };
}

const ROWS: CorpusCandidate[] = [
  { qid: "Q401", label: "Fame one", kind: "person", sitelinks: 120 },
  { qid: "Q402", label: "Fame two", kind: "polity", sitelinks: 90, enwikiTitle: "Fame two" },
  { qid: "Q403", label: "Fame three", kind: "event", sitelinks: 80, startYear: -323, endYear: -30 },
];

describe("canonicalCandidatesBytes", () => {
  it("is stable under input permutation (canonical order, not arrival order)", () => {
    const a = digestOf(canonicalCandidatesBytes(ROWS));
    const b = digestOf(canonicalCandidatesBytes([...ROWS].reverse()));
    expect(a).toBe(b);
  });
});

describe("loadCandidates", () => {
  it("loads well-formed rows, digest-verified", async () => {
    const { path, dir } = await writeSnapshot(ROWS as unknown as Array<Record<string, unknown>>);
    try {
      const rows = (await loadCandidates(path)).rows;
      expect(rows).toHaveLength(3);
      expect(rows[0]).toMatchObject({ qid: "Q401", kind: "person", sitelinks: 120 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("drops malformed rows and verifies the digest over the KEPT rows (tamper fails closed)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-"));
    const path = join(dir, "candidates.json");
    try {
      // [...ROWS]: envelopeFor stores the array by reference — pushing the
      // junk rows must not corrupt the digest source.
      const envelope = envelopeFor([...ROWS]);
      envelope.rows.push({
        qid: "not-a-qid",
        label: "junk",
        kind: "person",
        sitelinks: 5,
      } as unknown as (typeof envelope.rows)[number]);
      envelope.rows.push({
        qid: "Q499",
        label: "bad kind",
        kind: "deity",
        sitelinks: 5,
      } as unknown as (typeof envelope.rows)[number]);
      envelope.sha256 = digestOf(canonicalCandidatesBytes(ROWS));
      await Bun.write(path, JSON.stringify(envelope));
      const rows = (await loadCandidates(path)).rows;
      expect(rows.map((r) => r.qid)).toEqual(["Q401", "Q402", "Q403"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a snapshot whose recorded digest does not match its rows", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-"));
    const path = join(dir, "candidates.json");
    try {
      const envelope = envelopeFor(ROWS);
      envelope.sha256 = "0".repeat(64);
      await Bun.write(path, JSON.stringify(envelope));
      await expect(loadCandidates(path)).rejects.toThrow(/digest/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a file that is not a candidates envelope", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-"));
    const path = join(dir, "nope.json");
    try {
      await Bun.write(path, JSON.stringify({ format: "other", rows: [] }));
      await expect(loadCandidates(path)).rejects.toThrow(/envelope/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("isoYearToRepoYear", () => {
  it("shifts Wikidata's astronomical ISO years to the repo's no-year-zero convention", () => {
    // Verified live 2026-08-31: Caesar born 100 BC → ISO -99, died 44 BC → -43.
    expect(isoYearToRepoYear(-99)).toBe(-100);
    expect(isoYearToRepoYear(-43)).toBe(-44);
    expect(isoYearToRepoYear(0)).toBe(-1); // ISO 0 (1 BCE) → repo -1, never zero
    expect(isoYearToRepoYear(1)).toBe(1);
    expect(isoYearToRepoYear(1543)).toBe(1543);
  });
});

// A WDQS double: answers the band + weird queries from a fixed row table.
function fakeFetcher(
  rowsByMarker: Array<{ marker: RegExp; rows: Record<string, { value?: string }>[] }>,
) {
  return async (query: string) => {
    for (const { marker, rows } of rowsByMarker) if (marker.test(query)) return rows;
    return [];
  };
}

const wd = (over: Record<string, string>) => ({
  item: { value: `http://www.wikidata.org/entity/${over.qid}` },
  label: { value: over.label },
  sl: { value: over.sl },
  ...(over.enwiki ? { enwiki: { value: over.enwiki } } : {}),
  ...(over.ys ? { ys: { value: over.ys } } : {}),
  ...(over.ye ? { ye: { value: over.ye } } : {}),
  ...(over.root ? { root: { value: `http://www.wikidata.org/entity/${over.root}` } } : {}),
});

// Tiny bands for tests: person cap 2, event cap 1 (event via walk).
const TEST_BANDS = [
  {
    kind: "person" as const,
    roots: ["Q5"],
    directOnly: true,
    limit: 2,
    startProps: ["P569"],
    endProps: ["P570"],
  },
  { kind: "event" as const, roots: ["Q198"], limit: 1, startProps: ["P580"], endProps: ["P582"] },
];

describe("acquireCandidates", () => {
  it("fills bands downward and stops at the cap, recording the cut in the snapshot", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-acq-"));
    const path = join(dir, "candidates.json");
    try {
      const rows: Record<string, { value?: string }>[] = [
        wd({ qid: "Q9001", label: "Big one", sl: "500", ys: "-99", ye: "-43", enwiki: "Big one" }),
        wd({ qid: "Q9002", label: "Big two", sl: "500" }),
        wd({ qid: "Q9003", label: "Cap rider", sl: "499" }), // never reached: band stops at 2
      ];
      const fetcher = fakeFetcher([{ marker: /wd:Q5 \./, rows }]);
      const out = await acquireCandidates({
        outputPath: path,
        picks: [],
        userAgent: "test-agent",
        bands: TEST_BANDS,
        fetchWdqs: fetcher,
      });
      expect(out.perBand.person).toBe(2);
      expect(out.total).toBe(2);
      const loaded = (await loadCandidates(path)).rows;
      expect(loaded.map((r) => r.qid)).toEqual(["Q9001", "Q9002"]);
      expect(loaded[0]).toMatchObject({ startYear: -100, endYear: -44, enwikiTitle: "Big one" });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("walks to lower values when a band is thin, and drops span-violating rows", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-acq-"));
    const path = join(dir, "candidates.json");
    try {
      const fetcher = fakeFetcher([
        {
          // event band walks VALUES ?sl batches; answer only the low batch
          marker: /VALUES \?sl \{ \d+( \d+)* \}[\s\S]*wd:Q198/,
          rows: [
            wd({ qid: "Q8001", label: "Old war", sl: "42", ys: "-500" }),
            wd({ qid: "Q8002", label: "Future fiction", sl: "42", ys: "3000" }), // outside span → dropped
          ],
        },
      ]);
      const out = await acquireCandidates({
        outputPath: path,
        picks: [],
        userAgent: "test-agent",
        bands: TEST_BANDS,
        fetchWdqs: fetcher,
      });
      expect(out.perBand.event).toBe(1);
      const loaded = (await loadCandidates(path)).rows;
      expect(loaded.map((r) => r.qid)).toEqual(["Q8001"]);
      expect(loaded[0]).toMatchObject({ kind: "event", startYear: -501 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("marks weird picks weirdFetched and fails loudly when a pick matches no band class", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-acq-"));
    const path = join(dir, "candidates.json");
    try {
      const fetcher = fakeFetcher([
        { marker: /wd:Q5 \./, rows: [wd({ qid: "Q9001", label: "Big one", sl: "500" })] },
        {
          // weird query: VALUES ?item + ?root
          marker: /VALUES \?item[\s\S]*\?root/,
          rows: [
            wd({ qid: "Q7001", label: "Odd marvel", sl: "3", root: "Q198", ys: "-400" }),
            wd({ qid: "Q7002", label: "Untyped wonder", sl: "2", root: "Q1" }), // no band class
          ],
        },
      ]);
      await expect(
        acquireCandidates({
          outputPath: path,
          picks: [
            { qid: "Q7001", why: "x" },
            { qid: "Q7002", why: "y" },
            { qid: "Q7003", why: "missing" },
          ],
          userAgent: "test-agent",
          bands: TEST_BANDS,
          fetchWdqs: fetcher,
        }),
      ).rejects.toThrow(/Q7002|Q7003/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses to run without a descriptive User-Agent", async () => {
    await expect(
      acquireCandidates({
        outputPath: "/tmp/x.json",
        picks: [],
        userAgent: "  ",
        bands: TEST_BANDS,
        fetchWdqs: async () => [],
      }),
    ).rejects.toThrow(/User-Agent/);
  });

  it("ships a band plan summing to the prominence share of the 3,000 target", () => {
    const total = BANDS.reduce((n, b) => n + b.limit, 0);
    expect(total).toBe(3000 - Math.round(3000 * 0.15));
  });
});

describe("retryFetch", () => {
  it("retries transient WDQS failures with backoff instead of losing the whole run", async () => {
    let attempts = 0;
    const flaky: Fetcher = async () => {
      attempts += 1;
      if (attempts < 3) throw new Error("WDQS failed: HTTP 502");
      return [];
    };
    const wrapped = retryFetch(flaky, { attempts: 4, delayMs: 1 });
    await expect(wrapped("SELECT 1")).resolves.toEqual([]);
    expect(attempts).toBe(3);
  });

  it("gives up after the last attempt, reporting the final error", async () => {
    let attempts = 0;
    const dead: Fetcher = async () => {
      attempts += 1;
      throw new Error("WDQS failed: HTTP 502");
    };
    const wrapped = retryFetch(dead, { attempts: 3, delayMs: 1 });
    await expect(wrapped("SELECT 1")).rejects.toThrow(/502/);
    expect(attempts).toBe(3);
  });
});

describe("candidate quality filters", () => {
  it("builds band queries with a NOT EXISTS exclusion when the band declares exclude roots", async () => {
    let captured = "";
    await acquireCandidates({
      outputPath: "/tmp/opencode/never.json",
      picks: [],
      userAgent: "test-agent",
      bands: [
        {
          kind: "structure",
          roots: ["Q811979"],
          excludeRoots: ["Q515", "Q62447"],
          limit: 1,
        },
      ],
      fetchWdqs: async (query) => {
        captured = query;
        return [];
      },
    });
    expect(captured).toContain("NOT EXISTS");
    expect(captured).toContain("wd:Q515");
    expect(captured).toContain("wd:Q62447");
  });

  it("drops Wikimedia-internal rows (wiki namespace pages and the Wikipedia item itself)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-wiki-"));
    const path = join(dir, "candidates.json");
    try {
      const rows: CorpusCandidate[] = [
        {
          qid: "Q3938",
          label: "Project:Sandbox",
          kind: "work",
          sitelinks: 466,
          enwikiTitle: "Wikipedia:Sandbox",
        },
        { qid: "Q15117218", label: "Module:Category handler", kind: "work", sitelinks: 422 },
        { qid: "Q52", label: "Wikipedia", kind: "work", sitelinks: 381 },
        { qid: "Q1845", label: "Bible", kind: "work", sitelinks: 373 },
      ];
      const envelope = envelopeFor(rows);
      envelope.sha256 = digestOf(canonicalCandidatesBytes(rows));
      envelope.row_count = rows.length;
      await Bun.write(path, JSON.stringify(envelope));
      const loaded = (await loadCandidates(path)).rows;
      const { filterCandidateRows } = await import("../src/graph/acquire");
      const kept = filterCandidateRows(loaded);
      expect(kept.map((r) => r.qid)).toEqual(["Q1845"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("band-slot integrity", () => {
  it("junk rows are dropped BEFORE they consume a band slot — real entities backfill", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-slots-"));
    const path = join(dir, "candidates.json");
    try {
      const rows: Record<string, { value?: string }>[] = [
        wd({ qid: "Q15117218", label: "Module:Category handler", sl: "500" }),
        wd({ qid: "Q1845", label: "Bible", sl: "499" }),
        wd({ qid: "Q3938", label: "Project:Sandbox", sl: "499" }),
        wd({ qid: "Q8269", label: "The Tale of Genji", sl: "498" }),
      ];
      await acquireCandidates({
        outputPath: path,
        picks: [],
        userAgent: "test-agent",
        bands: [{ kind: "work", roots: ["Q47461344"], limit: 2, startProps: ["P577"] }],
        fetchWdqs: async () => rows,
      });
      const loaded = (await loadCandidates(path)).rows;
      // Band cap 2: the module died at row mapping, so Genji's slot exists.
      expect(loaded.map((r) => r.qid).sort()).toEqual(["Q1845", "Q8269"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("pickRoots", () => {
  it("classifies weird picks through wider roots than the band itself fills from", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-pickroots-"));
    const path = join(dir, "candidates.json");
    try {
      let bandQueryText = "";
      const fetcher: Fetcher = async (query: string) => {
        if (query.includes("VALUES ?item")) {
          return [
            wd({ qid: "Q982671", label: "Ravenna Cosmography", sl: "21", root: "Q47461344" }),
          ];
        }
        bandQueryText = query;
        return [];
      };
      const out = await acquireCandidates({
        outputPath: path,
        picks: [{ qid: "Q982671", why: "a chronicle only the owner would seat" }],
        userAgent: "test-agent",
        bands: [{ kind: "work", roots: ["Q571"], pickRoots: ["Q47461344"], limit: 5 }],
        fetchWdqs: fetcher,
      });
      // The band never filled from written-work items…
      expect(bandQueryText).not.toContain("Q47461344");
      // …but the pick still classifies as work.
      expect(out.weird).toBe(1);
      const loaded = (await loadCandidates(path)).rows;
      expect(loaded[0]).toMatchObject({ kind: "work", weirdFetched: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("band failure resilience", () => {
  it("banks completed bands when one band exhausts retries, reports the failure, still writes the snapshot", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-failband-"));
    const path = join(dir, "candidates.json");
    try {
      const fetcher: Fetcher = async (query: string) => {
        if (query.includes("wd:Q198")) throw new Error("WDQS failed: HTTP 504");
        if (query.includes("VALUES ?item")) return [];
        return [wd({ qid: "Q9001", label: "Big one", sl: "500" })];
      };
      const out = await acquireCandidates({
        outputPath: path,
        picks: [],
        userAgent: "test-agent",
        bands: [
          {
            kind: "person",
            roots: ["Q5"],
            directOnly: true,
            limit: 2,
            startProps: ["P569"],
            endProps: ["P570"],
          },
          { kind: "event", roots: ["Q198"], limit: 1, startProps: ["P580"], endProps: ["P582"] },
        ],
        fetchWdqs: fetcher,
      });
      expect(out.perBand.person).toBe(1);
      expect(out.perBand.event).toBe(0);
      expect(out.failedBands).toEqual([
        { kind: "event", where: expect.stringMatching(/sitelinks 500–498/) },
      ]);
      const loaded = (await loadCandidates(path)).rows;
      expect(loaded.map((r) => r.qid)).toEqual(["Q9001"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("truncated-snapshot honesty", () => {
  it("carries failed bands through the envelope so a truncated walk can never pass as complete", async () => {
    const dir = mkdtempSync(join(tmpdir(), "corpus-failenv-"));
    const path = join(dir, "candidates.json");
    try {
      const rows: CorpusCandidate[] = [
        { qid: "Q9001", label: "Big one", kind: "person", sitelinks: 500 },
      ];
      const envelope = {
        format: CANDIDATES_FORMAT,
        description: "test",
        acquired_at: "2026-08-31T00:00:00Z",
        row_count: rows.length,
        sha256: digestOf(canonicalCandidatesBytes(rows)),
        failed_bands: [{ kind: "epidemic", where: "sitelinks 44–42" }],
        rows,
      };
      await Bun.write(path, JSON.stringify(envelope));
      const { rows: loaded, failedBands } = await loadCandidates(path);
      expect(loaded).toHaveLength(1);
      expect(failedBands).toEqual([{ kind: "epidemic", where: "sitelinks 44–42" }]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

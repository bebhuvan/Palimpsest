// Corpus admission (P2 ⑯): the committed build input that admits ~3,000
// entities — per-kind prominence bands cut by the acquirer (top of each kind
// by Wikipedia sitelinks, V1 chronicle_subjects' measure) plus the
// owner-curated weirdness quota (fixtures/corpus/weird-list.json). Admission
// is pure and deterministic: merge branches, join the owner's picks, account
// for the quota honestly — nothing backfills a reserved slot, and an unfilled
// quota is a visible gap, not a famous face.
import { describe, expect, it } from "bun:test";
import type { CorpusCandidate } from "../src/graph/corpus";
import {
  admitCorpus,
  CORPUS_FORMAT,
  corpusProblems,
  WEIRD_LIST_FORMAT,
  weirdQuotaTarget,
} from "../src/graph/corpus";

function candidate(
  qid: string,
  label: string,
  kind: CorpusCandidate["kind"],
  sitelinks: number,
  extra: Partial<CorpusCandidate> = {},
): CorpusCandidate {
  return { qid, label, kind, sitelinks, ...extra };
}

// The prominence floor for target 15: quota round(15*0.15) = 2 → floor 13.
// POOL has 12 — BELOW the floor (acquire undershot); the guard test uses it.
const SHORT_POOL: CorpusCandidate[] = [
  candidate("Q401", "Fame one", "person", 120),
  candidate("Q402", "Fame two", "person", 118),
  candidate("Q403", "Fame three", "polity", 116),
];

// Full pool: 13 candidates = the prominence plan for target 15. Q411/Q412
// ride the snapshot only as weird-fetched rows (below every band) in tests
// that pass `weirdFetched`.
const POOL: CorpusCandidate[] = [
  ...SHORT_POOL,
  candidate("Q404", "Fame four", "conflict", 114),
  candidate("Q405", "Fame five", "work", 112),
  candidate("Q406", "Fame six", "place", 110),
  candidate("Q413", "Fame seven", "structure", 109),
  candidate("Q409", "Fame nine", "event", 106),
  candidate("Q408", "Also famous", "person", 108),
  candidate("Q407", "Tie-ish", "person", 108),
  candidate("Q411", "Tail one", "person", 90),
  candidate("Q412", "Tail two", "epidemic", 80),
  candidate("Q414", "Fame eleven", "structure", 88),
];

const TARGET = 15;

const weird = (picks: Array<{ qid: string; why: string }>) => ({
  format: WEIRD_LIST_FORMAT,
  note: "test list",
  picks,
});

describe("weirdQuotaTarget", () => {
  it("reserves 15% of the target", () => {
    expect(weirdQuotaTarget(3000)).toBe(450);
    expect(weirdQuotaTarget(1000)).toBe(150);
  });
});

describe("admitCorpus", () => {
  it("admits every band-cut candidate and leaves the quota fully reserved when the owner list is empty", () => {
    const out = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    expect(out.format).toBe(CORPUS_FORMAT);
    expect(out.quota).toEqual({ target: 2, filled: 0, reserved: 2 });
    expect(out.entities).toHaveLength(13); // the acquirer's cuts stand; NO backfill
    expect(out.entities.map((e) => e.admittedVia)).toEqual(Array(13).fill("prominence"));
  });

  it("admits a band-cut weird pick once, as prominence, keeping its why and consuming no seat", () => {
    const out = admitCorpus(POOL, weird([{ qid: "Q411", why: "the scribe nobody reads" }]), {
      target: TARGET,
      now: "2026-08-31T00:00:00Z",
    });
    // Q411 is already a band-cut candidate → overlap: admitted once, as
    // prominence, why carried, no quota consumed.
    const once = out.entities.filter((e) => e.qid === "Q411");
    expect(once).toHaveLength(1);
    expect(once[0]).toMatchObject({
      admittedVia: "prominence",
      why: "the scribe nobody reads",
      name: "Tail one",
    });
    expect(out.quota).toEqual({ target: 2, filled: 0, reserved: 2 });
    expect(out.entities).toHaveLength(13);
  });

  it("admits a weird pick the bands missed (acquire fetched it for the list) into a reserved seat", () => {
    // Q999 sits below every band; acquire fetched it BECAUSE the list asked.
    const withPick = [
      ...POOL,
      candidate("Q999", "Obscure marvel", "event", 3, { weirdFetched: true }),
    ];
    const out = admitCorpus(
      withPick,
      weird([{ qid: "Q999", why: "the plague year nobody wrote about" }]),
      {
        target: TARGET,
        now: "2026-08-31T00:00:00Z",
      },
    );
    const picked = out.entities.find((e) => e.qid === "Q999");
    expect(picked).toMatchObject({
      admittedVia: "weird",
      why: "the plague year nobody wrote about",
    });
    expect(out.quota).toEqual({ target: 2, filled: 1, reserved: 1 });
    expect(out.entities).toHaveLength(14);
  });

  it("refuses a weird-fetched row no pick claims (snapshot and list drifted apart)", () => {
    const drifted = [
      ...POOL,
      candidate("Q999", "Orphan fetch", "event", 3, { weirdFetched: true }),
    ];
    expect(() =>
      admitCorpus(drifted, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" }),
    ).toThrow(/Q999/);
  });

  it("orders the corpus canonically (numeric QID, never locale-aware)", () => {
    const out = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    const qids = out.entities.map((e) => e.qid);
    const sorted = [...qids].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    expect(qids).toEqual(sorted);
  });

  it("is deterministic: identical inputs produce identical output regardless of arrival order", () => {
    const a = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    const b = admitCorpus([...POOL].reverse(), weird([]), {
      target: TARGET,
      now: "2026-08-31T00:00:00Z",
    });
    expect(b).toEqual(a);
  });

  it("merges a candidate that matches two query branches into one row by kind specificity (person beats polity)", () => {
    const twoBranch = [
      candidate("Q500", "Founder-king", "polity", 120),
      candidate("Q500", "Founder-king", "person", 120),
      ...POOL,
    ];
    const out = admitCorpus(twoBranch, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    const rows = out.entities.filter((e) => e.qid === "Q500");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "person" });
  });

  it("fails closed when the snapshot undershoots the prominence floor (a shrunken acquisition must be loud)", () => {
    expect(() =>
      admitCorpus(SHORT_POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" }),
    ).toThrow(/prominence|floor|candidates/i);
  });

  it("honors an explicit prominence floor below the plan (bands are maxima — a thin band may undershoot, loudly)", () => {
    const out = admitCorpus(SHORT_POOL, weird([]), {
      target: TARGET,
      now: "2026-08-31T00:00:00Z",
      minProminence: 3,
    });
    expect(out.entities).toHaveLength(3);
    expect(out.quota).toEqual({ target: 2, filled: 0, reserved: 2 });
  });

  it("fails closed when a weird pick is missing from the snapshot (acquire must fetch owner picks)", () => {
    expect(() =>
      admitCorpus(POOL, weird([{ qid: "Q999999", why: "not fetched" }]), {
        target: TARGET,
        now: "2026-08-31T00:00:00Z",
      }),
    ).toThrow(/Q999999/);
  });

  it("refuses a weird list with the wrong format marker", () => {
    expect(() =>
      admitCorpus(
        POOL,
        { format: "nope", picks: [] },
        { target: TARGET, now: "2026-08-31T00:00:00Z" },
      ),
    ).toThrow(/format/i);
  });

  it("refuses duplicate QIDs in the weird list (a committed owner file with a dup is a typo)", () => {
    expect(() =>
      admitCorpus(
        POOL,
        weird([
          { qid: "Q411", why: "a" },
          { qid: "Q411", why: "b" },
        ]),
        { target: TARGET, now: "2026-08-31T00:00:00Z" },
      ),
    ).toThrow(/Q411/);
  });

  it("carries the snapshot's optional facts (enwiki title, years) onto admitted entities", () => {
    const withFacts = [
      candidate("Q401", "Fame one", "person", 120, {
        enwikiTitle: "Fame one",
        startYear: -356,
        endYear: -323,
      }),
    ];
    const out = admitCorpus(withFacts, weird([]), { target: 1, now: "2026-08-31T00:00:00Z" });
    // target 1 → quota round(0.15) = 0, prominence floor = 1
    expect(out.entities[0]).toEqual({
      qid: "Q401",
      name: "Fame one",
      kind: "person",
      admittedVia: "prominence",
      sitelinks: 120,
      enwikiTitle: "Fame one",
      startYear: -356,
      endYear: -323,
    });
    expect(out.quota).toEqual({ target: 0, filled: 0, reserved: 0 });
  });
});

describe("corpusProblems", () => {
  it("accepts an honest corpus with no problems", () => {
    const withPick = [
      ...POOL,
      candidate("Q999", "Obscure marvel", "event", 3, { weirdFetched: true }),
    ];
    const out = admitCorpus(withPick, weird([{ qid: "Q999", why: "x" }]), {
      target: TARGET,
      now: "2026-08-31T00:00:00Z",
    });
    expect(corpusProblems(out)).toEqual([]);
  });

  it("reports a quota that does not match its own entity rows", () => {
    const out = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    const lying = { ...out, quota: { ...out.quota, filled: 5, reserved: out.quota.reserved - 5 } };
    expect(corpusProblems(lying).join("\n")).toMatch(/quota/i);
  });

  it("reports unsorted entities, duplicate QIDs, weird rows without a why, and unknown kinds", () => {
    const out = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    const broken = {
      ...out,
      entities: [
        ...out.entities,
        { qid: "Q401", name: "dup", kind: "person", admittedVia: "prominence", sitelinks: 1 },
        { qid: "Q399", name: "late weird", kind: "event", admittedVia: "weird", sitelinks: 1 },
        { qid: "Q380", name: "bad kind", kind: "titan", admittedVia: "prominence", sitelinks: 1 },
      ],
    } as unknown as Parameters<typeof corpusProblems>[0];
    const problems = corpusProblems(broken).join("\n");
    expect(problems).toMatch(/canonical order/i);
    expect(problems).toMatch(/duplicate.*Q401/i);
    expect(problems).toMatch(/Q399/);
    expect(problems).toMatch(/kind/i);
  });

  it("reports a format mismatch", () => {
    const out = admitCorpus(POOL, weird([]), { target: TARGET, now: "2026-08-31T00:00:00Z" });
    expect(corpusProblems({ ...out, format: "nope" }).join("\n")).toMatch(/format/i);
  });
});

describe("quota over-fill", () => {
  it("reports an overfilled quota instead of letting reserved go quietly negative", () => {
    const withPick = [
      ...POOL,
      candidate("Q999", "Obscure marvel", "event", 3, { weirdFetched: true }),
    ];
    const out = admitCorpus(withPick, weird([{ qid: "Q999", why: "x" }]), {
      target: TARGET,
      now: "2026-08-31T00:00:00Z",
    });
    const overfull = {
      ...out,
      quota: { target: 0, filled: 1, reserved: -1 },
    } as Parameters<typeof corpusProblems>[0];
    expect(corpusProblems(overfull).join("\n")).toMatch(/overfilled/);
  });
});

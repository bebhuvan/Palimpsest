// Identity decision engine tests (P1 ⑭): the auto/propose/none rules that keep
// identity deterministic — auto-accept only on unique survivors or a unique
// exact-label match; everything else queues for the owner.
import { describe, expect, it } from "bun:test";
import type { EntityDecisionFile } from "../src/compose/entity";
import { applyDecision, type Candidate, decideFromCandidates } from "../src/identity/resolve";

const c = (qid: string, label: string, description?: string, matchType?: string): Candidate => ({
  qid,
  label,
  description,
  matchType,
});

describe("decideFromCandidates", () => {
  it("auto-accepts a single surviving candidate that agrees with the label", () => {
    const d = decideFromCandidates(
      [c("Q622", "Nicolaus Copernicus", "Polish astronomer", "exact")],
      "Nicolaus Copernicus",
    );
    expect(d.decision).toBe("auto_accept");
    expect(d.chosen?.qid).toBe("Q622");
  });

  it("proposes a lone survivor that shares nothing with the label (fuzzy search noise)", () => {
    const d = decideFromCandidates(
      [c("Q999", "Something Else Entirely", "unrelated hit")],
      "Nicolaus Copernicus",
    );
    expect(d.decision).toBe("propose");
  });

  it("drops disambiguation and Wikimedia-internal hits before counting", () => {
    const d = decideFromCandidates(
      [
        c("Q1", "Constantinople", "Wikimedia disambiguation page", "label"),
        c("Q2", "Constantinople", "Wikimedia list article", "label"),
      ],
      "Constantinople",
    );
    expect(d.decision).toBe("none");
    expect(d.kept).toHaveLength(0);
  });

  it("auto-accepts when one survivor is the unique exact-label match", () => {
    const d = decideFromCandidates(
      [
        c("Q106999", "Constantinople", "capital of the Byzantine Empire", "exact"),
        c("Q20194", "London", "capital of England in the register's other world", "label"),
      ],
      "Constantinople",
    );
    expect(d.decision).toBe("auto_accept");
    expect(d.chosen?.qid).toBe("Q106999");
  });

  it("proposes when two same-label survivors remain (the queue disambiguates)", () => {
    const d = decideFromCandidates(
      [
        c("Q1", "Hagia Sophia", "mosque in Istanbul", "exact"),
        c("Q2", "Hagia Sophia", "the one in Trabzon", "exact"),
      ],
      "Hagia Sophia",
    );
    expect(d.decision).toBe("propose");
    expect(d.kept).toHaveLength(2);
  });

  it("returns none for no candidates at all", () => {
    expect(decideFromCandidates([], "Okazaki").decision).toBe("none");
  });
});

describe("applyDecision", () => {
  const file: EntityDecisionFile = {
    format: "palimpsest-entity-decisions-v1",
    frozenAt: "2026-08-30T00:00:00Z",
    overrides: {
      "rumeli-hisari": { name: "Rumeli Hisarı", kind: "structure" },
    },
  };

  it("merges qid + sitelink into the door's decision entry without losing edits", () => {
    const next = applyDecision(file, "rumeli-hisari", {
      qid: "Q1408067",
      wikipediaTitle: "Rumeli Hisarı",
    });
    expect(next.overrides["rumeli-hisari"]).toEqual({
      name: "Rumeli Hisarı",
      kind: "structure",
      qid: "Q1408067",
      resolvedVia: "owner",
      wikipediaTitle: "Rumeli Hisarı",
    });
  });

  it("a null decision strips the identity fields but keeps the editorial ones", () => {
    const decided: EntityDecisionFile = {
      ...file,
      overrides: {
        "rumeli-hisari": {
          name: "Rumeli Hisarı",
          kind: "structure",
          qid: "Q1408067",
          resolvedVia: "owner",
          wikipediaTitle: "Rumeli Hisarı",
          pleiadesId: "12345",
        },
      },
    };
    const next = applyDecision(decided, "rumeli-hisari", { qid: null });
    expect(next.overrides["rumeli-hisari"]).toEqual({
      name: "Rumeli Hisarı",
      kind: "structure",
    });
  });

  it("a null decision never touches the file when nothing was decided", () => {
    expect(applyDecision(file, "rumeli-hisari", { qid: null })).toBe(file);
  });
});

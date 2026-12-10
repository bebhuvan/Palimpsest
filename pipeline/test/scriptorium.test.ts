import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DossierSchema, SynthesisOverlaySchema } from "@palimpsest/schema";
import { describe, expect, it, vi } from "vitest";
import { extractAttestedYears } from "../src/compile/grounding-gate.ts";
import { META_RE, repeatedSentences } from "../src/compile/scriptorium/check-loop.ts";
import { buildCoveragePlan } from "../src/compile/scriptorium/coverage-plan.ts";
import { applyPassageCitations } from "../src/compile/scriptorium/dossier-recipe.ts";
import { glossaryTerms, sectionKey } from "../src/compile/scriptorium/glossary.ts";
import { runScriptoriumDossiers } from "../src/compile/scriptorium/live.ts";
import { collectProse, groundingCheck, scoreProse } from "../src/compile/scriptorium/metrics.ts";
import {
  FULL_PACKET_BUDGET,
  STANDARD_PACKET_BUDGET,
  selectWikiPassages,
} from "../src/compile/scriptorium/packet.ts";
import { isOffEra, type Passage } from "../src/compile/scriptorium/passages.ts";
import { normalizeDraftShape } from "../src/compile/scriptorium/shape.ts";
import { linkIsContact, yearsBetween } from "../src/compile/scriptorium/slots.ts";
import { applyVaultSyntheses } from "../src/compile/synthesis.ts";
import { parseWikipediaBundle } from "../src/sources/wikipedia.ts";
import { Vault } from "../src/vault/index.ts";

describe("Scriptorium boundaries", () => {
  it("drops Wikipedia sections from another era, reading BCE dates and centuries", () => {
    const span = [740, 760] as const;
    expect(isOffEra("Ancient Egypt (3150 BCE–305 BCE)", span)).toBe(true);
    expect(isOffEra("Freedom of the press", span)).toBe(true);
    expect(isOffEra("Ptolemaic and Roman Egypt (305 BCE–641 CE)", span)).toBe(false);
    expect(isOffEra("Early period (5th–8th century)", span)).toBe(false);
    expect(isOffEra("Terminal period (1366–late 15th century)", span)).toBe(true);
    expect(isOffEra("Economy", [1880, 1910])).toBe(false);
  });

  it("flags numbers and names the evidence never mentions, including comma-grouped figures", () => {
    const prose = collectProse({
      historianIntro: {
        paragraphs: ["The Baqt of 652 required 360 captives a year, and Potosí sent 10,000 more."],
      },
    });
    const m = scoreProse(prose, "Makuria agreed the Baqt in 652; it demanded 360 slaves yearly.");
    expect(m.ungroundedNumbers).toEqual(["10,000"]);
    expect(m.ungroundedNames).toEqual(["Potosí"]);
  });

  it("derives citations from cited passages and never from ids outside allowedSources", () => {
    const passages: Passage[] = [
      { id: "P01", group: "source", label: "a", text: "x", cite: "wp-main" },
      { id: "P02", group: "source", label: "b", text: "y", cite: "not-allowed" },
    ];
    const draft = { deepInsights: [{ passages: ["P01", "P02"], citations: ["typo"] }] };
    applyPassageCitations(draft, passages, new Set(["wp-main"]));
    expect(draft.deepInsights[0]?.citations).toEqual(["wp-main"]);
  });
});

describe("Scriptorium check loop", () => {
  it("finds every narrative item with the passages it cites, so each sentence is checked against its own evidence", async () => {
    const { collectProseItems } = await import("../src/compile/scriptorium/check-loop.ts");
    const draft = {
      historianIntro: {
        paragraphs: ["First para.", "Second para."],
        paragraphPassages: [["P01"], ["P02", "P03"]],
      },
      deepInsights: [{ insight: "An insight.", passages: ["P04"] }],
      archivalSilences: "Nothing survives.",
    };
    const items = collectProseItems(draft);
    expect(items.map((i) => [i.key, i.passages()])).toEqual([
      ["historianIntro.paragraphs.0", ["P01"]],
      ["historianIntro.paragraphs.1", ["P02", "P03"]],
      ["deepInsights.0.insight", ["P04"]],
      ["archivalSilences", []],
    ]);
    items[1]?.set("Rewritten.");
    expect(draft.historianIntro.paragraphs[1]).toBe("Rewritten.");
  });
});

describe("Scriptorium shape fixes", () => {
  it("repairs bookkeeping errors without touching a sentence", async () => {
    const draft = {
      mythVsEvidence: [{ myth: "a" }, { myth: "b" }, { myth: "c" }],
      causalChain: [{ step: 4, discipline: "trade", detail: "kept" }],
      deepInsights: [
        { discipline: "matter-tech", insight: "first" },
        { discipline: "craft", insight: "duplicate after mapping" },
      ],
    };
    normalizeDraftShape(draft);
    expect(draft.mythVsEvidence).toHaveLength(2);
    expect(draft.causalChain[0]).toEqual({ step: 1, discipline: "economy-law", detail: "kept" });
    expect(draft.deepInsights.map((d) => d.insight)).toEqual(["first"]);
  });
});

describe("Scriptorium sentence splitting", () => {
  it("never splits at circa, initials or decimals, since the loop deletes whole sentences", async () => {
    const { splitSentences } = await import("../src/compile/scriptorium/metrics.ts");
    expect(
      splitSentences(
        "Dholavira grew c. 2600 BCE under rulers we cannot name. Its stones scored 7.5 on the scale. E. D. Morel campaigned for reform.",
      ),
    ).toEqual([
      "Dholavira grew c. 2600 BCE under rulers we cannot name.",
      "Its stones scored 7.5 on the scale.",
      "E. D. Morel campaigned for reform.",
    ]);
  });

  it("keeps list items and every paragraph in full mode, and leaves the default unchanged", () => {
    const para = (n: number) =>
      `<p>Paragraph ${n} of the section, long enough to be kept as text.</p>`;
    const html = `<section data-mw-section-id="0"><p>Lead paragraph about the treaty and its long history.</p></section><section data-mw-section-id="1"><h2>Provisions</h2>${para(1)}<ul><li>360 slaves a year were to be sent to Egypt</li><li id="cite_note-1">A reference</li></ul>${para(2)}${para(3)}${para(4)}</section>`;
    const bytes = new TextEncoder().encode(
      JSON.stringify({ title: "Baqt", latest: { id: 7 }, html }),
    );
    const plain = parseWikipediaBundle(bytes, "en").sections[0]?.paragraphs ?? [];
    const full = parseWikipediaBundle(bytes, "en", { full: true }).sections[0]?.paragraphs ?? [];
    expect(plain).toHaveLength(3);
    expect(plain.join(" ")).not.toContain("360 slaves");
    expect(full).toHaveLength(5);
    expect(full[1]).toBe("360 slaves a year were to be sent to Egypt");
  });

  it("reads a figure written in Persian or Arabic digits as the same number", () => {
    const g = groundingCheck(
      "A census counted 52,919,309 people in 755.",
      "سرشماری ۵۲٬۹۱۹٬۳۰۹ نفر در ٧٥٥",
      "",
    );
    expect(g.ungroundedNumbers).toEqual([]);
  });

  it("catches prose about its own evidence but not the word passage in history", () => {
    for (const s of [
      "No passage states contact between them.",
      "The curated link traces rubber.",
      "That is not stated in the record.",
    ]) {
      expect(META_RE.test(s), s).toBe(true);
    }
    for (const s of [
      "Traders had safe passage.",
      "Drains ran through covered passages.",
      "A passage now lost proposed a continent.",
      "The passage Starr cites is lost.",
    ]) {
      expect(META_RE.test(s), s).toBe(false);
    }
  });

  it("treats a curated link as contact only when one passage names both ends", () => {
    const link = {
      id: "a",
      kind: "trade" as const,
      from: "Lothal Dockyard",
      to: "Dilmun (Bahrain)",
      label: "",
      summary: "",
      citations: [] as string[],
    };
    expect(linkIsContact(link, ["Seals from Dilmun were found at Lothal."])).toBe(true);
    expect(linkIsContact(link, ["Lothal had a dockyard.", "Dilmun traded with Ur."])).toBe(false);
  });

  it("counts years across 1 BCE to 1 CE without a year zero", () => {
    expect(yearsBetween(-2600, -1900)).toBe(700);
    expect(yearsBetween(-10, 10)).toBe(19);
    expect(yearsBetween(640, 660)).toBe(20);
  });

  it("picks concept links for the glossary, not names or the dossier's own topics", () => {
    const link = (text: string, targetTitle: string) => ({ text, targetTitle, start: 0, end: 0 });
    const wp = {
      lang: "en",
      title: "T",
      revision: 1,
      url: "",
      leadSummary: "",
      sections: [],
      leadParagraphs: [
        {
          text: "",
          links: [
            link("jiedushi", "Jiedushi"),
            link("jiedushi", "Jiedushi"),
            link("Du Fu", "Du Fu"),
            link("ancient Egypt", "Ancient Egypt"),
            link("tang", "Tang dynasty"),
            link("romanized", "Romanization of Arabic"),
          ],
        },
      ],
    };
    const lead = new Set([sectionKey("T", "Overview")]);
    expect(glossaryTerms([wp], new Set(["tang dynasty"]), lead)).toEqual(["Jiedushi"]);
    expect(glossaryTerms([wp], new Set(), new Set())).toEqual([]);
  });

  it("flags a sentence that restates an earlier section, not one that is new", () => {
    const flagged = repeatedSentences([
      {
        key: "intro",
        text: "Annual deliveries of enslaved people travelled north from Makuria to Egypt.",
      },
      {
        key: "facet",
        text: "Annual deliveries of enslaved people travelled north from Makuria into Egypt. Wheat and textiles came south.",
      },
    ]);
    expect([...flagged].map((f) => f.split("\u0000")[0])).toEqual(["facet"]);
  });

  it("removes an emptied intro paragraph and joins a fifth into the fourth", () => {
    const para = (n: number) => `Paragraph ${n} carries enough words to count as real prose here.`;
    const draft = {
      historianIntro: {
        paragraphs: [para(1), "Too short.", para(2), para(3), para(4), para(5)],
        paragraphPassages: [["P1"], ["P2"], ["P3"], ["P4"], ["P5"], ["P6"]],
      },
    };
    normalizeDraftShape(draft);
    expect(draft.historianIntro.paragraphs).toHaveLength(4);
    expect(draft.historianIntro.paragraphs[3]).toBe(`${para(4)} ${para(5)}`);
    expect(draft.historianIntro.paragraphPassages).toEqual([["P1"], ["P3"], ["P4"], ["P5", "P6"]]);
  });

  it("removes stubs left by sentence drops without rewording anything", () => {
    const step = (detail: string) => ({ discipline: "archaeology", title: "A step", detail });
    const long = "A detail long enough to keep as it is.";
    const draft: Record<string, unknown> = {
      historiographicalNote: "Too short.",
      causalChain: [step(long), step("Stub."), step(long), step(long)],
      entityBlurbs: [{ shortBlurb: "A short blurb here.", longBlurb: "Cut." }],
    };
    normalizeDraftShape(draft);
    expect(draft.historiographicalNote).toBeUndefined();
    expect((draft.causalChain as unknown[]).length).toBe(3);
    expect(draft.entityBlurbs).toEqual([]);
  });
});

describe("Scriptorium packet budgets", () => {
  it("retains >5,000-char sections under FULL_PACKET_BUDGET while keeping standard clipping and filters", () => {
    const sentence = "Makuria maintained cavalry, churches, and Nile river trade across Nubia. ";
    const longBody = sentence.repeat(120); // ~8,760 chars (> 5,000, < 30,000)
    const wp = {
      lang: "en",
      title: "Makuria",
      revision: 10,
      url: "https://en.wikipedia.org/wiki/Makuria",
      leadSummary: "",
      leadParagraphs: [],
      sections: [
        { heading: "Treaty provisions", paragraphs: [longBody] },
        { heading: "See also", paragraphs: [sentence.repeat(5)] },
        { heading: "Freedom of the press", paragraphs: [sentence.repeat(5)] },
      ],
    };
    const standard = selectWikiPassages(
      [{ wp, cite: "wp-en-makuria-10" }],
      ["makuria"],
      [740, 760],
      STANDARD_PACKET_BUDGET,
    );
    const full = selectWikiPassages(
      [{ wp, cite: "wp-en-makuria-10" }],
      ["makuria"],
      [740, 760],
      FULL_PACKET_BUDGET,
    );
    expect(standard).toHaveLength(1);
    expect(standard[0]?.text.length).toBeLessThanOrEqual(STANDARD_PACKET_BUDGET.sectionMaxChars);
    expect(full).toHaveLength(1);
    expect(full[0]?.heading).toBe("Treaty provisions");
    expect(full[0]?.text.length).toBeGreaterThan(8_000);
  });

  it("extracts BCE ranges with inner circa markers, parenthetical multilingual ranges, and Persian-digit years as attested", () => {
    const years = extractAttestedYears([
      "King of Ur (Reign): c. 2112 – c. 2094 BC",
      "Durante el reinado (675 a 710) de Mercurios de Makuria.",
      "مُقُرّه نام یک پادشاهی بود که از ۳۴۰ تا ۱۳۳۲ میلادی وجود داشت.",
    ]);
    expect(years.has(-2112)).toBe(true);
    expect(years.has(-2094)).toBe(true);
    expect(years.has(675)).toBe(true);
    expect(years.has(710)).toBe(true);
    expect(years.has(1332)).toBe(true);
  });

  it("commits publish-status Scriptorium overlays (including addedSources) and refuses wait drafts", async () => {
    const dir = mkdtempSync(join(tmpdir(), "palimpsest-scriptorium-live-"));
    const vault = new Vault(join(dir, "vault"));
    const glossaryStore = new Vault(join(dir, "glossary"));
    const reviewLogPath = join(dir, "review.jsonl");
    const makeDossier = (slug: string) =>
      DossierSchema.parse({
        schemaVersion: 1,
        slug,
        kind: "place",
        title: `Title for ${slug}`,
        subtitle: "Maritime trade and exchange",
        eraLabel: "1000–1200 CE",
        focalYear: 1050,
        yearSpan: [1000, 1200],
        region: "africa",
        coords: [30.0, 18.0],
        zoom: 4,
        historianIntro: {
          headline: "River towns linked caravan routes and Nile trade",
          paragraphs: [
            "Traders moved textiles, grain, and ironware along river landings during the eleventh century.",
            "Surviving charters record customs dues and shared agreements between local governors.",
          ],
          watchFor: [
            "Watch river tolls alongside overland caravans.",
            "Compare customs charters with foreign traveler accounts.",
          ],
          citations: ["wdSpine"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [],
        relatedCards: [],
        sources: [
          {
            id: "wdSpine",
            source: "wikidata",
            title: "Wikidata Backbone",
            license: "CC0-1.0",
            pdBasis: "cc0",
          },
        ],
      });
    try {
      const pub = makeDossier("pub-slug");
      const hold = makeDossier("wait-slug");
      const result = await runScriptoriumDossiers(
        vault,
        [pub, hold],
        {
          rootDir: dir,
          modelSpec: "subq/subq-savant-1.4",
          judgeSpec: "nvidia/minimaxai/minimax-m3.1-flash",
          fullContext: true,
        },
        {
          glossaryStore,
          reviewLogPath,
          runOne: async (prep, opts) => {
            const isPub = prep.dossierWithSources.slug === "pub-slug";
            const overlay = SynthesisOverlaySchema.parse({
              schemaVersion: 1,
              slug: prep.dossierWithSources.slug,
              model: opts.model,
              synthesizedAt: new Date().toISOString(),
              evidenceSha256: opts.evidenceSha256,
              promptVersion: opts.promptVersion,
              historianIntro: pub.historianIntro,
            });
            return {
              draft: overlay,
              repaired: false,
              verdict: { ok: true, overlay, compiledBytes: 900 },
              loop: {
                status: isPub ? "publish" : "wait",
                flaggedFirst: 0,
                flaggedMechanicalOnly: 0,
                flaggedJudgeOnly: 0,
                flaggedBoth: 0,
                flaggedPartial: 0,
                stillFlagged: 0,
                dropped: isPub ? [] : ["bad sentence"],
                review: [],
                judgeShortfall: 0,
              },
            };
          },
        },
      );
      expect(result.published).toBe(1);
      expect(result.wait).toBe(1);
      expect(await vault.getSynthesis("pub-slug")).toBeDefined();
      expect(await vault.getSynthesis("wait-slug")).toBeUndefined();
      expect(readFileSync(reviewLogPath, "utf8")).toContain("wait-slug");

      const addedOverlay = SynthesisOverlaySchema.parse({
        schemaVersion: 1,
        slug: "pub-slug",
        model: "subq/subq-savant-1.4",
        synthesizedAt: new Date().toISOString(),
        evidenceSha256: "a".repeat(64),
        promptVersion: "v8.4+charter-1.0",
        historianIntro: { ...pub.historianIntro, citations: ["wp-en-extra-42"] },
        addedSources: [
          {
            id: "wp-en-extra-42",
            source: "wikipedia",
            title: "Wikipedia — Extra (rev 42)",
            url: "https://en.wikipedia.org/wiki/Extra",
            license: "CC-BY-SA-4.0",
            pdBasis: "cc-by-sa",
          },
        ],
      });
      await vault.putSynthesis(addedOverlay);
      const target = makeDossier("pub-slug");
      expect(await applyVaultSyntheses(vault, [target])).toBe(1);
      expect(target.sources.some((s) => s.id === "wp-en-extra-42")).toBe(true);

      const plan = buildCoveragePlan(
        [pub, hold],
        new Map([
          ["pub-slug", { ...addedOverlay, model: "anthropic/claude-haiku-5-5" }],
          ["wait-slug", { ...addedOverlay, slug: "wait-slug", model: "subq/subq-savant-1.4" }],
        ]),
      );
      expect(plan.totalDossiers).toBe(2);
      expect(plan.byModel["anthropic/claude-haiku-5-5"]).toBe(1);
      expect(plan.worklist.rewriteBanned.map((r) => r.slug)).toEqual(["pub-slug"]);
      expect(plan.worklist.waitingForEvidence.map((w) => w.slug)).toEqual([
        "pub-slug",
        "wait-slug",
      ]);
      expect(
        plan.matrix.some((c) => c.region === "africa" && c.era === "medieval" && c.underCovered),
      ).toBe(true);
    } finally {
      vault.close();
      glossaryStore.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("drops repeated sensitive sentences instead of escalating to review while catching academic citations in check loop", async () => {
    const passages: Passage[] = [
      {
        id: "p1",
        cite: "wp-en-1",
        group: "source",
        label: "Passage 1",
        text: "Banten traders exported pepper in 1610. Slaves worked in nutmeg groves under company forces.",
      },
    ];
    const draft = {
      historianIntro: {
        paragraphs: [
          "Banten traders exported pepper in 1610 while slaves worked in nutmeg groves under company forces.",
          "Caravans carried cloves to northern ports in the same decade.",
        ],
        paragraphPassages: [["p1"], ["p1"]],
      },
      archivalSilences:
        "Slaves worked in nutmeg groves under company forces in Banten. Scholars (2005) argue more records existed.",
      archivalSilencesPassages: ["p1"],
    };
    const prevNv = process.env.NVIDIA_API_KEY;
    const prevSubq = process.env.SUBQ_API_KEY;
    process.env.NVIDIA_API_KEY = "nv-test-key";
    process.env.SUBQ_API_KEY = "sk-proj-testkey";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url, init) => {
        const isHold = String(init?.body ?? "").includes("villagers");
        const reply = (content: unknown) =>
          new Response(
            JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }),
            { status: 200 },
          );
        if (String(url).includes("nvidia")) {
          return reply({
            verdicts: [
              { n: 1, v: "S", why: "Stated" },
              { n: 2, v: "S", why: "Stated" },
              { n: 3, v: isHold ? "U" : "S", why: isHold ? "Unattested" : "Stated" },
              { n: 4, v: "S", why: "Stated" },
            ],
          });
        }
        return reply({
          items: [
            isHold
              ? {
                  key: "historianIntro.paragraphs.2",
                  text: "Troops enslaved villagers across distant hills without any record.",
                  passages: ["p1"],
                }
              : {
                  key: "archivalSilences",
                  text: "Slaves worked in nutmeg groves under company forces in Banten. Scholars (2005) argue more records existed.",
                  passages: ["p1"],
                },
          ],
        });
      }),
    );
    try {
      const { runCheckLoop } = await import("../src/compile/scriptorium/check-loop.ts");
      const loop = await runCheckLoop(draft, passages, {
        writer: "subq/subq-savant-1.4",
        judge: "nvidia/minimaxai/minimax-m3.1-flash",
      });
      expect(loop.status).toBe("publish");
      expect(loop.review).toEqual([]);
      expect(loop.dropped.some((d) => d.includes("Scholars (2005) argue"))).toBe(true);
      expect(loop.dropped.some((d) => d.includes("Slaves worked in nutmeg groves"))).toBe(true);

      const unsupDraft = {
        historianIntro: {
          paragraphs: [
            "Banten traders exported pepper in 1610 under local harbour rules.",
            "Caravans carried cloves to northern ports in the same decade.",
            "Troops enslaved villagers across distant hills without any record.",
          ],
          paragraphPassages: [["p1"], ["p1"], ["p1"]],
        },
      };
      const holdLoop = await runCheckLoop(unsupDraft, passages, {
        writer: "subq/subq-savant-1.4",
        judge: "nvidia/minimaxai/minimax-m3.1-flash",
      });
      expect(holdLoop.status).toBe("review");
      expect(holdLoop.review).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
      if (prevNv === undefined) delete process.env.NVIDIA_API_KEY;
      else process.env.NVIDIA_API_KEY = prevNv;
      if (prevSubq === undefined) delete process.env.SUBQ_API_KEY;
      else process.env.SUBQ_API_KEY = prevSubq;
    }
  });
});

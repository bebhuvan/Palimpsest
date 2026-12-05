import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DossierSchema,
  PolityBriefSchema,
  PrimarySourceBriefingPayloadSchema,
  WORLD_REGIONS,
  YearZeitgeistPayloadSchema,
} from "@palimpsest/schema";
import { afterEach, describe, expect, it } from "vitest";
import { CORE_DOSSIER_SPECS } from "../src/compile/catalogs/core/core-catalog.ts";
import { P7_DOSSIER_SPECS } from "../src/compile/catalogs/core/core-catalog-p7.ts";
import { buildSeedContent } from "../src/compile/catalogs/dossiers/seed-dossiers.ts";
import { compileCultureArtifacts } from "../src/compile/culture-shards.ts";
import {
  buildMultiArticleEvidencePacket,
  resolveArchiveOcrSlicesForSlug,
} from "../src/compile/evidence-packet.ts";
import {
  attachPrimarySourceBriefings,
  runSynthesizePrimarySourceBriefings,
  runSynthesizeYearZeitgeists,
} from "../src/compile/index.ts";
import {
  SOURCE_BRIEFING_PASS_ID,
  SOURCE_BRIEFING_PROMPT_VERSION,
  ZEITGEIST_PASS_ID,
  ZEITGEIST_PROMPT_VERSION,
} from "../src/compile/primary-source-synthesis.ts";
import {
  CURATED_ARCHIVE_OCR_CATALOG,
  harvestCuratedArchiveOcrCatalog,
  loadLocalArchivesCorpus,
  validateCuratedArchiveOcrCatalog,
} from "../src/sources/index.ts";
import { resolveWithFallback } from "../src/sources/local-archives.ts";
import { Vault } from "../src/vault/index.ts";

const ENCODER = new TextEncoder();
const tempDirs: string[] = [];
const NIYA_IA = "RuinsOfDesertCathayVolI";
const NIYA_URL = `https://archive.org/details/${NIYA_IA}`;

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

async function seedOcrBook(
  vault: Vault,
  chapters: { chapterIndex: number; heading: string; pageHint?: string; text: string }[],
) {
  const payload = {
    iaId: NIYA_IA,
    title: "Ruins of Desert Cathay, Vol. 1",
    author: "Aurel Stein",
    year: 1912,
    url: NIYA_URL,
    readabilityScore: 0.94,
    chapters,
  };
  await vault.put(
    {
      source: "internet-archive",
      key: `ocr:${NIYA_IA}`,
      revision: "1",
      retrieved: "2026-11-29",
      licence: "PD-US",
    },
    ENCODER.encode(JSON.stringify(payload)),
  );
}

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true });
});

describe("Stage 2 primary-source pipeline", () => {
  it("balances Archive.org OCR catalog across 8 regions, rejects Tier D, and harvests via mocked fetch", async () => {
    const { regionCounts } = validateCuratedArchiveOcrCatalog(CURATED_ARCHIVE_OCR_CATALOG);
    expect(CURATED_ARCHIVE_OCR_CATALOG.length).toBeGreaterThanOrEqual(48);
    for (const r of WORLD_REGIONS) expect(regionCounts[r]).toBeGreaterThanOrEqual(5);
    expect(() =>
      validateCuratedArchiveOcrCatalog([
        {
          ...CURATED_ARCHIVE_OCR_CATALOG[0]!,
          creator: "James Mill",
          title: "History of British India",
        },
      ]),
    ).toThrow(/Tier D/);

    const vault = new Vault(createTempDir("palimpsest-s2-ocr-"));
    try {
      const text =
        "CHAPTER I\n\nHis Majesty orders that the magistrates examine irrigation water and camel dues in Cadota without delay before witnesses.\n\nCHAPTER II\n\nCaravans carried Khotan jade, silk bolts, and sealed Gandhari wooden deeds across the southern Tarim basin oasis towns.";
      const mockFetch: typeof fetch = async (input) =>
        String(input).includes("/metadata/")
          ? new Response(
              JSON.stringify({
                metadata: {
                  mediatype: "texts",
                  title: "Ruins",
                  creator: "Aurel Stein",
                  year: 1912,
                },
                files: [{ name: "r_djvu.txt" }],
              }),
            )
          : new Response(text);
      expect(
        (await harvestCuratedArchiveOcrCatalog(vault, { fetchImpl: mockFetch, iaIds: [NIYA_IA] }))
          .pinned,
      ).toBe(1);
      expect(
        (await harvestCuratedArchiveOcrCatalog(vault, { fetchImpl: mockFetch, iaIds: [NIYA_IA] }))
          .skipped,
      ).toBe(1);
    } finally {
      vault.close();
    }
  });

  it("registers 8 P7 dossiers across all 8 regions bringing total compiled dossiers to 196", async () => {
    expect(P7_DOSSIER_SPECS).toHaveLength(8);
    expect(new Set(P7_DOSSIER_SPECS.map((d) => d.region)).size).toBe(8);
    expect(P7_DOSSIER_SPECS.reduce((sum, d) => sum + d.entities.length, 0)).toBeGreaterThanOrEqual(
      24,
    );
    expect(CORE_DOSSIER_SPECS.length).toBeGreaterThanOrEqual(164);
    const seed = await buildSeedContent(null, loadLocalArchivesCorpus().excerpts, {
      applySynthesis: false,
    });
    expect(seed.dossiers.length).toBeGreaterThanOrEqual(196);
  });

  it("slices ocr:<iaId> chapters in Block D and attaches fail-closed fromTheSource & zeitgeist", async () => {
    const vault = new Vault(createTempDir("palimpsest-s2-slice-"));
    try {
      await seedOcrBook(vault, [
        {
          chapterIndex: 1,
          heading: "Ch I",
          pageHint: "p. 12",
          text: "Kharoshthi wooden tablets at Niya record camel requisitions and vineyard taxes in Gandhari Prakrit.",
        },
        {
          chapterIndex: 2,
          heading: "Ch II",
          pageHint: "p. 48",
          text: "Clay seals bearing Athena and Kushan emblems protected private legal letters across Kroraina oasis courts.",
        },
        {
          chapterIndex: 3,
          heading: "Ch III",
          pageHint: "p. 84",
          text: "Irrigated orchards stretched along Niya river channels before the fourth-century abandonment.",
        },
      ]);
      const pkt = await buildMultiArticleEvidencePacket(vault, {
        iaIds: [NIYA_IA],
        minWords: 15,
        minSources: 1,
      });
      expect(pkt.blockD).toHaveLength(3);
      expect(pkt.citationIds).toContain(`ia-${NIYA_IA}`);
      expect(
        await resolveArchiveOcrSlicesForSlug(
          vault,
          "niya-loulan-kharoshthi-280",
          "central-asia-steppe",
          [220, 330],
        ),
      ).toHaveLength(3);

      const payload = PrimarySourceBriefingPayloadSchema.parse({
        workTitle: "Ruins of Desert Cathay, Vol. 1",
        author: "Aurel Stein",
        yearLabel: "280 CE (ed. 1912)",
        passage:
          "Kharoshthi wooden tablets excavated at Niya record camel requisitions, grape harvests, and irrigation rulings.",
        insight:
          "Oasis magistrates in Kroraina adapted Gandhari Prakrit script to seal local tax and water disputes in poplar wood.",
        sourceUrl: NIYA_URL,
      });
      const rec = {
        schemaVersion: 1 as const,
        passId: SOURCE_BRIEFING_PASS_ID,
        domain: "mind" as const,
        promptVersion: SOURCE_BRIEFING_PROMPT_VERSION,
        model: "anthropic/claude-haiku-5-5",
        synthesizedAt: "2026-11-29T00:00:00.000Z",
        evidenceSha256: "a".repeat(64),
        evidenceTier: "rich" as const,
        citations: [`ia-${NIYA_IA}`],
        payload,
      };
      await vault.putEnrichmentPass({
        ...rec,
        targetKind: "dossier",
        slug: "niya-loulan-kharoshthi-280",
      });
      await vault.putEnrichmentPass({ ...rec, targetKind: "polity", slug: "kroraina" });
      await vault.putEnrichmentPass({
        schemaVersion: 1,
        targetKind: "zeitgeist",
        slug: "750",
        passId: ZEITGEIST_PASS_ID,
        domain: "mind",
        promptVersion: ZEITGEIST_PROMPT_VERSION,
        model: "anthropic/claude-haiku-5-5",
        synthesizedAt: "2026-11-29T00:00:00.000Z",
        evidenceSha256: "b".repeat(64),
        evidenceTier: "rich",
        citations: [`ia-${NIYA_IA}`],
        payload: YearZeitgeistPayloadSchema.parse({
          headline: "Tang Poetry, Nubian Treaties, and Abbasid Craft in 750 CE",
          summary:
            "Mid-eighth-century writers across East Asia, the Nile, and Mesopotamia exchanged paper craft and diplomatic treaties.",
          crossContinentalThreads: [
            {
              regions: ["east-asia", "west-asia-north-africa"],
              title: "Paper & Verse",
              insight:
                "Chang'an and Samarkand expanded rag paper supply while Arabic chanceries scaled prose.",
              workIds: ["w1"],
            },
            {
              regions: ["africa", "south-asia"],
              title: "Nile & Deccan",
              insight:
                "Faras painters worked in lime plaster while Ellora sculptors carved basalt shrines.",
              workIds: ["w2"],
            },
          ],
        }),
      });
      const baseCit = {
        id: "wp-base",
        source: "wikipedia" as const,
        title: "Base",
        license: "CC-BY-SA-4.0",
      };
      const dossier = DossierSchema.parse({
        schemaVersion: 1,
        slug: "niya-loulan-kharoshthi-280",
        kind: "place",
        title: "Niya",
        subtitle: "Oasis",
        eraLabel: "280 CE",
        focalYear: 280,
        yearSpan: [220, 330],
        region: "central-asia-steppe",
        coords: [82.7, 38.0],
        zoom: 4,
        historianIntro: {
          headline: "Wooden slips of Niya",
          paragraphs: ["First paragraph about Kroraina.", "Second paragraph about Niya."],
          watchFor: ["Watch 1", "Watch 2"],
          citations: ["wp-base"],
        },
        connections: [],
        dynastyTree: [],
        contemporaries: [],
        voices: [],
        entities: [],
        relatedCards: [],
        sources: [baseCit],
      });
      const brief = PolityBriefSchema.parse({
        schemaVersion: 1,
        id: 1,
        slug: "kroraina",
        name: "Kroraina",
        from: 200,
        to: 330,
        peakYear: 280,
        coords: [82.7, 38.0],
        maxAreaKm2: 1000,
        region: "central-asia-steppe",
        depth: "palimpsest-spine",
        headline: "Kroraina",
        overview: ["Kroraina oasis kingdom."],
        turningPoints: [],
        facts: [],
        predecessors: [],
        successors: [],
        rulers: [],
        cities: [],
        languages: [],
        archives: [],
        relatedDossiers: [],
        sources: [baseCit],
      });
      const topSources = [baseCit];
      expect(await attachPrimarySourceBriefings(vault, [dossier], [brief], topSources)).toEqual({
        dossiersAttached: 1,
        politiesAttached: 1,
      });
      expect(() => DossierSchema.parse(dossier)).not.toThrow();
      expect(() => PolityBriefSchema.parse(brief)).not.toThrow();
      expect(topSources.some((s) => s.id === `ia-${NIYA_IA}`)).toBe(true);
      const culture = await compileCultureArtifacts({
        generatedAt: "2026-11-29T00:00:00Z",
        vault,
        allLetters: [],
        aksharaBooks: [],
        museumArtifacts: [],
        literatureWorks: [],
        dossiers: [dossier],
        briefs: [brief],
        entitySummaries: [],
        sources: topSources,
      });
      expect(culture.density.zeitgeistYears).toEqual([750]);
    } finally {
      vault.close();
    }
  });

  it("enforces grounding gate on source.briefing and culture.zeitgeist synthesis with mocked LLM", async () => {
    const rootDir = createTempDir("palimpsest-s2-synth-");
    const vault = new Vault(join(rootDir, "data/vault"));
    await seedOcrBook(vault, [
      {
        chapterIndex: 1,
        heading: "Ch I",
        text: "In 280 CE Kroraina magistrates sealed Kharosthi tablets regulating camel dues.",
      },
    ]);
    vault.close();
    const prevFetch = globalThis.fetch;
    const prevM = process.env.MOONSHOT_API_KEY;
    const prevN = process.env.NVIDIA_API_KEY;
    process.env.MOONSHOT_API_KEY = "sk-test-m";
    process.env.NVIDIA_API_KEY = "nvapi-test-n";
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      const body =
        calls <= 2
          ? {
              workTitle: "Ruins of Desert Cathay",
              author: "Aurel Stein",
              yearLabel: "280 CE",
              passage:
                "In 280 CE Kroraina magistrates sealed Kharosthi tablets regulating camel dues.",
              insight: `${calls === 1 ? "In 1999, oasis" : "In 280 CE, oasis"} magistrates recorded grape dues and irrigation disputes on poplar tablets.`,
              sourceUrl: NIYA_URL,
              citations: [`ia-${NIYA_IA}`],
            }
          : {
              headline: "Kroraina and Mediterranean Exchanges Around 100 CE",
              summary:
                "Oasis settlements across the Tarim Basin and Mediterranean ports linked silk caravans and maritime spice routes.",
              crossContinentalThreads: [
                {
                  regions: ["central-asia-steppe", "south-asia"],
                  title: "Kharosthi Route",
                  insight: "Gandhari Prakrit scribes administered oasis towns in Kroraina.",
                  workIds: [`ia-ocr-${NIYA_IA}`],
                },
                {
                  regions: ["europe", "west-asia-north-africa"],
                  title: "Maritime Spice",
                  insight: "Red Sea vessels sailed monsoon routes toward western India.",
                  workIds: [`ia-ocr-${NIYA_IA}`],
                },
              ],
              citations: [`ia-${NIYA_IA}`],
            };
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(body) } }],
          usage: { prompt_tokens: 90, completion_tokens: 70 },
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;
    try {
      await runSynthesizePrimarySourceBriefings({
        rootDir,
        scope: ["dossier"],
        slugs: ["niya-loulan-kharoshthi-280"],
        modelSpec: "moonshot/kimi-k2.6",
        maxUsd: 0.5,
      });
      await runSynthesizeYearZeitgeists({
        rootDir,
        slugs: ["100"],
        modelSpec: "nvidia-nim/minimaxai/minimax-m3.1-flash",
        maxUsd: 0.5,
      });
      expect(calls).toBe(3);
      const checkVault = new Vault(join(rootDir, "data/vault"));
      expect(
        (
          await checkVault.getEnrichmentPass(
            "dossier",
            "niya-loulan-kharoshthi-280",
            SOURCE_BRIEFING_PASS_ID,
          )
        )?.model,
      ).toBe("moonshot/kimi-k2.6");
      expect(
        (await checkVault.getEnrichmentPass("zeitgeist", "100", ZEITGEIST_PASS_ID))?.model,
      ).toBe("nvidia/minimaxai/minimax-m3.1-flash");
      checkVault.close();
    } finally {
      globalThis.fetch = prevFetch;
      if (prevM === undefined) delete process.env.MOONSHOT_API_KEY;
      else process.env.MOONSHOT_API_KEY = prevM;
      if (prevN === undefined) delete process.env.NVIDIA_API_KEY;
      else process.env.NVIDIA_API_KEY = prevN;
    }
  });

  it("names every quoted passage that has no live text, so a moved letter cannot pass unnoticed", () => {
    const { merged, missing } = resolveWithFallback(
      { towerson: "live text", sandcroft: undefined },
      { towerson: "pinned", sandcroft: "pinned", periplus: "pinned" },
    );
    expect(merged).toEqual({ towerson: "live text", sandcroft: "pinned", periplus: "pinned" });
    expect(missing).toEqual(["sandcroft", "periplus"]);
  });
});

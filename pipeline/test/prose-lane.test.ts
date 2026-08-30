// Year prose lane tests (P0b ⑧): the lane fills lede/throughline/register prose
// from a closed evidence packet under I7 gates, with the editorial structure
// supplied, never invented. One call authors the year's argument (lede +
// throughlines, which must cohere); each register line is authored and retried
// on its own (V1's granularity: a rejected line never reshuffles the others).
// All network here is a fake dispatcher; cache and chronicle are built in a
// temp dir, so the tests are hermetic.
import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { compileYearDossier, type YearProsePack } from "../src/compose/year";
import type { GoldenChronicle } from "../src/fixtures";
import { evidenceFromWikitext } from "../src/prose/wikitext";
import { buildYearEvidence, generateYearProse, type YearStructure } from "../src/prose/year";

const TMP = join(import.meta.dir, "../../data/raw-test-prose-lane");

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

const WIKITEXT = `{{About year|1543}}
<!-- comment to strip -->
Copernicus published [[De revolutionibus orbium coelestium|De revolutionibus]] in <ref>Nuremberg ref</ref> 1543.
Suleiman's fleet wintered at '''Toulon'''.<ref name=x/>
In his book the Earth moves around the Sun, and the war at sea reached the Christian Mediterranean.`;

const SOURCE_BYTES = new TextEncoder().encode(WIKITEXT);

function miniChronicle(): GoldenChronicle {
  return {
    chronicleId: "chronicle-1543",
    year: 1543,
    revisionId: 1366306458,
    revisionTimestamp: "2026-01-01T00:00:00Z",
    contentChecksum: SOURCE_BYTES.length.toString(16).padStart(64, "0"),
    sourceRefs: [
      {
        sourceId: "wikipedia",
        recordId: "34943",
        title: "Wikipedia: 1543",
        url: "https://en.wikipedia.org/wiki/1543",
        version: "1366306458",
        checksumSha256: new Bun.CryptoHasher("sha256").update(SOURCE_BYTES).digest("hex"),
      },
    ],
    entries: [
      {
        entryId: "e1",
        kind: "event",
        year: 1543,
        month: 4,
        day: null,
        datePrecision: "month",
        text: "Copernicus published De revolutionibus in Nuremberg.",
        qualifier: null,
        subjectTitle: "Nicolaus Copernicus",
        subjectWikidataId: "Q11725",
        linkedTitles: [],
        relatedYear: null,
        sitelinkCount: 100,
        sourcePage: "1543",
        topic: "science",
        lens: "knowledge-ideas",
      },
      {
        entryId: "e2",
        kind: "event",
        year: 1543,
        month: 8,
        day: null,
        datePrecision: "month",
        text: "Suleiman's fleet wintered at Toulon.",
        qualifier: null,
        subjectTitle: "Ottoman fleet at Toulon",
        subjectWikidataId: null,
        linkedTitles: [],
        relatedYear: null,
        sitelinkCount: 20,
        sourcePage: "1543",
        topic: "power",
        lens: "power-conflict",
      },
    ],
  };
}

const STRUCTURE: YearStructure = {
  registerLines: [
    { door: "nicolaus-copernicus", title: "Nicolaus Copernicus", lens: "knowledge-ideas" },
    { door: "ottoman-fleet-at-toulon", title: "Ottoman fleet at Toulon", lens: "power-conflict" },
  ],
  allowedDoors: [
    { door: "nicolaus-copernicus", label: "Nicolaus Copernicus" },
    { door: "ottoman-fleet-at-toulon", label: "Ottoman fleet at Toulon" },
  ],
};

const VALID_ARGUMENT = {
  lede:
    "Two publications moved the ground in 1543. Copernicus put the Earth in motion around the Sun " +
    "in print. The Ottoman fleet sailed to Toulon for the winter. A hostile armada spent the season " +
    "berthed inside a Christian kingdom. War continued in the Mediterranean. The heavens were " +
    "redrawn in Nuremberg.",
  subjects: ["nicolaus-copernicus", "ottoman-fleet-at-toulon"],
  throughlines: [
    {
      lens: "knowledge-ideas",
      title: "Printing the heavens",
      text:
        "Copernicus published De revolutionibus in Nuremberg in 1543. The book moved the Earth out " +
        "of the centre. The same year carried a redrawing of the heavens. The Ottoman fleet " +
        "wintered at Toulon in the same months. The year carried a war fleet inside a Christian port.",
      cites: ["nicolaus-copernicus"],
    },
    {
      lens: "power-conflict",
      title: "The fleet at Toulon",
      text:
        "Suleiman's fleet wintered at Toulon in 1543. An Ottoman armada lay inside a Christian port. " +
        "The war at sea continued through the season. The town supplied the fleet through the winter " +
        "months. The Mediterranean balance of power was visible from the harbour itself.",
      cites: ["ottoman-fleet-at-toulon"],
    },
  ],
};

const VALID_LINES = {
  "nicolaus-copernicus": {
    text: "Copernicus published De revolutionibus at Nuremberg in 1543, moving the Earth in print.",
    whyHere: "The book anchors the knowledge lens of the year.",
  },
  "ottoman-fleet-at-toulon": {
    text: "The Ottoman fleet wintered at Toulon, berthed inside a Christian kingdom through the winter.",
    whyHere: "The wintering shows the war reaching the western Mediterranean.",
  },
};

function fakeDispatcher(payloads: unknown[]) {
  const requests: string[] = [];
  let call = 0;
  return {
    requests,
    calls: () => call,
    dispatcher: (request: { body: { messages: Array<{ content: string }> } }) => {
      const user = request.body.messages.at(-1)?.content ?? "";
      requests.push(user);
      const payload = payloads[Math.min(call, payloads.length - 1)];
      call++;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: `resp-${call}`,
            model: "glm-5.3-flash",
            choices: [
              { index: 0, message: { role: "assistant", content: JSON.stringify(payload) } },
            ],
            usage: { prompt_tokens: 100 + call, completion_tokens: 500, total_tokens: 600 + call },
          }),
          { status: 200 },
        ),
      );
    },
  };
}

async function cacheWithSource(): Promise<string> {
  mkdirSync(TMP, { recursive: true });
  const { SnapshotCache } = await import("../src/cache");
  const cache = new SnapshotCache(TMP);
  await cache.put(
    {
      sourceId: "wikipedia",
      recordId: "34943",
      title: "Wikipedia: 1543",
      url: "https://en.wikipedia.org/wiki/1543",
      version: "1366306458",
    },
    SOURCE_BYTES,
  );
  return TMP;
}

function laneOpts(dispatcher: unknown) {
  return {
    config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
    dispatcher: dispatcher as never,
  };
}

describe("evidenceFromWikitext", () => {
  test("strips templates, comments, refs, links and markup; keeps the text", () => {
    const text = evidenceFromWikitext(WIKITEXT);
    expect(text).not.toContain("{{");
    expect(text).not.toContain("<!--");
    expect(text).not.toContain("<ref");
    expect(text).not.toContain("[[");
    expect(text).toContain("Copernicus published De revolutionibus in 1543.");
    expect(text).toContain("Suleiman's fleet wintered at Toulon.");
  });
});

describe("buildYearEvidence", () => {
  test("packet = pinned sources + chronicle lines, checksummed and reproducible", async () => {
    await cacheWithSource();
    const chronicle = miniChronicle();
    const first = await buildYearEvidence(chronicle, TMP);
    const second = await buildYearEvidence(chronicle, TMP);
    expect(first.checksum).toBe(second.checksum);
    expect(first.text).toContain("Copernicus published De revolutionibus in 1543.");
    expect(first.text).toContain("Ottoman fleet at Toulon"); // chronicle subject label
    expect(first.text).toContain("Suleiman's fleet wintered at Toulon."); // chronicle record line
  });

  test("a missing pinned source fails closed", async () => {
    mkdirSync(TMP, { recursive: true });
    const chronicle = miniChronicle();
    await expect(buildYearEvidence(chronicle, TMP)).rejects.toThrow(/not pinned|pinned/);
  });
});

describe("generateYearProse", () => {
  test("fills the pack's prose cells and binds provenance", async () => {
    await cacheWithSource();
    const { dispatcher, requests } = fakeDispatcher([
      VALID_ARGUMENT,
      VALID_LINES["nicolaus-copernicus"],
      VALID_LINES["ottoman-fleet-at-toulon"],
    ]);
    const result = await generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    expect(result.pack.lede.text).toBe(VALID_ARGUMENT.lede);
    expect(result.pack.throughlines.length).toBe(2);
    expect(result.pack.register.length).toBe(2);
    expect(result.pack.register[0]?.text).toBe(VALID_LINES["nicolaus-copernicus"].text);
    expect(result.provenance.evidenceChecksumSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(result.provenance.model).toBe("glm-5.3-flash");
    expect(result.provenance.promptVersion).toBe("year-prose-v6");
    expect(result.usage.promptTokens).toBeGreaterThan(0);
    expect(result.evidence.text).toContain("Editorial structure");
    expect(requests[0]).toMatch(/evidence packet/i);
  });

  test("a rejected register line retries alone with its reasons as feedback", async () => {
    await cacheWithSource();
    const invented = {
      ...VALID_LINES["ottoman-fleet-at-toulon"],
      text: "Roxelana is said to have ordered the fleet to Toulon in an unprecedented move.",
    };
    const { dispatcher, requests } = fakeDispatcher([
      VALID_ARGUMENT,
      VALID_LINES["nicolaus-copernicus"],
      invented, // rejected: invented name
      VALID_LINES["ottoman-fleet-at-toulon"], // retry passes
    ]);
    const result = await generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    expect(result.pack.register[1]?.text).toBe(VALID_LINES["ottoman-fleet-at-toulon"].text);
    expect(requests[3]).toContain("Roxelana"); // feedback reached the line's own retry
  });

  test("a cite the structure does not allow is refused (identity closed world)", async () => {
    await cacheWithSource();
    const strayed = {
      ...VALID_ARGUMENT,
      throughlines: [
        {
          ...VALID_ARGUMENT.throughlines[0],
          cites: ["hans-holbein-the-younger"],
        },
        VALID_ARGUMENT.throughlines[1],
      ],
    };
    const { dispatcher } = fakeDispatcher([strayed]);
    const run = generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    expect(run).rejects.toThrow(/holbein|allowed doors/i);
  });

  test("a fused register line is refused with join feedback and retried (I8 gate)", async () => {
    await cacheWithSource();
    const fused = {
      ...VALID_LINES["ottoman-fleet-at-toulon"],
      text: "The Ottoman fleet wintered at Toulon as the town supplied provisions through the winter.",
    };
    const { dispatcher, requests } = fakeDispatcher([
      VALID_ARGUMENT,
      VALID_LINES["nicolaus-copernicus"],
      fused, // rejected: two records joined by a simultaneity marker
      VALID_LINES["ottoman-fleet-at-toulon"], // retry passes
    ]);
    const result = await generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    expect(result.pack.register[1]?.text).toBe(VALID_LINES["ottoman-fleet-at-toulon"].text);
    expect(requests[3]).toMatch(/fusion|separate sentences/);
  });

  test("an ungated lede cannot slip through: invented names are refused", async () => {
    await cacheWithSource();
    const poisoned = {
      ...VALID_ARGUMENT,
      lede: "Roxelana watched the year unfold from the Topkapi harem while Europe convulsed around her name.",
    };
    const { dispatcher } = fakeDispatcher([poisoned]);
    const run = generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    expect(run).rejects.toThrow(/Roxelana|Europe/);
  });

  test("the lane's pack compiles through the year compiler", async () => {
    await cacheWithSource();
    const { dispatcher } = fakeDispatcher([
      VALID_ARGUMENT,
      VALID_LINES["nicolaus-copernicus"],
      VALID_LINES["ottoman-fleet-at-toulon"],
    ]);
    const result = await generateYearProse(miniChronicle(), STRUCTURE, TMP, laneOpts(dispatcher));
    const pack: YearProsePack = {
      ...result.pack,
      year: 1543,
      state: {
        rulers: [
          {
            name: "Suleiman the Magnificent",
            title: "Sultan of the Ottoman Empire",
            realm: "Ottoman Empire",
            reign: [1520, 1566],
            door: "suleiman-the-magnificent",
          },
        ],
        wars: [],
      },
      born: [],
      died: [],
      places: [{ door: "toulon", name: "Toulon", note: "Winter harbour of the Ottoman fleet." }],
    };
    const dossier = compileYearDossier(pack, miniChronicle());
    expect(dossier.register.length).toBe(2);
  });
});

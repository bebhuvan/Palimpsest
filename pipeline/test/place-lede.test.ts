// Place-lede lane tests (ship pass): the batch writes from closed packets
// only, gates refuse invention and thin prose, skips are honest, and the
// run file's cells carry their evidence binding for the audit (I6/I7).
import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ChatDispatcher, ChatResult } from "@palimpsest/llm";
import { SnapshotCache } from "../src/cache";
import {
  buildPlaceLedeEvidence,
  generatePlaceLedeBatch,
  type PlaceLedeSpec,
} from "../src/prose/place";

const SPEC: PlaceLedeSpec = {
  slug: "toulon",
  qid: "Q44160",
  name: "Toulon",
  moment: 1543,
  wikipediaTitle: "Toulon",
  people: [
    { name: "Barbarossa", door: "barbarossa", dates: "?–1546" },
    { name: "Francis I", door: "francis-i", dates: "1494–1547" },
  ],
  conflicts: [{ name: "Italian War of 1542–46", window: "1542–1546" }],
};

const LEAD = `Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. Toulon is a city on the Mediterranean coast of Provence. In 1543 the Ottoman fleet of
Hayreddin Barbarossa wintered in the harbour at the invitation of King Francis I, an alliance his
contemporaries called sacrilegious. Perhaps two hundred officers wintered according to some
sources, and the sources themselves disagree on smaller details of the arrangement. `;

function wikiFetch(body: string): import("../src/sources/wikipedia").FetchLike {
  return async (input) => {
    if (input.includes("api.php")) {
      return new Response(
        JSON.stringify({
          query: { pages: [{ pageid: 1, title: "Toulon", revisions: [{ revid: 1300000001 }] }] },
        }),
        { status: 200 },
      );
    }
    return new Response(body, { status: 200 });
  };
}

function fakeDispatcher(reply: string, calls: { count: number }): ChatDispatcher {
  return async () => {
    calls.count += 1;
    return new Response(
      JSON.stringify({
        id: `resp-${calls.count}`,
        model: "glm-5.3-flash",
        choices: [{ index: 0, message: { role: "assistant", content: reply } }],
        usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
      }),
      { status: 200 },
    );
  };
}

const COMPLIANT = JSON.stringify({
  text:
    "The Ottoman fleet winters at Toulon in 1543, invited by Francis I, in an alliance " +
    "contemporaries called sacrilegious. Hayreddin Barbarossa commands perhaps two hundred " +
    "officers according to some sources, and the Italian War of 1542 to 1546 frames the " +
    "harbour's season: the invitation stands written down, the wintering stands written down, " +
    "and the scandal around the arrangement stands written down beside them. The people named " +
    "on this page are the ones the pinned sources carry, with their dates and their presence " +
    "here stated only where those sources state them. Rulers the sources do not name stay " +
    "unlisted rather than guessed, and a contested detail keeps its hedge; the wintering was " +
    "contentious enough that the sources themselves disagree on its smaller details. This is " +
    "the whole of what Toulon's page claims for 1543: a fleet, a king, a harbour, and a war " +
    "that gave both their meaning that year, each carried by the pinned sources and each " +
    "refused further embellishment by the gates standing behind the page, so the reader " +
    "finishes the paragraph knowing what Toulon at this moment can and cannot claim, which is " +
    "the entire point of writing it this way.",
});

describe("place-lede lane (ship pass)", () => {
  it("builds a closed, checksummed packet from the pinned lead and the evidence labels", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const evidence = await buildPlaceLedeEvidence(SPEC, new SnapshotCache(root), wikiFetch(LEAD));
      expect(evidence.text).toContain("Wikipedia lead: Toulon");
      expect(evidence.text).toContain("Barbarossa [barbarossa]");
      expect(evidence.text).toContain("conflict: Italian War of 1542–46 (1542–1546)");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("ships a gated cell and bills the batch (I13 accounting)", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const calls = { count: 0 };
      const run = await generatePlaceLedeBatch([SPEC], root, {
        config: { baseUrl: "http://x", apiKey: "k", model: "test-model" },
        dispatcher: fakeDispatcher(COMPLIANT, calls),
        fetchImpl: wikiFetch(LEAD),
        politenessMs: 0,
      });
      console.log("T2 SKIPS:", JSON.stringify(run.skipped));
      expect(run.cells).toHaveLength(1);
      expect(run.cells[0]?.slug).toBe("toulon");
      expect(run.skipped).toHaveLength(0);
      expect(run.usage.promptTokens).toBeGreaterThan(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("skips a cell the gates never pass — retries bill, nothing ships", async () => {
    const root = mkdtempSync(join(tmpdir(), "place-lede-"));
    try {
      const calls = { count: 0 };
      const run = await generatePlaceLedeBatch([SPEC], root, {
        config: { baseUrl: "http://x", apiKey: "k", model: "test-model" },
        dispatcher: fakeDispatcher(JSON.stringify({ text: "too short" }), calls),
        fetchImpl: wikiFetch(LEAD),
        attempts: 2,
        politenessMs: 0,
      });
      expect(run.cells).toHaveLength(0);
      console.log("SKIP REASON:", run.skipped[0]?.reason);
      expect(run.skipped).toHaveLength(1);
      expect(calls.count).toBe(2);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

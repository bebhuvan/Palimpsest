// Blurb lane tests (P2 ⑰): one standing line per entity record, written from
// a closed packet (the entity's pinned Wikipedia lead + compiler-supplied
// labels) under the I7 gates, cost measured per shipped cell including every
// retry and failure (I13). All network is faked — dispatcher for the model,
// fetch for Wikipedia — and the cache lives in a temp dir, so tests are hermetic.
import { afterEach, describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bindEvidence, gateBlurb } from "@palimpsest/llm";
import { SnapshotCache } from "../src/cache";
import {
  type BlurbSpec,
  blurbCostUsd,
  buildBlurbEvidence,
  generateBlurbBatch,
} from "../src/prose/blurb";
import type { FetchLike } from "../src/sources/wikipedia";

let dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true });
  dirs = [];
});

async function scratch(): Promise<{ root: string; cache: SnapshotCache }> {
  const root = await mkdtemp(join(tmpdir(), "palimpsest-blurb-"));
  dirs.push(root);
  return { root, cache: new SnapshotCache(join(root, "cache")) };
}

const SPEC: BlurbSpec = {
  door: "constantinople",
  name: "Constantinople",
  kind: "place",
  when: "1453",
  wikipediaTitle: "Constantinople",
};

const LEAD_WIKITEXT = `'''Constantinople''' was the capital of the [[Byzantine Empire]] from 330.
It fell to the [[Ottoman Empire|Ottomans]] in 1453 after a siege.

==History==
Body text that must never enter the packet. Secretname 9999.
`;

function wikiFetch(body: string): FetchLike {
  return async (input) => {
    if (input.includes("api.php")) {
      return new Response(
        JSON.stringify({
          query: {
            pages: [{ pageid: 6465, title: "Constantinople", revisions: [{ revid: 1300000001 }] }],
          },
        }),
        { status: 200 },
      );
    }
    return new Response(body, { status: 200 });
  };
}

function fakeDispatcher(payloads: unknown[]) {
  const requests: string[] = [];
  let call = 0;
  return {
    requests,
    calls: () => call,
    dispatcher: (request: { body: { messages: Array<{ content: string }> } }) => {
      requests.push(request.body.messages.at(-1)?.content ?? "");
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
            usage: { prompt_tokens: 1000, completion_tokens: 40, total_tokens: 1040 },
          }),
          { status: 200 },
        ),
      );
    },
  };
}

const OPTS = (dispatcher: unknown, fetchImpl: FetchLike) => ({
  config: { baseUrl: "https://x", model: "glm-5.3-flash", apiKey: "k" },
  dispatcher: dispatcher as never,
  fetchImpl,
  politenessMs: 0,
});

describe("gateBlurb", () => {
  const evidence =
    "Constantinople was the capital of the Byzantine Empire from 330. " +
    "The city stood on the Bosporus between Europe and Asia, walled on three sides, " +
    "and fell to the Ottomans in 1453 after a siege of fifty-three days.";

  it("accepts a compliant standing line", () => {
    const result = gateBlurb(
      "Constantinople was the capital of the Byzantine Empire from 330 onward.",
      evidence,
    );
    expect(result.ok).toBe(true);
  });

  it("rejects a name outside the packet (closed world)", () => {
    const result = gateBlurb(
      "Constantinople was the capital of the Byzantine Empire and rivaled Baghdad.",
      evidence,
    );
    expect(result.ok).toBe(false);
    expect(result.reasons.join(" ")).toContain("Baghdad");
  });

  it("enforces the blurb word bounds", () => {
    expect(gateBlurb("Constantinople was capital.", evidence).ok).toBe(false);
    const tooLong = `Constantinople ${"stood on the strait between two seas and two continents ".repeat(8)}still stands.`;
    expect(gateBlurb(tooLong, evidence).ok).toBe(false);
  });
});

describe("buildBlurbEvidence", () => {
  it("packs the lead only — article body never enters the packet", async () => {
    const { cache } = await scratch();
    const evidence = await buildBlurbEvidence(SPEC, cache, wikiFetch(LEAD_WIKITEXT));
    expect(evidence.text).toContain("capital of the Byzantine Empire from 330");
    expect(evidence.text).not.toContain("Secretname");
    expect(evidence.text).not.toContain("==History==");
    expect(evidence.checksum).toBe(bindEvidence(evidence.text));
  });

  it("carries the compiler-supplied labels the model may reuse", async () => {
    const { cache } = await scratch();
    const evidence = await buildBlurbEvidence(SPEC, cache, wikiFetch(LEAD_WIKITEXT));
    expect(evidence.text).toContain("Constantinople [constantinople]");
    expect(evidence.text).toContain("place");
    expect(evidence.revision).toBe("1300000001");
  });

  it("is not fooled by heading-like lines inside a template", async () => {
    const { cache } = await scratch();
    const tricky = `{{Infobox\n| map =\n== fake heading ==\n}}\n'''Constantinople''' was the capital of the [[Byzantine Empire]].\n\n==History==\nBody.\n`;
    const evidence = await buildBlurbEvidence(SPEC, cache, wikiFetch(tricky));
    expect(evidence.text).toContain("capital of the Byzantine Empire");
    expect(evidence.text).not.toContain("Body.");
  });
});

describe("generateBlurbBatch", () => {
  const COMPLIANT = {
    text: "Constantinople was the capital of the Byzantine Empire from 330. It fell to the Ottomans in 1453 after a siege.",
  };

  it("ships gated cells and sums usage across the batch (I13 accounting)", async () => {
    const { root, cache } = await scratch();
    const { dispatcher } = fakeDispatcher([COMPLIANT, COMPLIANT]);
    const second: BlurbSpec = { ...SPEC, door: "hagia-sophia", name: "Hagia Sophia" };
    const run = await generateBlurbBatch([SPEC, second], root, {
      ...OPTS(dispatcher, wikiFetch(LEAD_WIKITEXT)),
      cache,
    });
    expect(run.cells).toHaveLength(2);
    expect(run.skipped).toHaveLength(0);
    expect(run.usage.promptTokens).toBe(2000);
    expect(run.attemptsUsed).toBe(2);
    expect(run.cells[0]?.evidenceChecksum).toBe(bindEvidence(run.cells[0]?.evidence ?? ""));
    expect(run.cells[0]?.revision).toBe("1300000001");
  });

  it("retries a stray with its reasons, then ships — attempts counted", async () => {
    const { root, cache } = await scratch();
    const stray = { text: "Constantinople rivaled Baghdad and Cordoba in splendor and wealth." };
    const { dispatcher, requests } = fakeDispatcher([stray, COMPLIANT]);
    const run = await generateBlurbBatch([SPEC], root, {
      ...OPTS(dispatcher, wikiFetch(LEAD_WIKITEXT)),
      cache,
    });
    expect(run.cells).toHaveLength(1);
    expect(run.attemptsUsed).toBe(2);
    expect(requests[1]).toContain("rejected");
    expect(run.usage.promptTokens).toBe(2000);
  });

  it("skips a cell the gates never pass — its retries still bill to the batch", async () => {
    const { root, cache } = await scratch();
    const alwaysStray = {
      text: "Constantinople rivaled Baghdad and Cordoba in splendor and wealth beyond measure.",
    };
    const { dispatcher } = fakeDispatcher([alwaysStray]);
    const run = await generateBlurbBatch([SPEC], root, {
      ...OPTS(dispatcher, wikiFetch(LEAD_WIKITEXT)),
      cache,
      attempts: 2,
    });
    expect(run.cells).toHaveLength(0);
    expect(run.skipped).toHaveLength(1);
    expect(run.skipped[0]?.door).toBe("constantinople");
    expect(run.usage.promptTokens).toBe(2000);
    expect(run.attemptsUsed).toBe(2);
  });

  it("skips a record whose lead source cannot be fetched (honest absence)", async () => {
    const { root, cache } = await scratch();
    const deadFetch: FetchLike = async () => new Response("down", { status: 503 });
    const { dispatcher } = fakeDispatcher([COMPLIANT]);
    const run = await generateBlurbBatch([SPEC], root, {
      ...OPTS(dispatcher, deadFetch),
      cache,
    });
    expect(run.cells).toHaveLength(0);
    expect(run.skipped[0]?.reason).toContain("503");
  });

  it("cost: dollars per shipped cell divide the WHOLE batch's bill (I13)", async () => {
    const { root, cache } = await scratch();
    const alwaysStray = { text: "Constantinople rivaled Baghdad in splendor and wealth beyond." };
    const strayThenGood = fakeDispatcher([alwaysStray, COMPLIANT]);
    const failing: BlurbSpec = {
      ...SPEC,
      door: "nowhere",
      name: "Nowhere",
      wikipediaTitle: "Nowhere",
    };
    const deadThenLive: FetchLike = async (input, init) => {
      if (input.includes("Nowhere")) return new Response("down", { status: 503 });
      return wikiFetch(LEAD_WIKITEXT)(input, init);
    };
    const run = await generateBlurbBatch([SPEC, failing], root, {
      ...OPTS(strayThenGood.dispatcher, deadThenLive),
      cache,
    });
    const cost = blurbCostUsd(run);
    // 2 shipped-bound attempts (stray + good) + 1 skipped fetch: the shipped
    // cell carries the whole bill. 2000 prompt + 80 completion tokens.
    expect(run.cells).toHaveLength(1);
    expect(cost.totalUsd).toBeCloseTo(2000 * 0.075e-6 + 80 * 0.25e-6, 12);
    expect(cost.perShippedCellUsd).toBeCloseTo(cost.totalUsd / 1, 12);
  });
});

// The meter is the I13 economics instrument: it wraps a client and reports what the bake-off
// spent. Each test pins one total, so deleting the accumulation it covers fails the test.
import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { type ChatArgs, type ChatClient, type ChatOutcome, meter } from "../src/index";

const Schema = z.object({});

interface ScriptedUsage {
  promptTokens: number;
  completionTokens: number;
  costUsd: number | null;
  latencyMs: number;
}

/** A client that returns scripted usage per call; the value is irrelevant to the totals. */
function fake(model: string | undefined, script: ScriptedUsage[]): ChatClient {
  let index = 0;
  return {
    ...(model === undefined ? {} : { model }),
    async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
      const usage = script[index];
      index += 1;
      if (usage === undefined) throw new Error("the fake has no scripted usage left");
      return { value: args.schema.parse({}), usage, responseId: "fake", model: model ?? "unknown" };
    },
  };
}

/** A client whose every call throws the same error object. */
function throwing(model: string | undefined, error: Error): ChatClient {
  return {
    ...(model === undefined ? {} : { model }),
    async chatJson<T>(): Promise<ChatOutcome<T>> {
      throw error;
    },
  };
}

function call(client: ChatClient): Promise<unknown> {
  return client.chatJson({ system: "s", user: "u", maxTokens: 1, schema: Schema });
}

describe("meter", () => {
  test("sums tokens, latency and cost over two returned calls", async () => {
    const { client, totals } = meter(
      fake("openrouter/writer", [
        { promptTokens: 10, completionTokens: 4, costUsd: 0.25, latencyMs: 100 },
        { promptTokens: 20, completionTokens: 6, costUsd: 0.5, latencyMs: 300 },
      ]),
    );

    await call(client);
    await call(client);

    expect(totals()).toEqual({
      calls: 2,
      failures: 0,
      promptTokens: 30,
      completionTokens: 10,
      latencyMs: 400,
      costUsd: 0.75,
    });
  });

  test("a throwing call counts a failure and rethrows the same error object", async () => {
    const boom = new Error("provider down");
    const client = meter(throwing("openrouter/writer", boom));

    const caught = await call(client.client).then(
      () => null,
      (error: unknown) => error,
    );

    expect(caught).toBe(boom);
    expect(client.totals()).toEqual({
      calls: 0,
      failures: 1,
      promptTokens: 0,
      completionTokens: 0,
      latencyMs: 0,
      costUsd: 0,
    });
  });

  test("one null cost makes costUsd null even beside priced calls", async () => {
    const { client, totals } = meter(
      fake("opencode-go/writer", [
        { promptTokens: 1, completionTokens: 1, costUsd: 0.5, latencyMs: 1 },
        { promptTokens: 1, completionTokens: 1, costUsd: null, latencyMs: 1 },
        { promptTokens: 1, completionTokens: 1, costUsd: 0.5, latencyMs: 1 },
      ]),
    );

    await call(client);
    await call(client);
    await call(client);

    expect(totals().costUsd).toBeNull();
    expect(totals().calls).toBe(3);
  });

  test("keeps the wrapped client's model id so the audit still sees it", () => {
    expect(meter(fake("openrouter/writer", [])).client.model).toBe("openrouter/writer");
  });
});

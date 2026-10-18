// The provider client is the I7 lane boundary: one OpenAI-compatible chat wire
// for both measured routes, with the caller's Zod schema as the only thing that
// may validate model output. A fake fetch pins the request shape and every
// failure path; the LIVE smoke is the only test that touches a real provider.
import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  BudgetExhausted,
  type ChatClient,
  createChatClient,
  EmptyResponse,
  type FetchLike,
  HttpError,
  InvalidOutput,
} from "../src/index";

const KEY = "sentinel-key-3f9a";
const PersonSchema = z.object({ name: z.string() });

type Captured = {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
};

type Scripted = { status?: number; body: string; headers?: Record<string, string> };

function serve(script: Scripted[]): { fetch: FetchLike; calls: Captured[] } {
  const calls: Captured[] = [];
  let index = 0;
  const fetchImpl: FetchLike = async (url, init) => {
    const raw = init.body;
    calls.push({
      url,
      headers: { ...(init.headers as unknown as Record<string, string>) },
      body: JSON.parse(typeof raw === "string" ? raw : "") as Record<string, unknown>,
    });
    const step = script[Math.min(index, script.length - 1)];
    index += 1;
    if (!step) throw new Error("fake fetch has no scripted response");
    return new Response(step.body, {
      status: step.status ?? 200,
      headers: step.headers ?? {},
    });
  };
  return { fetch: fetchImpl, calls };
}

function reply(content: string | null, options: { finish?: string; cost?: number } = {}): Scripted {
  return {
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id: "resp-1",
      model: "measured-model",
      choices: [{ finish_reason: options.finish ?? "stop", message: { content } }],
      usage: {
        prompt_tokens: 11,
        completion_tokens: 7,
        ...(options.cost === undefined ? {} : { cost: options.cost }),
      },
    }),
  };
}

function fail(status: number, body: string, headers: Record<string, string> = {}): Scripted {
  return { status, body, headers };
}

function request(client: ChatClient, extra: Record<string, unknown> = {}): Promise<unknown> {
  return client.chatJson({
    system: "Answer with JSON only.",
    user: 'Return {"name": "x"}.',
    maxTokens: 64,
    schema: PersonSchema,
    ...extra,
  });
}

function openrouterClient(
  fetchImpl: FetchLike,
  overrides: { sleep?: (ms: number) => Promise<void> } = {},
) {
  return createChatClient({
    model: "openrouter/stealth/space-bunny-alpha",
    env: { OPENROUTER_API_KEY: KEY },
    fetch: fetchImpl,
    ...overrides,
  });
}

function opencodeClient(
  fetchImpl: FetchLike,
  overrides: { sleep?: (ms: number) => Promise<void> } = {},
) {
  return createChatClient({
    model: "opencode-go/longcat-2.5-preview-free",
    session: "batch-1",
    env: { OPENCODE_GO_KEY: KEY },
    fetch: fetchImpl,
    ...overrides,
  });
}

describe("routing", () => {
  test("an openrouter model hits the OpenRouter base URL and keeps the sub-path", async () => {
    const fake = serve([reply('{"name":"Ada"}')]);
    await request(openrouterClient(fake.fetch));
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]?.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(fake.calls[0]?.body.model).toBe("stealth/space-bunny-alpha");
  });

  test("an opencode-go model hits the OpenCode Go base URL", async () => {
    const fake = serve([reply('{"name":"Ada"}')]);
    await request(opencodeClient(fake.fetch));
    expect(fake.calls[0]?.url).toBe("https://opencode.ai/zen/go/v1/chat/completions");
    expect(fake.calls[0]?.body.model).toBe("longcat-2.5-preview-free");
  });

  test("the API key travels only in the Authorization header", async () => {
    const fake = serve([reply('{"name":"Ada"}')]);
    await request(openrouterClient(fake.fetch));
    expect(fake.calls[0]?.headers.Authorization).toBe(`Bearer ${KEY}`);
  });
});

describe("route-specific parameters", () => {
  test("opencode-go carries the session header and openrouter does not", async () => {
    const go = serve([reply('{"name":"Ada"}')]);
    await request(opencodeClient(go.fetch));
    expect(go.calls[0]?.headers["x-opencode-session"]).toBe("batch-1");
    expect(go.calls[0]?.headers["User-Agent"]).toMatch(/^PalimpsestBuild\//);

    const open = serve([reply('{"name":"Ada"}')]);
    await request(openrouterClient(open.fetch));
    expect(open.calls[0]?.headers["x-opencode-session"]).toBeUndefined();
  });

  test("reasoning effort is sent in each route's own parameter", async () => {
    const open = serve([reply('{"name":"Ada"}')]);
    await request(openrouterClient(open.fetch), { reasoningEffort: "low" });
    expect(open.calls[0]?.body.reasoning).toEqual({ effort: "low" });
    expect(open.calls[0]?.body.reasoning_effort).toBeUndefined();

    const go = serve([reply('{"name":"Ada"}')]);
    await request(opencodeClient(go.fetch), { reasoningEffort: "low" });
    expect(go.calls[0]?.body.reasoning_effort).toBe("low");
    expect(go.calls[0]?.body.reasoning).toBeUndefined();

    const unset = serve([reply('{"name":"Ada"}')]);
    await request(opencodeClient(unset.fetch));
    expect(unset.calls[0]?.body.reasoning_effort).toBeUndefined();
  });

  test("both routes ask for a JSON object", async () => {
    const open = serve([reply('{"name":"Ada"}')]);
    await request(openrouterClient(open.fetch));
    expect(open.calls[0]?.body.response_format).toEqual({ type: "json_object" });

    const go = serve([reply('{"name":"Ada"}')]);
    await request(opencodeClient(go.fetch));
    expect(go.calls[0]?.body.response_format).toEqual({ type: "json_object" });
  });
});

describe("content handling", () => {
  test("a single surrounding markdown fence is stripped before parsing", async () => {
    const fake = serve([reply('```json\n{"name":"Ada"}\n```')]);
    const outcome = await request(openrouterClient(fake.fetch));
    expect((outcome as { value: unknown }).value).toEqual({ name: "Ada" });
  });

  test("usage comes back with cost when the provider reports it", async () => {
    const fake = serve([reply('{"name":"Ada"}', { cost: 0.0123 })]);
    const outcome = await request(openrouterClient(fake.fetch));
    expect((outcome as { usage: { costUsd: number | null } }).usage.costUsd).toBe(0.0123);
  });

  test("cost is null when the provider omits it", async () => {
    const fake = serve([reply('{"name":"Ada"}')]);
    const outcome = await request(openrouterClient(fake.fetch));
    expect((outcome as { usage: { costUsd: number | null } }).usage.costUsd).toBeNull();
  });

  test("null content with finish_reason length is BudgetExhausted", async () => {
    const fake = serve([reply(null, { finish: "length" })]);
    await expect(request(openrouterClient(fake.fetch))).rejects.toBeInstanceOf(BudgetExhausted);
  });

  test("empty content otherwise is EmptyResponse", async () => {
    const fake = serve([reply(null)]);
    await expect(request(openrouterClient(fake.fetch))).rejects.toBeInstanceOf(EmptyResponse);
  });

  test("unparseable content is InvalidOutput carrying the raw text", async () => {
    const fake = serve([reply("I cannot answer that.")]);
    const err = await request(openrouterClient(fake.fetch)).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(InvalidOutput);
    if (err instanceof InvalidOutput) expect(err.raw).toBe("I cannot answer that.");
  });

  test("JSON that fails the caller's schema is InvalidOutput", async () => {
    const fake = serve([reply('{"name":7}')]);
    await expect(request(openrouterClient(fake.fetch))).rejects.toBeInstanceOf(InvalidOutput);
  });
});

describe("transport", () => {
  test("a 429 honours Retry-After and is retried, then the call succeeds", async () => {
    const fake = serve([fail(429, "slow down", { "retry-after": "2" }), reply('{"name":"Ada"}')]);
    const sleeps: number[] = [];
    const client = openrouterClient(fake.fetch, {
      sleep: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    });
    const outcome = await request(client);
    expect((outcome as { value: unknown }).value).toEqual({ name: "Ada" });
    expect(fake.calls).toHaveLength(2);
    expect(sleeps).toEqual([2000]);
  });

  test("a 500 is retried and gives up after six attempts", async () => {
    const fake = serve([fail(500, "boom")]);
    const client = openrouterClient(fake.fetch, { sleep: () => Promise.resolve() });
    await expect(request(client)).rejects.toBeInstanceOf(HttpError);
    expect(fake.calls).toHaveLength(6);
  });

  test("a rate limit without Retry-After waits minutes, not seconds, before giving up", async () => {
    // Beam's free endpoint answered 429 for over a minute and killed a 16-minute writing run.
    const fake = serve([fail(429, "Rate limit exceeded")]);
    const sleeps: number[] = [];
    const client = openrouterClient(fake.fetch, {
      sleep: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    });
    await expect(request(client)).rejects.toBeInstanceOf(HttpError);
    expect(fake.calls).toHaveLength(10);
    expect(sleeps).toEqual([
      15_000, 30_000, 60_000, 120_000, 120_000, 120_000, 120_000, 120_000, 120_000,
    ]);
  });

  test("a 400 is not retried", async () => {
    const fake = serve([fail(400, "bad request")]);
    const client = openrouterClient(fake.fetch, { sleep: () => Promise.resolve() });
    await expect(request(client)).rejects.toBeInstanceOf(HttpError);
    expect(fake.calls).toHaveLength(1);
  });

  test("the error body is truncated and the status is preserved", async () => {
    const fake = serve([fail(400, "x".repeat(500))]);
    const client = openrouterClient(fake.fetch, { sleep: () => Promise.resolve() });
    const err = await request(client).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(HttpError);
    if (err instanceof HttpError) {
      expect(err.status).toBe(400);
      expect(err.body).toHaveLength(300);
    }
  });
});

describe("the key never leaks", () => {
  test("a thrown error scrubs the key even when the provider echoes it", async () => {
    const cases: Promise<unknown>[] = [
      request(
        openrouterClient(serve([fail(400, `bad key ${KEY}`)]).fetch, {
          sleep: () => Promise.resolve(),
        }),
      ),
      request(openrouterClient(serve([reply(`leaked ${KEY}`)]).fetch)),
    ];
    for (const promise of cases) {
      const err = await promise.then(
        () => null,
        (e: unknown) => e,
      );
      expect(String(err)).not.toContain(KEY);
      if (err instanceof InvalidOutput) expect(err.raw).not.toContain(KEY);
    }
  });
});

describe("construction", () => {
  test("a missing key is named by its env var, never its value", () => {
    expect(() => createChatClient({ model: "openrouter/x", env: {} })).toThrow(
      "OPENROUTER_API_KEY",
    );
    expect(() => createChatClient({ model: "opencode-go/x", session: "s", env: {} })).toThrow(
      "OPENCODE_GO_KEY",
    );
  });

  test("an unknown route or a model without a route is refused", () => {
    expect(() =>
      createChatClient({ model: "gemini/pro", env: { OPENROUTER_API_KEY: KEY } }),
    ).toThrow("unknown route");
    expect(() => createChatClient({ model: "noname", env: { OPENROUTER_API_KEY: KEY } })).toThrow(
      "route/model",
    );
  });

  test("opencode-go needs a session id", () => {
    expect(() =>
      createChatClient({ model: "opencode-go/x", env: { OPENCODE_GO_KEY: KEY } }),
    ).toThrow("x-opencode-session");
  });
});

test.skipIf(!process.env.LIVE)(
  "live: each route answers one tiny JSON request",
  async () => {
    const openrouter = createChatClient({
      model: "openrouter/stealth/space-bunny-alpha",
      env: process.env,
      fetch: globalThis.fetch,
    });
    const a = await openrouter.chatJson({
      system: "Return only the JSON object.",
      user: 'Reply with {"ok": true}.',
      maxTokens: 64,
      reasoningEffort: "low",
      schema: z.object({ ok: z.boolean() }),
    });
    expect(a.value.ok).toBe(true);

    const opencode = createChatClient({
      model: "opencode-go/longcat-2.5-preview-free",
      session: "r3-2-smoke",
      env: process.env,
      fetch: globalThis.fetch,
    });
    const b = await opencode.chatJson({
      system: "Return only the JSON object.",
      user: 'Reply with {"ok": true}.',
      maxTokens: 64,
      schema: z.object({ ok: z.boolean() }),
    });
    expect(b.value.ok).toBe(true);
  },
  120_000,
);

describe("review hardening", () => {
  test("returns every outcome field from the completion", async () => {
    const { fetch } = serve([reply('{"name":"Vesalius"}', { cost: 0.002 })]);
    const outcome = await openrouterClient(fetch).chatJson({
      system: "s",
      user: "u",
      maxTokens: 64,
      schema: PersonSchema,
    });
    expect(outcome.value).toEqual({ name: "Vesalius" });
    expect(outcome.responseId).toBe("resp-1");
    expect(outcome.model).toBe("measured-model");
    expect(outcome.usage.promptTokens).toBe(11);
    expect(outcome.usage.completionTokens).toBe(7);
    expect(outcome.usage.costUsd).toBe(0.002);
    expect(outcome.usage.latencyMs).toBeGreaterThanOrEqual(0);
  });

  test("times out a reply whose body never finishes", async () => {
    const stalled: FetchLike = async (_url, init) =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{"id":'));
            init.signal?.addEventListener("abort", () =>
              controller.error(new DOMException("aborted", "AbortError")),
            );
          },
        }),
        { status: 200 },
      );
    const client = createChatClient({
      model: "openrouter/stealth/space-bunny-alpha",
      env: { OPENROUTER_API_KEY: KEY },
      fetch: stalled,
      timeoutMs: 20,
    });
    await expect(request(client)).rejects.toThrow(/timed out after 20 ms/);
  });

  test("never lets the key out through a transport error", async () => {
    const leaky: FetchLike = async () => {
      throw new Error(`socket closed while sending Bearer ${KEY}`);
    };
    const error = (await request(openrouterClient(leaky)).catch(
      (cause: unknown) => cause,
    )) as Error;
    expect(error.message).not.toContain(KEY);
    expect(error.message).toContain("provider request failed");
  });

  test("names a reply without choices as a malformed completion, not an empty one", async () => {
    const { fetch } = serve([{ body: JSON.stringify({ id: "x", usage: {} }) }]);
    await expect(request(openrouterClient(fetch))).rejects.toThrow(/not a chat completion/);
  });

  test("recovers the JSON object when the model wraps it in prose", async () => {
    const { fetch } = serve([
      reply('Here is the rewrite:\n{"name":"Osiander"}\nI fixed every check.'),
    ]);
    const outcome = (await request(openrouterClient(fetch))) as { value: { name: string } };
    expect(outcome.value.name).toBe("Osiander");
  });

  test("caps a Retry-After that would stall a batch", async () => {
    const slept: number[] = [];
    const { fetch } = serve([fail(429, "busy", { "retry-after": "86400" }), reply('{"name":"x"}')]);
    await request(openrouterClient(fetch, { sleep: async (ms) => void slept.push(ms) }));
    expect(slept).toEqual([120_000]);
  });

  test("refuses an empty session id and an empty model name", () => {
    expect(() =>
      createChatClient({
        model: "opencode-go/longcat-2.5-preview-free",
        session: "",
        env: { OPENCODE_GO_KEY: KEY },
      }),
    ).toThrow(/session id/);
    expect(() =>
      createChatClient({ model: "openrouter/", env: { OPENROUTER_API_KEY: KEY } }),
    ).toThrow(/route\/model/);
  });
});

test("retries a 200 whose body is an upstream error, and names it when it persists", async () => {
  const upstream = {
    body: JSON.stringify({ error: { code: 502, message: "Provider returned error" } }),
  };
  const slept: number[] = [];
  const { fetch } = serve([upstream, reply('{"name":"x"}')]);
  await request(openrouterClient(fetch, { sleep: async (ms) => void slept.push(ms) }));
  expect(slept).toHaveLength(1);

  const { fetch: always } = serve([upstream]);
  const error = (await request(openrouterClient(always, { sleep: async () => {} })).catch(
    (cause: unknown) => cause,
  )) as Error;
  expect(error.message).toContain("Provider returned error");
});

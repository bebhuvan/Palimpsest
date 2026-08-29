// Provider + retry tests: no network. The provider is exercised through an
// injected dispatcher (the same seam the live client uses), so JSON-mode
// parsing, usage capture, key handling and reasoning-model quirks are tested
// hermetically. Retry-with-feedback is tested with scripted call sequences.
import { describe, expect, test } from "bun:test";
import { type ChatRequest, chatJson, extractJson, generateValidated } from "@palimpsest/llm";
import { z } from "zod";

const GLM_REPLY = {
  choices: [
    {
      index: 0,
      finish_reason: "stop",
      message: {
        role: "assistant",
        content: '{"answer":"Copernicus"}',
        reasoning_content: "The user asks who moved the Earth.",
      },
    },
  ],
  usage: {
    prompt_tokens: 12,
    completion_tokens: 7,
    total_tokens: 19,
  },
  id: "resp-1",
  model: "glm-5.3-flash",
};

describe("chatJson (provider client)", () => {
  test("parses content, ignores reasoning, captures usage", async () => {
    const calls: ChatRequest[] = [];
    const result = await chatJson(
      { system: "s", user: "u", maxTokens: 64, reasoningEffort: "low" },
      {
        config: { baseUrl: "https://api.z.ai/api/paas/v4", model: "glm-5.3-flash", apiKey: "k" },
        dispatcher: (request) => {
          calls.push(request);
          return Promise.resolve(new Response(JSON.stringify(GLM_REPLY), { status: 200 }));
        },
      },
    );
    expect(result.text).toBe('{"answer":"Copernicus"}');
    expect(result.usage.promptTokens).toBe(12);
    expect(result.usage.completionTokens).toBe(7);
    expect(result.responseId).toBe("resp-1");
    expect(calls[0]?.body.model).toBe("glm-5.3-flash");
    // GLM-5.3-family always reasons (docs); the effort is capped, reasoning
    // content never requested back, and none is sent to the endpoint.
    expect(calls[0]?.body.reasoning_effort).toBe("low");
    expect(calls[0]?.body.thinking).toEqual({ type: "enabled" });
    expect(JSON.stringify(calls[0]?.body)).not.toContain("reasoning_content");
  });

  test("provider errors surface the status, never the key", async () => {
    const result = chatJson(
      { system: "s", user: "u", maxTokens: 64 },
      {
        config: { baseUrl: "https://x", model: "m", apiKey: "secret-key" },
        dispatcher: () => Promise.resolve(new Response("denied", { status: 401 })),
      },
    );
    expect(result).rejects.toThrow("401");
    expect(result).rejects.not.toThrow(/secret-key/);
  });
});

describe("extractJson (defensive parsing of model output)", () => {
  test("parses a bare object and an object in a code fence", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
    expect(extractJson('Here you go:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  test("throws a named reason on garbage", () => {
    expect(() => extractJson("not json at all")).toThrow(/json/i);
  });
});

describe("generateValidated (retry-with-feedback)", () => {
  const schema = z.object({ answer: z.string() });

  test("returns the first valid answer", async () => {
    const { value, attemptsUsed } = await generateValidated({
      attempts: 3,
      call: () => Promise.resolve('{"answer":"ok"}'),
      parse: (text) => schema.parse(extractJson(text)),
      validate: () => [],
    });
    expect(value.answer).toBe("ok");
    expect(attemptsUsed).toBe(1);
  });

  test("a parse failure feeds back and the retry can pass", async () => {
    const feedbacks: (string | null)[] = [];
    const { attemptsUsed } = await generateValidated({
      attempts: 3,
      call: (feedback) => {
        feedbacks.push(feedback);
        return Promise.resolve(feedback == null ? "garbage" : '{"answer":"ok"}');
      },
      parse: (text) => schema.parse(extractJson(text)),
      validate: () => [],
    });
    expect(attemptsUsed).toBe(2);
    expect(feedbacks[1]).toMatch(/json/i);
  });

  test("gate reasons are carried back as feedback, never loosened", async () => {
    const feedbacks: (string | null)[] = [];
    const { value, attemptsUsed } = await generateValidated({
      attempts: 3,
      call: (feedback) => {
        feedbacks.push(feedback);
        return Promise.resolve(
          feedback == null ? '{"answer":"invented name"}' : '{"answer":"fine"}',
        );
      },
      parse: (text) => schema.parse(extractJson(text)),
      validate: (value) => (value.answer.includes("invented") ? ["unsupported names: X"] : []),
    });
    expect(attemptsUsed).toBe(2);
    expect(feedbacks[1]).toContain("unsupported names");
    expect(value.answer).toBe("fine");
  });

  test("exhausted attempts throw with the last reasons", async () => {
    const run = generateValidated({
      attempts: 2,
      call: () => Promise.resolve('{"answer":"bad"}'),
      parse: (text) => schema.parse(extractJson(text)),
      validate: () => ["tell: vibrant"],
    });
    expect(run).rejects.toThrow(/vibrant/);
  });
});

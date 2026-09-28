// Provider client (I7 lane boundary): one OpenAI-compatible chat-completions
// wire for the two measured routes, and the caller's Zod schema as the only
// thing that may validate model output. Model output is untrusted input: it is
// parsed and schema-checked here, before the lane can touch it. The API key
// lives only in the Authorization header and is scrubbed from every error.

import type { ZodType } from "zod";
import { z } from "zod";

const ROUTES = {
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", keyEnv: "OPENROUTER_API_KEY" },
  "opencode-go": { baseUrl: "https://opencode.ai/zen/go/v1", keyEnv: "OPENCODE_GO_KEY" },
} as const;

type RouteName = keyof typeof ROUTES;

// Mimo 2.6 Flash took 148 s on a 184 KB packet under load (LongCat 59 s on
// 36 KB): the per-request timeout must cover the slowest measured case.
const DEFAULT_TIMEOUT_MS = 300_000;
const MAX_ATTEMPTS = 4;
const BACKOFF_BASE_MS = 500;
const ERROR_BODY_LIMIT = 300;
const REDACTED = "[redacted-key]";

const CompletionSchema = z.object({
  id: z.string().optional(),
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish() }).nullish(),
      }),
    )
    .optional(),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      completion_tokens: z.number().optional(),
      cost: z.number().nullish(),
    })
    .optional(),
});

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface ChatUsage {
  promptTokens: number;
  completionTokens: number;
  costUsd: number | null;
  latencyMs: number;
}

export interface ChatArgs<T> {
  system: string;
  user: string;
  maxTokens: number;
  reasoningEffort?: "low" | "medium" | "high";
  schema: ZodType<T>;
}

export interface ChatOutcome<T> {
  value: T;
  usage: ChatUsage;
  responseId: string;
  model: string;
}

export interface ChatClient {
  chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>>;
}

export interface ChatClientOptions {
  model: string;
  session?: string;
  env: Record<string, string | undefined>;
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`provider HTTP ${status}: ${body}`);
    this.name = "HttpError";
  }
}

export class BudgetExhausted extends Error {
  constructor(readonly responseId: string) {
    super("model spent its whole token budget before returning content");
    this.name = "BudgetExhausted";
  }
}

export class EmptyResponse extends Error {
  constructor(readonly responseId: string) {
    super("model returned no content");
    this.name = "EmptyResponse";
  }
}

export class InvalidOutput extends Error {
  constructor(
    readonly raw: string,
    reason: string,
  ) {
    super(`model output rejected: ${reason}`);
    this.name = "InvalidOutput";
  }
}

function isRoute(name: string): name is RouteName {
  return Object.hasOwn(ROUTES, name);
}

function resolveRoute(model: string): { route: RouteName; modelId: string } {
  const slash = model.indexOf("/");
  if (slash <= 0) throw new Error(`model "${model}" is not named "route/model"`);
  const route = model.slice(0, slash);
  if (!isRoute(route)) throw new Error(`unknown route "${route}" in model "${model}"`);
  return { route, modelId: model.slice(slash + 1) };
}

function scrub(text: string, secret: string): string {
  return secret === "" ? text : text.split(secret).join(REDACTED);
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  // LongCat 2.5 sometimes wraps its JSON object in one markdown fence.
  const fenced = /^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/.exec(trimmed);
  return fenced?.[1] ?? trimmed;
}

function retryDelayMs(response: Response, attempt: number): number {
  const header = response.headers.get("retry-after");
  if (header !== null) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
    const at = Date.parse(header);
    if (!Number.isNaN(at)) return Math.max(0, at - Date.now());
  }
  return BACKOFF_BASE_MS * 2 ** (attempt - 1);
}

function buildBody<T>(
  route: RouteName,
  modelId: string,
  args: ChatArgs<T>,
): Record<string, unknown> {
  return {
    model: modelId,
    max_tokens: args.maxTokens,
    messages: [
      { role: "system", content: args.system },
      { role: "user", content: args.user },
    ],
    response_format: { type: "json_object" },
    // Space Bunny spends a 4,000-token hidden reasoning budget and returns
    // content:null unless this is sent; OpenCode Go refuses the parameter.
    ...(route === "openrouter" && args.reasoningEffort !== undefined
      ? { reasoning: { effort: args.reasoningEffort } }
      : {}),
  };
}

async function dispatch(
  fetchImpl: FetchLike,
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`provider request timed out after ${timeoutMs} ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function readOutcome<T>(
  response: Response,
  schema: ZodType<T>,
  secret: string,
  requestedModel: string,
  startedAt: number,
): Promise<ChatOutcome<T>> {
  const payload: unknown = await response.json().catch(() => undefined);
  const envelope = CompletionSchema.safeParse(payload);
  if (!envelope.success)
    throw new Error(`provider response lacked a choices array (HTTP ${response.status})`);
  const parsed = envelope.data;
  const choice = parsed.choices?.[0];
  const content = choice?.message?.content;
  const responseId = parsed.id ?? "";
  if (content === null || content === undefined || content.trim() === "") {
    if (choice?.finish_reason === "length") throw new BudgetExhausted(responseId);
    throw new EmptyResponse(responseId);
  }
  const raw = scrub(content, secret);
  let decoded: unknown;
  try {
    decoded = JSON.parse(stripFence(content));
  } catch {
    throw new InvalidOutput(raw, "not valid JSON");
  }
  const result = schema.safeParse(decoded);
  if (!result.success) throw new InvalidOutput(raw, "failed schema validation");
  return {
    value: result.data,
    usage: {
      promptTokens: parsed.usage?.prompt_tokens ?? 0,
      completionTokens: parsed.usage?.completion_tokens ?? 0,
      // OpenRouter reports usage.cost; OpenCode Go omits it, so cost is null (I13).
      costUsd: typeof parsed.usage?.cost === "number" ? parsed.usage.cost : null,
      latencyMs: Math.round(performance.now() - startedAt),
    },
    responseId,
    model: parsed.model ?? requestedModel,
  };
}

export function createChatClient(options: ChatClientOptions): ChatClient {
  const { route, modelId } = resolveRoute(options.model);
  const { baseUrl, keyEnv } = ROUTES[route];
  const key = options.env[keyEnv];
  if (key === undefined || key === "") throw new Error(`missing env var ${keyEnv}`);
  // OpenCode Go answers 400 MissingSessionID without this header, so the caller
  // must supply the id (the campaign batch id) it already runs under.
  if (route === "opencode-go" && options.session === undefined)
    throw new Error("opencode-go needs a session id for the x-opencode-session header");
  const fetchImpl = options.fetch ?? fetch;
  const sleep =
    options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const url = `${baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
  if (route === "opencode-go" && options.session !== undefined)
    headers["x-opencode-session"] = options.session;

  return {
    async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
      const body = buildBody(route, modelId, args);
      const startedAt = performance.now();
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        const response = await dispatch(fetchImpl, url, headers, body, timeoutMs);
        if (response.ok) return await readOutcome(response, args.schema, key, modelId, startedAt);
        const detail = scrub(await response.text(), key).slice(0, ERROR_BODY_LIMIT);
        const retryable = response.status === 429 || response.status >= 500;
        if (retryable && attempt < MAX_ATTEMPTS) {
          await sleep(retryDelayMs(response, attempt));
          continue;
        }
        throw new HttpError(response.status, detail);
      }
      throw new Error("retry loop ended without a response");
    },
  };
}

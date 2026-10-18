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
const USER_AGENT = "PalimpsestBuild/0.1 (history dossiers; r.bhuvanesh2007@gmail.com)";
// Batch runs outlive short upstream outages: Space Bunny answered "upstream error 502" through
// four attempts spread over 3.5 s and killed a 20-minute writing job. Six attempts from 2 s
// wait about a minute in all before giving up.
const MAX_ATTEMPTS = 6;
const BACKOFF_BASE_MS = 2_000;
// A rate limit is a quota window, not a blip: Beam's free endpoint answered 429 for over a
// minute and killed a 16-minute writing run. Rate limits wait from 15 s, doubling to the
// two-minute cap, about fifteen minutes in all.
const RATE_LIMITED_ATTEMPTS = 10;
const RATE_LIMIT_BASE_MS = 15_000;
const ERROR_BODY_LIMIT = 300;
const REDACTED = "[redacted-key]";
// A Retry-After beyond this is a provider outage, not a pause; waiting a day per attempt
// would stall a whole campaign batch.
const MAX_RETRY_DELAY_MS = 120_000;

const CompletionSchema = z.object({
  id: z.string().optional(),
  model: z.string().optional(),
  choices: z.array(
    z.object({
      finish_reason: z.string().nullish(),
      message: z.object({ content: z.string().nullish() }).nullish(),
    }),
  ),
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
  /**
   * The route-qualified model this client calls. The audit refuses to run
   * unless the grader and writer report different ids, so a client that does
   * not report one is rejected there rather than guessed at.
   */
  readonly model?: string;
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
  if (slash <= 0 || slash === model.length - 1) {
    throw new Error(`model "${model}" is not named "route/model"`);
  }
  const route = model.slice(0, slash);
  if (!isRoute(route)) throw new Error(`unknown route "${route}" in model "${model}"`);
  return { route, modelId: model.slice(slash + 1) };
}

function scrub(text: string, secret: string): string {
  return secret === "" ? text : text.split(secret).join(REDACTED);
}

/**
 * The JSON object in a reply. LongCat 2.5 sometimes wraps it in a markdown fence, and Space
 * Bunny, asked to rewrite, sometimes adds prose around it despite JSON mode (measured on the
 * 2026-09-28 preview run), so the outermost {...} span is tried when the whole text is not JSON.
 */
function decodeJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/.exec(trimmed);
  const candidate = fenced?.[1] ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch (error) {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start === -1 || end <= start) throw error;
    return JSON.parse(candidate.slice(start, end + 1));
  }
}

function retryDelayMs(response: Response, attempt: number): number {
  const header = response.headers.get("retry-after");
  if (header !== null) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0)
      return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
    const at = Date.parse(header);
    if (!Number.isNaN(at)) return Math.min(Math.max(0, at - Date.now()), MAX_RETRY_DELAY_MS);
  }
  const base = response.status === 429 ? RATE_LIMIT_BASE_MS : BACKOFF_BASE_MS;
  return Math.min(base * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS);
}

/**
 * How many attempts a failed reply earns: none beyond the first for a client error, the long
 * patience for a rate limit, the short one for a transient fault. OpenRouter can answer 200
 * with an error body when the upstream model fails (measured 2026-09-28 on a 100 KB scout
 * prompt); that is a transient fault, like a 5xx.
 */
function attemptsAllowed(status: number, upstreamFailed: boolean): number {
  if (status === 429) return RATE_LIMITED_ATTEMPTS;
  return upstreamFailed || status >= 500 ? MAX_ATTEMPTS : 1;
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
    // Reasoning models left unbounded spend the whole token budget thinking and return no
    // content (Space Bunny, Beam and DeepSeek v4 Pro all did on large packets). OpenRouter takes
    // its own `reasoning` object; OpenCode Go takes the OpenAI-style field and rejects the other.
    ...(args.reasoningEffort === undefined
      ? {}
      : route === "openrouter"
        ? { reasoning: { effort: args.reasoningEffort } }
        : { reasoning_effort: args.reasoningEffort }),
  };
}

interface Reply {
  status: number;
  ok: boolean;
  text: string;
  retryAfterMs: (attempt: number) => number;
}

/** One request with its body read inside the deadline: a 200 whose body stalls must time out too. */
async function dispatch(
  fetchImpl: FetchLike,
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number,
  secret: string,
): Promise<Reply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    return {
      status: response.status,
      ok: response.ok,
      text,
      retryAfterMs: (attempt) => retryDelayMs(response, attempt),
    };
  } catch (err) {
    if (controller.signal.aborted) {
      throw new Error(`provider request timed out after ${timeoutMs} ms`);
    }
    // A transport error's text is not ours to trust; it must not carry the key either.
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`provider request failed: ${scrub(message, secret)}`);
  } finally {
    clearTimeout(timer);
  }
}

const UpstreamErrorSchema = z.object({
  error: z.object({
    message: z.string().optional(),
    code: z.union([z.string(), z.number()]).optional(),
  }),
});

/** The error an HTTP-200 body carries instead of a completion, or undefined when it has none. */
function upstreamError(text: string): string | undefined {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return undefined;
  }
  const parsed = UpstreamErrorSchema.safeParse(payload);
  if (!parsed.success) return undefined;
  return `upstream error ${parsed.data.error.code ?? ""}: ${parsed.data.error.message ?? "no message"}`;
}

function readOutcome<T>(
  reply: Reply,
  schema: ZodType<T>,
  secret: string,
  requestedModel: string,
  startedAt: number,
): ChatOutcome<T> {
  let payload: unknown;
  try {
    payload = JSON.parse(reply.text);
  } catch {
    throw new Error(`provider reply is not JSON (HTTP ${reply.status})`);
  }
  const envelope = CompletionSchema.safeParse(payload);
  if (!envelope.success) {
    throw new Error(`provider reply is not a chat completion (HTTP ${reply.status})`);
  }
  const parsed = envelope.data;
  const choice = parsed.choices[0];
  const content = choice?.message?.content;
  const responseId = parsed.id ?? "";
  if (content === null || content === undefined || content.trim() === "") {
    if (choice?.finish_reason === "length") throw new BudgetExhausted(responseId);
    throw new EmptyResponse(responseId);
  }
  const raw = scrub(content, secret);
  let decoded: unknown;
  try {
    decoded = decodeJson(content);
  } catch {
    throw new InvalidOutput(raw, "not valid JSON");
  }
  const result = schema.safeParse(decoded);
  if (!result.success) {
    // The first issues say which field was wrong, for the log and for a caller's retry prompt.
    const issues = result.error.issues
      .slice(0, 3)
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new InvalidOutput(raw, `failed schema validation (${issues})`);
  }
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
  if (route === "opencode-go" && (options.session === undefined || options.session === ""))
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
  // OpenCode Go asks direct clients to name themselves and keep one session id per batch.
  if (route === "opencode-go" && options.session !== undefined) {
    headers["x-opencode-session"] = options.session;
    headers["User-Agent"] = USER_AGENT;
  }

  return {
    model: options.model,
    async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
      const body = buildBody(route, modelId, args);
      const startedAt = performance.now();
      for (let attempt = 1; ; attempt++) {
        const reply = await dispatch(fetchImpl, url, headers, body, timeoutMs, key);
        const upstream = reply.ok ? upstreamError(reply.text) : undefined;
        if (reply.ok && upstream === undefined) {
          return readOutcome(reply, args.schema, key, modelId, startedAt);
        }
        const detail = scrub(upstream ?? reply.text, key).slice(0, ERROR_BODY_LIMIT);
        if (attempt >= attemptsAllowed(reply.status, upstream !== undefined))
          throw new HttpError(reply.status, detail);
        await sleep(reply.retryAfterMs(attempt));
      }
    },
  };
}

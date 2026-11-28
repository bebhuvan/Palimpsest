import { spawn } from "node:child_process";
import { tmpdir } from "node:os";

export const DEFAULT_SYNTHESIS_MODEL = "zai/glm-5.3-flash";

type ProviderRoute =
  | "zai"
  | "opencode-go"
  | "opencode"
  | "openrouter"
  | "openai"
  | "nvidia"
  | "anthropic";

export interface ResolvedModelRoute {
  route: ProviderRoute;
  model: string;
  endpoint: string;
  envVar: string;
}

export interface LlmUsage {
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
}

export interface JsonCompletionOptions {
  modelSpec?: string | undefined;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  retries?: number | undefined;
  retryDelayMs?: number | undefined;
  timeoutMs?: number | undefined;
  apiKey?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
  cliRunner?:
    | ((args: readonly string[], stdin: string, timeoutMs: number) => Promise<string>)
    | undefined;
}

const ROUTE_CONFIG: Record<ProviderRoute, { endpoint: string; envVar: string }> = {
  zai: {
    endpoint: "https://api.z.ai/api/paas/v4/chat/completions",
    envVar: "ZAI_API_KEY",
  },
  "opencode-go": {
    endpoint: "https://opencode.ai/zen/go/v1/chat/completions",
    envVar: "OPENCODE_GO_KEY",
  },
  opencode: {
    endpoint: "https://opencode.ai/zen/v1/chat/completions",
    envVar: "OPENCODE_API_KEY",
  },
  openrouter: {
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    envVar: "OPENROUTER_API_KEY",
  },
  openai: {
    endpoint: "https://api.openai.com/v1/chat/completions",
    envVar: "OPENAI_API_KEY",
  },
  nvidia: {
    endpoint: "https://integrate.api.nvidia.com/v1/chat/completions",
    envVar: "NVIDIA_API_KEY",
  },
  anthropic: {
    endpoint: "https://api.anthropic.com/v1/messages",
    envVar: "ANTHROPIC_API_KEY",
  },
};

function isProviderRoute(value: string): value is ProviderRoute {
  return (
    value === "zai" ||
    value === "opencode-go" ||
    value === "opencode" ||
    value === "openrouter" ||
    value === "openai" ||
    value === "nvidia" ||
    value === "anthropic"
  );
}

/**
 * Parse a `<route>/<model>` specification into its upstream endpoint and credential variable.
 */
export function parseProviderModel(spec = DEFAULT_SYNTHESIS_MODEL): ResolvedModelRoute {
  const trimmed = spec.trim();
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) {
    throw new Error(
      `Invalid model spec "${spec}". Expected <route>/<model> with route zai, opencode-go, opencode, openrouter, openai, nvidia, or anthropic.`,
    );
  }
  const route = trimmed.slice(0, slash);
  const model = trimmed.slice(slash + 1).trim();
  if (!isProviderRoute(route)) {
    throw new Error(
      `Unsupported provider route "${route}" in "${spec}". Supported routes: zai, opencode-go, opencode, openrouter, openai, nvidia, anthropic.`,
    );
  }
  if (!model) {
    throw new Error(`Invalid model spec "${spec}": model name after "/" must not be empty.`);
  }
  const cfg = ROUTE_CONFIG[route];
  return { route, model, endpoint: cfg.endpoint, envVar: cfg.envVar };
}

/**
 * Scrub an API key, `Bearer <token>`, `x-api-key`, and `sk-ant-*` credentials from text before logging or throwing.
 */
export function redactSecret(text: string, secret?: string): string {
  let out = text;
  if (secret && secret.length > 0) {
    out = out.split(secret).join("[REDACTED]");
    const trimmed = secret.trim();
    if (trimmed.length > 0 && trimmed !== secret) {
      out = out.split(trimmed).join("[REDACTED]");
    }
  }
  return out
    .replace(/Bearer\s+\S+/gi, "[REDACTED]")
    .replace(/x-api-key\s*[:=]\s*\S+/gi, "x-api-key: [REDACTED]")
    .replace(/sk-ant-[A-Za-z0-9_-]+/g, "[REDACTED]");
}

function stripMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:[a-zA-Z0-9_-]+)?\s*([\s\S]*?)\s*```$/.exec(trimmed);
  return fenced?.[1] !== undefined ? fenced[1].trim() : trimmed;
}

function tryParseJsonObject(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return { ok: true, value: parsed };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

function advanceStringState(
  ch: string | undefined,
  state: { inString: boolean; escaped: boolean },
): boolean {
  if (state.escaped) {
    state.escaped = false;
    return true;
  }
  if (!state.inString) return false;
  if (ch === "\\") state.escaped = true;
  else if (ch === '"') state.inString = false;
  return true;
}

function findBalancedObjectSlice(text: string, start: number): string | undefined {
  let depth = 0;
  const state = { inString: false, escaped: false };

  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (advanceStringState(ch, state)) continue;
    if (ch === '"') {
      state.inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return undefined;
}

/**
 * Extract and parse a JSON object from raw model output, stripping fences or surrounding prose.
 */
export function extractJsonObject(raw: string): unknown {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const cleaned = stripMarkdownFence(withoutThink);
  const direct = tryParseJsonObject(cleaned);
  if (direct.ok) return direct.value;

  let pos = cleaned.indexOf("{");
  while (pos !== -1) {
    const candidate = findBalancedObjectSlice(cleaned, pos);
    if (candidate !== undefined) {
      const parsed = tryParseJsonObject(candidate);
      if (parsed.ok) return parsed.value;
    }
    pos = cleaned.indexOf("{", pos + 1);
  }
  throw new Error("No valid JSON object found in LLM response");
}

export function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface AnthropicMessageParamsInput {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
}

/** Build an Anthropic Messages API request payload with ephemeral prompt caching on the system prompt. */
export function buildAnthropicMessageParams(input: AnthropicMessageParamsInput) {
  const isClaude5 = /claude-(?:[a-z]+-)?5(?:[.-]|$)/i.test(input.model);
  const supportsTemperature = !isClaude5;
  return {
    model: input.model,
    max_tokens: input.maxTokens ?? 2800,
    ...(isClaude5 ? { thinking: { type: "disabled" as const } } : {}),
    ...(supportsTemperature && input.temperature !== undefined
      ? { temperature: input.temperature }
      : supportsTemperature
        ? { temperature: 0.35 }
        : {}),
    system: [
      {
        type: "text",
        text: input.systemPrompt,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: input.userPrompt }],
  };
}

/** Build required Anthropic Messages & Batches API request headers. */
export function buildAnthropicHeaders(apiKey: string): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": "2023-06-01",
  };
}

const NVIDIA_NEMOTRON_THINKING_RE = /^nvidia\/nemotron-3(?:\.5)?-/i;
const NVIDIA_REASONING_LOW_MODELS = new Set(["minimaxai/minimax-m3.1-flash"]);

function buildRequestBody(route: ResolvedModelRoute, opts: JsonCompletionOptions): string {
  if (route.route === "anthropic") {
    return JSON.stringify(
      buildAnthropicMessageParams({
        model: route.model,
        systemPrompt: opts.systemPrompt,
        userPrompt: opts.userPrompt,
        temperature: opts.temperature,
        maxTokens: opts.maxTokens,
      }),
    );
  }
  const messages = [
    { role: "system", content: opts.systemPrompt },
    { role: "user", content: opts.userPrompt },
  ];
  if (route.route === "openai") {
    return JSON.stringify({
      model: route.model,
      messages,
      response_format: { type: "json_object" },
      max_completion_tokens: opts.maxTokens ?? 4000,
      reasoning_effort: opts.reasoningEffort ?? "low",
    });
  }
  const payload: Record<string, unknown> = {
    model: route.model,
    messages,
    response_format: { type: "json_object" },
    temperature: opts.temperature ?? 0.35,
    max_tokens: opts.maxTokens ?? 2800,
  };
  if (route.route === "openrouter") {
    payload.reasoning = { effort: "low" };
  } else if (route.route === "nvidia") {
    if (NVIDIA_NEMOTRON_THINKING_RE.test(route.model)) {
      payload.chat_template_kwargs = { enable_thinking: false };
    } else if (NVIDIA_REASONING_LOW_MODELS.has(route.model)) {
      payload.reasoning_effort = "low";
    }
  } else {
    // Z.AI glm-5.3-flash rejects thinking:{type:"disabled"} with HTTP 400; use reasoning_effort.
    payload.reasoning_effort = opts.reasoningEffort ?? "low";
  }
  return JSON.stringify(payload);
}

function buildRequestHeaders(route: ResolvedModelRoute, apiKey: string): Record<string, string> {
  if (route.route === "anthropic") {
    return buildAnthropicHeaders(apiKey);
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (route.route === "zai") {
    headers["Accept-Language"] = "en-US,en";
  } else if (route.route === "openrouter") {
    headers["HTTP-Referer"] = "https://palimpsest-beta.workers.dev";
    headers["X-Title"] = "Palimpsest";
  }
  return headers;
}

export interface AnthropicMessagePayload {
  content?: Array<{ type?: unknown; text?: unknown }>;
  usage?: {
    input_tokens?: unknown;
    cache_read_input_tokens?: unknown;
    cache_creation_input_tokens?: unknown;
    output_tokens?: unknown;
  };
  error?: { message?: string; type?: string };
}

export interface ParsedAnthropicUsage extends LlmUsage {
  freshInputTokens: number;
  cacheCreationTokens: number;
}

function extractAnthropicUsage(
  u: AnthropicMessagePayload["usage"],
): ParsedAnthropicUsage | undefined {
  if (!u || typeof u.input_tokens !== "number" || typeof u.output_tokens !== "number") {
    return undefined;
  }
  const cacheCreation =
    typeof u.cache_creation_input_tokens === "number" ? u.cache_creation_input_tokens : 0;
  const cacheRead = typeof u.cache_read_input_tokens === "number" ? u.cache_read_input_tokens : 0;
  return {
    promptTokens: u.input_tokens + cacheCreation + cacheRead,
    cachedTokens: cacheRead,
    completionTokens: u.output_tokens,
    freshInputTokens: u.input_tokens,
    cacheCreationTokens: cacheCreation,
  };
}

/** Extract text blocks and cache-aware token usage from an Anthropic Messages payload. */
export function extractAnthropicMessageContent(
  payload: AnthropicMessagePayload,
  modelSpec: string,
  apiKey: string,
): { content: string; usage?: ParsedAnthropicUsage | undefined } {
  const parts = (payload.content ?? [])
    .filter((b) => b?.type === "text" && typeof b.text === "string")
    .map((b) => b.text as string);
  const content = parts.join("\n").trim();
  if (content.length > 0) {
    const usage = extractAnthropicUsage(payload.usage);
    return usage ? { content, usage } : { content };
  }
  const apiErr = payload.error?.message;
  const detail = apiErr ? `: ${apiErr}` : "";
  throw new Error(redactSecret(`Missing completion content from ${modelSpec}${detail}`, apiKey));
}

interface ChatCompletionPayload {
  choices?: Array<{ message?: { content?: unknown } }>;
  usage?: {
    prompt_tokens?: unknown;
    completion_tokens?: unknown;
    prompt_tokens_details?: { cached_tokens?: unknown };
  };
  error?: { message?: string; code?: string | number };
}

const NON_RETRYABLE_ZAI_CODES = new Set(["1113", "1309", "1310", "1311"]);
const RETRYABLE_ZAI_CODES = new Set(["1302", "1305"]);

function parseZaiErrorCode(rawText: string): string | undefined {
  try {
    const parsed = JSON.parse(rawText) as { error?: { code?: unknown } };
    const code = parsed.error?.code;
    return code !== undefined && code !== null ? String(code) : undefined;
  } catch {
    return undefined;
  }
}

function extractUsage(payload: ChatCompletionPayload): LlmUsage | undefined {
  const u = payload.usage;
  if (!u || typeof u.prompt_tokens !== "number" || typeof u.completion_tokens !== "number") {
    return undefined;
  }
  const cached =
    typeof u.prompt_tokens_details?.cached_tokens === "number"
      ? u.prompt_tokens_details.cached_tokens
      : 0;
  return {
    promptTokens: u.prompt_tokens,
    cachedTokens: cached,
    completionTokens: u.completion_tokens,
  };
}

function extractCompletionResult(
  rawBody: string,
  modelSpec: string,
  apiKey: string,
  route: ProviderRoute,
): { content: string; usage?: LlmUsage | undefined } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(redactSecret(`Invalid JSON payload from ${modelSpec}: ${msg}`, apiKey));
  }
  if (route === "anthropic") {
    const res = extractAnthropicMessageContent(
      parsed as AnthropicMessagePayload,
      modelSpec,
      apiKey,
    );
    if (!res.usage) return { content: res.content };
    return {
      content: res.content,
      usage: {
        promptTokens: res.usage.promptTokens,
        cachedTokens: res.usage.cachedTokens,
        completionTokens: res.usage.completionTokens,
      },
    };
  }
  const payload = parsed as ChatCompletionPayload;
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim().length > 0) {
    const usage = extractUsage(payload);
    return usage ? { content, usage } : { content };
  }
  const apiErr = payload.error?.message;
  const detail = apiErr ? `: ${apiErr}` : "";
  throw new Error(redactSecret(`Missing completion content from ${modelSpec}${detail}`, apiKey));
}

type FetchAttemptResult =
  | { ok: true; body: string }
  | { ok: false; retryable: boolean; retryAfterMs?: number; error: Error };

function parseRetryAfterMs(header: string | null): number | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  if (!trimmed) return undefined;
  const secs = Number(trimmed);
  if (Number.isFinite(secs) && secs >= 0) {
    return Math.min(30_000, Math.round(secs * 1000));
  }
  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return Math.min(30_000, Math.max(0, parsedDate - Date.now()));
  }
  return undefined;
}

async function executeSingleFetch(
  route: ResolvedModelRoute,
  headers: Record<string, string>,
  body: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  apiKey: string,
): Promise<FetchAttemptResult> {
  const modelSpec = `${route.route}/${route.model}`;
  let res: Response;
  try {
    res = await fetchImpl(route.endpoint, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    const msg = error instanceof Error ? error.message : String(error);
    const label = isTimeout
      ? `LLM request timed out after ${timeoutMs}ms for ${modelSpec}`
      : `LLM request failed for ${modelSpec}: ${msg}`;
    return {
      ok: false,
      retryable: true,
      error: new Error(redactSecret(label, apiKey)),
    };
  }

  const rawText = await res.text().catch(() => "");
  if (res.ok) return { ok: true, body: rawText };

  const code = route.route === "zai" ? parseZaiErrorCode(rawText) : undefined;
  const retryable =
    code !== undefined && NON_RETRYABLE_ZAI_CODES.has(code)
      ? false
      : (code !== undefined && RETRYABLE_ZAI_CODES.has(code)) ||
        res.status === 429 ||
        res.status >= 500;
  const retryAfterMs =
    res.status === 429 ? parseRetryAfterMs(res.headers.get("retry-after")) : undefined;
  const detail = rawText.trim() || res.statusText;
  return {
    ok: false,
    retryable,
    ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
    error: new Error(
      redactSecret(`LLM HTTP ${res.status} for ${modelSpec}: ${detail.slice(0, 600)}`, apiKey),
    ),
  };
}

async function fetchCompletionWithRetry(
  route: ResolvedModelRoute,
  headers: Record<string, string>,
  body: string,
  opts: JsonCompletionOptions,
  apiKey: string,
): Promise<string> {
  const retries = Math.max(0, opts.retries ?? 2);
  const retryDelayMs = Math.max(0, opts.retryDelayMs ?? 1200);
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const result = await executeSingleFetch(route, headers, body, timeoutMs, fetchImpl, apiKey);
    if (result.ok) return result.body;
    if (!result.retryable || attempt >= retries) throw result.error;
    const jitter = retryDelayMs > 0 ? Math.floor(Math.random() * 400) : 0;
    await sleep(Math.max(result.retryAfterMs ?? 0, retryDelayMs * 2 ** attempt + jitter));
  }

  throw new Error(`Exhausted LLM retries for ${route.route}/${route.model}`);
}

function parseNdjsonTextPart(line: string): string | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  try {
    const event = JSON.parse(trimmed) as { type?: unknown; part?: { text?: unknown } };
    return event.type === "text" && typeof event.part?.text === "string"
      ? event.part.text
      : undefined;
  } catch {
    return undefined;
  }
}

function extractOpencodeNdjsonText(stdout: string, modelSpec: string): string {
  const parts: string[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const chunk = parseNdjsonTextPart(line);
    if (chunk !== undefined) parts.push(chunk);
  }
  const combined = parts.join("");
  if (combined.trim().length > 0) return combined;
  throw new Error(`Missing completion text in opencode JSON output for ${modelSpec}`);
}

function runOpencodeCli(
  args: readonly string[],
  stdin: string,
  timeoutMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("opencode", [...args], {
      cwd: tmpdir(),
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(new Error(`opencode CLI failed to launch: ${err.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`opencode CLI timed out after ${timeoutMs}ms`));
        return;
      }
      if (code !== 0) {
        reject(
          new Error(
            `opencode CLI exited ${String(code)}: ${(stderr || stdout).trim().slice(0, 600)}`,
          ),
        );
        return;
      }
      resolve(stdout);
    });
    child.stdin.end(stdin);
  });
}

async function completeViaOpencodeCli(
  route: ResolvedModelRoute,
  opts: JsonCompletionOptions,
): Promise<{ modelSpec: string; parsed: unknown }> {
  const modelSpec = `${route.route}/${route.model}`;
  const retries = Math.max(0, opts.retries ?? 2);
  const retryDelayMs = Math.max(0, opts.retryDelayMs ?? 1200);
  const timeoutMs = opts.timeoutMs ?? 90_000;
  const runner = opts.cliRunner ?? runOpencodeCli;
  const prompt = [
    opts.systemPrompt,
    "",
    "IMPORTANT: Do NOT call any tools, read files, or run commands. Reply ONLY with a single raw JSON object.",
    "",
    opts.userPrompt,
  ].join("\n");
  const args = ["run", "--format", "json", "--archived", "-m", modelSpec];

  let lastErr: Error = new Error(`Exhausted opencode retries for ${modelSpec}`);
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const stdout = await runner(args, prompt, timeoutMs);
      const text = extractOpencodeNdjsonText(stdout, modelSpec);
      return { modelSpec, parsed: extractJsonObject(text) };
    } catch (error) {
      lastErr = error instanceof Error ? error : new Error(String(error));
      if (attempt < retries) await sleep(retryDelayMs * 2 ** attempt);
    }
  }
  throw lastErr;
}

/**
 * Execute an OpenAI-compatible JSON completion request against Z.AI, OpenCode Go, OpenRouter, OpenAI, or NVIDIA NIM.
 */
export async function completeJsonObject(
  opts: JsonCompletionOptions,
): Promise<{ modelSpec: string; parsed: unknown; usage?: LlmUsage | undefined }> {
  const route = parseProviderModel(opts.modelSpec ?? DEFAULT_SYNTHESIS_MODEL);
  if ((route.route === "opencode-go" || route.route === "opencode") && !opts.fetchImpl) {
    return completeViaOpencodeCli(route, opts);
  }
  const modelSpec = `${route.route}/${route.model}`;
  const apiKey = (opts.apiKey ?? process.env[route.envVar])?.trim() ?? "";
  if (!apiKey) {
    throw new Error(`Missing ${route.envVar} in environment or .env for model ${modelSpec}`);
  }

  const rawBody = await fetchCompletionWithRetry(
    route,
    buildRequestHeaders(route, apiKey),
    buildRequestBody(route, opts),
    opts,
    apiKey,
  );
  const { content, usage } = extractCompletionResult(rawBody, modelSpec, apiKey, route.route);
  return {
    modelSpec,
    parsed: extractJsonObject(content),
    ...(usage ? { usage } : {}),
  };
}

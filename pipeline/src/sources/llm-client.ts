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
  | "anthropic"
  | "fireworks"
  | "moonshot"
  | "deepseek"
  | "gemini"
  | "subq"
  | "meta";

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
  imageUrls?: ReadonlyArray<{ url: string; detail?: "low" | "high" | "auto" }> | undefined;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
  retries?: number | undefined;
  retryDelayMs?: number | undefined;
  timeoutMs?: number | undefined;
  stream?: boolean | undefined;
  streamIdleTimeoutMs?: number | undefined;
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
  fireworks: {
    endpoint: "https://api.fireworks.ai/inference/v1/chat/completions",
    envVar: "FIREWORKS_API_KEY",
  },
  moonshot: {
    endpoint: "https://api.moonshot.ai/v1/chat/completions",
    envVar: "MOONSHOT_API_KEY",
  },
  deepseek: {
    endpoint: "https://api.deepseek.com/v1/chat/completions",
    envVar: "DEEPSEEK_API_KEY",
  },
  gemini: {
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models",
    envVar: "GEMINI_API_KEY",
  },
  subq: {
    endpoint: "https://api.subq.ai/v1/chat/completions",
    envVar: "SUBQ_API_KEY",
  },
  meta: {
    endpoint: "https://api.meta.ai/v1/chat/completions",
    envVar: "META_API_KEY",
  },
};

function isProviderRoute(value: string): value is ProviderRoute {
  return Object.hasOwn(ROUTE_CONFIG, value);
}

const SUPPORTED_ROUTES_TEXT =
  "zai, opencode-go, opencode, openrouter, openai, nvidia, anthropic, fireworks, moonshot, deepseek, gemini, subq, or meta";

/**
 * Parse a `<route>/<model>` specification into its upstream endpoint and credential variable.
 */
export function parseProviderModel(spec = DEFAULT_SYNTHESIS_MODEL): ResolvedModelRoute {
  const trimmed = spec.trim();
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) {
    throw new Error(
      `Invalid model spec "${spec}". Expected <route>/<model> with route ${SUPPORTED_ROUTES_TEXT}.`,
    );
  }
  const route = trimmed.slice(0, slash);
  const model = trimmed.slice(slash + 1).trim();
  if (!isProviderRoute(route)) {
    throw new Error(
      `Unsupported provider route "${route}" in "${spec}". Supported routes: ${SUPPORTED_ROUTES_TEXT}.`,
    );
  }
  if (!model) {
    throw new Error(`Invalid model spec "${spec}": model name after "/" must not be empty.`);
  }
  const cfg = ROUTE_CONFIG[route];
  return { route, model, endpoint: cfg.endpoint, envVar: cfg.envVar };
}

/**
 * Scrub an API key, `Bearer <token>`, `x-api-key`, `x-goog-api-key`, and provider credentials from text before logging or throwing.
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
    .replace(/x-goog-api-key\s*[:=]\s*\S+/gi, "x-goog-api-key: [REDACTED]")
    .replace(/sk-ant-[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/sk-proj-[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/sk-ms-[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/nvapi-[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/fw_[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/AIza[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/LLM_[A-Za-z0-9_-]+/g, "[REDACTED]");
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
  cachedContextBlock?: string | undefined;
  outputSchema?: Record<string, unknown> | undefined;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  cacheTtl?: "5m" | "1h" | undefined;
}

function resolveClaude5Thinking(
  model: string,
): { type: "between_tools" | "adaptive" | "disabled" } | undefined {
  if (!/claude-(?:[a-z]+-)?5(?:[.-]|$)/i.test(model)) return undefined;
  if (/^claude-fable-5/i.test(model)) return { type: "adaptive" };
  if (/^claude-(?:sonnet|opus)-5/i.test(model)) return { type: "between_tools" };
  return { type: "disabled" };
}

/** Build an Anthropic Messages API request payload with ephemeral prompt caching and optional JSON schema output_config. */
export function buildAnthropicMessageParams(input: AnthropicMessageParamsInput) {
  const claude5Thinking = resolveClaude5Thinking(input.model);
  const supportsTemperature = claude5Thinking === undefined;
  const cacheControl =
    input.cacheTtl === "1h" ? { type: "ephemeral", ttl: "1h" } : { type: "ephemeral" };
  const systemBlocks = [
    {
      type: "text",
      text: input.systemPrompt,
      cache_control: cacheControl,
    },
    ...(input.cachedContextBlock && input.cachedContextBlock.trim().length > 0
      ? [
          {
            type: "text",
            text: input.cachedContextBlock,
            cache_control: cacheControl,
          },
        ]
      : []),
  ];
  return {
    model: input.model,
    max_tokens: input.maxTokens ?? 2800,
    ...(claude5Thinking ? { thinking: claude5Thinking } : {}),
    ...(supportsTemperature && input.temperature !== undefined
      ? { temperature: input.temperature }
      : supportsTemperature
        ? { temperature: 0.35 }
        : {}),
    ...(input.outputSchema
      ? { output_config: { format: { type: "json_schema", schema: input.outputSchema } } }
      : {}),
    system: systemBlocks,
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

export interface GeminiGenerateParamsInput {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  outputSchema?: Record<string, unknown> | undefined;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
}

function resolveGeminiThinkingConfig(
  model: string,
  reasoningEffort?: "low" | "medium" | "high" | "max",
): { thinkingLevel: "low" | "medium" | "high" } | undefined {
  if (!/^gemini-[34]/i.test(model)) return undefined;
  const thinkingLevel = reasoningEffort === "max" ? "high" : (reasoningEffort ?? "low");
  return { thinkingLevel };
}

/** Build a Gemini v1beta `generateContent` payload with JSON output and optional schema/thinking config. */
export function buildGeminiGenerateParams(input: GeminiGenerateParamsInput) {
  const cleanModel = input.model.replace(/^gemini\//, "").trim();
  const thinkingConfig = resolveGeminiThinkingConfig(cleanModel, input.reasoningEffort);
  const supportsTemperature = !/^gemini-(?:3\.(?:[6-9]|\d{2,})|[4-9])/i.test(cleanModel);
  return {
    systemInstruction: { parts: [{ text: input.systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: input.userPrompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      ...(input.outputSchema ? { responseJsonSchema: input.outputSchema } : {}),
      maxOutputTokens: input.maxTokens ?? 2800,
      ...(supportsTemperature ? { temperature: input.temperature ?? 0.35 } : {}),
      ...(thinkingConfig ? { thinkingConfig } : {}),
    },
  };
}

/** Build required Gemini REST & Batch API request headers. */
export function buildGeminiHeaders(apiKey: string): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-goog-api-key": apiKey,
  };
}

const NVIDIA_NEMOTRON_THINKING_RE = /^nvidia\/nemotron-3(?:\.5)?-/i;
const NVIDIA_REASONING_LOW_MODELS = new Set(["minimaxai/minimax-m3.1-flash"]);

/** Tuned NVIDIA NIM request profiles based on live latency, token-budget, and concurrency benchmarks. */
export const NIM_MODEL_TUNING = {
  "nvidia/nemotron-3.5-super-vl-120b-a12b": {
    stream: false,
    timeoutMs: 90_000,
    recommendedConcurrency: 6,
  },
  "minimaxai/minimax-m3.1-flash": {
    stream: true,
    streamIdleTimeoutMs: 45_000,
    timeoutMsCore: 90_000,
    timeoutMsAlmanac: 240_000,
    retries: 3,
    retryBase429Ms: 4_000,
    recommendedConcurrency: 3,
  },
} as const;

function shouldStreamRequest(route: ResolvedModelRoute, opts: JsonCompletionOptions): boolean {
  return (
    opts.stream ??
    (route.route === "moonshot" ||
      route.route === "subq" ||
      route.route === "meta" ||
      (route.route === "nvidia" && route.model === "minimaxai/minimax-m3.1-flash"))
  );
}

function resolveLowHighMaxEffort(
  effort?: JsonCompletionOptions["reasoningEffort"],
): "low" | "high" | "max" {
  return effort === "high" || effort === "max" ? effort : "low";
}

function applyMoonshotRoutingFields(
  payload: Record<string, unknown>,
  model: string,
  opts: JsonCompletionOptions,
): void {
  if (/^kimi-k2\.6\b/i.test(model)) {
    if (opts.reasoningEffort !== "high" && opts.reasoningEffort !== "max") {
      payload.thinking = { type: "disabled" };
    }
    return;
  }
  if (/^kimi-k3/i.test(model)) {
    payload.reasoning_effort = resolveLowHighMaxEffort(opts.reasoningEffort);
  }
}

function applyNvidiaRoutingFields(payload: Record<string, unknown>, model: string): void {
  if (NVIDIA_NEMOTRON_THINKING_RE.test(model)) {
    payload.chat_template_kwargs = { enable_thinking: false };
  } else if (NVIDIA_REASONING_LOW_MODELS.has(model)) {
    payload.reasoning_effort = "low";
  }
}

function applyProviderRoutingFields(
  payload: Record<string, unknown>,
  route: ResolvedModelRoute,
  opts: JsonCompletionOptions,
): void {
  if (route.route === "openrouter") {
    payload.reasoning = { effort: "low" };
    return;
  }
  if (route.route === "nvidia") {
    applyNvidiaRoutingFields(payload, route.model);
    return;
  }
  if (route.route === "moonshot") {
    applyMoonshotRoutingFields(payload, route.model, opts);
    return;
  }
  if (route.route === "fireworks" || route.route === "deepseek") {
    if (opts.reasoningEffort === "low") payload.thinking = { type: "disabled" };
    else if (opts.reasoningEffort) payload.reasoning_effort = opts.reasoningEffort;
    return;
  }
  // SubQ accepts only "low" | "high" | "max"; Z.AI accepts all reasoning_effort values.
  payload.reasoning_effort =
    route.route === "subq"
      ? resolveLowHighMaxEffort(opts.reasoningEffort)
      : (opts.reasoningEffort ?? "low");
}

function resolveChatMaxTokens(route: ProviderRoute, requested?: number): number {
  if (route === "subq" || route === "meta") {
    // Reasoning models (SubQ, Meta Muse) share max_tokens with reasoning tokens.
    return Math.max(requested ?? 32_000, 32_000);
  }
  if (route === "fireworks" || route === "deepseek") {
    return Math.max(requested ?? 4096, 4096);
  }
  return requested ?? 2800;
}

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
  if (route.route === "gemini") {
    return JSON.stringify(
      buildGeminiGenerateParams({
        model: route.model,
        systemPrompt: opts.systemPrompt,
        userPrompt: opts.userPrompt,
        temperature: opts.temperature,
        maxTokens: opts.maxTokens,
        reasoningEffort: opts.reasoningEffort,
      }),
    );
  }
  const userContent =
    opts.imageUrls && opts.imageUrls.length > 0
      ? [
          { type: "text", text: opts.userPrompt },
          ...opts.imageUrls.map((img) => ({
            type: "image_url",
            image_url: { url: img.url, ...(img.detail ? { detail: img.detail } : {}) },
          })),
        ]
      : opts.userPrompt;
  const messages = [
    { role: "system", content: opts.systemPrompt },
    { role: "user", content: userContent },
  ];
  if (route.route === "openai") {
    const isReasoningModel = /^(?:o[134]|gpt-[56])/i.test(route.model);
    return JSON.stringify({
      model: route.model,
      messages,
      response_format: { type: "json_object" },
      max_completion_tokens: opts.maxTokens ?? 4000,
      ...(isReasoningModel
        ? { reasoning_effort: opts.reasoningEffort ?? "low" }
        : { temperature: opts.temperature ?? 0.35 }),
    });
  }
  // Kimi K2/K3 and SubQ models fix temperature at 1 (passing another value returns HTTP 400).
  const omitTemperature =
    (route.route === "moonshot" && /^kimi-k[23]/i.test(route.model)) || route.route === "subq";
  const payload: Record<string, unknown> = {
    model: route.model,
    messages,
    response_format: { type: "json_object" },
    ...(omitTemperature ? {} : { temperature: opts.temperature ?? 0.35 }),
    max_tokens: resolveChatMaxTokens(route.route, opts.maxTokens),
  };
  if (shouldStreamRequest(route, opts)) {
    payload.stream = true;
    payload.stream_options = { include_usage: true };
  }
  applyProviderRoutingFields(payload, route, opts);
  return JSON.stringify(payload);
}

function buildRequestHeaders(route: ResolvedModelRoute, apiKey: string): Record<string, string> {
  if (route.route === "anthropic") {
    return buildAnthropicHeaders(apiKey);
  }
  if (route.route === "gemini") {
    return buildGeminiHeaders(apiKey);
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (route.route === "zai") {
    headers["Accept-Language"] = "en-US,en";
  } else if (route.route === "openrouter") {
    headers["HTTP-Referer"] = "https://palimpsest.world";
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

export interface GeminiGenerateResponsePayload {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: unknown; thought?: unknown }>;
    };
    finishReason?: unknown;
  }>;
  usageMetadata?: {
    promptTokenCount?: unknown;
    cachedContentTokenCount?: unknown;
    candidatesTokenCount?: unknown;
    thoughtsTokenCount?: unknown;
  };
  promptFeedback?: {
    blockReason?: unknown;
    blockReasonMessage?: unknown;
  };
  error?: { message?: string; code?: number; status?: string };
}

function extractGeminiUsage(
  u: GeminiGenerateResponsePayload["usageMetadata"],
): LlmUsage | undefined {
  if (!u || typeof u.promptTokenCount !== "number") return undefined;
  const hasOut =
    typeof u.candidatesTokenCount === "number" || typeof u.thoughtsTokenCount === "number";
  if (!hasOut) return undefined;
  const candidates = typeof u.candidatesTokenCount === "number" ? u.candidatesTokenCount : 0;
  const thoughts = typeof u.thoughtsTokenCount === "number" ? u.thoughtsTokenCount : 0;
  const cached = typeof u.cachedContentTokenCount === "number" ? u.cachedContentTokenCount : 0;
  return {
    promptTokens: u.promptTokenCount,
    cachedTokens: cached,
    completionTokens: candidates + thoughts,
  };
}

/** Extract non-thought text parts and token usage from a Gemini `GenerateContentResponse` payload. */
export function extractGeminiGenerateContent(
  payload: GeminiGenerateResponsePayload,
  modelSpec: string,
  apiKey: string,
): { content: string; usage?: LlmUsage | undefined } {
  const parts = (payload.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => p?.thought !== true && typeof p.text === "string")
    .map((p) => p.text as string);
  const content = parts.join("").trim();
  if (content.length > 0) {
    const usage = extractGeminiUsage(payload.usageMetadata);
    return usage ? { content, usage } : { content };
  }
  const blockReason =
    typeof payload.promptFeedback?.blockReason === "string"
      ? payload.promptFeedback.blockReason
      : undefined;
  const apiErr = payload.error?.message;
  const detail = apiErr
    ? `: ${apiErr}`
    : blockReason
      ? `: promptFeedback.blockReason=${blockReason}`
      : "";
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
  if (route === "gemini") {
    return extractGeminiGenerateContent(parsed as GeminiGenerateResponsePayload, modelSpec, apiKey);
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

interface SseChunkPayload {
  choices?: Array<{
    delta?: { content?: unknown; reasoning_content?: unknown };
    finish_reason?: unknown;
  }>;
  usage?: ChatCompletionPayload["usage"];
  error?: { message?: string };
}

function parseSseDataLine(
  line: string,
  modelSpec: string,
  apiKey: string,
): { done?: boolean; chunk?: SseChunkPayload } {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(":") || !trimmed.startsWith("data:")) return {};
  const data = trimmed.slice(5).trim();
  if (!data) return {};
  if (data === "[DONE]") return { done: true };
  let chunk: SseChunkPayload;
  try {
    chunk = JSON.parse(data) as SseChunkPayload;
  } catch {
    return {};
  }
  if (chunk.error?.message) {
    throw new Error(
      redactSecret(`LLM stream error from ${modelSpec}: ${chunk.error.message}`, apiKey),
    );
  }
  return { chunk };
}

function applySseChunk(
  chunk: SseChunkPayload,
  state: { parts: string[]; usage: LlmUsage | undefined; finishReason: string | undefined },
): void {
  const chunkUsage = chunk.usage ? extractUsage({ usage: chunk.usage }) : undefined;
  if (chunkUsage) state.usage = chunkUsage;
  const choice = chunk.choices?.[0];
  if (typeof choice?.finish_reason === "string" && choice.finish_reason.length > 0) {
    state.finishReason = choice.finish_reason;
  }
  if (typeof choice?.delta?.content === "string") {
    state.parts.push(choice.delta.content);
  }
}

/** @internal exported for tests */
export function parseSseCompletionText(
  rawSse: string,
  modelSpec: string,
  apiKey: string,
): { content: string; usage?: LlmUsage | undefined } {
  const state: { parts: string[]; usage: LlmUsage | undefined; finishReason: string | undefined } =
    {
      parts: [],
      usage: undefined,
      finishReason: undefined,
    };

  for (const line of rawSse.split(/\r?\n/)) {
    const parsed = parseSseDataLine(line, modelSpec, apiKey);
    if (parsed.done) break;
    if (parsed.chunk) applySseChunk(parsed.chunk, state);
  }

  const content = state.parts.join("");
  if (content.trim().length > 0) {
    return state.usage ? { content, usage: state.usage } : { content };
  }
  const detail = state.finishReason ? ` (finish_reason=${state.finishReason})` : "";
  throw new Error(redactSecret(`Missing completion content from ${modelSpec}${detail}`, apiKey));
}

async function readWithSignalTimeout<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) throw signal.reason;
  return await new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener("abort", onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
    );
  });
}

async function readSseResponse(
  res: Response,
  modelSpec: string,
  idleTimeoutMs: number,
  idleAbort: AbortController,
  signal: AbortSignal,
): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return await res.text();
  const decoder = new TextDecoder("utf-8");
  const chunks: string[] = [];
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    while (true) {
      idleTimer = setTimeout(() => {
        idleAbort.abort(
          new DOMException(
            `LLM stream stalled after ${idleTimeoutMs}ms without data for ${modelSpec}`,
            "TimeoutError",
          ),
        );
        void reader.cancel().catch(() => {});
      }, idleTimeoutMs);
      let step: ReadableStreamReadResult<Uint8Array>;
      try {
        step = await readWithSignalTimeout(reader.read(), signal);
      } finally {
        clearTimeout(idleTimer);
        idleTimer = undefined;
      }
      if (idleAbort.signal.aborted) throw idleAbort.signal.reason;
      if (step.done) break;
      chunks.push(decoder.decode(step.value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join("");
  } finally {
    if (idleTimer !== undefined) clearTimeout(idleTimer);
  }
}

type FetchAttemptResult =
  | { ok: true; kind: "json"; body: string }
  | { ok: true; kind: "sse"; content: string; usage?: LlmUsage | undefined }
  | { ok: false; retryable: boolean; status?: number; retryAfterMs?: number; error: Error };

/** @internal exported for tests */
export function computeRetryDelayMs(input: {
  status?: number | undefined;
  attempt: number;
  retryDelayMs?: number | undefined;
  retryAfterMs?: number | undefined;
  randomFn?: (() => number) | undefined;
}): number {
  if (input.retryDelayMs === 0) {
    return input.retryAfterMs ?? 0;
  }
  const isRateOrBusy = input.status === 429 || input.status === 503;
  const baseDelay =
    input.retryDelayMs !== undefined
      ? isRateOrBusy
        ? Math.max(input.retryDelayMs, 4_000)
        : input.retryDelayMs
      : isRateOrBusy
        ? 4_000
        : 1_200;
  const jitterMax = isRateOrBusy ? 1_000 : 400;
  const jitter = baseDelay > 0 ? Math.floor((input.randomFn ?? Math.random)() * jitterMax) : 0;
  return Math.max(input.retryAfterMs ?? 0, baseDelay * 2 ** input.attempt + jitter);
}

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

function buildFetchErrorResult(
  error: unknown,
  totalAborted: boolean,
  idleAborted: boolean,
  timeoutMs: number,
  idleTimeoutMs: number,
  modelSpec: string,
  apiKey: string,
): Extract<FetchAttemptResult, { ok: false }> {
  const isTimeout = totalAborted || (error instanceof Error && error.name === "TimeoutError");
  const msg = error instanceof Error ? error.message : String(error);
  const label = idleAborted
    ? `LLM stream stalled after ${idleTimeoutMs}ms without data for ${modelSpec}`
    : isTimeout
      ? `LLM request timed out after ${timeoutMs}ms for ${modelSpec}`
      : `LLM request failed for ${modelSpec}: ${msg}`;
  return {
    ok: false,
    retryable: true,
    error: new Error(redactSecret(label, apiKey)),
  };
}

function buildHttpErrorResult(
  route: ResolvedModelRoute,
  res: Response,
  rawText: string,
  modelSpec: string,
  apiKey: string,
): Extract<FetchAttemptResult, { ok: false }> {
  const code = route.route === "zai" ? parseZaiErrorCode(rawText) : undefined;
  const retryable =
    code !== undefined && NON_RETRYABLE_ZAI_CODES.has(code)
      ? false
      : (code !== undefined && RETRYABLE_ZAI_CODES.has(code)) ||
        res.status === 429 ||
        res.status >= 500;
  const retryAfterMs =
    res.status === 429 || res.status === 503
      ? parseRetryAfterMs(res.headers.get("retry-after"))
      : undefined;
  const detail = rawText.trim() || res.statusText;
  return {
    ok: false,
    retryable,
    status: res.status,
    ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
    error: new Error(
      redactSecret(`LLM HTTP ${res.status} for ${modelSpec}: ${detail.slice(0, 600)}`, apiKey),
    ),
  };
}

function resolveRequestUrl(route: ResolvedModelRoute): string {
  return route.route === "gemini"
    ? `${route.endpoint}/${encodeURIComponent(route.model)}:generateContent`
    : route.endpoint;
}

async function executeSingleFetch(
  route: ResolvedModelRoute,
  headers: Record<string, string>,
  body: string,
  timeoutMs: number,
  idleTimeoutMs: number,
  fetchImpl: typeof fetch,
  apiKey: string,
): Promise<FetchAttemptResult> {
  const modelSpec = `${route.route}/${route.model}`;
  const totalAbort = new AbortController();
  const idleAbort = new AbortController();
  const signal = AbortSignal.any([totalAbort.signal, idleAbort.signal]);
  const totalTimer = setTimeout(() => {
    totalAbort.abort(
      new DOMException(
        `LLM request timed out after ${timeoutMs}ms for ${modelSpec}`,
        "TimeoutError",
      ),
    );
  }, timeoutMs);

  let res: Response;
  let isSseHeader = false;
  let rawText = "";
  try {
    res = await fetchImpl(resolveRequestUrl(route), {
      method: "POST",
      headers,
      body,
      signal,
    });
    if (res.ok) {
      isSseHeader = /text\/event-stream/i.test(res.headers.get("content-type") ?? "");
      rawText = isSseHeader
        ? await readSseResponse(res, modelSpec, idleTimeoutMs, idleAbort, signal)
        : await readWithSignalTimeout(
            res.text().catch(() => ""),
            signal,
          );
    } else {
      rawText = await res.text().catch(() => "");
    }
  } catch (error) {
    return buildFetchErrorResult(
      error,
      totalAbort.signal.aborted,
      idleAbort.signal.aborted,
      timeoutMs,
      idleTimeoutMs,
      modelSpec,
      apiKey,
    );
  } finally {
    clearTimeout(totalTimer);
  }

  if (!res.ok) {
    return buildHttpErrorResult(route, res, rawText, modelSpec, apiKey);
  }
  if (isSseHeader || rawText.trimStart().startsWith("data:")) {
    try {
      return { ok: true, kind: "sse", ...parseSseCompletionText(rawText, modelSpec, apiKey) };
    } catch (error) {
      return {
        ok: false,
        retryable: true,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }
  return { ok: true, kind: "json", body: rawText };
}

const MAX_SUBQ_IN_FLIGHT = 2;
let subqInFlight = 0;
const subqWaiters: Array<() => void> = [];

async function withRouteConcurrency<T>(routeName: string, fn: () => Promise<T>): Promise<T> {
  if (routeName !== "subq") return await fn();
  if (subqInFlight >= MAX_SUBQ_IN_FLIGHT) {
    await new Promise<void>((resolve) => subqWaiters.push(resolve));
  }
  subqInFlight += 1;
  try {
    return await fn();
  } finally {
    subqInFlight -= 1;
    subqWaiters.shift()?.();
  }
}

async function fetchCompletionWithRetry(
  route: ResolvedModelRoute,
  headers: Record<string, string>,
  body: string,
  opts: JsonCompletionOptions,
  apiKey: string,
): Promise<Extract<FetchAttemptResult, { ok: true }>> {
  const retries = Math.max(0, opts.retries ?? 2);
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const idleTimeoutMs =
    opts.streamIdleTimeoutMs ??
    NIM_MODEL_TUNING["minimaxai/minimax-m3.1-flash"].streamIdleTimeoutMs;
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const result = await withRouteConcurrency(route.route, () =>
      executeSingleFetch(route, headers, body, timeoutMs, idleTimeoutMs, fetchImpl, apiKey),
    );
    if (result.ok) return result;
    if (!result.retryable || attempt >= retries) throw result.error;
    const delayMs = computeRetryDelayMs({
      status: result.status,
      attempt,
      retryDelayMs: opts.retryDelayMs,
      retryAfterMs: result.retryAfterMs,
    });
    await sleep(delayMs);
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

  const fetched = await fetchCompletionWithRetry(
    route,
    buildRequestHeaders(route, apiKey),
    buildRequestBody(route, opts),
    opts,
    apiKey,
  );
  const { content, usage } =
    fetched.kind === "sse"
      ? { content: fetched.content, usage: fetched.usage }
      : extractCompletionResult(fetched.body, modelSpec, apiKey, route.route);
  return {
    modelSpec,
    parsed: extractJsonObject(content),
    ...(usage ? { usage } : {}),
  };
}

/** Perform a fetch expecting text, validating HTTP status and redacting `apiKey` on failure. */
export async function fetchCheckedText(
  url: string,
  init: RequestInit,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  label: string,
): Promise<{ res: Response; rawText: string }> {
  let res: Response;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(redactSecret(`${label} failed: ${detail}`, apiKey));
  }
  const rawText = await res.text().catch(() => "");
  if (!res.ok) {
    const excerpt = (rawText.trim() || res.statusText).slice(0, 600);
    throw new Error(redactSecret(`${label} HTTP ${res.status}: ${excerpt}`, apiKey));
  }
  return { res, rawText };
}

/** Sum USD cost across batch result items given per-model token rates (`freshIn`, `cachedRead`, `out`). */
export function sumBatchResultsUsd(
  items: ReadonlyArray<{ customId: string; model: string }>,
  results: ReadonlyArray<{ customId: string; usage?: LlmUsage | undefined }>,
  fallbackModel: string,
  resolveRates: (model: string) => { freshIn: number; cachedRead: number; out: number },
): number {
  const modelByCustomId = new Map(items.map((item) => [item.customId, item.model]));
  let totalUsd = 0;
  for (const res of results) {
    if (!res.usage) continue;
    const r = resolveRates(modelByCustomId.get(res.customId) ?? fallbackModel);
    const freshIn = Math.max(0, res.usage.promptTokens - res.usage.cachedTokens);
    totalUsd +=
      (freshIn * r.freshIn +
        res.usage.cachedTokens * r.cachedRead +
        res.usage.completionTokens * r.out) /
      1_000_000;
  }
  return totalUsd;
}

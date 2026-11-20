import { spawn } from "node:child_process";
import { tmpdir } from "node:os";

export const DEFAULT_SYNTHESIS_MODEL = "zai/glm-5.3-flash";

type ProviderRoute = "zai" | "opencode-go" | "openrouter";

export interface ResolvedModelRoute {
  route: ProviderRoute;
  model: string;
  endpoint: string;
  envVar: string;
}

export interface JsonCompletionOptions {
  modelSpec?: string | undefined;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number | undefined;
  maxTokens?: number | undefined;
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
  openrouter: {
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    envVar: "OPENROUTER_API_KEY",
  },
};

function isProviderRoute(value: string): value is ProviderRoute {
  return value === "zai" || value === "opencode-go" || value === "openrouter";
}

/**
 * Parse a `<route>/<model>` specification into its upstream endpoint and credential variable.
 */
export function parseProviderModel(spec = DEFAULT_SYNTHESIS_MODEL): ResolvedModelRoute {
  const trimmed = spec.trim();
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) {
    throw new Error(
      `Invalid model spec "${spec}". Expected <route>/<model> with route zai, opencode-go, or openrouter.`,
    );
  }
  const route = trimmed.slice(0, slash);
  const model = trimmed.slice(slash + 1).trim();
  if (!isProviderRoute(route)) {
    throw new Error(
      `Unsupported provider route "${route}" in "${spec}". Supported routes: zai, opencode-go, openrouter.`,
    );
  }
  if (!model) {
    throw new Error(`Invalid model spec "${spec}": model name after "/" must not be empty.`);
  }
  const cfg = ROUTE_CONFIG[route];
  return { route, model, endpoint: cfg.endpoint, envVar: cfg.envVar };
}

/**
 * Scrub an API key and any `Bearer <token>` credentials from text before logging or throwing.
 */
function redactSecret(text: string, secret?: string): string {
  let out = text;
  if (secret && secret.length > 0) {
    out = out.split(secret).join("[REDACTED]");
    const trimmed = secret.trim();
    if (trimmed.length > 0 && trimmed !== secret) {
      out = out.split(trimmed).join("[REDACTED]");
    }
  }
  return out.replace(/Bearer\s+\S+/gi, "[REDACTED]");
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
function extractJsonObject(raw: string): unknown {
  const cleaned = stripMarkdownFence(raw);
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

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildRequestBody(route: ResolvedModelRoute, opts: JsonCompletionOptions): string {
  const payload: Record<string, unknown> = {
    model: route.model,
    messages: [
      { role: "system", content: opts.systemPrompt },
      { role: "user", content: opts.userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: opts.temperature ?? 0.35,
    max_tokens: opts.maxTokens ?? 2800,
  };
  if (route.route === "openrouter") {
    payload.reasoning = { effort: "low" };
  } else {
    // Z.AI glm-5.3-flash rejects thinking:{type:"disabled"} with HTTP 400; use reasoning_effort.
    payload.reasoning_effort = "low";
  }
  return JSON.stringify(payload);
}

function buildRequestHeaders(route: ResolvedModelRoute, apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (route.route === "openrouter") {
    headers["HTTP-Referer"] = "https://palimpsest-beta.workers.dev";
    headers["X-Title"] = "Atlas of When";
  }
  return headers;
}

interface ChatCompletionPayload {
  choices?: Array<{ message?: { content?: unknown } }>;
  error?: { message?: string };
}

function extractMessageContent(rawBody: string, modelSpec: string, apiKey: string): string {
  let payload: ChatCompletionPayload;
  try {
    payload = JSON.parse(rawBody) as ChatCompletionPayload;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(redactSecret(`Invalid JSON payload from ${modelSpec}: ${msg}`, apiKey));
  }
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim().length > 0) {
    return content;
  }
  const apiErr = payload.error?.message;
  const detail = apiErr ? `: ${apiErr}` : "";
  throw new Error(redactSecret(`Missing completion content from ${modelSpec}${detail}`, apiKey));
}

type FetchAttemptResult =
  | { ok: true; body: string }
  | { ok: false; retryable: boolean; error: Error };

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
    const msg = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      retryable: true,
      error: new Error(redactSecret(`LLM request failed for ${modelSpec}: ${msg}`, apiKey)),
    };
  }

  const rawText = await res.text().catch(() => "");
  if (res.ok) return { ok: true, body: rawText };

  const retryable = res.status === 429 || res.status >= 500;
  const detail = rawText.trim() || res.statusText;
  return {
    ok: false,
    retryable,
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
    await sleep(retryDelayMs * 2 ** attempt);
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
 * Execute an OpenAI-compatible JSON completion request against Z.AI, OpenCode Go, or OpenRouter.
 */
export async function completeJsonObject(
  opts: JsonCompletionOptions,
): Promise<{ modelSpec: string; parsed: unknown }> {
  const route = parseProviderModel(opts.modelSpec ?? DEFAULT_SYNTHESIS_MODEL);
  if (route.route === "opencode-go" && !opts.fetchImpl) {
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
  const content = extractMessageContent(rawBody, modelSpec, apiKey);
  return { modelSpec, parsed: extractJsonObject(content) };
}

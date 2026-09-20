// Provider client (I7 lane boundary): a thin OpenAI-compatible chat client.
// The lane never trusts the endpoint with a schema — JSON is requested in the
// prompt and validated locally (Zod + gates). Model output is untrusted input.
// The API key comes from the environment, is sent only in the Authorization
// header, and is never logged or embedded in error messages.
export interface ProviderConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
  /** Extra headers a gateway requires (trial lanes: a session id, a UA).
   * Env-set via PROSE_LLM_HEADERS as a JSON object; never displaces the key. */
  headers?: Record<string, string>;
  /** GLM accepts thinking/reasoning_effort; strict gateways (trial lanes)
   * reject them. Default true; PROSE_LLM_REASONING_PARAMS=false disables. */
  reasoningParams?: boolean;
  /** Wire protocol: GLM-family serves chat completions (default); Muse Spark
   * on OpenCode Go serves only the Responses API (PROSE_LLM_PROTOCOL). */
  protocol?: "chat" | "responses";
}

export interface ChatRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export type ChatDispatcher = (request: ChatRequest) => Promise<Response>;

export interface ChatArgs {
  system: string;
  user: string;
  maxTokens: number;
  /** GLM-5.3-family always reasons (docs: thinking.type only "enabled");
   * this caps the effort: low | high | max. The Responses wire also accepts
   * "minimal" (a trial model can over-reason a constrained narrative cell at
   * every larger budget — the SP4 live runs). */
  reasoningEffort?: "minimal" | "low" | "high" | "max";
}

export interface ChatResult {
  text: string;
  responseId: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
}

/** PROSE_LLM_HEADERS is a JSON object of header names to string values. */
function extraHeaders(raw: string | undefined): Record<string, string> | undefined {
  if (!raw) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("PROSE_LLM_HEADERS is not valid JSON");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("PROSE_LLM_HEADERS must be a JSON object of header names to values");
  }
  const reserved = new Set(["authorization", "content-type"]);
  for (const [name, value] of Object.entries(parsed)) {
    if (reserved.has(name.toLowerCase())) {
      throw new Error(`PROSE_LLM_HEADERS must not set ${name} — the client owns that header`);
    }
    if (typeof value !== "string") throw new Error(`PROSE_LLM_HEADERS.${name} must be a string`);
  }
  return parsed as Record<string, string>;
}

export function providerConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): ProviderConfig {
  const apiKey = env.PROSE_LLM_API_KEY ?? env.ZAI_API_KEY;
  if (!apiKey)
    throw new Error("no provider key: set PROSE_LLM_API_KEY (or ZAI_API_KEY) in the environment");
  return {
    baseUrl: env.PROSE_LLM_BASE_URL ?? "https://api.z.ai/api/paas/v4",
    model: env.PROSE_LLM_MODEL ?? "glm-5.3-flash",
    apiKey,
    headers: extraHeaders(env.PROSE_LLM_HEADERS),
    reasoningParams: env.PROSE_LLM_REASONING_PARAMS !== "false",
    protocol: wireProtocol(env.PROSE_LLM_PROTOCOL),
  };
}

function wireProtocol(raw: string | undefined): "chat" | "responses" {
  if (raw === undefined || raw === "chat") return "chat";
  if (raw === "responses") return "responses";
  throw new Error("PROSE_LLM_PROTOCOL must be chat or responses");
}

function headersFor(config: ProviderConfig): Record<string, string> {
  return {
    ...config.headers,
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };
}

const defaultDispatcher: ChatDispatcher = (request) =>
  fetch(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify(request.body),
  });

export async function chatJson(
  args: ChatArgs,
  opts: { config: ProviderConfig; dispatcher?: ChatDispatcher },
): Promise<ChatResult> {
  const { config } = opts;
  if (config.protocol === "responses") return chatResponses(args, config, opts.dispatcher);
  const request: ChatRequest = {
    url: `${config.baseUrl}/chat/completions`,
    headers: headersFor(config),
    body: {
      model: config.model,
      max_tokens: args.maxTokens,
      messages: [
        { role: "system", content: args.system },
        { role: "user", content: args.user },
      ],
      ...(args.reasoningEffort && config.reasoningParams !== false
        ? { thinking: { type: "enabled" }, reasoning_effort: args.reasoningEffort }
        : {}),
    },
  };
  const response = await (opts.dispatcher ?? defaultDispatcher)(request);
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new Error(`provider ${response.status}: ${detail}`);
  }
  const body = (await response.json()) as {
    id?: string;
    model?: string;
    choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };
  const text = body.choices?.[0]?.message?.content;
  if (typeof text !== "string" || text === "") {
    const finish = body.choices?.[0]?.finish_reason;
    throw new Error(`provider reply has no content${finish ? ` (finish_reason ${finish})` : ""}`);
  }
  return {
    text,
    responseId: body.id ?? "",
    model: body.model ?? config.model,
    usage: {
      promptTokens: body.usage?.prompt_tokens ?? 0,
      completionTokens: body.usage?.completion_tokens ?? 0,
      totalTokens: body.usage?.total_tokens ?? 0,
    },
  };
}

/** The OpenAI Responses API wire (Muse Spark on OpenCode Go): instructions +
 * input in, output_text out. Same untrusted-output contract as chatJson. */
async function chatResponses(
  args: ChatArgs,
  config: ProviderConfig,
  dispatcher?: ChatDispatcher,
): Promise<ChatResult> {
  const request: ChatRequest = {
    url: `${config.baseUrl}/responses`,
    headers: headersFor(config),
    body: {
      model: config.model,
      instructions: args.system,
      input: args.user,
      max_output_tokens: args.maxTokens,
      ...(args.reasoningEffort && config.reasoningParams !== false
        ? { reasoning: { effort: args.reasoningEffort } }
        : {}),
    },
  };
  const response = await (dispatcher ?? defaultDispatcher)(request);
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new Error(`provider ${response.status}: ${detail}`);
  }
  const body = (await response.json()) as {
    id?: string;
    model?: string;
    status?: string;
    incomplete_details?: { reason?: string } | null;
    usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number };
    output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  const text = (body.output ?? [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text ?? "")
    .join("");
  if (text === "") {
    // Name the cause: an over-budget reasoning pass returns a 200 with no
    // message ("provider reply has no content" hid that in the SP4 pilot).
    const cause = body.incomplete_details?.reason
      ? `incomplete: ${body.incomplete_details.reason}`
      : `status ${body.status ?? "unknown"}`;
    throw new Error(`provider reply has no content (${cause})`);
  }
  return {
    text,
    responseId: body.id ?? "",
    model: body.model ?? config.model,
    usage: {
      promptTokens: body.usage?.input_tokens ?? 0,
      completionTokens: body.usage?.output_tokens ?? 0,
      totalTokens: body.usage?.total_tokens ?? 0,
    },
  };
}

/** Defensive extraction of the JSON object from a model reply (LLM05: treat
 * output as untrusted input — parse before anything else touches it). */
export function extractJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // fall through to fence / brace extraction
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  if (fenced) {
    try {
      return JSON.parse(fenced[1] ?? text);
    } catch {
      // fall through
    }
  }
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last > first) {
    try {
      return JSON.parse(text.slice(first, last + 1));
    } catch {
      // fall through
    }
  }
  throw new Error("unparseable json in model reply");
}

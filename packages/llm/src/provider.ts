// Provider client (I7 lane boundary): a thin OpenAI-compatible chat client.
// The lane never trusts the endpoint with a schema — JSON is requested in the
// prompt and validated locally (Zod + gates). Model output is untrusted input.
// The API key comes from the environment, is sent only in the Authorization
// header, and is never logged or embedded in error messages.
export interface ProviderConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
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
   * this caps the effort: low | high | max. */
  reasoningEffort?: "low" | "high" | "max";
}

export interface ChatResult {
  text: string;
  responseId: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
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
  };
}

export async function chatJson(
  args: ChatArgs,
  opts: { config: ProviderConfig; dispatcher?: ChatDispatcher },
): Promise<ChatResult> {
  const { config } = opts;
  const request: ChatRequest = {
    url: `${config.baseUrl}/chat/completions`,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: {
      model: config.model,
      max_tokens: args.maxTokens,
      messages: [
        { role: "system", content: args.system },
        { role: "user", content: args.user },
      ],
      ...(args.reasoningEffort
        ? { thinking: { type: "enabled" }, reasoning_effort: args.reasoningEffort }
        : {}),
    },
  };
  const doFetch =
    opts.dispatcher ??
    ((r: ChatRequest) =>
      fetch(r.url, { method: "POST", headers: r.headers, body: JSON.stringify(r.body) }));
  const response = await doFetch(request);
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new Error(`provider ${response.status}: ${detail}`);
  }
  const body = (await response.json()) as {
    id?: string;
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };
  const text = body.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new Error("provider reply has no content");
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

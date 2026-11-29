import {
  extractJsonObject,
  fetchCheckedText,
  type LlmUsage,
  redactSecret,
  sleep,
  sumBatchResultsUsd,
} from "./llm-client.ts";

const MOONSHOT_API_BASE = "https://api.moonshot.ai/v1";
const TERMINAL_MOONSHOT_STATES = new Set(["completed", "failed", "expired", "cancelled"]);

export interface MoonshotBatchRates {
  freshIn: number;
  cachedRead: number;
  out: number;
}

const MOONSHOT_RATE_ENTRIES: ReadonlyArray<readonly [string, MoonshotBatchRates]> = [
  ["kimi-k3.1-pro", { freshIn: 1.2, cachedRead: 0.12, out: 6.0 }],
  ["kimi-k3", { freshIn: 1.8, cachedRead: 0.18, out: 9.0 }],
];

const DEFAULT_MOONSHOT_RATES: MoonshotBatchRates = {
  freshIn: 1.2,
  cachedRead: 0.12,
  out: 6.0,
};

/** Resolve Moonshot / Kimi Batch API USD rates per 1M tokens (40% off standard chat pricing). */
export function resolveMoonshotBatchRates(modelSpec: string): MoonshotBatchRates {
  const model = modelSpec.replace(/^moonshot\//, "").trim();
  for (const [prefix, rates] of MOONSHOT_RATE_ENTRIES) {
    if (model.startsWith(prefix)) return rates;
  }
  return DEFAULT_MOONSHOT_RATES;
}

export interface MoonshotBatchRequestItem {
  customId: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  cachedContextBlock?: string | undefined;
  maxTokens?: number | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
}

export interface MoonshotBatchStatus {
  id: string;
  status: string;
  input_file_id?: string | undefined;
  output_file_id?: string | null | undefined;
  error_file_id?: string | null | undefined;
  request_counts?: { total?: number; completed?: number; failed?: number } | undefined;
  errors?: unknown;
}

export interface MoonshotBatchResultItem {
  customId: string;
  ok: boolean;
  data?: unknown;
  rawText?: string | undefined;
  usage?: LlmUsage | undefined;
  error?: string | undefined;
}

interface MoonshotBatchClientOptions {
  apiKey?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
  timeoutMs?: number | undefined;
}

export interface PollMoonshotBatchOptions extends MoonshotBatchClientOptions {
  pollIntervalMs?: number | undefined;
  maxWaitMs?: number | undefined;
  onPoll?: ((status: MoonshotBatchStatus) => void) | undefined;
}

export interface RunMoonshotBatchOptions extends PollMoonshotBatchOptions {
  maxUsd: number;
}

export interface RunMoonshotBatchOutcome {
  batchId: string;
  status?: MoonshotBatchStatus;
  results: MoonshotBatchResultItem[];
  totalUsd: number;
  budgetHalted: boolean;
}

function resolveMoonshotKey(explicit?: string): string {
  const key = (explicit ?? process.env.MOONSHOT_API_KEY)?.trim() ?? "";
  if (!key) {
    throw new Error("Missing MOONSHOT_API_KEY in environment or options for Moonshot batch API");
  }
  return key;
}

async function moonshotFetchText(
  url: string,
  init: RequestInit,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  label: string,
): Promise<string> {
  return (await fetchCheckedText(url, init, apiKey, fetchImpl, timeoutMs, label)).rawText;
}

function buildMoonshotJsonlLine(item: MoonshotBatchRequestItem): string {
  const model = item.model.replace(/^moonshot\//, "").trim();
  const systemText = item.cachedContextBlock
    ? `${item.systemPrompt}\n\n${item.cachedContextBlock}`
    : item.systemPrompt;
  const maxTokens = Math.min(16_384, Math.max(item.maxTokens ?? 1800, 2200));
  const effort =
    item.reasoningEffort === "high" || item.reasoningEffort === "max"
      ? item.reasoningEffort
      : "low";
  // Per Kimi Batch API docs: omit temperature, top_p, n, presence_penalty, frequency_penalty.
  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: systemText },
      { role: "user", content: item.userPrompt },
    ],
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    reasoning_effort: effort,
  };
  return JSON.stringify({
    custom_id: item.customId,
    method: "POST",
    url: "/v1/chat/completions",
    body,
  });
}

/** Estimate conservative upper-bound USD cost for a Moonshot batch before submission. */
export function estimateMoonshotBatchWorstCaseUsd(
  items: readonly MoonshotBatchRequestItem[],
): number {
  let total = 0;
  for (const item of items) {
    const r = resolveMoonshotBatchRates(item.model);
    const sysLen = item.systemPrompt.length + (item.cachedContextBlock?.length ?? 0);
    const estIn = Math.ceil((sysLen + item.userPrompt.length) / 3.5);
    const estOut = item.maxTokens ?? 1800;
    total += (estIn * r.freshIn + estOut * r.out) / 1_000_000;
  }
  return total;
}

/** Upload a JSONL batch file and create a `/v1/batches` job on Moonshot AI. */
export async function submitMoonshotBatch(
  items: readonly MoonshotBatchRequestItem[],
  opts?: MoonshotBatchClientOptions,
): Promise<MoonshotBatchStatus> {
  if (items.length === 0) throw new Error("Cannot submit an empty Moonshot batch");
  const apiKey = resolveMoonshotKey(opts?.apiKey);
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 90_000;
  const jsonl = `${items.map(buildMoonshotJsonlLine).join("\n")}\n`;

  const form = new FormData();
  form.append("purpose", "batch");
  form.append("file", new Blob([jsonl], { type: "application/jsonl" }), "palimpsest-batch.jsonl");
  const fileRaw = await moonshotFetchText(
    `${MOONSHOT_API_BASE}/files`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Moonshot batch file upload",
  );
  const uploaded = JSON.parse(fileRaw) as { id?: string };
  if (!uploaded.id) throw new Error("Moonshot file upload returned no file id");

  const batchRaw = await moonshotFetchText(
    `${MOONSHOT_API_BASE}/batches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input_file_id: uploaded.id,
        endpoint: "/v1/chat/completions",
        completion_window: "24h",
      }),
    },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Moonshot batch submit",
  );
  return JSON.parse(batchRaw) as MoonshotBatchStatus;
}

/** Poll a Moonshot batch job until it reaches a terminal state. */
export async function pollMoonshotBatch(
  batchId: string,
  opts?: PollMoonshotBatchOptions,
): Promise<MoonshotBatchStatus> {
  const apiKey = resolveMoonshotKey(opts?.apiKey);
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 45_000;
  const pollIntervalMs = opts?.pollIntervalMs ?? 12_000;
  const maxWaitMs = opts?.maxWaitMs ?? 4 * 60 * 60 * 1000;
  const deadline = Date.now() + maxWaitMs;

  while (true) {
    const raw = await moonshotFetchText(
      `${MOONSHOT_API_BASE}/batches/${encodeURIComponent(batchId)}`,
      { method: "GET", headers: { Authorization: `Bearer ${apiKey}` } },
      apiKey,
      fetchImpl,
      timeoutMs,
      `Moonshot batch poll (${batchId})`,
    );
    const status = JSON.parse(raw) as MoonshotBatchStatus;
    opts?.onPoll?.(status);
    if (TERMINAL_MOONSHOT_STATES.has(status.status)) {
      if (status.status !== "completed" && !status.output_file_id) {
        throw new Error(
          `Moonshot batch ${batchId} ended with status="${status.status}": ${JSON.stringify(status.errors ?? {}).slice(0, 400)}`,
        );
      }
      return status;
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `Moonshot batch ${batchId} timed out after ${Math.round(maxWaitMs / 1000)}s (status=${status.status})`,
      );
    }
    await sleep(pollIntervalMs);
  }
}

interface RawMoonshotUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  cached_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number };
}

interface RawMoonshotLine {
  custom_id?: string;
  response?: {
    status_code?: number;
    body?: {
      choices?: Array<{ message?: { content?: string | null } }>;
      usage?: RawMoonshotUsage;
      error?: { message?: string };
    };
  };
  error?: { message?: string; code?: string } | null;
}

function extractMoonshotUsage(raw?: RawMoonshotUsage): LlmUsage | undefined {
  if (!raw) return undefined;
  const promptTokens = Number(raw.prompt_tokens ?? 0);
  const completionTokens = Number(raw.completion_tokens ?? 0);
  const cachedTokens = Number(raw.cached_tokens ?? raw.prompt_tokens_details?.cached_tokens ?? 0);
  return {
    promptTokens: Number.isFinite(promptTokens) ? promptTokens : 0,
    cachedTokens: Number.isFinite(cachedTokens) ? cachedTokens : 0,
    completionTokens: Number.isFinite(completionTokens) ? completionTokens : 0,
  };
}

function parseMoonshotResultLine(rawLine: string, apiKey: string): MoonshotBatchResultItem | null {
  const trimmed = rawLine.trim();
  if (!trimmed) return null;
  let row: RawMoonshotLine;
  try {
    row = JSON.parse(trimmed) as RawMoonshotLine;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      customId: "unknown",
      ok: false,
      error: redactSecret(`Invalid Moonshot JSONL row: ${detail}`, apiKey),
    };
  }
  const customId = String(row.custom_id ?? "");
  const usage = extractMoonshotUsage(row.response?.body?.usage);
  const statusCode = row.response?.status_code ?? 0;
  if (row.error || statusCode >= 400) {
    const msg =
      row.error?.message ??
      row.response?.body?.error?.message ??
      `Moonshot batch item HTTP ${statusCode || "error"}`;
    return { customId, ok: false, usage, error: redactSecret(msg, apiKey) };
  }
  const content = row.response?.body?.choices?.[0]?.message?.content ?? "";
  if (!content.trim()) {
    return { customId, ok: false, usage, error: "Empty assistant content in Moonshot batch item" };
  }
  try {
    return { customId, ok: true, data: extractJsonObject(content), rawText: content, usage };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return { customId, ok: false, rawText: content, usage, error: redactSecret(detail, apiKey) };
  }
}

async function downloadMoonshotFile(
  fileId: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<string> {
  return moonshotFetchText(
    `${MOONSHOT_API_BASE}/files/${encodeURIComponent(fileId)}/content`,
    { method: "GET", headers: { Authorization: `Bearer ${apiKey}` } },
    apiKey,
    fetchImpl,
    timeoutMs,
    `Moonshot batch file download (${fileId})`,
  );
}

/** Download and parse output (and fallback error) JSONL files from a finished Moonshot batch. */
export async function fetchMoonshotBatchResults(
  status: MoonshotBatchStatus,
  opts?: MoonshotBatchClientOptions,
): Promise<MoonshotBatchResultItem[]> {
  const apiKey = resolveMoonshotKey(opts?.apiKey);
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 90_000;
  const byId = new Map<string, MoonshotBatchResultItem>();

  if (status.output_file_id) {
    const text = await downloadMoonshotFile(status.output_file_id, apiKey, fetchImpl, timeoutMs);
    for (const line of text.split(/\r?\n/)) {
      const parsed = parseMoonshotResultLine(line, apiKey);
      if (parsed) byId.set(parsed.customId, parsed);
    }
  }
  if (status.error_file_id) {
    const errText = await downloadMoonshotFile(status.error_file_id, apiKey, fetchImpl, timeoutMs);
    for (const line of errText.split(/\r?\n/)) {
      const parsed = parseMoonshotResultLine(line, apiKey);
      if (parsed && !byId.has(parsed.customId)) byId.set(parsed.customId, parsed);
    }
  }
  return [...byId.values()];
}

/** Submit, poll, and parse a Moonshot Batch API job with preflight `maxUsd` budget enforcement. */
export async function runMoonshotBatchJson(
  items: readonly MoonshotBatchRequestItem[],
  opts: RunMoonshotBatchOptions,
): Promise<RunMoonshotBatchOutcome> {
  if (!Number.isFinite(opts.maxUsd) || opts.maxUsd <= 0) {
    throw new Error(`Moonshot batch requires positive maxUsd budget (got ${opts.maxUsd})`);
  }
  if (items.length === 0) {
    return { batchId: "", results: [], totalUsd: 0, budgetHalted: false };
  }
  const estimatedUsd = estimateMoonshotBatchWorstCaseUsd(items);
  if (estimatedUsd > opts.maxUsd) {
    throw new Error(
      `Moonshot batch preflight estimate ($${estimatedUsd.toFixed(4)}) exceeds maxUsd ($${opts.maxUsd.toFixed(4)})`,
    );
  }
  const submitted = await submitMoonshotBatch(items, opts);
  const status = TERMINAL_MOONSHOT_STATES.has(submitted.status)
    ? submitted
    : await pollMoonshotBatch(submitted.id, opts);
  const results = await fetchMoonshotBatchResults(status, opts);
  const fallbackModel = items[0]?.model ?? "moonshot/kimi-k3.1-pro";
  const totalUsd = sumBatchResultsUsd(items, results, fallbackModel, resolveMoonshotBatchRates);
  return {
    batchId: status.id,
    status,
    results,
    totalUsd,
    budgetHalted: totalUsd >= opts.maxUsd,
  };
}

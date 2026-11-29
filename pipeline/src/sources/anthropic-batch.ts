import { createHash } from "node:crypto";
import {
  type AnthropicMessagePayload,
  buildAnthropicHeaders,
  buildAnthropicMessageParams,
  extractAnthropicMessageContent,
  extractJsonObject,
  type LlmUsage,
  type ParsedAnthropicUsage,
  redactSecret,
  sleep,
} from "./llm-client.ts";

const ANTHROPIC_BATCH_ENDPOINT = "https://api.anthropic.com/v1/messages/batches";

export interface AnthropicBatchRates {
  freshIn: number;
  cachedRead: number;
  cacheWrite: number;
  out: number;
}

/** Resolve Anthropic Message Batches API USD rates per 1M tokens (using 1h ephemeral cache write = 2x freshIn). */
export function resolveAnthropicBatchRates(modelSpec: string): AnthropicBatchRates {
  const model = modelSpec.replace(/^anthropic\//, "").trim();
  if (model.startsWith("claude-haiku-5-5")) {
    return { freshIn: 0.05, cachedRead: 0.005, cacheWrite: 0.1, out: 0.25 };
  }
  if (model.startsWith("claude-opus")) {
    return { freshIn: 2.5, cachedRead: 0.25, cacheWrite: 5.0, out: 12.5 };
  }
  if (model.startsWith("claude-sonnet") || model.startsWith("claude-fable")) {
    return { freshIn: 1.5, cachedRead: 0.15, cacheWrite: 3.0, out: 7.5 };
  }
  if (model.startsWith("claude-haiku-4-5")) {
    return { freshIn: 0.5, cachedRead: 0.05, cacheWrite: 1.0, out: 2.5 };
  }
  return { freshIn: 1.5, cachedRead: 0.15, cacheWrite: 3.0, out: 7.5 };
}

/** Compute exact USD cost for one Anthropic Batch item including cache creation & cache read tokens. */
function computeAnthropicBatchUsageUsd(usage: ParsedAnthropicUsage, modelSpec: string): number {
  const r = resolveAnthropicBatchRates(modelSpec);
  return (
    (usage.freshInputTokens * r.freshIn +
      usage.cachedTokens * r.cachedRead +
      usage.cacheCreationTokens * r.cacheWrite +
      usage.completionTokens * r.out) /
    1_000_000
  );
}

export interface AnthropicBatchRequestItem {
  customId: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  cachedContextBlock?: string | undefined;
  outputSchema?: Record<string, unknown> | undefined;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
}

export interface AnthropicBatchStatus {
  id: string;
  processing_status: "in_progress" | "canceling" | "ended";
  results_url?: string | null;
  request_counts?: {
    processing?: number;
    succeeded?: number;
    errored?: number;
    canceled?: number;
    expired?: number;
  };
}

export interface AnthropicBatchClientOptions {
  apiKey?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
  timeoutMs?: number | undefined;
}

export interface PollAnthropicBatchOptions extends AnthropicBatchClientOptions {
  pollIntervalMs?: number | undefined;
  maxWaitMs?: number | undefined;
  onPoll?: ((status: AnthropicBatchStatus) => void) | undefined;
}

export interface AnthropicBatchResultItem {
  customId: string;
  ok: boolean;
  data?: unknown;
  rawText?: string;
  usage?: LlmUsage;
  parsedUsage?: ParsedAnthropicUsage;
  error?: string;
}

export interface RunAnthropicBatchOptions extends PollAnthropicBatchOptions {
  model?: string | undefined;
  maxUsd: number;
}

export interface RunAnthropicBatchOutcome {
  batchId: string;
  status?: AnthropicBatchStatus;
  results: AnthropicBatchResultItem[];
  totalUsd: number;
  budgetHalted: boolean;
}

function resolveApiKey(explicit?: string): string {
  const key = (explicit ?? process.env.ANTHROPIC_API_KEY)?.trim() ?? "";
  if (!key) {
    throw new Error("Missing ANTHROPIC_API_KEY in environment or options for Anthropic batch API");
  }
  return key;
}

async function fetchAnthropicJson<T>(
  url: string,
  init: RequestInit,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
  label: string,
): Promise<T> {
  let res: Response;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(redactSecret(`${label} failed: ${msg}`, apiKey));
  }
  const raw = await res.text().catch(() => "");
  if (!res.ok) {
    throw new Error(
      redactSecret(
        `${label} HTTP ${res.status}: ${(raw.trim() || res.statusText).slice(0, 600)}`,
        apiKey,
      ),
    );
  }
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(redactSecret(`${label} returned invalid JSON: ${msg}`, apiKey));
  }
}

/** Submit a batch of Anthropic Messages requests (`POST /v1/messages/batches`). */
export async function submitAnthropicBatch(
  requests: readonly AnthropicBatchRequestItem[],
  opts: AnthropicBatchClientOptions = {},
): Promise<AnthropicBatchStatus> {
  const apiKey = resolveApiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const { sanitizedItems } = sanitizeBatchCustomIds(requests);
  const payload = {
    requests: sanitizedItems.map((item) => ({
      custom_id: item.customId,
      params: buildAnthropicMessageParams({
        model: item.model.replace(/^anthropic\//, "").trim(),
        systemPrompt: item.systemPrompt,
        userPrompt: item.userPrompt,
        cachedContextBlock: item.cachedContextBlock,
        outputSchema: item.outputSchema,
        temperature: item.temperature,
        maxTokens: item.maxTokens,
        cacheTtl: "1h",
      }),
    })),
  };
  return fetchAnthropicJson<AnthropicBatchStatus>(
    ANTHROPIC_BATCH_ENDPOINT,
    {
      method: "POST",
      headers: buildAnthropicHeaders(apiKey),
      body: JSON.stringify(payload),
    },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Anthropic batch submit",
  );
}

/** Poll `GET /v1/messages/batches/:id` until `processing_status === "ended"`. */
export async function pollAnthropicBatch(
  batchId: string,
  opts: PollAnthropicBatchOptions = {},
): Promise<AnthropicBatchStatus> {
  const apiKey = resolveApiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const pollIntervalMs = opts.pollIntervalMs ?? 5_000;
  const maxWaitMs = opts.maxWaitMs ?? 3_600_000;
  const deadline = Date.now() + maxWaitMs;
  const url = `${ANTHROPIC_BATCH_ENDPOINT}/${encodeURIComponent(batchId)}`;

  while (true) {
    const status = await fetchAnthropicJson<AnthropicBatchStatus>(
      url,
      {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
      },
      apiKey,
      fetchImpl,
      timeoutMs,
      `Anthropic batch poll ${batchId}`,
    );
    opts.onPoll?.(status);
    if (status.processing_status === "ended") return status;
    if (Date.now() >= deadline) {
      throw new Error(`Anthropic batch ${batchId} did not end within ${maxWaitMs}ms`);
    }
    await sleep(pollIntervalMs);
  }
}

interface RawBatchJsonlEntry {
  custom_id?: unknown;
  result?: {
    type?: unknown;
    message?: AnthropicMessagePayload;
    error?: { message?: unknown; error?: { message?: unknown } };
  };
}

function resolveBatchErrorMessage(entry: RawBatchJsonlEntry, apiKey: string): string {
  const errObj = entry.result?.error;
  const raw =
    (typeof errObj?.error?.message === "string" ? errObj.error.message : undefined) ??
    (typeof errObj?.message === "string" ? errObj.message : undefined) ??
    `Batch item ${String(entry.result?.type ?? "failed")}`;
  return redactSecret(raw, apiKey);
}

function toBaseUsage(usage: ParsedAnthropicUsage): LlmUsage {
  return {
    promptTokens: usage.promptTokens,
    cachedTokens: usage.cachedTokens,
    completionTokens: usage.completionTokens,
  };
}

function parseSingleBatchLine(line: string, apiKey: string): AnthropicBatchResultItem {
  const entry = JSON.parse(line) as RawBatchJsonlEntry;
  const customId = typeof entry.custom_id === "string" ? entry.custom_id : "unknown";
  if (entry.result?.type !== "succeeded" || !entry.result.message) {
    return { customId, ok: false, error: resolveBatchErrorMessage(entry, apiKey) };
  }

  let extracted: { content: string; usage?: ParsedAnthropicUsage | undefined };
  try {
    extracted = extractAnthropicMessageContent(entry.result.message, customId, apiKey);
  } catch (error) {
    return {
      customId,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  const usageFields = extracted.usage
    ? { usage: toBaseUsage(extracted.usage), parsedUsage: extracted.usage }
    : {};
  try {
    const data = extractJsonObject(extracted.content);
    return { customId, ok: true, data, rawText: extracted.content, ...usageFields };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      customId,
      ok: false,
      rawText: extracted.content,
      ...usageFields,
      error: redactSecret(msg, apiKey),
    };
  }
}

/** Parse Anthropic Message Batches JSONL text into structured JSON results. */
function parseAnthropicBatchJsonl(rawJsonl: string, apiKey = ""): AnthropicBatchResultItem[] {
  const out: AnthropicBatchResultItem[] = [];
  for (const rawLine of rawJsonl.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    try {
      out.push(parseSingleBatchLine(trimmed, apiKey));
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      out.push({
        customId: "malformed-line",
        ok: false,
        error: redactSecret(`Malformed JSONL line: ${msg}`, apiKey),
      });
    }
  }
  return out;
}

/** Download and parse JSONL results from an ended Anthropic batch's `results_url`. */
export async function fetchAnthropicBatchResults(
  resultsUrl: string,
  opts: AnthropicBatchClientOptions = {},
): Promise<AnthropicBatchResultItem[]> {
  const apiKey = resolveApiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 60_000;
  let res: Response;
  try {
    res = await fetchImpl(resultsUrl, {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(redactSecret(`Anthropic batch results download failed: ${msg}`, apiKey));
  }
  const rawText = await res.text().catch(() => "");
  if (!res.ok) {
    throw new Error(
      redactSecret(
        `Anthropic batch results HTTP ${res.status}: ${(rawText.trim() || res.statusText).slice(0, 600)}`,
        apiKey,
      ),
    );
  }
  return parseAnthropicBatchJsonl(rawText, apiKey);
}

export function estimateBatchWorstCaseUsd(requests: readonly AnthropicBatchRequestItem[]): number {
  let total = 0;
  for (const item of requests) {
    const r = resolveAnthropicBatchRates(item.model);
    const estIn = Math.ceil((item.systemPrompt.length + item.userPrompt.length) / 3.5);
    const estOut = item.maxTokens ?? 2800;
    total += (estIn * r.freshIn + estOut * r.out) / 1_000_000;
  }
  return total;
}

const VALID_CUSTOM_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Sanitize arbitrary caller IDs (e.g. `culture:ia-ocr-...` or >64-char slugs) into Anthropic
 * Batch's strict `^[a-zA-Z0-9_-]{1,64}$` pattern, returning a bidirectional lookup map.
 */
function sanitizeBatchCustomIds(items: readonly AnthropicBatchRequestItem[]): {
  sanitizedItems: AnthropicBatchRequestItem[];
  originalBySafeId: Map<string, string>;
} {
  const originalBySafeId = new Map<string, string>();
  const used = new Set<string>();
  const sanitizedItems = items.map((item) => {
    let safeId = VALID_CUSTOM_ID_RE.test(item.customId) ? item.customId : "";
    if (!safeId || used.has(safeId)) {
      const hash = createHash("sha256").update(item.customId).digest("hex").slice(0, 10);
      const stem = item.customId.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
      const prefix = stem.slice(0, 53) || "item";
      safeId = `${prefix}_${hash}`;
    }
    used.add(safeId);
    originalBySafeId.set(safeId, item.customId);
    return safeId === item.customId ? item : { ...item, customId: safeId };
  });
  return { sanitizedItems, originalBySafeId };
}

/**
 * Submit an Anthropic Message Batch, poll until completion, parse JSON responses, and enforce `maxUsd`.
 */
export async function runAnthropicBatchJson(
  items: readonly AnthropicBatchRequestItem[],
  opts: RunAnthropicBatchOptions,
): Promise<RunAnthropicBatchOutcome> {
  if (!Number.isFinite(opts.maxUsd) || opts.maxUsd <= 0) {
    throw new Error(`Anthropic batch requires positive maxUsd budget (got ${opts.maxUsd})`);
  }
  if (items.length === 0) {
    return { batchId: "", results: [], totalUsd: 0, budgetHalted: false };
  }
  const estimatedUsd = estimateBatchWorstCaseUsd(items);
  if (estimatedUsd > opts.maxUsd) {
    throw new Error(
      `Anthropic batch preflight estimate ($${estimatedUsd.toFixed(4)}) exceeds maxUsd ($${opts.maxUsd.toFixed(4)})`,
    );
  }

  const { sanitizedItems, originalBySafeId } = sanitizeBatchCustomIds(items);
  const submitted = await submitAnthropicBatch(sanitizedItems, opts);
  const status =
    submitted.processing_status === "ended"
      ? submitted
      : await pollAnthropicBatch(submitted.id, opts);
  if (!status.results_url) {
    throw new Error(`Anthropic batch ${status.id} ended without results_url`);
  }
  const rawResults = await fetchAnthropicBatchResults(status.results_url, opts);
  const results = rawResults.map((res) => ({
    ...res,
    customId: originalBySafeId.get(res.customId) ?? res.customId,
  }));
  const modelByCustomId = new Map(items.map((item) => [item.customId, item.model]));
  const fallbackModel = opts.model ?? items[0]?.model ?? "claude-sonnet-5-5";
  let totalUsd = 0;
  for (const res of results) {
    if (!res.parsedUsage) continue;
    const model = modelByCustomId.get(res.customId) ?? fallbackModel;
    totalUsd += computeAnthropicBatchUsageUsd(res.parsedUsage, model);
  }
  return {
    batchId: status.id,
    status,
    results,
    totalUsd,
    budgetHalted: totalUsd >= opts.maxUsd,
  };
}

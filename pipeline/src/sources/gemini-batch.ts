import { createHash } from "node:crypto";
import {
  buildGeminiGenerateParams,
  buildGeminiHeaders,
  extractGeminiGenerateContent,
  extractJsonObject,
  type GeminiGenerateResponsePayload,
  type LlmUsage,
  redactSecret,
  sleep,
} from "./llm-client.ts";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_UPLOAD_FILES_URL = "https://generativelanguage.googleapis.com/upload/v1beta/files";
const GEMINI_DOWNLOAD_BASE = "https://generativelanguage.googleapis.com/download/v1beta";
const DEFAULT_INLINE_LIMIT_BYTES = 15 * 1024 * 1024;
const TERMINAL_BATCH_STATES = new Set([
  "JOB_STATE_SUCCEEDED",
  "JOB_STATE_FAILED",
  "JOB_STATE_CANCELLED",
  "JOB_STATE_EXPIRED",
]);
const FAILED_BATCH_STATES = new Set([
  "JOB_STATE_FAILED",
  "JOB_STATE_CANCELLED",
  "JOB_STATE_EXPIRED",
]);

export interface GeminiBatchRates {
  freshIn: number;
  cachedRead: number;
  out: number;
}

const GEMINI_RATE_ENTRIES: ReadonlyArray<readonly [string, GeminiBatchRates]> = [
  ["gemini-3.8-flash", { freshIn: 0.375, cachedRead: 0.0375, out: 1.875 }],
  ["gemini-4-hydrogen", { freshIn: 0.75, cachedRead: 0.0375, out: 3.75 }],
  ["gemini-4-argon", { freshIn: 1.0, cachedRead: 0.05, out: 5.0 }],
  ["gemini-4-carbon", { freshIn: 1.0, cachedRead: 0.05, out: 5.0 }],
  ["gemini-4-neon", { freshIn: 1.5, cachedRead: 0.075, out: 7.5 }],
  ["gemini-3.5-flash-lite", { freshIn: 0.1, cachedRead: 0.01, out: 0.4 }],
];

const DEFAULT_GEMINI_RATES: GeminiBatchRates = {
  freshIn: 0.75,
  cachedRead: 0.0375,
  out: 3.75,
};

/** Resolve Gemini Batch API USD rates per 1M tokens. */
export function resolveGeminiBatchRates(modelSpec: string): GeminiBatchRates {
  const model = modelSpec.replace(/^gemini\//, "").trim();
  for (const [prefix, rates] of GEMINI_RATE_ENTRIES) {
    if (model.startsWith(prefix)) return rates;
  }
  return DEFAULT_GEMINI_RATES;
}

export interface GeminiBatchRequestItem {
  customId: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  cachedContextBlock?: string | undefined;
  outputSchema?: Record<string, unknown> | undefined;
  maxTokens?: number | undefined;
  temperature?: number | undefined;
  reasoningEffort?: "low" | "medium" | "high" | "max" | undefined;
}

interface GeminiBatchRawEntry {
  key?: unknown;
  metadata?: { key?: unknown };
  response?: GeminiGenerateResponsePayload;
  error?: { code?: number; message?: string };
}

export interface GeminiBatchStatus {
  name: string;
  done?: boolean;
  state?: string;
  metadata?: {
    state?: string;
    batchStats?: Record<string, unknown>;
    output?: {
      responsesFile?: string;
      inlinedResponses?: { inlinedResponses?: GeminiBatchRawEntry[] };
    };
  };
  response?: {
    responsesFile?: string;
    inlinedResponses?: { inlinedResponses?: GeminiBatchRawEntry[] };
  };
  dest?: {
    fileName?: string;
    inlinedResponses?: GeminiBatchRawEntry[];
  };
  error?: { code?: number; message?: string };
}

interface GeminiBatchClientOptions {
  apiKey?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
  timeoutMs?: number | undefined;
}

export interface SubmitGeminiBatchOptions extends GeminiBatchClientOptions {
  model?: string | undefined;
  displayName?: string | undefined;
  inlineByteLimitBytes?: number | undefined;
}

export interface PollGeminiBatchOptions extends GeminiBatchClientOptions {
  pollIntervalMs?: number | undefined;
  maxWaitMs?: number | undefined;
  onPoll?: ((status: GeminiBatchStatus) => void) | undefined;
}

export interface FetchGeminiBatchResultsOptions extends GeminiBatchClientOptions {
  fallbackIds?: readonly string[] | undefined;
}

export interface GeminiBatchResultItem {
  customId: string;
  ok: boolean;
  data?: unknown;
  rawText?: string;
  usage?: LlmUsage;
  error?: string;
}

export interface RunGeminiBatchOptions extends PollGeminiBatchOptions, SubmitGeminiBatchOptions {
  maxUsd: number;
}

export interface RunGeminiBatchOutcome {
  batchId: string;
  status?: GeminiBatchStatus;
  results: GeminiBatchResultItem[];
  totalUsd: number;
  budgetHalted: boolean;
}

function resolveGeminiKey(explicit?: string): string {
  const key = (explicit ?? process.env.GEMINI_API_KEY)?.trim() ?? "";
  if (!key) {
    throw new Error("Missing GEMINI_API_KEY in environment or options for Gemini batch API");
  }
  return key;
}

async function geminiRequest(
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

function parseJsonResponse<T>(rawText: string, apiKey: string, label: string): T {
  try {
    return JSON.parse(rawText) as T;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(redactSecret(`${label} returned invalid JSON: ${detail}`, apiKey));
  }
}

function mapBatchKeyPairs(items: readonly GeminiBatchRequestItem[]): {
  safeKeys: string[];
  originalBySafe: Map<string, string>;
} {
  const originalBySafe = new Map<string, string>();
  const seen = new Set<string>();
  const safeKeys = items.map((item, idx) => {
    const valid = /^[a-zA-Z0-9_-]{1,64}$/.test(item.customId);
    let safe = valid && !seen.has(item.customId) ? item.customId : "";
    if (!safe) {
      const digest = createHash("sha256").update(item.customId).digest("hex").slice(0, 8);
      safe = `req_${idx}_${digest}`;
    }
    seen.add(safe);
    originalBySafe.set(safe, item.customId);
    return safe;
  });
  return { safeKeys, originalBySafe };
}

function toGenerateContentRequest(item: GeminiBatchRequestItem, fallbackModel: string) {
  const systemPrompt =
    item.cachedContextBlock && item.cachedContextBlock.trim().length > 0
      ? `${item.systemPrompt}\n\n${item.cachedContextBlock}`
      : item.systemPrompt;
  return buildGeminiGenerateParams({
    model: item.model.replace(/^gemini\//, "").trim() || fallbackModel,
    systemPrompt,
    userPrompt: item.userPrompt,
    outputSchema: item.outputSchema,
    maxTokens: item.maxTokens,
    temperature: item.temperature,
    reasoningEffort: item.reasoningEffort,
  });
}

async function uploadBatchJsonlFile(
  jsonl: string,
  displayName: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<string> {
  const byteLength = Buffer.byteLength(jsonl, "utf8");
  const start = await geminiRequest(
    GEMINI_UPLOAD_FILES_URL,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(byteLength),
        "X-Goog-Upload-Header-Content-Type": "application/jsonl",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: `${displayName}.jsonl` } }),
    },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Gemini File API start",
  );
  const uploadUrl = start.res.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini File API resumable upload missing x-goog-upload-url header");
  }
  const uploaded = await geminiRequest(
    uploadUrl,
    {
      method: "POST",
      headers: {
        "Content-Length": String(byteLength),
        "X-Goog-Upload-Offset": "0",
        "X-Goog-Upload-Command": "upload, finalize",
      },
      body: jsonl,
    },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Gemini File API finalize",
  );
  const meta = parseJsonResponse<{ file?: { name?: string } }>(
    uploaded.rawText,
    apiKey,
    "Gemini File API finalize",
  );
  const fileName = meta.file?.name;
  if (!fileName) {
    throw new Error("Gemini File API upload succeeded without file.name");
  }
  return fileName;
}

/** Submit a Gemini Batch (`batchGenerateContent`) inline or via File API JSONL upload when >= 15 MB. */
export async function submitGeminiBatch(
  requests: readonly GeminiBatchRequestItem[],
  opts: SubmitGeminiBatchOptions = {},
): Promise<GeminiBatchStatus> {
  const apiKey = resolveGeminiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const model = (opts.model ?? requests[0]?.model ?? "gemini-3.8-flash")
    .replace(/^gemini\//, "")
    .trim();
  const displayName = opts.displayName ?? `palimpsest-batch-${Date.now()}`;
  const { safeKeys } = mapBatchKeyPairs(requests);
  const prepared = requests.map((item, idx) => ({
    key: safeKeys[idx] ?? `req_${idx}`,
    request: toGenerateContentRequest(item, model),
  }));

  const inlineBody = JSON.stringify({
    batch: {
      display_name: displayName,
      input_config: {
        requests: {
          requests: prepared.map((entry) => ({
            request: entry.request,
            metadata: { key: entry.key },
          })),
        },
      },
    },
  });
  const limit = opts.inlineByteLimitBytes ?? DEFAULT_INLINE_LIMIT_BYTES;
  const body =
    Buffer.byteLength(inlineBody, "utf8") < limit
      ? inlineBody
      : JSON.stringify({
          batch: {
            display_name: displayName,
            input_config: {
              file_name: await uploadBatchJsonlFile(
                prepared.map((e) => JSON.stringify(e)).join("\n"),
                displayName,
                apiKey,
                fetchImpl,
                timeoutMs,
              ),
            },
          },
        });

  const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:batchGenerateContent`;
  const resp = await geminiRequest(
    endpoint,
    { method: "POST", headers: buildGeminiHeaders(apiKey), body },
    apiKey,
    fetchImpl,
    timeoutMs,
    "Gemini batch submit",
  );
  return parseJsonResponse<GeminiBatchStatus>(resp.rawText, apiKey, "Gemini batch submit");
}

function getBatchState(status: GeminiBatchStatus): string | undefined {
  return status.metadata?.state ?? status.state;
}

function isBatchTerminal(status: GeminiBatchStatus): boolean {
  const state = getBatchState(status);
  if (state !== undefined) return TERMINAL_BATCH_STATES.has(state);
  return status.done === true;
}

function formatBatchResourcePath(batchName: string): string {
  const normalized = batchName.startsWith("batches/") ? batchName : `batches/${batchName}`;
  return normalized.split("/").map(encodeURIComponent).join("/");
}

/** Poll `GET /v1beta/{batchName}` until terminal state or `done: true`. */
export async function pollGeminiBatch(
  batchName: string,
  opts: PollGeminiBatchOptions = {},
): Promise<GeminiBatchStatus> {
  const apiKey = resolveGeminiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const pollIntervalMs = opts.pollIntervalMs ?? 5_000;
  const maxWaitMs = opts.maxWaitMs ?? 3_600_000;
  const deadline = Date.now() + maxWaitMs;
  const url = `${GEMINI_API_BASE}/${formatBatchResourcePath(batchName)}`;

  while (true) {
    const resp = await geminiRequest(
      url,
      { method: "GET", headers: { "x-goog-api-key": apiKey } },
      apiKey,
      fetchImpl,
      timeoutMs,
      `Gemini batch poll ${batchName}`,
    );
    const status = parseJsonResponse<GeminiBatchStatus>(
      resp.rawText,
      apiKey,
      `Gemini batch poll ${batchName}`,
    );
    opts.onPoll?.(status);
    if (isBatchTerminal(status)) return status;
    if (Date.now() >= deadline) {
      throw new Error(`Gemini batch ${batchName} did not end within ${maxWaitMs}ms`);
    }
    await sleep(pollIntervalMs);
  }
}

function resolveEntryCustomId(
  entry: GeminiBatchRawEntry,
  idx: number,
  fallbackIds?: readonly string[],
): string {
  if (typeof entry.metadata?.key === "string" && entry.metadata.key.length > 0) {
    return entry.metadata.key;
  }
  if (typeof entry.key === "string" && entry.key.length > 0) {
    return entry.key;
  }
  return fallbackIds?.[idx] ?? `item-${idx}`;
}

function parseGeminiBatchEntry(
  entry: GeminiBatchRawEntry,
  idx: number,
  apiKey: string,
  fallbackIds?: readonly string[],
): GeminiBatchResultItem {
  const customId = resolveEntryCustomId(entry, idx, fallbackIds);
  if (entry.error?.message || !entry.response) {
    const errText = entry.error?.message ?? "Gemini batch item failed";
    return { customId, ok: false, error: redactSecret(errText, apiKey) };
  }
  let extracted: { content: string; usage?: LlmUsage | undefined };
  try {
    extracted = extractGeminiGenerateContent(entry.response, customId, apiKey);
  } catch (err) {
    return {
      customId,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
  const usageFields = extracted.usage ? { usage: extracted.usage } : {};
  try {
    const data = extractJsonObject(extracted.content);
    return { customId, ok: true, data, rawText: extracted.content, ...usageFields };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      customId,
      ok: false,
      rawText: extracted.content,
      ...usageFields,
      error: redactSecret(msg, apiKey),
    };
  }
}

function parseGeminiResultJsonl(
  rawJsonl: string,
  apiKey: string,
  fallbackIds?: readonly string[],
): GeminiBatchResultItem[] {
  const out: GeminiBatchResultItem[] = [];
  let idx = 0;
  for (const line of rawJsonl.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const entry = JSON.parse(trimmed) as GeminiBatchRawEntry;
      out.push(parseGeminiBatchEntry(entry, idx, apiKey, fallbackIds));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      out.push({
        customId: fallbackIds?.[idx] ?? "malformed-line",
        ok: false,
        error: redactSecret(`Malformed JSONL line: ${msg}`, apiKey),
      });
    }
    idx += 1;
  }
  return out;
}

function extractInlinedResponses(status: GeminiBatchStatus): GeminiBatchRawEntry[] | undefined {
  return (
    status.response?.inlinedResponses?.inlinedResponses ??
    status.dest?.inlinedResponses ??
    status.metadata?.output?.inlinedResponses?.inlinedResponses
  );
}

function extractResponsesFile(status: GeminiBatchStatus): string | undefined {
  return (
    status.response?.responsesFile ??
    status.dest?.fileName ??
    status.metadata?.output?.responsesFile
  );
}

/** Retrieve and parse JSON results from a completed Gemini batch (inlined responses or output JSONL file). */
export async function fetchGeminiBatchResults(
  statusOrName: GeminiBatchStatus | string,
  opts: FetchGeminiBatchResultsOptions = {},
): Promise<GeminiBatchResultItem[]> {
  const apiKey = resolveGeminiKey(opts.apiKey);
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const status =
    typeof statusOrName === "string"
      ? parseJsonResponse<GeminiBatchStatus>(
          (
            await geminiRequest(
              `${GEMINI_API_BASE}/${formatBatchResourcePath(statusOrName)}`,
              { method: "GET", headers: { "x-goog-api-key": apiKey } },
              apiKey,
              fetchImpl,
              timeoutMs,
              `Gemini batch status ${statusOrName}`,
            )
          ).rawText,
          apiKey,
          `Gemini batch status ${statusOrName}`,
        )
      : statusOrName;

  const state = getBatchState(status);
  if ((state && FAILED_BATCH_STATES.has(state)) || status.error?.message) {
    const detail = status.error?.message ?? state ?? "failed";
    throw new Error(redactSecret(`Gemini batch ${status.name} failed: ${detail}`, apiKey));
  }

  const inlined = extractInlinedResponses(status);
  if (Array.isArray(inlined)) {
    return inlined.map((entry, idx) => parseGeminiBatchEntry(entry, idx, apiKey, opts.fallbackIds));
  }

  const fileName = extractResponsesFile(status);
  if (!fileName) {
    throw new Error(`Gemini batch ${status.name} ended without inlinedResponses or responsesFile`);
  }
  const cleanFile = fileName.replace(/^\/+/, "");
  const dlUrl = `${GEMINI_DOWNLOAD_BASE}/${cleanFile}:download?alt=media`;
  const dl = await geminiRequest(
    dlUrl,
    { method: "GET", headers: { "x-goog-api-key": apiKey } },
    apiKey,
    fetchImpl,
    timeoutMs,
    `Gemini batch results ${cleanFile}`,
  );
  return parseGeminiResultJsonl(dl.rawText, apiKey, opts.fallbackIds);
}

/** Compute conservative upper-bound USD cost before submitting a Gemini batch. */
export function estimateGeminiBatchWorstCaseUsd(
  requests: readonly GeminiBatchRequestItem[],
): number {
  let total = 0;
  for (const item of requests) {
    const r = resolveGeminiBatchRates(item.model);
    const ctxLen = item.cachedContextBlock?.length ?? 0;
    const estIn = Math.ceil((item.systemPrompt.length + ctxLen + item.userPrompt.length) / 3.5);
    const estOut = item.maxTokens ?? 2800;
    total += (estIn * r.freshIn + estOut * r.out) / 1_000_000;
  }
  return total;
}

/**
 * Submit a Gemini Batch, poll until completion, parse JSON responses, and enforce `maxUsd`.
 */
export async function runGeminiBatchJson(
  items: readonly GeminiBatchRequestItem[],
  opts: RunGeminiBatchOptions,
): Promise<RunGeminiBatchOutcome> {
  if (!Number.isFinite(opts.maxUsd) || opts.maxUsd <= 0) {
    throw new Error(`Gemini batch requires positive maxUsd budget (got ${opts.maxUsd})`);
  }
  if (items.length === 0) {
    return { batchId: "", results: [], totalUsd: 0, budgetHalted: false };
  }
  const estimatedUsd = estimateGeminiBatchWorstCaseUsd(items);
  if (estimatedUsd > opts.maxUsd) {
    throw new Error(
      `Gemini batch preflight estimate ($${estimatedUsd.toFixed(4)}) exceeds maxUsd ($${opts.maxUsd.toFixed(4)})`,
    );
  }

  const { safeKeys, originalBySafe } = mapBatchKeyPairs(items);
  const sanitized = items.map((item, idx) => ({
    ...item,
    customId: safeKeys[idx] ?? item.customId,
  }));
  const submitted = await submitGeminiBatch(sanitized, opts);
  const status = isBatchTerminal(submitted)
    ? submitted
    : await pollGeminiBatch(submitted.name, opts);
  const rawResults = await fetchGeminiBatchResults(status, {
    ...opts,
    fallbackIds: safeKeys,
  });
  const results = rawResults.map((res) => ({
    ...res,
    customId: originalBySafe.get(res.customId) ?? res.customId,
  }));

  const modelByCustomId = new Map(items.map((item) => [item.customId, item.model]));
  const fallbackModel = opts.model ?? items[0]?.model ?? "gemini-3.8-flash";
  let totalUsd = 0;
  for (const res of results) {
    if (!res.usage) continue;
    const r = resolveGeminiBatchRates(modelByCustomId.get(res.customId) ?? fallbackModel);
    const freshIn = Math.max(0, res.usage.promptTokens - res.usage.cachedTokens);
    totalUsd +=
      (freshIn * r.freshIn +
        res.usage.cachedTokens * r.cachedRead +
        res.usage.completionTokens * r.out) /
      1_000_000;
  }
  return {
    batchId: status.name,
    status,
    results,
    totalUsd,
    budgetHalted: totalUsd >= opts.maxUsd,
  };
}

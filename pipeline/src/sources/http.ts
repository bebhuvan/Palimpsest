export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface HttpClientOptions {
  userAgent: string;
  minIntervalMs?: number;
  maxAttempts?: number;
  timeoutMs?: number;
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
}

export interface HttpClient {
  getBytes(url: string): Promise<Uint8Array>;
  sleep(ms: number): Promise<void>;
  readonly maxAttempts: number;
}

export class HttpError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string) {
    super(`HTTP ${status} for ${url}`);
    this.name = "HttpError";
    this.status = status;
    this.url = url;
  }
}

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const DEFAULT_MIN_INTERVAL_MS = 200;
const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_TIMEOUT_MS = 30_000;

// Wikimedia asks clients to make requests to one host in series; the gap also absorbs
// transient errors without turning a retry into a hammer.
function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(attempt: number): number {
  return 1000 * 2 ** (attempt - 1);
}

function delayFor(response: Response, attempt: number): number {
  return retryAfterMs(response) ?? backoffMs(attempt);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

type Attempt = { kind: "ok"; bytes: Uint8Array } | { kind: "retry"; last: string; delayMs: number };

function retryAfterMs(response: Response): number | undefined {
  const header = response.headers.get("Retry-After");
  if (header === null || !/^\d+$/.test(header)) return undefined;
  return Number(header) * 1000;
}

/**
 * A polite HTTP client: identifies itself, refuses redirects rather than following a
 * surprise, serializes same-host requests with a minimum gap, and retries the statuses a
 * WMF service uses to say "come back later". `sleep` is injectable so tests never wait.
 */
export function createHttpClient(options: HttpClientOptions): HttpClient {
  const userAgent = options.userAgent.trim();
  if (userAgent === "") throw new Error("createHttpClient requires a non-empty userAgent");
  const minIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const doFetch = options.fetch ?? globalThis.fetch;
  const sleep = options.sleep ?? defaultSleep;

  const fetchOnce = async (url: string): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await doFetch(url, {
        headers: { "User-Agent": userAgent },
        redirect: "error",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  const attemptFetch = async (url: string, attempt: number): Promise<Attempt> => {
    try {
      const response = await fetchOnce(url);
      if (response.ok) return { kind: "ok", bytes: new Uint8Array(await response.arrayBuffer()) };
      if (!RETRYABLE_STATUS.has(response.status)) throw new HttpError(response.status, url);
      return {
        kind: "retry",
        last: `HTTP ${response.status}`,
        delayMs: delayFor(response, attempt),
      };
    } catch (error) {
      if (error instanceof HttpError) throw error;
      return { kind: "retry", last: describeError(error), delayMs: backoffMs(attempt) };
    }
  };

  const request = async (url: string): Promise<Uint8Array> => {
    let last = "no response";
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const outcome = await attemptFetch(url, attempt);
      if (outcome.kind === "ok") return outcome.bytes;
      last = outcome.last;
      if (attempt < maxAttempts) await sleep(outcome.delayMs);
    }
    throw new Error(`request to ${url} failed after ${maxAttempts} attempts: ${last}`);
  };

  // One tail per host: a request chains behind the previous one plus the politeness gap,
  // so concurrent callers to one host run in series while other hosts stay independent.
  const tails = new Map<string, Promise<void>>();

  return {
    getBytes(url) {
      const host = new URL(url).host;
      const previous = tails.get(host);
      const start =
        previous === undefined ? Promise.resolve() : previous.then(() => sleep(minIntervalMs));
      const result = start.then(() => request(url));
      tails.set(
        host,
        result.then(
          () => undefined,
          () => undefined,
        ),
      );
      return result;
    },
    sleep,
    maxAttempts,
  };
}

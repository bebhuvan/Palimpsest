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

// Not retried: the deadline already elapsed, so another attempt would only burn it again.
class TimeoutError extends Error {
  constructor(url: string, ms: number) {
    super(`request to ${url} timed out after ${ms}ms`);
    this.name = "TimeoutError";
  }
}

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const REDIRECT_MIN = 300;
const REDIRECT_MAX = 400;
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

  // The deadline must cover the body read too: a server can answer 200 and then never finish
  // the stream, so the race spans fetch plus arrayBuffer rather than only the headers.
  const attemptFetch = async (url: string, attempt: number): Promise<Attempt> => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new TimeoutError(url, timeoutMs));
      }, timeoutMs);
    });

    const run = async (): Promise<Attempt> => {
      const response = await doFetch(url, {
        headers: { "User-Agent": userAgent },
        redirect: "manual",
        signal: controller.signal,
      });
      if (response.status >= REDIRECT_MIN && response.status < REDIRECT_MAX) {
        throw new HttpError(response.status, url);
      }
      if (response.ok) return { kind: "ok", bytes: new Uint8Array(await response.arrayBuffer()) };
      if (!RETRYABLE_STATUS.has(response.status)) throw new HttpError(response.status, url);
      return {
        kind: "retry",
        last: `HTTP ${response.status}`,
        delayMs: delayFor(response, attempt),
      };
    };

    try {
      return await Promise.race([run(), timedOut]);
    } catch (error) {
      // Timeouts are transient like network errors and get the same bounded retries;
      // only a definitive HTTP answer ends the attempt loop early.
      if (error instanceof HttpError) throw error;
      return { kind: "retry", last: describeError(error), delayMs: backoffMs(attempt) };
    } finally {
      clearTimeout(timer);
    }
  };

  const request = async (url: string): Promise<Uint8Array> => {
    let last = "no response";
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const outcome = await attemptFetch(url, attempt);
      if (outcome.kind === "ok") return outcome.bytes;
      last = outcome.last;
      // A short Retry-After or backoff must not let a retry jump the host's politeness gap.
      if (attempt < maxAttempts) await sleep(Math.max(outcome.delayMs, minIntervalMs));
    }
    throw new Error(`request to ${url} failed after ${maxAttempts} attempts: ${last}`);
  };

  // One tail per host: a request chains behind the previous one plus the politeness gap,
  // so concurrent callers to one host run in series while other hosts stay independent.
  const tails = new Map<string, Promise<void>>();

  return {
    // async so an unparseable url rejects like any other request failure, never throws in sync.
    async getBytes(url) {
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

import type { ChatArgs, ChatClient, ChatOutcome } from "./provider";

/** Token, latency and cost totals over every call a client made (I13). */
export interface MeterTotals {
  /** chatJson calls that returned. */
  calls: number;
  /** chatJson calls that threw; the error is rethrown unchanged. */
  failures: number;
  promptTokens: number;
  completionTokens: number;
  /** Sum of usage.latencyMs over returned calls. */
  latencyMs: number;
  /** Sum of usage.costUsd; null when any returned call reported null (Go omits cost). */
  costUsd: number | null;
}

/**
 * Wrap a client so a bake-off can price a writer or grader without touching the lane: the
 * wrapper passes args straight through, rethrows failures unchanged, and keeps the client's
 * model id so the audit's distinct-model check still sees it. totals() returns a fresh copy.
 */
export function meter(client: ChatClient): { client: ChatClient; totals(): MeterTotals } {
  let calls = 0;
  let failures = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let latencyMs = 0;
  let costUsd: number | null = 0;
  const wrapped: ChatClient = {
    ...(client.model === undefined ? {} : { model: client.model }),
    async chatJson<T>(args: ChatArgs<T>): Promise<ChatOutcome<T>> {
      try {
        const outcome = await client.chatJson(args);
        calls += 1;
        promptTokens += outcome.usage.promptTokens;
        completionTokens += outcome.usage.completionTokens;
        latencyMs += outcome.usage.latencyMs;
        if (outcome.usage.costUsd === null) costUsd = null;
        else if (costUsd !== null) costUsd += outcome.usage.costUsd;
        return outcome;
      } catch (error) {
        failures += 1;
        throw error;
      }
    },
  };
  return {
    client: wrapped,
    totals: () => ({ calls, failures, promptTokens, completionTokens, latencyMs, costUsd }),
  };
}

// Retry-with-feedback (I7): a rejected cell is retried with its rejection
// reasons, never accommodated. The same parse and gates run on every attempt;
// the feedback tells the model what to fix, not what it may get away with.
export interface GenerateValidatedArgs<T> {
  attempts: number;
  /** Raw model call; receives the accumulated feedback on retries. */
  call: (feedback: string | null) => Promise<string>;
  /** Untrusted-text boundary: JSON.parse + Zod, throwing with a named reason. */
  parse: (text: string) => T;
  /** Gate reasons; empty means publishable. */
  validate: (value: T) => string[];
}

export class LaneRejected extends Error {
  constructor(
    readonly attemptsUsed: number,
    readonly reasons: string[],
  ) {
    super(`prose lane rejected after ${attemptsUsed} attempt(s): ${reasons.join("; ")}`);
    this.name = "LaneRejected";
  }
}

export async function generateValidated<T>(args: GenerateValidatedArgs<T>): Promise<{
  value: T;
  attemptsUsed: number;
}> {
  let feedback: string | null = null;
  let lastReasons: string[] = [];
  for (let attempt = 1; attempt <= args.attempts; attempt++) {
    const text = await args.call(feedback);
    let value: T;
    try {
      value = args.parse(text);
    } catch (err) {
      lastReasons = [err instanceof Error ? err.message : String(err)];
      feedback = `Your previous answer was rejected. Reasons: ${lastReasons.join("; ")}. Fix these exactly and return only the JSON object.`;
      continue;
    }
    const reasons = args.validate(value);
    if (reasons.length === 0) return { value, attemptsUsed: attempt };
    lastReasons = reasons;
    feedback = `Your previous answer was rejected. Reasons: ${reasons.join("; ")}. Fix these exactly and return only the JSON object.`;
  }
  throw new LaneRejected(args.attempts, lastReasons);
}

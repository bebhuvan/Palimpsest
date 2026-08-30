// P1584 identity (P1 ⑭): ported from V1's history_pipeline/pleiades_wikidata.py —
// read as reference, rebuilt for this repo. Wikidata's P1584 (Pleiades ID) is the
// strong ancient-place identity claim: one item asserting one Pleiades id is a
// deterministic match. Live WDQS is an acquisition-time dependency only; builds
// read the pinned, digest-verified snapshot and never query the network (I6).
import { createHash } from "node:crypto";

export const P1584_SNAPSHOT_FORMAT = "wikidata-pleiades-p1584-v1";
export const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";
export const P1584_SPARQL_QUERY = "SELECT ?item ?pid WHERE { ?item wdt:P1584 ?pid. }";

const QID = /^Q\d+$/;

export interface P1584Pair {
  pleiades_id: string;
  wikidata_id: string;
}

/** The canonical bytes the envelope's digest pins (sorted pairs, sorted keys). */
export function canonicalPairsBytes(pairs: P1584Pair[]): Uint8Array {
  const sorted = [...pairs].sort(
    (a, b) =>
      a.pleiades_id.localeCompare(b.pleiades_id) || a.wikidata_id.localeCompare(b.wikidata_id),
  );
  return new TextEncoder().encode(JSON.stringify(sorted));
}

export function digestOf(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** What one Pleiades numeric ID resolved to, and how the decision was made. */
export interface PleiadesDecision {
  pleiadesId: string;
  qids: string[];
  decision: "auto_accept" | "propose" | "none";
  basis: "wikidata_p1584";
  reason: string;
}

/**
 * Load a pinned P1584 snapshot into pleiades id → sorted QIDs. The envelope's
 * recorded digest is verified before any pair is trusted; malformed pairs are
 * dropped so a partially corrupt snapshot cannot poison an identity join.
 */
export async function loadP1584Snapshot(path: string): Promise<Map<string, string[]>> {
  const payload = (await Bun.file(path).json()) as Record<string, unknown>;
  if (
    payload.format !== P1584_SNAPSHOT_FORMAT ||
    !Array.isArray(payload.pairs) ||
    typeof payload.sha256 !== "string"
  ) {
    throw new Error(`P1584 snapshot ${path}: not a ${P1584_SNAPSHOT_FORMAT} envelope`);
  }
  const pairs: P1584Pair[] = [];
  for (const raw of payload.pairs) {
    const pair = raw as Record<string, unknown>;
    const pleiadesId = typeof pair.pleiades_id === "string" ? pair.pleiades_id : "";
    const qid = typeof pair.wikidata_id === "string" ? pair.wikidata_id : "";
    if (!/^\d+$/.test(pleiadesId) || !QID.test(qid)) continue;
    pairs.push({ pleiades_id: pleiadesId, wikidata_id: qid });
  }
  const digest = digestOf(canonicalPairsBytes(pairs));
  if (digest !== payload.sha256) {
    throw new Error(
      `P1584 snapshot ${path}: recorded digest does not match its pairs (got ${digest.slice(0, 12)}…, want ${payload.sha256.slice(0, 12)}…)`,
    );
  }
  const grouped = new Map<string, Set<string>>();
  for (const { pleiades_id, wikidata_id } of pairs) {
    const set = grouped.get(pleiades_id) ?? new Set<string>();
    set.add(wikidata_id);
    grouped.set(pleiades_id, set);
  }
  return new Map([...grouped].map(([id, set]) => [id, [...set].sort()]));
}

/** Resolve one Pleiades numeric id against a loaded snapshot (deterministic). */
export function resolvePleiadesId(
  pleiadesId: string,
  snapshot: Map<string, string[]>,
): PleiadesDecision {
  if (!/^\d+$/.test(pleiadesId)) {
    return {
      pleiadesId,
      qids: [],
      decision: "none",
      basis: "wikidata_p1584",
      reason: "not a numeric Pleiades identifier",
    };
  }
  const qids = snapshot.get(pleiadesId) ?? [];
  if (qids.length === 1) {
    return {
      pleiadesId,
      qids,
      decision: "auto_accept",
      basis: "wikidata_p1584",
      reason: "exactly one Wikidata item asserts this Pleiades id (P1584)",
    };
  }
  if (qids.length > 1) {
    return {
      pleiadesId,
      qids,
      decision: "propose",
      basis: "wikidata_p1584",
      reason: `${qids.length} Wikidata items assert this Pleiades id; disambiguation required`,
    };
  }
  return {
    pleiadesId,
    qids: [],
    decision: "none",
    basis: "wikidata_p1584",
    reason: "no Wikidata item asserts this Pleiades id (P1584)",
  };
}

/** Reverse index QID → Pleiades ids (what the ⑳ Pleiades bridges consume). */
export function qidToPleiades(snapshot: Map<string, string[]>): Map<string, string[]> {
  const reverse = new Map<string, string[]>();
  for (const [pleiadesId, qids] of snapshot) {
    for (const qid of qids) {
      const list = reverse.get(qid) ?? [];
      list.push(pleiadesId);
      reverse.set(qid, list);
    }
  }
  return reverse;
}

/**
 * Acquire every P1584 statement into a pinned, digest-verified snapshot.
 * One-time, acquisition-time only: deterministic builds read the snapshot.
 */
export async function acquireP1584Snapshot(
  outputPath: string,
  opts: { userAgent: string; timeoutMs?: number },
): Promise<{ pairCount: number; sha256: string; acquiredAt: string }> {
  if (!opts.userAgent.trim()) {
    throw new Error("a descriptive User-Agent is required by the Wikidata Query Service");
  }
  const url = `${WIKIDATA_SPARQL_URL}?query=${encodeURIComponent(P1584_SPARQL_QUERY)}`;
  const response = await fetch(url, {
    headers: {
      accept: "application/sparql-results+json",
      "user-agent": opts.userAgent,
    },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 120_000),
  });
  if (!response.ok) {
    throw new Error(`WDQS P1584 acquisition failed: HTTP ${response.status}`);
  }
  const payload = (await response.json()) as {
    results?: { bindings?: Array<Record<string, { value?: string }>> };
  };
  const pairs: P1584Pair[] = [];
  for (const binding of payload.results?.bindings ?? []) {
    const item = binding.item?.value ?? "";
    const pid = binding.pid?.value ?? "";
    const qid = item.replace(/.*\//, "");
    if (QID.test(qid) && /^\d+$/.test(pid)) pairs.push({ pleiades_id: pid, wikidata_id: qid });
  }
  const sha256 = digestOf(canonicalPairsBytes(pairs));
  const acquiredAt = new Date().toISOString();
  const envelope = {
    format: P1584_SNAPSHOT_FORMAT,
    description:
      "Wikidata P1584 (Pleiades ID) reverse-lookup snapshot from the public Wikidata Query " +
      "Service. Live WDQS is an acquisition-time dependency only.",
    source: WIKIDATA_SPARQL_URL,
    acquired_query: P1584_SPARQL_QUERY,
    acquired_at: acquiredAt,
    pair_count: pairs.length,
    sha256,
    pairs,
  };
  await Bun.write(outputPath, JSON.stringify(envelope));
  return { pairCount: pairs.length, sha256, acquiredAt };
}

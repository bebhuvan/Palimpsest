import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { MediaAsset } from "@palimpsest/schema";
import { completeJsonObject } from "../sources/index.ts";

export interface VisionGuideRecord {
  id: string;
  imageUrl: string;
  qcStatus: "ok" | "mismatch" | "low_quality" | "text_only_or_map" | "broken";
  qcReason: string;
  lookClosely?: string[] | undefined;
  model: string;
  generatedAt: string;
}

const VALID_QC_STATUSES = new Set<VisionGuideRecord["qcStatus"]>([
  "ok",
  "mismatch",
  "low_quality",
  "text_only_or_map",
]);

const VISION_SYSTEM_PROMPT = `You are a museum curator and visual-quality auditor for Palimpsest, a world-history atlas.
You are shown ONE historical image (a museum artifact, portrait, manuscript, map, or site) with its catalogue label.

Your job is TWO things:
1. Visual QC: verify whether the image plausibly represents the subject and is legible.
   - IMPORTANT: A historical portrait of a kingdom's monarch, ruler, founder, or emblem is "ok" for a polity or era entry. Historical paintings, engravings, coins, seals, statues, or architecture tied to the subject are "ok".
   - Mark "mismatch" ONLY when the image clearly depicts an unrelated subject (e.g. a lunar eclipse chart for a volcano, a modern stock icon, or a completely wrong person/place).
   - Mark "low_quality" if blank, corrupted, unreadable, or an extreme placeholder.
2. "Look closely" reading guide: write 2 or 3 crisp visual observations grounded STRICTLY in what is directly visible in the pixels.
   - Describe ONLY visible details: materials, posture, garments, tools, calligraphy, motifs, surface wear, lighting, composition.
   - NEVER invent dates, biographies, or unseeable historical lore.
   - Plain, calm English — zero hype ("stunning", "masterpiece", "iconic", "remarkable").

Return JSON ONLY:
{
  "qcStatus": "ok" | "mismatch" | "low_quality" | "text_only_or_map",
  "qcReason": "<1 short sentence>",
  "lookClosely": ["<visible detail 1>", "<visible detail 2>"]
}`;

/** Load staged Vision QC & "Look closely" records from JSONL (resumable, last-write-wins per id). */
export function loadVisionGuides(filePath: string): Map<string, VisionGuideRecord> {
  const out = new Map<string, VisionGuideRecord>();
  if (!existsSync(filePath)) return out;
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const rec = JSON.parse(line) as VisionGuideRecord;
      if (rec.id && rec.qcStatus) out.set(rec.id, rec);
    } catch {
      // ignore partial trailing line
    }
  }
  return out;
}

/**
 * Apply a Vision QC record to a MediaAsset: drop confirmed mismatched/broken images,
 * and attach verified pixel-grounded `lookClosely` points to `ok` images.
 */
export function applyVisionGuideToMedia(
  id: string,
  media: MediaAsset | undefined,
  guides: ReadonlyMap<string, VisionGuideRecord>,
): MediaAsset | undefined {
  if (!media) return undefined;
  const rec = guides.get(id);
  if (!rec) return media;
  if (rec.qcStatus === "mismatch" || rec.qcStatus === "broken") return undefined;
  if (rec.qcStatus !== "ok" || !rec.lookClosely?.length) return media;
  const clean = rec.lookClosely
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 10 && s.length <= 240)
    .slice(0, 3);
  return clean.length > 0 ? { ...media, lookClosely: clean } : media;
}

async function fetchImageDataUrl(
  url: string,
): Promise<{ ok: true; dataUrl: string } | { ok: false; reason: string }> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "PalimpsestAtlas/1.0 (https://palimpsest.world)" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const ct = res.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
    if (!ct.startsWith("image/")) return { ok: false, reason: `non-image: ${ct}` };
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 512) return { ok: false, reason: `tiny image (${buf.length}B)` };
    return { ok: true, dataUrl: `data:${ct};base64,${buf.toString("base64")}` };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message.slice(0, 120) : String(err) };
  }
}

interface VisionTarget {
  id: string;
  label: string;
  imageUrl: string;
}

function museumPinToTarget(key: string, raw: Record<string, unknown>): VisionTarget | undefined {
  const obj = (raw.data as Record<string, unknown> | undefined) ?? raw;
  const imgs = obj.images as { web?: { url?: unknown } } | undefined;
  const url = obj.primaryImageSmall ?? obj.primaryImage ?? imgs?.web?.url ?? obj.imageUrl;
  if (typeof url !== "string" || !url.startsWith("http")) return undefined;
  const parts = [
    String(obj.title ?? key),
    obj.objectDate ?? obj.creation_date,
    obj.medium ?? obj.technique,
  ].filter(Boolean);
  return { id: `museum:${key}`, label: parts.join(" — "), imageUrl: url };
}

function collectMuseumTargets(rootDir: string): VisionTarget[] {
  const dbPath = join(rootDir, "data/vault/pins.sqlite");
  if (!existsSync(dbPath)) return [];
  const targets: VisionTarget[] = [];
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const rows = db
      .prepare("SELECT key, sha256 FROM pins WHERE source = 'museum-cc0'")
      .all() as Array<{ key: string; sha256: string }>;
    for (const row of rows) {
      const objPath = join(rootDir, "data/vault/objects", row.sha256.slice(0, 2), row.sha256);
      if (!existsSync(objPath)) continue;
      const raw = JSON.parse(readFileSync(objPath, "utf8")) as Record<string, unknown>;
      const target = museumPinToTarget(row.key, raw);
      if (target) targets.push(target);
    }
  } finally {
    db.close();
  }
  return targets;
}

function collectEntityTargets(rootDir: string): VisionTarget[] {
  const entsPath = join(rootDir, "data/api/v1/entities-index.json");
  if (!existsSync(entsPath)) return [];
  const ents = JSON.parse(readFileSync(entsPath, "utf8")) as Array<{
    slug: string;
    name: string;
    subtitle?: string;
    kind?: string;
    thumbUrl?: string;
  }>;
  return ents
    .filter((e): e is typeof e & { thumbUrl: string } => Boolean(e.thumbUrl))
    .map((e) => ({
      id: `entity:${e.slug}`,
      label: `${e.name} (${e.kind ?? "entity"})${e.subtitle ? ` — ${e.subtitle}` : ""}`,
      imageUrl: e.thumbUrl,
    }));
}

async function inspectVisionTarget(
  target: VisionTarget,
  model: string,
): Promise<VisionGuideRecord | undefined> {
  const fetched = await fetchImageDataUrl(target.imageUrl);
  if (!fetched.ok) {
    return {
      id: target.id,
      imageUrl: target.imageUrl,
      qcStatus: "broken",
      qcReason: fetched.reason,
      model,
      generatedAt: new Date().toISOString(),
    };
  }
  try {
    const res = await completeJsonObject({
      modelSpec: model,
      systemPrompt: VISION_SYSTEM_PROMPT,
      userPrompt: `CATALOGUE LABEL: ${target.label}\n\nInspect the attached image and return JSON.`,
      imageUrls: [{ url: fetched.dataUrl, detail: "high" }],
      temperature: 0.2,
      reasoningEffort: "low",
      maxTokens: 16_000,
      retries: 5,
      retryDelayMs: 6_000,
    });
    const p = res.parsed as {
      qcStatus?: VisionGuideRecord["qcStatus"];
      qcReason?: string;
      lookClosely?: string[];
    };
    const status = p.qcStatus && VALID_QC_STATUSES.has(p.qcStatus) ? p.qcStatus : "ok";
    return {
      id: target.id,
      imageUrl: target.imageUrl,
      qcStatus: status,
      qcReason: String(p.qcReason ?? ""),
      ...(Array.isArray(p.lookClosely)
        ? { lookClosely: p.lookClosely.map(String).slice(0, 3) }
        : {}),
      model,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`  err: ${target.id} (${msg.slice(0, 100)})`);
    return undefined;
  }
}

export async function runVisionGuidesBatch(
  rootDir: string,
  opts: { model?: string; limit?: number; concurrency?: number; outFile?: string } = {},
): Promise<{ attempted: number; ok: number; flagged: number; broken: number }> {
  const model = opts.model ?? "meta/muse-ember-1.1";
  const concurrency = opts.concurrency ?? 4;
  const outFile = opts.outFile ?? join(rootDir, "data/research/vision-guides-ember.jsonl");
  mkdirSync(dirname(outFile), { recursive: true });

  const done = loadVisionGuides(outFile);
  const all = [...collectMuseumTargets(rootDir), ...collectEntityTargets(rootDir)];
  const todo = all.filter((t) => !done.has(t.id)).slice(0, opts.limit ?? all.length);
  console.log(`Vision QC: ${todo.length} pending of ${all.length} total (${done.size} cached)`);

  let next = 0;
  const counts = { ok: 0, flagged: 0, broken: 0 };
  const worker = async (): Promise<void> => {
    while (next < todo.length) {
      const target = todo[next++] as VisionTarget;
      const rec = await inspectVisionTarget(target, model);
      if (!rec) continue;
      appendFileSync(outFile, `${JSON.stringify(rec)}\n`);
      if (rec.qcStatus === "ok") counts.ok += 1;
      else if (rec.qcStatus === "broken") counts.broken += 1;
      else counts.flagged += 1;
      console.log(`  ${rec.qcStatus}: ${rec.id}`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return { attempted: todo.length, ...counts };
}
